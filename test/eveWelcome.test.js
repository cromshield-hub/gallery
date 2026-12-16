import {test} from 'node:test'
import assert from 'node:assert/strict'
import {greeting} from '../tools/christmas/eve/welcome.js'

test('한 번의 접근에 한 번만 자리를 내고 원위치로 복귀한다',()=>{
  const event=greeting()
  assert.equal(event(0,3.7,true),null)
  assert.equal(event(1,3.2,true).done,false)
  assert.equal(event(3,3,true).chair,1)
  assert.equal(event(3,3,true).cat,1)
  assert.equal(event(4,4,true).cat,1)
  assert.equal(event(4.5,3,true).cat,1)
  assert.deepEqual(event(7,3,true),{cat:0,hop:0,ear:0,chair:0,nod:0,done:true})
  for(const t of [8,21,45,65])assert.equal(event(t,3,true),null)
  assert.equal(event(66,2.9,true),null)
  assert.equal(event(67,2.55,true).done,false)
})
test('충분히 멀어지면 다시 접근할 수 있고 통로가 막힌 경우 시작하지 않는다',()=>{
  const event=greeting()
  assert.equal(event(0,3.2,false),null)
  assert.equal(event(1,3,true).done,false)
  assert.equal(event(7,2.8,true).done,true)
  assert.equal(event(8,3.4,true),null)
  assert.equal(event(9,3.2,true),null)
  assert.equal(event(10,3.7,true),null)
  assert.equal(event(11,3.2,true).done,false)
})

test('카메라가 가까이 놓인 것만으로는 반응하지 않고, 복귀 시점에 이미 멀어졌다면 재접근을 받는다',()=>{
  const event=greeting()
  assert.equal(event(0,3,true),null)
  assert.equal(event(1,3,true),null)
  assert.equal(event(2,2.9,true).done,false)
  assert.equal(event(8,3.7,true).done,true)
  assert.equal(event(9,3.2,true).done,false)
})
test('가까이에 머물면 대기 시간이 지난 후 새로 다가올 때만 반응한다',()=>{
  const event=greeting()
  event(0,3.7,false)
  event(1,3.2,true)
  event(7,3.2,true)
  assert.equal(event(8,2.7,true),null)
  assert.equal(event(22,2.7,true),null)
  assert.equal(event(23,2.6,true),null)
  assert.equal(event(24,2.3,true).done,false)
})
