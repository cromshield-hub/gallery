import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
const folder='tools/christmas/skating/'
const data='public/data/'
const dir='animations/christmas/ice/'
const read=name=>JSON.parse(readFileSync(data+dir+name+'.json'))
const scene=read('scene'),atlas=read('glide')
scene.glide.bpm=JSON.parse(readFileSync(data+'music/christmas/deck.json')).bpm
const out=await build({configFile:false,logLevel:'error',build:{
  lib:{entry:folder+'player.js',name:'Ice',formats:['iife']},write:false}})
const script=out[0].output[0].code
const shell=readFileSync(folder+'player.html','utf8')
function player(embedded){
  const path=(name,mime)=>embedded?'data:'+mime+';base64,'+
    readFileSync(data+name).toString('base64'):'data/'+name
  const png=name=>path(dir+name+'.png','image/png')
  const media={scene,atlas,image:path('artworks/christmas/images/ice-full.jpg','image/jpeg'),
    score:path('music/christmas/deck.ogg','audio/ogg'),ground:png('ground'),
    sheets:Array.from({length:atlas.pages},(_,i)=>png('glide-'+i))}
  return shell.replace('/*PLAYER*/',()=> 'const MEDIA='+JSON.stringify(media)+';'+script)
}
writeFileSync('dist/skating.html',player(false))
if(process.argv[2])writeFileSync(process.argv[2],player(true))
