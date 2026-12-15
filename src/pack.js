// Portable content only. No scene objects, executable hooks, filesystem paths or remote images.
import {buildScene} from './scene.js'

export const format = 'river-gallery/1'
const text = value => typeof value==='string' && value.trim().length>0
const lines = list => Array.isArray(list) && list.length>0 && list.every(text)
const picture = /^data:image\/(?:png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)/

function narration(art) {
  const {guide,story,question,answer}=art
  return {guide,story,question,answer}
}
const complete=a=>a && text(a.question) && lines(a.guide) && lines(a.story) && lines(a.answer)

export function exportDocents(collection) {
  return Object.fromEntries(collection.map(a=>[a.id,narration(a)]))
}

// Validate the entire update first. Partial changes are allowed in the studio.
export function withDocents(collection,scripts,partial=false) {
  const ids=new Set(collection.map(a=>a.id))
  if(!scripts || !Object.keys(scripts).length)throw Error('원고가 비어 있습니다.')
  for(const [id,script] of Object.entries(scripts)) {
    if(!ids.has(id))throw Error('이 전시에 없는 작품입니다 — '+id)
    if(!complete(script))throw Error('해설과 문답을 확인하세요 — '+id)
  }
  return collection.map(a=>{
    if(Object.hasOwn(scripts,a.id))return {...a,...narration(scripts[a.id])}
    if(!partial)throw Error('도슨트 원고가 없습니다 — '+a.title)
    return a
  })
}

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
    delete art.panel
    delete art.motion
  }
  const pack={format,exhibition,rooms,collection:installed}
  openPack(pack)
  return pack
}

// A change of image invalidates the old attribution, size source and commentary.
export function newArtwork(id,title,image) {
  return {id,title,image,credit:'',alt:'',widthCm:null,heightCm:null,matCm:0,
    guide:[],story:[],question:'',answer:[]}
}

export function addRoom(project,id) {
  const room={id,name:'구역 '+(project.rooms.length+1),paint:'#e7dfd6',size:6.8}
  project.rooms.push(room)
  return room
}

export function addArtwork(project,art) {
  const {exhibition:{tour},rooms,collection}=project
  const walls=['front','right','back']
  let target
  for(const room of rooms) {
    const wall=walls.find(w=>!tour.some(s=>s.room===room.id && s.wall===w))
    if(wall){target={room:room.id,wall};break}
  }
  if(!target)target={room:addRoom(project,'room-'+art.id).id,wall:'front'}
  collection.push(art)
  tour.push({...target,work:art.id})
}
