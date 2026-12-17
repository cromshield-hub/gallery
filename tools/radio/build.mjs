// Gallery adapter. Keep the standalone player independent of the host.
import {buildAnamRadio} from '../../rooftop-radio/atelier/anam/radio-build.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {basename,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

const out=fileURLToPath(new URL('../../public/radio/',import.meta.url))
const html=await buildAnamRadio(out)
if(process.argv[2]){
 const music=readFileSync(out+'deck.ogg','base64')
 const standalone=html.replace('./deck.ogg','data:audio/ogg;base64,'+music)
  .replace('<body>','<body data-web="https://cromshield-hub.github.io/gallery/radio/"'+
    (basename(dirname(process.argv[1]))==='big'?' data-start="stream"':'')+'>')
 writeFileSync(process.argv[2],standalone)
}
