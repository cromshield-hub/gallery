import {test} from 'node:test'
import assert from 'node:assert/strict'
import {LineCurve3,Vector3} from 'three'
import {morningGlory,preset} from '../src/effects/morning-glory/index.js'
import {envelopes} from '../src/effects/morning-glory/response.js'

const frame={dt:1/60,playing:true,bands:new Float32Array(33)}
test('low and high frequencies open opposite flowers, with more pollen from stronger signals',()=>{
 const e=envelopes()
 const bands=frame.bands.slice()
 bands[0]=.55;bands[32]=1
 for(let i=0;i<60;i++)e.update({...frame,bands})
 assert.ok(e.opening.at(-1)>e.opening[0]&&e.opening[0]>0)
 assert.ok(e.dust.at(-1)>e.dust[0]&&e.dust[0]>0)
 assert.ok(e.opening.slice(1,-1).every(v=>v===0))
})
test('brief peaks linger, then settle in silence, on pause or without tab audio',()=>{
 for(const end of [{bands:null},{playing:false},{lights:false},{bands:frame.bands}]){
  const e=envelopes()
  const peak={...frame,bands:frame.bands.slice().fill(.9)}
  e.update(peak)
  const first=e.opening[0]
  e.update(frame)
  assert.ok(e.opening[0]>first&&e.opening[0]<.5)
  for(let i=0;i<300;i++)e.update({...peak,...end})
  assert.ok(e.opening.every(x=>!x)&&e.dust.every(x=>!x))
 }
})
test('a reusable 3D vine uses one flower batch and a bounded drifting particle pool',()=>{
 const fx=morningGlory(new LineCurve3(new Vector3(),new Vector3(4,0,0)))
 const [mesh,cloud]=fx.group.children
 assert.equal(mesh.count,preset.count)
 const loud={...frame,bands:frame.bands.slice().fill(1)}
 for(let i=0;i<220;i++)fx.tick(loud)
 assert.ok(cloud.geometry.drawRange.count>0&&cloud.geometry.drawRange.count<=preset.pollen.limit)
 const y=cloud.geometry.attributes.position
 assert.ok(Array.from({length:cloud.geometry.drawRange.count},(_,i)=>y.getY(i)).some(v=>v<-.5))
 for(let i=0;i<300;i++)fx.tick({...loud,playing:false})
 assert.equal(cloud.geometry.drawRange.count,0)
 fx.dispose()
})
