import * as T from 'three'
const {sin}=Math
const pearl=new T.MeshBasicMaterial({color:'#eddbcd',vertexColors:true,side:T.DoubleSide})
const ink=new T.MeshBasicMaterial({color:'#1c1824'})
const palette=Array.from({length:256},(_,i)=>new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r)
export function dress(root){
 const parts=[]
 root.traverse(n=>parts.push(n))
 for(const g of parts){
  const {p,c,edge}=g.userData
  if(!p?.length)continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c.map(x=>palette[x]),3))
  if(g.userData.indices)geo.setIndex(g.userData.indices)
  if(g.userData.pucker)geo.morphAttributes.position=[new T.Float32BufferAttribute(g.userData.pucker,3)]
  let material=pearl
  if(g.userData.map){
   geo.setAttribute('uv',g.userData.uv)
   material=pearl.clone()
   material.map=g.userData.map
  }
  g.add(new T.Mesh(geo,material))
  if(edge){
   const shell=new T.BufferGeometry(),vertices=[]
   for(let j=0;j<edge.positions.length;j+=9)for(const i of [0,6,3]){
    const n=j+i,d=.008+.002*sin(55*edge.positions[n+1]+32*edge.positions[n])
    for(let a=0;a<3;a++)vertices.push(edge.positions[n+a]+d*edge.normals[n+a])
   }
   shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   g.add(new T.Mesh(shell,ink))
  }
  g.userData={}
 }
}
