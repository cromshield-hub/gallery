using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using Gallery.Logic;

namespace Gallery.Editor
{
    [InitializeOnLoad]
    public static class GalleryPlayCheck
    {
        const string Active = "RiverGallery.Check";
        static GalleryPlayCheck()
        {
            if (SessionState.GetBool(Active,false)) EditorApplication.update += Check;
        }

        public static void Run()
        {
            EditorSceneManager.OpenScene("Assets/Hall.unity");
            SessionState.SetBool(Active,true);
            SessionState.SetFloat(Active+"Time",(float)EditorApplication.timeSinceStartup);
            EditorApplication.update -= Check;
            EditorApplication.update += Check;
            EditorApplication.EnterPlaymode();
        }

        static void CheckSelection(Transform target, Vector3 origin)
        {
            Vector3 delta = target.position - origin;
            if (!Physics.Raycast(origin,delta.normalized,out var hit,delta.magnitude+.01f) ||
                hit.collider.transform != target)
                throw new Exception("Hidden or reversed " + target.name + " from " + origin);
        }

        static void CaptureEntrance(Camera eye)
        {
            const int width = 1440, height = 900;
            var target = RenderTexture.GetTemporary(width,height,24);
            var previous = RenderTexture.active;
            var original = eye.targetTexture;
            var pixels = new Texture2D(width,height,TextureFormat.RGB24,false);
            try
            {
                eye.targetTexture = target;
                eye.Render();
                RenderTexture.active = target;
                pixels.ReadPixels(new Rect(0,0,width,height),0,0);
                pixels.Apply();
                string dir = Path.Combine(Application.dataPath,"../../build/screenshots/editor");
                Directory.CreateDirectory(dir);
                File.WriteAllBytes(Path.Combine(dir,"entrance.png"),pixels.EncodeToPNG());
                var colors = new System.Collections.Generic.HashSet<int>();
                int pink = 0;
                for (int y=0;y<height;y+=10)
                    for (int x=0;x<width;x+=10)
                    {
                        Color32 c = pixels.GetPixel(x,y);
                        colors.Add((c.r>>4)*256+(c.g>>4)*16+(c.b>>4));
                        if (c.r>245 && c.b>245 && c.g<10) pink++;
                    }
                if (colors.Count<12 || pink>width*height/10000)
                    throw new Exception("Check blank frame or shader errors in entrance.png");
            }
            finally
            {
                eye.targetTexture = original;
                RenderTexture.active = previous;
                RenderTexture.ReleaseTemporary(target);
                UnityEngine.Object.DestroyImmediate(pixels);
            }
        }

        static void Check()
        {
            try
            {
                if (EditorApplication.timeSinceStartup-SessionState.GetFloat(Active+"Time",0)>180)
                    throw new TimeoutException("Play Mode timeout");
                if (!EditorApplication.isPlaying || Time.frameCount<5) return;
                var root = GameObject.Find("Gallery").transform;
                var eye = GameObject.Find("Visitor").GetComponent<Camera>();
                if (!eye.enabled)
                    throw new Exception("Visitor camera");
                Physics.SyncTransforms();
                var plan = JsonUtility.FromJson<Gallery.Model.Exhibition>(
                    File.ReadAllText(Path.Combine(Application.dataPath,"../Exhibition.json")));
                if (Mathf.Abs(eye.transform.position.y-plan.eyeHeight)>.01f)
                    throw new Exception("Visitor height");
                int count = plan.works.Length;
                if (count == 0) throw new Exception("Empty exhibition");
                for (int i=0;i<count;i++)
                {
                    var art = root.Find("Art"+i);
                    var mat = art.GetComponent<MeshRenderer>().sharedMaterial;
                    if (!mat.shader.isSupported || mat.mainTexture == null || mat.mainTexture.width<16)
                        throw new Exception("Artwork texture "+i);
                    var work = plan.works[i];
                    var size = Installation.Fit(work,mat.mainTexture.width,mat.mainTexture.height);
                    if (Mathf.Abs(art.localScale.x-size.width)>.001f ||
                        Mathf.Abs(art.localScale.y-size.height)>.001f ||
                        Mathf.Abs(art.position.y-work.center)>.001f)
                        throw new Exception("Artwork dimensions " + work.id);
                    float z = work.z+work.facing*2;
                    if (!Installation.Walkable(plan,work.x,z))
                        throw new Exception("Unreachable artwork " + work.id);
                    var origin = new Vector3(work.x,plan.eyeHeight,-z);
                    CheckSelection(art,origin);
                    CheckSelection(root.Find("Label"+i),origin);
                }
                CaptureEntrance(eye);
                File.WriteAllText(Path.Combine(Application.dataPath,"../../build/PlayCheck.txt"),
                    "Unity "+Application.unityVersion+" Play Mode: camera, "+count+" textures, dimensions, art and label rays passed.");
                Finish(0);
            }
            catch (Exception ex) { Debug.LogException(ex); Finish(1); }
        }

        static void Finish(int code)
        {
            EditorApplication.update -= Check;
            SessionState.EraseBool(Active);
            EditorApplication.Exit(code);
        }
    }
}
