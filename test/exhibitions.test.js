import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {exhibitionProject,buildScene} from '../src/infrastructure/exhibitionRepository.js'
import {addArtwork,newArtwork} from '../src/models/catalogue.js'
import {withDocents,exportDocents} from '../src/models/docent.js'
import {openPack,makePack,checkProject} from '../src/logic/exhibitionPack.js'
import {layoutHall,walkingRoute,walkable} from '../src/logic/hall.js'
import {planTour} from '../src/logic/tour.js'
import {viewpoint} from '../src/logic/installation.js'
import {writeExhibition} from '../tools/desktop/portable.mjs'
import {staticFile} from '../tools/serve-gallery.mjs'

const read=name=>JSON.parse(readFileSync('public/'+name))
const entries=read('data/galleries/index.json')
const get=id=>exhibitionProject(entries.find(e=>e.id===id),read)
const embed=a=>'data:image/png;base64,'+readFileSync('public/'+a.image).toString('base64')
const sample=async()=>{
  const p=await get('chagall')
  p.rooms=p.rooms.slice(0,1)
  p.collection=p.collection.slice(0,1)
  p.exhibition.tour=p.exhibition.tour.slice(0,1)
  return p
}

test('같은 플레이어 규격으로 두 전시를 읽고 공간과 원고를 분리한다',async()=>{
  for(const id of ['chagall','rousseau'])assert.equal(checkProject(await get(id)).works.length,6)
  const original=await sample()
  const files={show:{...original.exhibition,space:'rooms',collection:'works',docent:'script'},
    rooms:original.rooms,works:original.collection,script:{violin:{guide:['새 문장'],story:['긴 이야기'],question:'질문',answer:['답']}}}
  const changed=await exhibitionProject({path:'show'},key=>structuredClone(files[key]))
  assert.equal(changed.collection[0].guide[0],'새 문장')
  assert.notDeepEqual(changed.collection,original.collection)
  assert.deepEqual(buildScene(changed),buildScene(original))
})

test('전시 파일 한 개로 웹과 Windows 홀, 이미지, 해설을 복원한다',async t=>{
  const original=await sample()
  original.exhibition.layout={width:29,pitch:22,staggered:false}
  const pack=await makePack(original,embed)
  assert.equal(original.collection[0].image,'data/artworks/chagall-studies/images/violin.png')
  assert.equal(pack.exhibition.space,undefined)
  const restored=openPack(JSON.parse(JSON.stringify(pack)))
  const scene=buildScene(restored)
  assert.equal(scene.width,29)
  assert.equal(scene.depth,22)
  assert.equal(scene.bays[0].offset,0)
  assert.ok(!JSON.stringify(scene).includes('base64'))
  assert.deepEqual(await exhibitionProject({path:'one'},()=>pack),restored)
  const dir=mkdtempSync(join(tmpdir(),'river-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plan=writeExhibition(pack,dir)
  const work=plan.works[0]
  assert.deepEqual(plan.blocks,scene.blocks)
  assert.deepEqual(work.guide,original.collection[0].guide)
  assert.equal(work.original,false)
  assert.equal(work.byline,original.collection[0].credit)
  assert.deepEqual(readFileSync(join(dir,work.image)),readFileSync('public/data/artworks/chagall-studies/images/violin.png'))
})

test('구역이 가득 차면 새 구역을 만들고 홀 모양에 맞는 동선을 계산한다',async()=>{
  const project=await sample()
  const {exhibition,rooms,collection}=project
  for(let i=1;i<6;i++)addArtwork(project,{...collection[0],id:'added-'+i})
  assert.equal(rooms.length,2)
  rooms[1].bench=false
  for(const pitch of [18,24])for(const staggered of [true,false]){
    const tour=planTour(exhibition,rooms,collection)
    const hall=layoutHall(rooms,tour,{width:24,pitch,staggered})
    assert.equal(hall.blocks.filter(b=>b.type==='bench').length,Number(staggered))
    for(let i=0;i<6;i++){
      const point=viewpoint(hall,i,.46,86)
      assert.ok(walkable(hall,point.x,point.z))
      assert.ok(walkingRoute(hall,{x:-1.5,z:hall.depth/2-1.1},point).length)
    }
  }
})

test('빈 원고와 잘못된 공간 치수, 외부 이미지 참조를 거부한다',async()=>{
  const p=await sample()
  const pack=await makePack(p,embed)
  pack.collection[0].image='https://example.invalid/fake.png'
  assert.throws(()=>openPack(pack),/JPG/)
  p.exhibition.layout={width:5}
  assert.throws(()=>checkProject(p),/홀 폭/)
  p.collection[0]=newArtwork('violin','교체 그림','photo.jpg')
  assert.throws(()=>checkProject(p),/해설/)
  assert.equal(p.collection[0].reference,undefined)
})

test('로컬 플레이어는 전시 디렉터리 밖의 파일을 제공하지 않는다',async()=>{
  assert.equal((await staticFile('public','/data/galleries/index.json')).type,'application/json')
  await assert.rejects(staticFile('public','/..%2Fpackage.json'))
  await assert.rejects(staticFile('public','/%5C..%5Cpackage.json'))
})

test('원고 일부 교체는 작품 ID만 사용하고 오류가 있으면 원본을 유지한다',async()=>{
  const {collection}=await get('chagall')
  const scripts=structuredClone(exportDocents(collection.slice(0,1)))
  scripts.violin.guide=['다른 해설']
  scripts.violin.title='바뀌면 안 되는 제목'
  const after=withDocents(collection,scripts,true)
  assert.equal(after[0].title,collection[0].title)
  assert.equal(after[0].guide[0],'다른 해설')
  assert.equal(after[1],collection[1])
  assert.throws(()=>withDocents(collection,{...scripts,night:{answer:[]}},true),/문답/)
  assert.throws(()=>withDocents(collection,{monkeys:scripts.violin},true),/없는 작품/)
  assert.notEqual(collection[0].guide[0],'다른 해설')
})
