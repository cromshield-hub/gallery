using System;

namespace Gallery.Model.Animation
{
    [Serializable] public sealed class Shape { public string id; public int[] bounds; }
    [Serializable] public sealed class Switch { public string id,label,parent; public bool enabled; }
    [Serializable] public sealed class Run { public float start,step,endX,jump; public int count; }
    [Serializable] public sealed class LivingPlan { public Shape[] shapes; public Switch[] effects; public Run[] runs; }
    [Serializable] public sealed class Curve { public string id; public int period; public float[] keys; }
    [Serializable] public sealed class MotionTrackSet { public Curve[] tracks; }
}
