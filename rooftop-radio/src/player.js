'use strict';
const $=id=>document.getElementById(id),canvas=$('view');
const {min,max,exp,floor,cos,PI}=Math;
const bound=(x,lo,hi)=>min(hi,max(lo,x));
const bands=new Float32Array(Rooftop.columns);
const query=new URLSearchParams(location.search),rose=location.hash==='#rose';
const library=Rooftop.modelLibrary(),venues=Rooftop.venues,scenes=new Map();
const orbitHint=canvas.title;
const singer=$('singer'),camera=$('camera');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let venue,stage,orbit=false,view,target;
let key=-1,bass=0,high=0,energy=0,beat=0,phase=0,playing=false,time=0;
let activeMode='',resting=false,focus=0;
function chooseView(i,instant=false){
 stage.navigation?.reset();
 rotate(false);
 camera.selectedIndex=i;
 target=Object.values(venue.views)[i].slice();
 if(instant||reduced.matches)view=target.slice();
 else target[0]+=Math.round((view[0]-target[0])/(2*PI))*2*PI;
}
camera.onchange=()=>{chooseView(camera.selectedIndex);if(stage.navigation)canvas.focus({preventScroll:true})};
singer.onchange=()=>{if(stage.cast.choose(singer.value))stage.select(singer.value);if(stage.navigation)canvas.focus({preventScroll:true})};
function switchVenue(next,initial=false){
 if(venue===next)return;
 stage?.navigation?.reset();
 if(!initial)pointers.clear();
 const previous=stage?.canvas;
 if(previous)previous.hidden=true;
 venue=next;
 document.body.dataset.stage=venue.id;
 if(!initial)setLights(lights);
 for(const b of $('venues').children)b.setAttribute('aria-pressed',String(b.value===venue.id));
 if(!scenes.has(venue)){
  const cv=document.createElement('canvas');
  canvas.append(cv);
  const preview=initial?(rose?'rose-v1':query.get('singer')):null;
  const cast=Rooftop.casting(venue.role,preview||venue.actor,library,!preview);
  const scene={...venue.mount(cv),canvas:cv,cast};
  scenes.set(venue,scene);
  scene.select(cast.selected.id);
  cast.ready.then(()=>{
   scene.select(cast.selected.id);
   if(scene===stage)singer.value=cast.selected.id
  })
 }
 stage=scenes.get(venue);
 stage.canvas.hidden=false;
 $('venueTitle').textContent=venue.title;
 $('part').textContent=venue.part;
 canvas.title=stage.navigation?'WASD 또는 방향키로 이동 · Shift로 빠르게 · '+orbitHint:orbitHint;
 canvas.setAttribute('aria-label',venue.name+' · '+(stage.navigation?canvas.title:'방향키로 회전, 더하기와 빼기로 확대 및 축소'));
 camera.replaceChildren(...Object.keys(venue.views).map(label=>new Option(label)));
 const manualOption=new Option('자유 시점');manualOption.disabled=true;camera.add(manualOption);
 singer.replaceChildren(...stage.cast.options.map(m=>new Option(m.label,m.id)));
 singer.value=stage.cast.selected.id;
 const preset=initial&&rose?Object.keys(venue.views).indexOf('주인공'):initial&&query.has('singer')?1:0;
 chooseView(bound(preset,0,camera.length-2),true);
 if(!initial){
  const url=new URL(location.href);
  url.searchParams.set('stage',venue.id);url.searchParams.delete('singer');
  if(url.hash==='#rose')url.hash='';
  try{history.replaceState(null,'',url)}catch{}
  tuneChannel(previous)
 }
}
// A CRT line collapse, a burst of snow, then the new channel locks in.
// Animate only the scenery. The player stays in the same panel.
function tuneChannel(previous){
 if(reduced.matches)return;
 const noise=$('static');
 if(!noise.style.backgroundImage){
  const tile=document.createElement('canvas'),ctx=tile.getContext('2d');
  tile.width=175;tile.height=98;
  const pixels=ctx.createImageData(tile.width,tile.height);
  for(let i=0;i<pixels.data.length;i+=4){
   const value=Math.random()*255;
   pixels.data.set([value,value,value,255],i)
  }
  ctx.putImageData(pixels,0,0);
  noise.style.backgroundImage='url('+tile.toDataURL()+')'
 }
 for(const child of canvas.children){
  child.getAnimations().forEach(a=>a.cancel());
  if(child!==stage.canvas&&child!==previous&&child!==noise)child.hidden=true
 }
 if(previous){
  previous.hidden=false;
  const out=previous.animate([{transform:'none'},{transform:'scaleY(.012)',filter:'grayscale(1) brightness(2)'}],
   {duration:100,easing:'ease-in',fill:'forwards'});
  out.onfinish=()=>{if(stage.canvas!==previous)previous.hidden=true;out.cancel()}
 }
 noise.animate([
  {opacity:0,clipPath:'inset(50% 0)',backgroundPosition:'0 0'},
  {opacity:.94,clipPath:'inset(49% 0)',offset:.26},
  {opacity:.5,clipPath:'inset(6% 0)',offset:.54},
  {opacity:0,clipPath:'inset(0)',backgroundPosition:'857px 326px'}
 ],{duration:370,easing:'steps(12)'});
 stage.canvas.animate([
  {filter:'grayscale(1)',transform:'scaleY(0)'},
  {filter:'contrast(2) brightness(1.4) grayscale(.8)',transform:'scaleY(.02)',offset:.3},
  {filter:'contrast(1.4) brightness(1.1)',transform:'scaleY(1.02) translateX(-3px)',offset:.65},
  {filter:'none',transform:'none'}
 ],{duration:370});
}
for(const v of venues){
 const button=document.createElement('button');
 button.value=v.id;button.textContent=v.name;
 button.onclick=()=>switchVenue(v);
 $('venues').append(button)
}
switchVenue(venues.find(v=>v.id===(query.get('stage')||(rose?'stream':document.body.dataset.start)))||venues[0],true);
function parseLink(raw){
 let s=raw.trim();
 if(!/^https?:\/\//i.test(s))s='https://'+s;
 let u;try{u=new URL(s)}catch{return null}
 let host=u.hostname.replace(/^(?:www\.|m\.|music\.)/,'');
 let [type,id]=u.pathname.split('/').filter(Boolean);
 if(host==='youtu.be')id=type;
 else if(host==='youtube.com'||host==='youtube-nocookie.com'){
  if(type==='watch')id=u.searchParams.get('v');
  else if(!['live','embed','shorts'].includes(type))id=null
 }else return null;
 const list=u.searchParams.get('list');
 const video=id&&/^[a-zA-Z0-9_-]{11}$/.test(id)?id:null;
 const playlist=list&&/^[\w-]{2,140}$/.test(list)?list:null;
 if(!video&&!playlist)return null;
 return {video,playlist}
}
function linkFor({video,playlist}){
 let u=new URL(video?'https://www.youtube.com/watch':'https://www.youtube.com/playlist');
 if(video)u.searchParams.set('v',video);
 if(playlist)u.searchParams.set('list',playlist);
 return u.href
}
const korea=parseLink($('koreaList').href);
let shuffle=true,skip,ytReady=false,advance=false;
$('korea').onclick=()=>loadYT(korea,true);
$('shuffle').onclick=()=>{
 shuffle=!shuffle;
 $('shuffle').setAttribute('aria-pressed',String(shuffle));
 $('shuffle').textContent=shuffle?'셔플 켜짐':'셔플 꺼짐';
 if(ytReady&&selection?.playlist===korea.playlist){
  player.setShuffle(shuffle);
  status(shuffle?'현재 곡에 이어 무작위 순서로 재생해요.':'현재 곡에 이어 차트 순서로 재생해요.')
 }
};
$('nextSong').onclick=()=>{
 if(!ytReady||!selection?.playlist)return;
 skip?.reset();advance=true;player.nextVideo()
};
const status=(msg,error=false)=>{$('info').textContent=msg;$('info').classList.toggle('error',error)};
let audio=$('music'),ac,ana,bins,source,stream,inputSource,blob,serial=0;
let player,ytApi,selection,ytPlaying=false,ytTime=0,previousId='',pace=.68,offset=0,taps=[],ytNext=0;
const tune=[60,67,71,74,76,74,71,67,57,64,67,71,72,71,67,64,53,60,64,67,69,72,67,64,55,62,65,69,71,69,65,62];
function context(){
 if(!ac){ac=new AudioContext();ana=ac.createAnalyser();ana.fftSize=4096;ana.smoothingTimeConstant=.26;bins=new Float32Array(ana.frequencyBinCount);kick=ac.createAnalyser();kick.fftSize=1024;kick.smoothingTimeConstant=0;spectrum=new Float32Array(kick.frequencyBinCount)}
 return ac.resume()
}
function stopPlayback(){
 serial++;activeMode='';playing=ytPlaying=false;
 skip?.cancel();skip=null;advance=ytReady=false;$('nextSong').hidden=true;
 if(player){try{player.destroy()}catch{}player=null}
 releaseInput();resetAnalysis();

 if(audio.getAttribute?.('src')||blob){
  audio.pause();audio.removeAttribute('src');audio.load();
  if(blob)URL.revokeObjectURL(blob);blob=null
 }
 if(ac&&ac.state==='running')ac.suspend().catch(()=>{});
 document.body.classList.remove('playing');
 $('tube').hidden=$('ytTools').hidden=$('localBox').hidden=true;
 $('korea').hidden=false;$('koreaList').hidden=true;
 $('demoAction').textContent='♫ 미리 듣기';$('mic').textContent='마이크 반응';
 for(let b of ['demo','mic','pick'])$(b).classList.remove('on');
 previousId='';sharedPulse=null;key=-1;selection=null;resetTempo();
 if(location.hash.startsWith('#song='))try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 status('음악을 듣는 동안에도 무대를 바꿀 수 있어요.')
}
function fail(msg){stopPlayback();status(msg,true)}
$('pick').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 playFile(file)
};
const carol='./deck.ogg';
$('demo').hidden=location.protocol==='file:'&&!carol.startsWith('data:');
$('demo').onclick=()=>activeMode==='file'&&!blob?stopPlayback():playFile(null);
async function playFile(file){
 stopPlayback();const token=serial;
 try{
  await context();if(token!==serial)return;
  if(!source){source=ac.createMediaElementSource(audio);source.connect(ana);source.connect(kick);source.connect(ac.destination)}
  activeMode='file';blob=file?URL.createObjectURL(file):null;
  audio.src=blob||carol;
  audio.onseeked=resetAnalysis;
  $('localBox').hidden=false;
  $(file?'pick':'demo').classList.add('on');
  if(!file)$('demoAction').textContent='■ 정지';
  status(file?file.name+' · 박자와 음높이를 실시간으로 추정해요.':'Deck the Halls · 청계천에서는 악보에 맞춰 두 사람이 춤을 춰요.');
  await audio.play()
 }catch(e){if(token===serial){if(e.name==='NotAllowedError')status('오디오 플레이어에서 재생을 눌러 주세요.');else fail('이 파일은 재생할 수 없어요. 다른 음악 파일을 골라 주세요.')}}
};
// Audio from a shared tab or microphone ends at the analysers. Routing it
// back to the speakers would create feedback or a delayed second copy.
let kick,spectrum,streamRequest=0,input='',heldTone=-1,pendingTone=-1,repeats=0;
let inputEpoch=0;
let lastLevel=0,lastPeak=0,lastAttack=-10,meanJump=.035,prevBins=new Float32Array(72);
let trackBeat=Rooftop.groove(),motion;
const canShare=!!navigator.mediaDevices?.getDisplayMedia;
const hint=$('tabHint').textContent;
$('tab').hidden=!canShare;
const defaultHint=canShare?hint:'이 환경에서는 탭 오디오를 공유할 수 없어요. 스피커로 재생하며 마이크 반응을 켜거나 박자를 맞춰 주세요.';
$('tabHint').textContent=defaultHint;
function resetAnalysis(){
 inputEpoch++;
 heldTone=pendingTone=-1;repeats=0;lastLevel=0;lastPeak=0;lastAttack=-10;meanJump=.035;
 prevBins.fill(0);bands.fill(0);energy=beat=bass=high=0;key=-1;
 trackBeat=Rooftop.groove();motion=null;playing=false;
 $('analysis').hidden=true
}
function releaseInput(){
 streamRequest++;
 if(inputSource)inputSource.disconnect();
 if(stream)stream.getTracks().forEach(t=>t.stop());
 inputSource=stream=null;input='';
 $('mic').textContent='마이크 반응';$('mic').classList.remove('on');
 $('tab').textContent='탭 소리 연결';$('tab').classList.remove('on');
 $('tab').setAttribute('aria-pressed','false');$('tabHint').textContent=defaultHint
}
function disconnectInput(){
 if(activeMode==='input')return stopPlayback();
 releaseInput();resetAnalysis();
 if(activeMode==='yt')status(ytHint())
}
$('mic').onclick=()=>connectInput('mic');
$('tab').onclick=()=>connectInput('tab');
async function connectInput(kind){
 if(input===kind)return disconnectInput();
 const tab=kind==='tab',button=$(kind);
 if(!tab&&!navigator.mediaDevices?.getUserMedia)return status('마이크는 HTTPS 또는 localhost에서 사용할 수 있어요.',true);
 if(tab&&activeMode==='file')return status('이 음악은 이미 연주와 연결돼 있어요. 유튜브 링크로 재생한 뒤 탭 소리를 연결해 주세요.');
 if(activeMode!=='yt'){stopPlayback();activeMode='input'}
 else {releaseInput();resetAnalysis()}
 const token=++streamRequest;input=kind;button.textContent='연결 취소';
 status(tab?'음악이 재생되는 탭을 고르고 오디오 공유를 켜 주세요.':'스피커 소리에 반응하려면 마이크 사용을 허용해 주세요.');
 let result;
 try{
  // Start the chooser directly in the button gesture. Never request system sound.
  const request=tab?navigator.mediaDevices.getDisplayMedia({
   video:{displaySurface:'browser'},audio:{suppressLocalAudioPlayback:false},
   preferCurrentTab:true,selfBrowserSurface:'include',systemAudio:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude'
  }):navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
  result=await request;
  if(token!==streamRequest||document.hidden){result.getTracks().forEach(t=>t.stop());if(token===streamRequest)disconnectInput();return}
  const sound=result.getAudioTracks()[0],video=tab&&result.getVideoTracks()[0];
  const surface=video?.getSettings?.().displaySurface;
  if(tab&&(!sound||(surface&&surface!=='browser'))){
   result.getTracks().forEach(t=>t.stop());disconnectInput();
   return status('탭 소리를 받지 못했어요. 브라우저 탭을 선택하고 오디오 공유를 켜 주세요.',true)
  }
  if(video)video.enabled=false;
  for(const t of [sound,video])if(t)t.onended=()=>{if(token===streamRequest)disconnectInput()};
  await context();
  if(token!==streamRequest){result.getTracks().forEach(t=>t.stop());return}
  stream=result;resetAnalysis();
  inputSource=ac.createMediaStreamSource(stream);inputSource.connect(ana);inputSource.connect(kick);
  button.classList.add('on');button.textContent=tab?'■ 탭 연결 해제':'■ 마이크 끄기';
  if(tab){button.setAttribute('aria-pressed','true');$('tabHint').textContent='탭 소리에 반응 중 · 녹음과 전송 없이 이 기기에서 분석해요.'}
  status(tab?'탭 연결 완료 · 음악이 들리면 무대가 반응해요.':'마이크 켜짐 · 주변 소리의 강세와 높이에 반응해요.')
 }catch{
  if(result&&result!==stream)result.getTracks().forEach(t=>t.stop());
  if(token===streamRequest){
   disconnectInput();
   status(tab?'탭 연결을 시작하지 못했어요. 다시 연결하거나 박자 맞추기를 이용해 주세요.':'마이크를 열 수 없어요. 권한을 확인해 주세요.',true)
  }
 }
}
const notes='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
function showMusic(){
 $('analysis').hidden=false;
 $('signal').style.transform='scaleX('+energy+')';
 const write=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
 write('tempo',activeMode==='file'&&!blob?Rooftop.deckBpm+' BPM':motion.bpm?'약 '+motion.bpm+' BPM':'박자 감지 중');
 write('note',key<0?'—':notes[key%12]+(floor(key/12)-1));
 write('gesture',playing?(venue.gesture||Rooftop.phrases[motion.action]):'소리 대기 중')
}
function analyse(now,quiet){
 ana.getFloatFrequencyData(bins);kick.getFloatFrequencyData(spectrum);
 Rooftop.readBands(bins,ac.sampleRate,bands);
 const hz=ac.sampleRate/kick.fftSize,level=db=>bound((db+78)/55,0,1);
 let lo=0,hi=0,mid=0,flux=0;
 for(let i=1;i<spectrum.length&&i*hz<7800;i++){
  const v=level(spectrum[i]),freq=i*hz;
  if(freq<=190)lo=max(lo,v);else if(freq>2200)hi=max(hi,v);else mid=max(mid,v);
  if(i<prevBins.length){
   flux+=max(0,v-prevBins[i])/(i+1);prevBins[i]=v
  }
 }
 const peak=max(lo,mid,hi),jump=.55*max(0,lo-lastLevel)+.24*max(0,peak-lastPeak)+flux*.4;
 let onset=0;
 if(peak>.12&&jump>max(.058,meanJump*2.15)&&now-lastAttack>.185){
  onset=beat=bound(.31+jump*2.2,0,1);lastAttack=now
 }
 meanJump+=(jump-meanJump)*.115;lastLevel=lo;lastPeak=peak;
 bass+=(lo-bass)*.4;high+=(hi-high)*.36;energy+=(peak-energy)*.42;
 playing=energy>.059;
 const tone=playing?Rooftop.detect(bins,ac.sampleRate,ana.fftSize):-1;
 if(tone!==pendingTone){pendingTone=tone;repeats=0}
 if(++repeats>=2||heldTone<0||!playing)heldTone=tone;
 key=heldTone;
 motion=trackBeat(now,onset,energy,bass,key,quiet);
 phase=motion.phase;
 showMusic()
}
function api(){
 if(window.YT?.Player)return Promise.resolve();
 if(!ytApi)ytApi=new Promise((resolve,reject)=>{
  let tag=document.createElement('script'),timer=setTimeout(retry,14000);
  function retry(){clearTimeout(timer);tag.remove();ytApi=null;reject(Error('network'))}
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve()};
  tag.src='https://www.youtube.com/iframe_api';tag.onerror=retry;document.head.append(tag)
 });
 return ytApi
}
let calibrated=false,sharedPulse=null;
function pulseData(period,anchor){
 if(!(period>=.24&&period<=1.65&&Number.isFinite(anchor)&&anchor>=0&&anchor<1e8))return null;
 return {period,anchor}
}
function resetTempo(p=null){
 taps=[];offset=p?.anchor??0;pace=p?.period??.68;calibrated=!!p;
 $('tap').textContent=p?Math.round(60/pace)+' BPM':'박자 맞추기';
 $('tap').classList.toggle('active',calibrated);$('untap').hidden=!p
}
function storeTempo(p){
 if(!previousId)return;
 try{
  const k='rooftop-tempo:'+previousId;
  if(p)localStorage.setItem(k,JSON.stringify(p));else localStorage.removeItem(k)
 }catch{}
}
function getTempo(id){
 if(sharedPulse?.id===id)return sharedPulse.timing;
 try{
  const p=JSON.parse(localStorage.getItem('rooftop-tempo:'+id));
  if(p)return pulseData(p.period,p.anchor)
 }catch{}
 return null
}
function ytHint(){
 if(stream&&input==='tab')return '탭 소리에 맞춰 출연진과 건반이 움직여요.';
 if(stream)return '마이크 켜짐 · 스피커로 들리는 음악에 반응해요.';
 if(calibrated)return '저장된 박자에 맞춰 연주해요. 곡 공유 시 박자도 전달돼요.';
 return canShare?'기본 동작 중 · 실제 음에 맞추려면 탭 소리를 연결해 주세요.':'기본 동작 중 · 박자에 맞춰 네 번 두드리거나 마이크 반응을 켜세요.'
}
function syncYT(){
 if(!player?.getCurrentTime||!player?.getPlayerState)return;
 ytTime=player.getCurrentTime()||0;ytPlaying=player.getPlayerState()===1;
 const id=player.getVideoData?.()?.video_id||selection?.video||'';
 if(id&&previousId!==id){
  previousId=id;resetTempo(getTempo(id));resetAnalysis();
  if(ytPlaying)status(ytHint())
 }
}
function shareURL(song){
 let u=new URL(location.href);u.search='';u.searchParams.set('stage',venue.id);
 const params=new URLSearchParams({song:linkFor(song)});
 if(calibrated&&previousId&&song.video===previousId){
  params.set('pulse',pace.toFixed(6));params.set('at',offset.toFixed(4))
 }
 u.hash=params.toString();return u.href
}
function refreshAddress(){
 if(!selection)return;
 try{history.replaceState(null,'',shareURL(selection))}catch{}
}
async function loadYT(song,start,timing=null){
 if(location.protocol==='file:'){
  const web=document.body.dataset.web;
  if(!web)return status('유튜브 재생은 웹 주소에서 열어 주세요.',true);
  location.href=web+'?stage='+venue.id+new URL(shareURL(song)).hash;
  return
 }
 stopPlayback();const token=serial;activeMode='yt';selection=song;
 if(timing&&song.video){sharedPulse={id:song.video,timing};previousId=song.video;resetTempo(timing)}
 const isKorea=song.playlist===korea.playlist;
 $('korea').hidden=isKorea;$('koreaList').hidden=!isKorea;
 if(song!==korea)$('link').value=linkFor(song);
 $('tube').hidden=$('ytTools').hidden=false;document.body.classList.add('playing');
 $('tube').replaceChildren(Object.assign(document.createElement('div'),{id:'player'}));
 if(start)$('tube').scrollIntoView({block:'nearest'});
 status(isKorea?'YouTube 한국 인기곡 목록을 불러오는 중…':'YouTube에 연결하는 중…');
 try{
  await api();if(token!==serial)return;
  const visible=()=>{
   const box=$('tube').getBoundingClientRect();
   return !document.hidden&&box.top>=0&&box.bottom<=innerHeight
  };
  const vars={playsinline:1,autoplay:0,origin:location.origin,rel:0};
  if(song.playlist){vars.listType='playlist';vars.list=song.playlist}
  player=new YT.Player('player',{width:'100%',height:'100%',...(song.video?{videoId:song.video}:{}),playerVars:vars,events:{
   onReady:e=>{
    if(token!==serial)return;
    status('YouTube에서 재생을 누르면 무대가 움직여요.');
    ytReady=true;
    if(song.playlist){
     $('nextSong').hidden=false;
     skip=Rooftop.skipUnavailable(e.target,status,()=>token===serial&&advance&&visible())
    }
    if(start&&visible()){
     advance=true;
     Rooftop.startPlaylist(e.target,isKorea&&shuffle&&!song.video)
    }else if(isKorea&&shuffle){
     e.target.setShuffle(true)
    }
   },
   onStateChange:e=>{
    if(token!==serial)return;
    syncYT();
    if(e.data===1){advance=true;skip?.reset();status(ytHint())}
    if(e.data===2){skip?.cancel();status('일시 정지 · 다시 재생하면 연주가 이어져요.')}
    if(e.data===0)status('곡이 끝났어요.')
   },
   onAutoplayBlocked:()=>{if(token===serial){advance=false;skip?.cancel();status('영상의 재생 버튼을 눌러 시작하세요.')}},
   onError:e=>{
    if(token!==serial)return;
    ytPlaying=false;
    if(skip?.error(e.data))return;
    if(isKorea)status('이 곡을 여기서 재생할 수 없어요. 다음 곡을 선택하거나 YouTube에서 목록을 열어 주세요.',true);
    else status(e.data===153?'YouTube 연결에 사이트 주소가 필요해요. 공개 페이지를 열어 주세요.':'재생할 수 없는 영상이에요. 공개된 다른 곡이나 목록을 넣어 주세요.',true)
   }
  }});
  refreshAddress()
 }catch{
  if(token!==serial)return;
  fail('YouTube에 연결하지 못했어요. 인터넷이나 콘텐츠 차단 설정을 확인해 주세요.');
  if(isKorea){$('koreaList').hidden=false;$('korea').hidden=true}
 }
}
$('ytForm').onsubmit=e=>{
 e.preventDefault();const song=parseLink($('link').value);
 if(!song)return status('YouTube 영상 또는 공개 재생목록의 링크를 넣어 주세요.',true);
 $('link').blur();loadYT(song,true)
};
$('closeYT').onclick=stopPlayback;
$('share').onclick=async()=>{
 if(!selection)return;
 let song={...selection};
 if(song.playlist&&player?.getVideoData?.()?.video_id)song.video=player.getVideoData().video_id;
 const url=shareURL(song);
 try{await navigator.clipboard.writeText(url);status('곡이 담긴 ' +venue.name+' 무대 링크를 복사했어요.')}
 catch{window.prompt('이 주소를 복사해 공유하세요.',url)}
};
$('tap').onclick=()=>{
 syncYT();
 if(!ytPlaying)return status('먼저 음악을 재생해 주세요.');
 if(input)disconnectInput();
 if(taps.length&&(ytTime-taps.at(-1)>1.65||ytTime<=taps.at(-1)))taps=[];
 if(taps.length&&ytTime-taps.at(-1)<.24)return;
 taps.push(ytTime);if(taps.length>10)taps.shift();
 if(taps.length<4){
  $('tap').textContent=taps.length+' / 4';status('음악에 맞춰 같은 간격으로 계속 눌러 주세요.');return
 }
 // Fit all taps in media time. Seeking and playback speed changes keep the same beat grid.
 const m=(taps.length-1)/2,mean=taps.reduce((a,b)=>a+b,0)/taps.length;
 let s=0,v=0;
 taps.forEach((y,x)=>{s+=(x-m)*(y-mean);v+=(x-m)**2});
 const period=s/v,anchor=Math.max(0,mean-period*m);
 const p=pulseData(period,anchor);
 if(!p)return;
 pace=period;offset=anchor;calibrated=true;sharedPulse=null;
 storeTempo(p);refreshAddress();
 $('tap').textContent=Math.round(60/pace)+' BPM';$('tap').classList.add('active');$('untap').hidden=false;
 status(ytHint())
};
$('untap').onclick=()=>{storeTempo(null);sharedPulse=null;resetTempo();refreshAddress();status(ytHint())};
let place,spread=false;
const region=$('region');
region.onchange=()=>{
 const selected=region.value;
 if(selected!=='here'){
  if(selected==='seoul')place=undefined;
  else{
   const [lat,lon]=selected.split(',').map(Number);
   place={lat,lon}
  }
  return
 }
 const fallback=()=>{
  if(region.value!=='here')return;
  region.value='seoul';place=undefined;
  status('위치를 확인할 수 없어 서울 기준으로 달을 표시해요.',true)
 };
 if(!navigator.geolocation)return fallback();
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(region.value!=='here')return;
  const round=n=>Math.round(n*10)/10;
  place={lat:round(coords.latitude),lon:round(coords.longitude)}
 },fallback,{maximumAge:600000,timeout:8000})
};
$('spread').onclick=()=>{
 spread=!spread;
 $('spread').setAttribute('aria-pressed',String(spread));
 $('spread').textContent=spread?'파문 켜짐':'파문 꺼짐'
};
let lights=!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function setLights(on){
 lights=on;
 $('spread').disabled=!on;
 $('lights').setAttribute('aria-pressed',String(on));
 const label=venue?.lightLabel||'조명';
 $('lights').setAttribute('aria-label',venue?.lightLabel?'음악에 맞춰 나팔꽃 피우기':'음악에 맞춰 조명 반짝이기');
 $('lights').textContent='✧ '+label+(on?' 켜짐':' 꺼짐')
}
setLights(lights);
$('lights').onclick=()=>setLights(!lights);
function rotate(on){
 orbit=on;$('orbit').setAttribute('aria-pressed',String(on));
 if(on){stage.navigation?.reset();manual()}
}
function manual(){
 camera.selectedIndex=camera.length-1
}
$('orbit').onclick=()=>rotate(!orbit);
const pointers=new Map();
function span(){let [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
const typing=el=>el.isContentEditable||el.closest?.('input,textarea,select,audio,iframe,[role=textbox]');
window.addEventListener('keydown',e=>{
 const nav=stage.navigation;
 if(!nav||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||typing(e.target))return;
 if(nav.key(e.code,true,e.shiftKey,e.repeat)){
  e.preventDefault();
  if(!e.repeat){rotate(false);manual();canvas.focus({preventScroll:true})}
 }
});
window.addEventListener('keyup',e=>stage.navigation?.key(e.code,false,e.shiftKey));
const stopMoving=()=>stage.navigation?.stop();
window.addEventListener('blur',stopMoving);
document.addEventListener('visibilitychange',stopMoving);
document.addEventListener('focusin',e=>{if(typing(e.target))stopMoving()});
canvas.onpointerdown=e=>{if(stage.navigation)canvas.focus({preventScroll:true});rotate(false);canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})};
canvas.onpointermove=e=>{
 let a=pointers.get(e.pointerId);if(!a)return;
 manual();let old=pointers.size===2?span():0;
 if(stage.navigation){
  const dx=e.clientX-a.x,dy=e.clientY-a.y;
  if(pointers.size===1)stage.navigation.turn(target,dx,dy);
  else if(old>2)stage.navigation.slide(target,-dx*.003,-dy*.003)
 }else if(pointers.size===1){target[0]-=(e.clientX-a.x)*.009;target[1]=bound(target[1]+(e.clientY-a.y)*.005,-.025,1.31)}
 a.x=e.clientX;a.y=e.clientY;if(old>2)target[2]=bound(target[2]*span()/old,.72,stage.navigation?20:8)
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{e.preventDefault();manual();target[2]=bound(target[2]*Math.exp(-e.deltaY*.001),.72,stage.navigation?20:8)},{passive:false});
$('home').onclick=()=>{chooseView(0)};
canvas.ondblclick=$('home').onclick;
canvas.onkeydown=e=>{
 if(e.key==='Home')return $('home').click();
 if(stage.navigation&&e.key.startsWith('Arrow'))return;
 if(e.key==='ArrowLeft')target[0]-=.19;
 else if(e.key==='ArrowRight')target[0]+=.19;
 else if(e.key==='+'||e.key==='=')target[2]=min(stage.navigation?20:8,target[2]+.12);
 else if(e.key==='-')target[2]=max(.72,target[2]-.12);
 else return;
 manual();e.preventDefault()
};
let deadline=0,left=1500e3,mode='집중';
function clock(){
 let now=Date.now();
 if(deadline&&deadline<=now){
  if(mode==='집중'){deadline+=300e3;mode='휴식'}
  if(deadline<=now){deadline=0;left=1500e3;mode='집중'}
 }
 if(deadline)left=deadline-now;
 resting=mode==='휴식';focus=resting?1:bound(1-left/1500e3,0,1);
 const n=Math.ceil(left/1000);
 $('clock').textContent=(deadline?'Ⅱ ':'▷ ')+mode+' '+String(floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 $('clock').classList.toggle('live',!!deadline);
 $('reset').hidden=!deadline&&left===1500e3;
}
$('clock').onclick=()=>{clock();deadline=deadline?0:Date.now()+left;clock()};
$('reset').onclick=()=>{deadline=0;left=1500e3;mode='집중';clock()};
setInterval(clock,500);
let last=-1,analysisNext=0;
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden)return;
 const quiet=!!deadline&&!resting;
 const fps=pointers.size?60:stage.accelerated?(quiet?24:40):20;
 if(last>=0&&now-last<1000/fps-1)return;
 const dt=last<0?0:min(.12,(now-last)/1000);last=now;
 const q=1-exp(-dt*14);
 stage.navigation?.tick(target,dt);
 if(orbit)target[0]+=dt*(quiet?.066:.144);
 for(let i=0;i<view.length;i++)view[i]+=(target[i]-view[i])*q;
 const [yaw,tilt,zoom,x,center,z,portrait]=view;
 beat*=exp(-dt*8.7);
 if(activeMode==='yt'&&now>=ytNext){syncYT();ytNext=now+24}
 const youtube=activeMode==='yt'&&ytPlaying;
 const listen=stream&&(activeMode==='input'||youtube)||activeMode==='file'&&!audio.paused;
 if(listen){
  if(now>=analysisNext){analyse(now*.001,quiet);analysisNext=now+23}
 }else if(youtube){
  const grid=calibrated;
  phase=(ytTime-offset)/pace;
  const i=(floor(phase)%32+32)%32,p=phase-floor(phase);
  // No decoded audio is exposed by a YouTube iframe. Before a tap calibration
  // use gentle time-based movement and a sweep rather than simulated beat detection.
  key=grid?tune[i]>74?tune[i]-12:tune[i]:48+Math.round(13*(1-cos(ytTime*1.45)));
  energy=grid?.5+.24*cos(p*PI):.26+.13*Math.sin(phase*.81);
  beat=grid?exp(-p*5.3):.18+.16*cos(2*PI*p);
  bass=beat*.78;high=beat*.51;playing=true
 }else{if(motion)resetAnalysis();key=-1;energy*=.74;high*=.74;bass*=.74;playing=false}
 time+=dt*(quiet?.55:1);
 const bpm=motion?.bpm||(youtube&&calibrated?60/pace:0);
 const trackActive=activeMode==='input'?null:youtube||activeMode==='file'&&!audio.paused&&!audio.ended;
 const scored=activeMode==='file'&&!blob;
 stage.render({yaw,tilt,zoom,x,center,z,portrait,dt,time,phase,playing,trackActive,quiet,lights,spread,place,beat,bass,energy,high,key,
  live:!scored,songTime:scored?audio.currentTime:time,liveKey:listen?key:-1,
  sourceId:inputEpoch,attack:lastAttack,
  action:motion?.action,bpm,bands:listen?bands:null})
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&activeMode==='yt'){skip?.cancel();advance=false;player?.pauseVideo?.()}
 if(document.hidden&&input)disconnectInput()
});
window.addEventListener('pagehide',()=>{if(input)disconnectInput()});
requestAnimationFrame(frame);
const args=new URLSearchParams(location.hash.slice(1));
const incoming=parseLink(args.get('song')||'');
if(incoming)loadYT(incoming,false,pulseData(Number(args.get('pulse')),Number(args.get('at'))));
