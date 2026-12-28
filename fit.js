// Примерка: картина и комната в одном масштабе. Всё считается в сантиметрах
(() => {
  const D = JSON.parse(document.querySelector('#data').textContent), $ = s => document.querySelector(s);
  const S = $('.stage'), bg = $('.bg'), hang = $('.hang'), pic = $('.hang img'), dims = $('.dims'), file = $('#file');
  const FR = { net: [0, ''], dub: [3, 'linear-gradient(100deg,#b08d62,#c4a377 40%,#a98557)'], bel: [3, '#eceae4'], tem: [2.5, '#2b2623'], bag: [5, 'linear-gradient(135deg,#8d7443,#c0a870 30%,#8a713f 55%,#b39a62 80%,#7f6838)'] };
  let work = D.works.find(w => w.id === new URLSearchParams(location.search).get('k')) || D.works[0];
  let room = D.rooms.find(r => r.id === (Math.max(work.h, work.w) <= 30 ? 'komod' : 'gostinaya')), frame = 'dub', at = null, k = 1, ox = 0, oy = 0, mine = null;
  const EN = document.documentElement.lang === 'en', T = (ru, en) => EN ? en : ru, CM = T('см', 'cm');
  const n = (x, d = 1) => String(+x.toFixed(d)).replace('.', T(',', '.'));

  function layout() {
    const W = S.clientWidth, H = S.clientHeight;
    k = Math.max(W / room.width, H / room.height);
    if (room.own) k = Math.min(W / room.width, H / room.height);
    ox = (W - room.width * k) / 2; oy = room.own ? (H - room.height * k) / 2 : H - room.height * k;
    Object.assign(bg.style, { width: room.width * k + 'px', height: room.height * k + 'px', left: ox + 'px', top: oy + 'px' });
    place();
  }
  const outer = () => { const f = FR[frame][0]; return [work.w + 2 * f, work.h + 2 * f]; };
  function centre() { // над мебелью, как советуют вешать: просвет 20–25 см, в музее центр на 150 см
    const [, h] = outer(), p = room.pxcm;
    if (room.own) return [room.width / 2, room.height * .42];
    const y = room.id === 'muzey' ? room.floor - 150 * p : room.bottom - (room.id === 'komod' ? 16 : 24) * p - h * p / 2;
    return [room.cx, Math.max(y, -oy / k + h * p / 2 + 12)];
  }
  function place() {
    const [w, h] = outer(), p = room.pxcm;
    at ??= centre();
    const x0 = Math.max(0, -ox / k), y0 = Math.max(0, -oy / k), x1 = room.width - x0, y1 = room.own ? room.height : room.bottom;
    at[0] = Math.min(Math.max(at[0], x0 + w * p / 2), Math.max(x0 + w * p / 2, x1 - w * p / 2));
    at[1] = Math.min(Math.max(at[1], y0 + h * p / 2), Math.max(y0 + h * p / 2, y1 - h * p / 2));
    Object.assign(hang.style, { width: w * p * k + 'px', height: h * p * k + 'px', left: ox + (at[0] - w * p / 2) * k + 'px', top: oy + (at[1] - h * p / 2) * k + 'px' });
    hang.style.setProperty('--fw', FR[frame][0] * p * k + 'px'); hang.style.setProperty('--fc', FR[frame][1] || 'transparent');
    hang.classList.toggle('framed', frame !== 'net');
    const f = FR[frame][0], up = room.floor ? Math.round((room.floor - at[1]) / p) : 0;
    dims.textContent = `${T('Картина', 'Painting')} ${n(work.h)}×${n(work.w)} ${CM}` + (f ? `, ${T('с рамой', 'framed')} ${n(h)}×${n(w)}` : '') + (room.item ? `. ${room.item} ${room.cm} ${CM}` : '') + (up && room.id !== 'komod' ? `. ${T('Центр на высоте', 'Centre at')} ${up} ${CM}` : '');
  }
  const press = (box, id) => document.querySelectorAll(box + ' button[data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  function setRoom(r) { room = r; at = null; bg.src = r.src; bg.alt = r.name; press('.rooms', r.id); S.classList.remove('calib'); layout(); }
  function setWork(w) {
    work = w; at = null; pic.src = w.src; pic.alt = w.t; $('#ttl').textContent = w.t; $('#sz').textContent = `${w.m}. ${n(w.h)}×${n(w.w)} ${CM}`;
    $('#page').href = `kartina-${w.id}.html`; press('.works', w.id); history.replaceState(null, '', '?k=' + w.id); place();
  }
  document.querySelectorAll('.rooms button[data-id]').forEach(b => b.onclick = () => b.dataset.id === 'svoya' ? (mine && room !== mine ? setRoom(mine) : file.click()) : setRoom(D.rooms.find(r => r.id === b.dataset.id)));
  document.querySelectorAll('.frames button').forEach(b => b.onclick = () => { frame = b.dataset.id; press('.frames', frame); place(); });
  document.querySelectorAll('.works button').forEach(b => b.onclick = () => { setWork(D.works.find(w => w.id === b.dataset.id)); if (innerWidth <= 800) S.scrollIntoView({ behavior: 'smooth' }); });

  let grab = null;
  hang.addEventListener('pointerdown', e => { hang.setPointerCapture(e.pointerId); grab = [e.clientX, e.clientY, ...at]; });
  hang.addEventListener('pointermove', e => { if (!grab) return; at = [grab[2] + (e.clientX - grab[0]) / k, grab[3] + (e.clientY - grab[1]) / k]; place(); });
  ['pointerup', 'pointercancel'].forEach(t => hang.addEventListener(t, () => grab = null));
  hang.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); at = [at[0] + d[0] * room.pxcm, at[1] + d[1] * room.pxcm]; place(); } });

  // своя стена: фото остаётся в браузере, масштаб задаёт предмет известной ширины
  const a = $('#ha'), b = $('#hb'), err = $('#err');
  file.onchange = () => {
    const f = file.files[0]; if (!f) return; err.textContent = '';
    const u = URL.createObjectURL(f), t = new Image();
    t.onerror = () => { err.textContent = T('Это фото не открылось. Подойдёт JPG или PNG.', 'This photo did not open. Try a JPG or PNG.'); URL.revokeObjectURL(u); };
    t.onload = () => {
      mine = { id: 'svoya', own: true, name: T('Своя стена', 'Your wall'), src: u, width: t.naturalWidth, height: t.naturalHeight, pxcm: t.naturalWidth / 300, cal: [.3, .7] };
      $('.rooms [data-id=svoya] .th').style.cssText = `background-image:url(${u})`; $('#other').hidden = false; setRoom(mine); calib();
    };
    t.src = u; file.value = '';
  };
  function calib() { S.classList.add('calib'); marks(); $('#cm').focus({ preventScroll: true }); }
  const marks = () => { [a, b].forEach((h, i) => h.style.left = ox + mine.cal[i] * room.width * k + 'px'); };
  [a, b].forEach((h, i) => {
    const set = x => { mine.cal[i] = Math.min(1, Math.max(0, x)); marks(); };
    h.addEventListener('pointerdown', e => h.setPointerCapture(e.pointerId));
    h.addEventListener('pointermove', e => { if (h.hasPointerCapture(e.pointerId)) set((e.clientX - S.getBoundingClientRect().left - ox) / (room.width * k)); });
    h.addEventListener('keydown', e => { const d = { ArrowLeft: -.004, ArrowRight: .004 }[e.key]; if (d) { e.preventDefault(); set(mine.cal[i] + d); } });
  });
  $('.cal form').onsubmit = e => {
    e.preventDefault(); const cm = parseFloat($('#cm').value.replace(',', '.')), px = Math.abs(mine.cal[1] - mine.cal[0]) * mine.width;
    if (!(cm > 0) || px < 8) { $('#cal-err').textContent = T('Нужны две метки по краям предмета и его ширина в сантиметрах.', 'Set both marks on the edges of the object and give its width in centimetres.'); return; }
    $('#cal-err').textContent = ''; mine.pxcm = px / cm; S.classList.remove('calib'); at = null; place(); $('#again').hidden = false;
  };
  $('#again').onclick = () => { if (room !== mine) setRoom(mine); calib(); };
  $('#other').onclick = () => file.click();
  addEventListener('resize', () => { layout(); if (S.classList.contains('calib')) marks(); });
  press('.frames', frame); setRoom(room); setWork(work);
})();
