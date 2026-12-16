// Standalone violin pages and in-gallery players share a monotonic clock.
// Cues are specified to hundredths of a second, including fractional strides.
export function commonPeriod(periods){
  const gcd=(a,b)=>b?gcd(b,a%b):a
  return periods.map(n=>Math.round(n*100)).reduce((a,b)=>a/gcd(a,b)*b,1)/100
}

export class Transport {
  constructor(periods,now,paused=false){
    this.cycle=commonPeriod(periods)
    this.now=now
    this.offset=0
    this.epoch=now()
    this.paused=paused
    this.original=this.hidden=false
  }
  get running(){return !this.paused&&!this.original&&!this.hidden}
  get elapsed(){return this.offset+(this.running?this.now()-this.epoch:0)}
  get time(){return this.elapsed%this.cycle}
  set(flag,value){
    const stamp=this.now()
    if(this.running)this.offset+=stamp-this.epoch
    this.epoch=stamp
    this[flag]=value
  }
  useClock(now){
    this.offset=this.elapsed
    this.now=now
    this.epoch=now()
  }
}
