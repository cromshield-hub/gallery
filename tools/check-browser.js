// Run against a built gallery. A different renderer or flat fallback is a failure.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const engine = process.argv[2] ?? 'unity'
if (engine === 'skating-release') {
  await import('./check-skating-release.js')
  process.exit(0)
}
if (engine === 'skating') {
  await import('./check-skating.js')
  process.exit(0)
}
if (engine === 'rousseau') {
  await import('./check-rousseau.js')
  process.exit(0)
}
if (engine === 'christmas') {
  await import('./check-christmas.js')
  process.exit(0)
}
if (engine === 'christmas-sources') {
  await import('./check-plates.js')
  process.exit(process.exitCode ?? 0)
}
if (engine === 'living') {
  await import('./living/check.mjs')
  process.exit(0)
}
assert.ok(['preview','unity'].includes(engine))
const local=process.argv[3]==='local'
const server=local?await (await import('vite')).preview({preview:{host:'127.0.0.1',port:4173,strictPort:true}}):null
const url = new URL(local?'http://127.0.0.1:4173/':process.argv[3] ?? 'http://127.0.0.1:4173/')
const output = 'build/screenshots/'+engine
await mkdir(output,{recursive:true})
const env={...process.env}
if(local && process.argv[4])env.FONTCONFIG_FILE=process.argv[4]
const browser = await chromium.launch({env,executablePath:process.env.GALLERY_BROWSER,args:['--enable-unsafe-swiftshader']})
const errors = []
try {
  for (const mobile of [true,false]) {
    const size = mobile ? 'mobile' : 'desktop'
    const messages = []
    const page = await browser.newPage({
      viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
      isMobile:mobile, hasTouch:mobile, locale:'ko-KR'
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror',e => errors.push(e.message))
    page.on('console',m => {
      if (messages.length === 100) messages.shift()
      messages.push(m.type()+' '+m.text().slice(0,600))
      if (m.type()==='error' || m.text().includes('평면 감상 모드')) errors.push(m.text()+' '+m.location().url)
    })
    const loaded = new Set()
    page.on('response',r => {
      if (r.status() >= 400) errors.push(r.status()+' '+r.url())
      if (r.ok()) loaded.add(r.url().split('/').pop())
    })
    const ready = async () => {
      await page.waitForSelector('#stage[data-engine] canvas, .flat, #status:text("전시를 열 수 없습니다")',{timeout:120000})
      assert.equal(await page.getAttribute('#stage','data-engine'),engine,errors.join('\n'))
      await page.waitForSelector('#status',{state:'hidden'})
      await page.waitForTimeout(1200)
    }
    const sample = async path => {
      const png = await page.screenshot({path,timeout:30000})
      // Read pixels from the browser screenshot, excluding the header and controls.
      const colors = await page.evaluate(async data => {
        const img = new Image()
        img.src = 'data:image/png;base64,'+data
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 96
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img,img.width*.12,img.height*.24,img.width*.76,img.height*.41,0,0,96,96)
        const rgba = ctx.getImageData(0,0,96,96).data
        const palette = new Set()
        for (let i=0;i<rgba.length;i+=4) palette.add((rgba[i]>>4)*256+(rgba[i+1]>>4)*16+(rgba[i+2]>>4))
        return palette.size
      },png.toString('base64'))
      return colors
    }
    const capture = async name => {
      const path = output+'/'+size+'-'+name+'.png'
      // createUnityInstance can resolve before the monochrome splash fades out.
      // Wait for the hall itself, including on software-rendered CI runners.
      const deadline = Date.now()+30000
      let colors
      do {
        colors = await sample(path)
        if (colors>32) break
        await page.waitForTimeout(500)
      } while (Date.now()<deadline)
      assert.ok(colors>32,'Blank or nearly uniform scene: '+path)
      console.log(path,colors,'colors')
    }
    try {
      await page.goto(url.search ? url.href : new URL('?exhibitions',url).href,{waitUntil:'domcontentloaded'})
      if (!url.search) await page.locator('#entrance article').filter({hasText:'샤갈'}).getByText('입장하기').click()
      await ready()
      if (engine==='unity') assert.equal(await page.locator('#stage canvas').getAttribute('id'),'unity-canvas')
      if (engine==='unity') for (const ext of ['loader.js','framework.js','wasm','data']) {
        assert.ok(loaded.has('Unity.'+ext),'Missing Unity.'+ext)
      }
      await capture('entrance')
      assert.ok(await page.isHidden('footer'))
      if (mobile) {
        const stick = await page.locator('#stick').boundingBox()
        const touch = await page.context().newCDPSession(page)
        await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick.x+stick.width/2,y:stick.y+10}]})
        await page.waitForTimeout(450)
        await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      } else {
        await page.keyboard.down('w')
        await page.waitForTimeout(450)
        await page.keyboard.up('w')
      }
      await page.locator('#center').waitFor({state:'visible'})
      await page.click('#center')
      const tour = await page.evaluate(async () => {
        const read = async path => (await fetch(path)).json()
        const config = await read('data/galleries/chagall.json')
        const works = await read(config.collection)
        const scripts = await read(config.docent)
        return config.tour.map(({work})=>({...works.find(w=>w.id===work),...scripts[work]}))
      })
      for (const [i,work] of tour.entries()) {
        await page.click('#list')
        assert.equal(await page.locator('#scale button').count(),tour.length)
        if (!i && !mobile) await page.screenshot({path:output+'/comparison.png'})
        await page.locator('#items button').nth(i).click()
        await page.locator('footer').waitFor()
        assert.equal(await page.textContent('h1'),work.title)
        assert.ok((await page.textContent('#meta')).includes(work.credit))
        await page.waitForTimeout(500)
        await capture('art-'+(i+1))
        const canvas = page.locator('#stage canvas')
        const box = await canvas.boundingBox()
        const position = {x:box.width/2,y:box.height*.46}
        if (mobile) await canvas.tap({position})
        else await canvas.click({position})
        await page.locator('#detail[open]').waitFor()
        if(work.id==='violin'){
          await page.click('#waltz')
          const frame=page.frameLocator('#theatre iframe')
          await frame.locator('body[data-ready="yes"]').waitFor()
          assert.ok((await frame.locator('#credit').textContent()).includes('AI 습작'))
          await frame.locator('#listen').click()
          await frame.locator('#listen[aria-pressed=true]').waitFor()
          await page.screenshot({path:output+'/'+size+'-waltz.png'})
          if(local && process.argv[5]){
            await frame.locator('#local').setInputFiles(process.argv[5])
            await frame.locator('#credit').filter({hasText:'개인 감상용'}).waitFor()
            await frame.locator('#choose').click()
            await frame.locator('#credit').filter({hasText:'AI 습작'}).waitFor()
          }
          await page.click('#theatre [data-icon=close]')
        }else assert.ok(await page.isHidden('#waltz'))
        await page.click('#magnify')
        await page.click('#detail [data-icon=close]')
      }
      for (const id of ['short','long']) {
        await page.click('#'+id)
        await page.click('#listen')
        await page.click('#listen')
        assert.equal(await page.textContent('#listen span'),'이어듣기')
        const caption = await page.textContent('#caption')
        assert.equal(caption,tour.at(-1)[id==='short'?'guide':'story'][0])
        await page.click('#listen')
        await page.click('#question')
        assert.equal(await page.textContent('#caption'),tour.at(-1).answer[0])
        await page.click('#question')
        assert.equal(await page.textContent('#caption'),caption)
        await page.screenshot({path:output+'/'+size+'-'+id+'.png'})
        await page.click('#stop')
      }
      if (!mobile) {
        await page.goto(new URL('?edit',url).href)
        await page.fill('#art','설치 확인')
        await page.selectOption('#slot','0/back')
        await page.click('#preview')
        await page.waitForURL('**/?preview')
        await ready()
        await capture('draft-entrance')
        await page.click('#list')
        await page.locator('#items button').first().click()
        await page.locator('footer').waitFor()
        assert.equal(await page.textContent('h1'),'설치 확인')
        await page.waitForTimeout(600)
        await capture('draft-back')
        await page.locator('#stage canvas').click({position:{x:720,y:414}})
        await page.locator('#detail[open]').waitFor()
        await page.goto(new URL('?edit',url).href)
        await page.fill('#width','28')
        await page.fill('#exhibition','저장한 전시')
        await page.fill('#guide','교체한 해설')
        const download=page.waitForEvent('download')
        await page.click('#export')
        const file=await (await download).path()
        await page.goto(new URL('?exhibitions',url).href)
        await page.locator('#entrance').waitFor()
        await page.setInputFiles('#entrance input',file)
        await page.locator('#entrance article').filter({hasText:'저장한 전시'}).getByText('입장하기').click()
        await ready()
        await page.click('#list')
        await page.locator('#items button').first().click()
        await page.click('#listen')
        assert.equal(await page.textContent('#caption'),'교체한 해설')
      }
      assert.deepEqual(errors,[])
    } catch (error) {
      console.error(errors)
      const report = {engine,size,errors,files:[...loaded],messages}
      await writeFile(output+'/'+size+'-failure.json',JSON.stringify(report,null,2))
      console.error(messages.join('\n'))
      await page.screenshot({path:output+'/'+size+'-failure.png'}).catch(()=>{})
      throw error
    } finally { await page.close() }
  }
  await writeFile(output+'/result.json',JSON.stringify({url:url.href,engine,errors},null,2))
} finally { await browser.close(); await server?.close() }
