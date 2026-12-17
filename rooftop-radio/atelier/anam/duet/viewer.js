import * as T from 'three'
import {naRadio,fitHead} from './na-radio.js'
import {person} from '../../../src/actors/person.js'
import models from '../../../src/actors/models.json' with {type:'json'}
import {workshop} from '../../../src/workshop.js'
import {dress} from '../mesh.js'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
const na=naRadio(),ruby=person(workshop(),models.find(m=>m.id==='ruby-v1'))
const input=document.querySelector('input'),by=id=>document.getElementById(id)
if(location.protocol==='file:')by('roof').href='./Radio-2003.html'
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
let yaw=0,drag
function draw(){
 const face=active('face'),boots=active('boots'),pair=active('pair'),smile=active('smile')
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const aspect=w/h,close=face||boots,spacing=pair?(close ? .53 : .831):0
 const extent=Math.max(face?1.39:boots?1.26:3.98,(2*spacing+(close?1.02:1.64))/aspect)
 camera.position.set(0,face?2.924:boots?.49:1.79,6)
 Object.assign(camera,{left:-aspect*extent/2,right:aspect*extent/2,top:extent/2,bottom:-extent/2})
 camera.updateProjectionMatrix()
 ruby.root.visible=pair
 ruby.root.position.x=-spacing
 na.root.position.x=spacing
 na.root.rotation.y=ruby.root.rotation.y=yaw
 fitHead(na,input.value)
 na.head.rotation.z=smile?-.09:0
 na.eyes.scale.y=1
 na.react({time:0,listen:smile?1:0,sway:0})
 document.querySelector('output').textContent=input.value+'%'
 const url=new URL(by('roof').href)
 url.searchParams.set('head',input.value)
 by('roof').href=url.href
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
 for(const id of ['smile','pair','face','boots'])toggle(by(id),false)
 input.value=100;turn(0)
}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,yaw}
}
canvas.onpointermove=e=>{
 if(drag)turn((drag.yaw+(e.clientX-drag.x)*.014)*180/Math.PI)
}
canvas.onlostpointercapture=()=>{drag=null}
new ResizeObserver(()=>{
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
 draw()
}).observe(canvas)
