import {writeFileSync,copyFileSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
import {palette,render} from './render.mjs'

function word(n){
  const b=Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(type,bytes){
  const data=Buffer.concat([Buffer.from(type),bytes])
  return Buffer.concat([word(bytes.length),data,word(crc32(data))])
}
function png(w,h,pixels){
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,3,0,0,0])])),
    chunk('PLTE',Buffer.from(palette.flatMap(c=>c.slice(0,3)))),
    chunk('tRNS',Buffer.from(palette.map(c=>c[3]))),
    chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))
  ])
}

const dir='public/data/animations/christmas/ice/'
const fps=30,seconds=30,scale=2
const frames=Array.from({length:seconds*fps},(_,index)=>({...render(index/fps,scale),index}))
for(const solo of [-1,1])for(let i=0;i<60;i++)frames.push({...render(i/fps,1,solo),index:frames.length})
const tracks=[]
for(const [effect,duration,x,y,w,h] of [['dog',15,1844,1312,240,184],['carriers',12,740,922,290,260]]){
  const density=effect==='dog'?3:scale
  tracks.push({effect,scale:density,start:frames.length,count:duration*fps,x:x*960/3000,y:y*487/1523,w:w*960/3000,h:h*487/1523})
  for(let i=0;i<duration*fps;i++){
    const frame=render(i/fps,density,0,effect)
    if(!frame.pixels.length)throw Error(effect+' failed at frame '+i)
    frames.push({...frame,index:frames.length})
  }
}
// Shelf-pack the tiles by height to keep transparent padding small.
const sorted=[...frames].sort((a,b)=>b.height-a.height)
const tiles=[],size=2048
let page=0,u=1,v=1,row=0
const pixels=Buffer.alloc((size+1)*size)
function flush(){
  const h=Math.min(size,v+row+1)
  writeFileSync(dir+'glide-'+page+'.png',png(size,h,pixels.subarray(0,(size+1)*h)))
  console.log(page,size,h)
  pixels.fill(0)
  page++;u=v=1;row=0
}
for(const frame of sorted){
  const {x,y,width:w,height:h,index}=frame
  if(u+w+1>size){u=1;v+=row+2;row=0}
  if(v+h+1>size)flush()
  tiles[index]={page,u,v,w,h,x,y}
  for(let j=0;j<h;j++)pixels.set(frame.pixels.subarray(j*w,(j+1)*w),(v+j)*(size+1)+1+u)
  u+=w+2;row=Math.max(row,h)
}
flush()
for(const track of tracks){
  track.plate=page++
  copyFileSync('build/skating/'+track.effect+'.png',dir+'glide-'+track.plate+'.png')
}
writeFileSync(dir+'glide.json',JSON.stringify({fps,seconds,scale,pages:page,tiles,tracks})+'\n')
