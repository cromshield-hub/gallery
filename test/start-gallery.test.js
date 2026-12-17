import test from 'node:test'
import assert from 'node:assert/strict'
import {galleryArgs} from '../tools/start-gallery.js'

test('전시 ID를 관람 주소로 바꾸고 Vite 인자를 보존한다',()=>{
  assert.deepEqual(galleryArgs([]),[])
  assert.deepEqual(galleryArgs(['preview','--exhibition=christmas'],[{id:'christmas'}]),
    ['preview','--open','/?gallery=christmas'])
  assert.deepEqual(galleryArgs(['--open','/?edit']),['--open','/?edit'])
  for (const id of ['christmas','chagall']) {
    assert.deepEqual(galleryArgs(['--exhibition='+id,'--port','5222']),
      ['--port','5222','--open','/?gallery='+id])
  }
})

test('없는 전시, 중복 선택, 실행 주소 충돌을 알린다',()=>{
  for(const args of [['--exhibition'],['--exhibition=unknown'],['--exhibition=christmas','--exhibition=chagall'],
    ['--exhibition=christmas','--open']]) assert.throws(()=>galleryArgs(args),/--exhibition/)
})

test('도판을 준비한 전시만 바로 열 수 있다',()=>{
  const args = ['--exhibition=rousseau']
  assert.throws(()=>galleryArgs(args,[{id:'rousseau',pending:true}]),/npm run prepare:art/)
  assert.deepEqual(galleryArgs(args,[{id:'rousseau'}]),['--open','/?gallery=rousseau'])
})
