import { planTour, Visit } from './gallery.js'
import { KoreanVoice } from './voice.js'
import { createViewer } from './viewer.js'

const $ = selector => document.querySelector(selector)
const icons = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  vr:'M5 5H19Q22 5 22 9V16Q22 19 19 19H16L13 16H11L8 19H5Q2 19 2 16V9Q2 5 5 5Z M9 11a1.5 1.5 0 1 0 0 .1M18 11a1.5 1.5 0 1 0 0 .1',
  save:'M5 4Q5 2.5 7 2.5H17Q19 2.5 19 4V21L12 16L5 21Z',
  zoom:'M18 10.5a7.5 7.5 0 1 0-15 0a7.5 7.5 0 1 0 15 0 M16 16l5 5 M7.5 10.5h6 M10.5 7.5v6',
  headphones:'M3 14V12a9 9 0 0 1 18 0v2M3 14q0-2 2-2h2v9H5q-2 0-2-2z M21 14q0-2-2-2h-2v9h2q2 0 2-2z',
  pause:'M8 5v14 M16 5v14',
  left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7',
  close:'M6 6l12 12M6 18L18 6',
  target:'M20 12a8 8 0 1 0-16 0a8 8 0 1 0 16 0 M12 1v6M12 17v6M1 12h6M17 12h6'
}
for (const button of document.querySelectorAll('[data-icon]')) {
  const path = icons[button.dataset.icon]
  button.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>')
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('[data-icon=close]').onclick = () => dialog.close()
  dialog.onclick = event => { if (event.target === dialog) dialog.close() }
}

async function read(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error('파일을 열 수 없습니다 — ' + path)
  return response.json()
}

const images = new Map()
function loadImage(path) {
  if (!images.has(path)) {
    const image = new Image()
    image.src = path
    images.set(path, image.decode().then(() => image))
  }
  return images.get(path)
}

async function picture(art) {
  const image = await loadImage(art.image)
  const canvas = document.createElement('canvas')
  const width = art.panel == null ? image.width : image.width / 3
  canvas.width = width
  canvas.height = image.height
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',art.alt)
  canvas.getContext('2d').drawImage(image, -(art.panel ?? 0)*width, 0)
  return [art.id,canvas]
}

function copy(canvas) {
  const clone = canvas.cloneNode()
  clone.getContext('2d').drawImage(canvas,0,0)
  return clone
}

function bindUI(visit, pictures, exhibition) {
  const catalog = $('#catalog')
  const detail = $('#detail')
  const scroller = $('#scroll')
  const number = n => String(n).padStart(2,'0')
  $('h2').textContent = exhibition.title
  $('#title').textContent = exhibition.title
  $('#description').textContent = exhibition.description
  const items = visit.tour.map(({room, art},index) => {
    const item = document.createElement('button')
    const label = document.createElement('span')
    const meta = document.createElement('small')
    label.append(meta,art.title)
    item.append(copy(pictures.get(art.id)),label)
    item.onclick = () => {
      catalog.close()
      visit.select(index)
    }
    $('#items').append(item)
    return () => {
      const saved = visit.saved.has(art.id) ? ' · 저장됨' : ''
      meta.textContent = number(index+1) + '  /  ' + room.name + saved
      item.setAttribute('aria-current',index === visit.index)
    }
  })
  $('#list').onclick = () => {
    if (visit.playing) visit.toggle()
    items.forEach(update => update())
    catalog.showModal()
  }

  let scale = 1
  function sizeDetail() {
    const canvas = scroller.firstChild
    const fit = Math.min(innerWidth*.95/canvas.width, (innerHeight-160)/canvas.height)
    canvas.style.width = canvas.width*fit*scale + 'px'
    canvas.style.height = canvas.height*fit*scale + 'px'
    scroller.scrollLeft = (scroller.scrollWidth-scroller.clientWidth)/2
    scroller.scrollTop = (scroller.scrollHeight-scroller.clientHeight)/2
    $('#magnify').lastChild.textContent = scale === 1 ? '두 배로 보기' : '전체 보기'
  }
  $('#magnify').onclick = () => {
    scale = scale === 1 ? 2 : 1
    sizeDetail()
  }
  window.addEventListener('resize', () => { if (detail.open) sizeDetail() })
  $('#zoom').onclick = () => {
    if (visit.playing) visit.toggle()
    scroller.replaceChildren(copy(pictures.get(visit.stop.art.id)))
    scale = 1
    detail.showModal()
    sizeDetail()
  }
  $('#prev').onclick = () => visit.select(visit.index-1)
  $('#next').onclick = () => visit.select(visit.index+1)
  $('#save').onclick = () => visit.bookmark()
  $('#short').onclick = () => visit.choose('guide')
  $('#long').onclick = () => visit.choose('story')
  $('#progress').oninput = event => visit.seek(Number(event.target.value))
  $('#listen').onclick = () => visit.toggle()
  $('#stop').onclick = () => visit.closeGuide()
  $('#question').onclick = () => visit.switchTrack()
  document.addEventListener('keydown', event => {
    if ($('dialog[open]') || event.target === $('#progress')) return
    if (event.key === 'ArrowRight') $('#next').click()
    if (event.key === 'ArrowLeft') $('#prev').click()
    if (event.key === 'Escape') visit.closeGuide()
  })
  function update() {
    const {art,room} = visit.stop
    $('footer').hidden = !visit.atWork
    $('#gallery').classList.toggle('near',visit.atWork)
    $('#versions').hidden = !art.story?.length
    $('#short').setAttribute('aria-pressed',visit.version==='guide')
    $('#long').setAttribute('aria-pressed',visit.version==='story')
    $('h1').textContent = art.title
    $('#meta').textContent = room.name + '  ·  ' + art.credit
    $('#save').setAttribute('aria-pressed', visit.saved.has(art.id))
    $('#count').textContent = number(visit.index+1) + ' / ' + number(visit.tour.length)
    $('#docent').hidden = visit.state === 'idle'
    $('#mode').textContent = visit.trackName + ' · ' + (visit.line+1) + ' / ' + visit.script.length + (visit.textOnly ? ' · 자막' : '')
    $('#source').hidden = !art.source?.startsWith('https://')
    if (!$('#source').hidden) $('#source').href = art.source
    $('#progress').max = visit.script.length-1
    $('#progress').value = visit.line
    $('#caption').textContent = visit.caption
    $('#question').textContent = visit.track === 'answer' ? '해설로 돌아가기' : art.question
    $('#listen span').textContent = visit.playLabel
    $('#listen path').setAttribute('d',visit.playing ? icons.pause : icons.headphones)
  }
  visit.addEventListener('change', update)
  update()
}

async function start() {
  const query = new URLSearchParams(location.search)
  const preview = query.has('preview')
  const original = await read('gallery.json')
  const [spaces, works] = await Promise.all([read(original.space),read(original.collection)])
  const project = {exhibition: original, rooms: spaces, collection: works}
  const {exhibition, rooms, collection} = preview ? (await import('./studio.js')).readDraft(project) : project
  const tour = planTour(exhibition, rooms, collection)
  const pictures = new Map(await Promise.all(tour.map(stop => picture(stop.art))))
  if (query.has('edit') && !preview) {
    const {showStudio} = await import('./studio.js')
    return showStudio(project, pictures)
  }
  const visit = new Visit(tour, new KoreanVoice())
  bindUI(visit, pictures, exhibition)
  if (preview) {
    const link = document.createElement('a')
    link.href = '?edit'
    link.textContent = '시사 중 · 편집실로'
    $('.brand').replaceChildren(link)
  }
  $('#gallery').hidden = false
  $('#status').hidden = true
  const stage = $('#stage')
  let enter
  try {
    enter = createViewer(stage,visit,pictures,rooms,exhibition.title,() => $('#zoom').click())
  } catch (error) {
    console.warn('평면 감상 모드',error)
    $('#walk').hidden = true
    $('#gallery').classList.add('flat-mode')
    visit.approach(0)
    const flat = () => {
      const canvas = copy(pictures.get(visit.stop.art.id))
      canvas.className = 'flat'
      canvas.onclick = () => $('#zoom').click()
      stage.replaceChildren(canvas)
    }
    visit.addEventListener('change', flat)
    flat()
  }
  $('#vr').onclick = async () => {
    let message = 'VR 입장은 WebXR을 지원하는 헤드셋 브라우저의 보안 연결에서 이용할 수 있습니다. 현재 화면에서는 드래그로 전시실을 둘러보세요.'
    try {
      if (await enter?.()) return
    } catch {
      message = 'VR 세션을 열 수 없습니다. 헤드셋 연결과 브라우저의 VR 권한을 확인해 주세요.'
    }
    if (!enter) message = '현재는 평면 감상 모드입니다. 3D 전시실은 WebGL 2를 지원하는 브라우저에서 열어 주세요.'
    $('#message p').textContent = message
    $('#message').showModal()
  }
  window.addEventListener('pagehide', () => visit.closeGuide())
}
start().catch(error => {
  $('#status').hidden = false
  $('#status').textContent = '전시를 열 수 없습니다. ' + error.message
})
