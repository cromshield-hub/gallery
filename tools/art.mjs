import {mkdirSync,existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs'
import {dirname} from 'node:path'
import {exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const optional=process.argv.includes('--optional')
let failures=0
function dimensions(b) {
  if (b.readUInt16BE(0)!==0xffd8) throw Error('Expected JPEG')
  for(let i=2;i+9<b.length;){
    const code=b.readUInt16BE(i)
    if([0xffc0,0xffc1,0xffc2].includes(code))return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)]
    const size=b.readUInt16BE(i+2)
    if(size<2)break
    i+=size+2
  }
  throw Error('Missing JPEG dimensions')
}
for (const entry of read('data/galleries/index.json')) {
  const {collection}=await exhibitionProject(entry,read)
  let total=0
  for (const art of collection.filter(a=>a.imageUrl)) {
    for(const key of art.detail?['image','detail']:['image']){
      const file='public/'+art[key]
      try {
        let bytes
        if(existsSync(file)) bytes=readFileSync(file)
        else {
          const response=await fetch(art[key+'Url'],{headers:{'User-Agent':'RiverGallery/1.0 (https://github.com/cromshield-hub/gallery)'},signal:AbortSignal.timeout(30000)})
          if(!response.ok)throw Error('HTTP '+response.status)
          bytes=Buffer.from(await response.arrayBuffer())
        }
        const [w,h]=dimensions(bytes)
        if(Math.max(w,h)<(art.detail?(key==='image'?500:1200):800) || Math.abs(w/h*art.heightCm/art.widthCm-1)>.08 || !bytes.includes(Buffer.from([255,217]))) throw Error('Check image '+w+'x'+h)
        if (!existsSync(file)){
          mkdirSync(dirname(file),{recursive:true})
          writeFileSync(file+'.part',bytes)
          renameSync(file+'.part',file)
        }
        total+=bytes.length
        console.log(art.id,w,h,bytes.length)
      }catch(e){console.warn(file,e.cause?.code||e.message); failures++}
    }
  }
  if(total>60*1024*1024)throw Error('Images exceed 60 MiB')
}
if(failures && !optional)process.exitCode=1
