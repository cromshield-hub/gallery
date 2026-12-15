import {readFileSync,writeFileSync} from 'node:fs'
import {buildScene,exhibitionProject} from '../src/infrastructure/exhibitionRepository.js'
const read = path => JSON.parse(readFileSync('public/'+path,'utf8'))
const id=process.argv[2] || 'chagall'
const entry=read('data/galleries/index.json').find(item=>item.id===id)
if(!entry) throw Error('Unknown exhibition '+id)
const scene=buildScene(await exhibitionProject(entry,read))
writeFileSync('unity/Exhibition.json',JSON.stringify(scene,null,2)+'\n')
