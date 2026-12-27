// Вход: анфилада залов. Свет загорается зал за залом, при прокрутке зритель идёт к «Старому дубу».
// Вся сцена считается в одном шейдере: стены, проёмы, паркет с отражением и настоящие картины.
(() => {
  const H = document.documentElement, $ = s => document.querySelector(s);
  const sec = $('.enter'), cv = $('#enf'), txt = $('.enter .txt'), cap = $('.enter .cap'), go = $('.enter .btn');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const data = JSON.parse($('#enf-data').textContent), N = 4;
  // метры: до первой стены, шаг залов, толщина стены, высота
  const D0 = 3.4, S = 3.1, T = .3, END = D0 + N * S, OAK = [1.9, 1.9 / data.oak.ar];

  let WRw, WRt, g = null, U = {}, raf = 0, cam = 0, goal = 0, mx = 0, my = 0, gx = 0, gy = 0, t0 = -1, on = !H.classList.contains('dark'), walk = 0, sharp = 1, slow = 0, last = 0, busy = false, fresh = 0;

  const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
#define N ${N}
uniform vec2 R,O; uniform float FZ; uniform int M; uniform vec3 E; uniform float L[N+2]; uniform vec3 C[N+1];
uniform vec4 WL[N],WR[N],SL[N+1],SR[N+1]; uniform vec2 OK; uniform sampler2DArray A; uniform sampler2D K; out vec4 o;
const float D0=${D0.toFixed(2)},S=${S.toFixed(2)},T=${T.toFixed(2)},HT=3.5,EY=1.52;
const vec3 WHITE=vec3(.80,.775,.72);
float dw(int k){ return k==0?1.12:.9; } float dh(int k){ return k==0?2.55:2.45; }
float bw(int k){ return k==0?9.:2.75; }
float hs(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(hs(i),hs(i+vec2(1,0)),k.x),mix(hs(i+vec2(0,1)),hs(i+1.),k.x),k.y); }
float LB=1.;
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
// картина в раме на стене: q — точка относительно центра, s — размер, ft — размер пикселя на стене
void hang(inout vec3 c,inout float li,vec2 q,vec2 s,float layer,float ft,float ax){
  vec2 h=s*.5,dq=abs(q)-h; float d=max(dq.x,dq.y);
  li+=.62*exp(-pow(q.x/(h.x*1.25+.3),2.)-pow((q.y-.12)/(h.y*1.15+.42),2.));
  if(d>.05){ c*=1.-.5*exp(-max(box(q+vec2(0,.075),h+.03),0.)/.06); return; }
  if(d>.016){ float p=(d-.016)/.034; vec2 e=abs(q)-h; float up=e.y>e.x?(q.y>0.?1.:-1.):0.; c=mix(vec3(.33,.235,.115),vec3(.20,.135,.062),p)*(1.+up*(p-.35)*.9); if(p<.16)c=vec3(.50,.385,.20); return; }
  if(d>0.){ c=vec3(.012,.01,.008); return; }
  vec2 u=vec2(q.x/s.x+.5,.5-q.y/s.y);
  if(layer<-.5) c=lin(textureLod(K,u,max(0.,log2(LB*ft/s.x*float(textureSize(K,0).x)))).rgb);
  else c=lin(textureGrad(A,vec3(u,layer),vec2(LB*ft*ax/s.x,0),vec2(0,LB*ft/s.y)).rgb);
  li=.86+(li-.86)*.5;
}
float glow(int k){ return .02+L[k]+.05*L[k+1]+(k>0?.05*L[k-1]:0.); }
vec3 casing(float d){ float s=1.-.30*smoothstep(.022,.0,abs(d-.035))-.22*smoothstep(.02,.0,abs(d-.115))+.06*sin(d*60.); return WHITE*s; }
// стена с проёмом (или глухая последняя), вид в лоб
vec3 wall(int k,vec2 p,float ft){
  vec3 c=C[k]*(1.+(vn(p*38.)-.5)*.05*smoothstep(.03,.0,ft)); float li=.70+.10*smoothstep(0.,HT,p.y),b=bw(k);
  li*=1.-.34*exp(-(b-abs(p.x))/.3)-.10*exp(-p.y/.3)-.16*exp(-(HT-p.y)/.25);
  if(k<N){
    vec4 l=WL[k],r=WR[k]; if(l.w>=0.)hang(c,li,p-vec2(l.x,EY+.08),l.yz,l.w,ft,1.); if(r.w>=0.)hang(c,li,p-vec2(r.x,EY+.08),r.yz,r.w,ft,1.);
    float d=max(abs(p.x)-dw(k),p.y-dh(k)),y=p.y-dh(k);
    c*=1.-.28*exp(-max(d-.15,0.)/.10);
    if(d<.15)c=casing(d);
    if(y>.15&&y<.27&&abs(p.x)<dw(k)+.16+(y-.15)*.7){ c=WHITE*(1.08-.5*smoothstep(.05,.0,abs(y-.16))-.2*smoothstep(.02,.0,abs(y-.23))); }
    vec2 q=vec2(p.x,y-.51)/vec2(1.9,.38);
    if(abs(q.x)<.5&&abs(q.y)<.5&&k>0){ float a=textureGrad(A,vec3(q.x+.5,.5-q.y,float(${data.pics.length}+k)),vec2(ft/1.9,0),vec2(0,ft/.38)).r; c=mix(c,vec3(.018,.02,.021),a*.86); }
  } else hang(c,li,p-vec2(0,EY+.03),OK,-1.,ft,1.);
  if(p.y<.17)c=WHITE*(p.y>.145?.7:.95); if(p.y>HT-.15)c=WHITE*(1.-.35*smoothstep(.02,.0,abs(HT-.10-p.y)));
  return c*li*glow(k);
}
vec3 side(int k,float z,float y,float sg,float ft,float ax){
  float z0=k==0?-3.:D0+float(k-1)*S+T,z1=D0+float(k)*S,m=(z0+z1)*.5; vec3 c=C[k]; float li=.66+.1*smoothstep(0.,HT,y);
  li*=1.-.34*exp(-(z1-z)/.3)-.34*exp(-(z-z0)/.3)-.16*exp(-(HT-y)/.25);
  vec4 s=sg<0.?SL[k]:SR[k]; if(s.w>=0.)hang(c,li,vec2((z-m)*-sg,y-EY-.08)*vec2(-1.,1.)*vec2(sg<0.?-1.:-1.,1.),s.yz,s.w,ft,ax);
  if(y<.17)c=WHITE*(y>.145?.7:.95); if(y>HT-.15)c=WHITE*(1.-.35*smoothstep(.02,.0,abs(HT-.10-y)));
  return c*li*glow(k);
}
// паркет французской ёлкой
vec3 floorc(int k,vec2 p,float ft,float gr){
  float w=.52,u=p.x/w+.5,f=abs(fract(u)-.5)*2.,cd=floor(u),v=(p.y+f*w*.5*(mod(cd,2.)<.5?1.:1.))/.105,id=floor(v);
  float vis=smoothstep(.05,.012,ft/gr),tone=hs(vec2(id,cd+(fract(u)>.5?.5:0.)*7.));
  vec3 c=mix(vec3(.066,.038,.021),vec3(.112,.066,.036),mix(.5,tone,vis));
  float e=min(fract(v),1.-fract(v))*.105,j=min(f,1.-f)*w*.5; c*=1.-.45*vis*max(smoothstep(.006,.0,e),smoothstep(.006,.0,j));
  float z0=k==0?-3.:D0+float(k-1)*S+T,z1=D0+float(k)*S;
  float ao=1.-.45*exp(-(bw(k)-abs(p.x))/.25)-(abs(p.x)>dw(min(k,N-1))||k==N?.4*exp(-(z1-p.y)/.22):0.);
  return c*ao*glow(k)*1.05;
}
vec3 trace(vec3 ro,vec3 rd,out int fk,out vec3 hp){
  fk=-1; hp=vec3(0);
  for(int k=0;k<=N;k++){
    float zf=D0+float(k)*S; if(k<N&&ro.z>=zf+T)continue;
    float px=1./(FZ*abs(rd.z));
    if(ro.z<zf){
      float tw=(zf-ro.z)/rd.z,b=bw(k),tx=((rd.x>0.?b:-b)-ro.x)/rd.x,ty=((rd.y>0.?HT:0.)-ro.y)/rd.y;
      if(min(tx,ty)<tw){
        if(tx<ty){ vec3 p=ro+rd*tx; return side(k,p.z,p.y,sign(rd.x),tx*length(rd)/FZ,abs(rd.z/rd.x)); }
        vec3 p=ro+rd*ty; if(rd.y>0.){ float a=1.-.25*exp(-(bw(k)-abs(p.x))/.4)-.2*exp(-(zf-p.z)/.4); return vec3(.72,.70,.65)*a*.86*glow(k); }
        fk=k; hp=p; return floorc(k,p.xz,ty*length(rd)/FZ,max(.04,-rd.y/length(rd)));
      }
      vec3 p=ro+rd*tw; if(k==N)return wall(k,p.xy,tw/FZ);
      if(abs(p.x)>dw(k)||p.y>dh(k))return wall(k,p.xy,tw/FZ);
    }
    // толщина стены: откосы проёма
    float te=(zf+T-ro.z)/rd.z,tx=((rd.x>0.?dw(k):-dw(k))-ro.x)/rd.x,ty=((rd.y>0.?dh(k):0.)-ro.y)/rd.y;
    if(min(tx,ty)<te){ float t=min(tx,ty); vec3 p=ro+rd*t; float m=clamp((p.z-zf)/T,0.,1.),lg=mix(glow(k),glow(k+1),m);
      if(ty<tx&&rd.y<0.){ fk=k; hp=p; return vec3(.066,.039,.022)*lg; }
      return WHITE*(ty<tx?.55:.74)*(1.-.18*smoothstep(.1,.0,abs(m-.5)))*lg; }
  }
  return vec3(0);
}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)-O+vec2(.0137,.0119); vec3 rd=vec3(f.x/FZ,-f.y/FZ,1.),ro=vec3(E.x,EY+E.y,E.z),hp,h2; int k,k2;
  vec3 c=trace(ro,rd,k,hp);
  if(k>=0){ // лак: отражение размыто по вертикали, каждая плашка чуть наклонена
    float u=hp.x/.52+.5,f2=abs(fract(u)-.5)*2.; float id=floor((hp.z+f2*.26)/.105),pl=hs(vec2(id,floor(u)+(fract(u)>.5?.5:0.)*7.))-.5;
    float fr=.05+.42*pow(1.-abs(rd.y)/length(rd),4.),j=hs(gl_FragCoord.xy); LB=7.; vec3 q=vec3(0);
    for(int i=0;i<M;i++){ vec3 r=vec3(rd.x+pl*.006,-rd.y*(1.+(float(i)+j-float(M)*.5)*.18/float(M))+pl*.006,rd.z); q+=trace(hp+vec3(0,.001,0),r,k2,h2); } c+=q/float(M)*fr; }
  c=mix(c,1.-exp(-c*1.25),smoothstep(.55,1.2,max(c.r,max(c.g,c.b))));
  o=vec4(pow(max(c,0.),vec3(1./2.2))+(hs(gl_FragCoord.xy)-.5)/255.,1);
}`;

  const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2) * 1.1);
  function init() {
    g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!g) return false;
    const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
    const P = g.createProgram();
    g.attachShader(P, mk(g.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0,1); }')); g.attachShader(P, mk(g.FRAGMENT_SHADER, FS));
    g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(P)); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    'R O FZ M E L C WL WR SL SR OK A K'.split(' ').forEach(n => U[n] = g.getUniformLocation(P, n));
    // картины и названия залов лежат слоями одной текстуры
    const Q = 768, Z = data.pics.length + N, an = g.getExtension('EXT_texture_filter_anisotropic');
    const arr = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, arr);
    g.texStorage3D(g.TEXTURE_2D_ARRAY, 10, g.RGBA8, Q, Q, Z);
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    if (an) g.texParameterf(g.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = Q;
    const put = i => { g.activeTexture(g.TEXTURE0); g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, Q, Q, 1, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D_ARRAY); fresh = performance.now(); wake(); };
    const load = (src, f) => { const i = new Image(); i.onload = () => f(i); i.src = src; };
    data.pics.forEach((p, i) => load(p.src, im => { x.drawImage(im, 0, 0, Q, Q); put(i); }));
    document.fonts.load('400 60px Ysabeau', 'Хопёр').catch(() => 0).then(() => data.names.forEach((n, i) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, Q, Q); x.save(); x.scale(1, 5); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '400 84px Ysabeau'; x.letterSpacing = '4px'; x.fillText(n, Q / 2, Q / 10); x.restore(); put(data.pics.length + i);
    }));
    const oak = g.createTexture(), big = i => { g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, oak); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); wake(); };
    x.fillStyle = '#777'; x.fillRect(0, 0, Q, Q); big(c); load(data.oak.src, big);
    g.uniform1i(U.A, 0); g.uniform1i(U.K, 1); g.uniform2f(U.OK, OAK[0], OAK[1]);
    g.uniform3fv(U.C, data.walls.flatMap(hex));
    const F = a => a.flatMap(v => { if (!v) return [0, 0, 0, -1]; const [i, xx, h] = v; return [xx, h * data.pics[i].ar, h, i]; });
    WRw = F(data.WR); WRt = [0, 0, 0, -1, ...WRw.slice(4)];
    for (const n of ['WL', 'WR', 'SL', 'SR']) g.uniform4fv(U[n], F(data[n]));
    return true;
  }

  // на телефоне проём по центру и выше, текст ложится на тёмный пол
  function lens() {
    const w = cv.clientWidth, h = cv.clientHeight, tall = w < 801, p = Math.min(1, cam / (D0 + S * .6)), k = p * p * (3 - 2 * p);
    const fz = tall ? Math.min(w * 1.22, h * .7) : Math.min(h * .97, w * .56);
    const end = END - Math.max(OAK[1] * fz / (h * .6), OAK[0] * fz / (w * (tall ? .86 : .62)));
    return { w, h, tall, fz: fz, end, ox: w * (tall ? .5 : .62 + (.5 - .62) * k), oy: h * (tall ? .4 + .04 * k : .53 + (.46 - .53) * k) };
  }
  const flick = t => { if (t < 0) return 0; const K = [[0, .0], [.07, .7], [.12, .06], [.2, .85], [.27, .25], [.5, 1]]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const [a, b] = K[i - 1], [c, d] = K[i]; return b + (d - b) * (t - a) / (c - a); } return 1; };
  const light = (k, now) => !on ? 0 : t0 < 0 || calm ? 1 : flick((now - t0) / 1000 - [0, .5, .85, 1.2, 1.6][k]);

  function wake() { if (g && !raf) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const v = lens(), room = sec.offsetHeight - v.h;
    if (!walk) goal = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) * v.end : 0;
    const e = calm ? 1 : .13; cam += (goal - cam) * e; if (Math.abs(goal - cam) < .002) cam = goal;
    mx += (gx - mx) * .06; my += (gy - my) * .06; if (Math.abs(gx - mx) + Math.abs(gy - my) < .002) { mx = gx; my = gy; }
    if (scrollY > room + v.h * 1.1) return;
    // слабая видеокарта: чёткость и отражения снижаются, пока ходьба не станет плавной; в покое кадр снова чёткий
    const dt = now - last; last = now;
    if (busy && dt > 30 && now - fresh > 700) { if (++slow > 2) { sharp = Math.max(.34, sharp * Math.max(.6, Math.min(.9, 20 / dt + .1))); slow = 0; } } else if (dt < 22) slow = Math.max(0, slow - 1);
    const still = !(cam !== goal || mx !== gx || my !== gy || walk || (t0 >= 0 && now - t0 < 2600));
    const dpr = devicePixelRatio || 1, full = v.tall ? Math.min(2, dpr) : Math.min(1.75, Math.max(1.5, dpr)), r = full * (still && sharp > .5 ? 1 : sharp), W = Math.round(v.w * r), Y = Math.round(v.h * r);
    if (cv.width !== W || cv.height !== Y) { cv.width = W; cv.height = Y; }
    const calmer = 1 - Math.min(1, cam / v.end), ex = mx * (mx < 0 ? .09 : .26) * calmer, ey = my * .07 * calmer;
    g.viewport(0, 0, W, Y); g.uniform2f(U.R, W, Y); g.uniform2f(U.O, v.ox * r, v.oy * r); g.uniform1f(U.FZ, v.fz * r); g.uniform1i(U.M, sharp > .8 ? 4 : sharp > .5 ? 2 : 1); g.uniform4fv(U.WR, v.tall ? WRt : WRw); g.uniform3f(U.E, ex, -ey, cam);
    const li = [0, 1, 2, 3, 4].map(k => light(k, now)); g.uniform1fv(U.L, [...li, 0]);
    g.drawArrays(g.TRIANGLES, 0, 3);
    // имя написано на первой стене и уходит вместе с ней
    const s = D0 / Math.max(.4, D0 - cam), q = Math.max(0, 1 - (s - 1) / .55);
    if (v.tall) { txt.style.transform = `translateY(${cam * 60}px)`; }
    else { const b = [txt.offsetLeft, txt.offsetTop]; txt.style.transformOrigin = `${v.ox - b[0]}px ${v.oy - b[1]}px`; txt.style.transform = `translate(${-ex * v.fz / D0}px,${-ey * v.fz / D0}px) scale(${s})`; }
    txt.style.opacity = q; txt.style.visibility = q ? '' : 'hidden';
    const z = Math.max(0, Math.min(1, (cam / v.end - .9) / .09)); cap.style.opacity = z; cap.style.visibility = z ? 'visible' : 'hidden';
    busy = !still; if (busy) wake();
  }

  function lightOn() {
    if (!H.classList.contains('dark')) return;
    H.classList.replace('dark', 'lit'); localStorage.svet = 1; on = true; t0 = performance.now(); wake();
    setTimeout(() => H.classList.remove('lit'), 3200);
  }
  $('.switch').onclick = lightOn; $('.night').onclick = lightOn;
  $('#off').onclick = () => { delete localStorage.svet; scrollTo(0, 0); on = false; t0 = -1; cam = goal = 0; H.classList.remove('lit'); H.classList.add('dark'); wake(); $('.switch').focus({ preventScroll: true }); };
  const bar = () => { document.body.classList.toggle('solid', scrollY > sec.offsetHeight - 100); wake(); };
  addEventListener('scroll', bar, { passive: true }); addEventListener('resize', wake);

  try { if (H.classList.contains('gl') && !init()) throw Error('нет WebGL2'); } catch (e) { console.warn(e.message); g = null; H.classList.remove('gl'); }
  if (g) {
    if (matchMedia('(hover:hover)').matches && !calm) addEventListener('pointermove', e => { gx = e.clientX / innerWidth * 2 - 1; gy = e.clientY / innerHeight * 2 - 1; if (scrollY < sec.offsetHeight) wake(); }, { passive: true });
    // «Войти»: шаг через порог в первый зал, затем его страница
    go.addEventListener('click', e => {
      if (calm || e.button || e.ctrlKey || e.metaKey || e.shiftKey || walk) return;
      e.preventDefault(); walk = 1; const a = cam, b = D0 + T + .5, t = performance.now();
      const step = n => { const p = Math.min(1, (n - t) / 1250), k = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; cam = goal = a + (b - a) * k; wake(); p < 1 ? requestAnimationFrame(step) : location.href = go.href; };
      requestAnimationFrame(step);
    });
    addEventListener('pageshow', e => { if (e.persisted) { walk = 0; wake(); } });
    cv.addEventListener('webglcontextlost', () => H.classList.remove('gl'));
  }
  bar();
})();
