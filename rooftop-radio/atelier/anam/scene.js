import {autumnNight} from './night.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {supper,flowers} from './memories.js'
import {areas,height,pots,places,partitions,meal} from './layout.js'

export function construct(scene){
 const {roof:f,room:r,deck:d,container:c,stairs:s,roomDoor:rd,containerDoor:cd}=areas
 const {PI,sin,cos}=Math,tau=PI*2,V=(...args)=>new T.Vector3(...args)
 let seed=200308
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const group=name=>{const g=new T.Group();g.name=name;scene.add(g);return g}
 const front=group('앞 난간'),lot=group('옥상'),lids=group('지붕'),town=group('안암동'),stairs=group('3층 계단')
 let layer=lot
 const mats=new Map(),batches=new Map()
 function material(c){
  if(c.isMaterial)return c
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.89}))
  return mats.get(c)
 }
 function texture(draw,size=512){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d'),size)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 function paint(base,kind){
  const map=texture((g,N)=>{
   g.fillStyle=base;g.fillRect(0,0,N,N)
   const wood=kind==='wood'
   for(let i=0;i<(wood?1400:27000);i++){
    const x=rand()*N,y=rand()*N
    g.fillStyle=rand()>.48?'#fff7d620':'#2a192426'
    g.fillRect(x,y,wood?rand()*88:rand()*2.8,wood?.18+rand()*.84:rand()*2.7)
   }
   if(kind==='brick'){
    for(let y=0;y<32;y++)for(let x=-1;x<12;x++){
     g.fillStyle=rand()<.5?'#692d2436':'#ffcc9526'
     g.fillRect(x*44+22*(y%2),y*16,43,15)
     g.strokeStyle='#fad6ad8f';g.lineWidth=1.7
     g.strokeRect(x*44+22*(y%2),y*16,44,16)
    }
   }else if(!wood){
    for(let i=0;i<75;i++){
     const x=rand()*N,y=rand()*N,q=12+rand()*80
     const a=g.createRadialGradient(x,y,0,x,y,q)
     a.addColorStop(0,rand()>.45?'#fff5dc25':'#1425331c');a.addColorStop(1,'#00000000')
     g.fillStyle=a;g.fillRect(x-q,y-q,q*2,q*2)
    }
   }
  })
  if(kind==='brick'){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2.65,2.65)}
  return new T.MeshStandardMaterial({map,roughness:.91})
 }
 function add(geo,mat,x,y,z,rot){
  if(rot)geo.rotateY(rot)
  geo.translate(x,y,z)
  const m=material(mat)
  if(!batches.has(layer))batches.set(layer,new Map())
  const arr=batches.get(layer)
  if(!arr.has(m))arr.set(m,[])
  arr.get(m).push(geo)
 }
 function box(x,y,z,w,h,d,m,rot=0){add(new T.BoxGeometry(w,h,d),m,x,y,z,rot)}
 function rod(a,b,r,m,n=10){
  const p=V(...a),q=V(...b),delta=q.clone().sub(p)
  const geo=new T.CylinderGeometry(r,r,delta.length(),n)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize()))
  add(geo,m,...p.lerp(q,.5).toArray())
 }
 function cyl(x,y,z,top,bottom,h,m,n=20){add(new T.CylinderGeometry(top,bottom,h,n),m,x,y,z)}
 function orb(x,y,z,a,b,d,m,tilt=0){
  const geo=new T.SphereGeometry(1,9,7);geo.scale(a,b,d);geo.rotateZ(tilt)
  add(geo,m,x,y,z)
 }
 const concrete=paint('#c4b8a0'),seal=paint('#629081'),brick=paint('#a85840','brick'),lime=paint('#ede1bf')
 const iron='#354953',white='#ffeacf',tin='#97b0af',gasket='#30454a',glass='#405b63'
 const timber=['#ac6840','#995539','#b5784a','#bb7642','#985635'].map(c=>paint(c,'wood'))
 const vinyl=paint('#c3925c','wood')
 const shades=new Map()
 function shade(x,y,z,w,h,alpha=.38){
  if(!shades.has(alpha)){
   const map=texture((g,N)=>{
    const gradient=g.createRadialGradient(N/2,N/2,0,N/2,N/2,N/2)
    gradient.addColorStop(0,'#211c24');gradient.addColorStop(.55,'#201823bd');gradient.addColorStop(1,'#20182900')
    g.fillStyle=gradient;g.fillRect(0,0,N,N)
   },128)
   shades.set(alpha,new T.MeshBasicMaterial({transparent:true,map,opacity:alpha,depthWrite:false}))
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),shades.get(alpha))
  mesh.rotation.x=-PI/2;mesh.position.set(x,y,z);layer.add(mesh)
 }
 function pane(x,y,z,w,h,side=false,bars=false){
  const block=(u,v,t,a,b,d,m)=>side?box(x-t,y+v,z+u,d,b,a,m):box(x+u,y+v,z+t,a,b,d,m)
  block(0,0,0,w+.135,h+.135,.06,gasket)
  block(0,0,.04,w,h,.055,glass)
  for(const k of [-1,1]){
   block(k*w/2,0,.077,.05,h+.06,.065,white)
   block(0,k*h/2,.077,w+.095,.048,.065,white)
   block(k*w*.245,.09,.076,w*.455,h*.72,.013,'#799b9e')
   block(k*w*.245,.24*h,.086,w*.454,h*.17,.014,'#a6bcb7')
  }
  block(0,0,.102,.05,h+.02,.053,white)
  block(0,-h/2-.052,.09,w+.22,.064,.21,concrete)
  if(bars){
   for(let i=0;i<10;i++)block((i-4.5)*w/10,0,.171,.016,h+.08,.017,iron)
   for(const i of [-.33,.33])block(0,i*h,.174,w+.086,.018,.017,iron)
  }
 }
 // The stairhead is a break in the front parapet, not a door into the room.
 box(0,-.115,0,f.w,.22,f.h,seal)
 layer=town
 box(0,-3.22,0,f.w-.12,6.02,f.h-.14,brick)
 for(const y of [-.31,-3.19,-6.04])box(0,y,0,f.w+.08,.18,f.h+.08,concrete)
 for(const y of [-1.82,-4.65])for(const x of [-5.45,-2.32,.3,5.3])pane(x,y,f.b-.05,1.5,1.37)
 layer=lot
 function parapet(x,z,w,h){
  box(x,.325,z,w,.65,h,concrete)
  box(x,.079,z,w+.032,.16,h+.03,seal)
  box(x,.671,z,w+.048,.062,h+.05,'#e5d7bc')
 }
 for(const k of [-1,1])parapet(k*(f.r-.058),0,.116,f.h)
 parapet(0,f.t+.055,f.w,.11)
 layer=front
 parapet((f.l+s.l)/2,f.b-.06,s.l-f.l,.12)
 parapet((f.r+s.r)/2,f.b-.06,f.r-s.r,.12)
 layer=lot
 for(const i of [-1,1])for(const j of [-1,1])box(i*(f.r-.1),.38,j*(f.b-.1),.22,.76,.22,concrete)
 for(let i=-5;i<=5;i+=2)box(i,.0002,0,.012,.008,7.55,'#5d8275')
 for(const j of [-2.4,0,2.4])box(0,0,j,13.7,.006,.01,'#5d8275')
 layer=stairs
 box(s.x,-.095,f.b+.51,s.w,.18,1.035,concrete)
 for(let j=0;j<16;j++){
  const x=s.l-(j+.5)*.258,y=-.185*(j+1)
  box(x,y-.16,f.b+.51,.26,.32,1.02,concrete)
  box(x,y,f.b+.51,.28,.036,1.03,'#a69d87')
  if(j%2===0)rod([x,y,f.b+1],[x,y+.96,f.b+1],.02,iron)
 }
 for(const x of [s.l,s.x,s.r])rod([x,0,f.b+1],[x,.952,f.b+1],.026,iron)
 for(const y of [.47,.94]){
  rod([s.l,y,f.b+1],[s.r,y,f.b+1],.027,iron)
  rod([s.r,y,f.b+1],[s.r,y,f.b],.027,iron)
  rod([s.l,y,f.b+1],[s.l-4.13,y-2.96,f.b+1],.027,iron)
 }
 layer=lot
 // Corrugated container. Door slides left along the face.
 const panel=paint('#b4cac6'),trim='#4b7779'
 box(c.x,.066,c.z,c.w,.132,c.h,vinyl)
 box(c.x,1.29,c.t+.048,c.w,2.36,.096,panel)
 for(const a of [c.l+.048,c.r-.048])box(a,1.29,c.z,.096,2.36,c.h,panel)
 box((c.l+cd.l)/2,1.29,c.b-.048,cd.l-c.l,2.36,.096,panel)
 box((cd.r+c.r)/2,1.29,c.b-.048,c.r-cd.r,2.36,.096,panel)
 box(cd.x,2.33,c.b-.05,cd.w,.28,.1,panel)
 for(let i=.15;i<c.w-.08;i+=.143){
  if(c.l+i<cd.l)box(c.l+i,1.27,c.b,.064,2.32,.045,'#a1bbb9')
  box(c.l+i,1.26,c.t,.064,2.31,.045,tin)
 }
 for(let j=.13;j<c.h;j+=.143)for(const x of [c.l,c.r])box(x,1.25,c.t+j,.039,2.31,.064,tin)
 for(const x of [c.l,c.r])for(const z of [c.t,c.b])box(x,1.27,z,.102,2.54,.102,trim)
 for(const y of [.09,2.402]){
  for(const z of [c.t,c.b])box(c.x,y,z,c.w,.139,.103,trim)
  for(const x of [c.l,c.r])box(x,y,c.z,.1,.139,c.h,trim)
 }
 // Small porch light above the deck.
 rod([d.x,2.39,c.b],[d.x,2.39,c.b+.63],.018,iron)
 cyl(d.x,2.394,c.b+.63,.056,.143,.085,trim)
 orb(d.x,2.327,c.b+.63,.077,.058,.077,new T.MeshBasicMaterial({color:'#fff1c9'}))
 for(const a of [-4.99,-2.85])pane(a,1.437,c.b+.042,1.5,1.01,false,true)
 for(const x of [cd.l,cd.r])box(x,1.164,c.b,.064,2.12,.138,iron)
 box(cd.x,2.216,c.b,cd.w+.109,.072,.16,iron)
 box(cd.l+.15,1.168,c.b+.086,.901,2.071,.064,'#e1dbbf')
 pane(cd.l+.15,1.678,c.b+.119,.625,.559)
 box(cd.l+.482,1.028,c.b+.16,.032,.24,.048,iron)
 box(cd.x,.036,c.b+.156,cd.w+.013,.072,.259,concrete)
 box(c.x,1.268,c.t+.107,c.w-.2,2.26,.035,lime)
 layer=lids
 for(let i=0;i<7;i++)box(c.x,2.34,c.t+.19+i*.306,c.w,.065,.034,white)
 layer=lids
 box(c.x,2.501,c.z,c.w+.14,.107,c.h+.12,tin)
 for(let i=c.l;i<c.r;i+=.185)box(i,2.568,c.z,.026,.043,c.h+.147,'#b2c7c5')
 layer=lot
 // A row of monitors establishes scale from the doorway.
 const deskZ=c.t+.49
 box(c.x,.851,deskZ,c.w-.31,.057,.717,timber[2])
 for(const {deskX:x} of places){
  box(x-.602,.495,deskZ,.045,.691,.683,'#6e5540')
  box(x,1.005,deskZ-.047,.324,.248,.319,'#d6cbb1')
  box(x,1.125,deskZ-.096,.394,.365,.365,'#d6cbb1')
  box(x,1.139,deskZ+.086,.465,.407,.126,'#ede2c9')
  box(x,1.154,deskZ+.152,.394,.304,.019,'#41464a')
  box(x,1.156,deskZ+.164,.366,.279,.015,'#233043')
  box(x+.155,.967,deskZ+.154,.048,.014,.016,'#75b56a')
  box(x,.899,deskZ+.259,.431,.036,.143,'#d2c7ae')
  box(x+.439,1.108,deskZ,.195,.458,.397,'#e4dbc1')
  for(const t of [1.16,1.24])box(x+.439,t,deskZ+.2,.167,.028,.009,'#807766')
  const p=c.t+1.06
  cyl(x,.358,p,.035,.041,.43,iron)
  cyl(x,.182,p,.194,.201,.026,gasket)
  box(x,.567,p,.411,.085,.36,'#35424d')
  box(x,.785,p+.172,.397,.357,.063,'#384858')
  shade(x,.137,p,.783,.67,.36)
 }
 // Living room, opening on west wall.
 box(r.x,.051,r.z,r.w,.124,r.h,vinyl)
 for(const z of [r.t+.074,r.b-.074])box(r.x,1.294,z,r.w,2.588,.148,lime)
 box(r.r-.077,1.29,r.z,.154,2.58,r.h,lime)
 for(const [a,b] of [[r.t,rd.t],[rd.b,r.b]])box(r.l+.074,1.29,(a+b)/2,.148,2.58,b-a,lime)
 box(r.l+.074,2.39,rd.z,.148,.4,rd.h,lime)
 for(const a of [rd.t,rd.b])box(r.l+.062,1.143,a,.193,2.14,.062,'#69402b')
 box(r.l+.074,2.18,rd.z,.186,.072,rd.h,'#69402b')
 const slide=rd.b-.301
 box(r.l+.014,1.14,slide,.048,2.046,.917,'#7b4c34')
 for(const dx of [-.016,.043])for(let i=0;i<3;i++)for(let j=0;j<6;j++)box(r.l+dx,.382+j*.293,slide+(i-1)*.266,.012,.26,.236,'#eedab0')
 box(r.l-.06,1,slide+.38,.04,.215,.038,'#31271f')
 box(r.l-.146,.036,rd.z,.28,.075,rd.h,concrete)
 for(const x of [r.x-1.1,r.x+1.1])pane(x,1.389,r.b,1.61,1.25)
 pane(r.l,1.42,-2.06,1.462,1.037,true,true)
 box(r.r-.164,.186,r.z,.046,.162,r.h-.26,'#71462d')
 for(const [a,b] of [[r.t+.12,rd.t],[rd.b,r.b-.12]])box(r.l+.166,.186,(a+b)/2,.046,.162,b-a,'#71462d')
 for(const z of [r.t+.17,r.b-.166])box(r.x,.186,z,r.w-.29,.152,.046,'#71462d')
 pane(r.x,1.463,r.t+.15,2.37,1.34)
 for(let j=0;j<15;j++)box(r.x,.114,r.t+.24+j*.326,r.w-.32,.003,.005,'#8b6440')
 for(const x of [r.l+.21,r.r-.21])for(const z of [r.b-.219,r.t+.216])box(x,1.29,z,.083,2.53,.083,'#875639')
 layer=lids
 box(r.x,2.64,r.z,r.w+.365,.17,r.h+.358,concrete)
 const roofBlue='#526e75'
 box(r.x,2.752,r.z,r.w+.306,.06,r.h+.322,roofBlue)
 for(let i=r.l-.124;i<r.r+.155;i+=.235)box(i,2.796,r.z,.032,.032,r.h+.326,'#718588')
 layer=lot
 // These are size markers. Locations within the four areas are approximate.
 for(const [x1,z1,x2,z2] of partitions){
  box((x1+x2)/2,1.286,(z1+z2)/2,x2-x1+.065,2.35,z2-z1+.065,lime)
  box((x1+x2)/2,.165,(z1+z2)/2,x2-x1+.073,.104,z2-z1+.073,'#624333')
 }
 box(4.27,.12,-1.284,1.84,.016,1.982,'#839c9b')
 box(4.92,.795,-.87,.48,.19,.759,white)
 orb(4.892,.882,-.87,.172,.019,.27,'#94a8aa')
 box(5.145,1.405,-.87,.04,.705,.606,glass)
 box(6.35,.518,-1.98,.47,.811,2.92,'#b9aa8b')
 box(6.35,.936,-1.98,.517,.047,2.92,'#c3d2cc')
 box(6.35,.967,-1.31,.4,.016,.67,'#617581')
 rod([1.81,1.824,-3.237],[5.04,1.824,-3.237],.021,iron)
 for(const [i,{bedX:x}] of places.entries()){
  const tone=['#8697ad','#a68065','#818e75','#aa7365','#7c8c91'][i]
  box(x,.14,1.021,.856,.046,1.851,tone)
  box(x,.185,1.708,.553,.073,.269,'#ecddbd')
  box(x,.178,.638,.856,.043,.993,tone)
 }
 // Platform planks run along the long axis. Legs and braces remain visible.
 shade(d.x,.01,d.z,d.w*1.41,d.h*1.56,.56)
 for(const x of [d.l+.127,d.x-d.w/6,d.x+d.w/6,d.r-.127]){
  for(const z of [d.t+.14,d.b-.14,d.z]){
   box(x,.151,z,.108,.30,.108,timber[1]);shade(x,.012,z,.55,.45,.73)
  }
  box(x,.286,d.z,.104,.132,d.h-.113,timber[0])
 }
 for(const z of [d.t+.04,d.b-.04,d.z])box(d.x,.258,z,d.w-.082,.135,.072,timber[1])
 const pitch=d.h/14
 for(let i=0;i<14;i++){
  const z=d.t+(i+.5)*pitch
  for(const k of [-1,1]){
   box(d.x+k*d.w/4,.364,z,d.w/2-.009,.052,pitch-.007,timber[(i*3+(k+1)*2)%5])
   for(const a of [.063,d.w/2-.091])cyl(d.x+k*a,.391,z,.0065,.0065,.003,'#463e35',7)
  }
 }
 // Four plan marks. Morning glories wind round the trellis on the second pot.
 for(const [i,[x,z]] of pots.entries()){
  const clay=['#b45b35','#a55038','#784232','#925036'][i],h=i===3?.394:.336
  const w=i===3?.27:.212
  cyl(x,h/2,z,w,.139,h,clay)
  cyl(x,h,z,w+.019,w+.019,.066,clay)
  cyl(x,h+.037,z,w-.01,w-.01,.014,'#412a20')
  shade(x,.009,z,.95,.95,.53)
  if(i===1){
   for(const k of [-1,1])rod([x,h,z+k*.109],[x-.115,1.957,z+k*.345],.012,'#8d603a')
   for(let n=0;n<9;n++)rod([x-.094,.566+n*.164,z-.31],[x-.094,.566+n*.164,z+.31],.009,'#977955')
  }
  for(let j=0;j<7;j++){
   const a=tau*j/7,L=i===1?1.3+.284*rand():.195+rand()*.46
   let p=[x,h+.032,z]
   for(let t=1;t<=9;t++){
    const q=t/9,u=[x+(i===1?-.12*q+.069*sin(14*q+j):cos(a)*q*.25),h+q*L,z+q*.288*sin(a)+.039*sin(14*q)]
    rod(p,u,.0058,'#45623a',5);p=u
    orb(...p,.072,.032,.055,rand()>.35?'#527035':'#789448',.53*sin(j+t))
    if((i===1&&rand()<.225)||i===0&&t===9){
     const [a,b,c]=p
     const petal=i===1?(rand()<.6?'#7a69d7':'#526ccb'):'#ea8c40'
     const geo=new T.CylinderGeometry(.071,.011,.077,12,1,true)
     geo.rotateZ(-.78);geo.rotateY(-.68)
     add(geo,petal,a+.026,b+.032,c+.028)
     orb(a+.043,b+.045,c+.042,.033,.023,.033,petal)
     orb(a+.055,b+.062,c+.05,.014,.011,.014,'#ffe6a9')
    }
   }
  }
 }
 // Fallen ginkgo leaves along the parapet and the edge of the platform.
 const autumn=[0xf2b441,0xdc8534,0xe2a32e].map(color=>
  new T.MeshStandardMaterial({color,side:T.DoubleSide,emissive:color,emissiveIntensity:.14}))
 for(let i=0;i<32;i++){
  const x=i<19?-6.22+1.42*sin(i*4.3)*.5:-3.8+2.39*cos(i*1.71)
  const z=i<19?1.1+2.23*sin(i*2.94):2.88+.66*sin(i*1.77)
  const a=2.4*i,m=autumn[i%3]
  const fan=new T.CircleGeometry(.057+.017*sin(i),9,-1.07,2.14).rotateX(-PI/2)
  add(fan,m,x,.008,z,a)
  rod([x,.008,z],[x-.038*cos(a),.008,z+.038*sin(a)],.002,m,4)
 }
 const kit={add,box,cyl,orb,rod,shade,texture}
 supper(kit,meal,height.deck)
 const vine=flowers(kit,pots[1],c)
 scene.add(vine.group)
 // Surrounding roofs and alley are atmospheric massing, not surveyed lots.
 layer=town
 box(0,height.street-.093,0,112,.18,112,'#726b60')
 // A narrow alley and the approach from the floor below.
 box(-2.2,-3.069,4.41,1.95,.214,1.05,concrete)
 for(let i=0;i<16;i++)box(-1.174+i*.258,-3.325-.18*i,4.43,.262,.31,1.012,concrete)
 for(const k of [-1,1]){
  box(k*7.547,-6.138,0,.903,.075,68,concrete)
  box(k*7.113,-6.092,0,.061,.022,68,'#e0c184')
  for(let j=0;j<14;j++){
   const x=k*(9.4+rand()*1.6),z=-22+j*3.19
   cyl(x,-4.25,z,.10,.16,3.74,'#624535')
   for(let n=0;n<7;n++)orb(x+rand()*1.94-.97,-2.17+rand()*2,z+rand()*1.85-.925,1.54,1.7,1.513,n%3===0?'#bd7734':j%2?'#9c4931':'#805420')
  }
 }
 const litWindow=new T.MeshBasicMaterial({color:'#f4b878'})
 const facades=[brick,concrete,lime,'#b88562','#bd917b','#dbc593','#9c6852']
 for(let k=-5;k<=5;k++)for(let j=-5;j<=5;j++){
  if(!j&&!k)continue
  const x=k*15.2+(rand()-.5)*1.17,z=j*13.2+(j===1?3:0)+(rand()-.5)*2
  const w=6.7+rand()*3.6,h=5.67+rand()*2.17,levels=(j===1&&k===0?1:2+Math.floor(rand()*1.45))
  const y=levels*2.84+height.street
  box(x,(y+height.street)/2,z,w,y-height.street,h,facades[Math.floor(rand()*facades.length)])
  box(x,y,z,w+.23,.185,h+.26,concrete)
  box(x,y+.106,z,w-.072,.06,h-.096,rand()>.36?'#749180':'#997e69')
  for(const dir of [-1,1]){
   box(x,y+.26,z+dir*h/2,w,.43,.127,concrete)
   box(x+dir*w/2,y+.26,z,.14,.43,h,concrete)
  }
  box(x+w*.22,y+.98,z-1.25,3.01,1.92,2.95,concrete)
  box(x+w*.22,y+1.98,z-1.25,3.21,.16,3.14,rand()<.5?'#974536':'#416473')
  if((k+j)%3===0){
   const zFace=z-1.25+(j<0?1:-1)*1.49
   for(const side of [-1,1])box(x+w*.22+.29*side,y+.98,zFace,.54,.78,.05,side<0?litWindow:'#31405b')
  }
  if(rand()>.38){
   cyl(x-w*.27,y+.86,z,1.012,.996,1.51,'#844a34')
   cyl(x-w*.27,y+1.72,z,.381,1.02,.29,'#714433')
   for(const a of [.36,1.21])cyl(x-w*.27,y+a,z,1.038,1.038,.059,'#6d493a')
  }
  for(let l=0;l<levels;l++){
   const yy=y-1.37-2.84*l
   for(const a of [-.312,0,.312]){
    const xx=x+a*w,zz=z+(j<0?h/2:-h/2)
    box(xx,yy,zz,1.87,1.38,.075,'#e8d9c3')
    for(const n of [-1,1])box(xx+n*.42,yy,zz,.78,1.204,.09,rand()<.27?litWindow:'#273755')
    box(xx,yy+.74,zz,2.087,.097,.42,'#7a6650')
   }
   for(const a of [-.245,.245]){
    const xx=x+(k<0?w/2:-w/2),zz=z+a*h
    box(xx,yy,zz,.11,1.37,1.9,'#dbc5a3')
    box(xx,yy,zz,.127,1.22,1.69,(k*37+j*13+l*5+(a>0?2:0))%4===0?litWindow:'#273755')
   }
  }
 }
 for(let n=0;n<28;n++){
  const a=tau*n/28
  orb(91*cos(a),-13,91*sin(a),31,21+9*rand(),31,'#1f2d4c')
 }
 for(const k of [-1,1]){
  for(let i=-3;i<=3;i++){
   const x=k*8.036,z=i*15+4.62
   cyl(x,-1.044,z,.09,.195,10.31,'#837660')
   for(let n=0;n<2;n++)box(x,3.44+n*.547,z,1.53,.063,.059,iron)
   for(const j of [-.65,-.33,.36,.69]){
    const y=j<0?3.48:4.02
    for(let t=0;t<10;t++){
     const point=u=>[x+j,y-.608*sin(PI*u/10),z+u*1.5]
     rod(point(t),point(t+1),.011,'#33313a',5)
    }
   }
  }
 }
 // Batch static parts per finish, keeping roofs and neighbourhood independently switchable.
 for(const [group,items] of batches)for(const [mat,parts] of items){
  const geom=mergeGeometries(parts)
  const mesh=new T.Mesh(geom,mat)
  mesh.castShadow=group!==town;mesh.receiveShadow=true
  group.add(mesh)
  for(const part of parts)part.dispose()
 }
 autumnNight(scene,V(d.x,2.31,c.b+.63),texture)
 return {town,lids,stairs,front,vine}
}
