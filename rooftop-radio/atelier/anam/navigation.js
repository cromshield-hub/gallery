import {areas,friends} from './layout.js'
import story from './story.json' with {type:'json'}

const {sin,cos,min,max,hypot}=Math
const clamp=(x,lo,hi)=>min(hi,max(lo,x))
const directions={
 KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],
 KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]
}
const {deck,container,room}=areas
const people=[...friends,...Object.values(story.placeholders.seats).map(s=>({x:deck.x+s.x,z:deck.b-.266}))]

export function distance(zoom,aspect){
 return 9.62/zoom*max(1,1.4/aspect)
}
export function eye([yaw,tilt,zoom,x,y,z],aspect){
 const d=distance(zoom,aspect),r=d*cos(tilt)
 return [x+sin(yaw)*r,y+sin(tilt)*d,z+cos(yaw)*r]
}

export function navigation(camera){
 const held=new Set(),taps=new Set()
 let free=false,fast=false
 function stop(){
  held.clear()
  taps.clear()
  fast=false
 }
 function slide(p,right,forward){
  free=true
  const [yaw,tilt]=p,[x,y,z]=eye(p,camera.aspect)
  const along=forward*cos(tilt)
  // Preset views can start outside the terrace. Let them approach without snapping.
  const limit=(v,delta,lo,hi)=>clamp(v+delta,min(v,lo),max(v,hi))
  const Y=limit(y,-forward*sin(tilt),.72,11)
  let X=limit(x,cos(yaw)*right-sin(yaw)*along,-8.4,8.4)
  let Z=limit(z,-sin(yaw)*right-cos(yaw)*along,-5,10)
  if(Y<3){
   if(X>container.l-.18&&X<container.r+.18&&z>=container.b+.18)Z=max(Z,container.b+.18)
   if(Z<room.b+.18&&x<=room.l-.18)X=min(X,room.l-.18)
   if(X>room.l-.18&&z>=room.b+.18)Z=max(Z,room.b+.18)
  }
  if(Y<1.52&&people.some(o=>hypot(X-o.x,Z-o.z)<.52&&hypot(X-o.x,Z-o.z)<hypot(x-o.x,z-o.z)))return
  p[3]+=X-x;p[4]+=Y-y;p[5]+=Z-z
 }
 return {
  stop,
  reset(){stop();free=false},
  key(code,down,shift,repeat){
   fast=shift
   if(!Object.hasOwn(directions,code))return false
   if(!down)held.delete(code)
   else if(!repeat){held.add(code);taps.add(code)}
   return held.has(code)
  },
  tick(p,dt){
   if(!held.size&&!taps.size)return
   let right=0,forward=0
   for(const code of new Set([...held,...taps])){
    const [x,z]=directions[code]
    right+=x;forward+=z
   }
   taps.clear()
   const length=hypot(right,forward)
   if(!length)return
   const step=(fast?3:1.35)*dt/length
   slide(p,right*step,forward*step)
  },
  slide,
  turn(p,dx,dy){
   const before=free&&eye(p,camera.aspect)
   p[0]-=dx*.006
   p[1]=clamp(p[1]+dy*.005,free?-1.31:-.025,1.31)
   // Once moving, look around the observer's position instead of the old subject.
   if(free)eye(p,camera.aspect).forEach((v,i)=>p[i+3]+=before[i]-v)
  }
 }
}
