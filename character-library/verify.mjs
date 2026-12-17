import * as T from 'three'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {extract} from './extract.mjs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const file=process.argv[2],db=new DatabaseSync(file,{readOnly:true})
const get=(sql,...params)=>db.prepare(sql).all(...params)
assert.equal(get('PRAGMA integrity_check')[0].integrity_check,'ok')
assert.deepEqual(get('PRAGMA foreign_key_check'),[])
async function check(bytes,names){
 const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 assert.deepEqual(animations.map(a=>a.name).sort(),names.sort())
 for(const clip of animations){
  assert.ok(clip.validate()&&clip.tracks.length>0)
  for(const track of clip.tracks){
   const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name)
   const node=scene.getObjectByName(nodeName)
   assert.ok(node&&node[propertyName],track.name)
   assert.ok(track.values.every(Number.isFinite))
   const n=track.getValueSize()
   for(let i=0;i<n;i++)assert.ok(Math.abs(track.values[i]-track.values[track.values.length-n+i])<1e-6,track.name)
  }
 }
 return scene
}
for(const {id,joint_count} of get('SELECT * FROM models')){
 assert.equal(get('SELECT name FROM joints WHERE model=?',id).length,joint_count)
 for(const {kind,data,sha256} of get('SELECT * FROM assets WHERE model=?',id)){
  assert.equal(createHash('sha256').update(data).digest('hex'),sha256)
  if(kind!=='animated')continue
  const scene=await check(data,get('SELECT motion FROM motion_models WHERE model=?',id).map(r=>r.motion))
 }
}
const temp=mkdtempSync(join(tmpdir(),'atelier-'))
try{
 for(const [id,clips] of [['rose-v1',['wink','nod']],['rose-v1-lee',['signature']]]){
  const target=join(temp,id+'.glb')
  extract(file,id,target,...clips)
  await check(readFileSync(target),clips)
 }
}finally{rmSync(temp,{recursive:true,force:true});db.close()}
console.log('Verified rig counts, GLB bindings, rest poses and selected clips.')
