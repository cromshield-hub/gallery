import { labelCanvas, floorMap,wallLight,lettering} from './surfaces.js'
import {scenePlan} from '../../logic/scene.js'

export async function mount(stage,hall,tour,pictures,title,onPick) {
  const canvas = document.createElement('canvas')
  // Unity 6.7 uses document.querySelector('#' + canvas.id) during startup.
  canvas.id = 'unity-canvas'
  canvas.tabIndex = -1
  stage.append(canvas)
  const status = document.querySelector('#status')
  status.hidden = false
  const base = new URL('./Unity/Build/Unity',document.baseURI).href
  // viewer.js owns touch gestures through Pointer Events. Passing the same
  // gesture to Unity 6.7's native TouchEvent callback also tries to suspend WASM.
  const touchTypes = ['touchstart','touchmove','touchend','touchcancel']
  const keepPointerInput = event => {
    if (stage.parentElement?.contains(event.target)) event.stopImmediatePropagation()
  }
  for (const type of touchTypes) {
    window.addEventListener(type,keepPointerInput,{capture:true,passive:true})
  }
  let instance
  try {
    await new Promise((resolve,reject) => {
      const loader = document.createElement('script')
      loader.src = base+'.loader.js'
      loader.onload = resolve
      loader.onerror = () => reject(new Error('Unity 로더를 읽지 못했습니다.'))
      document.head.append(loader)
    })
    instance = await window.createUnityInstance(canvas,{
      dataUrl:base+'.data', frameworkUrl:base+'.framework.js', codeUrl:base+'.wasm',
      devicePixelRatio:Math.min(devicePixelRatio,1.75),
      companyName:'River Gallery',productName:'River Gallery',productVersion:'1.0'
    },fraction => { status.textContent='미술관을 준비하고 있습니다  '+Math.round(fraction*100)+'%' })
    const send = (method,payload) => instance.SendMessage('Gallery',method,JSON.stringify(payload))
    window.galleryPick = onPick
    const plan = scenePlan(hall,tour,title)
    send('Install',plan)
    // Transfer one RGBA buffer at a time. Unity keeps only the GPU copy.
    function paint(key,source) {
      const {width,height} = source
      window.galleryPixels = source.getContext('2d').getImageData(0,0,width,height).data
      try { send('Paint',{key,width,height}) }
      finally { delete window.galleryPixels }
    }
    paint('Floor',floorMap(hall))
    paint('Entrance',lettering('강 위의 미술관',title))
    for (const bay of plan.bays) {
      paint('Wall'+bay.number,wallLight(bay.paint,hall.bays[bay.number-1].room.accent))
      paint('Name'+bay.number,lettering(bay.name,String(bay.number).padStart(2,'0'),bay.paint))
    }
    tour.forEach(({art},i) => {
      paint('Art'+i,pictures.get(art.id))
      paint('Label'+i,labelCanvas(art))
    })
    let ready = false
    window.galleryReady = () => { ready = true }
    try { send('Confirm',{}) }
    finally { delete window.galleryReady }
    if (!ready) throw new Error('Unity 작품과 재질 설치를 확인하지 못했습니다.')
    return {
      canvas, resize() {}, // Unity matches the drawing buffer to the canvas CSS size.
      draw:pose => send('Look',pose),
      pick:(x,y) => send('Pick',{x,y})
    }
  } catch (error) {
    for (const type of touchTypes) window.removeEventListener(type,keepPointerInput,true)
    delete window.galleryPick
    await instance?.Quit()
    throw error
  } finally { status.hidden = true }
}
