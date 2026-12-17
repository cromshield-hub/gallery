import * as T from 'three'
const {sin,cos,min}=Math,tau=2*Math.PI
export function workshop({indexed=false}={}){
 let seed=2412
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const parts=[], cube=new T.BoxGeometry(), ball=new T.IcosahedronGeometry(1), forms={}
 const root=new T.Group()
 function part(parent,x=0,y=0,z=0){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.userData={p:[],c:[],glow:[],paper:parent.userData.paper};parts.push(g);return g
 }
 const stage=part(root),lamps=part(stage)
 function light(x,y,z,r,c,group,position){
  lamps.userData.glow.push([x,y,z,r,parseInt(c.slice(1),16),group,position])
 }
 function build(g,geo,x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
  const q=rx?.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const p=geo.attributes.position,n=geo.attributes.normal,ix=geo.index,v=new T.Vector3(),D=g.userData
  const rgb=parseInt(col.replace('#',''),16),flat=col[0]=='#'
  const edge=D.paper===col && (D.edge??={positions:[],normals:[]})
  // Detailed mesh actors can retain shared vertices. The CPU renderer
  // and ink outlines still consume an expanded triangle list.
  const compact=indexed&&!D.paper
  if(compact){
   const index=D.indices??=[],base=D.p.length/3
   for(let i=0;i<(ix?ix.count:p.count);i++)index.push(base+(ix?ix.getX(i):i))
  }
  const expand=ix&&!compact
  for(let i=0;i<(expand?ix.count:p.count);i++){
    const j=expand?ix.getX(i):i
    v.fromBufferAttribute(p,j);v.set(v.x*w,v.y*h,v.z*d).applyQuaternion(q)
    D.p.push(x+v.x,y+v.y,z+v.z)
    if(edge){
     edge.positions.push(x+v.x,y+v.y,z+v.z)
     v.fromBufferAttribute(n,j)
     v.set(v.x/w,v.y/h,v.z/d).normalize().applyQuaternion(q)
     edge.normals.push(v.x,v.y,v.z)
    }
    v.fromBufferAttribute(n,j).applyQuaternion(q)
    let s=flat?1:.76+.21*v.y+.15*v.z-.15*v.x
    D.c.push(min(255,Math.round((rgb>>16)*s)),min(255,Math.round((rgb>>8&255)*s)),min(255,Math.round((rgb&255)*(flat?1:s*.65+.35))))
  }
 }
 const box=(g,x,y,z,w,h,d,c,rx,ry,rz)=>build(g,cube,x,y,z,w,h,d,c,rx,ry,rz)
 const orb=(g,x,y,z,w,h,d,c)=>build(g,ball,x,y,z,w,h,d,c)
 const cyl=(g,x,y,z,r,h,b,c,n=10,rx,ry,rz)=>build(g,forms[n+':'+r/b]??=new T.CylinderGeometry(r/b,1,1,n),x,y,z,b,h,b,c,rx,ry,rz)
 function line(g,x,y,z,X,Y,Z,w,c,d=w){
  const a=new T.Vector3(X-x,Y-y,Z-z),h=a.length()
  box(g,(x+X)/2,(y+Y)/2,(z+Z)/2,w,h,d,c,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.normalize()))
 }
 function glow(g,x,y,z,r,c){g.userData.glow.push([x,y,z,r,parseInt(c,16)])}
 const ice='daeaff',gold='#ffce67',warm='#fff3bd',dark='182038',ir='333959',red='ee2c44',wood='91364a'
 const lights=[warm,'#ff6251','#ffe383','#5eeada','#ffbc47']
 function bulb(g,x,y,z,r,c=warm){
  orb(g,x,y,z,r,r,r,c);glow(g,x,y,z,r*7,c.slice(1))
 }
 function star(g,x,y,z,r,c){
  for(let i=0;i<5;i++){
   let a=i*tau/5
   line(g,x,y,z,x+sin(a)*r,y+cos(a)*r,z,.31*r,c,.22*r)
  }
  orb(g,x,y,z,.53*r,.53*r,.27*r,c)
 }
 return {root,parts,part,stage,lamps,light,build,box,orb,cyl,line,glow,bulb,star,rand,ice,gold,warm,dark,ir,red,wood,lights}
}
