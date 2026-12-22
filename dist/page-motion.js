/* Page choreography: GSAP + ScrollTrigger, with progressive and reduced-motion fallbacks. */
(() => {
  const root = document.documentElement;
  const release = () => root.classList.remove('page-motion-pending');
  if (!window.gsap || !window.ScrollTrigger) { release(); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const seen = new WeakSet();
  let context = null, cleanups = [], introduced = false;
  const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const progress = document.createElement('div');
  progress.className = 'scroll-progress'; progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);

  function group(elements, trigger, { y = 28, stagger = .1, duration = .85, scale = 1, start = 'top 88%' } = {}) {
    const targets = elements.filter(el => el && !seen.has(el));
    if (!targets.length) return;
    targets.forEach(el => el.classList.add('motion-revealing'));
    gsap.fromTo(targets, { opacity: 0, y, scale }, {
      opacity: 1, y: 0, scale: 1, duration, stagger, ease: 'power3.out',
      clearProps: 'transform,opacity,visibility',
      scrollTrigger: { trigger, start, once: true },
      onStart: () => targets.forEach(el => seen.add(el)),
      onComplete: () => targets.forEach(el => { el.classList.remove('motion-revealing'); el.classList.add('is-revealed'); }),
    });
  }

  function configure() {
    if (root.dataset.heroReady !== 'true') return;
    cleanups.forEach(fn => fn()); cleanups = [];
    context?.revert(); context = null;
    all('.motion-revealing').forEach(el => el.classList.remove('motion-revealing'));
    root.classList.remove('page-motion-active');
    const quiet = reduced.matches || root.classList.contains('motion-paused') || document.hidden;
    if (quiet) { release(); return; }
    root.classList.add('page-motion-active');
    context = gsap.context(self => {
      // The navigation and hero copy share a rhythm with the independently animated profile card.
      if (!introduced && (!location.hash || location.hash === '#top') && scrollY < 180) {
        introduced = true;
        const intro = gsap.timeline({ defaults: { duration: 1.1, ease: 'power2.out', clearProps: 'transform,opacity,visibility' } });
        intro.fromTo('.brand, .nav-links > a, .nav-cta > *', { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .055, duration: .65 }, 0)
          .fromTo('.hero-copy > .eyebrow', { x: -14, autoAlpha: 0 }, { x: 0, autoAlpha: 1 }, .12)
          .fromTo('.hero h1', { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.65, ease: 'power2.inOut', clearProps: 'transform,opacity,visibility' }, .2)
          .fromTo('.hero .tagline', { y: 38, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2 }, .8)
          .fromTo('.hero .intro, .hero .actions > *, .hero .socials > *', { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .12, duration: 1 }, 1.12);
      }
      release();
      group(all('.proof-bar > p'), document.querySelector('.proof-bar'), { y: 20, stagger: .13 });
      all('.sec-head').forEach(head => group(all('.eyebrow, h2, h3, .section-intro', head), head, { y: 30, stagger: .13, duration: .95 }));
      all('.experience-employer').forEach(header => group([header], header, { y: 32, duration: .95 }));

      // A growing thread makes the employer-to-case-study relationship explicit during scroll.
      all('.employer-case-studies, .internship-contributions').forEach(thread => {
        gsap.fromTo(thread, { '--thread-progress': 0 }, { '--thread-progress': 1, ease: 'none', scrollTrigger: { trigger: thread, start: 'top 65%', end: 'bottom 65%', scrub: .35 } });
      });
      all('.case-study').forEach(study => {
        ScrollTrigger.create({ trigger: study, start: 'top 65%',
          onEnter: () => study.classList.add('is-tracked'),
          onLeaveBack: () => study.classList.remove('is-tracked') });
        cleanups.push(() => study.classList.remove('is-tracked'));
        const copy = study.querySelector('.case-copy');
        group(all('.case-context, h4, .case-lead, .case-facts > div, .tags', copy), copy, { y: 24, stagger: .1, duration: .9 });
        const visual = study.querySelector('.case-visual');
        group([visual], visual, { y: 24, scale: .97, duration: 1 });
        const nodes = all('svg > g[data-part]', visual);
        if (nodes.length) group(nodes, visual, { y: 8, stagger: .12, duration: .8, start: 'top 82%' });
        const details = study.querySelector('.case-details');
        group([details], details, { y: 14, duration: .65 });
      });
      all('.internship-contributions').forEach(block => group(all(':scope > h4, .contribution-list > li, :scope > .tags, :scope > .camera-demo', block), block, { y: 22, stagger: .12, duration: .85 }));

      all('.section-nav, .subsection-title').forEach(el => group([el], el, { y: 18, duration: .75 }));
      all('.project').forEach(card => {
        group([card], card, { y: 42, scale: .985, duration: .95, start: 'top 90%' });
        const image = card.querySelector('.project-capture img');
        if (image) {
          gsap.fromTo(image, { scale: 1.045 }, { scale: 1, duration: 1.35, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: card, start: 'top 90%', once: true } });
          if (fine.matches) {
            const enter = self.add(null, () => { if (card.classList.contains('is-revealed')) gsap.to(image, { scale: 1.035, duration: .7, ease: 'power3.out', overwrite: 'auto' }); });
            const leave = self.add(null, () => gsap.to(image, { scale: 1, duration: .8, ease: 'power3.out', overwrite: 'auto' }));
            card.addEventListener('pointerenter', enter); card.addEventListener('pointerleave', leave);
            cleanups.push(() => { card.removeEventListener('pointerenter', enter); card.removeEventListener('pointerleave', leave); });
          }
        }
      });
      group(all('.project-footer-links > a'), document.querySelector('.project-footer-links'), { y: 14, stagger: .1, duration: .65 });
      group(all('.background-card'), document.querySelector('.background-grid'), { y: 30, stagger: .16, duration: .95 });
      group(all('.toolkit'), document.querySelector('.toolkit'), { y: 20, duration: .8 });
      all('.building-row').forEach(row => group([row], row, { y: 28, duration: .85 }));
      const contact = document.querySelector('.contact');
      if (contact) {
        group(all('.eyebrow, h2, .contact-lead, .contact-email, .contact-actions > *', contact.querySelector('.contact-layout > div')), contact, { y: 26, stagger: .11, duration: .9 });
        group(all('.contact-aside'), contact, { y: 32, duration: 1.1, start: 'top 80%' });
      }
      group(all('.footer > *'), document.querySelector('.footer'), { y: 14, stagger: .1, duration: .7, start: 'top 98%' });

      // Optional depth opens with its own short animation, without moving the page's reading position.
      all('details').forEach(details => {
        const panel = details.querySelector(':scope > div');
        if (!panel) return;
        const toggle = self.add(null, () => {
          if (details.open) gsap.fromTo(panel, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out', clearProps: 'transform,opacity,visibility', overwrite: 'auto' });
          ScrollTrigger.refresh();
        });
        details.addEventListener('toggle', toggle);
        cleanups.push(() => details.removeEventListener('toggle', toggle));
      });
      gsap.fromTo(progress, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.documentElement, start: 0, end: 'max', scrub: .2 } });
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
  }
  document.addEventListener('portfolio:motionchange', configure);
  document.addEventListener('portfolio:hero-ready', configure);
  reduced.addEventListener('change', configure);
  fine.addEventListener('change', configure);
  configure();
  // Image boxes reserve their aspect ratios, so lazy loads must not interrupt smooth anchor navigation.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
