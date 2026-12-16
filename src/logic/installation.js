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
  // In portrait the label used to disappear beyond the right edge. Keep the
  // centre ray inside the painting, including the small matted study.
  const shift = aspect < .9 ? Math.min(.275,display.w*.23) : 0
  const labelEdge = outerW/2 + .36 + .39/2 - shift
  const distance = Math.max(1.4, outerW/(1.54*half*aspect), outerH/(1.32*half),
    labelEdge/(.91*half*aspect))
  // Keep the frame above the controls and in front of the next fixture.
  const d = Math.min(distance, 4.65)
  return {x:x+facing*shift,z:z+facing*d, yaw:facing===1 ? 0 : Math.PI,
    pitch:Math.atan2(center-hall.eyeHeight,d) - (aspect<.9 ? .08 : .045)}
}
