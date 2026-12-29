import{decode}from"./codec.js";import ALIAS from"./alias.js";import*as THREE from"three";import{LOOKS,look,apply}from"./looks.js";import{noiseTex}from"./kit.js";import{COMMON,NOISE}from"./glsl.js";const noShadow=()=>{const t=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);t.compareFunction=THREE.LessEqualCompare;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};const flat=(d,w=1,h=1)=>{const t=new THREE.DataTexture(d,w,h);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t},NOSH=noShadow(),NOZONE=flat(new Uint8Array(4));export const U={shStatic:{value:NOSH},shMac:{value:null},mStatic:{value:new THREE.Matrix4().makeScale(0,0,0).setPosition(9,9,9)},mMac:{value:new THREE.Matrix4},sunDir:{value:new THREE.Vector3},sunCol:{value:new THREE.Color(4.3,3.8,3.15)},glowPos:{value:new THREE.Vector3},glowCol:{value:new THREE.Color(0,0,0)},camP:{value:new THREE.Vector3},time:{value:0},exposure:{value:1},waveK:{value:1},waveTex:{value:null},envA:{value:null},envB:{value:null},envMix:{value:0},envMax:{value:6},fogOn:{value:0},open:{value:0},vegK:{value:1},skyTex:{value:null},skyRot:{value:new THREE.Vector2(0,2.6)},clipY:{value:-1e4},gTint:{value:Array.from({length:7},()=>new THREE.Vector4(1,1,1,0))},gRough:{value:[1,1,1,1,1,1,1]},grTop:{value:new THREE.Vector4},dryA:{value:new THREE.Vector4},dryN:{value:new THREE.Vector3(0,0,1)},rvT:{value:NOZONE},rvB:{value:new THREE.Vector4(0,0,1,1)},rvY:{value:new THREE.Vector4(0,1,-1,0)},camW:{value:0},dustC:{value:new THREE.Vector3(.62,.49,.33)},bitsC:{value:new THREE.Vector4(1,1,1,0)},zoneT:{value:NOZONE},zoneR:{value:new THREE.Vector4(0,0,1,1)},litSky:{value:new THREE.Vector3(1,1,1)},litSun:{value:new THREE.Vector3(1,1,1)},litLamp:{value:new THREE.Vector3(1,1,1)},jit:{value:0},wGain:{value:new THREE.Vector2(1,1)},macF:{value:new THREE.Vector3(0,0,1)},wetM:{value:0},macU:{value:new THREE.Vector3(0,1,0)},dirtM:{value:0},gust:{value:0},cldK:{value:0},cldT:{value:noiseTex()},wSig:{value:new THREE.Vector3},wAmb:{value:new THREE.Vector3},wAmbA:{value:new THREE.Vector3},wAmbB:{value:new THREE.Vector3},wTint:{value:new THREE.Vector3},hazeC:{value:new THREE.Vector3(1,1,1)},cldV:{value:new THREE.Vector3},hazeP:{value:new THREE.Vector4},airV:{value:new THREE.Vector4(1,1,1,0)},motV:{value:new THREE.Vector4(1,1,0,1)},grA:{value:new THREE.Vector4(1,1,1,1)},grB:{value:new THREE.Vector4(1,1,1,1)},windV:{value:new THREE.Vector2(.86,.51)},occ:{value:Array.from({length:8},()=>new THREE.Vector4(0,-999,0,.1))}};export const own={lm:{value:null},lmw:{value:null},tileD:{value:null},tileN:{value:null},scanD:{value:null},scanN:{value:null},rockD:{value:null},rockN:{value:null},tileH:{value:null}};export const VERT=`
#ifdef TUBE
in vec4 mk; out vec2 vL; out vec2 vK;
#else
in vec4 lc; in vec4 lw; out vec3 vC, vW; flat out int vM;
#ifdef SPLIT
in vec4 lcS, lwS, lcE, lwE; uniform vec3 litSky, litSun, litLamp;
#endif
#endif
#ifdef SCAN
out vec2 vU;
#endif
#ifdef WORLD
in float pw, nw; out vec3 vX; out vec2 vH;
#ifndef INST
in vec2 hz;
#endif
#endif
#ifdef INST
in vec4 ip, iq, il; flat out float vF; vec3 rq(vec3 p){ return p + 2. * cross(iq.xyz, cross(iq.xyz, p) + iq.w * p); }
#elif defined(WORLD)
in float lk; flat out float vG;
#endif
out vec3 wp, wn;
void main(){
#ifdef INST
 vec4 p = vec4(ip.xyz + rq((modelMatrix * vec4(position, 1.)).xyz * ip.w), 1.); wp = p.xyz; wn = rq(normal);
 vC = exp2(il.rgb * 16. - 10.) * (.6 + .4 * wn.y); vW = vec3(1. / 3.); float il8 = floor(il.a / 8.), ila = il.a - il8 * 8.; vF = il8 / 32.; vM = int(ila); { float f = fract(ila); vH = vec2(0., step(.985, f)); vX = vec3(0., .5, f * 1.02 * (1. - vH.y)); }
#else
 vec4 p = modelMatrix * vec4(position, 1.); wp = p.xyz; wn = normal;
#ifdef WORLD
 vX = vec3(lw.a, pw, nw); vH = hz; vG = lk;
#endif
#ifdef TUBE
 vL = uv; vK = mk.xy;
#else
 vC = exp2(lc.rgb * 16. - 10.); vW = lw.rgb; vM = int(lc.a * 255. + .5); if (vM == 8) vM = 0;
#ifdef SPLIT
 { vec3 a = vC * litSky, b = exp2(lcS.rgb * 16. - 10.) * litSun, c = exp2(lcE.rgb * 16. - 10.) * litLamp; float x = dot(a, vec3(.3, .6, .1)), y = dot(b, vec3(.3, .6, .1)), z = dot(c, vec3(.3, .6, .1)); vC = a + b + c; vW = (vW * x + lwS.rgb * y + lwE.rgb * z) / max(x + y + z, 1e-6); }
#endif
#endif
#endif
#ifdef SCAN
 vU = uv;
#endif
 gl_Position = projectionMatrix * viewMatrix * p; }`;export const FRAG=()=>COMMON+NOISE+`
uniform sampler2DArray tileD, tileN, scanD, scanN; uniform sampler2D lm, lmw;
#ifdef SPLIT
uniform sampler2D lmS, lmwS, lmE, lmwE; uniform vec3 litSky, litSun, litLamp;
#endif
 uniform float clipY;
in vec3 wp, wn; out vec4 o;
#ifdef INST
flat in float vF;
#elif defined(WORLD)
flat in float vG; uniform vec2 lodR;
#endif
// 地面の色替え（looks.js の ground）。0岩 1草 2道 3浜 4洞窟の岩 5水底の砂 6立体の岩
uniform vec4 grTop; uniform vec4 gTint[7]; uniform float gRough[7]; void gCol(inout vec3 a, int i, float w){ vec4 t = gTint[i]; if (t.a > 0. && w > 0.) a = mix(a, min(vec3(dot(a, vec3(.3, .6, .1))) * t.rgb, .92), t.a * w); }
#ifdef TUBE
in vec2 vL; in vec2 vK;
#else
in vec3 vC, vW; flat in int vM;
#endif
#ifdef SCAN
in vec2 vU;
#endif
#ifdef WORLD
in vec3 vX; in vec2 vH;
// 日なたかどうか: 近くは毎回描く影の絵、遠くは焼いておいた値
float sunV(vec3 p){ vec3 q = (mStatic * vec4(p, 1.)).xyz * .5 + .5; vec2 e = abs(q.xy - .5) * 2.; float k = q.z > 1. || q.z < 0. ? 0. : smoothstep(1., .86, max(e.x, e.y)); return (k > 0. ? mix(sat(vX.z), shS0(p, 1.), k) : sat(vX.z)) * cldS(p); }
#else
#define sunV(p) shS(p, 1.)
#endif
#ifndef HZL
#define HZL .19
#define HZR .07
#endif
#ifndef METAL
struct Sf { vec3 c; float r; vec3 g; float ao; };
// 2方向からの投影。g は法線を傾ける量（ワールド）
void one(inout Sf s, float w, float L, vec2 uv, vec2 dx, vec2 dy, vec3 a, vec3 b){ if (w < .02) return; vec4 d = textureGrad(tileD, vec3(uv, L), dx, dy), n = textureGrad(tileN, vec3(uv, L), dx, dy); s.c += w * d.rgb; s.r += w * d.a; s.ao += w * n.a; s.g += w * ((n.x * 2. - 1.) * a + (n.y * 2. - 1.) * b); }
// 平らな地面: 数mごとに絵の別の所を使い、同じ模様が並んで見えないようにする。at は使う2か所のずれと混ぜ方
vec2 slip(float i){ return fract(sin(vec2(i * 12.71, i * 31.17)) * 437.58); }
void flat2(inout Sf s, float w, float L, vec2 uv, vec2 dx, vec2 dy, vec2 a, vec2 b, float k){ one(s, w * (1. - k), L, uv + a, dx, dy, vec3(1,0,0), vec3(0,0,1)); one(s, w * k, L, uv + b, dx, dy, vec3(1,0,0), vec3(0,0,1)); }
#ifdef ULTRA
uniform sampler2DArray tileH;
// 凹凸の立体化: 視線に沿って高さを探り、見える点までずらす。平均の高さの面を地面に合わせるので、近づいても模様は流れない。sh は低い日差しがつくる凹凸の影
vec3 relief(vec3 p, vec3 N, vec3 V, int ax, float L, float sc, float dep, float dist, float px, out float sh){ sh = 1.; float fade = smoothstep(30., 15., dist); if (fade <= 0.) return vec3(0.);
  vec3 A = ax == 0 ? vec3(0,0,1) : vec3(1,0,0), B = ax == 1 ? vec3(0,0,1) : vec3(0,1,0), X = vec3(ax == 0, ax == 1, ax == 2); X *= dot(N, X) < 0. ? -1. : 1.; dep *= fade;
  float vn_ = max(dot(V, X), .36), lod = log2(max(px * sc * 1024., 1.)); vec2 u0 = vec2(dot(p, A), dot(p, B)) * sc + (ax == 2 ? .31 : 0.), dv = -vec2(dot(V, A), dot(V, B)) / vn_ * dep * sc; float mh = 1. - textureLod(tileH, vec3(.5, .5, L), 10.).r; vec2 uc = u0; u0 -= dv * mh; int n = int(mix(22., 9., vn_)); float st = 1. / float(n), lo = max(lod, log2(max(length(dv) * st * 716., 1.))), t = 0., h = 0., ht = 0., t0 = 0.;
  for (int i = 0; i < n; i++){ h = 1. - textureLod(tileH, vec3(u0 + dv * t, L), lo).r; if (t >= h) break; ht = h - t; t0 = t; t += st; } float k = t > h ? (t - h) / max(t - h + ht, 1e-4) : 0.; t = mix(t, t0, k); vec2 q = u0 + dv * t;
  float ln = dot(sunDir, X); if (ln > .03) { vec2 ls = vec2(dot(sunDir, A), dot(sunDir, B)) / max(ln, .16) * dep * sc; float oc = 0., j = ign(gl_FragCoord.xy + 7.) + jit * .618034; j = fract(j); for (int i = 0; i < 7; i++){ float f = (float(i) + .4 + j * .6) / 7. * t; oc = max(oc, textureLod(tileH, vec3(q + ls * f, L), lod).r - (1. - t + f)); } sh = 1. - sat(oc * 7. - .15) * fade * .85; }
  return (A * (q.x - uc.x) + B * (q.y - uc.y)) / sc; }
#endif
// 岩肌: 模様の置き場所を、20mほどの波でゆっくりずらす。同じ形が碁盤の目に並ばない
vec3 stray(vec3 p){ return (vec3(vn(p * .016 + 3.1), vn(p * .016 + 17.7), vn(p * .016 + 41.3)) - .5) * 9.; }
void tri(inout Sf s, float k, float L, vec3 p, vec3 dx, vec3 dy, vec3 w, float sc){ p *= sc; dx *= sc; dy *= sc;
  one(s, k * w.x, L, p.zy, dx.zy, dy.zy, vec3(0,0,1), vec3(0,1,0)); one(s, k * w.y, L, p.xz, dx.xz, dy.xz, vec3(1,0,0), vec3(0,0,1)); one(s, k * w.z, L, p.xy + .31, dx.xy, dy.xy, vec3(1,0,0), vec3(0,1,0)); }
#endif
void main(){
  if (wp.y < clipY) discard;
#ifdef INST
  // 並べた岩の近景用と遠景用の切り替え。vF: 0=ふつうに描く、0〜1=近景用が残る割合、1〜2=遠景用（1を引いた割合だけ消えている）
  if (vF > 0.) { float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))); if (vF > 1. ? j < vF - 1. : j >= vF) discard; }
#elif defined(WORLD)
  // 地形の細かい形と粗い形の混ぜ方。vG: 0=ふつうに描く、1=細かい形（遠くで抜く）、2=粗い形（近くで抜く）。画素ごとの距離で決めるので、境目は機体と一緒になめらかに動く
  if (vG > .5) { float j = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), f = smoothstep(lodR.x, lodR.y, distance(wp, camP)); if (vG < 1.5 ? j < f - .04 : j >= f) discard; }
#endif
  vec3 N = normalize(wn), V = normalize(camP - wp), dx = dFdx(wp), dy = dFdy(wp); vec3 alb, n = N, em = vec3(0.); float rough, ao = 1., metal = 0., dw = dep(wp), under = step(0., dw);
#ifdef TUBE
  vec3 L0 = exp2(texture(lm, vL).rgb * 16. - 10.), W = texture(lmw, vL).rgb;
#ifdef SPLIT
  { vec3 a = L0 * litSky, b = exp2(texture(lmS, vL).rgb * 16. - 10.) * litSun, c = exp2(texture(lmE, vL).rgb * 16. - 10.) * litLamp; float x = lum(a), y = lum(b), z = lum(c); L0 = a + b + c; W = (W * x + texture(lmwS, vL).rgb * y + texture(lmwE, vL).rgb * z) / max(x + y + z, 1e-6); }
#endif
  float fl = vK.x, cav = vK.y;
#else
  vec3 L0 = max(vC, 0.), W = max(vW, 0.); 
 #ifdef WORLD
  float fl = vX.x, cav = vX.y;
 #else
  float fl = 0., cav = .5;
 #endif
#endif
#ifdef METAL
  float k = vn(wp * 6.) * .6 + vn(wp * 23.) * .4; alb = mix(vec3(.17, .165, .16), vec3(.20, .10, .05), smoothstep(.5, .72, k)); rough = mix(.38, .85, smoothstep(.42, .7, k)); metal = 1. - smoothstep(.5, .72, k);
  if (vM == 3) em = vec3(1., .52, .2) * 26.; if (vM == 4) em = vec3(.3, .85, 1.) * 20.; if (vM == 5) em = vec3(1., .42, .12) * 20.;
#else
  bool bone = false;
 #ifndef TUBE
  bone = vM == 6;
 #endif
  float rsh = 1.; vec3 tp = wp;
 #if defined(ULTRA) && !defined(SCAN)
  float cd = distance(camP, wp), px = max(length(dx), length(dy)); int dax = 1; float dL = 5., dS = .17;
 #endif
  float big = vn(wp * .11 + 7.), mid = vn(wp * .47); Sf s = Sf(vec3(0.), 0., vec3(0.), 0.);
  vec3 bw = pow(abs(N), vec3(5.)); bw = max(bw - .06, 0.); vec3 gN = abs(normalize(cross(dx, dy))); bw = bw * smoothstep(vec3(.25), vec3(.55), gN) + 2e-3 * gN * gN * gN * gN;      // 面の本当の向きから貼る。なめらかにした向きだけで選ぶと、絵が筋に伸びる
  bw /= bw.x + bw.y + bw.z;
 #ifdef SCAN
  float ly = float(vM); vec4 d = texture(scanD, vec3(vU, ly)), q = texture(scanN, vec3(vU, ly)); vec2 dux = dFdx(vU), duy = dFdy(vU); vec3 T = normalize(dx * duy.y - dy * dux.y), B = cross(N, T); float hd = sign(dux.x * duy.y - duy.x * dux.y); T *= hd; B = normalize(cross(N, T));
  tri(s, 1., 0., wp, dx, dy, bw, .62);
  vec2 t = q.xy * 2. - 1.; n = normalize(N + (T * t.x + B * t.y) * 1.15 + s.g * .45); vec3 c0 = pow(d.rgb, vec3(2.2)); float g0 = lum(c0); alb = mix(vec3(g0), c0, .55) * vec3(.86, .83, .82) * 1.05 * (.45 + 1.3 * pow(lum(s.c), 1.4)); rough = mix(d.a, s.r, .3); ao = q.a; if (open > .5) alb = mix(alb, vec3(lum(alb)) * vec3(1.25, 1.06, .84), .6) * 2.1; gCol(alb, 6, 1.); rough *= gRough[6];
 #else
#ifndef TUBE
  if (vM == 6) { // 竜の骨: 繊維の縦筋、くぼみの汚れ、欠け
   tri(s, 1., 5., wp, dx, dy, bw, .34); float st = vn(wp * vec3(9., 1.6, 9.)) * .5 + vn(wp * vec3(27., 4., 27.)) * .3 + vn(wp * 3.1) * .2, g0 = lum(pow(s.c, vec3(2.2))); alb = mix(vec3(.30, .235, .155), vec3(.60, .535, .42), smoothstep(.25, .62, st * .6 + g0 * 1.1)) * (.72 + .5 * smoothstep(.3, .7, mid)); alb = mix(alb, vec3(.10, .12, .055), smoothstep(.55, .8, mid * .6 + N.y * .32 + st * .2) * (open > .5 ? .55 : .1)); n = normalize(N + s.g * .8 + (vec3(vn(wp * vec3(9., 1.6, 9.)), .5, vn(wp * vec3(9., 1.6, 9.) + 5.)) - .5) * .35); rough = .62; ao = s.ao * (.6 + .4 * smoothstep(.2, .5, st));
  } else
 #endif
  if (open > .5) { // 屋外: 傾きで草地と岩を分け、道は踏み固めた土
   // 道の縁: 砂利が島になって途切れ、土をはさんで草地へ移る
   float eb = 0.; if (fl > .01 && fl < .99) { float e0 = fl + ((vn(wp * 1.15 + 3.) - .5) * .62 + (vn(wp * 3.9) - .5) * .40) * 4. * fl * (1. - fl); fl = smoothstep(.40, .62, e0); eb = smoothstep(.10, .42, e0) * (1. - fl) * .9; }
   float up = N.y + (mid - .5) * .25, gr = smoothstep(.70, .84, up) * smoothstep(2.5, 6., wp.y + mid * 3.) * (1. - fl), be = smoothstep(.55, .75, up) * (1. - smoothstep(2.5, 6., wp.y + mid * 3.)) * (1. - fl); gr *= mix(1., smoothstep(.3, .45, big * .6 + mid * .5), .8 * (1. - eb));
   if (grTop.x > 0.) { float m = smoothstep(grTop.x + 14., grTop.x - 14., wp.y + (mid - .5) * 46. + (big - .5) * 60.); be += gr * (1. - m); gr *= m; }      // look.ground.top: これより高い所は、草地をやめて砂利にする
   eb *= smoothstep(.55, .75, up); gr *= 1. - eb; be = max(be, eb); float rk = 1. - min(gr + be + fl, 1.), sk = vn(vec3(wp.x * .19 + 5., 2., wp.z * .19)) * 7., si = floor(sk), sm = smoothstep(.34, .66, sk - si); vec2 sa = slip(si), sb = slip(si + 1.), so = sm > .5 ? sb : sa;
   vec3 wr_ = rk > .02 ? stray(wp) : vec3(0.);
   float pv = fl * .55 * smoothstep(.46, .66, vn(wp * .21 + 40.) * .7 + mid * .3);      // 道のところどころに、質の違う細かな砂利
  #ifdef ULTRA
   { float dep = .42; if (rk < .5) { dL = fl > max(gr, be) ? 7. : gr > be ? 6. : 2.; dS = fl > max(gr, be) ? .3 : gr > be ? .34 : .3; dep = fl > max(gr, be) ? mix(.05, .15, smoothstep(.45, .62, vn(wp * .17 + 21.))) : .20; } else { dax = bw.y > max(bw.x, bw.z) ? 1 : bw.x > bw.z ? 0 : 2; dep = .30 * smoothstep(.45, .8, max(bw.x, max(bw.y, bw.z))); dep *= smoothstep(.45, .8, dax == 0 ? gN.x : dax == 1 ? gN.y : gN.z); } vec3 so3 = rk < .5 ? vec3(so.x, 0., so.y) / dS : wr_; tp += relief(wp + so3, N, V, dax, dL, dS, dep, cd, px, rsh); }
  #endif
   float mv = .62 + .38 * smoothstep(.36, .6, big * .6 + mid * .4);
   tri(s, rk * mv, 5., tp + wr_, dx, dy, bw, .17); tri(s, rk * (1. - mv), 4., tp + wr_ + 3.7, dx, dy, bw, .2);
   flat2(s, gr, 6., tp.xz * .34, dx.xz * .34, dy.xz * .34, sa, sb, sm); flat2(s, fl - pv, 7., tp.xz * .3, dx.xz * .3, dy.xz * .3, sa, sb, sm); one(s, be + pv, 2., tp.xz * .3 + sb, dx.xz * .3, dy.xz * .3, vec3(1,0,0), vec3(0,0,1));
   vec3 mac = texture(tileD, vec3((bw.y > .5 ? wp.xz : bw.x > .5 ? wp.zy : wp.xy) * .023, 1.)).rgb; vec3 c0 = pow(s.c, vec3(2.2)); float g0 = lum(c0), ly = vn(vec3(wp.xz * .03, wp.y * .34 + vn(wp * .09) * 3.));
   if (fl > .05) { vec3 m7 = pow(textureLod(tileD, vec3(.5, .5, 7.), 9.).rgb, vec3(2.2)); float g7 = lum(m7); c0 = mix(c0, m7 * mix(.85, 1.1, mid), fl * smoothstep(g7 * .85, g7 * .35, g0) * (.70 + .28 * smoothstep(.42, .60, big * .5 + mid * .5))); g0 = lum(c0); s.g *= 1. - .35 * fl; s.ao = mix(s.ao, 1., .5 * fl); }      // 踏まれる所の雑草の株を、むらをつけて減らす
   alb = mix(vec3(g0), c0, mix(.85, .72, rk)) * mix(1., .45 + 2.6 * lum(mac), .7 * rk) * mix(vec3(1.), mix(vec3(.72, .70, .70), vec3(1.25, 1.10, .92), ly), rk); alb = mix(alb, alb * vec3(1.0, .98, .70), gr); alb *= mix(1., .5 + .8 * big, .5) * mix(1., .45 + 1.1 * cav, fl);      // 道は cav が低いほど踏まれて暗い
   n = normalize(N + s.g * mix(1.3, .9, gr + fl)); rough = mix(s.r, 1., gr * .6) * (rk * gRough[0] + (1. - rk) * (gr * gRough[1] + fl * gRough[2] + be * gRough[3]) / max(gr + fl + be, 1e-3)); ao = s.ao; gCol(alb, 0, sat(rk)); gCol(alb, 1, gr); gCol(alb, 2, fl); gCol(alb, 2, eb * .8); gCol(alb, 3, be * (1. - eb));
   if (grTop.x > 0. && wp.y > grTop.x * .6) { float hi = smoothstep(grTop.x * .6, grTop.x * 1.7, wp.y), r = smoothstep(.46, .60, big * .62 + mid * .38) * hi * grTop.y * (1. - .85 * fl), y = smoothstep(.58, .70, vn(wp * .061 + 31.) * .62 + mid * .38) * hi * grTop.z * (1. - .8 * fl) * smoothstep(.2, .8, up); float gl = lum(alb); alb = mix(alb, min(gl * vec3(2.6, .95, .62), .5), r * .75); alb = mix(alb, min(vec3(.10, .078, .012) + gl * vec3(3.6, 3.0, .75), .62), y * .85); }      // 高い所の赤い軽石と、硫黄の黄
  } else {
  float m2 = smoothstep(.38, .62, big * .55 + mid * .45 + (cav - .5) * .35);
  #ifdef ULTRA
   { float dep = .40; vec3 o3 = vec3(0.); if (fl > .5) { dL = under > .5 ? 3. : 2.; dS = under > .5 ? .3 : .36; dep = .17; } else { dax = bw.y > max(bw.x, bw.z) ? 1 : bw.x > bw.z ? 0 : 2; dep = .30 * smoothstep(.45, .8, max(bw.x, max(bw.y, bw.z))); dep *= smoothstep(.45, .8, dax == 0 ? gN.x : dax == 1 ? gN.y : gN.z); dL = m2 > .5 ? 0. : 4.; dS = m2 > .5 ? .21 : .27; if (m2 <= .5) o3 = vec3(3.7); } tp += relief(wp + o3, N, V, dax, dL, dS, dep, cd, px, rsh); }
  #endif
  tri(s, (1. - fl) * m2, 0., tp, dx, dy, bw, .21); tri(s, (1. - fl) * (1. - m2), 4., tp + 3.7, dx, dy, bw, .27);
  one(s, fl, under > .5 ? 3. : 2., tp.xz * (under > .5 ? .3 : .36), dx.xz * (under > .5 ? .3 : .36), dy.xz * (under > .5 ? .3 : .36), vec3(1,0,0), vec3(0,0,1));
  vec3 mac = texture(tileD, vec3((bw.y > .5 ? wp.xz : bw.x > .5 ? wp.zy : wp.xy) * .037, 1.)).rgb; vec3 c0 = pow(s.c, vec3(2.2)); float g0 = lum(c0); alb = mix(vec3(g0), c0, mix(.5, .8, fl)) * mix(1., .35 + 3.2 * lum(mac), .75 * (1. - fl * .6)) * mix(vec3(.80, .80, .84), vec3(1.05, .96, .86), big);
  if (under > .5) { alb = mix(alb, vec3(lum(alb)) * vec3(1.12, 1.05, 1.02) * 1.15, fl); // 砂の波紋
    float rp = sin((wp.x * .8 + wp.z * 2.6 + vn(wp * .5) * 5.) * 1.6); s.g += vec3(.25, 0., .8) * rp * .22 * fl; alb *= 1. + rp * .06 * fl; }
  n = normalize(N + s.g * 1.25); rough = s.r * mix(gRough[4], gRough[5], fl); ao = s.ao; gCol(alb, 4, 1. - fl); gCol(alb, 5, fl); }
 #endif
  #if defined(ULTRA) && !defined(SCAN)
  // 遠くでは同じ岩肌を大きく重ね、のっぺりした斜面に割れ目と陰影を戻す
  if (!bone && cd > 12.) { float f = smoothstep(12., 48., cd) * (1. - .75 * smoothstep(.75, .95, N.y) * step(0., wp.y)); Sf m = Sf(vec3(0.), 0., vec3(0.), 0.); tri(m, 1., under > .5 ? 4. : 5., wp + 11., dx, dy, bw, .031); float g = smoothstep(60., 220., cd); if (g > .02) { Sf m2 = Sf(vec3(0.), 0., vec3(0.), 0.); tri(m2, 1., 4., wp + 5., dx, dy, bw, .009); m.g = mix(m.g, m.g * .5 + m2.g, g); m.c = mix(m.c, m2.c, g * .5); m.ao = mix(m.ao, m2.ao, g * .5); } n = normalize(n + m.g * 1.25 * f); alb *= mix(1., .45 + 1.2 * lum(m.c), f * .75); ao *= mix(1., m.ao * m.ao, f * .8); }
  // 近くだけ、細かい目の凹凸と濃淡を重ねる
  if (!bone && cd < 18.) { float f = smoothstep(18., 5., cd); vec2 q = (dax == 0 ? tp.zy : dax == 1 ? tp.xz : tp.xy) * dS * 5.3, a = (dax == 0 ? dx.zy : dax == 1 ? dx.xz : dx.xy) * dS * 5.3, b = (dax == 0 ? dy.zy : dax == 1 ? dy.xz : dy.xy) * dS * 5.3; vec4 m = textureGrad(tileN, vec3(q, dL), a, b); vec2 g = m.xy * 2. - 1.; n = normalize(n + (dax == 0 ? vec3(0., g.y, g.x) : dax == 1 ? vec3(g.x, 0., g.y) : vec3(g, 0.)) * .55 * f); alb *= mix(1., .55 + .9 * lum(textureGrad(tileD, vec3(q, dL), a, b).rgb), f * .6); ao *= mix(1., m.a, f * .6); }
  #endif
  // 地下の危ない所（hazard.js）: 穴の縁は割れたばかりの明るい岩肌になり、手前の壁にひびが走る。よける岩は、輪郭ほど明るい
  float hzE = 0., hzR = 0.; vec3 hzC = vec3(0.);
 #if defined(WORLD) && !defined(TUBE)
  if (open < .5 && vH.x + vH.y > .01) { float g = lum(alb), k0 = vn(wp * .55 + 2.), k1 = vn(wp * 1.6 + 9.), k2 = vn(wp * 5.1), k3 = vn(wp * vec3(3., 13., 3.) + 4.), h = vH.x;
   float e = h + (k0 - .5) * .62 + (k1 - .5) * .42 + (k2 - .5) * .14, m = smoothstep(.60, .70, e); hzE = m * mix(.35, 1., smoothstep(.55, 1., h));      // 欠けた所は島になって外へ途切れ、穴に近いほど新しい
   float lip = smoothstep(.10, .0, abs(e - .60)) * step(.02, h) * (1. - .6 * m), w1 = abs(vn(wp * .62 + (k1 - .5) * 1.1 + 31.) - .5), cr = max(smoothstep(.026, .004, w1) * smoothstep(.15, .5, h) * (1. - m), lip * .6); alb *= 1. - .75 * cr; ao *= 1. - .5 * cr;
   hzC = alb / max(g, .02); vec3 f = mix(alb, vec3(g) * vec3(1.05, 1., .94), .45) * (1.7 + 1.1 * k3) + .035 * hzC; alb = mix(alb, min(f, .62), hzE); rough = mix(rough, .82, hzE); n = normalize(n + (vec3(k2, k3, k1) - .5) * 1.1 * hzE);
   hzR = vH.y; alb = mix(alb, mix(alb, vec3(g), .25) * 1.25, hzR); }
 #endif
  // 濡れた岩: くぼみと水ぎわほど暗く、つやが出る
  float wet = smoothstep(.42, .7, mid * .5 + big * .5 + (1. - cav) * .22) * .85; wet = max(wet, smoothstep(2.2, .3, wp.y + (mid - .5) * 1.5)); wet = max(wet, fl * .35 * (1. - under)); if (open > .5) wet = smoothstep(5.5, 1.5, wp.y + (mid - .5) * 4.); if (under > .5) wet = .5;
  alb *= mix(1., .62, wet); rough = mix(rough, .16 + .3 * rough, wet * (1. - under)); 
  // 水中の藻
  if (under > .5 && !bone) alb = mix(alb, alb * vec3(.62, .95, .62), smoothstep(.45, .8, N.y * .4 + mid * .7) * (1. - fl));
#endif
  // 焼き込んだ光を、細かい法線の向きで読み直す
  vec3 T1 = normalize(vec3(0,0,1) - N * N.z + 1e-4), B1 = cross(N, T1); vec3 ln = vec3(dot(n, T1), dot(n, B1), dot(n, N)); vec3 cw = max(vec3(dot(ln, vec3(.8165, 0., .57735)), dot(ln, vec3(-.40825, .70711, .57735)), dot(ln, vec3(-.40825, -.70711, .57735))), 0.); cw *= cw;
  vec3 I = L0 * 3. * dot(W, cw) / max(cw.x + cw.y + cw.z, .05) * 1.9;
  if (open < .5) I = mix(vec3(lum(I)), I, .62) * vec3(1.02, 1., .97);
#ifndef METAL
  if (bone && open > .5) I = mix(I, vec3(lum(I)) * vec3(1.03, .99, .93), .7 * sat(.35 - N.y));      // 骨の裏が、草の照り返しで黄ばまないように
#endif
  #ifndef METAL
  if (hzE + hzR > 0.) { I *= max(1., HZL * hzE / max(lum(I), .004)); float e = pow(1. - sat(dot(n, V)), 2.2) * smoothstep(-.1, .5, dot(N, V) + .45); em += min(hzC, 2.) * hzR * e * HZR * (.55 + .45 * ao); }
  #endif
  if (dw > 0.) I = I * exp(-SIG * min(dw, 24.) * .8) + waterAmb(wp) * (.55 + .6 * n.y) * 3.2 * wGain.x * sat(.3 + lum(L0) * 12.);
  float mo = macAO(wp, N); I *= mo * mix(1., ao, .85);
  float nv = sat(dot(n, V)) + 1e-3, a = max(rough * rough, .012); vec3 f0 = mix(vec3(under > .5 ? .008 : .04), alb, metal), df = alb * (1. - metal);
  vec3 c = df * I;
  // 太陽
  float nl = dot(n, sunDir); if (nl > 0. && dot(N, sunDir) > -.1) { float sh = sunV(wp + N * .06); if (sh > 0.) { sh *= shM(wp + N * .05); 
#ifndef METAL
 sh *= rsh;
#endif
 vec3 H = normalize(V + sunDir); float nh = sat(dot(n, H)); vec3 Ls = sunAt(wp) * sh * (dw > 0. ? caustic(wp) : 1.); c += Ls * nl * (df + D(nh, a) * Vis(nl, nv, a) * Fs(f0, sat(dot(V, H))) * mix(1., ao, .5)); } }
  // 機体の光
  vec3 gl = glowPos - wp; float g2 = dot(gl, gl); if (g2 < 400.) { gl /= sqrt(g2); float gn = sat(dot(n, gl)); vec3 H = normalize(V + gl); c += glowCol * gn / (g2 + 1.5) * (df + D(sat(dot(n, H)), max(a, .06)) * Vis(gn + 1e-3, nv, a) * Fs(f0, sat(dot(V, H)))) * smoothstep(400., 200., g2); }
  // 映り込み。その場の明るさで抑える
  vec3 R = reflect(-V, n); vec3 e = env(R, rough); float loc = lum(I) / max(lum(envDiff(N)) , .004); c += e * envBRDF(f0, rough, nv) * min(loc, 1.6) * ao * mo * (under > .5 ? .5 : 1.);
#ifndef METAL
  // 天井に揺れる水面の照り返し
  float glint = open < .5 && wp.y > 0. ? zoneAt(wp).b : 0.; if (glint > .004) { float k = wave(wp.xz / 9. + wp.y * .03, time / 5.2).a; c += alb * vec3(.55, .8, .85) * k * k * 2.2 * exp(-wp.y * .07) * glint * sat(.75 - n.y) * .5; }
#endif
  o = vec4(fogFwd(c + em, wp), 1.);
}`;export const DEPTH=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,vertexShader:`#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
 vec4 p = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 p = instanceMatrix * p;
#endif
 gl_Position = projectionMatrix * modelViewMatrix * p; }`,fragmentShader:"out vec4 o; void main(){ o = vec4(1.); }",colorWrite:false});export function grass(J,bin,quality,vegR={value:new THREE.Vector2(quality===3?140:95,60)}){if(!J.grass)return null;const ultra=quality===3,keep=[.35,.65,1,1][quality],g0=new THREE.BufferGeometry,P=[],I=[],N=ultra?14:9;let r=7;const rnd=()=>(r=r*16807%2147483647)/2147483647;for(let b=0;b<N;b++){const a=rnd()*6.283,d=Math.sqrt(rnd())*.26,h=.55+rnd()*.6,w=(.018+rnd()*.014)*(ultra?.62:1),o=P.length/4,lean=.12+rnd()*.4;for(const[t,k]of[[0,1],[.38,.85],[.72,.55]])for(const e of[-1,1])P.push(d*Math.cos(a)+Math.cos(a)*lean*t*t*h-Math.sin(a)*w*k*e,h*t,d*Math.sin(a)+Math.sin(a)*lean*t*t*h+Math.cos(a)*w*k*e,a);P.push(d*Math.cos(a)+Math.cos(a)*lean*h,h*.98,d*Math.sin(a)+Math.sin(a)*lean*h,a);I.push(o,o+1,o+3,o,o+3,o+2,o+2,o+3,o+5,o+2,o+5,o+4,o+4,o+5,o+6)}{const B=new THREE.InterleavedBuffer(new Float32Array(P),4);g0.setAttribute("position",new THREE.InterleavedBufferAttribute(B,3,0));g0.setAttribute("ba",new THREE.InterleavedBufferAttribute(B,1,3))}g0.setIndex(I);const gf=new THREE.BufferGeometry;if(ultra){const F=[],X=[];for(let b=0;b<4;b++){const a=rnd()*6.283,d=Math.sqrt(rnd())*.3,h=.8+rnd()*.5,x=d*Math.cos(a),z=d*Math.sin(a),o=F.length/4;F.push(x-.006,0,z,a,x+.006,0,z,a,x-.005,h,z,a,x+.005,h,z,a);X.push(o,o+1,o+3,o,o+3,o+2);for(let k=0;k<5;k++){const q=F.length/4,t=k*1.2566+a,R=.05+rnd()*.012;for(const[u,v,y]of[[0,0,0],[R*.75,-.42,.014],[R*1.1,0,.02],[R*.75,.42,.014]])F.push(x+Math.cos(t+v)*u,h+y,z+Math.sin(t+v)*u*.9,a+20+(u>0?10:0));X.push(q,q+1,q+2,q,q+2,q+3)}}const B=new THREE.InterleavedBuffer(new Float32Array(F),4);gf.setAttribute("position",new THREE.InterleavedBufferAttribute(B,3,0));gf.setAttribute("ba",new THREE.InterleavedBufferAttribute(B,1,3));gf.setIndex(X)}const mk=second=>new THREE.ShaderMaterial({name:"grass",defines:second===2?{FLOWER:1}:second?{SECOND:1}:{},glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...U,vegR},vertexShader:COMMON+NOISE+`uniform float clipY; uniform vec2 vegR; in vec4 ip; in float ba, gi; out vec3 vc, wp; out vec3 vn_; out float vt, vsh;
void main(){ vec3 b = (modelMatrix * vec4(ip.xyz, 1.)).xyz; float s = ip.w * 1.4;
#ifdef SECOND
 { float a = h12(b.zx * 5.1) * 6.283; b.xz += vec2(cos(a), sin(a)) * (.16 + .2 * h12(b.xz * 2.7)); b.y -= .05; } float tall = step(.9, h12(b.xz * 11.3)); s *= mix(.85, 1.35, tall);
#else
 float tall = 0.;
#endif
 float h1 = h12(b.xz * 7.3), an = h1 * 6.283, c = cos(an), sn = sin(an), d = distance(b.xz, camP.xz), far = smoothstep(vegR.x, vegR.x * .72, d);
#ifdef FLOWER
 float kp = .22 * smoothstep(vegR.y * 1.3, vegR.y * .8, d);
#elif defined(SECOND)
 float kp = mix(mix(1., .5, smoothstep(vegR.y * .15, vegR.y * .6, d)), 0., smoothstep(vegR.y * .6, vegR.y * 1.2, d));
#else
 float kp = mix(1., .45, smoothstep(vegR.x * .35, vegR.x * .75, d));
#endif
 far *= smoothstep(0., .12, kp * 1.12 - gi);  float t = position.y; vec3 q = vec3(position.x * c - position.z * sn, position.y, position.x * sn + position.z * c) * s * vec3(1.15, .78, 1.15) * far; q.xz *= 1. + d * .012;
 float g = vn(vec3(b.xz * .09 + time * vec2(.55, .3), time * .12)); vec2 w = vec2(.75, .45) * (g * g * .85 + .05 * sin(time * 5. + an * 3. + b.x)); { vec2 mf = normalize(macF.xz + 1e-5), dv = b.xz - glowPos.xz; float al = dot(dv, mf), sd = dot(dv, vec2(-mf.y, mf.x)), k = smoothstep(5.5, 1.2, abs(sd)) * smoothstep(4., 0., al) * exp(min(al, 0.) * .13) * step(abs(b.y - glowPos.y), 4.); q.xz += (vec2(-mf.y, mf.x) * sign(sd) * .75 + mf * .35 + vec2(sin(time * 23. + an * 5.), cos(time * 19. + an * 3.)) * .22) * k * t * t * s; q.y *= 1. - .32 * k; }      // 機体が通ると、左右へ倒れて風で震える
 q.xz += w * t * t * s; q.y -= dot(w, w) * t * .3; vec3 p = b + q; p.y -= .04;
 float pa = ba + an; vn_ = normalize(vec3(cos(pa) * .5, 1., sin(pa) * .5)); wp = p; vt = t; float dry = smoothstep(.35, .75, vn(vec3(b.xz * .13, 3.)) * .6 + h1 * .45); dry = max(dry, tall * .7); vc = mix(vec3(.072, .092, .030), vec3(.235, .185, .085), dry) * (.75 + .5 * h12(b.xz * 3.1)); 
#ifdef FLOWER
 { float k = vn(vec3(b.xz * .21, 9.)); s = k; if (ba > 15.) vc = ba > 25. ? (k < .42 ? vec3(.74, .70, .60) : k < .58 ? vec3(.78, .50, .06) : vec3(.42, .30, .58)) : vec3(.62, .36, .03); else vc = vec3(.10, .12, .035); if (h12(b.xz * 5.7) > .75 - abs(k - .5)) p = b - vec3(0., 9., 0.); }
#endif
 vsh = shS(b + vec3(0., .35, 0.), 0.) * cldS(b); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,fragmentShader:COMMON+`in vec3 vc, wp, vn_; in float vt, vsh; out vec4 o; void main(){ vec3 V = normalize(camP - wp), N = normalize(vn_); float ao = .28 + .72 * smoothstep(0., .5, vt), sh = vsh > 0. ? vsh * shM(wp) : 0.; float nl = sat(dot(N, sunDir)), tr = pow(sat(dot(-V, sunDir)), 5.) * .9 + .22; vec3 c = vc * (envDiff(N) * 1.15 * ao + sunCol * sh * (nl * .8 + tr * vec3(1.15, 1.1, .5)) * mix(.45, 1., vt)); o = vec4(c, 1.); }`});const mat=mk(false),mat2=ultra?mk(1):null,mat3=ultra?mk(2):null;const G=new THREE.Group;for(const c of J.grass){const g=new THREE.InstancedBufferGeometry;g.index=g0.index;g.setAttribute("position",g0.attributes.position);g.setAttribute("ba",g0.attributes.ba);g.setAttribute("ip",new THREE.InstancedBufferAttribute(new Uint16Array(bin,c.o,c.n*4),4,true));g.setAttribute("gi",new THREE.InstancedBufferAttribute(new Uint8Array(c.n),1,true));g.instanceCount=Math.floor(c.n*keep);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(.5,.5,.5),.9);for(const second of ultra?[0,1,2]:[0]){const h=second?g.clone():g,m=new THREE.Mesh(h,[mat,mat2,mat3][second]);if(second)h.boundingSphere=g.boundingSphere;if(second===2){h.index=gf.index;h.setAttribute("position",gf.attributes.position);h.setAttribute("ba",gf.attributes.ba)}m.position.fromArray(c.lo);m.scale.setScalar(c.sz);m.updateMatrixWorld(true);m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.userData={n:g.instanceCount,z:c.lo[2]+20,second};G.add(m)}}G.userData.lod=(x,z)=>{for(const m of G.children){const d=Math.max(0,Math.abs(m.userData.z-z)-20),k=m.userData.second===2?d>60?0:.22:m.userData.second?d>45?0:d>12?.5:1:d>(ultra?135:88)?0:d>(ultra?75:40)?.45:1;m.visible=k>0;m.geometry.instanceCount=Math.floor(m.userData.n*k)}};return G}const ROOT=new URL("../",import.meta.url).href;export async function unpack(zip,J){const a=new Uint8Array(await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),out=new ArrayBuffer(J.bytes+4&~3);let p=0;if(J.z){decode(a,J,out);return out}for(const[o,n,c,b]of J.sec){const T=b===1?new Uint8Array(out,o,n*c):b===2?new Uint16Array(out,o,n*c):new Uint32Array(out,o,n*c);for(let k=0;k<c;k++){let v=0,j=k;if(b===1)for(let i=0;i<n;i++,j+=c)T[j]=v=v+a[p+i]&255;else if(b===2)for(let i=0;i<n;i++,j+=c)T[j]=v=v+(a[p+i]|a[p+n+i]<<8)&65535;else for(let i=0;i<n;i++,j+=c)T[j]=v=v+(a[p+i]|a[p+n+i]<<8|a[p+2*n+i]<<16|a[p+3*n+i]<<24)>>>0;p+=n*b}}return out}export async function load(renderer,quality,step=()=>{},opt={}){const SHARED=new URL("./tex/",import.meta.url).href;let TEX=opt.tex??SHARED;const TILES=opt.tiles,SCANS=opt.scans??[5,6,7,8,9,10,11],bin_=[],hold=o=>(bin_.push(o),o);const get=async(u,t)=>{const r=await fetch(u);if(!r.ok)throw new Error(u+" "+r.status);const v=await r[t]();step();return v};const img=u=>new Promise((ok,no)=>{if(u.startsWith(ROOT)&&ALIAS[u.slice(ROOT.length)])u=ROOT+ALIAS[u.slice(ROOT.length)];const i=new Image;i.onload=()=>{URL.revokeObjectURL(i.src);step();ok(i)};i.onerror=()=>no(new Error(u));fetch(u).then(r=>{if(!r.ok)throw new Error(u+" "+r.status);return r.arrayBuffer()}).then(b=>{i.src=URL.createObjectURL(new Blob([b],{type:u.endsWith("png")?"image/png":"image/webp"}))}).catch(no)});const tex2=async(u,ani)=>{const t=new THREE.Texture(await img(u));t.colorSpace=THREE.NoColorSpace;t.wrapS=t.wrapT=ani?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.generateMipmaps=!!ani;t.minFilter=ani?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;if(ani)t.anisotropy=ani;t.needsUpdate=true;return hold(t)};const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:{a:{value:null},b:{value:null},k:{value:0}},vertexShader:"out vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }",fragmentShader:"uniform sampler2D a, b; uniform float k; in vec2 u; out vec4 o; void main(){ vec4 r = texture(b, u); o = vec4(texture(a, u).rgb, k < .5 ? r.g : r.r); }"}));const sc1=new THREE.Scene;sc1.add(fsq);fsq.frustumCulled=false;const cam1=new THREE.Camera;const gl=renderer.getContext(),dot=new Uint8Array(4),blank=()=>{gl.readPixels(9,9,1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);const e=dot[0]+dot[1]+dot[2]===0&&dot[3]===255;return e};async function pack(ids,S){const n=ids.length;const mk=()=>{const r=new THREE.WebGLArrayRenderTarget(S,S,n,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:quality>0?8:2});r.texture.colorSpace=THREE.NoColorSpace;return hold(r)},A=mk(),B=mk();for(let i=0;i<n;i++){const[d,nn,r]=await Promise.all(["d","n","r"].map(k=>tex2(`${TEX}${k}${ids[i]}.webp`)));for(const t of[d,nn,r]){t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter}fsq.material.uniforms.b.value=r;[[A,d,0],[B,nn,1]].forEach(([rt,t,k])=>{fsq.material.uniforms.a.value=t;fsq.material.uniforms.k.value=k;renderer.setRenderTarget(rt,i);renderer.render(sc1,cam1);for(let n2=0;n2<3&&blank();n2++){t.needsUpdate=r.needsUpdate=true;renderer.setRenderTarget(rt,i);renderer.render(sc1,cam1)}});for(const t of[d,nn,r])t.dispose()}renderer.setRenderTarget(null);return[A.texture,B.texture]}const S1=[1024,1024,2048,2048][quality],S2=[512,1024,1536,2048][quality];[own.tileD.value,own.tileN.value]=await pack(TILES,S1);{const own_=TEX;if(!opt.scans)TEX=SHARED;[own.scanD.value,own.scanN.value]=await pack(SCANS,S2);TEX=own_}if(opt.rocks&&opt.scans){const own_=TEX;TEX=SHARED;[own.rockD.value,own.rockN.value]=await pack([5,6,7,8,9,10,11],S2);TEX=own_}else{own.rockD.value=own.scanD.value;own.rockN.value=own.scanN.value}if(quality===3){const ids=TILES,r=new THREE.WebGLArrayRenderTarget(1024,1024,8,{format:THREE.RedFormat,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});const T=await Promise.all(ids.map(i=>tex2(`${TEX}h${i}.webp`)));T.forEach((t,i)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;fsq.material.uniforms.a.value=fsq.material.uniforms.b.value=t;renderer.setRenderTarget(r,i);renderer.render(sc1,cam1);t.dispose()});renderer.setRenderTarget(null);own.tileH.value=hold(r).texture}const skyOf=async u=>{const t=await tex2(u);t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t};const sky0=opt.sky===null?null:await skyOf(opt.sky??TEX+"sky.webp");U.skyTex.value=sky0;{const[w,c]=await Promise.all([img(TEX+"wave.webp"),img(TEX+"caustic.webp")]),cv=document.createElement("canvas");cv.width=2048;cv.height=1024;const g=cv.getContext("2d",{willReadFrequently:true});g.drawImage(w,0,0);const a=g.getImageData(0,0,2048,1024).data;g.drawImage(c,0,0);const b=g.getImageData(0,0,2048,1024).data,D=new Uint8Array(256*256*32*4);for(let t2=0;t2<32;t2++)for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=((1023-((t2>>3)*256+y))*2048+(t2&7)*256+x)*4,j=((t2*256+y)*256+x)*4;D[j]=a[i];D[j+1]=a[i+1];D[j+2]=a[i+2];D[j+3]=b[i]}const t=new THREE.DataArrayTexture(D,256,256,32);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.waveTex.value=hold(t)}const mxs=renderer.capabilities.maxTextureSize,depthRT=(w,h)=>{const r=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});r.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);r.depthTexture.compareFunction=THREE.LessEqualCompare;r.depthTexture.minFilter=r.depthTexture.magFilter=THREE.LinearFilter;return hold(r)};const courses={};async function course(name,o={}){const D=o.data??"data/",LM=o.lm??D;if(o.look||!LOOKS[name])LOOKS[name]=look(o.look);const skyT=o.sky?await skyOf(o.sky):sky0;const[J,zip,ride,t1,t2]=await Promise.all([get(`${D}${name}.json`,"json"),get(`${D}${name}.bin`,"arrayBuffer"),get(`${D}${name}.ride.bin`,"arrayBuffer"),tex2(`${LM}lm_${name}.webp`),tex2(`${LM}lmw_${name}.webp`)]),mine={...own,lm:{value:t1},lmw:{value:t2}},bin=await unpack(zip,J),sun=new THREE.Vector3().fromArray(J.sun),open=!!J.open;U.sunDir.value.copy(sun);if(J.split)for(const k of["S","E"]){mine["lm"+k]={value:await tex2(`${LM}lm${k}_${name}.webp`)};mine["lmw"+k]={value:await tex2(`${LM}lmw${k}_${name}.webp`)}}let zone=NOZONE;const zr=new THREE.Vector4(0,0,1,1);if(J.zone){const[x0,z0,x1,z1]=J.zone.box;zone=flat(Uint8Array.from(atob(J.zone.v),c=>c.charCodeAt(0)),J.zone.w,J.zone.h);zr.set(x0,z0,1/(x1-x0),1/(z1-z0))}const group=new THREE.Group,mats={};let tris=0;for(const k of["tube","tile","scan","metal"])mats[k]=new THREE.ShaderMaterial({name:k,glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...U,...mine},defines:{[k.toUpperCase()]:1,...J.split?{SPLIT:1}:{}},vertexShader:VERT,fragmentShader:FRAG()});for(const m of J.meshes){const g=new THREE.BufferGeometry,at=(T,o3,n)=>new T(bin,o3,n*m.n);const add=(name2,arr,stride,size,norm)=>g.setAttribute(name2,new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(arr,stride),size,0,norm));add("position",at(Uint16Array,m.p,4),4,3,true);add("normal",at(Int8Array,m.nr,4),4,3,true);if(m.uv!==void 0)add("uv",at(Uint16Array,m.uv,2),2,2,true);if(m.f!==void 0)add("uv",at(Uint16Array,m.f,2),2,2,true);if(m.m!==void 0)add("mk",at(Uint8Array,m.m,4),4,4,true);if(m.lc!==void 0){add("lc",at(Uint8Array,m.lc,4),4,4,true);add("lw",at(Uint8Array,m.lw,4),4,4,true);if(J.split)for(const k of["lcS","lwS","lcE","lwE"])add(k,at(Uint8Array,m[k],4),4,4,true)}g.setIndex(new THREE.BufferAttribute(new(m.w?Uint32Array:Uint16Array)(bin,m.x,m.i),1));g.boundingBox=new THREE.Box3(new THREE.Vector3,new THREE.Vector3(1,1,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(.5,.5,.5),.87);{const b=new THREE.Box3,P=new Uint16Array(bin,m.p,4*m.n),v2=new THREE.Vector3;for(let i=0;i<m.n;i+=5)b.expandByPoint(v2.set(P[i*4],P[i*4+1],P[i*4+2]).divideScalar(65535));g.boundingSphere=b.expandByScalar(.02).getBoundingSphere(new THREE.Sphere)}const o2=new THREE.Mesh(g,mats[m.kind]);o2.position.fromArray(m.lo);o2.scale.setScalar(m.sz);o2.updateMatrixWorld(true);o2.matrixAutoUpdate=false;o2.matrixWorldAutoUpdate=false;group.add(o2);tris+=m.i/3}const veg=grass(J,bin,quality);if(veg)group.add(veg);const path=J.path.map(p=>new THREE.Vector3(...p));const[sw,sh]=open?[[4096,2048],[4096,2048],[8192,4096],[8192,4096]][quality]:[[4096,1024],[4096,1024],[8192,2048],[8192,2048]][quality];const cs=new THREE.OrthographicCamera(-1,1,1,-1,1,1e3),v=new THREE.Vector3,bb=new THREE.Box3;cs.position.copy(U.sunDir.value).multiplyScalar(100);cs.up.set(1,0,0);cs.lookAt(0,0,0);cs.updateMatrixWorld();if(open){cs.up.set(0,1,0);cs.lookAt(0,0,0);cs.updateMatrixWorld();for(const p of path)for(const dx of[-J.shR,J.shR])for(const y of[0,p.y+34])bb.expandByPoint(v.set(p.x+dx,y,p.z).applyMatrix4(cs.matrixWorldInverse))}else for(const p of path)for(const dx of[-36,36])bb.expandByPoint(v.set(p.x+dx,0,p.z).applyMatrix4(cs.matrixWorldInverse));cs.left=bb.min.x-8;cs.right=bb.max.x+8;cs.bottom=bb.min.y-6;cs.top=bb.max.y+6;cs.near=-bb.max.z-(open?260:80);cs.far=-bb.min.z+(open?160:80);cs.updateProjectionMatrix();const rs=depthRT(Math.min(sw,mxs),sh),scene=new THREE.Scene;scene.add(group);renderer.setRenderTarget(rs);renderer.clear();scene.overrideMaterial=DEPTH;if(veg)veg.visible=false;renderer.render(scene,cs);if(veg)veg.visible=true;scene.overrideMaterial=null;renderer.setRenderTarget(null);const mStatic=new THREE.Matrix4().multiplyMatrices(cs.projectionMatrix,cs.matrixWorldInverse),use=()=>{U.zoneT.value=zone;U.zoneR.value.copy(zr);U.skyTex.value=skyT;U.shStatic.value=rs.depthTexture;U.mStatic.value.copy(mStatic);U.sunDir.value.copy(sun);U.open.value=+open;if(J.suncol)U.sunCol.value.setRGB(...J.suncol);else U.sunCol.value.setRGB(4.3,3.8,3.15);if(open)U.skyRot.value.fromArray(J.skyRot);apply(U,LOOKS[name])};const cast=o2=>{const sc2=new THREE.Scene;sc2.add(o2);sc2.overrideMaterial=DEPTH;const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(rs);renderer.render(sc2,cs);renderer.setRenderTarget(null);renderer.autoClear=ac;sc2.remove(o2)};const solid=(x0,z0,x1,z1,cell)=>{const w=Math.ceil((x1-x0)/cell),h=Math.ceil((z1-z0)/cell),rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false}),c=new THREE.OrthographicCamera(-w*cell/2,w*cell/2,h*cell/2,-h*cell/2,1,900);c.position.set(x0+w*cell/2,500,z0+h*cell/2);c.up.set(0,0,1);c.lookAt(c.position.x,0,c.position.z);c.updateMatrixWorld();const sc2=new THREE.Scene,pr=group.parent,vv=veg&&veg.visible;sc2.add(group);if(veg)veg.visible=false;sc2.overrideMaterial=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:"out float y, n; void main(){ vec4 p = modelMatrix * vec4(position, 1.); y = p.y; n = normal.y; gl_Position = projectionMatrix * viewMatrix * p; }",fragmentShader:"in float y, n; out vec4 o; void main(){ if (y < 0.) discard; o = n > 0. ? vec4(8. / 255., 0., 0., 0.) : vec4(0., 8. / 255., 0., 0.); }"});renderer.setRenderTarget(rt);renderer.clear();renderer.render(sc2,c);const px=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(rt,0,0,w,h,px);renderer.setRenderTarget(null);rt.dispose();sc2.remove(group);if(pr)pr.add(group);if(veg)veg.visible=vv;return(x,z)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell),k=(j*w+w-1-i)*4;return px[k]>px[k+1]+3}};use();return courses[name]={cast,solid,veg,name,J,group,path,ride:new Float32Array(ride),tris,open,use,mats}}const Sm=[1024,1024,2048,3072][quality],rm=depthRT(Sm,Sm),cm=new THREE.OrthographicCamera(-9,9,9,-9,1,160);U.shMac.value=rm.depthTexture;function macShadow(roots,pos,half=9){if(cm.right!==half){cm.right=cm.top=half;cm.left=cm.bottom=-half;cm.updateProjectionMatrix()}cm.position.copy(pos).addScaledVector(U.sunDir.value,60);cm.up.set(1,0,0);cm.lookAt(pos);cm.updateMatrixWorld();const ps=roots.map(r=>r.parent);for(const r of roots)ms.add(r);renderer.setRenderTarget(rm);renderer.clear();renderer.render(ms,cm);renderer.setRenderTarget(null);roots.forEach((r,i)=>{if(ps[i])ps[i].add(r)});U.mMac.value.multiplyMatrices(cm.projectionMatrix,cm.matrixWorldInverse)}const ms=new THREE.Scene;ms.overrideMaterial=DEPTH;{const v0=new THREE.Vector3;if(!U.sunDir.value.lengthSq())U.sunDir.value.set(0,1,0);macShadow([],v0)}return{course,courses,macShadow,get,tex2,skyOf,depthRT,hold,dispose(){for(const o of bin_)o.dispose();for(const k in courses)courses[k].group.traverse(o=>{o.geometry?.dispose();for(const m of[o.material].flat())m?.dispose()});fsq.material.dispose();fsq.geometry.dispose();U.shStatic.value=NOSH;U.shMac.value=null;U.mStatic.value.makeScale(0,0,0).setPosition(9,9,9);U.zoneT.value=NOZONE}}}export const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.BackSide,depthWrite:false,depthTest:true,uniforms:U,vertexShader:COMMON+"out vec3 d; void main(){ d = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 50. + cameraPosition, 1.); gl_Position = p.xyww; }",fragmentShader:COMMON+`in vec3 d; out vec4 o;
vec3 turn(vec3 r, float a){ float c = cos(a), s = sin(a); return vec3(r.x * c - r.z * s, r.y, r.x * s + r.z * c); }
void main(){ vec3 r = normalize(d), c;
 if (cldK > .5 && r.y > 0.) { float f = fract(time / 50.), g = fract(f + .5), k = abs(f * 2. - 1.); c = mix(skyAt(turn(r, (f - .5) * .045), 0.), skyAt(turn(r, (g - .5) * .045), 0.), k);
  vec2 q = r.xz / (r.y + .10) * .055 + vec2(.0022, .0012) * time; q += (texture(cldT, q * .7 - time * .0006).g - .5) * .05; float n = texture(cldT, q).r * .5 + texture(cldT, q * vec2(1.6, 2.3) + .3).g * .34 + texture(cldT, q * vec2(3.9, 5.2) + .7).g * .16, a = smoothstep(.50, .78, n) * smoothstep(.02, .20, r.y) * .62, m = sat(dot(r, sunDir)); vec3 w = skyAt(vec3(r.x, .25, r.z), 6.) * 1.15 + sunCol * (.05 + .16 * pow(m, 6.)); c = mix(c, w, a); }      // 写真の雲をゆっくり流し、手前に薄い雲を重ねる
 else c = skyAt(r, 0.);
 o = vec4(c + (r.y > -.01 ? sunDisc(r) : vec3(0.)), 1.); }`}));sky.frustumCulled=false;sky.renderOrder=9;
