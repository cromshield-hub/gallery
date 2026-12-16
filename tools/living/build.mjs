import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {resolve,dirname} from 'node:path'
import {tracks} from './sound.mjs'
import {cycle,notes} from './score.mjs'
import plan from '../data/animations/violin.json' with {type:'json'}

const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const [img=resolve(process.env.LOCALAPPDATA||'.','RiverGallery/Chagall/violin.png'),
  folder='build/living',output='build/living/Violin.html']=process.argv.slice(2)
const web=img==='--web'
const png=web?null:readFileSync(img)
const hash=JSON.parse(source('../data/private/chagall/sources.json')).violin.printHash
if(!web && createHash('sha256').update(png).digest('hex')!==hash) throw Error('The animation rig requires the matching 1440 × 1758 reproduction.')
if(notes.length%2!==0) throw Error('Bow does not close')

// Only the first four seconds of the seven notes used by the score are needed.
// Store L+R as an exact signed integer. The mixer will normalize by 65536.
const notesUsed=[
  ['A3',57,220.4],['C4',60,265],['E4',64,330.5],['G4',67,391.3],
  ['A4',69,440.8],['C5',72,523],['E5',76,660.7]
]
const recordings=web?[]:notesUsed.map(([name,pitch,fundamental])=>{
  const wav=readFileSync(resolve(folder,'LLVln_ArcoVib_'+name+'_p.wav'))
  const start=wav.indexOf('data')+8
  if(start<8 || wav.readUInt32LE(24)!==44100 || wav.readUInt16LE(22)!==2 || wav.readUInt16LE(34)!==16) throw Error(name)
  const samples=Int16Array.from({length:4*44100},(_,i)=>{
    const sum=wav.readInt16LE(start+4*i)+wav.readInt16LE(start+4*i+2)
    if(Math.abs(sum)>32767)throw Error('Sample needs more headroom: '+name)
    return sum
  })
  return {pitch,fundamental,samples}
})

const bank=web?notesUsed.map(([,pitch,fundamental])=>({
  pitch,fundamental,packed:readFileSync(new URL('bank/'+pitch+'.gz',import.meta.url)).toString('base64')
})):recordings.map(({pitch,fundamental,samples})=>({
  pitch,fundamental,packed:gzipSync(samples,{level:9}).toString('base64')
}))
function bundle(...names){
  const code=['const plan='+JSON.stringify(plan),...names.map(name=>
    source(name).replace(/^import .*$/gm,'').replace(/^export /gm,''))].join('\n')
  new Function(code)
  return code
}
const worker=bundle('../../src/logic/transport.js','score.mjs','sound.mjs','worker.js')
const script=[
  web?'const imageURL="data/artworks/chagall-studies/images/violin.png"; const printHash="'+hash+'"':
  'const imageURL="data:image/png;base64,'+png.toString('base64')+'"',
  'const bank='+JSON.stringify(bank),
  'const composer='+JSON.stringify(worker),
  bundle('../../src/logic/transport.js','score.mjs','effects.mjs','scene.mjs',...(web?['study.js','web.js']:[]),'player.js')
].join('\n')
const html=source('index.html').replace('/*CODE*/',()=>script)
if(web){
  if(html.includes('data:image/png;base64,iVBOR') || html.includes('data:image/jpeg;base64,'))throw Error('Private media in public page')
  mkdirSync('dist',{recursive:true})
  writeFileSync('dist/waltz.html',html)
  process.exit(0)
}
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,html)
console.log(output,Buffer.byteLength(html),'bytes,',notes.length+' strokes,',cycle/60+' min')

// Optional private interchange files. Never place these in public/ or release/.
if(process.argv[5]==='--unity'){
  const target=resolve('build/living/unity')
  mkdirSync(target,{recursive:true})
  writeFileSync(resolve(target,'violin.json'),source('../data/animations/violin.json'))
  for(const {id,rate,pcm} of tracks(recordings)){
    const header=Buffer.alloc(44)
    header.write('RIFF'); header.writeUInt32LE(pcm.byteLength+36,4)
    header.write('WAVEfmt ',8); header.writeUInt32LE(16,16)
    header.writeUInt16LE(1,20); header.writeUInt16LE(1,22)
    header.writeUInt32LE(rate,24); header.writeUInt32LE(rate*2,28)
    header.writeUInt16LE(2,32); header.writeUInt16LE(16,34)
    header.write('data',36); header.writeUInt32LE(pcm.byteLength,40)
    writeFileSync(resolve(target,id+'.wav'),Buffer.concat([header,Buffer.from(pcm.buffer)]))
  }
}
