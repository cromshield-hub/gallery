import {dance,influenceMap} from '../../logic/iceRhythm.js'

// Sample each pixel from the untouched plate, never the preceding frame.
// Only the occupied regions need a bilinear look-up. Keeping this pass below
// the new 3D figures lets them cross the crowd without borrowing its motion.
export function crowd(canvas,source,bpm){
  const {width,height}=canvas,scale=width/960
  const start=Math.floor(height*195/487),end=Math.ceil(height*462/487)
  const field=influenceMap(width,height)
  const plate=document.createElement('canvas')
  plate.width=width;plate.height=end-start
  const ctx=plate.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,0,-start,width,height)
  const region=ctx.getImageData(0,0,width,plate.height)
  const original=region.data.slice()
  const pixels=region.data
  const first=start*width*4,active=[]
  for(let p=0;p<pixels.length;p+=4)if(field[first+p+1])active.push(p)
  const offsets=new Uint32Array(active)
  return (target,time)=>{
    const motion=dance(time,bpm)
    for(let i=0;i<offsets.length;i++){
      const p=offsets[i],s=p+first
      const move=motion[field[s]-1]
      const weight=field[s+1]*scale/255,shoulder=field[s+2]/255
      const dx=-weight*move[0]*(1-.62*shoulder)
      const dy=-weight*(move[1]+(move[2]-move[1])*shoulder+move[3]*(field[s+3]-128)/48)
      const x=Math.floor(dx),y=Math.floor(dy),a=dx-x,b=dy-y
      const src=p+(y*width+x)*4,next=src+width*4
      const tl=(1-a)*(1-b),tr=a*(1-b),bl=(1-a)*b,br=a*b
      for(let c=0;c<3;c++){
        pixels[p+c]=original[src+c]*tl+original[src+c+4]*tr+
          original[next+c]*bl+original[next+c+4]*br
      }
    }
    ctx.putImageData(region,0,0)
    target.drawImage(plate,0,start)
  }
}
