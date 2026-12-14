using System;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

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

        static void Check()
        {
            try
            {
                if (EditorApplication.timeSinceStartup-SessionState.GetFloat(Active+"Time",0)>180)
                    throw new TimeoutException("Play Mode timeout");
                if (!EditorApplication.isPlaying || Time.frameCount<5) return;
                var root = GameObject.Find("Gallery").transform;
                var eye = GameObject.Find("Visitor").GetComponent<Camera>();
                if (!eye.enabled || Mathf.Abs(eye.transform.position.y-1.58f)>.01f)
                    throw new Exception("Visitor camera");
                Physics.SyncTransforms();
                var plan = JsonUtility.FromJson<Gallery.Model.Exhibition>(
                    File.ReadAllText(Path.Combine(Application.dataPath,"../Exhibition.json")));
                int count = plan.works.Length;
                if (count == 0) throw new Exception("Empty exhibition");
                for (int i=0;i<count;i++)
                {
                    var art = root.Find("Art"+i);
                    var mat = art.GetComponent<MeshRenderer>().sharedMaterial;
                    if (!mat.shader.isSupported || mat.mainTexture == null || mat.mainTexture.width<16)
                        throw new Exception("Artwork texture "+i);
                    var hit = art.GetComponent<Collider>();
                    if (!hit.Raycast(new Ray(art.position-art.forward,art.forward),out _,2))
                        throw new Exception("Artwork selection "+i);
                }
                File.WriteAllText(Path.Combine(Application.dataPath,"../../build/PlayCheck.txt"),
                    "Unity "+Application.unityVersion+" Play Mode: camera, "+count+" textures and collider rays passed.");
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
