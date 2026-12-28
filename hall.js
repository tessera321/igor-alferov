// Зал: стена листается колесом, мышью и стрелками; тот же зал можно открыть списком
(() => {
  const H = document.querySelector('.hall'), B = document.body, pics = [...document.querySelectorAll('.pic')];
  const btn = document.querySelector('#view'), bar = document.querySelector('.track i'), pos = document.querySelector('.pos b');
  const small = matchMedia('(max-width:800px)'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const key = 'zal:' + location.pathname;
  let list = localStorage.vid === 'spisok', goal = null, raf = 0;

  const isList = () => list || small.matches;
  function view() {
    B.classList.toggle('aslist', isList());
    btn.querySelector('span').textContent = document.documentElement.lang === 'en' ? (list ? 'On the wall' : 'As a list') : list ? 'На стене' : 'Списком';
    if (!isList()) mark();
  }
  btn.onclick = () => { list = !list; localStorage.vid = list ? 'spisok' : 'stena'; view(); scrollTo(0, 0); };
  small.addEventListener('change', view);

  const max = () => H.scrollWidth - H.clientWidth;
  function mark() {
    const m = max(); bar.style.transform = `scaleX(${m ? H.scrollLeft / m : 0})`;
    const c = innerWidth * .55; let n = 0;
    pics.forEach(p => { if (p.getBoundingClientRect().left < c) n++; });
    pos.textContent = Math.max(1, n);
  }
  function glide() {
    const d = goal - H.scrollLeft;
    if (Math.abs(d) < 1) { H.scrollLeft = goal; goal = null; raf = 0; return; }
    const was = H.scrollLeft; H.scrollLeft += d * .14;
    if (H.scrollLeft === was) H.scrollLeft += Math.sign(d);
    raf = requestAnimationFrame(glide);
  }
  const to = x => { goal = Math.max(0, Math.min(max(), x)); if (calm) { H.scrollLeft = goal; goal = null; } else if (!raf) raf = requestAnimationFrame(glide); };
  const stop = () => { goal = null; cancelAnimationFrame(raf); raf = 0; };
  H.addEventListener('scroll', () => { if (!isList()) { mark(); sessionStorage[key] = H.scrollLeft; } }, { passive: true });
  H.addEventListener('wheel', e => {
    if (isList() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); to((goal ?? H.scrollLeft) + e.deltaY * (e.deltaMode ? 40 : 1.5));
  }, { passive: false });
  const mid = p => { const r = p.getBoundingClientRect(); return H.scrollLeft + r.left + r.width / 2 - innerWidth / 2; };
  addEventListener('keydown', e => {
    if (isList() || e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const now = goal ?? H.scrollLeft, xs = pics.map(mid), r = e.key === 'ArrowRight';
    to(r ? (xs.find(x => x > now + 40) ?? max()) : ([...xs].reverse().find(x => x < now - 40) ?? 0));
  });

  let from = null, moved = false;
  H.addEventListener('pointerdown', e => { if (isList() || e.pointerType !== 'mouse' || e.button) return; stop(); from = [e.clientX, H.scrollLeft]; moved = false; });
  addEventListener('pointermove', e => { if (!from) return; const d = e.clientX - from[0]; if (Math.abs(d) > 6) { moved = true; H.classList.add('drag'); } if (moved) H.scrollLeft = from[1] - d; });
  addEventListener('pointerup', () => { from = null; setTimeout(() => H.classList.remove('drag')); });
  H.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  H.addEventListener('dragstart', e => e.preventDefault());

  // картина перелетает со стены на свою страницу и обратно
  const name = p => { pics.forEach(x => x.firstElementChild.style.viewTransitionName = ''); if (p) p.firstElementChild.style.viewTransitionName = 'pic'; };
  H.addEventListener('click', e => { const p = e.target.closest('.pic'); if (p) name(p); });
  view();
  if (!isList() && sessionStorage[key]) H.scrollLeft = +sessionStorage[key];
  addEventListener('pagereveal', e => {
    const was = window.navigation?.activation?.from?.url || '';
    const p = pics.find(x => was.split(/[?#]/)[0] === x.href);
    if (!p) return;
    if (isList()) p.scrollIntoView({ block: 'center' }); else { stop(); H.scrollLeft = mid(p); }
    if (e.viewTransition) { name(p); e.viewTransition.finished.finally(() => name(null)); }
  });
  addEventListener('load', mark); addEventListener('resize', () => !isList() && mark());
})();
