#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System.IO;
using System.IO.Compression;
using Gallery.Logic;

namespace Gallery.Presentation
{
    internal static class MotionFiles
    {
        public static FrameTrack Track(string path){
            using(var file=File.OpenRead(path))
            using(var stream=new GZipStream(file,CompressionMode.Decompress))
            using(var raw=new MemoryStream()){
                stream.CopyTo(raw);
                return new FrameTrack(raw.ToArray());
            }
        }
    }
}
#endif
