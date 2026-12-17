export {casting,modelLibrary} from '../actors/cast.js'
import {Vector3} from 'three'
import {workshop} from '../workshop.js'
import {mountScene} from '../renderer.js'
import {liveDuet} from './live.js'
import {floorDancer} from './dance.js'
import {lighting} from '../lighting.js'
import {columns} from '../spectrum.js'
import {stream} from './stream.js'
import models from '../actors/models.json' with {type:'json'}
import {person} from '../actors/person.js'
import {showActor} from '../actors/cast.js'
import {bpm,layout,parts,plan,motion} from './steps.js'

function piano(s){
 const {stage,box,part,glow,bulb}=s
 const keyboard=layout()
 box(stage,0,.135,2.09,12.99,.36,4.804,'24223e')
 box(stage,0,.258,2.09,13.005,.051,4.815,'#ffc76f')
 box(stage,0,.357,2.09,12.78,.197,4.609,'612e43')
 box(stage,0,.398,2.09,12.59,.084,4.493,'24213c')
 for(let i=-14;i<=14;i++)bulb(stage,i*.437,.121,4.497,.035,'#ffd783')
 for(const side of [-1,1]){
  box(stage,side*6.331,.493,2.09,.282,.295,4.675,'853546')
  box(stage,side*6.331,.652,2.09,.151,.021,4.677,'#ffce79')
 }
 for(const note of keyboard){
  const {black,x,y,n,width:w}=note
  const d=black?2.234:4.38,z=black?1.023:2.096
  const h=black?.162:.165,coral=n<66
  const key=part(stage,x,y,z),lit=part(key),shine=part(stage,x,0,4.59)
  const c=coral?'#ff7159':'#23e2c6'
  box(key,0,-(h+.026)/2,0,w,h-.026,d,black?'15152a':'b8b4c5')
  box(key,0,-.016,0,w+.004,.032,d+.004,black?'#262443':'#fff0d7')
  box(key,0,.001,d/2-.034,w*.976,.003,.05,black?'#555270':'#e0c9b6')
  box(lit,0,.001,0,w+.007,.009,d+.007,coral?'#ff9274':'#5afcda')
  box(lit,0,-.051,d/2+.012,w,.086,.018,c)
  box(lit,0,.007,d/2-.044,w*.915,.006,.074,'#fffddd')
  for(let i=0;i<3;i++)glow(lit,0,.026,d*(i-1)*.44,1.447,c.slice(1))
  for(let i=0;i<17;i++)box(shine,(s.rand()-.5)*.372,.031+i*.0004,i*.115,.041+s.rand()*.389,.012,.035+s.rand()*.046,i%4?c:'#ffefbd')
  Object.assign(note,{key,lit,shine})
 }
 return keyboard
}

export function concept(){
 const s=workshop(),river=stream(s),keyboard=piano(s)
 for(let i=0;i<columns;i++)s.light(12.24*(i/(columns-1)-.5),.24,4.512,.62,i<16?'#ff9363':'#55ffe1','cable',i)
 const light=lighting(s.lamps)
 const follow=liveDuet(keyboard)
 const paths=parts().map((notes,i)=>plan(notes,keyboard,i))
 const cast=models.filter(m=>m.roles.some(r=>r.startsWith('piano.'))).map(m=>floorDancer(person(s,m),m.roles.includes('piano.bass')?-1:1))
 const performers=[cast.find(d=>d.model.roles.includes('piano.bass')),cast.find(d=>d.model.id==='rose-v1')]
 const select=id=>{
  const model=cast.find(d=>d.model.roles.includes('piano.melody')&&d.model.id===id)
  if(model)performers[1]=model
  for(const d of cast)showActor(d.root,performers.includes(d))
 }
 select(performers[1].model.id)
 const aim=new Vector3()

 const shadows=performers.map(()=>[-1,1].map(()=>{
  const shadow=s.part(s.stage)
  s.orb(shadow,0,0,0,.192,.004,.291,'#584555')
  return shadow
 }))
 return {...s,moon:river.moon,keyboard,performers,paths,select,pose(frame){
  const {time,now=Date.now(),songTime=0,portrait=0}=frame
  river.update(time,now,frame.place)
  if(frame.dt!==undefined)light(frame)
  const beat=songTime*bpm/60
  const duet=frame.live?follow(frame):null
  for(const {key,y,lit,shine} of keyboard){
   key.position.y=y
   lit.scale.setScalar(.001)
   shine.scale.setScalar(.001)
  }
  performers.forEach((d,i)=>{
   const move=duet?duet[i]:motion(paths[i],beat,i)
   if(move.cue)keyboard[move.cue-48].lit.scale.setScalar(1)
   const {key,lit,shine}=keyboard[move.hit-48]
   key.position.y-=.081*move.press
   if(move.age<.41&&frame.playing!==false){
    lit.scale.setScalar(1)
    shine.scale.set(1,1,1-move.age*1.44)
   }
   move.feet.forEach((foot,j)=>{
    const shadow=shadows[i][j],active=j===move.step.foot&&move.push<.04
    shadow.position.set(foot.x,active?key.position.y+.012:.662,foot.z+.057)
    shadow.scale.setScalar(active||foot.y<.68?1:.001)
   })
   d.pose(songTime,move,i?portrait:0)
  })
  if(portrait>0){
   performers[1].head.getWorldPosition(aim)
   frame.x+=(aim.x-.111-frame.x)*portrait
   frame.center+=(aim.y-.16-frame.center)*portrait
   frame.z+=(aim.z-frame.z)*portrait
  }
 }}
}

export function mount(canvas){
 const scene=concept()
 const display=mountScene(canvas,scene,{height:12.75,width:21,focus:2.125,snow:280,quality:2.5,budget:5200000,portraits:true})
 return {...display,select:scene.select}
}
