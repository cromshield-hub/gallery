import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,readFile} from 'node:fs/promises'
const output='build/screenshots/christmas'
const collection=JSON.parse(await readFile('dist/data/artworks/christmas/collection.json'))
const {tour}=JSON.parse(await readFile('dist/data/galleries/christmas.json'))
const works=tour.map(stop=>collection.find(art=>art.id===stop.work))
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:5197,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
  const errors=[],loaded=[]
  const page=await browser.newPage({viewport:{width:1200,height:800},locale:'ko-KR'})
  page.on('response',r=>{
    if(r.status()>=400)errors.push(r.url())
    loaded.push(r.url())
  })
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
  await page.addInitScript(()=>{
    window.scores=[]
    window.paintTimes=[]
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
      if(source instanceof ImageBitmap&&args.length===4&&args[0]===0&&args[1]===0&&this.canvas.parentNode?.id==='scroll')window.paintTimes.push(performance.now())
      return draw.call(this,source,...args)
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop&&this.buffer.duration>70){
        const sample=this.buffer.getChannelData(0)
        window.scores.push({duration:this.buffer.duration,signal:sample.slice(0,96000).some(x=>Math.abs(x)>.01)})
      }
      return start.apply(this,args)
    }
  })
  await page.goto('http://127.0.0.1:5197/')
  await page.waitForSelector('#stage[data-engine] canvas',{timeout:120000})
  assert.equal(await page.textContent('#title'),'눈이 내리면, 그림이 깨어난다')
  assert.deepEqual(await page.locator('#specials button').allTextContents(),[works[0].title,works[2].title])
  await page.locator('#radio strong').first().click()
  await page.frameLocator('#theatre iframe').locator('#demo').waitFor()
  await page.click('#theatre [data-icon=close]')
  await page.waitForSelector('#theatre iframe:not([src])',{state:'attached'})
  await page.click('#change')
  const first=page.locator('#entrance article').first()
  await first.locator('img').waitFor()
  assert.ok((await first.locator('img').getAttribute('src')).endsWith('christmas-eve.jpg'))
  assert.equal(await first.locator('button').first().textContent(),'크리스마스이브 3D')
  await first.getByText('입장하기').click()
  await page.waitForSelector('#stage[data-engine] canvas',{timeout:120000})
  await page.waitForTimeout(3900)
  await page.screenshot({path:output+'/entrance.png'})
  assert.ok(!loaded.some(url=>/(ground.png|glide-\d+.png|-full.jpg|\.ogg|scene.json)$/.test(url)))
  assert.equal(works[0].id,'christmas-eve')
  for(const [i,art] of works.entries()){
    if(art.id==='tomte')await page.setViewportSize({width:390,height:844})
    if(art.id==='magpie')await page.setViewportSize({width:1200,height:800})
    await page.click('#list')
    assert.equal(await page.locator('#items button').count(),8)
    assert.equal(await page.locator('#scale button').count(),5)
    const item=page.locator('#items button').nth(i)
    assert.ok((await item.textContent()).includes(art.title))
    await item.click()
    const before=await page.evaluate(()=>window.scores.length)
    await page.click('#zoom')
    await page.waitForSelector('#original:enabled')
    await page.waitForFunction(n=>window.scores.length>n,before,{timeout:20000})
    const score=JSON.parse(await readFile('dist/data/music/christmas/'+art.motion.music+'.json'))
    const result=await page.evaluate(()=>window.scores.at(-1))
    assert.ok(result.signal&&Math.abs(result.duration-score.seconds)<.01)
    assert.ok(loaded.some(url=>url.endsWith(art.detail)))
    if(art.id==='ice'){
      assert.equal(score.id,'deck')
      assert.equal(result.duration,210)
      assert.ok(loaded.some(url=>url.endsWith('glide-0.png')))
    }
    const stats=await page.evaluate(async()=>{
      window.paintTimes=[]
      await new Promise(done=>setTimeout(done,1600))
      const frames=window.paintTimes
      return [Math.round(1000*(frames.length-1)/(frames.at(-1)-frames[0])),Math.round(performance.memory.usedJSHeapSize/1048576),
        Math.round(Math.max(...frames.slice(1).map((f,i)=>f-frames[i])))]
    })
    assert.ok(stats[0]>0,art.id)
    console.log(art.id,'painting fps, JS heap MiB, longest frame ms',stats)
    await page.screenshot({path:output+'/'+art.id+'.png'})
    assert.equal(await page.isVisible('#paper'),art.id==='christmas-eve')
    if(art.id==='christmas-eve'){
      await page.click('#paper')
      const theatre=page.frameLocator('#theatre iframe')
      await theatre.locator('body[data-mode=stand]').waitFor()
      await theatre.locator('img').waitFor({state:'hidden'})
      assert.equal(await page.textContent('#pause'),'재생')
      await page.keyboard.down('q')
      await page.waitForTimeout(250)
      await page.keyboard.up('q')
      assert.equal(await theatre.locator('[data-view=stand]').getAttribute('aria-pressed'),'false')
      await theatre.locator('[data-view=stand]').click()
      const follow=theatre.locator('#face'),weather=theatre.locator('#weather')
      assert.equal(await follow.getAttribute('aria-pressed'),'true')
      if(await weather.getAttribute('aria-pressed')==='true')await weather.click()
      const image=()=>theatre.locator('canvas').screenshot()
      const still=await image()
      await page.waitForTimeout(240)
      assert.ok(still.equals(await image()))
      await follow.click()
      assert.ok(!still.equals(await image()))
      await follow.click()
      await weather.click()
      await page.waitForTimeout(500)
      await weather.click()
      assert.ok(!still.equals(await image()))
      await weather.click()
      if(await theatre.locator('#music').getAttribute('aria-pressed')!=='true')await theatre.locator('#music').click()
      await theatre.locator('#music[aria-pressed=true]').waitFor()
      await theatre.locator('#play-chain').click()
      assert.equal(await theatre.locator('#given').textContent(),'눈송이')
      await theatre.locator('#answer').fill('이야기')
      await theatre.locator('#answer').press('Enter')
      await theatre.locator('#chain form[inert]').waitFor()
      await theatre.locator('#chain form:not([inert])').waitFor()
      const words=(await theatre.locator('#memory').getAttribute('title')).split(' → ')
      assert.equal(words.length,6)
      assert.equal(new Set(words).size,6)
      for(let i=1;i<words.length;i++)assert.equal(words[i][0],words[i-1][2])
      assert.equal(await theatre.locator('#score').getAttribute('aria-label'),'별 1개')
      await theatre.locator('#leave').click()
      for(const mode of ['stand','sit','model','original']){
        await theatre.locator('[data-view='+mode+']').click()
        await theatre.locator(mode==='original'?'img':'canvas').waitFor()
        await page.screenshot({path:output+'/paper-'+mode+'.png'})
      }
      await page.click('#theatre [data-icon=close]')
      await page.waitForFunction(()=>document.querySelector('#pause').textContent==='일시정지')
    }
    if(!['silent-night','tomte','ice'].includes(art.id)){
      await page.evaluate(()=>document.querySelector('#detail').close())
      await page.waitForSelector('#scroll canvas',{state:'detached'})
      continue
    }
    await page.click('#pause')
    const frame=()=>page.evaluate(()=>{
      const c=document.createElement('canvas')
      c.width=256
      c.height=256
      c.getContext('2d').drawImage(document.querySelector('#scroll canvas'),0,0,256,256)
      return c.toDataURL()
    })
    const paused=await frame()
    await page.waitForTimeout(200)
    assert.ok(await frame()===paused)
    await page.click('#original')
    assert.equal(await page.isDisabled('#pause'),true)
    await page.click('#original')
    await page.click('#performance summary')
    assert.equal(await page.locator('#performance [type=range]').count(),4)
    const switches=page.locator('#performance [type=checkbox]')
    assert.ok(await switches.count()>=5)
    if(art.id==='tomte')await page.screenshot({path:output+'/mobile-mix.png'})
    await switches.first().click()
    await page.click('#performance summary')
    await page.click('#pause')
    await page.click('#magnify')
    await page.click('#narrate')
    await page.waitForSelector('#performance output')
    await page.click('#detail [data-icon=close]')
    assert.equal(await page.locator('#scroll canvas').count(),0)
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await server.close()
}
