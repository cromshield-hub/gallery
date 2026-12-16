import { installation } from './installation.js'
// Metres, Y up. Each former room occupies one bay along a single central aisle.
export function layoutHall(rooms, tour, layout = {}) {
  const eyeHeight = 1.58, clearance = .35
  const width = layout.width ?? 25.5
  const pitch = layout.pitch ?? 55 / 3
  if (!Number.isFinite(width) || width<24 || width>36 || !Number.isFinite(pitch) || pitch<18 || pitch>24)
    throw Error('홀 폭은 24~36m, 구역 간격은 18~24m로 설정하세요.')
  const depth = Math.max(19, rooms.length * pitch)
  const blocks = []
  const bays = []
  const mounts = []
  const addBlock = (x,z,w,d,type) => blocks.push({x,z,w,d,type})
  if(layout.radio||layout.tree)addBlock(-.5,depth/2-5.8,1.76,.86,'radio')
  rooms.forEach((room,i) => {
    const z = depth/2 - 8.8 - i*pitch
    const bay = { room, z, number:i+1, offset:i===0 && layout.staggered!==false ? 4.8 : 0 }
    bays.push(bay)
    for (const side of [-1,1]) {
      const x = side * 5.2
      const wallZ = side>0 ? z-bay.offset : z
      addBlock(x,wallZ,6.8,.36,'wall')
      addBlock(side*7.35,z+5.9,.92,.92,'column')
      // Fan the two ends toward the viewer, leaving a walkable outer passage.
      for (let part=0; part<8; part++) {
        const angle = (part+.5)*Math.PI/24
        addBlock(side*(8.6 + 2.45*Math.sin(angle)),wallZ+2.45*(1-Math.cos(angle)),.43,.43,'curve')
      }
    }
    if (i===0) {
      addBlock(7.4,z+1.75,.92,.92,'column')
      if (room.bench!==false && bay.offset) addBlock(4.6,z+2.35,4.2,1.8,'bench')
    } else if(room.bench!==false) addBlock(i%2 ? 5.2 : -5.2,z-7,4.2,1.8,'bench')
  })
  for (const {room,wall,art} of tour) {
    const bay = bays.find(b => b.room.id === room.id)
    const back = wall === 'back'
    mounts.push({
      display:installation(art),
      x:wall === 'front' ? -4.3 : wall === 'right' ? 4.3 : (bay.number%2 ? 5.2 : -5.2),
      z:bay.z - (wall==='front' ? 0 : bay.offset) + (back ? -.3 : .3), facing:back ? -1 : 1
    })
  }
  return {width,depth,eyeHeight,clearance,bays,blocks,mounts}
}

export function walkable(hall,x,z) {
  const buffer = hall.clearance
  if (Math.abs(x) > hall.width/2-buffer || Math.abs(z) > hall.depth/2-buffer) return false
  return !hall.blocks.some(b => Math.abs(b.x-x)<b.w/2+buffer && Math.abs(b.z-z)<b.d/2+buffer)
}

// Continuous inputs slide along walls. Limit substeps even after a slow frame.
export function move(hall, position, dx, dz) {
  const steps = Math.ceil(Math.hypot(dx,dz)/.15)
  for (let i=0; i<steps; i++) {
    const x = position.x + dx/steps
    const z = position.z + dz/steps
    if (walkable(hall,x,position.z)) position.x = x
    if (walkable(hall,position.x,z)) position.z = z
  }
}

export function nearby(hall, position, direction) {
  let nearest = -1
  let distance = 5
  hall.mounts.forEach((mount,index) => {
    const x = mount.x - position.x
    const z = mount.z - position.z
    const d = Math.hypot(x,z)
    if (d >= distance || z*mount.facing >= 0 || Math.abs(x)>2.5) return
    if (x*direction.x + z*direction.z < d*.68) return
    nearest = index
    distance = d
  })
  return nearest
}

// Visibility graph for tap-to-walk. Pad each fixture by the visitor's radius.
function clearPath(hall, from, to) {
  const dx = to.x-from.x, dz = to.z-from.z
  for (const b of hall.blocks) {
    let enter = 0, leave = 1
    for (const [distance, delta, half] of [
      [from.x-b.x,dx,b.w/2+hall.clearance], [from.z-b.z,dz,b.d/2+hall.clearance]
    ]) {
      if (delta === 0) {
        if (Math.abs(distance)>=half) leave = -1
        continue
      }
      const first = (-half-distance)/delta
      const last = (half-distance)/delta
      enter = Math.max(enter,Math.min(first,last))
      leave = Math.min(leave,Math.max(first,last))
    }
    if (enter < leave) return false
  }
  return true
}

export function walkingRoute(hall, from, to) {
  if (!walkable(hall,to.x,to.z)) return []
  if (clearPath(hall,from,to)) return [to]
  const nodes = [from,to]
  for (const b of hall.blocks) {
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const x = b.x + sx*(b.w/2+hall.clearance+.13)
      const z = b.z + sz*(b.d/2+hall.clearance+.13)
      if (walkable(hall,x,z)) nodes.push({x,z})
    }
  }
  const lengths = new Map([[from,0]])
  const parent = new Map()
  const unvisited = new Set(nodes)
  while (unvisited.size) {
    let current, shortest = Infinity
    for (const node of unvisited) {
      const d = lengths.get(node)
      if (d < shortest) {
        current = node
        shortest = d
      }
    }
    if (!current) break
    if (current === to) {
      const result = []
      while (current !== from) {
        result.unshift(current)
        current = parent.get(current)
      }
      return result
    }
    unvisited.delete(current)
    for (const node of unvisited) {
      const length = shortest + Math.hypot(node.x-current.x,node.z-current.z)
      if (length >= lengths.get(node) || !clearPath(hall,current,node)) continue
      lengths.set(node,length)
      parent.set(node,current)
    }
  }
  return []
}
