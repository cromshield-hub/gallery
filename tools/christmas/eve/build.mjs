import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
const folder='tools/christmas/eve/'
const output=await build({configFile:false,logLevel:'error',build:{
  lib:{entry:folder+'player.js',name:'Eve',formats:['iife']},write:false}})
const script=output[0].output[0].code.replaceAll('</script','<\\/script')
const credit='<!--\n'+readFileSync('node_modules/three/LICENSE','utf8')+
  '\nCarl Larsson, Julaftonen, Wikimedia Commons, public domain.\n'+
  'https://commons.wikimedia.org/wiki/File:Julaftonen_av_Carl_Larsson_1904.jpg\n'+
  'AI-assisted reconstruction of the paper figures, props and background.\n'+
  'The First Noel, traditional English carol. New instrumental arrangement and synthesis.\n-->\n'
function player(embedded){
  const path=(name,mime)=>embedded?'data:'+mime+';base64,'+
    readFileSync('public/data/'+name).toString('base64'):'data/'+name
  const original=path('artworks/christmas/images/christmas-eve-full.jpg','image/jpeg')
  const textures={original}
  for(const id of ['room','dolls','family','dolls-front','family-front','props','winter'])textures[id]=path('animations/christmas/eve/'+id+'.png','image/png')
  const media={textures,music:path('animations/christmas/eve/noel.ogg','audio/ogg')}
  return readFileSync(folder+'player.html','utf8').replace('<html',credit+'<html')
    .replace('/*GAME_STYLE*/',readFileSync(folder+'game.css','utf8'))
    .replace('<!--GAME-->',readFileSync(folder+'game.html','utf8'))
    .replace('/*PLAYER*/',()=>
    'const MEDIA='+JSON.stringify(media)+';MEDIA.original=MEDIA.textures.original;'+script)
}
writeFileSync('dist/eve.html',player(false))
if(process.argv[2])writeFileSync(process.argv[2],player(true))
