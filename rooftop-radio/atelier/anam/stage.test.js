import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Matrix4,Scene,Vector3} from 'three'
import {pots,areas} from './layout.js'
import {flowers} from './memories.js'
import {naRadio,fitHead} from './duet/na-radio.js'
import {sit} from './performance.js'

test('the vine reaches the far eave and high notes light the rightmost flower',()=>{
 const noop=()=>{}
 const fx=flowers({add:noop,rod:noop,orb:noop},pots[1],areas.container)
 const [mesh]=fx.group.children
 const point=new Vector3(),m=new Matrix4()
 let previous=-Infinity
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  point.setFromMatrixPosition(m)
  assert.ok(point.x>previous)
  previous=point.x
 }
 assert.ok(point.x>areas.container.r-.35)
 const bands=new Float32Array(33)
 bands[32]=1
 fx.tick({dt:.1,playing:true,bands})
 const amounts=mesh.geometry.attributes.bloom.array
 assert.ok(amounts.at(-1)>0&&amounts[0]===0)
 fx.dispose()
})

test('radio partner shares the stage rig, keeps indexed geometry and smiles on a listening cue',()=>{
 const actor=naRadio()
 assert.equal(actor.model.rig,'person-v1')
 assert.equal(actor.head.scale.x,1)
 fitHead(actor,94)
 assert.equal(actor.head.scale.x,.94)
 const scene=new Scene()
 const tick=sit(actor,scene,true)
 let vertices=0,indices=0
 actor.root.traverse(node=>{
  if(!node.isMesh)return
  const p=node.geometry.attributes.position,index=node.geometry.index
  assert.ok(index)
  assert.equal(index.count%3,0)
  for(const i of index.array)if(i>=p.count)assert.fail('invalid index for '+node.name)
  for(const x of p.array)if(!Number.isFinite(x))assert.fail('invalid coordinate')
  vertices+=p.count
  indices+=index.count
 })
 assert.ok(indices>vertices*3)
 for(const listen of [0,1,0]){
  tick({time:2,dt:1,energy:.8,playing:true,gesture:{phase:1,listen}})
  scene.updateMatrixWorld(true)
  assert.equal(actor.root.getObjectByName('eye-smile').visible,!!listen)
  assert.equal(actor.eyes.visible,!listen)
  for(const {ankle} of actor.legs){
   const foot=new Box3().setFromObject(ankle,true)
   assert.ok(foot.min.y>=0&&foot.min.y<.03)
  }
 }
})
