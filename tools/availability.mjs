// A clean checkout may not yet contain museum downloads.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const index='data/galleries/index.json'

export function galleryIndex(root){
  const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'))
  const entries=read(index)
  for(const entry of entries){
    const g=read(entry.path)
    if(g.format)continue
    const works=read(g.collection)
    if(works.some(a=>a.imageUrl&&!existsSync(join(root,a.image))))entry.pending=true
  }
  return entries
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  writeFileSync(join('dist',index),JSON.stringify(galleryIndex('dist'),null,2)+'\n')
}
