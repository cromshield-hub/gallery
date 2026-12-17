import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Matrix4,Scene,Vector3} from 'three'
import {pots,areas} from './layout.js'
import {flowers} from './memories.js'
import {naRadio,fitHead} from './duet/na-radio.js'
import {person} from '../../src/actors/person.js'
import models from '../../src/actors/models.json' with {type:'json'}
import {workshop} from '../../src/workshop.js'
import {floorDancer} from '../../src/big/dance.js'
import {layout,plan,parts,motion,bpm} from '../../src/big/steps.js'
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
 assert.equal(actor.head.scale.x,.9)
 assert.ok(actor.neck.position.y>.626&&actor.neck.position.y<.71)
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

test('Na keeps Ruby’s body and steps with a slightly longer neck and smaller head',()=>{
 const ruby=models.find(m=>m.id==='ruby-v1')
 const reference=floorDancer(person(workshop({indexed:true}),ruby),-1)
 const partner=floorDancer(naRadio(),-1)
 assert.equal(partner.body,ruby)
 const base=a=>[a.hips,a.neck,...a.legs.map(l=>l.thigh),...a.arms.map(l=>l.hand)]
 const covered=a=>[a.spine,...a.arms.flatMap(l=>[l.shoulder,l.elbow])]
 const joints=a=>[a.hips,a.spine,a.chest,
  ...a.legs.flatMap(l=>[l.thigh,l.calf,l.ankle,l.toe]),
  ...a.arms.flatMap(l=>[l.shoulder,l.elbow,l.hand])]
 for(const [i,g] of base(reference).entries()){
  assert.deepEqual(base(partner)[i].userData.p,g.userData.p)
 }
 for(const [i,g] of covered(reference).entries()){
  assert.deepEqual(covered(partner)[i].userData.p.slice(0,g.userData.p.length),g.userData.p)
 }
 // The original chest stops before the coat buttons. Only the neckline is tailored.
 const chestLength=reference.chest.userData.p.length
 const shellEnd=partner.chest.userData.baseLength
 assert.ok(shellEnd>0&&shellEnd<chestLength)
 for(let i=0;i<shellEnd;i++){
  const coord=reference.chest.userData.p[i]
  if(i%3===1&&coord>.421)assert.ok(partner.chest.userData.p[i]<.52)
  else assert.equal(partner.chest.userData.p[i],coord)
 }
 for(const g of [partner.spine,partner.chest]){
  assert.equal(g.userData.uv.count,g.userData.p.length/3)
  assert.ok(g.userData.uv.array.every(Number.isFinite))
 }
 const steps=plan(parts()[0],layout(),0)
 for(let beat=0;beat<448;beat+=1.375){
  const move=motion(steps,beat,0)
  for(const dancer of [reference,partner]){
   dancer.pose(beat*60/bpm,move)
   dancer.root.updateMatrixWorld(true)
  }
  assert.ok(partner.neck.quaternion.equals(reference.neck.quaternion))
  assert.ok(partner.head.quaternion.equals(reference.head.quaternion))
  assert.equal(partner.head.scale.x,.9)
  const actual=joints(partner)
  for(const [i,g] of joints(reference).entries()){
   assert.ok(g.matrixWorld.equals(actual[i].matrixWorld),'mismatched joint '+i+' at beat '+beat)
  }
 }
})
