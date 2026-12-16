import {ripples,rows} from './spectrum.js'
import {BufferAttribute,DynamicDrawUsage} from 'three'

// A single point batch carries all of the musical lights, in stage coordinates.
// The final fields identify the group and its lamp index or relative position.
export function lighting(lamps){
 const {glow}=lamps.userData
 const power=new BufferAttribute(new Float32Array(glow.length),1).setUsage(DynamicDrawUsage)
 lamps.userData.power=power
 const eq=ripples()
 let age=1,previous=0,bottom=0,fade=0
 return function light({dt,playing,beat,bass,energy,quiet,lights:enabled=true,bpm,bands,spread}){
  eq.update(dt,bpm,bands,playing,enabled,quiet,spread)
  age+=dt
  const active=enabled&&playing
  // Only rising edges start a wave. Sustained loudness must not strobe.
  if(active&&age>=.32&&beat>.25&&beat>previous+.08){
   age=0
   const flash=Math.min(1,Math.sqrt(beat)*(.45+.65*energy))
   bottom=flash*(.35+.65*bass)
  }
  previous=active?beat:0
  const limit=active?(quiet?.22:1):0
  fade+=(limit-fade)*(1-Math.exp(-dt*(active?28:12)))
  if(!active&&fade<.001){age=1;fade=0}
  let changed=false
  for(let i=0;i<glow.length;i++){
   const [,,,,,group,position]=glow[i]
   let value
   if(group==='cable'){
    value=eq.height[position]
   }else if(group==='led'){
    const column=Math.floor(position/rows),row=position%rows
    const body=Math.max(0,Math.min(1,eq.height[column]*rows-row))
    const top=Math.max(0,1-Math.abs(eq.peak[column]*rows-1-row))
    value=.85*Math.max(body,.76*top)
   }else{
    const t=age-position*.06
    const wave=t<=0?0:Math.min(1,t/.045)*Math.exp(-Math.max(0,t-.045)*9)
    value=fade*wave*bottom
   }
   if(value>.003||power.array[i]!==0){
    power.array[i]=value>.003?value:0
    changed=true
   }
  }
  if(changed)power.needsUpdate=true
 }
}
