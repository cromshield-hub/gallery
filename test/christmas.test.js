import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {gunzipSync} from 'node:zlib'
import {exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
import {dimensions} from '../src/models/catalogue.js'
import {livingPlan} from '../src/models/living.js'
import {Playback} from '../src/viewmodels/living.js'
import {cycle,due,musicLevel,walkers} from '../src/logic/living.js'
import {animate,joint} from '../src/logic/winterScenes.js'
import {layoutHall,walkingRoute,nearby} from '../src/logic/hall.js'
import {viewpoint} from '../src/logic/installation.js'
import {planTour} from '../src/logic/tour.js'
import {prepare} from '../tools/christmas/desktop.mjs'
import {arrange} from '../tools/christmas/score.mjs'

const read=file=>JSON.parse(readFileSync('public/data/'+file))
const entry=read('galleries/index.json').find(a=>a.id==='christmas')
const {collection,exhibition,rooms}=await exhibitionProject(entry,path=>JSON.parse(readFileSync('public/'+path)))
const bank=['nature','animals','objects','people'].flatMap(dir=>read('sounds/'+dir+'/christmas.json').map(s=>({...s,dir})))
const plans=collection.map(({motion})=>livingPlan(
  read('animations/christmas/'+motion.animation+'/scene.json'),
  read('music/christmas/'+motion.music+'.json'),
  motion.sounds.map(id=>bank.find(s=>s.id===id))))
const clocks=plans.map(p=>new Playback(p,()=>0))
const frame=(vm,t,on=vm.on)=>{
  const draws=[]
  const view=Object.fromEntries(['dot','line','glow','warp','move','skater'].map(kind=>[kind,(...args)=>{
    assert.ok(args.every(a=>typeof a==='string'||Number.isFinite(a)))
    if(kind==='move')assert.ok(vm.plan.scene.masks[args[0]])
    if(['glow','dot','line'].includes(kind)&&args.at(-1)<.001)return
    draws.push([kind,...args.map(v=>typeof v==='number'?(Math.round(v*10000)/10000||0):v)])
  }]))
  animate(vm.plan.scene,t,on,view)
  return draws
}

test('성탄전의 여덟 작품을 입구에서 찾아갈 수 있다',()=>{
  const tour=planTour(exhibition,rooms,collection)
  const hall=layoutHall(rooms,tour,exhibition.layout)
  assert.equal(tour.length,8)
  assert.equal(read('galleries/index.json')[0].id,entry.id)
  assert.equal(entry.cover,'christmas-eve')
  assert.equal(tour[0].art.id,'christmas-eve')
  assert.equal(tour[0].room,rooms[0])
  assert.equal(tour[0].wall,'front')
  assert.equal(hall.mounts[0].z,Math.max(...hall.mounts.map(m=>m.z)))
  assert.equal(rooms.length,4)
  assert.equal(hall.blocks.filter(b=>b.type==='radio').length,1)
  for(const room of rooms)assert.equal(tour.filter(s=>s.room===room).length,2)
  for(const [i,{art}] of tour.entries()){
    assert.ok(art.source.startsWith('https://')&&art.rights&&art.rightsSource)
    assert.equal(dimensions(art).startsWith('전시 크기'),['tomte','santa','christmas-eve'].includes(art.id))
    assert.equal(art.id,art.motion.animation)
    const thumb=readFileSync('public/'+art.image)
    const detail=readFileSync('public/'+art.detail)
    assert.equal(thumb.readUInt16BE(0),0xffd8)
    assert.equal(detail.readUInt16BE(0),0xffd8)
    assert.ok(detail.length>thumb.length)
    for(const [aspect,fov] of [[1.6,61],[.46,86]]){
      const target=viewpoint(hall,i,aspect,fov)
      assert.equal(nearby(hall,target,{x:0,z:-1}),i)
      assert.ok(walkingRoute(hall,{x:-1,z:hall.depth/2-1.1},target).length)
    }
  }
})

test('곡 길이와 실제 오디오 샘플 수, 도슨트 감쇠, 발걸음과 특수 효과가 일치한다',()=>{
  assert.deepEqual(plans.map(p=>p.score.seconds),[120,144,210,120,80,96,168,180])
  assert.deepEqual(plans[6].score.sections.map(s=>s[0]),[0,24,60,96,132,156])
  function duration(path){
    const bytes=readFileSync('public/data/'+path+'.ogg')
    const p=bytes.lastIndexOf('OggS')
    assert.ok(p>0)
    return Number(bytes.readBigUInt64LE(p+6))/bytes.readUInt32LE(bytes.indexOf('vorbis')+11)
  }
  for(const {score,sounds} of plans){
    const notes=arrange(score)
    assert.ok(notes.length>30)
    assert.ok(notes.every(n=>n.time>=0&&n.time+n.length<=score.seconds+.0001&&score.instruments.includes(n.part)),score.id)
    assert.equal(duration('music/christmas/'+score.id),score.seconds)
    for(const sound of sounds)assert.equal(duration('sounds/'+sound.dir+'/'+sound.id),sound.duration)
  }
  const vm=clocks[1]
  const steps=due(vm.events,0,2,vm.on).filter(c=>c.id==='steps')
  assert.equal(steps.length,7)
  assert.deepEqual(steps.filter(c=>c.time<.75).map(c=>c.time),[0,.4])
  for(const w of walkers)assert.ok(steps.find(c=>c.time===w.offset&&c.level===w.gain))
  assert.equal(due(vm.events,0,1,{walk:false}).length,0)
  assert.equal(musicLevel(45.5,clocks[6].on,false),0)
  assert.equal(musicLevel(45.5,{},false),1)
  assert.equal(musicLevel(0,{},true),10**(-12/20))
  assert.equal(clocks[3].on.magic,false)
  assert.ok(!due(clocks[3].events,59,61,clocks[3].on).some(c=>c.id==='chime'))
  assert.deepEqual(joint(0,0,6,0,5,5,1),[3,4])
})

test('효과별 재생, 정지와 원작 감상 중의 시계, 반복 경계',()=>{
  assert.equal(cycle(clocks.map(c=>c.cycle)),10080)
  let now=24
  const state=new Playback(plans[0],()=>now,true)
  now+=10
  assert.equal(state.time,0)
  state.set('paused',false)
  now+=12
  state.set('original',true)
  state.set('hidden',true)
  now+=96
  state.set('original',false)
  assert.equal(state.time,12)
  state.set('hidden',false)
  now+=state.cycle-12
  assert.equal(state.time,0)
  for(const vm of clocks){
    assert.deepEqual(frame(vm,0,{}),[])
    for(const id of Object.keys(vm.on)){
      const on={...vm.on,[id]:false}
      assert.deepEqual(frame(vm,0,on),frame(vm,vm.cycle,on),vm.plan.scene.id+' '+id)
    }
    for(const t of [2.2,15,39,44,62,68,74,84,149,152,155,230]){
      assert.deepEqual(frame(vm,t),frame(vm,t+vm.cycle),vm.plan.scene.id+' '+t)
    }
  }
})

test('Windows 전시용 압축 동작과 원고가 작품별로 복원된다',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'winter-'))
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  await prepare(folder)
  const plan=JSON.parse(readFileSync(join(folder,'plan.json')))
  assert.deepEqual(plan.works.map(w=>w.id),exhibition.tour.map(slot=>slot.work))
  for(const w of plan.works){
    const i=collection.findIndex(art=>art.id===w.id)
    assert.equal(w.animated,true)
    assert.deepEqual(w.story,collection[i].story)
    const dir=join(folder,w.id)
    const spec=JSON.parse(readFileSync(join(dir,'scene.json')))
    assert.equal(spec.cycle,clocks[i].cycle)
    const tracks=readdirSync(dir).filter(p=>p.endsWith('.gz'))
    assert.ok(tracks.length)
    for(const track of tracks){
      const effect=spec.effects.find(e=>track===e.id+'.gz')
      const frames=gunzipSync(readFileSync(join(dir,track)))
      let p=0,n=0
      while(p<frames.length){p+=2+17*frames.readUInt16LE(p);n++}
      assert.equal(p,frames.length)
      assert.equal(n,spec.fps*cycle(effect.periods))
    }
  }
})

test('스케이터가 손을 놓지 않고 매 순간 한쪽 날로 얼음을 딛는다',async()=>{
  const {pose,sub}=await import('../tools/christmas/skating/pose.mjs')
  const {render}=await import('../tools/christmas/skating/render.mjs')
  const length=(a,b)=>Math.hypot(...sub(a,b))
  const folder='animations/christmas/ice/'
  const {fps,seconds,pages,tiles}=read(folder+'glide.json')
  assert.equal(fps*seconds,900)
  assert.equal(tiles.length,1020+(15+12)*fps)
  const sheets=Array.from({length:pages},(_,i)=>{
    const png=readFileSync('public/data/'+folder+'glide-'+i+'.png')
    return [png.readUInt32BE(16),png.readUInt32BE(20)]
  })
  for(const {u,v,w,h,page} of tiles){
    const [width,height]=sheets[page]
    assert.ok(width<=2048&&height<=2048&&u>0&&v>0&&u+w<width&&v+h<height)
  }
  for(let frame=0;frame<fps*seconds;frame++){
    const pair=pose(frame/fps)
    assert.deepEqual(pair[0].arms[0].hand,pair[1].arms[0].hand)
    for(const b of pair){
      assert.ok(b.legs.some(l=>l.ankle[1]===3.25))
      for(const l of b.legs){
        assert.ok(Math.abs(length(l.hip,l.knee)-15.75*b.scale)<1e-6)
        assert.ok(Math.abs(length(l.knee,l.ankle)-15.75*b.scale)<1e-6)
      }
      for(const a of b.arms){
        assert.ok(Math.abs(length(a.elbow,a.root)-9.6)<1e-6)
        assert.ok(Math.abs(length(a.elbow,a.hand)-9.6)<1e-6)
      }
    }
  }
  assert.deepEqual(render(0),render(seconds))
  const score=plans[2].score
  assert.equal(score.bpm*seconds/60,64)
  assert.equal(score.seconds,7*seconds)
  assert.deepEqual(arrange(score).filter(n=>n.part==='piano'&&n.time<4*60/score.bpm).map(n=>n.pitch),[74,72,71,69])
})

test('강아지와 짐꾼은 서로 다른 속도로 돌아오며 발과 짐이 이어진다',async()=>{
  const {dogPose}=await import('../tools/christmas/skating/dog.mjs')
  const {carriers,sub}=await import('../tools/christmas/skating/pose.mjs')
  const {render}=await import('../tools/christmas/skating/render.mjs')
  const {tracks,tiles,fps}=read('animations/christmas/ice/glide.json')
  for(const layer of tracks){
    assert.deepEqual(render(0,layer.scale,0,layer.effect),
      render(layer.count/fps,layer.scale,0,layer.effect))
    assert.equal(tiles.slice(layer.start,layer.start+layer.count).length,layer.count)
  }
  const length=(a,b)=>Math.hypot(...sub(a,b))
  for(let frame=0;frame<15*fps;frame++){
    const t=frame/fps
    const dog=dogPose(t)
    for(const leg of dog.legs){
      assert.ok(leg.paw[1]>=.66)
      assert.ok(Math.abs(length(leg.root,leg.knee)-6.72)<1e-6)
      assert.ok(Math.abs(length(leg.wrist,leg.knee)-6.72)<1e-6)
    }
    const [first,second]=carriers(t)
    assert.ok(length(first.home,second.home)>20)
  }
  assert.ok(dogPose(4.5).head[1]<dogPose(6.5).head[1]-8)
})

test('얼음판의 각 인물과 원경 무리에 독립된 박자와 위치가 있다',async()=>{
  const {spectators,influenceMap,dance}=await import('../src/logic/iceRhythm.js')
  const map=influenceMap(1920,974)
  const seen=new Set()
  for(let i=0;i<map.length;i+=4)if(map[i+1])seen.add(map[i])
  assert.equal(seen.size,spectators.length)
  assert.deepEqual(dance(0),dance(30))
  const motion=Array.from({length:64},(_,i)=>dance(i*60/128))
  for(const [i] of spectators.entries()){
    const offsets=motion.map(row=>row[i])
    assert.ok(offsets.some(([x])=>x<0)&&offsets.some(([x])=>x>0))
    assert.ok(offsets.flat().every(value=>Math.abs(value)<2.6))
  }
})
