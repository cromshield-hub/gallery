#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;
using Gallery.Logic;
using Gallery.Model.Animation;
using Gallery.ViewModels;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        PaintingPlayback playback;
        Texture2D detailPlate,halo;
        Material deformation;
        Texture2D ground,rhythmField,rhythmMotion;
        static Texture2D RhythmTexture(string path,int width,int height){
            var bytes=File.ReadAllBytes(path);
            if(bytes.Length!=width*height*4)throw new InvalidDataException(path);
            var tex=new Texture2D(width,height,TextureFormat.RGBA32,false,true){
                wrapMode=TextureWrapMode.Clamp,filterMode=FilterMode.Point
            };
            tex.LoadRawTextureData(bytes);
            tex.Apply(false,true);
            return tex;
        }
        Texture2D[] sheets;
        static Texture2D SkateTexture(string file){
            var sheet=new Texture2D(2,2,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
            if(sheet.LoadImage(File.ReadAllBytes(file),true))return sheet;
            UnityEngine.Object.Destroy(sheet);
            throw new InvalidDataException(file);
        }
        void SkateTileAt(int index,float x,float y,float scale,float direction,float opacity){
            var tile=playback.Plan.glide.tiles[index];
            var sheet=sheets[tile.page];
            var dest=new Rect(x+(direction>0?tile.x:-tile.x-tile.w)*scale,y+tile.y*scale,tile.w*scale,tile.h*scale);
            var uv=new Rect((float)(tile.u+(direction>0?0:tile.w))/sheet.width,1f-(float)(tile.v+tile.h)/sheet.height,
                direction*tile.w/sheet.width,(float)tile.h/sheet.height);
            var old=GUI.color;
            GUI.color=new Color(1,1,1,opacity);
            GUI.DrawTextureWithTexCoords(dest,sheet,uv,true);
            GUI.color=old;
        }
        readonly Dictionary<string,FrameTrack> motion=new Dictionary<string,FrameTrack>();
        readonly Dictionary<string,AudioClip> clips=new Dictionary<string,AudioClip>();
        readonly Vector4[] regions=new Vector4[32],shifts=new Vector4[32];
        readonly string[] channelNames={"음악","환경음","동작 소리","도슨트"};
        AudioSource music,ambient,actions;
        int regionCount;
        bool displace;
        bool HasMotion=>current>=0 && (Selected.animated || HasWaltz);
        void OpenPainting(){
            if(HasWaltz){OpenWaltz();return;}
            try{
                string folder=Path.Combine(dir,Selected.id);
                var spec=JsonUtility.FromJson<MovingWork>(File.ReadAllText(Path.Combine(folder,"scene.json")));
                playback=new PaintingPlayback(spec,AudioSettings.dspTime);
                detailPlate=new Texture2D(2,2,TextureFormat.RGBA32,true){wrapMode=TextureWrapMode.Clamp};
                if(!detailPlate.LoadImage(File.ReadAllBytes(Path.Combine(folder,"detail.jpg")),true))throw new InvalidDataException();
                if(spec.glide!=null && spec.glide.pages>0){
                    if(spec.glide.participants>0){
                        rhythmField=RhythmTexture(Path.Combine(folder,"rhythm.map"),spec.width*2,spec.height*2);
                        rhythmMotion=RhythmTexture(Path.Combine(folder,"rhythm.motion"),spec.glide.participants,spec.glide.fps*spec.glide.seconds);
                    }
                    ground=SkateTexture(Path.Combine(folder,"ground.png"));
                    sheets=new Texture2D[spec.glide.pages];
                    for(int i=0;i<sheets.Length;i++)
                        sheets[i]=SkateTexture(Path.Combine(folder,"glide-"+i+".png"));
                }
                foreach(var effect in spec.effects){
                    var path=Path.Combine(folder,effect.id+".gz");
                    if(File.Exists(path))motion[effect.id]=MotionFiles.Track(path);
                }
                if(!music){
                    music=gameObject.AddComponent<AudioSource>();
                    music.loop=true;
                    ambient=gameObject.AddComponent<AudioSource>();
                    actions=gameObject.AddComponent<AudioSource>();
                    deformation=new Material(Resources.Load<Shader>("Painting"));
                    halo=new Texture2D(64,64,TextureFormat.RGBA32,false);
                    for(int y=0;y<64;y++)for(int x=0;x<64;x++)
                        halo.SetPixel(x,y,new Color(1,1,1,Mathf.Clamp01(1-new Vector2(x-31.5f,y-31.5f).magnitude/32)));
                    halo.Apply(false,true);
                }
                dragging=walking=false;
                StartCoroutine(LoadSound(folder,"score",playback));
                foreach(var sound in spec.sounds)StartCoroutine(LoadSound(folder,sound.id,playback));
            }catch(Exception ex){
                Debug.LogException(ex);
                ClosePainting();
                toast="연출 자료를 확인하세요";toastUntil=Time.unscaledTime+3;
            }
        }
        IEnumerator LoadSound(string folder,string id,PaintingPlayback owner){
            string url=new Uri(Path.Combine(folder,id+".ogg")).AbsoluteUri;
            using(var request=UnityWebRequestMultimedia.GetAudioClip(url,AudioType.OGGVORBIS)){
                yield return request.SendWebRequest();
                if(request.result!=UnityWebRequest.Result.Success){Debug.LogWarning(request.error);yield break;}
                var clip=DownloadHandlerAudioClip.GetContent(request);
                if(playback!=owner){Destroy(clip);yield break;}
                clips.Add(id,clip);
                if(id=="score"){music.clip=clip;SyncPainting();}
            }
        }
        void ClosePainting(){
            var old=playback;
            playback=null;
            motion.Clear();
            if(detailPlate)Destroy(detailPlate);
            if(ground)Destroy(ground);
            if(rhythmField)Destroy(rhythmField);
            if(rhythmMotion)Destroy(rhythmMotion);
            if(sheets!=null)foreach(var sheet in sheets)if(sheet)Destroy(sheet);
            sheets=null;ground=null;
            if(!music)return;
            bool linger=Selected.id=="nativity" && old!=null && old.Running && music.isPlaying;
            if(linger){
                var tail=gameObject.AddComponent<AudioSource>();
                tail.clip=music.clip;
                tail.time=music.time;
                tail.volume=music.volume;
                tail.Play();
                clips.Remove("score");
                StartCoroutine(FadeTail(tail));
            }
            music.Stop();ambient.Stop();actions.Stop();
            music.clip=null;
            foreach(var clip in clips.Values)Destroy(clip);
            clips.Clear();
            voice.volume=1;
        }
        IEnumerator FadeTail(AudioSource tail){
            float level=tail.volume;
            for(float t=0;t<4;t+=Time.unscaledDeltaTime){
                tail.volume=level*Mathf.Exp(-1.3f*t);
                yield return null;
            }
            Destroy(tail.clip);Destroy(tail);
        }
        void SyncPainting(){
            music.Stop();ambient.Stop();actions.Stop();
            if(playback.Running&&music.clip){
                music.timeSamples=(int)((playback.Seconds*music.clip.frequency)%music.clip.samples);
                music.Play();
            }
        }
        void Trigger(Cue cue){
            if(!clips.TryGetValue(cue.id,out var clip))return;
            var sound=Array.Find(playback.Plan.sounds,s=>s.id==cue.id);
            var source=sound.period>0?ambient:actions;
            source.pitch=cue.rate;
            source.PlayOneShot(clip,sound.gain*cue.level);
        }
        static float Breeze(float t){
            float p=t%210;
            return p-(p<70?41:p<140?105:178);
        }
        void UpdatePainting(){
            if(Input.GetKeyDown(KeyCode.Escape)){ClosePainting();return;}
            playback.Advance(AudioSettings.dspTime,Trigger);
            if(Input.GetKeyDown(KeyCode.Space)){
                playback.Held=playback.Running;playback.Original=false;SyncPainting();
            }
            float t=(float)(playback.Seconds%playback.Plan.cycle);
            var v=playback.Volume;
            float level=narration.Playing ? .25119f : 1;
            if(playback.On("wings"))level*=1-.8f*Pulse(t%280-230,1.2f);
            if(playback.On("breeze"))level*=1-Pulse(Breeze(t)-4.5f,.86f);
            music.volume=v[0]*level;ambient.volume=v[1];actions.volume=v[2];voice.volume=v[3];
        }

        void Tint(Rect r,Color color){
            var before=GUI.color;
            GUI.color=color;GUI.DrawTexture(r,halo);GUI.color=before;
        }
        void Command(byte[] data,int offset){
            int kind=data[offset];
            if(displace!=(kind==0))return;
            float Coord(int i)=>BitConverter.ToInt16(data,offset+1+i*2)/16f;
            float x=Coord(0),y=Coord(1),a=Coord(2),b=Coord(3);
            if(displace){
                if(regionCount>=regions.Length)return;
                var spec=playback.Plan;
                regions[regionCount]=new Vector4(x/spec.width,1-y/spec.height,spec.width/a,spec.height/b);
                shifts[regionCount++]=new Vector4(Coord(4)/spec.width,-Coord(5)/spec.height,0,0);
                return;
            }
            Color color=new Color32(data[offset+13],data[offset+14],data[offset+15],data[offset+16]);
            if(kind==1)Fill(new Rect(x-a,y-b,2*a,2*b),color,Mathf.Min(a,b));
            if(kind==2)Tint(new Rect(x-a,y-b,2*a,2*b),color);
            if(kind==4&&sheets!=null)SkateTileAt((int)a,x,y,b/100f,Coord(4),color.a);
            if(kind==3){
                var matrix=GUI.matrix;
                GUI.matrix=matrix*Shift(x,y)*Rotation(Mathf.Atan2(b-y,a-x)*Mathf.Rad2Deg);
                Fill(new Rect(0,-Coord(4)/2,new Vector2(a-x,b-y).magnitude,Coord(4)),color);
                GUI.matrix=matrix;
            }
        }
        void Tracks(int frame,bool warp){
            displace=warp;
            foreach(var pair in motion){
                if(!playback.On(pair.Key))continue;
                if(pair.Key=="chase"&&!playback.On("dog"))continue;
                if(Selected.id=="kanbara"&&!playback.On("walk")&&(pair.Key=="coat"||pair.Key=="prints"))continue;
                pair.Value.Visit(frame,Command);
            }
        }
        void Atmosphere(float t){
            var spec=playback.Plan;
            bool Enabled(string id)=>playback.On(id);
            float gust=Enabled("breeze")?Breeze(t):-10;
            float total=0;
            for(int i=0;i<spec.candles.Length;i++){
                var p=spec.candles[i];
                float delay=t%210<70?(p.x-410)/160:t%210<140?(710-p.x)/160:p.y/256;
                float air=Pulse(gust-delay-.7f,.55f)*(t%210<70?1:-1);
                float power=Enabled("candles")?1+.3f*Wave(t*7+i,4+i%4)-.25f*Mathf.Abs(air):1;
                total+=power;
                float x=p.x+4*air;
                if(Enabled("candles")){
                    Tint(new Rect(x-24,p.y-24,48,48),new Color(1,.72f,.34f,power*.35f));
                    Fill(new Rect(x-1,p.y-6*power,2,8*power),paper,1);
                }
                if(Enabled("needles"))Tint(new Rect(x-48,p.y-37,96,96),new Color(1,.7f,.3f,power*.1f));
                if(Enabled("baubles")&&i%3==0)Tint(new Rect(x+Wave(t+i,12)*5-4,p.y+10,8,8),paper);
            }
            float light=total/Mathf.Max(1,spec.candles.Length);
            if(Enabled("shadows"))Tint(new Rect(541+17*Pulse(gust-1.5f,1),-4,502,502),new Color(0,0,0,.23f*light));
            if(Enabled("ceiling"))Tint(new Rect(155,-370,740,740),new Color(1,.7f,.3f,.1f*light));
            if(Enabled("floor"))Tint(new Rect(350,542,356,356),new Color(1,.7f,.3f,.09f*light));
            if(gust>0)Tint(new Rect(589,283,52,52),new Color(1,1,.8f,Pulse(gust-3.55f,.32f)));
            bool snow=Enabled("flakes");
            float calm=Enabled("calm")?Pulse(t%210-147,4):0;
            if(calm>0)Tint(new Rect(79,-94,422,422),new Color(1,1,1,.3f*calm));
            if(!snow&&!Enabled("dust"))return;
            for(int i=0;i<(snow?315:94);i++){
                float u=Mathf.Repeat(i*.618034f+t/(snow?10:40),1);
                float x=Mathf.Repeat(i*.35931f,1)*spec.width+(Enabled("wind")?42*Wave(t,24):0);
                float y=snow?75+u*306:(1-u)*spec.height;
                float r=snow?1+i%3:1.3f;
                Fill(new Rect(x,y,r,r),new Color(1,1,.85f,(1-calm)*.64f*Mathf.Sin(u*Mathf.PI)),r/2);
            }
        }
        void PaintingPanel(){
            var p=playback;
            var spec=p.Plan;
            float x=Width-344,scale=Mathf.Min((x-48)/spec.width,(Height-106)/spec.height);
            float t=(float)(p.Seconds%spec.cycle);
            int frame=(int)(t*spec.fps);
            Fill(new Rect(0,0,Width,Height),new Color(.05f,.07f,.09f));
            if(Event.current.type==EventType.Repaint){
                var matrix=GUI.matrix;
                GUI.matrix=matrix*Shift((x-scale*spec.width)/2,(Height-60-scale*spec.height)/2)*Matrix4x4.Scale(new Vector3(scale,scale,1));
                var rect=new Rect(0,0,spec.width,spec.height);
                if(p.Original)GUI.DrawTexture(rect,detailPlate);
                else{
                    regionCount=0;Tracks(frame,true);
                    deformation.SetInt("_Count",regionCount);
                    deformation.SetVectorArray("_Region",regions);deformation.SetVectorArray("_Shift",shifts);
                    bool respond=p.On("rhythm")&&rhythmField&&rhythmMotion;
                    deformation.SetInt("_Respond",respond?1:0);
                    if(respond){
                        deformation.SetTexture("_Crowd",rhythmField);
                        deformation.SetTexture("_Movement",rhythmMotion);
                        deformation.SetVector("_Rhythm",new Vector4(1f/spec.width,1f/spec.height,
                            1f/spec.glide.participants,(Mathf.Floor(t*spec.glide.fps)%rhythmMotion.height+.5f)/rhythmMotion.height));
                    }
                    Graphics.DrawTexture(rect,detailPlate,deformation);
                    GUI.BeginGroup(rect);
                    var glide=spec.glide;
                    bool skating=sheets!=null && p.On("couple");
                    if(skating)GUI.DrawTexture(new Rect(glide.x,glide.y,glide.width,glide.height),ground);
                    if(glide?.tracks!=null)foreach(var layer in glide.tracks){
                        if(p.On(layer.effect))
                            GUI.DrawTexture(new Rect(layer.x,layer.y,layer.w,layer.h),sheets[layer.plate]);
                    }
                    Tracks(frame,false);Atmosphere(t);
                    if(skating)SkateTileAt((int)(t*glide.fps)%(glide.seconds*glide.fps),0,0,1f/glide.scale,1,1);
                    if(glide?.tracks!=null)foreach(var layer in glide.tracks){
                        if(!p.On(layer.effect))continue;
                        float time=t,age=t%180-67;
                        if(layer.effect=="dog" && p.On("chase") && age>0 && age<5)
                            time+=.58f*Mathf.Pow(Mathf.Sin(Mathf.PI*age/5),2);
                        SkateTileAt(layer.start+(int)(time*glide.fps)%layer.count,0,0,1f/layer.scale,1,layer.effect=="carriers"?.84f:1);
                    }
                    GUI.EndGroup();
                }
                GUI.matrix=matrix;
            }
            if(Control(new Rect(x,32,150,42),"‹   전시실",true)){ClosePainting();return;}
            Text(new Rect(x,89,320,50),Selected.title,27,paper);
            Text(new Rect(x,140,315,30),spec.score,16,gold);
            if(Control(new Rect(x,187,143,42),p.Running?"일시정지":"이어 보기",true)){
                p.Held=p.Running;p.Original=false;SyncPainting();
            }
            if(Control(new Rect(x+151,187,143,42),p.Original?"움직임 보기":"원작 보기",true)){
                p.Original=!p.Original;SyncPainting();
            }
            if(Control(new Rect(x+156,32,143,42),narration.Playing?"해설 멈춤":"도슨트",true))Toggle();
            if(narration.Playing)Paragraph(44,Height-72,x-88,64,narration.Caption,18,paper);
            for(int i=0;i<4;i++){
                float y=246+i*34;
                Text(new Rect(x,y,90,27),channelNames[i],15,paper);
                p.Volume[i]=GUI.HorizontalSlider(new Rect(x+96,y+6,196,22),p.Volume[i],0,1);
            }
            for(int i=0;i<spec.effects.Length;i++){
                var e=spec.effects[i];
                var r=new Rect(x+150*(i%2),393+42*(i/2),149,40);
                bool enabled=p.On(e.id);
                Text(r,(enabled?"●  ":"○  ")+e.label,15,enabled?gold:dim);
                if(Tap(r))p.Enabled[e.id]=!enabled;
            }
        }
    }
}
#endif
