import test from 'node:test'
import assert from 'node:assert/strict'
import {lunarPhase} from '../tools/radio/moon.js'
import {band} from '../tools/radio/stage.js'
import {phrases} from '../tools/radio/singer.js'
import {pitchColumn,columns,readBands,ripples} from '../tools/radio/spectrum.js'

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

test('두 음이 서로 다른 전구에서 시작해 좌우로 퍼지며 한 박자 뒤 사라진다',()=>{
 const bins=new Float32Array(2048).fill(-Infinity)
 bins[10]=-22;bins[160]=-20
 const bands=readBands(bins,40960,new Float32Array(columns))
 assert.deepEqual([...bands.keys()].filter(i=>bands[i]),[pitchColumn(100),pitchColumn(1600)])
 const {lamps,pose}=band()
 const {glow,power}=lamps.userData
 const cable=k=>power.array[glow.findIndex(g=>g[5]==='cable'&&g[6]===k)]
 const tick=()=>pose({phase:1,dt:.025,time:1,beat:0,energy:.8,bass:.9,high:.8,key:65,playing:true,spread:true,bands,bpm:120})
 const k=pitchColumn(100)
 tick()
 assert.ok(cable(k)>.95&&cable(k)<.97)
 assert.equal(cable(pitchColumn(1600)),cable(k))
 assert.equal(cable(k+1),0)
 for(let i=0;i<4;i++)tick()
 assert.ok(cable(k+1)>.5&&cable(k+1)<1)
 assert.equal(cable(k-1),cable(k+1))
 assert.ok(cable(k+2)<cable(k+1))
 for(let i=0;i<18;i++)tick()
 assert.ok(power.array.every(v=>v===0))
})

test('BPM이 두 배면 파문과 잔광도 같은 거리를 두 배 빠르게 진행한다',()=>{
 const slow=ripples(),fast=ripples(),tone=new Float32Array(columns)
 tone[14]=1
 const step=()=>{
  slow.update(.025,60,tone,true,true,false,true)
  fast.update(.0125,120,tone,true,true,false,true)
 }
 step()
 tone.fill(0)
 for(let i=1;i<=40;i++){
  step()
  assert.deepEqual(slow.height,fast.height)
  assert.deepEqual(slow.peak,fast.peak)
  if(i===12)assert.ok(slow.peak[14]>slow.height[14])
 }
 assert.ok(fast.height.every(v=>v===0))
 assert.ok(fast.peak.every(v=>v===0))
})

test('무대 가장자리는 저음에 반응하고 트리 조명은 고정된다',()=>{
 const sample=(bass,high,opts={})=>{
  const {lamps,pose}=band()
  const {glow,power}=lamps.userData
  assert.ok(!glow.some(g=>g[5]==='tree'))
  const bands=new Float32Array(columns).fill(1)
  for(let i=0;i<4;i++)pose({bands,dt:.02,time:1,phase:1,beat:1,energy:1,bass,high,key:64,playing:true,...opts})
  return group=>Math.max(...power.array.filter((v,i)=>glow[i][5]===group))
 }
 const low=sample(1,0),high=sample(0,1)
 assert.ok(low('edge')>high('edge'))
 assert.equal(high('edge'),sample(0,0)('edge'))
 assert.ok(low('led')>0)
 assert.ok(sample(1,1,{quiet:true})('cable')<.3*low('cable'))
 assert.equal(sample(1,1,{lights:false})('led'),0)
 assert.equal(sample(1,1,{lights:false})('cable'),0)
 assert.equal(sample(1,1,{playing:false})('edge'),0)
})

test('옥상 시계는 음악 재생, 집중 모드와 무관하게 현지 시각을 표시한다',()=>{
 const {hands,pose}=band()
 const frame={dt:.025,time:0,phase:0,beat:0,bass:0,energy:0,high:0,key:-1,playing:false}
 const check=(h,m,s)=>{
  for(const [hand,deg] of [[hands.hour,h],[hands.minute,m],[hands.second,s]]){
   assert.ok(Math.abs(hand.rotation.z+deg*Math.PI/180)<1e-8)
  }
 }
 pose({...frame,now:new Date(2026,11,16,15,30,30).getTime()})
 check(105.25,183,180)
 pose({...frame,time:600,playing:true,quiet:true,now:new Date(2026,11,16,23,59,59).getTime()})
 check(360-1/120,359.9,354)
 pose({...frame,now:new Date(2026,11,17,0,0,0).getTime()})
 check(0,0,0)
 pose({...frame,now:new Date(2026,11,17,12,0,0).getTime()})
 check(0,0,0)
})

test('기본 설정에서는 해당 음역만 밝아지고 옆 전구로 번지지 않는다',()=>{
 const tone=new Float32Array(columns),eq=ripples()
 tone[11]=.5
 eq.update(0,120,tone,true,true,false)
 eq.update(.1,120,tone,true,true,false)
 assert.ok(eq.height[11]>0)
 assert.ok(eq.peak.every((v,i)=>i===11||v===0))
})

test('파문을 끄면 옆 전구의 잔광까지 꺼지고 본래 음역의 조명은 유지된다',()=>{
 const tone=new Float32Array(columns),eq=ripples()
 tone[11]=.5
 eq.update(0,120,tone,true,true,false,true)
 assert.ok(Math.abs(eq.height[11]-.48)<.001)
 eq.update(.1,120,tone,true,true,false,true)
 assert.ok(eq.peak[10]>0)
 eq.update(.01,120,tone,true,true,false,false)
 assert.ok(eq.height[11]>0)
 assert.equal(eq.height[10],0)
 assert.equal(eq.peak[12],0)
})

test('미 해군천문대의 2026년 12월 기준 시각에 달의 밝은 비율이 일치한다',()=>{
 for(const [date,fraction] of [['09T00:52',0],['17T05:42',.5],['24T01:28',1],['30T18:59',.5]]){
  const {fraction:actual}=lunarPhase(Date.parse('2026-12-'+date+'Z'))
  assert.ok(Math.abs(actual-fraction)<.015)
 }
})

test('같은 시각 서울과 시드니의 달은 위상이 비슷하고 밝은 쪽의 방향이 다르다',()=>{
 const now=Date.parse('2026-12-17T05:42Z')
 const a=lunarPhase(now),b=lunarPhase(now,{lat:-33.87,lon:151.21})
 assert.ok(Math.abs(a.fraction-b.fraction)<.02)
 assert.ok(Math.abs(a.angle-b.angle)>.5)
})
