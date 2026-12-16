import * as T from 'three'
import {dinner} from './model.js'
import {supperGame} from './supperGame.js'
import {greetingStrip} from './greetings.js'
import {conversation} from './conversation.js'
import {controls} from './walk.js'
import {carol,holdOriginal} from './opening.js'

const main=document.querySelector('main'),image=document.querySelector('img')
const message=document.querySelector('output'),music=document.querySelector('#music')
greetingStrip(document.querySelector('#greetings'))
image.src=MEDIA.original
const intro=holdOriginal(image,document.querySelector('#elapsed'))
const {startMusic,knock}=carol(MEDIA.music,music)
const views=document.querySelectorAll('[data-view]')
let opening=true,select,pending
function choose(view){
  opening=false
  pending=view
  if(!select&&view==='original')document.body.dataset.mode='original'
  select?.(view)
}
for(const button of views)button.onclick=()=>choose(button.dataset.view)
document.querySelector('#stay').onclick=()=>choose('original')
document.querySelector('#skip').onclick=()=>choose('stand')

async function show(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','크리스마스이브 종이 인형 극장')
  canvas.tabIndex=0
  canvas.hidden=true
  main.prepend(canvas)
  const {scene,pose,animate,welcome,people}=await dinner(MEDIA.textures)
  const bubble=document.querySelector('#speech')
  const talk=conversation(people,bubble)
  const camera=new T.PerspectiveCamera(46,1,.04,60)
  camera.rotation.order='YXZ'
  // Presets and mouse look share the same lens, including after resize.
  const fieldOfView=(zoom=1)=>T.MathUtils.radToDeg(
    2*Math.atan(T.MathUtils.clamp(.652/camera.aspect,.314,.56)/zoom))
  let mode='original',fade
  const walk=document.querySelector('#walk')
  const effects=document.querySelector('#effects')
  const face=document.querySelector('#face'),weather=document.querySelector('#weather')
  let follow=true,running=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let time=0,visitTime=0,lastTime=performance.now(),lastDraw=-Infinity,frame
  const eye=new T.Vector3(Infinity,0,0)
  const shadeEye=eye.clone()
  renderer.shadowMap.autoUpdate=false
  function draw(now=performance.now()){
    if(canvas.hidden||document.hidden)return
    const elapsed=Math.max(0,(now-lastTime)/1000)
    visitTime+=elapsed
    if(running)time+=elapsed
    const greeting=welcome(time,camera.position,running&&motion.active)
    if(greeting||!camera.position.equals(eye)){
      pose(camera.position,follow)
      eye.copy(camera.position)
      if(greeting||eye.distanceToSquared(shadeEye)>.014){
        renderer.shadowMap.needsUpdate=true
        shadeEye.copy(eye)
      }
    }
    if(talk(visitTime,camera,motion.active,running))renderer.shadowMap.needsUpdate=true
    lastTime=lastDraw=Math.max(lastTime,now)
    animate(time,canvas.height)
    renderer.render(scene,camera)
  }
  function loop(now){
    if(canvas.hidden||document.hidden)return
    // Keep text readable and time-limited even with reduced motion.
    if(!running){
      if(motion.active&&now-lastDraw>=65){
        visitTime+=(now-lastTime)/1000
        lastDraw=lastTime=now
        if(talk(visitTime,camera,true,false)){
          renderer.shadowMap.needsUpdate=true
          renderer.render(scene,camera)
        }
      }
      frame=requestAnimationFrame(loop)
      return
    }
    // A walking frame already includes the effects. Only draw idle frames here.
    if(now-lastDraw>=1000/24-1)draw(now)
    frame=requestAnimationFrame(loop)
  }
  function playback(){
    cancelAnimationFrame(frame)
    weather.setAttribute('aria-pressed',running)
    lastTime=performance.now()
    if(!document.hidden&&!canvas.hidden)frame=requestAnimationFrame(loop)
  }
  face.onclick=()=>{
    follow=!follow
    face.setAttribute('aria-pressed',follow)
    eye.x=shadeEye.x=Infinity
    draw()
  }
  weather.onclick=()=>{running=!running;playback()}
  document.addEventListener('visibilitychange',playback)
  const motion=controls(canvas,camera,scene.userData.room,(pitch,heading,zoom)=>{
    const ratio=Math.min(devicePixelRatio,Math.sqrt(1.9e6/(main.clientWidth*main.clientHeight)))
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
    document.querySelector('[data-view][aria-pressed=true]')?.setAttribute('aria-pressed','false')
    camera.rotation.set(pitch,-heading,0,'YXZ')
    camera.fov=fieldOfView(zoom)
    camera.updateProjectionMatrix()
    draw()
  })
  supperGame(MEDIA.textures,motion.stop,knock)
  function redraw(){
    walk.hidden=mode==='original'||mode==='model'
    canvas.hidden=mode==='original'
    image.hidden=!canvas.hidden&&!fade
    effects.hidden=canvas.hidden
    playback()
    if(canvas.hidden)return
    const {clientWidth:w,clientHeight:h}=main
    const aspect=w/h
    const model=mode==='model',sit=mode==='sit'
    scene.getObjectByName('folds').visible=!model
    scene.getObjectByName('trim').visible=model
    camera.aspect=aspect
    renderer.setPixelRatio(Math.min(2,Math.max(1,1800/w),Math.sqrt(3e6/(w*h))))
    renderer.setSize(w,h,false)
    if(motion.active)return motion.update()
    if(model){
      camera.position.set(-6.4,5.6,11)
      camera.lookAt(-.36,1.15,0)
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(.335,.475/aspect)))
    }else{
      const narrow=aspect<1.35
      camera.position.set(sit?-1.67:-1.58,sit?1.14:1.54,narrow?5.18:4.78)
      camera.lookAt(narrow?.096:sit?-.055:-.04,sit?.905:.942,0)
      camera.fov=fieldOfView()
    }
    camera.updateProjectionMatrix()
    draw()
  }
  select=view=>{
    const first=document.body.dataset.mode==='intro'
    motion.finish()
    bubble.hidden=true
    fade?.cancel()
    fade=null
    mode=view
    document.body.dataset.mode=view
    for(const button of views)button.setAttribute('aria-pressed',view===button.dataset.view)
    if(first&&view==='stand'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      fade=image.animate([{opacity:1},{opacity:0}],{duration:800,easing:'ease-in-out',fill:'forwards'})
      fade.pause()
      fade.onfinish=()=>{
        image.hidden=true
        fade?.cancel()
        fade=null
      }
    }
    redraw()
    if(view!=='original'){
      fade?.play()
      startMusic()
    }
  }
  new ResizeObserver(redraw).observe(main)
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;redraw()})
  redraw()
  message.hidden=true
  if(!opening)select(pending)
  else intro.then(()=>{if(opening)choose('stand')})
}
show().catch(error=>{
  console.error(error)
  document.body.dataset.mode='original'
  message.hidden=false
  image.hidden=false
  document.querySelector('canvas')?.remove()
  document.querySelector('nav').hidden=true
  message.textContent='3D 장면을 열 수 없어 원화를 표시합니다.'
})
