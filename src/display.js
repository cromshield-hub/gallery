// Metres in the hall, centimetres in the catalogue. Image size excludes the frame.
export function installation(art) {
  const w = art.widthCm / 100, h = art.heightCm / 100
  const mat = (art.matCm ?? 0) / 100
  const rim = mat + .052
  return {w,h,mat,outerW:w+2*rim,outerH:h+2*rim,center:Math.max(1.5,.4+h/2+rim)}
}

export function viewpoint(hall, index, aspect, fov) {
  const {x,z,facing,display} = hall.mounts[index]
  const {outerW,outerH,center} = display
  const half = Math.tan(fov*Math.PI/360)
  const distance = Math.max(1.4, outerW/(1.54*half*aspect), outerH/(1.32*half))
  // Keep the frame above the controls and in front of the next fixture.
  const d = Math.min(distance, 4.65)
  return {x,z:z+facing*d, yaw:facing===1 ? 0 : Math.PI,
    pitch:Math.atan2(center-1.58,d) - (aspect<.9 ? .08 : .045)}
}
