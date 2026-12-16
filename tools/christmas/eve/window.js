import * as T from 'three'

// The window is an opening in the printed wall. All coordinates for the
// opening and wooden muntins come from the 1536 x 1024 room illustration.
export function winterWall(textures,width,height,pixels,pair=0){
  const mirror=pair===2
  const group=new T.Group()
  group.name='눈 내리는 창'
  const x=u=>width*(mirror?1-u/pixels:u/pixels)
  const y=v=>height*(1-v/525)
  const u0=447,u1=617,v0=129,v1=309
  const left=Math.min(x(u0),x(u1)),right=Math.max(x(u0),x(u1))
  const w=right-left,h=y(v0)-y(v1),cx=(left+right)/2,cy=y(v1)+h/2
  const print=new T.MeshBasicMaterial({map:textures.room,side:T.DoubleSide})
  function strip(a,b,c,d){
    if(b<=a)return
    const geom=new T.PlaneGeometry(Math.abs(x(b)-x(a)),y(c)-y(d))
    const uv=geom.attributes.uv
    for(let i=0;i<uv.count;i++){
      const t=mirror?1-uv.getX(i):uv.getX(i)
      uv.setXY(i,(a+(b-a)*t)/1536,1-(d+(c-d)*uv.getY(i))/1024)
    }
    const plane=new T.Mesh(geom,print)
    plane.position.set((x(a)+x(b))/2,(y(c)+y(d))/2,0)
    group.add(plane)
  }
  strip(0,u0,0,525)
  strip(u1,pixels,0,525)
  strip(u0,Math.min(u1,pixels),0,v0)
  strip(u0,Math.min(u1,pixels),v1,525)
  const frame=new T.MeshLambertMaterial({color:0x946138})
  const trim=new T.MeshLambertMaterial({color:0xeaca88})
  function rail(px,py,pz,a,b,d,material){
    const mesh=new T.Mesh(new T.BoxGeometry(a,b,d),material)
    mesh.position.set(px,py,pz)
    group.add(mesh)
  }
  for(let i=0;i<=6;i++){
    const px=left+i*w/6
    const thickness=i===3?.037:i===0||i===6?.045:.018
    rail(px,cy,.012,thickness,h+.04,.044,frame)
    rail(px-.004,cy,.035,thickness*.38,h,.004,trim)
  }
  for(let i=0;i<=5;i++){
    const py=y(v1)+i*h/5
    rail(cx,py,.008,w,i%5?.019:.04,.043,frame)
    rail(cx,py+.006,.031,w,.006,.003,trim)
  }
  rail(cx,y(v1)-.063,.042,w+.19,.036,.17,trim)
  rail(cx,y(v1)-.099,.036,w+.14,.036,.124,frame)

  // Both halves of the rear sash share one uninterrupted outdoor volume.
  if(mirror)return group
  const centre=pair?width:cx
  const radius=pair?2.42:1.46
  // A shallow exterior diorama. The landscape curves around the opening so
  // oblique views never look past its edge, even close to the windowsill.
  const sky=new T.Mesh(new T.SphereGeometry(1,48,32,Math.PI,Math.PI),new T.ShaderMaterial({
    uniforms:{winter:{value:textures.winter},offset:{value:pair?.40:.5}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D winter;
      uniform float offset;
      varying vec3 ray;
      void main(){
        vec2 uv=vec2(offset,.446)+ray.xy*vec2(.49,offset<.5?.31:.49);
        gl_FragColor=texture2D(winter,uv);
        #include <colorspace_fragment>
      }`,
    side:T.BackSide
  }))
  // Only the exterior half should render. A closed sphere would intersect
  // the interior when the eye moves away from the glass.
  sky.scale.set(radius,1.35,.63)
  sky.position.set(centre,cy,-.006)
  group.add(sky)
  // Distribute the flakes through the depth behind the glass. The window
  // bars and the surrounding wall occlude them with the normal depth test.
  let seed=pair?2435:385
  const rand=()=>(seed=seed*16807%2147483647)/2147483647
  const pos=[],motion=[]
  for(let i=0;i<(pair?640:350);i++){
    pos.push((rand()-.5)*radius*1.77,rand(),-.035-rand()*.53)
    motion.push(.15+.34*rand(),rand()*6.28,.006+.022*rand())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('fall',new T.Float32BufferAttribute(motion,3))
  const flakes=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{time:{value:0},height:{value:1}},
    vertexShader:`
      uniform float time,height;
      attribute vec3 fall;
      void main(){
        vec3 p=position;
        p.y=1.92*(.5-fract(position.y+time*fall.x/1.92));
        p.x+=.07*sin(time*1.2+fall.y)+.05*sin(time*.64+p.y);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(height*.5*projectionMatrix[1][1]*fall.z/-view.z,1.9,24.);
      }`,
    fragmentShader:`
      void main(){
        float a=1.-smoothstep(.21,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.97,.99,1.,a*.95);
      }`,
    transparent:true,depthWrite:false
  }))
  flakes.position.set(centre,cy,0)
  flakes.frustumCulled=false
  flakes.name='창밖의 눈송이'
  group.add(flakes)
  group.userData.animate=(time,height)=>{
    flakes.material.uniforms.time.value=time
    flakes.material.uniforms.height.value=height
  }
  return group
}
