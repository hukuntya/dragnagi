import*as THREE from"three";import{COMMON,NOISE,QUALITY}from"./glsl.js";import{U}from"./stage.js";export const skinU={wear:{value:null},lit:{value:new THREE.Color(1,.5,.2)}};export const liveU={liveA:{value:null},liveB:{value:null},liveMix:{value:0},liveK:{value:0}};export const skin=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...skinU,...liveU},side:THREE.DoubleSide,vertexShader:`in vec4 at; out vec4 va; out vec3 wp, wn, lp, ln; void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
 m = m * instanceMatrix; lp = position + vec3(instanceMatrix[3].xyz * 3.);
#else
 lp = position + vec3(modelMatrix[0].x * 0.);
#endif
 vec4 p = m * vec4(position, 1.); wp = p.xyz; wn = mat3(m) * normal; ln = normal; va = at; gl_Position = projectionMatrix * viewMatrix * p; }`,fragmentShader:COMMON+NOISE+`
#ifdef ULTRA
uniform samplerCube liveA, liveB; uniform float liveMix, liveK; vec3 envL(vec3 d, float r){ vec3 a = env(d, r); if (liveK < .01) return a; float l = 8. * sqrt(r) * .92; return mix(a, mix(textureLod(liveA, d, l).rgb, textureLod(liveB, d, l).rgb, liveMix), liveK); }
#else
#define envL env
#endif
uniform sampler2D wear; uniform vec3 lit; uniform float clipY; in vec4 va; in vec3 wp, wn, lp, ln; out vec4 o;
void main(){ if (wp.y < clipY) discard; vec3 N = normalize(wn), V = normalize(camP - wp); if (dot(N, V) < 0. && !gl_FrontFacing) N = -N;
  if (va.a > .5) { o = vec4(fogFwd(lit * (1.4 + 2.2 * pow(sat(dot(N, V)), 2.)), wp), 0.); return; }
  float ty = va.b * 255., ao = pow(sat(va.r), 1.15); vec3 bw = abs(ln) + 1e-3; bw = pow(bw / max(bw.x, max(bw.y, bw.z)), vec3(6.)); bw /= bw.x + bw.y + bw.z;
  vec3 w = texture(wear, lp.zy * .7).rgb * bw.x + texture(wear, lp.xz * .7).rgb * bw.y + texture(wear, lp.xy * .7).rgb * bw.z; float ns = vn(lp * 9.), nf = vn(lp * 34.);
  float edge = smoothstep(.62, 1.05, va.g * (.45 + .55 * ns) + nf * .28) * smoothstep(26., 9., distance(wp, camP)), grime = sat((1. - ao) * 1.5) * (.6 + .5 * ns) + w.r * .55;
  vec3 alb; float r, m = 0., cc = 0., cloth = 0.;
  if (ty < 90.) { alb = ty < 30. ? vec3(.70, .68, .62) : vec3(.55, .105, .03); r = .34 + w.r * .5 + w.b * .3; cc = 1. - edge; float chip = max(edge, smoothstep(.5, .75, w.g + va.g * .3) * .7); alb = mix(alb, vec3(.33, .32, .31), chip); m = chip * .95; r = mix(r, .3 + .25 * nf, chip); alb *= 1. - w.g * .25; }
  else if (ty < 150.) { alb = mix(vec3(.052, .056, .062), vec3(.36, .35, .34), edge * .85); m = .9; r = .36 + w.r * .5 + nf * .1; }
  else if (ty < 190.) { alb = vec3(.56, .55, .53); m = 1.; r = .2 + w.r * .45 + w.b * .3; }
  else if (ty < 210.) { alb = vec3(.012, .014, .018); r = .07 + w.r * .12; cc = 1.; }        // 兜の前面
  else if (ty < 230.) { alb = vec3(.30, .042, .022) * (.8 + .4 * ns); r = .74; cloth = 1.; }    // 乗り手の服
  else { alb = vec3(.022); r = .62 + .2 * nf; }
  alb = mix(alb, alb * vec3(.32, .27, .22), sat(grime) * .8); r = mix(r, .8, sat(grime) * .5); cc *= 1. - sat(grime) * .8;
  // 走るほど、脚と腹から土が付く。水に入ると落ちる
  if (dirtM > .01) { float h = dot(wp - glowPos, macU), dd = dirtM * smoothstep(.55, -1.0, h) * smoothstep(.62 - dirtM * .42, .95 - dirtM * .35, ns * .55 + nf * .30 + w.r * .5 + .12); dd = sat(dd * 1.25); alb = mix(alb, vec3(.27, .195, .115) * (.8 + .4 * nf), dd * .88); r = mix(r, .93, dd); cc *= 1. - dd; m *= 1. - dd; }
  // 水から出た直後: 濡れて艶が出て、水の筋が後ろへ流れる
  if (wetM > .01) { float st = vn(vec3(lp.x * 26., lp.y * 26., lp.z * 5. + time * 3.)), wv_ = wetM * smoothstep(-.35, .5, st - .75 + wetM); r = mix(r, .07 + .1 * st, wv_ * .9); alb *= 1. - .35 * wv_ * (1. - m); cc = max(cc, wv_); N = normalize(N + (vec3(st, vn(lp * 31. + time), vn(lp * 27. - time)) - .5) * .30 * wv_); }
  // 細かな凹凸
  vec3 bmp = vec3(vn(lp * 60. + 3.), vn(lp * 60. + 19.), vn(lp * 60. + 41.)) - .5; N = normalize(N + bmp * .025 + (w.b - .1) * .03);
  if (cloth > 0.) { vec3 q = lp * vec3(11., 11., 30.); vec3 fo = vec3(vn(q), vn(q + 17.), vn(q + 31.)) - .5; vec3 wv = sin(lp.zxy * 900.) * smoothstep(9., 3., distance(wp, camP)); N = normalize(N + fo * .5 + wv * .06); }
  float under = step(0., dep(wp)), nv = sat(dot(N, V)) + 1e-3, a = max(r * r, .015); vec3 f0 = mix(vec3(under > .5 ? .012 : .04), alb, m), df = alb * (1. - m); vec3 R = reflect(-V, N);
  vec3 I = envDiff(N); I = mix(vec3(lum(I)), I, .7) * 2.6 + vec3(.012, .013, .015) * (.6 + .4 * dot(N, V)); float so = sat(pow(nv + ao, exp2(-16. * r - 1.)) - 1. + ao); vec3 c = df * I * ao + envL(R, r) * envBRDF(f0, r, nv) * so;
  float fc = (.04 + .96 * pow(1. - nv, 5.)) * cc * (under > .5 ? .35 : 1.); c = c * (1. - fc) + envL(R, .06) * fc * so;
  float nl = dot(N, sunDir); if (nl > 0.) { float sh = shS(wp + N * .04, 1.); if (sh > 0.) { sh *= shM(wp + N * .045); vec3 H = normalize(V + sunDir); float nh = sat(dot(N, H)), vh = sat(dot(V, H)); vec3 L = sunAt(wp) * sh * (under > .5 ? caustic(wp) : 1.); c += L * nl * (df + D(nh, a) * Vis(nl, nv, a) * Fs(f0, vh) + D(nh, .03) * Vis(nl, nv, .03) * fc * .5) * mix(1., ao, .4); } }
  c += lit * .05 * (1. - ao) * df * 4.;
  o = vec4(fogFwd(c, wp), 0.); }`});export async function loadParts(step,D="data/"){const[J,b]=await Promise.all([fetch(D+"machine.json").then(r=>r.json()),fetch(D+"machine.bin").then(r=>r.arrayBuffer())]);step();const P={};for(const k in J){const m=J[k],g=new THREE.BufferGeometry,il=(n,T,o,s,z,q)=>g.setAttribute(n,new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new T(b,o,m.n*s),s),z,0,q));il("position",Float32Array,m.p,3,3,false);il("normal",Int8Array,m.nr,4,3,true);il("at",Uint8Array,m.a,4,4,true);g.setIndex(new THREE.BufferAttribute(new(m.w?Uint32Array:Uint16Array)(b,m.x,m.i),1));P[k]=g}return P}
