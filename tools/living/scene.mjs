import plan from '../data/animations/violin.json' with {type:'json'}
import {settings} from './effects.mjs'
import {notes,periods,cycle,runs,gust,chimes} from './score.mjs'

const tau = Math.PI*2, {sin,cos} = Math
const smooth = x => x*x*(3-2*x)
const rect=plan.crop
const shapes=Object.fromEntries(plan.shapes.map(shape=>[shape.id,shape]))

// Generate a clean plate only along occluded edges, once, at source resolution.
// The pixels of the picture itself are never written back to disk.
function layers(img, surface, rig=shapes) {
  const base = surface(plan.sourceWidth,plan.sourceHeight), baseCtx = base.getContext('2d',{willReadFrequently:true})
  baseCtx.drawImage(img,0,0)
  const cache = {}
  function take(name, remove=true) {
    const {bounds:box,path:outline}=rig[name]
    const [x,y,w,h] = box, width=w*2, height=h*2
    const texture=surface(width,height), c=texture.getContext('2d',{willReadFrequently:true})
    const path=new Path2D(outline)
    c.setTransform(2,0,0,2,-2*x,-2*y)
    let pixels
    if (remove) {
      c.fill(path)
      pixels=baseCtx.getImageData(2*x,2*y,width,height)
      c.save()
      c.lineWidth=2.6
      c.stroke(path)
      c.restore()
      const mask = c.getImageData(0,0,width,height).data
      const colors = new Uint32Array(pixels.data.buffer)
      const queue = new Int32Array(colors.length)
      let end=0
      for(let i=width;i<colors.length-width;i++) {
        const k=4*i+3
        if (!mask[k]) continue
        mask[k]=1
        if (!(mask[k-4] && mask[k+4] && mask[k-width*4] && mask[k+width*4])) {
          mask[k]=2; queue[end++]=i
        }
      }
      // Propagate neighbouring paint into the slivers exposed by a moving joint.
      for(let j=0;j<end;j++) {
        const i=queue[j]
        let red=0,green=0,blue=0,n=0
        for(let d=0;d<4;d++) {
          const k=i+(d===0?-1:d===1?1:d===2?-width:width)
          if(mask[4*k+3]){
            if(mask[4*k+3]===1){mask[4*k+3]=2;queue[end++]=k}
          } else {
            const rgb=colors[k]
            red+=rgb&255; green+=rgb>>8&255; blue+=rgb>>16&255; n++
          }
        }
        if(n) colors[i]=0xff000000|Math.round(red/n)|Math.round(green/n)<<8|Math.round(blue/n)<<16
        mask[4*i+3]=0
      }
      c.clearRect(x,y,w,h)
    }
    c.clip(path)
    c.drawImage(base,0,0,720,879)
    if(remove) baseCtx.putImageData(pixels,2*x,2*y)
    cache[name]=ctx=>ctx.drawImage(texture,x,y,w,h)
  }
  // Borrow adjacent brushwork for the larger revealed areas, behind the arm and hat.
  function paintBehind(outline,dx,dy) {
    baseCtx.save()
    baseCtx.scale(2,2)
    baseCtx.clip(new Path2D(outline))
    baseCtx.drawImage(img,dx,dy,720,879)
    baseCtx.restore()
  }
  if(rig!==shapes){
    for(const name of Object.keys(rig))take(name)
    cache.back=ctx=>ctx.drawImage(base,0,0,720,879)
    return cache
  }
  take('angel')
  take('tree')
  take('child2')
  take('child1')
  take('child0')
  take('legs')
  take('bird')
  paintBehind('M568 754 L582 750 585 767 569 769Z',20,6)
  take('plume')
  take('cabin')
  paintBehind('M127 526 L147 516 166 521 169 537 136 541Z',62,-5)
  take('lodge')
  take('bow')
  take('forearm')
  paintBehind('M229 289 Q250 297 274 282 L284 330 283 354 232 353Z',-14,-207)
  paintBehind('M315 350 L361 300 383 309 405 332 343 361Z',-1,-58)
  paintBehind('M231 286 Q259 298 277 282 L288 346 233 344Z',-8,-218)
  take('sleeve',false)
  paintBehind('M216 262 Q244 281 257 310 L272 343 266 376 205 377Z',37,9)
  paintBehind('M259 337 L278 322 339 311 361 295 393 290 400 339 333 359 265 373Z',-8,-64)
  paintBehind('M258 286 Q281 302 332 305 L379 276 394 302 Q363 328 270 347Z',-2,-215)
  paintBehind('M262 283 Q269 297 287 294 L305 328 269 334Z',-1,-221)
  take('face',false)
  take('actor')
  paintBehind('M224 264 L241 266 271 316 267 371 212 364Z',37,9)
  paintBehind('M419 97 L431 95 434 139 402 141Z',-46,0)
  paintBehind('M488 306 Q517 280 536 326 L541 382 Q512 381 477 348Z',44,-67)
  take('tower')
  cache.back = ctx=>ctx.drawImage(base,0,0,720,879)
  return cache
}

export function bowPosition(time) {
  const t=time%periods.violin
  const i=notes.findLastIndex(n=>n.time<=t)
  const {duration,time:start}=notes[i]
  const f=Math.min(1,(t-start)/duration)
  const displacement=(i%2?-1:1)*(2*(.62*f+.38*smooth(f))-1)
  return {travel:displacement*31, tilt:.018*sin(t*tau/6)+.013*displacement}
}

function musician(c,art,t,on) {
  const {travel,tilt}=on.bow?bowPosition(t):{travel:0,tilt:0}
  const sway=t*tau/periods.sway
  c.save()
  c.translate(345,569)
  if(on.sway)c.rotate(.024*sin(sway)+.006*sin(2*sway-.3))
  c.translate(-345,-569+(on.sway?1.7*sin(2*sway):0))
  art.actor(c)
  c.save()
  c.translate(357,215)
  if(on.sway)c.rotate(.027*sin(t*tau/periods.nod))
  c.translate(-357,-215)
  art.face(c)
  c.restore()

  // Two rigid segments. Keep the grip on the bow and the shoulder on the coat.
  const sx=265, sy=253, ex=253, ey=337, gx=369, gy=303
  const u=Math.hypot(ex-sx,ey-sy), v=Math.hypot(gx-ex,gy-ey)
  const dx=gx+.837*travel-419, dy=gy-.547*travel-270
  const x=419+dx*cos(tilt)-dy*sin(tilt), y=270+dx*sin(tilt)+dy*cos(tilt)
  const d=Math.hypot(x-sx,y-sy)
  const a=Math.atan2(y-sy,x-sx)+Math.acos((u*u+d*d-v*v)/(2*u*d))
  const elbowX=sx+u*cos(a), elbowY=sy+u*sin(a)
  c.save()
  c.translate(sx,sy)
  c.rotate(a-Math.atan2(ey-sy,ex-sx))
  c.translate(-sx,-sy)
  art.sleeve(c)
  c.restore()
  c.save()
  c.translate(elbowX,elbowY)
  c.rotate(Math.atan2(y-elbowY,x-elbowX)-Math.atan2(gy-ey,gx-ex))
  c.translate(-ex,-ey)
  art.forearm(c)
  c.restore()
  c.translate(419,270)
  c.rotate(tilt)
  c.translate(.837*travel-419,-.547*travel-270)
  art.bow(c)
  c.restore()
}

export function dogPose(time) {
  const t=time%periods.dog
  let from=runs.at(-1)[3], last=-4, dir=1
  for(const [start,count,step,to,jump] of runs){
    if(t < start) {
      if(t>start-.42) dir=Math.sign(to-from)
      break
    }
    dir=Math.sign(to-from)
    const elapsed=(t-start)/step
    if(elapsed<count) {
      const stride=elapsed%1
      return {x:from+(to-from)*elapsed/count, dir, phase:tau*stride, moving:true,
        lift:jump*sin(Math.PI*stride)**2, sniff:0}
    }
    last=start+count*step
    from=to
  }
  const rest=t-last
  return {x:from,dir,phase:0,moving:false,lift:0,sniff:rest<2.4?sin(Math.PI*rest/2.4)**2:0}
}

function hound(c,t) {
  const {x,dir,phase,moving,lift,sniff}=dogPose(t)
  const wag=t*tau/periods.dog*53
  function patch(path,fill,edge='#352634',width=1.1) {
    const p=new Path2D(path)
    c.fillStyle=fill; c.fill(p)
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
  }
  c.save()
  c.translate(x,792+(x-410)*.055)
  c.fillStyle='#39294447'
  c.beginPath();c.ellipse(0,0,24-lift*.43,3.2,0,0,tau);c.fill()
  c.scale(dir,1)
  c.translate(0,-lift)
  c.rotate(moving?-.105*sin(phase):0)
  c.globalAlpha=.94
  function leg(front,near){
    const swing=moving?sin(phase+(front?0:2.4)+(near?0:1.25)):0
    c.save()
    c.translate((front?10:-11)+(near?2:-2),-14)
    c.rotate(.91*swing+(near?.14:-.14))
    patch('M-3 -1 Q-4 4 -1 7 L-2 13 Q-1 16 5 14 L4 12 1 11 3 5 3 -2Z',near?'#ddaf6a':'#64443e')
    c.restore()
  }
  leg(true,false);leg(false,false)
  c.save();c.translate(-14,-16);c.rotate(.41*sin(wag)-.15)
  patch('M2 -3 Q-8 -4 -10 -15 Q-17 -8 -9 -2 Q-6 2 1 2Z','#a94e20')
  patch('M-10 -14 Q-15 -10 -11 -6 L-8 -8Z','#fff1cc',null);c.restore()
  patch('M-16 -11 Q-22 -22 -11 -23 Q0 -21 10 -23 L15 -29 Q24 -27 18 -14 C15 -6 4 -10 -4 -12 L-11 -8Z','#b35729')
  patch('M-14 -22 Q1 -22 10 -23 Q4 -16 -1 -15 L-10 -16Z','#532e33',null)
  patch('M-16 -17 L-10 -22 -2 -20 -8 -19 0 -18 -13 -18 -10 -14Z','#885132',null)
  patch('M11 -22 L8 -17 0 -15 4 -13 -3 -15Z','#db9957',null)
  leg(false,true);leg(true,true)
  patch('M14 -26 L20 -21 15 -11 11 -17Z','#f5e3b9',null)
  c.translate(14,-22)
  c.rotate(.76*sniff+(moving?.10*sin(phase):-.18+.07*sin(2*wag)))
  patch('M-4 0 Q-7 -11 3 -12 L10 -9 10 -5 17 -4 Q18 2 8 3 L2 5Z','#d68a42')
  patch('M8 -5 L17 -4 Q17 1 10 2Z','#ffe7b4',null)
  patch('M14 -5 L18 -5 17 -2 14 -2Z','#292030')
  patch('M5 -8 L8 -7 6 -5Z','#151320',null)
  c.save();c.translate(-2,-10);c.rotate(moving?.42*sin(phase)+.65:.12*sin(wag))
  patch('M0 0 Q-7 1 -7 11 Q-3 15 1 8 L4 0Z','#432937');c.restore()
  patch('M-6 -2 L6 4 4 7 -7 1 -17 4 -14 1 -19 -1Z','#b42423','#532630',.7)
  c.restore()
}

function halo(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'rgba(251,168,58,0)')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}

// Rotation around a fixed point keeps the bases of the buildings on the ground.
function pivot(c,x,y,angle,dx=0,dy=0) {
  c.translate(x+dx,y+dy)
  c.rotate(angle)
  c.translate(-x,-y)
}

const ease = x => smooth(Math.max(0,Math.min(1,x)))
const pulse = (t,center,width) => Math.exp(-(((t-center)/width)**2))

export function villagePose(t) {
  const [a,b]=periods.houses
  // A downbeat, a small recoil, then several bars of stillness.
  const accent=x=>ease(x/.35)*(pulse(x,.52,.32)-.36*pulse(x,1.12,.42))
  const bell=t%periods.bell
  const tower=chimes.reduce((v,[at],i)=>{
    const dt=bell-at
    return dt<0 || dt>3?v:v+(i===1?-.58:1)*sin(7*dt)*Math.exp(-1.9*dt)*(1-ease(dt-2))
  },0)
  const visitor=t%periods.visitor
  return {
    angles:[.015*accent((t+1)%a),-.012*accent((t+b-5)%b),.012*tower],
    light:ease((visitor-1)/2)*(1-ease((visitor-17)/3)),
    open:ease((visitor-3)/1.4)*(1-ease((visitor-15)/1.6)),
    peek:ease((visitor-4.3)/1.6)*(1-ease((visitor-13)/1.8)),
    children:periods.children.map((period,i)=>{
      const p=t*tau/period+i*2.1
      return {x:[4,3.4,3][i]*sin(p), y:1.5*cos(2*p+i), tilt:.105*sin(p-.55)+.035*cos(2*p)}
    })
  }
}

function littleListeners(c,art,poses){
  c.save()
  pivot(c,134,653,poses[2].x/56)
  art.legs(c)
  c.restore()
  for(const [i,{x,y,tilt}] of poses.entries()){
    c.save()
    pivot(c,147,[544,577,603][i],tilt,x,y)
    art['child'+i](c)
    c.restore()
  }
}

function neighbour(c,t,{open,light,peek}){
  if(!light)return
  const windowShape=new Path2D('M147 469 L178 461 177 505 147 503Z')
  c.save()
  c.globalAlpha=light
  halo(c,161,486,49,'rgba(255,157,55,.64)')
  c.save()
  c.clip(windowShape)
  const amber=c.createLinearGradient(150,464,174,505)
  amber.addColorStop(0,'#562932')
  amber.addColorStop(.68,'#ed963f')
  amber.addColorStop(1,'#ffdf92')
  c.fillStyle=amber;c.fill(windowShape)
  // The listener rises from behind the sill and turns toward the violin.
  c.save()
  c.translate(150+12*peek,514-31*peek)
  c.rotate(-.14*peek+.085*sin(t*tau/4))
  for(const [shape,color] of [
    ['M-12 26 Q-14 7 -2 6 Q9 4 12 24Z','#252444'],
    ['M-9 1 Q-10 -12 1 -11 Q9 -10 8 -4 L11 -1 8 0 Q9 7 3 8 L-4 8Z','#f9cd8c'],
    ['M-10 6 Q-14 -9 -4 -13 Q9 -15 9 -6 Q5 -8 0 -5 L-2 1 1 9 -10 12Z','#772432'],
    ['M-9 -4 Q-4 -12 7 -10 L1 -8Z','#cc5140'],
    ['M2 -3 L6 -4 5 -1Z','#35202a'],
    ['M-4 7 L7 6 4 12 -9 14Z','#bd3831']
  ]){c.fillStyle=color;c.fill(new Path2D(shape))}
  c.restore()
  c.restore()
  // Two leaves swing out, their apparent width following the hinge angle.
  const width=15.5*cos(open*1.93)
  for(const side of [1,-1]){
    const x=side===1?147:178, y=side===1?469:461
    const end=x+side*width
    const pane=new Path2D('M'+x+' '+y+' L'+end+' '+(y-side*width*.25)+' L'+end+' 504 L'+x+' 504Z')
    c.fillStyle=open>.814?'#47303b':'rgba(105,55,36,.44)'
    c.fill(pane)
    c.strokeStyle='#39202a';c.lineWidth=1.6;c.stroke(pane)
  }
  c.restore()
}

function chimney(c,art,t,near) {
  const x=near?216:155, y=near?694:67
  const phase=t*tau/periods.smoke[near?1:0], wind=t*tau/periods.wind
  c.save()
  // Each wisp bends with the gust at the time it left the chimney.
  const fog=color=>{
    const fade=c.createLinearGradient(x,y,x-42,y-(near?62:30))
    fade.addColorStop(0,color+'50')
    fade.addColorStop(.45,color+'34')
    fade.addColorStop(1,color+'00')
    return fade
  }
  const shadow=fog('#50435b'), steam=fog('#fff4db')
  c.lineJoin='round'
  c.lineCap='round'
  for(let strand=0;strand<9;strand++){
    c.globalAlpha=(near?.9:.65)*(.75+.25*cos(phase+strand))
    c.lineWidth=2.2+1.2*sin(strand+phase)
    c.strokeStyle=near&&strand%3===0?shadow:steam
    c.beginPath();c.moveTo(x,y)
    for(let i=1;i<=30;i++){
      const age=i/30, wave=13*age-2*phase+.8*strand
      const spread=age*(strand-4)
      const px=x-age*((near?34:32)+55*gust(wind-age*2.1))+
        age*6*sin(wave)+spread*2.6
      const py=y-(near?62:30)*age+age*(7*cos(9*age-phase)+5*cos(wave))+spread*1.1
      c.lineTo(px,py)
    }
    c.stroke()
  }
  if(near){
    c.globalAlpha=.94
    pivot(c,x,y,.16-.35*gust(wind)+.05*sin(phase*3))
    art.plume(c)
  }
  c.restore()
}

function eaves(c,t,air){
  // A little snow loosens after the roof rocks, once every other accent.
  const elapsed=(t+periods.houses[0]*2-23.7)%(periods.houses[0]*2)
  if(elapsed>3)return
  for(let i=0;i<26;i++){
    const age=(elapsed-.4*(1+sin(i*2)))/(1.4+.65*sin(i*13))
    if(age<=0||age>=1)continue
    c.fillStyle='rgba(255,248,235,'+(.83*sin(Math.PI*age)**.45)+')'
    c.beginPath()
    c.ellipse(171+26*sin(i*7)-age*(8+air*14)+2*sin(i+age*9),
      136+age*age*48,1.4+.7*cos(i),.8,i,0,tau)
    c.fill()
  }
}

function stardust(c,t){
  // Flecks of gold fall away from the raised hand at the end of a phrase.
  const elapsed=(t+12)%periods.windows
  if(elapsed>6)return
  c.save()
  for(let i=0;i<16;i++){
    const age=(elapsed-i*.16)/3.2
    if(age<=0||age>=1)continue
    const phase=(t-age*3.2)*tau/periods.angel
    const x=263+6*sin(phase)-age*(18+23*sin(i*11))
    const y=73+3*sin(2*phase)+age*(31+8*sin(i)) + age*age*16
    c.globalAlpha=sin(Math.PI*age)*(.65+.3*sin(age*12))
    halo(c,x,y,6,'#ffca5f')
    c.fillStyle='#fff2bc'
    c.fillRect(x-.65,y-1.5,1.3,3)
    c.fillRect(x-1.5,y-.6,3,1.2)
  }
  c.restore()
}

function village(c,art,t,on){
  const pose=villagePose(t)
  const parts=[['cabin',151,185],['lodge',135,539],['tower',581,520]]
  for(const [i,[name,x,y]] of parts.entries()){
    c.save()
    if(i===2?on.tower:on.houses)pivot(c,x,y,pose.angles[i])
    art[name](c)
    if(name==='cabin'){
      if(on.smoke)chimney(c,art,t,false)
      if(on.eaves)eaves(c,t,gust(t*tau/periods.wind))
    }
    if(name==='tower'&&on.glow){
      const glow=chimes.reduce((v,[at])=>v+pulse(t%periods.bell,at+.25,.52),0)
      if(glow>.001){
        c.globalAlpha=.68*glow
        halo(c,582,275,27,'#ffc860')
      }
    }
    if(name==='lodge'&&on.visitor)neighbour(c,t,pose)
    c.restore()
  }
  if(on.smoke)chimney(c,art,t,true)
  else art.plume(c)
  if(on.children)littleListeners(c,art,pose.children)
  else {art.legs(c);art.child0(c);art.child1(c);art.child2(c)}
}

function snowyPath(c,t,on){
  // Sample the last few landings, including the tail of the previous lap.
  const now=t%periods.dog
  c.save()
  for(const [start,count,step] of runs){
    for(let n=1;n<=count;n++){
      const at=start+n*step, age=(now-at+periods.dog)%periods.dog
      if(age>7)continue
      const {x,dir}=dogPose(at)
      if(on.powder && age<.44){
        const f=age/.44
        for(let i=0;i<6;i++){
          c.fillStyle='rgba(255,249,216,'+(.8*(1-f))+')'
          c.beginPath()
          c.arc(x-dir*(8+f*(8+2*i)),792+(x-410)*.055-sin(f*Math.PI)*(6+4*sin(i*11)),1.3-f,0,tau)
          c.fill()
        }
      }
      if(!on.prints)continue
      c.fillStyle='rgba(79,60,73,'+(.37*(1-ease(age/7)))+')'
      for(const side of [-1,1]){
        const y=792+(x-410)*.055
        c.beginPath();c.ellipse(x+side*5,y+side*2,2.6,1.6,dir*.3,0,tau);c.fill()
      }
    }
  }
  c.restore()
}

function startledBird(c,art,t,on){
  const phase=t%periods.bird
  const hop=pulse(phase,4,.28)+.57*pulse(phase,4.55,.2)
  const flee=on.dog && on.bird?ease((t%periods.dog-11.9)/.98)*(1-ease((t%periods.dog-22)/1.35)):0
  const lift=on.bird?6*hop+flee*27+5*sin(flee*Math.PI):0
  c.save()
  if(on.bird)pivot(c,578,754,.12*sin(phase*tau/periods.bird*3)-.29*hop,18*flee,-lift)
  art.bird(c)
  for(const x of [575,581]){
    c.strokeStyle='#433541a8';c.lineWidth=1;c.beginPath()
    c.moveTo(x,754);c.lineTo(x+2,765-lift*.26);c.stroke()
  }
  c.restore()
}

export function createScene(img, surface) {
  const art=layers(img,surface)
  const defaults=settings()
  return (c,seconds,original=false,on=defaults) => {
    const t=seconds%cycle
    c.setTransform(c.canvas.width/rect[2],0,0,c.canvas.height/rect[3],0,0)
    c.translate(-rect[0],-rect[1])
    if(original || !Object.values(on).some(Boolean)){c.drawImage(img,0,0,720,879);return}
    art.back(c)
    const breeze=t*tau/periods.wind, air=gust(breeze), flight=t*tau/periods.angel
    c.save()
    if(on.angel){
      pivot(c,295,69,.057*sin(flight+.8),6*sin(flight),3.4*sin(2*flight))
      halo(c,290,55,41,'rgba(255,207,95,.38)')
    }
    art.angel(c)
    c.restore()
    if(on.gold)stardust(c,t)
    village(c,art,t,on)
    if(on.windows)for (const [i,[x,y]] of [[460,165],[490,163],[581,429],[615,421],[64,662],[546,642]].entries()){
      const light=(.5+.5*sin(t*tau/periods.windows+i*2.3))**3
      c.globalAlpha=light
      halo(c,x,y,27,'rgba(255,161,48,.62)')
      c.fillStyle='rgba(255,219,110,.52)'
      c.fillRect(x-5,y-7,4,12);c.fillRect(x+1,y-7,4,12)
    }
    c.globalAlpha=1
    for (let layer=0;layer<3;layer++) {
      if(layer===1){
        musician(c,art,t,on)
        c.save();c.translate(621,789)
        if(on.tree)c.rotate((air-.43)*.092+.011*sin(3*breeze))
        c.translate(-621,-789);art.tree(c);c.restore()
        startledBird(c,art,t,on)
        if(on.dog){
          if(on.prints||on.powder)snowyPath(c,t,on)
          hound(c,t)
        }
      }
      if(!on.snow)continue
      const count=[120,72,32][layer]
      for(let j=0;j<count;j++){
        const f=(j*.618033989+t/periods.snow[layer])%1
        const x=((j*197.134+layer*43+75+13*sin(j+f*tau)+24*sin(breeze+f)-air*42)%705)+9
        const y=f*812+25
        c.fillStyle='rgba(255,247,222,'+((.32+.27*sin(j*94+tau*f))*sin(f*Math.PI)**.4)+')'
        c.beginPath();c.arc(x,y,(.55+.46*layer)*(1+.35*sin(j*77)),0,tau);c.fill()
      }
    }
  }
}
