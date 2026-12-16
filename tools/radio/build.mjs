// Rebuild the standalone player with node tools/radio/build.mjs [output.html]
import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('./',import.meta.url))
const read=file=>readFileSync(here+file,'utf8')
const result=await build({entryPoints:[here+'stage.js'],format:'iife',globalName:'Rooftop',bundle:true,minify:true,write:false,legalComments:'none'})
const inline=s=>s.replaceAll('</script','<\\/script')
const html=read('page.html').replace('/*STAGE*/',()=>inline(result.outputFiles[0].text)).replace('/*RADIO*/',()=>inline(read('player.js')))
writeFileSync(process.argv[2]||here+'../../public/radio/index.html',html+'\n<!-- Three.js\n'+read('../../node_modules/three/LICENSE')+' -->\n')
