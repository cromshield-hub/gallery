Shader "Gallery/Exhibit" {
    Properties {
        _MainTex ("Artwork", 2D) = "white" {}
        _Color ("Finish", Color) = (1,1,1,1)
        _Frame ("Frame bounds", Vector) = (0,0,0,0)
        _FloorDepth ("Floor depth", Float) = 0
        _Shade ("Shading", Float) = 0
    }
    SubShader {
        Pass {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            struct Out { float4 pos:SV_POSITION; float2 uv:TEXCOORD0; half shade:TEXCOORD1; float3 world:TEXCOORD2; };
            sampler2D _MainTex;
            float4 _MainTex_ST;
            half4 _Color;
            half _Shade;
            float4 _Frame;
            float _FloorDepth;
            Out vert(appdata_base v) {
                Out o;
                o.pos = UnityObjectToClipPos(v.vertex);
                o.world = mul(unity_ObjectToWorld,v.vertex).xyz;
                o.uv = TRANSFORM_TEX(v.texcoord,_MainTex);
                float3 n = UnityObjectToWorldNormal(v.normal);
                o.shade = lerp(1.0, .76 + .18*abs(n.z) + .16*n.x + .23*n.y, _Shade);
                return o;
            }
            fixed4 frag(Out i) : SV_Target {
                fixed4 col = tex2D(_MainTex,i.uv) * _Color;
                clip(col.a - .35);
                float3 rgb = col.rgb * i.shade;
                if (_Frame.z > 0) {
                    float2 p = i.world.xy - _Frame.xy;
                    float2 cone = (p-float2(0,.35))/(_Frame.zw+float2(.62,.86));
                    float2 edge = abs(p+float2(0,.062))-_Frame.zw;
                    float shadow = 1-smoothstep(-.045,.09,max(edge.x,edge.y));
                    rgb *= (.84 + float3(.23,.21,.17)*exp2(-dot(cone,cone))) * (1-.34*shadow);
                }
                if (_FloorDepth > 0) {
                    // Mirror the ceiling grid analytically. No second camera on mobile.
                    float3 ray = i.world - _WorldSpaceCameraPos;
                    float2 hit = i.world.xz + ray.xz * (6.64/max(.1,-ray.y));
                    float2 grid = float2(hit.x,hit.y+_FloorDepth*.5-1)/float2(4.3,3.05);
                    float2 offset = (frac(grid+.5)-.5)*float2(4.3,3.05);
                    float glow = exp2(-dot(offset,offset)*2.6);
                    float inside = step(abs(hit.x),10.7)*step(abs(hit.y),_FloorDepth*.5);
                    float grazing = 1-saturate(-normalize(ray).y);
                    rgb += float3(1,.92,.8)*inside*glow*(.026+.09*grazing);
                }
                return fixed4(rgb,1);
            }
            ENDCG
        }
    }
}
