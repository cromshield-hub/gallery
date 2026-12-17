import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {timeline,sample} from './timeline.js'
import {humanoid} from './rose.js'

globalThis.FileReader??=class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer()
  this.onloadend()
 }
}
const adapters={rose:humanoid}
const types={position:T.VectorKeyframeTrack,quaternion:T.QuaternionKeyframeTrack,scale:T.VectorKeyframeTrack,morphTargetInfluences:T.NumberKeyframeTrack}
export async function bake(bytes,model,{expressions,motions}){
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const {paths,joints,controls}=adapters[model.adapter](scene)
 if(joints.length!==model.joints)throw Error('Wrong rig for '+model.id)
 const animations=[]
 for(const motion of motions){
  if(motion.models&&!motion.models.includes(model.id))continue
  const tracks=timeline({...motion,tracks:{...motion.tracks,...motion.overrides?.[model.adapter]}})
  const required=Object.keys(tracks).flatMap(key=>expressions[key]?Object.keys(expressions[key]):[key])
  if(!required.every(k=>controls.includes(k)))continue
  const times=Array.from({length:Math.ceil(motion.duration*30)},(_,i)=>i/30)
  times.push(motion.duration)
  const frames=times.map(t=>sample(tracks,expressions,t))
  const curves=[]
  for(const {path,type,read} of paths){
   const values=frames.map(read)
   if(values.every(row=>row.every((x,i)=>Math.abs(x-values[0][i])<1e-7)))continue
   curves.push(new types[type](path,times,values.flat()))
  }
  if(!curves.length)throw Error('Empty motion '+motion.id)
  animations.push(new T.AnimationClip(motion.id,motion.duration,curves))
 }
 const result=await new GLTFExporter().parseAsync(scene,{animations,trs:true,binary:true})
 return {bytes:Buffer.from(result),joints,clips:animations.map(a=>a.name)}
}

export async function pairAsset(pair,assets){
 const group=new T.Group(),tracks=[]
 group.name=pair.id
 for(const member of pair.members){
  const {model,x,yaw,delay}=member
  const b=assets.get(model)
  const {scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
  const clip=animations.find(a=>a.name===pair.motion)
  if(!clip)throw Error('Missing duet motion for '+model)
  const prefix=model.replaceAll('-','_')+'_'
  scene.traverse(o=>{if(o.name)o.name=prefix+o.name})
  const pivot=new T.Group()
  pivot.name=model;pivot.position.x=x;pivot.rotation.y=yaw
  pivot.add(...scene.children);group.add(pivot)
  for(const track of clip.tracks){
   track.name=prefix+track.name
   if(delay)track.shift(delay)
   tracks.push(track)
  }
 }
 const animation=new T.AnimationClip(pair.motion,-1,tracks)
 return Buffer.from(await new GLTFExporter().parseAsync(group,{animations:[animation],trs:true,binary:true}))
}
