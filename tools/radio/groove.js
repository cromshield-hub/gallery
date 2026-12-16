// Each onset votes for a pulse using its recent neighbours. A pair spaced
// several beats apart is less sensitive to rendering jitter than a single gap.
function estimate(hits, prior) {
 const votes=[]
 for(let i=1;i<hits.length;i++){
  for(let j=Math.max(0,i-4);j<i;j++){
   let gap=hits[i]-hits[j]
   if(gap<.32)gap*=2
   for(let n=1;n<=4;n++){
    const period=gap/n
    if(period>=.32&&period<=.93)votes.push([period,1/Math.sqrt(n)])
   }
  }
 }
 let best=0,choice=null
 for(const [candidate] of votes){
  let sum=0,total=0
  for(const [period,w] of votes){
   const weight=w*Math.max(0,1-Math.abs(candidate-period)/.064)
   sum+=weight*period
   total+=weight
  }
  const score=total*(Math.abs(candidate-prior)<.06?1.12:1)
  if(score>best){best=score;choice=sum/total}
 }
 return best>=2.3?choice:null
}

const soft=[4,17,2,15,13,6,8,19],medium=[0,1,10,6,14,11,7,9],strong=[5,12,3,7,16,14,9,11]
export function groove(){
 let phase=0,period=.54,locked=false,correction=0,last=-1,lastSound=-1
 let level=0,average=.46,punch=0,sustain=0,action=4,bar=-1
 let lastKey=-1,highBar=-4
 const hits=[],counts=new Map()
 return function update(now,onset,energy,bass,key,quiet){
  const dt=last<0?0:Math.min(.15,Math.max(0,now-last))
  last=now
  if(energy>.059)lastSound=now
  if(now-lastSound>.7||now-hits.at(-1)>2.5){
   hits.length=0;locked=false;correction=0
  }
  if(energy>.059){
   const adjust=correction*(1-Math.exp(-dt*3))
   phase+=dt/period+adjust
   correction-=adjust
  }
  if(onset){
   hits.push(now)
   if(hits.length>14)hits.shift()
   const pulse=hits.length>=4&&estimate(hits,period)
   if(pulse){
    period=locked?period+.32*(pulse-period):pulse
    locked=true
    const error=Math.round(phase)-phase
    if(Math.abs(error)<.36)correction=error
   }
  }
  level+=(energy-level)*(1-Math.exp(-dt*3.5))
  average+=(level-average)*(1-Math.exp(-dt*.33))
  punch=Math.max(punch*Math.exp(-dt*1.8),onset*bass)
  sustain=key>=67&&key===lastKey&&energy>.15?sustain+dt:0
  lastKey=key
  // Choose at a phrase boundary only. Sudden hits still move the shoulders
  // immediately, without cutting a jump or a turn in half.
  const next=Math.floor(phase/4)
  if(next!==bar){
   const large=level>.48&&punch>.2&&(level>.73||level>average+.055||punch>.62)
   const pool=quiet||level<.35||level<average-.11?soft:large?strong:medium
   const n=counts.get(pool)||0
   if(!quiet&&sustain>.38&&next-highBar>=4){action=18;highBar=next}
   else {
    const pick=pool[n%pool.length]===action?n+1:n
    action=pool[pick%pool.length]
    counts.set(pool,pick+1)
   }
   bar=next
  }
  return {phase,action,bpm:locked?Math.round(60/period):0,level}
 }
}
