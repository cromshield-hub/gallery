import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stride,move} from '../tools/christmas/eve/walk.js'

test('종이 극장에서 QEZC는 두 방향 키 조합과 같고 정면 속도를 넘지 않는다',()=>{
  for(const [key,pair] of [['Q','WA'],['E','WD'],['Z','SA'],['C','SD']]){
    for(const angle of [0,.31,Math.PI/2,-Math.PI]){
      const a=stride(['Key'+key],angle)
      assert.deepEqual(a,stride([...pair].map(k=>'Key'+k),angle))
      assert.ok(Math.abs(Math.hypot(a.x,a.z)-1)<1e-8)
    }
  }
  assert.ok(stride(['KeyW'],Math.PI/2).x>.99)
  assert.ok(stride(['KeyS'],0).z>.99)
  assert.equal(stride(['KeyQ','KeyC'],0).x,0)
})
test('종이 극장에서 식탁, 인물과 꺾인 벽을 통과하지 않고 벽을 따라 이동한다',()=>{
  const room={left:-4.7,right:3.9,back:-3.1,front:5.95,cornerX:2.55,cornerZ:-.45,
    blocks:[{x:.33,z:.22,halfWidth:.685,halfDepth:2.06,radius:0},
      {x:-2,z:1,halfWidth:0,halfDepth:0,radius:.31}]}
  const p={x:0,z:4}
  move(p,0,-10,room)
  assert.ok(p.z>2.4&&p.z<2.5)
  move(p,-2,-.2,room)
  assert.ok(p.x< -1.8)
  p.x=-2
  move(p,0,-5,room)
  assert.ok(p.z>1.4)
  const q={x:3,z:1}
  move(q,2,-7,room)
  assert.ok(q.x<2.55&&q.z> -3.1)
  move(q,0,15,room)
  assert.ok(q.z<5.95)
})

test('양쪽 Shift는 이동 속도를 한 번만 올리고, 대각선과 마우스 전진도 같은 속도다',()=>{
  const keys=new Set(['KeyW'])
  for(const key of ['ShiftLeft','ShiftRight']){
    keys.add(key)
    assert.equal(stride(keys,0).z,-1.8)
    keys.delete(key)
    assert.equal(stride(keys,0).z,-1)
  }
  assert.deepEqual(stride(['ShiftLeft','ShiftRight'],0),{x:0,z:0})
  for(const codes of [['KeyQ'],['KeyW','KeyD'],['MouseForward'],['KeyW','MouseForward']]){
    const p=stride([...codes,'ShiftLeft','ShiftRight'],.53)
    assert.ok(Math.abs(Math.hypot(p.x,p.z)-1.8)<1e-10)
  }
})

test('마우스를 오른쪽 위로 돌리면 시선과 W 전진 방향이 함께 오른쪽으로 바뀐다',async()=>{
  const {turn}=await import('../src/logic/walk.js')
  const {yaw,pitch}=turn(240,-120)
  assert.ok(yaw<0&&pitch>0)
  const p=stride(['KeyW'],-yaw)
  assert.ok(p.x>0&&p.z<0)
  assert.equal(turn(240,0,2).yaw,yaw/2)
})
