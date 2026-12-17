import {test} from 'node:test'
import assert from 'node:assert/strict'
import {areas,canStand,floor,height,places,meal,friends} from './layout.js'
import story from './story.json' with {type:'json'}
import na from './duet/na-radio.json' with {type:'json'}
import models from '../../src/actors/models.json' with {type:'json'}

test('Anam seats retain Na and the rose guitarist and the two later stages',()=>{
 const {cast}=story.performance
 assert.deepEqual(cast.map(c=>[c.seat,c.model]),[['left','na-radio-v1'],['right','rose-v1']])
 assert.ok(cast.every(c=>[...models,na].some(m=>m.id===c.model)))
 assert.deepEqual(story.chapters.filter(c=>c.parent==='origin').map(c=>c.id),['band','stream'])
 assert.equal(places.length,5)
 assert.ok(places.every(p=>p.deskX-.61>areas.container.l&&p.deskX+.61<areas.container.r))
 assert.equal(floor(areas.deck.x,areas.deck.z),height.deck)
})
test('stair landing connects to deck and both doors including all four room zones',()=>{
 const index=(x,z)=>x+z*200,seen=new Set(),todo=[[14,35]]
 for(let i=0;i<todo.length;i++){
  const [x,z]=todo[i]
  for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
   const id=index(u,v)
   if(seen.has(id)||!canStand(u/10,v/10))continue
   seen.add(id)
   todo.push([u,v])
  }
 }
 for(const [x,z] of [[-24,16],[-55,-16],[2,-16],[24,-28],[42,-13],[57,-17],[45,11]]){
  assert.ok(seen.has(index(x,z)),[x,z].join(','))
 }
 assert.equal(canStand(0,-4),false)
 assert.equal(canStand(-3,-3),false)
})

test('the supper and four seated friends share the smaller deck and block walking',()=>{
 assert.equal(friends.length,4)
 assert.equal(friends.filter(f=>f.role==='woman').length,2)
 for(const {x,z} of [meal,...friends]){
  assert.equal(floor(x,z),height.deck)
  assert.equal(canStand(x,z),false)
 }
 assert.ok(friends.every(f=>Math.hypot(f.x-meal.x,f.z-meal.z)>.58))
})
