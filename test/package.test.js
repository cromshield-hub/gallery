import test from 'node:test'
import assert from 'node:assert/strict'
import {packageUnity} from '../tools/package-unity.js'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync,truncateSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const files = ['Unity.data','Unity.framework.js','Unity.loader.js','Unity.wasm']

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'gallery-package-'))
  t.after(() => rmSync(cwd,{recursive:true,force:true}))
  const build = join(cwd,'build/Unity/Build')
  const staged = join(cwd,'build/release/Unity')
  const release = join(cwd,'release/Unity')
  const dist = join(cwd,'dist/Unity/Build')
  mkdirSync(build,{recursive:true})
  mkdirSync(join(cwd,'unity/ProjectSettings'),{recursive:true})
  writeFileSync(join(cwd,'unity/ProjectSettings/ProjectVersion.txt'),'m_EditorVersion: 6000.7.0f1\n')
  for (const file of [...files,'debug.txt']) writeFileSync(join(build,file),'test')
  writeFileSync(join(build,'Unity.data'),'UnityFS\0\0\0\0\x095.x.x\0'+'6000.7.0f1\0')
  writeFileSync(join(build,'Unity.wasm'),Buffer.from('0061736d01000000','hex'))
  return {cwd,build,staged,release,dist}
}

test('Unity 후보는 공개본을 건드리지 않고 지정한 버전과 네 파일만 허용한다',async t => {
  const {cwd,build,staged,release,dist} = fixture(t)
  await packageUnity(cwd,'--stage')
  assert.equal(existsSync(release),false)
  assert.deepEqual(readdirSync(staged).sort(),[...files,'sha256.json'])
  await packageUnity(cwd)
  assert.deepEqual(readdirSync(dist).sort(),files)
  truncateSync(join(build,'Unity.loader.js'),100*1024*1024+1)
  await assert.rejects(packageUnity(cwd,'--stage'),/100 MiB/)
  writeFileSync(join(build,'Unity.loader.js'),'test')
  writeFileSync(join(cwd,'unity/ProjectSettings/ProjectVersion.txt'),'m_EditorVersion: 6000.3.8f1')
  await assert.rejects(packageUnity(cwd,'--stage'),/Expected Unity/)
  writeFileSync(join(build,'Unity.wasm'),'invalid')
  await assert.rejects(packageUnity(cwd,'--stage'),/Invalid Unity/)
})

test('기존 저장소 플레이어도 해시 불일치와 누락을 거부한다',async t => {
  const {cwd,staged,release} = fixture(t)
  await packageUnity(cwd,'--stage')
  cpSync(staged,release,{recursive:true})
  const path = join(release,'sha256.json')
  const manifest = JSON.parse(readFileSync(path))
  delete manifest.tag
  writeFileSync(path,JSON.stringify(manifest))
  await packageUnity(cwd,'--published')
  writeFileSync(join(release,'Unity.data'),'changed')
  await assert.rejects(packageUnity(cwd,'--published'),/Checksum mismatch/)
  rmSync(join(release,'Unity.data'))
  await assert.rejects(packageUnity(cwd,'--published'),/ENOENT/)
})

test('GitHub Release는 고정 태그에서 가져와 네 해시가 모두 맞을 때만 복사한다',async t => {
  const {cwd,staged,release,dist} = fixture(t)
  mkdirSync(release,{recursive:true})
  await packageUnity(cwd,'--stage')
  const path = join(release,'sha256.json')
  cpSync(join(staged,'sha256.json'),path)
  const manifest = JSON.parse(readFileSync(path))
  assert.match(manifest.tag,/^unity-[a-f0-9]{16}$/)
  const download = async url => {
    const file = url.split('/').at(-1)
    assert.equal(url,'https://github.com/cromshield-hub/gallery/releases/download/'+manifest.tag+'/'+file)
    return new Response(readFileSync(join(staged,file)))
  }
  await assert.rejects(packageUnity(cwd,'--published',async()=>new Response(null,{status:404})),/HTTP 404/)
  await assert.rejects(packageUnity(cwd,'--published',async()=>new Response('changed')),/Checksum mismatch/)
  assert.equal(existsSync(dist),false)
  await packageUnity(cwd,'--published',download)
  assert.deepEqual(readdirSync(dist).sort(),files)
  for (const file of files) assert.deepEqual(readFileSync(join(dist,file)),readFileSync(join(staged,file)))
  writeFileSync(path,JSON.stringify({...manifest,tag:'../latest'}))
  await assert.rejects(packageUnity(cwd,'--published',download),/Invalid Unity release tag/)
})
