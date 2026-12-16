import {directions,stride} from '../logic/walk.js'

// A right drag looks around without consuming the normal left-click action.
// Pointer lock is optional. Touch and mouse can both use the on-screen stick.
export function walkInput({canvas,surface=canvas,stick,button,enabled,begin,look,change,stop,tap,
  beforeChange=()=>{},onLock=()=>{}}){
  const keys=new Set(),pad={right:0,forward:0}
  const locked=()=>document.pointerLockElement===canvas
  const available=()=>enabled()&&!document.querySelector('dialog[open]')
  let drag,padId,lockFrame,acceptLook=false
  function setKey(code,down){
    if(keys.has(code)===down)return
    const modifier=code==='ShiftLeft'||code==='ShiftRight'
    if(!modifier){
      if(down)begin()
      beforeChange()
    }
    if(down)keys.add(code)
    else keys.delete(code)
    if(!modifier)change()
  }
  function resetPad(){
    padId=null
    pad.right=pad.forward=0
    stick.firstElementChild.style.transform=''
  }
  function reset(){
    keys.clear()
    resetPad()
    drag=null
    if(locked())document.exitPointerLock()
  }
  function fallback(){button.textContent='오른쪽 버튼을 누르고 둘러보기'}
  async function capture(){
    if(!available())return
    if(locked())return stop()
    begin()
    canvas.focus({preventScroll:true})
    acceptLook=false
    try{await canvas.requestPointerLock()}
    catch{fallback()}
  }
  button.onclick=capture
  document.addEventListener('pointerlockerror',fallback)
  document.addEventListener('pointerlockchange',()=>{
    cancelAnimationFrame(lockFrame)
    acceptLook=false
    if(!locked())stop()
    else if(!available())return stop()
    // Ignore the synthetic cursor recenter when the lock is acquired.
    else lockFrame=requestAnimationFrame(()=>{acceptLook=true})
    button.textContent=locked()?'Esc · 마우스 해제':'F · 마우스 고정'
    onLock(locked())
  })
  document.addEventListener('mousemove',e=>{
    if(acceptLook&&locked()&&(e.movementX||e.movementY))look(e.movementX,e.movementY,false)
  })
  window.addEventListener('keydown',e=>{
    if(!available()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||
      e.target.closest?.('input,select,textarea,[contenteditable=true]'))return
    if(e.code==='Escape'){stop();return}
    if(e.code==='KeyF'){
      e.preventDefault()
      if(!e.repeat)capture()
      return
    }
    const shift=e.code==='ShiftLeft'||e.code==='ShiftRight'
    if(!shift&&!Object.hasOwn(directions,e.code))return
    if(!shift)e.preventDefault()
    if(!e.repeat)setKey(e.code,true)
  })
  window.addEventListener('keyup',e=>setKey(e.code,false))
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  // A dialog can open from a keyboard shortcut while the user is still moving.
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.addEventListener('beforetoggle',e=>{if(e.newState==='open')stop()})
  }

  surface.oncontextmenu=e=>{if(enabled())e.preventDefault()}
  function chord(e){
    if(e.pointerType!=='mouse')return
    const both=(e.buttons&3)===3
    if(both)drag.moved=true
    setKey('MouseForward',both)
  }
  surface.onpointerdown=e=>{
    if(drag||!available()||![0,2].includes(e.button))return
    if(!locked())canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:e.button!==0}
    chord(e)
  }
  surface.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    // Additional mouse buttons generate pointermove, not another pointerdown.
    chord(e)
    if(locked())return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if((!dx&&!dy)||(!drag.moved&&Math.hypot(dx,dy)<4))return
    begin()
    look(dx,dy,e.pointerType==='touch')
    drag.x=e.clientX
    drag.y=e.clientY
    drag.moved=true
  }
  function release(e){
    if(drag?.id!==e.pointerId)return
    const click=!drag.moved&&e.type==='pointerup'&&e.button===0
    drag=null
    setKey('MouseForward',false)
    if(!click||!available())return
    if(tap)tap(e,locked())
    else if(e.pointerType==='mouse'&&!locked())capture()
  }
  surface.onpointercancel=surface.onlostpointercapture=surface.onpointerup=release

  function steer(e){
    if(padId!==e.pointerId)return
    const rect=stick.getBoundingClientRect(),r=rect.width*.31
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const length=Math.max(r,Math.hypot(x,y))
    beforeChange()
    pad.right=x/length
    pad.forward=-y/length
    stick.firstElementChild.style.transform='translate('+pad.right*r+'px,'+(-pad.forward*r)+'px)'
    change()
  }
  stick.onpointerdown=e=>{
    if(!available()||padId!=null)return
    begin()
    stick.setPointerCapture(e.pointerId)
    padId=e.pointerId
    steer(e)
  }
  stick.onpointermove=steer
  stick.onlostpointercapture=e=>{if(e.pointerId===padId)resetPad()}
  return {reset,stride:heading=>stride(keys,heading,pad)}
}
