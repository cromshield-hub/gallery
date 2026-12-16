using System.Collections.Generic;
using Gallery.Model;
using Gallery.Logic;
using UnityEngine;

namespace Gallery.Presentation
{
    // The plan faces -Z at the entrance. Mirror Z once when constructing the Unity scene.
    internal sealed partial class HallView
    {
        readonly Transform root;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
        static readonly bool Desktop = true;
#else
        static readonly bool Desktop = false;
#endif
        readonly Shader shader = Resources.Load<Shader>(Desktop ? "Interior" : "Gallery");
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
            if (Desktop) Furnish(w,d,floor);
            else Ceiling(w,d);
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
                if (Desktop && (b.type=="radio" || b.type=="tree")) Radio(b);
            }
            foreach (Bay bay in hall.bays) Partition(bay);
            for (int i=0; i<hall.works.Length; i++) Hang(hall.works[i],i);
        }

        public const int RadioTarget = -2;

        void Radio(Fixture b)
        {
            void Part(float width,float height,float depth,float x,float y,float z,string color)
            {
                var piece=Box(width,height,depth,b.x+x,y,b.z+z,color);
                picks.Add(piece.GetComponent<Collider>(),RadioTarget);
            }
            Part(1.76f,.92f,.86f,0,.46f,0,"#17372f");
            Part(1.77f,.05f,.87f,0,.90f,0,"#d5a15f");
            Part(1.68f,1.02f,.78f,0,1.43f,0,"#854421");
            foreach(int side in new[]{-1,1})
            {
                Part(1.51f,.85f,.03f,0,1.43f,side*.395f,"#30231b");
                for(int i=0;i<10;i++)
                    Part(.025f,.78f,.025f,side*(-.69f+i*.066f),1.43f,side*.42f,"#bf915c");
                Part(.64f,.22f,.03f,side*.37f,1.59f,side*.42f,"#ffd48a");
                foreach(float x in new[]{.19f,.55f})
                {
                    var knob=Shape(PrimitiveType.Sphere,"Dial",.2f,.2f,.1f,b.x+side*x,1.24f,b.z+side*.43f,0,"#d5a15f");
                    picks.Add(knob.GetComponent<Collider>(),RadioTarget);
                }
            }
        }

        Material Finish(string key, string hex, bool solid)
        {
            if (finishes.TryGetValue(key,out var cached)) return cached;
            ColorUtility.TryParseHtmlString(hex, out Color color);
            var material = new Material(shader) { color = color };
            material.SetFloat("_Shade",solid ? 1 : 0);
            if (Desktop) SetFinish(material,key);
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
            var ceiling = Shape(PrimitiveType.Cube,"Ceiling",w,.12f,d,0,7.06f,0,0,"#202026");
            finishes[ceiling.name].SetFloat("_Ceiling",1);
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

        // Sweep a rectangular section around a vertical axis. Each edge has its
        // own normals so the top stays flat while the sides reflect a smooth arc.
        void Arc(string name, float x,float z,float radius,float thickness,float bottom,float height,
                 float start,float end,int side,string color)
        {
            const int segments = 40;
            var vertices = new List<Vector3>();
            var normals = new List<Vector3>();
            var indices = new List<int>();
            void Face(Vector3 a,Vector3 b,Vector3 c,Vector3 d,Vector3 n1,Vector3 n2)
            {
                int i = vertices.Count;
                vertices.Add(a); vertices.Add(b); vertices.Add(c); vertices.Add(d);
                normals.Add(n1); normals.Add(n2); normals.Add(n2); normals.Add(n1);
                indices.Add(i); indices.Add(i+1); indices.Add(i+2);
                indices.Add(i); indices.Add(i+2); indices.Add(i+3);
            }
            Vector3 Radial(float angle) => new Vector3(Mathf.Sin(angle),0,Mathf.Cos(angle));
            float inner = radius-thickness*.5f, outer = radius+thickness*.5f;
            Vector3 up = Vector3.up*height;
            // Reversing the interval on the left keeps the triangle winding outward.
            float first = side>0 ? start : -end;
            Vector3 u = Radial(first);
            for (int i=0;i<segments;i++)
            {
                Vector3 v = Radial(first+(end-start)*(i+1)/segments);
                Vector3 a = u*inner, b = u*outer, c = v*inner, d = v*outer;
                Face(a,c,d,b,Vector3.down,Vector3.down);
                Face(b,d,d+up,b+up,u,v);
                Face(b+up,d+up,c+up,a+up,Vector3.up,Vector3.up);
                Face(a+up,c+up,c,a,-u,-v);
                if (i==0)
                {
                    var n = Vector3.Cross(u,Vector3.up);
                    Face(a,b,b+up,a+up,n,n);
                }
                if (i==segments-1)
                {
                    var n = Vector3.Cross(Vector3.up,v);
                    Face(d,c,c+up,d+up,n,n);
                }
                u = v;
            }
            var mesh = new Mesh { name = name };
            mesh.SetVertices(vertices);
            mesh.SetNormals(normals);
            mesh.SetTriangles(indices,0);
            var obj = new GameObject(name);
            obj.transform.SetParent(root,false);
            obj.transform.localPosition = new Vector3(x,bottom,-z);
            obj.AddComponent<MeshFilter>().sharedMesh = mesh;
            obj.AddComponent<MeshRenderer>().sharedMaterial = Finish(color,color,true);
            obj.AddComponent<MeshCollider>().sharedMesh = mesh;
        }

        void Bench(Fixture b)
        {
            float span = Mathf.PI*.2f;
            if (Desktop)
            {
                Arc("Shadow gap",b.x,b.z+2.65f,3.2f,.34f,.015f,.135f,-span+.042f,span-.042f,1,"#332820");
                for(int i=0;i<6;i++)
                    Arc("Walnut",b.x,b.z+2.65f,3.2f,.51f,.15f+i*.041f,.038f,-span,span,1,"#926445");
                Arc("Bronze",b.x,b.z+2.65f,3.2f,.55f,.392f,.009f,-span,span,1,"#b59968");
                Arc("Oak seat",b.x,b.z+2.65f,3.2f,.64f,.401f,.057f,-span,span,1,"#c19568");
                return;
            }
            Arc("Plinth",b.x,b.z+2.65f,3.2f,.48f,.02f,.38f,-span,span,1,"#745f48");
            Arc("Seat",b.x,b.z+2.65f,3.2f,.65f,.4f,.07f,-span,span,1,"#c7b599");
        }

        void Partition(Bay bay)
        {
            foreach (int side in new[] {-1,1})
            {
                float z = bay.z - (side>0 ? bay.offset : 0);
                Box(6.8f,4.3f,.36f,side*5.2f,2.15f,z,Desktop ? bay.paint : "#afa69a");
                if (Desktop)
                {
                    Box(6.79f,.055f,.382f,side*5.2f,.0275f,z,"#514436");
                    Box(6.79f,.012f,.386f,side*5.2f,.062f,z,"#b59968");
                }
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
                Arc("Return",side*8.6f,z+2.45f,2.45f,.36f,0,4.3f,0,Mathf.PI/3,side,bay.paint);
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
            float track = Mathf.Round(art.x/4.3f)*4.3f;
            float lampZ = art.z+face*2.9f;
            if (Desktop) Spot(track,lampZ,art);
            else
            {
                Box(.065f,.23f,.065f,track,6.8f,lampZ,"#38373a");
                var lamp = Box(.16f,.16f,.32f,track,6.67f,lampZ,"#252529");
                lamp.LookAt(new Vector3(art.x,art.center,-art.z));
                var lens = Box(.13f,.13f,.012f,0,0,0,"#fff5d6");
                lens.SetPositionAndRotation(lamp.position+lamp.forward*.165f,lamp.rotation);
            }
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
