// One speaker per visit to a group. Distances are horizontal so children
// and the cat can be greeted from either of the two camera heights.
// Allow for the stool and the corner of the long table on the entry path.
const reach={C:2.25,G:2.25}
export function encounters(actors){
  const groups=new Map()
  for(const actor of actors){
    if(!groups.has(actor.unit))groups.set(actor.unit,{members:[],near:false})
    groups.get(actor.unit).members.push(actor)
  }
  let speaking=null
  return (time,eye,visible)=>{
    const choices=[]
    for(const [unit,group] of groups){
      const radius=reach[unit]??1.85
      let nearest=Infinity
      for(const person of group.members){
        person.distance=eye?Math.hypot(eye.x-person.x,eye.z-person.z):Infinity
        nearest=Math.min(nearest,person.distance)
      }
      if(!eye||nearest>radius+.5){
        group.near=false
        group.spoken=false
      }else if(!group.near&&nearest<=radius){
        group.near=true
        group.since=time
        group.first=group.members.find(p=>p.distance===nearest)
      }
      // The next visit can also begin after a rest AND a new approach.
      if(group.spoken){
        if(time-group.end<15)group.far=nearest
        else{
          group.far=Math.max(group.far,nearest)
          if(group.far-nearest>=.35&&nearest<=radius)group.spoken=false
        }
      }
      for(const person of group.members){
        const delay=person===group.first?0:.24
        person.facing=group.near&&person.distance<=radius+(person.facing ? .85 : .6)&&time-group.since>=delay
        if(!group.near||person.distance>radius+.5)continue
        const focus=visible(person)
        if(focus===null)continue
        choices.push({person,group,score:person.distance+focus*2.3})
      }
    }
    if(speaking){
      if(time<speaking.until&&choices.some(c=>c.person===speaking.person))return speaking
      speaking=null
    }
    // Do not queue every bystander while the visitor stands still.
    const best=choices.sort((a,b)=>a.score-b.score)[0]
    if(!best||best.group.spoken||!best.person.facing||time-best.group.since<.32)return null
    const {person,group}=best
    const duration=person.unit==='G'?2.6:4.2
    group.far=Math.min(...group.members.map(p=>p.distance))
    group.spoken=true
    group.end=time+duration
    speaking={person,since:time,until:group.end}
    return speaking
  }
}
