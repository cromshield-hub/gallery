import {mountScene} from './renderer.js'
import {leadCast} from './actors/vocal.js'
export {casting,modelLibrary} from './actors/cast.js'
import {choreography} from './singer.js'
import {lighting} from './lighting.js'
import {make} from './scene.js'
export {startPlaylist,skipUnavailable} from './playlist.js'
export {readBands,columns} from './spectrum.js'
export {groove} from './groove.js'
export {phrases} from './singer.js'
export {detect} from './floor.js'
const {sin,cos,PI,exp}=Math

export function band(){
 const set=make()
 const light=lighting(set.lamps)
 const sing=choreography(set.performers[0])
 const manager=leadCast(set.tools,set.performers[0])
 const {performers,meters,train,hands,setKey}=set
 let lastSecond
 function updateClock(now){
  // The station clock follows the viewer's wall time even on pause or after a hidden tab resumes.
  const second=Math.floor(now/1000)
  if(second===lastSecond)return
  lastSecond=second
  const local=new Date(now),seconds=local.getSeconds()
  const minutes=local.getMinutes()+seconds/60
  const hours=local.getHours()%12+minutes/60
  hands.second.rotation.z=-seconds*PI/30
  hands.minute.rotation.z=-minutes*PI/30
  hands.hour.rotation.z=-hours*PI/6
 }
 let drive=0,attack=0,delayed=0,release=0,follow=0
 function pose(frame){
  const {dt,time,phase,playing,beat,bass,high,energy,key,quiet,action,place,now=Date.now()}=frame
  light(frame)
  const mix=(v,to,hz)=>v+(to-v)*(1-exp(-dt*hz))
  drive=mix(drive,playing?(quiet?.48:1):0,playing?10:14)
  attack=mix(attack,playing?beat:0,beat>attack?56:15)
  delayed=mix(delayed,attack,17)
  release=mix(release,delayed,13)
  follow=mix(follow,playing&&key>=48?(key-61)/13:0,7)
  const pulses=[delayed,attack,release]
  sing(phase,time,dt,drive,delayed,energy,follow,quiet,action)
  manager.pose(phase,time)
  for(let i=1;i<3;i++){
   const {torso,head,base,arms,forearms}=performers[i]
   const impact=pulses[i],cycle=PI*phase-i*.38
   const sway=sin(cycle*.5+.35*i)
   const pulse=drive*(impact*.84+.16*bass)
   base.rotation.y=[.04,.176,-.265][i]+drive*sway*.086
   torso.position.y=1.12-.10*pulse-.017*drive*(1+cos(cycle*2))
   torso.rotation.x=(i===1?.073:.024)+pulse*.078
   torso.rotation.z=drive*(sway*.059+(i===2?1:-1)*pulse*.033)
   head.rotation.x=.016+pulse*.147+drive*.046*sin(cycle-.4)
   head.rotation.y=drive*(i===1?follow*.24:sin(cycle*.25+i)*.17)
   head.rotation.z=-torso.rotation.z*.52
   if(i===1){
    for(let j=0;j<2;j++){
     arms[j].rotation.z=follow*.17+drive*.067*sin(cycle+j*PI)
     forearms[j].rotation.x=drive*(.054+.22*impact*(.72+.28*cos(cycle+j*PI)))
    }
   }else{
    forearms[0].rotation.x=drive*(.21*sin(2*cycle+.4)+.29*attack-.12)
    forearms[1].rotation.x=drive*(.08*sin(cycle*.5)+.06*follow)
   }
  }
  train.position.x=3.17*sin(time*PI/12-.4)
  updateClock(now)
  set.updateMoon(now,place)
  for(let i=0;i<meters.length;i++){
   const band=i<11?bass:i<22?energy:high
   meters[i].scale.y=.065+drive*(.12+.64*band+.44*attack)*(.6+.37*cos(i*.82+phase*PI))
  }
  setKey(playing?key:-1,dt,attack)
 }
 pose({dt:0,time:0,phase:0,playing:false,beat:0,bass:0,high:0,energy:0,key:-1})
 return {...set,pose,manager}
}

export function mount(cv){
 const scene=band()
 return {...mountScene(cv,scene),select:scene.manager.select}
}
