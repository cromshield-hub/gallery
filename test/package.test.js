import test from 'node:test'
import assert from 'node:assert/strict'
import {packageUnity} from '../tools/package-unity.js'
import {mkdirSync,mkdtempSync,readdirSync,rmSync,writeFileSync,truncateSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

test('Unity 배포는 허용한 파일만 복사하고 변조, 누락, 잘못된 WASM을 거부한다', t => {
  const cwd = mkdtempSync(join(tmpdir(),'gallery-package-'))
  t.after(() => rmSync(cwd,{recursive:true,force:true}))
  const run = flag => packageUnity(cwd,flag)
  const build = join(cwd,'build/Unity/Build')
  mkdirSync(build,{recursive:true})
  const files = ['Unity.data','Unity.framework.js','Unity.loader.js','Unity.wasm']
  for (const file of [...files,'debug.txt']) writeFileSync(join(build,file),'test')
  assert.throws(() => run('--stage'),/Invalid Unity/)
  // An empty WebAssembly module tests the packager only.
  writeFileSync(join(build,'Unity.wasm'),Buffer.from('0061736d01000000','hex'))
  truncateSync(join(build,'Unity.data'),100*1024*1024+1)
  assert.throws(() => run('--stage'),/100 MiB/)
  writeFileSync(join(build,'Unity.data'),'test')
  run('--stage')
  run('--published')
  assert.deepEqual(readdirSync(join(cwd,'dist/Unity/Build')).sort(),files)
  writeFileSync(join(cwd,'release/Unity/Unity.data'),'changed')
  assert.throws(() => run('--published'),/Checksum mismatch/)
  rmSync(join(cwd,'release/Unity/Unity.data'))
  assert.throws(() => run('--published'),/ENOENT/)
})
