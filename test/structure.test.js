import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
import {migrateImages} from '../src/infrastructure/browserLibrary.js'
import {buildScene} from '../src/logic/scene.js'
import {reorder,hang} from '../src/viewmodels/studio.js'

const read=path=>JSON.parse(readFileSync('public/'+path,'utf8'))
const entries=read('data/galleries/index.json')

test('전시별 공간, 이미지, 작품 ID와 원고가 독립적으로 연결된다',async()=>{
  for(const entry of entries){
    const show=read(entry.path)
    const space=read(show.space)
    const scripts=read(show.docent)
    const catalogue=read(show.collection)
    assert.deepEqual(Object.keys(scripts).sort(),catalogue.map(a=>a.id).sort())
    const loaded=await exhibitionProject(entry,read)
    const scene=buildScene(loaded)
    assert.equal(scene.width,space.layout.width)
    assert.equal(scene.works.length,show.tour.length)
    for(const art of catalogue){
      assert.equal('guide' in art,false)
      assert.ok(art.image.startsWith('data/artworks/'))
      assert.ok(art.imageUrl || existsSync('public/'+art.image))
      assert.deepEqual(loaded.collection.find(a=>a.id===art.id).guide,scripts[art.id].guide)
    }
  }
})

test('편집실에서 순서만 바꾸거나 벽을 맞교환해도 작가와 원고는 보존된다',async()=>{
  const project=await exhibitionProject(entries[0],read)
  const before=structuredClone(project)
  const tour=project.exhibition.tour
  reorder(tour,0,1)
  assert.deepEqual(tour[1],before.exhibition.tour[0])
  const {room,wall}=tour[0]
  hang(tour,1,room,wall)
  assert.equal(tour[0].wall,before.exhibition.tour[0].wall)
  assert.deepEqual(project.collection,before.collection)
  assert.doesNotThrow(()=>buildScene(project))
})

test('기존 초안의 옛 경로만 바꾸고 개인 사진과 수정한 문장은 보존한다',async()=>{
  const original=await exhibitionProject(entries.find(e=>e.id==='chagall'),read)
  const draft=structuredClone(original)
  const [violin,photo]=draft.collection
  violin.image='art/violin.png'
  delete violin.motion
  violin.guide=['직접 쓴 문장']
  photo.image='data:image/png;base64,custom'
  migrateImages(draft,original)
  assert.equal(violin.image,original.collection[0].image)
  assert.equal(violin.motion,'waltz.html')
  assert.equal(photo.image,'data:image/png;base64,custom')
  assert.deepEqual(violin.guide,['직접 쓴 문장'])
})

test('Unity 파일과 폴더의 메타데이터가 유지되고 모델, 로직, 화면 상태는 Unity에 의존하지 않는다',()=>{
  const root='unity/Assets/Gallery'
  const ids=new Set()
  for(const path of readdirSync(root,{recursive:true})){
    if(path.endsWith('.meta'))continue
    const file=root+'/'+path
    const guid=readFileSync(file+'.meta','utf8').match(/^guid: ([a-f0-9]{32})/m)?.[1]
    assert.ok(guid && !ids.has(guid),file)
    ids.add(guid)
    if(path.endsWith('.asmdef')){
      const assembly=JSON.parse(readFileSync(file,'utf8'))
      if(assembly.name!=='Gallery.Presentation')assert.ok(assembly.noEngineReferences)
    }
  }
})
