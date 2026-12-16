export const wave=(t,p,phase=0)=>Math.sin(2*Math.PI*(t/p+phase))
export const wrap=(t,p)=>((t%p)+p)%p
export const pulse=(t,center,radius)=>Math.abs(t-center)>=radius?0:Math.cos((t-center)*Math.PI/(radius*2))**2
export {commonPeriod as cycle} from './transport.js'

// The three gusts enter from the left, right and crown respectively.
export function gust(t){
  const phase=wrap(t,210)
  const variant=phase<70?0:phase<140?1:2
  return {variant,age:phase-[41,105,178][variant]}
}

export const walkers=[
  {x:231,y:344,period:1.5,offset:0,gain:1},
  {x:420,y:327,period:2,offset:.4,gain:.71},
  {x:449,y:309,period:1.8,offset:.85,gain:.46}
]
export function timeTable({scene,sounds}){
  const events=[]
  const add=(id,period,at,effect,level=1,rate=1)=>{
    if(sounds.some(s=>s.id===id))events.push({id,period,at,effect,level,rate})
  }
  for(const sound of sounds)if(sound.period)add(sound.id,sound.period,sound.period*.32,null)
  switch(scene.id){
    case 'magpie':
      add('snow',126,52.8,'powder')
      add('snow',280,229.5,'wings',.8,.76)
      break
    case 'kanbara':
      for(const w of walkers)add('steps',w.period/2,w.offset,'walk',w.gain,.85+w.gain*.2)
      break
    case 'ice':
      add('bells',63,15,'horse')
      add('dog',180,68,'chase')
      add('dog',90,6.52,'dog')
      add('children',126,39,'puck')
      break
    case 'tomte':
      add('chime',120,60,'magic')
      add('snow',20,13,'snow',.4)
      break
    case 'santa':
      add('bells',20,4,'ribbon')
      for(let i=0;i<3;i++)add('laugh',180,149+i*.39,'wink',1,1-i*.09)
      break
    case 'christmas-eve':
      add('dishes',180,73,'glance')
      add('dishes',180,73.19,'glance',.7,1.4)
      for(let i=0;i<3;i++)add('children',180,75+i*.25,'glance',.9,1-i*.1)
      break
    case 'silent-night':
      add('children',90,32,null,.6)
      break
  }
  return events
}

export function musicLevel(t,on,narrating){
  let level=narrating?10**(-12/20):1
  if(on.wings)level*=1-.8*pulse(wrap(t,280),230,2.4)
  if(on.breeze)level*=1-Math.min(1,1.55*pulse(gust(t).age,4.5,1.5))
  return level
}

// Return all cues in a half-open interval. A long delayed frame never repeats a cue.
export function due(events,from,to,on){
  const result=[]
  for(const cue of events){
    if(cue.effect&&!on[cue.effect] || cue.effect==='chase'&&!on.dog)continue
    const first=Math.ceil((from-cue.at)/cue.period)
    for(let i=first; i*cue.period+cue.at<to;i++){
      const time=i*cue.period+cue.at
      if(cue.effect==='horse'&&on.halt&&pulse(wrap(time,280),152,4)>.2)continue
      result.push({...cue,time})
    }
  }
  return result
}
