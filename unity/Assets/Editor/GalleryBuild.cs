using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Gallery.Editor
{
    public static class GalleryBuild
    {
        [MenuItem("Gallery/Build Windows x64")]
        public static void Windows()
        {
            string dir = Path.GetFullPath(Path.Combine(Application.dataPath,"..","..","Windows"));
            Directory.CreateDirectory(dir);
            PlayerSettings.productName = "River Gallery";
            PlayerSettings.companyName = "River Gallery";
            PlayerSettings.SplashScreen.show = false;
            PlayerSettings.enableFrameTimingStats = false;
            PlayerSettings.fullScreenMode = FullScreenMode.FullScreenWindow;
            PlayerSettings.resizableWindow = true;
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone,ScriptingImplementation.Mono2x);
            var report = BuildPipeline.BuildPlayer(new[] {"Assets/Hall.unity"},Path.Combine(dir,"RiverGallery.exe"),
                BuildTarget.StandaloneWindows64,BuildOptions.None);
            if (report.summary.result != BuildResult.Succeeded)
                throw new BuildFailedException(report.summary.result.ToString());
        }

        [MenuItem("Gallery/Build Web")]
        public static void Web()
        {
            const string scene = "Assets/Hall.unity";
            string output = Path.GetFullPath(Path.Combine(Application.dataPath,"..","..","build","Unity"));
            Directory.CreateDirectory(output);
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
            PlayerSettings.WebGL.nameFilesAsHashes = false;
            PlayerSettings.productName = "River Gallery";
            var report = BuildPipeline.BuildPlayer(new[] { scene },output,BuildTarget.WebGL,BuildOptions.None);
            if (report.summary.result != BuildResult.Succeeded)
                throw new BuildFailedException(report.summary.result.ToString());
        }
    }
}
