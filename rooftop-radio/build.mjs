import {build,context} from 'esbuild'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'

const here=fileURLToPath(new URL('.',import.meta.url))
const read=path=>readFileSync(join(here,path),'utf8')
const inline=code=>code.replaceAll('</script','<\\/script')
const threeLicense=new URL('../LICENSE',import.meta.resolve('three'))

// The host chooses where to publish the two files. All resource URLs are relative.
export async function buildRadio(outDir=join(here,'dist'),entry=join(here,'src/venues.js'),page=read('src/page.html')){
 const result=await build({entryPoints:[entry],format:'iife',globalName:'Rooftop',
  bundle:true,minify:true,write:false,legalComments:'none'})
 const html=page
  .replace('/*STAGE*/',()=>inline(result.outputFiles[0].text))
  .replace('/*RADIO*/',()=>inline(read('src/player.js')))+
  '\n<!-- Three.js\n'+readFileSync(threeLicense,'utf8')+' -->\n'
 mkdirSync(outDir,{recursive:true})
 writeFileSync(join(outDir,'index.html'),html)
 copyFileSync(join(here,'music/deck.ogg'),join(outDir,'deck.ogg'))
 return html
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await buildRadio()
 if(process.argv.includes('--serve')){
  const server=await context({write:false})
  const {port}=await server.serve({servedir:join(here,'dist'),host:'127.0.0.1',port:5275})
  console.log('Rooftop Radio  http://127.0.0.1:'+port+'/')
 }
}
