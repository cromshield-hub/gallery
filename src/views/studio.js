import {reorder,hang,removeUnused} from '../viewmodels/studio.js'
import {linkTo} from './entrance.js'
import {draftKey,saveProject} from '../infrastructure/browserLibrary.js'
import {checkProject,makePack} from '../logic/exhibitionPack.js'
import {newArtwork,addArtwork,addRoom} from '../models/catalogue.js'
import {exportDocents,withDocents} from '../models/docent.js'

function fileData(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(reader.error)
    reader.onload=()=>resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function downloadJSON(filename,data,indent=0) {
  const a=document.createElement('a')
  a.download=filename
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,indent)],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}

export function showStudio({id,original,project,pictures,picture,picturesFor}) {
  const studio = document.createElement('main')
  studio.id = 'studio'
  studio.innerHTML = `
    <section>
      <div class="row"><h1>전시 편집실</h1><a href="./">기본 전시 관람</a></div>
      <p>초안은 이 기기에만 저장됩니다. 그림과 원고를 함께 옮기려면 전시 파일로 저장하세요.</p>
      <button id="fresh">그림 한 점으로 새 전시 시작</button>
      <label>전시명<input id="exhibition"></label>
      <label>전시 소개<input id="intro"></label>
      <div class="row">
        <label>홀 폭 (m)<input type="number" id="width" min="24" max="36" step="0.1"></label>
        <label>구역 간격 (m)<input type="number" id="pitch" min="18" max="24" step="any"></label>
      </div>
      <label class="check"><input type="checkbox" id="staggered">입구 오른쪽 가벽을 뒤로 배치</label>
      <div id="sequence"></div>
      <input type="file" accept="image/png,image/jpeg" hidden id="file">
      <div class="group">
        <button id="add">＋ 그림 추가</button>
        <button id="remove">선택 작품 빼기</button>
        <button id="append">새 구역으로 이동</button>
        <button id="prune">빈 구역 정리</button>
      </div>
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
      <label class="check"><input type="checkbox" id="bench">이 구역에 벤치 설치</label>
      <div class="group">
        <button id="replace">다른 작품으로 교체</button>
        <button id="rescan">같은 작품의 이미지 갱신</button>
      </div>
      <label>작가명 및 표시 문구<input id="credit"></label>
      <label>작품명<input id="art"></label>
      <label>그림 설명<input id="alt"></label>
      <div class="row">
        <label>가로 (cm)<input id="widthCm" type="number" step="0.1" min="1" max="300"></label>
        <label>세로 (cm)<input id="heightCm" type="number" step="0.1" min="1" max="300"></label>
      </div>
      <p id="sizeHint">액자와 매트를 제외한 크기입니다. 기준 작품과 치수가 달라지면 출처 표시는 생략됩니다.</p>
      <label>짧은 해설 · 한 줄에 한 문장<textarea id="guide" rows="5"></textarea></label>
      <label>긴 이야기 · 한 줄에 한 문장<textarea id="story" rows="10"></textarea></label>
      <label>질문<input id="prompt"></label>
      <label>답변<textarea id="answer" rows="3"></textarea></label>
      <div class="group">
        <button id="exportDocents">원고만 저장</button>
        <button id="importDocents">원고 불러오기</button>
        <input type="file" id="scripts" accept=".json" hidden>
      </div>
      <p role="alert" id="warning"></p>
      <div class="group">
        <button class="primary" id="preview">초안 저장 후 관람</button>
        <button id="export">전시 파일로 저장</button>
      </div>
    </section>`
  const field = id => studio.querySelector('#' + id)
  studio.querySelector('a').href=linkTo(id)
  let draft=structuredClone(project)
  const warn=msg=>{
    field('warning').textContent=msg
    if(msg)field('warning').scrollIntoView({block:'nearest'})
  }
  let selected = 0

  function bind(id, data, key, lines = false) {
    const input = field(id)
    input.value = lines ? data[key].join('\n') : data[key]??''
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
      const ratio=100/Math.max(source.width,source.height)
      thumb.width=Math.max(1,Math.round(source.width*ratio))
      thumb.height=Math.max(1,Math.round(source.height*ratio))
      thumb.getContext('2d').drawImage(source,0,0,thumb.width,thumb.height)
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
      reorder(tour,index,next)
      select(next)
    }
    field('slot').onchange = event => {
      const [roomIndex, wall] = event.target.value.split('/')
      const target = rooms[roomIndex].id
      hang(tour,index,target,wall)
      select(index)
    }
    bind('exhibition',exhibition,'title')
    bind('intro',exhibition,'description')
    exhibition.layout??={}
    const layout=exhibition.layout
    bind('width',layout,'width')
    bind('pitch',layout,'pitch')
    if(layout.width==null)field('width').value=25.5
    if(layout.pitch==null)field('pitch').value=18.333
    field('staggered').checked=layout.staggered!==false
    field('staggered').onchange=e=>{layout.staggered=e.target.checked;select(index)}
    field('bench').disabled=room===rooms[0] && layout.staggered===false
    field('bench').checked=room.bench!==false && !field('bench').disabled
    field('bench').onchange=e=>{room.bench=e.target.checked}
    field('remove').disabled=tour.length===1
    field('prune').disabled=rooms.every(r=>tour.some(s=>s.room===r.id))
    bind('room',room,'name')
    bind('paint',room,'paint')
    bind('art',art,'title')
    bind('alt',art,'alt')
    bind('credit',art,'credit')
    field('sizeHint').textContent=art.displayOnly?'원본의 실측값은 확인되지 않았습니다. 전시용 도판 크기입니다.':'액자와 매트를 제외한 크기입니다. 기준 작품과 치수가 달라지면 출처 표시는 생략됩니다.'
    bind('widthCm',art,'widthCm')
    bind('heightCm',art,'heightCm')
    bind('guide',art,'guide',true)
    bind('story',art,'story',true)
    bind('prompt',art,'question')
    bind('answer',art,'answer',true)
  }

  const current=()=>draft.exhibition.tour[selected]
  const chosen=()=>draft.collection.find(a=>a.id===current().work)
  const forgetUnused=()=>{
    const active=removeUnused(draft)
    for(const key of pictures.keys())if(!active.has(key))pictures.delete(key)
  }
  field('remove').onclick=()=>{
    if(!confirm(chosen().title+'을 전시에서 뺄까요?'))return
    draft.exhibition.tour.splice(selected,1)
    forgetUnused()
    select(Math.min(selected,draft.exhibition.tour.length-1))
  }
  field('append').onclick=()=>{
    const room=addRoom(draft,'room-'+crypto.randomUUID())
    Object.assign(current(),{room:room.id,wall:'front'})
    select(selected)
  }
  field('prune').onclick=()=>{
    draft.rooms=draft.rooms.filter(room=>draft.exhibition.tour.some(s=>s.room===room.id))
    select(selected)
  }
  for(const action of ['add','replace','rescan','fresh'])field(action).onclick=()=>{
    if(action==='fresh'&&!confirm('현재 편집 화면을 비우고 새 그림으로 시작할까요? 기존 전시 파일은 그대로 유지됩니다.'))return
    if(action==='replace'&&!confirm('작품 정보와 해설도 새로 입력하게 됩니다. 교체할까요?'))return
    const picker=field('file')
    picker.value=''
    picker.onchange=async()=>{
      const file=picker.files[0]
      if(!file)return
      studio.inert=true
      try {
        if(!['image/png','image/jpeg'].includes(file.type))throw Error('JPG 또는 PNG를 선택하세요.')
        const data=await fileData(file)
        const art=action==='rescan'?{...chosen(),image:data}:
          newArtwork('art-'+crypto.randomUUID(),file.name.replace(/\.[^.]+$/,''),data)
        delete art.panel
        delete art.imageUrl
        delete art.detail
        delete art.detailUrl
        delete art.motion
        const [,canvas]=await picture(art)
        pictures.set(art.id,canvas)
        if(action==='fresh') {
          draft={exhibition:{title:'새 전시',description:'',tour:[]},rooms:[],collection:[]}
          addRoom(draft,'first')
          addArtwork(draft,art)
          forgetUnused()
          selected=0
        } else if(action==='add') {
          addArtwork(draft,art)
          selected=draft.exhibition.tour.length-1
        } else if(action==='replace'){
          draft.collection.push(art)
          current().work=art.id
          forgetUnused()
        } else draft.collection[draft.collection.indexOf(chosen())]=art
        select(selected)
        warn('')
        studio.inert=false
        field(action==='rescan'?'art':'credit').focus()
      } catch(error){warn(error.message)}
      finally{studio.inert=false}
    }
    picker.click()
  }
  field('restore').onclick=async()=>{
    if(!confirm('편집 중인 내용을 기본 구성으로 되돌릴까요?'))return
    try {
      pictures=await picturesFor(original.collection)
      draft=structuredClone(original)
      select(0)
      warn('기본 구성을 불러왔습니다. 저장하면 초안이 교체됩니다.')
    }catch(e){warn(e.message)}
  }
  field('exportDocents').onclick=()=>downloadJSON(draft.exhibition.title+'.docent.json',exportDocents(draft.collection),2)
  field('importDocents').onclick=()=>field('scripts').click()
  field('scripts').onchange=async event=>{
    const file=event.target.files[0]
    if(!file)return
    try {
      const scripts=JSON.parse(await file.text())
      const updated=withDocents(draft.collection,scripts,true)
      if(!confirm(Object.keys(scripts).length+'점의 해설과 문답을 교체할까요?'))return
      draft.collection=updated
      select(selected)
      warn('원고를 바꿨습니다. 초안을 저장하면 새 해설로 관람할 수 있어요.')
    } catch(e){warn(e.message)}
    finally{event.target.value=''}
  }
  async function save(download) {
    try {
      checkProject(draft)
      for(const art of draft.collection) {
        const base=original.collection.find(item=>item.id===art.id)
        if(base)art.reference=base.widthCm===art.widthCm && base.heightCm===art.heightCm?base.reference:''
      }
      if(download) {
        const pack=await makePack(draft,art=>pictures.get(art.id).toDataURL('image/png'))
        downloadJSON(draft.exhibition.title+'.gallery.json',pack)
        warn('그림과 원고가 포함된 전시 파일을 만들었습니다. 전시 선택에서 열 수 있어요.')
      } else {
        await saveProject(draftKey(id),draft)
        location.assign(linkTo(id,'preview'))
      }
    } catch(error){warn(error.message)}
  }
  field('preview').onclick=()=>save(false)
  field('export').onclick=()=>save(true)
  select(0)
  document.body.append(studio)
  document.querySelector('#status').hidden=true
}
