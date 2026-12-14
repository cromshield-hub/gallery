using UnityEngine;

namespace Gallery.Presentation
{
    // The entire scene is above y=0. Reflect only this camera, and skip unchanged poses.
    internal sealed class FloorMirror : MonoBehaviour
    {
        Camera eye, mirror;
        RenderTexture surface;
        Matrix4x4 last;
        public bool enabledMirror=true;

        void Awake()
        {
            eye=GetComponent<Camera>();
            mirror=new GameObject("Polished stone").AddComponent<Camera>();
            mirror.enabled=false;
        }

        void OnPreCull()
        {
            Shader.SetGlobalFloat("_Polish",enabledMirror ? 1 : 0);
            if (!enabledMirror) return;
            int width=Mathf.Clamp(eye.pixelWidth/2,320,1024);
            int height=Mathf.Max(1,Mathf.RoundToInt(width/eye.aspect));
            var matrix=eye.projectionMatrix*eye.worldToCameraMatrix;
            if (surface && surface.width==width && surface.height==height && surface.IsCreated())
            {
                if (matrix==last) return;
            }
            else
            {
                if(surface) { surface.Release(); Destroy(surface); }
                surface=new RenderTexture(width,height,24,RenderTextureFormat.ARGB32)
                    {useMipMap=true,autoGenerateMips=true,filterMode=FilterMode.Trilinear,wrapMode=TextureWrapMode.Clamp};
                surface.Create();
            }
            last=matrix;
            mirror.CopyFrom(eye);
            mirror.enabled=false;
            mirror.targetTexture=surface;
            mirror.rect=new Rect(0,0,1,1);
            mirror.allowMSAA=false;
            mirror.cullingMask=eye.cullingMask & ~(1<<4);
            mirror.transform.position=Vector3.Scale(transform.position,new Vector3(1,-1,1));
            mirror.worldToCameraMatrix=eye.worldToCameraMatrix*Matrix4x4.Scale(new Vector3(1,-1,1));
            mirror.projectionMatrix=eye.projectionMatrix;
            bool old=GL.invertCulling;
            try { GL.invertCulling=!old; mirror.Render(); }
            finally { GL.invertCulling=old; }
            Shader.SetGlobalTexture("_Mirror",surface);
        }

        void OnDestroy()
        {
            if(mirror) Destroy(mirror.gameObject);
            if(surface) { surface.Release(); Destroy(surface); }
        }
    }
}
