import * as T from 'three'
import {person} from '../../../src/actors/person.js'
import {workshop} from '../../../src/workshop.js'
import {bob,boots,cuffs,knit,thread as arc} from './needlework.js'
import model from './na-radio.json' with {type:'json'}

const {sin,cos,PI}=Math
const circle=new T.TorusGeometry(1,.139,16,72)
const frame=new T.TorusGeometry(1,.085,16,80)
const smooth=new T.SphereGeometry(1,48,32)
const small=new T.SphereGeometry(1,28,18)
// The four panels meet on the curved pullover. No floating decal.
function pullover(s,chest,m){
 const rows=[[-.257,.355,.352],[-.15,.357,.351],[.04,.371,.335],[.215,.38,.34],
  [.32,.389,.321],[.394,.391,.283],[.45,.349,.243],[.51,.228,.212],[.545,.157,.157]]
 const seam=[-1,-.174,.121,.154,1]
 for(const front of [1,-1])for(let j=0;j<4;j++){
  const coords=[],indices=[],n=22
  for(const [y,w,d] of rows){
   const cut=i=>Math.asin(i===0||i===4?seam[i]:seam[i]+.32-y*1.27)
   for(let l=0;l<=n;l++){
    const a=T.MathUtils.lerp(cut(j),cut(j+1),l/n),i=coords.length/3
    coords.push(w*sin(a),y,front*d*cos(a))
    if(l&&i>n){
     const faces=[i-n-2,i-n-1,i,i-n-2,i,i-1]
     indices.push(...(front===1?faces:faces.reverse()))
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  s.build(chest,geo,0,0,0,1,1,1,[m.sleeves[0],m.stripe,'ffe597',m.sleeves[1]][j])
 }
}

function top(s,{hips,spine,chest,neck,head},m){
 const oval=(g,x,y,z,w,h,d,...a)=>s.build(g,Math.max(w,h,d)>.15?smooth:small,x,y,z,w,h,d,...a)
 const [skin,hair,red,,,,cream,pants]=m.palette
 const {part,cyl,build}=s
 oval(hips,0,.088,0,.33,.229,.205,pants)
 cyl(spine,0,.005,0,.366,.065,.368,'ac363b',28)
 cyl(spine,0,.018,0,.369,.012,.369,cream,28)
 pullover(s,chest,m)
 cyl(neck,0,0,0,.139,.279,.16,skin,24)
 knit(s,chest,spine)
 oval(chest,0,.539,0,.233,.074,.221,red)
 oval(chest,0,.557,0,.199,.062,.195,cream)

 // Round cheeks, a blunt fringe and a curved bob, on Ruby's original neck.
 const eyes=part(head,0,.001,0),laugh=part(head),rest=part(head)
 const hoops=[]
 oval(head,0,.048,-.055,.315,.339,.302,hair)
 oval(head,0,-.098,-.14,.342,.255,.232,hair)
 oval(head,0,-.01,.04,.266,.304,.271,skin)
 const ink='#321d2b'
 for(const k of [-1,1]){
  oval(head,k*.26,-.055,.05,.055,.073,.051,skin)
  oval(head,k*.267,-.04,-.042,.088,.246,.197,hair,.05,0,.14*k)
  oval(head,k*.264,-.202,-.088,.111,.132,.197,hair,.18,0,-k*.36)
  oval(head,k*.26,.064,.098,.043,.137,.088,hair,0,0,.131*k)
  oval(head,k*.26,-.081,.148,.026,.032,.032,skin)
  oval(head,k*.145,-.1,.251,.054,.026,.017,'ff8a80',0,.47*k)
  oval(eyes,k*.104,.001,.289,.027,.039,.023,ink)
  oval(eyes,k*.104,-.016,.307,.016,.015,.005,'#784337')
  oval(eyes,k*.104,-.004,.311,.015,.02,.004,ink)
  oval(eyes,k*.104-.006,.014,.316,.0085,.01,.005,'#fff6da')
  oval(eyes,k*.104+.009,-.015,.315,.004,.004,.003,'#ffda92')
  arc(s,eyes,[[k*.083,.021,.302],[k*.11,.035,.297],[k*.144,.041,.274]],.0055,ink)
  arc(s,eyes,[[k*.12,.031,.291],[k*.138,.026,.281],[k*.15,.029,.274]],.004,ink)
  arc(s,head,[[.06*k,.088,.303],[.106*k,.103,.287],[.154*k,.09,.257]],.01,hair)
  arc(s,laugh,[[.061*k,-.016,.313],[.101*k,.013,.303],[.149*k,-.012,.277]],.012,ink)
  build(head,frame,.111*k,.002,.313,.103,.089,.102,m.frames,0,.248*k,.1*k)
  arc(s,head,[[.21*k,.015,.289],[.249*k,.02,.199],[.277*k,.003,.09]],.009,m.frames)
  oval(head,k*.211,.018,.293,.012,.012,.009,m.gold)
  arc(s,head,[[k*.05,.073,.335],[k*.083,.093,.326],[k*.107,.094,.316]],.003,'#ee9d77')
  const hoop=part(head,k*.268,-.1,.186)
  oval(hoop,0,0,-.012,.018,.018,.029,m.gold)
  oval(hoop,0,.004,.015,.007,.007,.003,'#fff6c9')
  build(hoop,circle,0,-.06,.008,.044,.061,.055,m.gold,0,k*.48,0)
  arc(s,hoop,[[.028*k,-.106,-.003],[.006*k,-.121,.012],[-.018*k,-.115,.022]],.004,'#fff1aa')
  hoops.push(hoop)
 }
 bob(s,head,hair)
 arc(s,head,[[-.016,.01,.338],[0,.022,.34],[.016,.01,.338]],.008,m.frames)
 oval(head,0,-.057,.303,.023,.026,.018,skin)
 arc(s,rest,[[-.053,-.127,.283],[0,-.146,.282],[.053,-.127,.283]],.009,'#8b353d')
 oval(laugh,0,-.147,.284,.078,.05,.013,'#632333',-.45)
 oval(laugh,0,-.159,.292,.044,.022,.012,'#e76d63',-.45)
 oval(laugh,0,-.122,.303,.067,.017,.01,'#fff4dd',-.44)
 laugh.name='eye-smile'
 rest.name='rest-smile'
 laugh.visible=false
 return {eyes,react({time,sway,listen}){
  const grin=T.MathUtils.smoothstep(listen,.13,.54)
  for(const hoop of hoops)hoop.rotation.z=.08*sin(time*2.31)+.19*sway
  eyes.scale.y*=1-grin
  eyes.visible=grin<.94
  rest.visible=grin<.48
  laugh.visible=grin>.06
  laugh.scale.y=.72+.28*grin
  laugh.position.y=-.14*(1-laugh.scale.y)
 }}
}

export function fitHead(actor,percent){
 const scale=T.MathUtils.clamp(Number(percent)||100,90,110)/100
 actor.head.scale.setScalar(scale)
 actor.head.position.y=.239+(scale-1)*.28
}

export function naRadio(percent){
 const s=workshop({indexed:true})
 const actor=person(s,model,{outfit:{top,boots}})
 cuffs(s,actor)
 fitHead(actor,percent)
 actor.root.name=model.id
 return actor
}
