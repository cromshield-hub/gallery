import {livingPlan} from '../models/living.js'

export async function loadPlan({animation,music,sounds},signal){
  async function json(path){
    const res=await fetch('data/'+path+'.json',{signal})
    if(!res.ok)throw Error('연출 파일을 확인하세요.')
    return res.json()
  }
  const groups=['nature','animals','people','objects']
  const [scene,score,...banks]=await Promise.all([
    json('animations/christmas/'+animation+'/scene'),json('music/christmas/'+music),
    ...groups.map(group=>json('sounds/'+group+'/christmas'))
  ])
  const bank=banks.flatMap((sounds,i)=>sounds.map(sound=>({...sound,url:'data/sounds/'+groups[i]+'/'+sound.id+'.ogg'})))
  if(scene.glide){
    const prefix='animations/christmas/'+animation+'/'
    const info=await json(prefix+'glide')
    const names=['ground',...Array.from({length:info.pages},(_,i)=>'glide-'+i)]
    const bitmaps=[]
    const close=()=>bitmaps.forEach(image=>image.close())
    signal?.addEventListener('abort',close,{once:true})
    let failed=false
    try{
      const [ground,...sheets]=await Promise.all(names.map(async name=>{
        const res=await fetch('data/'+prefix+name+'.png',{signal})
        if(!res.ok)throw Error('스케이트 동작을 불러오지 못했습니다.')
        const image=await createImageBitmap(await res.blob())
        if(signal?.aborted||failed)image.close()
        else bitmaps.push(image)
        return image
      }))
      Object.assign(scene.glide,info,{ground,sheets,bpm:score.bpm})
    }catch(error){
      failed=true
      close()
      throw error
    }
  }
  return livingPlan(scene,score,sounds.map(id=>bank.find(s=>s.id===id)))
}

export async function decode(context,url,signal){
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('소리 파일을 확인하세요.')
  return context.decodeAudioData(await response.arrayBuffer())
}
