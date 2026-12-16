import {add,sub,unit,mix,up,cross,tau,sin,cos,hinge} from './pose.mjs'
import {solids} from './costume.mjs'

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const windowAt=(t,a,b)=>smooth((t-a)/.64)*smooth((b-t)/.64)
// Two unequal circuits. Keep path distance as the gait clock, so slowing
// into a bend lengthens the step instead of sliding the loaded paw.
function route(u){
  const a=u*tau/8+.19
  return [37+41*cos(a)+4*sin(a*1.5),0,28*sin(a)+5*cos(a*.5)]
}
function station(u){
  const f=unit(sub(route(u+.001),route(u-.001)))
  return {p:route(u),f,r:cross(up,f)}
}
export function dogPose(time){
  const t=(time+1.48)%15
  const u=9*smooth(t/5.8)+7*smooth((t-8.4)/4.65)
  const stride=u*tau
  const speed=clamp(6*t/5.8*(1-t/5.8))+clamp(6*(t-8.4)/4.65*(1-(t-8.4)/4.65))
  const sniff=windowAt(t,5.25,8.05)+.65*windowAt(t,12.6,14.3)
  const look=windowAt(t,7.25,8.96)+windowAt(t,13.64,15)
  const {p,f,r}=station(u)
  const forward=unit(sub(route(u+.24),route(u-.24)))
  const reach=1.45*cos(stride)*speed
  const arch=sin(stride-.8)*speed
  const bend=.82*speed
  const point=(along,h,lateral=0)=>add(add(add(p,forward,along),up,h),r,lateral)
  const hip=point(-8.35-reach,12.7+1.45*arch,.34*bend)
  const chest=point(8.1+reach,12.65-1.48*arch-1.7*sniff,.82*bend)
  const waist=point(-2.3,13.6-reach*.74,bend)
  const heading=unit(add(f,r,.72*look-.14+.24*sniff*sin(tau*t)))
  const noseBob=.44*sin(7*tau*t/15)+.32*sin(37*tau*t/15)
  const head=add(add(chest,heading,5.3+2.3*sniff),up,4.55-10.55*sniff+2.75*look+noseBob)
  const snout=unit(add(heading,up,-.27-.29*sniff+.28*look))
  const legs=[]
  for(const fore of [false,true])for(const side of [-1,1]){
    // Opposite legs share a diagonal at a trot. Lower-leg joints fold
    // towards the elbow in front and towards the hock behind.
    const phase=(fore?0:.5)+(side<0?.5:0)
    const cycle=Math.floor(u+phase+.22),local=u+phase-cycle
    const stance=cycle-phase
    const step=smooth((local-.22)/.56),height=sin(Math.PI*clamp((local-.22)/.56))**2
    const contact=station(stance+step+(fore?.28:-.28))
    const planted=add(contact.p,contact.r,side*1.92)
    const resting=point(fore?9.2:-9.4,0,side*2.17)
    const base=mix(resting,planted,smooth(speed*1.6))
    const paw=add(base,up,.66+height*speed*(fore?3.65:3.1))
    const root=add(fore?chest:hip,r,side*2.44)
    const target=add(add(paw,f,-(fore?.9:1.83)-height*1.3*speed),up,2.84)
    const wrist=add(root,unit(sub(target,root)),Math.min(13.4,Math.hypot(...sub(target,root))))
    const knee=hinge(root,wrist,add(f,up,.1).map(x=>x*(fore?-1:1)),6.72)
    legs.push({fore,side,base,paw,root,knee,wrist,recovery:height*speed})
  }
  const tail=[add(add(hip,forward,-2.7),up,1.32)]
  for(let j=1;j<=7;j++){
    const lag=j*.36
    const wave=sin(tau*t*23/15-lag)
    const dir=unit(add(add(forward.map(x=>-x),up,.42+cos(stride-lag)*speed*.51+j*.075),r,wave*(.31+.67*look)))
    tail.push(add(tail.at(-1),dir,1.38))
  }
  return {home:p,legs,chest,waist,hip,head,snout,heading,forward,tail,arch,speed,look,t}
}

export function hound(body,triangle){
  const {legs,chest,waist,hip,head,snout,heading,forward,tail,arch,speed,look,t}=body
  const {bone,bead,line,loft}=solids(triangle,forward)
  const flank=cross(up,forward),side=cross(up,heading)
  for(const {fore,root,knee,wrist,paw} of legs){
    bone(root,knee,[[-.33,0],[0,fore?2.23:2.61],[.53,fore?1.75:2.32],[1,1.2,1.2,'slate'],[1.17,0]],'slate')
    bone(knee,wrist,[[-.13,0],[0,1.2],[.5,.95],[1,.82,.82,'cream'],[1.12,0]],'linen')
    bone(wrist,paw,[[-.18,0],[0,.82],[.8,.71],[1,.88],[1.12,0]],'cream')
    bead(add(paw,forward,.57),.94,'cream',.72,1.5)
  }
  loft(forward,up,[[add(hip,forward,-4),0],[add(hip,forward,-2.5),2.97,2.82],[hip,3.74,4.18],
    [waist,2.93,3.34],[mix(waist,chest,.66),3.77,4.61],[chest,3.91,5.08],
    [add(chest,forward,2.6),3,4.17,'cream'],[add(chest,forward,4),0,0,'cream']],'slate')
  for(const sign of [-1,1]){
    const spot=add(mix(chest,waist,.36),flank,sign*3.18)
    bead(add(spot,up,-1.64),.76,'cream',2.11,3.52)
    bead(add(mix(hip,waist,.36),flank,sign*3.04),.82,'boot',2.35,3.64)
  }
  bone(chest,head,[[-.2,0],[0,3.6],[.52,2.84],[.67,2.78,2.78,'cream'],
    [.71,2.85,2.85,'rust'],[.78,2.74,2.74,'umber'],[1,2.1]],'slate')
  const face=(x,y,z)=>add(add(add(head,side,x),up,y),snout,z)
  bead(head,3.05,'slate',3.26,3.66,heading)
  bone(face(0,.17,1),face(0,-.67,6),[[0,2.32],[.52,1.6],[.94,1.22],[1,0]],'cream')
  bead(face(0,-.13,5.65),1,'umber',.81,.82,heading)
  line(face(0,2.77,1.64),face(0,1.06,3.09),.46,'cream')
  for(const s of [-1,1]){
    const ear=face(s*2.51,1.32,-.87)
    const tip=face(s*(3.7+.32*arch),-3.1+1.6*speed+arch+.49*look,-2.25-3.1*speed)
    bone(ear,tip,[[-.13,0],[0,1.19],[.5,1.68],[.83,1.47],[1,0]],'boot')
    bead(face(s*1.87,.85,2.62),.64,'umber')
    bead(face(s*1.93,1.06,3.13),.24,'cream')
    line(face(s*1.37,-1.39,2.94),face(s*.84,-1.03,5.34),.17,'umber')
  }
  if(speed>.1)bead(face(0,-1.54,4.31),.62,'rose',.86*speed,.74)
  for(let i=1;i<tail.length;i++)
    line(tail[i-1],tail[i],1.46-i*.16,i<6?'slate':'cream')
}
