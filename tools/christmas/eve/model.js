import * as T from 'three'
import {winterWall} from './window.js'
import {greeting} from './welcome.js'
import {firelight} from './firelight.js'
import {hearth} from './hearth.js'
import {paperAtlas,facingPrint} from './paper.js'

const wood=0x934929,gold=0xf5d49c
const paperSheets={
  dolls:[[0,0,405,887],[406,0,696,887],[700,0,1092,887],[1095,0,1443,887],[1450,0,1774,887]],
  family:[[0,0,260,724],[270,0,645,724],[659,0,982,724],[985,0,1330,724],[1352,0,1612,724],[1618,0,2172,724]],
  'dolls-front':[[0,0,395,887],[396,0,694,887],[695,0,1084,887],[1085,0,1436,887],[1437,0,1774,887]],
  'family-front':[[0,0,265,724],[266,0,627,724],[628,0,952,724],[953,0,1346,724],[1347,0,1600,724],[1601,0,2172,724]],
  props:Array.from({length:9},(_,i)=>{
    const x=[0,410,826][i%3],y=[0,430,814][Math.floor(i/3)]
    return [x,y,[407,821,1254][i%3],[427,808,1254][Math.floor(i/3)]]
  })
}

paperSheets.props[8].push({x:1133,y:963})

function gradient(stops){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [n,c] of stops)g.addColorStop(n,c)
  ctx.fillStyle=g
  ctx.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export async function dinner(urls){
  const scene=new T.Scene()
  const load=new T.TextureLoader()
  const textures=Object.fromEntries(await Promise.all(Object.entries(urls).map(async ([id,url])=>{
    const map=await load.loadAsync(url)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return [id,map]
  })))
  const papers={}
  for(const key in paperSheets)papers[key]=paperAtlas(textures[key],paperSheets[key])
  const sun=new T.DirectionalLight(0xffefd4,1.55)
  sun.position.set(-3,6,3.5)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:17})
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.bias=-.0006
  sun.shadow.radius=6
  scene.add(sun,new T.HemisphereLight(0xfff6ef,0xffd5b3,2.13))
  function put(mesh,x,y,z){
    mesh.position.set(x,y,z)
    scene.add(mesh)
    return mesh
  }
  function box(x,y,z,w,h,d,color){
    return put(new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color})),x,y,z)
  }
  function receive(x,y,z,w,d){
    const shadow=put(new T.Mesh(new T.PlaneGeometry(w,d),new T.ShadowMaterial({
      color:0x4a200c,opacity:.28,depthWrite:false})),x,y+.001,z)
    shadow.rotation.x=-Math.PI/2
    shadow.receiveShadow=true
  }
  const shade=gradient([[0,'#321209ec'],[.43,'#35110388'],[1,'#43170400']])
  function contact(x,y,z,w,d,opacity=.8){
    const mesh=put(new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
      map:shade,transparent:true,opacity,depthWrite:false})),x,y+.002,z)
    mesh.rotation.x=-Math.PI/2
    return mesh
  }
  const light=gradient([[0,'#fffff6'],[.12,'#ffdc84ad'],[.45,'#ff942635'],[1,'#ff682000']])
  const candleHalos=[]
  function glow(x,y,z,size,opacity){
    const s=new T.Sprite(new T.SpriteMaterial({map:light,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,opacity}))
    candleHalos.push({sprite:s,opacity})
    s.scale.setScalar(size)
    return put(s,x,y,z)
  }
  // Fold the printed room along the skirting and the oak cabinet corner.
  function panel(map,coords,uv,tint=0xffffff){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv.flatMap(([x,y])=>[x/map.image.width,1-y/map.image.height]),2))
    g.setIndex([0,1,2,0,2,3])
    return put(new T.Mesh(g,new T.MeshBasicMaterial({map,color:tint,side:T.DoubleSide})),0,0,0)
  }
  const L=-4.7,R=2.55,B=-3.1,F=2.95,H=3.5
  const blocks=[]
  // Keep the collision footprints attached to their corresponding scenery.
  const block=(x,z,width,depth,radius=0)=>blocks.push({x,z,halfWidth:width/2,halfDepth:depth/2,radius})
  scene.userData.room={left:L,right:3.9,back:B,front:F+3,cornerX:R,cornerZ:-.45,blocks}
  function wall(x,z,x2,z2,a,b,c,d){
    return panel(textures.room,[[x,0,z],[x2,0,z2],[x2,H,z2],[x,H,z]],[[a,c],[b,d],[b,0],[a,0]])
  }
  const windows=[]
  function windowWall(x,z,width,pixels,pair=0){
    const unit=put(winterWall(textures,width,H,pixels,pair),x,0,z)
    if(pair)unit.rotation.y=Math.PI
    if(unit.userData.animate)windows.push(unit)
    return unit
  }
  windowWall(L,B,R-L,1088)
  wall(R,B,3.9,-.45,1088,1536,530,672)
  wall(3.9,-.45,3.9,F,1088,1536,530,672)
  wall(L,F,L,B,4,399,525,525)
  box((L+3.9)/2,-.115,(B+F)/2,3.9-L,.225,F-B,wood)
  box((L+3.9)/2,-.055,(B+F)/2,3.93-L,.027,F-B+.025,gold)

  box((L+R)/2,H+.02,B,R-L+.04,.055,.15,gold).name='trim'
  box(3.9,H/2,F,.075,H,.08,gold)
  box(L,H/2,F,.075,H,.08,gold)
  // Use an affine swatch to avoid a diagonal seam across the boards.
  panel(textures.room,[[L,0,F],[3.9,0,F],[3.9,0,B],[L,0,B]],[[0,1024],[1100,1024],[1100,540],[0,540]],0xe3c9b5)
  receive((3.9+L)/2,0,(B+F)/2,3.9-L,F-B)
  // Return folds beyond the box are visible only from inside the room.
  const beyond=new T.Group()
  beyond.name='folds'
  scene.add(beyond)
  for(const wall of [
    panel(textures.room,[[L,H,B],[R,H,B],[R,H+2,B],[L,H+2,B]],[[0,0],[1088,0],[1088,87],[0,87]]),
    panel(textures.room,[[R,H,B],[3.9,H,-.45],[3.9,H+2,-.45],[R,H+2,B]],[[1088,0],[1536,0],[1536,87],[1088,87]]),
    panel(textures.room,[[3.9,H,-.45],[3.9,H,F],[3.9,H+2,F],[3.9,H+2,-.45]],[[1088,0],[1536,0],[1536,87],[1088,87]]),
    panel(textures.room,[[L,H,F],[L,H,B],[L,H+2,B],[L,H+2,F]],[[4,0],[399,0],[399,87],[4,87]]),
    panel(textures.room,[[L,0,F+3],[3.9,0,F+3],[3.9,0,F],[L,0,F]],[[0,725],[1100,725],[1100,1024],[0,1024]],0xe3c9b5)
  ])beyond.add(wall)
  // Complete the box behind the starting point, including the ceiling.
  // These panels are hidden for the cutaway model view.
  const end=F+3
  beyond.add(
    wall(L,end,L,F,4,399,525,525),
    wall(3.9,F,3.9,end,1088,1536,530,672),
    windowWall(3.9,end,4.3,622,1),
    windowWall(-.4,end,4.3,622,2),
    panel(textures.room,[[L,H,end],[3.9,H,end],[3.9,H,B],[L,H,B]],
      [[0,1024],[1100,1024],[1100,540],[0,540]],0xab8066)
  )
  for(let z=B+.4;z<end;z+=1.65){
    beyond.add(box(-.4,H-.05,z,8.6,.103,.11,0x734529))
  }
  block(.95,B+.14,2.48,.4)
  // The hearth projects from the wall and has its own stone sill and lintel.
  box(.95,.1,B+.14,2.48,.2,.4,0x9a7964)
  box(.73,2.24,B+.08,2.61,.085,.18,0x82614b)
  box(.73,2.297,B+.115,2.67,.035,.25,0xd2ac82)
  const fire=put(hearth(textures.room,light),.85,0,B)
  contact(.94,0,B+.32,3,.6,.55)

  const cards=[],catShadows=[]
  function faceCamera(mesh,shadow){
    cards.push({mesh,shadow,yaw:mesh.rotation.y})
  }
  function figure(sheet,id,name,x,y,z,h,yaw=0){
    const p=put(papers[sheet](id,h),x,y+.003,z)
    p.name=name
    p.traverse(m=>{if(m.isMesh)m.castShadow=true})
    p.rotation.y=yaw
    const w=h*p.userData.width
    if(y===0)block(x,z,0,0,w/2)
    const shadow=contact(x,y,z,w*1.55,w*.56,.85)
    shadow.rotation.z=yaw
    faceCamera(p,shadow)
    const cast=contact(x+.13*h,y,z-.135*h,w*1.6,h*.5,.45)
    cast.rotation.z=yaw+.38
    if(sheet==='props'&&id===8)catShadows.push(shadow,cast)
    return p
  }
  const people=[]
  function person(sheet,id,name,x,z,h,yaw){
    const mesh=figure(sheet,id,name,x,0,z,h,yaw)
    const atlas=papers[sheet+'-front']
    const turn=atlas?facingPrint(mesh,atlas(id,1)):null
    people.push({mesh,turn})
    return mesh
  }
  person('dolls',0,'흰 앞치마를 두른 소녀',-2.03,1.56,1.73,.22)
  person('dolls',1,'빨간 옷의 소녀',-.97,.44,1.42,.2)
  person('dolls',2,'검정 옷의 여인',-1.19,-.8,1.69,.16)
  person('dolls',3,'파란 옷의 소녀',1.55,-.93,1.54,-.45)
  person('dolls',4,'빵을 든 소녀',2.19,-.66,1.31,-.52)
  person('family',0,'금발 소년',-1.975,-.65,1.43,.28)
  person('family',1,'자주색 옷의 여인',-1.67,-1.97,1.66,.31)
  person('family',2,'접시를 든 손님',-.322,-2.45,1.75,.04)
  person('family',3,'노란 옷의 여인',.167,-2.45,1.67,-.17)
  person('family',4,'턱받이를 한 아이',-.22,-2.1,1.08,0)
  person('family',5,'안락의자에 앉은 남자',2.84,.18,1.36,-.54)
  const cat=person('props',8,'고양이',-.62,1.24,.31,-.18)

  const neck=cat.getObjectByName('목')
  const catX=cat.position.x,catY=cat.position.y
  const shadowX=catShadows.map(s=>s.position.x)
  const catFoot=blocks.at(-1)
  // A printed linen weave keeps the horizontal planes close to the grain
  // of the cut paper. The pattern is in table space, not screen space.
  function linen(){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#f9efdf'
    ctx.fillRect(0,0,512,512)
    for(let i=0;i<512;i+=4){
      ctx.fillStyle='#6f3a2710'
      ctx.fillRect(i,0,1,512)
      ctx.fillRect(0,i,512,1)
    }
    let seed=14
    const rand=()=>(seed=seed*16807%2147483647)/2147483647
    for(let i=0;i<76000;i++){
      ctx.fillStyle=i%2?'#66281d15':'#fff9f16e'
      ctx.fillRect(rand()*512,rand()*512,1+rand()*2,1)
    }
    const map=new T.CanvasTexture(canvas)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    return map
  }
  const fabric=linen()
  function table(x,z,w,d,h,cloth){
    block(x,z,w,d)
    contact(x,0,z,w*2,d*1.5,.55)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const a=x+sx*(w/2-.06),b=z+sz*(d/2-.06)
      box(a,(h-.043)/2,b,.07,h-.043,.07,wood).castShadow=true
      box(a,.071,b,.08,.026,.08,gold)
      contact(a,0,b,.24,.2)
      if(!cloth)box(a,h*.36,z,.041,.042,d-.1,wood)
    }
    box(x,h-.068,z,w-.045,.1,d-.055,wood).castShadow=true
    receive(x,h,z,w,d)
    box(x,h-.025,z,w,.04,d,cloth?0xe8d4b5:0xb06d36)
    box(x,h-.005,z,w+.01,.01,d+.01,cloth?0xf8e8d6:0xd69654)
    if(!cloth){
      box(x,h-.043,z,w+.004,.007,d+.004,0x7a3623)
      for(const sx of [-1,1]){
        box(x+sx*(w/2-.025),h+.0003,z,.006,.001,d-.04,0x8a4327)
        box(x,h+.0003,z+sx*(d/2-.025),w-.04,.001,.006,0x8a4327)
        box(x,h*.36,z+sx*(d/2-.06),w-.1,.041,.041,wood)
      }
      return
    }
    const top=new T.PlaneGeometry(w,d)
    const uv=top.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w,uv.getY(i)*d)
    put(new T.Mesh(top,new T.MeshBasicMaterial({map:fabric})),x,h+.0004,z).rotation.x=-Math.PI/2
    // Folded linen, a sewn border and individual strands of the fringe.
    for(const side of [-1,1]){
      box(x,h-.126,z+side*d/2,w,.251,.014,0xf5e6d2).material.map=fabric
      box(x,h-.19,z+side*d/2,w,.014,.017,0x9f5337)
      for(let i=0;i<w/.034;i++){
        const tx=x-w/2+.015+i*.034
        for(const sign of [-1,1]){
          box(tx+sign*.005,h-.29,z+side*d/2,.006,.096+.012*Math.sin(i),.008,0xefdcc5).rotation.z=sign*.105
        }
        box(tx,h-.155,z+side*d/2,.012,.012,.018,0x9d4332).rotation.z=.785
      }
      box(x+side*w*.455,h+.001,z,.014,.002,d,0x993f28)
    }
  }
  table(.33,.22,1.37,4.12,.78,true)
  table(1.92,.055,1.53,.73,.755,true)
  const start=scene.children.length
  table(-1.135,1.14,.43,.42,.45,false)
  const stool=new T.Group(),seatFoot=blocks.at(-1)
  stool.name='빈 의자'
  stool.add(...scene.children.slice(start))
  scene.add(stool)
  const greet=greeting(),catTravel=.52
  // Reserve the entire short path during the gesture, so the visitor cannot
  // stand where a returning card or stool needs to land.
  const paths=[
    {foot:seatFoot,dx:-.21,dz:.27},
    {foot:catFoot,dx:catTravel,dz:0}
  ].map(({foot,dx,dz})=>({foot,home:{...foot},sweep:{...foot,
    x:foot.x+dx/2,z:foot.z+dz/2,halfWidth:foot.halfWidth+Math.abs(dx)/2,
    halfDepth:foot.halfDepth+Math.abs(dz)/2}}))
  function welcome(t,eye,canGreet){
    const clear=paths.every(({sweep:b})=>Math.hypot(
      Math.max(0,Math.abs(eye.x-b.x)-b.halfWidth),
      Math.max(0,Math.abs(eye.z-b.z)-b.halfDepth))>b.radius+.18)
    const distance=Math.hypot(eye.x+1.135,eye.z-1.14)
    const action=greet(t,distance,canGreet&&clear)
    if(!action)return false
    for(const {foot,sweep,home} of paths)Object.assign(foot,action.done?home:sweep)
    stool.position.set(-.21*action.chair,0,.27*action.chair)
    cat.position.x=catX+catTravel*action.cat
    cat.position.y=catY+.082*action.hop
    neck.rotation.z=.36*action.ear
    catShadows.forEach((s,i)=>{s.position.x=shadowX[i]+catTravel*action.cat})
    return true
  }
  const prop=(id,name,x,z,h,yaw=-.26,y=.78)=>figure('props',id,name,x,y,z,h,yaw)
  const candle=(x,z,h)=>{
    const stand=prop(0,'일곱 갈래 촛대',x,z,h)
    for(let i=-3;i<=3;i++){
      const dx=i*.078*h,dy=[.975,.94,.905,.88][Math.abs(i)]*h
      stand.add(glow(dx/h,dy/h,.025,.16,1))
    }
    stand.add(glow(0,.88,.08,.89,.4))
  }
  candle(.43,.21,.83)
  candle(.498,-1.43,.654)
  prop(1,'성탄절 햄',-.035,.81,.395)
  prop(2,'꽃병',1.87,.24,.354,-.44,.755)
  prop(7,'작은 나무통',1.44,-.04,.325,-.55,.755)
  prop(5,'빵 접시',2.32,.19,.195,-.65,.755)
  prop(3,'접시 더미',.644,1.06,.217)
  prop(3,'먼 쪽 접시',.75,-1.255,.19)
  prop(4,'황동 주전자',.58,1.59,.248,-.52)
  prop(6,'과일 접시',-.08,-.34,.23)
  prop(5,'축제의 빵',.57,-.75,.238)
  prop(5,'식탁 앞 빵',-.07,1.53,.215)

  // Individual goblets, sampled from the bottom edge of Larsson's original.
  const cups=[[529,449,591,531],[592,447,652,525],[651,429,713,520],[708,422,765,509],[761,425,819,507],[815,419,877,496],[875,414,933,489]]
  for(const [i,[l,t,r,b]] of cups.entries()){
    const x=-.205+i*.177,z=2.1-.032*(i%2)
    const cup=new T.Shape()
    const path=[[0,.14],[.08,.04],[.45,0],[.9,.04],[1,.14],[.82,.37],[.72,.72],[.79,.9],[.81,.96],[.55,1],[.27,.97],[.22,.91],[.29,.86],[.25,.52]]
    path.forEach(([u,v],n)=>cup[n?'lineTo':'moveTo']((u-.5)*.117,(1-v)*.154))
    const g=new T.ExtrudeGeometry(cup,{depth:.005,bevelEnabled:false})
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,(l+(r-l)*(.5+uv.getX(j)/.117))/960,1-(b-(b-t)*uv.getY(j)/.154)/659)
    const m=put(new T.Mesh(g,[new T.MeshBasicMaterial({map:textures.original}),new T.MeshBasicMaterial({color:gold})]),x,.782,z)
    m.castShadow=true
    m.name='술잔 '+(i+1)
    m.rotation.y=-.43
    faceCamera(m,contact(x,.78,z,.16,.08))
  }
  // Draw the many fixed pieces of wood, embroidery and fringe together.
  // Keep moving cards, hidden walls and shadow casters independent.
  const batches=new Map()
  for(const item of scene.children){
    if(item.geometry?.type!=='BoxGeometry'||item.name||item.material.map||item.castShadow)continue
    const key=item.material.color.getHex()
    if(!batches.has(key))batches.set(key,[])
    batches.get(key).push(item)
  }
  const unitCube=new T.BoxGeometry()
  for(const batch of batches.values()){
    if(batch.length<4)continue
    const instances=new T.InstancedMesh(unitCube,batch[0].material,batch.length)
    batch.forEach((item,index)=>{
      const {width,height,depth}=item.geometry.parameters
      item.scale.set(width,height,depth)
      item.updateMatrix()
      instances.setMatrixAt(index,item.matrix)
      item.removeFromParent()
      item.geometry.dispose()
      if(index)item.material.dispose()
    })
    scene.add(instances)
  }
  const illuminate=firelight(scene,fire)
  function pose(eye,follow){
    // Fade only the halo at close range, leaving the printed candles intact.
    for(const {sprite,opacity} of candleHalos){
      const distance=eye.distanceTo(sprite.parent.position)
      sprite.material.opacity=opacity*(.06+.68*T.MathUtils.smoothstep(distance,1.55,4.7))
    }
    for(const {mesh,shadow,yaw} of cards){
      const {x,z}=mesh.position
      const angle=follow?Math.atan2(eye.x-x,eye.z-z):yaw
      mesh.rotation.y=angle
      shadow.rotation.z=angle
    }
  }
  function animate(t,height){
    for(const window of windows)window.userData.animate(t,height)
    fire.userData.animate(t,illuminate)
  }
  return {scene,pose,animate,welcome,people}
}
