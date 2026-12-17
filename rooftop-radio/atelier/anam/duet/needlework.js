// Small surfaces are baked into the existing rigid parts, not separate draw calls.
import * as T from 'three'
const {sin,cos,PI,pow,abs,sign}=Math
const tau=2*PI
const vec=(...p)=>new T.Vector3(...p)
export function surface(s,g,n,m,point,color,reverse=false){
 const geometry=new T.BufferGeometry(),positions=[],indices=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  positions.push(...point(i/n,j/m))
  const a=j*(n+1)+i
  if(i&&j)indices.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setIndex(reverse?indices.reverse():indices)
 geometry.computeVertexNormals()
 s.build(g,geometry,0,0,0,1,1,1,color)
}
export function thread(s,g,path,width,c,n=28){
 const curve=new T.CatmullRomCurve3(path.map(p=>vec(...p)))
 s.build(g,new T.TubeGeometry(curve,n,width,10),0,0,0,1,1,1,c)
}
export function loop(s,g,y,w,d,r,c,z=0){
 surface(s,g,80,10,(u,t)=>{
  const a=u*tau,b=t*tau
  return [(w+cos(b)*r)*sin(a),y+r*sin(b),z+(d+cos(b)*r)*cos(a)]
 },c)
}
function rib(s,g,y,h,w,d,count,base,edge){
 surface(s,g,count*6,8,(u,t)=>{
  const a=tau*u
  const r=.0032*cos(count*a)+.004*sin(t*PI)
  return [(w+r)*sin(a),y+t*h,(d+r)*cos(a)]
 },base)
 loop(s,g,y,w,d,.006,edge)
 loop(s,g,y+h,w,d,.006,edge)
}
export function cuffs(s,actor){
 for(const {elbow,shoulder,k} of actor.arms){
  rib(s,elbow,-.454,.105,.125,.125,30,'fff0c8','ffdfac')
  loop(s,elbow,-.428,.131,.131,.006,k<0?'de3a39':'eea336')
  loop(s,shoulder,-.208,.146,.146,.005,'ffe4a8')
  loop(s,shoulder,-.134,.151,.151,.005,'ffe4a8')
 }
}
export function knit(s,chest,spine){
 // Rounded rib knit with the roll folded in toward the neck.
 surface(s,chest,240,22,(u,t)=>{
  const a=tau*u,roll=Math.sin(Math.PI*t)
  const rib=.0038*cos(40*a)*roll
  const r=.19+.043*(1-t)**3+.009*roll+rib
  return [r*sin(a),.452+.109*t-.013*cos(a)*(1-t),.9*r*cos(a)]
 },'d93b37')
 s.cyl(chest,0,.548,0,.168,.023,.167,'ba3033',56)
 loop(s,chest,.561,.188,.171,.009,'fff0c8')
 loop(s,chest,.544,.193,.174,.003,'a52530')
 rib(s,spine,-.102,.104,.404,.404,62,'d7373d','a72c2f')
 loop(s,spine,-.072,.41,.41,.006,'fff3d2')
 // A tiny chain-stitched star over the heart.
 const star=(x,y,size,c)=>{
  const points=[]
  for(let j=0;j<=10;j++){
   const a=j*PI/5,r=j%2?size*.51:size
   const X=x+r*sin(a),Y=y+r*cos(a)
   points.push([X,Y,(.365+.066*(Y-.195))*Math.sqrt(1-(X/.38)**2)+.005])
  }
  thread(s,chest,points,.006,c,44)
 }
 star(.166,.211,.047,'fff6d0')
 star(.214,.258,.015,'fff6d0')
}

// Contoured strips with rounded ends. The line follows the crown, then
// turns forward under the bob. The highlights use the same surface.
export function bob(s,head,hair){
 const sweep=(way,width,tone,glint,side)=>{
  const curve=new T.CatmullRomCurve3(way.map(p=>vec(...p)))
  const at=(u,t)=>{
   const a=(u-.5)*PI
   const p=curve.getPoint(t)
   const w=width*(.08+.92*pow(sin(t*PI),.43))
   const dx=w*sin(a),depth=w*.48*cos(a)
   return [p.x+dx*cos(side)+depth*sin(side),p.y,p.z+depth*cos(side)-dx*sin(side)]
  }
  surface(s,head,16,36,at,tone,true)
  if(glint){
   for(const [start,end,u,r,c] of [[.18,.45,.42,.0029,'34516a'],[.27,.38,.54,.002,'456882'],[.56,.84,.29,.0018,'263952']]){
    thread(s,head,Array.from({length:9},(_,i)=>at(u,start+(end-start)*i/8)),r,c,12)
   }
  }
 }
 // Short uneven fringe, cut to clear the frames.
 for(let i=-4;i<=4;i++){
  const u=i/4,q=u*u
  sweep([[.037+.035*u,.36,.045],[.094*u,.318,.152-.024*q],
   [.166*u-.01,.242,.235-.046*q],[.193*u,.165,.271-.08*q],
   [.202*u+.019,.121+.011*cos(i*1.87)+.022*q,.27-.077*q]],
   .053,i%2?'19263a':hair,i%3!==0,.43*u)
 }
 for(const k of [-1,1]){
  const side=u=>[[.017,.37,.017-u*.12],[k*.18,.311,.147-.347*u],
    [k*.263,.18,.166-.46*u],[k*.298,.01,.158-.494*u],
    [k*(.339-.038*u),-.173,.12-.387*u],[k*.312,-.29,.057-.26*u],
    [k*.248,-.319,-.011-.161*u]]
  // Fill between locks and close the nape. This is visible in 3/4 view.
  const curve=u=>new T.CatmullRomCurve3(side(u).map(p=>vec(...p)))
  const front=curve(0),back=curve(1)
  surface(s,head,16,40,(u,t)=>front.getPoint(t).lerp(back.getPoint(t),u).toArray(),hair,k>0)
  surface(s,head,18,40,(u,t)=>{
   const v=back.getPoint(t)
   v.x*=cos(u*PI/2)
   v.z-=.078*sin(PI*t)*sin(u*PI/2)
   return v.toArray()
  },hair,k>0)
  for(let j=0;j<7;j++){
   const u=j/6
   sweep(side(u),.062,j%2?'142239':'1a2a41',j%2===0,k*(.89+1.46*u))
  }
  sweep([[.03*k,.36,.046],[.18*k,.285,.159],[.234*k,.164,.19],[.245*k,.043,.17],[.264*k,-.078,.143]],.042,hair,true,.67*k)
 }
}

// Horizontal cross sections with a flatter forefoot and heel than a sphere.
function loft(s,g,rows,c,exponent=1){
 const path=new T.CatmullRomCurve3(rows.map(([y,w,d])=>vec(y,w,d)))
 const signed=x=>sign(x)*pow(abs(x),exponent)
 surface(s,g,64,6*(rows.length-1),(u,t)=>{
  const v=path.getPoint(t)
  const a=tau*u,idx=t*(rows.length-1),j=Math.min(rows.length-2,Math.floor(idx))
  const offset=T.MathUtils.lerp(rows[j][3]||0,rows[j+1][3]||0,idx-j)
  return [v.y*signed(sin(a)),v.x,offset+v.z*signed(cos(a))]
 },c)
}
export function boots(s,{calf,ankle,oval,k},m){
 const {suede,shearling,welt}=m.boots
 const pants=m.palette[7]
 // The local calf axis runs from the ankle up toward the knee.
 const denim=[[-.258,.163,.161],[-.237,.164,.163],[-.186,.157,.156],
  [-.06,.132,.138],[.081,.116,.119],[.23,.117,.12],[.417,.123,.124],[.486,.121,.121]]
 loft(s,calf,denim,pants)
 loop(s,calf,-.251,.162,.161,.005,'20253c')
 loop(s,calf,-.226,.163,.161,.0026,'877364')
 thread(s,calf,denim.map(([y,w])=>[k*w,y,.009]),.004,'252941')
 thread(s,calf,denim.map(([y,w])=>[k*w,y,.018]),.0018,'887562')

 // Recess the sock inside both moving pieces, including at the back of a bent ankle.
 s.cyl(ankle,0,.356,0,.114,.132,.132,pants,40)
 loft(s,ankle,[[.001,.001,.001,.085],[.003,.154,.246,.085],[.012,.165,.256,.085],[.052,.165,.256,.085],[.066,.157,.248,.085]],m.palette[8],.8)
 loft(s,ankle,[[.05,.165,.259,.085],[.062,.168,.261,.085],[.073,.162,.257,.085]],welt,.8)
 loft(s,ankle,[[.067,.161,.256,.085],[.104,.162,.253,.082],[.15,.157,.233,.07],
  [.185,.151,.19,.039],[.219,.146,.151,.002],[.29,.151,.15],[.333,.15,.149]],suede,.82)
 thread(s,ankle,[[k*.161,.077,-.036],[k*.152,.171,-.037],[k*.142,.279,-.04]],.006,welt)
 thread(s,ankle,[[k*.161,.077,-.025],[k*.152,.171,-.026],[k*.143,.279,-.029]],.0025,'f4c088')
 s.box(ankle,0,.151,-.16,.127,.069,.015,welt,.25)
 s.box(ankle,0,.151,-.169,.088,.009,.007,'dfac71',.25)
 // Small, deterministic clumps around the rolled fleece cuff.
 surface(s,ankle,160,22,(u,t)=>{
  const a=tau*u,b=tau*t
  const fuzz=.0031*sin(24*a+sin(3*b))+.0019*cos(39*a+4*b)+.0015*sin(17*a-6*b)
  const r=.146+(.029+fuzz)*cos(b)
  return [r*sin(a),.302+(.045+fuzz)*sin(b),r*cos(a)]
 },shearling)
 loop(s,ankle,.256,.146,.15,.005,welt)
}
