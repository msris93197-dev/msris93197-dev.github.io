/* Small, progressive interactions. Content remains available without JavaScript. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('theme-toggle');
  function applyTheme(theme) {
    root.dataset.theme = theme;
    toggle?.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    toggle?.setAttribute('aria-pressed', String(theme === 'dark'));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101112' : '#f7f8fa');
  }
  applyTheme(root.dataset.theme || 'light');
  toggle?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (_) {}
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    let saved; try { saved = localStorage.getItem('theme'); } catch (_) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });
  const nav = document.querySelector('.nav');
  const menu = document.querySelector('.menu-btn');
  const links = document.getElementById('nav-links');
  function setMenu(open) {
    links?.classList.toggle('open', open);
    menu?.setAttribute('aria-expanded', String(open));
    menu?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  links?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });
  document.addEventListener('click', e => { if (!nav?.contains(e.target)) setMenu(false); });
  matchMedia('(min-width: 981px)').addEventListener('change', () => setMenu(false));
  const navLinks = [...(links?.querySelectorAll('a') || [])];
  const sections = navLinks.map(a => document.querySelector(a.hash)).filter(Boolean);
  const projectLinks = [...document.querySelectorAll('.section-nav a')];
  let spyFrame = 0;
  function markCurrent(items, hash) {
    items.forEach(a => {
      const active = a.hash === hash;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  function updateNavigation() {
    spyFrame = 0;
    const readingLine = Math.min(innerHeight * .28, 180);
    let active = null;
    sections.forEach(section => { if (section.getBoundingClientRect().top <= readingLine) active = section; });
    if (scrollY > 100 && scrollY + innerHeight >= document.documentElement.scrollHeight - 4) active = sections.at(-1);
    markCurrent(navLinks, active ? '#' + active.id : '');
    let project = active?.id === 'projects' ? projectLinks[0]?.hash || '' : '';
    if (active?.id === 'projects') projectLinks.forEach(a => {
      if (document.querySelector(a.hash)?.getBoundingClientRect().top <= readingLine) project = a.hash;
    });
    markCurrent(projectLinks, project);
  }
  function queueNavigation() { if (!spyFrame) spyFrame = requestAnimationFrame(updateNavigation); }
  addEventListener('scroll', queueNavigation, { passive: true });
  addEventListener('resize', queueNavigation);
  addEventListener('hashchange', queueNavigation);
  document.fonts?.ready.then(queueNavigation);
  updateNavigation();
  const year = document.getElementById('year'); if (year) year.textContent = String(new Date().getFullYear());
  let toastTimer;
  const toast = document.querySelector('.toast');
  function notify(message) {
    if (!toast) return;
    toast.textContent = message; toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
  }
  document.getElementById('copy-email')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('mangipudisrikanth03@gmail.com'); notify('Email address copied.'); }
    catch (_) { notify('Copy this address: mangipudisrikanth03@gmail.com'); }
  });
  const motion = document.getElementById('motion-control');
  let paused = reduce.matches;
  function applyMotion() {
    const quiet = paused || reduce.matches;
    root.classList.toggle('motion-paused', quiet);
    document.querySelectorAll('svg').forEach(svg => quiet ? svg.pauseAnimations?.() : svg.unpauseAnimations?.());
    if (quiet) document.querySelector('.ptz-scene')?.dispatchEvent(new Event('portfolio:pause'));
    document.dispatchEvent(new CustomEvent('portfolio:motionchange', { detail: { quiet } }));
    if (motion) { motion.textContent = reduce.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion'; motion.setAttribute('aria-pressed', String(quiet)); motion.disabled = reduce.matches; }
  }
  motion?.addEventListener('click', () => { paused = !paused; applyMotion(); });
  reduce.addEventListener('change', () => { paused = reduce.matches; applyMotion(); });
  // Suspend the existing timelines in background tabs instead of destroying their entrance.
  document.addEventListener('visibilitychange', () => window.gsap?.globalTimeline.paused(document.hidden));
  window.gsap?.globalTimeline.paused(document.hidden);
  applyMotion();
  // Start the entrance only after fonts settle and the page has a visible paint.
  // Hidden previews must not consume the once-only landing animation.
  let heroStarted = false;
  const startHero = () => {
    if (heroStarted || document.hidden) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (document.hidden || heroStarted) return;
      heroStarted = true;
      root.dataset.heroReady = 'true';
      document.dispatchEvent(new Event('portfolio:hero-ready'));
      // Restore an incoming deep link after ScrollTrigger's initial measurements.
      if (location.hash && location.hash !== '#top') requestAnimationFrame(() => requestAnimationFrame(() => {
        let target;
        try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) {}
        target?.scrollIntoView({ behavior: 'instant', block: 'start' });
        updateNavigation();
      }));
    }));
  };
  Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(resolve => setTimeout(resolve, 1800))]).then(() => {
    startHero();
    document.addEventListener('visibilitychange', startHero);
  });
  // Deep links also open the relevant disclosure before navigation.
  function openAnchor() {
    if (!location.hash) return;
    let target; try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (_) { return; }
    let parent = target?.closest('details');
    while (parent) { parent.open = true; parent = parent.parentElement?.closest('details'); }
  }
  addEventListener('hashchange', openAnchor); openAnchor();
})();
