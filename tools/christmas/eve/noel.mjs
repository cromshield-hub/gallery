// An original four-beat setting of the traditional English First Noel.
// Only oscillators and seeded noise are used, including the percussion.
import {writeFileSync,unlinkSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const rate=36000,bpm=110,beat=60/bpm,bars=60,tau=Math.PI*2
const samples=Math.round(bars*4*beat*rate),mix=new Float32Array(samples*2)
let seed=4579
function random(){return (seed=seed*16807%2147483647)/2147483647}
function play(kind,note,start,beats,amp,pan=0){
  const attack={pad:.18,lead:.025,keys:.006,bass:.011}[kind]||.002
  const tail={pad:.64,keys:.42,bell:.8,lead:.23}[kind]||.09
  const length=beat*beats,total=length+tail
  const omega=tau*440*2**((note-69)/12)
  let smooth=0
  for(let j=0,i=Math.round(rate*start*beat)*2;j<rate*total;j++,i+=2){
    const t=j/rate,p=omega*t
    const env=Math.min(t/attack,1)*Math.min(1,(total-t)/tail)**2
    let val
    if(kind==='keys')val=Math.sin(p+.9*Math.exp(-5*t)*Math.sin(p*2.01))+.42*Math.sin(p*1.002)+.18*Math.sin(p*3.005)*Math.exp(-4*t)
    if(kind==='lead')val=Math.sin(p+.057*Math.sin(31*t))+.22*Math.sin(2*p)+.09*Math.sin(3*p)+.33*Math.sin(.996*p)+.12*Math.sin(4*p)*Math.exp(-7*t)
    if(kind==='pad')val=.55*Math.sin(p*.996)+.48*Math.sin(p*1.004)+.33*Math.sin(p*2.001)+.14*Math.sin(p*3.006)
    if(kind==='bass')val=Math.sin(p)+.51*Math.sin(2*p)*Math.exp(-4*t)+.17*Math.sin(3*p)+.14*Math.sin(4*p)*Math.exp(-8*t)
    if(kind==='bell')val=Math.sin(p)+.26*Math.sin(p*2.008)+.33*Math.sin(p*2.77)*Math.exp(-6*t)+.11*Math.sin(p*4.13)
    if(kind==='kick')val=Math.sin(tau*(49*t+2.15*(1-Math.exp(-49*t))))+.14*(random()-.5)*Math.exp(-76*t)
    if(kind==='hat'||kind==='snare'){
      const noise=random()*2-1
      smooth+=(noise-smooth)*(kind==='hat'?.63:.235)
      val=kind==='hat'?noise-smooth:.55*Math.sin(tau*178*t)*Math.exp(-17*t)+1.26*smooth+.16*noise
    }
    const gain=amp*env*val*Math.exp(-decays[kind]*t)
    const idx=i%mix.length
    mix[idx]+=gain*(1-pan)
    mix[idx+1]+=gain*(1+pan)
  }
}
const decays={pad:.12,keys:1.28,lead:.44,bass:1.55,bell:2.6,kick:11,hat:26,snare:12}
const chords={
  D:[38,54,57,62,64],A:[37,52,57,59,64],Bm:[35,50,54,57,61],G:[31,50,55,59,62],
  Em:[40,52,55,59,62],As:[33,52,55,59,62],A7:[33,52,55,57,61],D2:[42,50,54,57,64]
}
const verse=['D','A','Bm','D2','G','D2','As','D']
const chorus=['D','A','Bm','D2','G','Em','As','D']
const notes=[
  [[62,1.95],[64,.5],[66,.5],[67,.93]],[[69,2.92],[71,.5],[73,.5]],
  [[74,1.42],[73,1.45],[71,.95]],[[69,2.7],[71,.5,3],[73,.5]],
  [[74,1.5],[73,1.5],[71,.96]],[[69,1.42],[71,1.46],[73,.96]],
  [[74,1.46],[69,1.47],[67,.92]],[[66,2.86]]
]
const refrain=[
  [[62,1.94],[64,.5],[66,.5],[67,.92]],[[69,2.88],[74,.55],[73,.48]],
  [[71,2.8],[71,.57,3],[71,.42]],[[78,2],[76,.98],[74,.9]],
  [[74,1.34],[73,1.45],[71,.97]],[[69,1.42],[71,1.48],[73,.93]],
  [[74,1.47],[69,1.47],[67,.95]],[[66,2.85]]
]
// Pickups and cadences sit over the last beat of the previous bar.
function melody(bar,section,full){
  const start=bar*4
  for(const [i,n] of [66,64].entries())play('keys',n,start-1+i*.5,.46,.17)
  section.forEach((line,index)=>{
    let time=0
    for(const [pitch,d,at] of line){
      if(at!==undefined)time=at
      const t=start+index*4+time
      play(full?'lead':'keys',pitch,t,d*.97,full?.13:.177,-.035)
      play('bell',pitch+12,t,.86,full?.043:.029,.16)
      if(full)play('keys',pitch-12,t,d*.78,.065,.14)
      time+=Math.round(d*2)/2
    }
  })
}
const sequence=['G','A7','Bm','A7',...verse,...verse,...chorus,'G','A7','Bm','D2','Em','G','As','A7',...verse,...chorus,...chorus]
for(const bar of [4,12,36])melody(bar,notes,bar===12)
for(const bar of [20,44,52])melody(bar,refrain,true)
for(const [bar,id] of sequence.entries()){
  const t=4*bar,full=bar>=12&&(bar<28||bar>=36),drums=bar>=4&&bar!==35
  const [root,...chord]=chords[id]
  chord.forEach((n,i)=>{
    const side=i%2?1:-1
    play('pad',n,t,3.97,.048,side*.44)
    for(const dt of [0,1.52,2.53])play('keys',n,t+dt+i*.012,.75,dt?.037:.056,side*.27)
    if(!drums||bar>=28&&bar<36){
      play('bell',n+12,t+i*.5,1.6,.083,side*.23)
      play('keys',n+12,t+2+i*.5,1.35,.071,-side*.35)
    }else play('bell',n+12,t+.52+i*.97,.33,.018,side*.53)
  })
  for(const dt of full?[0,.76,1.5,2,2.75,3.5]:[0,1.5,2.5,3.5]){
    play('bass',root+(dt===3.5?7:dt===1.5?12:0),t+dt,dt===0?.72:.4,dt===0?.23:.16)
  }
  if(!drums)continue
  for(const dt of full?[0,1.52,2,3.5]:[0,2])play('kick',0,t+dt,.43,.33)
  for(const dt of [1,3])play('snare',0,t+dt+.014,.34,full?.24:.18)
  for(let i=0;i<8;i++)play('hat',0,t+i*.5+(i%2?.025:0),i===7?.37:.15,(i%2?.15:.078)*(.85+random()*.27),.26)
  if([11,19,27,43,51].includes(bar))for(const dt of [3.5,3.75])play('snare',0,t+dt,.21,.13,-.15)
}
for(const ms of [31,69,109,188,276,409,818]){
  const delay=2*Math.round(ms*rate/1000)
  for(let i=0;i<mix.length;i++)mix[i]+=mix[((i+mix.length-delay)%mix.length)^1]*.12*Math.exp(-ms/590)
}
for(let i=0;i<mix.length;i++)mix[i]=.9*Math.tanh(1.48*mix[i])
mkdirSync('build',{recursive:true})
const pcm='build/noel.pcm'
writeFileSync(pcm,Buffer.from(mix.buffer))
execFileSync('python3',['tools/christmas/vorbis.py','public/data/animations/christmas/eve/noel.ogg',String(rate),pcm],{stdio:'inherit'})
unlinkSync(pcm)
