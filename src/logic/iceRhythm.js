// Normalized head coordinates on the 960-wide reference. The radius includes
// hats. Tiny groups on the far bank share a softer response than the rink.
export const spectators=[
  // Near bank, left to right. The crouching man and the seated riders have
  // shorter ranges so that the laces and runners remain fixed.
  [39,382,10],[179,417,9,.64],[244,384,5.9],[323,380,7.7],
  [397,363,7.7],[415,364,6.4],[505,379,5.3,.62],[521,379,5.4,.6],
  [545,377,6.8,.82],[550,361,7.5,.73],[731,376,8.5],[766,384,8.6],
  [806,358,7.2],[875,412,7.8,.8],[932,411,7.5],
  // Midground along the left and right banks.
  [30,317,4.8],[38,324,4],[51,324,4.4],[24,333,4.1],
  [95,336,5.4],[113,334,5.4],[206,353,4.1],
  [837,342,5.3],[848,345,4.8],[892,345,4.3],[900,344,4.6],[914,331,5.4],
  [938,327,4.8],[566,307,4],[576,309,4.5],
  // The left landing, boat, children and skaters on the far ice.
  [17,248,2.5],[125,309,2.9],[152,293,3.1],[171,292,3.1],[178,292,2.8],
  [198,271,2],[227,297,2.5],[233,302,1.9],[268,275,1.6],
  [290,279,1.6],[302,268,2.2],[309,268,2.3],[314,268,1.8],[330,269,2.1],
  [350,277,2.1],[368,269,2],[355,302,3],[362,298,2.8],[368,296,3.1],
  [397,274,1.9],[401,277,1.8],[414,286,2.6],[420,262,1.5],[426,262,1.6],
  [452,299,2.6],[459,292,3.1],[480,279,2.4],[489,282,2.6],
  [501,282,2.5],[511,289,2.7],[537,268,2.1],[545,277,2],
  [564,270,2.2],[571,271,2],[579,266,1.9],[609,262,1.9],[622,284,2.1],
  [665,268,1.6],[700,296,2.7],[708,299,2.9],[718,298,2.5],[732,313,2.2],
  [755,308,3.1],[765,309,3.1],[784,291,2.7],[800,296,2.7],
  [805,272,1.9],[846,302,2.6],[869,298,2.6],[857,286,1.7],
  [884,284,2.1],[894,285,2.3],
  // Minute silhouettes at the horizon. Keep their movements sub-pixel.
  [49,204,1.3],[87,208,1.1],[132,250,1],[237,241,1.3],[243,242,1],
  [271,242,1.4],[274,242,1.4],[390,265,1.1],[411,260,1.5],[433,263,1.2],
  [448,262,1.5],[456,262,1.3],[463,263,1.3],[476,261,1.3],[490,258,1.4],
  [500,258,1.3],[513,259,1.5],[521,258,1.5],[530,260,1.6],[542,262,1.5],
  [551,264,1.2],[595,266,1.5],[678,252,1.4],[732,243,1.3],[736,244,1.3],
  [795,251,1.2],[825,242,1.35]
]
const clamp=x=>Math.min(1,Math.max(0,x))
const fade=x=>clamp(x)**2*(3-2*clamp(x))

// Store one influence per pixel to prevent two overlapping ellipses dragging
// the same hat in opposite directions. Coordinates are top-down on the web.
export function influenceMap(width,height){
  const sx=width/960,sy=height/487
  const weights=new Uint8Array(width*height*4)
  spectators.forEach(([x,y,r],i)=>{
    const x0=Math.max(0,Math.floor((x-2.5*r)*sx)),x1=Math.min(width,(x+2.5*r)*sx)
    const y0=Math.max(0,Math.floor((y-2.1*r)*sy)),y1=Math.min(height,(y+4.4*r)*sy)
    for(let j=y0;j<y1;j++)for(let k=x0;k<x1;k++){
      const a=((k+.5)/sx-x)/r,b=((j+.5)/sy-y)/r
      const shoulder=fade((b-.12)/1.72)
      const gain=fade((2.24+.26*shoulder-Math.abs(a))/(1.24-.28*shoulder))*
        fade((b+2.1)/1.07)*fade((4.4-b)/2.75)
      const p=(j*width+k)*4
      if(Math.round(gain*255)<=weights[p+1])continue
      weights[p]=i+1
      weights[p+1]=Math.round(gain*255)
      weights[p+2]=Math.round(shoulder*255)
      weights[p+3]=Math.round(128+a*48)
    }
  })
  return weights
}

// Head sway, nod, shoulder lift and roll in plate pixels. Pulses alternate
// downbeat and response. A four-bar envelope lets neighbouring groups rest.
export function dance(time,bpm=128){
  const tick=(time%30)*bpm/60
  const tau=Math.PI*2
  return spectators.map(([x,y,r,energy=1],i)=>{
    const side=i%2?1:-1
    const offset=(i*37%17)/100
    const beat=tick-(i%5===1?1:0)-offset
    const period=i%4===0?4:2
    const sway=Math.sin(tau*(beat/(period*2)+x/1024))
    const lift=(.5+.5*Math.cos(tau*(beat-.27)/period))**2
    const nod=(.5+.5*Math.cos(tau*(beat-.08)/period))**2
    const phrasing=.68+.32*Math.cos(tau*(tick/16+y/106+i*.28))
    const power=(.105+.176*r)*energy*phrasing
    return [sway*power*.84,(nod-.38)*power*.94,(.35-lift)*power*.75,side*sway*power*.23]
  })
}
