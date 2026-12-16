import {surface} from './surfaces.js'

// A world-space tree billboard also works in previously published Unity players.
// Its bounds and the collision fixture share the same position in metres.
function spruce(title){
  return surface(880,1200,ctx=>{
    let seed=18
    const rand=()=> (seed=seed*16807%2147483647)/2147483647
    ctx.fillStyle='#291a12'
    ctx.fillRect(400,820,80,315)
    ctx.lineCap='round'
    const lights=[]
    for(let row=0;row<32;row++){
      const center=907-row*27
      const radius=(center+100)*(.342+rand()*.068)
      for(let i=0;i<37;i++){
        const angle=rand()*Math.PI*2
        const reach=radius*(.68+rand()*.32)
        const x=440+Math.cos(angle)*reach,y=center+reach*(.25+.18*Math.sin(angle))
        ctx.strokeStyle=['#0f241f','#1b362b','#254739','#172f27','#30513f'][i%5]
        ctx.lineWidth=8
        ctx.beginPath()
        ctx.moveTo(440,center-17)
        ctx.quadraticCurveTo((440+x)/2,y+12,x,y)
        ctx.stroke()
        for(let j=0;j<26;j++){
          const p=j/26
          const tx=440+(x-440)*p,ty=center+(y-center)*p
          ctx.lineWidth=2+rand()*3
          ctx.beginPath()
          ctx.moveTo(tx,ty)
          ctx.lineTo(tx+(x-440)*.1+rand()*28-14,ty-13+rand()*44)
          ctx.stroke()
        }
        if(i%7===0)lights.push([x,y])
      }
    }
    for(const [i,[x,y]] of lights.entries()){
      const r=i%3?4:11+rand()*7
      const gradient=ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r)
      gradient.addColorStop(0,'#fff9d6')
      gradient.addColorStop(.4,i%3?'#ffcf62':i%2?'#c7412c':'#dc993e')
      gradient.addColorStop(1,i%3?'#ffc165':'#542011')
      ctx.fillStyle=gradient
      ctx.shadowColor='#ffbc41'
      ctx.shadowBlur=i%3?16:2
      ctx.beginPath()
      ctx.arc(x,y,r,0,Math.PI*2)
      ctx.fill()
    }
    ctx.shadowBlur=21
    ctx.fillStyle='#ffe09b'
    ctx.textAlign='center'
    ctx.font='116px serif'
    ctx.fillText('★',440,107)
    ctx.shadowBlur=0
    ctx.fillStyle='#172e2a'
    ctx.fillRect(62,957,756,216)
    ctx.strokeStyle='#cca764'
    ctx.lineWidth=2
    ctx.strokeRect(74,969,732,192)
    ctx.fillStyle='#ffd79d'
    ctx.font='bold 27px serif'
    ctx.fillText('C H R I S T M A S    /    2 0 2 6',440,1024)
    ctx.fillStyle='#fff7de'
    ctx.font='bold 51px serif'
    ctx.fillText(title,440,1111,681)
  })
}
export function festiveTree(stage,tree,title){
  const image=new Image()
  image.src=spruce(title).toDataURL()
  image.alt=title
  image.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%)'
  stage.append(image)
  return ({x,y,z,yaw,pitch,fov})=>{
    const right=(tree.x-x)*Math.cos(yaw)-(tree.z-z)*Math.sin(yaw)
    const forward=(z-tree.z)*Math.cos(yaw)-(tree.x-x)*Math.sin(yaw)
    const up=1.34-y
    const depth=forward*Math.cos(pitch)+up*Math.sin(pitch)
    image.hidden=depth<.25||Math.hypot(right,forward)>10
    if(image.hidden)return
    const px=stage.clientHeight/(2*Math.tan(fov*Math.PI/360)*depth)
    image.style.height=2.68*px+'px'
    image.style.left=stage.clientWidth/2+right*px+'px'
    image.style.top=stage.clientHeight/2-(up*Math.cos(pitch)-forward*Math.sin(pitch))*px+'px'
  }
}
