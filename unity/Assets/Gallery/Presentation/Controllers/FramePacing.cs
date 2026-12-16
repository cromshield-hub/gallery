#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        const string SyncPreference="DisplaySync";
        bool sync=true;

        void SetSync(bool enabled,bool save=false)
        {
            sync=enabled;
            Application.targetFrameRate=enabled ? -1 : 120;
            QualitySettings.vSyncCount=enabled ? 1 : 0;
            if(save)
            {
                PlayerPrefs.SetInt(SyncPreference,enabled?1:0);
                PlayerPrefs.Save();
                toast=enabled?"수직 동기화 켜짐":"수직 동기화 꺼짐   ·   120 FPS";
                toastUntil=Time.unscaledTime+2;
            }
        }
    }
}
#endif
