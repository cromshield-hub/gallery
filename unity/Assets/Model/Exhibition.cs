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

    [Serializable] public sealed class Bay
    {
        public string name, paint;
        public float z, offset;
        public int number;
    }

    [Serializable] public sealed class Fixture
    {
        public float x, z, w, d;
        public string type;
    }

    [Serializable] public sealed class Work
    {
        public string id, title, image, byline;
        public bool original;
        public float[] imageRect;
        public string credit, size, rights, source, question, date, museum;
        public string[] guide, story, answer;
        public float x, z, facing, w, h, outerW, outerH, center, mat;
    }

    [Serializable] public sealed class VisitorPose
    {
        public float x, y, z, pitch, yaw, fov;
    }
}
