// Local effect archive. SQLite stays out of the web bundle.
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,basename} from 'node:path'
const [file,action='list',id,destination]=process.argv.slice(2)
if(!file||!['list','save','extract'].includes(action))throw Error('node effects.mjs effects.sqlite [save directory [preview.jpg] | extract id new-directory]')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const db=new DatabaseSync(file,{readOnly:action!=='save'})
try{
 if(action==='save'){
  const files=['index.js','response.js','preset.json','README.md'].map(name=>[name,readFileSync(join(id,name))])
  const config=JSON.parse(files.find(([name])=>name==='preset.json')[1])
  if(destination)files.push(['preview.jpg',readFileSync(destination)])
  db.exec(`
   PRAGMA foreign_keys=ON;
   BEGIN IMMEDIATE;
   CREATE TABLE IF NOT EXISTS effects(id TEXT PRIMARY KEY,title TEXT NOT NULL,preset TEXT NOT NULL CHECK(json_valid(preset)));
   CREATE TABLE IF NOT EXISTS assets(effect TEXT REFERENCES effects(id),filename TEXT,sha256 TEXT NOT NULL,data BLOB NOT NULL,PRIMARY KEY(effect,filename));
  `)
  db.prepare('INSERT INTO effects VALUES (?,?,?)').run(config.id,config.title,JSON.stringify(config))
  const insert=db.prepare('INSERT INTO assets VALUES (?,?,?,?)')
  for(const [name,bytes] of files)insert.run(config.id,name,sha(bytes),bytes)
  db.exec('COMMIT')
  console.log(config.id,files.length,'files')
 }else if(action==='extract'){
  const rows=db.prepare('SELECT * FROM assets WHERE effect=?').all(id)
  if(!rows.length)throw Error('Unknown effect')
  for(const {filename,sha256,data} of rows){
   if(!/^[\w.-]+$/.test(filename)||basename(filename)!==filename||sha(data)!==sha256)throw Error('Invalid asset '+filename)
  }
  mkdirSync(destination)
  for(const {filename,data} of rows)writeFileSync(join(destination,filename),data,{flag:'wx'})
  console.log(id,destination)
 }else console.table(db.prepare('SELECT effects.id,title,count(*) files,sum(length(data)) bytes FROM effects JOIN assets ON effects.id=assets.effect GROUP BY effects.id').all())
}finally{db.close()}
