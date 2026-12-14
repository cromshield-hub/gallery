using System.Collections.Generic;
using Gallery.Model;
using Gallery.Logic;
using UnityEngine;

namespace Gallery.Presentation
{
    // The plan faces -Z at the entrance. Mirror Z once when constructing the Unity scene.
    internal sealed class HallView
    {
        readonly Transform root;
        readonly Shader shader = Resources.Load<Shader>("Gallery");
        readonly Dictionary<string, Material> finishes = new Dictionary<string, Material>();
        readonly Dictionary<string, Transform> images = new Dictionary<string, Transform>();
        readonly Dictionary<Collider, int> picks = new Dictionary<Collider, int>();
        readonly Exhibition hall;
        public bool Target(Collider hit, out int index) => picks.TryGetValue(hit, out index);

        public HallView(Transform parent, Exhibition plan)
        {
            root = parent;
            hall = plan;
            float w = hall.width, d = hall.depth;
            var floor = Panel("Floor", w, d, 0, 0, 0, 0, "#373337");
            floor.localRotation = Quaternion.Euler(90, 0, 0);
            finishes["Floor"].SetFloat("_FloorDepth",d);
            picks.Add(floor.GetComponent<Collider>(), -1);
            Ceiling(w,d);
            foreach (int side in new[] {-1,1})
            {
                Box(.12f,7,d,side*(w/2+.06f),3.5f,0,"#c5c1b9");
                Box(w,7,.12f,0,3.5f,side*(d/2+.06f),"#c5c1b9");
                Panel("Entrance",6.6f,2.58f,0,2.4f,side*(d/2-.02f),side>0 ? 180 : 0);
            }
            foreach (Fixture b in hall.blocks)
            {
                if (b.type == "column") Box(b.w,7,b.d,b.x,3.5f,b.z,"#b2aaa4");
                if (b.type == "bench") Bench(b);
            }
            foreach (Bay bay in hall.bays) Partition(bay);
            for (int i=0; i<hall.works.Length; i++) Hang(hall.works[i],i);
        }

        Material Finish(string key, string hex, bool solid)
        {
            if (finishes.TryGetValue(key,out var cached)) return cached;
            ColorUtility.TryParseHtmlString(hex, out Color color);
            var material = new Material(shader) { color = color };
            material.SetFloat("_Shade",solid ? 1 : 0);
            finishes.Add(key,material);
            return material;
        }

        Transform Shape(PrimitiveType kind, string key, float w, float h, float d,
                        float x, float y, float z, float angle, string color)
        {
            var obj = GameObject.CreatePrimitive(kind);
            obj.name = key;
            var t = obj.transform;
            t.SetParent(root,false);
            t.localPosition = new Vector3(x,y,-z);
            t.localScale = new Vector3(w,h,d);
            t.localRotation = Quaternion.Euler(0,angle,0);
            obj.GetComponent<MeshRenderer>().sharedMaterial = Finish(key,color,kind == PrimitiveType.Cube);
            return t;
        }

        Transform Box(float w,float h,float d,float x,float y,float z,string color,float angle=0)
            => Shape(PrimitiveType.Cube,color,w,h,d,x,y,z,angle,color);

        Transform Panel(string key,float w,float h,float x,float y,float z,float angle,string color="#00000000")
            => Shape(PrimitiveType.Quad,key,w,h,1,x,y,z,angle,color);

        void Ceiling(float w, float d)
        {
            Box(w,.12f,d,0,7.06f,0,"#202026");
            for (float z=d/2-1; z>-d/2; z-=3.05f)
            {
                Box(w,.035f,.03f,0,6.97f,z,"#4a494e");
                for (int lane=-2; lane<=2; lane++)
                {
                    float x = lane*4.3f;
                    Box(.15f,.27f,.15f,x,6.78f,z,"#545154");
                    Box(.13f,.016f,.13f,x,6.64f,z,"#fffce6");
                }
            }
            for (int lane=-2; lane<=2; lane++)
                Box(.075f,.085f,d,lane*4.3f,6.92f,0,"#424144");
        }

        void Bench(Fixture b)
        {
            for (int n=0;n<20;n++)
            {
                float a = (n-9.5f)*Mathf.PI/50;
                float x = b.x+3.2f*Mathf.Sin(a), z = b.z+2.65f-3.2f*Mathf.Cos(a);
                Box(.23f,.38f,.55f,x,.21f,z,"#745f48",a*Mathf.Rad2Deg);
                Box(.23f,.07f,.65f,x,.435f,z,"#c7b599",a*Mathf.Rad2Deg);
            }
        }

        void Partition(Bay bay)
        {
            foreach (int side in new[] {-1,1})
            {
                float z = bay.z - (side>0 ? bay.offset : 0);
                Box(6.8f,4.3f,.36f,side*5.2f,2.15f,z,"#afa69a");
                foreach (int face in new[] {-1,1})
                {
                    var wall = Panel("Wall"+bay.number,6.8f,4.3f,side*5.2f,2.15f,z+face*.19f,face>0?0:180,bay.paint);
                    foreach (Work art in hall.works)
                    {
                        if (art.facing != face || art.x*side <= 0 || Mathf.Abs(art.z-z) > .5f) continue;
                        // Each face shares plaster but has its own light and frame silhouette.
                        var properties = new MaterialPropertyBlock();
                        properties.SetVector("_Frame",new Vector4(art.x,art.center,art.outerW/2,art.outerH/2));
                        wall.GetComponent<MeshRenderer>().SetPropertyBlock(properties);
                    }
                }
                for (int n=0;n<24;n++)
                {
                    float a = (n+.5f)*Mathf.PI/72;
                    Box(.135f,4.3f,.36f,side*(8.6f+2.45f*Mathf.Sin(a)),2.15f,
                        z+2.45f*(1-Mathf.Cos(a)),bay.paint,side*a*Mathf.Rad2Deg);
                }
            }
            if (bay.offset==0) Box(3.6f,.64f,.36f,0,3.98f,bay.z,"#bcb5ae");
            Panel("Name"+bay.number,1.4f,.55f,-6.62f,1.88f,bay.z+.22f,0);
            bool right = bay.number%2==1;
            Panel("Name"+bay.number,1.4f,.55f,right?7.1f:-7.1f,1.88f,bay.z-(right?bay.offset:0)-.22f,180);
        }

        void Hang(Work art,int index)
        {
            float face = art.facing, z = art.z-face*.095f, angle = face>0 ? 0 : 180;
            foreach (Layer layer in Installation.Frame(art))
                Box(layer.Width,layer.Height,layer.Depth,art.x,art.center,z+face*layer.Offset,layer.Finish);
            var lamp = Box(.16f,.16f,.32f,art.x,6.67f,art.z+face*2.9f,"#252529");
            lamp.LookAt(new Vector3(art.x,art.center,-art.z));
            var lens = Box(.13f,.13f,.012f,0,0,0,"#fff5d6");
            lens.SetPositionAndRotation(lamp.position+lamp.forward*.165f,lamp.rotation);
            string key = "Art"+index;
            var canvas = Panel(key,art.w,art.h,art.x,art.center,z+face*.098f,angle,"#eee8df");
            images.Add(key,canvas);
            picks.Add(canvas.GetComponent<Collider>(),index);
            var label = Panel("Label"+index,.39f,.195f,art.x+face*(art.outerW/2+.36f),1.3f,
                              z+face*.012f,angle,"#fffdf7");
            picks.Add(label.GetComponent<Collider>(),index);
        }

        public void Paint(string key,Texture2D texture,bool fromBrowser)
        {
            if (images.TryGetValue(key,out Transform canvas))
            {
                int index = picks[canvas.GetComponent<Collider>()];
                var size = Installation.Fit(hall.works[index],texture.width,texture.height);
                canvas.localScale = new Vector3(size.width,size.height,1);
            }
            texture.wrapMode = TextureWrapMode.Clamp;
            texture.filterMode = FilterMode.Trilinear;
            texture.anisoLevel = 4;
            Material material = finishes[key];
            material.color = Color.white;
            material.mainTexture = texture;
            if (!fromBrowser) return;
            material.mainTextureScale = new Vector2(1,-1);
            material.mainTextureOffset = Vector2.up;
        }
    }
}
