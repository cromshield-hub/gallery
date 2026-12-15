import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {exhibitionProject} from '../../src/infrastructure/exhibitionRepository.js'
import {fileURLToPath} from 'node:url'

export function desktopPlan(plan,collection,docent,sources,available) {
  const works=plan.works.map(mount=>{
    const art=collection.find(a=>a.id===mount.id)
    const text=docent[art.id]
    const original=!!text && available(art.id)
    const {guide,story,question,answer}=original?text:art
    return {...mount,byline:original?'마르크 샤갈    ·    Marc Chagall':art.credit,original,guide,story,question,answer,date:art.date,museum:original?text.museum:art.credit,
      image:original?art.id+'.png':art.image,
      title:original?art.reference:art.title,
      source:original?sources[art.id].page:art.sizeSource,
      credit:original?'마르크 샤갈   ·   '+art.date+'   ·   '+text.museum:art.credit+'   ·   원작 참고작',
      rights:original?'© Marc Chagall / ADAGP, Paris   ·   개인 감상용':'샤갈 원작 이미지가 아닙니다',
      size:art.widthCm+' × '+art.heightCm+' cm'}
  })
  return {...plan,heading:'M A R C   C H A G A L L',period:'1887     /     1985',works}
}

if (process.argv[1]===fileURLToPath(import.meta.url)) {
  const read=file=>JSON.parse(readFileSync(file,'utf8'))
  const privateDir=resolve(process.env.LOCALAPPDATA,'RiverGallery','Chagall')
  const {collection}=await exhibitionProject({path:'data/galleries/chagall.json'},p=>read('public/'+p))
  const plan=desktopPlan(read('unity/Exhibition.json'),collection,
    read('tools/data/private/chagall/docent.ko.json'),read('tools/data/private/chagall/sources.json'),
    id=>existsSync(resolve(privateDir,id+'.png.source.txt')) && existsSync(resolve(privateDir,id+'.png')))
  const sources=read('tools/data/private/chagall/sources.json')
  for (const w of plan.works) {
    const src=sources[w.id]
    if(w.original && src?.printHash && createHash('sha256').update(readFileSync(resolve(privateDir,w.image))).digest('hex')===src.printHash)
      w.imageRect=src.imageRect
  }
  const out=resolve('Windows','Exhibition')
  mkdirSync(out,{recursive:true})
  for(const w of plan.works) if(!w.original) {
    const target=resolve(out,w.image)
    mkdirSync(dirname(target),{recursive:true})
    copyFileSync(resolve('public',w.image),target)
  }
  writeFileSync(resolve(out,'plan.json'),JSON.stringify(plan,null,2))
  console.log('Private reproductions:',plan.works.filter(w=>w.original).length,'/',plan.works.length)
}
