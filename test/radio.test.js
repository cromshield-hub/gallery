import test from 'node:test'
import assert from 'node:assert/strict'
import {band} from '../tools/radio/stage.js'
import {phrases} from '../tools/radio/singer.js'

function sample(quiet=false){
 const {performers:[lead],pose}=band()
 const {torso,legs,eyes,mouth,mic,arms,forearms}=lead
 const frames=[]
 for(let tick=0;tick<=80*24;tick++){
  const phase=tick/24
  pose({phase,dt:.44/24,time:phase*.44,beat:Math.exp(-5.3*(phase%1)),energy:.65,
    bass:.35,high:.2,playing:true,quiet,key:69})
  const feet=legs.map(l=>l.foot.position.y)
  for(const foot of feet)assert.ok(foot>=0)
  for(const part of [torso,mic,arms[1],forearms[1],eyes,mouth]){
   assert.ok([...part.position,...part.quaternion,...part.scale].every(Number.isFinite))
  }
  frames.push({y:torso.position.y,air:Math.min(...feet),yaw:torso.rotation.y,open:mouth.scale.y})
 }
 return frames
}

test('옥상 보컬은 20개 악구에 걸쳐 회전과 착지, 낮은 자세를 연결한다',()=>{
 assert.equal(new Set(phrases).size,20)
 const frames=sample()
 const section=index=>frames.slice(index*96,(index+1)*96)
 const jumpCount=i=>section(i).filter((f,j,a)=>f.air>0&&a[j-1]?.air===0).length
 assert.ok(section(3).some(f=>f.yaw>6))
 assert.equal(jumpCount(5),1)
 assert.equal(jumpCount(16),2)
 assert.ok(section(8).some(f=>f.y<.63))
 assert.ok(frames.some(f=>f.open>1.5))
 for(let i=0;i<20;i++){
  if(i!==5&&i!==16)assert.ok(section(i).every(f=>f.air===0))
  assert.equal(frames[i*96].air,0)
 }
})

test('집중 모드에서는 발을 지면에 두고 큰 회전을 생략한다',()=>{
 assert.ok(sample(true).every(f=>!f.air&&Math.abs(f.yaw)<1))
})

import {groove} from '../tools/radio/groove.js'
import {detect} from '../tools/radio/floor.js'

test('입력에서 박자를 추정하고 네 박자 경계에서만 안무를 바꾼다',()=>{
 for(const bpm of [80,100,120,128,160]){
  const update=groove()
  let previous
  const actions=new Set()
  for(let i=0;i<960;i++){
   const now=i/40
   const frame=update(now,i===0||Math.floor(now*bpm/60)!==Math.floor((i-1)/40*bpm/60)?1:0,.9,.92,60,false)
   if(previous){
    assert.ok(frame.phase>=previous.phase)
    if(frame.action!==previous.action)assert.notEqual(Math.floor(frame.phase/4),Math.floor(previous.phase/4))
   }
   actions.add(frame.action)
   previous=frame
  }
  assert.ok(Math.abs(previous.bpm-bpm)<=2)
  assert.ok(actions.has(5)&&actions.has(3))
  const stopped=update(27,0,0,0,-1,false)
  assert.equal(stopped.bpm,0)
  assert.equal(stopped.phase,previous.phase)
 }
})

test('같은 고음이 이어질 때만 고음 자세를 선택하고 집중 모드에서는 큰 동작을 피한다',()=>{
 for(const [quiet,vary] of [[false,false],[true,false],[false,true]]){
  const update=groove(),actions=new Set()
  for(let i=0;i<800;i++){
   const {action}=update(i/40,i%20===0?1:0,.9,.96,vary?68+(i%2):69,quiet)
   actions.add(action)
  }
  assert.equal(actions.has(18),!quiet&&!vary)
  if(quiet)assert.ok(![5,3,16].some(a=>actions.has(a)))
 }
})

test('분석한 음에 맞춰 앞 건반이 눌렸다가 소리가 멎으면 제자리로 돌아온다',()=>{
 const {keyboard,pose}=band()
 const spectrum=new Float32Array(2048).fill(-120)
 assert.equal(detect(spectrum,44100,4096),-1)
 spectrum[41]=-15
 const key=detect(spectrum,44100,4096)
 assert.equal(key,69)
 const frame={phase:0,time:0,dt:.08,energy:.8,beat:.9,bass:.7,high:.5,key,playing:true}
 pose(frame)
 const down=keyboard.filter(k=>k.key.position.y<k.y)
 assert.deepEqual(down.map(k=>k.n),[69])
 for(let i=0;i<8;i++)pose({...frame,playing:false})
 assert.ok(down[0].depth<.00001)
})
