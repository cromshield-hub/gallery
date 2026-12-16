import {Vector3,MathUtils} from 'three'
import {encounters} from './encounters.js'

// The last two values locate the speaker's eyes on the front print in
// fractions of the card height, measured from the centre of its feet.
const lines={
  '흰 앞치마를 두른 소녀':['A','어서 오세요! 따뜻한 우유 한 잔 드릴까요?',.86],
  '안락의자에 앉은 남자':['B','잘 오셨소. 여기 앉아 몸 좀 녹이시구려.',.88,.17],
  '빨간 옷의 소녀':['C','안녕! 내 옆에 앉을래?',.89],
  '검정 옷의 여인':['C','어서 오세요. 마침 한 접시 더 담았어요.',.91],
  '금발 소년':['D','안녕! 창밖에 눈 오는 거 봤어?',.9],
  '자주색 옷의 여인':['D','오셨군요! 눈길에 많이 추우셨죠?',.91],
  '접시를 든 손님':['E','반가워요! 막 구워 낸 과자예요.',.91],
  '노란 옷의 여인':['E','어서 와요. 난롯가가 제일 따뜻해요.',.91],
  '턱받이를 한 아이':['E','안녕! 나도 한 입 줘요!',.87],
  '파란 옷의 소녀':['F','어서 와요! 접시 하나 건네 드릴까요?',.87],
  '빵을 든 소녀':['F','안녕! 이 빵, 나랑 반씩 먹을래?',.89],
  '고양이':['G','야옹!',.8,.2]
}
export function conversation(people,bubble){
  const actors=people.map(({mesh,turn})=>{
    const [unit,line,height,offset=0]=lines[mesh.name]
    const {x,z}=mesh.position
    return {unit,line,height,offset,x,z,mesh,turn,head:new Vector3(),top:new Vector3()}
  })
  const visit=encounters(actors)
  let last=0,shown
  const world=new Vector3()
  function locate(actor,camera){
    const {mesh,head,top,offset,height}=actor
    mesh.updateMatrixWorld()
    world.set(offset,height,.014).applyMatrix4(mesh.matrixWorld)
    head.copy(world).project(camera)
    if(Math.abs(head.x)>.96||Math.abs(head.y)>.97||Math.abs(head.z)>1)return null
    // A taller figure between the camera and this face hides the greeting.
    const eye=camera.position,dx=world.x-eye.x,dz=world.z-eye.z
    for(const other of actors){
      if(actor===other)continue
      const p=other.mesh.position
      const t=((p.x-eye.x)*dx+(p.z-eye.z)*dz)/(dx*dx+dz*dz)
      if(t<=0||t>=.96||eye.y+t*(world.y-eye.y)>other.mesh.scale.y)continue
      if(Math.hypot(eye.x+t*dx-p.x,eye.z+t*dz-p.z)<other.mesh.scale.y*other.mesh.userData.width*.32)return null
    }
    top.set(offset,1.02,0).applyMatrix4(mesh.matrixWorld).project(camera)
    return Math.hypot(head.x,head.y*.65)
  }
  function display(speech,time,camera){
    if(!speech){
      bubble.hidden=true
      shown=null
      return
    }
    const {person,since,until}=speech
    if(shown!==speech){
      bubble.textContent=person.line
      bubble.dataset.unit=person.unit
      bubble.setAttribute('aria-label',person.mesh.name+' — '+person.line)
      bubble.hidden=false
      bubble.dataset.side="above"
      shown=speech
    }
    const {head,top}=person
    const {clientWidth:w,clientHeight:h}=bubble.parentElement
    const bw=bubble.offsetWidth,bh=bubble.offsetHeight
    const x=(head.x+1)*w/2,y=(1-head.y)*h/2
    const above=(1-top.y)*h/2-bh-15
    const left=MathUtils.clamp(x-bw/2,10,w-bw-10)
    // Prefer the space above the speaker, but protect neighbouring faces,
    // the mouse controls and the touch stick when the room gets crowded.
    const gap=Math.max(22,(y-above-bh-15)*.9+9)
    const options=[
      ['above',left,above,0],['right',x+gap,y-bh/2,2],
      ['left',x-gap-bw,y-bh/2,2],['below',left,y+gap+8,4]
    ]
    const obstacles=[]
    for(const other of actors){
      if(other===person)continue
      const {mesh,offset,height}=other
      mesh.updateMatrixWorld()
      world.set(offset,height,.014).applyMatrix4(mesh.matrixWorld).project(camera)
      if(Math.abs(world.z)>1)continue
      const radius=MathUtils.clamp(h*mesh.scale.y*.04*camera.projectionMatrix.elements[5]/other.distance,12,h*.25)
      obstacles.push([(1+world.x)*w/2,(1-world.y)*h/2,radius])
    }
    let side,bx,by,best=Infinity
    for(const [name,u,v,penalty] of options){
      const px=MathUtils.clamp(u,10,w-bw-10),py=MathUtils.clamp(v,10,h-bh-10)
      let score=penalty+Math.abs(px-u)+Math.abs(py-v)
      if(px<205&&py<103)score+=80
      if(px<112&&py+bh>h-110&&matchMedia('(pointer:coarse)').matches)score+=80
      if(bubble.dataset.side===name)score-=1
      for(const [cx,cy,r] of obstacles){
        const d=Math.hypot(cx-MathUtils.clamp(cx,px,px+bw),cy-MathUtils.clamp(cy,py,py+bh))
        if(d<r)score+=12*(1-d/r)
      }
      if(score<best){best=score;side=name;bx=px;by=py}
    }
    bubble.dataset.side=side
    bubble.style.setProperty('--tip',MathUtils.clamp(x-bx,18,bw-18)+'px')
    bubble.style.transform='translate('+Math.round(bx)+'px,'+Math.round(by)+'px)'
    bubble.style.opacity=MathUtils.smoothstep(Math.min(time-since,until-time),0,.2)
  }
  return (time,camera,enabled,moving)=>{
    camera.updateMatrixWorld()
    const dt=Math.max(0,time-last)
    last=time
    const speech=visit(time,enabled?camera.position:null,actor=>locate(actor,camera))
    let changed=false
    for(const actor of actors){
      if(actor.turn?.(actor.facing,enabled&&moving?dt:1))changed=true
    }
    display(speech,time,camera)
    return changed
  }
}
