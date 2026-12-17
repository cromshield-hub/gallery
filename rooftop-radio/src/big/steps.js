import {Vector3} from 'three'
import {deck} from '../../music/deck.mjs'
import score from '../../music/deck.json' with {type:'json'}

export const bpm=score.bpm
export const seconds=score.seconds
const {sin,cos,PI,min,max,abs}=Math
const clamp=x=>min(1,max(0,x))
const ease=x=>x*x*(3-2*x)
const whiteWidth=12.36/20

// C3 to A5 fits the complete melody, including the two modulations.
export function layout(){
 const keys=[]
 let white=0
 for(let n=48;n<=81;n++){
  const black=[1,3,6,8,10].includes(n%12)
  const x=(white-9.5-(black?.5:0))*whiteWidth
  if(!black)white++
  keys.push({n,x,black,width:black?.378:whiteWidth-.031,y:black?.838:.652})
 }
 return keys
}

export function parts(){
 const bass=[],melody=[],chords=new Map()
 deck(score,(voice,n,at,length,level,pan,role)=>{
  if(role==='melody')melody.push({at,n})
  if(role==='bass')bass.push({at,n:n+12})
  if((voice==='pizz'||voice==='piano')&&!role&&Math.round(at)%2&&abs(at-Math.round(at))<.04){
   const b=Math.round(at)
   if(!chords.has(b))chords.set(b,[])
   chords.get(b).push(n)
  }
 })
 const left=[]
 for(const [i,hit] of bass.entries()){
  left.push(hit)
  // Pick one real off-beat chord tone between bass landings. Leave space
  // at cadences and in the music-box verse for longer leaps and balances.
  const candidates=chords.get(hit.at+1)
  const section=Math.floor(hit.at/64)
  if(!candidates||hit.at%16===14||section===3||hit.at%8===6&&section!==6)continue
  const center=(hit.n+bass[i+1].n)/2
  const pitch=candidates.map(n=>n>62?n-12:n).sort((a,b)=>abs(a-center)-abs(b-center))[0]
  left.push({at:hit.at+1,n:pitch})
 }
 return [left,melody]
}

// Store landing poses. A short step keeps the other shoe planted. Larger
// intervals use a travelling hop, with the leading foot taking the weight.
export function plan(notes,keys,player,last){
 const steps=[]
 for(const [j,{n,at}] of notes.entries()){
  const key=keys[n-48],next=notes[j+1]
  const direction=Math.sign(n-(last?.n??n))||Math.sign(n-(next?.n??n))||(player?1:-1)
  const z=key.black?1.804:2.9+.333*sin(at*PI/4+player*.87)
  const hit=new Vector3(key.x,key.y,z)
  let foot=direction>0?1:0
  let support
  if(last){
   // When retreating by just one key, rock back on the other foot.
   for(const i of [last.foot,1-last.foot]){
    const old=last.feet[i]
    const span=(hit.x-old.x)*(i===0?1:-1)
    if(span>.46&&span<1.29&&old.distanceTo(hit)<1.53){
     foot=1-i;support=old.clone();break
    }
   }
  }
  if(!support){
   if(key.x<-5.18||n===66)foot=0
   if(key.x>5.18||n===64)foot=1
   const x=hit.x+(foot?-1:1)*whiteWidth*(j%5===2?1.62:1.12)
   support=new Vector3(x,.652,key.black?2.542:z+.254*cos(j))
  }
  const feet=foot?[support,hit]:[hit,support]
  const distance=last?max(...feet.map((p,i)=>p.distanceTo(last.feet[i]))):0
  const travel=last?min((at-last.at)*.82,.49+.18*distance+(at-last.at>1?.22:0)):0
  last={n,at,feet,foot,travel,distance}
  steps.push(last)
 }
 return steps
}

export function locate(steps,beat){
 let lo=0,hi=steps.length
 while(lo+1<hi){
  const mid=(lo+hi)>>1
  if(steps[mid].at<=beat)lo=mid
  else hi=mid
 }
 return lo
}

export function motion(steps,beat,player,live=false){
 const i=locate(steps,beat),step=steps[i],next=steps[i+1]
 const age=beat-step.at
 const t=next?clamp(1-(next.at-beat)/next.travel):0
 const phrase=Math.floor(beat/8)
 const quiet=live?0:clamp(beat-192)*clamp(256-beat)
 const cadence=step.at%16===14
 const accent=step.at%4===0?1:.72
 const pulse=sin(PI*clamp(age/.46))**2
 const press=ease(clamp(age/.072))*(1-ease(clamp((age-.072)/.343)))
 const flight=next?min(.566,.51*next.travel**2):0
 const weight=(step.foot*2-1)*(1-ease(t))+(next?next.foot*2-1:0)*ease(t)
 const feet=step.feet.map((start,k)=>{
  const end=next?.feet[k]??start
  const distance=start.distanceTo(end)
  const swing=distance>.015||next?.foot===k
  const phase=clamp((t-.105)/.895)
  const u=swing?(k===next?.foot?ease(t):ease(phase)):0
  const p=start.clone().lerp(end,u)
  const lift=sin((k===next?.foot?t:phase)*PI)
  if(swing){
   const arc=4*(k===next?.foot?t:phase)*(1-(k===next?.foot?t:phase))
   p.y+=arc*flight*(1-.43*quiet)+lift*.055
   p.z+=lift*(k===next?.foot?.09:-.125)
  }
  if(k===step.foot)p.y-=.081*press*(1-u)
  // Lift the free heel on a long note, then settle before pushing off.
  const hold=next?next.at-next.travel-step.at:2
  if(hold>.58&&k!==step.foot){
   const kick=sin(PI*clamp(age/hold))**2
   p.y+=kick*(cadence?.56:.255)
   p.z+=kick*(cadence?.37:.15)
  }
  return p
 })
 const travel=next?(next.feet[0].x-step.feet[0].x)*sin(PI*t):0
 const finish=live?0:clamp((beat-446)/1.6)
 return {feet,weight,beat,phrase,quiet,accent,pulse,press,travel,player,step,age,finish,
  push:sin(PI*t),cadence,hit:step.n}
}
