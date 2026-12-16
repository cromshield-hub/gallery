import {complete} from '../models/docent.js'
// Portable content only. No scene objects, executable hooks, filesystem paths or remote images.
import {buildScene} from './scene.js'

export const format = 'river-gallery/1'
const text = value => typeof value==='string' && value.trim().length>0
const picture = /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)/

export function checkProject(project,portable=false) {
  const {exhibition,rooms,collection}=project
  if(!text(exhibition.title) || !Array.isArray(rooms) || !rooms.length ||
      rooms.some(r=>!text(r.name)||!/^#[a-f0-9]{6}$/i.test(r.paint))) {
    throw Error('전시명, 구역 이름과 벽 색상을 확인하세요.')
  }
  if (!Array.isArray(collection)) throw Error('작품 목록이 없습니다.')
  for (const a of collection) {
    if(!text(a.id)||!text(a.title)||!text(a.credit)||!complete(a)) {
      throw Error((a.title||'새 작품')+'의 제목, 작가 표시와 해설을 모두 입력하세요.')
    }
    if(portable && (!text(a.image)||!picture.test(a.image)||a.panel!=null))
      throw Error(a.title+'의 JPG 또는 PNG 파일을 확인하세요.')
  }
  return buildScene(project)
}

export function openPack(pack) {
  if(pack?.format!==format)throw Error('강 위의 미술관 전시 파일을 선택하세요.')
  const {exhibition,rooms,collection}=pack
  const project={exhibition,rooms,collection}
  checkProject(project,true)
  return project
}

export async function makePack(project,embed) {
  checkProject(project)
  const {exhibition,rooms,collection}=structuredClone(project)
  delete exhibition.space
  delete exhibition.collection
  delete exhibition.docent
  // Only installed works belong in a portable exhibition.
  const mounted=new Set(exhibition.tour.map(s=>s.work))
  const installed=collection.filter(a=>mounted.has(a.id))
  for (const art of installed) {
    if(!picture.test(art.image)||art.panel!=null) art.image=await embed(art)
    delete art.imageUrl
    delete art.detail
    delete art.detailUrl
    delete art.panel
    delete art.motion
  }
  const pack={format,exhibition,rooms,collection:installed}
  openPack(pack)
  return pack
}
