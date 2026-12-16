import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encounters} from '../tools/christmas/eve/encounters.js'

const eye=z=>({x:0,z})
const visible=()=>0

test('말풍선은 한 번만 보이고 정면은 퇴장 거리까지 유지된다',()=>{
  const guest={unit:'A',x:0,z:0}
  const visit=encounters([guest])
  visit(0,eye(2),visible)
  assert.equal(guest.facing,false)
  assert.equal(visit(1,eye(1.8),visible),null)
  assert.equal(guest.facing,true)
  const hello=visit(1.5,eye(1.8),visible)
  assert.equal(hello.person,guest)
  assert.equal(visit(2,eye(1.9),visible),hello)
  for(const time of [6,20,40]){
    assert.equal(visit(time,eye(1.9),visible),null)
    assert.equal(guest.facing,true)
  }
  visit(41,eye(2.4),visible)
  assert.equal(guest.facing,false)
  visit(42,eye(1.7),visible)
  assert.equal(visit(43,eye(1.7),visible).person,guest)
  assert.equal(visit(44,null,visible),null)
  assert.equal(guest.facing,false)
})
test('그룹은 차례로 정면이 되고 시선에 가까운 한 명만 인사한다',()=>{
  const child={unit:'E',x:0,z:0},adult={unit:'E',x:.5,z:0}
  const visit=encounters([child,adult])
  const focus=p=>p===adult?0:.55
  visit(0,eye(1.5),focus)
  assert.equal(child.facing,true)
  assert.equal(adult.facing,false)
  assert.equal(visit(.5,eye(1.5),focus).person,adult)
  assert.equal(adult.facing,true)
  assert.equal(visit(1,eye(1.5),()=>null),null)
  assert.equal(visit(8,eye(1.5),visible),null)
  assert.equal(visit(22,eye(1.5),visible),null)
  assert.equal(visit(23,eye(1.1),visible).person,child)
})
test('보이지 않는 사람은 말하지 않고 식탁 너머에서도 인사를 받을 수 있다',()=>{
  const guest={unit:'C',x:0,z:0}
  const visit=encounters([guest])
  visit(0,eye(2.1),()=>null)
  assert.equal(visit(1,eye(2.1),()=>null),null)
  assert.equal(visit(2,eye(2.1),visible).person,guest)
  assert.equal(visit(3,eye(2.8),visible),null)
  assert.equal(guest.facing,false)
})
