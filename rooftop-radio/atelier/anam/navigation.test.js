import {test} from 'node:test'
import assert from 'node:assert/strict'
import {navigation,eye} from './navigation.js'

const point=()=>[0,0,2,-2,1.7,0,0]
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' ≠ '+b)

test('movement uses the view axes, normalized diagonals and Shift',()=>{
 const nav=navigation({aspect:1.5}),p=point()
 nav.key('KeyW',true,false)
 nav.key('ArrowRight',true,false)
 nav.tick(p,.1)
 close(Math.hypot(p[3]+2,p[5]),.135)
 assert.ok(p[3]>-2&&p[5]<0)
 assert.equal(p[2],2)
 nav.stop()
 const a=p.slice()
 nav.tick(p,.1)
 assert.deepEqual(p,a)
 p[0]=Math.PI/2
 nav.key('ArrowUp',true,true)
 nav.tick(p,.1)
 close(p[3],a[3]-.3)
 close(p[5],a[5])
})
test('a quick tap moves once and a free look keeps the same eye position',()=>{
 const nav=navigation({aspect:.77}),p=point()
 nav.key('KeyA',true,false)
 nav.key('KeyA',false,false)
 nav.tick(p,.03)
 assert.ok(p[3]<-2)
 const start=eye(p,.77)
 nav.tick(p,.03)
 nav.turn(p,126,-61)
 eye(p,.77).forEach((v,i)=>close(v,start[i]))
 nav.reset()
 const pivot=p.slice(3)
 nav.turn(p,8,1)
 assert.deepEqual(p.slice(3),pivot)
})
