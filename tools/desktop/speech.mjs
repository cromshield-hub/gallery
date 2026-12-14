import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, copyFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

export function pronunciation(text) {
  return text.replace(/(19)(\d)(\d)년/g,(_,century,tens,units)=>{
    const n=' 일이삼사오육칠팔구'
    return '천구백'+(tens>1?n[tens]:'')+(tens>0?'십':'')+n[units].trim()+' 년'
  }).replaceAll('이 미터 삼십오 센티미터','이 미터, 삼십오 센티미터')
}

// The Windows player reads mono, signed little-endian PCM. Suppress high frequencies
// before reducing the sample rate, and ramp clip edges to avoid clicks.
export function pcm(wav,rate) {
  if(rate!==44100 && rate!==22050) throw Error('Unexpected sample rate '+rate)
  const stride=rate/22050
  const filtered=new Float32Array(Math.floor(wav.length/stride))
  const taps=Array.from({length:41},(_,i)=>{
    let x=i-20
    return (x===0?.44:Math.sin(.44*Math.PI*x)/(Math.PI*x))*(.54+.46*Math.cos(Math.PI*x/20))
  })
  let peak=0,power=0
  for(let i=0;i<filtered.length;i++) {
    let v=0
    if(stride===1) v=wav[i]
    else for(let k=0;k<taps.length;k++) v+=(wav[i*2+k-20]??0)*taps[k]
    peak=Math.max(peak,Math.abs(v))
    power+=v*v
    filtered[i]=v
  }
  const rms=Math.sqrt(power/filtered.length)
  if(!Number.isFinite(rms) || rms<.001 || filtered.length<11025) throw Error('Invalid or silent clip')
  const gain=Math.min(.89/peak,.102/rms)
  const result=Buffer.alloc(filtered.length*2)
  for(let i=0;i<filtered.length;i++) {
    const ramp=Math.min(1,i/132,(filtered.length-1-i)/220)
    result.writeInt16LE(Math.round(filtered[i]*gain*ramp*32767),2*i)
  }
  return result
}

const hash=data=>createHash('sha256').update(data).digest('hex')
async function download(file,url,checksum) {
  if(existsSync(file) && (!checksum || hash(readFileSync(file))===checksum)) return
  mkdirSync(dirname(file),{recursive:true})
  console.log('Downloading',file)
  for(let i=0;i<3;i++) {
    try {
      const res=await fetch(url,{signal:AbortSignal.timeout(180000)})
      if(!res.ok) throw Error('HTTP '+res.status+' '+url)
      const bytes=Buffer.from(await res.arrayBuffer())
      if(checksum && hash(bytes)!==checksum) throw Error('Invalid SHA-256 for '+file)
      if(file.endsWith('.json')) JSON.parse(bytes)
      if(file.endsWith('.onnx') && bytes.length<1000000) throw Error('Incomplete ONNX graph')
      writeFileSync(file+'.part',bytes)
      renameSync(file+'.part',file)
      return
    } catch(e) {
      console.warn(e.message,e.cause?.message??'')
      if(i===2) throw e
      await new Promise(r=>setTimeout(r,1000*(i+1)))
    }
  }
}

async function render(dir,voice) {
  if(!/^[MF][1-5]$/.test(voice)) throw Error('Choose M1-M5 or F1-F5')
  const plan=JSON.parse(readFileSync(join(dir,'plan.json'),'utf8'))
  const base='https://huggingface.co/supertone-oss-archive/supertonic-3/resolve/aafc6e32416a594460b32413efc49d7fe4ce6d46/'
  const preset='voice_styles/'+voice+'.json'
  await download('helper.mjs','https://raw.githubusercontent.com/supertone-oss-archive/supertonic/1e9799e964ea4c0dad7cde993b65c3c813a7b373/nodejs/helper.js','073f028cac7d6bdb0fedc3969e61cf5ef0b0b51734f89693b2b1346b687f41c5')
  for(const f of ['LICENSE','onnx/tts.json','onnx/unicode_indexer.json',preset,'onnx/duration_predictor.onnx','onnx/text_encoder.onnx','onnx/vocoder.onnx','onnx/vector_estimator.onnx'])
    await download(f,base+f)
  const {loadTextToSpeech,loadVoiceStyle}=await import('./helper.mjs')
  const tts=await loadTextToSpeech(resolve('onnx'))
  const style=loadVoiceStyle([resolve(preset)])
  const output=[]
  mkdirSync('clips',{recursive:true})
  for(const w of plan.works) {
    if(!/^[a-z0-9_-]+$/i.test(w.id)) throw Error('Invalid work ID')
    for(const track of ['guide','story','answer']) {
      for(const [i,line] of w[track].entries()) {
        const words=pronunciation(line)
        const name=w.id+'-'+track+'-'+i+'.pcm'
        const file=join('clips',hash('v1-'+voice+'-'+words)+'.pcm')
        if(!existsSync(file)) {
          const {wav,duration}=await tts.call(words,'ko',style,10,.98,.34)
          const data=pcm(wav.slice(0,Math.round(duration[0]*tts.sampleRate)),tts.sampleRate)
          writeFileSync(file+'.tmp',data)
          renameSync(file+'.tmp',file)
        }
        console.log(voice,name,(readFileSync(file).length/44100).toFixed(2)+'s')
        output.push({file,name})
      }
    }
  }
  // Do not replace the previous voice until the full set has rendered.
  for(const {file,name} of output) {
    const target=join(dir,name)
    copyFileSync(file,target+'.new')
    renameSync(target+'.new',target)
  }
  writeFileSync(join(dir,'Voice.txt'),'Supertonic 3 / '+voice+' / ko / '+output.length+' clips\n')
  console.log('Korean voice ready:',output.length,'clips')
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  render(process.argv[2],process.argv[3]||'F1').catch(e=>{ console.error(e);process.exitCode=1 })
}
