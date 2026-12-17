import preset from './preset.json' with {type:'json'}
const {min,max,exp}=Math

// Bands arrive from low to high. Each flower listens to its own group of
// spectral peaks. A short hold lets a pluck unfurl before the petals relax.
export function envelopes({count,response:r,pollen}=preset){
 const opening=new Float32Array(count),peaks=opening.slice(),hold=opening.slice(),dust=opening.slice()
 function update({dt,bands,playing,lights=true,quiet=false,bpm=0}){
  const active=playing&&lights&&bands?.length
  const decay=r.release*min(1.35,max(.84,120/(bpm||120)))
  for(let i=0;i<count;i++){
   let value=0
   if(active){
    const end=Math.round((i+1)*bands.length/count)
    for(let j=Math.round(i*bands.length/count);j<end;j++)value=max(value,bands[j])
    value=min(1,max(0,(value-r.threshold)/(1-r.threshold)))**1.23
    if(quiet)value*=.45
   }
   if(value>=peaks[i]||!active){
    peaks[i]=value
    hold[i]=r.hold
   }else if((hold[i]-=dt)<=0)peaks[i]=value
   const gap=peaks[i]-opening[i]
   opening[i]+=gap*(1-exp(-dt/(gap>0?r.attack:decay)))
   if(opening[i]<.001)opening[i]=0
   dust[i]=active?pollen.perSecond*max(0,(opening[i]-.12)/.88)**1.65:0
  }
 }
 return {opening,dust,update}
}
