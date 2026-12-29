import*as THREE from"three";const PARS=`
#ifndef SPLIT
const vec3 litLamp = vec3(1.);
#endif
uniform vec4 winP[WINN]; uniform vec4 deepK;
float gh(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
// 3方向から貼る。L=scan の層
void ice3(vec3 p, vec3 dx, vec3 dy, vec3 w, float sc, float L, out vec4 d, out vec3 g){ d = vec4(0.); g = vec3(0.); p *= sc; dx *= sc; dy *= sc; vec4 q;
  if (w.x > .04) { d += w.x * textureGrad(scanD, vec3(p.zy, L), dx.zy, dy.zy); q = textureGrad(scanN, vec3(p.zy, L), dx.zy, dy.zy) * 2. - 1.; g += w.x * vec3(0., q.y, q.x); }
  if (w.y > .04) { d += w.y * textureGrad(scanD, vec3(p.xz + .37, L), dx.xz, dy.xz); q = textureGrad(scanN, vec3(p.xz + .37, L), dx.xz, dy.xz) * 2. - 1.; g += w.y * vec3(q.x, 0., q.y); }
  if (w.z > .04) { d += w.z * textureGrad(scanD, vec3(p.xy + .71, L), dx.xy, dy.xy); q = textureGrad(scanN, vec3(p.xy + .71, L), dx.xy, dy.xy) * 2. - 1.; g += w.z * vec3(q.x, q.y, 0.); } }
// 氷の中のひび。視線に沿って奥へずらした所を読む
vec3 ck(vec3 p, vec3 dx, vec3 dy, vec3 w, float sc){ p *= sc; dx *= sc; dy *= sc; vec3 o = vec3(0.); if (w.x > .1) o += w.x * textureGrad(scanD, vec3(p.zy, 3.), dx.zy, dy.zy).rgb; if (w.y > .1) o += w.y * textureGrad(scanD, vec3(p.xz + .37, 3.), dx.xz, dy.xz).rgb; if (w.z > .1) o += w.z * textureGrad(scanD, vec3(p.xy + .71, 3.), dx.xy, dy.xy).rgb; return o; }
// 1枚に4つ詰めた写真から読む
void atl(vec2 t, float L, float q, vec2 a, vec2 b, vec3 N, vec3 dx, vec3 dy, out vec4 d, out vec4 nq, out vec3 g){ vec2 o = vec2(mod(q, 2.), floor(q * .5)); t = clamp(fract(t), .003, .997) * .5 + o * .5; d = textureGrad(scanD, vec3(t, L), a * .5, b * .5); nq = textureGrad(scanN, vec3(t, L), a * .5, b * .5); vec3 T = (dx * b.y - dy * a.y) * (a.x * b.y - b.x * a.y < 0. ? -1. : 1.); T -= N * dot(N, T); float tl = dot(T, T); T = tl > 1e-20 ? T / sqrt(tl) : normalize(abs(N.y) < .9 ? vec3(N.z, 0., -N.x) : vec3(1., 0., 0.)); vec3 B = cross(N, T); vec2 e = nq.xy * 2. - 1.; g = T * e.x + B * e.y; }
`;const BODY=`vec3 w3 = pow(abs(N), vec3(5.)); w3 = max(w3 - .02, 0.); w3 /= w3.x + w3.y + w3.z; float dist = distance(camP, wp), nv0 = clamp(dot(N, V), .16, 1.), n1 = vn(wp * .055 + 3.), n2 = vn(wp * .23), n3 = vn(wp * 1.1); vec4 d; vec3 g; n = N; alb = vec3(.5); rough = .5;
  float out_ = open > .5 && wp.y > -1.5 ? 1. : 0., snow = 0., bare = 0., rockK = 0., cavK = 1.; vec3 gScan = vec3(0.); float lScan = .5; int kd = vM; vec3 vi = refract(-V, N, .763); vi /= max(-dot(vi, N), .6);      // 氷に入った視線は屈折して立つ。寝かせたまま読むと、近づくときに模様が何mも滑る
 
 #ifdef INST
  const float LY[7] = float[7](0., 0., 0., 0., 1., 1., 1.), QD[7] = float[7](0., 1., 2., 3., 0., 1., 2.); vec4 nq; vec2 ua = dFdx(vU), ub = dFdy(vU); atl(vU, LY[kd], QD[kd], ua, ub, N, dx, dy, d, nq, gScan); lScan = lum(pow(d.rgb, vec3(2.2))); cavK = nq.a; kd = 0;
  // 黒い岩が顔を出す所と、氷の所を、大きなむらで分ける
  rockK = smoothstep(.56, .66, vn(wp * vec3(.020, .032, .020) + 41.) * .8 + n2 * .22 + (lScan - .2) * .25) * out_ * (1. - .85 * smoothstep(55., 95., wp.y));      // 空の氷の塔は、岩を出さず明るい氷にする
 #endif
  if (kd == 9) {      // 船。fl の 0=船体 .5=綱と帆柱 1=帆
    float q = floor(fl * 2. + .5); vec2 t = (vU - .5) * 32.; vec4 nq; atl(t, 2., q, dFdx(t), dFdy(t), N, dx, dy, d, nq, g); vec3 c = pow(d.rgb, vec3(2.2)); float l = lum(c); ao = nq.a;
    if (q > 1.5) { alb = mix(vec3(.30, .030, .020), vec3(.44, .10, .065), smoothstep(.2, .7, n3 * .6 + n2 * .5)) * (.45 + .9 * l); rough = .85; float tr = pow(sat(dot(-V, sunDir)), 3.) * .8 + .25; em += sunCol * sat(-dot(N, sunDir)) * vX.z * tr * alb * vec3(1.6, .7, .5) * .8; }
    else { alb = c * (q > .5 ? vec3(.50, .44, .38) : vec3(.42, .35, .29)); rough = mix(.38, .75, l); }
    n = normalize(N + g * (q > 1.5 ? .5 : 1.)); float pf = 0.;
    if (q < .5 && abs(N.y) < .8) { bool xz = abs(N.x) > abs(N.z); vec2 a = xz ? vec2(wp.z, wp.y) : vec2(wp.x, wp.y); vec4 e, e2; vec3 ge; atl(a * .15, 2., 3., (xz ? dx.zy : dx.xy) * .15, (xz ? dy.zy : dy.xy) * .15, N, dx, dy, e, e2, ge); vec3 pc = pow(e.rgb, vec3(2.2)); pf = smoothstep(.10, .40, lum(pc)); alb = mix(alb * (.45 + 2.2 * smoothstep(.0, .10, lum(pc))), pc * vec3(.92, .97, 1.) * .8, pf * smoothstep(.35, .62, n1 * .5 + n2 * .5)); n = normalize(n + ge * .8); }      // 板の継ぎ目と、まだらに張りついた霜
    float sub = open > .5 && wp.y < -2. ? 1. : 0., wd = dot(n, normalize(vec3(-.4, .25, -.9))), fr = smoothstep(.15, .85, wd + (n3 - .5) * .9 + (vn(wp * 4.3) - .5) * .5) * (q > 1.5 ? .45 : .75), sw = smoothstep(.42, .72, N.y + (n3 - .5) * .5) * (q > 1.5 ? .5 : 1.), gz = smoothstep(.55, .75, n1 * .5 + n2 * .55) * step(q, 1.5) * .5;      // 霧氷は風上の面だけ。上を向いた面に雪、所々を氷の膜が包む
    if (sub > .5) { alb = mix(alb * vec3(1.5, 1.7, 1.5), vec3(.20, .30, .24), smoothstep(.45, .75, n2 * .6 + N.y * .3)); em += max(vC, 0.) * alb * vec3(1.2, 1.6, 1.6); }
    else { alb = mix(alb, vec3(.26, .38, .44), gz); rough = mix(rough, .14, gz); alb = mix(alb, vec3(.62, .69, .76), max(fr, sw)); rough = mix(rough, .85, max(fr, sw)); n = normalize(mix(n, normalize(N + (vec3(vn(wp * 5.), vn(wp * 5. + 9.), vn(wp * 5. + 19.)) - .5) * .8), max(fr, sw) * .7)); }
    em += alb * max(vC, 0.) * 0.;
  } else if (kd == 4) { ice3(wp, dx, dy, w3, .16, 5., d, g); alb = pow(d.rgb, vec3(2.2)) * vec3(.9, 1.05, 1.1) * (.6 + .8 * n1); alb = mix(alb, vec3(.42, .52, .56), max(smoothstep(.55, .75, n2) * .5, fl)); rough = .8; n = normalize(N + g * .9); }
  else {
    if (kd == 1) { snow = smoothstep(.50, .74, N.y + (n2 - .5) * .34) * smoothstep(-1.2, .8, wp.y + n2); float st_ = vn(vec3(wp.xz * .10, 1.)) * .50 + vn(vec3(wp.xz * .021, 7.)) * .6 + (n2 - .5) * .22 + (n3 - .5) * .20 + (vn(wp * 3.7) - .5) * .13; bare = max(fl * smoothstep(.20, .29, st_), smoothstep(.66, .71, st_) * step(.93, N.y)) * smoothstep(.86, .95, N.y); snow *= 1. - bare; }
    else if (kd == 0 || kd == 5) { snow = out_ * smoothstep(.40, .86, N.y + gScan.y * .6 + (n2 - .5) * .30 + (n3 - .5) * .16) * smoothstep(.10, .48, N.y + (n3 - .5) * .10); }      // 切り立った面には雪を載せない。境はぼかす
    vec3 iceA = vec3(0.), iceE = vec3(0.), iN = N; float iR = .2;
    if (snow < .98) {
      float fd = smoothstep(150., 30., dist), cs = kd == 1 ? .055 : .075; vec3 c0 = ck(wp, dx, dy, w3, cs), c1 = ck(wp + vi * .55 + 5., dx, dy, w3, cs * 1.35), c2 = ck(wp + vi * 1.1 + 11., dx, dy, w3, cs * .62);
      // 積もった年ごとの層。白い泡の氷と、青く澄んだ氷と、岩の粉の黒い筋が重なる
      float wy = wp.y + (vn(wp * vec3(.018, .05, .018) + 7.) - .5) * 26. + dot(wp.xz, vec2(.06, -.04)), l1 = vn(vec3(wp.xz * .012, wy * .42)), l2 = vn(vec3(wp.xz * .03 + 9., wy * 1.7)), wh = kd == 1 || out_ < .5 ? smoothstep(.55, .85, n1 * .6 + n2 * .4) * .35 : smoothstep(.36, .72, l1 * .62 + l2 * .24 + n1 * .22 + (n3 - .5) * .16) * (.55 + .45 * n2), dirt = kd == 1 || kd == 5 || out_ < .5 ? 0. : smoothstep(.055, .0, abs(l1 - .335)) * smoothstep(.35, .6, l2 + n2 * .3) * .75;
      float thick = smoothstep(.25, .75, n1), cr = sat(c0.r * .62 + c1.r * .40 + c1.g * .20 + c2.r * .22 + c2.g * .22) * mix(.45, 1., fd), bub = c1.b * .5 + c2.b * .35;
      vec3 deepC = mix(vec3(.004, .030, .052), vec3(.020, .135, .185), thick); iceA = deepC + vec3(.50, .66, .72) * cr * (kd == 1 ? .62 : .30) + vec3(.35, .5, .55) * bub * fd * .35; iceA = mix(iceA, vec3(.44, .56, .63), wh * (kd == 5 ? .35 : .72)); iceA = mix(iceA, vec3(.060, .062, .066), dirt);
      vec4 dg; vec3 gg, g7; float sg = kd == 1 ? .30 : .13;
     #ifdef INST
      // 大きな岩肌はいつも敷いておき、近づくにつれて細かい岩肌を長い距離でゆっくり重ねる。途中で模様が入れ替わって見えないようにするため
      ice3(wp, dx, dy, w3, .024, 5., dg, gg); { float kq = smoothstep(150., 12., dist); if (kq > 0.) { vec4 df; vec3 gf; ice3(wp, dx, dy, w3, .13, 5., df, gf); dg.rgb = mix(dg.rgb, vec3(.356), kq * .6) * mix(vec3(1.), df.rgb / .356, kq); gg = gg * (1. - .5 * kq) + gf * kq; } }
     #else
      ice3(wp, dx, dy, w3, sg, kd == 1 ? 6. : 5., dg, gg);
     #endif
      iR = mix(kd == 1 ? .055 : .11, .55, sat(wh * .75 + c0.r * .3 + dirt)); iN = normalize(N + gg * (kd == 1 ? .06 : kd == 5 ? .15 : mix(.28, .75, wh)) + (vec3(n3, vn(wp * 1.3 + 9.), vn(wp * 1.2 + 21.)) - .5) * (kd == 1 ? .035 - .029 * smoothstep(.2, .7, fl) : .20));
      float thin = 1.;
      if (kd == 1) { float rs = smoothstep(.86, .70, N.y) * out_ * smoothstep(12., 30., wp.y + n1 * 20.); if (rs > .01) { vec4 r1; vec3 q1; ice3(wp, dx, dy, w3, .014, 5., r1, q1); float sl = lum(r1.rgb) * 1.3; iceA = mix(iceA, vec3(.075, .080, .094) * (.35 + 2.1 * sl) * (.7 + .6 * vn(vec3(wp.xz * .01, wp.y * .16))), rs); iN = normalize(mix(iN, normalize(N + q1 * 1.5), rs)); iR = mix(iR, .75, rs); thin = 1. - rs; snow = max(snow, rs * smoothstep(.52, .80, iN.y + (n2 - .5) * .3)); } }      // 遠くの山は、雪をかぶった黒い岩
     #ifdef INST
      // 写真の岩の凹凸を、氷と岩の両方に使う
      gScan += gg * .8 * smoothstep(50., 110., dist); lScan *= mix(1., .45 + 1.2 * lum(dg.rgb), smoothstep(50., 110., dist) * .8); iN = normalize(N + gScan * 1.1 + gg * .30 * smoothstep(60., 8., dist)); iceA = mix(iceA, iceA * (.45 + 2.6 * lScan) + vec3(.05, .07, .08) * lScan * 2., .8); vec3 rk = pow(d.rgb, vec3(2.2)); rk = mix(vec3(lum(rk)), rk, .35) * vec3(.52, .55, .62) * (.7 + .5 * lum(dg.rgb)); iceA = mix(iceA, rk * (.5 + 1.0 * lum(dg.rgb)), rockK); iR = mix(iR, .62, rockK); ao = cavK; thin = 1. - rockK;
     #endif
     #ifdef INST
      if (wp.y < -2.) iceA *= vec3(1.25, 1.35, 1.35);
     #endif
      float edge = pow(1. - clamp(dot(N, V), 0., 1.), 3.); iceE = max(vC, 0.) * vec3(.07, .36, .50) * (.10 + .55 * thick * (1. - wh * .5) + cr * .35 + edge * .30) * thin * (kd == 1 ? .4 : 1.) * mix(1., .45 + 1.1 * smoothstep(.01, .30, lum(vC)), 1. - open);
      if (out_ > .5 && kd != 1) iceE += sunCol * vX.z * thin * vec3(.10, .34, .42) * (pow(sat(dot(-V, sunDir)), 4.) * .16 + .012) * (1. - wh * .6);      // 日に透けて、縁が青緑に光る
      // 薄い氷の窓。窓そのものは白く光り、まわりの氷へ青くにじむ。離れた所は暗く沈める
      if (open < .5 && wp.y > winP[0].w && kd != 2) { float a = 0., b = 0.; for (int i = 0; i < WINN; i++) { float q = distance(wp, winP[i].xyz); a += smoothstep(5.6 + (n2 - .5) * 3.4, 1.6, q); b += exp(-q * q * .0034); } iceE *= .20 + 1.5 * min(b, 1.3); iceA *= .45 + .75 * min(b, 1.); iceE += litLamp * (vec3(1.2, 2.2, 2.7) * a * (.30 + .7 * cr + .3 * thick) + vec3(.012, .11, .22) * b * (.25 + cr)); vec3 lf = vec3(.0044, .0184, .0330) * (.30 + .75 * thick + .55 * (n2 - .5) + 1.5 * cr + .7 * edge) * (.72 + .28 * N.y); iceE += litLamp * lf * (1. - .7 * min(b, 1.)); }      // 窓から遠い所にも、氷を伝って回るかすかな青い光
      if (kd == 1) { float rd = smoothstep(.25, .75, fl); iceA *= mix(1., .80, rd); iceE *= mix(1., .55, rd);
       if (rd > .01) {      // 氷の道: 霜のまだら、こすれた白い傷、大きく走る割れ目、割れ目に沿って付いた雪
        float near = smoothstep(120., 25., dist), f0 = vn(vec3(wp.xz * .13, 5.)) * .55 + n2 * .27 + n3 * .13 + vn(wp * 3.3) * .05, hoar = smoothstep(.50, .74, f0); vec2 br = wp.xz + (vec2(vn(wp * .9 + 3.), vn(wp * .9 + 23.)) - .5) * .30; float ca = cos(.7), sb = sin(.7); br = vec2(br.x * ca - br.y * sb, br.x * sb + br.y * ca);
        vec3 b0 = textureGrad(scanD, vec3(br * .021, 3.), dx.xz * .021, dy.xz * .021).rgb; float brk = smoothstep(.40, .62, vn(vec3(wp.xz * .045, 13.))), c1 = smoothstep(.30, .75, b0.r) * near * (.35 + .65 * brk), halo = b0.g * near * .5;
        vec4 dr, d2; vec3 g1, g2; ice3(wp, dx, dy, vec3(0., 1., 0.), .21, 6., dr, g1); float sn1 = lum(dr.rgb); hoar = sat(hoar * (.35 + 1.1 * sn1));
        float sc = 0.; if (dist < 55.) { for (int i = 0; i < 2; i++) { float a = float(i) * .8 + .35 + (n1 - .5) * 1.2; vec2 q = vec2(dot(wp.xz, vec2(cos(a), sin(a))), dot(wp.xz, vec2(-sin(a), cos(a)))); sc += smoothstep(.72, .90, vn(vec3(q.x * .22, q.y * 5.5, float(i) * 9.))) * smoothstep(.55, .72, vn(vec3(q * .14, float(i) * 5. + 2.))); } sc = min(sc, 1.) * smoothstep(55., 12., dist); }
        iceA = mix(iceA, vec3(.44, .54, .61) * (.65 + .6 * sn1), hoar * .60 * rd); iceA = mix(iceA, vec3(.50, .60, .67), max(sc * .28, halo * .35) * rd); iceA = mix(iceA, vec3(.66, .73, .79), c1 * .80 * rd); iR = mix(iR, .55, max(max(hoar, sc * .35), c1) * rd); iR = mix(iR, max(iR, .24), rd);      /* 崖の縞がそのまま映ると、道が横じまの水面に見える */ iceE *= 1. - .6 * hoar * rd; iN = normalize(iN + g1 * (.10 + .55 * hoar) * rd * near); } }
      if (kd == 7) { vec4 sh4 = texture(scanD, vec3(vU + vec2(dot(vi, vec3(0., 1., 0.)) * .010, 0.) + (vec2(n2, n3) - .5) * .006, 4.)); float sh = smoothstep(.10, .8, sh4.r); iceE *= 1. - .95 * sh; iceA *= 1. - .80 * sh; iR = mix(iR, .22, sh); iceE += vec3(1.2, .46, .11) * sh4.b * sh4.b * (.7 + .6 * n3); }      // 氷の向こうに、灯りをともしたまま凍った船
      if (kd == 2) { float m = vn(wp * .03); iceA *= .6; iceE = litLamp * vec3(.16, .62, .60) * smoothstep(-30., -3., wp.y) * (.35 + 1.3 * m) * (.16 + .6 * thick + .9 * cr) * 1.15; }
    }
    if (snow > .02) { vec4 d5, d6; vec3 g5, g6; ice3(wp, dx, dy, vec3(0., 1., 0.), .33, 6., d5, g5); ice3(wp, dx, dy, vec3(0., 1., 0.), .045, 7., d6, g6); vec2 wv = vec2(dot(wp.xz, vec2(.406, .914)), dot(wp.xz, vec2(-.914, .406))); float sa = vn(vec3(wv.x * .10, wv.y * .55 + vn(wp * .12) * 3., 3.)), sb = vn(vec3(wv.x * .10 + .1, wv.y * .55 + .3 + vn(wp * .12) * 3., 3.)); vec3 a = vec3(.74, .775, .83) * (.62 + .45 * lum(d5.rgb)) * (.86 + .22 * n1) * (.88 + .24 * sa);
      if (kd == 1 && fl > .02) a *= mix(1., .80 + .2 * n3, fl);      // 踏み固めた雪
      vec3 sn = normalize(N + g5 * .75 + g6 * .9 + vec3(-.914, 0., .406) * (sa - sb) * 1.6 * smoothstep(120., 30., dist) + (vec3(vn(vec3(wp.xz * .9, wp.y).xzy), .5, vn(wp * .9 + 7.)) - .5) * .28);      // 風が刻んだ雪の筋
      n = normalize(mix(iN, sn, snow)); alb = mix(iceA, a, snow); rough = mix(iR, .82, snow); ao = mix(ao, 1., snow * .6); em += iceE * (1. - snow);
      if (dist < 60.) { vec3 c = floor(wp * 26.); float k = step(.9965, gh(c)); vec3 h = normalize(vec3(gh(c + 1.), gh(c + 2.), gh(c + 3.)) - .5); em += k * snow * pow(max(dot(h, normalize(V + sunDir)), 0.), 6.) * (max(vC, 0.) + sunCol * .4) * 5. * smoothstep(60., 12., dist); } }
    else { n = iN; alb = iceA; rough = iR; em += iceE; }
  }
  if (deepK.w > .5 && vM == 1 && (deepK.w > 1.5 || length(cross(deepK.xyz - camP, normalize(wp - camP))) > 19.)) { alb = vec3(0.); em = vec3(.004, .016, .029); rough = 1.; }      // 洞窟の奥にいるあいだ、壁の外の雪原は暗く塗る。壁の継ぎ目のすき間から、日の当たった雪が点になって漏れるため。出口が見える所では、出口の輪の中だけをふつうに描く
  if (!(dot(n, n) > .5)) n = N;`;export function frost(g,w,win){const deep={value:new THREE.Vector4},mats=new Set;w.root.traverse(o=>{if(o.material?.defines?.SCAN!==void 0)mats.add(o.material)});for(const m of mats){const f=m.fragmentShader,a=f.indexOf("float ly = float(vM); vec4 d"),end="rough *= gRough[6];",b=f.indexOf(end,a),v="void main(){";if(a<0||b<0){console.warn("氷の材質を差し替えられません（gfx の版が変わりました）");continue}m.uniforms.winP={value:win};m.uniforms.deepK=deep;m.fragmentShader=f.slice(0,a)+BODY.replaceAll("WINN",win.length)+f.slice(b+end.length);const i=m.fragmentShader.lastIndexOf(v);m.fragmentShader=m.fragmentShader.slice(0,i)+PARS.replaceAll("WINN",win.length)+m.fragmentShader.slice(i);if(m.defines.INST!==void 0){const v0="vM = int(ila);",f0="sunV(wp + N * .06)";if(m.vertexShader.includes(v0)&&m.fragmentShader.includes(f0)){m.vertexShader=m.vertexShader.replace("flat out float vF;","flat out float vF, vS;").replace(v0,v0+" { const float RS[7] = float[7](5.3, 10.1, 4.1, 2.5, 1.3, .9, 1.4); vS = ip.w * RS[clamp(vM, 0, 6)] * .045; }");m.fragmentShader=m.fragmentShader.replace("flat in float vF;","flat in float vF, vS;").replaceAll(f0,"sunV(wp + N * .06 + (sunDir + N) * vS)")}else console.warn("岩の影を浮かせられません（gfx の版が変わりました）")}m.needsUpdate=true}return deep}
