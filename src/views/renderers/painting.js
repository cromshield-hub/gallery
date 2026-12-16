import {animate} from '../../logic/winterScenes.js'
import {crowd} from './crowd.js'
import {surface} from './surfaces.js'

// Restore the concealed ground from a clean patch of the same print.
// A transparent silhouette keeps the surrounding figures intact.
function cut(image,{path,donor},sx,sy){
  const bounds=path.match(/[0-9.]+/g).map(Number)
  const xs=bounds.filter((_,i)=>!(i%2)),ys=bounds.filter((_,i)=>i%2)
  const x=Math.min(...xs)-2,y=Math.min(...ys)-2
  const w=Math.max(...xs)-x+2,h=Math.max(...ys)-y+2
  const actor=surface(Math.ceil(w*sx),Math.ceil(h*sy),ctx=>{
    ctx.scale(sx,sy)
    ctx.translate(-x,-y)
    ctx.clip(new Path2D(path))
    ctx.drawImage(image,0,0,image.width/sx,image.height/sy)
  })
  const plate=surface(actor.width,actor.height,ctx=>{
    const [u,v,sw,sh]=donor
    ctx.drawImage(image,u*sx,v*sy,sw*sx,sh*sy,0,0,actor.width,actor.height)
    ctx.globalCompositeOperation='destination-in'
    ctx.drawImage(actor,0,0)
  })
  return {actor,plate,x,y,w:actor.width/sx,h:actor.height/sy}
}

// Accelerate briefly near the bark, then decelerate without reversing the stride.
function sprint(time){
  const age=time%180-67
  return age>0&&age<5?.58*Math.sin(Math.PI*age/5)**2:0
}

export function painting(canvas,source,scene){
  const ctx=canvas.getContext('2d')
  const {width,height}=scene
  const sx=source.width/width,sy=source.height/height
  const layers=Object.fromEntries(Object.entries(scene.masks||{}).map(([k,p])=>[k,cut(source,p,sx,sy)]))
  const temp=document.createElement('canvas')
  const patch=temp.getContext('2d')
  let scaleX,scaleY,dancers
  function resize(limit){
    const ratio=Math.min(1,limit/Math.max(source.width,source.height))
    canvas.width=Math.round(source.width*ratio)
    canvas.height=Math.round(source.height*ratio)
    scaleX=canvas.width/width
    scaleY=canvas.height/height
    dancers=null
    ctx.lineCap='round'
    temp.width=Math.ceil(260*scaleX)
    temp.height=Math.ceil(260*scaleY)
  }
  const {glide}=scene
  function tile(index){
    const {page,u,v,w,h,x,y}=glide.tiles[index]
    ctx.drawImage(glide.sheets[page],u,v,w,h,x,y,w,h)
  }
  const view={
    skater(index,x,y,scale,direction,opacity){
      ctx.save()
      ctx.translate(x,y)
      ctx.scale(scale*direction,scale)
      ctx.globalAlpha=opacity
      tile(index)
      ctx.restore()
    },
    move(id,dx,dy){
      const {plate,actor,x,y,w,h}=layers[id]
      if(Math.abs(dx)+Math.abs(dy)<.01)return
      ctx.drawImage(plate,x,y,w,h)
      ctx.drawImage(actor,x+dx,y+dy,w,h)
    },
    // Sample the composited layer so sleeves, hands and face move with the body.
    // Concentric strips taper displacement to zero at the boundary.
    warp(x,y,rx,ry,dx,dy){
      if(Math.abs(dx)+Math.abs(dy)<.02)return
      const a=Math.round((x-rx)*scaleX),b=Math.round((y-ry)*scaleY)
      const w=Math.round(rx*2*scaleX),h=Math.round(ry*2*scaleY)
      // Filtering can read beyond the current crop into the previous warp.
      patch.clearRect(0,0,temp.width,temp.height)
      patch.drawImage(canvas,a,b,w,h,0,0,w,h)
      for(let i=0;i<6;i++){
        const r=1-i*.114,f=(1-Math.cos(Math.PI*(i+1)/6))/2
        ctx.save()
        ctx.beginPath()
        ctx.ellipse(x,y,rx*r,ry*r,0,0,Math.PI*2)
        ctx.clip()
        ctx.drawImage(temp,0,0,w,h,a/scaleX+dx*f,b/scaleY+dy*f,w/scaleX,h/scaleY)
        ctx.restore()
      }
    },
    glow(x,y,r,color,opacity){
      if(opacity<.001)return
      const g=ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,color)
      g.addColorStop(1,color+'00')
      ctx.fillStyle=g
      ctx.globalAlpha=Math.min(1,opacity)
      ctx.fillRect(x-r,y-r,r*2,r*2)
      ctx.globalAlpha=1
    },
    dot(x,y,w,h,color,opacity){
      if(opacity<.001)return
      ctx.fillStyle=color
      ctx.globalAlpha=Math.min(1,opacity)
      ctx.beginPath()
      ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
      ctx.fill()
      ctx.globalAlpha=1
    },
    line(x,y,a,b,width,color,opacity){
      if(opacity<.001)return
      ctx.globalAlpha=Math.min(1,opacity)
      ctx.strokeStyle=color
      ctx.lineWidth=width
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(a,b)
      ctx.stroke()
      ctx.globalAlpha=1
    }
  }
  return {resize,draw(time,on){
    ctx.resetTransform()
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    if(!on)return
    if(on.rhythm&&glide){
      dancers??=crowd(canvas,source,glide.bpm)
      dancers(ctx,time)
    }
    ctx.scale(scaleX,scaleY)
    if(glide){
      if(on.couple)ctx.drawImage(glide.ground,glide.x,glide.y,glide.width,glide.height)
      for(const layer of glide.tracks)if(on[layer.effect])
        ctx.drawImage(glide.sheets[layer.plate],layer.x,layer.y,layer.w,layer.h)
    }
    animate(scene,time,on,view)
    if(glide){
      function show(index,density=glide.scale,alpha=1){
        const {x,y,w,h,page,u,v}=glide.tiles[index]
        ctx.globalAlpha=alpha
        ctx.drawImage(glide.sheets[page],u,v,w,h,x,y,w/density,h/density)
        ctx.globalAlpha=1
      }
      if(on.couple)show(Math.floor(time%glide.seconds*glide.fps))
      for(const layer of glide.tracks)if(on[layer.effect]){
        let t=time
        if(layer.effect==='dog'&&on.chase)t+=sprint(time)
        show(layer.start+Math.floor(t*glide.fps+1e-7)%layer.count,layer.scale,layer.effect==='carriers'?.84:1)
      }
    }
  }}
}
