import {test} from 'node:test'
import assert from 'node:assert/strict'
import {starters,vocabulary,wordChain} from '../tools/christmas/eve/wordChain.js'

test('모든 첫 낱말에서 글자패로 이어 갈 수 있고 같은 말을 다시 내지 않는다',()=>{
  for(const w of vocabulary)assert.match(w,/^[가-힣]{3}$/)
  for(const start of starters)for(let seed=0;seed<15;seed++){
    let state=seed+1
    const game=wordChain(start,()=>((state=state*16807%2147483647)/2147483647))
    for(let n=1;n<=5;n++){
      const {letters,hint}=game.rack()
      assert.equal(hint[0],game.history.at(-1)[2])
      assert.equal(letters.length,6)
      for(const c of hint.slice(1)){
        assert.ok(letters.includes(c))
        letters.splice(letters.indexOf(c),1)
      }
      const result=game.play(hint)
      assert.equal(game.stars,n)
      assert.equal(new Set(game.history).size,game.history.length)
      if(result.won){assert.ok(game.over);break}
      assert.equal(result.turns.length,4)
      assert.equal(result.turns[0][0],hint[2])
      for(let i=1;i<game.history.length;i++)assert.equal(game.history[i][0],game.history[i-1][2])
    }
    assert.ok(game.over)
  }
})
test('세 글자와 첫 음절을 확인하고 낱말장 밖의 말만 기회를 차감한다',()=>{
  const g=wordChain()
  assert.match(g.play('눈').error,/세 글자/)
  assert.match(g.play('가로수').error,/첫 글자/)
  assert.equal(g.misses,0)
  for(let i=0;i<3;i++)assert.ok(g.play('이힣힣').error)
  assert.equal(g.over,true)
  assert.ok(g.play('이야기').error)
  assert.deepEqual(g.history,['눈송이'])
})
test('한글을 정규화하고 이어갈 말이 없으면 먼저 끝난다',()=>{
  const g=wordChain()
  assert.equal(g.play('이야기'.normalize('NFD')).turns[0][0],'기')
  const other=wordChain('눈썰매')
  assert.equal(other.play('매운탕').won,true)
})
