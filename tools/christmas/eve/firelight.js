import {Vector4} from 'three'

// Printed paper uses unlit ink colours while the solid furniture uses
// Lambert shading. Apply the same warm bounce to both in linear colour.
export function firelight(scene,fire){
  const lamp={value:new Vector4()}
  function illuminate(shader){
    shader.uniforms.emberLight=lamp
    shader.vertexShader='varying vec3 hearthPosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      // mvPosition already includes the instance transform on the furniture.
      hearthPosition=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`)
    shader.fragmentShader='varying vec3 hearthPosition;\nuniform vec4 emberLight;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec3 delta=emberLight.xyz-hearthPosition;
      float d2=dot(delta,delta);
      vec3 N=normalize(cross(dFdx(hearthPosition),dFdy(hearthPosition)));
      float incidence=max(0.,dot(N,delta)*inversesqrt(.08+d2));
      float pool=(1.-smoothstep(10.,36.,d2))/(1.+.24*d2);
      float warmth=emberLight.w*pool*(.52+.48*incidence);
      // Limit transmission through the cutouts, especially the printed faces.
      #ifdef USE_ALPHATEST
        warmth*=.49;
      #endif
      // Leave solid ink black and roll off near paper white. No screen-space
      // veil, exposure adjustment or extra geometry in the visitor's path.
      vec3 ink=clamp(outgoingLight,0.,1.);
      vec3 bounce=ink*(1.-ink)*vec3(1.00,.56,.095);
      outgoingLight+=warmth*(bounce-ink*ink*vec3(0.,.04,.22));
      #include <opaque_fragment>`)
  }
  const materials=new Set()
  for(const group of scene.children){
    if(group===fire)continue
    group.traverse(mesh=>{
      if(!mesh.isMesh)return
      for(const m of [mesh.material].flat()){
        if(!m.transparent&&(m.isMeshBasicMaterial||m.isMeshLambertMaterial))materials.add(m)
      }
    })
  }
  for(const material of materials){
    const turn=material.userData.turn
    if(!turn){material.onBeforeCompile=illuminate;continue}
    material.customProgramCacheKey=()=>turn.front?'front':'original'
    material.onBeforeCompile=shader=>{
      illuminate(shader)
      shader.uniforms.turnAmount=turn.blend
      shader.fragmentShader='uniform float turnAmount;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(grain ${turn.front?'>=':'<'} turnAmount)discard;`)
    }
  }
  return (lift,lean)=>{
    const {x,y,z}=fire.position
    lamp.value.set(x+.10*lean,y+.94+.09*lift,z+.49,.82+.20*lift)
  }
}
