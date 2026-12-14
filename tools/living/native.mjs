// Sample joint poses, not painting frames. Atlas strips only hold small vector characters.
export async function exportCues(page,folder,writeFile){
  const result=await page.evaluate(()=>{
    const c=surface(1,1).getContext('2d')
    const poses=[]
    function record(names,period,draw){
      const rows=names.map(id=>({id,period,keys:[]}))
      const brushes=Object.fromEntries(rows.map(row=>[row.id,ctx=>{
        const {a,b,e,f}=ctx.getTransform()
        row.keys.push(...[e,f,Math.atan2(b,a)*180/Math.PI].map(x=>Math.round(x*10000)/10000))
      }]))
      for(let i=0;i<period*24;i++)draw(brushes,i/24)
      poses.push(...rows)
    }
    record(['actor','face'],72,(art,t)=>musician(c,{...art,sleeve(){},forearm(){},bow(){}},t,{sway:true}))
    record(['sleeve','forearm','bow'],72,(art,t)=>musician(c,{...art,actor(){},face(){}},t,{bow:true}))
    record(['child0','child1','child2','legs'],12,(art,t)=>littleListeners(c,art,villagePose(t).children))
    const sprites={}
    function sheet(id,w,h,n,draw){
      const strip=surface(w*2*n,h*2),ctx=strip.getContext('2d')
      for(let i=0;i<n;i++){
        ctx.save()
        ctx.setTransform(2,0,0,2,i*w*2,0)
        ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
        draw(ctx,i/n)
        ctx.restore()
      }
      sprites[id]=strip.toDataURL().split(',')[1]
    }
    for(const [name,start,duration] of [['trot',10,.5],['sniff',17,3]]){
      sheet(name,70,58,16,(ctx,f)=>{
        const t=start+f*duration, {x}=dogPose(t)
        ctx.translate(35-x,54-792-(x-410)*.055)
        hound(ctx,t)
      })
    }
    sheet('visitor',54,62,24,(ctx,f)=>{
      ctx.translate(-136,-452)
      neighbour(ctx,1+f*19,villagePose(1+f*19))
    })
    sheet('light',64,64,1,ctx=>halo(ctx,32,32,32,'#ffcb64'))
    return {sprites,poses}
  })
  for(const [id,data] of Object.entries(result.sprites))
    await writeFile(folder+'/'+id+'.png',Buffer.from(data,'base64'))
  await writeFile(folder+'/../motion.json',JSON.stringify({tracks:result.poses}))
}
