using Gallery.Model;
using Gallery.Logic;

namespace Gallery.ViewModels
{
    // Read-only snapshot for a single GUI pass. Narration owns the playback state.
    public readonly struct ArtworkViewModel
    {
        public readonly string Byline, Details, Caption, PlayLabel;
        public readonly int Index, Count;

        public ArtworkViewModel(Work work, Narration narration, string mode, bool canResume)
        {
            Byline = work.byline ?? work.credit;
            Details = string.IsNullOrEmpty(work.date) ? work.size : work.date+"    ·    "+work.size;
            var script = work.Script(mode);
            Index = narration.Lines == null || narration.Track != mode ? 0 : narration.Index;
            Count = script.Length;
            Caption = script[Index];
            PlayLabel = narration.Playing ? "일시정지" : narration.Lines == null ? "해설 듣기" :
                canResume ? "이어듣기" : "다시 듣기";
        }

        public string Progress => (Index+1)+" / "+Count+" 문장";
    }
}
