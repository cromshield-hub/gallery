// Run after publication with the URL of the generated skating.html.
// Compare the deployed bytes, then exercise the music and all five views.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const url=process.argv[3]||pathToFileURL(resolve('../Skating.html')).href
const browser=await chromium.launch()
try{
  for(const width of [390,1200]){
    const page=await browser.newPage({viewport:{width,height:width===390?844:800}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    const response=await page.goto(url)
    assert.ok(response.ok(),response.statusText())
    if(url.startsWith('https:')){
      const expected=await readFile('dist/skating.html')
      const actual=await response.body()
      assert.ok(actual.equals(expected),'The live HTML differs from this build ('+actual.length+' vs '+expected.length+' bytes)')
    }
    await page.waitForSelector('#start:enabled',{timeout:20000})
    await page.click('#start')
    await page.waitForFunction(()=>+document.querySelector('input').value>.45)
    const buttons=page.locator('nav button')
    assert.equal(await buttons.count(),5)
    for(const j of [0,3,2,4,1]){
      const before=await page.locator('input').inputValue()
      await buttons.nth(j).click()
      await page.waitForTimeout(580)
      assert.equal(await buttons.nth(j).getAttribute('aria-pressed'),'true')
      assert.ok(+(await page.locator('input').inputValue())>+before)
    }
    await page.click('#start')
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    assert.deepEqual(errors,[])
    console.log(width,'px',url,'passed')
    await page.close()
  }
}finally{await browser.close()}
