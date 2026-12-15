import {openPack,withDocents} from './pack.js'
export {buildScene} from './scene.js'
// No DOM, Unity or filesystem dependencies. Provide either an HTTP or disk reader.
export async function exhibitionProject(entry,read) {
  const exhibition=await read(entry.path)
  if(exhibition.format) {
    return openPack(exhibition)
  }
  const [rooms,collection]=await Promise.all([read(exhibition.space),read(exhibition.collection)])
  const works=exhibition.docent?withDocents(collection,await read(exhibition.docent)):collection
  return {exhibition,rooms,collection:works}
}

export function restoreVisit(visit,record) {
  if(!record) return -1
  for(const {art} of visit.tour) if(record.saved?.includes(art.id)) visit.saved.add(art.id)
  return visit.tour.findIndex(({art})=>art.id===record.work)
}
