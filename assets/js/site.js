/* Backyard Ultra Bad Vilbel – Countdown, Navigation und Anmeldung */

const CONFIG = {
  // Web-App-URL aus Google Apps Script (endet auf /exec).
  // Solange sie leer ist, läuft die Anmeldung im Vorschau-Modus.
  API_URL: 'https://script.google.com/macros/s/AKfycbyAbHvAsgT4v3IN8bXIISKfNXfBfuWepQVsocDA7Laoap0Q2q1T3s6ZBQzQkuodpGD4Cg/exec',

  // true  = nur Anmeldung: Namen und E-Mail werden in die Tabelle geschrieben, keine Zahlung.
  // false = Anmeldung mit PayPal-Zahlung (braucht apps-script/Code.gs statt Code-einfach.gs).
  NUR_ANMELDUNG: true,

  // Ab hier ist die Anmeldung offen: 1. Februar 2027, 0:00 Uhr deutscher Zeit (UTC+1).
  // Davor zeigt die Seite die Erinnerung per E-Mail statt des Anmeldeformulars.
  ANMELDESTART: Date.UTC(2027, 0, 31, 23, 0, 0),

  // Countdown-Ziel: Lauftag 22.05.2027, 0:00 Uhr deutscher Zeit (Sommerzeit, UTC+2).
  // Die Startuhrzeit steht noch nicht fest. Sobald sie klar ist, hier eintragen (z. B. 10:00 Uhr = Date.UTC(2027, 4, 22, 8, 0, 0))
  // und den Hinweis unter dem Countdown in index.html anpassen.
  START: Date.UTC(2027, 4, 21, 22, 0, 0)
};

const $ = (sel, root = document) => root.querySelector(sel);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const euro = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

/* ---------- Kopfzeile und mobiles Menü ---------- */
(function navigation() {
  const header = $('#kopf');
  const toggle = $('.nav-toggle');
  const nav = $('#hauptnavigation');
  const label = $('.sr-only', toggle);

  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Menü schließen' : 'Menü öffnen';
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
  });
})();

/* ---------- Logo: Punkt läuft beim Scrollen einmal die Runde ---------- */
(function logoRunde() {
  const done = $('#route-done');
  const dot = $('#route-dot');
  if (!done || !dot || !done.getTotalLength) return;
  const laenge = done.getTotalLength();
  let geplant = false;
  const zeichne = () => {
    geplant = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const anteil = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const p = done.getPointAtLength(anteil * laenge);
    dot.setAttribute('cx', p.x.toFixed(1));
    dot.setAttribute('cy', p.y.toFixed(1));
    done.style.strokeDashoffset = String(1000 - anteil * 1000);
  };
  const plane = () => { if (!geplant) { geplant = true; requestAnimationFrame(zeichne); } };
  window.addEventListener('scroll', plane, { passive: true });
  window.addEventListener('resize', plane);
  zeichne();
})();

/* ---------- Countdown ---------- */
(function countdown() {
  const el = {
    tage: $('[data-cd="tage"]'), std: $('[data-cd="std"]'), min: $('[data-cd="min"]'), sek: $('[data-cd="sek"]'),
    tageLabel: $('[data-cd-label="tage"]'), hinweis: $('[data-cd="hinweis"]')
  };
  if (!el.tage) return;
  const pad = (n) => String(n).padStart(2, '0');
  let timer;
  const tick = () => {
    const rest = Math.max(0, Math.floor((CONFIG.START - Date.now()) / 1000));
    const tage = Math.floor(rest / 86400);
    el.tage.textContent = String(tage);
    el.tageLabel.textContent = tage === 1 ? 'Tag' : 'Tage';
    el.std.textContent = pad(Math.floor((rest % 86400) / 3600));
    el.min.textContent = pad(Math.floor((rest % 3600) / 60));
    el.sek.textContent = pad(rest % 60);
    if (rest === 0) {
      el.hinweis.textContent = 'Heute ist Lauftag!';
      clearInterval(timer);
    }
  };
  tick();
  timer = setInterval(tick, 1000);
})();

/* ---------- Anreise: Routenlink und Karte (Karte lädt erst nach Klick) ---------- */
(function anreise() {
  const karte = $('#karte');
  if (!karte) return;
  const adresse = (karte.dataset.address || 'Bad Vilbel').trim();
  const ziel = encodeURIComponent(adresse);
  const route = $('#route-link');
  if (route) route.href = 'https://www.google.com/maps/dir/?api=1&destination=' + ziel;

  $('#karte-laden').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = 'https://maps.google.com/maps?q=' + ziel + '&z=15&output=embed';
    frame.title = 'Karte: Start und Ziel in ' + adresse;
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.setAttribute('allowfullscreen', '');
    $('#karte-hinweis').remove();
    karte.appendChild(frame);
    frame.focus();
  });
})();

/* ---------- Rückblick: Slideshow ---------- */
(function slideshow() {
  const box = $('#slideshow');
  if (!box) return;
  const track = $('.slideshow__track', box);
  const slides = [...box.querySelectorAll('.slide')];
  const dots = [...box.querySelectorAll('.slideshow__dot')];
  let aktuell = 0;
  let timer = null;

  const gehe = (i) => {
    aktuell = (i + slides.length) % slides.length;
    track.scrollTo({ left: aktuell * track.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const markiere = () => {
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    aktuell = Math.min(slides.length - 1, Math.max(0, i));
    dots.forEach((d, k) => { if (k === aktuell) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  };
  const stopp = () => { clearInterval(timer); timer = null; };
  const start = () => { if (!reducedMotion && !timer) timer = setInterval(() => gehe(aktuell + 1), 5000); };

  box.querySelectorAll('.slideshow__btn').forEach((b) => b.addEventListener('click', () => { stopp(); gehe(aktuell + Number(b.dataset.dir)); }));
  dots.forEach((d, k) => d.addEventListener('click', () => { stopp(); gehe(k); }));
  track.addEventListener('scroll', () => requestAnimationFrame(markiere), { passive: true });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stopp(); gehe(aktuell + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stopp(); gehe(aktuell - 1); }
  });
  ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => box.addEventListener(ev, stopp, { passive: true }));
  box.addEventListener('pointerleave', start);

  // Nur laufen lassen, solange die Slideshow sichtbar ist
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => { if (e[0].isIntersecting) start(); else stopp(); }, { threshold: 0.4 }).observe(box);
  } else {
    start();
  }
})();

/* ---------- Video und Einblenden ---------- */
(function motion() {
  const video = $('#hero-video');
  if (video && reducedMotion) { video.removeAttribute('autoplay'); video.pause(); }

  const items = document.querySelectorAll('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach((el) => io.observe(el));
})();

/* ---------- Strecke: Karte und Höhenprofil ---------- */
(function strecke() {
  const svg = $('#route-svg');
  const chart = $('#elev-chart');
  const base = $('#route-base');
  if (!svg || !chart || !base || typeof base.getTotalLength !== 'function') return;

  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (parent) parent.appendChild(n);
    return n;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const hl = $('#route-hl');
  const hit = $('#route-hit');
  const dot = $('#strecke-punkt');
  const L = base.getTotalLength();

  // Kilometergrenzen als Anteil der Runde (aus der Strava-Aufzeichnung) und als Distanz in km
  const ANTEIL = [0, 0.1347, 0.28, 0.4282, 0.5788, 0.7306, 0.8768, 1];
  const KM = [0, 1, 2, 3, 4, 5, 6, 6.7];
  const RUNDE = KM[KM.length - 1];
  const buttons = [...document.querySelectorAll('#splits .kmsplit')];
  const HM = buttons.map((b) => Number(b.dataset.hm));
  const HOEHE = HM.reduce((acc, v) => { acc.push(acc[acc.length - 1] + v); return acc; }, [0]);

  const lin = (xs, ys, v) => {
    v = clamp(v, xs[0], xs[xs.length - 1]);
    let i = 0;
    while (i < xs.length - 2 && v > xs[i + 1]) i++;
    const t = (v - xs[i]) / (xs[i + 1] - xs[i] || 1);
    return ys[i] + t * (ys[i + 1] - ys[i]);
  };
  const anteilZuKm = (f) => lin(ANTEIL, KM, f);
  const kmZuAnteil = (k) => lin(KM, ANTEIL, k);
  const abschnitt = (k) => { for (let i = 0; i < KM.length - 2; i++) if (k < KM[i + 1]) return i; return KM.length - 2; };

  // Monotone kubische Interpolation (Fritsch-Carlson): weiche Kurve ohne Überschwinger
  const hoeheBei = ((xs, ys) => {
    const n = xs.length;
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
      x = clamp(x, xs[0], xs[n - 1]);
      let i = 0;
      while (i < n - 2 && x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  })(KM, HOEHE);

  const fmtKm = (k) => k.toFixed(1).replace('.', ',');
  const fmtM = (m) => { const r = Math.round(m); return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r) + ' m'; };

  /* --- Karte: Kilometermarken und Richtungspfeile --- */
  const marksG = $('#route-marks');
  const arrowsG = $('#route-arrows');
  const punkt = (f) => base.getPointAtLength(clamp(f, 0, 1) * L);
  const marks = [];
  for (let i = 1; i < KM.length - 1; i++) {
    const p = punkt(ANTEIL[i]);
    const g = el('g', { class: 'route__mark', transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})` }, marksG);
    const innen = el('g', { class: 'route__mark-in' }, g);
    innen.style.setProperty('--d', (0.15 + ANTEIL[i] * 1.9).toFixed(2));
    el('circle', { r: 11 }, innen);
    el('text', { y: 0.5 }, innen).textContent = String(KM[i]);
    marks[i] = g;
  }
  [0.065, 0.355, 0.655, 0.94].forEach((f) => {
    const p1 = punkt(f - 0.008), p2 = punkt(f + 0.008), p = punkt(f);
    const w = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    const g = el('g', { transform: `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${w.toFixed(1)})` }, arrowsG);
    el('circle', { r: 8.5 }, g);
    el('path', { d: 'M-2.6 -4 L2.2 0 L-2.6 4' }, g);
  });

  /* --- Höhenprofil zeichnen --- */
  const VW = 640, VH = 220, PL = 46, PR = 16, PT = 34, PB = 30;
  const minH = Math.min(...HOEHE), maxH = Math.max(...HOEHE);
  const yMin = Math.floor((minH - 4) / 10) * 10, yMax = Math.ceil((maxH + 4) / 10) * 10;
  const X = (k) => PL + (k / RUNDE) * (VW - PL - PR);
  const Xinv = (vx) => ((vx - PL) / (VW - PL - PR)) * RUNDE;
  const Y = (h) => PT + ((yMax - h) / (yMax - yMin)) * (VH - PT - PB);

  const cs = el('svg', { viewBox: `0 0 ${VW} ${VH}`, 'aria-hidden': 'true' });
  const defs = el('defs', {}, cs);
  const grad = el('linearGradient', { id: 'elev-grad', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0', 'stop-color': '#151515', 'stop-opacity': '0.14' }, grad);
  el('stop', { offset: '1', 'stop-color': '#151515', 'stop-opacity': '0.02' }, grad);
  const clipRect = el('rect', { x: 0, y: 0, width: 0, height: VH }, el('clipPath', { id: 'elev-clip' }, defs));

  const grid = el('g', { class: 'elev__grid' }, cs);
  const axis = el('g', { class: 'elev__axis' }, cs);
  for (let h = yMin; h <= yMax; h += 10) {
    el('line', { x1: PL, x2: VW - PR, y1: Y(h), y2: Y(h), class: h === 0 ? 'is-zero' : '' }, grid);
    const t = el('text', { x: PL - 8, y: Y(h) + 4, 'text-anchor': 'end' }, axis);
    t.textContent = h === 0 ? 'Start' : (h > 0 ? '+' : '−') + Math.abs(h);
  }
  KM.forEach((k, i) => {
    if (i > 0 && i < KM.length - 1) el('line', { x1: X(k), x2: X(k), y1: PT - 6, y2: VH - PB, class: 'elev__kmline' }, cs);
    const t = el('text', { x: X(k), y: VH - 10, 'text-anchor': i === 0 ? 'start' : i === KM.length - 1 ? 'end' : 'middle' }, axis);
    t.textContent = i === KM.length - 1 ? '6,7 km' : String(k);
  });

  const N = 180;
  const pts = [];
  for (let i = 0; i <= N; i++) { const k = (i / N) * RUNDE; pts.push(`${X(k).toFixed(1)} ${Y(hoeheBei(k)).toFixed(1)}`); }
  const lineD = 'M' + pts.join(' L');
  const areaD = `${lineD} L${X(RUNDE)} ${VH - PB} L${X(0)} ${VH - PB} Z`;
  el('path', { d: areaD, class: 'elev__area' }, cs);
  el('path', { d: lineD, class: 'elev__line' }, cs);
  const hlG = el('g', { 'clip-path': 'url(#elev-clip)' }, cs);
  el('path', { d: areaD, class: 'elev__area--hl' }, hlG);
  el('path', { d: lineD, class: 'elev__line--hl' }, hlG);
  const cursor = el('line', { class: 'elev__cursor', y1: PT - 10, y2: VH - PB }, cs);
  const cpt = el('circle', { class: 'elev__pt', r: 6.5 }, cs);
  chart.appendChild(cs);
  const tip = document.createElement('div');
  tip.className = 'elev__tip';
  chart.appendChild(tip);

  chart.tabIndex = 0;
  chart.setAttribute('role', 'slider');
  chart.setAttribute('aria-label', 'Höhenprofil: Position auf der Runde');
  chart.setAttribute('aria-valuemin', '0');
  chart.setAttribute('aria-valuemax', String(RUNDE));
  chart.setAttribute('aria-valuenow', '0');

  /* --- Zustand mit weichem Nachziehen --- */
  const cur = { a: 0, b: 0, o: 0, f: 0 };
  const ziel = { a: 0, b: 0, o: 0, f: 0 };
  const TAU = { a: 95, b: 95, o: 120, f: 45 };
  let raf = 0, last = 0, aktiv = -1, fest = -1, scrub = false, kmPos = 0, hover = -1;

  const render = () => {
    const len = Math.max(0, cur.b - cur.a) * L;
    hl.style.strokeDasharray = `${len.toFixed(2)} ${(L + 20).toFixed(1)}`;
    hl.style.strokeDashoffset = (-cur.a * L).toFixed(2);
    hl.style.opacity = cur.o.toFixed(3);
    const xa = X(anteilZuKm(cur.a)), xb = X(anteilZuKm(cur.b));
    clipRect.setAttribute('x', xa.toFixed(1));
    clipRect.setAttribute('width', Math.max(0, xb - xa).toFixed(1));
    hlG.style.opacity = cur.o.toFixed(3);

    const p = punkt(cur.f);
    dot.setAttribute('cx', p.x.toFixed(1));
    dot.setAttribute('cy', p.y.toFixed(1));
    const k = anteilZuKm(cur.f), h = hoeheBei(k), cx = X(k), cy = Y(h);
    cursor.setAttribute('x1', cx.toFixed(1)); cursor.setAttribute('x2', cx.toFixed(1));
    cpt.setAttribute('cx', cx.toFixed(1)); cpt.setAttribute('cy', cy.toFixed(1));
    tip.style.left = (cx / VW * 100).toFixed(2) + '%';
    tip.style.top = (cy / VH * 100).toFixed(2) + '%';
    const versatz = clamp(((cx - PL) / (VW - PL - PR)) * 100, 12, 88);
    tip.style.transform = `translate(-${versatz.toFixed(0)}%, -125%)`;
  };

  const schritt = (t) => {
    const dt = last ? Math.min(48, t - last) : 16;
    last = t;
    let bewegt = false;
    Object.keys(ziel).forEach((key) => {
      const diff = ziel[key] - cur[key];
      if (Math.abs(diff) > 0.0003) { cur[key] += diff * (1 - Math.exp(-dt / TAU[key])); bewegt = true; }
      else cur[key] = ziel[key];
    });
    render();
    if (bewegt) raf = requestAnimationFrame(schritt);
    else { raf = 0; last = 0; }
  };
  const anstossen = () => {
    if (reducedMotion) { Object.assign(cur, ziel); render(); return; }
    if (!raf) raf = requestAnimationFrame(schritt);
  };

  const zeige = (i) => {
    if (i === aktiv) return;
    const warAus = cur.o < 0.04 && ziel.o === 0;
    aktiv = i;
    if (i < 0) ziel.o = 0;
    else {
      ziel.a = ANTEIL[i]; ziel.b = ANTEIL[i + 1]; ziel.o = 1;
      // Aus dem Ruhezustand malt sich der Abschnitt von seinem Anfang her aus
      if (warAus) { cur.a = ziel.a; cur.b = ziel.a; cur.o = 1; }
    }
    svg.classList.toggle('is-active', i >= 0);
    chart.classList.toggle('is-active', i >= 0);
    buttons.forEach((b, k) => b.classList.toggle('is-on', k === i));
    marks.forEach((m, k) => { if (m) m.classList.toggle('is-on', i >= 0 && (k === i || k === i + 1)); });
    anstossen();
  };

  /* --- Kilometer-Liste --- */
  const festlegen = (i) => {
    fest = i;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === fest)));
  };
  buttons.forEach((b, i) => {
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = i; if (!scrub) zeige(i); } });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hover = -1; if (!scrub) zeige(fest); } });
    b.addEventListener('focus', () => { if (!scrub) zeige(i); });
    b.addEventListener('blur', () => { if (!scrub) zeige(hover >= 0 ? hover : fest); });
    b.addEventListener('click', () => {
      festlegen(fest === i ? -1 : i);
      zeige(fest >= 0 ? fest : (hover === i ? i : -1));
    });
  });

  /* --- Scrubben über Profil und Karte --- */
  const scrubKm = (k, sofort) => {
    k = clamp(k, 0, RUNDE);
    kmPos = k;
    const neu = !scrub;
    scrub = true;
    ziel.f = kmZuAnteil(k);
    if (neu || sofort) cur.f = ziel.f;
    svg.classList.add('is-scrub');
    chart.classList.add('is-scrub');
    tip.textContent = `km ${fmtKm(k)} · ${fmtM(hoeheBei(k))}`;
    chart.setAttribute('aria-valuenow', k.toFixed(1));
    chart.setAttribute('aria-valuetext', `Kilometer ${fmtKm(k)}, ${fmtM(hoeheBei(k)).replace('m', 'Meter')} gegenüber dem Start`);
    zeige(abschnitt(k));
    anstossen();
  };
  const scrubEnde = () => {
    if (!scrub) return;
    scrub = false;
    svg.classList.remove('is-scrub');
    chart.classList.remove('is-scrub');
    zeige(hover >= 0 ? hover : fest);
  };

  const kmAusProfil = (e) => {
    const r = cs.getBoundingClientRect();
    return Xinv(((e.clientX - r.left) / r.width) * VW);
  };
  chart.addEventListener('pointerdown', (e) => scrubKm(kmAusProfil(e)));
  chart.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) scrubKm(kmAusProfil(e)); });
  chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') scrubEnde(); });
  chart.addEventListener('pointercancel', scrubEnde);
  chart.addEventListener('blur', scrubEnde);
  chart.addEventListener('keydown', (e) => {
    const sprung = { ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1, PageUp: 1, PageDown: -1 }[e.key];
    if (sprung !== undefined) { e.preventDefault(); scrubKm((scrub ? kmPos : 0) + sprung); }
    else if (e.key === 'Home') { e.preventDefault(); scrubKm(0); }
    else if (e.key === 'End') { e.preventDefault(); scrubKm(RUNDE); }
    else if (e.key === 'Escape') scrubEnde();
  });

  // Auf der Karte direkt über die Strecke fahren
  const PROBEN = 700;
  const proben = [];
  for (let i = 0; i <= PROBEN; i++) { const p = base.getPointAtLength((i / PROBEN) * L); proben.push([p.x, p.y]); }
  const kmAusKarte = (e) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    let best = 0, bestD = Infinity;
    for (let i = 0; i <= PROBEN; i++) {
      const dx = proben[i][0] - p.x, dy = proben[i][1] - p.y, d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
    return anteilZuKm(best / PROBEN);
  };
  hit.addEventListener('pointerdown', (e) => { const k = kmAusKarte(e); if (k !== null) scrubKm(k); });
  hit.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) { const k = kmAusKarte(e); if (k !== null) scrubKm(k); } });
  hit.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') scrubEnde(); });
  hit.addEventListener('pointercancel', scrubEnde);

  // Touch: Markierung bleibt nach dem Loslassen stehen, bis woanders getippt wird
  document.addEventListener('pointerdown', (e) => {
    if (scrub && !chart.contains(e.target) && e.target !== hit) scrubEnde();
  });

  render();

  /* --- Strecke beim ersten Sichtbarwerden einzeichnen --- */
  svg.style.setProperty('--len', L.toFixed(1));
  if (!reducedMotion && 'IntersectionObserver' in window) {
    svg.classList.add('is-pending');
    const io = new IntersectionObserver((eintraege) => {
      if (!eintraege[0].isIntersecting) return;
      io.disconnect();
      requestAnimationFrame(() => {
        svg.classList.add('is-drawing');
        svg.classList.remove('is-pending');
        setTimeout(() => svg.classList.remove('is-drawing'), 3400);
      });
    }, { threshold: 0.35 });
    io.observe(svg);
  }
})();

/* ---------- Anmeldung ---------- */
(function anmeldung() {
  const form = $('#anmeldeformular');
  if (!form) return;

  const ansichten = {
    formular: $('#ansicht-formular'), zahlung: $('#ansicht-zahlung'),
    erfolg: $('#ansicht-erfolg'), zu: $('#ansicht-zu'),
    erinnerung: $('#ansicht-erinnerung'), erinnerungOk: $('#ansicht-erinnerung-ok')
  };
  const statusBox = $('#status');
  const statusText = $('#status-text');
  const statusFee = $('#status-fee');
  const formFehler = $('#formular-fehler');
  const zahlFehler = $('#zahlung-fehler');
  const paypalLaden = $('#paypal-laden');
  const paypalZiel = $('#paypal-buttons');

  let stand = null;      // letzter Status vom Server
  let daten = null;      // geprüfte Formulardaten
  let buttons = null;    // aktive PayPal-Buttons
  let sdkPromise = null;
  let serverMeldung = '';

  const zeige = (name) => {
    Object.entries(ansichten).forEach(([key, el]) => { el.hidden = key !== name; });
  };

  const meldung = (el, text) => {
    el.textContent = text || '';
    el.hidden = !text;
  };

  async function api(payload) {
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST',
      // text/plain vermeidet die CORS-Vorabfrage, die Apps Script nicht beantwortet
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  function zeigeStatus(s) {
    stand = s;
    statusBox.dataset.state = s.zustand;
    statusFee.hidden = true;

    if (s.zustand === 'erinnerung') {
      statusText.textContent = 'Die Anmeldung startet am 1. Februar 2027';
      if (!ansichten.erinnerungOk.hidden) return;
      zeige('erinnerung');
      return;
    }

    if (s.zustand === 'offen' || s.zustand === 'vorschau' || s.zustand === 'einfach') {
      if (s.zustand === 'vorschau') {
        statusText.textContent = 'Vorschau: Anmeldung noch nicht verbunden';
      } else if (s.zustand === 'einfach') {
        statusText.textContent = 'Die Anmeldung ist geöffnet';
      } else {
        statusText.textContent = s.frei === 1 ? 'Noch 1 von ' + s.plaetze + ' Plätzen frei' : 'Noch ' + s.frei + ' von ' + s.plaetze + ' Plätzen frei';
        statusFee.textContent = 'Startgebühr ' + euro(s.gebuehr);
        statusFee.hidden = false;
      }
      if (!ansichten.zahlung.hidden || !ansichten.erfolg.hidden) return;
      zeige('formular');
      return;
    }

    const texte = {
      bald: ['Anmeldung öffnet in Kürze', 'Die Anmeldung öffnet in Kürze', 'Schau bald wieder vorbei. Die 100 Startplätze werden in der Reihenfolge der Anmeldungen vergeben.'],
      ausverkauft: ['Alle ' + (s.plaetze || 100) + ' Startplätze sind vergeben', 'Alle Startplätze sind vergeben', 'Die Anmeldung ist geschlossen, weil alle Plätze belegt sind. Danke für euer Interesse!'],
      geschlossen: ['Die Anmeldung ist geschlossen', 'Die Anmeldung ist geschlossen', 'Für den Lauf am 22. Mai 2027 werden keine Anmeldungen mehr angenommen.'],
      fehler: ['Anmeldung gerade nicht erreichbar', 'Die Anmeldung ist gerade nicht erreichbar', 'Bitte lade die Seite in ein paar Minuten neu.']
    };
    const t = texte[s.zustand] || texte.fehler;
    statusText.textContent = t[0];
    if (!ansichten.erfolg.hidden) return;
    $('#zu-titel').textContent = t[1];
    $('#zu-text').textContent = t[2];
    schliesseButtons();
    zeige('zu');
  }

  async function ladeStatus() {
    if (!CONFIG.API_URL) { zeigeStatus({ zustand: 'vorschau' }); return; }
    if (CONFIG.NUR_ANMELDUNG) {
      zeigeStatus({ zustand: Date.now() < CONFIG.ANMELDESTART ? 'erinnerung' : 'einfach' });
      return;
    }
    try {
      const res = await fetch(CONFIG.API_URL + '?action=status', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const s = await res.json();
      zeigeStatus(s && s.ok ? s : { zustand: 'fehler' });
    } catch (err) {
      zeigeStatus({ zustand: 'fehler' });
    }
  }

  /* --- Formularprüfung --- */
  const regeln = {
    vorname: (v) => (v.trim().length >= 1 ? '' : 'Bitte gib deinen Vornamen ein.'),
    nachname: (v) => (v.trim().length >= 1 ? '' : 'Bitte gib deinen Nachnamen ein.'),
    email: (v) => (/^[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(v.trim()) ? '' : 'Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@beispiel.de.')
  };

  function feldFehler(input, text) {
    const feld = input.closest('.field');
    let hinweis = feld.querySelector('.field__error');
    if (!text) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      if (hinweis) hinweis.remove();
      return;
    }
    if (!hinweis) {
      hinweis = document.createElement('p');
      hinweis.className = 'field__error';
      hinweis.id = input.id + '-fehler';
      feld.appendChild(hinweis);
    }
    hinweis.textContent = text;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', hinweis.id);
  }

  Object.keys(regeln).forEach((name) => {
    const input = form.elements[name];
    input.addEventListener('blur', () => { if (input.value) feldFehler(input, regeln[name](input.value)); });
    input.addEventListener('input', () => { if (input.getAttribute('aria-invalid')) feldFehler(input, regeln[name](input.value)); });
  });
  ['bedingungen', 'datenschutz'].forEach((name) => {
    form.elements[name].addEventListener('change', (e) => { if (e.target.checked) e.target.removeAttribute('aria-invalid'); });
  });

  function pruefe() {
    let erstes = null;
    Object.keys(regeln).forEach((name) => {
      const input = form.elements[name];
      const text = regeln[name](input.value);
      feldFehler(input, text);
      if (text && !erstes) erstes = input;
    });
    let haken = true;
    ['bedingungen', 'datenschutz'].forEach((name) => {
      const box = form.elements[name];
      if (!box.checked) { box.setAttribute('aria-invalid', 'true'); haken = false; if (!erstes) erstes = box; }
    });
    meldung(formFehler, haken ? '' : 'Bitte bestätige die Teilnahmebedingungen und die Datenschutzerklärung.');
    if (erstes) { erstes.focus(); return false; }
    return true;
  }

  /* --- PayPal --- */
  function ladeSdk(clientId) {
    if (window.paypal) return Promise.resolve();
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(clientId) + '&currency=EUR&intent=capture&components=buttons&locale=de_DE';
      s.onload = resolve;
      s.onerror = () => { sdkPromise = null; reject(new Error('PayPal konnte nicht geladen werden')); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }

  function schliesseButtons() {
    if (buttons) { try { buttons.close(); } catch (err) { /* schon geschlossen */ } buttons = null; }
    paypalZiel.innerHTML = '';
  }

  const warte = (ms) => new Promise((r) => setTimeout(r, ms));

  // Einzug mit Wiederholung: Der Server arbeitet idempotent, ein zweiter Versuch bucht nicht doppelt.
  async function zieheEin(orderID) {
    let letzter;
    for (let versuch = 0; versuch < 4; versuch++) {
      try {
        const r = await api({ action: 'capture', orderID });
        if (r.code !== 'BESCHAEFTIGT') return r;
        letzter = r;
      } catch (err) {
        letzter = { ok: false, code: 'NETZ', message: '' };
      }
      await warte(1500 * (versuch + 1));
    }
    return letzter;
  }

  async function zeigeButtons() {
    meldung(zahlFehler, '');
    paypalLaden.hidden = false;
    try {
      await ladeSdk(stand.clientId);
    } catch (err) {
      paypalLaden.hidden = true;
      meldung(zahlFehler, 'PayPal konnte nicht geladen werden. Bitte prüfe deine Internetverbindung oder einen Werbeblocker und versuche es erneut.');
      return;
    }
    schliesseButtons();
    buttons = window.paypal.Buttons({
      fundingSource: window.paypal.FUNDING.PAYPAL,
      style: { layout: 'vertical', shape: 'pill', label: 'pay', height: 52 },
      createOrder: async () => {
        meldung(zahlFehler, '');
        serverMeldung = '';
        const r = await api(Object.assign({ action: 'create' }, daten));
        if (!r.ok) {
          serverMeldung = r.message || '';
          if (['ausverkauft', 'geschlossen', 'bald'].includes(r.code)) ladeStatus();
          throw new Error(r.code || 'create');
        }
        return r.orderID;
      },
      onApprove: async (data, actions) => {
        paypalLaden.hidden = false;
        const r = await zieheEin(data.orderID);
        paypalLaden.hidden = true;
        if (r && r.ok) {
          schliesseButtons();
          if ($('#e-platz')) $('#e-platz').textContent = 'Nr. ' + r.platz;
          $('#e-email').textContent = daten.email;
          zeige('erfolg');
          $('#erfolg-titel').focus();
          ladeStatus();
          return;
        }
        if (r && r.code === 'ZAHLUNG_ABGELEHNT' && actions && actions.restart) return actions.restart();
        if (r && r.code === 'ausverkauft') {
          const text = 'Leider wurde der letzte Platz gerade vergeben. Dir wurde nichts abgebucht.';
          meldung(zahlFehler, text);
          await ladeStatus();
          if (!ansichten.zu.hidden) $('#zu-text').textContent = text;
          return;
        }
        meldung(zahlFehler, (r && r.message) || 'Die Zahlung konnte nicht abgeschlossen werden. Bitte versuche es erneut. Falls bei PayPal eine Abbuchung erscheint, melde dich bei uns.');
      },
      onCancel: () => meldung(zahlFehler, ''),
      onError: () => {
        paypalLaden.hidden = true;
        meldung(zahlFehler, serverMeldung || 'Bei der Zahlung ist ein Fehler aufgetreten. Es wurde nichts abgebucht. Bitte versuche es erneut.');
      }
    });
    await buttons.render('#paypal-buttons');
    paypalLaden.hidden = true;
  }

  /* --- Nur Anmeldung (ohne Zahlung) --- */
  async function anmelden() {
    const knopf = $('#weiter');
    if (!CONFIG.API_URL) {
      meldung(formFehler, 'Vorschau: Die Anmeldung ist noch nicht mit der Tabelle verbunden. Es wurde nichts gespeichert.');
      return;
    }
    knopf.disabled = true;
    meldung(formFehler, '');
    try {
      const r = await api(Object.assign({ action: 'anmelden' }, daten));
      if (r && r.ok) {
        $('#e-email').textContent = daten.email;
        zeige('erfolg');
        $('#erfolg-titel').focus();
        form.reset();
        return;
      }
      meldung(formFehler, (r && r.message) || 'Die Anmeldung konnte nicht gespeichert werden. Bitte versuche es erneut.');
    } catch (err) {
      meldung(formFehler, 'Die Anmeldung ist gerade nicht erreichbar. Bitte prüfe deine Internetverbindung und versuche es erneut.');
    } finally {
      knopf.disabled = false;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pruefe()) return;
    daten = {
      vorname: form.elements.vorname.value.trim(),
      nachname: form.elements.nachname.value.trim(),
      email: form.elements.email.value.trim().toLowerCase(),
      website: form.elements.website.value,
      bedingungen: true,
      datenschutz: true
    };
    if (CONFIG.NUR_ANMELDUNG) { anmelden(); return; }
    $('#z-name').textContent = daten.vorname + ' ' + daten.nachname;
    $('#z-email').textContent = daten.email;
    const vorschau = !stand || stand.zustand === 'vorschau';
    $('#z-betrag').textContent = vorschau ? 'wird in der Tabelle festgelegt' : euro(stand.gebuehr);
    $('#zahlung-vorschau').hidden = !vorschau;
    paypalLaden.hidden = vorschau;
    meldung(zahlFehler, '');
    zeige('zahlung');
    $('#zahlung-titel').focus();
    if (!vorschau) zeigeButtons();
  });

  /* --- Erinnerung vor dem Anmeldestart --- */
  const erinnerungsForm = $('#erinnerungsformular');
  if (erinnerungsForm) {
    erinnerungsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fehler = $('#erinnerung-fehler');
      const knopf = $('#erinnerung-senden');
      const feld = erinnerungsForm.elements.email;
      const email = feld.value.trim().toLowerCase();
      const mailFehler = regeln.email(email);
      feldFehler(feld, mailFehler);
      if (mailFehler) { feld.focus(); return; }
      if (!erinnerungsForm.elements.einwilligung.checked) {
        meldung(fehler, 'Bitte stimme der einmaligen Erinnerung per E-Mail zu.');
        return;
      }
      meldung(fehler, '');
      knopf.disabled = true;
      try {
        const r = await api({
          action: 'erinnern',
          email,
          einwilligung: true,
          website: erinnerungsForm.elements.website.value
        });
        if (r && r.ok) {
          $('#erinnerung-ok-email').textContent = email;
          zeige('erinnerungOk');
          $('#erinnerung-ok-titel').focus();
          erinnerungsForm.reset();
          return;
        }
        meldung(fehler, (r && r.message) || 'Die Erinnerung konnte nicht gespeichert werden. Bitte versuche es erneut.');
      } catch (err) {
        meldung(fehler, 'Die Erinnerung ist gerade nicht erreichbar. Bitte prüfe deine Internetverbindung und versuche es erneut.');
      } finally {
        knopf.disabled = false;
      }
    });
  }

  $('#zurueck').addEventListener('click', () => {
    schliesseButtons();
    zeige('formular');
    form.elements.vorname.focus();
  });

  ladeStatus();
})();


/* ---------- Hinweis-Banner zum Anmeldestart ---------- */
(function banner() {
  const vorStart = CONFIG.API_URL && CONFIG.NUR_ANMELDUNG && Date.now() < CONFIG.ANMELDESTART;
  if (!vorStart) return;

  // Buttons zur Anmeldung heißen bis zum Start „Erinnerung sichern“
  document.querySelectorAll('a.btn[href="#anmeldung"]').forEach((a) => {
    if (a.closest('#start-banner')) return;
    const knoten = Array.from(a.childNodes).find((n) => n.nodeType === 3 && n.nodeValue.trim());
    if (knoten) knoten.nodeValue = 'Erinnerung sichern ';
  });

  const box = $('#start-banner');
  if (!box) return;
  let geschlossen = false;
  let imAnmeldebereich = false;
  const anzeigen = () => { box.hidden = geschlossen || imAnmeldebereich; };

  $('.banner__close', box).addEventListener('click', () => { geschlossen = true; anzeigen(); });

  const ziel = $('#anmeldung');
  if (ziel && 'IntersectionObserver' in window) {
    new IntersectionObserver((eintraege) => {
      imAnmeldebereich = eintraege.some((e) => e.isIntersecting);
      anzeigen();
    }, { threshold: 0.15 }).observe(ziel);
  }
  anzeigen();
})();
