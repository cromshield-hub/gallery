// The public study has its own composition. No private pixels are included.
const studyShapes={
  stick:{bounds:[111,354,44,112],path:'M116 457 L146 361 149 362 120 459Z'},
  hand:{bounds:[65,425,62,38],path:'M69 438 L77 432 99 441 Q115 434 121 445 L119 451 103 450 79 455 72 452Z'},
  fiddler:{bounds:[45,350,150,140],path:'M54 477 L62 456 Q59 403 88 391 L93 385 81 381 92 374 94 363 116 360 120 368 130 370 116 381 117 392 Q143 383 182 399 L187 407 170 406 131 439 118 430 104 456 103 478Z'},
  oak:{bounds:[280,432,69,130],path:'M308 547 L307 518 Q282 510 292 474 L303 455 318 443 338 468 341 500 318 521 313 549Z'},
  house:{bounds:[211,378,203,164],path:'M218 474 L260 409 291 412 286 399 295 386 298 399 301 386 310 391 308 412 372 416 407 465 399 468 402 488 342 517 323 488 288 492 267 479 226 495Z'},
  spire:{bounds:[448,292,42,94],path:'M456 334 L469 299 483 334 480 376 459 362Z'}
}
function createStudy(img,surface){
  const source=surface(1440,1758)
  source.getContext('2d').drawImage(img,0,0,1066,1260)
  const art=layers(source,surface,studyShapes)
  return (c,t,original,on)=>{
    c.setTransform(c.canvas.width/533,0,0,c.canvas.height/630,0,0)
    if(original || !Object.values(on).some(Boolean)){c.drawImage(img,0,0,533,630);return}
    art.back(c)
    const pose=villagePose(t),wind=t*tau/periods.wind
    if(on.gold){
      halo(c,135,130,93+15*sin(t*tau/9),'rgba(255,223,95,.43)')
      for(let j=0;j<35;j++){
        const f=(j*.618+t/18)%1
        c.globalAlpha=.56*sin(Math.PI*f)
        halo(c,60+j*3.7+13*sin(j+wind),220-200*f,3+j%4,'#ffde78')
      }
      c.globalAlpha=1
    }
    c.save()
    if(on.tower)pivot(c,470,368,pose.angles[2]*2)
    art.spire(c)
    if(on.glow)halo(c,467,344,17,'rgba(255,206,76,'+Math.min(1,Math.abs(pose.angles[2])*150)+')')
    c.restore()
    c.save()
    if(on.houses)pivot(c,298,492,pose.angles[0])
    art.house(c)
    if(on.windows)for(const [x,y] of [[249,478],[276,478],[356,484],[380,484],[508,453],[475,453],[198,492]]){
      c.globalAlpha=(.52+.46*sin(x+t*tau/periods.windows))
      halo(c,x,y,19,'#ffd55e')
      c.fillStyle='#ffda80';c.fillRect(x-4,y-6,3,12);c.fillRect(x+1,y-6,3,12)
    }
    c.globalAlpha=1
    if(on.visitor){
      c.save();c.translate(261,451);c.scale(.53,.53);c.translate(-162,-483);neighbour(c,t,pose);c.restore()
    }
    if(on.smoke){
      c.save();c.translate(296,390);c.scale(1.1,1.6);c.translate(-155,-67);chimney(c,art,t,false);c.restore()
    }
    c.restore()
    c.save()
    if(on.tree)pivot(c,311,545,.065*(gust(wind)-.47))
    art.oak(c);c.restore()
    c.save()
    if(on.sway)pivot(c,81,476,.04*sin(t*tau/periods.sway),0,sin(t*tau/3))
    art.fiddler(c)
    const {travel,tilt}=on.bow?bowPosition(t):{travel:0,tilt:0}
    c.save();pivot(c,77,442,-travel*.0075);art.hand(c);c.restore()
    pivot(c,136,399,tilt,travel*.09,-travel*.27);art.stick(c)
    c.restore()
    if(on.dog){
      c.save();c.translate(-142,-25);c.scale(.75,.75)
      if(on.prints||on.powder)snowyPath(c,t,on)
      hound(c,t);c.restore()
    }
    if(on.snow)for(let i=0;i<115;i++){
      const f=(i*.618033989+t/periods.snow[i%3])%1
      c.fillStyle='rgba(255,238,184,'+(.56*sin(f*Math.PI))+')'
      c.beginPath();c.arc((i*143.72+36+15*sin(i+wind)+21*sin(8*f+i))%570-18,638*f,1+i%3*.32,0,tau);c.fill()
    }
  }
}
