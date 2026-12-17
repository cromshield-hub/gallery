import * as T from 'three'
import {morningGlory,preset} from '../../src/effects/morning-glory/index.js'
const {sin,cos,PI}=Math,tau=2*PI
const v=(...args)=>new T.Vector3(...args)
function newspaper(g){
 g.fillStyle='#e1d9bd';g.fillRect(0,0,512,512)
 g.fillStyle='#393933';g.font='bold 35px serif'
 g.fillText('2003   |   대학 소식',16,45)
 g.fillRect(14,58,482,4)
 for(let i=0;i<5;i++){
  for(let j=0;j<49;j++)g.fillRect(15+98*i,73+8.55*j,85-((13*i+j)%9===0?22:0),3)
 }
 g.fillStyle='#6e7975';g.fillRect(109,76,191,106)
 g.fillStyle='#a6a594';g.fillRect(310,287,184,132)
 g.strokeStyle='#968f7b';g.strokeRect(2,2,508,508)
}

export function supper({add,box,cyl,orb,rod,shade,texture},{x,z},y){
 const news=new T.MeshStandardMaterial({map:texture(newspaper)})
 for(const side of [-1,1]){
  const page=new T.PlaneGeometry(.58,.83).rotateX(-PI/2)
  add(page,news,x+side*.266,y+.006+.001*side,z,side*.082)
 }
 const metal='#a4afb2',dark='#2c2b2b'
 shade(x,y+.009,z,.85,.52,.45)
 // Single portable stove with side cartridge cover and a shallow frying pan.
 box(x,y+.064,z,.405,.109,.291,'#9e3625')
 box(x+.151,y+.128,z,.10,.029,.293,'#c9472d')
 box(x-.057,y+.125,z,.272,.018,.263,metal)
 for(let j=0;j<5;j++)box(x+.117+j*.015,y+.145,z+.079,.006,.004,.078,dark)
 rod([x+.139,y+.06,z+.14],[x+.139,y+.06,z+.179],.033,dark,18)
 cyl(x-.047,y+.149,z,.087,.1,.041,dark)
 const px=x-.048
 cyl(px,y+.19,z,.186,.15,.046,dark,48)
 cyl(px,y+.214,z,.187,.187,.006,metal,48)
 cyl(px,y+.217,z,.18,.179,.005,'#29252a',48)
 rod([px+.14,y+.2,z+.074],[px+.279,y+.233,z+.156],.019,metal)
 rod([px+.235,y+.224,z+.127],[px+.424,y+.268,z+.231],.027,dark,16)
 for(let i=0;i<8;i++){
  const a=i*tau/8,xx=px+.099*cos(a),zz=z+.099*sin(a)
  box(xx,y+.23,zz,.076,.019,.046,i%2?'#b5653f':'#d48b5d',-a)
  for(const j of [-1,0,1])box(xx+j*.018*cos(a),y+.241,zz+j*.018*sin(a),.006,.002,.039,'#884125',-a)
 }
 for(let i=0;i<5;i++)orb(px+.034*cos(i*1.26),y+.23,z+.034*sin(i*1.26),.016,.009,.012,'#f2d29c')
 for(const [dx,dz] of [[.411,-.194],[-.399,.243]]){
  const a=x+dx,b=z+dz
  cyl(a,y+.10,b,.046,.045,.178,'#126641')
  cyl(a,y+.206,b,.021,.046,.041,'#106043')
  cyl(a,y+.263,b,.019,.022,.08,'#17573f')
  cyl(a,y+.297,b,.023,.023,.013,'#478e54')
  cyl(a,y+.095,b,.047,.047,.077,'#f9edce')
  box(a,y+.095,b+.046,.035,.032,.002,'#419359')
  shade(a,y+.01,b,.194,.145)
 }
 for(const [dx,dz,leaf] of [[-.35,-.106,true],[.074,.294,false],[.192,-.266,true]]){
  const a=x+dx,b=z+dz
  cyl(a,y+.038,b,.104,.068,.052,'#f7ebd1')
  for(let j=0;j<8;j++)orb(a+.052*cos(j*PI/4),y+.074,b+.05*sin(j*PI/4),.041,.019,.037,
   leaf?(j%2?'#598435':'#93af52'):(j%2?'#bc4723':'#ea7d3b'),.41*sin(j))
 }
 for(const sign of [-1,1]){
  const a=x+sign*.31,b=z+sign*.312
  cyl(a,y+.047,b,.035,.03,.071,'#96aca5')
  cyl(a,y+.084,b,.036,.036,.006,'#edeee4')
  for(let j=0;j<2;j++)rod([a-.114,y+.014,b+.068+j*.014],[a+.102,y+.014,b+.068+j*.014],.004,'#b6885c')
 }
}

export function flowers({add,rod,orb},[x,z],container){
 // The diagonal from the flowerpot turns along the eave. Two short
 // hanging spans keep the cable clear of the porch light and the door.
 const start=v(x-.15,2.31,z+.12),left=v(-8.366,3.48,4.62)
 const front=container.b+.26
 const hooks=[container.l+2.46,container.r-1.94,container.r-.065].map(x=>v(x,2.435,front))
 for(const hook of hooks){
  rod([hook.x,hook.y,container.b],hook.toArray(),.018,'#3a3944',8)
  orb(...hook.toArray(),.032,.035,.032,'#454451')
 }
 const approach=new T.CatmullRomCurve3([left,start,hooks[0]])
 const runs=[approach]
 for(let i=1;i<hooks.length;i++){
  const mid=hooks[i-1].clone().lerp(hooks[i],.5)
  mid.y-=i===1?.195:.115
  mid.z+=.045
  runs.push(new T.CatmullRomCurve3([hooks[i-1],mid,hooks[i]]))
 }
 let prev=left
 for(const run of runs){
  const samples=Math.ceil(run.getLength()*14)
  for(let i=1;i<=samples;i++){
   const p=run.getPointAt(i/samples)
   rod(prev.toArray(),p.toArray(),.014,'#252630',8);prev=p
  }
 }
 const branch=(from,to)=>new T.CatmullRomCurve3(Array.from({length:32},(_,i)=>approach.getPoint(from+(to-from)*i/31)))
 const right=new T.CurvePath()
 right.add(branch(.5,1))
 for(const run of runs.slice(1))right.add(run)
 const green='#486627'
 const rim=new T.MeshStandardMaterial({color:'#7553c9',side:T.DoubleSide})
 const sky=new T.MeshStandardMaterial({color:'#697bdf',side:T.DoubleSide})
 function bloom(base,i){
  const axis=v(.55+.51*cos(i),-.07+.34*sin(i*3),.61+.53*sin(i)).normalize()
  const p=base.clone().addScaledVector(axis,.09)
  rod(base.toArray(),p.toArray(),.005,green,6)
  const align=new T.Quaternion().setFromUnitVectors(v(0,1,0),axis)
  const shape=new T.LatheGeometry([new T.Vector2(.009,0),new T.Vector2(.018,.045),new T.Vector2(.041,.069),new T.Vector2(.074,.08),new T.Vector2(.08,.079)],24)
  add(shape.applyQuaternion(align),i%3?rim:sky,...p.toArray())
  const inside=p.addScaledVector(axis,.056)
  orb(...inside.toArray(),.026,.026,.026,'#fff5c9')
 }
 for(const side of [-1,1]){
  const stem=v(x-.11,1.59,z+side*.098)
  const path=side===1?right:branch(.5,.284)
  const steps=Math.ceil(path.getLength()*16)
  for(let j=0;j<=steps+17;j++){
   const t=(j-17)/steps,a=j*.56+side
   const p=t<0?stem.clone().lerp(start,j/17):path.getPointAt(t)
   const axis=t<0?v(0,1,0):path.getTangentAt(t)
   const u=axis.clone().cross(v(0,0,1)).normalize(),w=axis.clone().cross(u)
   p.addScaledVector(u,.033*cos(a)).addScaledVector(w,.033*sin(a))
   if(j)rod(prev.toArray(),p.toArray(),.008,green,6)
   prev=p
   if(j%3===0){
    const tip=p.clone().addScaledVector(u,.107*cos(a)).addScaledVector(w,.113*sin(a))
    rod(p.toArray(),tip.toArray(),.004,green,5)
    orb(...tip.toArray(),.084,.028,.067,j%2?'#5a8536':'#86a045',sin(a)*.95)
   }
   if(t<0&&j%10===4)bloom(p,j+side)
  }
 }
 // One continuous frequency scale and one shared pollen pool across the bend.
 const span=new T.CurvePath()
 span.add(branch(.284,.5))
 for(const run of right.curves)span.add(run)
 return morningGlory(span,{face:v(.69,0,.72),config:{...preset,count:29}})
}
