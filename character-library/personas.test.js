import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import accessories from './accessories.json' with {type:'json'}
import profiles from './personas.json' with {type:'json'}
import {installPersonas} from './personas.mjs'
import {mannerisms} from './mannerisms.js'
const [classic,lee]=profiles
test('the same model accepts both profiles and a repeated import keeps custom entries',()=>{
 const db=new DatabaseSync(':memory:')
 try{
  db.exec("CREATE TABLE models(id TEXT PRIMARY KEY); INSERT INTO models VALUES('rose-v1')")
  installPersonas(db)
  db.exec("INSERT INTO personas VALUES('rose-v1','custom','{}')")
  installPersonas(db)
  assert.equal(db.prepare('SELECT count(*) n FROM personas').get().n,3)
  assert.ok(profiles.every(p=>!('glasses' in p)))
  assert.deepEqual(JSON.parse(db.prepare("SELECT asset FROM accessories WHERE model='rose-v1' AND id='glasses'").get().asset),accessories[0])
  for(const p of profiles)assert.deepEqual(JSON.parse(db.prepare("SELECT profile FROM personas WHERE model='rose-v1' AND id=?").get(p.id).profile),p)
 }finally{db.close()}
})
test('nose and wink are occasional, focus follows playing, and classic resets all habits',()=>{
 const sample=mannerisms(),idle={dt:.02,playing:false,level:0,fret:6,listen:0,stroke:0}
 let lifts=0,winks=0
 for(let i=0;i<500;i++){
  const pose=sample(lee,idle)
  if(pose.lift>.01)lifts++
  if(pose.right>.9&&pose.left<.3)winks++
  assert.equal(pose.pucker,0)
 }
 assert.ok(lifts>5&&lifts<40&&winks>4&&winks<35)
 let pose
 for(let i=0;i<50;i++)pose=sample(lee,{...idle,playing:true,level:1,stroke:.9})
 assert.ok(pose.pucker>.85)
 for(let i=0;i<70;i++)pose=sample(lee,idle)
 assert.ok(pose.pucker<.04)
 assert.equal(sample(classic,idle),null)
 assert.deepEqual(sample(lee,idle),mannerisms()(lee,idle))
})
