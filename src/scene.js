import {planTour} from './gallery.js'
import {layoutHall} from './hall.js'

// Serializable interchange format for Unity Web and Editor play mode.
export function scenePlan(hall,tour,title) {
  const {width,depth,eyeHeight,clearance,bays,blocks,mounts} = hall
  return {
    title,width,depth,eyeHeight,clearance,blocks,
    bays:bays.map(({room,z,number,offset}) => ({name:room.name,paint:room.paint,z,number,offset})),
    works:mounts.map(({x,z,facing,display},i) => {
      const {title,image,id} = tour[i].art
      // Pixel data travels via the texture bridge, never in a Unity message.
      return {id,title,image:image.startsWith('data:')?'':image,x,z,facing,...display}
    })
  }
}

export function buildScene({exhibition,rooms,collection}) {
  const tour=planTour(exhibition,rooms,collection)
  return scenePlan(layoutHall(rooms,tour,exhibition.layout),tour,exhibition.title)
}
