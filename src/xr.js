import * as THREE from 'three'

// A world-space control surface remains reachable without a DOM overlay.
export function attachControls(renderer, rig, visit, selectHall) {
  const surface = document.createElement('canvas')
  surface.width = 1440
  surface.height = 360
  const ctx = surface.getContext('2d')
  const map = new THREE.CanvasTexture(surface)
  map.colorSpace = THREE.SRGBColorSpace
  const controls = new THREE.Mesh(new THREE.PlaneGeometry(1.6,.4),new THREE.MeshBasicMaterial({map}))
  controls.position.set(0,-.57,-1.52)
  controls.rotation.x = -.31
  controls.visible = false
  rig.add(controls)
  const actions = [
    () => visit.select(visit.index-1),
    () => visit.atWork ? visit.choose(visit.version === 'guide' ? 'story' : 'guide') : visit.select(0),
    () => visit.atWork ? visit.toggle() : visit.select(visit.index),
    () => visit.atWork ? visit.switchTrack() : visit.select(visit.tour.length-1),
    () => visit.select(visit.index+1),
    () => renderer.xr.getSession()?.end()
  ]
  function refresh() {
    if (!controls.visible) return
    ctx.fillStyle = '#211f1b'
    ctx.fillRect(0,0,1440,360)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#eac887'
    ctx.font = '35px sans-serif'
    ctx.fillText(visit.atWork ? visit.stop.art.title + '  ·  ' + visit.trackName : '전시 홀',720,55)
    ctx.fillStyle = '#ffffff'
    ctx.font = '40px sans-serif'
    const line = visit.atWork
      ? (visit.state === 'idle' ? visit.stop.art.question : visit.caption)
      : '왼쪽 스틱으로 걷고 오른쪽으로 회전합니다. 바닥이나 작품을 선택해 이동하세요.'
    ctx.fillText(line.slice(0,36),720,125,1370)
    ctx.fillText(line.slice(36),720,180,1370)
    const labels = visit.atWork
      ? ['이전',visit.version==='guide' ? '긴 이야기' : '짧은 해설',visit.playLabel,visit.track === 'answer' ? '돌아가기' : '질문 듣기','다음','나가기']
      : ['이전','첫 작품','최근 작품','마지막','다음','나가기']
    labels.forEach((label,i) => {
      ctx.fillStyle = '#514a3e'
      ctx.fillRect(i*240+7,209,226,140)
      ctx.fillStyle = 'white'
      ctx.fillText(label,i*240+120,291,215)
    })
    map.needsUpdate = true
  }
  visit.addEventListener('change', refresh)
  renderer.xr.addEventListener('sessionstart', () => { controls.visible = true; refresh() })
  renderer.xr.addEventListener('sessionend', () => { controls.visible = false })
  const ray = new THREE.Raycaster()
  const pointers = [0,1].map(index => {
    const hand = renderer.xr.getController(index)
    rig.add(hand)
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), new THREE.Vector3(0,0,-1)
    ]), new THREE.LineBasicMaterial({color:'#ffe6a2'}))
    hand.add(line)
    function hit() {
      ray.setFromXRController(hand)
      return ray.intersectObject(controls)[0]
    }
    hand.addEventListener('select', () => {
      const uv = hit()?.uv
      if (!uv) selectHall(ray)
      else if (uv.y < .42) actions[Math.min(5, Math.floor(uv.x*6))]()
    })
    return () => { if (hand.visible) line.scale.z = hit()?.distance ?? 8 }
  })
  const forward = new THREE.Vector3()
  return { point() {
    renderer.xr.getCamera().getWorldDirection(forward)
    forward.applyQuaternion(rig.quaternion.clone().invert())
    const yaw = Math.atan2(-forward.x,-forward.z)
    controls.rotation.set(-.35,yaw,0,'YXZ')
    controls.position.set(-Math.sin(yaw)*1.4,-.7,-Math.cos(yaw)*1.4)
    for (const point of pointers) point()
  } }
}
