import {walkInput} from '../../../src/controllers/walkInput.js'
import {turn} from '../../../src/logic/walk.js'
export {directions,stride} from '../../../src/logic/walk.js'

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const clearance=.17
// Advance a disc in short steps and resolve contact along its normal.
// Sliding along furniture leaves the narrow gaps between figures usable.
export function move(position,dx,dz,room){
  const {left,right,back,front,cornerX,cornerZ,blocks}=room
  const steps=Math.ceil(Math.hypot(dx,dz)/.05)
  const slope=(right-cornerX)/(cornerZ-back)
  for(let i=0;i<steps;i++){
    let x=position.x+dx/steps,z=position.z+dz/steps
    for(let pass=0;pass<3;pass++){
      for(const item of blocks){
        const rx=x-item.x,rz=z-item.z
        const nx=rx-clamp(rx,-item.halfWidth,item.halfWidth)
        const nz=rz-clamp(rz,-item.halfDepth,item.halfDepth)
        const distance=Math.hypot(nx,nz),min=clearance+item.radius
        if(distance>=min||!distance)continue
        x+=nx*(min/distance-1)
        z+=nz*(min/distance-1)
      }
      const excess=x-cornerX-slope*(z-back)+clearance*Math.hypot(1,slope)
      if(excess>0){
        x-=excess/(1+slope*slope)
        z+=slope*excess/(1+slope*slope)
      }
      x=clamp(x,left+clearance,right-clearance)
      z=clamp(z,back+clearance,front-clearance)
    }
    position.x=x
    position.z=z
  }
}

export function controls(canvas,camera,room,draw){
  const {position}=camera
  const enter=document.querySelector('#walk')
  const stick=document.querySelector('#joystick')
  let active=false,heading=0,pitch=0,zoom=1,frame=0,last=0
  const update=()=>draw(pitch,heading,zoom)
  function advance(){
    const now=performance.now(),dt=clamp((now-last)/1000,0,.15)
    last=now
    const {x,z}=input.stride(heading)
    if(!x&&!z)return false
    move(position,x*1.48*dt,z*1.48*dt,room)
    return true
  }
  function tick(){
    frame=0
    if(!active)return
    if(advance())schedule()
    update()
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(tick)
  }
  function stop(){
    input.reset()
    cancelAnimationFrame(frame)
    frame=0
  }
  function begin(){
    if(active)return
    // Inherit the exact starting pose, including the seated and narrow views.
    heading=-camera.rotation.y
    pitch=camera.rotation.x
    active=true
    zoom=1
    last=performance.now()
  }
  function finish(){
    stop()
    active=false
  }
  const input=walkInput({
    canvas,stick,button:enter,enabled:()=>!enter.hidden,
    begin,stop,beforeChange:advance,change:schedule,
    look(dx,dy){
      const delta=turn(dx,dy,zoom)
      heading-=delta.yaw
      pitch=clamp(pitch+delta.pitch,-1.45,1.38)
      schedule()
    }
  })
  canvas.addEventListener('wheel',e=>{
    if(enter.hidden||e.ctrlKey)return
    e.preventDefault()
    begin()
    zoom=clamp(zoom*Math.exp(-e.deltaY*(e.deltaMode?.035:.001)),.68,2.6)
    schedule()
  },{passive:false})
  return {finish,update,stop,get active(){return active}}
}
