using System;
using Gallery.Model;

namespace Gallery.Logic
{
    public readonly struct Layer
    {
        public readonly float Width, Height, Depth, Offset;
        public readonly string Finish;

        public Layer(Work art, float inset, float depth, float offset, string finish)
        {
            Width = art.outerW - 2 * inset;
            Height = art.outerH - 2 * inset;
            Depth = depth;
            Offset = offset;
            Finish = finish;
        }
    }

    public static class Installation
    {
        // From the wall outward. The last layer is the reveal and paper mat.
        public static Layer[] Frame(Work art)
        {
            if (!(art.w > 0 && art.h > 0 && art.outerW >= art.w && art.outerH >= art.h &&
                  art.center - art.outerH / 2 >= .3999f && art.center + art.outerH / 2 < 4.3f))
                throw new ArgumentException("Invalid hanging size or height: " + art.id);
            return new[] {
                new Layer(art, 0, .056f, .032f, "#402e23"),
                new Layer(art, .009f, .010f, .064f, "#b59968"),
                new Layer(art, .015f, .012f, .074f, "#614b37"),
                new Layer(art, .036f, .008f, .085f, "#ddb87a"),
                new Layer(art, .047f, .006f, .091f, "#f3eee3")
            };
        }

        public static (float width, float height) Fit(Work art, int pixelsX, int pixelsY)
        {
            if (pixelsX <= 0 || pixelsY <= 0) throw new ArgumentOutOfRangeException();
            float scale = Math.Min(art.w / pixelsX, art.h / pixelsY);
            return (pixelsX * scale, pixelsY * scale);
        }

        public static bool Walkable(Exhibition hall, float x, float z)
        {
            float margin = hall.clearance;
            if (Math.Abs(x) > hall.width/2-margin || Math.Abs(z) > hall.depth/2-margin) return false;
            foreach (Fixture block in hall.blocks)
                if (Math.Abs(block.x-x) < block.w/2+margin && Math.Abs(block.z-z) < block.d/2+margin)
                    return false;
            return true;
        }
    }
}
