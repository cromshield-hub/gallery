// A curated language display. These are traditional greetings, not live posts.
const greetings=[
  ['sv','스웨덴어','God jul!'],
  ['ko','한국어','따뜻한 성탄절 보내세요!'],
  ['en','영어','Merry Christmas!'],
  ['fr','프랑스어','Joyeux Noël !'],
  ['es','스페인어','¡Feliz Navidad!'],
  ['ja','일본어','メリークリスマス！'],
  ['de','독일어','Frohe Weihnachten!'],
  ['it','이탈리아어','Buon Natale!'],
  ['pt','포르투갈어','Feliz Natal!'],
  ['fi','핀란드어','Hyvää joulua!'],
  ['pl','폴란드어','Wesołych Świąt!'],
  ['zh-Hant','중국어','聖誕快樂！'],
  ['nl','네덜란드어','Vrolijk kerstfeest!'],
  ['fil','필리핀어','Maligayang Pasko!'],
  ['da','덴마크어','Glædelig jul!'],
  ['id','인도네시아어','Selamat Natal!'],
  ['uk','우크라이나어','Веселого Різдва!'],
  ['vi','베트남어','Giáng sinh vui vẻ!']
]

export function greetingStrip(bar){
  const button=bar.querySelector('button')
  const track=bar.querySelector('.track')
  const row=document.createElement('span')
  for(const [lang,name,phrase] of greetings){
    const item=document.createElement('span')
    const label=document.createElement('small')
    const words=document.createElement('span')
    label.textContent=name
    words.lang=lang
    words.textContent=phrase
    item.append(label,words)
    row.append(item)
  }
  const repeat=row.cloneNode(true)
  repeat.setAttribute('aria-hidden','true')
  track.append(row,repeat)
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
  function state(){
    button.title=paused?'인사 자막 재생':'인사 자막 일시정지'
    button.setAttribute('aria-label',button.title)
    button.setAttribute('aria-pressed',String(paused))
    button.querySelector('span').textContent=paused?'▶':'Ⅱ'
    track.style.animationPlayState=paused?'paused':'running'
  }
  button.onclick=()=>{paused=!paused;state()}
  state()
}
