import*as THREE from"three";const here=p=>new URL(p,import.meta.url).href;export const HEAT=`vec3 heatC(float t){ t = clamp(t, 0., 1.); return vec3(smoothstep(.10, .62, t) * 5.2 + t * t * 5., pow(t, 2.6) * 3.6, pow(t, 6.) * 1.15); }`;export const FIELD=`uniform sampler2D lavaT; const float PD = 5.2;
vec3 lt(vec2 p){ return texture(lavaT, p).rgb; }
vec2 h22(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031, .1030, .0973)); a += dot(a, a.yzx + 33.33); return fract((a.xx + a.yz) * a.zy); }
// 皮の割れ目までの距離
float plate(vec2 p, float t){ vec2 n = floor(p), f = fract(p), mg, mr; float md = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), o = .5 + .42 * sin(t + 6.2831 * h22(n + g)), r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), o = .5 + .42 * sin(t + 6.2831 * h22(n + g)), r = g + o - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); } return md; }
// 戻り値: 高さ(0〜1)、割れ目の熱、模様の向き xy
vec4 flow1(vec2 u, float big, float t){ vec3 a = lt(u / (17. * big)), b = lt(u / (5.3 * big) + .37); vec2 w = u + (a.gb - .5) * 5. * big; float e = plate(w / (6.5 * big), t * .10), crack = smoothstep(.13, .0, e + (b.r - .5) * .10); return vec4(a.r * .62 + b.r * .38, crack, (a.gb - .5) * .9 + (b.gb - .5) * .8); }
vec4 flowL(vec2 u, vec2 v, float big, float t){ float k0 = time / PD, a = floor(k0), b = floor(k0 + .5), f = abs(fract(k0) * 2. - 1.); vec2 s0 = h22(vec2(a, 3.)) * 40., s1 = h22(vec2(b, 9.)) * 40.; return mix(flow1(u - v * (fract(k0) - .5) * PD + s0, big, t), flow1(u - v * (fract(k0 + .5) - .5) * PD + s1, big, t), f); }`;let tex=null;export const lavaTex=async()=>tex||=await new THREE.TextureLoader().loadAsync(here("tex/lava.webp")).then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;return t});export function lavaMaterial(g,map,{heat={value:1},grow={value:0},world=false,big=1,drift=[.5,.3],cross=false}={}){const defs={};if(world)defs.LAVA_WP=1;if(cross)defs.CROSS=1;return new THREE.ShaderMaterial({name:"lava",glslVersion:THREE.GLSL3,side:THREE.DoubleSide,defines:defs,uniforms:{...g.U,lavaT:{value:map},heat,grow,big:{value:big},drift:{value:new THREE.Vector2(...drift)}},vertexShader:`out vec3 wp; out vec4 v; out vec2 lq;
#ifndef LAVA_WP
in vec4 q;
#endif
void main(){ vec4 p = modelMatrix * vec4(position, 1.); wp = p.xyz; lq = position.xy;
#ifdef LAVA_WP
 v = vec4(p.xz, 4., 0.);
#else
 v = q;
#endif
 gl_Position = projectionMatrix * viewMatrix * p; }`,fragmentShader:g.COMMON+g.NOISE+HEAT+FIELD+`uniform float heat, grow, big; uniform vec2 drift; in vec3 wp; in vec4 v; in vec2 lq; out vec4 o;
void main(){ float d = distance(camP, wp); int k = int(v.z + .5); vec2 u = v.xy, vel = drift; float B = big, hot = heat, edge = v.w;
 if (k == 0) { float r = length(u) + .01; vel = vec2(-u.y, u.x) / r * .8 + u / r * .7; B = 1.7; edge = smoothstep(.25, 1., v.w); }
 else if (k == 1) { vel = vec2(mix(5.4, 1.6, edge * edge), 0.); B = .8; }
 else if (k == 2) { vel = vec2(.7, .5); B = .62; }
 else if (k == 3) { vel = vec2(mix(5., 1.5, edge * edge), 0.); B = 1.15; }
 else if (k == 5) { edge += (vn(vec3(wp.xz * .33, 2.)) - .5) * 1.25 + (vn(vec3(wp.xz * 1.3, 7.)) - .5) * .5; if (edge > 1.) discard; edge = sat(edge); vel = vec2(-1.7, .25) * (1. - .7 * edge); B = .62; }
#ifdef CROSS
 u = lq; vel = vec2(.06, .03);
#endif
 vec4 f = flowL(u, vel, B, time); float lod = smoothstep(500., 90., d); float pat = f.x;
 // 大きなむら: 熱い所は皮が薄く、冷えた所は黒い板になる
 float zone = vn(vec3(u / (23. * B) - vel * time * .012, time * .03 + 4.)); float T = f.y * mix(.12, 1.02, smoothstep(.22, .72, zone)) + smoothstep(.60, .18, pat) * smoothstep(.34, .74, zone) * .85 + .10 * zone;
 if (k == 1) T *= .62 * mix(.22, 1., smoothstep(.40, .66, vn(vec3(u / 19. - vel * time * .02, 21.)) * .65 + vn(vec3(u / 6.5, 5.)) * .35)); else if (k == 0) T *= .82; else if (k == 5) T *= smoothstep(.25, .55, vn(vec3(wp.xz * .055, 13.)) * .7 + vn(vec3(wp.xz * .19, 3.)) * .3) * 1.05;      // 道ばた: 所々は黒く固まり、所々だけ割れて光る
 T *= mix(1., .16, edge * edge * edge) * mix(.80, 1., lod); 
#ifdef CROSS
 { float c = min(abs(lq.x - lq.y), abs(lq.x + lq.y)) * .7071, n = (pat - .5) * 1.1; T = max(T * .20, smoothstep(1.7, .2, c + n) * smoothstep(1., .93, length(lq) * drift.x) * 1.05); }
#else
 if (k == 3) { float front = grow - v.x; T *= mix(.10, 1., smoothstep(-4., 26., front)); T += .5 * smoothstep(20., 0., abs(front - 6.)) * step(1., grow) * (1. - edge); }
#endif
 T = clamp(T * hot, 0., 1.);
 vec3 N = normalize(cross(dFdx(wp), dFdy(wp))); if (dot(N, camP - wp) < 0.) N = -N; vec3 a = normalize(abs(N.y) > .8 ? cross(N, vec3(0., 0., 1.)) : cross(vec3(0., 1., 0.), N)), b = cross(N, a); vec3 n = normalize(N + (a * f.z + b * f.w) * 1.5 * lod); vec3 V = normalize(wp - camP);
 float sh = shS(wp + N * .1, 0.) * step(3.5, 4. - float(k == 1 || k == 2)); vec3 alb = vec3(.030, .027, .026) * (.6 + pat * 1.1), c = alb * (envDiff(n) * 1.5 + sunCol * sh * sat(dot(n, sunDir)));
 vec3 R = reflect(V, n); if (dot(R, N) < 0.) R -= 2. * dot(R, N) * N; float F = .03 + .35 * pow(1. - sat(dot(-V, n)), 5.); c += env(R, .42) * F * (1. - T) * (k == 5 ? .12 : .7); if (k == 5) c *= .75;
 vec3 e = heatC(T) * (1. + .12 * sin(time * 1.7 + zone * 20.)); o = vec4(c + cap(e, 2.6), 1.); }`})}
