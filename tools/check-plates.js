// Render each installed source and a rare event, without waiting 280 seconds.
// Keep the comparison plates in the ignored screenshot directory.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const works=JSON.parse(await readFile('public/data/artworks/christmas/collection.json'))
const folder='build/screenshots/plates'
await mkdir(folder,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5194,strictPort:true}})
await server.listen()
const browser=await chromium.launch()
try {
  const page=await browser.newPage({viewport:{width:1920,height:840}})
  await page.goto('http://127.0.0.1:5194/')
  for(const [i,art] of works.entries()){
    const report=await page.evaluate(async ({art,t})=>{
      const {painting}=await import('/src/views/renderers/painting.js')
      const {loadPlan}=await import('/src/infrastructure/living.js')
      const {Playback}=await import('/src/viewmodels/living.js')
      const plan=await loadPlan(art.motion)
      const vm=new Playback(plan,()=>0)
      if(art.id==='tomte')vm.on.magic=true
      const images=await Promise.all([art.image,art.detail].map(async path=>createImageBitmap(await (await fetch('/'+path)).blob())))
      const [small,big]=images
      const original=document.createElement('canvas'),canvas=original.cloneNode()
      document.body.style='margin:0;display:flex;background:#252525;justify-content:center'
      document.body.replaceChildren(original,canvas)
      const renderer=painting(canvas,big,plan.scene)
      renderer.resize(960)
      original.width=canvas.width
      original.height=canvas.height
      original.getContext('2d').drawImage(big,0,0,canvas.width,canvas.height)
      renderer.draw(0,null)
      const still=canvas.toDataURL()
      renderer.draw(0,vm.on)
      const pixels=()=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      const start=pixels()
      renderer.draw(t,vm.on)
      renderer.draw(vm.cycle,vm.on)
      const end=pixels()
      const seamless=start.every((x,i)=>x===end[i])
      renderer.draw(t,vm.on)
      const result={id:art.id,ratio:(small.width/small.height)/(big.width/big.height),
        width:big.width,height:big.height,seamless,changed:canvas.toDataURL()!==still,
        restored:still===original.toDataURL()}
      images.forEach(image=>image.close())
      return result
    },{art,t:[230,22,15.4,62,149,74,42.6,32][i]})
    console.log(report.id,report.width,report.height)
    assert.deepEqual([report.width,report.height],art.detailPixels)
    assert.ok(Math.abs(report.ratio-1)<.01)
    assert.ok(report.seamless&&report.restored&&report.changed,JSON.stringify(report))
    await page.screenshot({path:folder+'/'+art.id+'.png'})
  }
}finally{
  await browser.close()
  await server.close()
}
