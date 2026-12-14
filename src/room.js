import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

function texture(canvas) {
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function surface(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  return texture(canvas)
}

function panel(parent, width, height, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial(material))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function box(parent, width, height, depth, x, y, z, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), new THREE.MeshBasicMaterial({ color }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function shade(ctx, gradient, stops, width, height) {
  for (const [position, color] of stops) gradient.addColorStop(position, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}


function wallLight(color) {
  return surface(1024,640,(ctx,w,h) => {
    ctx.fillStyle = color
    ctx.fillRect(0,0,w,h)
    shade(ctx,ctx.createLinearGradient(0,0,0,h),
      [[0,'#211d2055'],[.42,'#382d271c'],[.94,'#3b312732'],[1,'#2f29266e']],w,h)
    shade(ctx,ctx.createRadialGradient(w/2,h*.56,15,w/2,h*.56,w*.55),
      [[0,'#fffcebba'],[.5,'#fffaee69'],[1,'#fff9f000']],w,h)
    for(let i=0;i<42000;i++){
      ctx.fillStyle = i%2 ? '#ffffff19' : '#2b252312'
      ctx.fillRect(Math.random()*w,Math.random()*h,1,1)
    }
  })
}

function floorMap(hall) {
  return surface(1024,2048,(ctx,w,h) => {
    ctx.fillStyle = '#363337'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<100000;i++){
      ctx.fillStyle = i%2 ? '#ffffff0b' : '#00000015'
      ctx.fillRect(Math.random()*w,Math.random()*h,1,2)
    }
    ctx.translate(w/2,h/2)
    ctx.scale(w/hall.width,h/hall.depth)
    function pool(x,z,rx,rz,color) {
      ctx.save()
      ctx.translate(x,z)
      ctx.scale(rx,rz)
      const light = ctx.createRadialGradient(0,0,0,0,0,1)
      light.addColorStop(0,color)
      light.addColorStop(1,color.slice(0,7)+'00')
      ctx.fillStyle = light
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    for (const {z,offset} of hall.bays) {
      for(const side of [-1,1]){
        const wallZ = side>0 ? z-offset : z
        pool(side*5,wallZ+.6,6,6,'#ffefd467')
        pool(side*4.3,wallZ+1.3,1.9,5,'#ffeccd36')
        pool(side*12,z-4,3,10,'#fff6e534')
        pool(side*4,wallZ-1,5,6,'#ffefd42b')
      }
    }
    for (const b of hall.blocks) {
      pool(b.x,b.z,b.w*.9+.32,b.d*1.2+.32,'#0000009b')
      ctx.fillStyle = '#14131460'
      ctx.fillRect(b.x-b.w/2-.03,b.z-b.d/2-.04,b.w+.06,b.d+.08)
    }
  })
}

function ceiling(hall, group) {
  const grid = surface(512,512,(ctx,w,h) => {
    ctx.fillStyle = '#141419'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<512;i+=16){
      ctx.fillStyle = i ? '#302f32' : '#57565a'
      ctx.fillRect(i,0,i ? 1 : 5,h)
      ctx.fillRect(0,i,w,i ? 1 : 5)
    }
  })
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping
  grid.repeat.set(hall.width/2.2,hall.depth/2.2)
  panel(group,hall.width,hall.depth,0,7,0,{map:grid}).rotation.x=Math.PI/2
  const lamp = new THREE.CylinderGeometry(.095,.095,.32,12)
  const bulb = new THREE.CircleGeometry(.078,12)
  const glow = surface(96,96,(ctx,w,h) => {
    shade(ctx,ctx.createRadialGradient(48,48,0,48,48,48),
      [[0,'#fffff6'],[.12,'#fffce7b0'],[.4,'#fffadc24'],[1,'#fffadc00']],w,h)
  })
  const halo = new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  for (let lane=-2;lane<=2;lane++) {
    const x = lane*4.3
    box(group,.075,.085,hall.depth,x,6.92,0,'#424144')
    for (let z=hall.depth/2-1;z>-hall.depth/2;z-=3.05) {
      const light = new THREE.Mesh(lamp,new THREE.MeshBasicMaterial({color:'#59585a'}))
      light.position.set(x,6.76,z)
      light.rotation.x = -.36
      group.add(light)
      const cap = new THREE.Mesh(bulb,new THREE.MeshBasicMaterial({color:'#fffce1'}))
      cap.position.y=-.17
      cap.rotation.x=Math.PI/2
      light.add(cap)
      if (lane===0 || Math.round((hall.depth/2-1-z)/3.05)%2===0) {
        const spot = new THREE.Sprite(halo)
        spot.scale.setScalar(.82)
        spot.position.set(x,6.56,z+.07)
        group.add(spot)
      }
    }
  }
}

function sign(group, text, detail, x, y, z, width, angle=0) {
  const map = surface(1024,400,ctx => {
    ctx.fillStyle = '#302c2b'
    ctx.textAlign = 'center'
    ctx.font = '500 136px serif'
    ctx.fillText(text,512,186,1000)
    ctx.font = '54px sans-serif'
    ctx.fillText(detail,512,317,1000)
  })
  panel(group,width,width*400/1024,x,y,z,{map,transparent:true}).rotation.y=angle
}

function arch(group, x, z) {
  const arc = new THREE.Shape()
  arc.absarc(0,0,3.55,Math.PI*.30,Math.PI*.70,false)
  arc.absarc(0,0,2.9,Math.PI*.70,Math.PI*.30,true)
  arc.closePath()
  const seat = new THREE.Mesh(new THREE.ExtrudeGeometry(arc,{depth:.44,bevelEnabled:false}),
    new THREE.MeshBasicMaterial({color:'#796955'}))
  seat.rotation.x=-Math.PI/2
  seat.position.set(x,.025,z+2.65)
  group.add(seat)
  const top = new THREE.Mesh(new THREE.ShapeGeometry(arc),new THREE.MeshBasicMaterial({color:'#b9a88f'}))
  top.rotation.x=-Math.PI/2
  top.position.set(x,.47,z+2.65)
  group.add(top)
}

function hang(wall, stop, canvas) {
  const ratio = canvas.width / canvas.height
  const h = Math.min(2.06, 2.6 / ratio)
  const w = h * ratio
  const center = 1.68
  const shadow = surface(600, 600, (ctx) => {
    ctx.shadowColor = '#160e09'
    ctx.shadowBlur = 28
    ctx.fillRect(55, 55, 490, 490)
  })
  panel(wall, (w+.1)*1.22, (h+.1)*1.22, .034, center-.05, .002, {map:shadow, transparent:true, opacity:.6})
  box(wall, w+.122, h+.122, .072, 0, center, .04, '#493323')
  box(wall, w+.107, h+.107, .018, 0, center, .083, '#c59e61')
  box(wall, w+.08, h+.08, .012, 0, center, .095, '#77502c')
  box(wall, w+.05, h+.05, .012, 0, center, .104, '#edce90')
  box(wall, w+.022, h+.022, .012, 0, center, .112, '#2f2117')
  const picture = panel(wall, w, h, 0, center, .12, { map:texture(canvas) })
  picture.userData.stop = stop
  const label = surface(512, 252, ctx => {
    ctx.fillStyle = '#f4eee3'
    ctx.fillRect(0, 0, 512, 252)
    ctx.fillStyle = '#372d25'
    ctx.font = 'bold 36px sans-serif'
    ctx.fillText(stop.art.title, 35, 79, 440)
    ctx.font = '26px sans-serif'
    ctx.fillText(stop.art.credit, 35, 129, 440)
    ctx.fillText(stop.room.name, 35, 210, 440)
  })
  panel(wall, .34, .167, w/2+.33, 1.27, .012, {map:label})
  return picture
}


// Bake fixed, untextured details into a single vertex-coloured draw call.
function batchFixtures(group) {
  const parts = []
  const meshes = []
  group.updateMatrixWorld()
  group.traverse(obj => {
    if (!obj.isMesh || obj.material.map) return
    const geometry = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    geometry.applyMatrix4(obj.matrixWorld)
    const normals = geometry.attributes.normal
    geometry.deleteAttribute('uv')
    const colors = new Float32Array(geometry.attributes.position.count*3)
    const color = new THREE.Color()
    for (let i=0;i<normals.count;i++) {
      const light = .76 + .18*normals.getZ(i) + .2*normals.getX(i) + .22*normals.getY(i)
      color.copy(obj.material.color).multiplyScalar(light).toArray(colors,i*3)
    }
    geometry.deleteAttribute('normal')
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
    parts.push(geometry)
    meshes.push(obj)
  })
  for (const mesh of meshes) mesh.removeFromParent()
  group.add(new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({vertexColors:true})))
}

export function buildHall(hall, tour, pictures, title) {
  const group = new THREE.Group()
  const {width,depth} = hall
  const floor = panel(group,width,depth,0,0,0,{map:floorMap(hall)})
  floor.rotation.x = -Math.PI/2
  ceiling(hall,group)
  const perimeter = wallLight('#bbb8b4')
  for (const side of [-1,1]) {
    panel(group,depth,7,width*side/2,3.5,0,{map:perimeter}).rotation.y = -side*Math.PI/2
    panel(group,width,7,0,3.5,depth*side/2,{map:perimeter}).rotation.y = side===1 ? Math.PI : 0
  }
  sign(group,'강 위의 미술관',title,0,2.4,-depth/2+.02,6.6)
  sign(group,'강 위의 미술관',title,0,2.4,depth/2-.02,6.6,Math.PI)
  for (const b of hall.blocks) {
    if (b.type==='bench') arch(group,b.x,b.z)
    if (b.type==='column') {
      box(group,b.w,7,b.d,b.x,3.5,b.z,'#8b8582')
      box(group,b.w+.01,7,.01,b.x,3.5,b.z+.46,'#ada6a0')
    }
  }
  for (const {room,z,number,offset} of hall.bays) {
    const lit = wallLight(room.paint)
    for (const side of [-1,1]) {
      const wallZ = side>0 ? z-offset : z
      box(group,6.8,4.3,.36,side*5.2,2.15,wallZ,'#a9a39b')
      for(const face of [-1,1]) {
        panel(group,6.8,4.3,side*5.2,2.15,wallZ+face*.19,{map:lit}).rotation.y = face===1 ? 0 : Math.PI
      }
      for (let i=0;i<24;i++) {
        const a=(i+.5)*Math.PI/72
        const x=side*(8.6+2.45*Math.sin(a))
        const c=2.45*(1-Math.cos(a))
        const color = new THREE.Color(room.paint).multiplyScalar(.56+.18*Math.sin(a))
        box(group,.134,4.3,.36,x,2.15,wallZ+c,color).rotation.y = -side*a
      }
    }
    // Open portal and high lintel preserve a view all the way along the hall.
    if (!offset) box(group,3.6,.64,.36,0,3.98,z,'#bcb5ae')
    sign(group,room.name,String(number).padStart(2,'0'),-6.62,1.88,z+.22,1.4)
    sign(group,room.name,String(number).padStart(2,'0'),number%2 ? 5.2 : -5.2,1.88,z-.22,2.8,Math.PI)
  }
  const artworks = hall.mounts.map((mount,i) => {
    const wall = new THREE.Group()
    wall.position.set(mount.x,0,mount.z-.095*mount.facing)
    if (mount.facing<0) wall.rotation.y=Math.PI
    group.add(wall)
    return hang(wall,tour[i],pictures.get(tour[i].art.id))
  })
  batchFixtures(group)
  return {group,artworks,floor}
}
