import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {testPose} from './joints.js'
import library from '../../character-library/library.json' with {type:'json'}
import catalog from './catalog.json' with {type:'json'}

const $=id=>document.getElementById(id),canvas=$('canvas'),params=new URLSearchParams(location.search)
const assets=__ASSETS__,file=n=>assets[n]||'./'+n
const labels={front:'정면',side:'옆면',back:'뒷면',portrait:'얼굴',lee:'Lee 커프스',hand:'손목'}
let actor,model,shot,still=false,renderer,controls,turn=false,seq=0
let mixer,clips=[],action,run=false,started=0
let playing=false,start=0
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.001,40)
const models=new Map(),loader=new GLTFLoader()
function toggle(el,on){el.setAttribute('aria-pressed',String(on))}
function rotate(on){turn=on;toggle($('spin'),on);if(controls)controls.autoRotate=on}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!renderer||w===0)return
 renderer.setSize(w,h,false)
 const aspect=w/h
 const a=Math.max(.99,.54/aspect)
 camera.top=a;camera.bottom=-a;camera.left=-a*aspect;camera.right=a*aspect
 camera.updateProjectionMatrix()
 if(model)renderer.render(scene,camera)
}
function zoomLabel(){
 $('zoom').value=Math.log2(camera.zoom)
 $('scale').textContent=camera.zoom.toFixed(1)+' ×'
}
function init(){
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)return
 renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.12;controls.autoRotateSpeed=1.2
 controls.minZoom=.7;controls.maxZoom=24
 controls.addEventListener('start',()=>rotate(false))
 controls.addEventListener('change',zoomLabel)
 scene.add(new T.HemisphereLight(0xfff7ee,0xddd8e9,1.78))
 for(const [x,y,z,c,v] of [[-4,6,4,0xffeedb,2.05],[3,2,3,0xf1eeff,1.05],[2,4,-3,0xffe3cc,2.8]]){
  const light=new T.DirectionalLight(c,v);light.position.set(x,y,z);scene.add(light)
 }
 new ResizeObserver(resize).observe(canvas);resize()
 let changed=true
 controls.addEventListener('change',()=>changed=true)
 renderer.setAnimationLoop(()=>{
  if(still||!model||document.hidden)return
  if(run){
   scrub(Math.min(1,(performance.now()-started)/1000/clip().duration))
   if(+$('timeline').value>=1)pause()
  }
  if(playing){
   const t=(performance.now()-start)/3100
   setPose(t>=1?0:.5-.5*Math.cos(t*Math.PI*2))
   if(t>=1)stop()
  }
  controls.update()
  if(changed||turn){renderer.render(scene,camera);changed=false}
 })
}
const silhouette=new T.MeshBasicMaterial({color:0x211c2e,side:T.DoubleSide})
function mask(active){
 scene.overrideMaterial=active?silhouette:null
 $('frame').dataset.mask=String(active);toggle($('sil'),active)
 if(renderer&&model)renderer.render(scene,camera)
}
$('sil').onclick=()=>mask(!scene.overrideMaterial)
function stillMode(on){
 still=on||!renderer||!model
 $('render').hidden=!still
 if(still)$('render').src=file(actor.id+'-'+shot+'.png')
 $('sil').disabled=still;if(still)mask(false)
 $('spin').disabled=still;$('zoom').disabled=still
 $('still').textContent=still?'3D 보기':'정지 화면'
 $('still').hidden=!renderer||!model
 $('pose').hidden=actor.id!=='lee'||!model
 $('player').hidden=!model||!clips.length

 $('hint').textContent=still?'검수용 정지 화면':'드래그로 회전 · 휠 또는 핀치로 확대'
 $('scale').hidden=still
 if(still)rotate(false)
}
function preset(name){
 shot=actor.shots.includes(name)?name:'front'
 const u=new URL(location.href)
 u.searchParams.set('actor',actor.id);u.searchParams.set('view',shot)
 if(clip()&&u.searchParams.has('motion'))u.searchParams.set('motion',clip().name)
 else u.searchParams.delete('motion')
 try{history.replaceState(null,'',u)}catch{}
 for(const b of $('shots').children)toggle(b,b.value===shot)
 stop();setPose(0);rotate(false)
 stillMode(still)
 if(!model||!controls)return
 controls.enableDamping=false;controls.update();controls.enableDamping=true
 const at=new T.Vector3(0,.826,0),dir=new T.Vector3(.01,.016,1)
 camera.up.set(0,1,0)
 camera.zoom=.893
 if(shot==='side')dir.set(-1,.03,.01)
 if(shot==='back')dir.set(.02,.03,-1)
 if(shot==='portrait'){
  at.set(-.18,1.475,-.04);dir.set(.015,.02,1)
  camera.zoom=Math.min(2.75,2*camera.right/.83)
 }
 if(shot==='lee'||shot==='hand'){
  const arm=model.getObjectByName('elbow1')
  const q=arm.getWorldQuaternion(new T.Quaternion())
  arm.localToWorld(at.set(-.057,-.387,.119))
  q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.45))
  dir.set(0,0,1).applyQuaternion(q)
  camera.up.set(0,1,0).applyQuaternion(q)
  camera.zoom=Math.min(13,2*camera.right/.15)
 }
 camera.position.copy(at).addScaledVector(dir,4)
 controls.target.copy(at);camera.updateProjectionMatrix();controls.update();zoomLabel()
 renderer.render(scene,camera)
}
function option(host,text,value,choose){
 const b=document.createElement('button');b.value=value;b.textContent=text
 b.onclick=()=>choose(value);$(host).append(b)
}
function setPose(n){
 if(!model||actor.id!=='lee')return
 testPose(model,n)
 $('joint').value=n
 renderer.render(scene,camera)
}
const clip=()=>clips.find(c=>c.name===$('motion').value)
function pause(){run=false;$('play').textContent='▶ 재생'}
function timeLabel(t){
 $('timeline').value=t
 $('time').textContent=clip()?(t*clip().duration).toFixed(1)+' / '+clip().duration.toFixed(1)+' s':''
}
function scrub(n){
 if(!clip())return
 if(!action){
  stop();setPose(0);stillMode(false)
  action=mixer.clipAction(clip());action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true
  action.play();action.paused=true
 }
 action.time=clip().duration*n;mixer.update(0)
 timeLabel(n);renderer.render(scene,camera)
}
function play(){
 if(run){pause();return}
 if(shot==='lee'||shot==='hand')preset('front')
 const t=+$('timeline').value
 scrub(t>=1?0:t)
 started=performance.now()-action.time*1000;run=true;$('play').textContent='Ⅱ 정지'
}
$('play').onclick=play
$('timeline').oninput=()=>{pause();scrub(+$('timeline').value)}
$('motion').onchange=()=>{
 stop();setPose(0);play()
 const u=new URL(location.href);u.searchParams.set('motion',clip().name)
 try{history.replaceState(null,'',u)}catch{}
}
function stop(){
 pause();mixer?.stopAllAction();action=null;timeLabel(0)
 playing=false;$('test').textContent='▷ 관절 동작'
}
$('test').onclick=()=>{
 if(playing){stop();setPose(0);return}
 stop()
 if(still)stillMode(false)
 if(shot!=='front')preset('front')
 playing=true;start=performance.now();$('test').textContent='■ 원래 자세'
}
$('joint').oninput=()=>{const n=Number($('joint').value);stop();if(still)stillMode(false);if(shot!=='front')preset('front');setPose(n)}
async function select(id,name=shot||'front'){
 stop();setPose(0)
 if(name==='hand'||name==='lee')name=id==='original'?'hand':'lee'

 const current=++seq
 actor=catalog.cast.find(c=>c.id===id)||catalog.cast[0]
 for(const b of $('cast').children)toggle(b,b.value===actor.id)
 $('number').textContent='0'+(1+catalog.cast.indexOf(actor))+'   /   '+actor.name
 $('corner').textContent='장미 신사'
 $('pose').hidden=actor.id!=='lee'||!renderer
 $('desc').textContent=actor.description
 $('title').textContent=actor.title
 const blend={lee:'Rose-Lee.blend'}[actor.id]
 $('blend').hidden=!blend
 if(blend){$('blend').download=blend;$('blend').href=file(blend)}
 $('source').href=file(actor.id+'-motion.glb');$('source').download=actor.model+'-motion.glb'
 $('shots').replaceChildren()
 for(const s of actor.shots)option('shots',labels[s],s,preset)
 mask(false);if(model)scene.remove(model)
 model=null;mixer=null;clips=[];$('player').hidden=true;$('pose').hidden=true;$('status').hidden=false
 if(renderer)try{
  if(!models.has(actor.id))models.set(actor.id,loader.loadAsync(file(actor.id+'-motion.glb')))
  const data=await models.get(actor.id)
  if(seq!==current)return
  model=data.scene;scene.add(model)
  mixer=new T.AnimationMixer(model);clips=data.animations
  $('motion').replaceChildren()
  for(const c of clips)$('motion').add(new Option(library.motions.find(m=>m.id===c.name)?.title||c.name,c.name))
  const preferred=current===1?params.get('motion'):null
  if(clips.some(c=>c.name===preferred))$('motion').value=preferred
  else if(actor.id==='lee')$('motion').value='signature'
 }catch(err){if(seq!==current)return;models.delete(actor.id);console.error(err)}
 $('status').hidden=true;still=!model;preset(name)
 if(current===1&&clip()&&params.get('motion')===clip().name&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
}
for(const c of catalog.cast)option('cast',c.name,c.id,select)
$('home').onclick=()=>{still=false;preset('front')}
$('spin').onclick=()=>rotate(!turn)
$('still').onclick=()=>{stop();setPose(0);stillMode(!still)}
$('zoom').oninput=()=>{camera.zoom=2**Number($('zoom').value);camera.updateProjectionMatrix();zoomLabel();renderer.render(scene,camera)}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('copy').textContent='복사했어요';setTimeout(()=>$('copy').textContent='검수 링크 복사',1800)}
 catch{prompt('주소를 복사해 주세요.',location.href)}
}
for(const b of document.querySelectorAll('.shade button'))b.onclick=()=>{
 $('frame').dataset.light=b.dataset.light
 for(const d of b.parentNode.children)toggle(d,b===d)
}
init()
select(params.get('actor'),params.get('view'))
