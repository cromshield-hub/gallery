import {DatabaseSync} from 'node:sqlite'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import accessories from './accessories.json' with {type:'json'}
import profiles from './personas.json' with {type:'json'}

// Also called inside the character library's build transaction.
export function installPersonas(db){
 db.exec(`
  CREATE TABLE IF NOT EXISTS accessories(
   model TEXT NOT NULL REFERENCES models(id),
   id TEXT NOT NULL,
   asset TEXT NOT NULL CHECK(json_valid(asset)),
   PRIMARY KEY(model,id)
  );
  CREATE TABLE IF NOT EXISTS personas(
   model TEXT NOT NULL REFERENCES models(id),
   id TEXT NOT NULL,
   profile TEXT NOT NULL CHECK(json_valid(profile)),
   PRIMARY KEY(model,id)
  );
 `)
 const equip=db.prepare('INSERT INTO accessories VALUES(?,?,?) ON CONFLICT(model,id) DO UPDATE SET asset=excluded.asset')
 for(const item of accessories)equip.run(item.model,item.id,JSON.stringify(item))
 const write=db.prepare('INSERT INTO personas VALUES(?,?,?) ON CONFLICT(model,id) DO UPDATE SET profile=excluded.profile')
 for(const profile of profiles)write.run(profile.model,profile.id,JSON.stringify(profile))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const db=new DatabaseSync(process.argv[2])
 try{
  db.exec('PRAGMA foreign_keys=ON; BEGIN IMMEDIATE;')
  installPersonas(db)
  db.exec('COMMIT')
  console.table(db.prepare("SELECT model,id,json_extract(profile,'$.label') AS label FROM personas").all())
 }finally{db.close()}
}
