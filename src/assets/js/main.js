/* Blackforest Supply prototype: motion, interactions, finder and lead tracking */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motion = hasGsap && !reduce;
  const ease = 'expo.out';
  window.dataLayer = window.dataLayer || [];

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (motion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const headerOffset = () => (document.body.classList.contains('hdr-hidden') ? 0 : 64) + ($('.subnav') ? 52 : 0) + 12;
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -headerOffset(), duration: 1.4 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerOffset(), behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash) return;
    const el = document.getElementById(url.hash.slice(1));
    if (!el) return;
    e.preventDefault();
    closeMenu();
    scrollToEl(el);
    history.replaceState(null, '', url.hash);
  });

  /* ---------------- Split text ---------------- */
  function splitWords(el) {
    if (el.dataset.splitDone) return [];
    el.dataset.splitDone = '1';
    const inners = [];
    const make = (word, wrapper) => {
      const mask = document.createElement('span');
      mask.className = 'line';
      mask.style.display = 'inline-block';
      const inner = document.createElement('span');
      if (wrapper) { const w = wrapper.cloneNode(false); w.textContent = word; inner.appendChild(w); }
      else inner.textContent = word;
      mask.appendChild(inner);
      inners.push(inner);
      return mask;
    };
    const frag = document.createDocumentFragment();
    const walk = (node, wrapper) => {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(' '));
            else frag.appendChild(make(part, wrapper));
          });
        } else if (n.nodeType === 1) {
          if (n.tagName === 'BR') frag.appendChild(document.createElement('br'));
          else walk(n, n);
        }
      });
    };
    walk(el, null);
    el.textContent = '';
    el.appendChild(frag);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return inners;
  }

  /* ---------------- Preloader + hero intro ---------------- */
  const loader = $('.loader');
  const showLoader = loader && !document.documentElement.classList.contains('no-loader') && motion;

  function heroIntro() {
    const hero = $('[data-hero]');
    if (!hero) return;
    const words = $$('[data-split="hero"]', hero).flatMap(splitWords);
    const ins = $$('[data-hero-in]', hero);
    if (!motion) return;
    const tl = gsap.timeline({ defaults: { ease } });
    const slide = $('.hero__slide.is-on, [data-hero-img]', hero);
    if (slide) tl.fromTo(slide, { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'power2.out' }, 0);
    tl.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: 1.3, stagger: 0.055 }, 0.25)
      .fromTo(ins, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.09 }, 0.6);
    const scroll = $('.hero__scroll', hero);
    if (scroll) tl.fromTo(scroll, { opacity: 0 }, { opacity: 1, duration: 1 }, 1.2);
  }

  if (showLoader) {
    if (lenis) lenis.stop();
    const counter = $('.loader__count', loader);
    const obj = { v: 0 };
    gsap.timeline({
      onComplete: () => {
        try { sessionStorage.setItem('bf-loaded', '1'); } catch (e) {}
        loader.remove();
        if (lenis) lenis.start();
      }
    })
      .to($('.loader__mark', loader), { opacity: 1, duration: .6, ease: 'power2.out' }, 0)
      .to($('.loader__bar i', loader), { scaleX: 1, duration: 1.3, ease: 'power3.inOut' }, 0.1)
      .to(obj, { v: 100, duration: 1.3, ease: 'power3.inOut', onUpdate: () => { counter.textContent = String(Math.round(obj.v)).padStart(3, '0'); } }, 0.1)
      .to(loader.firstElementChild, { opacity: 0, y: -12, duration: .45, ease: 'power2.in' }, 1.5)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, 1.7)
      .add(heroIntro, 1.95);
  } else {
    if (loader) loader.remove();
    heroIntro();
  }

  /* ---------------- Hero slideshow (video) ---------------- */
  const slides = $$('.hero__slide');
  const vids = slides.map(s => $('video', s));
  const playVid = i => { const v = vids[i]; if (!v || reduce) return; try { v.currentTime = 0; } catch (e) {} const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); };
  const stopVid = i => { const v = vids[i]; if (v) v.pause(); };
  if (slides.length) playVid(0);
  if (slides.length > 1) {
    const dots = $$('.hero__dots i');
    let cur = 0;
    const durOf = i => parseFloat(slides[i].dataset.dur) || 6.5;
    const kenBurns = i => {
      const D = durOf(i);
      if (dots[i] && motion) gsap.fromTo(dots[i], { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: D, ease: 'none' });
    };
    const schedule = () => setTimeout(() => { if (document.hidden) schedule(); else next(); }, durOf(cur) * 1000);
    const next = () => {
      const prev = cur;
      cur = (cur + 1) % slides.length;
      const nv = vids[(cur + 1) % slides.length];
      if (nv && nv.preload !== 'auto') { nv.preload = 'auto'; nv.load(); }
      slides[cur].classList.add('is-on');
      playVid(cur);
      if (motion) {
        gsap.fromTo(slides[cur], { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.inOut' });
        gsap.to(slides[prev], { opacity: 0, duration: 1.6, ease: 'power2.inOut', onComplete: () => { slides[prev].classList.remove('is-on'); stopVid(prev); } });
        if (dots[prev]) gsap.to(dots[prev], { scaleY: 0, transformOrigin: 'bottom', duration: .6 });
      } else {
        slides[prev].classList.remove('is-on'); stopVid(prev);
        slides[prev].style.opacity = 0; slides[cur].style.opacity = 1;
      }
      kenBurns(cur);
      schedule();
    };
    if (vids[1]) vids[1].preload = 'auto';
    kenBurns(0);
    if (!reduce) schedule();
  }

  /* Hero scroll-away parallax */
  if (motion) {
    const hero = $('[data-hero]');
    if (hero) {
      const content = $('.hero__grid, .phero__grid', hero);
      const media = $('.hero__media, [data-hero-img]', hero);
      gsap.to(content, { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      if (media) gsap.to(media, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }
  }

  /* ---------------- Header ---------------- */
  const hdr = $('#hdr');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    hdr.classList.toggle('is-scrolled', y > 40);
    const hide = y > lastY && y > 400 && !document.body.classList.contains('menu-open') && !$('.nav__drop.is-open');
    hdr.classList.toggle('is-hidden', hide);
    document.body.classList.toggle('hdr-hidden', hide);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mega menu */
  $$('[data-drop]').forEach(drop => {
    const btn = $('button', drop);
    let t;
    const set = open => { drop.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open); };
    btn.addEventListener('click', () => set(!drop.classList.contains('is-open')));
    if (fine) {
      drop.addEventListener('mouseenter', () => { clearTimeout(t); set(true); });
      drop.addEventListener('mouseleave', () => { t = setTimeout(() => set(false), 180); });
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    document.addEventListener('click', e => { if (!drop.contains(e.target)) set(false); });
  });

  /* Mobile menu */
  const burger = $('.burger');
  function closeMenu() {
    if (!document.body.classList.contains('menu-open')) return;
    document.body.classList.remove('menu-open');
    burger && burger.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  if (burger) burger.addEventListener('click', () => {
    const open = !document.body.classList.contains('menu-open');
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  $$('.mnav a').forEach(a => a.addEventListener('click', closeMenu));

  /* ---------------- Reveals ---------------- */
  $$('[data-stagger]').forEach(g => Array.from(g.children).forEach((c, i) => c.style.setProperty('--i', i)));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
  $$('[data-reveal], [data-stagger], [data-clip]').forEach(el => {
    if (el.closest('[data-hero]') && el.hasAttribute('data-hero-in')) return;
    if (reduce) el.classList.add('is-in'); else io.observe(el);
  });

  /* Split headings reveal */
  $$('[data-split]:not([data-split="hero"])').forEach(el => {
    const words = splitWords(el);
    if (!motion) return;
    gsap.set(words, { yPercent: 115 });
    ScrollTrigger.create({
      trigger: el, start: 'top 88%', once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, duration: 1.2, ease, stagger: 0.045 })
    });
  });

  /* Blackforest way card: cursor spotlight */
  const vsUs = $('[data-vs-us]');
  if (vsUs && fine) vsUs.addEventListener('pointermove', e => {
    const r = vsUs.getBoundingClientRect();
    vsUs.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    vsUs.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* Scroll highlight: words light up one by one as the line scrolls through */
  $$('[data-hl]').forEach(el => {
    if (!motion) return;
    const wrapWords = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'hl-w'; w.textContent = part; frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrapWords(n);
      });
    };
    wrapWords(el);
    el.classList.add('is-hl');
    const words = $$('.hl-w', el);
    gsap.fromTo(words, { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 42%', scrub: 0.5, refreshPriority: -1 }
    });
  });

  /* Primary buttons: wrap the label, drive the hover-in and hover-out states */
  const ARR = '<span class="arr" aria-hidden="true"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1 7h12M8 2l5 5-5 5"/></svg></span>';
  $$('.btn--light, .btn--ghost, .btn--accent').forEach(btn => {
    if (!$('.arr', btn)) btn.insertAdjacentHTML('beforeend', ARR);
    const t = document.createElement('span'); t.className = 'btn__t';
    Array.from(btn.childNodes).forEach(n => { if (!(n.nodeType === 1 && n.classList.contains('arr'))) t.appendChild(n); });
    btn.prepend(t);
    if (t.lastChild && t.lastChild.nodeType === 3) t.lastChild.textContent = t.lastChild.textContent.replace(/\s+$/, '');
    if (t.firstChild && t.firstChild.nodeType === 3) t.firstChild.textContent = t.firstChild.textContent.replace(/^\s+/, '');
    let timer;
    btn.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); btn.classList.remove('is-leave'); btn.classList.add('is-hov'); });
    btn.addEventListener('pointerleave', e => {
      if (!btn.classList.contains('is-hov')) return;
      btn.classList.remove('is-hov'); btn.classList.add('is-leave');
      clearTimeout(timer); timer = setTimeout(() => btn.classList.remove('is-leave'), 650);
    });
  });

  /* Rolling (mechanical) counters: each digit is a reel that spins and lands */
  const ctrSec = $('[data-ctrs]');
  if (ctrSec && hasGsap && motion) {
    const strips = [];
    $$('[data-reel]', ctrSec).forEach((el, ci) => {
      const target = el.dataset.reel;
      el.textContent = '';
      Array.from(target).forEach((ch, di) => {
        const reel = document.createElement('span'); reel.className = 'reel'; reel.setAttribute('aria-hidden', 'true');
        const strip = document.createElement('span'); strip.className = 'reel__strip';
        const d = parseInt(ch, 10);
        const loops = 2 + ci % 2;
        const seq = [];
        for (let k = 0; k < loops * 10; k++) seq.push(k % 10);
        for (let k = 0; k <= d; k++) seq.push(k);
        seq.forEach(v => { const s = document.createElement('span'); s.textContent = v; strip.appendChild(s); });
        reel.appendChild(strip); el.appendChild(reel);
        strips.push({ strip, steps: seq.length - 1, ci, di });
      });
    });
    ScrollTrigger.create({
      trigger: ctrSec, start: 'top 55%', once: true,
      onEnter: () => strips.forEach(({ strip, steps, ci, di }) => {
        gsap.fromTo(strip, { yPercent: 0 }, { yPercent: -100 * steps / (steps + 1), duration: 2.4 + di * 0.3, delay: ci * 0.18, ease: 'power3.inOut' });
      })
    });
  }

  /* ---------------- Counters ---------------- */
  $$('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count);
    if (!motion) return;
    const o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.8, delay: el.closest('[data-hero]') ? 1.6 : 0, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } })
    });
  });

  /* Stat rows: lines draw in */
  if (motion) {
    $$('[data-row]').forEach((row, i) => {
      gsap.set(row, { '--x': 0 });
      const line = document.createElement('i');
      Object.assign(line.style, { position: 'absolute', left: 0, right: 0, top: 0, height: '1px', background: 'var(--text-2)', transformOrigin: 'left', transform: 'scaleX(0)' });
      row.appendChild(line);
      const kids = Array.from(row.children).filter(k => k !== line);
      gsap.set(kids, { opacity: 0, y: 14 });
      ScrollTrigger.create({
        trigger: row, start: 'top 90%', once: true,
        onEnter: () => {
          gsap.timeline()
            .to(line, { scaleX: 1, duration: 1.2, ease: 'expo.inOut' })
            .to(line, { opacity: 0, duration: 1.2 }, 1)
            .to(kids, { opacity: 1, y: 0, duration: 1, ease, stagger: 0.08 }, 0.35);
        }
      });
    });
  }

  /* ---------------- Parallax ---------------- */
  if (motion) {
    $$('[data-parallax]').forEach(el => {
      const amt = parseFloat(el.dataset.parallax) || 8;
      gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------------- Quote to delivery: pinned card, text scrolls, images rise from the bottom ---------------- */
  /* Full-screen video reveal: framed panel opens to full bleed, with parallax inside */
  const vx = $('[data-vx]');
  if (vx) {
    const frame = $('[data-vx-frame]', vx), vid = $('[data-vx-vid]', vx);
    if (vid && !reduce) {
      const vio = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { vid.preload = 'auto'; const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); } else vid.pause();
      }), { threshold: 0.05 });
      vio.observe(vx);
    }
    if (hasGsap && motion) {
      vx.classList.add('is-live');
      const phone = matchMedia('(max-width: 767px)').matches;
      const from = phone ? 'inset(22% 6% 22% 6% round 18px)' : 'inset(16% 20% 16% 20% round 24px)';
      gsap.fromTo(vid, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: vx, start: 'top bottom', end: 'bottom top', scrub: true, refreshPriority: 2 } });
      gsap.timeline({ scrollTrigger: { trigger: vx, start: 'top top', end: '+=110%', pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: 3 } })
        .fromTo(frame, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 })
        .fromTo(vid, { scale: 1.18 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .to({}, { duration: 0.25 });
    }
  }

  const qd = $('[data-qd]');
  if (qd) {
    const track = $('[data-qd-track]', qd);
    const imgs = $$('[data-qd-img]', qd);
    const card = $('.qd__card', qd);
    const n = imgs.length;
    const build = () => {
      qd.classList.add('is-live');
      const H = () => card.offsetHeight;
      gsap.set(imgs.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: qd, start: 'top top', end: () => '+=' + (n - 1) * window.innerHeight * 1.15,
          pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1, refreshPriority: 1
        }
      });
      tl.to({}, { duration: 0.18 });
      for (let i = 1; i < n; i++) {
        tl.to(track, { y: () => -i * H(), duration: 1 }, '>')
          .fromTo(imgs[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1 }, '<');
      }
      tl.to({}, { duration: 0.18 });
      return () => { qd.classList.remove('is-live'); gsap.set([track, ...imgs], { clearProps: 'all' }); };
    };
    if (hasGsap && motion && n > 1) {
      // Re-evaluates on resize/rotate: pinned layout on desktop, stacked layout otherwise
      gsap.matchMedia().add('(min-width: 992px) and (min-height: 620px)', build);
    }
  }

  /* ---------------- Markets tabs (auto-advancing index) ---------------- */
  $$('[data-markets]').forEach(root => {
    const btns = $$('[data-mkt]', root);
    const panes = $$('[data-mkt-pane]', root);
    const list = $('.mkts__list', root);
    const DUR = 6000;
    let cur = 0, timer = null, inView = false, hovering = false, left = DUR, started = 0;
    if (list) list.style.setProperty('--mdur', DUR / 1000 + 's');
    const restartBar = b => { const p = $('.mrow__p', b); if (!p) return; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; };
    const go = i => {
      if (i === cur) return;
      panes[cur].classList.remove('is-on');
      panes[cur].classList.add('is-out');
      const old = panes[cur];
      setTimeout(() => old.classList.remove('is-out'), 1000);
      cur = i;
      panes[i].classList.add('is-on');
      btns.forEach((b, k) => b.classList.toggle('is-on', k === i));
      restartBar(btns[i]);
    };
    const stop = () => { clearTimeout(timer); timer = null; };
    const run = ms => { stop(); started = performance.now(); left = ms; timer = setTimeout(() => { go((cur + 1) % btns.length); run(DUR); }, ms); };
    const pause = () => { if (!timer) return; left = Math.max(0, left - (performance.now() - started)); stop(); list && list.classList.add('is-paused'); };
    const resume = () => { if (reduce || !inView || hovering || timer) return; list && list.classList.remove('is-paused'); run(left); };
    if (reduce) { list && list.classList.add('is-static'); }
    else {
      list && list.classList.add('is-paused');
      new IntersectionObserver(es => es.forEach(e => { inView = e.isIntersecting; inView ? resume() : pause(); }), { threshold: 0.35 }).observe(root);
      root.addEventListener('mouseenter', () => { hovering = true; pause(); });
      root.addEventListener('mouseleave', () => { hovering = false; resume(); });
    }
    btns.forEach((b, i) => {
      b.addEventListener('click', () => { go(i); left = DUR; if (!hovering) { stop(); resume(); } else list && list.classList.add('is-paused'); });
      if (fine) b.addEventListener('mouseenter', () => { if (i !== cur) { go(i); left = DUR; list && list.classList.add('is-paused'); } });
    });
  });

  /* ---------------- Audiences: curved quote carousel ---------------- */
  $$('[data-tst]').forEach(root => {
    const track = $('[data-tst-track]', root);
    const cards = $$('.tcard', track);
    if (!cards.length) return;
    if (reduce) { root.classList.add('tst--static'); return; }
    let cw = 0, step = 0, total = 0, vw = 0, arc = 0, maxH = 0;
    let offset = 0, v = 0, running = false, hovering = false, raf = 0, last = 0;
    let drag = null, wheelAcc = 0;
    const BASE = 34; // px per second
    // Wheel over the cards slides them sideways instead of scrolling the page
    track.setAttribute('data-lenis-prevent', '');
    track.addEventListener('wheel', e => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const px = e.deltaMode === 1 ? d * 32 : e.deltaMode === 2 ? d * vw : d;
      e.preventDefault();
      wheelAcc = Math.max(-1600, Math.min(1600, wheelAcc + px * 1.6));
    }, { passive: false });
    const measure = () => {
      vw = root.clientWidth;
      cw = cards[0].offsetWidth;
      step = cw + (vw < 768 ? 18 : 28);
      total = step * cards.length;
      arc = Math.min(110, vw * 0.065);
      maxH = Math.max(...cards.map(c => c.offsetHeight));
      track.style.height = (maxH + arc + 70) + 'px';
      render();
    };
    const render = () => {
      const half = vw / 2;
      cards.forEach((c, i) => {
        let x = ((i * step - offset) % total + total) % total;
        x -= step * 2;
        const t = Math.max(-1.6, Math.min(1.6, (x + cw / 2 - half) / half));
        const a = Math.abs(t);
        const y = arc * t * t;
        const rot = -Math.sign(t) * Math.pow(Math.min(a, 1.4), 2) * 16;
        c.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateY(${rot.toFixed(2)}deg)`;
        c.style.setProperty('--sh', Math.max(0, Math.min(.92, (a - .55) * 1.5)).toFixed(3));
        c.style.setProperty('--sdir', t > 0 ? '90deg' : '270deg');
        c.style.transformOrigin = t > 0 ? '0% 50%' : '100% 50%';
      });
    };
    const tick = now => {
      const dt = Math.min(64, now - (last || now)) / 1000; last = now;
      const target = hovering || drag ? 0 : BASE;
      v += (target - v) * Math.min(1, dt * 4);
      const ws = wheelAcc * Math.min(1, dt * 9);
      wheelAcc -= ws; if (Math.abs(wheelAcc) < 0.3) wheelAcc = 0;
      if (!drag) offset += v * dt + ws;
      render();
      raf = running ? requestAnimationFrame(tick) : 0;
    };
    const start = () => { if (running) return; running = true; last = 0; raf = requestAnimationFrame(tick); };
    const stopT = () => { running = false; cancelAnimationFrame(raf); };
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stopT()), { rootMargin: '100px' }).observe(root);
    if (fine) { root.addEventListener('mouseenter', () => { hovering = true; }); root.addEventListener('mouseleave', () => { hovering = false; }); }
    root.addEventListener('pointerdown', e => { drag = { x: e.clientX, o: offset, id: e.pointerId, moved: false }; });
    window.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; root.classList.add('is-drag'); }
      if (drag.moved) offset = drag.o - dx;
    });
    const end = () => { if (!drag) return; drag = null; root.classList.remove('is-drag'); };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    window.addEventListener('resize', measure);
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  });

  /* back to top */
  $$('[data-totop]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (lenis) lenis.scrollTo(0, { duration: 1.4 }); else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));

  /* ---------------- Process rail ---------------- */
  if (motion) {
    $$('[data-proc]').forEach(p => {
      const bar = $('[data-proc-bar]', p);
      gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 55%', scrub: 0.6 } });
    });
  }

  /* ---------------- Mission scrub (about) ---------------- */
  $$('[data-scrub-words]').forEach(el => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', el);
    if (!motion) { ws.forEach(w => (w.style.opacity = 1)); return; }
    gsap.to(ws, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });

  /* ---------------- Footer giant wordmark ---------------- */
  const giant = $('[data-giant]');
  if (giant && motion) {
    const letters = $$('span', giant);
    gsap.set(letters, { yPercent: 100, opacity: 0 });
    ScrollTrigger.create({ trigger: giant, start: 'top bottom', once: true, onEnter: () => gsap.to(letters, { yPercent: 0, opacity: 1, duration: 1.4, ease, stagger: 0.04 }) });
  }

  /* ---------------- FAQ smooth accordion ---------------- */
  $$('.qa').forEach(d => {
    const sum = $('summary', d);
    const body = $('.qa__a', d);
    sum.addEventListener('click', e => {
      if (!motion) return;
      e.preventDefault();
      if (d.open) {
        gsap.to(body, { height: 0, opacity: 0, duration: .5, ease: 'power3.inOut', onComplete: () => { d.open = false; gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      } else {
        d.open = true;
        gsap.fromTo(body, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .6, ease: 'power3.out', onComplete: () => { gsap.set(body, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
      }
    });
  });

  if (fine && motion) {
    /* subtle tilt on framed cards */
    $$('.cat, .aud, .spec').forEach(c => {
      const rx = gsap.quickTo(c, 'rotationX', { duration: .8, ease: 'power3' });
      const ry = gsap.quickTo(c, 'rotationY', { duration: .8, ease: 'power3' });
      gsap.set(c, { transformPerspective: 900 });
      c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 5); rx(-((e.clientY - r.top) / r.height - 0.5) * 5); });
      c.addEventListener('mouseleave', () => { rx(0); ry(0); });
    });
  }

  /* ---------------- Category sub-nav active state ---------------- */
  const subLinks = $$('.subnav a[href^="#"]:not(.btn)');
  if (subLinks.length) {
    const map = new Map(subLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const sio = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { subLinks.forEach(a => a.classList.remove('is-on')); const a = map.get(en.target.id); a && a.classList.add('is-on'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); s && sio.observe(s); });
  }

  /* ---------------- Smart Product & Solution Finder (stepped console) ---------------- */
  const finder = $('[data-finder]');
  if (finder) {
    const rules = JSON.parse($('[data-frules]', finder).textContent);
    const list = $('[data-flist]', finder);
    const count = $('[data-fcount]', finder);
    const quote = $('[data-fquote]', finder);
    const out = $('.fx__out', finder);
    const steps = $$('.fx__s', finder);
    const prog = $$('[data-goto]', finder);
    const stepLbl = $('[data-fstep]', finder);
    const prev = $('[data-fprev]', finder);
    const next = $('[data-fnext]', finder);
    const nextLbl = $('[data-fnl]', finder);
    const idle = list.innerHTML;
    const labels = {};
    $$('input', finder).forEach(i => { labels[i.value] = i.nextElementSibling.textContent; });
    let cur = 0;
    const answered = i => !!$('input:checked', steps[i]);
    const show = (i, dir = 1) => {
      const from = steps[cur];
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach((s, k) => s.classList.toggle('is-on', k === cur));
      prog.forEach((b, k) => { b.classList.toggle('is-on', k === cur); b.classList.toggle('is-done', k !== cur && answered(k)); });
      if (stepLbl) stepLbl.textContent = 'Step 0' + (cur + 1) + ' / 0' + steps.length;
      prev.disabled = cur === 0;
      nextLbl.textContent = cur === steps.length - 1 ? 'See my matches' : 'Next';
      if (motion && from !== steps[cur]) {
        const s = steps[cur];
        gsap.fromTo($('legend', s), { y: 24 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease });
        gsap.fromTo($('.fx__hint', s), { opacity: 0 }, { opacity: 1, duration: .6, delay: .1 });
        gsap.fromTo($$('.fx__o', s), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease, stagger: .035, delay: .12 });
      }
    };
    prog.forEach(b => b.addEventListener('click', () => show(+b.dataset.goto, +b.dataset.goto >= cur ? 1 : -1)));
    prev.addEventListener('click', () => show(cur - 1, -1));
    next.addEventListener('click', () => {
      if (cur < steps.length - 1) { show(cur + 1, 1); return; }
      out.classList.remove('is-ping'); void out.offsetWidth; out.classList.add('is-ping');
      if (window.innerWidth < 992) out.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
    });
    /* cursor-following glow */
    if (fine) finder.addEventListener('mousemove', e => {
      const r = finder.getBoundingClientRect();
      finder.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      finder.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });

    const update = () => {
      const type = ($('input[name=type]:checked', finder) || {}).value;
      const areas = $$('input[name=area]:checked', finder).map(i => i.value);
      const needs = $$('input[name=need]:checked', finder).map(i => i.value);
      prog.forEach((b, k) => b.classList.toggle('is-done', k !== cur && answered(k)));
      if (!type && !areas.length && !needs.length) {
        list.innerHTML = idle; count.textContent = '0 systems'; quote.href = 'contact.html'; return;
      }
      const max = (type ? 1 : 0) + areas.length * 3 + needs.length * 2;
      const res = Object.entries(rules).map(([slug, r]) => {
        let s = 0;
        if (type && r.type.includes(type)) s += 1;
        areas.forEach(a => { if (r.area.includes(a)) s += 3; });
        needs.forEach(n => { if (r.need.includes(n)) s += 2; });
        const areaOk = !areas.length || areas.some(a => r.area.includes(a));
        const typeOk = !type || r.type.includes(type);
        return { slug, r, s, ok: areaOk && typeOk && s > 0 };
      }).filter(x => x.ok).sort((a, b) => b.s - a.s);
      count.textContent = res.length + (res.length === 1 ? ' system' : ' systems');
      list.innerHTML = res.length ? res.map(x => {
        const fit = Math.max(35, Math.round(x.s / Math.max(max, 1) * 100));
        return '<a class="fx__item fx__tile" href="' + x.slug + '.html">' +
          '<span class="fx__meter"><i data-fit="' + (fit / 100) + '"></i></span>' +
          '<span class="fx__tname">' + x.r.name + '</span>' +
          '<span class="fx__tval"><b>' + fit + '</b><small>% fit</small></span>' +
          '<span class="fx__tbr"><img src="assets/img/' + x.r.image + '" alt="">' + x.r.brands + '</span></a>';
      }).join('') : '<p class="fx__none">No direct match yet. Talk to a specialist and we will point you to the right system.</p>';
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.fx__meter i', list).forEach(i => i.style.setProperty('--fit', i.dataset.fit))));
      if (motion) gsap.fromTo($$('.fx__item', list), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease, stagger: .05 });
      const p = new URLSearchParams();
      if (res[0]) p.set('product', res[0].r.name);
      if (type) p.set('project_type', labels[type]);
      p.set('notes', 'Solution Finder shortlist: ' + (res.map(x => x.r.name).join(', ') || 'none') +
        (areas.length ? ' | Areas: ' + areas.map(a => labels[a]).join(', ') : '') +
        (needs.length ? ' | Priorities: ' + needs.map(n => labels[n]).join(', ') : ''));
      quote.href = 'contact.html?' + p.toString() + '#quote';
      window.dataLayer.push({ event: 'finder_update', finder_type: type || '', finder_matches: res.length });
    };
    finder.addEventListener('change', e => {
      update();
      if (e.target.name === 'type' && cur === 0) setTimeout(() => show(1, 1), 420);
    });
    show(0);
  }

  /* ---------------- Consultation slots ---------------- */
  const slotsEl = $('[data-slots]');
  if (slotsEl) {
    const d = new Date(); let n = 0; const out = [];
    while (out.length < 8) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      const lbl = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      out.push(`${lbl}, morning`, `${lbl}, afternoon`); n++;
    }
    slotsEl.innerHTML = out.slice(0, 8).map(s => `<label class="opt"><input type="checkbox" name="slots" value="${s}"><span>${s}</span></label>`).join('');
  }

  /* ---------------- Lead tracking + forms ---------------- */
  const params = new URLSearchParams(location.search);
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'];
  let ft = null;
  try {
    ft = JSON.parse(localStorage.getItem('bf_first_touch') || 'null');
    if (!ft) {
      ft = { source: params.get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : 'direct'), landing: location.pathname, at: new Date().toISOString() };
      utmKeys.forEach(k => { if (params.get(k)) ft[k] = params.get(k); });
      localStorage.setItem('bf_first_touch', JSON.stringify(ft));
    }
  } catch (e) {}

  $$('form.qform').forEach(form => {
    const set = (n, v) => { const f = form.elements[n]; if (f && v) f.value = v; };
    set('page_url', location.href);
    set('landing_page', ft && ft.landing);
    set('referrer', document.referrer || 'direct');
    utmKeys.forEach(k => set(k, params.get(k) || (ft && ft[k])));
    set('first_touch', ft && JSON.stringify(ft));

    /* prefill from the Solution Finder or a product link */
    const sel = form.elements.product;
    if (sel && params.get('product')) { $$('option', sel).forEach(o => { if (o.text === params.get('product')) sel.value = o.text; }); }
    const pt = form.elements.project_type;
    if (pt && params.get('project_type')) { $$('option', pt).forEach(o => { if (o.text === params.get('project_type')) pt.value = o.text; }); }
    if (form.elements.message && params.get('notes')) form.elements.message.value = params.get('notes');

    const file = $('input[type=file]', form);
    if (file) file.addEventListener('change', () => { const l = $('[data-file-label]', form); l.textContent = file.files.length ? Array.from(file.files).map(f => f.name).join(', ') : l.dataset.orig || l.textContent; });

    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(f => {
        const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.style.borderBottomColor = bad ? 'var(--accent)' : '';
        if (bad && ok) { f.focus(); ok = false; }
      });
      if (!ok) return;
      const data = {};
      new FormData(form).forEach((v, k) => { if (v && !(v instanceof File)) data[k] = data[k] ? data[k] + '; ' + v : v; });
      window.dataLayer.push({ event: 'quote_submit', form_name: data.form_name, product_category: data.product || data.product_category || '', lead_source: data.utm_source || (ft && ft.source) || 'direct' });
      const box = form.parentElement;
      const okEl = $('.ok', box);
      const pre = $('[data-captured]', box);
      const show = ['form_name', 'product', 'project_type', 'zip', 'timeline', 'topic', 'slots', 'page_url', 'landing_page', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'gclid'];
      pre.textContent = show.filter(k => data[k]).map(k => `${k}: ${data[k]}`).join('\n');
      const swap = () => { form.style.display = 'none'; okEl.classList.add('is-on'); if (motion) gsap.fromTo(okEl, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .8, ease }); ScrollTrigger && ScrollTrigger.refresh(); };
      motion ? gsap.to(form, { opacity: 0, y: -10, duration: .35, onComplete: swap }) : swap();
    });
  });

  /* "Quote this" buttons and downloads prefill the page's quote form */
  const qf = $('#quote form');
  $$('[data-quote-line], [data-download]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    if (!qf) return;
    const msg = qf.elements.message;
    const line = b.dataset.quoteLine ? `Quote requested for: ${b.dataset.quoteLine}` : `Please send: ${b.dataset.download}`;
    if (msg && !msg.value.includes(line)) msg.value = (msg.value ? msg.value + '\n' : '') + line;
    window.dataLayer.push({ event: b.dataset.download ? 'spec_request' : 'quote_line_click', item: b.dataset.download || b.dataset.quoteLine });
    scrollToEl($('#quote'));
  }));

  $$('[data-track]').forEach(a => a.addEventListener('click', () => window.dataLayer.push({ event: a.dataset.track + '_click', page: location.pathname })));

  /* Arriving with a hash (e.g. contact.html#book) */
  if (location.hash) {
    const el = document.getElementById(location.hash.slice(1));
    if (el) setTimeout(() => scrollToEl(el), showLoader ? 2600 : 400);
  }

  if (hasGsap) ScrollTrigger.sort();
  window.addEventListener('load', () => hasGsap && ScrollTrigger.refresh());
})();
