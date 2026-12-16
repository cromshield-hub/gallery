import {costume} from './costume.mjs'
import {dogPose,hound} from './dog.mjs'
import {pose,carriers,project as rink,sub,cross} from './pose.mjs'

// Fixed palette shared by all frames. Strokes stay within the aged ochre,
// verdigris and umber range of the reference plate, even in shadow.
const pigments={
  iron:0x796f5d,boot:0x504639,ochre:0x935a19,stocking:0x737952,slate:0x5b5952,
  blue:0x42403a,red:0xa74d2b,green:0x39553e,moss:0x364c35,linen:0x93835d,
  braid:0xba925e,cream:0xbcb39d,glove:0xac773b,rust:0x944531,cane:0xaa885d,
  hair:0x84532d,skin:0xcf9e77,rose:0xcc865c,umber:0x483326
}
export const palette=[[0,0,0,0]]
const range={}
for(const [color,rgb] of Object.entries(pigments)){
  range[color]=palette.length
  for(let k=0;k<11;k++)palette.push([16,8,0].map((s,i)=>{
    const base=(rgb>>s)&255
    return Math.round(k<=6?base+([37,28,22][i]-base)*(6-k)*.125:base+([241,217,177][i]-base)*(k-6)*.121)
  }).concat(232))
}
const shadow=palette.length
for(let i=0;i<12;i++)palette.push([68,49,24,8+i*7])
const edge=palette.length
for(let i=0;i<8;i++)palette.push([67+i*14,57+i*13,41+i*11,139])
const reflect=palette.length
for(let i=0;i<6;i++)palette.push([92,70,37,12+i*6])
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const noise=(x,y)=>((Math.imul(x,3479)^Math.imul(y,15887)^Math.imul(x+y,4013))&255)/255
// The team passes behind the stationary sleigh, never through its passengers.
const foreground=[[447,355],[456,353],[466,354],[470,361],[482,364],[492,378],[501,371],[513,377],[520,375],[533,386],[537,377],[544,370],[544,359],[549,353],[554,350],[558,357],[563,368],[566,376],[572,384],[577,407],[580,424],[585,431],[564,443],[527,443],[512,465],[475,463],[455,397]]
function blocked(x,y){
  if(x>585||y<350)return false
  let inside=false
  for(let i=0,j=foreground.length-1;i<foreground.length;j=i++){
    const [u,v]=foreground[i],[a,b]=foreground[j]
    if((v>y)!==(b>y)&&x<(a-u)*(y-v)/(b-v)+u)inside=!inside
  }
  return inside
}

// Orthogonal edge functions and a per-sample Z buffer handle the joined arms,
// coat over trousers, and bodies changing order on both bends.
export function render(t,scale=2,solo=0,action='pair'){
  const dog=action==='dog',workers=action==='carriers'
  const project=([x,y,z])=>{
    if(!workers&&!dog)return rink([x,y,z])
    const k=(dog?1:.72)/(1-z/510)
    return dog?[598+x*k,455+(.31*z-y)*k,z]:[290+x*k,350+(.232*z-y)*k,z]
  }
  const bodies=dog?[dogPose(t)]:workers?carriers(t):pose(t,solo)
  const triangles=[]
  let l=Infinity,r=-Infinity,top=Infinity,bottom=-Infinity
  const vertex=v=>{
    const p=project(v)
    if(!p.every(Number.isFinite))throw Error(action+' produced a non-finite vertex at '+t)
    l=Math.min(l,p[0]);r=Math.max(r,p[0]);top=Math.min(top,p[1]);bottom=Math.max(bottom,p[1])
    return p
  }
  const draw=dog?hound:costume
  for(const body of bodies)draw(body,(a,b,c,color)=>{
    const [x,y,z]=cross(sub(b,a),sub(c,a))
    const light=(.64*y-.55*x+.31*z)*Math.sign(z)/(Math.hypot(x,y,z)||1)
    triangles.push([vertex(a),vertex(b),vertex(c),range[workers&&body.load===1&&color==='ochre'?'stocking':solo?({ochre:"slate",green:"red",linen:"rust",blue:"umber"}[color]||color):color],light])
  },solo)
  const left=Math.floor((l-(dog?5:9))*scale),above=Math.floor((top-2)*scale)
  const width=Math.ceil((r+(dog?5:10))*scale)-left,height=Math.ceil((bottom+(dog?11:workers?15:24))*scale)-above
  const ss=2,W=width*ss,H=height*ss
  const depth=new Float32Array(W*H).fill(-Infinity),paint=new Uint8Array(W*H)
  const pixels=new Uint8Array(width*height)
  for(const [a,b,c,base,light] of triangles){
    const ax=(a[0]*scale-left)*ss,ay=(a[1]*scale-above)*ss
    const bx=(b[0]*scale-left)*ss,by=(b[1]*scale-above)*ss
    const cx=(c[0]*scale-left)*ss,cy=(c[1]*scale-above)*ss
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(Math.abs(area)<.001)continue
    const x0=Math.floor(Math.min(ax,bx,cx)),x1=Math.ceil(Math.max(ax,bx,cx))
    const y0=Math.floor(Math.min(ay,by,cy)),y1=Math.ceil(Math.max(ay,by,cy))
    const tone=(dog?4.35:5.07)+light*(dog?4.1:3.64)
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/area
      const v=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/area
      if(u<0||v<0||u+v>1)continue
      const i=y*W+x,z=a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v
      if(z<=depth[i])continue
      depth[i]=z
      const brush=.77*noise(x>>1,y>>3)+.47*noise(x>>1,y>>1)-.62
      paint[i]=base+clamp(Math.round(tone+1.7*brush),1,10)
    }
  }
  // Subtle, broken vertical reflections and soft contact shadows per blade.
  for(const body of bodies){
    const [x0,y0]=project(body.home)
    const footY=Math.round(y0*scale)-above
    for(let y=0;y<(dog?10:22)*scale&&footY+y<height;y++){
      for(let x=Math.max(0,Math.round(x0*scale)-left-17*scale);x<Math.min(width,(x0+17)*scale-left);x++){
        const yy=footY-y*2
        if(yy<0)break
        const i=(footY+y)*width+x
        const smear=Math.round(7*(noise(y,5)-.5))
        if(paint[yy*ss*W+ss*x+smear])pixels[i]=reflect+Math.round((1-y/(22*scale))*(2+3*noise(x>>3,y)))
      }
    }
    for(const leg of body.legs){
      const [u,v]=project(leg.base)
      for(let y=-6*scale;y<=6*scale;y++)for(let x=-14*scale;x<14*scale;x++){
        const k=Math.round(11*(1-leg.recovery*.78)*Math.exp(-((x/scale/6)**2+(y/scale/1.65)**2)))
        const ix=Math.round(u*scale)-left+x,iy=Math.round(v*scale)-above+y
        if(k>0&&ix>=0&&ix<width&&iy>=0&&iy<height)pixels[iy*width+ix]=shadow+k
      }
    }
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const pos=y*width+x
    if(action==='pair'&&!solo&&blocked((x+left)/scale,(y+above)/scale)){pixels[pos]=0;continue}
    const i=(y*ss)*W+x*ss
    const a=paint[i],b=paint[i+1],c=paint[i+W],d=paint[i+W+1]
    const count=!!a+!!b+!!c+!!d
    if(!count)continue
    const picked=d||a||b||c
    if(count<3)pixels[pos]=edge+clamp(Math.round((palette[picked][0]-64)/18),0,7)
    else{
      const border=!paint[i-1]||!paint[i+2]||!paint[i-W]||!paint[i+W*2]
      pixels[pos]=border?Math.max(picked-2,picked-(picked-1)%11):picked
    }
  }
  return {x:left/scale-(solo?598:0),y:above/scale-(solo?390:0),width,height,pixels}
}
