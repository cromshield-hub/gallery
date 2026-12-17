export const curves={
 linear:t=>t,
 smooth:t=>t*t*(3-2*t),
 ease:t=>t*t*t*(t*(t*6-15)+10),
 out:t=>1-(1-t)**3
}

// A segment uses the incoming key's curve. Every clip returns to rest.
export function timeline(motion){
 const {duration,tracks}=motion
 if(!(duration>0&&Number.isFinite(duration)))throw Error('Invalid duration')
 return Object.fromEntries(Object.entries(tracks).map(([channel,points])=>{
  const keys=[[0,0,'linear'],...points.map(([t,v,e='smooth'])=>[t,v,e]),[duration,0,'ease']]
  keys.forEach(([t,v,e],i)=>{
   if(!Number.isFinite(t)||!Number.isFinite(v)||!Object.hasOwn(curves,e)||i&&t<=keys[i-1][0])
    throw Error('Invalid key in '+motion.id+'/'+channel)
  })
  return [channel,keys]
 }))
}

export function sample(tracks,expressions,time){
 const pose={}
 for(const [channel,keys] of Object.entries(tracks)){
  const i=keys.findIndex(([t])=>time<=t)
  if(i<=0)continue
  const [a,from]=keys[i-1], [b,to,ease]=keys[i]
  const strength=from+(to-from)*curves[ease]((time-a)/(b-a))
  for(const [name,value] of Object.entries(expressions[channel]??{[channel]:1}))
   pose[name]=(pose[name]??0)+strength*value
 }
 return pose
}
