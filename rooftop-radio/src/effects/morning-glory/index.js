import * as T from 'three'
import {envelopes} from './response.js'
import preset from './preset.json' with {type:'json'}
export {preset}
const {sin,cos,PI,min,max}=Math
const up=new T.Vector3(0,1,0)
const dynamic=a=>a.setUsage(T.DynamicDrawUsage)

// One shared trumpet surface. The tube stays attached while the five
// folded ridges untwist and the lip rolls back.
function corollas(cfg,opening){
 const geometry=new T.PlaneGeometry(1,1,40,18)
 geometry.setAttribute('bloom',dynamic(new T.InstancedBufferAttribute(opening,1)))
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{radius:{value:cfg.radius},rest:{value:cfg.response.rest}},
  vertexShader:`
   uniform float radius,rest;
   attribute float bloom;
   varying vec3 pigment;
   void main(){
    float f=rest+(1.-rest)*bloom;
    float t=max(0.,(uv.y-.166667)*1.2);
    float a=uv.x*6.2831853+.94*t*(1.-f);
    float folds=cos(5.*a+1.3*(1.-t));
    float lip=smoothstep(.62,1.,t);
    float tube=.055+.155*t;
    float bud=mix(tube,.052,smoothstep(.56,1.,t));
    float r=radius*mix(bud,tube+.81*pow(t,3.25),f)*(1.+(.12-.06*f)*folds*lip);
    float y=radius*(.86*min(1.,6.*uv.y)+t*(1.61-.49*f)-.25*f*lip+.068*folds*lip);
    r*=smoothstep(.0,.04,uv.y);
    vec3 p=vec3(r*cos(a),y,r*sin(a));
    float vein=pow(max(0.,folds),10.)*.32;
    vec3 color=mix(instanceColor,vec3(.91,.79,1.),vein+.23*smoothstep(.91,1.,t));
    vec3 throat=mix(vec3(1.,.66,.19),vec3(1.,.95,.79),smoothstep(.18,.56,t));
    pigment=mix(throat,color,smoothstep(.48,.8,t))*(.29+.91*bloom);
    pigment*=.90+.10*folds;
    pigment=mix(vec3(.048,.11,.026),pigment,smoothstep(.09,.29,t));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying vec3 pigment;
   void main(){
    gl_FragColor=vec4(pigment,1.);
    #include <colorspace_fragment>
   }`
 })
 const flowers=new T.InstancedMesh(geometry,material,cfg.count)
 flowers.name=cfg.id
 flowers.frustumCulled=false
 return flowers
}

function pollenCloud(cfg){
 const {limit,color}=cfg
 const geometry=new T.BufferGeometry()
 const pos=dynamic(new T.BufferAttribute(new Float32Array(limit*3),3))
 const alpha=dynamic(new T.BufferAttribute(new Float32Array(limit),1))
 geometry.setAttribute('position',pos);geometry.setAttribute('strength',alpha)
 const cloud=new T.Points(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{gold:{value:new T.Color(color)}},
  vertexShader:`attribute float strength; varying float brightness;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    brightness=strength;
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp((37.+34.*strength)/max(.1,-p.z),4.,15.);
   }`,
  fragmentShader:`uniform vec3 gold; varying float brightness;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float d=dot(p,p);
    float light=exp(-d*4.)*.43+exp(-d*22.)*1.26;
    gl_FragColor=vec4(gold,light*brightness);
    #include <colorspace_fragment>
   }`
 }))
 cloud.frustumCulled=false
 geometry.setDrawRange(0,0)
 const grains=Array.from({length:limit},()=>({origin:new T.Vector3(),age:0,life:0}))
 let cursor=0,time=0
 function emit(at,level,random){
  const g=grains[cursor]
  cursor=(cursor+1)%limit
  g.origin.copy(at)
  g.origin.x+=(random()-.5)*.11;g.origin.z+=(random()-.5)*.11
  g.age=0;g.life=cfg.lifetime*(.68+.43*random())
  g.phase=random()*2*PI;g.light=(.66+.44*random())*(.81+.29*level)
 }
 function move(dt){
  time+=dt
  let n=0
  for(const g of grains){
   if(g.age>=g.life)continue
   g.age+=dt
   const t=min(1,g.age/g.life),p=g.origin
   const drift=cfg.drift*t
   pos.setXYZ(n,p.x+drift*(sin(g.phase+time*1.8)+.7),
    p.y-cfg.fall*(.38*t+.62*t*t),p.z+drift*cos(g.phase+time*1.3))
   alpha.setX(n,g.light*min(1,t*9)*(1-t*t*t)*(.91+.09*sin(g.phase+time*4.3)))
   n++
  }
  geometry.setDrawRange(0,n)
  if(n)pos.needsUpdate=alpha.needsUpdate=true
 }
 return {cloud,emit,move}
}

// The caller supplies a left-to-right Three.js curve in local metres.
export function morningGlory(curve,{config=preset,face=new T.Vector3(0,0,1),seed=2003}={}){
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {count,palette,radius}=config
 const {opening,dust,update}=envelopes(config)
 const blooms=corollas(config,opening),pollen=pollenCloud(config.pollen)
 const group=new T.Group(),sources=[],budget=new Float32Array(count)
 group.add(blooms,pollen.cloud)
 const local=new T.Object3D()
 const midpoint=curve.getPointAt(.5)
 const facing=face.clone().normalize()
 for(let i=0;i<count;i++){
  const t=(i+.5)/count
  local.position.copy(curve.getPointAt(t))
  const axis=midpoint.clone().sub(local.position).multiplyScalar(.18).clampLength(0,.48)
  axis.add(facing).normalize().applyAxisAngle(up,(random()-.5)*.46)
  axis.y-=.19+random()*.39;axis.normalize()
  local.quaternion.setFromUnitVectors(up,axis)
  local.rotateY(PI*random());local.scale.setScalar(.86+random()*.25)
  local.updateMatrix()
  blooms.setMatrixAt(i,local.matrix)
  blooms.setColorAt(i,new T.Color(palette[i%palette.length]))
  sources.push(local.position.clone().addScaledVector(axis,1.88*radius*local.scale.x))
  budget[i]=random()
 }
 function tick(frame){
  const dt=min(.15,max(0,frame.dt))
  update({...frame,dt})
  blooms.geometry.attributes.bloom.needsUpdate=true
  // Make room for the full fall even when every band is at maximum.
  let rate=0
  for(const amount of dust)rate+=amount
  const density=min(1,config.pollen.limit/(max(1,rate)*config.pollen.lifetime*1.12))
  for(let i=0;i<count;i++){
   budget[i]+=dust[i]*dt*density
   while(budget[i]>=1){
    pollen.emit(sources[i],opening[i],random)
    budget[i]--
   }
  }
  pollen.move(dt)
 }
 function dispose(){
  group.removeFromParent()
  blooms.dispose()
  for(const mesh of group.children){mesh.material.dispose();mesh.geometry.dispose()}
 }
 return {group,tick,dispose}
}
