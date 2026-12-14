using Gallery.Model;

namespace Gallery.Logic
{
    public sealed class Narration
    {
        public int Index { get; private set; }
        public string Track { get; private set; }
        public bool Playing { get; private set; }
        public string[] Lines { get; private set; }
        public string Caption => Lines==null ? "" : Lines[Index];

        public void Start(Work work,string name)
        {
            Track=name;
            Lines=name=="story"?work.story:name=="answer"?work.answer:work.guide;
            Index=0;
            Playing=Lines!=null && Lines.Length>0;
            if(!Playing) Lines=null;
        }

        public void Seek(int index)
        {
            if (Lines!=null && index>=0 && index<Lines.Length) Index=index;
        }

        public void Pause() => Playing=!Playing && Lines!=null;
        public void Stop() { Playing=false; Lines=null; }
        public bool Advance()
        {
            if (!Playing) return false;
            if (Index+1==Lines.Length) { Playing=false; return false; }
            Index++;
            return true;
        }
    }
}
