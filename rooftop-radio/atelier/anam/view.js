import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {addFriends} from './friends.js'
import {construct} from './scene.js'
import {areas,floor,canStand} from './layout.js'
const $=id=>document.getElementById(id),scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
const canvas=renderer.domElement
canvas.tabIndex=0
$('stage').append(canvas)
const {town,lids,stairs}=construct(scene)
const friends=addFriends(scene)
friends(0)
const lens=new T.PerspectiveCamera(58,1,.027,190),plan=new T.OrthographicCamera(-8,8,5,-5,.1,160)
const orbit=new OrbitControls(lens,canvas)
orbit.minDistance=3;orbit.maxDistance=45;orbit.maxPolarAngle=1.46;orbit.enableDamping=true
const starts={walk:[1.38,3.51,.99,-.118],deck:[-.498,2.74,1.04,-.346],room:[2.18,-.31,-2.345,-.39],container:[.24,-1.626,1.233,-.358],seat:[-2.364,1.613,1.063,-.31],vine:[-4.94,.973,1.006,.262]}
const keys=new Set(),pad={x:0,y:0}
let view,camera,walking=false,dirty=true,yaw=0,pitch=0,roof=true,last=0,drag
orbit.addEventListener('change',()=>dirty=true)
function changeRoof(on){
 lids.visible=on
 $('lid').setAttribute('aria-pressed',String(on));$('lid').textContent=on?'지붕 열기':'지붕 닫기'
 renderer.shadowMap.needsUpdate=true;dirty=true
}
function labelMap(){
 const el=$('map'),ctx=el.getContext('2d')
 el.width=innerWidth*2;el.height=innerHeight*2;ctx.scale(2,2)
 if(view!=='plan')return
 const scale=innerWidth/(plan.right-plan.left)
 const label=(x,z,name,detail)=>{
  const u=innerWidth/2+x*scale,v=innerHeight/2+z*scale
  const size=innerWidth>690?14:11
  ctx.font='600 '+size+'px system-ui';ctx.textAlign='center'
  const w=ctx.measureText(name).width+16
  ctx.fillStyle='#171f20d9';ctx.beginPath();ctx.roundRect(u-w/2,v-14,w,26,6);ctx.fill()
  ctx.fillStyle='#fff1d4';ctx.fillText(name,u,v+4)
  if(detail&&innerWidth>740){ctx.font='12px system-ui';ctx.fillStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(detail,u,v+32);ctx.shadowBlur=0}
 }
 for(const [key,name] of [['container','컨테이너'],['room','생활방'],['deck','평상']]){
  const a=areas[key]
  if(key==='room'){
   label(4.08,1.057,'큰방 · 5인')
   if(innerWidth>532){label(3.396,-2.93,'옷방');label(4.24,-1.34,'화장실');label(5.926,-1.72,'부엌')}
  }else label(a.x,a.z,key==='container'?'컨테이너 · PC 5대':name,a.w.toFixed(2)+' × '+a.h.toFixed(2)+' m')
 }
 label(2.26,4.11,'올라오는 계단')
 if(innerWidth>700){
  label(-6.48,-.08,'나팔꽃');label(-.27,-1.09,'문');label(1.48,.122,'문')
 }
}
function resize(){
 const w=innerWidth,h=innerHeight,aspect=w/h
 renderer.setSize(w,h)
 lens.aspect=aspect;lens.updateProjectionMatrix()
 const half=Math.max(5.85,7.84/aspect,4.56*h/Math.max(180,h-206))
 Object.assign(plan,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});plan.updateProjectionMatrix()
 if(view==='overview'){
  const dist=Math.max(13.9,17.45/aspect,10*h/Math.max(198,h-202))
  orbit.maxDistance=Math.max(45,dist*1.6)
  lens.position.copy(orbit.target).add(new T.Vector3(-.24,.94,1).normalize().multiplyScalar(dist))
  orbit.update()
 }
 labelMap();dirty=true
}
function eye(){return view==='seat'?1.176:1.61}
function look(){lens.rotation.set(pitch,yaw,0,'YXZ');dirty=true}
function switchView(next){
 view=next;walking=!!starts[view];keys.clear();drag=null
 orbit.enabled=view==='overview';camera=view==='plan'?plan:lens
 if(!walking&&document.pointerLockElement===canvas)document.exitPointerLock()
 document.body.classList.toggle('walk',walking)
 town.visible=view!=='plan';stairs.visible=true
 for(const b of $('views').children)b.setAttribute('aria-pressed',String(view===b.dataset.v))
 $('lid').disabled=view==='plan'
 changeRoof(view==='plan'?false:roof)
 if(walking){
  const [x,z,y,p]=starts[next];yaw=y;pitch=p
  lens.position.set(x,eye()+floor(x,z),z);look()
 }else if(view==='plan'){
  plan.position.set(0,20,0);plan.up.set(0,0,-1);plan.lookAt(0,0,0)
 }else{
  orbit.target.set(0,.7,0);orbit.enableDamping=false;orbit.update();orbit.enableDamping=true
 }
 $('hint').textContent=walking?(matchMedia('(pointer:coarse)').matches?'왼쪽 패드로 걷기 · 화면 드래그로 시선 이동':'WASD 이동 · Shift 달리기 · 드래그로 시선 이동 · 더블클릭으로 마우스 고정 · Esc 해제'):view==='plan'?'도면 기준 추정 치수　 13.96 × 7.80 m':'드래그로 회전 · 휠로 확대 · 계단에서 걷기'
 const u=new URL(location.href);u.searchParams.set('view',view)
 try{history.replaceState(null,'',u)}catch{}
 resize()
}
$('lid').onclick=()=>changeRoof(roof=!roof)
$('reset').onclick=()=>switchView(view)
for(const b of $('views').children)b.onclick=()=>switchView(b.dataset.v)
window.addEventListener('resize',resize)
window.addEventListener('keydown',e=>{
 if(!walking||e.altKey||e.metaKey||e.ctrlKey)return
 if(/^(Key[WASDQEZC]|Arrow|Shift)/.test(e.code)){keys.add(e.code);e.preventDefault()}
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.onblur=()=>{keys.clear();pad.x=pad.y=0;drag=null}
canvas.onpointerdown=e=>{
 canvas.focus()
 if(walking){canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.ondblclick=()=>{if(walking)canvas.requestPointerLock?.()?.catch(()=>{})}
document.addEventListener('mousemove',e=>{
 if(walking&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.0021)
})
function turn(x,y,s){yaw-=x*s;pitch=T.MathUtils.clamp(pitch-y*s,-1.53,1.53);look()}
canvas.onpointermove=e=>{
 if(!drag||!walking||document.pointerLockElement)return
 turn(e.clientX-drag[0],e.clientY-drag[1],.004)
 drag=[e.clientX,e.clientY]
}
const stick=$('pad')
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const b=stick.getBoundingClientRect()
 pad.x=T.MathUtils.clamp((e.clientX-b.x-56)/39,-1,1);pad.y=T.MathUtils.clamp((e.clientY-b.y-56)/39,-1,1)
 stick.firstChild.style.transform='translate('+pad.x*37+'px,'+pad.y*37+'px)'
}
stick.onpointerup=stick.onpointercancel=()=>{pad.x=pad.y=0;stick.firstChild.style.transform=''}
const has=(...codes)=>+codes.some(k=>keys.has(k.length===1?'Key'+k:k))
function move(dt){
 const u=has('D','E','C','ArrowRight')-has('A','Q','Z','ArrowLeft')+pad.x
 const v=has('W','E','Q','ArrowUp')-has('S','Z','C','ArrowDown')-pad.y
 const d=dt*(has('ShiftLeft','ShiftRight')?4.57:2.19)/Math.max(1,Math.hypot(u,v))
 const p=lens.position
 if(u||v){
  if(view==='seat'){view='deck';for(const b of $('views').children)b.setAttribute('aria-pressed',String(view===b.dataset.v))}
  const dx=d*(Math.cos(yaw)*u-Math.sin(yaw)*v),dz=d*(-Math.sin(yaw)*u-Math.cos(yaw)*v)
  if(canStand(p.x+dx,p.z))p.x+=dx
  if(canStand(p.x,p.z+dz))p.z+=dz
  dirty=true
 }
 const goal=eye()+floor(p.x,p.z)
 if(Math.abs(goal-p.y)>.0001){p.y=T.MathUtils.damp(p.y,goal,13,dt);dirty=true}
}
const args=new URLSearchParams(location.search),initial=args.get('view')
if(window.self!==window.top)$('compare').hidden=true
switchView(Object.hasOwn(starts,initial)||initial==='plan'?initial:'overview')
let lastAudience=0
renderer.setAnimationLoop(t=>{
 const dt=Math.min(.048,(t-last)/1000);last=t
 if(walking)move(dt)
 else if(orbit.enabled)orbit.update()
 if(walking&&(!lastAudience||t-lastAudience>90)){friends(t/1000);lastAudience=t;dirty=true}
 if(dirty){renderer.render(scene,camera);dirty=false;canvas.dataset.ready=view}
})
