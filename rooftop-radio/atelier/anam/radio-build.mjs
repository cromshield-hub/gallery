import {build} from 'esbuild'
import {buildRadio} from '../../build.mjs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const path=p=>fileURLToPath(new URL(p,import.meta.url))
export function buildAnamRadio(out){
 const page=readFileSync(path('../../src/page.html'),'utf8')
.replace('<title>Rooftop Radio · 옥상 밴드와 청계천</title>','<title>Rooftop Radio · 안암동 2003</title>')
.replace('Deck the Halls · 청계천에서는 악보에 맞춰 두 사람이 춤을 춰요.','Deck the Halls · 평상에서 시작한 곡은 옥상 밴드와 청계천에서도 이어져요.')
.replace('<details><summary>음악과 무대 설정</summary>', '<details><summary>음악과 무대 설정</summary><p>안암동에서는 낮은 음부터 높은 음까지 전깃줄을 따라 왼쪽에서 오른쪽으로 나팔꽃이 피어요. 유튜브는 탭 소리를 연결해 주세요.</p>')
.replace('<button id="lights"', '<span id="accessories" role="group" aria-label="장미 신사 액세서리"></span><button id="lights"')
.replace('<figcaption>', '<div id="memory">2003년 가을, 밤 아홉 시. 고려대 이공대 앞 3층 옥탑. 두 사람의 첫 무대는 평상이었다.<span>WASD · 방향키로 이동　 Shift로 빠르게　 드래그로 둘러보기　 두 번 눌러 원위치</span></div><figcaption>')
.replace('</style>',`
body[data-stage=origin]{background:radial-gradient(ellipse at 21% 32%,#192747,#10182c 56%,#070c18)}
#memory,#accessories{display:none}
body[data-stage=origin] #accessories{display:inline-flex;gap:5px}
#accessories button{border:1px solid var(--line);background:#101d32;border-radius:10px;padding:7px 9px}
#accessories button[aria-pressed=true]{border-color:#ffdea975;background:#ffdea912}
body[data-stage=origin] #memory{display:block;color:#ffdea9;font-size:14px;margin:12px 0 0;word-break:keep-all}
body[data-stage=origin] #spread{display:none}
body[data-stage=origin] .eyebrow{font-size:0}
body[data-stage=origin] .eyebrow:after{content:'SEOUL　/　THE FIRST ROOFTOP';font-size:11px}
body[data-stage=origin] #view{border-radius:18px;overflow:hidden}
body[data-stage=origin] #memory span{display:block;color:#b4c7e1;font-size:12px;margin:5px 0 9px;line-height:1.65}
@media(pointer:coarse){body[data-stage=origin] #memory span{font-size:0}body[data-stage=origin] #memory span:after{content:'한 손가락으로 회전　두 손가락으로 이동 · 확대　두 번 눌러 원위치';font-size:12px}}
#venues button{padding-inline:14px}
@media(max-width:600px){#venues button{font-size:12px;padding-inline:5px}body[data-stage=origin] #singer{font-size:11px}}
</style>`)
 return buildRadio(out,path('radio.js'),page)
}

// The local workshop also keeps an offline copy for reviewing the scene.
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=path('../../../radio/studio/origin/')
 if(process.argv.includes('--duet')){
  const folder=path('../../../radio/studio/na/')
  mkdirSync(folder,{recursive:true})
  const {outputFiles}=await build({entryPoints:[path('duet/viewer.js')],bundle:true,minify:true,write:false})
  const html=readFileSync(path('duet/viewer.html'),'utf8').replace('/*viewer*/',()=>outputFiles[0].text)
  writeFileSync(folder+'index.html',html)
  writeFileSync(path('../../../../Na-Radio.html'),html)
 }
 const preview=await buildAnamRadio(out)
 writeFileSync(path('../../../../Radio-2003.html'),preview.replace('./deck.ogg','data:audio/ogg;base64,'+readFileSync(out+'deck.ogg','base64')))
}
