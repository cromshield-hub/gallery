import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {gzipSync} from 'node:zlib'
import {exhibitionProject,buildScene} from '../../src/infrastructure/exhibitionRepository.js'
import {dimensions} from '../../src/models/catalogue.js'
import {livingPlan} from '../../src/models/living.js'
import {Playback} from '../../src/viewmodels/living.js'
import {animate} from '../../src/logic/winterScenes.js'
import {dance,influenceMap,spectators} from '../../src/logic/iceRhythm.js'
import {cycle} from '../../src/logic/living.js'

const root=fileURLToPath(new URL('../../public/',import.meta.url))
const read=file=>JSON.parse(readFileSync(join(root,file)))
// The Windows player samples the same drawing functions as the browser.
// Dense particle fields and coupled lights are evaluated at runtime instead.
const procedural=new Set(['rhythm','candles','breeze','flakes','wind','calm','dust','needles','baubles','shadows','ceiling','floor'])
const regions={
  walker0:[225,300,42,68],pair:[434,285,46,68]}
const fps=15
export function frames(scene,effect){
  const id=effect.id
  if(procedural.has(id)||scene.glide&&['dog','chase','carriers'].includes(id))return
  const duration=cycle(effect.periods)
  const chunks=[]
  // Signed fixed-point coordinates in sixteenths of a plate pixel.
  let count=0,buf=Buffer.alloc(4096)
  function command(kind,a,b,c,d,e,f,color='#000000',opacity=1){
    if(opacity<.003)return
    const p=2+count++*17
    if(p+17>buf.length)throw Error('Frame budget exceeded')
    buf[p]=kind
    for(const [index,n] of [a,b,c,d,e,f].entries())
      buf.writeInt16LE(Math.round(n*16),p+1+2*index)
    buf.writeUIntBE(parseInt(color.slice(1),16),p+13,3)
    buf[p+16]=Math.min(255,Math.round(opacity*255))
  }
  const view={
    skater:(tile,x,y,scale,direction,opacity)=>command(4,x,y,tile,scale*100,direction,0,'#ffffff',opacity),
    warp:(...args)=>command(0,...args),
    move:(key,x,y)=>command(0,...regions[key],x*.28,y*.28),
    dot:(x,y,w,h,color,a)=>command(1,x,y,w,h,0,0,color,a),
    glow:(x,y,r,color,a)=>command(2,x,y,r,r,0,0,color,a),
    line:(x,y,u,v,w,color,a)=>command(3,x,y,u,v,w,0,color,a)
  }
  for(let i=0;i<duration*fps;i++){
    count=0
    const on={[id]:true}
    animate(scene,i/fps,on,view)
    buf.writeUInt16LE(count)
    chunks.push(Buffer.from(buf.subarray(0,2+count*17)))
  }
  return gzipSync(Buffer.concat(chunks))
}

export async function prepare(folder){
  const project=await exhibitionProject({path:'data/galleries/christmas.json'},read)
  const scene=buildScene(project)
  scene.heading='CHRISTMAS'
  scene.period='2026'
  const bank=['nature','animals','objects','people'].flatMap(group=>
    read('data/sounds/'+group+'/christmas.json').map(s=>({...s,group})))
  for(const w of scene.works){
    const art=project.collection.find(a=>a.id===w.id)
    const {motion,credit,guide,story,question,answer,source,rights,date}=art
    const dir=join(folder,w.id)
    mkdirSync(dir,{recursive:true})
    Object.assign(w,{byline:credit,credit,size:dimensions(art),guide,story,question,answer,source,rights,date,
      image:w.id+'/preview.jpg',displayOnly:!!art.displayOnly,animated:true})
    for(const [path,file] of [[art.image,'preview.jpg'],[art.detail,'detail.jpg'],
      ['data/music/christmas/'+motion.music+'.ogg','score.ogg']])copyFileSync(join(root,path),join(dir,file))
    const painting=read('data/animations/christmas/'+motion.animation+'/scene.json')
    const score=read('data/music/christmas/'+motion.music+'.json')
    const sounds=motion.sounds.map(id=>bank.find(s=>s.id===id))
    const vm=new Playback(livingPlan(painting,score,sounds),()=>0)
    for(const sound of sounds)copyFileSync(join(root,'data/sounds',sound.group,sound.id+'.ogg'),join(dir,sound.id+'.ogg'))
    const {width,height,effects,candles=[],glide}=painting
    if(glide){
      const src=join(root,'data/animations/christmas',motion.animation)
      const info=JSON.parse(readFileSync(join(src,'glide.json')))
      for(const name of ['ground.png',...Array.from({length:info.pages},(_,i)=>'glide-'+i+'.png')])
        copyFileSync(join(src,name),join(dir,name))
      Object.assign(glide,info,{participants:spectators.length})
      // Raw linear RGBA textures, rows in increasing image Y and time.
      writeFileSync(join(dir,'rhythm.map'),influenceMap(width*2,height*2))
      const samples=Buffer.alloc(spectators.length*4*info.seconds*info.fps)
      let offset=0
      for(let i=0;i<info.seconds*info.fps;i++)for(const person of dance(i/info.fps,score.bpm))
        for(const n of person)samples[offset++]=Math.round(128+48*n)
      writeFileSync(join(dir,'rhythm.motion'),samples)
    }
    for(const effect of effects){
      const bytes=frames(painting,effect)
      if(bytes)writeFileSync(join(dir,effect.id+'.gz'),bytes)
    }
    writeFileSync(join(dir,'scene.json'),JSON.stringify({width,height,effects,glide,fps,cycle:vm.cycle,
      candles:candles.map(([x,y])=>({x,y})),score:score.title,sounds,events:vm.events}))
  }
  writeFileSync(join(folder,'plan.json'),JSON.stringify(scene,null,2))
}
if(process.argv[1]===fileURLToPath(import.meta.url))await prepare(process.argv[2]||'build/christmas')
