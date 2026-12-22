/* Original PTZ explainer, retained with motion on request only. */
(() => {
  const scene = document.querySelector('.ptz-scene');
  if (!scene) return;
  const q = (s) => scene.querySelector(s);
  const status = document.querySelector('.ptz-status');
  const head = q('#ptz-head'), cone = q('#ptz-cone');
  const ret = q('#ptz-reticle'), retPath = q('#ptz-reticle path');
  const chip = q('#ptz-chip'), chipText = q('#ptz-chip text');
  const packet = q('#ptz-packet');
  const steps = ['#ptz-s1', '#ptz-s2', '#ptz-s3', '#ptz-s4'].map(q);
  const read = { pan: q('#ptz-pan'), tilt: q('#ptz-tilt'), zoom: q('#ptz-zoom'), state: q('#ptz-state') };
  const PIVOT = '72 150', PX = 72, PY = 150;
  const VIEW = { x: 12, y: 34, w: 376, h: 220 };
  const targets = {
    person1: { x: 196, y: 178, w: 30, h: 48, label: 'Pedestrian 1' },
    person2: { x: 300, y: 108, w: 30, h: 48, label: 'Pedestrian 2' },
    car: { x: 323, y: 227, w: 72, h: 40, label: 'Vehicle' },
  };
  const live = () => window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !document.documentElement.classList.contains('motion-paused');
  const brackets = (w, h, c = 8) => {
    const x = w / 2, y = h / 2;
    return `M${-x} ${-y + c}V${-y}H${-x + c}M${x - c} ${-y}H${x}V${-y + c}M${x} ${y - c}V${y}H${x - c}M${-x + c} ${y}H${-x}V${y - c}`;
  };
  const st = { sel: 'person1', pan: 0, tilt: 0, zoom: 1, w: 30, h: 48, angle: 0 };
  let scan = null, tl = null;

  const paint = () => {
    read.pan.textContent = `${st.pan >= 0 ? '+' : ''}${st.pan.toFixed(1)}°`;
    read.tilt.textContent = `${st.tilt >= 0 ? '+' : ''}${st.tilt.toFixed(1)}°`;
    read.zoom.textContent = `${st.zoom.toFixed(1)}×`;
  };
  const setState = (text, tone = '') => {
    read.state.textContent = text;
    read.state.setAttribute('class', `pz-read pz-state ${tone}`.trim());
  };
  const say = (text) => { if (status) status.textContent = text; };
  const drawReticle = () => retPath.setAttribute('d', brackets(st.w, st.h));
  const hot = (i, on) => steps[i]?.classList.toggle('is-hot', on);

  function startScan() {
    if (!live() || scan) return;
    setState('SCANNING');
    gsap.set(head, { rotation: -6, svgOrigin: PIVOT });
    scan = gsap.to(head, { rotation: 8, svgOrigin: PIVOT, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }
  function stopScan() { scan?.kill(); scan = null; }

  function select(key, instant) {
    st.sel = key;
    const t = targets[key];
    const nx = (t.x - VIEW.x) / VIEW.w, ny = (t.y - VIEW.y) / VIEW.h;
    chipText.textContent = `x ${nx.toFixed(2)} · y ${ny.toFixed(2)}`;
    const chipY = t.y - t.h / 2 - 16;
    ret.classList.remove('locked');
    document.querySelectorAll('[data-scene-target]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sceneTarget === key)));
    if (instant || !live()) {
      ret.setAttribute('transform', `translate(${t.x} ${t.y})`);
      chip.setAttribute('transform', `translate(${t.x} ${chipY})`);
      st.w = t.w; st.h = t.h; drawReticle();
    } else {
      gsap.to(ret, { x: t.x, y: t.y, duration: .7, ease: 'expo.out', overwrite: true });
      gsap.to(chip, { x: t.x, y: chipY, duration: .75, ease: 'expo.out', overwrite: true });
      gsap.to(st, { w: t.w, h: t.h, duration: .6, ease: 'expo.out', onUpdate: drawReticle, overwrite: true });
    }
    say(`${t.label} selected at x ${nx.toFixed(2)}, y ${ny.toFixed(2)}. Send Move, Zoom or Stop.`);
  }

  // A command packet hops through the pipeline: scene → C++/ONVIF → Kafka → camera.
  function pipeline(timeline, stop) {
    packet.classList.toggle('is-stop', Boolean(stop));
    // Two-row snake: 01 → 02, 02 ↓ 03, 03 ← 04.
    const hops = [[[176, 293], [223, 293]], [[309, 319], [309, 331]], [[224, 361], [177, 361]]];
    const speed = stop ? .14 : .26;
    timeline.call(() => hot(0, true)).set(packet, { attr: { cx: 176, cy: 293, opacity: 1 } });
    hops.forEach(([[ax, ay], [bx, by]], i) => {
      timeline.set(packet, { attr: { cx: ax, cy: ay } })
        .to(packet, { attr: { cx: bx, cy: by }, duration: speed, ease: 'power1.inOut' })
        .call(() => { hot(i, false); hot(i + 1, true); })
        .to({}, { duration: stop ? .05 : .16 });
    });
    timeline.set(packet, { attr: { opacity: 0 } }).call(() => hot(3, false), null, '+=.15');
    return timeline;
  }

  function send(action) {
    stopScan(); tl?.kill(); steps.forEach((s, i) => hot(i, false));
    const t = targets[st.sel];
    const angle = Math.atan2(t.y - PY, t.x - PX) * 180 / Math.PI;
    const pan = ((t.x - VIEW.x) / VIEW.w - .5) * 90;
    if (action === 'stop') {
      if (live()) { gsap.killTweensOf(head); gsap.killTweensOf(st); gsap.killTweensOf(cone); }
      paint(); setState('STOPPED', 'stop');
      say('STOP sent at top priority. The camera head halts where it is; the mount stays fixed.');
      if (live()) tl = pipeline(gsap.timeline(), true);
      return;
    }
    setState('SENDING');
    say(action === 'zoom'
      ? `Zoom command for ${t.label}: authenticated, queued, then the lens narrows on the target.`
      : `Move command for ${t.label}: signed with WS-Security, queued in Kafka, then the head pans and tilts.`);
    if (!live()) {
      if (action === 'move') { head.setAttribute('transform', `rotate(${angle} ${PIVOT})`); st.pan = pan; st.tilt = -angle; st.angle = angle; }
      else st.zoom = 3;
      if (action === 'zoom') cone.setAttribute('transform', 'matrix(1 0 0 .42 0 87)');
      paint(); setState('ACK ✓', 'ok'); ret.classList.add('locked');
      return;
    }
    tl = pipeline(gsap.timeline(), false);
    if (action === 'move') {
      tl.to(head, { rotation: angle, svgOrigin: PIVOT, duration: 1.1, ease: 'power3.inOut' }, '-=.35')
        .to(st, { pan, tilt: -angle, duration: 1.1, ease: 'power3.inOut', onUpdate: paint }, '<');
      st.angle = angle;
    } else {
      // Aim first if needed, then narrow the field of view.
      if (Math.abs(st.angle - angle) > .5) {
        tl.to(head, { rotation: angle, svgOrigin: PIVOT, duration: .9, ease: 'power3.inOut' }, '-=.35')
          .to(st, { pan, tilt: -angle, duration: .9, ease: 'power3.inOut', onUpdate: paint }, '<');
        st.angle = angle;
      }
      tl.to(cone, { scaleY: .42, svgOrigin: '98 150', duration: .9, ease: 'expo.out' })
        .to(st, { zoom: 3, duration: .9, ease: 'expo.out', onUpdate: paint }, '<')
        .fromTo(ret, { scale: 1.25 }, { scale: 1, duration: .6, ease: 'back.out(2)', transformOrigin: '50% 50%' }, '<');
    }
    tl.call(() => { setState('ACK ✓', 'ok'); ret.classList.add('locked'); });
  }

  function reset() {
    tl?.kill(); stopScan();
    steps.forEach((s, i) => hot(i, false));
    if (window.gsap) {
      gsap.killTweensOf([head, cone, st, ret, chip]);
      gsap.set(packet, { attr: { opacity: 0 } });
      gsap.set(cone, { scaleY: 1, svgOrigin: '98 150' });
      gsap.set(head, { rotation: 0, svgOrigin: PIVOT });
    } else { head.removeAttribute('transform'); cone.removeAttribute('transform'); }
    Object.assign(st, { pan: 0, tilt: 0, zoom: 1, angle: 0 });
    paint(); setState('IDLE');
    select('person1', true);
    setState('IDLE');
  }

  document.querySelectorAll('[data-scene-target]').forEach((b) => b.addEventListener('click', () => { stopScan(); select(b.dataset.sceneTarget); }));
  document.querySelectorAll('[data-ptz]').forEach((b) => b.addEventListener('click', () => (b.dataset.ptz === 'reset' ? reset() : send(b.dataset.ptz))));
  const calm = () => { tl?.kill(); stopScan(); if (window.gsap) gsap.set(packet, { attr: { opacity: 0 } }); };
  document.querySelector('#motion-control')?.addEventListener('click', () => { if (document.documentElement.classList.contains('motion-paused')) calm(); else startScan(); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', calm);

  document.addEventListener('visibilitychange', () => { if (document.hidden) calm(); });
  scene.addEventListener('portfolio:pause', calm);
  paint();
  select('person1', true);
  setState('IDLE');
  // Begin the idle sweep once the diagram has been built on screen.

})();
