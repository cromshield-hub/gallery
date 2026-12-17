import {Euler,MathUtils,Quaternion,Vector3} from 'three'

const vec=(...xyz)=>new Vector3(...xyz)
const up=vec(0,1,0),down=vec(0,-1,0)
const grip=vec(-.012,-.115,.036)

// One reversible gesture. The fingers and the mouth coincide throughout
// the short hold in the middle, even when the viewer pauses during a reach.
export function roseGesture(mode){
 let progress=mode==='mouth'?1:0,hold=0
 return ({dt,trackActive,playing})=>{
  // Microphones have no transport state. Let rests pass without retrieving the rose.
  if(trackActive==null)hold=playing?2:Math.max(0,hold-dt)
  else hold=0
  const active=trackActive??(hold>0)
  if(mode!=='mouth'&&mode!=='hand'){
   progress=MathUtils.clamp(progress+(active?dt:-dt)/1.55,0,1)
  }
  const reach=MathUtils.smoothstep(progress,0,.43)*(1-MathUtils.smoothstep(progress,.56,.97))
  return {
   reach,atMouth:progress>=.5,
   strum:mode==='hand'?1:MathUtils.smoothstep(progress,.82,1)
  }
 }
}

// Both anchors are evaluated in chest space so the same stem can follow
// the strumming hand up to the lip and stay there as the hand withdraws.
export function rosePose({head,neck},{reach,atMouth},wrist,sway,stroke,pout){
 const face=new Quaternion().multiplyQuaternions(neck.quaternion,head.quaternion)
 const angle=new Euler(.18,.28+.36*reach,1.65-.31*reach+.047*sway-.04*pout)
 const biteRotation=new Quaternion().setFromEuler(angle).premultiply(face)
 const bite=vec(-.016,-.22+.004*pout,.254+.024*pout)
  .multiply(head.scale).applyQuaternion(head.quaternion).add(head.position)
  .multiply(neck.scale).applyQuaternion(neck.quaternion).add(neck.position)
  .addScaledVector(up.clone().applyQuaternion(biteRotation),.104*head.scale.y)

 const point=vec(.85-.15*reach,-.49+reach*1.08,-.36).normalize()
 const palm=new Quaternion().setFromUnitVectors(down,point)
 const offset=grip.clone().applyQuaternion(palm)
 const arc=4*reach*(1-reach)
 wrist.lerp(bite.clone().sub(offset),reach)
 wrist.x-=.093*arc
 wrist.z+=.145*arc
 const pole=vec(-1,.08+.21*reach,.10+.36*reach)
 const position=atMouth?bite:wrist.clone().add(offset)
 const rotation=atMouth?biteRotation:new Quaternion()
  .setFromEuler(angle.set(.22,0,-.85+.115*stroke)).premultiply(palm).slerp(biteRotation,reach)
 const scale=MathUtils.lerp(.62,.66*head.scale.y,atMouth?1:reach)
 return {wrist,pole,point,position,rotation,scale}
}
