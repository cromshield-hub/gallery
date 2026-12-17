import assert from 'node:assert/strict'
import test from 'node:test'
import {concept} from '../src/big/stage.js'
import {bpm,seconds,motion} from '../src/big/steps.js'
import {deck} from '../music/deck.mjs'
import score from '../music/deck.json' with {type:'json'}

const scene=concept()
const {paths,keyboard,performers}=scene
const pose=beat=>scene.pose({time:0,songTime:beat*60/bpm})

test('Big Radio의 두 파트는 실제 편곡의 음을 밟고 착지한 건반을 누른다',()=>{
 const notes=new Set()
 deck(score,(_,pitch,at)=>notes.add(Math.round(at*2)+':'+pitch%12))
 assert.equal(keyboard.length,34)
 for(const [i,steps] of paths.entries()){
  assert.ok(steps.length>300)
  for(const {n,at,foot} of steps){
   assert.ok(notes.has(at*2+':'+n%12))
   assert.ok(at>=0&&at<seconds*bpm/60)
   const {lit,key,y}=keyboard[n-48]
   const shoe=performers[i].legs[foot].ankle.position
   pose(at)
   assert.equal(lit.scale.x,1)
   assert.equal(shoe.x,key.position.x)
   assert.equal(shoe.y,y)
   pose(at+.072)
   assert.ok(key.position.y<y-.075)
   assert.equal(shoe.y,key.position.y)
  }
 }
})

test('전곡에서 두 사람과 각 발이 서로 교차하지 않고 관절의 길이가 유지된다',()=>{
 for(let frame=0;frame<=seconds*bpm/60*16;frame++){
  const beat=frame/16
  const steps=paths.map((p,i)=>motion(p,beat,i))
  assert.ok(steps[1].feet[0].x-steps[0].feet[1].x>.75)
  for(const [i,d] of performers.entries()){
   const {feet}=steps[i]
   assert.ok(feet[1].x-feet[0].x>.44)
   d.pose(beat*60/bpm,steps[i])
   for(const {thigh,calf} of d.legs){
    assert.ok(Math.abs(thigh.scale.y-.785)<1e-6)
    assert.ok(Math.abs(calf.scale.y-.785)<1e-6)
   }
  }
 }
})

test('뒤로 탐색해도 같은 시점에는 같은 건반과 춤 자세를 복원한다',()=>{
 function sample(beat){
  pose(beat)
  return [keyboard.map(k=>[k.key.position.y,k.lit.scale.x]),performers.map(d=>[
   ...d.hips.position,...d.head.quaternion,...d.arms[1].shoulder.quaternion,...d.legs[0].ankle.position
  ])]
 }
 const a=sample(41.2)
 assert.notDeepEqual(sample(301.68),a)
 sample(0)
 assert.deepEqual(sample(41.2),a)
})

test('실시간 듀엣은 입력이 없으면 건반을 켜지 않고 감지한 음만 예고한 뒤 밟는다',()=>{
 const run=(phase,liveKey=-1,sourceId=1)=>scene.pose({
  live:true,playing:true,sourceId,phase,liveKey,time:phase/2,attack:0
 })
 const lit=()=>keyboard.filter(k=>k.lit.scale.x===1)
 run(0)
 run(3)
 assert.equal(lit().length,0)
 for(let i=0;i<48;i++){
  const note=48+i%27
  run(4+i,note)
  const [cue]=lit()
  assert.equal(lit().length,1)
  assert.equal(cue.n%12,note%12)
  assert.equal(cue.key.position.y,cue.y)
  run(4+i+.572,note)
  assert.ok(cue.key.position.y<cue.y-.075)
  assert.ok(performers[i%2].legs.some(leg=>leg.ankle.position.x===cue.x&&leg.ankle.position.y===cue.key.position.y))
 }
 run(52,-1,2)
 assert.equal(lit().length,0)
})
