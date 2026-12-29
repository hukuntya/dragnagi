import*as THREE from"three";export function stream(g,K){const l=K.legs.find(q=>q.mode===1),f=K.newFrame(),P=[],Q=[],I=[],m=12,a0=K.CRACK??.9;let n=0;for(let s=l.s0+24;s<l.s1-20;s+=3,n++){K.frameAt(s,f);if(f.c.y-15<1)break;const k=K.crackAt(s),R=Math.max(12.8,K.caveR(s)),a=a0*k,w=R*Math.sin(a)*.98+1.5;for(let i=0;i<=m;i++){const x=(i/m*2-1)*w,p=f.c.clone().addScaledVector(f.r,x).addScaledVector(f.u,-R*Math.cos(a)-6.5*k);P.push(p.x,p.y,p.z);Q.push(s,x,k,w);if(n&&i){const o=n*(m+1)+i;I.push(o-m-2,o-m-1,o,o-m-2,o,o-1)}}}const geo=new THREE.BufferGeometry;geo.setAttribute("position",new THREE.Float32BufferAttribute(P,3));geo.setAttribute("q",new THREE.Float32BufferAttribute(Q,4));geo.setIndex(I);const mat=new THREE.ShaderMaterial({name:"stream",glslVersion:THREE.GLSL3,side:THREE.DoubleSide,uniforms:{...g.U},vertexShader:"in vec4 q; out vec4 v; out vec3 wp; void main(){ v = q; wp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",fragmentShader:g.COMMON+g.NOISE+`in vec4 v; in vec3 wp; out vec4 o;
// 流れの速さは真ん中ほど速い。同じ模様を流し続けると、速さの差で糸のように引き伸ばされるので、2.6秒ごとに引き直した2枚を重ねる
const float PD = 2.6;
float spd(float k){ return mix(6.4, 2.2, k * k); }
float H1(vec2 u, float t){ vec2 q = u * .27; float a = vn(vec3(q, t * .5)); q = u * .62 + a * 1.1; float b = vn(vec3(q.x, q.y * 1.15, t * .9 + 7.)), c = vn(vec3(u * 1.55 + b * .8, t * 1.5 + 3.)); return a * .50 + (1. - abs(b * 2. - 1.)) * .34 + c * .16; }
float H(vec2 p, float k, vec3 f, vec4 z){ float V = spd(k); return mix(H1(vec2(p.x - f.x * PD * V, p.y) + z.xy, time), H1(vec2(p.x - f.y * PD * V, p.y) + z.zw, time), f.z); }
float web(vec2 u, float t){ float a = vn(vec3(u * .8, t * .5)), b = vn(vec3(u * 1.9 + a * 1.4, t * .8)), c = vn(vec3(u * 4.6 + b, t)); return (1. - abs(b * 2. - 1.)) * .62 + (1. - abs(c * 2. - 1.)) * .38; }
void main(){ float d = distance(camP, wp), k = min(abs(v.y) / v.w, 1.); vec2 p = v.xy;
 float t0 = time / PD, n0 = floor(t0), n1 = floor(t0 + .5); vec3 f = vec3(fract(t0) - .5, fract(t0 + .5) - .5, abs(fract(t0) * 2. - 1.)); vec4 z = vec4(n0 * 17.3, n0 * 5.7, n1 * 17.3 + 61., n1 * 5.7 + 29.); z = mod(z, 240.);
 // 遠くは細かい波を均す
 float far = 1. / (1. + d * d * .00045), h = H(p, k, f, z), e = .14 + d * .008, hx = H(p + vec2(e, 0.), k, f, z) - h, hy = H(p + vec2(0., e), k, f, z) - h;
 vec3 dx = dFdx(wp), dy = dFdy(wp), T = normalize(dx * dFdy(v.y) - dy * dFdx(v.y)), N = normalize(cross(dx, dy)); if (dot(N, camP - wp) < 0.) N = -N; T *= sign(dot(T, dx) * dFdx(v.x) + dot(T, dy) * dFdy(v.x)); vec3 B = cross(N, T); if (dot(B, dx) * dFdx(v.y) + dot(B, dy) * dFdy(v.y) < 0.) B = -B;
 // 瀬: 流れの速い浅い所。ここだけ波が立って泡が出る
 float rap = smoothstep(.44, .66, vn(vec3(v.x * .035, v.y * .06, 5.)) + .16 * (k - .4) + .34 * smoothstep(${(l.s1-190).toFixed(1)}, ${(l.s1-110).toFixed(1)}, v.x)), amp = mix(.8, 1.9, rap) * far; vec3 G = normalize(N - (T * hx + B * hy) / e * amp);
 vec3 V = normalize(wp - camP), R = reflect(V, G); if (dot(R, N) < 0.) R -= 2. * dot(R, N) * N; float F = .025 + .975 * pow(1. - sat(dot(-V, G)), 5.) * far + .22 * (1. - far) * pow(1. - sat(dot(-V, N)), 3.);
 float sh = shS(wp + N * .1, 0.); vec3 L = envDiff(N) + sunCol * sh * .8;
 // 深い所は青緑に沈み、岸ぎわは底の岩が透ける
 float edge = smoothstep(.62, 1., k + (vn(vec3(p * .35, 2.)) - .5) * .3), bed = vn(vec3(p * 1.1 + G.xz * .6, 9.)) * .6 + vn(vec3(p * 3.1 + G.xz, 4.)) * .4; vec3 deep = mix(vec3(.006, .050, .054), vec3(.030, .190, .175), smoothstep(.3, .8, h)), c = mix(deep, vec3(.15, .15, .10) * (.4 + bed), edge * .7) * (L * 1.7 + .03);
 c += env(R, mix(.10, .34, 1. - far)) * F; 
 float V0 = spd(k), wb = mix(web(vec2(p.x - f.x * PD * V0, p.y) + z.xy, time), web(vec2(p.x - f.y * PD * V0, p.y) + z.zw, time), f.z), bank = smoothstep(.72, .96, k + (vn(vec3(p.x * .5, p.y * .5, time * .3)) - .5) * .16);
 float cov = sat(max(rap * smoothstep(.42, .66, h) * .95, bank * .95)), fo = smoothstep(1. - cov * .56, 1.14 - cov * .5, wb); fo = mix(cov * .28, fo, far); 
 c = mix(c, vec3(.66, .74, .72) * (L * 1.1 + .04), sat(fo) * .85); o = vec4(c, 1.); }`});const M=new THREE.Mesh(geo,mat);M.frustumCulled=false;M.userData.on=true;return M}
