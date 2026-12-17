import catalog from '../../../character-library/accessories.json' with {type:'json'}
import profiles from '../../../character-library/personas.json' with {type:'json'}
import story from './story.json' with {type:'json'}

const player=story.performance.cast.find(p=>p.seat==='right')
export const options=profiles.filter(p=>p.model===player.model&&player.personas.includes(p.id))
export const byId=id=>options.find(p=>p.id===id)
export const initial=byId(player.defaultPersona)??options[0]

export const accessories=catalog.filter(item=>item.model===player.model&&player.accessories.includes(item.id))
export const storageKey='rooftop-look:'+player.model

// Keep the outfit independent of the expression clock. Explicit preview links
// take precedence over locally saved choices without writing them on load.
export function createLook(query,saved){
 let selected=byId(query.get('persona'))??byId(saved?.persona)??initial
 const equipped=new Set()
 for(const {id} of accessories){
  const value=query.get(id)
  if(value==='on'||(value!=='off'&&Array.isArray(saved?.accessories)&&saved.accessories.includes(id)))equipped.add(id)
 }
 return {
  get selected(){return selected},
  equipped,
  choose(id){
   const next=byId(id)
   if(!next)return false
   selected=next
   return true
  },
  toggle(id){
   const item=accessories.find(a=>a.id===id)
   if(!item||equipped.delete(id))return
   for(const other of accessories)if(other.slot===item.slot)equipped.delete(other.id)
   equipped.add(id)
  },
  snapshot(){return {persona:selected.id,accessories:[...equipped]}}
 }
}
