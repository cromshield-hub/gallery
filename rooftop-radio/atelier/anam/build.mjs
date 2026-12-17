import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url)),dest=resolve(dir,'../../../radio/studio/anam')
mkdirSync(dest,{recursive:true})
const js=(await build({entryPoints:[join(dir,'view.js')],format:'iife',bundle:true,minify:true,write:false})).outputFiles[0].text
const html=readFileSync(join(dir,'page.html'),'utf8').replace('/*APP*/',()=>js.replaceAll('</script','<\\/script'))+'\n<!-- Three.js\n'+readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+' -->'
writeFileSync(join(dest,'index.html'),html)
copyFileSync(join(dir,'compare.html'),join(dest,'compare.html'))
writeFileSync(resolve(dir,'../../../../Anam-2003.html'),html.replace('id="compare"','hidden id="compare"'))
