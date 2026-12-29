import*as THREE from"three";import{COMMON,NOISE,QUALITY}from"./glsl.js";import{U}from"./stage.js";import{liveU}from"./skin.js";export const LIGHT=`
struct Surf { vec3 alb; float rough, metal, coat, cloth; vec3 N; float ao; vec3 emit; };
#if defined(ULTRA) && defined(LIVE)
uniform samplerCube liveA, liveB; uniform float liveMix, liveK; vec3 envL(vec3 d, float r){ vec3 a = env(d, r); if (liveK < .01) return a; float l = 8. * sqrt(r) * .92; return mix(a, mix(textureLod(liveA, d, l).rgb, textureLod(liveB, d, l).rgb, liveMix), liveK); }
#else
#define envL env
#endif
// 土汚れと濡れ。機体ごとの dirtM / wetM で効き、脚と腹から土が付き、水から出ると水の筋が流れる
void weather(inout Surf s, vec3 p, vec3 lp){ float nf = vn(lp * 34.), ns = vn(lp * 9.);
  if (dirtM > .01) { float h = dot(p - glowPos, macU), dd = sat(1.25 * dirtM * smoothstep(.55, -1.0, h) * smoothstep(.62 - dirtM * .42, .95 - dirtM * .35, ns * .55 + nf * .30 + .22)); s.alb = mix(s.alb, vec3(.27, .195, .115) * (.8 + .4 * nf), dd * .88); s.rough = mix(s.rough, .93, dd); s.coat *= 1. - dd; s.metal *= 1. - dd; }
  if (wetM > .01) { float st = vn(vec3(lp.x * 26., lp.y * 26., lp.z * 5. + time * 3.)), w = wetM * smoothstep(-.35, .5, st - .75 + wetM); s.rough = mix(s.rough, .07 + .1 * st, w * .9); s.alb *= 1. - .35 * w * (1. - s.metal); s.coat = max(s.coat, w * (1. - s.cloth)); s.N = normalize(s.N + (vec3(st, vn(lp * 31. + time), vn(lp * 27. - time)) - .5) * .30 * w); } }
// 表面の値から色を出す。p=位置 G=形の法線（影を引く向きに使う）
vec3 light(Surf s, vec3 p, vec3 G){ vec3 V = normalize(camP - p), N = s.N; float r = s.rough, m = s.metal, ao = s.ao, under = step(0., dep(p)), nv = sat(dot(N, V)) + 1e-3, a = max(r * r, .015); vec3 f0 = mix(vec3(under > .5 ? .012 : .04), s.alb, m), df = s.alb * (1. - m), R = reflect(-V, N);
  vec3 I = envDiff(N); I = mix(vec3(lum(I)), I, .7) * 2.6 + vec3(.012, .013, .015) * (.6 + .4 * dot(N, V)); float so = sat(pow(nv + ao, exp2(-16. * r - 1.)) - 1. + ao); vec3 c = df * I * ao + envL(R, r) * envBRDF(f0, r, nv) * so * (1. - .7 * s.cloth);
  if (s.cloth > 0.) c += df * I * ao * pow(1. - nv, 3.) * .6 * s.cloth;      // 布の縁のけば立ち
  float fc = (.04 + .96 * pow(1. - nv, 5.)) * s.coat * (under > .5 ? .35 : 1.); c = c * (1. - fc) + envL(R, .06) * fc * so;
  float nl = dot(N, sunDir); if (nl > 0.) { float sh = shS(p + G * .04, 1.); if (sh > 0.) { sh *= shM(p + G * .045); vec3 H = normalize(V + sunDir); float nh = sat(dot(N, H)), vh = sat(dot(V, H)); vec3 L = sunAt(p) * sh * (under > .5 ? caustic(p) : 1.); c += L * nl * (df + D(nh, a) * Vis(nl, nv, a) * Fs(f0, vh) * (1. - .7 * s.cloth) + D(nh, .03) * Vis(nl, nv, .03) * fc * .5) * mix(1., ao, .4); } }
  return fogFwd(c + s.emit, p); }
`;export const VERT=`
#include <common>
#include <skinning_pars_vertex>
in vec4 at; out vec4 va; out vec3 wp, wn, lp, ln;
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
 mat4 mm = modelMatrix;
#ifdef USE_INSTANCING
 mm = mm * instanceMatrix;
#endif
 vec4 p = mm * vec4(transformed, 1.); wp = p.xyz; wn = mat3(mm) * objectNormal; lp = position; ln = normal; va = at; gl_Position = projectionMatrix * viewMatrix * p; }`;export function material({name="machine",surface,uniforms={},live=false,defines={},side=THREE.DoubleSide}){return new THREE.ShaderMaterial({name,glslVersion:THREE.GLSL3,side,defines:{...defines,...live&&QUALITY===3?{LIVE:1}:{}},uniforms:{...U,...live?liveU:{},wetM:{value:0},dirtM:{value:0},glowPos:{value:new THREE.Vector3},macU:{value:new THREE.Vector3(0,1,0)},...uniforms},vertexShader:VERT,fragmentShader:COMMON+NOISE+LIGHT+surface+`
uniform float clipY; in vec4 va; in vec3 wp, wn, lp, ln; out vec4 o;
void main(){ if (wp.y < clipY) discard; vec3 N = normalize(wn), V = normalize(camP - wp); if (dot(N, V) < 0. && !gl_FrontFacing) N = -N; Surf s = surface(wp, N, lp, ln, clamp(va, 0., 1.)); s.ao = sat(s.ao); s.alb = max(s.alb, 0.); weather(s, wp, lp); o = vec4(light(s, wp, N), 0.); }`})}
