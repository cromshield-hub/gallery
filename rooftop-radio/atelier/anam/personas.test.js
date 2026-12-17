import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createLook} from './personas.js'

test('glasses are independent of expression and survive a saved look round trip',()=>{
 const look=createLook(new URLSearchParams())
 assert.deepEqual(look.snapshot(),{persona:'lee',accessories:[]})
 look.toggle('glasses')
 look.choose('classic')
 assert.deepEqual(look.snapshot(),{persona:'classic',accessories:['glasses']})
 const saved=JSON.parse(JSON.stringify(look.snapshot()))
 const restored=createLook(new URLSearchParams(),saved)
 assert.deepEqual(restored.snapshot(),saved)
 restored.toggle('glasses')
 assert.deepEqual(restored.snapshot(),{persona:'classic',accessories:[]})
 assert.deepEqual(createLook(new URLSearchParams('persona=lee&glasses=off'),saved).snapshot(),{persona:'lee',accessories:[]})
})
test('unknown stored options are ignored and links can preview an accessory',()=>{
 const look=createLook(new URLSearchParams('glasses=on'),{persona:'other',accessories:['unknown']})
 look.toggle('unknown')
 assert.equal(look.choose('other'),false)
 assert.deepEqual(look.snapshot(),{persona:'lee',accessories:['glasses']})
})
