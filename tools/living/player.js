const byId=id=>document.getElementById(id)
const canvas=byId('painting'), ctx=canvas.getContext('2d',{alpha:false})
const picture=new Image()
const hosted=typeof switchPainting==='function'
let study=hosted
let paint, frame, clock, master, muted=true, original=false
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let running=false
const levels={}
const prepared=new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([composer],{type:'text/javascript'}))
  const worker=new Worker(url)
  URL.revokeObjectURL(url)
  worker.onmessage=({data})=>{
    worker.terminate()
    if(data.error)reject(new Error(data.error))
    else resolve(data.audio)
  }
  worker.onerror=event=>{
    worker.terminate()
    reject(new Error(event.message))
  }
  worker.postMessage(bank)
  bank.length=0
})
prepared.catch(showError)
const storageKey='river-gallery.violin.effects.v1'
let selected=settings()
try{selected=settings(JSON.parse(localStorage.getItem(storageKey)))}catch{byId('save-note').hidden=false}
let active=enabledEffects(selected)

function volume(id){
  return id==='dog'&&!active.dog?0:byId(id).value/100
}

function applySettings(save=true){
  active=enabledEffects(selected)
  for(const [id,,,parent] of effects){
    const box=byId('fx-'+id)
    box.disabled=!!parent&&!active[parent]
    box.checked=active[id]
  }
  byId('count').textContent=effects.filter(([id])=>active[id]&&(!study||!unsupported.includes(id))).length+' / '+(effects.length-(study?unsupported.length:0))
  byId('dog').disabled=!active.dog
  if(levels.dog)levels.dog.gain.setTargetAtTime(volume('dog'),clock.currentTime,.018)
  if(!save)return
  try{localStorage.setItem(storageKey,JSON.stringify(selected))}
  catch{byId('save-note').hidden=false}
  if(original){original=false;refresh()}
  else if(paint&&!running)draw()
}
for(const [id,label] of effects){
  const row=document.createElement('label')
  const box=document.createElement('input')
  box.type='checkbox'
  box.id='fx-'+id
  box.onchange=()=>{selected[id]=box.checked;applySettings()}
  row.append(box,label)
  byId('effect-list').append(row)
}
byId('reset').onclick=()=>{selected=settings();applySettings()}
applySettings(false)
const transport=new Transport([cycle],()=>performance.now()/1000,true)
const time=()=>transport.time

function surface(w,h) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}

function draw() {
  if(!paint) return
  paint(ctx,time(),original,active)
  if(running) frame=requestAnimationFrame(draw)
}

function refresh() {
  cancelAnimationFrame(frame)
  transport.set('paused',paused||!paint)
  transport.set('original',original)
  transport.set('hidden',document.hidden)
  running=transport.running
  if(clock) {
    if(running) clock.resume().catch(showError)
    else clock.suspend().catch(showError)
  }
  byId('pause').textContent=paused||original?'이어 보기':'일시정지'
  byId('compare').textContent=original?'움직임 보기':study?'정지 그림':'원작 보기'
  byId('compare').setAttribute('aria-pressed',original)
  byId('listen').setAttribute('aria-pressed',!muted)
  byId('listen').textContent=muted?'♫  소리 켜기':original||paused?'♫  이어 듣기':'♫  소리 끄기'
  draw()
}

function showError(err) {
  byId('error').textContent='재생 오류 · '+err.message
  console.error(err)
}

function createSound(audio,tracks) {
  // Match the device rate once, so each wrap lands on an integer output frame.
  const output=audio.createGain()
  output.gain.value=0
  output.connect(audio.destination)
  const sources=[]
  for(const {id,rate,pcm} of tracks) {
    const buffer=audio.createBuffer(1,periods[id]*audio.sampleRate,audio.sampleRate)
    const channel=buffer.getChannelData(0)
    for(let i=0;i<channel.length;i++){
      const at=i*rate/audio.sampleRate, k=Math.floor(at), f=at-k
      channel[i]=(pcm[k]*(1-f)+pcm[(k+1)%pcm.length]*f)/32768
    }
    const source=audio.createBufferSource()
    source.buffer=buffer
    source.loop=true
    const gain=audio.createGain()
    gain.gain.value=volume(id)
    levels[id]=gain
    const pan=audio.createStereoPanner()
    pan.pan.value=({violin:0,bell:-.38,wind:.12,dog:.43})[id]
    source.connect(gain).connect(pan).connect(output)
    sources.push(source)
  }
  // Join at the current stroke without jumping back to the beginning of the painting.
  transport.useClock(()=>audio.currentTime)
  const position=transport.offset,anchor=transport.epoch
  for(const source of sources) source.start(anchor,position%source.buffer.duration)
  master=output
  clock=audio
  tracks.length=0
}

async function listen() {
  if(byId('listen').disabled)return
  let audio
  try {
    if(!clock){
      audio=new AudioContext({latencyHint:'interactive'})
      byId('listen').disabled=true
      byId('listen').textContent='♫  연주 준비 중'
      await audio.resume()
      createSound(audio,await prepared)
    }
    muted=!muted && !paused && !original
    if(!muted) original=paused=false
    master.gain.setTargetAtTime(muted?0:1,clock.currentTime,.04)
    refresh()
  } catch(err){
    if(audio)audio.close()
    byId('listen').textContent='♫  소리 켜기'
    showError(err)
  } finally {byId('listen').disabled=false}
}

let timer
function reveal() {
  document.body.classList.remove('quiet')
  clearTimeout(timer)
  if(document.body.classList.contains('focus')) timer=setTimeout(()=>document.body.classList.add('quiet'),2700)
}
async function full() {
  const focus=document.body.classList.toggle('focus')
  byId('full').textContent=focus?'돌아가기':'전체 화면'
  reveal()
  if(!focus && document.fullscreenElement) await document.exitFullscreen()
  else if(focus) {
    try{ await document.documentElement.requestFullscreen() }
    catch { /* A browser without the API can still use the fitted canvas. */ }
  }
}

document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement){
    document.body.classList.remove('focus','quiet')
    byId('full').textContent='전체 화면'
  }
})
document.addEventListener('visibilitychange',refresh)
for(const name of ['pointermove','pointerdown','keydown'])document.addEventListener(name,reveal)
document.addEventListener('click',e=>{if(e.detail && e.target.tagName==='BUTTON')e.target.blur()})
byId('full').onclick=canvas.onclick=full
canvas.onkeydown=e=>{if(e.key==='Enter') full()}
byId('pause').onclick=()=>{paused=original?false:!paused;original=false;refresh()}
byId('compare').onclick=()=>{original=!original;refresh()}
byId('listen').onclick=listen
for(const slider of document.querySelectorAll('#mix input'))slider.oninput=()=>{
  if(levels[slider.id])levels[slider.id].gain.setTargetAtTime(volume(slider.id),clock.currentTime,.018)
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey) return
  if(e.key==='Escape' && document.body.classList.contains('focus')) {full();return}
  if(e.target.matches('input,summary,button'))return
  const target={Space:'pause',KeyM:'listen',KeyO:'compare',KeyF:'full'}[e.code]
  if(target){e.preventDefault();byId(target).click()}
})
byId('length').textContent=cycle/60+'분 주기'
picture.onload=()=>{
  try {
    study=hosted&&!picture.src.startsWith('blob:')
    if(hosted){
      byId('personal').hidden=false
      switchPainting(!study)
      applySettings(false)
      original=false
    }
    paint=study?createStudy(picture,surface):createScene(picture,surface)
    refresh()
    if(!clock) byId('listen').textContent='♫  음악과 함께 감상'
    document.body.dataset.ready='yes'
  } catch(err) {showError(err)}
}
picture.onerror=()=>showError(Error('도판을 열 수 없습니다.'))
if(hosted)bindLocalPicture()
picture.src=imageURL
