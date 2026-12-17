import {venues as existing,casting as standardCast} from '../../src/venues.js'
import {options,accessories,storageKey,createLook} from './personas.js'
import story from './story.json' with {type:'json'}
import {mount as performanceStage} from './performance.js'
export * from '../../src/venues.js'

let saved
try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
const query=new URLSearchParams(location.search)
const look=createLook(query,saved)
function remember(){
 try{localStorage.setItem(storageKey,JSON.stringify(look.snapshot()))}catch{}
 const url=new URL(location.href)
 if(url.searchParams.has('persona'))url.searchParams.set('persona',look.selected.id)
 for(const {id} of accessories){
  if(url.searchParams.has(id))url.searchParams.set(id,look.equipped.has(id)?'on':'off')
 }
 if(url.href!==location.href)try{history.replaceState(history.state,'',url)}catch{}
}
export function casting(role,...args){
 if(role!=='origin.duo')return standardCast(role,...args)
 return {options,get selected(){return look.selected},ready:Promise.resolve(),choose(id){
  if(!look.choose(id))return false
  remember()
  return true
 }}
}
function mount(canvas){
 const controls=document.getElementById('accessories')
 const buttons=accessories.map(({id,label})=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.accessory=id
  button.setAttribute('aria-label',label)
  button.onclick=()=>{look.toggle(id);refresh();remember()}
  controls.append(button)
  return {id,label,button}
 })
 function refresh(){
  for(const {id,label,button} of buttons){
   const active=look.equipped.has(id)
   button.setAttribute('aria-pressed',String(active))
   button.textContent=label+(active?' 착용':' 없음')
  }
 }
 refresh()
 return performanceStage(canvas,look.equipped,query.get('rose'),query.get('head'))
}
const views={
 '가을밤':[.794,.065,1.55,-2.86,1.135,1.02,0],
 '나팔꽃':[.93,.058,1.92,-6.04,2.16,.17,0],
 '평상 앞':[.26,.365,1.96,-2.68,.675,1.019,0],
 '친구들':[.49,.575,3.05,-3.364,.837,.782,0],
 '장미 신사':[-.39,.035,9.4,-1.517,1.16,1.74,0],
 '기타':[-.119,.031,5.09,-1.36,1.002,1.886,0],
 '두 사람':[.21,.104,3.04,-1.945,.928,1.855,0],
 '두 사람 가까이':[.214,.097,4.22,-1.94,.995,1.91,0],
 '나긍정':[.24,.035,6.65,-2.37,1.04,1.77,0],
 '옆모습':[-1.06,.16,2.49,-2.14,.85,1.75,0],
 '옥탑 전체':[-.212,.823,.736,0,.55,0,0]
 }
const preset={na:'나긍정',side:'옆모습',night:'가을밤',duo:'두 사람',portrait:'장미 신사',flowers:'나팔꽃',evening:'가을밤',friends:'친구들',deck:'평상 앞',guitar:'기타'}[query.get('view')]??'두 사람'
export const venues=[
 {id:story.chapters[0].id,name:story.chapters[0].title,title:'Anam, 2003',role:'origin.duo',part:'표정',actor:'original-duo',mount,
 gesture:'느긋한 기타 반주',lightLabel:'나팔꽃',
 views:Object.hasOwn(views,preset)?{[preset]:views[preset],...views}:views
 },...existing
]
