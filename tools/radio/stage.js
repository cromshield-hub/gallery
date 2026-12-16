import * as T from 'three'
import {choreography} from './singer.js'
import {lighting} from './lighting.js'
import {make} from './scene.js'
import {software} from './cpu.js'
export {startPlaylist,skipUnavailable} from './playlist.js'
export {readBands,columns} from './spectrum.js'
export {groove} from './groove.js'
export {phrases} from './singer.js'
export {detect} from './floor.js'
const {sin,cos,PI,exp,min,max}=Math

export function band(){
 const set=make()
 const light=lighting(set.lamps)
 const sing=choreography(set.performers[0])
 const {performers,meters,train,hands,setKey}=set
 let lastSecond
 function updateClock(now){
  // The station clock follows the viewer's wall time even on pause or after a hidden tab resumes.
  const second=Math.floor(now/1000)
  if(second===lastSecond)return
  lastSecond=second
  const local=new Date(now),seconds=local.getSeconds()
  const minutes=local.getMinutes()+seconds/60
  const hours=local.getHours()%12+minutes/60
  hands.second.rotation.z=-seconds*PI/30
  hands.minute.rotation.z=-minutes*PI/30
  hands.hour.rotation.z=-hours*PI/6
 }
 let drive=0,attack=0,delayed=0,release=0,follow=0
 function pose(frame){
  const {dt,time,phase,playing,beat,bass,high,energy,key,quiet,action,place,now=Date.now()}=frame
  light(frame)
  const mix=(v,to,hz)=>v+(to-v)*(1-exp(-dt*hz))
  drive=mix(drive,playing?(quiet?.48:1):0,playing?10:14)
  attack=mix(attack,playing?beat:0,beat>attack?56:15)
  delayed=mix(delayed,attack,17)
  release=mix(release,delayed,13)
  follow=mix(follow,playing&&key>=48?(key-61)/13:0,7)
  const pulses=[delayed,attack,release]
  sing(phase,time,dt,drive,delayed,energy,follow,quiet,action)
  for(let i=1;i<3;i++){
   const {torso,head,base,arms,forearms}=performers[i]
   const impact=pulses[i],cycle=PI*phase-i*.38
   const sway=sin(cycle*.5+.35*i)
   const pulse=drive*(impact*.84+.16*bass)
   base.rotation.y=[.04,.176,-.265][i]+drive*sway*.086
   torso.position.y=1.12-.10*pulse-.017*drive*(1+cos(cycle*2))
   torso.rotation.x=(i===1?.073:.024)+pulse*.078
   torso.rotation.z=drive*(sway*.059+(i===2?1:-1)*pulse*.033)
   head.rotation.x=.016+pulse*.147+drive*.046*sin(cycle-.4)
   head.rotation.y=drive*(i===1?follow*.24:sin(cycle*.25+i)*.17)
   head.rotation.z=-torso.rotation.z*.52
   if(i===1){
    for(let j=0;j<2;j++){
     arms[j].rotation.z=follow*.17+drive*.067*sin(cycle+j*PI)
     forearms[j].rotation.x=drive*(.054+.22*impact*(.72+.28*cos(cycle+j*PI)))
    }
   }else{
    forearms[0].rotation.x=drive*(.21*sin(2*cycle+.4)+.29*attack-.12)
    forearms[1].rotation.x=drive*(.08*sin(cycle*.5)+.06*follow)
   }
  }
  train.position.x=3.17*sin(time*PI/12-.4)
  updateClock(now)
  set.updateMoon(now,place)
  for(let i=0;i<meters.length;i++){
   const band=i<11?bass:i<22?energy:high
   meters[i].scale.y=.065+drive*(.12+.64*band+.44*attack)*(.6+.37*cos(i*.82+phase*PI))
  }
  setKey(playing?key:-1,dt,attack)
 }
 pose({dt:0,time:0,phase:0,playing:false,beat:0,bass:0,high:0,energy:0,key:-1})
 return {...set,pose}
}

export function mount(cv){
 const {parts,pose,root,moon}=band()
 const gl=!location.search.includes('cpu')&&cv.getContext('webgl2',{alpha:true,antialias:true})
 const renderer=gl&&new T.WebGLRenderer({canvas:cv,context:gl,alpha:true,antialias:true})
 const cam=new T.PerspectiveCamera(33,1,.1,90),world=new T.Scene()
world.add(root)
const raster=!gl&&software(parts),ctx2=!gl&&cv.getContext('2d')
let pixels
const t={value:0},px={value:1}
const solid=new T.ShaderMaterial({
 vertexShader:'attribute vec3 tint; varying vec3 v; void main(){v=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}',side:T.DoubleSide
})
const point=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{px,t},
 vertexShader:`attribute vec3 tint; attribute float size,power,led; uniform float px,t; varying vec3 col; varying float pulse,dotLight;
 void main(){
 vec3 a=position; col=tint; pulse=power; dotLight=led;
 if(size<0.){a.y=.4+mod(a.y-t*(.45+.35*tint.x),7.5);a.x+=.33*sin(t*.7+a.z*6.+a.x);col=vec3(.89,.94,1.);}
 vec4 p=modelViewMatrix*vec4(a,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=max(1.25,abs(size)*(led>.5?1.:1.+2.65*power)*px*length(modelMatrix[0].xyz)/-p.z);
 if(length(modelMatrix[0].xyz)<.01) col=vec3(0.);
 if(led>.5&&power==0.)gl_Position=vec4(2.,2.,2.,1.);
 }`,
 fragmentShader:`varying vec3 col; varying float pulse,dotLight;
 void main(){
  vec2 d=abs(gl_PointCoord-.5)*2.;
  float a=max(0.,1.-length(d));
  float ray=max(0.,1.-min(d.x,d.y)*18.);
  float glow=a*a*(.76+pulse*.38)+pulse*ray*ray*a*.7;
  if(dotLight>.5){
   float lamp=length(vec2(d.x,d.y*1.65));
   glow=pulse*(.84*(1.-smoothstep(.24,.52,lamp))+.44*a*a);
  }
  gl_FragColor=vec4(col,min(1.,glow));
 }`
})
function geo(p,c){
 const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setAttribute('tint',new T.Uint8BufferAttribute(c,3,true));return m
}
for(let g of parts){
 const {p,c,glow}=g.userData
 if(p.length){
  const mesh=geo(p,c)
  if(g.userData.positions)mesh.setAttribute('position',g.userData.positions)
  g.add(new T.Mesh(mesh,solid))
 }
 if(g===parts[0])for(let i=0;i<740;i++)glow.push([Math.random()*13.2-6.6,Math.random()*7.5,Math.random()*9.8-4.9,-.042-Math.random()*.105,Math.random()*16777216|0])
 if(glow.length){
  let P=[],C=[],S=[]
  for(let [x,y,z,r,k] of glow){P.push(x,y,z);C.push(k>>16,k>>8&255,k&255);S.push(r)}
  const m=geo(P,C)
  m.setAttribute('size',new T.Float32BufferAttribute(S,1))
  m.setAttribute('led',new T.Float32BufferAttribute(glow.map(v=>v[5]==='led'?1:0),1))
  m.setAttribute('power',g.userData.power||new T.BufferAttribute(new Float32Array(S.length),1))
  const obj=new T.Points(m,point);obj.frustumCulled=false;g.add(obj)
 }
}
 function render(frame){
  const {yaw,tilt,zoom,time}=frame
  const w=max(1,cv.clientWidth),h=max(1,cv.clientHeight)
  const ratio=min(devicePixelRatio||1,gl?1.85:1.4,Math.sqrt((gl?2100000:710000)/(w*h)))
  const W=Math.round(w*ratio),H=Math.round(h*ratio)
  if(cv.width!==W||cv.height!==H||(!gl&&!pixels)){
   if(gl)renderer.setSize(W,H,false)
   else {cv.width=W;cv.height=H;pixels=ctx2.createImageData(W,H)}
  }
  pose(frame)
  t.value=time
  const D=32,aspect=w/h,span=max(15.6,20.6/aspect)
  cam.aspect=aspect
  cam.fov=2*Math.atan(span/(2*D*zoom))*180/PI
  cam.updateProjectionMatrix()
  const center=2.49-.34*min(1,max(0,zoom-1))
  cam.position.set(D*sin(yaw)*cos(tilt),center+D*sin(tilt),D*cos(yaw)*cos(tilt))
  cam.lookAt(0,center,0)
  moon.quaternion.copy(cam.quaternion)
  px.value=H*D/span*zoom
  if(gl)renderer.render(world,cam)
  else {raster(pixels.data,W,H,cam,time,px.value);ctx2.putImageData(pixels,0,0)}
 }
 return {render,accelerated:!!gl}
}
