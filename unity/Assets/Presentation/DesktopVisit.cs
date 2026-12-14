#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.IO;
using System.Collections;
using Gallery.Logic;
using Gallery.Model;
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit : MonoBehaviour
    {
        Camera eye;
        Action<VisitorPose> look;
        HallView view;
        Exhibition hall;
        FloorMirror reflection;
        VisitorPose pose;
        int current=-1;
        Work Selected => hall.works[current];
        string dir;
        float fov=56;
        Vector2 velocity;
        Vector3 down,previous;
        bool dragging,menu,hidden,stats,checking;
        float fps;
        int frames;
        float startTime;
        float UiScale => Mathf.Min(Screen.width/1440f,Screen.height/850f);
        readonly Narration narration=new Narration();
        AudioSource voice;
        float remaining;

        public void Begin(Camera camera,Action<string> install,Action<VisitorPose> setPose,Func<HallView> installed)
        {
            eye=camera;
            look=setPose;
            dir=Path.GetFullPath(Path.Combine(Application.dataPath,"..","Exhibition"));
            string json=File.ReadAllText(Path.Combine(dir,"plan.json"));
            hall=JsonUtility.FromJson<Exhibition>(json);
            install(json);
            view=installed();
            string cache=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "RiverGallery","Chagall");
            for(int i=0;i<hall.works.Length;i++)
            {
                var w=hall.works[i];
                Paint("Art"+i,Path.Combine(w.original?cache:dir,w.image));
                if(w.imageRect!=null && w.imageRect.Length==4)
                    view.PrintArea(i,w,w.imageRect);
                Paint("Label"+i,Path.Combine(dir,"Label"+i+".png"));
            }
            Paint("Entrance",Path.Combine(dir,"Entrance.png"));
            foreach(var bay in hall.bays) Paint("Name"+bay.number,Path.Combine(dir,"Name"+bay.number+".png"));
            eye.gameObject.AddComponent<AudioListener>();
            voice=gameObject.AddComponent<AudioSource>();
            voice.spatialBlend=0;
            eye.allowHDR=false;
            eye.allowMSAA=true;
            QualitySettings.antiAliasing=4;
            QualitySettings.vSyncCount=0;
            Application.targetFrameRate=120;
            reflection=eye.gameObject.AddComponent<FloorMirror>();
            Home();
            startTime=Time.realtimeSinceStartup;
            Debug.Log("River Gallery x64: "+SystemInfo.graphicsDeviceName+" / "+hall.works.Length+" works");
            if(Array.IndexOf(Environment.GetCommandLineArgs(),"-galleryCheck")>=0) StartCoroutine(Check());
        }

        void Paint(string key,string path)
        {
            var tex=new Texture2D(2,2,TextureFormat.RGBA32,true);
            if(!tex.LoadImage(File.ReadAllBytes(path),true)) throw new InvalidDataException(path);
            view.Paint(key,tex,false);
        }

        void Home()
        {
            Leave();
            pose=new VisitorPose{x=-1.85f,y=hall.eyeHeight,z=hall.depth/2-.93f,yaw=-.085f,pitch=.024f,fov=60};
            fov=60;
            look(pose);
        }
        void Leave()
        {
            voice.Stop();
            narration.Stop();
            current=-1;
            menu=false;
            velocity=Vector2.zero;
        }

        void Focus(int index)
        {
            Leave();
            current=(index+hall.works.Length)%hall.works.Length;
            var w=Selected;
            float half=Mathf.Tan(28*Mathf.Deg2Rad);
            float d=Mathf.Max(1.4f,w.outerH/(1.27f*half),(w.outerW*.5f+.58f)/(.91f*half*eye.aspect));
            d=Mathf.Min(4.65f,d);
            while (d>.75f && !Installation.Walkable(hall,w.x,w.z+w.facing*d)) d-=.1f;
            pose.x=w.x;
            pose.z=w.z+w.facing*d;
            pose.yaw=w.facing==1?0:Mathf.PI;
            pose.pitch=Mathf.Atan2(w.center-hall.eyeHeight,d)-.042f;
            pose.fov=fov=56;
            look(pose);
        }

        bool OnControls(Vector3 cursor)
        {
            if(hidden) return false;
            return menu || cursor.y>Screen.height-92*UiScale ||
                cursor.y<(current>=0 ? 184:84)*UiScale;
        }

        void Update()
        {
            if(checking) return;
            frames++;
            float elapsed=Time.realtimeSinceStartup-startTime;
            if(elapsed>.75f) { fps=frames/elapsed; frames=0; startTime=Time.realtimeSinceStartup; }
            if(Input.GetKeyDown(KeyCode.F1)) hidden=!hidden;
            if(Input.GetKeyDown(KeyCode.F2)) SetQuality();
            if(Input.GetKeyDown(KeyCode.F3)) stats=!stats;
            if(Input.GetKeyDown(KeyCode.Tab)) { hidden=false; menu=!menu; }
            if(Input.GetKeyDown(KeyCode.Escape))
            {
                if(menu) menu=false;
                else if(current>=0) { Leave(); fov=56; }
                else { hidden=false; menu=true; }
            }
            if(Input.GetKeyDown(KeyCode.Home)) Home();
            if(Input.GetKeyDown(KeyCode.RightArrow)) Focus(current+1);
            if(Input.GetKeyDown(KeyCode.LeftArrow)) Focus(current<0?-1:current-1);
            if(current>=0 && Input.GetKeyDown(KeyCode.Space)) Toggle();
            if(narration.Playing)
            {
                remaining-=Time.unscaledDeltaTime;
                if(remaining<=0 && !voice.isPlaying && narration.Advance()) Speak();
            }
            if(menu) { dragging=false; return; }
            float dt=Mathf.Min(.06f,Time.deltaTime);
            var cursor=Input.mousePosition;
            if(Input.GetMouseButtonDown(0)||Input.GetMouseButtonDown(1))
            {
                dragging=!OnControls(cursor);
                down=previous=cursor;
            }
            if(dragging)
            {
                var delta=cursor-previous;
                previous=cursor;
                float sensitivity=pose.fov/Screen.height*Mathf.Deg2Rad*1.15f;
                pose.yaw-=delta.x*sensitivity;
                pose.pitch=Mathf.Clamp(pose.pitch+delta.y*sensitivity,-1.2f,1.2f);
                if(Input.GetMouseButtonUp(0) && (cursor-down).sqrMagnitude<25 &&
                    Physics.Raycast(eye.ScreenPointToRay(cursor),out var hit,eye.farClipPlane) &&
                    view.Target(hit.collider,out int idx) && idx>=0) Focus(idx);
                dragging=Input.GetMouseButton(0)||Input.GetMouseButton(1);
            }
            int Key(KeyCode k) => Input.GetKey(k)?1:0;
            var move=new Vector2(Key(KeyCode.D)-Key(KeyCode.A),Key(KeyCode.W)-Key(KeyCode.S)).normalized;
            if(move.sqrMagnitude>0 && current>=0) { Leave(); fov=56; }
            velocity=Vector2.MoveTowards(velocity,move*(Key(KeyCode.LeftShift)>0?4.5f:2.55f),dt*14);
            float s=Mathf.Sin(pose.yaw),c=Mathf.Cos(pose.yaw);
            float x=pose.x+(velocity.x*c-velocity.y*s)*dt;
            float z=pose.z-(velocity.x*s+velocity.y*c)*dt;
            if(Installation.Walkable(hall,x,pose.z)) pose.x=x;
            if(Installation.Walkable(hall,pose.x,z)) pose.z=z;
            fov=Mathf.Clamp(fov-Input.mouseScrollDelta.y*4,12,76);
            pose.fov=Mathf.MoveTowards(pose.fov,fov,dt*124);
            look(pose);
        }

        void SetQuality()
        {
            reflection.enabledMirror=!reflection.enabledMirror;
            QualitySettings.antiAliasing=reflection.enabledMirror?4:2;
        }

        void Play(string track) { narration.Start(Selected,track); Speak(); }
        void Toggle()
        {
            if(narration.Lines==null) { Play("guide"); return; }
            if(!narration.Playing && remaining<=0) { Play(narration.Track); return; }
            narration.Pause();
            if(narration.Playing) voice.UnPause(); else voice.Pause();
        }
        void Speak()
        {
            voice.Stop();
            if(voice.clip) Destroy(voice.clip);
            voice.clip=null;
            string path=Path.Combine(dir,Selected.id+"-"+narration.Track+"-"+narration.Index+".pcm");
            remaining=Mathf.Max(3,narration.Caption.Length*.105f);
            if(!File.Exists(path)) return;
            byte[] data=File.ReadAllBytes(path);
            if(data.Length<2) return;
            var samples=new float[data.Length/2];
            for(int j=0;j<samples.Length;j++) samples[j]=BitConverter.ToInt16(data,2*j)/32768f;
            var clip=AudioClip.Create("Docent",samples.Length,1,22050,false);
            clip.SetData(samples,0);
            voice.clip=clip;
            voice.Play();
            remaining=clip.length+.35f;
        }

        void Capture(string name)
        {
            var frame=ScreenCapture.CaptureScreenshotAsTexture();
            File.WriteAllBytes(Path.Combine(dir,"../"+name+".png"),frame.EncodeToPNG());
            Destroy(frame);
        }

        IEnumerator Check()
        {
            checking=true;
            try
            {
                yield return new WaitForSecondsRealtime(.8f);
                yield return new WaitForEndOfFrame();
                Capture("Entrance");
                float begin=Time.realtimeSinceStartup;
                int count=0;
                while(Time.realtimeSinceStartup-begin<3)
                {
                    float t=(Time.realtimeSinceStartup-begin)/3;
                    pose.z=hall.depth/2-.93f-t*3.3f;
                    pose.yaw=-.085f+.56f*(1-Mathf.Cos(t*Mathf.PI))*.5f;
                    look(pose);
                    count++;
                    yield return null;
                }
                Debug.Log("Gallery walking sample "+Screen.width+"x"+Screen.height+" "+(count/(Time.realtimeSinceStartup-begin)).ToString("F1")+" FPS, MSAA "+QualitySettings.antiAliasing);
                for(int i=0;i<hall.works.Length;i++)
                {
                    Focus(i);
                    var w=Selected;
                    Vector3 direction=new Vector3(w.x,w.center,-w.z)-eye.transform.position;
                    if(!Installation.Walkable(hall,pose.x,pose.z) ||
                       !Physics.Raycast(eye.transform.position,direction,out var hit,6) ||
                       !view.Target(hit.collider,out int picked) || picked!=i)
                        Debug.LogError("Selection check failed: "+w.id);
                    narration.Start(w,"story");
                    narration.Pause();
                    yield return new WaitForEndOfFrame();
                    Capture("Work"+(i+1));
                }
                Debug.Log("Gallery artwork checks finished: "+hall.works.Length);
            }
            finally
            {
                Home();
                checking=false;
                startTime=Time.realtimeSinceStartup;
            }
        }
    }
}
#endif
