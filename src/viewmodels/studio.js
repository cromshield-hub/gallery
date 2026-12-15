// The studio modifies a draft. Tour order and physical positions are independent.
export function reorder(tour,from,to) {
  const [stop]=tour.splice(from,1)
  tour.splice(to,0,stop)
}

export function hang(tour,index,room,wall) {
  const current=tour[index]
  const displaced=tour.find(item=>item.room===room && item.wall===wall)
  if(displaced)Object.assign(displaced,{room:current.room,wall:current.wall})
  Object.assign(current,{room,wall})
}

export function removeUnused(draft) {
  const active=new Set(draft.exhibition.tour.map(s=>s.work))
  draft.collection=draft.collection.filter(a=>active.has(a.id))
  return active
}
