let q0=2;try{const q=localStorage.getItem("look-q");if(q!==null&&q>=0&&q<=3)q0=+q}catch{}if(/^#q[0123]$/.test(location.hash))q0=+location.hash[2];const BODY=`
precision highp float; precision highp sampler2DShadow; precision highp sampler2DArray; precision highp samplerCube;
uniform sampler2DShadow shStatic, shMac; uniform mat4 mStatic, mMac; uniform vec3 sunDir, sunCol, glowPos, glowCol, camP, macF, macU; uniform float wetM, dirtM, gust, cldK; uniform sampler2D cldT; uniform float time, exposure, waveK;
uniform sampler2DArray waveTex; uniform samplerCube envA, envB; uniform float envMix, envMax, fogOn, open; uniform sampler2D skyTex; uniform vec2 skyRot; uniform vec4 occ[8];
uniform vec2 wGain; uniform sampler2D zoneT; uniform vec4 zoneR; uniform vec3 wSig, wAmb, wAmbA, wAmbB, wTint, hazeC, cldV; uniform vec4 hazeP, airV; uniform vec2 windV; uniform sampler2D rvT; uniform vec4 rvB, rvY; uniform float camW; uniform vec4 dryA; uniform vec3 dryN;      // コースごとの数値。中身は looks.js
#define SIG wSig            // 水が1mごとに奪う赤・緑・青
float sat(float x){ return clamp(x, 0., 1.); }
// 空の川（river.js）。横のずれ、中心の高さ、太さ、道のりの位置。川が無い所では太さが負
vec4 rvAt(vec3 p){ if (p.y < rvY.y || p.y > rvY.z) return vec4(-1.); vec2 q = (p.xz - rvB.xy) * rvB.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec4(-1.); return textureLod(rvT, q, 0.); }
float rvD(vec3 p){ vec4 m = rvAt(p); return m.b < 0. ? -40. : m.b - length(vec3(m.r, p.y - m.g, max(max(-m.a, m.a - rvY.w), 0.))); }
// 門が水を止めている所。dryA=門の中心と、効かせるか(w)。dryN=門の先へ向かう向き。カメラと p を結ぶ線が門の輪を通るなら、門の先は乾いていて、手前は水の中
bool dryG(vec3 p, out vec3 q){ float a = dot(camP - dryA.xyz, dryN), b = dot(p - dryA.xyz, dryN); q = camP; if (a * b >= 0.) return false; q = mix(camP, p, a / (a - b)); vec3 e = q - dryA.xyz; return dot(e, e) < 225.; }
bool dry(vec3 p){ if (dryA.w < .5) return false; vec3 q; return (dryG(p, q) ? dot(p - dryA.xyz, dryN) : dot(camP - dryA.xyz, dryN)) > 0.; }
// p までの視線のうち、水の中を通る長さ
float wetL(vec3 p){ vec3 q; bool in_ = dot(camP - dryA.xyz, dryN) > 0., g = dryG(p, q); return g ? distance(q, in_ ? p : camP) : in_ ? 0. : distance(p, camP); }
// 水面からの深さ。水の外なら負
float dep(vec3 p){ if (dry(p)) return -40.; return rvY.z < rvY.y ? -p.y : max(-p.y, rvD(p)); }
float lum(vec3 c){ return dot(c, vec3(.3, .6, .1)); }
// 白い泡や煙が飛ばないよう、画面での明るさに上限をつける
vec3 cap(vec3 c, float m){ float l = lum(c) * exposure + 1e-4; return c * m * (1. - exp(-l / m)) / l; }
vec4 wave(vec2 p, float t){ float f = fract(t) * 32., a = floor(f); return mix(texture(waveTex, vec3(p, a)), texture(waveTex, vec3(p, mod(a + 1., 32.))), f - a); }
#if defined(ULTRA) && !defined(attribute)
uniform float jit;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
// 円盤状に8点。点の向きを画素とコマごとに回し、前のコマと重ねてなめらかにする
float disk(sampler2DShadow t, vec3 q, vec2 e){ float a = (ign(gl_FragCoord.xy) + jit * .618034) * 6.2832, s = 0.; for (int i = 0; i < 8; i++){ float th = float(i) * 2.39996 + a; s += texture(t, vec3(q.xy + e * sqrt((float(i) + .5) / 8.) * vec2(cos(th), sin(th)), q.z)); } return s * .125; }
#endif
// 流れる雲の影。機体のまわりだけは少し明るく残す
float cldS(vec3 p){ if (open < .5 || cldK < .01) return 1.; vec2 q = p.xz - sunDir.xz / sunDir.y * p.y - cldV.xy * time; float n = textureLod(cldT, q / 1100., 0.).r * .62 + textureLod(cldT, q / 760. + .3, 0.).g * .38; vec3 d = p - glowPos; return mix(1., mix(cldV.z, 1., max(smoothstep(.60, .46, n), .38 * exp(-dot(d, d) * .012))), cldK); }
float shS0(vec3 p, float soft){ vec3 q = (mStatic * vec4(p, 1.)).xyz * .5 + .5; if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return open < .5 ? 0. : 1.;
  if (soft < .5) return texture(shStatic, vec3(q.xy, q.z - .0004));
#if defined(ULTRA) && !defined(attribute)
  return disk(shStatic, q - vec3(0., 0., .0005), vec2(2.1) / vec2(textureSize(shStatic, 0)));
#endif
  vec2 e = vec2(1.1) / vec2(textureSize(shStatic, 0)); float s = 0.; for (int i = 0; i < 4; i++) s += texture(shStatic, vec3(q.xy + e * vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.), q.z - .0005)); return s * .25; }
float shM(vec3 p){ vec3 q = (mMac * vec4(p, 1.)).xyz * .5 + .5; vec2 d = abs(q.xy - .5); if (max(d.x, d.y) > .49 || q.z > 1.) return 1.;
#if defined(ULTRA) && !defined(attribute)
  return disk(shMac, q - vec3(0., 0., .0016), vec2(2.6) / vec2(textureSize(shMac, 0)));
#endif
  vec2 e = vec2(.9) / vec2(textureSize(shMac, 0)); float s = 0.; for (int i = 0; i < 4; i++) s += texture(shMac, vec3(q.xy + e * vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.), q.z - .0016)); return s * .25; }
// 屋外の空。写真から太陽を除いたものに、太陽の円盤を足す。地平線の下は、かすんだ海の色へ落とす
float shS(vec3 p, float soft){ return shS0(p, soft) * (soft > .5 ? cldS(p) : 1.); }
vec3 skyAt(vec3 d, float lod){ float el = asin(clamp(d.y, 0., 1.)) * .63662, uu = atan(d.x, d.z) * .159155 + skyRot.x; vec3 c = exp2(textureLod(skyTex, vec2(uu, pow(el, 1.3) * .985 + .004), lod).rgb * 8. - 5.) * skyRot.y; return c * mix(vec3(1.), vec3(.55, .60, .66), smoothstep(0., -.35, d.y)); }
vec3 sunDisc(vec3 d){ float m = dot(d, sunDir); return sunCol * (smoothstep(.99994, .99998, m) * 220. + pow(sat(m), 1400.) * 1.6 + pow(sat(m), 90.) * .10); }
vec3 haze(vec3 c, vec3 rd, float dist){ if (open < .5) return c; float y = max(camP.y, 1.), k = hazeP.x * exp(-y * hazeP.y) * mix(1., .45, sat(rd.y * 4.)); vec3 f = 1. - exp(-max(dist - hazeP.z, 0.) * k * airV.rgb); bool aw = airV.w > 0.; vec3 h = normalize(vec3(rd.x, aw ? max(rd.y, .035) : .035, rd.z)); return mix(c, skyAt(h, aw ? 4. : 5.) * (aw ? mix(.82 * hazeC, vec3(1.), f * f * f) : .82 * hazeC) + sunCol * (pow(sat(dot(rd, sunDir)), 24.) * hazeP.w + pow(sat(dot(rd, sunDir)), 4.) * airV.w), f); }
// 水面の波で屈折した光の網目
float caustic(vec3 p){ float d = max(dep(p), 0.); vec2 q = p.xz + sunDir.xz / sunDir.y * d; float a = wave(q / 7., time / 5.2).a, b = wave(q.yx / 11. + .37, time / 6.7 + .4).a; float c = a * a * 6. * .6 + b * b * 6. * .4; c = c * (.55 + .75 * c); return mix(1., c, sat(d * .6) * (1. - sat((d - 6.) / 40.) * .6)); }
vec3 sunAt(vec3 p){ float d = dry(p) ? 0. : max(-p.y, 0.) / sunDir.y; if (rvY.z > rvY.y) d = max(d, rvD(p) * 1.2); return sunCol * exp(-SIG * d * .55); }
// 場所ごとの性質の地図(真上から見た絵)。r=水中の明るさ g=水面が空に開いている度合い b=天井に映る水面の照り返し
vec4 zoneAt(vec3 p){ return textureLod(zoneT, (p.xz - zoneR.xy) * zoneR.zw, 0.); }
vec3 waterAmb(vec3 p){ if (open > .5) return wAmb * exp(min(p.y, 0.) * .03); vec4 z = zoneAt(p); return mix(wAmbA, wAmbB, z.r) * exp(p.y * .022 * (1. - z.g)); }
float D(float nh, float a){ float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.1416 * d * d); }
float Vis(float nl, float nv, float a){ return .5 / max(1e-4, mix(2. * nl * nv, nl + nv, a)); }
vec3 Fs(vec3 f0, float vh){ return f0 + (1. - f0) * pow(1. - vh, 5.); }
vec3 envBRDF(vec3 f0, float r, float nv){ vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 ab = vec2(-1.04, 1.04) * a + q.zw; return f0 * ab.x + ab.y; }
vec3 env(vec3 d, float r){ float l = envMax * sqrt(r) * .92; return mix(textureLod(envA, d, l).rgb, textureLod(envB, d, l).rgb, envMix); }
vec3 envDiff(vec3 n){ float l = envMax - 1.6; return mix(textureLod(envA, n, l).rgb, textureLod(envB, n, l).rgb, envMix); }
float macAO(vec3 p, vec3 n){ float o = 1.; for (int i = 0; i < 8; i++){ vec3 v = occ[i].xyz - p; float d2 = dot(v, v), r2 = occ[i].w * occ[i].w; if (d2 < r2 * 30.) o *= 1. - sat(dot(n, v) / sqrt(d2) * .8 + .2) * min(r2 / d2, .8); } return o; }
vec3 fogFwd(vec3 c, vec3 p){ if (fogOn > .5 && dryA.w > .5) { float l = wetL(p); return c * exp(-SIG * l) + waterAmb(p) * (1. - exp(-(SIG * .35 + .013) * l)); } float dq = dep(p); if (fogOn < .5 || dq <= 0.) return c; float d = distance(p, camP); if (camW < .5) d = p.y < 0. ? d * -p.y / max(camP.y - p.y, .01) : min(d, dq * 1.5); vec3 T = exp(-SIG * d); return c * T + waterAmb(p) * (1. - exp(-(SIG * .35 + .013) * d)); }
`;export let QUALITY=q0,COMMON="";export function setQuality(q){QUALITY=q;COMMON=(q===3?"#define ULTRA\n":"")+BODY}setQuality(q0);export const NOISE=`
float h12(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 o = vec2(37., 17.); float a = 0.; for (int k = 0; k < 2; k++){ vec2 q = i.xy + o * (i.z + float(k)); float v = mix(mix(h12(q), h12(q + vec2(1., 0.)), f.x), mix(h12(q + vec2(0., 1.)), h12(q + 1.), f.x), f.y); a += v * (k == 0 ? 1. - f.z : f.z); } return a; }
`;
