import * as THREE from 'three'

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

function plaster(color) {
  return surface(1536, 768, (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    shade(ctx, ctx.createLinearGradient(0, 0, 0, h),
      [[0,'#241e1866'], [.2,'#16120f16'], [.72,'#2d160b08'], [1,'#130d0770']], w, h)
    for (const x of [0.36, 0.64]) {
      shade(ctx, ctx.createRadialGradient(w*x, h*.31, 1, w*x, h*.31, h*.61),
        [[0,'#fff5ce91'], [.4,'#fff4d848'], [1,'#ffefd700']], w, h)
    }
    shade(ctx, ctx.createLinearGradient(0, 0, w, 0),
      [[0,'#3c271439'], [.1,'#ffdf9f20'], [.75,'#48331400'], [1,'#261a103d']], w, h)
    for (let i = 0; i < 100000; i++) {
      ctx.fillStyle = i % 2 ? '#0000000b' : '#ffffff10'
      ctx.fillRect(Math.random()*w, Math.random()*h, 1.5, 1)
    }
  })
}

function oak() {
  return surface(1536, 1536, (ctx, w, h) => {
    ctx.fillStyle = '#816049'
    ctx.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 48) {
      for (let y = -Math.random()*365; y < h; y += 365) {
        ctx.fillStyle = 'hsl(31 36% ' + (58 + Math.random()*9) + '%)'
        ctx.fillRect(x, y, 47, 364)
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i%2 ? '#4a2e170a' : '#ffe2ae16'
          ctx.fillRect(x + Math.random()*46, y + Math.random()*230, 1, Math.random()*133)
        }
      }
    }
    shade(ctx, ctx.createLinearGradient(0, 0, w, 0),
      [[0,'#ffdfa3b0'], [.55,'#7746212e'], [1,'#28191485']], w, h)
    for (let y = 60; y < h; y += 310) {
      ctx.fillStyle = '#ffe9ba52'
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w*.68, y + 610)
      ctx.lineTo(w*.68, y + 880)
      ctx.lineTo(0, y + 270)
      ctx.fill()
    }
    shade(ctx, ctx.createLinearGradient(0, 0, 0, h),
      [[0,'#35271fb5'], [.1,'#43281810'], [.9,'#43281810'], [1,'#35271fb5']], w, h)
  })
}

function hang(wall, stop, canvas) {
  const ratio = canvas.width / canvas.height
  const h = Math.min(2.06, 2.6 / ratio)
  const w = h * ratio
  const center = 1.78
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
  panel(wall, .26, .128, w/2+.28, 1.27, .012, {map:label})
  return picture
}

export const angles = { front:0, right:-Math.PI/2, back:Math.PI }

export function buildRoom(room, stops, pictures, river) {
  const group = new THREE.Group()
  const artworks = []
  const size = room.size
  const r = size/2
  const height = 3.45
  const paint = plaster(room.paint)
  panel(group, size, size, 0, 0, 0, {map:oak()}).rotation.x = -Math.PI/2
  panel(group, size, size, 0, height, 0, {color:'#d3c9b6'}).rotation.x = Math.PI/2
  for (const [side, angle] of Object.entries(angles)) {
    const wall = new THREE.Group()
    wall.rotation.y = angle
    wall.translateZ(-r)
    group.add(wall)
    panel(wall, size, height, 0, height/2, 0, {map:paint})
    box(wall, size, .055, .025, 0, .03, .012, '#62564a')
    box(wall, size, .03, .03, 0, height-.015, .012, '#635952')
    box(wall, size, .036, .05, 0, height-.045, 1.22, '#322e2a')
    for (const x of [-1,1]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.21,24), new THREE.MeshBasicMaterial({color:'#34302c'}))
      lamp.position.set(x, height-.16, 1.19)
      lamp.rotation.x = .62
      wall.add(lamp)
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(.052,24), new THREE.MeshBasicMaterial({color:'#fff3cc',side:THREE.DoubleSide}))
      bulb.rotation.x = Math.PI/2
      bulb.position.y = -.106
      lamp.add(bulb)
    }
    const stop = stops.find(s => s.wall === side)
    if (stop) artworks.push(hang(wall, stop, pictures.get(stop.art.id)))
  }
  const windowWall = new THREE.Group()
  windowWall.rotation.y = Math.PI/2
  windowWall.translateZ(-r)
  group.add(windowWall)
  panel(windowWall, size*2.4, size*.8, 0, 1.9, -1.2, {map:texture(river)})
  for (let i=0; i<=5; i++) box(windowWall, .066, height, .14, -r+size*i/5, height/2, 0, '#413a32')
  for (const y of [.07, height-.07]) box(windowWall, size, .14, .14, 0, y, 0, '#413a32')
  return {group, artworks}
}

export function disposeRoom(group) {
  group.removeFromParent()
  group.traverse(obj => {
    obj.geometry?.dispose()
    obj.material?.map?.dispose()
    obj.material?.dispose()
  })
}
