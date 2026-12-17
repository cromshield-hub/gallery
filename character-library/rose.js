import * as T from 'three'

const v=(...xyz)=>new T.Vector3(...xyz)
const q=()=>new T.Quaternion()
const digits=['thumb','index','middle','ring','little']
const common=['shoulder','elbow','hand','thigh','calf','ankle','toe']
const extended=['clavicle','upperTwist','forearmRoll',...digits]
const rot=(x=0,y=0,z=0)=>q().setFromEuler(new T.Euler(x,y,z))
const clamp=x=>Math.max(0,Math.min(1,x||0))

// Vertex spans from the ink strokes in rose-v1. Fail closed on a different mesh.
function morph(group,count,name,deltas){
 const mesh=group.children.find(o=>o.isMesh&&o.geometry.attributes.position.count===count)
 if(!mesh)throw Error('Unexpected rose topology: '+name)
 mesh.name=name
 const g=mesh.geometry,p=g.attributes.position
 g.morphTargetsRelative=true
 g.morphAttributes.position=Object.entries(deltas).map(([key,delta])=>{
  const a=new T.Float32BufferAttribute(new Float32Array(3*count),3)
  a.name=key
  for(let i=0;i<count;i++){
   const d=delta(i,p.getX(i),p.getY(i))
   if(d)a.setXYZ(i,...d)
  }
  return a
 })
 mesh.updateMorphTargets()
 return Object.keys(deltas)
}

function face(get,bind){
 const keys=morph(get('head'),20436,'InkFace',{
  mouth:(i,x)=>{
   if(i<9000||i>=9576)return
   const t=clamp((x+.026)/.086)
   return [.015*t,.022*t*t+.011*(1-t)**3,.0035]
  },
  brow:i=>i>=4212&&i<5220?[0,.026,0]:i>=7272&&i<8280?[0,.009,0]:null
 })
 bind('InkFace','morphTargetInfluences',p=>keys.map(key=>clamp(p[key])))
 for(const side of [0,1]){
  const name='Part_'+(side+6),lid=get(name)
  bind(name,'scale',p=>[1,1-.94*clamp(p['lid'+side]),1])
  for(const n of [3528,1188]){
   const key='Eye'+side+'_'+n
   morph(lid,n,key,{eyes:i=>n===1188||i>=1152?[.023,0,side?-.008:.011]:null})
   bind(key,'morphTargetInfluences',p=>[clamp(p.eyes)])
  }
 }
}

// Two-link reach in chest space. Use a forward waypoint to clear the jacket.
function reachPose(start,end,a,b){
 const delta=end.clone().sub(start),d=delta.length(),axis=delta.normalize()
 if(d>=a+b||d<=Math.abs(a-b))throw Error('Unreachable cuff')
 const pole=v(.25,-1,.06)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const along=(a*a-b*b+d*d)/(2*d)
 const elbow=start.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(a*a-along*along))
 const fromDown=dir=>q().setFromUnitVectors(v(0,-1,0),dir.normalize())
 const upper=fromDown(elbow.clone().sub(start))
 const lower=fromDown(end.clone().sub(elbow))
 const hand=fromDown(v(-1,.15,-.12))
 return {shoulder1:upper,elbow1:upper.clone().invert().multiply(lower),hand1:lower.clone().invert().multiply(hand)}
}
export function humanoid(scene,faceAdapter=face){
 scene.updateMatrixWorld(true)
 const get=name=>scene.getObjectByName(name)
 const full=!!get('clavicle0')
 const sides=full?[...common,...extended]:common
 const names=['hips','spine','chest','neck','head',...[0,1].flatMap(i=>sides.map(part=>part+i))]
 const joints=names.map(name=>{
  const node=get(name)
  if(!node)throw Error('Missing joint '+name)
  const {position,quaternion,scale,parent}=node
  return {name,parent:names.includes(parent.name)?parent.name:null,rest:[...position,...quaternion,...scale]}
 })
 const paths=[]
 const bind=(name,type,read)=>paths.push({path:name+'.'+type,type,read})
 faceAdapter(get,bind)
 let mid={},goal={}
 if(full&&get("Lee0")){
  const local=n=>get('chest').worldToLocal(get(n).getWorldPosition(v()))
  const solve=at=>reachPose(local('shoulder1'),at,get('elbow1').position.length(),get('hand1').position.length())
  mid=solve(v(.58,.05,.6))
  goal=solve(local('Lee0').add(v(.198,-.055,.046)))
 }
 for(const name of names){
  const base=get(name).quaternion
  bind(name,'quaternion',p=>{
   let r=base.clone()
   if(goal[name]&&p.reach){
    const t=clamp(p.reach)
    // Spherical Bezier through the open pose toward the opposite wrist.
    r.slerp(mid[name],t).slerp(mid[name].clone().slerp(goal[name],t),t)
   }
   if(p.curl&&digits.some(d=>name===d+'1'))
    r.multiply(rot(-p.curl*(name==='thumb1'?.25:.48)))
   return r.multiply(rot(p[name+'.x'],p[name+'.y'],p[name+'.z'])).toArray()
  })
 }
 return {joints,paths,controls:['mouth','brow','eyes','lid0','lid1',...(goal.shoulder1?['reach','curl']:['sway']),...names.flatMap(n=>['.x','.y','.z'].map(k=>n+k))]}
}
