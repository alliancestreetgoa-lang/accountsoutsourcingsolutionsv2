// Motion layer: Lenis smooth scroll, a scroll progress line, heading word masks, picture masks
// tied to scroll, the services photograph wipe, the steps rail, icon draw-ins and a small pointer
// drift on the hero photograph. Under reduced motion every picture shows and nothing moves.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

// ---- smooth scroll ----
let lenis = null;
function startLenis() {
  if (reduce || !window.Lenis || lenis) return;
  lenis = new window.Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: 0 });
    history.pushState(null, '', a.getAttribute('href'));
  });
}
if (window.Lenis) startLenis(); else window.addEventListener('load', startLenis);

// ---- heading word masks (each word rises once) ----
const heads = [...document.querySelectorAll('main section:not(.hero) h2, .closing h2')];
if (!reduce) heads.forEach((h) => {
  let n = 0;
  const wrap = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement('span'); o.className = 'mx-line';
          const i = document.createElement('span'); i.textContent = w; i.style.setProperty('--i', n++);
          o.append(i); frag.append(o);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) wrap(c);
    });
  };
  wrap(h);
});
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add(e.target.matches('h2') ? 'mx-in' : 'is-in');
  io.unobserve(e.target);
}), { threshold: 0.25 });
heads.forEach((h) => io.observe(h));
document.querySelectorAll('.flow, .custs').forEach((f) => (reduce ? f.classList.add('is-in') : io.observe(f)));

// ---- services: the photograph wipes to the chosen row ----
document.querySelectorAll('[data-svc]').forEach((box) => {
  const rows = [...box.querySelectorAll('[data-svc-to]')];
  const pics = [...box.querySelectorAll('[data-svc-for]')];
  let cur = 0;
  const show = (k) => {
    if (k === cur) return;
    const prev = pics[cur];
    pics.forEach((p) => p.classList.remove('is-under'));
    prev.classList.add('is-under'); prev.classList.remove('is-on');
    pics[k].classList.add('is-on');
    rows.forEach((r, i) => r.classList.toggle('is-on', i === k));
    cur = k;
  };
  rows.forEach((r, i) => {
    r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); });
    r.addEventListener('click', () => show(i));
    r.addEventListener('focus', () => show(i));
    r.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length].focus(); }
    });
  });
});

// ---- hero: the photograph drifts a few pixels after a fine pointer ----
const hs = document.querySelector('.hslide');
if (hs && finePointer && !reduce) {
  const hero = hs.closest('.hero');
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    hs.style.setProperty('--px', (x * -14).toFixed(1) + 'px');
    hs.style.setProperty('--py', (y * -10).toFixed(1) + 'px');
  });
  hero.addEventListener('pointerleave', () => { hs.style.setProperty('--px', '0px'); hs.style.setProperty('--py', '0px'); });
}

// ---- scroll-linked: progress line, picture masks, steps rail ----
const masks = [...document.querySelectorAll('[data-mask]')].map((el) => ({ el, kind: el.dataset.mask, img: el.querySelector('img') }));
const bar = document.querySelector('.scroll-progress');
const rail = document.querySelector('[data-rail]');
const railFill = rail && rail.querySelector('.rail__fill');
const railSteps = rail ? [...rail.querySelectorAll('.rail__steps > li')] : [];
if (!reduce) root.classList.add('mx-on');
const ease = (p) => 1 - Math.pow(1 - p, 3);
const R = 20; // the frame radius in px (--r-lg, soft)

function maskTo(m, p) {
  const q = 1 - p;
  if (m.kind === 'rise') m.el.style.clipPath = `inset(${(q * 100).toFixed(2)}% 0 0 0 round ${R}px)`;
  else if (m.kind === 'open') m.el.style.clipPath = `inset(0 ${(q * 30).toFixed(2)}% 0 ${(q * 30).toFixed(2)}% round ${(R + q * 60).toFixed(1)}px)`;
  else if (m.kind === 'iris') m.el.style.clipPath = `circle(${(18 + p * 70).toFixed(2)}% at 50% 50%)`;
  if (m.img) m.img.style.transform = `scale(${(1.22 - p * 0.22).toFixed(4)})`;
}

let ticking = false;
function update() {
  ticking = false;
  const vh = innerHeight;
  const max = root.scrollHeight - vh;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? (scrollY / max).toFixed(4) : 0})`;
  if (reduce) return;
  for (const m of masks) {
    const r = m.el.getBoundingClientRect();
    // 0 when the top enters the bottom of the screen, 1 when it reaches 35% from the top
    maskTo(m, ease(Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.65)))));
  }
  if (rail) {
    const r = rail.getBoundingClientRect();
    const vertical = innerWidth < 1024;
    // the line runs from the rail entering at 85% of the screen to it reaching 35%
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.5 + (vertical ? r.height : 0))));
    railFill.style.transform = vertical ? `scaleY(${p.toFixed(4)})` : `scaleX(${p.toFixed(4)})`;
    railSteps.forEach((li, i) => li.classList.toggle('is-on', p >= (vertical ? i / railSteps.length : i / (railSteps.length - 0.4)) - 0.001));
  }
}
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
update();
if (reduce && rail) railSteps.forEach((li) => li.classList.add('is-on'));
