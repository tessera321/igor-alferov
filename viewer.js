// Картина: лампа горит сразу, свет идёт за курсором; без движения она сама проходит по холсту.
// Нижняя панель видна всегда, Esc возвращает на шаг назад: приближение, затем зал
(() => {
  const $ = s => document.querySelector(s), B = document.body, img = $('.hold img'), cv = $('#gl');
  const bLamp = $('#lamp'), bIn = $('#in'), bOut = $('#out'), bAll = $('#all'), tip = $('.tip');
  const EN = document.documentElement.lang === 'en';
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches;
  // на телефоне холст прокручивается вместе со страницей, поэтому точки считаются от её начала
  const oy = () => touch ? scrollY : 0;
  // сколько места снизу занимает панель; на широком экране она сбоку
  const barH = () => matchMedia('(max-width:1100px)').matches ? $('.plate').offsetHeight + 24 : 0;
  let g, P, U = {}, tex, ready = false, lamp = false, live = false, raf = 0, tw = 1, th = 1;
  const cur = { x: 0, y: 0, w: 0, h: 0, a: 0 }, goal = { x: 0, y: 0, w: 0, h: 0, a: 0 };
  let gap0 = 4;
  let L = [innerWidth * .3, innerHeight * .3], home = null;

  const FS = `#version 300 es
precision highp float;
uniform sampler2D t; uniform vec2 R,L; uniform vec4 B; uniform float A,K,F,G,S; out vec4 o;
float hs(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p),k=fract(p); k=k*k*(3.-2.*k); return mix(mix(hs(i),hs(i+vec2(1,0)),k.x),mix(hs(i+vec2(0,1)),hs(i+1.),k.x),k.y); }
float Z;
float H(vec2 u){ vec3 w=vec3(.3,.59,.11); return dot(textureLod(t,u,.6+Z).rgb,w)-dot(textureLod(t,u,4.5+Z*.5).rgb,w)*.85; }
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y), u=(f-B.xy)/B.zw;
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){
    vec2 dd=max(B.xy-f,f-B.xy-B.zw); float m0=max(dd.x,dd.y), D=G*1.8;
    if(m0<G){ o=vec4(.075,.065,.05,1); return; }
    if(m0<G+D){ // тонкая рама: профиль ловит свет лампы
      float p=(m0-G)/D; vec2 nn=dd.x>dd.y?vec2(f.x<B.x?-1.:1.,0):vec2(0,f.y<B.y?-1.:1.);
      vec3 n=normalize(vec3(nn*(p*2.-1.)*.85,1)); vec2 l=(L-f)/(S*.76); float fl=exp(-dot(l,l)*2.6);
      vec3 ll=normalize(vec3(l,.45)); float df=max(dot(n,ll),0.), gl=pow(max(dot(n,normalize(ll+vec3(0,0,1))),0.),24.);
      vec3 b=mix(vec3(.62,.51,.34),vec3(.45,.36,.23),p);
      o=vec4(mix(b,b*(.3+.85*fl*df)+vec3(.5,.42,.28)*gl*fl*.55,A),1); return; }
    vec2 q=max(dd-G-D-vec2(0.,F*.4),0.); float s=.42*exp(-length(q)/(F*.9))*smoothstep(B.y,B.y+F*3.,f.y);
    vec2 m=(L-f)/(S*.76); float w=exp(-dot(m,m)*2.2)*A;
    float z=vn(f/2.)*.7+vn(f/5.)*.3; w*=1.+(z-.5)*.13; w+=(hs(f)-.5)*.012*A;
    o=vec4(max(vec3(.25,.225,.18)*w*(1.-s*1.7),0.),s); return; }
  vec3 a=textureLod(t,u,max(0.,log2(float(textureSize(t,0).x)/B.z))).rgb;
  float px=max(1.,float(textureSize(t,0).x)/B.z); Z=log2(px);
  vec2 e=1.3*px/vec2(textureSize(t,0)), l=(L-f)/(S*.76); float d=length(l);
  vec2 gr=vec2(H(u+vec2(e.x,0))-H(u-vec2(e.x,0)),H(u+vec2(0,e.y))-H(u-vec2(0,e.y)));
  vec2 ed=min(u,1.-u)*B.zw; gr*=smoothstep(1.,7.,min(ed.x,ed.y)); vec3 n=normalize(vec3(-gr*5.5/pow(px,.8),1)), ld=normalize(vec3(l,.2));
  float rel=max(dot(n,ld),0.)-ld.z, fall=exp(-d*d*3.2);
  float sp=pow(max(dot(n,normalize(ld+vec3(0,0,1))),0.),50.)*.2*smoothstep(.02,.1,length(gr));
  vec3 c=a*(.66+.46*fall)+a*rel*.8*K*(.25+fall)+sp*fall*vec3(1,.92,.78);
  c*=mix(vec3(1),vec3(1.05,1.,.93),fall);
  o=vec4(mix(a,c,A),1);
}`;
  function init() {
    if (g !== undefined) return !!g;
    g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true }) || null;
    if (!g) return false;
    const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(x)); return x; };
    P = g.createProgram();
    g.attachShader(P, mk(g.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0,1); }')); g.attachShader(P, mk(g.FRAGMENT_SHADER, FS));
    g.linkProgram(P); g.useProgram(P);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const p = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(p); g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0);
    'R L B A K F G S'.split(' ').forEach(n => U[n] = g.getUniformLocation(P, n));
    tex = g.createTexture(); put(img);
    const big = new Image(); big.onload = () => { put(big); wake(); }; big.src = img.dataset.big;
    return true;
  }
  function put(i) {
    g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    tw = i.naturalWidth; th = i.naturalHeight; ready = true;
  }
  const rest = () => { gap0 = parseFloat(getComputedStyle(img).getPropertyValue('--g')) || 4; const r = img.getBoundingClientRect(); return { x: r.left, y: r.top + oy(), w: r.width, h: r.height }; };
  const zoomed = () => home && goal.w > home.w * 1.02;

  function wake() { if (live && !raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; let d = 0; const k = calm ? 1 : .16;
    for (const i in cur) { const s = i === 'a' ? 400 : 1, r = goal[i] - cur[i]; if (Math.abs(r) * s > .4) { cur[i] += r * (i === 'a' && !calm ? .05 : k); d = 1; } else cur[i] = goal[i]; }
    if (roam()) d = 1;
    draw();
    if (d) wake(); else if (!lamp && !zoomed()) sleep();
  }
  // лампа гуляет по холсту сама, пока её не взяли; через минуту покоя останавливается
  let hand = false, t0 = 0, back = 0;
  function roam() {
    if (!lamp || calm || hand || cur.y + cur.h < oy()) return false;
    const t = (performance.now() - t0) / 1000; if (t > 60) return false;
    const b = zoomed() ? { x: 0, y: 0, w: innerWidth, h: innerHeight - barH() } : cur;
    const x = b.x + b.w * (.5 - .4 * Math.cos(t * .55)), y = b.y + b.h * (.45 - .3 * Math.cos(t * .37));
    L[0] += (x - L[0]) * .05; L[1] += (y - L[1]) * .05; return true;
  }
  const take = e => { L = [e.clientX, e.clientY + oy()]; hand = true; clearTimeout(back); if (e.pointerType !== 'mouse') back = setTimeout(() => { hand = false; t0 = performance.now(); wake(); }, 2500); };
  function draw() {
    const r = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2), w = Math.round(innerWidth * r), h = Math.round(cv.clientHeight * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.uniform2f(U.R, w, h); g.uniform2f(U.L, L[0] * r, L[1] * r); g.uniform4f(U.B, cur.x * r, cur.y * r, cur.w * r, cur.h * r);
    g.uniform1f(U.S, innerHeight * r); g.uniform1f(U.A, cur.a); g.uniform1f(U.K, Math.pow(Math.max(1, cur.w / home.w), -.75)); g.uniform1f(U.F, 26 * r); g.uniform1f(U.G, gap0 * r * Math.max(1, cur.w / home.w));
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  function start() {
    if (live) return true;
    if (!init()) return false;
    home = rest(); Object.assign(cur, home, { a: 0 }); Object.assign(goal, cur); live = true; draw(); B.classList.add('live'); return true;
  }
  function sleep() { live = false; B.classList.remove('live'); }
  function ui() {
    const z = zoomed(); B.classList.toggle('near', !!z); B.classList.toggle('lamp', lamp);
bLamp.setAttribute('aria-checked', !lamp); bLamp.querySelector('.wide').textContent = EN ? (lamp ? 'Turn on the light' : 'Turn off the light') : lamp ? 'Включить свет' : 'Выключить свет'; bAll.hidden = !z; bOut.disabled = !z; bOut.style.opacity = z ? 1 : .4;
  }
  function bound() {
    const W = innerWidth, V = innerHeight - barH();
    goal.x = goal.w > W ? Math.min(0, Math.max(W - goal.w, goal.x)) : (W - goal.w) / 2;
    goal.y = goal.h > V ? Math.min(0, Math.max(V - goal.h, goal.y)) : (V - goal.h) / 2;
  }
  function zoom(f, px, py) {
    if (!start()) return;
    // вблизи холст занимает весь экран: страница возвращается к началу, картина остаётся под пальцем
    const s = oy(); if (s) { scrollTo(0, 0); cur.y -= s; goal.y -= s; L[1] -= s; }
    px ??= innerWidth / 2; py ??= (innerHeight - barH()) / 2;
    const lim = Math.max(home.w * 2.4, tw * 1.5), w = Math.min(lim, goal.w * f);
    if (w <= home.w * 1.04) return whole();
    const k = w / goal.w;
    goal.x = px - (px - goal.x) * k; goal.y = py - (py - goal.y) * k; goal.w = w; goal.h *= k;
    bound(); ui(); wake();
  }
  function whole() { if (!live) return; Object.assign(goal, home); ui(); wake(); }
  function light(on) {
    if (on && !start()) return;
    lamp = on; goal.a = on ? 1 : 0; localStorage.lampa = on ? 'da' : 'net';
    if (on) { const b = zoomed() ? { x: 0, y: 0, w: innerWidth, h: innerHeight } : home; if (!hand) L = [b.x + b.w * .12, b.y + b.h * .16]; t0 = performance.now(); if ((localStorage.sovet | 0) < 2) { localStorage.sovet = (localStorage.sovet | 0) + 1; say(EN ? (touch ? 'Move your finger over the painting: the light brings out the brushwork' : 'Move the lamp over the painting: the light brings out the brushwork') : touch ? 'Водите пальцем по картине: свет покажет рельеф мазка' : 'Ведите лампу по картине: свет покажет рельеф мазка'); } } else say('');
    ui(); wake();
  }
  let tt; const say = s => { clearTimeout(tt); if (s) { tip.textContent = s; tip.classList.add('on'); tt = setTimeout(() => tip.classList.remove('on'), 4200); } else tip.classList.remove('on'); };

  bLamp.onclick = () => light(!lamp);
  bIn.onclick = () => zoom(1.6); bOut.onclick = () => zoom(1 / 1.6); bAll.onclick = whole;
  img.addEventListener('click', e => zoom(2.4, e.clientX, e.clientY));
  addEventListener('wheel', e => {
    if (touch || e.target.closest('.plate') || (!live && e.target !== img)) return;
    e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .04 : .0016)), e.clientX, e.clientY);
  }, { passive: false });

  const pt = new Map(); let travel = 0, gap = 0;
  const inside = e => { const y = e.clientY + oy(), m = 14; return e.clientX > cur.x - m && e.clientX < cur.x + cur.w + m && y > cur.y - m && y < cur.y + cur.h + m; };
  // палец на картине ведёт только свет, во все стороны; за стену и подпись страница листается как обычно
  cv.addEventListener('touchstart', e => { if (e.cancelable && (zoomed() || inside(e.touches[0]))) e.preventDefault(); }, { passive: false });
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !pt.size && !zoomed() && !inside(e)) return; cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); travel = 0; gap = 0; take(e); wake(); });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && !pt.has(e.pointerId)) return;
    take(e);
    const was = pt.get(e.pointerId);
    if (was) {
      const dx = e.clientX - was[0], dy = e.clientY - was[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); travel += Math.hypot(dx, dy);
      if (pt.size === 2) { const [a, b] = [...pt.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(n / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = n; }
      else if (zoomed() && travel > 4) { B.classList.add('moving'); goal.x += dx; goal.y += dy; bound(); cur.x = goal.x; cur.y = goal.y; }
    }
    wake();
  });
  const up = e => { const one = pt.size === 1; pt.delete(e.pointerId); gap = 0; B.classList.remove('moving'); if (e.type === 'pointerup' && one && travel < 6) zoomed() ? whole() : inside(e) && zoom(2.4, e.clientX, e.clientY); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k === 'Escape') zoomed() ? whole() : location.href = $('#back').href;
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { const a = $(k === 'ArrowRight' ? '#next' : '#prev'); if (a) location.href = a.href; }
    else if (k === '+' || k === '=') zoom(1.6); else if (k === '-') zoom(1 / 1.6);
    else if (/^[lд]$/i.test(k)) light(!lamp);
  });
  addEventListener('resize', () => { if (!live) return; const z = zoomed(); home = rest(); if (z) bound(); else Object.assign(goal, home, { a: goal.a }); wake(); });
  addEventListener('scroll', () => { if (live && !touch && !zoomed()) { home = rest(); Object.assign(goal, home); Object.assign(cur, home); wake(); } }, { passive: true });
  addEventListener('pointermove', e => { if (!lamp || e.pointerType !== 'mouse' || e.target === cv) return;
    // рука на панели: свет не уходит с картины, а гуляет по ней сам
    if (e.target.closest?.('.plate')) { if (hand) { hand = false; t0 = performance.now(); } } else take(e);
    wake(); });
  // лампа загорается сама, как только картина долетела со стены
  let fly = null;
  addEventListener('pagereveal', e => fly = e.viewTransition?.finished);
  async function dusk() {
    if (!B.classList.contains('lamp')) return ui();
    try { await img.decode(); await (fly || document.activeViewTransition?.finished); } catch {}
    if (B.classList.contains('lamp') && !lamp) { light(true); if (!lamp) ui(); }
  }
  addEventListener('pageswap', () => { if (live) sleep(); });
  addEventListener('pageshow', e => { if (e.persisted && lamp) { start(); wake(); } });
  dusk();
})();
