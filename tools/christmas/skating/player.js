import {painting} from '../../../src/views/renderers/painting.js'

async function screen({scene,score,image,ground,atlas,sheets}){
  const button=document.querySelector('#start')
  const framing=document.querySelectorAll('nav button')
  const views=[[480,243.5,960,487],[470,371,564,228],[287,320,204,124],
    [593,370,330,224],[636,438,161,93]]
  const range=document.querySelector('input')
  const clock=document.querySelector('time')
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
  const audio=new Audio(score)
  audio.loop=true
  function decode(url){
    const img=new Image()
    img.src=url
    return img.decode().then(()=>img)
  }
  const [original,ice,...images]=await Promise.all([image,ground,...sheets].map(decode))
  Object.assign(scene.glide,atlas,{ground:ice,sheets:images})
  const full=document.createElement('canvas'),view=painting(full,original,scene)
  const effects=Object.fromEntries(scene.effects.map(e=>[e.id,e.enabled]))
  let focus=3,last=-1,raf,pan,from,until=0
  function camera(){
    const w=canvas.width,h=canvas.height
    const [cx,cy,dx,dy]=views[focus]
    const scale=Math.min(w/dx,h/dy)
    const offset=(size,bound,center)=>size>=bound*scale?(size-bound*scale)/2:
      Math.max(size-bound*scale,Math.min(0,size/2-center*scale))
    const target=[offset(w,960,cx),offset(h,487,cy),scale]
    if(performance.now()>=until)return target
    const u=(until-performance.now())/520
    return target.map((value,i)=>value+(from[i]-value)*u*u*(3-2*u))
  }
  function paint(force){
    const t=audio.currentTime
    if(!force&&Math.floor(t*30)===last)return
    last=Math.floor(t*30)
    view.draw(t,effects)
    const w=canvas.width,h=canvas.height
    const [x,y,k]=camera()
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(full,x,y,960*k,487*k)
    range.value=t
    clock.textContent=Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' / 3:30'
  }
  function fit(){
    const d=Math.min(2,devicePixelRatio)
    canvas.width=Math.round(canvas.clientWidth*d)
    canvas.height=Math.round(canvas.clientHeight*d)
    until=0
    view.resize(3000)
    paint(true)
  }
  function loop(){
    paint(false)
    if(!audio.paused)raf=requestAnimationFrame(loop)
  }
  audio.onplay=()=>{button.textContent='Ⅱ　일시정지';loop()}
  audio.onpause=()=>{button.textContent='▶　이어 듣기';cancelAnimationFrame(raf)}
  button.onclick=()=>audio.paused?audio.play():audio.pause()
  canvas.onclick=()=>button.click()
  framing.forEach((control,index)=>control.onclick=()=>{
    from=camera()
    focus=index
    framing.forEach(b=>b.setAttribute('aria-pressed',String(b===control)))
    until=matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()+520
    cancelAnimationFrame(pan)
    const slide=()=>{
      if(audio.paused)paint(true)
      if(performance.now()<until)pan=requestAnimationFrame(slide)
    }
    slide()
  })
  range.oninput=()=>{audio.currentTime=+range.value;paint(true)}
  audio.onseeked=()=>paint(true)
  window.addEventListener('resize',fit)
  document.addEventListener('keydown',e=>{
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();button.click()}
  })
  fit()
  button.disabled=false
  button.textContent='▶　음악과 함께 보기'
}
screen(MEDIA).catch(()=>{document.querySelector('#start').textContent='그림을 읽을 수 없습니다.'})
