#if UNITY_STANDALONE_WIN && !UNITY_EDITOR
using System;
using System.Collections;
using UnityEngine;

namespace Gallery.Presentation
{
    internal sealed partial class DesktopVisit
    {
        const string SyncPreference="DisplaySync";
        bool sync=true,monitoring;
        readonly FrameTiming[] timing=new FrameTiming[1];
        readonly double[] frameHistory=new double[512];
        int historyCount;
        double previousTime;
        string summary="";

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
            historyCount=frames=0;
            previousTime=Time.realtimeSinceStartupAsDouble;
            startTime=Time.realtimeSinceStartup;
        }

        static double Percentile(double[] sorted,int n,double quantile) =>
            n==0 ? 0 : sorted[Math.Max(0,(int)Math.Ceiling(n*quantile)-1)];

        // Sample wall time once per frame. VSync waits are intentionally included.
        void ObserveFrames()
        {
            if(!stats) { monitoring=false; return; }
            double now=Time.realtimeSinceStartupAsDouble;
            if(!monitoring)
            {
                monitoring=true;
                historyCount=frames=0;
                previousTime=now;
                startTime=(float)now;
            }
            else if(historyCount<frameHistory.Length)
                frameHistory[historyCount++]=(now-previousTime)*1000;
            previousTime=now;
            frames++;
            double elapsed=now-startTime;
            if(elapsed<1 || historyCount==0) return;
            Array.Sort(frameHistory,0,historyCount);
            double p99=Percentile(frameHistory,historyCount,.99);
            double hz=Screen.currentResolution.refreshRateRatio.value;
            summary=$"{frames/elapsed:F0} FPS     {hz:F0} Hz     P99  {p99:F1} ms     "+(sync?"VSync":"120 제한");
            historyCount=frames=0;
            startTime=(float)now;
        }

        IEnumerator MeasureWalk(bool enabled)
        {
            Home();
            SetSync(enabled);
            double hz=Screen.currentResolution.refreshRateRatio.value;
            double budget=1000/(enabled && hz>0?hz:120);
            const int capacity=4096;
            var samples=new double[capacity];
            var gpu=new double[capacity];
            var cpu=new double[capacity];
            var jitter=new double[capacity];
            bool timings=FrameTimingManager.IsFeatureEnabled();
            double warm=Time.realtimeSinceStartupAsDouble;
            while(Time.realtimeSinceStartupAsDouble-warm<.7)
            {
                if(timings) FrameTimingManager.CaptureFrameTimings();
                yield return null;
            }
            int n=0,g=0,c=0,missed=0;
            double start=Time.realtimeSinceStartupAsDouble,previous=start,now=start;
            while(now-start<4 && n<capacity)
            {
                float t=(float)((now-start)/4);
                pose.z=hall.depth/2-.93f-t*3.3f;
                pose.yaw=-.085f+.56f*(1-Mathf.Cos(t*Mathf.PI))*.5f;
                look(pose);
                if(timings) FrameTimingManager.CaptureFrameTimings();
                yield return null;
                now=Time.realtimeSinceStartupAsDouble;
                double delta=(now-previous)*1000;
                samples[n]=delta;
                if(delta>budget*1.5) missed++;
                if(n>0) jitter[n-1]=Math.Abs(delta-samples[n-1]);
                previous=now;
                if(timings && FrameTimingManager.GetLatestTimings(1,timing)>0)
                {
                    if(timing[0].gpuFrameTime>0) gpu[g++]=timing[0].gpuFrameTime;
                    if(timing[0].cpuMainThreadFrameTime>0) cpu[c++]=timing[0].cpuMainThreadFrameTime;
                }
                n++;
            }
            Array.Sort(samples,0,n);
            Array.Sort(jitter,0,n-1);
            Array.Sort(gpu,0,g);
            Array.Sort(cpu,0,c);
            Debug.Log(FormattableString.Invariant($"Walk VSync={enabled} refresh={hz:F2}Hz {Screen.width}x{Screen.height} MSAA={QualitySettings.antiAliasing} frames={n} fps={n/(now-start):F2} median={Percentile(samples,n,.5):F2}ms p95={Percentile(samples,n,.95):F2}ms p99={Percentile(samples,n,.99):F2}ms max={samples[n-1]:F2}ms jitter95={Percentile(jitter,n-1,.95):F2}ms long={missed} gpuSamples={g} gpu95={Percentile(gpu,g,.95):F2}ms main95={Percentile(cpu,c,.95):F2}ms"));
        }
    }
}
#endif
