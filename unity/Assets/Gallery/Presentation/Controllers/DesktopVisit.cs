#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.IO;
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
        bool dragging,menu,hidden,chord;
        Vector2 lookDelta;
        Material[] prints;
        VisitorPose beforeFocus;
        bool compare,walking;
        int hoverWork=-1;
        Vector2 target;
        float lastAspect;
        bool pauseForMenu;
        readonly Narration narration=new Narration();
        AudioSource voice;
        float remaining;

        public void Begin(Camera camera,Action<string> install,Action<VisitorPose> setPose,Func<HallView> installed)
        {
            eye=camera;
            look=setPose;
            var files=new DesktopFiles(Application.dataPath,Environment.GetCommandLineArgs());
            dir=files.Folder;
            string json=files.ReadPlan();
            hall=JsonUtility.FromJson<Exhibition>(json);
            install(json);
            view=installed();
            prints=new Material[hall.works.Length];
            for(int i=0;i<hall.works.Length;i++)
            {
                var w=hall.works[i];
                Paint("Art"+i,files.Picture(w));
                if(w.imageRect!=null && w.imageRect.Length==4)
                    view.PrintArea(i,w,w.imageRect);
                prints[i]=transform.Find("Art"+i).GetComponent<MeshRenderer>().sharedMaterial;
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
            SetSync(PlayerPrefs.GetInt(SyncPreference,1)==1);
            reflection=eye.gameObject.AddComponent<FloorMirror>();
            Home();
            Debug.Log("River Gallery x64: "+SystemInfo.graphicsDeviceName+" / "+hall.works.Length+" works");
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
            intro=Time.unscaledTime+9;
            look(pose);
        }

        void OpenMenu()
        {
            menu=true;
            hidden=compare=dragging=walking=false;
            page=Mathf.Max(0,current)/6;
            pauseForMenu=narration.Playing;
            if(pauseForMenu) Toggle();
        }
        void CloseMenu()
        {
            compare=menu=false;
            if(pauseForMenu && !narration.Playing && current>=0) Toggle();
            pauseForMenu=false;
        }
        void ReturnToHall()
        {
            Leave();
            if(beforeFocus!=null) pose=beforeFocus;
            fov=pose.fov;
            look(pose);
        }
        void Leave()
        {
            voice.Stop();
            narration.Stop();
            current=hoverWork=-1;
            hidden=compare=walking=menu=pauseForMenu=dragging=false;
            velocity=lookDelta=Vector2.zero;
            eye.rect=new Rect(0,0,1,1);
            toastUntil=0;
        }
        void Viewport()
        {
            float part=current>=0 && !hidden ? 1-PanelWidth/Width : 1;
            if(Mathf.Abs(eye.rect.width-part)>.0001f)
                eye.rect=new Rect(0,0,part,1);
            if(current>=0 && Mathf.Abs(lastAspect-eye.aspect)>.001f)
            {
                lastAspect=eye.aspect;
                FrameArt();
            }
        }

        void Focus(int index)
        {
            if(current<0) beforeFocus=pose;
            Leave();
            pose=new VisitorPose{y=hall.eyeHeight};
            current=(index+hall.works.Length)%hall.works.Length;
            mode="guide";
            lastAspect=-1;
            Viewport();
        }
        void FrameArt()
        {
            var w=Selected;
            float half=Mathf.Tan(28*Mathf.Deg2Rad);
            float d=Mathf.Max(1.3f,w.outerH/(1.39f*half),w.outerW/(1.42f*half*eye.aspect));
            d=Mathf.Min(4.65f,d);
            while (d>.75f && !Installation.Walkable(hall,w.x,w.z+w.facing*d)) d-=.1f;
            pose.x=w.x;
            pose.z=w.z+w.facing*d;
            pose.yaw=w.facing==1?0:Mathf.PI;
            pose.pitch=Mathf.Atan2(w.center-hall.eyeHeight,d);
            pose.fov=fov=56;
            look(pose);
        }
        bool OnControls(Vector3 cursor)
        {
            if(hidden) return false;
            float x=cursor.x/UiScale,y=(Screen.height-cursor.y)/UiScale;
            if(current>=0) return x>=Width-PanelWidth || y<86 && (x<195 || x>Width-PanelWidth-370);
            return x>Width-204 && y<94;
        }
        void Update()
        {
            if(narration.Playing)
            {
                remaining-=Time.unscaledDeltaTime;
                if(remaining<=0 && !voice.isPlaying && narration.Advance()) Speak();
            }
            if(playback!=null){UpdatePainting();return;}
            if(living){
                if(Input.GetKeyDown(KeyCode.Escape)) CloseWaltz();
                else if(Input.GetKeyDown(KeyCode.Space)) Transport(!held && !still,false);
                return;
            }
            if(Input.GetKeyDown(KeyCode.F4)) SetSync(!sync,true);
            if(Input.GetKeyDown(KeyCode.Tab)) { if(menu) CloseMenu(); else OpenMenu(); }
            if(Input.GetKeyDown(KeyCode.Escape))
            {
                if(hidden) hidden=false;
                else if(compare) compare=false;
                else if(menu) CloseMenu();
                else if(current>=0) ReturnToHall();
                else OpenMenu();
            }
            if(Input.GetKeyDown(KeyCode.Home)) Home();
            if(menu) { dragging=false; return; }
            if(Input.GetKeyDown(KeyCode.F1)) hidden=!hidden;
            if(Input.GetKeyDown(KeyCode.F2)) SetQuality();
            if(Input.GetKeyDown(KeyCode.RightArrow)) Focus(current+1);
            if(Input.GetKeyDown(KeyCode.LeftArrow)) Focus(current<0?-1:current-1);
            if(current>=0 && Input.GetKeyDown(KeyCode.Space)) Toggle();
            Viewport();
            float dt=Mathf.Min(.06f,Time.deltaTime);
            var cursor=Input.mousePosition;
            bool over=OnControls(cursor);
            hoverWork=-1;
            Vector3 point=default;
            bool floor=false;
            if(!over && Physics.Raycast(eye.ScreenPointToRay(cursor),out var hit,eye.farClipPlane) &&
                view.Target(hit.collider,out int idx))
            {
                hoverWork=idx;
                floor=idx==-1;
                point=hit.point;
            }
            if(Input.GetMouseButtonDown(0)||Input.GetMouseButtonDown(1))
            {
                if(!dragging)chord=false;
                dragging=!over;
                down=previous=cursor;
            }
            bool both=dragging && Input.GetMouseButton(0) && Input.GetMouseButton(1);
            if(dragging)
            {
                chord|=both;
                var delta=cursor-previous;
                previous=cursor;
                float sensitivity=pose.fov/Screen.height*Mathf.Deg2Rad*1.15f;
                lookDelta+=new Vector2(-delta.x,delta.y)*sensitivity;
                if(!chord && Input.GetMouseButtonUp(0) && (cursor-down).sqrMagnitude<25)
                {
                    if(hidden) hidden=false;
                    else if(hoverWork==HallView.RadioTarget)
                    {
                        walking=false;
                        Application.OpenURL("https://cromshield-hub.github.io/gallery/radio/");
                    }
                    else if(hoverWork>=0 && current!=hoverWork) Focus(hoverWork);
                    else if(hoverWork==current && HasMotion) OpenPainting();
                    else if(current>=0) { hidden=true; toast="클릭하거나 Esc로 해설 열기"; toastUntil=Time.unscaledTime+2; }
                    else if(floor)
                    {
                        walking=!walking;
                        target=new Vector2(point.x,-point.z);
                        intro=0;
                    }
                }
                dragging=Input.GetMouseButton(0)||Input.GetMouseButton(1);
            }
            // Smooth uneven mouse events without changing distance per pixel.
            Vector2 turn=lookDelta*(1-Mathf.Exp(-dt*72));
            lookDelta-=turn;
            pose.yaw+=turn.x;
            pose.pitch=Mathf.Clamp(pose.pitch+turn.y,-1.2f,1.2f);
            int Key(KeyCode k) => Input.GetKey(k)?1:0;
            var move=new Vector2(
                Key(KeyCode.D)+Key(KeyCode.E)+Key(KeyCode.C)-Key(KeyCode.A)-Key(KeyCode.Q)-Key(KeyCode.Z),
                Key(KeyCode.W)+Key(KeyCode.Q)+Key(KeyCode.E)-Key(KeyCode.S)-Key(KeyCode.Z)-Key(KeyCode.C)+(both?1:0)).normalized;
            if(move.sqrMagnitude>0)
            {
                walking=false;
                intro=0;
                if(current>=0) { Leave(); fov=56; }
            }
            velocity=Vector2.MoveTowards(velocity,move*(Key(KeyCode.LeftShift)+Key(KeyCode.RightShift)>0?4.59f:2.55f),dt*14);
            float s=Mathf.Sin(pose.yaw),c=Mathf.Cos(pose.yaw);
            float x=pose.x+(velocity.x*c-velocity.y*s)*dt;
            float z=pose.z-(velocity.x*s+velocity.y*c)*dt;
            if(walking)
            {
                var prior=new Vector2(pose.x,pose.z);
                var next=Vector2.MoveTowards(prior,target,dt*2.55f);
                if(!Installation.Walkable(hall,next.x,next.y)) { next=prior; walking=false; }
                if(next==target) walking=false;
                x=next.x; z=next.y;
            }
            if(Installation.Walkable(hall,x,pose.z)) pose.x=x;
            if(Installation.Walkable(hall,pose.x,z)) pose.z=z;
            if(!over) fov=Mathf.Clamp(fov-Input.mouseScrollDelta.y*4,12,76);
            pose.fov=Mathf.MoveTowards(pose.fov,fov,dt*124);
            look(pose);
        }

        void SetQuality()
        {
            reflection.enabledMirror=!reflection.enabledMirror;
            QualitySettings.antiAliasing=reflection.enabledMirror?4:2;
            toast=reflection.enabledMirror?"고화질 모드":"성능 모드";
            toastUntil=Time.unscaledTime+2;
        }

        void Play(string track) { mode=track; narration.Start(Selected,track); Speak(); }
        void Toggle()
        {
            if(narration.Lines==null) { Play(mode); return; }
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

    }
}
#endif
