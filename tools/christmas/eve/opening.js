import {decode} from '../../../src/infrastructure/living.js'

// Decode during the original painting. Leave the loop on the audio clock
// and keep it independent of the animation and the camera presets.
export function carol(url,button){
  let audio,source,buffer,started=false,wanted=true,failed=false
  const icon=button.querySelector('span')
  function status(){
    const playing=!!source&&audio.state==='running'
    const blocked=started&&wanted&&audio?.state==='suspended'
    document.body.toggleAttribute('data-silent',blocked)
    button.setAttribute('aria-pressed',started?playing:wanted)
    icon.textContent=failed?'!':playing?'Ⅱ':!started&&wanted?'♫':'▶'
    button.title=failed?'음악을 재생할 수 없습니다. 다시 시도':!started?
      (wanted?'입장할 때 음악 끄기':'입장할 때 음악 켜기'):
      (playing?'음악 일시정지':'음악 재생')
    button.setAttribute('aria-label','The First Noel · '+button.title)
  }
  function fail(){
    failed=true
    status()
  }
  function sync(){
    if(started&&wanted&&audio&&!source&&buffer&&audio.state!=='closed'){
      source=audio.createBufferSource()
      source.buffer=buffer
      source.loop=true
      const gain=audio.createGain()
      gain.gain.setValueAtTime(0,audio.currentTime)
      gain.gain.linearRampToValueAtTime(1,audio.currentTime+.8)
      source.connect(gain).connect(audio.destination)
      source.start()
    }
    status()
  }
  function prepare(){
    failed=false
    try{
      if(!audio){
        audio=new AudioContext()
        audio.onstatechange=status
      }
      decode(audio,url).then(result=>{buffer=result;sync()}).catch(fail)
      status()
    }catch{fail()}
  }
  function unlock(){
    if(wanted&&audio?.state==='suspended')audio.resume().catch(fail)
  }
  function interact(event){
    if(!event.isTrusted||button.contains(event.target)||event.ctrlKey||event.metaKey||event.altKey)return
    unlock()
  }
  for(const name of ['pointerdown','touchend','keydown'])document.addEventListener(name,interact,{capture:true})
  button.onclick=()=>{
    if(failed){
      wanted=true
      prepare()
    }else if(started&&wanted&&audio?.state==='suspended'){
      unlock()
      return
    }else wanted=!wanted
    if(wanted)unlock()
    else if(audio?.state==='running')audio.suspend().catch(fail)
    sync()
  }
  window.addEventListener('pagehide',event=>{
    if(event.persisted)audio?.suspend()
    else audio?.close()
  })
  prepare()
  function startMusic(){
    if(started)return
    started=true
    unlock()
    sync()
  }
  // Two soft low knocks and one bright tap on eighth notes of the carol.
  function knock(){
    if(!wanted||!source||audio.state!=='running')return
    const mix=audio.createGain()
    mix.connect(audio.destination)
    const now=audio.currentTime
    for(const [i,note] of [147,147,587].entries()){
      const at=now+i*30/110
      const sound=audio.createOscillator(),envelope=audio.createGain()
      sound.type=i===2?'triangle':'sine'
      sound.frequency.setValueAtTime(note*1.4,at)
      sound.frequency.exponentialRampToValueAtTime(note,at+.055)
      envelope.gain.setValueAtTime(0,at)
      envelope.gain.linearRampToValueAtTime(i===2 ? .045 : .12,at+.006)
      envelope.gain.exponentialRampToValueAtTime(.0001,at+.17)
      sound.connect(envelope).connect(mix)
      sound.start(at)
      sound.stop(at+.18)
      if(i===2)sound.onended=()=>mix.disconnect()
    }
    return ()=>mix.disconnect()
  }
  return {startMusic,knock}
}

// Count only visible time after the original has decoded and had a paint.
export async function holdOriginal(image,progress,ms=3000){
  try{await image.decode()}catch{return}
  await new Promise(requestAnimationFrame)
  await new Promise(done=>{
    let elapsed=0,previous
    const reset=()=>{previous=undefined}
    document.addEventListener('visibilitychange',reset)
    function tick(now){
      if(!document.hidden){
        if(previous!==undefined)elapsed+=now-previous
        previous=now
        progress.style.transform='scaleX('+Math.min(1,elapsed/ms)+')'
      }
      if(elapsed<ms)return requestAnimationFrame(tick)
      document.removeEventListener('visibilitychange',reset)
      done()
    }
    requestAnimationFrame(tick)
  })
}
