using System;
namespace Gallery.Model.Animation
{
    [Serializable] public sealed class Candle { public float x,y; }
    [Serializable] public sealed class Sample { public string id; public float gain,period; }
    [Serializable] public sealed class Cue { public string id,effect; public float at,period,level,rate; }
    [Serializable] public sealed class SkateTile
    {
        public int page,u,v,w,h;
        public float x,y;
    }
    [Serializable] public sealed class IceTrack
    {
        public string effect;
        public int start,count,plate,scale;
        public float x,y,w,h;
    }
    [Serializable] public sealed class SkateSequence
    {
        public int fps,seconds,scale,pages,participants;
        public float x,y,width,height;
        public SkateTile[] tiles;
        public IceTrack[] tracks;
    }
    [Serializable] public sealed class MovingWork
    {
        public int width,height,fps,cycle;
        public string score;
        public SkateSequence glide;
        public Candle[] candles;
        public Switch[] effects;
        public Sample[] sounds;
        public Cue[] events;
    }
}
