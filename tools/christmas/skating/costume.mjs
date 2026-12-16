import {add,sub,cross,unit,mix,up,sin,cos,tau} from './pose.mjs'

// Revolve a set of cross-sections about each bone. Elliptic sections, pleats
// and contrasting narrow bands keep the painted costume legible in profile.
export function solids(triangle,front){
  function loft(axis,forward,rings,color,pleats=0,twist=0){
    const u=unit(cross(axis,forward)),v=unit(cross(u,axis))
    const n=pleats?36:12
    let before
    for(let j=0;j<rings.length;j++){
      const [center,w,d=w,band=color]=rings[j]
      const row=[]
      for(let i=0;i<n;i++){
        const a=i*tau/n
        const fold=1+pleats*(.069*sin(a*9+twist*j)+.042*cos(a*5-.6*j))
        row.push(add(add(center,u,w*cos(a)*fold),v,d*sin(a)*fold))
      }
      if(before)for(let i=0;i<n;i++){
        const k=(i+1)%n
        triangle(before[i],before[k],row[i],band)
        triangle(row[i],before[k],row[k],band)
      }
      before=row
    }
  }
  function bone(a,b,profile,c,folds=0){
    const axis=unit(sub(b,a))
    const pole=Math.abs(axis[2])>.92?up:[0,0,1]
    loft(axis,pole,profile.map(([f,...sizes])=>[mix(a,b,f),...sizes]),c,folds)
  }
  function bead(center,r,c,y=r,z=r,forward=front){
    loft(up,forward,[-1,-.7,0,.7,1].map(t=>[add(center,up,t*y),r*Math.sqrt(1-t*t),z*Math.sqrt(1-t*t)]),c)
  }
  const line=(a,b,r,c)=>bone(a,b,[[0,0],[.03,r],[.97,r],[1,0]],c)
  return {loft,bone,bead,line}
}

export function costume(body,triangle,solo){
  const {woman,p,hips,spine,front,head,gaze,across,legs,arms,turn,glide}=body
  const {loft,bone,bead,line}=solids(triangle,front)
  for(const {hip,knee,ankle,blade} of legs){
    // The gathered skirt encloses the knees. Ease the stockings under the
    // hem to avoid the fabric cutting into the raised knee on recovery.
    const stocking=woman?mix(knee,add(hips,up,-12),.5):knee
    bone(ankle,stocking,[[0,0],[.02,1.05],[.38,1.52],[.67,1.96],[1,1.43],[1.1,0]],woman?'slate':'stocking')
    if(!woman){
      bone(hip,knee,[[-.19,0],[0,4.8],[.34,5.25],[.74,4.52],[.96,3.4],[1,2.52,2.52,'umber'],[1.09,2],[1.11,0]],'ochre',.88)
      bone(knee,ankle,[[0,2.35],[.08,2.5],[.14,1.8]],'moss')
    }
    const heel=add(add(ankle,up,-1.45),blade,-2.1),toe=add(heel,blade,7.7)
    bone(heel,toe,[[0,0],[.07,1.24,1.62],[.46,1.42,1.46],[.87,1.2,.87],[1,0]],'boot')
    const rail=add(heel,up,-1.6),tip=add(rail,blade,9.2)
    line(add(rail,blade,-.7),tip,.27,'iron')
    line(tip,add(add(tip,blade,1.05),up,1),.23,'iron')
  }
  const point=y=>add(hips,spine,y)
  if(woman){
    const swing=1.34*sin(p-.64)-turn*7
    const skirt=(y,k)=>add(add(point(y),across,k*swing),front,-k*(1.5+glide))
    loft(spine,front,[[point(7),4.85,4.25],[skirt(2,.15),7.9,6.35],
      [skirt(-6,.55),12.85,10.2],[skirt(-12.4,.94),15.8,12.7],
      [skirt(-13.1,.97),15.8,12.7,'braid'],[skirt(-14,1),15.65,12.65],
      [skirt(-14.1,1),0,0,'moss']],'green',1,.18*sin(p-.77))
    // Linen apron, hem brought forward over the green overskirt.
    const apron=(y,k,z)=>add(skirt(y,k),front,z+.8*k)
    loft(spine,front,[[apron(6,0,3),4,1.8],[apron(1,.16,5.3),5.85,2.7],
      [apron(-6,.55,8),9.08,3.96],[apron(-11.85,.9,9.55),11.95,5.1],
      [apron(-12,.9,9.55),0,0,'umber']],'linen',.56)
    loft(spine,front,[[point(4),5.55,5],[point(6),5.2,4.8],[point(11),5.7,5.1],
      [point(12),5.95,5.1,'braid']],'red')
  }else loft(spine,front,[[point(-2),7.1,6],[point(0),6.6,5.65],[point(3),5.4,4.62,'red'],
    [point(4),5.55,4.7,'braid']],'ochre')
  const coat=body.load===1?'linen':body.load===2?'ochre':woman?'blue':'slate'
  if(body.load){
    loft(spine,front,[[point(7),6.2,5.7],[point(1),7.8,6.82],[point(-4),8.45,7.2],
      [point(-5),8.4,7,'cane'],[point(-5.1),0,0,'umber']],coat,.82)
    if(body.load===1)for(const {hand} of arms){
      const load=add(add(hand,up,-8.46),front,1.48*sin(p-.92))
      for(const s of [-1,1])line(hand,add(add(load,up,3.1),front,s*5.38),.4,'umber')
      loft(up,front,[[add(load,up,-3.42),0],[add(load,up,-3.12),4.15,4.91],
        [add(load,up,1.9),5.56,6.03],[add(load,up,2.56),5.6,6.09,'braid'],
        [add(load,up,3),0,0,'umber']],'cane',.66)
    }
    else{
      // Loop of rope slung over the shoulders.
      for(let j=0;j<3;j++){
        const ring=a=>add(add(add(point(11),up,14*cos(a)),across,(11+j)*sin(a)),front,-5-j*.71)
        for(let i=0;i<20;i++)line(ring(i*tau/20),ring((i+1)*tau/20),.52,'linen')
      }
      bead(add(point(8),front,7),4,'stocking',4,3)
    }
  }
  loft(spine,front,[[point(woman?11:3),5.55,4.7],[point(14),7.68,5.15],
    [point(17),7.25,4.35],[point(19),5.65,3.8],[point(19.4),2.3,2.4]],coat)
  for(let h=woman?12:5;h<17;h+=2.4)bead(add(point(h),front,4.96),.42,'braid')
  for(const {root,elbow,hand} of arms){
    bone(root,elbow,[[-.19,0],[0,2.7],[.26,2.96],[.64,2.25],[1,2.04],[1.18,0]],coat)
    bone(elbow,hand,[[-.13,0],[0,2.15],[.54,1.98],[.81,1.54],[.84,1.7,1.7,'cream'],[.91,1.56,1.56,'cream'],[.94,0]],coat)
    bead(hand,1.76,woman?'rust':'glove',2.09)
  }
  if(!woman&&!solo&&!body.load){
    const grip=arms[1].hand
    const top=add(add(add(grip,across,-46),up,56+2*sin(p)),front,-19)
    line(add(grip,across,3),top,.31,'cane')
    const hook=add(add(top,across,-8),up,-10)
    line(top,hook,.48,'cane')
    line(hook,add(add(hook,across,-2),up,-2),.83,'umber')
  }
  loft(spine,gaze,[[point(17.2),3,3.8],[point(18.5),4.38,4.75],[point(20),4.35,4.4],[point(21),2.5,2.5]],'cream',.64)
  const side=unit(cross(up,gaze))
  const face=(x,y,z)=>add(add(add(head,up,y),side,x),gaze,z)
  bead(head,3.95,'hair',4.85,3.8,gaze)
  bead(face(0,-.85,1.2),3.54,'skin',4.34,3.36,gaze)
  for(const s of [-1,1]){
    bead(face(3.47*s,-.7,1.2),.67,'rose',1.17)
    bead(face(1.83*s,-1.96,3.68),.71,'rose',.6,.4,gaze)
    line(face(1.09*s,-.42,4.4),face(2.22*s,-.32,3.89),.29,'umber')
    bead(face(3.12*s,1.76,2.14),.81,'hair',1.63)
  }
  bead(face(0,-1.23,4.58),.58,'skin',.94,.75,gaze)
  line(face(-.9,-2.86,4.15),face(.84,-2.86,4.14),.23,'rust')
  const cap=body.load===2?'boot':woman?'red':'green'
  loft(spine,gaze,[[face(0,1.58,0),4.36,4.22],[face(0,2.25,0),4.6,4.62,'braid'],
    [face(.14,3.52,-.14),4.8,4.42],[face(.45,4.9,-.47),4,3.75],
    [face(.64,5.25,-.51),0]],cap)
  if(woman){
    bead(face(0,2.22,-3.25),3.34,'cream',3.15,2.36,gaze)
    line(face(0,3,-4),face(2+sin(p),1,-9),.57,'red')
  }
}
