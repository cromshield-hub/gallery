import {evening} from './ink.js'
import {SphereGeometry,Vector3,TorusGeometry} from 'three'
const {sin,cos,PI,max,sqrt}=Math
const ball=new SphereGeometry(1,18,12),rim=new TorusGeometry(.079,.009,6,24)
const up=new Vector3(0,1,0),v=(...xyz)=>new Vector3(...xyz)
function link(part,start,end){
 const dir=end.clone().sub(start)
 part.position.lerpVectors(start,end,.5)
 part.scale.y=dir.length()
 part.quaternion.setFromUnitVectors(up,dir.normalize())
}
function knee(hip,ankle,yaw){
 const axis=ankle.clone().sub(hip),length=axis.length()
 axis.normalize()
 const normal=v(sin(yaw),0,cos(yaw))
 normal.addScaledVector(axis,-axis.dot(normal)).normalize()
 return hip.clone().lerp(ankle,.5).addScaledVector(normal,sqrt(max(0,.785**2-length**2*.25)))
}

export function person(s,model,{expressive=false,outfit}={}){
 const ruby=model.look==='beret'
 const side=ruby?-1:1
 const sketch=model.style==='ink'

 const {part,box,cyl,build,line,stage}=s
 const appearance=outfit?.skin??model
 const [skin,hair,coat,light,trim,scarf,cream,pants,sole]=appearance.palette
 const p=part(stage)
 if(sketch)p.userData.paper=skin
 const hips=part(p),spine=part(hips,0,.14),chest=part(spine,0,.298)
 const neck=part(chest,0,.626),head=part(neck,0,.239)
 const oval=(g,x,y,z,w,h,d,c,...a)=>build(g,ball,x,y,z,w,h,d,c,...a)
 let eyes,tail,react
 if(!sketch){
  // The base mesh and its joint pivots belong to the performer.
  // A skin supplies paint and accessories without changing the figure.
  const fabric=outfit?.fabric??coat
  oval(hips,0,.088,0,.33,.229,.205,pants)
  cyl(spine,0,.084,0,.34,.323,.393,fabric,20)
  if(outfit)spine.userData.printEnd=spine.userData.p.length
  cyl(spine,0,-.05,0,.389,.107,.404,trim,20)
  cyl(spine,0,-.034,0,.397,.024,.398,cream,20)
  oval(chest,0,.197,0,.379,.452,.268,fabric)
  cyl(chest,0,.118,0,.368,.374,.34,fabric,20)
  cyl(neck,0,0,0,.109,.253,.14,skin,16)
  if(outfit){
   const look=outfit.top(s,{hips,spine,chest,neck,head,oval},appearance)
   eyes=look.eyes
   react=look.react
  }else{
   box(chest,0,.161,.366,.027,.419,.021,'f5cf9f')
   for(let i=0;i<3;i++)oval(chest,.036,.02+i*.139,.375,.018,.018,.016,'ffc255')
   for(let k of [-1,1])line(chest,k*.173,-.032,.306,k*.264,.084,.264,.039,trim)
   oval(chest,0,.503,0,.337,.124,.319,scarf)
   oval(chest,0,.559,.012,.294,.119,.285,cream)
   tail=part(chest,side*.196,.521,-.158)
   box(tail,0,0,-.409,.216,.091,.84,scarf)
   box(tail,0,0,-.712,.223,.096,.056,cream)
   for(let i=-2;i<=2;i++)box(tail,.043*i,0,-.873,.031,.055,.121,scarf)
   // More facial contours and smaller heads than the people on the bank.
   oval(head,0,.035,-.033,.298,.342,.305,hair)
   oval(head,0,-.015,.042,.257,.313,.266,skin)
   eyes=part(head,0,.006,.002)
   for(let k of [-1,1]){
    oval(head,k*.248,-.032,.012,.055,.087,.058,skin)
    oval(head,k*.142,-.08,.253,.056,.023,.015,ruby?'fa8378':'be6654')
    oval(eyes,k*.096,0,.291,.024,.036,.019,'#2a1a27')
    oval(eyes,k*.096-.005,.011,.308,.007,.008,.005,'#fff7e9')
    line(head,k*.06,.069,.304,k*.141,.075,.27,.019,hair,.018)
    if(!ruby)build(head,rim,k*.098,.002,.314,1,1,1,'352537',0,k*.237,0)
    oval(head,k*.237,.111,.085,.056,.148,.136,hair)
   }
   if(!ruby)line(head,-.024,.014,.332,.024,.014,.332,.015,'352537')
   oval(head,0,-.055,.304,.024,.034,.023,skin)
   for(let k of [-1,1])line(head,0,-.152,.282,k*.055,-.128,.274,.018,'882538',.015)
   oval(head,-.099,.167,.204,.187,.084,.088,hair,0,0,.374)
   if(ruby){
    for(const k of [-1,1]){
     oval(head,k*.232,-.122,-.147,.147,.281,.157,hair,-.24,0,k*.23)
     oval(head,k*.306,-.366,-.206,.077,.099,.068,hair)
     oval(head,k*.306,-.301,-.19,.086,.042,.086,scarf)
    }
    oval(head,.046,.266,-.018,.376,.163,.36,'f43146',0,0,.2)
    cyl(head,0,.18,.013,.319,.081,.32,trim,24)
    oval(head,.107,.42,0,.042,.042,.042,trim)
    oval(head,-.222,.219,.232,.051,.049,.038,'ffcd57')
   }else{
    oval(head,0,.239,-.04,.33,.23,.321,scarf)
    cyl(head,0,.187,-.031,.341,.129,.343,cream,24)
    for(let i=0;i<28;i++)cyl(head,.338*sin(i*PI/14),.191,.338*cos(i*PI/14)-.03,.009,.107,.009,'efc582',6)
    oval(head,0,.482,-.05,.103,.102,.115,cream)
   }
  }
 }
 const legs=[],arms=[]
 for(let k of [-1,1]){
  const thigh=part(p),calf=part(p),ankle=part(p),toe=part(ankle,0,.046,.145)
  cyl(thigh,0,0,0,.152,1,.121,pants,16)
  oval(thigh,0,.47,0,.151,.164,.147,pants)
  cyl(calf,0,0,0,.121,1,.091,pants,16)
  oval(calf,0,.48,0,.122,.142,.124,pants)
  if(outfit?.boots)outfit.boots(s,{calf,ankle,toe,oval,k},appearance)
  else{
   cyl(calf,0,-.29,0,.114,.144,.11,cream,16)
   cyl(calf,0,-.266,0,.115,.045,.115,coat,16)
   cyl(ankle,0,.164,0,.124,.209,.141,trim,16)
   oval(ankle,0,.114,.066,.144,.103,.235,coat)
   box(ankle,0,.036,.019,.281,.072,.33,sole)
   box(toe,0,-.01,.071,.28,.072,.189,sole)
   oval(toe,0,.05,.06,.142,.074,.126,sketch?trim:cream)
   for(let j=0;j<3;j++)box(ankle,0,.21-.016*j,.100+.042*j,.181,.021,.027,cream)
  }
  legs.push({k,thigh,calf,ankle,toe})
  const shoulder=part(chest,k*.34,.38,0),elbow=part(shoulder,0,-.51,0),hand=part(elbow,0,-.46,0)
  const sleeve=appearance.sleeves?.[k<0?0:1]??coat
  oval(shoulder,0,-.021,0,.155,.151,.162,sleeve)
  cyl(shoulder,0,-.27,0,.155,.491,.123,sleeve,16)
  if(!sketch)cyl(shoulder,0,-.17,0,.149,.045,.148,light,16)
  oval(elbow,0,0,0,.124,.126,.124,sleeve)
  cyl(elbow,0,-.222,0,.124,.449,.106,sleeve,16)
  cyl(elbow,0,-.401,0,.121,.11,.117,cream,16)
  if(sketch){
   oval(hand,0,-.079,0,.086,.107,.079,skin)
   for(let j=0;j<4;j++)oval(hand,(j-1.5)*.04,-.134,.054,.025,.059,.035,skin)
   cyl(elbow,0,-.428,0,.121,.025,.117,sole,16)
  }else oval(hand,0,-.106,0,.101,.148,.092,scarf)
  oval(hand,-k*.082,-.082,.043,.053,.081,.049,scarf)
  arms.push({k,shoulder,elbow,hand})
 }
 const face=sketch&&expressive?{}:null
 const flourish=sketch&&evening(s,{hips,spine,chest,neck,head,arms},oval,face)
 function setFeet(feet,yaw=0){
  for(const [i,{k,thigh,calf,ankle,toe}] of legs.entries()){
   const hip=v(k*.163,0,0).applyQuaternion(hips.quaternion).add(hips.position)
   ankle.position.copy(feet[i])
   const lift=max(0,feet[i].y-Math.max(.65,Math.min(feet[0].y,feet[1].y)))
   ankle.rotation.set(lift*.34,yaw+k*.19-side*.12,0,'YXZ')
   toe.rotation.x=-lift*.27
   const end=v(0,.155,0).applyQuaternion(ankle.quaternion).add(feet[i])
   const joint=knee(hip,end,yaw)
   link(thigh,joint,hip);link(calf,end,joint)
  }
 }
 return {setFeet,flourish,face,tail,eyes,react,model:appearance,body:model,root:p,legs,hips,spine,chest,neck,head,arms}
}
