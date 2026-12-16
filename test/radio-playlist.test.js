import test from 'node:test'
import assert from 'node:assert/strict'
import {startPlaylist,skipUnavailable} from '../tools/radio/playlist.js'

test('셔플 시작은 섞인 목록의 첫 곡부터, 일반 재생은 준비한 곡부터 시작한다',()=>{
 const calls=[]
 const player={setShuffle:on=>calls.push(on),playVideoAt:i=>calls.push(i),playVideo:()=>calls.push('play')}
 startPlaylist(player,true)
 assert.deepEqual(calls,[true,0])
 startPlaylist(player,false)
 assert.deepEqual(calls,[true,0,'play'])
})

function simulate(t){
 t.mock.timers.enable({apis:['setTimeout']})
 const state={index:0,visible:true,next:0}
 const player={
  getPlaylist:()=>['a','b','c'],
  getPlaylistIndex:()=>state.index,
  nextVideo:()=>{state.next++;state.index++}
 }
 const queue=skipUnavailable(player,(text,error)=>state.stopped=!!error,()=>state.visible)
 return {state,queue,wait:()=>t.mock.timers.tick(1000)}
}

test('비공개와 외부 재생 제한 오류는 한 곡씩만 넘기며 마지막 곡에서 멈춘다',t=>{
 const {state,queue,wait}=simulate(t)
 assert.ok(queue.error(100))
 assert.ok(queue.error(100))
 wait()
 assert.equal(state.next,1)
 queue.error(101)
 wait()
 assert.equal(state.next,2)
 queue.error(150)
 wait()
 assert.equal(state.next,2)
 assert.equal(state.stopped,true)
})

test('유튜브가 먼저 넘어가거나 사용자가 중지한 경우 다음 곡을 건너뛰지 않는다',t=>{
 const {state,queue,wait}=simulate(t)
 queue.error(150)
 state.index++
 wait()
 queue.reset()
 queue.error(5)
 queue.cancel()
 wait()
 queue.reset()
 queue.error(100)
 state.visible=false
 wait()
 assert.equal(state.next,0)
})

test('설정 오류나 공유 링크 대기 상태에서는 재생을 강행하지 않는다',t=>{
 const {state,queue,wait}=simulate(t)
 for(const code of [2,153,undefined])assert.equal(queue.error(code),false)
 state.visible=false
 assert.equal(queue.error(101),false)
 wait()
 assert.equal(state.next,0)
})
