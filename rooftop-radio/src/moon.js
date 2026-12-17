import {Vector3,BufferAttribute} from 'three'

export const seoul={lat:37.57,lon:126.98}
const rad=Math.PI/180
const sin=a=>Math.sin(a*rad),cos=a=>Math.cos(a*rad)

// Low-order lunar and solar longitude/latitude series, in degrees since J2000.
// Project the Sun direction onto the observer's sky to orient the bright limb.
export function lunarPhase(now,{lat,lon}=seoul){
 const days=now/86400000-10957.5
 const solar=357.5291+.98560028*days
 const sunLon=280.46646+.98564736*days+1.915*sin(solar)+.02*sin(2*solar)
 const anomaly=134.9634+13.06499295*days
 const elongation=297.8502+12.19074912*days
 const node=93.2721+13.22935024*days
 const moonLon=218.31645+13.17639648*days+6.289*sin(anomaly)
   +1.274*sin(2*elongation-anomaly)+.658*sin(2*elongation)+.214*sin(2*anomaly)
   -.186*sin(solar)-.114*sin(2*node)
 const moonLat=5.128*sin(node)+.28*sin(anomaly+node)+.277*sin(anomaly-node)+.173*sin(2*elongation-node)
 const obliquity=(23.4393-.000000356*days)*rad
 const equatorial=(lng,b)=>new Vector3(cos(b)*cos(lng),cos(b)*sin(lng),sin(b))
   .applyAxisAngle(new Vector3(1,0,0),obliquity)
 const sun=equatorial(sunLon,0),moon=equatorial(moonLon,moonLat)
 const sidereal=280.460618+360.98564737*days+lon
 const zenith=new Vector3(cos(lat)*cos(sidereal),cos(lat)*sin(sidereal),sin(lat))
 const sunlight=sun.addScaledVector(moon,-.00257).normalize()
 const view=moon.addScaledVector(zenith,-.0166).normalize()
 const right=new Vector3().crossVectors(view,zenith).normalize()
 const up=new Vector3().crossVectors(right,view)
 return {
  fraction:(1-sunlight.dot(view))/2,
  angle:Math.atan2(sunlight.dot(up),sunlight.dot(right))
 }
}

// The visible terminator is half an ellipse. Both renderers share the same
// triangle strips so the Moon stays round at every camera angle.
export function moonDisc(disc,halo){
 const count=40,r=.63
 const data=disc.userData
 const attr=new BufferAttribute(new Float32Array(count*36),3)
 data.p=attr.array
 data.positions=attr
 for(let i=0;i<count;i++){
  const shade=Math.round(18*Math.sin(Math.PI*(i+.5)/count))
  for(let j=0;j<6;j++)data.c.push(40,55,89)
  for(let j=0;j<6;j++)data.c.push(255,226+shade,155+2*shade)
 }
 let lastMinute,latitude,longitude
 return (now,place=seoul)=>{
  const minute=Math.floor(now/60000)
  if(lastMinute===minute&&latitude===place.lat&&longitude===place.lon)return
  lastMinute=minute;latitude=place.lat;longitude=place.lon
  const {angle,fraction}=lunarPhase(now,place)
  disc.rotation.z=angle
  const boundary=1-2*fraction
  let offset=0
  function strip(a,b){
   attr.array.set([a*x,y,0,b*x,y,0,b*xx,yy,0,a*x,y,0,b*xx,yy,0,a*xx,yy,0],offset)
   offset+=18
  }
  let x=0,y=-r,xx,yy
  for(let i=1;i<=count;i++){
   xx=r*Math.sin(Math.PI*i/count)
   yy=-r*Math.cos(Math.PI*i/count)
   strip(-1,boundary)
   strip(boundary,1)
   x=xx;y=yy
  }
  attr.needsUpdate=true
  halo.position.x=.5*(1-fraction)
  halo.scale.setScalar(Math.sqrt(fraction))
 }
}
