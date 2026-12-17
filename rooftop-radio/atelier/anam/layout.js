import story from './story.json' with {type:'json'}
const {place,placeholders:defaults}=story
// Pixel bounds measured on the supplied 1536 x 864 plan. The 1 cm grid
// and heights are working assumptions. The stairs are outside the slab.
export const drawing={
 roof:[72,15,1468,795],container:[161,59,838,286],room:[918,35,1449,549],
 deck:[170,373,823,621],containerDoor:[656,286,826,286],roomDoor:[918,323,918,510],
 stairs:[854,756,1140,795],pots:[[111,223],[118,400],[115,574],[134,736]]
}
export const metre=defaults.metresPerPixel
export const x=p=>(p-770)*metre,z=p=>(p-405)*metre
export const areas=Object.fromEntries(Object.entries(drawing).filter(([n])=>n!=='pots').map(([name,[l,t,r,b]])=>{
 const [a,c,d,e]=[x(l),z(t),x(r),z(b)]
 return [name,{l:a,r:d,t:c,b:e,x:(a+d)/2,z:(c+e)/2,w:d-a,h:e-c}]
}))
export const pots=drawing.pots.map(([a,b])=>[x(a),z(b)])
export const height=defaults.height
const {container:c,room:r,containerDoor:cd,roomDoor:rd,deck:d,roof:f}=areas
// Keep the sketch centre, but use the intimate six-person platform from the review.
d.w=defaults.deck.width;d.h=defaults.deck.depth
d.l=d.x-d.w/2;d.r=d.x+d.w/2
d.t=d.z-d.h/2;d.b=d.z+d.h/2
export const meal={x:d.x+defaults.meal.x,z:d.z+defaults.meal.z}
export const friends=defaults.friends.map(o=>({...o,x:d.x+o.x,z:d.z+o.z}))
// A little extra room for five floor beds, leaving 1.72 m on the stair side.
areas.room.b+=defaults.roomExtraDepth
areas.room.z+=defaults.roomExtraDepth/2
areas.room.h+=defaults.roomExtraDepth
export const places=Array.from({length:place.computers},(_,i)=>({
 deskX:c.l+.77+i*defaults.deskSpacing,bedX:r.l+.69+i*defaults.bedSpacing
}))
// Entry faces east. On the left is the wardrobe, straight on the washroom,
// and to the right the sleeping area leading into a narrow galley.
export const partitions=[
 [1.64,-2.32,1.94,-2.32],[2.84,-2.32,5.21,-2.32],
 [3.32,-2.32,3.32,-1.29],[3.32,-.44,3.32,-.255],
 [3.32,-.255,5.21,-.255],[5.21,-3.55,5.21,-.255]
]
const walls=[
 ...partitions,
 [c.l+.14,c.t+.12,c.r-.14,c.t+.84],
 ...places.map(({deskX:x})=>[x-.224,c.t+.82,x+.224,c.t+1.26]),
 [6.12,-3.45,6.58,-.55],
 [4.65,-1.42,5.18,-.46],
 [c.l,c.t,c.r,c.t],[c.l,c.t,c.l,c.b],[c.r,c.t,c.r,c.b],
 [c.l,c.b,cd.l+.61,c.b],[cd.r,c.b,c.r,c.b],
 [r.l,r.t,r.r,r.t],[r.r,r.t,r.r,r.b],[r.l,r.b,r.r,r.b],
 [r.l,r.t,r.l,rd.t],[r.l,rd.b-.76,r.l,r.b],
 ...pots.map(([x,z])=>[x-.18,z-.19,x+.18,z+.19])
]
export function canStand(x,z){
 const radius=.214
 if(Math.hypot(x-meal.x,z-meal.z)<.58||friends.some(f=>Math.hypot(f.x-x,f.z-z)<.38))return false
 return x>f.l+.29&&x<f.r-.29&&z>f.t+.29&&z<f.b-.27&&!walls.some(([l,t,r,b])=>x>l-radius&&x<r+radius&&z>t-radius&&z<b+radius)
}
export function contains(a,x,z){return x>a.l&&x<a.r&&z>a.t&&z<a.b}
export function floor(x,z){
 for(const key of ['deck','container','room'])if(contains(areas[key],x,z))return height[key]
 return 0
}
