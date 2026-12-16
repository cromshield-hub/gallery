// Only decode the verified PNG. Never evaluate, inject or upload the chosen HTML.
const unsupported=['children','eaves','angel','bird']
function switchPainting(privateImage){
  for(const id of unsupported)byId('fx-'+id).parentElement.hidden=!privateImage
  document.querySelector('h1').textContent=privateImage?'바이올린 연주자':'마을 위의 선율'
  byId('credit').textContent=privateImage?'마르크 샤갈 · 개인 감상용 창작 연출':'AI 습작 · 창작 애니메이션'
  byId('choose').textContent=privateImage?'공개 습작으로 돌아가기':'내 도판 열기'
  byId('local-note').textContent=privateImage?'이 창을 닫으면 개인 도판이 해제됩니다.':'Violin.html 또는 violin.png를 이 창에서만 읽습니다.'
  byId('fx-snow').parentElement.lastChild.nodeValue=privateImage?'눈발':'빛 가루'
  byId('fx-gold').parentElement.lastChild.nodeValue=privateImage?'금빛 가루':'석양'
  byId('fx-powder').parentElement.lastChild.nodeValue=privateImage?'발밑 눈가루':'발밑 먼지'
  for(const el of document.querySelectorAll('.private-only'))el.hidden=!privateImage
  byId('error').textContent=''
}
function bindLocalPicture(){
  byId('choose').onclick=()=>{
    if(picture.src.startsWith('blob:')){
      URL.revokeObjectURL(picture.src)
      picture.src=imageURL
    }else byId('local').click()
  }
  byId('local').onchange=async event=>{
    const file=event.target.files[0]
    event.target.value=''
    if(!file)return
    try{
      if(file.size>26*1024*1024)throw Error()
      let data=file
      if(/\.html$/i.test(file.name)){
        const match=(await file.text()).match(/const imageURL="data:image\/png;base64,([a-zA-Z0-9+/=]+)"/)
        if(!match)throw Error()
        const raw=atob(match[1]), bytes=new Uint8Array(raw.length)
        for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
        data=new Blob([bytes],{type:'image/png'})
      }
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await data.arrayBuffer()))
      if(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')!==printHash)throw Error()
      picture.src=URL.createObjectURL(data)
    }catch{byId('error').textContent='이 장면에 맞는 Violin.html 또는 violin.png를 선택해 주세요.'}
  }
}
