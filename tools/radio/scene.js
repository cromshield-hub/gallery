import * as T from 'three'
import {moonDisc} from './moon.js'
import {columns,rows} from './spectrum.js'
const {sin,cos,PI,abs,max,min}=Math, tau=2*PI
let seed=2412
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export function make(){
 seed=2412
 const parts=[], cube=new T.BoxGeometry(), ball=new T.IcosahedronGeometry(1), forms={}
 const root=new T.Group()
 function part(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.userData={p:[],c:[],glow:[]};parts.push(g);return g
 }
 const stage=part(root),lamps=part(stage)
 function light(x,y,z,r,c,group,position){
  lamps.userData.glow.push([x,y,z,r,parseInt(c.slice(1),16),group,position])
 }
 function build(g,geo,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
  const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const p=geo.attributes.position,n=geo.attributes.normal,ix=geo.index,v=new T.Vector3(),D=g.userData
  const rgb=parseInt(col.replace('#',''),16),flat=col[0]=='#'
  for(let i=0;i<(ix?ix.count:p.count);i++){
    const j=ix?ix.getX(i):i
    v.fromBufferAttribute(p,j);v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(q)
    D.p.push(x+v.x,y+v.y,z+v.z)
    v.fromBufferAttribute(n,j).applyQuaternion(q)
    let s=flat?1:.76+.21*v.y+.15*v.z-.15*v.x
    D.c.push(min(255,Math.round((rgb>>16)*s)),min(255,Math.round((rgb>>8&255)*s)),min(255,Math.round((rgb&255)*(flat?1:s*.65+.35))))
  }
 }
 const box=(g,x,y,z,w,h,d,c,rx,ry,rz)=>build(g,cube,x,y,z,w,h,d,c,rx,ry,rz)
 const orb=(g,x,y,z,w,h,d,c)=>build(g,ball,x,y,z,w,h,d,c)
 const cyl=(g,x,y,z,r,h,b,c,n=10,rx,ry,rz)=>build(g,forms[n+':'+r/b]??=new T.CylinderGeometry(r/b,1,1,n),x,y,z,b,h,b,c,rx,ry,rz)
 function line(g,x,y,z,X,Y,Z,w,c,d=w){
  const a=new T.Vector3(X-x,Y-y,Z-z),h=a.length()
  box(g,(x+X)/2,(y+Y)/2,(z+Z)/2,w,h,d,c,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.normalize()))
 }
 function glow(g,x,y,z,r,c){g.userData.glow.push([x,y,z,r,parseInt(c,16)])}
 const ice='daeaff',gold='#ffce67',warm='#fff3bd',dark='182038',ir='333959',red='ee2c44',wood='91364a'
 const lights=[warm,'#ff6251','#ffe383','#5eeada','#ffbc47']
 function bulb(g,x,y,z,r,c=warm){
  orb(g,x,y,z,r,r,r,c);glow(g,x,y,z,r*7,c.slice(1))
 }
 function star(g,x,y,z,r,c){
  for(let i=0;i<5;i++){
   let a=i*tau/5
   line(g,x,y,z,x+sin(a)*r,y+cos(a)*r,z,.31*r,c,.22*r)
  }
  orb(g,x,y,z,.53*r,.53*r,.27*r,c)
 }
 // Framed midnight stage. Thin edges keep the view clear from behind.
 box(stage,0,-.45,0,14.25,.75,10.25,'192649')
 box(stage,0,-.79,0,14.05,.13,10.05,'40558c')
 box(stage,0,-.64,0,14.28,.036,10.28,'#dda669')
 box(stage,0,-.05,0,14.2,.17,10.2,ice)
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   let x=s*7,z=k*5
   box(stage,x,4,z,.021,8,.021,'#759bbb')
   box(stage,x,-.41,z,.38,.78,.38,'c59053')
   for(let y of [0,8]){
    box(stage,x,y,z,.061,.78,.061,gold)
    box(stage,x-s*.36,y,z,.78,.057,.06,gold)
    box(stage,x,y,z-k*.36,.061,.057,.78,gold)
    bulb(stage,x,y,z,.068)
   }
  }
  box(stage,s*7,8,0,.024,.024,10,'#93acbe')
  box(stage,0,8,s*5,14,.024,.024,'#93acbe')
  for(let i=-12;i<=12;i++){
   box(stage,i*.48,-.38,s*5.14,.34,.063,.018,i%4?'36426b':gold)
   if(i%4===0)light(i*.48,-.38,s*5.16,.35,'#ffb651','edge',abs(i)/12)
  }
 }
 // Layered silhouettes and lit apartment windows
 function towerBlock(x,z,w,h,d){
  let col=['213260','30396c','293361','3c4980','293c71'][Math.floor(rand()*5)]
  box(stage,x,h/2,z,w,h,d,col)
  box(stage,x,h+.025,z,w+.035,.07,d+.035,'9bb9ed')
  if(rand()<.56)box(stage,x,h+.15,z,w*.6,.25,d*.5,col)
  for(let a=-w/2+.16;a<w/2-.08;a+=.255)for(let y=.35;y<h-.1;y+=.36){
   if(rand()<.46)continue
   let c=rand()>.6?'#82b8f1':rand()>.5?'#ffb278':'#ffde95'
   for(let k of [-1,1])box(stage,x+a,y,z+k*(d/2+.005),.124,.147,.016,c)
  }
 }
 for(let i=0;i<13;i++) towerBlock(-6.32+i*1.05,-4.22,.97,1.7+rand()*2.6,1.27)
 for(let i=0;i<10;i++)towerBlock(-6.1+1.35*i,-3.19,1.23,.65+rand()*1.45,.65)
 // Seoul radio tower
 const antenna=part(stage,2.9,0,-3.75)
 cyl(antenna,3e-3,2.48,0,.14,5,.34,'a3b7ee')
 for(let [y,r,h,c] of [[4.65,.3,.25,ir],[4.9,.55,.25,'657dc0'],[5.13,.61,.22,gold],[5.33,.64,.17,'8293d5'],[5.49,.37,.19,warm],[5.7,.36,.2,ir],[6.3,.058,1.4,red],[6.29,.071,.21,ice],[6.71,.067,.19,ice]]){
  cyl(antenna,0,y,0,r,h,r,c,12)
 }
 bulb(antenna,0,7.06,0,.083,'#ff4f39')
 glow(antenna,0,5.2,.39,1,'ff9b59')
 // Elevated line, train pulls through the frame between verses.
 for(let x of [-5.8,-2,2,5.8])box(stage,x,.54,-2.35,.28,1.1,.49,ir)
 box(stage,0,1,-2.37,13.87,.27,.86,'47588a')
 box(stage,0,1.14,-2.37,13.87,.06,.9,ice)
 const train=part(stage,0,1.16,-2.37)
 for(let i=-1;i<=1;i++){
  let x=i*2.52
  box(train,x,.47,0,2.45,.77,.71,'c32a43')
  box(train,x,.55,0,2.46,.41,.73,'f4b36f')
  box(train,x,.9,0,2.4,.14,.76,ice)
  for(let j=-2;j<=2;j++)box(train,x+j*.46,.56,0,.35,.32,.75,j%2?warm:gold)
  for(let j of [-1,1])box(train,x+j*.79,.1,0,.59,.19,.46,dark)
  if(i)bulb(train,x+i*1.24,.29,.21,.072)
 }
 // Stage floor with inset marquee, shadows, reflections
 box(stage,0,.138,1.26,11.3,.27,5.95,'303867')
 box(stage,0,.228,1.26,11.39,.037,6.03,gold)
 for(let i=-9;i<=9;i++)box(stage,.592*i,.298,1.26,.579,.07,5.91,i%2?'50649b':'48598b')
 const keyboard=[]
 {
  const width=11.27/16
  box(stage,0,.278,3.77,11.39,.138,1.68,'1d2041')
  let white=0
  for(let n=48;n<=74;n++){
   const black=[1,3,6,8,10].includes(n%12)
   const x=(white-7.5-(black?.5:0))*width
   const y=black?.603:.423,z=black?3.46:3.765
   const w=black?.384:width-.033,h=black?.18:.158,d=black?.998:1.599
   if(!black)white++
   const key=part(stage,x,y,z),lit=part(key)
   box(key,0,0,0,w,h,d,black?'202040':'c5d2ef')
   box(key,0,h/2+.003,0,w,.009,d,black?'#32324e':'#fff6df')
   box(lit,0,.009,0,w+.006,h+.009,d+.012,black?'#ffb739':'#28ebdc')
   box(lit,0,h/2+.017,0,w*.96,.01,d*.96,black?'#fff17d':'#90fff1')
   box(lit,0,.005,d/2+.012,w*.77,.036,.014,'#ffffff')
   glow(lit,0,h/2+.038,d*.35,1.69,black?'ffb621':'28fff3')
   glow(lit,0,0,d*.5+.035,1.21,black?'ffac34':'15ead2')
   lit.scale.setScalar(.001)
   keyboard.push({n,key,lit,y,depth:0})
  }
 }
 function setKey(tone,dt,attack){
  for(let k of keyboard){
   const on=k.n===tone
   k.depth+=((on?.036+.021*attack:0)-k.depth)*(1-Math.exp(-dt*(on?66:18)))
   k.key.position.y=k.y-k.depth
   k.key.rotation.x=k.depth*.8
   k.lit.scale.setScalar(on?1:.001)
  }
 }
 for(let s of [-1,1]){
  for(let j=0;j<6;j++)orb(stage,s*(5.4+rand()),.06,-1+j,rand()*.54+.43,rand()*.32+.24,.68,ice)
  for(let j=0;j<7;j++)orb(stage,s*(.9+j*.91),.03,4.71,.68,.16+rand()*.22,.49,ice)
 }
 function pine(x,z,h,big){
  const g=part(stage,x,0,z)
  cyl(g,0,.52,0,.16,1,.2,'58324a')
  for(let i=0;i<4;i++){
   let r=h*(.265-i*.045),y=h*(.29+.178*i)
   cyl(g,0,y,0,0,h*.42,r,i%2?'177074':'155865',9)
   cyl(g,0,y+h*.045,0,0,h*.368,r*.86,'b2d9f7',9)
   if(big)for(let j=0;j<14-i*2;j++){
    let a=j*tau/(14-i*2)+i,rr=r*(.96+.09*cos(3*a))
    bulb(g,rr*sin(a),y-h*.141+h*.03*sin(a*3),rr*cos(a),.078,lights[(i+j)%5])
   }
  }
  if(big){
   star(g,0,h*1.06,0,.47,warm);glow(g,0,h*1.06,0,1.45,'ffb434')
   for(let j=-2;j<=2;j++){
    let X=j*.46,Z=1.31-abs(j)*.15
    box(g,X,.39,Z,.45,.58,.45,j%2?red:'179481');box(g,X,.4,Z,.087,.61,.48,gold)
   }
  }
 }
 pine(-5.32,.04,5.17,true);pine(5.94,-.66,3.62,false);pine(-6.34,2,2.12,false);pine(6.23,2.65,2.13,false)
 // Round-faced station clock on the right
 const clock=part(stage,5.08,.28,1)
 cyl(clock,0,1.82,0,.071,3.64,.11,dark)
 cyl(clock,0,3.65,0,.67,.21,.67,ir,24,PI/2)
 cyl(clock,0,3.65,.025,.59,.21,.59,warm,24,PI/2)
 for(let i=0;i<12;i++){
  const a=i*PI/6,major=i%3===0
  box(clock,sin(a)*.505,3.65+cos(a)*.505,.15,major?.056:.036,major?.128:.084,.026,dark,0,0,-a)
 }
 const hour=part(clock,0,3.65,.18),minute=part(clock,0,3.65,.21),second=part(clock,0,3.65,.24)
 box(hour,0,.14,0,.084,.37,.026,'#bf273b')
 box(minute,0,.196,0,.054,.482,.024,dark)
 box(second,0,.19,0,.022,.62,.014,'#bc722e')
 orb(clock,0,3.65,.255,.061,.061,.03,dark)
 // Suspended fairy lights and a gilded crescent
 for(let s of [-1,1]){
  cyl(stage,s*6.65,3.41,.2,.046,6.82,.06,ir)
  bulb(stage,s*6.65,6.89,.2,.103)
 }
 const palette=['#3ed5ff','#39efcf','#88f19d','#ffe06e','#ffad47','#ff785e','#ff4f79']
 for(let j=0;j<columns;j++){
  let x=(j-16)*.415, y=5.21+1.5*(x/6.64)**2
  if(j)line(stage,x-.415,5.21+1.5*((x-.415)/6.64)**2,.2,x,y,.2,.027,dark)
  box(stage,x,y-.073,.2,.046,.15,.046,dark)
  const c=j%3?warm:lights[(j+1)%5]
  orb(stage,x,y-.193,.2,.088,.088,.088,c)
  light(x,y-.193,.2,.62,palette[Math.round(j*(rows-1)/(columns-1))],'cable',j)
  // Each string follows the contour of the cable under the top of the frame.
  const spacing=Math.min(.255,(7.94-y)/rows)
  for(let r=0;r<rows;r++)light(x,y+(r+1)*spacing,.2,.58,palette[r],'led',j*rows+r)
 }
 const moon=part(stage,-2.2,7.34,-3)
 const disc=part(moon),halo=part(disc,0,0,.02)
 const updateMoon=moonDisc(disc,halo)
 glow(halo,0,0,0,2.5,'ffcb70')
 // Keyboard, amplifiers and monitors
 function speaker(x,z,h){
  box(stage,x,.34+h/2,z,h*.73,h,h*.62,dark)
  for(let j of [.32,.75]){
   cyl(stage,x,.34+h*j,z+h*.313,h*.207,.044,h*.21,'434369',12,PI/2)
   cyl(stage,x,.34+h*j,z+h*.336,h*.15,.047,h*.15,'141a32',12,PI/2)
  }
  box(stage,x,.34+h*.965,z+h*.32,.225,.04,.032,gold)
 }
 for(let s of [-1,1]){speaker(4.25*s,2.43,1.55);speaker(3.81*s,2.624,.76)}
 for(let s of [-1,1])line(stage,-2.78-.84*s,.35,1.8,-2.78+.84*s,1.61,1.8,.095,dark)
 box(stage,-2.78,1.62,1.84,2.19,.24,.63,red)
 box(stage,-2.78,1.758,1.84,2.06,.067,.54,ice)
 for(let i=0;i<18;i++)if(i%7!=2&&i%7!=6)box(stage,-3.75+i*.11,1.821,1.74,.065,.087,.31,dark)
 box(stage,-2.77,1.62,2.163,.55,.067,.024,warm)
 // Three performers, local joints animated in musical time.
 const performers=[],meters=[]
 function musician(id,x,z,coat,hair,hat){
  const lead=id===0,keys=id===1,base=part(stage,x,.35,z),skin='ffba91',boots='251f3d'
  let scale=lead?1.13:1
  base.scale.setScalar(scale)
  cyl(base,0,.003,0,.77,.01,.77,'#384672',16)
  const torso=part(base,0,1.12,0), head=part(torso,0,1.02,0)
  const legs=[]
  for(let s of [-1,1]){
   const foot=lead?part(base):base
   if(lead){
    const thigh=part(base),shin=part(base)
    legs.push({thigh,shin,foot,side:s})
    box(thigh,0,0,0,.235,1,.26,boots)
    box(shin,0,0,0,.208,1,.233,boots)
   }else{
    line(base,s*.16,1.14,0,s*.24,.54,.044,.235,boots,.26)
    line(base,s*.24,.54,.044,s*.29,.14,0,.208,boots,.233)
   }
   const x=lead?0:s*.29
   box(foot,x,.133,.086,.27,.227,.45,lead?'71324a':dark)
   box(foot,x,.068,.086,.291,.072,.464,lead?'511f35':ice)
  }
  cyl(torso,0,.29,0,.38,.84,.399,coat,8)
  cyl(torso,0,-.068,0,.401,.12,.422,lead?ice:coat,8)
  for(let i=0;i<3;i++)orb(torso,0,.09+i*.159,.39,.032,.033,.03,gold)
  cyl(torso,0,.695,0,.397,.161,.452,lead?ice:hat,9)
  box(torso,-.22,.413,.362,.126,.55,.1,lead?ice:hat,0,0,-.18)
  const eyes=lead?part(head,0,.047,0):head
  // face, bangs, knit cap and pom
  orb(head,0,.075,.04,.421,.485,.395,skin)
  orb(head,0,.19,-.092,.486,.525,.455,hair)
  for(let s of [-1,1]){
   orb(head,s*.358,.068,-.019,.119,.346,.246,hair)
   orb(eyes,s*.153,lead?0:.047,.382,.035,.054,.029,'#251928')
   orb(head,s*.221,-.024,.338,.066,.032,.025,'#f57a70')
   if(lead)orb(head,s*.317,-.224,-.209,.198,.459,.208,hair)
  }
  const mouth=part(head,.011,-.115,lead?.406:.379)
  orb(mouth,0,0,0,.061,.033,.027,'822c43')
  orb(head,-.142,.296,.251,.304,.137,.155,hair)
  cyl(head,0,.477,-.037,.26,.32,.47,hat,9)
  cyl(head,0,.356,-.021,.477,.133,.486,lead?ice:hat,10)
  orb(head,0,.717,-.054,.149,.146,.15,ice)
  const arms=[],forearms=[]
  let mic
  for(let s of [-1,1]){
   let a=part(torso,s*.356,.55,0);arms.push(a)
   if(lead&&s===1){
    const sleeve=part(torso)
    forearms.push(sleeve)
    box(a,0,0,0,.222,1,.23,coat)
    box(sleeve,0,0,0,.19,1,.19,coat)
    mic=part(torso)
    orb(mic,0,0,0,.134,.134,.13,skin)
    line(mic,0,-.16,0,0,.42,0,.099,dark)
    orb(mic,0,.42,0,.145,.15,.145,'667498')
    cyl(mic,0,.32,0,.116,.035,.116,gold)
    continue
   }
   const xx=s*.156,yy=-.396,zz=.15
   line(a,0,0,0,xx,yy,zz,.231,coat,.259)
   let f=part(a,xx,yy,zz)
   forearms.push(f)
   const dx=keys?-s*.175:lead?-.151:s<0?.363:.3,dy=keys?.256:lead?-.354:s<0?-.15:.346,dz=keys?.385:lead?.156:.552
   line(f,0,0,0,dx,dy,dz,.196,coat)
   orb(f,dx,dy,dz,.122,.129,.128,skin)
  }
  if(!lead&&!keys){
   line(torso,-.31,.63,.199,.22,.11,.413,.082,boots)
   orb(torso,-.15,.043,.484,.493,.409,.163,'cb3b56')
   orb(torso,.125,.15,.482,.344,.3,.169,'e64152')
   orb(torso,-.031,.119,.622,.236,.179,.045,ice)
   line(torso,.05,.064,.562,1.36,.78,.562,.134,wood)
   line(torso,1.34,.76,.562,1.61,.911,.562,.215,gold)
   for(let j=0;j<3;j++)line(torso,-.358,-.14+j*.036,.675,1.47,.79+j*.036,.666,.009,ice)
  }
  const scarf=part(torso,-.24,.65,-.31)
  performers.push({base,torso,head,mouth,arms,forearms,scarf,eyes,legs,mic})
  if(lead){
   line(scarf,0,0,0,-.83,-.15,-.176,.195,ice,.086)
   line(scarf,-.83,-.15,-.176,-1.23,-.075,-.32,.183,ice,.076)
  }
  mouth.scale.y=.38
 }
 musician(0,0,2.51,red,'482237',red)
 musician(1,-2.78,1.23,'218594','362238','ffc554')
 musician(2,2.62,1.46,'eda13b','221b31','218f9a')
 // Animated stage meters
 for(let i=-16;i<=16;i++){
  const g=part(stage,i*.294,.347,-1.28)
  meters.push(g)
  box(g,0,.5,0,.193,1,.112,i%3?'#ffb764':'#65e7ed')
 }
 for(let i=0;i<100;i++){
  let x=rand()*13.4-6.7,y=rand()*4+3.76,z=-rand()*4.5
  if(i%7==0)star(stage,x,y,z,.107,gold)
  else orb(stage,x,y,z,.024,.024,.024,warm)
 }
 return {root,parts,moon,updateMoon,lamps,keyboard,setKey,performers,meters,train,hands:{hour,minute,second}}
}
