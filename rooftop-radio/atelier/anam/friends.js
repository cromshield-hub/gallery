import * as T from 'three'
import {workshop} from '../../src/workshop.js'
import {dress} from './mesh.js'
import {height,friends,areas,meal} from './layout.js'
import story from './story.json' with {type:'json'}
const {PI,sin,cos,max,min,sqrt}=Math
const v=(...p)=>new T.Vector3(...p),up=v(0,1,0)
const sphere=new T.SphereGeometry(1,16,12)
const glasses=new T.TorusGeometry(.044,.004,6,24)
const clothes={
 denim:['3a6084','80a4b6','161c2a','f5b186','26283c'],
 apricot:['ffbd63','fff1b5','532832','ffc598','483b57'],
 green:['247269','d0ddd0','271c21','e7a270','303d51'],
 lilac:['a788bd','f5d9cf','33213a','ffc29d','354568']
}
function friend(scene,s,seat,i){
 const {box,cyl,part,build,line}=s
 const oval=(g,x,y,z,w,h,d,c,...angles)=>build(g,sphere,x,y,z,w,h,d,c,...angles)
 const [shirt,trim,hair,skin,denim]=clothes[seat.id],woman=seat.role==='woman',sip=seat.prop==='glass'
 const root=part(s.stage,seat.x,height.deck+.087,seat.z)
 root.rotation.y=seat.yaw
 root.name='student-'+seat.id
 scene.add(root)
 const chest=part(root,0,.025,0),head=part(chest,0,woman?.475:.498,0),eyes=part(head)
 const h=woman?.333:.353
 oval(root,0,.02,0,.162,.103,.122,denim)
 cyl(chest,0,.165,0,.157,.31,.139,shirt,24)
 oval(chest,0,.288,0,.176,.091,.135,shirt)
 cyl(chest,0,h-.019,0,.084,.04,.09,trim,20)
 cyl(chest,0,h+.014,0,.057,.09,.063,skin)
 if(i===0||i===3){
  box(chest,0,.17,.145,.071,.277,.012,trim)
  for(const k of [-1,1])line(chest,k*.091,.327,.1,k*.03,.221,.158,.027,shirt)
 }else for(let j=0;j<3;j++)cyl(chest,0,.142+.033*j,0,.15+j*.002,.015,.15+j*.002,trim,26)
 oval(head,0,.026,-.022,.147,.173,.145,hair)
 oval(head,0,-.009,.022,.136,.15,.132,skin)
 for(const k of [-1,1]){
  oval(head,k*.13,-.011,.008,.029,.039,.029,skin)
  oval(eyes,k*.05,.004,.145,.011,.017,.01,'231c27')
  oval(eyes,k*.05-.003,.009,.154,.003,.004,.003,'#ffffff')
  line(head,k*.026,.04,.155,k*.071,.039,.145,.007,hair)
  line(head,0,-.066,.151,k*.029,-.055,.145,.006,'82372e')
  oval(head,k*.081,-.037,.123,.024,.012,.009,'f18e75')
  if(i===0){
   build(head,glasses,k*.053,.002,.162,1,1,1,'262336',0,k*.19,0)
   line(head,k*.095,0,.155,k*.145,0,.011,.006,'342534')
  }
  if(woman){
   oval(head,k*.122,.012,-.018,.043,.155,.119,hair)
   oval(head,k*.139,-.062,.044,.011,.015,.011,'ffcf66')
   if(i===3)oval(head,k*.115,-.079,-.089,.062,.178,.102,hair,-.21,0,k*.17)
  }else oval(head,k*.126,.063,.012,.025,.058,.074,hair)
 }
 if(i===0)box(head,0,.001,.167,.027,.008,.009,hair)
 if(i===1){
  oval(head,0,.104,-.157,.091,.093,.089,trim)
  oval(head,0,-.058,-.186,.094,.198,.089,hair,-.21)
 }
 oval(head,-.048,.095,.102,.104,.048,.055,hair,-.091,0,.3)
 oval(head,.091,.081,.084,.061,.054,.056,hair,0,.1,-.55)
 if(i===2)for(let j=-3;j<=3;j++)oval(head,j*.038,.138-.006*j*j,.055,.05,.072,.078,hair,0,0,-.19)
 function limb(parent,a,b,r,c){
  const g=part(parent);cyl(g,0,0,0,r,1,r*.88,c,16)
  const move=(p,q)=>{
   const delta=p.clone().sub(q)
   g.scale.y=delta.length()
   g.position.lerpVectors(p,q,.5);g.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  move(a,b);return move
 }
 const arms=[]
 for(const k of [-1,1]){
  // Fold the legs onto the platform and keep the socks clear of the newspaper.
  const knee=v(k*.243,.043,.176),foot=v(-k*.074,-.02,.267+k*.043)
  limb(root,v(k*.078,.009,0),knee,.082,denim)
  oval(root,...knee.toArray(),.079,.077,.082,denim)
  limb(root,knee,foot,.068,denim)
  oval(root,...foot.toArray(),.105,.049,.052,'e7dec7',0,k*.23)
  const shoulder=v(k*.147,h-.054,.009)
  oval(chest,...shoulder.toArray(),.068,.069,.075,shirt)
  const upper=limb(chest,shoulder,v(),.061,shirt)
  const lower=limb(chest,shoulder,v(),.049,shirt)
  const elbow=part(chest),hand=part(chest)
  oval(elbow,0,0,0,.056,.056,.056,shirt)
  oval(hand,0,0,0,.042,.046,.041,skin)
  oval(hand,-k*.03,.012,.017,.018,.029,.018,skin)
  const active=k===(sip?1:-1)
  if(active){
   if(sip){
    cyl(hand,-.024,.034,.027,.036,.073,.03,'add6cf',22)
    cyl(hand,-.024,.071,.027,.037,.006,.036,'f8f0d2',22)
    cyl(hand,-.024,.075,.027,.03,.002,.03,'6d9697',22)
   }else{
    for(const j of [-1,1])line(hand,-.083,.012*j,.046,.151,.004*j,-.034,.006,'ecd392')
    box(hand,.141,0,-.031,.033,.022,.027,'b95b31',.4,.5)
   }
  }
  arms.push(t=>{
   const wrist=active?
    v(k*(.21-(sip?.158:.065)*t),.157+(h+(sip?.023:.061)-.157)*t,.338-(sip?.164:.157)*t):
    v(k*.19,.071,.221)
   const axis=wrist.clone().sub(shoulder),d=axis.length()
   axis.normalize()
   const pole=v(k*.58,-1,-.22)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const joint=shoulder.clone().lerp(wrist,.5).addScaledVector(pole,sqrt(max(0,.206**2-d*d/4)))
   upper(shoulder,joint);lower(joint,wrist)
   elbow.position.copy(joint);hand.position.copy(wrist)
   hand.rotation.x=active&&sip?-.67*t:0
  })
 }
 dress(root)
 const shade=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:'#342026',opacity:.32,transparent:true,depthWrite:false}))
 shade.scale.set(.332,.208,1);shade.rotation.x=-PI/2;shade.position.set(0,-.081,.094);root.add(shade)
 const target=Math.atan2(areas.deck.x+story.placeholders.seats.right.x-seat.x,areas.deck.b-.266-seat.z)
 const look=T.MathUtils.clamp(target-seat.yaw,-.84,.84)
 const pan=T.MathUtils.clamp(Math.atan2(meal.x-seat.x,meal.z-seat.z)-seat.yaw,-.88,.88)
 return (time,attention)=>{
  const u=(time+i*3.27)%(11+i*.87)
  const bite=(1-attention)*T.MathUtils.smoothstep(u,1.36,2.56)*(1-T.MathUtils.smoothstep(u,3.25,4.52))
  const eating=1-attention-bite
  const gaze=pan*eating+look*attention
  chest.rotation.set(.045+.062*eating+.016*cos(time+i),gaze*.21,.024*sin(time*.81+i))
  head.rotation.set(.405*eating+(sip?-.18:.11)*bite-.07*attention+.037*sin(time*.77+i),
    gaze*.79+.096*sin(time*.48+i)*eating,.039*sin(time*1.11+i))
  eyes.position.y=-.009*eating
  eyes.scale.y=1-.928*max(0,cos(time*1.63+2*i))**122
  for(const animate of arms)animate(bite)
 }
}
export function addFriends(scene){
 const tools=workshop(),group=friends.map((s,i)=>friend(scene,tools,s,i))
 return (time,attention=[])=>group.forEach((fn,i)=>fn(time,attention[i]||0))
}
