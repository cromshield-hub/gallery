import * as T from 'three'
import {naRadio,fitHead} from './na-radio.js'
import {person} from '../../../src/actors/person.js'
import models from '../../../src/actors/models.json' with {type:'json'}
import {workshop} from '../../../src/workshop.js'
import {floorDancer} from '../../../src/big/dance.js'
import {layout,plan,parts,motion,bpm,seconds} from '../../../src/big/steps.js'
import {dress} from '../mesh.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
const na=naRadio(),ruby=person(workshop(),models.find(m=>m.id==='ruby-v1'))
const input=document.querySelector('input'),by=id=>document.getElementById(id)
if(location.protocol==='file:')by('roof').href='./Radio-2003.html'
input.defaultValue=String(na.model.headPercent)
input.value=input.defaultValue
const buttons=[...document.querySelectorAll('[data-angle]')]
const active=id=>by(id).getAttribute('aria-pressed')==='true'
const toggle=(node,value)=>node.setAttribute('aria-pressed',value)
const footShadow=new T.MeshBasicMaterial({color:0x422d2a,opacity:.14,transparent:true})
for(const actor of [na,ruby]){
 dress(actor.root)
 scene.add(actor.root)
 actor.hips.position.y=1.71
 actor.setFeet([new T.Vector3(-.206,0,.04),new T.Vector3(.235,0,-.05)])
 for(const {ankle} of actor.legs){
  const shadow=new T.Mesh(new T.CircleGeometry(1,36),footShadow)
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(0,.002,.083)
  shadow.scale.set(.216,.305,1)
  ankle.add(shadow)
 }
 for(const {shoulder,elbow,k} of actor.arms){
  shoulder.rotation.set(.03,0,k*.176)
  elbow.rotation.set(-.216,0,-k*.123)
 }
}
// Both models receive the very same left-hand part from the stream stage.
const dancers=[floorDancer(ruby,-1),floorDancer(na,-1)]
const steps=plan(parts()[0],layout(),0)
const still=[]
for(const actor of dancers)actor.root.traverse(g=>{
 if(g.isGroup)still.push([g,g.position.clone(),g.quaternion.clone(),g.scale.clone()])
})
let yaw=0,drag,elapsed=0,previous=0,raf
const up=new T.Vector3(0,1,0),centre=new T.Vector3()
function animate(now){
 if(previous)elapsed=(elapsed+Math.min(.1,(now-previous)/1000))%seconds
 previous=now
 draw()
 raf=requestAnimationFrame(animate)
}
function pause(){
 cancelAnimationFrame(raf)
 previous=0
 raf=null
 by('pause').textContent='계속'
}
function play(){
 by('pause').textContent='멈춤'
 raf=requestAnimationFrame(animate)
}
function compare(on){
 pause()
 toggle(by('dance'),on)
 by('pause').hidden=!on
 if(on){
  toggle(by('pair'),true)
  for(const id of ['boots','face'])toggle(by(id),false)
  elapsed=0
  play()
 }else{
  for(const [g,p,q,s] of still){
   g.position.copy(p);g.quaternion.copy(q);g.scale.copy(s)
  }
  draw()
 }
}
by('dance').onclick=()=>compare(!active('dance'))
by('pause').onclick=()=>raf?pause():play()
function draw(){
 const face=active('face'),boots=active('boots'),pair=active('pair'),smile=active('smile')
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const dancing=active('dance')
 const aspect=w/h,close=face||boots
 const spacing=pair?(close ? .57 : dancing?1.56:.831):0
 const extent=Math.max(face?1.39:boots?1.26:dancing?4.42:3.98,(2*spacing+(close?1.14:dancing?3.2:1.64))/aspect)
 camera.position.set(0,face?2.924:boots?.49:1.79,6)
 Object.assign(camera,{left:-aspect*extent/2,right:aspect*extent/2,top:extent/2,bottom:-extent/2})
 camera.updateProjectionMatrix()
 ruby.root.visible=pair

 na.root.rotation.y=ruby.root.rotation.y=yaw
 fitHead(na,input.value)
 const move=dancing?motion(steps,elapsed*bpm/60,0):null
 for(const [i,actor] of dancers.entries()){
  const x=i?spacing:-spacing
  if(move){
   actor.pose(elapsed,move)
   const focus=face?actor.head:actor.hips
   actor.root.worldToLocal(focus.getWorldPosition(centre)).applyAxisAngle(up,yaw)
   actor.root.position.set(x-centre.x,face?3.01-centre.y:-.652,-centre.z)
  }else{
   actor.root.position.set(x,0,0)
   actor.eyes.scale.y=1
  }
 }
 if(!move)na.head.rotation.z=smile?-.09:0
 na.react({time:elapsed,listen:smile?1:0,sway:move?.weight||0})
 const output=document.querySelector('output')
 const value=input.value+'%'
 if(output.textContent!==value||!by('roof').href.includes('head=')){
  output.textContent=value
  const url=new URL(by('roof').href)
  url.searchParams.set('head',input.value)
  by('roof').href=url.href
 }
 renderer.render(scene,camera)
}
function turn(degrees){
 yaw=degrees*Math.PI/180
 for(const b of buttons)toggle(b,+b.dataset.angle===degrees)
 draw()
}
for(const b of buttons)b.onclick=()=>turn(+b.dataset.angle)
for(const id of ['smile','pair','face','boots'])by(id).onclick=()=>{
 if(id==='face')toggle(by('boots'),false)
 if(id==='boots')toggle(by('face'),false)
 toggle(by(id),!active(id));draw()
}
input.oninput=draw
by('reset').onclick=()=>{
 compare(false)
 for(const id of ['smile','pair','face','boots'])toggle(by(id),false)
 input.value=input.defaultValue;turn(0)
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,yaw}
}
canvas.onpointermove=e=>{
 if(drag)turn((drag.yaw+(e.clientX-drag.x)*.014)*180/Math.PI)
}
canvas.onlostpointercapture=()=>{drag=null}
const view=new URLSearchParams(location.search)
if(view.has('dance'))compare(true)
else if(view.has('face'))toggle(by('face'),true)
new ResizeObserver(()=>{
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
 draw()
}).observe(canvas)
