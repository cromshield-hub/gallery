Shader "Gallery/Exhibit" {
    Properties {
        _MainTex ("Artwork", 2D) = "white" {}
        _Color ("Finish", Color) = (1,1,1,1)
        _Shade ("Shading", Float) = 0
    }
    SubShader {
        Pass {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            struct Out { float4 pos:SV_POSITION; float2 uv:TEXCOORD0; half shade:TEXCOORD1; };
            sampler2D _MainTex;
            float4 _MainTex_ST;
            half4 _Color;
            half _Shade;
            Out vert(appdata_base v) {
                Out o;
                o.pos = UnityObjectToClipPos(v.vertex);
                o.uv = TRANSFORM_TEX(v.texcoord,_MainTex);
                float3 n = UnityObjectToWorldNormal(v.normal);
                o.shade = lerp(1.0, .76 + .18*abs(n.z) + .16*n.x + .23*n.y, _Shade);
                return o;
            }
            fixed4 frag(Out i) : SV_Target {
                fixed4 col = tex2D(_MainTex,i.uv) * _Color;
                clip(col.a - .35);
                return fixed4(col.rgb * i.shade,1);
            }
            ENDCG
        }
    }
}
