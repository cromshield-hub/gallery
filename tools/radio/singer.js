import {Quaternion,Vector3} from 'three'

const {sin,cos,PI,min,max,sqrt,exp}=Math
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const up=new Vector3(0,1,0),axis=new Vector3(),joint=new Vector3(),bend=new Vector3()
const start=new Vector3(),end=new Vector3()
const upperAxis=new Vector3(-.156,-.396,.15).normalize()
const lowerAxis=new Vector3(-.151,-.354,.156).normalize()
const shoulder=new Quaternion(),elbowTurn=new Quaternion()

function segment(part,a,b){
 axis.subVectors(b,a)
 part.position.lerpVectors(a,b,.5)
 part.scale.y=axis.length()+.038
 part.quaternion.setFromUnitVectors(up,axis.normalize())
}

// Two equal links meet in a plane defined by the preferred knee/elbow direction.
function limb(upper,lower,length){
 axis.subVectors(end,start)
 const distance=axis.length()
 axis.normalize()
 bend.addScaledVector(axis,-axis.dot(bend)).normalize()
 joint.lerpVectors(start,end,.5).addScaledVector(bend,sqrt(max(0,length**2-distance**2*.25)))
 segment(upper,start,joint)
 segment(lower,joint,end)
}

// Four beats per phrase. Each ends with both feet down, ready for any next phrase.
export const phrases=[
 '객석에 손 흔들기','사이드 스텝','건반 쪽으로 인사','한 바퀴 회전','가슴에 손 얹기',
 '두 발 점프','기타와 마주 보기','객석에 마이크 건네기','무릎 굽혀 앉아 부르기','일어서며 손 뻗기',
 '어깨 들썩이기','한 발로 뒤꿈치 차기','머리 위로 박자 타기','관객 쪽으로 숙이기','좌우 투 스텝',
 '귀에 손 대기','두 번 가볍게 뛰기','옆으로 기울여 부르기','고음 길게 뽑기','허리 숙여 인사'
]

export function choreography({torso,head,arms,forearms,legs,mouth,eyes,mic,scarf}){
 let strength=0,turning=false,previous=-1
 return function sing(phase,time,dt,drive,beat,energy,note,quiet,action){
  strength+=(energy-strength)*(1-exp(-dt*5))
  // Preserve the beat after seeking. Vary the order on subsequent passes,
  // keeping the bow last and allowing each gesture to finish.
  const clock=max(0,phase),phrase=Math.floor(clock/4)
  const slot=phrase%phrases.length,t=clock%4
  const index=action??(slot===19?19:(slot+7*Math.floor(phrase/20))%19)
  if(previous!==phrase||t<.47)turning=!quiet
  previous=phrase
  const cycle=PI*t,sway=sin(cycle*.5),bounce=cos(2*cycle)
  const window=(a,b,r)=>smooth((t-a)/r)*smooth((b-t)/r)
  const hold=window(0,4,.9),accent=sin(cycle)
  const power=drive*(action==null?.74+.26*strength:.42+.58*strength)
  const move=hold*power
  const lift=(a,width)=>max(0,1-((t-a)/width)**2)
  let arm=.22+.12*power*(1+sway),elbow=.06,wrist=0,reach=0,drop=0
  let gaze=.12*power*sway,twist=.09*power*sway,tilt=0,lean=0,roll=0
  let shift=.085*power*sway,step=0,kick=0,spin=0,jump=0,squat=0,shrug=0
  switch(index){
   case 0: arm+=1.39*move;elbow+=move*(.84+.47*accent);roll=.13*move;break
   case 1: step=move*.41;shift+=step;arm+=move*.68;twist-=move*.32;break
   case 2: twist-=move*.76;gaze-=move*.43;lean+=.19*move;arm+=move*.87;break
   case 3:
    if(turning){
     spin=2*PI*smooth((t-.47)/3.06)
     if(!quiet&&drive<.99)spin=(spin>PI?spin-2*PI:spin)*smooth(drive/.99)
     arm+=1.07*move;drop=.36*move
    }
    break
   case 4: tilt+=.19*move;break
   case 5:
   case 16:{
    if(quiet)break
    const twice=index===16
    const air=twice?lift(1.21,.42)+lift(2.77,.42):lift(2,.63)
    const dip=twice?lift(.68,.43)+lift(1.83,.49)+lift(3.32,.43):lift(1.05,.56)+lift(2.96,.56)
    jump=drive*air*(twice?.31:.64)
    squat=drive*(dip*(twice?.18:.3)+air*.12)
    arm+=jump*(twice?3.2:2.96);elbow+=jump*.52;tilt-=jump*.25
    break
   }
   case 6: twist+=move*.81;gaze+=move*.47;tilt+=move*.16*accent;break
   case 7: reach=move;lean+=move*.25;arm+=move*.88;gaze-=move*.25;break
   case 8: squat=move*.6;lean+=move*.34;tilt-=move*.56;arm+=move*.43;break
   case 9: squat=.33*power*window(0,1.72,.72);arm+=power*window(.3,3.94,1.36)*2.1;tilt-=.3*move;twist-=.38*move;break
   case 10: shrug=move*(.5+.5*bounce);roll=move*.21*accent;wrist=move*.69;break
   case 11: kick=move*lift(2,1.25);shift+=.25*kick;arm+=.93*kick;lean+=.18*kick;break
   case 12: arm+=move*(1.64+.39*accent);elbow+=move*.55;roll=.16*move*sway;break
   case 13: lean+=move*.48;tilt-=.26*move;gaze+=move*.43*sway;wrist=move*.78;break
   case 14: step=-.33*sway*power;shift+=step;arm+=.56*move;twist+=.25*step;break
   case 15: roll-=.15*move;drop=.55*move;break
   case 17: roll+=move*.38;twist-=move*.41;arm+=.89*move;shift-=move*.18;break
   case 18: tilt-=move*.42;lean-=move*.19;arm+=move*1.34;elbow+=move*.22;break
   case 19: lean+=move*.82;tilt+=move*.18;drop=move;arm-=move*.21;break
  }
  // A short pivot on the right toe keeps the other foot free to turn.
  const pivot=spin?.18*hold*drive:0
  const yaw=spin+twist
  const y=1.12+jump-squat-power*(beat*.082+.024*(1+bounce))
  torso.position.set(shift+pivot*(1-cos(spin)),y,pivot*sin(spin)-squat*.37)
  torso.rotation.set(.024+lean+.071*power*beat,yaw,roll-.086*power*sway,'YXZ')
  head.rotation.set(.016+tilt+power*(.176*beat+.061*sin(cycle-.41)-.11*note),gaze,-.52*torso.rotation.z,'YXZ')
  // Step out, transfer weight, then bring the trailing foot in. Each foot
  // stays fixed in stage coordinates throughout its contact interval.
  for(const {side,foot,thigh,shin} of legs){
   let x=side*.29,z=0,h=jump
   if(index===1||index===14){
    const sideStep=(at,size,dir,duration=1)=>{
     const lead=side===dir
     const p=(t-at)/duration
     const out=lead?0:.54,back=lead?1.52:1
     const swing=(p-out)/.46,home=(p-back)/.46
     const arc=q=>q>0&&q<1?sin(PI*q)**2:0
     x+=size*dir*power*(smooth(swing)-smooth(home))
     h+=.117*power*(arc(swing)+arc(home))
    }
    if(index===1)sideStep(0,.41,1,2)
    else {sideStep(0,.33,-1);sideStep(2,.33,1)}
   }
   if(side<0){h+=.42*kick;z-=.39*kick}
   if(index===3&&turning){
    const pivotWeight=hold*drive
    const offset=side<0?-.29+.19*pivotWeight:.29-.11*pivotWeight
    x=pivot+(offset-pivot)*cos(spin)
    z=-(offset-pivot)*sin(spin)
    if(side<0)h+=.17*pivotWeight
   }
   foot.position.set(x,h,z)
   foot.rotation.set(.68*(side<0?kick:0),spin+side*.084,0,'YXZ')
   start.set(.16*side,0,0).applyQuaternion(torso.quaternion).add(torso.position)
   end.set(x,h+.14,z)
   bend.set(sin(yaw)+side*.18,0,cos(yaw))
   limb(thigh,shin,.51)
  }
  arms[0].position.y=.55+.12*shrug
  arms[0].rotation.set(-.19*power*accent,0,-arm,'ZXY')
  forearms[0].rotation.set(-wrist,0,-elbow,'ZXY')
  if(index===4||index===15){
   // Pose the upper arm first, then convert the forearm aim into elbow space.
   if(index===4){
    start.set(-.04,-.36,.28)
    end.set(.32,.17,.2)
   }else{
    start.set(-.43,.1,.11)
    end.set(.29,.304,.04)
   }
   shoulder.setFromUnitVectors(upperAxis,start.normalize())
   arms[0].quaternion.slerp(shoulder,move)
   elbowTurn.setFromUnitVectors(lowerAxis,end.normalize()).premultiply(shoulder.invert())
   forearms[0].quaternion.slerp(elbowTurn,move)
  }
  scarf.rotation.set(.05*power*accent,.35*power*sway-.48*sin(spin),power*.14*sin(cycle-.8)-.3*jump)
  // The hand and microphone share one rigid transform. Follow the mouth
  // except when offering the mic to the crowd or lowering it for a bow.
  const offer=reach+drop
  mic.rotation.set(-.13+1.41*reach+.94*drop,0,.37-.33*offer)
  mic.position.set(.09,-.21,.58).applyQuaternion(head.quaternion)
  mic.position.y+=1.02
  mic.position.lerp(end.set(.42,.55*reach+.13*drop,.82*reach+.56*drop),offer)
  mic.position.add(start.set(0,-.42,0).applyQuaternion(mic.quaternion).multiplyScalar(1-offer))
  start.set(.356,.55+.1*shrug,0)
  end.copy(mic.position)
  bend.set(.72,-1,.08)
  limb(arms[1],forearms[1],.46)
  const vowel=(.48+.52*sin(2*cycle+.58*sin(3*cycle)))**2
  mouth.scale.y=.38+drive*(1-offer)*(.25+vowel*(1.25+strength+max(0,-tilt)))
  eyes.scale.y=.99-.91*max(index===18?move:0,max(0,1-Math.abs((time+.4*sin(time))%3.87-2.4)*9))
 }
}
