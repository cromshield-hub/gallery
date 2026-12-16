import { layoutHall, move, nearby, walkingRoute } from '../logic/hall.js'
import { viewpoint } from '../logic/installation.js'

const clamp = (n,min,max) => Math.max(min,Math.min(n,max))

export async function createViewer(stage, visit, pictures, rooms, title, enlarge, layout) {
  const hall = layoutHall(rooms, visit.tour, layout)
  const unity = import.meta.env.MODE === 'unity'
  const {mount} = unity ? await import('../views/renderers/unity.js') : await import('../views/renderers/preview.js')
  const view = await mount(stage,hall,visit.tour,pictures,title,onPick)
  stage.dataset.engine = unity ? 'unity' : 'preview'
  const tree=hall.blocks.find(b=>b.type==='tree')
  const placeTree=tree&&(await import('../views/renderers/tree.js')).festiveTree(stage,tree,title)
  const {canvas} = view
  const position = {x:0,y:hall.eyeHeight,z:0}
  let yaw=0, aspect, fov
  const center = document.querySelector('#center')
  const stick = document.querySelector('#stick')
  const keys = new Set()
  const pad = {x:0,y:0}
  let pitch = 0, drag, route = [], frameId, lastTime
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
    placeTree?.(pose)
  }

  function stop() {
    keys.clear()
    pad.x = pad.y = 0
    stick.firstElementChild.style.transform = ''
    route = []
    drag = null
    cancelAnimationFrame(frameId)
    frameId = null
  }

  function start() {
    stop()
    entrance = true
    const narrow = aspect < .9
    position.x = tree ? -1 : narrow ? -3.25 : -1.5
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

  function walk(right, forward, dt) {
    const speed = 2.85*dt/Math.max(1,Math.hypot(right,forward))
    move(hall,position,(right*Math.cos(yaw)-forward*Math.sin(yaw))*speed,
      (-right*Math.sin(yaw)-forward*Math.cos(yaw))*speed)
  }

  function tick(now) {
    frameId = null
    const dt = Math.min((now-lastTime)/1000,.08)
    lastTime = now
    if (document.querySelector('dialog[open]')) return stop()
    const down = code => Number(keys.has(code))
    const right = down('KeyD')-down('KeyA')+pad.x
    const forward = down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')-pad.y
    if (forward || right) {
      route = []
      walk(right, forward, dt)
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
    if (forward || right || route.length) frameId = requestAnimationFrame(tick)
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
  window.addEventListener('blur', stop)
  window.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return
    if (!['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown'].includes(event.code)) return
    event.preventDefault()
    keys.add(event.code)
    animate()
  })
  window.addEventListener('keyup', event => keys.delete(event.code))

  let stickOrigin
  function steer(event) {
    const dx = event.clientX-stickOrigin.x, dy = event.clientY-stickOrigin.y
    const radius = Math.max(stickOrigin.radius,Math.hypot(dx,dy))
    pad.x = dx/radius
    pad.y = dy/radius
    stick.firstElementChild.style.transform = 'translate('+pad.x*27+'px,'+pad.y*27+'px)'
    animate()
  }
  stick.onpointerdown = event => {
    const rect = stick.getBoundingClientRect()
    stickOrigin = {x:rect.left+rect.width/2,y:rect.top+rect.height/2,radius:rect.width*.32}
    stick.setPointerCapture(event.pointerId)
    steer(event)
  }
  stick.onpointermove = event => {
    if (stick.hasPointerCapture(event.pointerId)) steer(event)
  }
  stick.onlostpointercapture = () => {
    pad.x = pad.y = 0
    stick.firstElementChild.style.transform = ''
  }

  canvas.onpointerdown = event => {
    route = []
    drag = {x:event.clientX, y:event.clientY, yaw:yaw, pitch}
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove = event => {
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    if (Math.hypot(dx,dy)>5) drag.moved = true
    if (!drag.moved) return
    entrance = false
    yaw = drag.yaw+dx*.005
    pitch = clamp(drag.pitch+dy*.005,-1.18,1.18)
    draw()
  }
  canvas.onpointercancel = () => { drag = null }
  canvas.onpointerup = event => {
    const tap = drag && !drag.moved
    drag = null
    if (!tap) return
    const rect = canvas.getBoundingClientRect()
    view.pick((event.clientX-rect.left)/rect.width,1-(event.clientY-rect.top)/rect.height)
  }

  function onPick(index,x,z) {
    if (index>=0 && visit.atWork && index===visit.index) return enlarge()
    route = walkingRoute(hall,position,index>=0 ? targetFor(index) : {x,z})
    animate()
  }
  resize()
}
