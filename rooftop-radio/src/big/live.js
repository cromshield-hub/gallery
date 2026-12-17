import {plan,motion} from './steps.js'

// The analyser knows the current pitch only. Light it on detection, then
// give a dancer half a beat to reach it. At most one hop per dancer is queued.
export function liveDuet(keys){
 const home=[55,72].map((n,i)=>plan([{at:-4,n}],keys,i))
 let paths,source,previous,clock,lastNote,lastAttack,lastStep,turn
 function reset(frame){
  paths=home.slice()
  source=frame.sourceId
  clock=0
  previous=frame.phase
  lastStep=-1
  lastNote=lastAttack=null
  turn=0
 }
 return function follow(frame){
  const {phase,playing,liveKey,attack}=frame
  if(!paths||frame.sourceId!==source||phase<previous-.05||phase>previous+2)reset(frame)
  if(playing)clock+=Math.max(0,phase-previous)
  previous=phase
  if(!playing||liveKey<0)lastNote=null
  else if((lastNote!==liveKey||attack!==lastAttack)&&clock-lastStep>=.36){
   // Keep a gap down the centre. Each side has a complete octave so a
   // sustained bass line or high solo can still be traded between dancers.
   const i=turn
   const old=paths[i].at(-1)
   if(old.at<=clock){
    const start=i?67:51,n=start+(liveKey-start+36)%12
    const next=plan([{at:clock+.5,n}],keys,i,old)[0]
    next.travel=.5
    paths[i]=[old,next]
    turn=1-i
    lastStep=clock
    lastNote=liveKey
    lastAttack=attack
   }
  }
  return paths.map((path,i)=>{
   const move=motion(path,clock,i,true)
   if(path.length===2&&clock<path[1].at)move.cue=path[1].n
   return move
  })
 }
}
