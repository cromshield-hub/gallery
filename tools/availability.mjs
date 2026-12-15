// A clean checkout may not yet contain museum downloads. Never advertise a broken tour.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const read=p=>JSON.parse(readFileSync('dist/'+p,'utf8'))
const index='data/galleries/index.json'
const entries=read(index)
for(const entry of entries){
  const g=read(entry.path)
  if(g.format)continue
  const works=read(g.collection)
  if(works.some(a=>a.imageUrl&&!existsSync('dist/'+a.image)))entry.pending=true
}
writeFileSync('dist/'+index,JSON.stringify(entries,null,2)+'\n')
