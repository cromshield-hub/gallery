import * as T from 'three'

// Each tongue is a thick printed card hinged at the bottom, with a smaller
// sheet of pale paper on its face. Their tips never deform like rubber.
function tongue(texture,color,rim){
  const s=new T.Shape()
  s.moveTo(-.39,0)
  s.bezierCurveTo(-.67,.22,-.15,.37,-.44,.56)
  s.bezierCurveTo(-.29,.55,-.18,.49,-.17,.43)
  s.bezierCurveTo(.07,.64,-.36,.72,.13,1)
  s.bezierCurveTo(-.07,.75,.53,.62,.27,.38)
  s.bezierCurveTo(.46,.45,.46,.49,.48,.55)
  s.bezierCurveTo(.63,.36,.27,.3,.45,.17)
  s.quadraticCurveTo(.5,.06,.32,0)
  s.lineTo(-.39,0)
  const geometry=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false,curveSegments:9})
  const uv=geometry.attributes.uv
  // Pick up the fibre grain from an unprinted part of the room paper.
  for(let i=0;i<uv.count;i++)uv.setXY(i,.116+.15*uv.getX(i),.58+.31*uv.getY(i))
  const face=new T.MeshBasicMaterial({map:texture,color:0xffffff})
  // Tint while retaining the paper grain, including near the white core.
  face.color.set(color).multiply(new T.Color(1.18,1.94,3.12))
  return new T.Mesh(geometry,[face,new T.MeshBasicMaterial({color:rim})])
}

export function hearth(room,light){
  const hearth=new T.Group()
  hearth.name='종이 불꽃'
  // Line the firebox with dark, grainy paper to cover the baked-in flame.
  const liner=new T.PlaneGeometry(1.758,1.81,20,20)
  const uv=liner.attributes.uv,colors=[]
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const warm=Math.max(0,1-Math.hypot(1.7*(u-.53),1.2*(v-.22)))
    const color=new T.Color(0x563529).lerp(new T.Color(0xcf5521),warm**2)
    colors.push(color.r,color.g,color.b)
    uv.setXY(i,.01+.24*u,.54+.41*v)
  }
  liner.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const lining=new T.Mesh(liner,new T.MeshBasicMaterial({map:room,vertexColors:true}))
  lining.position.set(-.09,1.197,.007)
  hearth.add(lining)
  const pieces=[]
  const back=tongue(room,0xe64a11,0xae2e11)
  const outer=tongue(room,0xff8c15,0xffc444)
  const inner=tongue(room,0xffda48,0xffd25d)
  const heart=tongue(room,0xfff8bc,0xffeda5)
  for(let i=0;i<9;i++){
    const far=i<5,index=far?i:i-5
    const hinge=new T.Group()
    const x=far?(index-2)*.25:(index-1.5)*.25
    const h=(far?[.68,.99,1.22,.94,.59]:[.58,.82,.9,.62])[index]
    hinge.position.set(x,.49,(far?.07:.14)+index*.014)
    const plate=(far?back:outer).clone()
    const middle=inner.clone(),core=heart.clone()
    middle.position.set(.008,0,.014)
    middle.scale.set(.67,.72,1)
    core.scale.set(.41,.43,1)
    core.position.set(.02,0,.028)
    hinge.add(plate,middle,core)
    hinge.scale.set((i%2?-.36:.38),h,1)
    hearth.add(hinge)
    pieces.push({hinge,x,phase:i*2.4,pace:3.45+(i%4)*.38})
  }
  // Split logs sit in front of the moving bases.
  for(const [x,y,z,angle,len] of [[-.14,.421,.244,.11,1.2],[.31,.5,.263,-.18,.78],[-.24,.61,.283,.24,.83]]){
    const log=new T.Mesh(new T.CylinderGeometry(.084,.077,len,10),[
      new T.MeshLambertMaterial({color:0x67341b}),new T.MeshLambertMaterial({color:0xa16d40}),
      new T.MeshLambertMaterial({color:0xc08046})])
    log.position.set(x,y,z)
    log.rotation.set(0,-.18,Math.PI/2+angle)
    hearth.add(log)
    const crack=new T.Mesh(new T.BoxGeometry(len*.86,.013,.006),new T.MeshBasicMaterial({color:0xff883c}))
    crack.position.set(.032,0,.075)
    crack.rotation.z=Math.PI/2-.02
    log.add(crack)
  }
  // Confine the halo to the rear of the firebox, even from the side.
  const radiance=new T.Mesh(new T.PlaneGeometry(1.75,1.48),
    new T.MeshBasicMaterial({map:light,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  radiance.position.set(-.09,1.055,.02)
  hearth.add(radiance)
  const sparks=[]
  const fleck=new T.Mesh(new T.OctahedronGeometry(.014),new T.MeshBasicMaterial({color:0xffe297}))
  for(let i=0;i<18;i++){
    const ember=fleck.clone()
    hearth.add(ember)
    sparks.push(ember)
  }
  hearth.userData.animate=(t,illuminate)=>{
    let brightness=0,lean=0
    for(const {hinge,x,phase,pace} of pieces){
      const u=pace*t+phase
      const lift=(.5+.5*Math.sin(u))**2
      hinge.rotation.z=-x*.34+.145*Math.sin(u+.72)+.053*Math.sin(1.7*u)
      hinge.position.y=.442+.158*lift+.028*Math.sin(2.13*u)
      brightness+=lift
      lean+=hinge.rotation.z
    }
    // Nine staggered flames give the room one slow, irregular pulse.
    const lift=T.MathUtils.clamp((brightness-3.375)*.44,-1,1)
    radiance.material.opacity=.42+.13*lift
    illuminate(lift,-lean)
    for(const [i,spark] of sparks.entries()){
      const a=(i*.618+t*(.48+.11*(i%5)))%1
      spark.position.set(.47*Math.sin(i*6.85)+a*.09*Math.sin(i+t*4),.76+1.18*a,.18)
      spark.scale.setScalar(Math.sin(a*Math.PI))
      spark.scale.y*=2.15
      spark.rotation.z=.5*Math.sin(i+t*5)
    }
  }
  return hearth
}
