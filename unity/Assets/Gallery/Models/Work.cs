using System;

namespace Gallery.Model
{
    [Serializable] public sealed class Work
    {
        public string id, title, image, byline;
        public bool original,animated,displayOnly;
        public float[] imageRect;
        public string credit, size, rights, source, question, date, museum;
        public string[] guide, story, answer;
        public float x, z, facing, w, h, outerW, outerH, center, mat;

        public string[] Script(string mode) => mode=="story" ? story : mode=="answer" ? answer : guide;
    }
}
