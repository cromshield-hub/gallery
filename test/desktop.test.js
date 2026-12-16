import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {desktopPlan} from '../tools/desktop/catalogue.mjs'

import {planTour} from '../src/logic/tour.js'
import {layoutHall} from '../src/logic/hall.js'
import {scenePlan} from '../src/logic/scene.js'
import {pcm,pronunciation} from '../tools/desktop/speech.mjs'

const data = path => JSON.parse(readFileSync(path,'utf8'))
import {exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
const {exhibition:gallery,rooms,collection}=await exhibitionProject({path:'data/galleries/chagall.json'},p=>data('public/'+p))
const tour=planTour(gallery,rooms,collection)
const buildPlan=()=>scenePlan(layoutHall(rooms,tour),tour,gallery.title)
const plan=buildPlan()
const text=data('tools/data/private/chagall/docent.ko.json')
const sources=data('tools/data/private/chagall/sources.json')

test('Windows용 도록의 치수와 해설이 작품 ID를 따라간다',()=>{
  const ordered={...plan,works:plan.works.toReversed()}
  const actual=desktopPlan(ordered,collection,text,sources,()=>true)
  for (const w of actual.works) {
    const a=collection.find(v=>v.id===w.id)
    assert.equal(w.title,a.reference)
    assert.equal(w.image,w.id+'.png')
    assert.equal(w.w,a.widthCm/100)
    assert.equal(w.h,a.heightCm/100)
    assert.ok(w.original && w.question && w.guide.length>=2 && w.story.length>=5 && w.answer.length)
    assert.ok(w.source.startsWith('https://'))
    assert.doesNotMatch(w.guide.concat(w.story,w.answer).join(' '),/습작/)
  }
})
test('개별 이미지 누락 시 습작 라벨과 습작 해설을 함께 사용한다',()=>{
  const actual=desktopPlan(plan,collection,text,sources,id=>id!=='violin')
  const missing=actual.works.find(v=>v.id==='violin')
  const a=collection.find(v=>v.id===missing.id)
  assert.equal(missing.original,false)
  assert.equal(missing.title,a.title)
  assert.equal(missing.image,a.image)
  assert.match(missing.credit,/AI 습작/)
  assert.deepEqual(missing.guide,a.guide)
  assert.equal(actual.works.filter(w=>w.original).length,5)
  assert.deepEqual(plan,buildPlan())
})

test('연도와 치수를 한국어로 읽고 자막은 그대로 둔다',()=>{
  assert.equal(pronunciation('1912년, 1938년, 1950년'),'천구백십이 년, 천구백삼십팔 년, 천구백오십 년')
  assert.equal(pronunciation('이 미터 삼십오 센티미터'),'이 미터, 삼십오 센티미터')
})
test('음성은 모노 22050 Hz로 재생하며 무음과 손상된 파일을 거부한다',()=>{
  const tone=Float32Array.from({length:44100},(_,i)=>.3*Math.sin(2*Math.PI*440*i/44100))
  const out=pcm(tone,44100)
  assert.equal(out.length,44100)
  assert.equal(out.readInt16LE(0),0)
  assert.equal(out.readInt16LE(out.length-2),0)
  assert.throws(()=>pcm(new Float32Array(44100),44100),/silent/)
  tone[28000]=NaN
  assert.throws(()=>pcm(tone,44100),/Invalid/)
})
