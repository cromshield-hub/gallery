import * as THREE from 'three'
import { angles, buildRoom, disposeRoom } from './room.js'
import { attachControls } from './xr.js'

export function createViewer(stage, visit, pictures, river, enlarge) {
  const renderer = new THREE.WebGLRenderer()
  const canvas = renderer.domElement
  renderer.setPixelRatio(THREE.MathUtils.clamp(devicePixelRatio, 1.25, 2))
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local')
  stage.append(canvas)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#fff1d4')
  const rig = new THREE.Group()
  const camera = new THREE.PerspectiveCamera(52, 1, .03, 80)
  scene.add(rig)
  rig.add(camera)
  const ray = new THREE.Raycaster()
  const center = document.querySelector('#center')
  let room, current, drag
  let yaw = 0
  let pitch = 0
  const xr = attachControls(renderer, rig, visit)
  const draw = () => renderer.render(scene, camera)

  function aim() {
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    center.hidden = !pitch && !yaw
    draw()
  }

  function frame() {
    rig.rotation.y = angles[current.wall]
    rig.position.set(0, 1.58, 0)
    camera.position.set(0,0,0)
    camera.rotation.set(0,0,0)
    if (renderer.xr.isPresenting) return
    const width = stage.clientWidth
    const height = stage.clientHeight
    renderer.setSize(width, height)
    const aspect = width / height
    const distance = current.room.size/2 + .8
    rig.translateZ(.92)
    camera.aspect = aspect
    const visibleHeight = Math.max(5.2, 2.94/aspect)
    camera.fov = 2 * Math.atan(visibleHeight/(2*distance)) * 180 / Math.PI
    camera.updateProjectionMatrix()
    rig.position.y = 1.78 - visibleHeight*(aspect < 1 ? .09 : .045)
    aim()
  }

  function update() {
    if (current === visit.stop) return
    if (current?.room !== visit.stop.room) {
      if (room) disposeRoom(room.group)
      const stops = visit.tour.filter(stop => stop.room === visit.stop.room)
      room = buildRoom(visit.stop.room, stops, pictures, river)
      scene.add(room.group)
    }
    current = visit.stop
    canvas.setAttribute('aria-label', current.art.alt)
    yaw = pitch = 0
    frame()
  }
  visit.addEventListener('change', update)
  window.addEventListener('resize', frame)
  center.onclick = () => { yaw = pitch = 0; aim() }
  canvas.onpointerdown = event => {
    drag = {x:event.clientX, y:event.clientY, yaw, pitch}
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove = event => {
    if (!drag) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (Math.hypot(dx,dy) > 5) drag.moved = true
    if (!drag.moved) return
    yaw = drag.yaw + dx * .005
    pitch = THREE.MathUtils.clamp(drag.pitch + dy * .005, -.85, .85)
    aim()
  }
  canvas.onpointercancel = () => { drag = null }
  canvas.onpointerup = event => {
    const tap = drag && !drag.moved
    drag = null
    if (!tap) return
    ray.setFromCamera({x:event.clientX / canvas.clientWidth * 2 - 1, y:1 - event.clientY / canvas.clientHeight * 2}, camera)
    const target = ray.intersectObjects(room.artworks)[0]?.object.userData.stop
    if (target === current) enlarge()
    else if (target) visit.select(visit.tour.indexOf(target))
  }

  renderer.xr.addEventListener('sessionstart', () => {
    frame()
    renderer.setAnimationLoop(() => { xr.point(); draw() })
  })
  renderer.xr.addEventListener('sessionend', () => {
    renderer.setAnimationLoop(null)
    visit.closeGuide()
    frame()
  })
  update()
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
