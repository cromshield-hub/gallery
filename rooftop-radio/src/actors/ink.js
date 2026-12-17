import {BufferGeometry,Float32BufferAttribute,CatmullRomCurve3,Vector3,Quaternion} from 'three'
const {sin,cos,PI,sqrt,max,min}=Math
const black='#1b1821',grey='#655d67',paper='#fffaf2'
const v=(...a)=>new Vector3(...a)
function grid(rows,cols,point){
 const positions=[],tri=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  positions.push(...point(j,i/cols))
  const n=j*(cols+1)+i
  if(i&&j)tri.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(positions,3))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}
// A tapered brush follows each curve in model space, independent of the camera.
function pen(s,group){
 return (width,points,color=black)=>{
  const curve=new CatmullRomCurve3(points.map(p=>v(...p)))
  const n=points.length*4
  const frame=curve.computeFrenetFrames(n,false),path=curve.getSpacedPoints(n)
  const mesh=grid(n,6,(j,f)=>{
   const a=f*2*PI,r=width*(.14+.86*sin(PI*j/n)**.46)*(.98+.047*sin(j*2.7))
   return path[j].clone().addScaledVector(frame.normals[j],r*cos(a)).addScaledVector(frame.binormals[j],r*sin(a))
  })
  s.build(group,mesh,0,0,0,1,1,1,color)
 }
}
function form(s,g,rings,color=paper){
 const shape=grid(rings.length-1,40,(j,u)=>{
  const [y,w,d,z,x=0]=rings[j]
  return [x+w*sin(2*PI*u),y,z+d*cos(2*PI*u)]
 })
 s.build(g,shape,0,0,0,1,1,1,color)
}
function portrait(s,head,oval,face){
 const ink=pen(s,head)
 const profile=[[-.342,.011,.018,.131],[-.319,.083,.097,.111],[-.269,.146,.155,.072],[-.174,.224,.209,.039],[-.058,.273,.259,.014],[.033,.281,.27,.009],[.161,.283,.264,0],[.25,.241,.231,0],[.33,.11,.146,0],[.354,0,0,0]]
 form(s,head,profile)
 function front(x,y){
  const i=profile.findIndex(a=>a[0]>=y),a=profile[i-1],b=profile[i]
  const t=(y-a[0])/(b[0]-a[0]),mix=j=>a[j]*(1-t)+b[j]*t
  return mix(3)+mix(2)*sqrt(max(0,1-(x/mix(1))**2))
 }
 const trace=pts=>pts.map(([x,y])=>[x,y,front(x,y)+.004])
 const draw=(w,pts,c)=>ink(w,trace(pts),c)
 const lids=[]
 for(const k of [-1,1]){
  oval(head,k*.266,-.054,.016,.059,.095,.048,paper,0,0,-k*.26)
  ink(.005,[[k*.278,-.01,.065],[k*.298,-.021,.061],[k*.276,-.08,.064]])
  ink(.0035,[[k*.266,-.104,.064],[k*.284,-.091,.067],[k*.3,-.083,.052]],grey)
  const brow=pts=>pts.map(([x,y])=>[k*x,y+(k<0?.012:0)])
  draw(.014,brow([[.036,.079],[.081,.093],[.146,.103],[.207,.097]]))
  draw(.004,brow([[.044,.085],[.126,.115],[.186,.108]]),grey)
  const lid=s.part(head,0,-.036,0)
  const stroke=pen(s,lid)
  const eye=(w,pts,c)=>stroke(w,pts.map(([x,y])=>[k*x,y,front(k*x,y-.036)+.005]),c)
  eye(.0065,[[.057,.017],[.101,.021],[.155,.023],[.202,.047]])
  eye(.006,[[.064,-.009],[.093,-.019],[.139,-.02],[.17,-.008]])
  const x=k*.111-.013
  oval(lid,x,-.004,front(x,-.04)+.006,.019,.018,.008,black,0,k*.41)
  oval(lid,x-.005,.001,front(x-.005,-.035)+.015,.004,.004,.002,paper)
  lids.push(lid)
 }
 const nose=face?s.part(head):head,mouth=face?s.part(head):head
 pen(s,nose)(.0055,[[-.036,-.006,.282],[-.028,-.071,.301],[-.043,-.15,.309],[-.035,-.159,.296],[.017,-.166,.268]])
 const lips=pen(s,mouth)
 lips(.0055,trace([[-.026,-.22],[.001,-.217],[.034,-.203],[.06,-.182]]))
 lips(.003,trace([[-.011,-.258],[.007,-.259],[.029,-.251]]),grey)
 if(face){
  // Match the two original pen strokes vertex for vertex, including their tapered tips.
  const pout={userData:{p:[],c:[]}},line=pen(s,pout)
  line(.0065,[[-.025,-.216,.259],[-.012,-.211,.28],[.006,-.212,.281],[.023,-.217,.258]])
  line(.004,[[-.019,-.232,.256],[-.002,-.237,.275],[.017,-.232,.256]],grey)
  mouth.userData.pucker=pout.userData.p
  const glasses=s.part(head),frame=pen(s,glasses)
  for(const k of [-1,1]){
   const mirror=pts=>pts.map(([x,y,z])=>[k*x,y,z])
   frame(.006,mirror([[.018,-.028,.306],[.039,.006,.308],[.131,.019,.296],[.237,.006,.242],[.248,-.028,.226],[.225,-.085,.239],[.155,-.11,.277],[.069,-.103,.305],[.035,-.081,.31],[.018,-.028,.306]]))
   frame(.005,mirror([[.233,-.012,.25],[.269,-.012,.198],[.292,.003,.084],[.283,-.007,.018]]))
   frame(.003,mirror([[.174,-.094,.28],[.201,-.083,.268],[.222,-.057,.25]]),'#9ca6b0')
  }
  frame(.006,[[-.026,-.036,.312],[-.005,-.027,.315],[.026,-.036,.312]])
  face.apply=(pose,equipped)=>{
   glasses.visible=equipped.has('glasses')
   const lift=pose?.lift??0
   glasses.position.y=lift
   glasses.rotation.z=-lift*.85
   nose.scale.y=1-lift*5
   nose.position.z=lift*.31
   lids[0].scale.y=1-.92*(pose?.left??0)
   lids[1].scale.y=1-.92*(pose?.right??0)
   mouth.children[0].morphTargetInfluences[0]=pose?.pucker??0
  }
 }
 // Swept forelock, with a high part and a long pointed silhouette.
 form(s,head,[[.006,.255,.162,-.097],[.079,.309,.225,-.079],[.174,.339,.283,-.042],[.289,.345,.312,-.006,.007],[.37,.292,.271,-.004,.012],[.431,.207,.182,.002,.01],[.466,.098,.105,.022],[.474,0,0,.02]])
 oval(head,-.239,.202,.111,.108,.193,.113,paper,0,0,-.241)
 oval(head,.132,.24,.205,.319,.112,.121,paper,-.12,0,-.47)
 oval(head,.201,.289,.132,.245,.084,.134,paper,0,0,-.496)
 const hair=[
 [[-.153,.355,.223],[-.018,.416,.193],[.175,.396,.176],[.317,.297,.163],[.393,.19,.095]],
 [[-.103,.342,.278],[.017,.322,.342],[.204,.259,.343],[.333,.165,.279],[.407,.089,.225]],
 [[-.044,.286,.351],[.072,.222,.343],[.201,.143,.309],[.299,.09,.251],[.398,.076,.213]],
 [[-.023,.359,.319],[.041,.341,.324],[.135,.314,.332],[.256,.271,.29]],
 [[-.079,.332,.331],[-.092,.267,.342],[-.073,.189,.297],[-.046,.157,.269]],
 [[-.12,.31,.308],[-.126,.235,.288],[-.103,.172,.267]],
 [[-.222,.31,.251],[-.263,.248,.242],[-.27,.161,.225],[-.264,.105,.208]],
 [[-.175,.313,.288],[-.203,.259,.249],[-.194,.178,.223]],
 [[.276,.09,.143],[.337,.047,.08],[.35,.026,.018]]
 ]
 hair.forEach((a,i)=>ink(i===3||i===5?.0035:.006,a,i===3?grey:black))
 return (time,flirt)=>{
  const blink=max(0,cos(time*1.9+1))**160
  lids[0].scale.y=1-.9*blink
  lids[1].scale.y=1-.9*max(blink,flirt*max(0,cos(time*2.05-2.4))**24)
 }
}

function flower(s,hand,oval){
 const g=s.part(hand,0,-.103,.03)
 const stroke=pen(s,g)
 stroke(.012,[[.012,-.24,0],[0,0,0],[-.013,.222,0],[-.028,.444,0]])
 for(const [y,k] of [[.11,1],[.19,-1]]){
  oval(g,k*.049,y,.012,.061,.024,.014,'#508459',0,0,k*.529)
  stroke(.003,[[0,y-.026,.024],[k*.066,y,.029],[k*.101,y+.031,.02]])
 }
 const bud=s.part(g,-.026,.468,0)
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  const a=i*PI/3+j*1.71,r=.09-.034*j
  oval(bud,sin(a)*r,.024*j,cos(a)*r,.081-j*.011,.097-j*.009,.046,['c5103a','fc244a','ff6071'][j],.46,a,.32)
 }
 stroke(.004,[[-.123,.485,.088],[-.052,.413,.139],[.049,.437,.121],[.097,.519,.094]])
 return g
}

export function evening(s,rig,oval,face){
 const {hips,spine,chest,neck,head,arms}=rig
 const ink=pen(s,chest)
 oval(hips,0,.083,0,.313,.191,.219,black)
 form(s,spine,[[-.148,.369,.246,0],[-.096,.391,.24,0],[.11,.304,.219,0],[.297,.336,.218,0]])
 form(s,chest,[[-.129,.316,.223,0],[.16,.351,.226,0],[.344,.396,.226,0],[.446,.425,.197,0],[.509,.351,.167,0],[.601,.14,.122,0]])
 s.cyl(neck,0,.009,0,.103,.299,.119,paper,20)
 head.position.y=.32
 head.scale.setScalar(1.077)
 const expression=portrait(s,head,oval,face)
 for(const k of [-1,1]){
  ink(.006,[[k*.116,.592,.087],[k*.209,.493,.182],[k*.168,.458,.206],[k*.24,.43,.191],[k*.121,.199,.229],[0,-.118,.226]])
  ink(.005,[[k*.135,.602,.067],[k*.128,.478,.208],[k*.067,.231,.239],[0,.058,.238]])
  ink(.004,[[k*.214,.464,.165],[k*.321,.481,.102],[k*.405,.427,.085]],grey)
  oval(chest,k*.092,.504,.219,.105,.066,.041,black,0,0,k*.212)
  ink(.003,[[k*.039,.505,.267],[k*.095,.516,.267],[k*.159,.55,.249]],grey)
 }
 oval(chest,0,.499,.25,.041,.053,.033,black)
 for(let j=0;j<3;j++)oval(chest,0,.367-j*.103,.235,.014,.014,.009,black)
 ink(.008,[[.189,.272,.204],[.259,.286,.178],[.324,.303,.145]])
 const rose=flower(s,arms[0].hand,oval)
 arms[0].rose=rose
 const down=v(0,-1,0)
 return (t,move,close)=>{
  const {beat,finish}=move
  const u=(beat+2)%32
  const show=max(close,finish,min(1,u/1.5,max(0,(6-u)/1.6)))
  const mix=(a,b)=>a+(b-a)*show
  expression(t,show)
  neck.rotation.x=mix(neck.rotation.x,.029+.055*sin(t*2))
  neck.rotation.y=mix(neck.rotation.y,.055+.069*sin(t*1.1))
  neck.rotation.z=mix(neck.rotation.z,-.126+.044*cos(t*1.73))
  const {shoulder,elbow,hand}=arms[0]
  // Solve the upper arm and forearm in chest coordinates. The wrist
  // counter-rotates so the stem stays upright as the elbow folds.
  const joint=v(-.548,.019,.239),wrist=v(-.448,.37,.48)
  const q=new Quaternion().setFromUnitVectors(down,joint.clone().sub(shoulder.position).normalize())
  const fore=new Quaternion().setFromUnitVectors(down,wrist.sub(joint).normalize())
  shoulder.quaternion.slerp(q,show)
  elbow.quaternion.slerp(q.clone().invert().multiply(fore),show)
  const inverse=shoulder.quaternion.clone().multiply(elbow.quaternion).invert()
  rose.quaternion.copy(hand.quaternion).invert().multiply(inverse)
  rose.rotateZ(mix(.436,.066+.044*sin(t*1.2)))
 }
}
