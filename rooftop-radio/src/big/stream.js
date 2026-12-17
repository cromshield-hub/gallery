import {lotus} from './lotus.js'
import {moonDisc} from '../moon.js'
import {audience} from './crowd.js'
const {PI,sin,cos}=Math
export function stream(s){
 const {part,stage,box,orb,cyl,line,glow,rand,bulb,gold}=s
 const choose=a=>a[Math.floor(rand()*a.length)]
 const water=['#11617a','#11465d','#176081','#236884','#29839a','#458296']
 const warm=['#ffc771','#ff9355','#ffedaa','#dc774a']
 const stone=['556286','646782','7a7690','565b76','4a5776']
 const reflections=[]
 box(stage,0,-.43,-.49,20.9,.68,14.6,'152643')
 box(stage,0,-.068,-.49,20.8,.09,14.5,'#103752')
 for(let i=0;i<8;i++){
  const patch=part(stage)
  reflections.push(patch)
  for(let j=0;j<60;j++){
   const x=rand()*14-7,z=rand()*13.8-7.4
   box(patch,x,-.011+.0013*i,z,.092+rand()*.84,.008,.018+rand()*.084,choose(water),0,.09*(rand()-.5))
  }
 }
 function trail(x,z,L,palette){
  for(let i=0;i<27;i++){
   const v=rand()
   box(reflections[i%8],x+(rand()-.5)*(.09+v*.59),.004+.00064*i,z+v*L,.075+rand()*.43,.01,.03+rand()*.084,choose(palette))
  }
 }
 // A street canyon of office windows above the stream.
 for(let i=0;i<15;i++){
  const x=(i-7)*1.38,z=-7.03+rand()*.61,h=2.8+rand()*2.5+Math.abs(x)*.237
  const c=choose(['23284c','333865','343359','2c345a','292f51'])
  box(stage,x,h/2,z,1.344,h,1.41,c)
  box(stage,x,h,z,1.35,.055,1.44,'61547c')
  if(i%2)box(stage,x-.19,h+.14,z,.81,.28,.82,c)
  for(let y=1.95;y<h-.12;y+=.347){
   if(i%3===1)box(stage,x,y,z+.706,1.296,.177,.014,'#414971')
   for(let j=-2;j<3;j++){
    if(rand()<.51)continue
    box(stage,x+j*.248,y,z+.718,.185,.148,.018,choose(['#f2ab78','#ffd49c','#5f9ac0','#9495cb','#697aa8']))
   }
  }
 }
 const moon=part(stage,-2.5,6.02,-6.04),disc=part(moon),halo=part(disc,0,0,.02)
 glow(halo,0,0,0,2.3,'ffd188')
 const updateMoon=moonDisc(disc,halo)
 // Stone bridge, recessed banks and lights under each span.
 box(stage,0,1.082,-4.84,18,.45,1.93,'716980')
 box(stage,0,.881,-4.84,18,.084,1.956,'#ffc585')
 for(const x of [-6.3,-2.1,2.1,6.3]){
  for(let i=-7;i<=7;i++){
   const a=i*PI/15
   box(stage,x+2.09*sin(a),.475+.481*cos(a),-4.85,.46,.41,1.88,'575474',0,0,-a*.38)
  }
  for(let j=-1;j<=1;j++)bulb(stage,x+.88*j,.654,-3.9,.066,'#ffd27d')
  trail(x,-3.94,2.84,warm)
 }
 for(let i=-2;i<=2;i++){
  box(stage,i*4.2,.42,-4.84,.66,.91,2.03,'7c7284')
  box(stage,i*4.2,.052,-4.84,.85,.21,2.12,'424563')
 }
 for(let i=-10;i<=10;i++){
  const x=i*.843
  box(stage,x,1.572,-3.951,.071,.58,.091,'746581')
  box(stage,x,1.852,-3.951,.124,.09,.129,'e2b888')
 }
 for(const y of [1.48,1.809])box(stage,0,y,-3.96,17,.069,.084,'c4a088')
 for(const k of [-1,1]){
  for(let j=0;j<3;j++){
   const h=.38+j*.485
   box(stage,k*(8.68+j*1.12),h/2,.96,3.47,h,11.54,choose(stone))
   box(stage,k*(8.68+j*1.12),h,.96,3.476,.05,11.546,'9a96aa')
  }
  for(let i=0;i<18;i++){
   const z=-3.91+i*.595
   orb(stage,k*6.966,.038,z,.23+rand()*.25,.15+rand()*.23,.312+rand()*.184,choose(stone))
   for(let j=-1;j<=1;j++)line(stage,k*7.17,.17,z,k*(7.09+rand()*.36),.37+rand()*.37,z+.08*j,.05,'3a8980')
  }
  for(let j=0;j<5;j++){
   const z=j*2.185-3.135
   box(stage,k*7.4,.61,z,.19,.58,.19,'292946')
   box(stage,k*7.4,.841,z,.196,.19,.196,'#ffde8d')
   glow(stage,k*7.4,.826,z+.11,1.27,'ff9e40')
   trail(k*6.75,z,1.1,warm)
  }
  // Light strings in the bare branches.
  for(const z of [-3.3,1.45,4.66]){
   const x=k*9.65
   line(stage,x,.91,z,x-.24*k,3.43,z,.154,'49384b')
   for(let i=0;i<6;i++){
    const dx=rand()*2.7-1.35,dz=rand()*2.16-1.08
    const x1=x+dx,y1=3.45+rand()*1.8
    line(stage,x-.2*k,2.415,z,x1,y1,z+dz,.055,'4d415b')
    for(let j=0;j<7;j++){
     const t=.3+j*.119
     bulb(stage,x-.2*k+(dx+.2*k)*t,2.415+(y1-2.415)*t,z+dz*t,.033,j%3?'#fff3cd':'#ffb569')
    }
   }
  }
 }
 // Lotus lanterns over the bridge and floating on the stream.
 const height=x=>4.63+.021*x*x
 for(const k of [-1,1])cyl(stage,k*8.32,3.114,-3.461,.047,5.7,.069,'442f4b')
 for(let i=-10;i<=10;i++){
  const x=i*.832,y=height(x),z=-3.461
  if(i>-10)line(stage,x-.832,height(x-.832),z,x,y,z,.026,'b97857')
  line(stage,x,y,z,x,y-.19,z,.022,'fbaa5b')
  const lamp=part(stage,x,y-.477,z)
  lotus(s,lamp,[0,1,2,0,3,1][(i+12)%6],true)
  if(i%2===0)trail(x,-3.26,2.26,i%4?warm:['#ff6856','#934b5c','#b45250'])
 }
 const flowers=[]
 for(const k of [-1,1])for(const [x,z] of [[5.5,-1.69],[3.83,-2.287],[6.42,.07],[6.12,5.37],[4.64,5.88]]){
  const flower=part(stage,x*k,.17,z)
  flowers.push(flower)
  flower.scale.setScalar(1.21)
  lotus(s,flower,x>5?0:2,false)
  trail(k*x,z,.78,['#f78b7b','#bb5754','#ffcb7f'])
 }
 const watch=audience(s)
 return {moon,update(time,now,place){
  watch(time)
  updateMoon(now,place)
  reflections.forEach((g,i)=>{g.position.x=.093*sin(time*1.71+i*3);g.position.z=.052*cos(time+i)})
  flowers.forEach((g,i)=>{g.position.y=.192+.024*sin(time*1.5+i);g.rotation.y=.175*sin(time*.53+i)})
 }}
}
