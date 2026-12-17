import {Group, Mesh} from 'three'

export const fingerNames=['index','middle','ring','little','thumb']
export const newJoints=['clavicle','upperTwist','forearmRoll',...fingerNames]
function pivot(parent,name,x=0,y=0,z=0){
 const joint=new Group()
 joint.name=name
 joint.position.set(x,y,z)
 parent.add(joint)
 return joint
}
// The hand already contains separate sets of triangles. Partition those
// triangles and their existing ink shell without changing a single vertex.
function fingers(hand,side){
 const palm=hand.children.filter(g=>g.isMesh)
 if(palm.length!==2||palm.some(o=>o.geometry.attributes.position.count!==7128)){
  throw Error('Expected the original rose-v1 palm, four fingers and thumb')
 }
 const joints=fingerNames.map((name,i)=>i===4?
  pivot(hand,name+side,side?-.066:.066,-.047,.033):
  pivot(hand,name+side,(i-1.5)*.04,-.088,.052))
 for(const obj of palm){
  const geo=obj.geometry,n=geo.attributes.position.count/6
  for(let i=0;i<=5;i++){
   const chunk=geo.clone()
   for(const [key,attr] of Object.entries(geo.attributes)){
    const stride=n*attr.itemSize
    chunk.setAttribute(key,new attr.constructor(attr.array.slice(i*stride,(i+1)*stride),attr.itemSize))
   }
   if(!i){obj.geometry=chunk;continue}
   const joint=joints[i-1]
   const segment=new Mesh(chunk,obj.material)
   segment.position.copy(joint.position).negate()
   joint.add(segment)
  }
 }
}

export function articulate(root,link){
 for(const i of [0,1]){
  const arm=root.getObjectByName('shoulder'+i)
  const elbow=root.getObjectByName('elbow'+i)
  const hand=root.getObjectByName('hand'+i)
  const clav=pivot(arm.parent,'clavicle'+i,arm.position.x*.42,arm.position.y,0)
  arm.position.sub(clav.position)
  clav.add(arm)
  pivot(arm,'upperTwist'+i).add(elbow)
  const roll=pivot(elbow,'forearmRoll'+i)
  roll.add(hand)
  fingers(hand,i)
  const setting=pivot(roll,'link'+i,0,-.387,0)
  setting.rotation.y=i?-.45:-2.53
  const cuff=link.clone()
  cuff.name='Lee'+i
  cuff.position.set(0,0,.132)
  cuff.rotation.set(0,0,i?0:Math.PI)
  cuff.scale.setScalar(1.91)
  setting.add(cuff)
 }
 root.name='rose-v1-lee'
}

// Optional motion check. The rest pose and the base performer are untouched.
export function testPose(root,t){
 for(const i of [0,1]){
  const side=i?1:-1,free=i?1:.38
  const joint=k=>root.getObjectByName(k+i)
  joint('clavicle').rotation.z=side*.204*t*free
  joint('upperTwist').rotation.y=side*.38*t*free
  joint('forearmRoll').rotation.y=-side*1.04*t*free
  for(const [j,name] of fingerNames.entries()){
   const digit=joint(name)
   digit.rotation.x=-t*(j===4?.39:.57+j*.145)*free
   digit.rotation.z=t*(j===4?side*.44:(j-1.5)*.102)
  }
 }
}
