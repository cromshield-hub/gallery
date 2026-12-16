#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System.Collections.Generic;
using UnityEngine;
using Gallery.ViewModels;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        // Work in logical pixels. A landscape screen always leaves room for the frame.
        float UiScale => Mathf.Min(Screen.height/850f,Screen.width/1120f);
        float Width => Screen.width/UiScale;
        float Height => Screen.height/UiScale;
        float PanelWidth => Mathf.Clamp(Width*.305f,406,472);
        static readonly Color paper=new Color(.978f,.969f,.943f);
        static readonly Color ink=new Color(.105f,.112f,.113f);
        static readonly Color dim=new Color(.37f,.37f,.355f);
        static readonly Color sep=new Color(.844f,.829f,.788f);
        static readonly Color wine=new Color(.48f,.178f,.153f);
        static readonly Color soft=new Color(.915f,.90f,.86f);
        static readonly Color glass=new Color(.078f,.079f,.085f,.79f);
        static readonly Color gold=new Color(.944f,.80f,.61f);
        Font sans,serif;
        GUIStyle type;
        const float HeaderHeight=148;
        Texture2D shade;
        int page;
        string mode="guide";
        float intro,toastUntil;
        string toast;
        readonly GUIContent measure=new GUIContent();
        readonly Dictionary<string,string[]> lines=new Dictionary<string,string[]>();

        void Styles()
        {
            sans=Font.CreateDynamicFontFromOSFont(new[]{"Malgun Gothic","Arial"},22);
            serif=Font.CreateDynamicFontFromOSFont(new[]{"Batang","Malgun Gothic","Georgia"},32);
            type=new GUIStyle { wordWrap=false,clipping=TextClipping.Clip,richText=false };
            // At fractional DPI the last bilinear sample straddles the texture edge.
            // Never wrap into the opaque top of the gradient at the transparent end.
            shade=new Texture2D(1,128,TextureFormat.RGBA32,false)
                { wrapMode=TextureWrapMode.Clamp, filterMode=FilterMode.Bilinear };
            for(int i=0;i<shade.height;i++)
            {
                float t=Mathf.InverseLerp(3,shade.height-1,i);
                shade.SetPixel(0,i,new Color(.035f,.03f,.025f,t*t*.62f));
            }
            shade.Apply(false,true);
        }

        static void Fill(Rect r,Color color,float radius=0)
        {
            GUI.DrawTexture(r,Texture2D.whiteTexture,ScaleMode.StretchToFill,true,0,color,0,radius);
        }
        static bool Hover(Rect r) => r.Contains(Event.current.mousePosition);
        static bool Tap(Rect r) => GUI.Button(r,GUIContent.none,GUIStyle.none);
        float Measure(string text)
        {
            measure.text=text;
            return type.CalcSize(measure).x;
        }
        void Text(Rect r,string text,int size,Color color,TextAnchor alignment=TextAnchor.MiddleLeft,bool book=false)
        {
            if(Event.current.type!=EventType.Repaint || string.IsNullOrEmpty(text)) return;
            type.font=book?serif:sans;
            type.fontSize=size;
            type.normal.textColor=color;
            type.alignment=alignment;
            // Leave spare pixels for Windows font fallback and display scaling.
            while(type.fontSize>10 && Measure(text)>r.width-3) type.fontSize--;
            GUI.Label(r,text,type);
        }
        string[] Wrap(string text,int size,float width,bool book=false)
        {
            string key=size+"|"+Mathf.FloorToInt(width)+"|"+book+"|"+text;
            if(lines.TryGetValue(key,out var cached)) return cached;
            type.font=book?serif:sans;
            type.fontSize=size;
            var result=new List<string>();
            string currentLine="";
            foreach(string part in text.Split(' '))
            {
                if(part.Length==0) continue;
                string test=currentLine.Length==0?part:currentLine+" "+part;
                if(currentLine.Length>0 && Measure(test)>width-8)
                {
                    result.Add(currentLine);
                    currentLine=part;
                }
                else currentLine=test;
            }
            if(currentLine.Length>0) result.Add(currentLine);
            if(lines.Count>512) lines.Clear();
            return lines[key]=result.ToArray();
        }
        float Paragraph(float x,float y,float w,float height,string content,int size,Color c,bool book=false)
        {
            if(Event.current.type!=EventType.Repaint) return height;
            var text=Wrap(content,size,w,book);
            while(size>12 && text.Length*size*1.6f>height) text=Wrap(content,--size,w,book);
            float step=Mathf.Min(size*1.6f,height/Mathf.Max(1,text.Length));
            for(int i=0;i<text.Length;i++) Text(new Rect(x,y+i*step,w,step),text[i],size,c,TextAnchor.MiddleLeft,book);
            return text.Length*step;
        }
        bool Control(Rect r,string text,bool dark=false)
        {
            Fill(r,dark?(Hover(r)?wine:glass):(Hover(r)?sep:soft),r.height/2);
            Text(r,text,16,dark?paper:ink,TextAnchor.MiddleCenter);
            return Tap(r);
        }
        void IconGrid(float x,float y,Color c)
        {
            for(int i=0;i<4;i++) Fill(new Rect(x+i%2*9,y+i/2*9,6,6),c,1);
        }
        void GalleryStrip()
        {
            GUI.DrawTexture(new Rect(0,0,Width,HeaderHeight),shade);
            Text(new Rect(40,22,295,42),"강 위의 미술관",26,paper,TextAnchor.MiddleLeft,true);
            Text(new Rect(41,65,280,23),hall.heading ?? hall.title,13,gold);
            var list=new Rect(Width-186,29,147,46);
            Fill(list,Hover(list)?wine:glass,23);
            IconGrid(list.x+22,list.y+15,paper);
            Text(new Rect(list.x+52,list.y,85,46),"작품 목록",17,paper);
            if(Tap(list)) OpenMenu();
            string tip=null;
            if(hoverWork==HallView.RadioTarget) tip="옥상 위의 크리스마스   ·   클릭하여 라디오 듣기";
            else if(hoverWork>=0) tip=hall.works[hoverWork].title+"     ·     클릭하여 감상";
            else if(Time.unscaledTime<intro) tip="WASD 걷기  ·  Shift 달리기  ·  우클릭 드래그  ·  작품 클릭";
            else if(walking) tip="이동 중     ·     바닥을 다시 클릭하면 멈춥니다";
            if(tip!=null)
            {
                float width=hoverWork>=0?406:walking?372:518;
                var hint=new Rect((Width-width)*.5f,Height-83,width,46);
                Fill(hint,glass,23);
                Text(new Rect(hint.x+20,hint.y,width-40,46),tip,16,paper,TextAnchor.MiddleCenter);
            }
        }

        void Catalogue()
        {
            Fill(new Rect(0,0,Width,Height),new Color(.04f,.035f,.03f,.56f));
            float x=(Width-978)*.5f,y=(Height-742)*.5f;
            var card=new Rect(x,y,978,742);
            Fill(card,paper,14);
            Text(new Rect(x+40,y+28,670,48),hall.title,30,ink,TextAnchor.MiddleLeft,true);
            Text(new Rect(x+42,y+81,650,27),"작품을 선택하면 그림 앞에서 해설을 들을 수 있습니다.",16,dim);
            if(Control(new Rect(x+837,y+34,102,42),"닫기   ×")) { CloseMenu(); return; }
            int pages=(hall.works.Length+5)/6;
            for(int slot=0;slot<6;slot++)
            {
                int index=page*6+slot;
                if(index>=hall.works.Length) break;
                var a=hall.works[index];
                float tx=x+39+slot%3*303,ty=y+130+slot/3*224;
                var tile=new Rect(tx,ty,290,212);
                Fill(tile,Hover(tile)?sep:soft,7);
                DrawPrint(index,new Rect(tx+14,ty+13,262,137),false);
                Text(new Rect(tx+10,ty+156,270,27),a.title,17,ink,TextAnchor.MiddleCenter);
                Text(new Rect(tx+10,ty+182,270,23),a.size+(a.original?"":"  ·  "+a.byline),13,dim,TextAnchor.MiddleCenter);
                if(index==current) Fill(new Rect(tx+12,ty+208,266,3),wine);
                if(Tap(tile)) { Focus(index); return; }
            }
            if(pages>1)
            {
                if(Control(new Rect(x+42,y+583,114,35),"이전 목록")) page=(page+pages-1)%pages;
                if(Control(new Rect(x+821,y+583,114,35),"다음 목록")) page=(page+1)%pages;
            }
            else Text(new Rect(x+42,y+582,888,31),"마우스 휠  확대      ·      F1  안내 숨기기      ·      F2  화질      ·      F4  수직 동기화      ·      Home  입구",15,dim);
            Fill(new Rect(x+40,y+631,898,1),sep);
            if(Control(new Rect(x+39,y+660,140,46),"입구로")) Home();
            if(Control(new Rect(x+192,y+660,170,46),reflection.enabledMirror?"화질   ·   고화질":"화질   ·   성능")) SetQuality();
            if(Control(new Rect(x+376,y+660,171,46),"실제 크기 비교")) compare=true;
            if(Control(new Rect(x+786,y+660,152,46),"전시 종료",true)) Application.Quit();
            if(Event.current.type==EventType.MouseDown && !Hover(card)) { CloseMenu(); Event.current.Use(); }
        }

        void DrawPrint(int index,Rect rect,bool actual)
        {
            var mat=prints[index];
            var tex=mat.mainTexture;
            var scale=mat.mainTextureScale;
            float ratio=tex.width*scale.x/(tex.height*scale.y);
            float height=Mathf.Min(rect.height,rect.width/ratio),width=height*ratio;
            float x=rect.center.x-width/2,y=rect.center.y-height/2;
            if(actual) Fill(new Rect(x-3,y-3,width+6,height+6),ink);
            GUI.DrawTextureWithTexCoords(new Rect(x,y,width,height),tex,new Rect(mat.mainTextureOffset,scale));
        }

        void SizeChart()
        {
            Fill(new Rect(0,0,Width,Height),paper);
            Text(new Rect(54,52,690,60),"한눈에 보는 작품 크기",33,ink,TextAnchor.MiddleLeft,true);
            Text(new Rect(56,117,680,30),"액자를 제외한 원작 크기입니다. 한 칸은 50 cm입니다.",17,dim);
            if(Control(new Rect(Width-200,54,142,46),"목록으로")) compare=false;
            int count=Mathf.Min(hall.works.Length,6);
            float span=(Width-112)/count,metre=Mathf.Min((Height-331)/3,(span-22)/1.8f);
            float baseY=Height*.5f+metre*1.5f;
            for(int j=0;j<=6;j++) Fill(new Rect(55,baseY-metre*j*.5f,Width-110,1),sep);
            for(int j=0;j<count;j++)
            {
                int i=page*6+j;
                if(i>=hall.works.Length) break;
                var a=hall.works[i];
                float x=56+j*span;
                var rect=new Rect(x+(span-a.w*metre)/2,baseY-(a.center+a.h*.5f)*metre,a.w*metre,a.h*metre);
                if(!a.displayOnly)DrawPrint(i,rect,true);
                Text(new Rect(x+5,baseY+18,span-10,34),a.title,16,ink,TextAnchor.MiddleCenter);
                Text(new Rect(x+5,baseY+58,span-10,25),a.size,15,dim,TextAnchor.MiddleCenter);
                if(!a.displayOnly && Tap(rect)) {Focus(i);return;}
            }
        }

        void TabChoice(Rect r,string id,string label)
        {
            bool selected=id==mode;
            Text(r,label,16,selected || Hover(r)?wine:dim,TextAnchor.MiddleCenter);
            if(selected) Fill(new Rect(r.x,r.yMax-2,r.width,2),wine);
            if(Tap(r)) Play(id);
        }
        void ListeningRoom()
        {
            float panel=PanelWidth,left=Width-panel,x=left+36,content=panel-72;
            Fill(new Rect(left,0,panel,Height),paper);
            if(Control(new Rect(30,28,157,44),"‹   돌아가기",true)) { ReturnToHall(); return; }
            if(HasMotion && Control(new Rect(left-350,28,170,44),"움직이는 그림",true)) { OpenPainting(); return; }
            if(Control(new Rect(left-168,28,138,44),"그림만 보기",true)) { hidden=true; toast="클릭하거나 Esc로 해설 열기"; toastUntil=Time.unscaledTime+2; return; }
            IconGrid(x,46,ink);
            var list=new Rect(x+26,31,110,45);
            Text(list,"작품 목록",16,Hover(list)?wine:ink);
            if(Tap(new Rect(x,list.y,136,list.height))) OpenMenu();
            Text(new Rect(x+content-108,31,108,45),(current+1).ToString("00")+"   /   "+hall.works.Length.ToString("00"),16,wine,TextAnchor.MiddleRight);
            Fill(new Rect(x,88,content,1),sep);
            var w=Selected;
            var panelState=new ArtworkViewModel(w,narration,mode,remaining>0);
            Text(new Rect(x,113,content,27),panelState.Byline,16,wine);
            float titleHeight=Paragraph(x,153,content,100,w.title,30,ink,true);
            // Metadata and title occupy different rows, even with a two-line title.
            float detail=160+titleHeight;
            Text(new Rect(x,detail,content,27),panelState.Details,16,dim);
            Text(new Rect(x,detail+30,content,27),w.museum ?? "",15,dim);
            float tabs=338+(Height-850)*.28f;
            Fill(new Rect(x,tabs+46,content,1),sep);
            float unit=content/3;
            TabChoice(new Rect(x,tabs,unit,47),"guide","짧은 해설");
            TabChoice(new Rect(x+unit,tabs,unit,47),"story","긴 이야기");
            TabChoice(new Rect(x+2*unit,tabs,unit,47),"answer","질문과 답");
            float bottom=Height-262;
            int index=panelState.Index;
            float cy=tabs+77;
            if(mode=="answer")
            {
                Paragraph(x,cy,content,50,w.question,16,wine);
                cy+=56;
            }
            Paragraph(x,cy,content,bottom-cy-12,panelState.Caption,20,ink);
            int count=panelState.Count;
            float segment=content/count;
            for(int i=0;i<count;i++)
            {
                var region=new Rect(x+i*segment,bottom,segment-4,26);
                Fill(new Rect(region.x,region.y+10,region.width,Hover(region)?6:4),i<=index?wine:sep,2);
                if(Tap(region)) { narration.Start(w,mode); narration.Seek(i); Speak(); }
            }
            if(Control(new Rect(x,bottom+39,154,49),panelState.PlayLabel,true)) Toggle();
            Text(new Rect(x+158,bottom+39,content-158,49),panelState.Progress,15,dim,TextAnchor.MiddleRight);
            var source=new Rect(x,bottom+110,144,32);
            if(!string.IsNullOrEmpty(w.source)) Text(source,"작품 출처 보기  ↗",14,Hover(source)?wine:dim);
            if(Tap(source) && System.Uri.TryCreate(w.source,System.UriKind.Absolute,out var link) && link.Scheme=="https")
                Application.OpenURL(link.AbsoluteUri);
            Text(new Rect(x,bottom+144,content,24),w.rights,13,dim);
            Fill(new Rect(x,Height-86,content,1),sep);
            if(Control(new Rect(x,Height-64,unit+34,43),"‹   이전 작품")) Focus(current-1);
            if(Control(new Rect(x+content-unit-34,Height-64,unit+34,43),"다음 작품   ›")) Focus(current+1);
        }

        void OnGUI()
        {
            if(hall==null) return;
            if(type==null) Styles();
            GUI.matrix=Matrix4x4.Scale(new Vector3(UiScale,UiScale,1));
            if(playback!=null) { PaintingPanel(); return; }
            if(living) { LivingRoom(); return; }
            if(hidden)
            {
                if(Time.unscaledTime<toastUntil) Text(new Rect(36,32,310,42),toast,17,ink);
                return;
            }
            if(menu && current>=0) Fill(new Rect(Width-PanelWidth,0,PanelWidth,Height),paper);
            if(menu) { if(compare) SizeChart(); else Catalogue(); return; }
            if(current<0) GalleryStrip(); else ListeningRoom();
            if(Time.unscaledTime<toastUntil)
            {
                var r=new Rect(34,Height-135,275,43);
                Fill(r,glass,20);
                Text(r,toast,15,paper,TextAnchor.MiddleCenter);
            }
        }
    }
}
#endif
