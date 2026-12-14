// Serializable interchange format for Unity Web and Editor play mode.
export function scenePlan(hall,tour,title) {
  const {width,depth,bays,blocks,mounts} = hall
  return {
    title,width,depth,blocks,
    bays:bays.map(({room,z,number,offset}) => ({name:room.name,paint:room.paint,z,number,offset})),
    works:mounts.map(({x,z,facing,display},i) => {
      const {title,image,id} = tour[i].art
      return {id,title,image,x,z,facing,...display}
    })
  }
}
