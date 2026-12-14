import * as THREE from 'three'

// A world-space control surface remains reachable without a DOM overlay.
export function attachControls(renderer, rig, visit) {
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
    () => visit.toggle(),
    () => visit.switchTrack(),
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
    ctx.fillText(visit.stop.art.title + '  ·  ' + visit.stop.art.credit,720,55)
    ctx.fillStyle = '#ffffff'
    ctx.font = '40px sans-serif'
    const line = visit.state === 'idle' ? visit.stop.art.question : visit.caption
    ctx.fillText(line.slice(0,36),720,125,1370)
    ctx.fillText(line.slice(36),720,180,1370)
    const labels = ['이전',visit.playLabel,visit.track === 'guide' ? '질문 듣기' : '기본 해설','다음','나가기']
    labels.forEach((label,i) => {
      ctx.fillStyle = '#514a3e'
      ctx.fillRect(i*288+7,209,274,140)
      ctx.fillStyle = 'white'
      ctx.fillText(label,i*288+144,291,264)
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
      if (uv && uv.y < .42) actions[Math.min(4, Math.floor(uv.x*5))]()
    })
    return () => { if (hand.visible) line.scale.z = hit()?.distance ?? 1 }
  })
  return { point() { for (const point of pointers) point() } }
}
