// Winter spectators in the proportions of the rooftop musicians.
export function audience(s){
 const {part,stage,box,orb,cyl,line,rand,gold,ice,dark}=s
 const coats=['b8464b','2a8a8a','bd7638','464985','885175','366190','e0a771','30595c','9c475b','506890']
 const scarves=['e9cc86','ff694a','aadbd9','ffeece','53c6b4','f4a847','f98993']
 const complexions=['ffd1ae','c37e57','f1a778','95523c','e7a57b','ffddc2','a76849']
 const hair=['342236','532f2f','2a1c2c','b6663c','eabc65','d0bdb2']
 const pick=a=>a[Math.floor(rand()*a.length)]
 const people=[]
 function guest(x,y,z,turn,scale,id){
  const g=part(stage,x,y,z),body=part(g,0,1.1,0),head=part(body,0,1.02,0)
  const skin=pick(complexions),coat=pick(coats),cap=pick(scarves),scarf=pick(scarves),locks=pick(hair)
  g.rotation.y=turn;g.scale.setScalar(scale)
  const arms=[]
  const pose=id%5
  for(const sign of [-1,1]){
   line(g,sign*.16,1.13,0,sign*.23,.17,.04,.231,dark,.25)
   box(g,sign*.23,.135,.11,.29,.24,.46,'462a39')
   box(g,sign*.23,.044,.11,.306,.078,.471,ice)
   const arm=part(body,sign*.36,.54,0)
   const raised=pose===0||pose===2&&sign===1
   const a=raised?.33:pose===1?.02:.15,b=raised?.53:pose===1?-.2:-.59
   const c=raised?.63:pose===1?.64:.35
   line(arm,0,0,0,sign*.18,-.32,.24,.222,coat,.236)
   line(arm,sign*.18,-.32,.24,sign*a,b,c,.202,coat)
   orb(arm,sign*a,b,c,.134,.151,.133,scarf)
   arms.push(arm)
  }
  if(pose===0){
   box(body,0,1.11,.68,.53,.32,.074,dark)
   box(body,0,1.11,.725,.49,.266,.015,'293454')
   orb(body,-.155,1.16,.746,.055,.055,.015,'#acdfff')
  }
  cyl(body,0,.26,0,.375,.891,.416,coat,10)
  cyl(body,0,-.102,0,.41,.11,.415,scarf)
  for(let j=0;j<3;j++)orb(body,0,.051+.166*j,.402,.032,.033,.031,gold)
  cyl(body,0,.675,0,.42,.19,.446,scarf)
  box(body,-.21,.437,.36,.136,.59,.112,scarf,0,0,-.16)
  orb(head,0,.075,.04,.423,.485,.397,skin)
  orb(head,0,.188,-.083,.477,.53,.454,locks)
  for(const k of [-1,1]){
   orb(head,k*.364,.11,-.021,.12,.32,.232,locks)
   orb(head,k*.152,.047,.391,.034,.055,.024,'#231b2a')
   orb(head,k*.218,-.021,.35,.06,.029,.024,'df7064')
   if(id%3===0)orb(head,k*.288,-.201,-.202,.213,.44,.22,locks)
   if(id%4===1)orb(head,k*.436,.078,0,.119,.166,.154,cap)
  }
  orb(head,0,-.121,.39,.064,.033,.03,'883943')
  orb(head,-.137,.289,.25,.308,.14,.156,locks)
  if(id%4!==1){
   cyl(head,0,.465,-.035,.268,.34,.471,cap,10)
   cyl(head,0,.352,-.02,.48,.129,.486,id%2?ice:cap)
   orb(head,0,.717,-.056,.145,.15,.146,ice)
  }else for(let i=-1;i<=1;i++)orb(head,.241*i,.344-.034*i*i,.14,.233,.211,.243,locks)
  people.push({body,head,arms,pose,offset:rand()*6,speed:1.7+rand()})
 }
 for(let i=0;i<15;i++){
  guest((i-7)*1.06,1.31,-4.56,-(i-7)*.061,.54+rand()*.119,i+2)
 }
 for(const k of [-1,1]){
  for(let i=0;i<7;i++)guest(k*(7.88+rand()*.27),.38,-2.88+i*1.264,-k*(.72+i*.205),.64+rand()*.119,i+(k+1)*3)
  for(let i=0;i<5;i++)guest(k*(9.02+rand()*.24),.875,-1.99+i*1.42,-k*1.28,.63+rand()*.115,i+7)
 }
 return time=>{
  for(const {body,head,arms,pose,offset,speed} of people){
   const t=time*speed+offset
   body.rotation.z=.042*Math.sin(t*.61)
   head.rotation.y=.133*Math.cos(t*.41)
   head.rotation.x=.08+.067*Math.sin(t)
   if(pose===1)arms.forEach((a,i)=>a.rotation.y=(i?1:-1)*(.31+.185*Math.sin(3.4*t)))
   if(pose===2)arms[1].rotation.z=.285*Math.cos(t*2)
  }
 }
}
