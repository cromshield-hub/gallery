Shader "Gallery/Interior" {
    Properties {
        _MainTex ("Image", 2D) = "white" {}
        _Color ("Material", Color) = (1,1,1,1)
        _Contact ("Occlusion", 2D) = "black" {}
        _Frame ("Frame", Vector) = (0,0,0,0)
        _Hall ("Dimensions", Vector) = (25.5,55,0,0)
        _Kind ("Finish", Float) = 0
        _FloorDepth ("Floor", Float) = 0
        _Ceiling ("Soffit", Float) = 0
        _Shade ("Solid", Float) = 0
    }
    SubShader {
        Pass {
            CGPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #include "UnityCG.cginc"
            sampler2D _MainTex, _Contact, _Mirror;
            float4 _Color,_Frame,_Hall,_MainTex_ST;
            float _Kind,_FloorDepth,_Ceiling,_Polish;
            struct Surface {
                float4 pos:SV_POSITION;
                float3 p:TEXCOORD0;
                float3 n:TEXCOORD1;
                float2 uv:TEXCOORD2;
                float4 screen:TEXCOORD3;
            };
            Surface vert(appdata_base v) {
                Surface o;
                o.pos=UnityObjectToClipPos(v.vertex);
                o.screen=ComputeScreenPos(o.pos);
                o.p=mul(unity_ObjectToWorld,v.vertex).xyz;
                o.n=UnityObjectToWorldNormal(v.normal);
                o.uv=TRANSFORM_TEX(v.texcoord,_MainTex);
                return o;
            }
            float hash(float2 p) {
                float3 q=frac(p.xyx*float3(.1031,.1030,.0973));
                q+=dot(q,q.yzx+33.33);
                return frac((q.x+q.y)*q.z);
            }
            float noise(float2 uv) {
                float2 p=floor(uv), f=frac(uv);
                f=f*f*(3-2*f);
                return lerp(lerp(hash(p),hash(p+float2(1,0)),f.x),
                            lerp(hash(p+float2(0,1)),hash(p+1),f.x),f.y);
            }
            float lineAA(float pos,float period,float radius) {
                float aa=max(fwidth(pos),.0001);
                return saturate((radius-abs(frac(pos/period+.5)-.5)*period)/aa+.5)*saturate(radius*2/aa);
            }
            float3 stone(Surface i,float3 V) {
                float2 p=i.p.xz;
                float2 uv=float2(p.x,-p.y)/_Hall.xy+.5;
                float ao=tex2D(_Contact,uv).r;
                float cloud=noise(p*.95)*.5+noise(p*4.5)*.3+noise(p*25)*.2;
                float grains=hash(floor(p*340))-.5;
                float seams=max(lineAA(p.x,1.6,.0026),lineAA(p.y,1.6,.0026));
                float tile=hash(floor(p/1.6));
                float3 base=float3(.46,.445,.428)*(.82+.21*cloud+.047*tile+.045*grains-.32*seams);
                float lane=exp2(-.72*pow(abs(abs(p.x)-2.15),2.0));
                base*=.92+.13*lane;
                float2 st=i.screen.xy/i.screen.w;
                float grazing=1-saturate(V.y);
                float3 reflection=float3(.55,.53,.51);
                if (_Polish>.5) {
                    st+=(cloud-.5)*float2(.008,.018)+grains*.0018;
                    reflection=tex2Dlod(_Mirror,float4(st,0,2.3+cloud*1.6)).rgb;
                }
                float3 color=lerp(base,reflection,.1+.36*grazing*grazing);
                color+=max(0,reflection-.74)*float3(.36,.30,.23);
                return color*(1-.79*ao);
            }
            float4 frag(Surface i) : SV_Target {
                float3 N=normalize(i.n);
                float3 V=normalize(_WorldSpaceCameraPos-i.p);
                if(_FloorDepth>0) return float4(stone(i,V),1);
                if(_Ceiling>0) {
                    float2 p=i.p.xz;
                    float bars=lineAA(p.x,.13,.013);
                    float rails=lineAA(p.y,1.525,.018);
                    float spill=exp2(-2*pow(abs(abs(p.x)-2.15),2.0));
                    return float4(_Color.rgb*(.45+bars*.59+rails*.32)+spill*float3(.26,.24,.2),1);
                }
                float4 tex=tex2D(_MainTex,i.uv)*_Color;
                clip(tex.a-.38);
                if(_Kind==1) return float4(tex.rgb*(1-.065*pow(length(i.uv-.5),2)),1);
                if(_Kind==2) return float4(tex.rgb,1);
                if(_Kind==5) return float4(1,.966,.883,1);
                float h=i.p.y;
                float2 wall=i.p.xy+float2(i.p.z*.7,0);
                float grain=hash(floor(wall*300))-.5;
                float wash=.74+.13*N.y+.04*N.x+.02*N.z+.09*saturate(h/3);
                wash+=.07*noise(wall*.51)+.025*grain;
                wash-=.23*exp2(-h*6)+.10*exp2(-abs(h-7)*3);
                if(_Frame.z>0) {
                    float2 p=i.p.xy-_Frame.xy;
                    float2 q=(p-float2(0,.33))/(_Frame.zw+float2(.62,.8));
                    float cone=exp2(-1.45*dot(q,q));
                    float2 edge=abs(p+float2(.016,.09))-_Frame.zw;
                    float dist=max(edge.x,edge.y);
                    float shade=.33*(1-smoothstep(-.01,.065,dist))+.17*(1-smoothstep(-.1,.26,dist));
                    float2 tag=abs(p-float2((_Frame.z+.36)*-sign(N.z),1.28-_Frame.y))-float2(.195,.098);
                    shade+=.25*(1-smoothstep(-.01,.022,max(tag.x,tag.y)));
                    float3 lit=tex.rgb*(wash-.064+float3(.355,.317,.251)*cone);
                    return float4(lit*(1-shade),1);
                }
                float3 rgb=tex.rgb*wash;
                float cove=exp2(-1.8*abs(h-6.55)-.8*abs(abs(i.p.x)-_Hall.x*.5));
                rgb+=float3(.32,.27,.19)*cove;
                float aisle=exp2(-1.4*abs(abs(i.p.x)-2.15)-.8*abs(h-4.3));
                rgb+=float3(.13,.12,.10)*aisle;
                if (_Kind==4) {
                    float2 wood=float2(i.p.x+i.p.z*.7,h+i.p.z*.28);
                    float knots=noise(wood*float2(2,10));
                    float striation=noise(wood*float2(3,190)+knots*3);
                    rgb*=.79+.21*knots+.25*striation;
                }
                if (_Kind==3 || _Kind==4) {
                    float3 R=reflect(-V,N);
                    float shine=pow(saturate(dot(R,normalize(float3(.2,1,-.35)))),10);
                    rgb+=float3(1,.9,.69)*(_Kind==3?.44:.095)*(shine+.48*pow(1-saturate(dot(V,N)),4));
                }
                return float4(rgb,1);
            }
            ENDCG
        }
    }
}
