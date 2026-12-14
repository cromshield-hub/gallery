import * as THREE from 'three'
import { buildHall } from './room.js'

// Browser preview for collaborators without an activated Unity installation.
export function mount(stage, hall, tour, pictures, title, onPick) {
  const renderer = new THREE.WebGLRenderer({antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  const canvas = renderer.domElement
  stage.append(canvas)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#252425')
  const camera = new THREE.PerspectiveCamera(62,1,.08,150)
  const {group, artworks, floor} = buildHall(hall,tour,pictures,title)
  scene.add(group)
  const ray = new THREE.Raycaster()
  return {
    canvas,
    resize(w,h,fov) {
      renderer.setSize(w,h,false)
      camera.aspect = w/h
      camera.fov = fov
      camera.updateProjectionMatrix()
    },
    draw({x,y,z,yaw,pitch}) {
      camera.position.set(x,y,z)
      camera.rotation.set(pitch,yaw,0,'YXZ')
      renderer.render(scene,camera)
    },
    pick(u,v) {
      ray.setFromCamera({x:u*2-1,y:v*2-1},camera)
      const hit = ray.intersectObject(group)[0]
      if (!hit) return
      const index = artworks.indexOf(hit.object)
      if (index>=0 || hit.object===floor) onPick(index,hit.point.x,hit.point.z)
    }
  }
}
