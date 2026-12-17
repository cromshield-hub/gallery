// Inputs are animation time in seconds and signals from the performance.
const {max,exp}=Math
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
function pulse(t,start,period,duration){
 if(t<start)return 0
 const u=(t-start)%period/duration
 return ease(u/.26)*ease((1-u)/.53)
}

export function mannerisms(){
 let elapsed=0,focus=0,cooldown=0,hold=0,previousFret=0
 return (profile,{dt,playing,level,listen,fret,stroke})=>{
  if(!profile?.eyes){
   elapsed=focus=cooldown=hold=previousFret=0
   return null
  }
  const {eyes,nose,focus:concentration}=profile
  elapsed+=dt
  const lift=pulse(elapsed,nose.first,nose.period,nose.duration)
  const wink=pulse(elapsed,eyes.firstWink,eyes.winkPeriod,eyes.duration)
  const blink=pulse(elapsed,1.65,eyes.blinkPeriod,.23)*(1-wink)
  // A chord change or a firm stroke can catch his attention. Hold the
  // expression across several notes and relax when he stops to listen.
  cooldown-=dt
  hold-=dt
  const effort=max(Math.abs(fret-previousFret),Math.abs(stroke))
  previousFret=fret
  if(!playing||listen>.45)hold=0
  else if(cooldown<=0&&level>.42&&effort>concentration.threshold){
   hold=concentration.hold
   cooldown=concentration.rest
  }
  const goal=hold>0?concentration.pucker*level:0
  focus+=(goal-focus)*(1-exp(-dt/(goal>focus?concentration.attack:concentration.release)))
  return {
   lift:lift*nose.lift, pucker:focus*(1-wink), wink,
   left:max(blink,.14*focus+.27*lift),
   right:max(blink,eyes.squint+(1-eyes.squint)*wink,.38*lift)
  }
 }
}
