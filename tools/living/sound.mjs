import {notes,bass,periods,gust,runs,chimes} from './score.mjs'

const rate = 44100, tau = 2*Math.PI
const hz = pitch => 440 * 2**((pitch-69)/12)
const ramp = x => Math.sin(Math.min(1,Math.max(0,x))*Math.PI/2)**2
const rms = data => Math.sqrt(data.reduce((v,x)=> v+x*x,0)/data.length)

function recording({pitch,fundamental,samples}) {
  const wave=Float32Array.from(samples,v=>v/65536)
  // Preserve the performance inside each bow stroke, gently level the long crescendo.
  const block = 4410, gain = []
  for(let i=0;i<wave.length;i+=block) gain.push(1/Math.max(.001,rms(wave.subarray(i,i+block))))
  for(let i=0;i<wave.length;i++){
    const x=Math.max(0,i/block-.5), k=Math.floor(x), f=x-k
    wave[i] *= gain[k]*(1-f)+(gain[k+1]||gain[k])*f
  }
  return {wave,pitch,fundamental}
}

function compose(recordings) {
  const sources=recordings.map(recording)
  const score = new Float32Array(rate * periods.violin)
  notes.forEach(({time,pitch,duration},i)=>{
    const distance = s => Math.abs(s.pitch-pitch)
    const sample = sources.reduce((a,b)=>distance(a)<=distance(b)?a:b)
    const ratio = hz(pitch)/sample.fundamental
    const offset = Math.round(rate*(.28+.093*(i*7%12)))
    const level = (.077+.013*Math.cos(time*tau/12))*(time%3===0?1:.89)*(pitch>70?.86:1)
    const release = duration>=1.5?.34:.155
    let pos = offset
    for(let j=0;j<(duration+release)*rate;j++){
      const t=j/rate, k=Math.floor(pos), f=pos-k
      const v=sample.wave[k]*(1-f)+sample.wave[k+1]*f
      const shape = ramp(t/.085)*ramp((duration+release-t)/(release+.04))
      score[(time*rate+j)%score.length] += level*shape*v*(.84+.16*Math.sin(t*Math.PI/duration))
      pos+=ratio*(1-.012*Math.exp(-t*38))
    }
  })
  // Pizzicato accompaniment. Chords are intentionally open fifths.
  bass.forEach((root,bar)=>{
    for (const [beat,pitch,level] of [[0,root-12,.061],[1,root-5,.033],[2,root,.021]]) {
      if (beat===2 && bar%4===3) continue
      for(let i=0;i<rate*3;i++) {
        const t=i/rate, a=hz(pitch)*tau*t
        score[((bar*3+beat)*rate+i)%score.length] += level*ramp(t/.012)*Math.exp(-2.3*t)*
          (Math.sin(a)+.47*Math.sin(a*2.002)+.2*Math.sin(a*3)*Math.exp(-3*t))
      }
    }
  })
  // Circular convolution with short early reflections and a diffuse room tail.
  const room = score.slice()
  for(let i=0;i<48;i++){
    const delay = Math.floor(rate*(.038+i*.029+.009*Math.sin(i*17)))
    const gain = .096*Math.exp(-delay/rate*2.4)*(i%3===1?-1:1)
    for(let j=0;j<room.length;j++)room[(j+delay)%room.length]+=score[j]*gain
  }
  // Soften close microphone noise and carry the filter state across the repeat.
  let warm=0
  for(let i=-256;i<room.length;i++){
    const k=(i+room.length)%room.length
    warm+=.35*(room[k]-warm)
    if(i>=0)room[i]=warm
  }
  return room
}

function atmosphere() {
  let seed=971
  function noise(){seed=Math.imul(16807,seed)>>>0; return seed/2147483648-1}
  const wind = new Float32Array(periods.wind*24000)
  let rustle=0, low=0, air=0
  // Pre-roll one identical half-second tail to put the filters in steady state at the seam.
  const white=Float32Array.from(wind,noise)
  for(let i=-12000;i<wind.length;i++){
    const n = white[(i+wind.length)%wind.length], phase=tau*i/wind.length
    rustle+=.24*(n-rustle)
    air+=.046*(n-air)
    low+=.017*(n-low)
    if (i>=0) wind[i]=(.24+gust(phase))*(.27*(air-low)+.021*(rustle-air))
  }
  const bell = new Float32Array(periods.bell*22050)
  for(const [start,frequency,level] of chimes){
    for(let i=0;i<22050*10;i++){
      const t=i/22050, a=tau*frequency*t
      bell[start*22050+i]+=level*ramp(t/.026)*Math.exp(-.79*t)*
        (Math.sin(a)+.37*Math.sin(a*1.003)+.38*Math.sin(a*2.01)+.19*Math.sin(a*2.71)*Math.exp(-t))
    }
  }
  const dog = new Float32Array(periods.dog*22050)
  for (const [start,count,step] of runs) {
    for(let stride=1;stride<=count;stride++)for(const shift of [-.072,0]){
      let dust=0
      for(let i=0;i<3300;i++){
        const t=i/22050
        dust+=.38*(noise()-dust)
        dog[Math.round((start+stride*step+shift)*22050)+i]+=ramp(t/.009)*Math.exp(-31*t)*
          (.104*dust+.016*Math.sin(tau*(118-310*t)*t))
      }
    }
  }
  return {wind,bell,dog}
}

export function tracks(recordings) {
  return Object.entries({violin:compose(recordings),...atmosphere()}).map(([id,data])=>{
    const rate=data.length/periods[id]
    const peak=data.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
    if(!Number.isFinite(peak) || peak>=1 || peak<.01) throw Error(id+' peak '+peak)
    return {id,rate,pcm:Int16Array.from(data,x=>Math.round(x*32767))}
  })
}
