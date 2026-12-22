/* Restored authored GSAP profile motion, isolated from page navigation and content. */
(() => {
  const root = document.documentElement;
  if (!window.gsap) { root.classList.remove('profile-pending'); return; }
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
  const pass = $('.pass'), wrap = $('.pass-wrap'), stage = $('.pass-stage');
  if (!pass || !wrap || !stage) { root.classList.remove('profile-pending'); return; }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const compact = matchMedia('(max-width: 700px)');
  let rest = { x: 11, y: -13 };
  let passReady = false, entryPlayed = !root.classList.contains('profile-pending'), context = null, cleanups = [];
  function tiltCard(cleanups) {
    const wrap = $('.pass-stage'), pass = $('.pass'), hero = $('.hero');
    if (!wrap || !pass || !hero) return;
    const glare = document.createElement('span');
    glare.className = 'pass-glare'; glare.setAttribute('aria-hidden', 'true');
    pass.append(glare);
    const q = (el, prop, d = 1) => gsap.quickTo(el, prop, { duration: d, ease: 'power3.out' });
    const rx = q(pass, 'rotationX'), ry = q(pass, 'rotationY'), lift = q(pass, 'z', .8);
    const layers = [['.pass-head', 6], ['.pass-route', 14], ['.pass-grid', 8], ['.pass-statement', 18], ['.pass-note', 8], ['.pass-stub > *', 10]]
      .map(([sel, depth]) => ({ els: $$(sel, pass), depth }))
      .filter((l) => l.els.length)
      .map((l) => ({ x: q(l.els, 'x', 1.1), y: q(l.els, 'y', 1.1), depth: l.depth }));
    let rect = null, hoverArmed = passReady;
    const measure = () => { rect = wrap.getBoundingClientRect(); };
    const move = (e) => {
      if (e.pointerType === 'touch' || !passReady) return;
      if (!rect) measure();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!inside) {
        hoverArmed = true;
        if (pass.classList.contains('is-tilting')) reset();
        return;
      }
      if (!hoverArmed) return;
      // Respond around the reference pose, then return to it when the pointer leaves.
      const nx = gsap.utils.clamp(-1, 1, (e.clientX - cx) / (rect.width / 2));
      const ny = gsap.utils.clamp(-1, 1, (e.clientY - cy) / (rect.height / 2));
      rx(rest.x - ny * 5); ry(rest.y + nx * 6); lift(12);
      layers.forEach((l) => { l.x(nx * l.depth * .45); l.y(ny * l.depth * .45); });
      pass.classList.toggle('is-tilting', inside);
      if (inside) {
        pass.style.setProperty('--gx', `${((e.clientX - rect.left) / rect.width) * 100}%`);
        pass.style.setProperty('--gy', `${((e.clientY - rect.top) / rect.height) * 100}%`);
      }
    };
    const reset = () => {
      rx(rest.x); ry(rest.y); lift(0);
      layers.forEach((l) => { l.x(0); l.y(0); });
      pass.classList.remove('is-tilting');
    };
    hero.addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', reset);
    addEventListener('scroll', measure, { passive: true });
    addEventListener('resize', measure);
    cleanups.push(() => {
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', reset);
      removeEventListener('scroll', measure);
      removeEventListener('resize', measure);
      glare.remove();
    });
  }


  function configure() {
    if (root.dataset.heroReady !== 'true') return;
    cleanups.forEach(cleanup => cleanup()); cleanups = [];
    context?.revert(); context = null;
    root.classList.remove('profile-motion-active');
    pass.classList.remove('is-tilting');
    if (reduced.matches || root.classList.contains('motion-paused') || document.hidden) {
      root.classList.remove('profile-pending');
      return;
    }
    root.classList.add('profile-motion-active');
    context = gsap.context(() => {
      const styles = getComputedStyle(pass);
      rest = { x: parseFloat(styles.getPropertyValue('--card-rest-x')) || 11, y: parseFloat(styles.getPropertyValue('--card-rest-y')) || -13 };
      gsap.set(pass, { rotation: -2, rotationX: rest.x, rotationY: rest.y, z: 0, transformPerspective: 1000, transformOrigin: '50% 50%' });
      gsap.set(stage, { transformOrigin: '50% 50%', force3D: true });
      passReady = entryPlayed;
      if (!entryPlayed) {
        entryPlayed = true;
        // The stage owns the landing, while the inner card keeps its reference pose.
        // Both origins remain centered, so entrance and hover never trade transforms.
        const timeline = gsap.timeline({ defaults: { ease: 'power2.out' }, onComplete: () => { passReady = true; } });
        timeline.fromTo(stage, { y: 130, rotationX: 24, rotationY: -16, rotation: 5, scale: .88, autoAlpha: 0 }, { y: 0, rotationX: 0, rotationY: 0, rotation: 0, scale: 1, autoAlpha: 1, duration: 2.3, ease: 'power2.inOut', force3D: true, clearProps: 'opacity,visibility' }, .28)
          .fromTo('.pass-head > *, .pass-route .from, .pass-route .to', { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .1, duration: 1.1, clearProps: 'transform,opacity,visibility' }, .75)
          .fromTo('.pass-statement', { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .85, clearProps: 'transform,opacity,visibility' }, 1.05)
          .fromTo('.pass-grid > div', { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .06, duration: .8, clearProps: 'transform,opacity,visibility' }, 1.25)
          .fromTo('.pass-stub > *', { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .06, duration: .8, clearProps: 'transform,opacity,visibility' }, 1.25)
          .fromTo('.pass-note', { autoAlpha: 0 }, { autoAlpha: 1, duration: .7, clearProps: 'opacity,visibility' }, 1.55)
          .fromTo('.hero-caption', { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, clearProps: 'transform,opacity,visibility' }, 1.7);
        // The wrapper is already hidden before first paint; release the CSS gate now
        // that GSAP owns the initial state. No visible frame precedes the entrance.
        root.classList.remove('profile-pending');
        const arc = $('.pass-arc');
        if (arc?.getTotalLength) {
          timeline.fromTo('.pass-plane', { autoAlpha: 0 }, { autoAlpha: 1, duration: .5, clearProps: 'opacity,visibility' }, .3)
            .fromTo(arc, { attr: { 'stroke-dashoffset': arc.getTotalLength() } }, { attr: { 'stroke-dashoffset': 0 }, duration: .9, ease: 'power2.inOut' }, .3);
        }
      }
      if (fine.matches) tiltCard(cleanups);
    }, wrap);
  }
  reduced.addEventListener('change', configure);
  fine.addEventListener('change', configure);
  compact.addEventListener('change', configure);
  document.addEventListener('portfolio:motionchange', configure);
  document.addEventListener('portfolio:hero-ready', configure);
  configure();
})();
