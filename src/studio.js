import { planTour } from './gallery.js'

const storageKey = 'river-gallery.draft.v1'

export function readDraft(original) {
  const raw = localStorage.getItem(storageKey)
  if (!raw) throw new Error('저장한 초안이 없습니다. 편집실에서 먼저 시사본을 만드세요.')
  const draft = JSON.parse(raw)
  for (const art of draft.collection) {
    const source = original.collection.find(item => item.id === art.id)
    art.story ??= source?.story ?? [...art.guide]
    if (source && art.widthCm == null) {
      Object.assign(art, {...source,...art,image:source.image})
      delete art.panel
    }
  }
  planTour(draft.exhibition, draft.rooms, draft.collection)
  return draft
}

export function showStudio(original, pictures) {
  const studio = document.createElement('main')
  studio.id = 'studio'
  studio.innerHTML = `
    <section>
      <div class="row"><h1>전시 편집실</h1><a href="./">기본 전시 관람</a></div>
      <p>변경한 내용은 이 브라우저의 시사본에만 저장됩니다.</p>
      <label>전시명<input id="exhibition"></label>
      <label>전시 소개<input id="intro"></label>
      <div id="sequence"></div>
      <button id="restore">기본 구성 불러오기</button>
    </section>
    <section>
      <h2>설치 위치와 해설</h2>
      <div class="row">
        <label>관람 순서<select id="position"></select></label>
        <label>설치 위치<select id="slot"></select></label>
      </div>
      <p>작품이 있는 벽을 선택하면 두 작품의 위치가 바뀝니다.</p>
      <div class="row">
        <label>홀 구역 이름<input id="room"></label>
        <label>벽 색상<input type="color" id="paint"></label>
      </div>
      <label>작품명<input id="art"></label>
      <div class="row">
        <label>가로 (cm)<input id="widthCm" type="number" step="0.1" min="1" max="300"></label>
        <label>세로 (cm)<input id="heightCm" type="number" step="0.1" min="1" max="300"></label>
      </div>
      <p>액자와 매트를 제외한 크기입니다. 기준 작품과 치수가 달라지면 출처 표시는 생략됩니다.</p>
      <label>짧은 해설 · 한 줄에 한 문장<textarea id="guide" rows="5"></textarea></label>
      <label>긴 이야기 · 한 줄에 한 문장<textarea id="story" rows="10"></textarea></label>
      <label>질문<input id="prompt"></label>
      <label>답변<textarea id="answer" rows="3"></textarea></label>
      <p role="alert" id="warning"></p>
      <button class="primary" id="preview">초안 저장 후 관람</button>
    </section>`
  const field = id => studio.querySelector('#' + id)
  let draft = structuredClone(original)
  if (localStorage.getItem(storageKey)) {
    const saved = readDraft(original)
    if (saved.exhibition.tour.every(stop => pictures.has(stop.work))) {
      draft = saved
    } else {
      field('warning').textContent = '기존 초안에 현재 전시에 없는 작품이 있어 기본 구성을 불러왔습니다.'
    }
  }
  let selected = 0

  function bind(id, data, key, lines = false) {
    const input = field(id)
    input.value = lines ? data[key].join('\n') : data[key]
    input.oninput = () => {
      data[key] = lines ? input.value.split('\n').map(s => s.trim()).filter(Boolean) : input.value
      if (input.type === 'number') data[key] = input.valueAsNumber
      if (id === 'room' || id === 'art') drawList()
    }
  }

  function drawList() {
    const {exhibition, rooms, collection} = draft
    const sequence = field('sequence')
    sequence.replaceChildren()
    exhibition.tour.forEach((slot, i) => {
      const art = collection.find(item => item.id === slot.work)
      const room = rooms.find(item => item.id === slot.room)
      const button = document.createElement('button')
      button.setAttribute('aria-current', i === selected)
      const source = pictures.get(art.id)
      const thumb = source.cloneNode()
      thumb.getContext('2d').drawImage(source,0,0)
      button.append(thumb, (i+1) + '. ' + art.title + ' · ' + room.name)
      button.onclick = () => select(i)
      sequence.append(button)
    })
    const sides = {front:'왼쪽', right:'오른쪽', back:'뒷면'}
    const current = exhibition.tour[selected]
    field('slot').replaceChildren()
    rooms.forEach((room,i) => {
      for (const [wall, label] of Object.entries(sides)) {
        const active = current.room === room.id && current.wall === wall
        field('slot').add(new Option(room.name + ' · ' + label,i + '/' + wall,false,active))
      }
    })
  }

  function select(index) {
    selected = index
    const {exhibition, rooms, collection} = draft
    const tour = exhibition.tour
    const current = tour[index]
    const room = rooms.find(item => item.id === current.room)
    const art = collection.find(item => item.id === current.work)
    drawList()
    field('position').replaceChildren(...tour.map((_,i) => new Option(i+1,i,false,i===index)))
    field('position').onchange = event => {
      const next = Number(event.target.value)
      tour.splice(index,1)
      tour.splice(next,0,current)
      select(next)
    }
    field('slot').onchange = event => {
      const [roomIndex, wall] = event.target.value.split('/')
      const target = rooms[roomIndex].id
      const other = tour.find(item => item.room === target && item.wall === wall)
      if (other) Object.assign(other, {room:current.room, wall:current.wall})
      Object.assign(current, {room:target, wall})
      select(index)
    }
    bind('exhibition',exhibition,'title')
    bind('intro',exhibition,'description')
    bind('room',room,'name')
    bind('paint',room,'paint')
    bind('art',art,'title')
    bind('widthCm',art,'widthCm')
    bind('heightCm',art,'heightCm')
    bind('guide',art,'guide',true)
    bind('story',art,'story',true)
    bind('prompt',art,'question')
    bind('answer',art,'answer',true)
  }

  field('restore').onclick = () => {
    draft = structuredClone(original)
    select(0)
    field('warning').textContent = '기본 구성을 불러왔습니다. 저장하면 시사본이 교체됩니다.'
  }
  field('preview').onclick = () => {
    try {
      if (!draft.exhibition.title.trim() || draft.rooms.some(room => !room.name.trim())) {
        throw new Error('전시명과 방 이름을 입력해 주세요.')
      }
      planTour(draft.exhibition,draft.rooms,draft.collection)
      for (const art of draft.collection) {
        const base = original.collection.find(item => item.id === art.id)
        if (base) art.reference = base.widthCm === art.widthCm && base.heightCm === art.heightCm ? base.reference : ''
      }
      localStorage.setItem(storageKey, JSON.stringify(draft))
      location.assign('?preview')
    } catch (error) {
      field('warning').textContent = error.message
    }
  }
  select(0)
  document.body.append(studio)
  document.querySelector('#status').hidden = true
}
