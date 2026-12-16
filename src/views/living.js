import {Playback} from '../viewmodels/living.js'
import {channels} from '../models/living.js'
import {loadPlan} from '../infrastructure/living.js'
import {soundtrack} from '../infrastructure/soundstage.js'
import {painting} from './renderers/painting.js'

async function plate(url,signal){
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('도판을 확인하세요.')
  return createImageBitmap(await response.blob())
}

export async function playPainting({visit,art,detail,canvas,preview,context,levels,signal,resize}){
  const panel=detail.querySelector('#performance')
  const message=panel.querySelector('small')
  const [plan,source]=await Promise.all([loadPlan(art.motion,signal),plate(art.detail,signal).catch(()=>preview)])
  if(signal.aborted){source.close?.();return}
  const vm=new Playback(plan,()=>performance.now()/1000,
    matchMedia('(prefers-reduced-motion: reduce)').matches,levels)
  if(context?.state==='running')vm.useClock(()=>context.currentTime)
  const view=painting(canvas,source,plan.scene)
  const original=panel.querySelector('#original')
  const pause=panel.querySelector('#pause')
  const guide=panel.querySelector('#narrate')
  const caption=panel.querySelector('output')
  const mix=panel.querySelector('fieldset')
  let frame,tick,last=-Infinity,zoom=1
  function render(){
    const on={...vm.on}
    if(!on.walk&&plan.scene.id==='kanbara')on.coat=on.prints=false
    view.draw(vm.time,vm.original?null:on)
  }
  function fit(scale){
    zoom=scale
    view.resize(vm.original?Infinity:Math.min(3200,Math.max(1280,innerWidth*devicePixelRatio)*zoom))
    render()
  }
  function loop(now){
    if(!vm.running)return
    if(now-last>=1000/30-1){render();last=now}
    frame=requestAnimationFrame(loop)
  }
  function update(){
    cancelAnimationFrame(frame)
    tick?.()
    pause.textContent=vm.paused?'재생':'일시정지'
    pause.disabled=vm.original
    original.textContent=vm.original?'움직임 보기':'원작 보기'
    original.setAttribute('aria-pressed',vm.original)
    render()
    if(vm.running)frame=requestAnimationFrame(loop)
  }
  function narration(){
    guide.textContent=visit.playing?'해설 멈춤':'도슨트'
    caption.textContent=visit.state==='idle'?'':visit.caption
    caption.hidden=!caption.textContent
  }
  function control(button,action){
    button.disabled=false
    button.addEventListener('click',action,{signal})
  }
  control(original,()=>{vm.set('original',!vm.original);fit(zoom);resize();update()})
  control(pause,()=>{vm.set('paused',!vm.paused);update()})
  control(guide,()=>visit.toggle())
  if(art.id==='christmas-eve'){
    const paper=panel.querySelector('#paper')
    const theatre=document.querySelector('#theatre')
    control(paper,()=>{
      const resume=!vm.paused&&!vm.original
      if(visit.playing)visit.toggle()
      if(resume){vm.set('paused',true);update()}
      const frame=theatre.querySelector('iframe')
      frame.title='크리스마스이브 종이 극장'
      frame.addEventListener('load',()=>{
        if(theatre.open)frame.contentWindow.focus()
      },{once:true,signal})
      frame.src=new URL('eve.html',document.baseURI).href
      theatre.addEventListener('close',()=>{
        if(resume){vm.set('paused',false);update()}
        paper.focus()
      },{once:true,signal})
      theatre.showModal()
    })
    signal.addEventListener('abort',()=>theatre.close(),{once:true})
  }
  visit.addEventListener('change',narration,{signal})
  narration()
  mix.replaceChildren()
  function option(label,type,value,change){
    const row=document.createElement('label'),input=document.createElement('input')
    input.type=type
    if(type==='range'){
      input.min=0
      input.max=1
      input.step=.01
      input.value=value
    }else input.checked=value
    input.oninput=()=>change(type==='range'?Number(input.value):input.checked)
    row.append(input,label)
    mix.append(row)
  }
  for(const [key,label] of Object.entries(channels)){
    option(label,'range',levels[key],value=>{
      levels[key]=value
      if(key==='docent'){
        visit.voice.volume=value
        if(visit.playing)visit.seek(visit.line)
      }
    })
  }
  for(const {id,label} of plan.scene.effects){
    option(label,'checkbox',vm.on[id],value=>{
      vm.on[id]=value
      render()
    })
  }
  function visibility(){
    vm.set('hidden',document.hidden)
    if(vm.hidden&&visit.playing)visit.toggle()
    update()
  }
  document.addEventListener('visibilitychange',visibility,{signal})
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame)
    source.close?.()
    mix.replaceChildren()
    visit.closeGuide()
  },{once:true})
  fit(1)
  resize()
  visibility()
  message.textContent=plan.score.title+(source===preview?' · 축소 도판':'')
  if(!context)message.textContent+=' · 소리 재생 불가'
  else soundtrack(context,vm,visit,signal).then(sync=>{tick=sync}).catch(()=>{
    if(!signal.aborted)message.textContent+=' · 음원 재생 불가'
  })
  return fit
}
