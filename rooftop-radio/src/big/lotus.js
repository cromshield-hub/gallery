import {BufferGeometry,Float32BufferAttribute} from 'three'

const {sin,cos,PI}=Math

// Curled paper petals. Every layer rotates half a petal so the seams
// overlap, with warm inner leaves and a darker outer rim.
function petal(){
 const p=[],triangles=[]
 for(let r=0;r<=5;r++){
  const t=r/5
  for(let c=0;c<=4;c++){
   const u=c/2-1,span=.02+.97*sin(PI*t)**.65
   p.push(u*span,t,t*.7+.3*sin(PI*t)+.29*t**5-.18*u*u*span)
   const i=p.length/3-1
   if(r&&c)triangles.push(i-6,i-5,i,i-6,i,i-1)
  }
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute(p,3))
 g.setIndex(triangles);g.computeVertexNormals()
 return g
}
const leaf=petal()
const petals=[
 ['ff4084','ff7299','ffbfd0','ffd4a6'],
 ['ff8436','ffbc49','ffe07b','fff3bc'],
 ['e52654','ff5966','ff9c94','ffccb5'],
 ['c576f0','f499d9','ffb1de','fff0cb']
]
export function lotus(s,g,hue,hanging){
 const {build,cyl,orb,glow,box}=s
 const palette=petals[hue]
 function ring(count,r,y,w,h,d,c,offset){
  for(let j=0;j<count;j++){
   const a=2*PI*(j+offset)/count
   build(g,leaf,r*sin(a),y,r*cos(a),w,h,d,c,0,a,0)
  }
 }
 ring(7,.021,-.145,.134,.117,.301,'509f78',.5)
 ring(9,.032,-.118,.124,.25,.284,palette[0],.5)
 ring(8,.05,-.081,.114,.312,.189,palette[1],0)
 ring(7,.043,-.024,.089,.301,.116,palette[2],.5)
 orb(g,0,.137,0,.148,.169,.148,'#fff5b8')
 glow(g,0,.24,.108,1.21,palette[3])
 glow(g,0,.06,.242,.92,palette[1])
 if(hanging){
  cyl(g,0,-.14,0,.094,.057,.062,'#ffe59a',10)
  box(g,0,-.311,0,.108,.283,.016,'#ffebc6')
  box(g,0,-.434,.011,.08,.021,.007,'#dc4147')
 }
}
