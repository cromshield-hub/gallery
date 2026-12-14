#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.IO;
using System.Collections.Generic;
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        [Serializable] sealed class Shape { public string id; public int[] bounds; }
        [Serializable] sealed class Switch { public string id,label,parent; public bool enabled; }
        [Serializable] sealed class Run { public float start,step,endX,jump; public int count; }
        [Serializable] sealed class LivingPlan { public Shape[] shapes; public Switch[] effects; public Run[] runs; }
        [Serializable] sealed class Curve { public string id; public int period; public float[] keys; }
        [Serializable] sealed class Motion { public Curve[] tracks; }
        readonly Dictionary<string,Texture2D> tiles=new Dictionary<string,Texture2D>();
        readonly Dictionary<string,Rect> bounds=new Dictionary<string,Rect>();
        readonly Dictionary<string,Curve> curves=new Dictionary<string,Curve>();
        readonly Dictionary<string,bool> enabledParts=new Dictionary<string,bool>();
        readonly Dictionary<string,AudioSource> sounds=new Dictionary<string,AudioSource>();
        LivingPlan plan;
        bool living,still,held,editing,quiet,loaded;
        double epoch,offset;
        string Studio => Path.Combine(dir,"Living");
        bool HasWaltz => current>=0 && Selected.id=="violin" && Selected.original && Selected.imageRect?.Length==4 && File.Exists(Path.Combine(Studio,"motion.json"));
        bool On(string key) => enabledParts.TryGetValue(key,out var yes) && yes;
        void LoadWaltz()
        {
            plan=JsonUtility.FromJson<LivingPlan>(File.ReadAllText(Path.Combine(Studio,"violin.json")));
            foreach(var s in plan.shapes){
                var b=s.bounds;
                bounds[s.id]=new Rect(b[0],b[1],b[2],b[3]);
            }
            foreach(var e in plan.effects) enabledParts[e.id]=PlayerPrefs.GetInt("Waltz."+e.id,e.enabled?1:0)==1;
            foreach(var line in JsonUtility.FromJson<Motion>(File.ReadAllText(Path.Combine(Studio,"motion.json"))).tracks)
                curves[line.id]=line;
            foreach(string file in Directory.GetFiles(Path.Combine(Studio,"layers"),"*.png")){
                var tex=new Texture2D(2,2,TextureFormat.RGBA32,false){wrapMode=TextureWrapMode.Clamp};
                if(!tex.LoadImage(File.ReadAllBytes(file),true))throw new InvalidDataException(file);
                tiles[Path.GetFileNameWithoutExtension(file)]=tex;
            }
            foreach(string key in new[]{"violin","bell","dog","wind"}){
                byte[] wav=File.ReadAllBytes(Path.Combine(Studio,key+".wav"));
                int hz=BitConverter.ToInt32(wav,24);
                var samples=new float[(wav.Length-44)/2];
                for(int i=0;i<samples.Length;i++)samples[i]=BitConverter.ToInt16(wav,44+i*2)/32768f;
                var src=gameObject.AddComponent<AudioSource>();
                src.playOnAwake=false;
                src.loop=true;
                src.volume=key=="violin"? .8f:key=="dog"? .46f:.58f;
                src.clip=AudioClip.Create(key,samples.Length,1,hz,false);
                src.clip.SetData(samples,0);
                sounds[key]=src;
            }
            loaded=true;
        }
        double WaltzTime => held||still?offset:Math.Max(0,AudioSettings.dspTime-epoch);
        void SyncMusic(){
            foreach(var pair in sounds) pair.Value.mute=quiet || pair.Key=="dog"&&!On("dog");
        }
        void Transport(bool pause,bool original){
            offset=WaltzTime;
            held=pause;still=original;
            double at=AudioSettings.dspTime+.08;
            epoch=at-offset;
            foreach(var source in sounds.Values){
                source.Stop();
                if(!held&&!still){
                    source.timeSamples=(int)((offset*source.clip.frequency)%source.clip.samples);
                    source.PlayScheduled(at);
                }
            }
        }
        void OpenWaltz(){
            try{
                if(!loaded)LoadWaltz();
                if(narration.Playing)Toggle();
                living=true; editing=dragging=walking=false;
                held=true;offset=0;
                SyncMusic();
                Transport(false,false);
            }catch(Exception ex){Debug.LogException(ex);CloseWaltz();toast="연주 자료를 확인해 주세요";toastUntil=Time.unscaledTime+3;}
        }
        void CloseWaltz(){
            living=dragging=false;
            foreach(var sound in sounds.Values)sound.Stop();
            PlayerPrefs.Save();
        }
        static Matrix4x4 Shift(float x,float y) => Matrix4x4.Translate(new Vector3(x,y,0));
        static Matrix4x4 Rotation(float degrees) => Matrix4x4.Rotate(Quaternion.Euler(0,0,degrees));
        Matrix4x4 PoseAt(string id,float t){
            var line=curves[id];
            var k=line.keys;
            float phase=t%line.period*24;
            int i=3*(int)phase%k.Length,j=(i+3)%k.Length;
            float f=phase-(int)phase;
            return Shift(Mathf.Lerp(k[i],k[j],f),Mathf.Lerp(k[i+1],k[j+1],f))*Rotation(Mathf.LerpAngle(k[i+2],k[j+2],f));
        }
        void Layer(string id,Matrix4x4 pose){
            var m=GUI.matrix;GUI.matrix=m*pose;GUI.DrawTexture(bounds[id],tiles[id]);GUI.matrix=m;
        }
        void PivotLayer(string id,float x,float y,float angle,float dx=0,float dy=0) =>
            Layer(id,Shift(x+dx,y+dy)*Rotation(angle)*Shift(-x,-y));
        void Strip(string key,int count,float u,Rect r,bool flip=false){
            float width=1f/count;
            int i=Mathf.Clamp((int)(count*u),0,count-1);
            GUI.DrawTextureWithTexCoords(r,tiles[key],new Rect((i+(flip?1:0))*width,0,flip?-width:width,1));
        }
        void Glow(float x,float y,float size,float alpha){
            GUI.color=new Color(1,1,1,Mathf.Clamp01(alpha));
            GUI.DrawTexture(new Rect(x-size,y-size,size*2,size*2),tiles["light"]);
            GUI.color=Color.white;
        }
        static float Wave(float t,float period) => Mathf.Sin(2*Mathf.PI*t/period);
        static float Pulse(float x,float w)=>Mathf.Exp(-x*x/(w*w));
        void Dog(float t){
            float time=t%35,x=561,phase=time/3,dy=0,last=0;
            bool flip=false,running=false;
            foreach(var r in plan.runs){
                float n=(time-r.start)/r.step;
                if(n<0)break;
                flip=r.endX<x;
                if(n<r.count){
                    x=Mathf.Lerp(x,r.endX,n/r.count);
                    running=true;phase=n%1;dy=r.jump*Mathf.Pow(Mathf.Sin(Mathf.PI*phase),2);
                    break;
                }
                last=r.start+r.count*r.step;x=r.endX;
            }
            if(!running)phase=(time-last)%3/3;
            float y=792+(x-410)*.055f;
            Strip(running?"trot":"sniff",16,phase,new Rect(x-35,y-54,70,58),flip);
            if(running && On("powder") && phase<.35f)
                for(int i=0;i<7;i++)Fill(new Rect(x+(flip?1:-1)*(6+i*9*phase),y-dy-i*phase*3,2,2),paper);
            if(!On("prints"))return;
            float from=561;
            foreach(var r in plan.runs){
                for(int i=1;i<=r.count;i++){
                    float age=(time+35-r.start-i*r.step)%35;
                    if(age>7)continue;
                    float px=Mathf.Lerp(from,r.endX,(float)i/r.count);
                    Fill(new Rect(px,792+(px-410)*.055f,5,2),new Color(.26f,.17f,.21f,.36f*(1-age/7)),1);
                }
                from=r.endX;
            }
        }
        void Village(float t){
            Matrix4x4 plain=Matrix4x4.identity;
            float air=Wave(t,16);
            PivotLayer("angel",295,69,On("angel")?3*Wave(t,15):0,0,On("angel")?4*Wave(t,7.5f):0);
            PivotLayer("cabin",151,185,On("houses")? .83f*Pulse((t+1)%12-.52f,.32f):0);
            PivotLayer("lodge",135,539,On("houses")?-.68f*Pulse(t%18-5.52f,.32f):0);
            float ring=Pulse(t%45-6.25f,.48f)+Pulse(t%45-8.75f,.48f)+Pulse(t%45-33.25f,.48f);
            PivotLayer("tower",581,520,On("tower")?ring*Wave(t,1)*.55f:0);
            if(On("glow"))Glow(582,275,25,ring);
            if(On("visitor") && t%48>=1 && t%48<20)Strip("visitor",24,(t%48-1)/19,new Rect(136,452,54,62));
            if(On("windows")){
                Glow(459,165,23,.5f+.5f*Wave(t,30));
                Glow(582,429,25,.5f+.5f*Wave(t+13,30));
                Glow(64,661,23,.5f+.5f*Wave(t+21,30));
            }
            PivotLayer("plume",216,694,On("smoke")?-7*air:0);
            if(On("smoke"))for(int j=0;j<2;j++)for(int i=0;i<30;i++){
                float u=(t/(j==0?7:10)+i/30f)%1,r=4+u*13;
                float x=(j==0?155:216)-u*(51+17*air)+3*Mathf.Sin(17*u+t*Mathf.PI);
                float y=(j==0?67:694)-u*(j==0?28:68);
                GUI.color=new Color(.92f,.93f,1,.11f*(1-u));
                GUI.DrawTexture(new Rect(x-r,y-r,r*2,r*2),tiles["light"]);
            }
            GUI.color=Color.white;
            foreach(string id in childLayers)Layer(id,On("children")?PoseAt(id,t):plain);
            Matrix4x4 torso=On("sway")?PoseAt("actor",t):plain;
            Layer("actor",torso);Layer("face",On("sway")?PoseAt("face",t):plain);
            foreach(string id in armLayers)Layer(id,On("bow")?torso*PoseAt(id,t):torso);
            PivotLayer("tree",621,789,On("tree")?2*air+.6f*Wave(t,16f/3):0);
            float flee=On("bird")&&On("dog")?Mathf.Clamp01(Mathf.Min(t%35-12,23-t%35)):0;
            PivotLayer("bird",578,753,On("bird")?6*Wave(t,7):0,17*flee,-27*flee-(On("bird")?6*Pulse(t%14-4,.3f):0));
            if(On("dog"))Dog(t);
            if(On("gold"))for(int i=0;i<16;i++){
                float u=((t+12)%30-i*.16f)/3.2f;
                if(u>0&&u<1)Glow(263-u*(18+23*Mathf.Sin(i*11)),73+53*u,5,Mathf.Sin(Mathf.PI*u));
            }
            if(On("eaves"))for(int i=0;i<24;i++){
                float u=((t+.3f)%24-.4f*(1+Mathf.Sin(i*2)))/1.6f;
                if(u>0&&u<1)Fill(new Rect(171+26*Mathf.Sin(i*7)-u*12,136+48*u*u,2,2),paper);
            }
            if(On("snow"))for(int i=0;i<170;i++){
                float f=(i*.618034f+t/(i%3==0?18:i%3==1?20:24))%1,r=1+i%3;
                float x=(i*197.134f+77+13*Mathf.Sin(i+6.28f*f)+24*air)%705+9;
                Fill(new Rect(x,f*812+25,r,r),new Color(1,.98f,.89f,.38f),r*.5f);
            }
        }
        static readonly string[] childLayers={"legs","child0","child1","child2"};
        static readonly string[] armLayers={"sleeve","forearm","bow"};
        void LivingRoom(){
            Color night=new Color(.045f,.052f,.073f);
            Fill(new Rect(0,0,Width,Height),night);
            float panel=350,scale=Mathf.Min((Width-panel-48)/662,(Height-36)/790);
            float x=(Width-panel-662*scale)*.5f,y=(Height-790*scale)*.5f;
            if(Event.current.type==EventType.Repaint){
                var m=GUI.matrix;
                GUI.matrix=m*Shift(x,y)*Matrix4x4.Scale(new Vector3(scale,scale,1))*Shift(-32,-37);
                GUI.DrawTexture(new Rect(0,0,720,879),still?prints[current].mainTexture:tiles["back"]);
                if(!still)Village((float)(WaltzTime%5040));
                GUI.matrix=m;
                Fill(new Rect(0,0,x,Height),night);Fill(new Rect(x+662*scale,0,Width,Height),night);
                Fill(new Rect(0,0,Width,y),night);Fill(new Rect(0,Height-y,Width,y),night);
            }
            x=Width-panel+6;y=(Height-800)/2;
            if(Control(new Rect(x,y,150,44),"‹   전시실",true)){CloseWaltz();return;}
            Text(new Rect(x,y+65,320,49),"바이올린 연주자",31,paper,TextAnchor.MiddleLeft,true);
            Text(new Rect(x,y+118,310,32),"눈 위의 왈츠   ·   개인 감상용 창작 연출",15,gold);
            if(Control(new Rect(x,y+176,144,44),held||still?"이어 보기":"일시정지",true))Transport(!held&&!still,false);
            if(Control(new Rect(x+154,y+176,144,44),still?"움직임 보기":"원작 보기",true))Transport(held,!still);
            if(Control(new Rect(x,y+232,144,44),quiet?"소리 켜기":"소리 끄기",true)){quiet=!quiet;SyncMusic();}
            if(Control(new Rect(x+154,y+232,144,44),editing?"편집 닫기":"장면 편집",true))editing=!editing;
            if(!editing)return;
            int i=0;
            foreach(var e in plan.effects){
                Rect r=new Rect(x+154*(i%2),y+305+48*(i/2),144,39);
                bool available=string.IsNullOrEmpty(e.parent)||On(e.parent);
                bool yes=available&&On(e.id);
                Text(r,(yes?"●   ":"○   ")+e.label,15,yes?gold:dim);
                if(available&&Tap(r)){
                    enabledParts[e.id]=!yes;
                    PlayerPrefs.SetInt("Waltz."+e.id,yes?0:1);SyncMusic();
                }
                i++;
            }
            if(Control(new Rect(x,y+748,298,44),"기본 연출로 복원",true)){
                foreach(var e in plan.effects){enabledParts[e.id]=e.enabled;PlayerPrefs.DeleteKey("Waltz."+e.id);}
                SyncMusic();
            }
        }
    }
}
#endif
