import {withDocents} from '../models/docent.js'
import {openPack} from '../logic/exhibitionPack.js'
export {buildScene} from '../logic/scene.js'
// No DOM, Unity or filesystem dependencies. Provide either an HTTP or disk reader.
export async function exhibitionProject(entry,read) {
  const exhibition=await read(entry.path)
  if(exhibition.format) {
    return openPack(exhibition)
  }
  const [space,collection]=await Promise.all([read(exhibition.space),read(exhibition.collection)])
  const rooms=Array.isArray(space)?space:space.rooms
  const gallery=Array.isArray(space)?exhibition:
    {...exhibition,layout:{...space.layout,...exhibition.layout}}
  const works=exhibition.docent?withDocents(collection,await read(exhibition.docent)):collection
  return {exhibition:gallery,rooms,collection:works}
}

export function restoreVisit(visit,record) {
  if(!record) return -1
  for(const {art} of visit.tour) if(record.saved?.includes(art.id)) visit.saved.add(art.id)
  return visit.tour.findIndex(({art})=>art.id===record.work)
}
