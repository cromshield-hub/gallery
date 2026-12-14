import {settings,enabledEffects,effects} from '../tools/living/effects.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {cycle,periods,notes,runs,gust} from '../tools/living/score.mjs'
import {bowPosition,dogPose,villagePose} from '../tools/living/scene.mjs'

test('모든 움직임과 음향의 첫 공통 주기는 84분이다',()=>{
  const divides=t=>Object.values(periods).flat().every(n=>t%n===0)
  assert.equal(cycle,5040)
  assert.ok(divides(cycle))
  for(let i=1;i<cycle;i++)assert.ok(!divides(i))
  assert.deepEqual(dogPose(0),dogPose(cycle))
  assert.deepEqual(bowPosition(0),bowPosition(cycle))
  assert.ok(Math.abs(gust(0)-gust(2*Math.PI))<1e-8)
})

test('76개 음과 활의 방향 전환이 일치하고 마지막 쉼표에서 같은 위치로 이어진다',()=>{
  assert.equal(notes.length,76)
  for(const [index,{time,duration}] of notes.entries()){
    const next=notes[index+1]?.time??periods.violin
    assert.ok(time+duration<=next)
    const travel=bowPosition(time).travel
    assert.equal(travel,index%2?31:-31)
    assert.equal(bowPosition(time+duration).travel,-travel)
    assert.equal(bowPosition(next).travel,-travel)
  }
})

test('눈밭의 발소리가 착지와 맞으며 끝에서 처음으로 위치가 이어진다',()=>{
  for(const [start,count,step,to] of runs){
    for(let i=1;i<=count;i++)assert.ok(dogPose(start+i*step).lift<1e-8)
    assert.equal(dogPose(start+count*step+.001).x,to)
  }
  assert.deepEqual(dogPose(periods.dog-1e-6),dogPose(0))
})

test('창이 열린 동안 이웃이 나타나고 세 아이가 서로 다른 박자로 움직인다',()=>{
  assert.equal(villagePose(0).light,0)
  assert.equal(villagePose(7).peek,1)
  assert.equal(villagePose(18).open,0)
  for(let t=0;t<periods.visitor;t+=.125){
    const {light,open,peek,angles}=villagePose(t)
    assert.ok(peek<=open && open<=light)
    assert.ok(angles.every(a=>Math.abs(a)<.016))
  }
  const initial=villagePose(0).children
  assert.equal(new Set(periods.children).size,3)
  for(const [i,duration] of periods.children.entries()){
    const x=t=>villagePose(t).children[i].x
    assert.ok(Math.abs(initial[i].x-x(duration))<1e-8)
    assert.ok(Math.abs(initial[i].x-x(.8))>.1)
  }
})

test('각 효과를 독립적으로 빼고 강아지를 숨기면 발자국과 눈가루도 멈춘다',()=>{
  const all=settings()
  assert.equal(Object.keys(all).length,effects.length)
  for(const [key] of effects){
    const changed=enabledEffects({...all,[key]:false})
    for(const [id,,,parent] of effects)assert.equal(changed[id],id!==key && key!==parent && all[id])
  }
  const saved=settings({smoke:false,houses:'false',unknown:true})
  assert.equal(saved.smoke,false)
  assert.equal(saved.houses,true)
  assert.equal('unknown' in saved,false)
})
