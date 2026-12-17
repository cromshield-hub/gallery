import {DatabaseSync} from 'node:sqlite'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))extract(...process.argv.slice(2))
export function extract(dbFile,id,output,...names){
if(!dbFile)throw Error('node extract.mjs characters.sqlite [model-id output.glb [motion ...]]')
const db=new DatabaseSync(dbFile,{readOnly:true})
try{
if(!id){
 console.table(db.prepare('SELECT id,label,group_concat(motion) AS clips FROM models JOIN motion_models ON id=model GROUP BY id').all())
 console.table(db.prepare('SELECT id,label,motion FROM pairs').all())
}else if(db.prepare('SELECT 1 FROM pairs WHERE id=?').get(id)){
 const {glb,motion}=db.prepare('SELECT glb,motion FROM pairs WHERE id=?').get(id)
 if(names.some(n=>n!==motion))throw Error('Unknown pair clip')
 writeFileSync(output,glb,{flag:'wx'})
}else{
 const asset=db.prepare("SELECT data,sha256 FROM assets WHERE model=? AND kind='animated'").get(id)
 if(!asset||!output)throw Error('Expected a registered model and output filename')
 if(createHash('sha256').update(asset.data).digest('hex')!==asset.sha256)throw Error('Corrupt GLB')
 let bytes=Buffer.from(asset.data)
 if(names.length){
  // Preserve binary offsets and every mesh. Only publish the requested animation entries.
  const end=20+bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.toString('utf8',20,end))
  doc.animations=[...new Set(names)].map(name=>{
   const clip=doc.animations.find(a=>a.name===name)
   if(!clip)throw Error('Unsupported clip '+name+' for '+id)
   return clip
  })
  const json=Buffer.from(JSON.stringify(doc))
  const padding=Buffer.alloc((4-json.length%4)%4,32)
  bytes=Buffer.concat([bytes.subarray(0,20),json,padding,bytes.subarray(end)])
  bytes.writeUInt32LE(json.length+padding.length,12)
  bytes.writeUInt32LE(bytes.length,8)
 }
 writeFileSync(output,bytes,{flag:'wx'})
}
}finally{db.close()}
}
