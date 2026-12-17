import * as T from 'three'
import {naRadio} from './duet/na-radio.js'
import na from './duet/na-radio.json' with {type:'json'}
import {workshop} from '../../src/workshop.js'
import {person} from '../../src/actors/person.js'
import models from '../../src/actors/models.json' with {type:'json'}
import {construct} from './scene.js'
import {navigation,distance} from './navigation.js'
import {areas,height} from './layout.js'
import {initial,byId} from './personas.js'
import {mannerisms} from '../../../character-library/mannerisms.js'
import story from './story.json' with {type:'json'}
import {deckBpm} from '../../src/venues.js'

const {sin,cos,PI,min,max,sqrt}=Math
const v=(...xyz)=>new T.Vector3(...xyz),down=v(0,-1,0),up=v(0,1,0)
import {dress} from './mesh.js'
import {addFriends} from './friends.js'
import {roseGesture,rosePose} from './rose.js'
import {relaxed,glances} from './rhythm.js'
function acoustic(parent){
 const body=new T.Group()
 parent.add(body)
 const axe=new T.Shape()
 axe.moveTo(-.523,0)
 for(const k of [1,-1]){
  if(k===1){
   axe.bezierCurveTo(-.523,.359,-.251,.468,-.004,.31)
   axe.bezierCurveTo(.131,.216,.162,.31,.292,.29)
   axe.bezierCurveTo(.434,.275,.461,.125,.46,0)
  }else{
   axe.bezierCurveTo(.461,-.125,.434,-.275,.292,-.29)
   axe.bezierCurveTo(.162,-.31,.131,-.216,-.004,-.31)
   axe.bezierCurveTo(-.251,-.468,-.523,-.359,-.523,0)
  }
 }
 const colors={walnut:'#773422',spruce:'#e5a24f',ivory:'#ffe1a0',dark:'#321e21',metal:'#e8d8bd'}
 const mats=new Map()
 function item(geo,c,x,y,z){
  if(!mats.has(c)){
   const color=colors[c]||c
   // Match the painted hands even when the soundboard faces away from the lamp.
   mats.set(c,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:c==='metal'?.38:.25,roughness:.64}))
  }
  const mesh=new T.Mesh(geo,mats.get(c))
  mesh.position.set(x,y,z);body.add(mesh);return mesh
 }
 const block=(x,y,z,w,h,d,c)=>item(new T.BoxGeometry(w,h,d),c,x,y,z)
 const disk=(x,y,z,r,c)=>item(new T.CylinderGeometry(r,r,.006,52).rotateX(PI/2),c,x,y,z)
 for(const [depth,z,c,scale] of [[.189,-.189,'walnut',1],[.009,.001,'ivory',1],[.006,.013,'spruce',.977]]){
  const panel=item(new T.ExtrudeGeometry(axe,{depth,bevelEnabled:false,curveSegments:32}),c,0,0,z)
  panel.scale.set(scale,scale,1)
 }
 for(const [n,[size,c]] of [[.147,'dark'],[.137,'ivory'],[.129,'walnut'],[.122,'ivory'],[.113,'#170f17']].entries())
  disk(.081,0,.021+n*.004,size,c)
 block(-.243,0,.036,.074,.285,.03,'dark')
 block(-.223,0,.054,.014,.19,.01,'ivory')
 block(.833,0,-.012,1.01,.122,.116,'walnut')
 block(.764,0,.044,1.083,.128,.02,'dark')
 block(1.398,0,.004,.248,.155,.083,'walnut')
 block(1.29,0,.058,.016,.139,.014,'ivory')
 for(let i=1;i<20;i++){
  const x=1.294-1.516*(1-2**(-i/12))
  block(x,0,.055,.005,.124,.004,'metal')
  if([3,5,7,9,12,15].includes(i))disk(x+.023,0,.055,.008,'ivory')
 }
 const wires=[]
 for(let i=0;i<6;i++){
  const k=i<3?-1:1,x=1.328+(i%3)*.076
  block(x,k*.084,0,.026,.041,.021,'metal')
  block(x,k*.108,0,.037,.026,.032,'ivory')
  disk(x,k*.05,.049,.015,'metal')
  const str=block(.532,(i-2.5)*.018,.065,1.516,.0029,.003,'metal')
  wires.push(str)
 }
 return {body,wires}
}
// Hinge solution with a fixed upper arm and forearm, in the chest's local frame.
function arm(chain,wrist,pole,point){
 const {shoulder,elbow,hand}=chain
 const axis=wrist.clone().sub(shoulder.position),d=axis.length()
 axis.normalize()
 const a=elbow.position.length(),b=hand.position.length()
 const h=(a*a-b*b+d*d)/(2*d)
 const hinge=shoulder.position.clone().addScaledVector(axis,h)
 hinge.addScaledVector(pole.addScaledVector(axis,-axis.dot(pole)).normalize(),sqrt(max(0,a*a-h*h)))
 const fromDown=dir=>new T.Quaternion().setFromUnitVectors(down,dir.normalize())
 const lower=fromDown(wrist.clone().sub(hinge))
 shoulder.quaternion.copy(fromDown(hinge.sub(shoulder.position)))
 elbow.quaternion.copy(shoulder.quaternion).invert().multiply(lower)
 hand.quaternion.copy(lower).invert().multiply(fromDown(point))
}
function between(part,top,end){
 const dir=top.clone().sub(end)
 part.position.lerpVectors(top,end,.5)
 part.scale.y=dir.length()
 part.quaternion.setFromUnitVectors(up,dir.normalize())
}
export function sit(actor,scene,left,equipped,roseMode){
 const {root,legs,hips,spine,neck,head,arms,eyes}=actor
 const deck=areas[story.performance.location]
 const seat=story.placeholders.seats[left?'left':'right']
 root.scale.setScalar(seat.scale)
 root.position.set(deck.x+seat.x,height.deck+.066,deck.b-.266)
 root.rotation.y=seat.yaw
 scene.add(root)
 const rose=arms[0].rose
 const gesture=rose&&roseGesture(roseMode)
 if(rose)actor.chest.add(rose)
 dress(root)
 const guitar=left?null:acoustic(actor.chest)
 if(!left){
  const strap=new T.Mesh(new T.CylinderGeometry(.034,.038,.59,12),new T.MeshStandardMaterial({color:'#5c3525'}))
  strap.position.set(.289,.281,.205);strap.rotation.x=-.62;strap.scale.x=.53
  actor.chest.add(strap)
 }
 for(const {k} of legs){
  const sole=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:'#322223',opacity:.29,depthWrite:false,transparent:true}))
  sole.rotation.x=-PI/2;sole.scale.set(.106,.156,1)
  sole.position.copy(root.localToWorld(v(k*(left?.172:.274),0,.913)))
  sole.position.y=.01;scene.add(sole)
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:'#301833',opacity:.34,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.copy(root.position);shadow.position.y=height.deck+.004
 shadow.scale.set(.249,.165,1);scene.add(shadow)
 const habits=mannerisms()
 let level=0
 return f=>{
  const {dt,playing,time,energy,quiet}=f
  const intensity=playing?(quiet?.4:1)*(left?min(1,.52+energy*.81):1):0
  level=T.MathUtils.damp(level,intensity,8,dt)
  const {phase,stroke,listen,fret,ring}=f.gesture
  const sway=sin(phase*.5-.19)*level*.65,pulse=cos(phase-.37)*level*.48
  const breathe=sin(time*1.64)*.014
  hips.rotation.z=.021*sway
  spine.rotation.set(.042+breathe+.047*pulse,0,(left?.118:.049)*sway+breathe)
  neck.rotation.set(.035+.077*pulse,(left?.26:-.155)+.143*sin(time*.694),-.069*sway+breathe)
  head.rotation.set(.026*sin(time*1.4)+level*.049*cos(phase-.7)-level*listen*.075,level*listen*(left?.36:-.41),left?-.069:.036)
  if(eyes)eyes.scale.y=1-.945*max(0,cos(time*1.75))**140
  for(const {k,thigh,calf,ankle} of legs){
   const start=v(k*.157,.015,0)
   const knee=v(k*(left?.149:.244),.037,.763)
   const toe=v(k*(left?.172:.274),-root.position.y/root.scale.y+.012,.853+(left?.05*k*sway:0))
   toe.y+=max(0,pulse*k)*.056
   ankle.position.copy(toe);ankle.rotation.y=k*.121
   between(thigh,start,knee)
   between(calf,knee,toe.add(v(0,.154,0)))
  }
  if(left){
   for(const {k,...chain} of arms)arm(chain,v(k*.18,-.132+.035*pulse,.527),v(k,-.56,0),v(-k*.35,-.29,.84))
   if(actor.tail)actor.tail.rotation.x=.07+.138*sway
   actor.react?.({time,sway,pulse,listen:level*listen})
  }else{
   const transfer=gesture?.(f)
   const strum=transfer?.strum??1
   const pose=habits(f.profile,{dt,playing,level:level*strum,listen,fret,stroke})
   actor.face?.apply(pose,equipped)
   if(pose){
    head.rotation.x+=.079*pose.pucker-1.82*pose.lift
    head.rotation.z-=.074*pose.wink
   }
   const {body,wires}=guitar

   body.position.set(-.19,.144,.473);body.rotation.z=.213+.021*sway
   const local=(x,y,z)=>v(x,y,z).applyQuaternion(body.quaternion).add(body.position)
   const sweep=stroke*level*strum
   const wrist=local(-.072,.082+.137*sweep,.16)
   if(rose){
    head.rotation.x+=.125*transfer.reach
    head.rotation.z+=.047*transfer.reach
    const grip=rosePose(actor,transfer,wrist,sway,sweep,pose?.pucker??0)
    arm(arms[0],grip.wrist,grip.pole,grip.point)
    rose.position.copy(grip.position)
    rose.quaternion.copy(grip.rotation)
    rose.scale.setScalar(grip.scale)
   }else arm(arms[0],wrist,v(-1,-.05,.08),v(.85,-.49,-.36))
   // Same scale length and nut as the visible fret markers.
   const neck=1.294-1.516*(1-2**(-fret/12))
   const chord=T.MathUtils.lerp(.896,neck,level)
   arm(arms[1],local(chord,-.111,.065),v(.2,-1,.03),v(.207,1,.22))
   wires.forEach((wire,i)=>wire.position.y=(i-2.5)*.018+.0025*sin(time*35+i)*level*strum*ring)
  }
 }
}
export function mount(canvas,equipped=new Set(),roseMode=null,headSize){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.021,190)
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
 const {front,vine}=construct(scene)
 const audience=addFriends(scene)
 const gesture=relaxed(),attention=glances(deckBpm)
 const atelier=workshop()
 const duo=story.performance.cast.map(({model,seat})=>{
  const actor=model===na.id?naRadio(headSize):person(atelier,models.find(m=>m.id===model),{expressive:seat==='right'})
  return sit(actor,scene,seat==='left',equipped,roseMode)
 })
 const at=v()
 let width=0,height=0,profile=initial
 return {navigation:navigation(camera),accelerated:true,
 select(id){profile=byId(id)??initial},
 render(f){
  f.profile=profile
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(w!==width||h!==height){
   width=w;height=h;renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  vine.tick(f)
  f.gesture=gesture(f)
  audience(f.time,attention(f))
  duo.forEach(update=>update(f))
  const {yaw,tilt,zoom,x,center,z}=f
  const dist=distance(zoom,camera.aspect)
  at.set(x,center,z)
  camera.position.set(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)).multiplyScalar(dist).add(at)
  front.visible=camera.position.z<3.68||tilt>.56
  camera.lookAt(at)
  renderer.render(scene,camera)
 }}
}
