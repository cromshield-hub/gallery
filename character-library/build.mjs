import {installPersonas} from './personas.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {bake,pairAsset} from './bake.js'
import {timeline,curves} from './timeline.js'
import catalog from './library.json' with {type:'json'}

const dir=resolve(process.argv[2])
const db=new DatabaseSync(':memory:')
db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA user_version=1;
 CREATE TABLE models(id TEXT PRIMARY KEY, label TEXT, adapter TEXT, joint_count INTEGER);
 CREATE TABLE assets(model TEXT REFERENCES models, kind TEXT, filename TEXT, sha256 TEXT, data BLOB NOT NULL, PRIMARY KEY(model,kind));
 CREATE TABLE joints(model TEXT REFERENCES models, name TEXT, parent TEXT, rest_trs TEXT, PRIMARY KEY(model,name), FOREIGN KEY(model,parent) REFERENCES joints(model,name) DEFERRABLE INITIALLY DEFERRED);
 CREATE TABLE tweens(id TEXT PRIMARY KEY, formula TEXT);
 CREATE TABLE expressions(id TEXT PRIMARY KEY, weights TEXT);
 CREATE TABLE motions(id TEXT PRIMARY KEY, label TEXT, seconds REAL CHECK(seconds>0));
 CREATE TABLE pairs(id TEXT PRIMARY KEY, label TEXT, motion TEXT REFERENCES motions,glb BLOB NOT NULL);
 CREATE TABLE pair_members(pair_id TEXT REFERENCES pairs, model TEXT REFERENCES models, x REAL, yaw REAL, delay REAL, PRIMARY KEY(pair_id,model));
 CREATE TABLE overrides(motion TEXT REFERENCES motions,adapter TEXT,channel TEXT,points TEXT,PRIMARY KEY(motion,adapter,channel));
 CREATE TABLE keyframes(motion TEXT REFERENCES motions, channel TEXT, seconds REAL, value REAL, tween TEXT REFERENCES tweens, PRIMARY KEY(motion,channel,seconds));
 CREATE TABLE motion_models(model TEXT REFERENCES models,motion TEXT REFERENCES motions,PRIMARY KEY(model,motion));
 BEGIN;
`)
const insert=(table,...fields)=>db.prepare('INSERT INTO '+table+' VALUES ('+fields.map(()=>'?').join(',')+')').run(...fields)
for(const [id,curve] of Object.entries(curves))insert('tweens',id,curve.toString())
for(const [id,weights] of Object.entries(catalog.expressions))insert('expressions',id,JSON.stringify(weights))
for(const motion of catalog.motions){
 insert('motions',motion.id,motion.title,motion.duration)
 for(const [adapter,tracks] of Object.entries(motion.overrides||{}))
  for(const [channel,points] of Object.entries(tracks))insert('overrides',motion.id,adapter,channel,JSON.stringify(points))
 for(const [name,keys] of Object.entries(timeline(motion)))
  for(const key of keys)insert('keyframes',motion.id,name,...key)
}
const files=new Map(),assets=new Map()
for(const model of catalog.models){
 const {id,name,adapter,joints,file,source}=model
 insert('models',id,name,adapter,joints)
 function asset(kind,filename,data=readFileSync(join(dir,filename))){
  insert('assets',id,kind,filename,createHash('sha256').update(data).digest('hex'),data)
  return data
 }
 const baked=await bake(asset('rest',file),model,catalog)
 if(source)asset('source',source)
 for(const joint of baked.joints)insert('joints',id,joint.name,joint.parent,JSON.stringify(joint.rest))
 for(const clip of baked.clips)insert('motion_models',id,clip)
 const filename=file.replace(/\.glb$/,'-motion.glb')
 files.set(filename,asset('animated',filename,baked.bytes))
 assets.set(id,baked.bytes)
 console.log(id,joints,baked.clips.join(' '))
}
for(const pair of catalog.pairs){
 const bytes=await pairAsset(pair,assets)
 insert('pairs',pair.id,pair.name,pair.motion,bytes)
 for(const {model,x,yaw,delay} of pair.members)insert('pair_members',pair.id,model,x,yaw,delay)
 files.set(pair.id+'-motion.glb',bytes)
}
if(db.prepare('SELECT id FROM motions EXCEPT SELECT motion FROM motion_models').get())throw Error('Unsupported motion')
installPersonas(db)
db.exec('COMMIT')
const temp=join(dir,'characters.sqlite.'+process.pid)
db.prepare('VACUUM INTO ?').run(temp)
db.close()
for(const [filename,data] of files)writeFileSync(join(dir,filename),data)
renameSync(temp,join(dir,'characters.sqlite'))
