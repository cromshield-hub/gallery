// Camera heading is measured clockwise from -Z. Key positions also work
// with a Korean keyboard layout or a different character input method.
export const directions={
  KeyQ:[-1,1], KeyW:[0,1], KeyE:[1,1],
  KeyA:[-1,0], KeyS:[0,-1], KeyD:[1,0],
  KeyZ:[-1,-1], KeyC:[1,-1]
}

export function stride(keys,heading,stick={right:0,forward:0}){
  let {right,forward}=stick
  for(const code of keys){
    const [x,y]=directions[code]
    right+=x
    forward+=y
  }
  const length=Math.max(1,Math.hypot(right,forward))
  const c=Math.cos(heading),s=Math.sin(heading)
  return {x:(right*c+forward*s)/length,z:(right*s-forward*c)/length}
}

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
  const keys=new Set(),pad={right:0,forward:0}
  let active=false,heading=0,pitch=0,zoom=1,frame=0,last=0,drag,padId
  const locked=()=>document.pointerLockElement===canvas
  let acceptLook=false,lockFrame=0
  const update=()=>draw(pitch,heading,zoom)
  function advance(){
    const now=performance.now(),dt=clamp((now-last)/1000,0,.15)
    last=now
    const {x,z}=stride(keys,heading,pad)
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
  function resetPad(){
    padId=null
    pad.right=pad.forward=0
    stick.firstElementChild.style.transform=''
  }
  function stop(){
    keys.clear()
    resetPad()
    drag=null
    cancelAnimationFrame(frame)
    frame=0
  }
  function label(){
    enter.textContent=locked()?'Esc · 마우스 해제':active?'마우스 연결':'마우스로 둘러보기'
  }
  function begin(){
    if(active)return
    // Inherit the exact starting pose, including the seated and narrow views.
    heading=-camera.rotation.y
    pitch=camera.rotation.x
    active=true
    zoom=1
    last=performance.now()
    label()
  }
  function finish(){
    stop()
    if(locked())document.exitPointerLock()
    active=false
    label()
  }
  function look(dx,dy){
    if(!dx&&!dy)return
    heading+=dx*.0027/zoom
    pitch=clamp(pitch-dy*.0027/zoom,-1.45,1.38)
    schedule()
  }
  async function capture(){
    begin()
    canvas.focus({preventScroll:true})
    if(locked())return
    acceptLook=false
    try{await canvas.requestPointerLock()}
    catch{enter.textContent='드래그로 둘러보기'}
  }
  enter.onclick=capture
  document.addEventListener('pointerlockchange',()=>{
    // Lock acquisition can report the browser recentering the cursor as
    // a large relative motion. Start tracking after that frame has passed.
    cancelAnimationFrame(lockFrame)
    acceptLook=false
    if(!locked())stop()
    else if(!active)document.exitPointerLock()
    else lockFrame=requestAnimationFrame(()=>{acceptLook=true})
    label()
  })
  document.addEventListener('pointerlockerror',()=>{enter.textContent='드래그로 둘러보기'})
  document.addEventListener('mousemove',e=>{
    if(active&&acceptLook&&locked())look(e.movementX,e.movementY)
  })
  canvas.addEventListener('pointerdown',e=>{
    if(locked()||e.button!==0||enter.hidden)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<3)return
    begin()
    look(dx,dy)
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:true}
  })
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    if(!drag.moved&&e.pointerType==='mouse')capture()
    drag=null
  })
  canvas.addEventListener('pointercancel',()=>{drag=null})
  canvas.addEventListener('wheel',e=>{
    if(enter.hidden||e.ctrlKey)return
    e.preventDefault()
    begin()
    zoom=clamp(zoom*Math.exp(-e.deltaY*(e.deltaMode?.035:.001)),.68,2.6)
    schedule()
  },{passive:false})
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return
    if(e.code==='Escape'&&active){
      stop()
      if(locked())document.exitPointerLock()
      return
    }
    if(enter.hidden||e.altKey||e.ctrlKey||e.metaKey||!Object.hasOwn(directions,e.code))return
    e.preventDefault()
    if(e.repeat||keys.has(e.code))return
    begin()
    advance()
    keys.add(e.code)
    schedule()
  })
  window.addEventListener('keyup',e=>{
    if(!keys.has(e.code))return
    advance()
    keys.delete(e.code)
    schedule()
  })
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  function steer(e){
    if(padId!==e.pointerId)return
    const {x,y,width:w}=stick.getBoundingClientRect()
    const dx=e.clientX-x-w/2,dy=e.clientY-y-w/2,r=w*.31
    const distance=Math.max(r,Math.hypot(dx,dy))
    advance()
    pad.right=dx/distance
    pad.forward=-dy/distance
    stick.firstElementChild.style.transform='translate('+pad.right*r+'px,'+(-pad.forward*r)+'px)'
    schedule()
  }
  stick.onpointerdown=e=>{
    begin()
    stick.setPointerCapture(e.pointerId)
    padId=e.pointerId
    steer(e)
  }
  stick.onpointermove=steer
  stick.onlostpointercapture=e=>{if(e.pointerId===padId)resetPad()}
  return {finish,update,stop,get active(){return active}}
}
