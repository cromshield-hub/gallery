import {installation} from './installation.js'

function byId(items) {
  const map = new Map()
  for (const item of items) {
    if (!item.id || map.has(item.id)) throw new Error('식별자가 없거나 중복되었습니다.')
    map.set(item.id, item)
  }
  return map
}

export function planTour(exhibition, spaces, collection) {
  const rooms = byId(spaces)
  const works = byId(collection)
  const occupied = new Set()
  if (!exhibition.tour.length) throw new Error('전시에 작품을 배치하세요.')
  return exhibition.tour.map(({ room, wall, work }) => {
    const location = rooms.get(room)
    const art = works.get(work)
    const slot = room + '/' + wall
    if (!location || !(location.size >= 6) || !['front', 'right', 'back'].includes(wall)) {
      throw new Error('설치 위치를 확인하세요 — ' + slot)
    }
    if (occupied.has(slot)) throw new Error('작품이 겹칩니다 — ' + slot)
    occupied.add(slot)
    if (!art?.image || !art.title || !art.guide?.length || art.story?.length === 0 || !art.answer?.length || !art.question) {
      throw new Error('작품과 해설을 확인하세요 — ' + work)
    }
    if (![art.widthCm, art.heightCm].every(n => Number.isFinite(n) && n >= 1 && n <= 300)) {
      throw new Error(art.title + '의 가로와 세로를 1~300 cm 사이로 입력하세요.')
    }
    const mat = art.matCm ?? 0
    const {outerW,outerH,center} = installation(art)
    if (!Number.isFinite(mat) || mat<0 || center+outerH/2>=4.3 || outerW/2+.555>2.5) {
      throw new Error(art.title + '의 매트 폭과 액자 외곽 크기를 확인하세요.')
    }
    return { room: location, wall, art }
  })
}
