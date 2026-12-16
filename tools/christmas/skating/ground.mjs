// Bake transparent underpaintings for the independently enabled tracks.
// Fit a low frequency ice field from the perimeter, then restore the fine
// stroke texture with high frequencies from nearby unoccupied ice.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
const file='public/data/artworks/christmas/images/ice-full.jpg'
const browser=await chromium.launch()
try{
  const page=await browser.newPage()
  await mkdir('build/skating',{recursive:true})
  const data=(await readFile(file)).toString('base64')
  for(const name of ['ground','dog','carriers']){
    const url=await page.evaluate(async ({data,name})=>{
      const img=new Image()
      img.src='data:image/jpeg;base64,'+data
      await img.decode()
      const [x0,y0,w,h]={
        ground:[1890,930,350,475],dog:[1844,1312,240,184],carriers:[740,922,290,260]
      }[name]
      const surface=document.createElement('canvas')
      surface.width=w;surface.height=h
      const ctx=surface.getContext('2d',{willReadFrequently:true})
      const read=()=>ctx.getImageData(0,0,w,h)
      ctx.drawImage(img,-x0,-y0)
      const original=read()
      ctx.clearRect(0,0,w,h)
      ctx.translate(-x0,-y0)
      ctx.lineCap=ctx.lineJoin='round'
      if(name==='dog'){
        ctx.lineWidth=14
        const body=new Path2D('M1892 1371 L1914 1363 L1942 1374 L1973 1352 L2004 1354 L2014 1371 L2038 1389 L2036 1405 L1997 1388 L1969 1416 L1943 1434 L1896 1437 L1891 1424 L1924 1405 L1891 1394 Z')
        ctx.fill(body);ctx.stroke(body)
      }else if(name==='carriers'){
        ctx.lineWidth=14
        for(const path of [
          'M810 985 L838 981 L838 1000 L853 1009 L868 1073 L849 1079 L865 1122 L836 1148 L815 1144 L812 1069 L783 1057 L801 1027 Z',
          'M899 981 L950 973 L976 1025 L955 1075 L970 1096 L957 1107 L945 1129 L926 1121 L919 1071 L895 1068 L903 1040 L887 1028 Z'
        ]){
          const coat=new Path2D(path)
          ctx.fill(coat);ctx.stroke(coat)
        }
      }else{
        ctx.lineWidth=15
        ctx.stroke(new Path2D('M1998 1005 L2030 964 L2205 1182'))
        const mask=new Path2D('M1992 1066 L2029 1066 L2047 1124 L2062 1153 L2112 1109 L2142 1107 L2150 1086 L2189 1095 L2174 1144 L2210 1172 L2208 1192 L2160 1174 L2172 1235 L2143 1276 L2174 1308 L2136 1306 L2097 1286 L2127 1235 L2095 1212 L2053 1266 L2048 1286 L1968 1289 L1961 1244 L1929 1216 L1926 1182 L1967 1106 L1988 1093 Z')
        ctx.fill(mask);ctx.stroke(mask)
        ctx.lineWidth=24
        ctx.stroke(new Path2D('M1998 1278 L1986 1332 M2032 1277 L2036 1342 M2124 1293 L2121 1338'))
      }
      const alpha=read()
      ctx.resetTransform()
      ctx.clearRect(0,0,w,h)
      ctx.filter='blur(3px)'
      const matte=document.createElement('canvas')
      matte.width=w;matte.height=h
      matte.getContext('2d').putImageData(alpha,0,0)
      ctx.drawImage(matte,0,0)
      const layer=read()
      ctx.filter='none'
      // Clean ice between the sleigh and the dog.
      for(let y=0;y<h;y+=173)for(let x=0;x<w;x+=84)
        ctx.drawImage(img,1837,1128,84,173,x,y,84,173)

      const sample=read().data
      const field=Float32Array.from(original.data)
      const ids=[]
      for(let i=0;i<w*h;i++)if(layer.data[i*4+3]>2){
        ids.push(i*4)
        for(let k=0;k<3;k++)field[i*4+k]=[197,184,159][k]
      }
      for(let step=64;step>=1;step/=2){
        const offset=step*4
        for(let pass=0;pass<18;pass++)for(const p of ids){
          const x=p/4%w,y=Math.floor(p/4/w)
          const a=x>=step?-offset:0,b=x<w-step?offset:0
          const c=y>=step?-offset*w:0,d=y<h-step?offset*w:0
          for(let k=p;k<p+3;k++)field[k]=(field[k+a]+field[k+b]+field[k+c]+field[k+d])*.25
        }
      }
      for(const p of ids)for(let i=p;i<p+3;i++){
        const mean=(sample[i-20]+sample[i+20]+sample[i-16*w]+sample[i+16*w])*.25
        const grain=Math.max(-13,Math.min(13,sample[i]-mean))
        layer.data[i]=field[i]+grain*.77
      }
      ctx.putImageData(layer,0,0)
      return surface.toDataURL()
    },{data,name})
    const output=name==='ground'?'public/data/animations/christmas/ice/':'build/skating/'
    await writeFile(output+name+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
}finally{await browser.close()}
