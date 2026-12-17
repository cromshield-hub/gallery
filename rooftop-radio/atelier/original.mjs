// Inspect the untouched version-one actor using the same triangles, vertex
// colours, inverted ink shell and initial pose as the original radio.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {concept} from '../src/big/stage.js'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'

globalThis.FileReader??=class {
 async readAsArrayBuffer(blob){
  this.result=await blob.arrayBuffer()
  this.onloadend()
 }
}
const scene=concept()
scene.pose({songTime:0,time:0})
const actor=scene.performers[1]
const nodes=[]
actor.root.traverse(o=>nodes.push(o))
const color=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const ink=new T.MeshBasicMaterial({color:new T.Color().setRGB(.11,.09,.135,T.SRGBColorSpace)})
for(const [i,g] of nodes.entries()){
 const {p,c,edge}=g.userData
 g.userData={}
 g.name='Part_'+i
 if(!p.length)continue
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const tint=new T.Float32BufferAttribute(c.map(v=>new T.Color().setRGB(v/255,0,0,T.SRGBColorSpace).r),3)
 geo.setAttribute('color',tint)
 geo.computeVertexNormals()
 g.add(new T.Mesh(geo,color))
 if(edge){
  const shell=new T.BufferGeometry(),vertices=[]
  for(let j=0;j<edge.positions.length;j+=9){
   for(const i of [0,6,3]){
    const n=j+i,dist=.009+.002*Math.sin(55*edge.positions[n+1]+32*edge.positions[n])
    for(let axis=0;axis<3;axis++)vertices.push(edge.positions[n+axis]+dist*edge.normals[n+axis])
   }
  }
  shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shell.computeVertexNormals()
  g.add(new T.Mesh(shell,ink))
 }
}
for(const k of ['hips','spine','chest','neck','head'])actor[k].name=k
for(const [i,a] of actor.arms.entries())for(const k of ['shoulder','elbow','hand'])a[k].name=k+i
for(const [i,a] of actor.legs.entries())for(const k of ['thigh','calf','ankle','toe'])a[k].name=k+i
const root=new T.Group()
root.name=actor.model.id
root.add(actor.root)
const bounds=new T.Box3().setFromObject(root,true)
const pos=bounds.getCenter(new T.Vector3())
actor.root.position.set(-pos.x,-bounds.min.y,-pos.z)
root.scale.setScalar(1.78/(bounds.max.y-bounds.min.y))
root.updateMatrixWorld()
const file=await new GLTFExporter().parseAsync(root,{binary:true,trs:true})
writeFileSync(join(process.argv[2],'original.glb'),new Uint8Array(file))
console.log(actor.head.getWorldPosition(new T.Vector3()).toArray())

import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {articulate,testPose} from './joints.js'
const data=readFileSync(join(process.argv[2],'rose.glb'))
const source=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const silver=source.scene.getObjectByName('Polished_bezel').parent
console.log('Link components',silver.children.length)
function checkGeometry(){
 root.updateMatrixWorld(true)
 const triangles=[]
 const v=new T.Vector3()
 root.traverse(o=>{
  if(!o.isMesh||!o.material.isMeshBasicMaterial)return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i+=3){
   const points=[]
   for(let j=0;j<3;j++)points.push(...v.fromBufferAttribute(p,i+j).applyMatrix4(o.matrixWorld).toArray().map(n=>Math.round(n*1e6)))
   triangles.push(points.join(','))
  }
 })
 return triangles.sort().join(';')
}
const rest=checkGeometry()
articulate(root,silver)
if(checkGeometry()!==rest)throw Error('Changed rest pose')
testPose(root,1)
if(checkGeometry()===rest)throw Error('Articulation inactive')
testPose(root,0)
if(checkGeometry()!==rest)throw Error('Rest pose was not recovered')
writeFileSync(join(process.argv[2],'lee.glb'),new Uint8Array(await new GLTFExporter().parseAsync(root,{binary:true,trs:true})))
console.log('Verified original triangles and pose at both ends of the articulation test.')
