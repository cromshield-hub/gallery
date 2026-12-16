import {wave,wrap,pulse,gust,walkers} from './living.js'
const seed=i=>wrap(Math.sin(i*317.9)*1493,1)
const gold='#ffbd62',white='#fffbe6',ink='#30272a'

// All coordinates are local to the corresponding reference plate. The view
// scales them to the decoded reproduction, independent of its print size.
function lights({candles,id},t,on,{glow,dot,line}){
  const night=id==='silent-night'
  const {age,variant}=gust(t)
  const draft=on.breeze?pulse(age,1.6,1.6):0
  let total=0
  candles.forEach(([x,y],i)=>{
    const p=[4,5,6,7][i%4]
    const flicker=wave(t*7,p,seed(i))*.3+wave(t*3,p,seed(i+2))*.45+wave(t,p,i*.23)*.25
    const delay=variant===2?y/256:variant===1?(710-x)/160:(x-410)/160
    const tilt=on.breeze?pulse(age,delay+.75,.75)*(variant===1?-1:1):0
    const power=on.candles?1+.36*flicker-.37*Math.abs(tilt):1
    total+=power
    const dx=4*tilt+1.2*flicker,h=(night?7:10)*power
    if(on.candles){
      glow(x+dx,y,24*power,gold,.32*power)
      line(x,y+3,x+dx,y+3-h,2.3,white,.87)
      dot(x+dx*.5,y+2-h*.4,1.7,2.8,white,.93)
    }
    if(on.needles)glow(x,y+11,48,gold,.09*power)
    if(on.baubles&&i%3===0)glow(x+5*wave(t,12,i*.15),y+14,4,white,.5*power)
  })
  const light=total/candles.length
  if(on.ceiling)glow(525,0,370,gold,(.075+.035*wave(t,24))*light)
  if(on.shadows)glow(792+draft*18+3*wave(t,20),247,251,'#110e18',.22/light+draft*.19)
  if(on.floor)glow(531,720,178,gold,(.09+wave(t,12)*.04)*light)
  if(on.breeze)glow([615,528,653][variant],variant===1?228:309,26,white,pulse(age,3.55,.4))
  return light
}
function particles({width:w,height:h},t,{dot}){
  for(let i=0;i<94;i++){
    const u=wrap(t/(i%2?40:45)+seed(i),1)
    const x=w*seed(i+95)+12*wave(u,1,i)
    const a=Math.sin(u*Math.PI)**2*(.35+.25*wave(5*u,1,i*.12))
    dot(x,(1-u)*h,.45+seed(i+300),.86,white,a)
  }
}
function night(scene,t,on,v){
  lights(scene,t,on,v)
  // Move each linked hand only once. The following folds lag the shoulders.
  if(on.family)for(const [i,[x,y]] of [[228,435],[320,465],[434,520],[520,503],[600,446],[750,326],[846,407],[896,389]].entries())
    v.warp(x,y,55,76,1.45*wave(t,6,i*.06),1.15*wave(t,6,i*.06+.22))
  if(on.fabric)for(const [x,y] of [[335,581],[543,603],[747,597],[888,480]])
    v.warp(x,y,70,93,2.2*wave(t-.42,6,x/1700),0)
  if(on.dust)particles(scene,t,v)
}

// Elbow/knee between a pinned root and a moving target, with a signed bend.
export function joint(x,y,u,v,a,b,sign){
  const d=Math.max(.001,Math.hypot(u-x,v-y))
  const r=Math.min(a,Math.max(-a,(a*a-b*b+d*d)/(2*d)))
  const h=sign*Math.sqrt(Math.max(0,a*a-r*r))
  return [x+(r*(u-x)-h*(v-y))/d,y+(r*(v-y)+h*(u-x))/d]
}
function magpie(scene,t,on,v){
  const {warp,dot,glow,line}=v
  if(on.breath)warp(193,295,9,7,-.48*wave(t,4),-.4*wave(t,4))
  if(on.head)warp(195,284,8,6,1.4*wave(t,35),-.7*wave(2*t,35))
  if(on.blink)line(195,283,197,283,.8,'#aba499',pulse(t%16,8,.19))
  if(on.tail)warp(205,313,7,7,1.2*wave(t,12),.6*wave(t,12))
  if(on.branch)for(const [x,y] of [[103,91],[517,101],[676,63],[816,110]])
    warp(x,y,88,105,1.95*wave(t,18,x/960),.6*wave(t,18))
  if(on.sun)glow(258,170,662,'#fff0c4',.084+.07*wave(t,80))
  if(on.crystal)for(let i=0;i<62;i++)
    glow(960*seed(i),434+215*seed(i+67),3.7,white,pulse(t%45,1+43*seed(i+123),.7))
  if(on.powder){
    const f=(t%126-51)/1.9
    if(f>0&&f<1)for(let i=0;i<18;i++)
      dot(812+f*45*seed(i),226+f*f*(88+seed(i+44)*22),1+seed(i)*2,2,white,Math.sin(Math.PI*f))
  }
  if(on.wings){
    const f=pulse(t%280,230,1.45)
    for(const side of [-1,1]){
      const dx=side*f*20,dy=-f*(13+wave(t*4,1)*7)
      const [x,y]=joint(195,293,195+dx,293+dy,12,17,side)
      line(195,293,x,y,5,'#242935',f)
      for(let i=0;i<7;i++)line(x,y,195+dx-side*i*.58,293+dy+i*1.34,1.72,i===4?'#d3d3cb':'#262932',f)
      for(let i=0;i<19;i++)dot(195+side*seed(i)*f*32,294-f*seed(i+20)*28,.7,.65,white,f*.75)
    }
  }
}
function kanbara(scene,t,on,v){
  const {warp,dot,glow,line,move}=v
  const calm=on.calm?pulse(t%210,147,8):0
  const wind=on.wind?wave(t,24)*(1-calm):0
  if(on.walk||on.prints||on.coat)walkers.forEach(({x,y,period,offset},i)=>{
    const p=wrap((t-offset)/period,1)
    const stride=wave(p,1),lift=1-Math.cos(4*Math.PI*p)
    const dx=(i===0?-1:1)*5*wave(t,90)
    const dy=-dx*.2
    if(on.prints)for(let k=0;k<6;k++){
      const age=wrap(p,.5)+.5*k
      dot(x+dx+(i===0?1:-1)*age*5,y+dy+1,2,.9,ink,.36*(1-age/3))
    }
    if(on.walk&&i<2)move(i===0?'walker0':'pair',dx,dy-lift*.46)
    const a=x+dx,b=y+dy
    if(on.walk)for(const side of [-1,1]){
      const end=a+side*stride*3, foot=b-2*Math.max(0,side*stride)
      const knee=joint(a,b-15,end,foot,8,8,i===0?1:-1)
      if(side===1){
        warp(a,b-8,6,9,knee[0]-a,knee[1]-(b-8))
        warp(a,b-3,5,6,end-a,foot-b)
      }else line(...knee,end,foot,1.4,ink,.35)
    }
    if(on.coat){
      warp(a-3,b-25,12,12,1.3*stride+wind*.8,0)
      warp(a-6,b-(i===0?67:49),13,10,wind*.55,wave(t,5)*.58)
    }
  })
  if(on.lamp)glow(354,254,25,gold,.7*pulse(t%63,26,9))
  if(on.calm)glow(290,117,211,white,.29*calm)
  if(on.flakes)for(let i=0;i<315;i++){
    const z=i%3,p=[80,45,40][z],u=wrap(seed(i)+t*(2+z)/p,1)
    const x=300+wave(u,1,i*.17)*7+(seed(i+317)-.5)*520+wind*42
    const y=75+u*306,r=.46+z*.45
    line(x,y,x+wind*r*1.7,y+r,r,white,(1-calm)*Math.sin(u*Math.PI)**.6*.83)
  }
  if(on.eaves)for(let i=0;i<36;i++){
    const u=wrap(t/20+seed(i),1)
    dot(304+i*2.4+u*wind*28,228+u*u*44,.86,.8,white,Math.sin(Math.PI*u)**4)
  }
}
function ice(scene,t,on,v){
  const {warp,line,dot,glow}=v
  // Keep the harness and runners attached to the original sleigh. Motion
  // tapers from the muzzle through the poll into the fixed collar.
  if(on.horse){
    const nod=.34*wave(t,12)+pulse(t%63,15.4,2.6)
    warp(462,386,15,21,-.71*nod,1.48*nod)
    warp(459,363,12,16,.71*nod,.46*nod)
    warp(461,382,3,2,0,.62*pulse(t%12,4.18,.2))
  }
  if(on.halt){
    const halt=pulse(t%280,152,4)
    warp(465,384,14,20,1.24*halt,-.83*halt)
  }
  if(on.breath){
    const breath=wave(t,4)
    warp(484,400,24,18,.18*breath,.63*breath)
    const air=t%4/4
    for(let i=0;i<7;i++)glow(459-air*(8+seed(i)*9),401-air*air*(3+i),2+5*air,white,.038*Math.sin(air*Math.PI)**2)
  }
  if(on.ears)warp(458,371,6,8,-.85*pulse(t%12,4,.61),.32*pulse(t%12,4,.61))
  if(on.tail){
    warp(511,425,8,15,1.62*wave(t,7),.19)
    warp(480,371,14,8,.48*wave(t-.5,7),.22*wave(t,7))
  }
  if(on.watch){
    // Glances and cloth only. The red-coated onlooker and the two figures
    // at the right bank stay rooted in the village composition.
    warp(323,382,9,11,.86*wave(t,24),.42*wave(t,24,.17))
    warp(730,383,9,12,-.83*pulse(t%45,12,4),.43*wave(t,24))
    warp(765,391,8,11,.63*wave(t,45),-.32*wave(t,24))
    warp(550,366,8,8,.49*wave(t,24),.44*wave(t,45))
  }
  if(on.tie){
    warp(191,436,24,22,0,1.7*wave(t,16))
    warp(184,460,11,9,2.2*wave(t*4,16),.9*wave(t*3,16))
  }

  if(on.coat)for(const [x,y] of [[320,436],[770,448],[110,367]])warp(x,y,20,18,2*wave(t,20,x/800),.4)
  if(on.boys){
    warp(877,431,18,16,2.6*wave(t,6),1.7*wave(t,6))
    warp(899,453,15,17,2*wave(t,6),1.5*wave(t,6))
    warp(931,435,14,21,-1.5*wave(t,6),0)
  }
  if(on.puck)dot(907-62*pulse(t%126,39,3),462,3,1.1,ink,.79)
  if(on.balance)warp(119,350,12,18,3*pulse(t%210,84,2),-2*pulse(t%210,84,2))
  // Two additional 3D stride cycles, sampled at different cadences and depths.
  // Short paths recede into the haze instead of spawning silhouettes on the ice.
  if(on.skaters)for(let i=0;i<9;i++){
    const period=[40,45,80][i%3],u=wrap(t/period+seed(i),1)
    const direction=i%2?1:-1
    const x=138+(direction>0?u:1-u)*643
    const y=275+4.15*i+6*wave(u,1,i*.23)
    const scale=(y-238)/166
    const opacity=(.43+.034*i)*Math.min(1,Math.sin(Math.PI*u)*4)
    const stride=wrap(u*Math.round(period/(1.7+.12*(i%5)))+seed(i+48),1)
    const tile=900+(i%3===0?0:60)+Math.floor(stride*60+1e-7)%60
    v.skater(tile,x,y,scale,direction,opacity)
  }
  if(on.birds)for(let i=0;i<13;i++){
    const x=(t%210-151)*54-i*12,y=95-22*wave(i,13)+12*wave(t,7)
    if(x< -8||x>scene.width+8)continue
    for(const side of [-1,1])line(x,y,x+side*4,y+2*wave(3*t,1,i*.23),.9,ink,.6)
  }
  if(on.ice)for(let i=0;i<46;i++){
    const x=seed(i)*950,y=320+160*seed(i+47)
    line(x,y,x+11,y-.4,1,white,.6*pulse(t%45,2+seed(i+200)*41,1.8))
  }
  if(on.cloud)glow(440+310*wave(t,80),70,334,white,.16)
}
function tomte(scene,t,on,{warp,glow,dot}){
  const magic=on.magic?pulse(t%120,62,3.5):0
  if(on.magic)for(let i=0;i<15;i++)glow(274+27*wave(t,6)+seed(i)*21,337+24*wave(t,7,i*.07),3,gold,magic)
  if(on.breath)warp(381,414,57,54,0,1.9*wave(t,5))
  if(on.eyes)for(const x of [286,308])warp(x,402,6,5,.93*wave(t,12),-1.2*magic)
  if(on.cap){
    warp(332,327,14,22,2*wave(t,20),0)
    warp(311,432,35,21,1.54*wave(t-.6,20),.6*wave(t,20))
  }
  if(on.mist)for(let i=0;i<8;i++){
    const u=wrap(t/6+i*.02,1)
    glow(297-u*54,421-u*28,4+u*18,white,.13*Math.sin(Math.PI*u)**2)
  }
  if(on.snow)for(let i=0;i<11;i++){
    const u=t%20,x=279+i*2.1, fall=Math.max(0,u-13)
    dot(x-fall*4,368-i*2-Math.max(0,9-u)*13+fall*fall*13,1.35,1.2,white,pulse(u,10,6))
  }
}
function santa(scene,t,on,{warp,line}){
  const wink=on.wink?pulse(t%180,149,.6):0
  if(on.smoke)for(let i=0;i<132;i++){
    const u=wrap(t/7+seed(i),1),x=66+Math.sin(u*16)*9+u*u*58+seed(i+133)*9,y=318-u*161
    line(x,y,x+3,y-2,.54,'#493a30',Math.sin(Math.PI*u)*.47)
  }
  if(on.breath)for(const y of [341,506])warp(205,y,95,58,-1.4*wave(t,5),-1.6*wave(t,5))
  if(on.eyes)warp(289,193,19,7,0,-1.6*wave(t,16))
  if(on.wink||on.eyes)for(const x of [251,294]){
    const blink=Math.max(x===294?wink:0,on.eyes?pulse(t%16,7,.21):0)
    line(x-7,206,x+6,206,4,'#c5a77e',blink)
    line(x-6,207,x+5,208,1.4,ink,blink)
  }
  if(on.beard){
    warp(295,222,24,13,0,-wink*2)
    warp(240,277,67,39,1.4*wave(t,6),-wink*3)
  }
  if(on.toys){
    warp(268,381,29,32,2.1*wave(t,12),.6)
    warp(287,583,18,37,3*wave(t,12),0)
  }
  if(on.ribbon)warp(211,609,32,38,2*wave(t,20),0)
}
function dinner(scene,t,on,v){
  const light=lights(scene,t,on,v)
  if(on.steam)for(let i=0;i<23;i++){
    const u=wrap(t/7+seed(i),1)
    v.glow(442+seed(i+24)*67+8*wave(u,1),343-72*u,6+u*16,white,Math.sin(u*Math.PI)**2*.12)
  }
  if(on.metal)for(const [x,y] of [[553,464],[612,454],[672,441],[724,436],[774,425],[842,426],[903,425]])
    v.glow(x+7*wave(t,12,x),y,7,white,.54*light)
  if(on.room)v.glow(523,194,454,gold,(.08+.04*wave(t,24))*light)
  for(const [i,[x,y]] of [[69,195],[204,248],[769,214],[891,244]].entries()){
    if(on.family)v.warp(x,y,36,40,0,1.22*wave(t,i%2?5:6))
    if(on.fabric)v.warp(x,y+42,28,25,.8*wave(t,7,i*.17),.7*wave(t,7))
  }
  if(on.glance)v.warp(810,206,13,6,-1.48*pulse(t%180,74.2,1.2),0)
}
function nativity(scene,t,on,v){
  if(on.cloud)v.warp(877,55,76,44,4*wave(t,80),0)
  if(on.dawn)v.glow(899,38,88,wave(t,45)>0?gold:'#ff6a44',.23*Math.abs(wave(t,45)))
  if(on.angel)v.glow(894,34,27,white,.13+.13*wave(t,20))
  if(on.cloth)for(const [x,y] of [[153,491],[635,417],[793,494]])v.glow(x,y,109,gold,.07+.05*wave(t,35,x/755))
  if(on.dust)particles(scene,t,v)
}

const scenes={'silent-night':night,magpie,ice,kanbara,tomte,santa,'christmas-eve':dinner,nativity}
export function animate(scene,time,on,view){
  scenes[scene.id](scene,time,on,view)
}
