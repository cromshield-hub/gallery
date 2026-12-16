// One greeting per approach. Use two distance thresholds so small steps at
// the edge of the invitation cannot continually restart the same action.
const duration=5.6
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
function leaveAndReturn(t,out,back,travel){
  return ease((t-out)/travel)-ease((t-back)/travel)
}
export function greeting(){
  let since=null,lastEnd=-Infinity,armed=true,farthest=0,previous=0
  return (time,distance,canStart)=>{
    if(since===null){
      if(distance>=3.6)armed=true
      const rested=time-lastEnd>=15
      farthest=rested?Math.max(farthest,distance):distance
      const closer=distance<previous-.0001
      if(canStart&&closer&&distance<=3.3&&(armed||farthest-distance>=.35)){
        since=time
        armed=false
      }
    }
    previous=distance
    if(since===null)return null
    const t=time-since
    if(t>=duration){
      lastEnd=time
      farthest=distance
      armed=distance>=3.6
      since=null
      return {cat:0,hop:0,ear:0,chair:0,nod:0,done:true}
    }
    const cat=leaveAndReturn(t,.43,4.38,.92)
    const hop=Math.sin(2*Math.PI*cat)**2
    return {
      cat,hop,
      ear:leaveAndReturn(t,0,1.4,.28)+.55*leaveAndReturn(t,4.05,5.14,.27),
      chair:leaveAndReturn(t,1.1,3.55,.76),
      nod:leaveAndReturn(t,.58,1.45,.56),
      done:false
    }
  }
}
