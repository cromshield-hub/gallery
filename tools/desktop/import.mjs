// Private viewer cache. Never write into public/, StreamingAssets, or a player build.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
const read = name => JSON.parse(fs.readFileSync(name,'utf8'))
const sources = read('tools/data/private/chagall/sources.json')
const cache = path.join(process.env.LOCALAPPDATA,'RiverGallery','Chagall')
const catalogue = read('public/data/artworks/chagall-studies/collection.json')
fs.mkdirSync(cache,{recursive:true})
async function get(url) {
  const res = await fetch(url,{signal:AbortSignal.timeout(20000)})
  if (!res.ok) throw Error('HTTP '+res.status)
  const data = Buffer.from(await res.arrayBuffer())
  if (data.length > 32e6) throw Error('Unexpected file size')
  return data
}
async function load(art) {
  const id = art.id
  const source = sources[id]
  const file = path.join(cache,id+'.png')
  const candidates = []
  if (fs.existsSync(file)) candidates.push(file)
  if (!candidates.length && source.match) {
    try {
      const html=(await get(source.page)).toString().replaceAll('&amp;','&')
      for (const m of html.matchAll(/(?:https:\/\/www\.marcchagall\.com)?\/sites\/default\/files\/styles\/[\w-]+\/public\/media\/[\w.-]+(?:\?itok=[\w-]+)?/g)) {
        if(m[0].includes(source.match) && m[0].includes('fullscreen'))
          candidates.push(new URL(m[0],source.page).href)
      }
    } catch(e) { console.warn(id, e.message) }
  }
  candidates.push(source.url)
  for (const url of new Set(candidates)) {
    try {
      const buf = url===file ? fs.readFileSync(file) : await get(url)
      const decoder=sharp(buf,{limitInputPixels:32e6})
      const {width,height,format}=await decoder.metadata()
      if(!['png','jpeg','webp','heif'].includes(format)||height<420 ||
          Math.abs(width/height/(art.widthCm/art.heightCm)-1)>.055)
        throw Error('Wrong dimensions '+width+' x '+height)
      if(url!==file) {
        const data = await decoder.png().toBuffer()
        fs.writeFileSync(file+'.tmp',data)
        fs.renameSync(file+'.tmp',file)
        fs.writeFileSync(file+'.source.txt',source.page+'\n'+url+'\n')
      }
      console.log(id, width+'x'+height, url)
      return
    } catch(e) { console.warn(id, url, e.message, e.cause?.message??'') }
  }
  console.warn('No validated reproduction for '+id+'. A study will be explicitly labelled.')
}
for (const work of catalogue) if (sources[work.id]) await load(work)
