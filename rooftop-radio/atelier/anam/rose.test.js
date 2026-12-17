import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from 'three'
import {roseGesture,rosePose} from './rose.js'

test('a quiet passage keeps the rose at the lips until the track stops',()=>{
 const update=roseGesture()
 const step=trackActive=>update({dt:.05,trackActive,playing:false})
 assert.deepEqual(step(false),{reach:0,atMouth:false,strum:0})
 for(let i=0;i<100;i++){
  const pose=step(true)
  if(i===14)assert.equal(pose.reach,1)
  if(!pose.atMouth)assert.equal(pose.strum,0)
  if(i>=31)assert.deepEqual(pose,{reach:0,atMouth:true,strum:1})
 }
 for(let i=0;i<32;i++)step(false)
 assert.deepEqual(step(false),{reach:0,atMouth:false,strum:0})
})

test('reversing the gesture halfway retraces the same reach',()=>{
 const update=roseGesture()
 const step=trackActive=>update({dt:.025,trackActive})
 const samples=Array.from({length:48},()=>step(true))
 for(let i=samples.length-2;i>=0;i--){
  const pose=step(false)
  assert.ok(Math.abs(pose.reach-samples[i].reach)<1e-10)
  assert.ok(Math.abs(pose.strum-samples[i].strum)<1e-10)
 }
})
test('a live input rests briefly before lowering the rose, and fixed preview links still work',()=>{
 const update=roseGesture()
 const listen=playing=>update({dt:.1,trackActive:null,playing})
 for(let i=0;i<20;i++)listen(true)
 for(let i=0;i<15;i++)assert.equal(listen(false).strum,1)
 for(let i=0;i<22;i++)listen(false)
 assert.equal(listen(false).atMouth,false)
 assert.equal(roseGesture('hand')({dt:2,trackActive:true}).atMouth,false)
 assert.equal(roseGesture('mouth')({dt:2,trackActive:false}).atMouth,true)
})
test('the stem stays at the same point and angle when the grip switches, even with a turned head',()=>{
 const head=new Object3D(),neck=new Object3D()
 neck.position.y=.626
 neck.rotation.set(.07,-.24,.01)
 head.position.y=.32
 head.scale.setScalar(1.077)
 head.rotation.set(.12,-.3,.05)
 const sample=atMouth=>rosePose({head,neck},{reach:1,atMouth},new Vector3(-.27,.19,.63),.3,0,.72)
 const a=sample(false),b=sample(true)
 assert.ok(a.position.distanceTo(b.position)<1e-9)
 assert.ok(a.rotation.angleTo(b.rotation)<1e-6)
 assert.equal(a.scale,b.scale)
 assert.ok(a.wrist.distanceTo(new Vector3(-.34,.38,0))<.97)
})
