import {Vector3} from 'three'
const {sin,cos,PI,max,sqrt}=Math
const v=(...xyz)=>new Vector3(...xyz)

export function floorDancer(body,side){
 const {legs,arms,hips,spine,chest,neck,eyes,tail,setFeet,flourish}=body
 function pose(t,move,portrait=0){
  const {feet,beat,phrase,weight,pulse,accent,travel,push,cadence,quiet,finish}=move
  const phase=PI*beat,style=(phrase+(side<0?0:2))%6
  const wave=sin(phase*.5+.44*side),sway=sin(phase+.28*side)
  const soft=1-.39*quiet,lean=Math.tanh(travel*.63)
  const landing=pulse*accent*soft
  const bow=finish?.58*sin(PI*finish):cadence?.24*(.5-.5*cos(phase)):0
  // Shift the pelvis toward the supporting leg. Keep each thigh and shin
  // at its rest length even when the feet straddle two key heights.
  const mid=feet[0].clone().lerp(feet[1],.5+.129*weight)
  hips.position.copy(mid)
  hips.position.z-=.041+landing*.119
  hips.position.y=Math.min(feet[0].y,feet[1].y)+1.57-.18*landing-.085*bow+.024*wave
  hips.rotation.set(.018,-side*.17+lean*.285+wave*.115,weight*.058)
  for(const [i,leg] of legs.entries()){
   const offset=v(leg.k*.163,0,0).applyQuaternion(hips.quaternion)
   const dx=feet[i].x-hips.position.x-offset.x,dz=feet[i].z-hips.position.z-offset.z
   hips.position.y=Math.min(hips.position.y,feet[i].y+.13+sqrt(max(0,1.54**2-dx*dx-dz*dz))-offset.y)
  }
  spine.rotation.set(.055+.117*landing+bow,soft*(.19*sway-.1*lean),-.168*lean-.09*weight+.072*wave)
  chest.rotation.set(-.076-.033*push,-side*.116-.127*sway,.083*wave)
  neck.rotation.set(.079+.138*landing+.032*wave,-side*(.208+.191*wave)+lean*.32,.126*lean-.042*wave)
  if(eyes)eyes.scale.y=1-.94*Math.max(0,cos(t*1.96+side))**160
  if(tail)tail.rotation.set(-.22+.19*wave+.18*push,-side*.89+.46*lean,.29*sway)
  setFeet(feet)
  for(const {k,shoulder,elbow,hand} of arms){
   const outer=k===side
   // Reach, skate, wave, sweep, celebrate, then trade the lead.
   const poses=[
    (outer?1.87:.79)+.36*k*wave,
    .69+.26*k*weight+.42*push,
    1.38+.88*k*sway,
    .52+.85*(1+wave)*.5,
    1.865+.569*push-.39*landing,
    (outer?.82:1.46)+.403*k*wave
   ]
   // Ease the arms across phrase boundaries, even on a mid-song seek.
   const previous=(style+5)%6
   const blend=phrase?.5-.5*cos(PI*Math.min(1,(beat%8)/.8)):1
   const arm=(poses[previous]*(1-blend)+poses[style]*blend)*(1-finish)+finish*(outer?2.31:.61)
   const pumping=j=>j===1||j===3?1:0
   const swing=pumping(previous)*(1-blend)+pumping(style)*blend
   shoulder.rotation.set(-.29+(.234+.556*swing)*k*sway,.177*wave,k*(.34+(arm-.34)*soft))
   elbow.rotation.set(-.41-.16*push-(.13+.53*swing)*(1+k*sway)*.5,0,k*(.23+.233*sway+.24*push))
   hand.rotation.z=.245*sway+.206*weight
  }
  if(flourish)flourish(t,move,portrait)
 }
 return {...body,pose}
}
