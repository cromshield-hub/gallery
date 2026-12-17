import {Quaternion,Vector3} from 'three'
import {person} from './person.js'
import {showActor} from './cast.js'
import models from './models.json' with {type:'json'}

const v=(...a)=>new Vector3(...a)
const down=v(0,-1,0)
const {sqrt,max,min}=Math

// Transfer the band leader's choreography to a taller skeleton. Keep the
// stage-space contacts and solve the elbow for the new mouth position.
function vocalist(s,lead,model){
 const body=person(s,model)
 const {root,hips,spine,chest,neck,arms,head,tail,eyes,flourish}=body
 root.position.copy(lead.base.position)
 root.scale.setScalar(.962)
 s.cyl(root,0,.005,0,.85,.009,.85,'#384672',18)
 const mouth=s.part(head,0,model.style==='ink'?-.208:-.149,model.style==='ink'?.245:.277)
 s.orb(mouth,0,0,0,.041,.029,.017,'#581c34')
 const {shoulder,elbow,hand}=arms[1]
 const mic=s.part(hand,0,-.1,0)
 s.cyl(mic,0,.118,0,.052,.548,.038,'242337')
 s.cyl(mic,0,.322,0,.061,.034,.061,'#ffdb87')
 s.orb(mic,0,.446,0,.128,.137,.128,'54526d')
 s.cyl(mic,0,.441,0,.134,.019,.134,'232237',16)
 const feet=[v(),v()]
 const grip=new Quaternion()
 function pose(phase,time){
  const {torso}=lead,yaw=torso.rotation.y
  hips.position.copy(torso.position)
  hips.position.y=1.559+1.13*(torso.position.y-1.12)
  hips.rotation.set(0,yaw,0)
  for(const [i,{foot}] of lead.legs.entries()){
   feet[i].copy(foot.position).multiplyScalar(1.13)
   const delta=v(body.legs[i].k*.163,0,0).applyQuaternion(hips.quaternion).add(hips.position).sub(feet[i])
   const span=sqrt(max(0,1.55**2-delta.x**2-delta.z**2))
   hips.position.y=min(hips.position.y,feet[i].y+.15+span)
  }
  body.setFeet(feet,yaw)
  spine.rotation.set(torso.rotation.x*.61,0,torso.rotation.z*.58)
  chest.rotation.set(torso.rotation.x*.39,0,torso.rotation.z*.42)
  neck.quaternion.copy(lead.head.quaternion)
  if(tail)tail.quaternion.copy(lead.scarf.quaternion)
  if(eyes)eyes.scale.y=lead.eyes.scale.y
  mouth.scale.y=max(.001,lead.mouth.scale.y-.38)
  const left=arms[0]
  left.shoulder.quaternion.copy(lead.arms[0].quaternion)
  left.elbow.quaternion.copy(lead.forearms[0].quaternion)
  if(flourish)flourish(time,{beat:phase,finish:0},0)

  // The microphone axis points up the handle toward the singer's lips.
  grip.copy(lead.mic.quaternion)
  const offer=min(1,max(0,(lead.mic.rotation.x+.13)/.94))
  const tip=mouth.position.clone().add(v(.127,-.052,.192)).applyQuaternion(head.quaternion)
    .add(head.position).applyQuaternion(neck.quaternion).add(neck.position)
  const target=tip.add(v(0,-.446,0).applyQuaternion(grip))
    .lerp(v(.444,lead.mic.position.y-.146,lead.mic.position.z),offer)
  // Upper arm .51, forearm to palm .56.
  const direction=target.sub(shoulder.position)
  const d=min(1.067,max(.056,direction.length()))
  direction.normalize()
  const bend=v(.81,-1,.12)
  bend.addScaledVector(direction,-bend.dot(direction)).normalize()
  const projection=(d*d+.51**2-.56**2)/(2*d)
  const first=direction.clone().multiplyScalar(projection)
    .addScaledVector(bend,sqrt(max(0,.51**2-projection**2)))
  const second=direction.multiplyScalar(d).sub(first)
  shoulder.quaternion.setFromUnitVectors(down,first.normalize())
  elbow.quaternion.setFromUnitVectors(down,second.normalize())
    .premultiply(shoulder.quaternion.clone().invert())
  mic.quaternion.copy(shoulder.quaternion).multiply(elbow.quaternion).invert().multiply(grip)
 }
 return {body,mic,mouth,pose}
}

export function leadCast(s,lead){
 const guests=models.filter(m=>m.roles.includes('band.vocal')).map(m=>vocalist(s,lead,m))
 let current
 function select(id){
  const next=guests.find(g=>g.body.model.id===id)
  if(!next&&id!=='original')return false
  current=next
  showActor(lead.base,!current)
  for(const guest of guests)showActor(guest.body.root,guest===current)
  return true
 }
 select('original')
 return {select,get current(){return current},pose(phase,time){current?.pose(phase,time)}}
}
