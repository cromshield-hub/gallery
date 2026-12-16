// Heading increases clockwise from -Z, independently of the rendering engine.
export const directions={
  KeyQ:[-1,1], KeyW:[0,1], KeyE:[1,1],
  KeyA:[-1,0], KeyS:[0,-1], KeyD:[1,0],
  KeyZ:[-1,-1], KeyC:[1,-1],
  ArrowUp:[0,1], ArrowDown:[0,-1], MouseForward:[0,1]
}

export function stride(keys,heading,stick={right:0,forward:0}){
  let {right,forward}=stick
  let running=false
  for(const code of keys){
    if(code==='ShiftLeft'||code==='ShiftRight'){running=true;continue}
    const direction=directions[code]
    if(!direction)continue
    right+=direction[0]
    forward+=direction[1]
  }
  const scale=(running?1.8:1)/Math.max(1,Math.hypot(right,forward))
  const c=Math.cos(heading),s=Math.sin(heading)
  return {x:(right*c+forward*s)*scale,z:(right*s-forward*c)*scale}
}

export function turn(dx,dy,zoom=1){
  const sensitivity=.0027/zoom
  return {yaw:-dx*sensitivity,pitch:-dy*sensitivity}
}
