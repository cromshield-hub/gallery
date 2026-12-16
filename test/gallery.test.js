import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Visit } from '../src/viewmodels/visit.js'
import { planTour } from '../src/logic/tour.js'
import { layoutHall, move, nearby, walkable, walkingRoute } from '../src/logic/hall.js'
import { viewpoint } from '../src/logic/installation.js'
import { scenePlan } from '../src/logic/scene.js'
import { KoreanVoice } from '../src/infrastructure/koreanVoice.js'

import {exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
const read = path => JSON.parse(readFileSync('public/' + path))
const {exhibition,rooms,collection:works}=await exhibitionProject({path:'data/galleries/chagall.json'},read)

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

test('한 홀의 입구에서 모든 작품에 도달하고, 뒤편과 가벽 안에서는 선택하지 않는다', () => {
  const hall = layoutHall(rooms,planTour(exhibition,rooms,works))
  const entrance = {x:-1.5,z:hall.depth/2-1.1}
  assert.equal(nearby(hall,entrance,{x:0,z:-1}),-1)
  for (const [i,mount] of hall.mounts.entries()) {
    const target = {x:mount.x,z:mount.z+3.65}
    const route = walkingRoute(hall, entrance, target)
    assert.ok(route.length)
    const position = {...entrance}
    for (const waypoint of route) {
      move(hall,position,waypoint.x-position.x,waypoint.z-position.z)
      assert.ok(Math.hypot(waypoint.x-position.x,waypoint.z-position.z)<.001)
      assert.ok(walkable(hall,position.x,position.z))
    }
    assert.equal(nearby(hall,position,{x:0,z:-1}),i)
    assert.equal(nearby(hall,position,{x:0,z:1}),-1)
    move(hall,position,0,-10)
    assert.ok(position.z>mount.z)
    assert.equal(nearby(hall,{x:mount.x,z:mount.z-1},{x:0,z:1}),-1)
  }
})

test('긴 해설에서 질문을 들은 후 같은 문장으로 돌아가고, 다음 작품까지 길이 설정을 유지한다', () => {
  const visit = new Visit(planTour(exhibition,rooms,works),{stop(){},speak(){}})
  visit.choose('story')
  visit.toggle()
  visit.seek(6)
  const caption = visit.caption
  visit.switchTrack()
  visit.switchTrack()
  assert.equal(visit.caption,caption)
  visit.approach(-1)
  assert.equal(visit.state,'idle')
  visit.approach(1)
  assert.equal(visit.caption,visit.stop.art.story[0])
  visit.choose('guide')
  assert.equal(visit.caption,visit.stop.art.guide[0])
})

test('실측 크기는 액자를 제외하며 크기별 감상 지점은 입구에서 접근할 수 있다', () => {
  const tour = planTour(exhibition,rooms,works)
  const hall = layoutHall(rooms,tour)
  const plan = scenePlan(hall,tour,exhibition.title)
  for (const [i,work] of plan.works.entries()) {
    const {art} = tour[i]
    assert.equal(work.w,art.widthCm/100)
    assert.equal(work.h,art.heightCm/100)
    assert.ok(work.center-work.outerH/2 >= .39999)
    assert.ok(work.outerW>work.w)
    assert.ok(art.sizeSource.startsWith('https://'))
    const png = readFileSync('public/'+art.image)
    const ratio = png.readUInt32BE(16)/png.readUInt32BE(20)
    assert.ok(Math.abs(ratio*work.h/work.w-1)<.01)
    for (const [aspect,fov] of [[1.57,61],[.46,86]]) {
      const point = viewpoint(hall,i,aspect,fov)
      assert.ok(walkingRoute(hall,{x:-1.5,z:hall.depth/2-1.1},point).length)
      assert.equal(nearby(hall,point,{x:0,z:-1}),i)
    }
  }
})

test('크기가 없거나 유효 범위를 벗어난 초안은 거부한다', () => {
  for (const widthCm of [0, -1, undefined, NaN, 301]) {
    const bad = [{...works[0],widthCm},...works.slice(1)]
    assert.throws(()=>planTour(exhibition,rooms,bad),/가로와 세로/)
  }
})

test('뒷면에 건 작품과 라벨까지 세로 화면에 들어오고 카메라와 설치 도면이 일치한다', () => {
  for (const wall of ['front','right','back']) {
    for (const art of works) {
      const tour = planTour({tour:[{room:rooms[0].id,wall,work:art.id}]},rooms,works)
      const hall = layoutHall(rooms,tour)
      const plan = scenePlan(hall,tour,exhibition.title)
      assert.equal(plan.eyeHeight,1.58)
      assert.equal(plan.clearance,.35)
      const mount = hall.mounts[0]
      const point = viewpoint(hall,0,390/844,86)
      const range = Math.abs(mount.z-point.z)*Math.tan(43*Math.PI/180)*390/844
      const labelEdge = mount.x+mount.facing*(mount.display.outerW/2+.555)
      assert.ok(Math.abs(labelEdge-point.x)<range)
      assert.ok(Math.abs(mount.x-point.x)<mount.display.w/2)
      assert.ok(walkable(hall,point.x,point.z))
      assert.equal(nearby(hall,point,{x:0,z:-mount.facing}),0)
    }
  }
})

test('설치할 수 없는 매트는 Unity에 보내기 전에 거부한다', () => {
  for (const matCm of [-1, Infinity, 160]) {
    const bad = [{...works[0],matCm},...works.slice(1)]
    assert.throws(()=>planTour(exhibition,rooms,bad),/매트/)
  }
})
