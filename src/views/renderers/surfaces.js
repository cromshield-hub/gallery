import {dimensions} from '../../models/catalogue.js'
export function surface(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'),width,height)
  return canvas
}
export function shade(ctx, gradient, stops, width, height) {
  for (const [position, color] of stops) gradient.addColorStop(position, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}


export function wallLight(color,accent) {
  return surface(1024,640,(ctx,w,h) => {
    ctx.fillStyle = color
    ctx.fillRect(0,0,w,h)
    shade(ctx,ctx.createLinearGradient(0,0,0,h),
      [[0,'#211d2055'],[.42,'#382d271c'],[.94,'#3b312732'],[1,'#2f29266e']],w,h)
    shade(ctx,ctx.createRadialGradient(w/2,h*.56,15,w/2,h*.56,w*.55),
      [[0,'#fffcebba'],[.5,'#fffaee69'],[1,'#fff9f000']],w,h)
    if(accent){
      ctx.fillStyle=accent
      ctx.fillRect(0,h-17,w,17)
      ctx.fillRect(0,22,w,3)
    }
    for(let i=0;i<42000;i++){
      ctx.fillStyle = i%2 ? '#ffffff19' : '#2b252312'
      ctx.fillRect(Math.random()*w,Math.random()*h,1,1)
    }
  })
}

export function floorMap(hall) {
  return surface(1024,2048,(ctx,w,h) => {
    ctx.fillStyle = '#363337'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<100000;i++){
      ctx.fillStyle = i%2 ? '#ffffff0b' : '#00000015'
      ctx.fillRect(Math.random()*w,Math.random()*h,1,2)
    }
    ctx.translate(w/2,h/2)
    ctx.scale(w/hall.width,h/hall.depth)
    function pool(x,z,rx,rz,color) {
      ctx.save()
      ctx.translate(x,z)
      ctx.scale(rx,rz)
      const light = ctx.createRadialGradient(0,0,0,0,0,1)
      light.addColorStop(0,color)
      light.addColorStop(1,color.slice(0,7)+'00')
      ctx.fillStyle = light
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    for (const {z,offset} of hall.bays) {
      for(const side of [-1,1]){
        const wallZ = side>0 ? z-offset : z
        pool(side*5,wallZ+.6,6,6,'#ffefd467')
        pool(side*4.3,wallZ+1.3,1.9,5,'#ffeccd36')
        pool(side*12,z-4,3,10,'#fff6e534')
        pool(side*4,wallZ-1,5,6,'#ffefd42b')
      }
    }
    for (const b of hall.blocks) {
      if(b.type==='tree'){
        pool(b.x,b.z,2,2,'#ffbf4c42')
        pool(b.x,b.z,1.32,1.32,'#140f0ec0')
        continue
      }
      pool(b.x,b.z,b.w*.9+.32,b.d*1.2+.32,'#0000009b')
      ctx.fillStyle = '#14131460'
      ctx.fillRect(b.x-b.w/2-.03,b.z-b.d/2-.04,b.w+.06,b.d+.08)
    }
  })
}


export function lettering(text,detail,paint) {
  return surface(1024,400,ctx => {
    ctx.fillStyle = paint && parseInt(paint.slice(1,3),16)<100 ? '#fff2cf' : '#302c2b'
    ctx.textAlign = 'center'
    ctx.font = '500 136px serif'
    ctx.fillText(text,512,186,1000)
    ctx.font = '54px sans-serif'
    ctx.fillText(detail,512,317,1000)
  })
}

export function labelCanvas(art) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 384
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fcfaf4'
  ctx.fillRect(0,0,768,384)
  ctx.fillStyle = '#996b3a'
  ctx.fillRect(44,44,68,6)
  ctx.font = 'bold 48px sans-serif'
  ctx.fillStyle = '#2d2924'
  ctx.fillText(art.title,44,126,680)
  ctx.font = '34px sans-serif'
  ctx.fillText(art.credit+'   ·   '+dimensions(art),44,192,680)
  ctx.fillStyle = '#625c55'
  ctx.font = '30px sans-serif'
  if (art.reference) {
    const byline = [art.referenceArtist,art.date].filter(Boolean).join(', ')
    ctx.fillText('크기 참고    '+byline,44,272,680)
    ctx.fillText('〈'+art.reference+'〉',32,326,700)
  }
  return canvas
}
