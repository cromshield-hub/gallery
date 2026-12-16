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

export function dimensions(art){
  return (art.displayOnly?'전시 크기 ':art.sizeScope?art.sizeScope+' ':'')+art.widthCm+' × '+art.heightCm+' cm'
}
