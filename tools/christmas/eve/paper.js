import * as T from 'three'

// Trace the largest connected paper silhouette in each atlas cell, following
// exposed pixel edges clockwise. A notch between legs must stay open.
function outline(pixels,w,h,x0,y0,x1,y1){
  const solid=(x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1&&pixels[4*(x+y*w)+3]>133
  const stride=w+1,edges=new Map()
  function add(a,b){
    if(!edges.has(a))edges.set(a,[])
    edges.get(a).push(b)
  }
  for(let y=y0;y<Math.min(h,y1);y++)for(let x=x0;x<x1;x++){
    if(!solid(x,y))continue
    const a=y*stride+x,b=a+stride
    if(!solid(x,y-1))add(a,a+1)
    if(!solid(x+1,y))add(a+1,b+1)
    if(!solid(x,y+1))add(b+1,b)
    if(!solid(x-1,y))add(b,a)
  }
  let largest=0,loop=[]
  while(edges.size){
    let edge=edges.keys().next().value,area=0
    const points=[]
    while(edges.has(edge)){
      const x=edge%stride,y=Math.floor(edge/stride),next=edges.get(edge).pop()
      points.push(new T.Vector2(x,-y))
      area+=x*Math.floor(next/stride)-y*(next%stride)
      if(!edges.get(edge).length)edges.delete(edge)
      edge=next
    }
    if(area>largest){loop=points;largest=area}
  }
  if(loop.length<4)throw Error('종이 인형 윤곽을 찾을 수 없습니다.')
  // Reduce stair steps before triangulation (Douglas–Peucker).
  function simplify(start,end){
    const a=loop[start],b=loop[end],dir=b.clone().sub(a)
    let best=2.2,split
    for(let i=start+1;i<end;i++){
      const p=loop[i].clone().sub(a)
      const t=T.MathUtils.clamp(p.dot(dir)/(dir.lengthSq()||1),0,1)
      const d=p.addScaledVector(dir,-t).lengthSq()
      if(d>best){split=i;best=d}
    }
    return split?[...simplify(start,split),...simplify(split,end)]:[a]
  }
  loop.push(loop[0])
  return simplify(0,loop.length-1)
}

export function paperAtlas(texture,cells){
  const {width:w,height:h}=texture.image
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.drawImage(texture.image,0,0)
  const {data}=ctx.getImageData(0,0,w,h)
  const print=new T.MeshBasicMaterial({map:texture,alphaTest:.4,side:T.DoubleSide})
  const edge=new T.MeshLambertMaterial({color:0xffe4b3,side:T.DoubleSide})
  const cache=new Map()
  return (id,height)=>{
    if(!cache.has(id)){
      const points=outline(data,w,h,...cells[id].slice(0,4))
      const bounds=new T.Box2().setFromPoints(points)
      const middle=(bounds.min.x+bounds.max.x)/2
      const size=bounds.max.y-bounds.min.y
      function cut(points){
        const shape=new T.Shape(points)
        const geom=new T.ExtrudeGeometry(shape,{depth:size*.012,bevelEnabled:false})
        const uv=geom.attributes.uv
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/w,1+uv.getY(i)/h)
        geom.translate(-middle,-bounds.min.y,0).scale(1/size,1/size,1/size)
        // Leave a visible hand-cut rim around the print. Offset the contour
        // along local normals so narrow details (fingers, candles) stay fine.
        const rim=points.map((p,i)=>{
          const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length]
          const v=next.clone().sub(prev).normalize()
          return new T.Vector2((p.x-middle)/size-v.y*.0035,(p.y-bounds.min.y)/size+v.x*.0035)
        })
        const backing=new T.ShapeGeometry(new T.Shape(rim))
        const model=new T.Group()
        const front=new T.Mesh(geom,[print,edge])
        const card=new T.Mesh(backing,edge)
        card.position.z=.011
        model.add(front,card)
        return model
      }
      let model
      const joint=cells[id][4]
      if(joint){
        const [x0,y0,x1,y1]=cells[id]
        model=cut(outline(data,w,h,x0,joint.y-8,x1,y1))
        const head=cut(outline(data,w,h,x0,y0,x1,joint.y+9))
        const pivot=new T.Group()
        pivot.name='목'
        pivot.position.set((joint.x-middle)/size,(-joint.y-bounds.min.y)/size,.014)
        head.position.set(-pivot.position.x,-pivot.position.y,0)
        pivot.add(head)
        model.add(pivot)
      }else model=cut(points)
      model.userData.width=(bounds.max.x-bounds.min.x)/size
      cache.set(id,model)
    }
    const figure=cache.get(id).clone()
    figure.scale.setScalar(height)
    return figure
  }
}

// Both prints share the same foot pivot, height and camera-facing parent.
// A short complementary stipple dissolve never puts two translucent faces
// on top of one another and keeps the depth buffer intact.
export function facingPrint(figure,front){
  const original=new T.Group()
  original.add(...figure.children)
  figure.add(original,front)
  front.visible=false
  let amount=0
  const blend={value:0}
  for(const layer of [original,front]){
    layer.traverse(m=>{
      if(!m.isMesh)return
      m.castShadow=true
      const ink=source=>{
        const material=source.clone()
        material.userData.turn={blend,front:layer===front}
        return material
      }
      m.material=Array.isArray(m.material)?m.material.map(ink):ink(m.material)
    })
  }
  return (facing,dt)=>{
    const target=facing?1:0
    if(amount===target)return false
    amount=T.MathUtils.clamp(amount+(facing?1:-1)*dt/.26,0,1)
    blend.value=T.MathUtils.smoothstep(amount,0,1)
    original.visible=amount<1
    front.visible=amount>0
    return true
  }
}
