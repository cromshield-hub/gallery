using System;
using System.Collections.Generic;
using System.IO;
namespace Gallery.Logic
{
    // tools/christmas/desktop.mjs writes a little-endian count followed by
    // command type, six fixed-point coordinates, then RGBA for each primitive.
    public sealed class FrameTrack
    {
        readonly int[] offsets;
        readonly byte[] data;
        public FrameTrack(byte[] bytes){
            data=bytes;
            var frames=new List<int>();
            int p=0;
            while(p+2<=bytes.Length){
                frames.Add(p);
                p+=2+17*BitConverter.ToUInt16(bytes,p);
            }
            if(p!=bytes.Length || frames.Count==0)throw new InvalidDataException("Malformed motion track");
            offsets=frames.ToArray();
        }
        public void Visit(int frame,Action<byte[],int> draw){
            int p=offsets[frame%offsets.Length],count=BitConverter.ToUInt16(data,p);
            p+=2;
            for(int i=0;i<count;i++,p+=17)draw(data,p);
        }
    }
}
