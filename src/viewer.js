import * as THREE from 'three'
import { buildHall } from './room.js'
import { layoutHall, move, nearby, walkable, walkingRoute } from './hall.js'
import { attachControls } from './xr.js'

export function createViewer(stage, visit, pictures, rooms, title, enlarge) {
  const renderer = new THREE.WebGLRenderer()
  const canvas = renderer.domElement
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local')
  stage.append(canvas)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#252425')
  const rig = new THREE.Group()
  const camera = new THREE.PerspectiveCamera(62, 1, .12, 100)
  scene.add(rig)
  rig.add(camera)
  const hall = layoutHall(rooms, visit.tour)
  const {group, artworks, floor} = buildHall(hall, visit.tour, pictures, title)
  scene.add(group)
  const position = rig.position
  const ray = new THREE.Raycaster()
  const center = document.querySelector('#center')
  const stick = document.querySelector('#stick')
  const direction = new THREE.Vector3()
  const eye = new THREE.Vector3()
  const keys = new Set()
  const pad = new THREE.Vector2()
  let pitch = 0, drag, route = [], frameId, lastTime
  let entrance = true

  function checkPosition() {
    const view = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera
    view.getWorldDirection(direction)
    view.getWorldPosition(eye)
    const index = nearby(hall,eye,direction)
    visit.approach(index)
    canvas.setAttribute('aria-label', index < 0 ? '전시 홀' : visit.stop.art.alt)
  }

  function draw() {
    if (renderer.xr.isPresenting) return
    camera.rotation.x = pitch
    checkPosition()
    center.hidden = entrance
    renderer.render(scene,camera)
  }

  function stop() {
    keys.clear()
    pad.set(0,0)
    stick.firstElementChild.style.transform = ''
    route = []
    drag = null
    cancelAnimationFrame(frameId)
    frameId = null
  }

  function start() {
    stop()
    entrance = true
    const narrow = camera.aspect < .9
    position.set(narrow ? -3.25 : -1.5,1.58,hall.depth/2-1.1)
    rig.rotation.y = narrow ? -.071 : -.11
    pitch = .035
    draw()
  }

  function resize() {
    if (renderer.xr.isPresenting) return
    renderer.setSize(stage.clientWidth,stage.clientHeight)
    camera.aspect = stage.clientWidth/stage.clientHeight
    camera.fov = THREE.MathUtils.clamp(2*Math.atan(.55/camera.aspect)*180/Math.PI,61,86)
    camera.updateProjectionMatrix()
    if (entrance) start()
    else draw()
  }

  function walk(right, forward, dt, yaw=rig.rotation.y) {
    const speed = 2.85*dt/Math.max(1,Math.hypot(right,forward))
    move(hall,position,(right*Math.cos(yaw)-forward*Math.sin(yaw))*speed,
      (-right*Math.sin(yaw)-forward*Math.cos(yaw))*speed)
  }

  function tick(now) {
    frameId = null
    const dt = Math.min((now-lastTime)/1000,.08)
    lastTime = now
    if (document.querySelector('dialog[open]') || renderer.xr.isPresenting) return stop()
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
        const angle = destination.yaw-rig.rotation.y
        const weight = Math.min(1,dt/Math.max(dt,distance/3.4))
        rig.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle))*weight
        pitch += (-.085-pitch)*weight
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

  function viewpoint(index) {
    const mount = hall.mounts[index]
    const distance = renderer.xr.isPresenting ? 3.1 : 3.65
    return {x:mount.x, z:mount.z+mount.facing*distance, yaw:mount.facing===1 ? 0 : Math.PI}
  }

  function jump(index) {
    stop()
    entrance = false
    const target = viewpoint(index)
    position.set(target.x,1.58,target.z)
    rig.rotation.y = target.yaw
    pitch = -.085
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
    pad.set(event.clientX-stickOrigin.x,event.clientY-stickOrigin.y)
    pad.divideScalar(stickOrigin.radius).clampLength(0,1)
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
    pad.set(0,0)
    stick.firstElementChild.style.transform = ''
  }

  canvas.onpointerdown = event => {
    route = []
    drag = {x:event.clientX, y:event.clientY, yaw:rig.rotation.y, pitch}
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove = event => {
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    if (Math.hypot(dx,dy)>5) drag.moved = true
    if (!drag.moved) return
    entrance = false
    rig.rotation.y = drag.yaw+dx*.005
    pitch = THREE.MathUtils.clamp(drag.pitch+dy*.005,-1.18,1.18)
    draw()
  }
  canvas.onpointercancel = () => { drag = null }
  canvas.onpointerup = event => {
    const tap = drag && !drag.moved
    drag = null
    if (!tap) return
    ray.setFromCamera({x:event.clientX/canvas.clientWidth*2-1, y:1-event.clientY/canvas.clientHeight*2},camera)
    const hit = ray.intersectObject(group)[0]
    if (!hit) return
    const index = artworks.indexOf(hit.object)
    if (index>=0) {
      if (visit.atWork && index===visit.index) return enlarge()
      route = walkingRoute(hall,position,viewpoint(index))
    } else if (hit.object===floor) route = walkingRoute(hall,position,hit.point)
    else return
    animate()
  }
  resize()

  const xr = attachControls(renderer,rig,visit,raycaster => {
    const hit = raycaster.intersectObject(group)[0]
    if (!hit) return
    const index = artworks.indexOf(hit.object)
    if (index>=0) visit.select(index)
    if (hit.object===floor && walkable(hall,hit.point.x,hit.point.z)) {
      position.set(hit.point.x,1.58,hit.point.z)
    }
  })
  renderer.xr.addEventListener('sessionstart', () => {
    stop()
    entrance = false
    camera.position.set(0,0,0)
    camera.rotation.set(0,0,0)
    let previous, turned = false
    renderer.setAnimationLoop(now => {
      const dt = Math.min((now-(previous??now))/1000,.08)
      previous = now
      let turn = 0
      for (const input of renderer.xr.getSession().inputSources) {
        const axes = input.gamepad?.axes
        if (!axes?.length) continue
        const x = axes.at(-2), y = axes.at(-1)
        if (input.handedness==='right') turn = x
        else if (Math.hypot(x,y)>.18) {
          renderer.xr.getCamera().getWorldDirection(direction)
          walk(x,-y,dt,Math.atan2(-direction.x,-direction.z))
        }
      }
      if (Math.abs(turn)>.7 && !turned) rig.rotation.y-=Math.sign(turn)*Math.PI/6
      turned = Math.abs(turn)>.45
      checkPosition()
      xr.point()
      renderer.render(scene,camera)
    })
  })
  renderer.xr.addEventListener('sessionend', () => {
    renderer.setAnimationLoop(null)
    visit.closeGuide()
    camera.position.set(0,0,0)
    camera.rotation.set(0,0,0)
    resize()
  })
  return async () => {
    if (!await navigator.xr?.isSessionSupported('immersive-vr')) return false
    const session = await navigator.xr.requestSession('immersive-vr')
    try {
      await renderer.xr.setSession(session)
    } catch (error) {
      await session.end()
      throw error
    }
    return true
  }
}
