import {deck} from './deck.mjs'
// Concert pitch, MIDI note / quarter-note length. The arrangements use no
// recorded performances. A zero pitch leaves the specified space in a phrase.
const silent=[
  [67,1.5],[69,.5],[67,1],[64,3],[67,1.5],[69,.5],[67,1],[64,3],
  [74,2],[74,1],[71,3],[72,2],[72,1],[67,3],
  ...Array(2).fill([[69,2],[69,1],[72,1.5],[71,.5],[69,1],[67,1.5],[69,.5],[67,1],[64,3]]).flat(),
  [74,2],[74,1],[77,1.5],[74,.5],[71,1],[72,3],[76,3],[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1],[60,6]
]
const footprints=[[50,1],[52,.5],[53,2],[0,2.5],[50,1],[52,.5],[53,1],[57,1.5],[55,2],[53,2],[52,1],[0,1]]
const even=(notes,length)=>notes.map(n=>[n,length])
const bells=[...even([64,64],1),[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],
  ...even([65,65,65,65,65,64,64,64],1),[64,1],[62,1],[62,1],[64,1],[62,2],[67,2]]
const wish=[[60,1],[65,1],...even([65,67,65,64],.5),[62,1],[62,1],[62,1],[67,1],
  ...even([67,69,67,65],.5),[64,1],[60,1],[60,1],[69,1],...even([69,70,69,67],.5),[65,1],[62,1],
  ...even([60,60,62,67,64],1),[65,3]]
const sugar=even([76,0,79,78,79,0,78,0,79,78,79,0,78,0,79,0,83,81,79,78,76,0,74,0,72,0,71,0,70,0,71,0],.5)
const jesu=even([67,69,71,74,72,72,76,74,74,79,78,79,74,71,67,69,71,72,74,76,74,72,71,69,71,67,66,67,69,71,62,66,69,72,71,69],1/3)
const snow=even([62,64,65,69,70,69,65,64,62,0,57,60,62,65,64,0],1.5)

export function arrange(score) {
  const {id,bpm,seconds}=score, beat=60/bpm, notes=[]
  const end=seconds/beat
  function play(part,pitch,at,length,level=.55,pan=0){
    if(pitch && at<end)notes.push({part,pitch,time:at*beat,length:Math.min(end-at,length)*beat,level,pan})
  }
  function phrase(start,stop,pattern,part,shift=0,level=.6,pan=.12){
    let t=start,i=0
    while(t<stop-1e-6){
      const [n,d]=pattern[i++%pattern.length]
      if(n)play(typeof part==='function'?part(t):part,n+shift,t,Math.min(d,stop-t),level,pan)
      t+=d
    }
  }
  function bass(start,stop,part,roots,meter,level=.24,plucked=false){
    for(let t=start,i=0;t<stop;t+=meter,i++){
      const n=roots[i%roots.length]
      play(part,n,t,plucked?.55:meter*.94,level,-.35)
      if(plucked)for(let j=1;j<meter;j++)play(part,n+(j%2?7:12),t+j,.45,level*.65,.3)
    }
  }
  switch(id){
    case 'footprints':
      phrase(0,96,footprints,'felt')
      phrase(16,76,[[57,5],[58,4],[55,4],[53,3],[52,5],[50,3]],'viola',0,.16,-.35)
      bass(0,96,'felt',[38,38,41,43,38,36],8,.23)
      break
    case 'snowfall':
      phrase(0,60,snow,'flute')
      phrase(60,84,silent.map(([n,d])=>[n===71?70:n===67?65:n,d]),'koto',2)
      phrase(84,144,snow,'flute',0,.48)
      bass(0,144,'felt',[38,41,43,45],6)
      phrase(0,144,even([50,57,62,0,53,60,65,0],1.5),'koto',0,.25,-.36)
      break
    case 'deck':
      deck(score,play)
      break
    case 'sugar':
      phrase(0,144,sugar,'celesta')
      bass(0,144,'pizz',[40,47,40,45,43,35,40,35],2,.32,true)
      phrase(16,144,[[79,2],[78,2],[79,2],[0,10]],'glock',12,.14,-.4)
      for(let t=8;t<144;t+=16)play('bell',95,t,2,.21)
      break
    case 'jingle':
      phrase(0,64,bells,'box')
      phrase(64,88,silent,'box',12,.4)
      phrase(88,120,bells,'box')
      phrase(120,128,[[67,1],[67,1],[65,1],[62,1],[60,4]],'box')
      bass(0,128,'bass',[36,36,36,36,41,36,43,43],4,.32,true)
      phrase(0,128,even([48,0,55,52,53,52,50,55],1),'bassoon',0,.26,-.3)
      for(let t=.5;t<128;t+=1)play('bells',94,t,.25,.1)
      break
    case 'wish':
      phrase(0,144,wish,t=>t%48<24?'clarinet':'violin')
      bass(0,144,'guitar',[41,46,43,48,45,46,48,41],3,.35,true)
      bass(24,144,'cello',[41,46,43,48,45,46,48,41],3)
      phrase(48,96,wish,'viola',-12,.16,-.42)
      phrase(96,144,wish,'felt',12,.18,-.27)
      break
    case 'silent': {
      const lead=t=>score.sections.filter(([start])=>t>=start).at(-1)[1]
      phrase(0,168,silent,t=>lead(t)==='quartet'?'violin':lead(t),0,.63)
      const roots=[36,36,43,36,41,36,41,36,43,36,43,36]
      bass(24,156,'cello',roots.slice(4).concat(roots.slice(0,4)),6,.22)
      phrase(60,132,silent.slice(-7).concat(silent),'viola',-12,.18,-.4)
      bass(96,132,'felt',[41,36,41,36,43,36],6,.29,true)
      phrase(96,132,silent.slice(14),'violin',-12,.14,.48)
      phrase(132,156,[[55,6],[60,6],[55,6],[52,6]],'choir',0,.22,-.32)
      break
    }
    case 'chorale':
      phrase(0,132,jesu,t=>t%48<24?'organ':'oboe')
      bass(0,132,'cello',[43,48,47,45,43,38,43,38],3)
      phrase(48,132,even([59,60,62,59,55,57,59,57],3),'choir',0,.2,-.4)
      phrase(132,148,footprints,'felt')
      phrase(148,166,silent,'organ')
      for(const n of [36,48,55,60,64,72])play('organ',n,166,7,.19)
      break
    default: throw Error('Unknown score '+id)
  }
  return notes
}
