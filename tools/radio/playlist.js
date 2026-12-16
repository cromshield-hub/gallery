// Shuffling alone keeps the cued song. Start at zero in the new order so
// the first track is random too, with the whole playlist still ahead.
export function startPlaylist(player,shuffle){
 if(shuffle){
  player.setShuffle(true)
  player.playVideoAt(0)
 }else player.playVideo()
}

// Give YouTube time to advance on its own. Only retry individual video
// errors, never player configuration, autoplay or connectivity failures.
export function skipUnavailable(player,status,canAdvance){
 const failed=new Set()
 let pending=null
 function cancel(){
  if(pending)clearTimeout(pending.timer)
  pending=null
 }
 function error(code){
  if(![5,100,101,150].includes(code)||!canAdvance()){cancel();return false}
  const list=player.getPlaylist?.()
  const index=player.getPlaylistIndex?.()
  if(!list?.length||!Number.isInteger(index)||index<0||index>=list.length){cancel();return false}
  const id=list[index]
  if(pending?.index===index&&pending.id===id)return true
  cancel()
  if(failed.has(index)||index+1===list.length||failed.size>=list.length-1){
   status('더 이상 자동으로 넘길 곡이 없어요. 재생목록에서 다른 곡을 골라 주세요.',true)
   return true
  }
  failed.add(index)
  status('이 곡은 재생할 수 없어 다음 곡으로 넘어가요.')
  const timer=setTimeout(()=>{
   pending=null
   if(!canAdvance()||player.getPlaylistIndex()!==index||player.getPlaylist()?.[index]!==id)return
   player.nextVideo()
  },750)
  pending={timer,index,id}
  return true
 }
 return {error,cancel,reset(){cancel();failed.clear()}}
}
