using System;
using System.Runtime.InteropServices;
using Gallery.Logic;
using Gallery.Model;
using UnityEngine;
using UnityEngine.Scripting;

[assembly: AlwaysLinkAssembly]

namespace Gallery.Presentation
{
    [Preserve]
    public sealed class GalleryPlayer : MonoBehaviour
    {
        [Serializable] public sealed class Sheet { public string key; public int width, height; }
        [Serializable] public sealed class Tap { public float x, y; }

        HallView view;
        Camera eye;
        Exhibition hall;
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern void GalleryReady();
        [DllImport("__Internal")] static extern void GalleryPick(int index,float x,float z);
        [DllImport("__Internal")] static extern int GalleryRead(IntPtr pointer,int length);
#endif

        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void StartGallery()
        {
            if (Camera.main != null) Camera.main.enabled = false;
            new GameObject("Gallery").AddComponent<GalleryPlayer>();
        }

        void Awake()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            WebGLInput.captureAllKeyboardInput = false;
#endif
            eye = new GameObject("Visitor").AddComponent<Camera>();
            eye.clearFlags = CameraClearFlags.SolidColor;
            eye.backgroundColor = new Color(.14f,.13f,.13f);
            eye.nearClipPlane = .08f;
            eye.farClipPlane = 180;
#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
            gameObject.AddComponent<DesktopVisit>().Begin(eye, Install, SetPose, () => view);
#elif UNITY_EDITOR
            LoadPreview();
#endif
        }

        [Preserve] public void Install(string json)
        {
            hall = JsonUtility.FromJson<Exhibition>(json);
            view = new HallView(transform,hall);
            Physics.SyncTransforms();
        }

        [Preserve] public void Confirm(string unused)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            if (view != null && painted.Count == hall.works.Length*2 + hall.bays.Length*2 + 2)
                GalleryReady();
#endif
        }

#if UNITY_WEBGL && !UNITY_EDITOR
        readonly System.Collections.Generic.HashSet<string> painted = new System.Collections.Generic.HashSet<string>();
#endif
        [Preserve] public void Look(string json) => SetPose(JsonUtility.FromJson<VisitorPose>(json));

        void SetPose(VisitorPose p)
        {
            eye.fieldOfView = p.fov;
            eye.transform.SetPositionAndRotation(new Vector3(p.x,p.y,-p.z),
                Quaternion.Euler(-p.pitch*Mathf.Rad2Deg,-p.yaw*Mathf.Rad2Deg,0));
        }

        [Preserve] public void Pick(string json)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            Tap tap = JsonUtility.FromJson<Tap>(json);
            Ray ray = eye.ViewportPointToRay(new Vector3(tap.x,tap.y,0));
            if (Physics.Raycast(ray,out RaycastHit hit,eye.farClipPlane) &&
                view.Target(hit.collider,out int index))
                GalleryPick(index,hit.point.x,-hit.point.z);
#endif
        }

        [Preserve] public void Paint(string json)
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            Sheet info = JsonUtility.FromJson<Sheet>(json);
            int length = checked(info.width * info.height * 4);
            var data = new byte[length];
            var buffer = GCHandle.Alloc(data,GCHandleType.Pinned);
            try
            {
                if (GalleryRead(buffer.AddrOfPinnedObject(),length)==0) throw new InvalidOperationException(info.key);
                var tex = new Texture2D(info.width,info.height,TextureFormat.RGBA32,true);
                // The bridge supplies level zero. Apply builds mip levels for distant viewing.
                tex.SetPixelData(data,0);
                tex.Apply(true,true);
                view.Paint(info.key,tex,true);
                painted.Add(info.key);
            }
            finally { buffer.Free(); }
#endif
        }

#if UNITY_EDITOR
        VisitorPose pose;
        Vector3 previous;

        void LoadPreview()
        {
            string root = System.IO.Path.Combine(Application.dataPath,"..");
            Install(System.IO.File.ReadAllText(System.IO.Path.Combine(root,"Exhibition.json")));
            for (int i=0; i<hall.works.Length; i++)
            {
                string path = System.IO.Path.Combine(root,"..","public",hall.works[i].image);
                var texture = new Texture2D(2,2,TextureFormat.RGBA32,true);
                if (texture.LoadImage(System.IO.File.ReadAllBytes(path),true))
                    view.Paint("Art"+i,texture,false);
            }
            pose = new VisitorPose {x=-1.5f,y=hall.eyeHeight,z=hall.depth/2-1.1f,yaw=-.11f,pitch=.035f,fov=61};
            SetPose(pose);
        }

        void Update()
        {
            if (pose == null) return;
            Vector3 delta = Input.mousePosition-previous;
            previous = Input.mousePosition;
            if (Input.GetMouseButton(0) || Input.GetMouseButton(1))
            {
                pose.yaw -= delta.x*.0027f;
                pose.pitch = Mathf.Clamp(pose.pitch+delta.y*.0027f,-1.18f,1.18f);
            }
            int Key(KeyCode key) => Input.GetKey(key) ? 1 : 0;
            var direction = new Vector2(Key(KeyCode.D)-Key(KeyCode.A), Key(KeyCode.W)-Key(KeyCode.S)).normalized;
            bool run = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            float step = Mathf.Min(.08f,Time.deltaTime)*2.85f*(run?1.8f:1f);
            float s = Mathf.Sin(pose.yaw), c = Mathf.Cos(pose.yaw);
            float x = pose.x+(direction.x*c-direction.y*s)*step;
            float z = pose.z-(direction.x*s+direction.y*c)*step;
            if (Installation.Walkable(hall,x,pose.z)) pose.x=x;
            if (Installation.Walkable(hall,pose.x,z)) pose.z=z;
            SetPose(pose);
        }
#endif
    }
}
