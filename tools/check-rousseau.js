// Optional online regression test. A clean checkout excludes these six JPEGs.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const works=JSON.parse(await readFile('dist/data/artworks/rousseau/collection.json'))
const server=await preview({preview:{host:'127.0.0.1',port:4182,strictPort:true}})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const source=await browser.newPage()
  await page.route('**/data/artworks/rousseau/images/*.jpg',async route=>{
    const art=works.find(a=>route.request().url().endsWith(a.image))
    const local=await readFile('dist/'+art.image).catch(()=>null)
    if(local)return route.continue()
    const result=await source.goto(art.imageUrl)
    if(!result.ok())console.error(art.id,result.status())
    await route.fulfill({status:result.status(),body:await result.body(),contentType:'image/jpeg'})
  })
  await page.goto('http://127.0.0.1:4182/?gallery=rousseau')
  await page.waitForSelector('#stage[data-engine]',{timeout:90000})
  for(const [i,art] of works.entries()){
    await page.click('#list')
    await page.locator('#items button').nth(i).click()
    assert.equal(await page.locator('h1').textContent(),art.title)
    await page.click('#zoom')
    assert.ok(await page.isHidden('#waltz')&&await page.isHidden('#performance'))
    await page.click('#detail [data-icon=close]')
  }
}finally{
  await browser.close()
  await server.close()
}
