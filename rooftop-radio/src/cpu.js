// Software fallback for browsers where WebGL2 is unavailable.
import {Matrix4} from 'three'
export function software(parts){
 const m=new Matrix4(),vp=new Matrix4()
 let zbuf,xyz=new Float32Array(Math.max(...parts.map(g=>g.userData.p.length)))
 return function draw(rgba,w,h,cam,t,px){
  if(!zbuf||zbuf.length!==w*h)zbuf=new Float32Array(w*h)
  rgba.fill(0);zbuf.fill(-1000)
  cam.updateMatrixWorld();parts[0].parent.updateMatrixWorld()
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  for(let g of parts){
   if(g.userData.off)continue
   let {p,c}=g.userData,a=m.multiplyMatrices(vp,g.matrixWorld).elements
   for(let i=0;i<p.length;i+=3){
    let x=p[i],y=p[i+1],z=p[i+2],d=1/(x*a[3]+y*a[7]+z*a[11]+a[15])
    xyz[i]=w*.5*(1+(x*a[0]+y*a[4]+z*a[8]+a[12])*d)-.5
    xyz[i+1]=h*.5*(1-(x*a[1]+y*a[5]+z*a[9]+a[13])*d)-.5
    xyz[i+2]=d
   }
   for(let i=0;i<p.length;i+=9){
    let x=xyz[i],y=xyz[i+1],u=xyz[i+3],v=xyz[i+4],s=xyz[i+6],r=xyz[i+7]
    let x1=Math.max(0,Math.ceil(Math.min(x,u,s))),x2=Math.min(w-1,Math.max(x,u,s))
    let y1=Math.max(0,Math.ceil(Math.min(y,v,r))),y2=Math.min(h-1,Math.max(y,v,r))
    if(x2<x1||y2<y1)continue
    u-=x;v-=y;s-=x;r-=y
    let d=u*r-s*v;if(Math.abs(d)<.0001)continue
    r/=d;s/=d;u/=d;v/=d
    let z=xyz[i+2],dz1=xyz[i+5]-z,dz2=xyz[i+8]-z
    for(let j=y1;j<=y2;j++){
     let f=(x1-x)*r-(j-y)*s,b=(j-y)*u-(x1-x)*v
     for(let k=x1;k<=x2;k++,f+=r,b-=v){
      if(f<0||b<0||f+b>1)continue
      let index=k+j*w,depth=z+dz1*f+dz2*b
      if(zbuf[index]>depth)continue
      zbuf[index]=depth;index*=4
      rgba[index]=c[i];rgba[index+1]=c[i+1];rgba[index+2]=c[i+2];rgba[index+3]=255
     }
    }
   }
  }
  for(let g of parts){
   if(g.userData.off)continue
   let a=m.multiplyMatrices(vp,g.matrixWorld).elements
   if(g.scale.x<.01)continue
   const {glow,power}=g.userData
   for(let n=0;n<glow.length;n++){
    let [x,y,z,size,color]=glow[n]
    const pulse=power?power.array[n]:0
    const led=glow[n][5]==='led'
    if(led&&!pulse)continue
    if(!led)size*=1+2.65*pulse
    if(size<0){y=.4+((y-t*(.45+.35*(color>>16)/255))%7.5+7.5)%7.5;x+=.33*Math.sin(t*.7+z*6+x);color=0xe3efff}
    let d=1/(x*a[3]+y*a[7]+z*a[11]+a[15])
    const X=w*.5*(1+(x*a[0]+y*a[4]+z*a[8]+a[12])*d),Y=h*.5*(1-(x*a[1]+y*a[5]+z*a[9]+a[13])*d)
    let rad=Math.max(1,Math.abs(size)*px*d*.5*g.scale.x)
    for(let j=Math.max(0,Math.ceil(Y-rad));j<=Y+rad&&j<h;j++){
     for(let k=Math.max(0,Math.ceil(X-rad));k<=X+rad&&k<w;k++){
      let i=j*w+k
      if(zbuf[i]>d+.00002)continue
      let f=1-Math.sqrt((j-Y)**2+(k-X)**2)/rad
      if(f<=0)continue
      if(led){
       const lamp=Math.hypot(k-X,(j-Y)*1.65)/rad
       const q=Math.max(0,Math.min(1,(.52-lamp)/.28))
       f=Math.min(1,pulse*(.84*q*q*(3-2*q)+.44*f*f))
      }else{
       const ray=pulse?Math.max(0,1-18*Math.min(Math.abs(j-Y),Math.abs(k-X))/rad):0
       f=Math.min(1,f*f*(.76+.38*pulse)+pulse*ray*ray*f*.7)
      }
      i*=4
      let old=rgba[i+3]/255,alpha=Math.min(1,old+f)
      rgba[i]=(old*rgba[i]+(color>>16)*f)/alpha
      rgba[i+1]=(old*rgba[i+1]+(color>>8&255)*f)/alpha
      rgba[i+2]=(old*rgba[i+2]+(color&255)*f)/alpha;rgba[i+3]=255*alpha
     }
    }
   }
  }
 }
}
