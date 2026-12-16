Shader "Gallery/MovingPainting" {
    Properties { _MainTex ("Plate", 2D) = "white" {} }
    SubShader {
        Cull Off ZWrite Off ZTest Always
        Pass {
            CGPROGRAM
            #pragma target 3.0
            #pragma vertex vert_img
            #pragma fragment frag
            #include "UnityCG.cginc"
            sampler2D _MainTex;
            float4 _Region[32], _Shift[32];
            int _Count, _Respond;
            sampler2D _Crowd, _Movement;
            float4 _Rhythm;
            fixed4 frag(v2f_img i) : SV_Target {
                float2 uv=i.uv;
                for(int k=0;k<_Count;k++){
                    float2 p=(uv-_Region[k].xy)*_Region[k].zw;
                    uv-=_Shift[k].xy*(1-smoothstep(.12,1,dot(p,p)));
                }
                if(_Respond){
                    float4 field=tex2Dlod(_Crowd,float4(uv.x,1-uv.y,0,0));
                    float x=(field.r*255-.5)*_Rhythm.z;
                    float4 cue=(tex2Dlod(_Movement,float4(x,_Rhythm.w,0,0))*255-128)/48;
                    float dx=cue.x*(1-.62*field.b);
                    float dy=lerp(cue.y,cue.z,field.b)+cue.w*(field.a*255-128)/48;
                    uv+=float2(-dx,dy)*_Rhythm.xy*field.g;
                }
                return tex2D(_MainTex,uv);
            }
            ENDCG
        }
    }
}
