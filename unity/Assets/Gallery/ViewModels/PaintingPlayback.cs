using System;
using System.Collections.Generic;
using Gallery.Model.Animation;

namespace Gallery.ViewModels
{
    public sealed class PaintingPlayback
    {
        public readonly MovingWork Plan;
        public readonly Dictionary<string,bool> Enabled=new Dictionary<string,bool>();
        public readonly float[] Volume={.72f,.62f,.76f,1f};
        public bool Held,Original;
        public double Seconds {get; private set;}
        double last;
        public PaintingPlayback(MovingWork plan,double now){
            Plan=plan;
            foreach(var e in plan.effects)Enabled.Add(e.id,e.enabled);
            last=now;
        }
        public bool On(string id)=>Enabled.TryGetValue(id,out bool enabled)&&enabled;
        public bool Running=>!Held&&!Original;
        public void Advance(double now,Action<Cue> emit){
            double delta=Math.Max(0,now-last);
            last=now;
            if(!Running)return;
            double start=Seconds;
            Seconds+=delta;
            foreach(var cue in Plan.events){
                if(!string.IsNullOrEmpty(cue.effect)&&!On(cue.effect))continue;
                if(cue.effect=="chase"&&!On("dog"))continue;
                double k=Math.Ceiling((start-cue.at)/cue.period);
                if(cue.at+k*cue.period<Seconds)emit(cue);
            }
        }
    }
}
