import * as T from 'three'

// The moon is part of the 2003 scene. The other venues keep their own live skies.
export function autumnNight(scene,porch,texture){
 const moon=new T.Vector3(-.805,.223,-.593).normalize()
 const sky=new T.Mesh(new T.SphereGeometry(157,40,32),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{moon:{value:moon}},
  vertexShader:`varying vec3 direction;
   void main(){
    direction=position-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 direction;
   uniform vec3 moon;
   float hash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
   }
   float grain(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   void main(){
    vec3 d=normalize(direction);
    float h=max(0.,d.y);
    vec3 color=mix(vec3(.047,.073,.157),vec3(.005,.016,.061),smoothstep(.01,.31,h));
    color=mix(color,vec3(.001,.003,.019),smoothstep(.26,.82,h));
    float r=distance(d,moon)/.026;
    color+=vec3(.065,.080,.14)*exp(-.47*r)+vec3(.46,.31,.153)*exp(-2.2*r);
    float edge=max(.008,fwidth(r)*.65);
    if(r<1.+edge){
     vec2 p=vec2(dot(d-moon,normalize(vec3(-moon.z,0.,moon.x))),d.y-moon.y)/.026;
     float maria=.6*grain(p*2.6)+.27*grain(p*6.)+.13*grain(p*17.);
     vec3 light=mix(vec3(1.,.91,.65),vec3(.83,.65,.38),smoothstep(.31,.79,maria));
     color=mix(color,light,1.-smoothstep(1.-edge,1.+edge,r));
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }))
 scene.add(sky)
 // A few steady points above the city glow, anchored to the observer's sky.
 const stars=[]
 for(let i=0;i<770;i++){
  const y=.117+.88*(i+.5)/770,r=Math.sqrt(1-y*y),a=i*2.399963
  const direction=new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))
  if(direction.distanceTo(moon)>.10)stars.push(direction.multiplyScalar(146))
 }
 const points=new T.Points(new T.BufferGeometry().setFromPoints(stars),
  new T.PointsMaterial({size:1.35,sizeAttenuation:false,color:'#c9d5ff',fog:false,transparent:true,opacity:.53,depthWrite:false}))
 points.onBeforeRender=(_,__,camera)=>points.matrixWorld.makeTranslation(camera.position.x,camera.position.y,camera.position.z)
 scene.add(points)
 scene.fog=new T.FogExp2('#34446c',.012)
 scene.add(new T.HemisphereLight('#93adfa','#786891',.56))
 const rim=new T.DirectionalLight('#98baff',.68)
 rim.position.copy(moon).multiplyScalar(14);rim.position.y=6
 rim.castShadow=true
 Object.assign(rim.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.12,far:40})
 rim.shadow.mapSize.set(2048,2048)
 rim.shadow.bias=-.00035;rim.shadow.normalBias=.012
 scene.add(rim)
 const pool=new T.PointLight('#ffb569',6.4,4.85,2)
 pool.position.copy(porch)
 scene.add(pool)
 const glow=texture((g,n)=>{
  const r=n/2,falloff=g.createRadialGradient(r,r,0,r,r,r)
  falloff.addColorStop(0,'#fff4beed')
  falloff.addColorStop(.2,'#ffbd6570')
  falloff.addColorStop(.55,'#fd853b1e')
  falloff.addColorStop(1,'#f9893800')
  g.fillStyle=falloff;g.fillRect(0,0,n,n)
 },128)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}))
 halo.position.copy(porch);halo.scale.setScalar(1.03)
 scene.add(halo)
}
