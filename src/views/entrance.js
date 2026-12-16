import {openPack} from '../logic/exhibitionPack.js'
import {saveProject,projectKeys,removeProject,draftKey} from '../infrastructure/browserLibrary.js'

export function linkTo(id,mode='') {
  const query=new URLSearchParams()
  if(id!=='chagall'||!mode)query.set('gallery',id)
  return '?'+[query.toString(),mode].filter(Boolean).join('&')
}

export async function entrance(entries,read,picture) {
  const main=document.querySelector('#entrance')
  const list=main.querySelector('.shelves')
  const message=main.querySelector('[role=status]')
  const button=(label,action)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=action
    return b
  }
  function show({id,artist,title,edition,accent},local=false){
    const item=document.createElement('article')
    item.style.setProperty('--accent',accent||'#54412f')
    const small=document.createElement('small'),heading=document.createElement('h2')
    small.textContent=[artist,edition].filter(Boolean).join('  ·  ')
    heading.textContent=title
    const actions=document.createElement('div')
    const go=mode=>()=>location.assign(linkTo(id,mode))
    if(!local&&id==='christmas')actions.append(button('크리스마스이브 3D',()=>location.assign('./eve.html')))
    actions.append(button('입장하기',go('')),button('편집실',go('edit')))
    if(local) actions.append(button('목록에서 삭제',async()=>{
      if(!confirm('이 기기의 전시와 편집 초안을 삭제할까요? 다운로드한 파일은 유지됩니다.'))return
      await removeProject(id)
      await removeProject(draftKey(id))
      item.remove()
    }))
    item.append(small,heading,actions)
    list.append(item)
    return item
  }
  for(const entry of entries) {
    const item=show(entry)
    if(entry.pending){
      item.querySelector('small').textContent=entry.artist+' · 도판 준비 중'
      item.querySelector('div').remove()
      continue
    }
    // Only the cover is requested. Keep the other exhibitions accessible offline.
    if(entry.path.endsWith('.gallery.json'))continue
    read(entry.path).then(async gallery=>{
      const works=gallery.format?gallery.collection:await read(gallery.collection)
      const cover=works.find(a=>a.id===entry.cover)??works[0]
      const img=new Image()
      img.alt=''
      img.onload=()=>item.prepend(img)
      img.onerror=()=>{
        item.querySelector('small').textContent=entry.artist+' · 표지 이미지 없음'
      }
      img.src=cover.image
    }).catch(()=>{})
  }
  document.querySelector('#status').hidden=true
  main.hidden=false
  try {
    for(const id of await projectKeys()) if(id.startsWith('local:'))
      show({id,title:id.split(':').slice(2).join(':'),edition:'이 기기의 전시'},true)
  }catch{message.textContent='브라우저 저장소가 꺼져 있습니다. 기본 전시는 관람할 수 있어요.'}
  const picker=main.querySelector('input')
  main.querySelector('#import').onclick=()=>picker.click()
  picker.onchange=async()=>{
    const file=picker.files[0]
    if(!file)return
    try {
      message.textContent='전시와 그림을 확인하고 있습니다.'
      const project=openPack(JSON.parse(await file.text()))
      for(const art of project.collection)await picture(art)
      const id='local:'+crypto.randomUUID()+':'+project.exhibition.title
      await saveProject(id,project)
      show({id,title:project.exhibition.title,edition:'이 기기의 전시'},true).scrollIntoView({block:'nearest'})
      message.textContent='목록에 추가했습니다. 이 기기에서만 열립니다.'
    }catch(e){message.textContent='전시를 가져오지 못했습니다. '+e.message}
    finally{picker.value=''}
  }
}
