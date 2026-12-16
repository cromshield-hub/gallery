import {peakBin} from './floor.js'

// Logarithmic pitch axis, with each end clamped to the last visible bulb.
export const columns=33
export const rows=7
// Leave headroom for loud attacks rather than clipping at 76% input.
const gain=.96
export const pitchColumn=hz=>Math.max(0,Math.min(columns-1,Math.round(4*Math.log2(hz/50))))

// Use spectral peaks so one sustained note doesn't light its whole FFT lobe.
export function readBands(db,rate,out){
 out.fill(0)
 const step=rate/(2*db.length)
 for(let i=Math.max(1,Math.ceil(36/step));i<db.length-1&&i*step<14000;i++){
  const v=db[i]
  if(!(v>-80&&v>=db[i-1]&&v>db[i+1]))continue
  const k=pitchColumn(peakBin(db,i)*step)
  const level=(v+67+Math.max(0,k-14)*.6)/41
  if(level>out[k])out[k]=Math.min(1,level)
 }
 return out
}

// The envelope and travel times are in beats. Each new note launches its
// own pair of fronts. A ring of recent impulses keeps the work bounded.
export function ripples(){
 const height=new Float32Array(columns),peak=height.slice(),hold=height.slice()
 const last=height.slice(),since=height.slice().fill(1)
 const current=new Int16Array(columns)
 const waves=Array.from({length:columns*8},()=>({age:1}))
 let cursor=0,tempo=110,spreading=false
 function update(dt,bpm,bands,playing,enabled,quiet,spread=false){
  if(spreading!==spread){
   // Clear latched neighbouring peaks immediately when the effect is switched off.
   peak.fill(0);hold.fill(0);spreading=spread
  }
  if(bpm>0)tempo=bpm
  const step=dt*tempo/60,active=playing&&enabled
  height.fill(0)
  for(const wave of waves)if(wave.age<1)wave.age+=step
  for(let k=0;k<columns;k++){
   const v=active?bands?.[k]||0:0
   since[k]+=step
   const rise=v-last[k]
   if(v>.14&&rise>.07&&since[k]>=.16){
    current[k]=cursor
    const wave=waves[cursor]
    cursor=(cursor+1)%waves.length
    wave.age=0;wave.column=k
    wave.gain=gain*v*Math.min(1,.68+1.45*rise)
    since[k]=0
   }else if(since[k]<.16&&rise>0){
    // The first spectrum frame often sees only the beginning of the attack.
    const wave=waves[current[k]]
    wave.gain=Math.max(wave.gain,gain*v)
   }
   last[k]=v
  }
  if(!enabled){
   for(const wave of waves)wave.age=1
   peak.fill(0);hold.fill(0);since.fill(1)
   return
  }
  for(const {age,column,gain} of waves){
   if(age>=1)continue
   for(let d=0;d<=(spread?5:0);d++){
    const t=age-d*.098
    if(t<0)break
    const attack=d===0?1:Math.min(1,t/.085)
    const strength=gain*attack*(.72**d)*Math.exp(-2.5*Math.max(0,t-.10))*(1-age**4)
    if(column>=d)height[column-d]=Math.max(height[column-d],strength)
    if(column+d<columns)height[column+d]=Math.max(height[column+d],strength)
   }
  }
  for(let i=0;i<columns;i++){
   if(quiet)height[i]*=.24
   if(height[i]>peak[i]){
    peak[i]=height[i];hold[i]=.22
   }else{
    hold[i]-=step
    if(hold[i]<=0)peak[i]=Math.max(height[i],peak[i]-step*1.6)
   }
  }
 }
 return {height,peak,update}
}
