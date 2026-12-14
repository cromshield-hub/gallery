using Gallery.Model;
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class HallView
    {
        // Normalized UVs delimit the canvas in a specific conservation photograph.
        // Keep the source photograph intact and fit the printed area without stretching.
        public void PrintArea(int index,Work w,float[] uv)
        {
            string key="Art"+index;
            Material m=finishes[key];
            var tex=m.mainTexture;
            m.mainTextureOffset=new Vector2(uv[0],uv[1]);
            m.mainTextureScale=new Vector2(uv[2],uv[3]);
            var size=Gallery.Logic.Installation.Fit(w,Mathf.RoundToInt(tex.width*uv[2]),Mathf.RoundToInt(tex.height*uv[3]));
            images[key].localScale=new Vector3(size.width,size.height,1);
        }

        void SetFinish(Material m,string key)
        {
            // Printed panels keep their document colours. Architecture is lit in metres.
            int kind = key.StartsWith("Art") ? 1 :
                key.StartsWith("Label") || key.StartsWith("Name") || key=="Entrance" ? 2 :
                key=="#b59968" || key=="#ddb87a" ? 3 :
                key=="#926445" || key=="#c19568" || key=="#614b37" || key=="#402e23" ? 4 :
                key=="#fff5d6" ? 5 : 0;
            m.SetFloat("_Kind",kind);
            m.SetVector("_Hall",new Vector4(hall.width,hall.depth,0,0));
        }

        void Furnish(float w,float d,Transform floor)
        {
            floor.gameObject.layer = 4; // Water layer, omitted by the reflection camera
            finishes["Floor"].SetTexture("_Contact",ContactMap.Bake(hall));
            var roof=Shape(PrimitiveType.Cube,"Ceiling",w,.12f,d,0,7.06f,0,0,"#434345");
            finishes[roof.name].SetFloat("_Ceiling",1);
            // Suspended linear light channels, recessed soffits and overlapping track runs.
            for(int lane=-2;lane<=2;lane++)
            {
                float x=lane*4.3f;
                Box(.095f,.115f,d,x,6.82f,0,"#29282a");
                Box(.036f,.01f,d,x,6.76f,0,"#131417");
                for(float z=d/2-1.4f;z>-d/2;z-=3.05f)
                {
                    Box(.035f,.2f,.035f,x,6.92f,z,"#4c4843");
                    Box(.17f,.07f,.17f,x,6.71f,z,"#29282a");
                    Box(.115f,.012f,.115f,x,6.668f,z,"#fff5d6");
                }
            }
            for(int side=-1;side<=1;side+=2)
            {
                float x=side*(w*.5f-1.2f);
                Box(2.4f,.35f,d,x,6.82f,0,"#cdc6b9");
                Box(.14f,.046f,d,x-side*1.18f,6.65f,0,"#fff5d6");
                Box(.04f,.082f,d,side*(w*.5f-.025f),.041f,0,"#736b62");
                for(float z=d/2-3;z>-d/2;z-=6.1f)
                {
                    Box(1.05f,.064f,5.76f,side*2.15f,6.95f,z,"#18181a");
                    Box(.97f,.018f,5.68f,side*2.15f,6.907f,z,"#fff5d6");
                    Box(.038f,.025f,5.68f,side*2.15f,6.894f,z,"#8c837a");
                }
            }
            for(float z=d/2-1;z>-d/2;z-=3.05f)
                Box(w,.065f,.05f,0,6.96f,z,"#252428");
        }

        void Spot(float x,float z,Work art)
        {
            Box(.063f,.26f,.063f,x,6.65f,z,"#38373a");
            var point = new Vector3(x,6.51f,-z);
            var axis = (new Vector3(art.x,art.center,-art.z)-point).normalized;
            void Cylinder(float radius,float length,float offset,string color)
            {
                var t=Shape(PrimitiveType.Cylinder,color,2*radius,length/2,2*radius,0,0,0,0,color);
                t.SetPositionAndRotation(point+axis*offset,Quaternion.FromToRotation(Vector3.up,axis));
            }
            Cylinder(.12f,.36f,0,"#252529");
            Cylinder(.122f,.025f,.15f,"#b59968");
            Cylinder(.099f,.012f,.181f,"#fff5d6");
        }
    }

    // Compute the shadow field once. Each obstacle touches only its padded bounds.
    internal static class ContactMap
    {
        public static Texture2D Bake(Exhibition plan)
        {
            const int width=512,height=1024;
            var alpha = new byte[width*height];
            foreach (var b in plan.blocks)
            {
                float cx=b.x, cz=b.z, hw=b.w*.5f, hd=b.d*.5f;
                bool bench=b.type=="bench";
                float reach=bench ? .85f : 1.55f;
                int X(float x) => Mathf.Clamp((int)((x/plan.width+.5f)*width),0,width);
                int Z(float z) => Mathf.Clamp((int)((z/plan.depth+.5f)*height),0,height);
                for(int j=Z(cz-hd-reach);j<Z(cz+hd+reach);j++)
                for(int i=X(cx-hw-reach);i<X(cx+hw+reach);i++)
                {
                    float x=Mathf.Abs(((i+.5f)/width-.5f)*plan.width-cx);
                    float z=((j+.5f)/height-.5f)*plan.depth-cz;
                    float dx=Mathf.Max(x-hw,0), dz=Mathf.Max(Mathf.Abs(z)-hd,0);
                    if (bench)
                    {
                        dx=Mathf.Max(0,x-1.84f);
                        dz=Mathf.Max(0,Mathf.Abs(Mathf.Sqrt(x*x+(z-2.65f)*(z-2.65f))-3.2f)-.21f);
                    }
                    float distance = Mathf.Sqrt(dx*dx+dz*dz);
                    float shadow = .43f*Mathf.Exp(-distance*13)+.41f*Mathf.Exp(-distance*(bench?4:2.6f));
                    int k=j*width+i;
                    if (shadow*255>alpha[k]) alpha[k]=(byte)(shadow*255);
                }
            }
            var result=new Texture2D(width,height,TextureFormat.R8,true,true);
            result.wrapMode=TextureWrapMode.Clamp;
            result.SetPixelData(alpha,0);
            result.Apply(true,true);
            return result;
        }
    }
}
