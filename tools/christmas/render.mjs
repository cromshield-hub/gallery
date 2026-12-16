import {readFileSync,writeFileSync,readdirSync,mkdirSync,unlinkSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {arrange} from './score.mjs'
const rate=32000,tau=2*Math.PI
// attack, release, hammer decay, vibrato depth and harmonic amplitudes
const voices={
  piano:[.004,.65,1.35,0,[1,.46,.23,.14,.065,.04,.024,.017]],
  sleigh:[.003,.17,10,0,[1,.12,.28]],
  oboe:[.07,.24,0,.002,[1,.64,.51,.4,.26,.16]],
  felt:[.009,1.5,1.5,0,[1,.38,.14,.05]],viola:[.23,.47,0,.002,[1,.54,.35,.15,.1]],
  flute:[.15,.28,0,.003,[1,.17,.05]],koto:[.006,.8,2.6,0,[1,.52,.38,.27,.12,.12]],
  violin:[.088,.23,0,.0035,[1,.66,.48,.29,.27,.19,.09,.08]],cello:[.16,.41,0,.002,[1,.82,.47,.33,.21,.14,.11]],
  pizz:[.008,.21,6,0,[1,.5,.3,.17]],harpsichord:[.004,.22,3.5,0,[1,.6,.4,.3,.24,.2,.17,.14]],
  celesta:[.005,1.2,2.1,0,[1,.06,.03,.1]],bell:[.004,1.15,2,0,[1,.2,.09]],
  glock:[.004,.86,3,0,[1,.09]],box:[.005,1.02,2.9,0,[1,.32,.09,.18]],
  bass:[.012,.2,4,0,[1,.76,.56,.34]],bassoon:[.04,.1,0,.002,[1,.85,.76,.42,.26,.17]],
  bells:[.006,.16,8,0,[1,.52,.27]],guitar:[.009,.34,2.8,0,[1,.7,.38,.22,.11]],
  clarinet:[.065,.17,0,.001,[1,.08,.47,.04,.18,.015,.04]],choir:[.38,.64,0,.003,[1,.35,.44,.17,.26,.09]],
  organ:[.12,1.4,0,0,[1,.59,.32,.2,.11,.04]]
}
function write(folder,id,data){
  mkdirSync('build',{recursive:true})
  const temp='build/'+id+'.pcm'
  writeFileSync(temp,Buffer.from(data.buffer))
  const run=spawnSync('python3',['tools/christmas/vorbis.py',folder+'/'+id+'.ogg',String(rate),temp],{stdio:'inherit'})
  unlinkSync(temp)
  if(run.status!==0)throw run.error||Error(run.signal||'Encoder failed')
}
function perform(score){
  const out=new Float32Array(rate*score.seconds*2)
  for(const {part,pitch,time,length,level,pan} of arrange(score)){
    const [attack,release,decay,vib,amps]=voices[part]
    const hz=440*2**((pitch-69)/12), step=tau*hz/rate
    const sustain=length*(decay?1:.93), total=sustain+release
    const metallic=['box','celesta','glock','bells','bell'].includes(part)
    let phase=0
    for(let j=0,i=2*Math.round(rate*time);j<total*rate;j++,i+=2){
      const t=j/rate
      phase+=step*(1+vib*Math.sin(32*t+time))
      let sum=0
      for(let k=0;k<amps.length && (k+1)*hz<rate*.47;k++)
        sum+=amps[k]*Math.sin(phase*(k+1))
      if(part==='piano'){
        sum=.62*sum+.32*Math.sin(phase*1.0014)+.23*Math.sin(phase*2.0034)
          +.19*Math.sin(phase*3.009)*Math.exp(-7*t)
      }
      if(part==='sleigh'){
        sum=.32*sum+.6*Math.sin(phase*1.52)+.46*Math.sin(phase*2.17)+.44*Math.sin(phase*3.572)
          +.41*Math.sin(phase*2.307)+.27*Math.sin(phase*4.065)
      }
      if(metallic)sum+=.32*Math.sin(phase*2.756)*Math.exp(-6*t)
      if(part==='choir')sum+=.54*(Math.sin(phase*.996)+Math.sin(phase*1.006))
      const env=Math.min(1,t/attack)*Math.min(1,(total-t)/release)**2*Math.exp(-decay*t)
      const value=sum*env*level*.21
      const index=i%out.length
      out[index]+=value*(1-pan)
      out[index+1]+=value*(1+pan)
    }
  }
  // Cross-fed room reflections wrap through the score boundary.
  for(const ms of [43,83,147,229,351,536,793,1331,2053]){
    const delay=Math.round(rate*ms/1000)*2
    const gain=Math.exp(-ms/950)*.18
    for(let i=0;i<out.length;i++)out[i]+=out[((i+out.length-delay)%out.length)^1]*gain
  }
  for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]*1.55)
  return out
}
const music='public/data/music/christmas'
for(const file of readdirSync(music).filter(f=>f.endsWith('.json'))){
  const score=JSON.parse(readFileSync(music+'/'+file))
  if(process.argv[2]&&process.argv[2]!==score.id)continue
  write(music,score.id,perform(score))
  console.log(score.id)
}
function foley({tone,hz,duration}){
  const out=new Float32Array(2*Math.round(rate*duration))
  let seed=182,n=0,p=0
  for(let i=0;i<out.length;i+=2){
    const t=i/2/rate,u=t/duration
    const noise=(seed=seed*16807%2147483647)/1073741824-1
    n+=(noise-n)*Math.min(1,tau*hz/rate)
    const freq={chirp:1+.26*Math.sin(t*26),voice:1+.18*Math.sin(u*4),bark:1.3-u*.8,
      creak:1+.13*Math.sin(18*t)+.04*noise,knock:1.6-u,murmur:1+.09*Math.sin(12*t)}[tone]??1
    p+=tau*hz*freq/rate
    let v=Math.sin(p)+.4*Math.sin(2*p)
    if(tone==='noise')v=2*n
    if(tone==='murmur')v=(v+Math.sin(p*.73)+Math.sin(p*1.4))*(.3+.15*Math.sin(23*t))
    if(tone==='bell')v+=.38*Math.sin(2.67*p)
    if(tone==='voice'||tone==='bark')v+=.5*Math.sin(p*3)+n
    const percussive=['bell','knock','bark'].includes(tone)
    const envelope=percussive?Math.min(1,t*300)*Math.exp(-6*u):Math.sin(u*Math.PI)**2
    out[i]=out[i+1]=.46*v*envelope
  }
  return out
}
if(!process.argv[2])for(const category of ['nature','animals','objects','people']){
  const folder='public/data/sounds/'+category
  for(const sound of JSON.parse(readFileSync(folder+'/christmas.json')))write(folder,sound.id,foley(sound))
}
