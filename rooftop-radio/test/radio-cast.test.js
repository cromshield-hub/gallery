import test from 'node:test'
import assert from 'node:assert/strict'
import {casting} from '../src/actors/cast.js'
import {concept} from '../src/big/stage.js'
import {band} from '../src/stage.js'

test('같은 모델의 선택을 건반과 보컬에서 별도로 저장하고 늦게 도착한 설정이 사용자 선택을 덮지 않는다',async()=>{
 const saved=new Map()
 const db={async load(models,role){return saved.get(role)},async save(role,id){saved.set(role,id)}}
 const piano=casting('piano.melody','rose-v1',db)
 const vocal=casting('band.vocal','original',db)
 assert.ok(piano.choose('mint-v1'))
 assert.ok(vocal.choose('rose-v1'))
 await Promise.all([piano.ready,vocal.ready])
 assert.equal(vocal.selected.id,'rose-v1')
 assert.ok(!piano.choose('original'))
 const restored=casting('piano.melody','rose-v1',db)
 await restored.ready
 assert.equal(restored.selected.id,'mint-v1')
 const fallback=casting('band.vocal','original',{async load(){throw Error('no storage')}})
 await fallback.ready
 assert.equal(fallback.selected.id,'original')
})

test('기존 겨울 인물 두 명의 구성과 동작은 교체 전후에 유지된다',()=>{
 const show=concept()
 show.select('mint-v1')
 const before=show.performers.slice()
 const geometry=before.map(actor=>{
  let vertices=0,joints=0
  actor.root.traverse(g=>{joints++;vertices+=g.userData.p.length/3})
  return [actor.model.id,vertices,joints]
 })
 assert.deepEqual(geometry,[['ruby-v1',60408,22],['mint-v1',55872,22]])
 show.pose({time:1,songTime:4})
 const position=before[1].legs[0].ankle.position.clone()
 show.select('rose-v1')
 show.pose({time:1,songTime:4})
 assert.deepEqual(show.performers[1].legs[0].ankle.position,position)
 assert.equal(before[1].root.visible,false)
 show.select('mint-v1')
 assert.equal(before[1],show.performers[1])
 assert.equal(before[1].root.visible,true)
})

test('동일한 세 모델이 청계천과 옥상에서 각각 다른 소품과 20개 보컬 안무를 사용한다',()=>{
 const piano=concept(),roof=band()
 assert.ok(roof.performers[0].base.visible)
 for(const id of ['ruby-v1','mint-v1','rose-v1']){
  if(id!=='ruby-v1')piano.select(id)
  const dancer=piano.performers[id==='ruby-v1'?0:1]
  assert.ok(roof.manager.select(id))
  const {body,mic}=roof.manager.current
  assert.equal(body.model,dancer.model)
  assert.notEqual(body.root,dancer.root)
  assert.equal(mic.parent,body.arms[1].hand)
  assert.equal(roof.performers[0].base.visible,false)
  for(let i=0;i<80*8;i++){
   const phase=i/8
   roof.pose({dt:.055,time:phase*.44,phase,energy:.73,playing:true,key:67,beat:.49,bass:.5,high:.5,quiet:false})
   mic.updateWorldMatrix(true,false)
   assert.ok(mic.matrixWorld.elements.every(Number.isFinite))
   for(const leg of body.legs)assert.ok(leg.ankle.position.y>=0)
  }
 }
 assert.ok(roof.manager.select('original'))
 assert.ok(roof.performers[0].base.visible)
 assert.equal(roof.manager.current,undefined)
})
