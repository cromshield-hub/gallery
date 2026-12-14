import {installation} from './display.js'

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

export class Visit extends EventTarget {
  constructor(tour, voice) {
    super()
    this.tour = tour
    this.voice = voice
    this.saved = new Set()
    this.index = 0
    this.atWork = true
    this.version = 'guide'
    this.resetGuide()
  }

  get stop() { return this.tour[this.index] }
  get script() { return this.stop.art[this.track] }
  get caption() { return this.script[this.line] }
  get trackName() { return {guide:'짧은 해설', story:'긴 이야기', answer:'질문과 답'}[this.track] }
  get playing() { return this.state === 'playing' }
  get playLabel() {
    if (this.playing) return '일시정지'
    if (this.state === 'paused') return '이어듣기'
    if (this.state === 'ended') return '다시 듣기'
    return '도슨트 듣기'
  }

  notify() { this.dispatchEvent(new Event('change')) }

  select(index) {
    const next = (index + this.tour.length) % this.tour.length
    this.approach(next)
    this.dispatchEvent(new Event('navigate'))
  }

  approach(index) {
    if (index < 0 && !this.atWork) return
    if (index === this.index && this.atWork) return
    this.atWork = index >= 0
    if (this.atWork) this.index = index
    if (!this.stop.art.story?.length) this.version = 'guide'
    this.resetGuide()
    this.notify()
  }

  choose(version) {
    if (!this.stop.art[version]?.length || this.track === version) return
    const resume = this.playing
    this.version = version
    this.resetGuide()
    if (resume) this.play()
    else this.notify()
  }

  bookmark() {
    const id = this.stop.art.id
    if (this.saved.has(id)) this.saved.delete(id)
    else this.saved.add(id)
    this.notify()
  }

  resetGuide() {
    this.voice.stop()
    this.returnLine = 0
    this.track = this.version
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
    if (this.track === 'answer') {
      this.track = this.version
      this.line = this.returnLine
    } else {
      this.returnLine = this.line
      this.track = 'answer'
      this.line = 0
    }
    this.play()
  }

  seek(line) {
    this.line = Math.max(0, Math.min(line,this.script.length-1))
    if (this.playing) this.play()
    else {
      this.state = 'paused'
      this.notify()
    }
  }

  play() {
    this.voice.stop()
    this.state = 'playing'
    this.notify()
    this.voice.speak(this.caption, () => {
      if (this.line + 1 < this.script.length) {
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
