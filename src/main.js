import { planTour, Visit } from './gallery.js'
import { KoreanVoice } from './voice.js'
import { exhibitionProject } from './exhibitions.js'
import { entrance, linkTo } from './entrance.js'
import { draftFor, loadProject } from './library.js'
import { createViewer } from './viewer.js'

const $ = selector => document.querySelector(selector)
const icons = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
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
  const response = await fetch(path,{cache:'no-cache'})
  if (!response.ok) throw new Error('파일을 열 수 없습니다 — ' + path)
  return response.json()
}

async function picture(art) {
  const image = new Image()
  image.src = art.image
  try { await image.decode() }
  catch { throw Error('그림을 읽지 못했습니다 — '+art.title+' · 전시 폴더의 이미지 파일을 확인하세요.') }
  const canvas = document.createElement('canvas')
  const width = art.panel == null ? image.width : image.width / 3
  canvas.width = width
  canvas.height = image.height
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',art.alt||art.title)
  canvas.getContext('2d').drawImage(image, -(art.panel ?? 0)*width, 0)
  return [art.id,canvas]
}

function copy(canvas,limit = Infinity) {
  const clone = canvas.cloneNode()
  const ratio = Math.min(1,limit/Math.max(canvas.width,canvas.height))
  clone.width = Math.max(1,Math.round(canvas.width*ratio))
  clone.height = Math.max(1,Math.round(canvas.height*ratio))
  clone.getContext('2d').drawImage(canvas,0,0,clone.width,clone.height)
  return clone
}

function bindUI(visit, pictures, exhibition) {
  const catalog = $('#catalog')
  const detail = $('#detail')
  const scroller = $('#scroll')
  const number = n => String(n).padStart(2,'0')
  $('#catalog h2').textContent = exhibition.title
  $('#title').textContent = exhibition.title
  $('#description').textContent = exhibition.description
  const compare = $('#scale')
  const total = visit.tour.reduce((sum,{art})=>sum+art.widthCm,0)
  const height = Math.max(...visit.tour.map(({art})=>art.heightCm))
  const unit = Math.min(85/total,27/height)
  const items = visit.tour.map(({room, art},index) => {
    const item = document.createElement('button')
    const label = document.createElement('span')
    const meta = document.createElement('small')
    label.append(meta,art.title)
    item.append(copy(pictures.get(art.id),256),label)
    item.onclick = () => {
      catalog.close()
      visit.select(index)
    }
    const scaled = document.createElement('button')
    scaled.setAttribute('aria-label',art.title+' 앞으로 이동')
    scaled.style.width = art.widthCm*unit+'%'
    scaled.style.aspectRatio = art.widthCm+'/'+art.heightCm
    scaled.append(copy(pictures.get(art.id),256))
    scaled.onclick = item.onclick
    compare.append(scaled)
    $('#items').append(item)
    return () => {
      const saved = visit.saved.has(art.id) ? ' · 저장됨' : ''
      meta.textContent = number(index+1) + '  /  ' + room.name + ' · ' + art.widthCm+' × '+art.heightCm+' cm' + saved
      item.setAttribute('aria-current',index === visit.index)
    }
  })
  $('#list').onclick = () => {
    if (visit.playing) visit.toggle()
    items.forEach(update => update())
    catalog.showModal()
  }

  const theatre=$('#theatre')
  const frame=theatre.querySelector('iframe')
  $('#waltz').onclick=()=>{
    frame.src=new URL('waltz.html',document.baseURI).href
    theatre.showModal()
  }
  theatre.addEventListener('close',()=>{
    frame.removeAttribute('src')
    $('#waltz').focus()
  })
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
    $('#waltz').hidden=visit.stop.art.id!=='violin' || visit.stop.art.image!=='art/violin.png'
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
    $('#gallery h1').textContent = art.title
    $('#meta').textContent = art.credit + '  ·  ' + art.widthCm + ' × ' + art.heightCm + ' cm'
    const source = $('#dimensions')
    source.textContent = art.reference ? '크기 참고  〈' + art.reference + '〉 ' + art.date + ' ↗' : ''
    source.hidden = !art.reference || !art.sizeSource?.startsWith('https://')
    if (!source.hidden) source.href = art.sizeSource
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
  const entries=await read('exhibitions/index.json')
  const id=query.get('gallery') || (preview || query.has('edit') ? 'chagall' : '')
  if(!id)return entrance(entries,read,picture)
  const entry=entries.find(item=>item.id===id)
  const original=entry?await exhibitionProject(entry,read):id.startsWith('local:')?await loadProject(id):null
  if(!original)throw Error('등록되지 않은 전시입니다.')
  const edit=query.has('edit') && !preview
  const saved=(preview||edit)?await draftFor(id,original):null
  if(preview && !saved)throw Error('저장한 초안이 없습니다.')
  const project=saved||original
  const {exhibition,rooms,collection}=project
  const tour=planTour(exhibition,rooms,collection)
  async function picturesFor(works) {
    const result=new Map()
    for(const art of works) if(!result.has(art.id)) result.set(...await picture(art))
    return result
  }
  const pictures=await picturesFor(edit?collection:tour.map(stop=>stop.art))
  if(edit) {
    const {showStudio}=await import('./studio.js')
    return showStudio({id,original,project,pictures,picture,picturesFor})
  }
  $('#change').onclick=()=>location.assign('./')
  $('#editLink').href=linkTo(id,'edit')
  const visit = new Visit(tour, new KoreanVoice())
  bindUI(visit, pictures, exhibition)
  if (preview) {
    const link = document.createElement('a')
    link.href = linkTo(id,'edit')
    link.textContent = '시사 중 · 편집실로'
    $('.brand').replaceChildren(link)
  }
  $('#gallery').hidden = false
  const stage = $('#stage')
  $('#gallery').inert = true
  try {
    await createViewer(stage,visit,pictures,rooms,exhibition.title,() => $('#zoom').click(),exhibition.layout)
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
  } finally {
    $('#gallery').inert = false
  }
  $('#status').hidden = true
  window.addEventListener('pagehide', () => visit.closeGuide())
}
start().catch(error => {
  const status=$('#status')
  status.hidden=false
  status.textContent='전시를 열 수 없습니다. '+error.message
  const link=document.createElement('a')
  link.href='./'
  link.textContent='전시 선택으로 돌아가기'
  status.append(link)
})
