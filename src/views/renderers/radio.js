import './radio.css'

// The same metre coordinates and projection as the WebGL camera. Six CSS
// planes per box keep the tuning scale and label sharp even at arm's length.
export function rooftopRadio(stage,radio,open){
  const space=document.createElement('div')
  space.className='radio-space'
  const unit=400
  function box(w,h,d,base,name){
    const body=document.createElement('div')
    body.className='cabinet '+name
    body.style.transform='translateY('+(-base-h/2)*unit+'px)'
    space.append(body)
    for(const [turn,width,height,depth] of [
      ['rotateY(0deg)',w,h,d],['rotateY(180deg)',w,h,d],
      ['rotateY(90deg)',d,h,w],['rotateY(-90deg)',d,h,w],
      ['rotateX(90deg)',w,d,h],['rotateX(-90deg)',w,d,h]
    ]){
      const side=document.createElement('div')
      side.className='radio-face'
      side.style.width=width*unit+'px'
      side.style.height=height*unit+'px'
      side.style.transform='translate(-50%,-50%) '+turn+' translateZ('+depth*unit/2+'px)'
      body.append(side)
    }
    return body
  }
  const base=box(1.76,.92,.86,0,'console')
  const set=box(1.68,1.02,.78,.92,'receiver')
  for(const face of [...set.children].slice(0,2)){
    face.innerHTML=`<div class="fascia"><div class="speaker"></div>
      <div class="tuner"><b>Rooftop Radio</b><div class="dial">88　92　96　100　104　108</div>
      <div class="knobs"><i></i><em>FM</em><i></i></div></div></div>`
  }
  for(const face of [...base.children].slice(0,2)){
    face.innerHTML='<small>✦　 C H R I S T M A S　 ·　 2 0 2 6　 ✦</small><strong>▶　라디오 듣기</strong>'
  }
  space.id='radio'
  space.setAttribute('role','button')
  space.setAttribute('aria-label','옥상 위의 크리스마스 · Rooftop Radio 듣기')
  space.tabIndex=0
  space.onkeydown=e=>{
    if(e.code==='Enter'||e.code==='Space'){
      e.preventDefault()
      if(!e.repeat)open()
    }
  }
  space.onclick=e=>{if(!e.detail)open()}
  stage.append(space)
  function draw({x,y,z,yaw,pitch,fov}){
    const dx=radio.x-x,dz=radio.z-z
    const forward=-dx*Math.sin(yaw)-dz*Math.cos(yaw)
    space.hidden=forward<-.8||Math.hypot(dx,dz)>10
    if(space.hidden)return
    const f=stage.clientHeight/(2*Math.tan(fov*Math.PI/360))
    space.style.transform='perspective('+f+'px) translateZ('+f+'px) rotateX('+pitch+'rad) rotateY('+(-yaw)+'rad) '+
      'scale3d('+[f/unit,f/unit,f/unit]+') translate3d('+[dx*unit+'px',y*unit+'px',dz*unit+'px']+')'
  }
  function pick(x,y){
    if(!space.contains(document.elementFromPoint(x,y)))return false
    open()
    return true
  }
  return {draw,pick}
}
