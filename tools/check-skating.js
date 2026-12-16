import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({server:{host:'127.0.0.1',port:5195,strictPort:true}})
await server.listen()
const browser=await chromium.launch()
try{
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:5195/')
  const {still,comparison,visible,details}=await page.evaluate(async()=>{
    const {painting}=await import('/src/views/renderers/painting.js')
    const {loadPlan}=await import('/src/infrastructure/living.js')
    const {Playback}=await import('/src/viewmodels/living.js')
    const art=(await (await fetch('data/artworks/christmas/collection.json')).json()).find(a=>a.id==='ice')
    const plan=await loadPlan(art.motion)
    const vm=new Playback(plan,()=>0)
    const image=await createImageBitmap(await (await fetch(art.detail)).blob())
    const canvas=document.createElement('canvas'),output=document.createElement('canvas')
    const renderer=painting(canvas,image,plan.scene)
    renderer.resize(3000)
    output.width=1600;output.height=1260
    const ctx=output.getContext('2d')
    renderer.draw(0,null)
    ctx.drawImage(canvas,1860,952,400,420,0,0,400,420)
    const region=()=>canvas.getContext('2d').getImageData(1900,990,330,340).data
    const original=region()
    renderer.draw(0,{couple:false})
    const still=region().every((v,i)=>v===original[i])
    const {spectators}=await import('/src/logic/iceRhythm.js')
    const patch=([x,y,r])=>canvas.getContext('2d').getImageData(
      Math.round((x-r)*3000/960),Math.round((y-r)*1523/487),
      Math.ceil(r*6.25),Math.ceil(r*8)).data
    const people=spectators.map(patch)
    const sky=patch([444,125,36])
    const moved=new Set()
    for(const beat of [0,1,2,3,4,5]){
      renderer.draw(beat*60/128,{rhythm:true})
      spectators.forEach((actor,i)=>{
        if(!moved.has(i)&&patch(actor).some((v,j)=>v!==people[i][j]))moved.add(i)
      })
      if(!patch([444,125,36]).every((v,i)=>v===sky[i]))throw Error('Sky moved with crowd')
    }
    if(moved.size!==people.length)throw Error('No response at '+spectators.filter((_,i)=>!moved.has(i)))
    renderer.draw(3,{rhythm:false})
    if(!spectators.every((actor,i)=>patch(actor).every((v,j)=>v===people[i][j])))throw Error('Rhythm still active')
    const times=[0,1,2.4,3.6,5.6,7.4,9,11.4,14.3,18.9,28.2]
    let visible=true
    for(const [i,t] of times.entries()){
      renderer.draw(t,vm.on)
      const tile=plan.scene.glide.tiles[Math.round(t*30)]
      const left=(tile.x+tile.w/4)*3.125-200
      ctx.drawImage(canvas,left,952,400,420,(i+1)%4*400,Math.floor((i+1)/4)*420,400,420)
      if(!i)visible=region().some((v,j)=>v!==original[j])
    }
    const comparison=output.toDataURL()
    output.width=1320;output.height=1230
    for(const [i,t] of [null,0,.81,1.8,2.62,3.35,5,6.82,9.15].entries()){
      const left=(i%3)*440,top=Math.floor(i/3)*410
      renderer.draw(t,t===null?null:vm.on)
      ctx.drawImage(canvas,680,916,440,256,left,top,440,256)
      const {start}=plan.scene.glide.tracks[0]
      const dog=plan.scene.glide.tiles[start+Math.round((t||0)*30)]
      const center=t===null?1960:(dog.x+dog.w/6)*3.125
      ctx.drawImage(canvas,center-157,1329,314,142,left,top+256,440,154)
    }
    return {still,visible,comparison,details:output.toDataURL()}
  })
  assert.ok(still&&visible)
  await mkdir('build/screenshots/christmas',{recursive:true})
  await writeFile('build/screenshots/christmas/details.png',Buffer.from(details.split(',')[1],'base64'))
  await writeFile('build/screenshots/christmas/skating.png',Buffer.from(comparison.split(',')[1],'base64'))
}finally{await browser.close();await server.close()}
