// Hero service slider: three photographs that wipe in turn (6 s each), a progress bar per slide,
// click a bar to jump, a pause button, swipe on touch. Rests on slide one under reduced motion.
const root = document.querySelector('.hslide');
if (root) {
  const slides = [...root.querySelectorAll('.hslide__slide')];
  const bars = [...root.querySelectorAll('.hslide__bar')];
  const title = root.querySelector('.hslide__title');
  const num = root.querySelector('.hslide__n');
  const pause = root.querySelector('.hslide__pause');
  const DUR = 6000;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.style.setProperty('--hs-dur', DUR + 'ms');
  let i = 0, timer = 0, paused = reduce, left = DUR, started = 0;

  function show(n) {
    if (n === i) return;
    const prev = slides[i];
    prev.classList.remove('is-active'); prev.classList.add('is-leaving');
    setTimeout(() => prev.classList.remove('is-leaving'), 1150);
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('is-active');
    bars.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.classList.toggle('is-done', k < i); });
    // restart the active bar's fill animation
    const s = bars[i].querySelector('span'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    title.classList.add('is-swap');
    setTimeout(() => { title.textContent = slides[i].dataset.title; title.classList.remove('is-swap'); }, 300);
    num.textContent = `${slides[i].dataset.n} / 0${slides.length}`;
    left = DUR; schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (paused) return;
    started = performance.now();
    timer = setTimeout(() => show(i + 1), left);
  }
  function setPaused(p) {
    paused = p;
    root.classList.toggle('is-paused', p);
    pause.setAttribute('aria-pressed', String(p));
    pause.setAttribute('aria-label', p ? 'Play the slides' : 'Pause the slides');
    if (p) { clearTimeout(timer); left = Math.max(400, left - (performance.now() - started)); } else schedule();
  }
  bars.forEach((b, k) => b.addEventListener('click', () => show(k)));
  pause.addEventListener('click', () => setPaused(!paused));
  // pause while the hero is off screen or the tab is hidden
  new IntersectionObserver(([e]) => { if (!reduce && !pause.matches('[aria-pressed="true"]')) { e.isIntersecting ? schedule() : clearTimeout(timer); } }).observe(root);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (!paused) schedule(); });
  // swipe
  let x0 = null;
  root.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  root.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); });
  if (reduce) setPaused(true); else schedule();
}
