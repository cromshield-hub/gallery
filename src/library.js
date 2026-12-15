// Photos exceed localStorage quotas. Save the whole snapshot in a single transaction.
async function records(mode,operation) {
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('river-gallery',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('projects')
    request.onerror=()=>reject(request.error)
    request.onsuccess=()=>resolve(request.result)
  })
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('projects',mode)
      const request=operation(tx.objectStore('projects'))
      tx.oncomplete=()=>resolve(request.result)
      tx.onabort=()=>reject(tx.error||Error('저장하지 못했습니다.'))
    })
  } finally { db.close() }
}

export const saveProject=(key,project)=>records('readwrite',store=>store.put(project,key))
export const loadProject=key=>records('readonly',store=>store.get(key))
export const removeProject=key=>records('readwrite',store=>store.delete(key))
export const projectKeys=()=>records('readonly',store=>store.getAllKeys())

export function draftKey(id) {return 'draft:'+id}
export async function draftFor(id,original) {
  const draft=await loadProject(draftKey(id))
  if(draft || id!=='chagall')return draft
  const raw=localStorage.getItem('river-gallery.draft.v1')
  if(!raw)return
  const old=JSON.parse(raw)
  old.collection=old.collection.map(art=>{
    const source=original.collection.find(item=>item.id===art.id)
    const result={...source,...art}
    if(source && art.widthCm==null){result.image=source.image;delete result.panel}
    result.story??=[...art.guide]
    return result
  })
  return old
}
