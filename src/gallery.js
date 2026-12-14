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
    if (!art?.image || !art.title || !art.guide?.length || !art.answer?.length || !art.question) {
      throw new Error('작품과 해설을 확인하세요 — ' + work)
    }
    return { room: location, wall, art }
  })
}

export class Visit extends EventTarget {
  constructor(tour, voice) {
    super()
    this.tour = tour
    this.voice = voice
    this.saved = new Set()
    this.index = 0
    this.resetGuide()
  }

  get stop() { return this.tour[this.index] }
  get caption() { return this.stop.art[this.track][this.line] }
  get playing() { return this.state === 'playing' }
  get playLabel() {
    if (this.playing) return '일시정지'
    if (this.state === 'paused') return '이어듣기'
    if (this.state === 'ended') return '다시 듣기'
    return '도슨트 듣기'
  }

  notify() { this.dispatchEvent(new Event('change')) }

  select(index) {
    this.resetGuide()
    this.index = (index + this.tour.length) % this.tour.length
    this.notify()
  }

  bookmark() {
    const id = this.stop.art.id
    if (this.saved.has(id)) this.saved.delete(id)
    else this.saved.add(id)
    this.notify()
  }

  resetGuide() {
    this.voice.stop()
    this.track = 'guide'
    this.line = 0
    this.state = 'idle'
    this.textOnly = false
  }

  closeGuide() {
    this.resetGuide()
    this.notify()
  }

  toggle() {
    if (this.playing) {
      this.voice.stop()
      this.state = 'paused'
      this.notify()
    } else {
      if (this.state === 'ended') this.line = 0
      this.play()
    }
  }

  switchTrack() {
    this.track = this.track === 'guide' ? 'answer' : 'guide'
    this.line = 0
    this.play()
  }

  play() {
    this.state = 'playing'
    this.notify()
    this.voice.speak(this.caption, () => {
      if (this.line + 1 < this.stop.art[this.track].length) {
        this.line++
        this.play()
      } else {
        this.state = 'ended'
        this.notify()
      }
    }, () => {
      this.textOnly = true
      this.notify()
    })
  }
}
