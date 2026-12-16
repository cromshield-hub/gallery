import {exportCues} from './native.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const url=pathToFileURL(process.argv[3] || 'build/living/Violin.html').href
const out='build/screenshots/living'
await mkdir(out,{recursive:true})
const env={...process.env}
if(process.argv[4] && !process.argv[4].startsWith('--')) env.FONTCONFIG_FILE=process.argv[4]
const browser=await chromium.launch({executablePath:process.env.GALLERY_BROWSER,env})
try {
  for(const [width,height] of [[1440,900],[390,844]]){
    const page=await browser.newPage({viewport:{width,height}})
    const errors=[]
    page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    page.setDefaultTimeout(10000)
    await page.goto(url)
    await page.waitForSelector('body[data-ready="yes"]')
    if(width===1440 && process.argv.includes('--unity')){
      // Export the same transparent textures as the player, never a sequence of frames.
      const folder='build/living/unity/layers'
      await mkdir(folder,{recursive:true})
      const sprites=await page.evaluate(()=>{
        const cache=layers(picture,surface)
        const scale=plan.coordinateScale
        const back={id:'back',bounds:[0,0,plan.sourceWidth/scale,plan.sourceHeight/scale]}
        return [back,...plan.shapes].map(({id,bounds:[x,y,w,h]})=>{
          const texture=surface(w*scale,h*scale), brush=texture.getContext('2d')
          brush.setTransform(scale,0,0,scale,-x*scale,-y*scale)
          cache[id](brush)
          const rgba=brush.getImageData(0,0,texture.width,texture.height).data
          if(!rgba.some((a,i)=>i%4===3 && a>0))throw Error('Empty layer '+id)
          return [id,texture.toDataURL().split(',')[1]]
        })
      })
      for(const [id,data] of sprites){
        assert.match(id,/^[a-z0-9]+$/)
        await writeFile(folder+'/'+id+'.png',Buffer.from(data,'base64'))
      }
      await exportCues(page,folder,writeFile)
      console.log('Exported',sprites.length,'textures')
    }
    const capture=label=>page.screenshot({path:out+'/'+width+'-'+label+'.png',fullPage:true})
    await capture('entry')
    assert.ok(await page.evaluate(()=>{
      const preview=surface(662,790), c=preview.getContext('2d')
      paint(c,0)
      const first=preview.toDataURL()
      paint(c,1.5)
      if(first===preview.toDataURL())return false
      paint(c,cycle)
      return first===preview.toDataURL()
    }))
    await page.click('#listen')
    await page.waitForFunction(()=>clock?.state==='running' && time()>.3)
    assert.equal(await page.evaluate(()=>Object.keys(levels).length),4)
    const audible=await page.evaluate(async()=>{
      const probe=clock.createAnalyser()
      master.connect(probe)
      const samples=new Float32Array(probe.fftSize)
      await new Promise(resolve=>setTimeout(resolve,180))
      probe.getFloatTimeDomainData(samples)
      master.disconnect(probe)
      return Math.max(...samples.map(Math.abs))
    })
    assert.ok(audible>.001 && audible<1)
    console.log('audio peak',audible)
    await page.click('#pause')
    await page.waitForFunction(()=>clock.state==='suspended')
    await page.click('#effect-panel summary')
    await capture('effects')
    await page.uncheck('#fx-houses')
    assert.ok(await page.isChecked('#fx-smoke'))
    await page.uncheck('#fx-dog')
    assert.ok(await page.isDisabled('#fx-prints'))
    assert.ok(await page.isDisabled('#dog'))
    await page.click('#reset')
    assert.ok(await page.isChecked('#fx-houses'))
    assert.ok(await page.isChecked('#fx-prints'))
    await page.click('#mix summary')
    const frozen=await page.evaluate(()=>time())
    await page.waitForTimeout(120)
    assert.equal(await page.evaluate(()=>time()),frozen)
    await page.click('#compare')
    await capture('original')
    await page.click('#compare')
    await page.click('#pause')
    await page.waitForFunction(()=>clock.state==='running' && running)
    await page.click('#painting')
    await page.waitForSelector('body.focus')
    await page.waitForTimeout(3200)
    await capture('full')
    await page.click('#painting')
    await page.waitForSelector('body:not(.focus)')
    await page.click('#listen')
    assert.equal(await page.evaluate(()=>muted),true)
    await page.click('#effect-panel summary')
    await page.uncheck('#fx-visitor')
    await page.reload()
    await page.waitForSelector('body[data-ready="yes"]')
    assert.equal(await page.isChecked('#fx-visitor'),false)
    await page.evaluate(()=>{
      byId('reset').click()
      paused=false
      refresh()
      cancelAnimationFrame(frame)
      paint(ctx,6.3)
    })
    await capture('village')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    assert.deepEqual(errors,[])
    await page.close()
    console.log('living',width,'OK')
  }
} finally {
  await browser.close()
}
