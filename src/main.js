import {bindUI} from './views/visit.js'
import {picture,copy} from './views/picture.js'
import { Visit } from './viewmodels/visit.js'
import { planTour } from './logic/tour.js'
import { KoreanVoice } from './infrastructure/koreanVoice.js'
import { exhibitionProject } from './infrastructure/exhibitionRepository.js'
import { entrance, linkTo } from './views/entrance.js'
import { draftFor, loadProject } from './infrastructure/browserLibrary.js'
import { createViewer } from './controllers/navigation.js'

const $ = selector => document.querySelector(selector)
async function read(path) {
  const response = await fetch(path,{cache:'no-cache'})
  if (!response.ok) throw new Error('파일을 열 수 없습니다 — ' + path)
  return response.json()
}

async function start() {
  const query = new URLSearchParams(location.search)
  const preview = query.has('preview')
  const entries=await read('data/galleries/index.json')
  const featured=entries.find(entry=>entry.id==='christmas'&&!entry.pending)
  const id=query.get('gallery') || (preview || query.has('edit') ? 'chagall' : query.has('exhibitions') ? '' : featured?.id)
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
    const {showStudio}=await import('./views/studio.js')
    return showStudio({id,original,project,pictures,picture,picturesFor})
  }
  $('#change').onclick=()=>location.assign('?exhibitions')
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
  link.href='?exhibitions'
  link.textContent='전시 선택으로 돌아가기'
  status.append(link)
})
