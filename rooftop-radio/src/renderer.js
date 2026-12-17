import * as T from 'three'
import {software} from './cpu.js'
const {sin,cos,PI,min,max}=Math

export function mountScene(cv,{parts,pose,root,moon},view={}){
 const {height=15.6,width=20.6,focus=2.49,snow=740,quality=1.85,budget=2100000}=view
 const gl=!location.search.includes('cpu')&&cv.getContext('webgl2',{alpha:true,antialias:true})
 const renderer=gl&&new T.WebGLRenderer({canvas:cv,context:gl,alpha:true,antialias:true})
 const cam=new T.PerspectiveCamera(33,1,.1,90),world=new T.Scene()
world.add(root)
const raster=!gl&&software(parts),ctx2=!gl&&cv.getContext('2d')
let pixels
const t={value:0},px={value:1}
const solid=new T.ShaderMaterial({
 vertexShader:'attribute vec3 tint; varying vec3 v; void main(){v=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}',side:T.DoubleSide
})
const point=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{px,t},
 vertexShader:`attribute vec3 tint; attribute float size,power,led; uniform float px,t; varying vec3 col; varying float pulse,dotLight;
 void main(){
 vec3 a=position; col=tint; pulse=power; dotLight=led;
 if(size<0.){a.y=.4+mod(a.y-t*(.45+.35*tint.x),7.5);a.x+=.33*sin(t*.7+a.z*6.+a.x);col=vec3(.89,.94,1.);}
 vec4 p=modelViewMatrix*vec4(a,1.);
 gl_Position=projectionMatrix*p;gl_PointSize=max(1.25,abs(size)*(led>.5?1.:1.+2.65*power)*px*length(modelMatrix[0].xyz)/-p.z);
 if(length(modelMatrix[0].xyz)<.01) col=vec3(0.);
 if(led>.5&&power==0.)gl_Position=vec4(2.,2.,2.,1.);
 }`,
 fragmentShader:`varying vec3 col; varying float pulse,dotLight;
 void main(){
  vec2 d=abs(gl_PointCoord-.5)*2.;
  float a=max(0.,1.-length(d));
  float ray=max(0.,1.-min(d.x,d.y)*18.);
  float glow=a*a*(.76+pulse*.38)+pulse*ray*ray*a*.7;
  if(dotLight>.5){
   float lamp=length(vec2(d.x,d.y*1.65));
   glow=pulse*(.84*(1.-smoothstep(.24,.52,lamp))+.44*a*a);
  }
  gl_FragColor=vec4(col,min(1.,glow));
 }`
})
function geo(p,c){
 const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(p,3));m.setAttribute('tint',new T.Uint8BufferAttribute(c,3,true));return m
}
// Expand only the far side of each paper surface to leave a fine ink contour.
const outline=new T.ShaderMaterial({
 side:T.BackSide,
 vertexShader:`void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec3 n=normalize(normalMatrix*normal);
  p.xyz+=n*(.009+.002*sin(55.*position.y+32.*position.x));
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:'void main(){gl_FragColor=vec4(.11,.09,.135,1.);}'
})
const backdrop=solid.clone()
backdrop.uniforms.dim={value:0}
backdrop.fragmentShader='uniform float dim; varying vec3 v; void main(){gl_FragColor=vec4(mix(v,vec3(.073,.07,.139),dim),1.);}'
for(let g of parts){
 const {p,c,glow}=g.userData
 if(p.length){
  const mesh=geo(p,c)
  if(g.userData.positions)mesh.setAttribute('position',g.userData.positions)
  g.add(new T.Mesh(mesh,g.userData.performer||!view.portraits?solid:backdrop))
  const edge=g.userData.edge
  if(edge){
   const shell=new T.BufferGeometry()
   shell.setAttribute('position',new T.Float32BufferAttribute(edge.positions,3))
   shell.setAttribute('normal',new T.Float32BufferAttribute(edge.normals,3))
   g.add(new T.Mesh(shell,outline))
  }
 }
 if(g===parts[0])for(let i=0;i<snow;i++)glow.push([Math.random()*13.2-6.6,Math.random()*7.5,Math.random()*9.8-4.9,-.042-Math.random()*.105,Math.random()*16777216|0])
 if(glow.length){
  let P=[],C=[],S=[]
  for(let [x,y,z,r,k] of glow){P.push(x,y,z);C.push(k>>16,k>>8&255,k&255);S.push(r)}
  const m=geo(P,C)
  m.setAttribute('size',new T.Float32BufferAttribute(S,1))
  m.setAttribute('led',new T.Float32BufferAttribute(glow.map(v=>v[5]==='led'?1:0),1))
  m.setAttribute('power',g.userData.power||new T.BufferAttribute(new Float32Array(S.length),1))
  const obj=new T.Points(m,point);obj.frustumCulled=false;g.add(obj)
 }
}
 function render(frame){
  const {yaw,tilt,time}=frame
  const w=max(1,cv.clientWidth),h=max(1,cv.clientHeight)
  const ratio=min(devicePixelRatio||1,gl?quality:1.4,Math.sqrt((gl?budget:710000)/(w*h)))
  const W=Math.round(w*ratio),H=Math.round(h*ratio)
  if(cv.width!==W||cv.height!==H||(!gl&&!pixels)){
   if(gl)renderer.setSize(W,H,false)
   else {cv.width=W;cv.height=H;pixels=ctx2.createImageData(W,H)}
  }
  pose(frame)
  t.value=time
  const D=32,aspect=w/h,span=max(height,width/aspect)
  const zoom=frame.zoom
  backdrop.uniforms.dim.value=(frame.portrait||0)*.68
  cam.aspect=aspect
  cam.fov=2*Math.atan(span/(2*D*zoom))*180/PI
  cam.updateProjectionMatrix()
  const center=frame.center??(focus-.34*min(1,max(0,zoom-1)))
  cam.position.set((frame.x||0)+D*sin(yaw)*cos(tilt),center+D*sin(tilt),(frame.z||0)+D*cos(yaw)*cos(tilt))
  cam.lookAt(frame.x||0,center,frame.z||0)
  moon.quaternion.copy(cam.quaternion)
  px.value=H*D/span*zoom
  if(gl)renderer.render(world,cam)
  else {raster(pixels.data,W,H,cam,time,px.value);ctx2.putImageData(pixels,0,0)}
 }
 return {render,accelerated:!!gl}
}
