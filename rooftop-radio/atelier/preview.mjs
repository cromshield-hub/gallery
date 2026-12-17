import {build} from 'esbuild'
import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url))
const master=resolve(process.argv[2]),target=resolve(process.argv[3])
mkdirSync(target,{recursive:true})
const assets={}
for(const id of ['lee','original']){
 for(const key of ['-motion.glb','-portrait.png','-front.png','-back.png','-side.png',id==='lee'?'-lee.png':'-hand.png']){
  const n=id+key
  if(!existsSync(join(master,n)))continue
  copyFileSync(join(master,n),join(target,n))
  assets[n]='data:'+(key.endsWith('.glb')?'model/gltf-binary':'image/png')+';base64,'+readFileSync(join(master,n),'base64')
 }
}
for(const blend of ['Rose-Lee.blend']){
copyFileSync(join(master,blend),join(target,blend))
}
copyFileSync(join(master,'characters.sqlite'),join(target,'characters.sqlite'))
const js=(await build({entryPoints:[join(dir,'view.js')],format:'iife',bundle:true,minify:true,write:false})).outputFiles[0].text
const page=readFileSync(join(dir,'index.html'),'utf8').replace('/*APP*/',()=>js.replaceAll('</script','<\\/script'))+'\n<!-- Three.js\n'+readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')+' -->'
writeFileSync(join(target,'index.html'),page.replace('__ASSETS__','{}'))
writeFileSync(join(master,'Atelier.html'),page.replace('__ASSETS__',()=>JSON.stringify(assets)))
