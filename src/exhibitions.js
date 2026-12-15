import {planTour} from './gallery.js'
import {layoutHall} from './hall.js'
import {scenePlan} from './scene.js'

// No DOM, Unity or filesystem dependencies. Provide either an HTTP or disk reader.
export async function exhibitionProject(entry,read) {
  const exhibition=await read(entry.path)
  const [rooms,collection]=await Promise.all([read(exhibition.space),read(exhibition.collection)])
  return {exhibition,rooms,collection}
}

export function buildScene({exhibition,rooms,collection}) {
  const tour=planTour(exhibition,rooms,collection)
  return scenePlan(layoutHall(rooms,tour),tour,exhibition.title)
}

export function restoreVisit(visit,record) {
  if(!record) return -1
  for(const {art} of visit.tour) if(record.saved?.includes(art.id)) visit.saved.add(art.id)
  return visit.tour.findIndex(({art})=>art.id===record.work)
}
