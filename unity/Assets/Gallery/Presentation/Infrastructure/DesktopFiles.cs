#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.IO;
using Gallery.Model;

namespace Gallery.Presentation
{
    internal sealed class DesktopFiles
    {
        public readonly string Folder;
        readonly string cache;
        public DesktopFiles(string dataPath, string[] arguments)
        {
            var local=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RiverGallery");
            cache=Path.Combine(local,"Chagall");
            int pack=Array.IndexOf(arguments,"-galleryPack");
            Folder=pack>=0 && pack+1<arguments.Length && Guid.TryParseExact(arguments[pack+1],"N",out var key)
                ? Path.Combine(local,"Exhibitions",key.ToString("N"))
                : Path.GetFullPath(Path.Combine(dataPath,"..","Exhibition"));
        }

        public string ReadPlan() => File.ReadAllText(Path.Combine(Folder,"plan.json"));
        public string Picture(Work work) => Path.Combine(work.original?cache:Folder,work.image);
    }
}
#endif
