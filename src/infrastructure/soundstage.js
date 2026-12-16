import {decode} from './living.js'
import {due,musicLevel} from '../logic/living.js'

function gain(context,target,level){
  const node=context.createGain()
  node.gain.value=level
  node.connect(target)
  return node
}
export function createSoundstage(visit){
  let context,entrance
  const levels={music:.72,ambient:.62,action:.76,docent:1}
  function unlock(){
    if(!window.AudioContext)return
    context??=new AudioContext()
    if(context.state==='suspended')context.resume().catch(()=>{})
    return context
  }
  function hush(){
    if(!entrance)return
    entrance.gain.setTargetAtTime(0,context.currentTime,.12)
    entrance=null
  }
  function welcome(){
    if(visit.atWork||entrance||!unlock()||document.hidden)return
    entrance=gain(context,context.destination,.019*levels.music)
    let offset=0
    for(const [pitch,length] of [[67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3]]){
      const when=context.currentTime+offset
      const note=context.createOscillator()
      note.frequency.value=440*2**((pitch-57)/12)
      const envelope=gain(context,entrance,0)
      envelope.gain.setValueAtTime(0,when)
      envelope.gain.linearRampToValueAtTime(1,when+.015)
      envelope.gain.exponentialRampToValueAtTime(.0001,when+3)
      note.connect(envelope)
      note.start(when)
      note.stop(when+3)
      offset+=length
    }
  }
  for(const type of ['pointerdown','keydown'])window.addEventListener(type,welcome,{once:true})
  visit.addEventListener('change',()=>{if(visit.atWork)hush()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()})
  return {levels,unlock(){hush();return unlock()}}
}

export async function soundtrack(ctx,vm,visit,signal){
  if(!ctx)return
  const {sounds,score}=vm.plan
  const [music,...clips]=await Promise.all(['data/music/christmas/'+score.id+'.ogg',...sounds.map(s=>s.url)].map(url=>decode(ctx,url,signal)))
  if(signal.aborted)return
  const output=gain(ctx,ctx.destination,0)
  const groups=Object.fromEntries(['music','ambient','action'].map(key=>[key,gain(ctx,output,0)]))
  const active=new Set()
  function play(buffer,group,at,volume,rate=1,loop=false,offset=0){
    const node=ctx.createBufferSource()
    node.buffer=buffer
    node.playbackRate.value=rate
    node.loop=loop
    node.connect(gain(ctx,groups[group],volume))
    node.start(at,offset)
    active.add(node)
    node.onended=()=>active.delete(node)
  }
  let next
  function silence(tail=0){
    const now=ctx.currentTime
    output.gain.cancelScheduledValues(now)
    output.gain.setTargetAtTime(0,now,tail?tail/5:.009)
    for(const node of active)node.stop(now+(tail||.045))
    active.clear()
    next=undefined
  }
  function tick(){
    if(!vm.running){
      if(next!==undefined)silence()
      return
    }
    const now=ctx.currentTime,t=vm.elapsed
    if(next===undefined){
      next=t
      output.gain.setTargetAtTime(1,now,.04)
      play(music,'music',now,1,1,true,t%score.seconds)
    }
    for(const [group,bus] of Object.entries(groups)){
      const fade=group==='music'?musicLevel(vm.time,vm.on,visit.playing):1
      bus.gain.setTargetAtTime(vm.levels[group]*fade,now,.045)
    }
    const until=t+.13
    for(const cue of due(vm.events,Math.max(next,t-.08),until,vm.on)){
      const i=sounds.findIndex(s=>s.id===cue.id)
      const {period,gain}=sounds[i]
      play(clips[i],period?'ambient':'action',now+Math.max(0,cue.time-t),gain*cue.level,cue.rate)
    }
    next=until
  }
  const timer=setInterval(tick,60)
  signal.addEventListener('abort',()=>{
    clearInterval(timer)
    silence(vm.running&&score.id==='chorale'?4:0)
  },{once:true})
  tick()
  return tick
}
