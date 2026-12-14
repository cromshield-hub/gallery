#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        GUIStyle title, body, small, button;
        static readonly Color paper=new Color(.98f,.96f,.91f);
        static readonly Color ink=new Color(.065f,.067f,.072f,.92f);
        static readonly Color gold=new Color(.91f,.78f,.55f);
        void Styles()
        {
            var font=Font.CreateDynamicFontFromOSFont(new[]{"Malgun Gothic","Arial"},24);
            GUIStyle Create(int size,Color color,TextAnchor alignment)
            {
                var style=new GUIStyle(GUI.skin.label) { font=font,fontSize=size,alignment=alignment,wordWrap=true };
                style.padding=new RectOffset(0,0,0,0);
                style.normal.textColor=color;
                return style;
            }
            title=Create(25,paper,TextAnchor.MiddleLeft);
            body=Create(18,paper,TextAnchor.MiddleLeft);
            small=Create(14,gold,TextAnchor.MiddleLeft);
            button=Create(17,paper,TextAnchor.MiddleCenter);
        }
        static void Fill(Rect r,Color c)
        {
            var prev=GUI.color;
            GUI.color=c;
            GUI.DrawTexture(r,Texture2D.whiteTexture);
            GUI.color=prev;
        }
        bool Button(float x,float y,float w,string label)
        {
            var r=new Rect(x,y,w,42);
            Fill(r,r.Contains(Event.current.mousePosition)?new Color(.48f,.36f,.23f,.94f):new Color(.17f,.17f,.17f,.95f));
            return GUI.Button(r,label,button);
        }

        void OnGUI()
        {
            if(hall==null || hidden) return;
            if(button==null) Styles();
            float scale=UiScale;
            GUI.matrix=Matrix4x4.Scale(new Vector3(scale,scale,1));
            float w=Screen.width/scale, h=Screen.height/scale;
            Fill(new Rect(30,24,340,65),ink);
            Fill(new Rect(30,24,4,65),gold);
            GUI.Label(new Rect(52,29,293,30),"강 위의 미술관",title);
            GUI.Label(new Rect(53,58,300,24),"MARC CHAGALL    /    1887 – 1985",small);
            if(stats) GUI.Label(new Rect(390,29,480,46),Mathf.RoundToInt(fps)+" FPS    ·    "+Screen.width+" × "+Screen.height+"    ·    "+(reflection.enabledMirror?"고화질":"성능"),body);
            if(Button(w-324,30,134,reflection.enabledMirror?"고화질   F2":"성능   F2")) SetQuality();
            if(Button(w-182,30,152,menu?"닫기    ×":"작품 목록    TAB")) menu=!menu;
            if(menu)
            {
                float left=(w-670)/2,top=(h-530)/2;
                Fill(new Rect(left,top,670,530),ink);
                GUI.Label(new Rect(left+30,top+18,610,45),hall.title,title);
                for(int i=0;i<hall.works.Length;i++)
                {
                    var a=hall.works[i];
                    string label=(i+1).ToString("00")+"     "+a.title+"      /      "+a.size+(a.original?"":"   ·   습작");
                    if(Button(left+30,top+77+i*52,610,label)) Focus(i);
                }
                GUI.Label(new Rect(left+30,top+387,610,52),"F1  화면 숨기기     F2  품질 전환     F3  프레임 표시     Home  입구",small);
                if(Button(left+30,top+455,194,"입구로")) Home();
                if(Button(left+238,top+455,194,"계속 관람")) menu=false;
                if(Button(left+446,top+455,194,"전시 종료")) Application.Quit();
                return;
            }
            if(current<0)
            {
                Fill(new Rect(30,h-74,820,46),ink);
                GUI.Label(new Rect(47,h-74,790,46),"WASD  이동     드래그  시선     휠  확대     클릭  감상     ←  →  작품 이동     F1  숨기기",body);
                return;
            }
            float x=(w-1250)/2;
            Fill(new Rect(x,h-171,1250,155),ink);
            GUI.Label(new Rect(x+22,h-162,460,38),Selected.title,title);
            GUI.Label(new Rect(x+23,h-124,467,30),Selected.credit,small);
            GUI.Label(new Rect(x+23,h-96,467,24),Selected.size+"    ·    "+Selected.rights,small);
            GUI.Label(new Rect(x+490,h-165,726,86),narration.Lines==null?Selected.question:narration.Caption,body);
            if(Button(x+22,h-67,98,"‹   이전")) Focus(current-1);
            if(Button(x+126,h-67,98,"다음   ›")) Focus(current+1);
            if(Button(x+230,h-67,132,"작품 정보")) Application.OpenURL(Selected.source);
            if(Button(x+368,h-67,108,"자유 관람")) { Leave(); fov=56; }
            if(Button(x+492,h-67,152,"짧은 해설")) Play("guide");
            if(Button(x+650,h-67,152,"긴 이야기")) Play("story");
            if(Button(x+808,h-67,152,"질문과 답")) Play("answer");
            if(Button(x+966,h-67,259,narration.Playing?"일시정지     Ⅱ":narration.Lines==null?"해설 시작     ▷":remaining>0?"이어듣기     ▷":"다시 듣기     ▷")) Toggle();
        }
    }
}
#endif
