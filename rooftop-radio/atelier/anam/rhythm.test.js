import {test} from 'node:test'
import assert from 'node:assert/strict'
import {glances,relaxed,voicing} from './rhythm.js'
import {deck} from '../../music/deck.mjs'
import score from '../../music/deck.json' with {type:'json'}

test('the guitar takes breaks and keeps an unhurried tempo even at 200 bpm',()=>{
 for(const bpm of [70,128,168,200]){
  const play=relaxed()
  let pauses=0,last=0
  for(let i=0;i<20*40;i++){
   const f=play({dt:1/40,phase:i*bpm/2400,bpm,playing:true,live:true})
   assert.ok(f.phase>=last&&f.phase-last<=Math.PI*2*1.4/40+1e-8)
   if(f.listen>.95)pauses++
   last=f.phase
  }
  assert.ok(pauses>20)
 }
})
test('only occasional glances in the arrangement, never all four or during the quiet verse',()=>{
 const watch=glances(score.bpm)
 const totals=[0,0,0,0]
 for(let i=0;i<score.seconds*20;i++){
  const t=i/20,w=watch({playing:true,live:false,songTime:t})
  assert.ok(w.filter(Boolean).length<=2)
  if(t>=90&&t<120)assert.ok(!w.some(Boolean))
  w.forEach((a,k)=>totals[k]+=a/20)
 }
 assert.ok(totals.every(n=>n>0&&n<score.seconds*.05))
})
test('live listening needs measured audio and a new lift with time between peaks',()=>{
 const watch=glances(score.bpm)
 function sample(energy,overrides={}){
  return watch({energy,dt:.1,playing:true,live:true,bands:[1],sourceId:1,...overrides}).some(Boolean)
 }
 for(let i=0;i<60;i++)assert.ok(!sample(.2))
 assert.ok(sample(.96)||sample(.96)||sample(.96))
 for(let i=0;i<35;i++)sample(.2)
 for(let i=0;i<20;i++)assert.ok(!sample(.96))
 for(let i=0;i<110;i++)sample(.2)
 assert.ok(sample(.96)||sample(.96)||sample(.96))
 assert.ok(!sample(.9,{sourceId:2}))
 assert.ok(!sample(.9,{bands:null}))
 assert.ok(!sample(.9,{playing:false}))
})

test('the fretting hand follows every scored triad, including transpositions, on seek and loop',()=>{
 const play=relaxed(),chords=[]
 deck(score,()=>{},(beat,notes)=>chords.push({beat,notes}))
 assert.equal(chords.length,score.seconds*score.bpm/120)
 const at=songTime=>play({live:false,playing:true,songTime})
 for(const {beat,notes} of chords.reverse()){
  const {frets,center}=voicing(notes)
  const pitches=frets.map((f,i)=>(f+[55,59,64][i])%12)
  assert.deepEqual(pitches.sort(),notes.map(n=>n%12).sort())
  const cue=at(beat*60/score.bpm)
  assert.ok(Math.abs(cue.fret-center)<1e-6)
  assert.ok(beat%16===14?cue.ring===0:cue.ring>0)
 }
 assert.notEqual(at(60).fret,at(0).fret)
 assert.deepEqual(at(0),at(score.seconds))
 assert.ok(at(.11).stroke<0&&at(.82).stroke>0)
 assert.ok(at(90).ring<at(0).ring)
})
test('live guitar samples detected notes on the slow pulse, never on every frame',()=>{
 const play=relaxed()
 const frame=(i,key)=>play({dt:.025,live:true,playing:true,phase:i/20,bpm:120,liveKey:key})
 const initial=frame(0,65).fret
 for(let i=1;i<40;i++)assert.equal(frame(i,69).fret,initial)
 assert.notEqual(frame(40,69).fret,initial)
 const noPitch=relaxed()
 for(let i=0;i<100;i++)assert.equal(noPitch({dt:.025,playing:true,live:true,phase:i/20,liveKey:-1}).fret,6)
})
