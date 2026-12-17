import {deck} from '../../music/deck.mjs'
import score from '../../music/deck.json' with {type:'json'}

const {PI,sin,cos,min,max}=Math
const tau=2*PI
const ramp=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const strings=[55,59,64] // G, B and high E in standard tuning.

// Pick a compact inversion for the fretting hand, close to the middle of the neck.
export function voicing(notes){
 let best=Infinity,shape
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  if(i===j)continue
  const frets=[i,j,3-i-j].map((k,s)=>(notes[k]+72-strings[s])%12)
  const center=(frets[0]+frets[1]+frets[2])/3
  const cost=max(...frets)-min(...frets)+.52*Math.abs(center-5.5)+frets.filter(n=>!n).length
  if(cost<best){best=cost;shape={frets,center}}
 }
 return shape
}
const phrases=[],melody=new Map()
deck(score,(_,pitch,at,length,level,pan,role)=>{
 if(role==='melody')melody.set(at,{length,level})
},(at,notes)=>{phrases[at/2]=voicing(notes)})

// Cue the hands from the playhead so seeking or a slow frame cannot shift the music.
function scored(time){
 const beat=time*score.bpm/60%(phrases.length*2)
 const index=Math.floor(beat/2),u=beat/2-index
 const current=phrases[index],next=phrases[(index+1)%phrases.length]
 const fret=current.center+(next.center-current.center)*ramp((u-.73)/.23)
 const lead=melody.get(2*index)
 const soft=beat>=90*score.bpm/60&&beat<120*score.bpm/60
 const emphasis=lead?min(1,.53+lead.level*.44+lead.length*.16):.44
 return gesture(beat/2,fret,emphasis*(soft?.62:1))
}
function gesture(beats,fret,strength){
 const phase=beats*tau,window=beats%8
 const listen=ramp((window-5.7)/.7)*(1-ramp((window-7.44)/.56))
 // Cross the strings on the pulse, then make a slower return.
 const sweep=phase+.42*sin(phase)
 const stroke=-sin(sweep)*strength*(1-listen)+.13*listen
 const ring=max(0,cos(phase))**5*strength*(1-listen)
 return {phase,listen,stroke,ring,fret}
}

// For live input, keep a single prominent pitch across a slow pulse.
// Without a signal the hand stays in a neutral position.
function nearFret(note,previous){
 let best=Infinity,pos=previous
 for(const open of strings){
  const fret=(note-open+72)%12
  if(fret<3||fret>9)continue
  const cost=Math.abs(fret-previous)+.35*Math.abs(fret-6)
  if(cost<best){best=cost;pos=fret}
 }
 return pos
}
export function relaxed(){
 let beats=0,previous=null,step=2,pending=2,age=0,source
 let fret=6,target=6
 return ({playing,dt,phase,live,bpm,songTime,sourceId,liveKey})=>{
  if(!live&&Number.isFinite(songTime)){
   previous=null
   return scored(songTime)
  }
  if(!playing||!Number.isFinite(phase)){
   previous=null
   return gesture(beats,fret,0)
  }
  const wanted=bpm>0?Math.max(1,Math.ceil(bpm/84)):2
  if(previous===null||source!==sourceId){
   previous=phase;step=pending=wanted;age=0;source=sourceId
   target=liveKey>=0?nearFret(liveKey,fret):6
  }
  if(pending!==wanted){age=0;pending=wanted}
  age+=dt
  if(age>1.8)step=pending
  const delta=phase-previous
  previous=phase
  const elapsed=delta>=0&&delta<=Math.max(.6,dt*6)?delta/step:dt
  const last=Math.floor(beats)
  beats+=min(dt*1.4,elapsed)
  if(Math.floor(beats)!==last&&liveKey>=0)target=nearFret(liveKey,fret)
  fret+=(target-fret)*(1-Math.exp(-dt*9))
  return gesture(beats,fret,.86)
 }
}

// Guests mostly eat. Look up for a bell answer or the crest of the bridge.
// The quieter fourth verse is deliberately left alone.
export function glances(bpm){
 let source,baseline,fast,elapsed,peak,count
 const weights=[0,0,0,0]
 const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
 const glance=(i,t)=>{weights[i]=ease(t/.51)*(1-ease((t-1.32)/.68))}
 return ({playing,live,sourceId,songTime,energy,bands,dt,quiet})=>{
  weights.fill(0)
  if(!playing||quiet||!live||!bands){
   baseline=undefined
   if(playing&&!quiet&&!live){
    const beat=songTime*bpm/60,round=Math.floor(beat/64)
    const since=b=>(beat%64-b)*60/bpm
    if(round===0||round===6)glance(round===0?2:0,since(8))
    if(round!==3){
     glance([1,3,0,2,2,1,3][round%7],since(42))
     if(round===2||round===6)glance(round===2?3:2,since(42)-.54)
    }
   }
   return weights
  }
  // A sustained lift above the recent level, not every kick or a timer.
  if(source!==sourceId||baseline===undefined){
   source=sourceId;baseline=fast=energy;elapsed=count=0;peak=-Infinity
  }
  elapsed+=dt
  fast+=(energy-fast)*(1-Math.exp(-dt/.28))
  baseline+=(energy-baseline)*(1-Math.exp(-dt/5))
  if(elapsed>4&&elapsed-peak>14&&fast>max(.36,baseline*1.24,baseline+.115)){
   peak=elapsed;count++
  }
  const listener=[0,2,1,3][count%4]
  glance(listener,elapsed-peak)
  if(count%3===0)glance((listener+1)%4,elapsed-peak-.58)
  return weights
 }
}
