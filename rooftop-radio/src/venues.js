import {mount as band} from './stage.js'
import {mount as stream} from './big/stage.js'
export * from './stage.js'
export {bpm as deckBpm} from './big/steps.js'

// A venue owns its scene, cast and camera presets. All venues receive the same
// playback frame. Cameras are [yaw, tilt, zoom, x, height, z, portrait weight].
export const venues=[
 {
  id:'band',name:'옥상 밴드',title:'Rooftop Session',mount:band,
  role:'band.vocal',part:'보컬',actor:'original',
  views:{
   '전체 무대':[.23,.31,1,0,2.49,0,0],
   '밴드 정면':[.08,.17,1.55,0,2.3,0,0],
   '보컬':[.04,.132,1.92,0,2.18,0,0],
   '위에서 보기':[0,.98,1.28,0,1.8,0,0]
  }
 },
 {
  id:'stream',name:'청계천',title:'Cheonggyecheon',mount:stream,
  role:'piano.melody',part:'선율',actor:'rose-v1',gesture:'건반 듀엣',
  views:{
   '전체 무대':[0,.372,1,0,2.125,0,0],
   '건반':[0,.932,1.32,0,.85,1.96,0],
   '두 댄서':[-.22,.223,1.908,.23,2.324,2.05,0],
   '관객석':[.526,.083,2.6,-7.8,1.31,1.2,0],
   '주인공':[.01,.04,6.98,0,2.125,0,1]
  }
 }
]
