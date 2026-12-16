const text = value => typeof value==='string' && value.trim().length>0
const lines = list => Array.isArray(list) && list.length>0 && list.every(text)
function narration(art) {
  const {guide,story,question,answer}=art
  return {guide,story,question,answer}
}
export const complete=a=>a && text(a.question) && lines(a.guide) && lines(a.story) && lines(a.answer)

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
