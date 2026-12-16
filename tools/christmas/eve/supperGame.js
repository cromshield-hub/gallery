import {starters,wordChain,vocabulary} from './wordChain.js'

// Portraits use the same front-facing illustrations as the dinner table.
const guests=[
  ['빨간 옷 소녀','dolls',542,193],
  ['금발 소년','family',126,134],
  ['파란 옷 소녀','dolls',1252,191],
  ['빵을 든 소녀','dolls',1594,278]
]
export function supperGame(textures,pauseWalk,knock){
  const open=document.querySelector('#play-chain')
  const dialog=document.querySelector('#chain')
  const $=id=>dialog.querySelector('#'+id)
  const answer=$('answer'),tray=$('tray'),status=$('chain-note')
  const form=dialog.querySelector('form')
  let game,hand,timer,silence,round=0,locked=false,selected=[]
  function paint(history=game.history){
    $('score').textContent='★'.repeat(game.stars)+'☆'.repeat(5-game.stars)
    $('score').setAttribute('aria-label','별 '+game.stars+'개')
    $('tries').textContent='남은 기회 '+(3-game.misses)
    $('memory').textContent=history.slice(-5).join('  →  ')
    $('memory').title=history.join(' → ')
  }
  function clear(){
    answer.value=''
    selected=[]
    for(const tile of tray.children)tile.disabled=false
  }
  function finish(won){
    locked=true
    form.hidden=true
    $('result').hidden=false
    $('result').textContent=won?(game.stars===5?'별 다섯 개를 다 모았어!':'더 이을 말이 없네. 네가 이겼어!'):'이번엔 내가 이겼어!'
    status.textContent=won?'메리 크리스마스! 한 판 더 할래?':'이런 말도 있었어. ‘'+hand.hint+'’'
    $('again').focus({preventScroll:true})
  }
  function speak(word,seat){
    const [name,sheet,x,y]=guests[seat%guests.length]
    const face=$('player-icon')
    face.style.backgroundImage='url("'+textures[sheet+'-front']+'")'
    face.style.backgroundPosition=(34-x*.37)+'px '+(34-y*.37)+'px'
    face.style.backgroundSize=(sheet==='family'?2172:1774)*.37+'px auto'
    $('speaker').textContent=name
    $('given').replaceChildren(word.slice(0,2))
    const mark=document.createElement('em')
    mark.textContent=word[2]
    $('given').append(mark)
  }
  function relay(turns,i=0){
    const seat=(round+i+1)%guests.length
    speak(turns[i],seat)
    if(i===turns.length-1){
      turn()
      return
    }
    paint(game.history.slice(0,game.history.length-turns.length+i+1))
    status.textContent='다음은 '+guests[(seat+1)%guests.length][0]+' 차례!'
    timer=setTimeout(()=>relay(turns,i+1),820)
  }
  function submit(){
    if(locked)return
    const result=game.play(answer.value,guests.length)
    paint(result.turns?game.history.slice(0,-result.turns.length):game.history)
    if(result.error){
      if(game.over)return finish(false)
      status.textContent=result.error
      clear()
      return
    }
    locked=true
    silence=knock()
    $('speaker').textContent='네가 이은 말'
    $('given').textContent=result.word
    status.textContent='쿵, 쿵, 따!'
    if(result.won)return finish(true)
    form.inert=true
    form.classList.add('waiting')
    answer.readOnly=true
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('given').animate([{transform:'translateY(0)'},{transform:'translateY(-5px)'},{transform:'translateY(0)'}],{duration:30000/110,iterations:3})
    }
    timer=setTimeout(()=>relay(result.turns),820)
  }
  function turn(){
    const word=game.history.at(-1)
    speak(word,round)
    $('leader').textContent=word[2]
    answer.placeholder=word[2]+' ○ ○'
    locked=false
    form.inert=false
    form.classList.remove('waiting')
    answer.readOnly=false
    hand=game.rack()
    tray.replaceChildren()
    for(const letter of hand.letters){
      const tile=document.createElement('button')
      tile.type='button'
      tile.textContent=letter
      tile.onclick=()=>{
        if(locked)return
        if(!selected.length)answer.value=word[2]
        selected.push(tile)
        tile.disabled=true
        answer.value+=letter
        if(selected.length===2)submit()
      }
      tray.append(tile)
    }
    clear()
    status.textContent='네 차례! ‘'+word[2]+'’ 뒤에 두 글자를 붙여 봐.'
    paint()
  }
  function start(){
    clearTimeout(timer)
    silence?.()
    game=wordChain(starters[round%starters.length])
    form.hidden=false
    $('result').hidden=true
    turn()
  }
  form.onsubmit=event=>{event.preventDefault();if(!composing)submit()}
  answer.oninput=()=>{
    selected=[]
    for(const tile of tray.children)tile.disabled=false
  }
  let composing=false
  answer.oncompositionstart=()=>{composing=true}
  answer.oncompositionend=()=>{composing=false}
  $('undo').onclick=()=>{if(!locked)clear()}
  $('hint').onclick=()=>{
    if(locked)return
    clear()
    status.textContent='힌트! ‘'+hand.hint.slice(0,2)+'’로 시작해.'
    Array.from(tray.children).find(t=>t.textContent===hand.hint[1]).classList.add('hint')
  }
  $('size-note').textContent='우리 낱말장 '+vocabulary.size+'개 기준'
  $('again').onclick=()=>{round++;start()}
  $('leave').onclick=()=>dialog.close()
  open.onclick=()=>{
    pauseWalk()
    start()
    dialog.showModal()
  }
  dialog.onclose=()=>{clearTimeout(timer);silence?.();round++}
}
