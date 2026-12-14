import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { planTour, Visit } from '../src/gallery.js'
import { KoreanVoice } from '../src/voice.js'

const read = path => JSON.parse(readFileSync('public/' + path))
const exhibition = read('gallery.json')
const rooms = read(exhibition.space)
const works = read(exhibition.collection)

test('공간을 추가하고 순서를 바꾸면 작품과 해설이 함께 이동한다', () => {
  const room = { ...rooms[0], id:'annex', size:9 }
  const tour = exhibition.tour.slice().reverse()
  tour[0] = { ...tour[0], room:'annex', wall:'back' }
  const updated = planTour({tour}, [...rooms, room], works)
  assert.equal(updated[0].room, room)
  assert.equal(updated[0].art, works.find(art => art.id === tour[0].work))
  assert.equal(updated.length,6)
})

test('다른 기획전에서 소장품과 도면을 재사용한다', () => {
  const tour = [{room:rooms[0].id, wall:'right', work:'photo'}]
  const photo = {...works[0],id:'photo',title:'강 건너',guide:['새 해설']}
  const [stop] = planTour({tour}, rooms, [...works,photo])
  assert.equal(stop.art.guide[0], '새 해설')
  assert.throws(() => planTour({tour}, rooms, works), /작품과 해설/)
  assert.throws(() => planTour({tour:tour.concat(tour)}, rooms, [photo]), /겹칩니다/)
})

test('재생 중의 작품 전환과 일시정지가 늦게 도착한 음성 이벤트를 무효화한다', t => {
  const queue = []
  globalThis.window = {
    SpeechSynthesisUtterance:class { constructor(text) { this.text = text } },
    speechSynthesis:{cancel(){},getVoices(){return []},speak(line){queue.push(line)}}
  }
  const visit = new Visit(planTour(exhibition,rooms,works),new KoreanVoice())
  t.after(() => {
    visit.closeGuide()
    delete globalThis.window
  })
  visit.toggle()
  queue[0].onend()
  assert.equal(visit.line,1)
  visit.toggle()
  queue[1].onend()
  assert.equal(visit.state,'paused')
  visit.toggle()
  assert.equal(queue[1].text,queue[2].text)
  visit.switchTrack()
  assert.equal(visit.track,'answer')
  visit.bookmark()
  visit.select(1)
  visit.toggle()
  queue[2].onerror()
  queue[3].onend()
  assert.equal(visit.caption, visit.stop.art.guide[0])
  assert.equal(visit.state,'playing')
  visit.select(-1)
  visit.select(visit.index+1)
  assert.ok(visit.saved.has(visit.stop.art.id))
})
