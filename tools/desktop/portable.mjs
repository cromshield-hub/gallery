import {dimensions} from '../../src/models/catalogue.js'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {openPack} from '../../src/logic/exhibitionPack.js'
import {buildScene} from '../../src/logic/scene.js'

// Only generated indices reach the filesystem, never author-controlled filenames.
export function writeExhibition(pack,folder) {
  const project=openPack(pack)
  const plan=buildScene(project)
  plan.heading='GALLERY ON THE RIVER'
  plan.period=''
  const works=new Map(project.collection.map(a=>[a.id,a]))
  mkdirSync(folder,{recursive:true})
  for(const [i,w] of plan.works.entries()) {
    const a=works.get(w.id)
    const image='print-'+i+(a.image.startsWith('data:image/png;')?'.png':'.jpg')
    const bytes=Buffer.from(a.image.slice(a.image.indexOf(',')+1),'base64')
    writeFileSync(join(folder,image),bytes)
    const {guide,story,question,answer,credit}=a
    Object.assign(w,{id:'art-'+i,image,original:false,guide,story,question,answer,
      byline:credit,credit,date:a.date||'',museum:a.museum||'',rights:a.rights||'',
      source:a.source?.startsWith('https://')?a.source:'',
      displayOnly:!!a.displayOnly,size:dimensions(a)})
  }
  writeFileSync(join(folder,'plan.json'),JSON.stringify(plan,null,2))
  return plan
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [, ,file,folder]=process.argv
  writeExhibition(JSON.parse(readFileSync(file,'utf8')),folder)
}
