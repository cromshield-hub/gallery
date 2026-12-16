import {walkInput} from './walkInput.js'
import {turn} from '../logic/walk.js'
import { layoutHall, move, nearby, walkingRoute } from '../logic/hall.js'
import { viewpoint } from '../logic/installation.js'

const clamp = (n,min,max) => Math.max(min,Math.min(n,max))

export async function createViewer(stage, visit, pictures, rooms, title, enlarge, layout) {
  const hall = layoutHall(rooms, visit.tour, layout)
  const unity = import.meta.env.MODE === 'unity'
  const {mount} = unity ? await import('../views/renderers/unity.js') : await import('../views/renderers/preview.js')
  const view = await mount(stage,hall,visit.tour,pictures,title,onPick)
  stage.dataset.engine = unity ? 'unity' : 'preview'
  const fixture=hall.blocks.find(b=>b.type==='radio')
  const radio=fixture&&(await import('../views/renderers/radio.js')).rooftopRadio(stage,fixture,()=>{
    stop()
    visit.dispatchEvent(new Event('radio'))
  })
  const {canvas} = view
  const position = {x:0,y:hall.eyeHeight,z:0}
  let yaw=0, aspect, fov
  const center = document.querySelector('#center')
  const stick = document.querySelector('#stick')
  let pitch = 0, route = [], frameId, lastTime
  let entrance = true

  function checkPosition() {
    const direction = {x:-Math.sin(yaw)*Math.cos(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
    const index = nearby(hall,position,direction)
    visit.approach(index)
    canvas.setAttribute('aria-label', index < 0 ? '전시 홀' : (visit.stop.art.alt||visit.stop.art.title))
  }

  function draw() {
    checkPosition()
    center.hidden = entrance
    const pose={...position,yaw,pitch,fov}
    view.draw(pose)
    radio?.draw(pose)
  }

  function stop() {
    input.reset()
    route = []
    cancelAnimationFrame(frameId)
    frameId = null
  }

  function start() {
    stop()
    entrance = true
    const narrow = aspect < .9
    position.x = radio ? -1 : narrow ? -3.25 : -1.5
    position.z = hall.depth/2-1.1
    yaw = narrow ? -.071 : -.11
    pitch = .035
    draw()
  }

  function resize() {
    aspect = stage.clientWidth/stage.clientHeight
    fov = clamp(2*Math.atan(.55/aspect)*180/Math.PI,61,86)
    view.resize(stage.clientWidth,stage.clientHeight,fov)
    if (entrance) start()
    else draw()
  }

  function tick(now) {
    frameId = null
    const dt = Math.min((now-lastTime)/1000,.08)
    lastTime = now
    if (document.querySelector('dialog[open]')) return stop()
    const step=input.stride(-yaw)
    if (step.x || step.z) {
      route = []
      move(hall,position,step.x*2.85*dt,step.z*2.85*dt)
    } else if (route.length) {
      const destination = route[0]
      const dx = destination.x-position.x
      const dz = destination.z-position.z
      const distance = Math.hypot(dx,dz)
      const fraction = Math.min(1,3.4*dt/Math.max(.001,distance))
      const x = position.x, z = position.z
      move(hall,position,dx*fraction,dz*fraction)
      if (destination.yaw != null) {
        const angle = destination.yaw-yaw
        const weight = Math.min(1,dt/Math.max(dt,distance/3.4))
        yaw += Math.atan2(Math.sin(angle),Math.cos(angle))*weight
        pitch += (destination.pitch-pitch)*weight
      }
      if (fraction===1) route.shift()
      else if (position.x===x && position.z===z) route = []
    }
    draw()
    if (step.x || step.z || route.length) frameId = requestAnimationFrame(tick)
  }

  function animate() {
    entrance = false
    if (frameId != null) return
    lastTime = performance.now()-16
    frameId = requestAnimationFrame(tick)
  }

  const targetFor = index => viewpoint(hall,index,aspect,fov)
  function jump(index) {
    stop()
    entrance = false
    const target = targetFor(index)
    position.x = target.x
    position.z = target.z
    yaw = target.yaw
    pitch = target.pitch
    draw()
  }
  visit.addEventListener('navigate', () => jump(visit.index))
  center.onclick = start
  window.addEventListener('resize', resize)
  const input=walkInput({
    canvas,surface:stage,stick,button:document.querySelector('#mouseLook'),
    enabled:()=>true,
    begin:()=>{route=[]},
    change:animate,stop,
    onLock:locked=>stage.classList.toggle('locked',locked),
    look(dx,dy,touch){
      // Preserve touch panning. A mouse turns the camera in the direction of travel.
      const delta=turn(dx,dy)
      route=[]
      yaw+=touch?dx*.005:delta.yaw
      pitch=clamp(pitch+(touch?dy*.005:delta.pitch),-1.35,1.35)
      animate()
    },
    tap(event,locked){
      route=[]
      const rect=canvas.getBoundingClientRect()
      const x=locked?rect.left+rect.width/2:event.clientX
      const y=locked?rect.top+rect.height/2:event.clientY
      if(radio?.pick(x,y))return
      if(locked)return view.pick(.5,.5)
      view.pick((event.clientX-rect.left)/rect.width,1-(event.clientY-rect.top)/rect.height)
    }
  })

  function onPick(index,x,z) {
    if (index>=0 && visit.atWork && index===visit.index) return enlarge()
    route = walkingRoute(hall,position,index>=0 ? targetFor(index) : {x,z})
    animate()
  }
  resize()
}
