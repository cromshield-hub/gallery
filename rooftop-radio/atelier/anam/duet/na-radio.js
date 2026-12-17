import * as T from 'three'
import {person} from '../../../src/actors/person.js'
import {workshop} from '../../../src/workshop.js'
import {bob,boots,cuffs,knit,surface,thread as arc} from './needlework.js'
import bodies from '../../../src/actors/models.json' with {type:'json'}
import model from './na-radio.json' with {type:'json'}

const circle=new T.TorusGeometry(1,.139,16,72)
const frame=new T.TorusGeometry(1,.085,16,80)
const smooth=new T.SphereGeometry(1,48,32)
const small=new T.SphereGeometry(1,28,18)
// Map the diagonal stripe directly onto Ruby's coat, across the waist joint.
// The final, white texel leaves separately coloured trim unchanged.
function stripeTexture(m){
 const colors=[m.sleeves[0],m.stripe,'ffe597',m.sleeves[1],'ffffff']
 const rgba=new Uint8Array(256*4)
 for(let i=0;i<256;i++){
  const col=parseInt(colors[i<111?0:i<137?1:i<140?2:i<255?3:4],16)
  rgba.set([col>>16,(col>>8)&255,col&255,255],4*i)
 }
 const tex=new T.DataTexture(rgba,256,1)
 tex.colorSpace=T.SRGBColorSpace
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

function paint(g,texture,frame){
 const {p,printEnd}=g.userData
 const positions=new Float32Array(p.slice(0,printEnd))
 const uv=new T.BufferAttribute(new Float32Array(2*p.length/3),2)
 for(let i=printEnd/3;i<uv.count;i++)uv.setXY(i,1,.5)
 g.userData.uv=uv
 g.userData.map=texture
 // Keep both halves in chest space when she turns at the waist.
 const inverse=new T.Matrix4(),point=new T.Vector3()
 const update=()=>{
  if(frame){
   frame.updateMatrix()
   inverse.copy(frame.matrix).invert()
  }
  for(let i=0;i<positions.length;i+=3){
   point.fromArray(positions,i)
   if(frame)point.applyMatrix4(inverse)
   const value=point.x+.49*point.y-.107
   uv.setXY(i/3,T.MathUtils.clamp(.5+value*.48,0,.96),.5)
  }
  uv.needsUpdate=true
 }
 update()
 return update
}

function top(s,{spine,chest,head,oval:baseOval},m){
 const oval=(g,x,y,z,w,h,d,...a)=>s.build(g,Math.max(w,h,d)>.15?smooth:small,x,y,z,w,h,d,...a)
 const [skin,hair]=m.palette
 const {part,build}=s
 // Lower only the part of the winter coat that was hidden by Ruby's scarf.
 // Preserve its original shoulder, torso and waist vertices below the neckline.
 const shell=chest.userData.p
 chest.userData.baseLength=shell.length
 for(let i=1;i<shell.length;i+=3){
  if(shell[i]>.421)shell[i]=.421+(shell[i]-.421)*.405
 }
 // Ease the top of the coat into the narrower roll without a ledge at the shoulder.
 const yoke=new T.CatmullRomCurve3([
  [-.068,.351,.344],[.07,.366,.355],[.195,.384,.365],[.29,.38,.373],[.345,.37,.364],[.405,.351,.305],
  [.447,.305,.245],[.479,.245,.2],[.49,.184,.15]
 ].map(p=>new T.Vector3(...p)))
 surface(s,chest,80,32,(u,t)=>{
  const {x:y,y:w,z:d}=yoke.getPoint(t)
  const a=2*Math.PI*u
  return [w*Math.sin(a),y,d*Math.cos(a)]
 },'ffffff')
 chest.userData.printEnd=shell.length
 knit(s,chest,spine)
 s.cyl(chest,0,.601,0,.117,.146,.136,skin,48)
 const texture=stripeTexture(m)
 paint(chest,texture)
 const alignStripe=paint(spine,texture,chest)

 // Round cheeks, a blunt fringe and a curved bob, on Ruby's original neck.
 const eyes=part(head,0,.001,0),laugh=part(head),rest=part(head)
 const hoops=[]
 oval(head,0,.048,-.055,.315,.339,.302,hair)
 oval(head,0,-.098,-.14,.342,.255,.232,hair)
 baseOval(head,0,-.015,.042,.257,.313,.266,skin)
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
  alignStripe()
  const grin=T.MathUtils.smoothstep(listen,.13,.54)
  for(const hoop of hoops)hoop.rotation.z=.08*Math.sin(time*2.31)+.19*sway
  eyes.scale.y*=1-grin
  eyes.visible=grin<.94
  rest.visible=grin<.48
  laugh.visible=grin>.06
  laugh.scale.y=.72+.28*grin
  laugh.position.y=-.14*(1-laugh.scale.y)
 }}
}

export function fitHead(actor,percent){
 const scale=T.MathUtils.clamp(Number(percent)||model.headPercent,90,110)/100
 actor.head.scale.setScalar(scale)
 actor.head.position.y=actor.restHeadY+(scale-1)*.28
}

export function naRadio(percent){
 const s=workshop({indexed:true})
 const body=bodies.find(item=>item.id===model.body)
 const actor=person(s,body,{outfit:{skin:model,top,boots,fabric:'ffffff'}})
 cuffs(s,actor)
 actor.restHeadY=actor.head.position.y
 actor.neck.position.y+=model.neckLift
 fitHead(actor,percent)
 actor.root.name=model.id
 return actor
}
