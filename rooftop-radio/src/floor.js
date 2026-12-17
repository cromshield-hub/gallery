// Interpolate a local spectral maximum between adjacent FFT bins.
export function peakBin(db,k){
 const a=db[k-1],b=db[k],c=db[k+1],bias=.5*(a-c)/(a-2*b+c)
 return k+(Number.isFinite(bias)?bias:0)
}

export function detect(db,rate,fftSize){
 // Find the strongest pitched content. Fold octaves outside the two-octave stage.
 let best=-80,k=0
 const first=Math.max(2,Math.floor(120*fftSize/rate))
 for(let i=first;i<Math.min(db.length-1,1200*fftSize/rate);i++){
  if(db[i]>best){best=db[i];k=i}
 }
 if(!k)return -1
 let midi=Math.round(69+12*Math.log2(peakBin(db,k)*rate/(440*fftSize)))
 while(midi<48)midi+=12
 while(midi>74)midi-=12
 return midi
}
