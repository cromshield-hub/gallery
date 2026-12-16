using System;

namespace Gallery.Model
{
    // World positions use metres and the web plan's +Z axis points toward the entrance.
    [Serializable] public sealed class Exhibition
    {
        public string title, heading, period;
        public float width, depth, eyeHeight, clearance;
        public Bay[] bays;
        public Fixture[] blocks;
        public Work[] works;
    }
}
