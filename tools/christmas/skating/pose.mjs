// World units are roughly 1/36 metre. +Y up, +Z towards the viewer.
// Project the blades onto a common ice plane vanishing at the village.
export const {sin,cos,PI}=Math, tau=2*PI
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a,b)=>add(a,b,-1)
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
export const unit=a=>{const length=Math.hypot(...a)||1;return a.map(x=>x/length)}
export const up=[0,1,0]
export const mix=(a,b,t)=>add(a,sub(b,a),t)
export function project([x,y,z]){
  const s=507/(507-z)
  return [598+x*s,238+(152-y)*s,z]
}
// Equal length two-bone chain with bend direction projected onto its swivel plane.
export function hinge(a,b,pole,len){
  const axis=unit(sub(b,a)),normal=unit(add(pole,axis,-dot(axis,pole)))
  return add(mix(a,b,.5),normal,Math.sqrt(Math.max(0,len*len-dot(sub(a,b),sub(a,b))*.25)))
}
function path(t){
  const f=t*tau/30
  const a=2*f+.17*sin(f)+.09*sin(4*f)+.32
  return [(72+7*cos(f))*cos(a)-6*sin(f),0,92*sin(a)+9*sin(f)]
}
export function carriers(t){
  return [1,2].map(load=>{
    const a=t*tau/12
    const theta=a+(load===1?1.98+.17*sin(2*a):1.12+.11*sin(3*a))
    const at=q=>[(load===1?69:76)*cos(q),0,(load===1?58:48)*sin(q)+7*cos(q*2)]
    const center=at(theta),ahead=unit(sub(at(theta+.005),at(theta-.005)))
    const phase=a*(load===1?7:8)+load+.22*sin(2*a)
    const b=pose(t,1,{center,ahead,phase})[0]
    b.load=load
    b.arms=[-1,1].map(sign=>{
      const root=add(b.shoulder,b.across,sign*6.5)
      const swing=sign*sin(phase-.45)
      const hand=load===1?add(add(add(root,b.across,sign*5.75),b.front,swing*2),up,-15.85)
        :add(add(add(root,b.across,-sign*4.9),b.front,8.2),up,-10.2+swing)
      const elbow=hinge(root,hand,add(b.across,b.front,-sign*.75).map(x=>x*sign),9.6)
      return {root,elbow,hand}
    })
    return b
  })
}
export function pose(t,solo=0,trip){
  const center=trip?.center??(solo?[0,0,0]:path(t)),ahead=trip?.ahead??(solo?unit([1,0,.35]):unit(sub(path(t+.01),path(t-.01))))
  const right=cross(up,ahead), phase=trip?.phase??t*tau*(solo?.5:16/30)
  const curve=trip?-5:solo?0:dot(sub(path(t+.6),add(center,sub(center,path(t-.6)))),right)
  const turn=Math.max(-.19,Math.min(.19,curve*.024))
  const glide=solo?.92:.69+.31*cos(phase/4+.6)
  const glance=solo?0:(.5-.5*cos(tau*t/10))**4
  const bodies=[-1,1].map(side=>{
    const woman=side===-1
    const p=phase+side*.29+(solo?0:.16*sin(phase/4))
    const weight=sin(p),compression=cos(2*p)
    const home=solo?center:add(add(center,right,side*(18.3+1.1*sin(phase/4))),ahead,side*2.7*sin(phase/2))
    const yaw=-side*(.1+.18*glance)+.055*weight
    const front=add(ahead,right,yaw)
    const lean=.16+.13*glide+.045*compression
    const spine=unit(add(add(up,front,lean),right,turn+.054*weight))
    const across=unit(cross(spine,front))
    const scale=woman?.965:1
    const hips=add(add(home,right,2.45*weight*glide),up,(29.6-1.1*compression*glide)*scale)
    const shoulder=add(hips,spine,18*scale)
    const head=add(shoulder,spine,7.65)
    const gaze=unit(add(front,right,-side*(.13+.55*glance)+turn*.9))
    const legs=[-1,1].map(sign=>{
      // A loaded skate glides flat. The unloaded foot extends diagonally,
      // lifts after the push and recovers under the centre of mass.
      const q=p+sign*PI/2
      const push=(.5+.5*cos(q+.79))**2*glide
      const recovery=Math.max(0,cos(q-.48))**2
      const hip=add(hips,right,sign*3.35)
      const base=add(add(home,right,sign*(3.45+8.4*push-1.5*recovery)),ahead,
        2.2-10.1*push+2.3*sin(q-.1))
      const ankle=add(base,up,3.25+recovery*(3.8+2.4*glide))
      const blade=unit(add(add(ahead,right,sign*(.085+.36*push)),up,-.25*recovery))
      const knee=hinge(hip,ankle,add(blade,right,sign*.07),15.75*scale)
      return {hip,knee,ankle,blade,base,recovery}
    })
    const inner=add(shoulder,across,-side*6.6)
    const outer=add(shoulder,across,side*6.6)
    const free=add(add(add(outer,across,side*(woman?4:7+3*glide)),up,-12+2*sin(p-.4)),
      ahead,-2+7*weight*side)
    return {woman,p,scale,hips,spine,front,across,head,gaze,legs,shoulder,inner,outer,free,home,turn,glide}
  })
  const clasp=add(add(mix(bodies[0].inner,bodies[1].inner,.5),up,-9+2.4*glance+.85*sin(phase)),ahead,3)
  for(const b of bodies){
    const hand=solo?add(add(b.inner,up,-14),ahead,7*sin(b.p)*solo):clasp
    b.arms=[[b.inner,hand],[b.outer,b.free]].map(([root,hand])=>({
      root,elbow:hinge(root,hand,add(up,b.front,1.15).map(x=>-x),9.6),hand
    }))
  }
  return solo?[bodies[solo<0?0:1]]:bodies
}
