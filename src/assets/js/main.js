/* Blackforest Supply prototype, v3. Plain JS, GSAP + ScrollTrigger + Lenis for scroll. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  if (reduce) root.classList.add('no-motion');
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  w.dataLayer = w.dataLayer || [];
  function track(ev, data) { var o = { event: ev }; for (var k in data) o[k] = data[k]; w.dataLayer.push(o); }

  function ready(fn) { if (d.readyState !== 'loading') fn(); else d.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var hasG = typeof w.gsap !== 'undefined' && typeof w.ScrollTrigger !== 'undefined';
    if (hasG) gsap.registerPlugin(ScrollTrigger);

    /* Smooth scroll */
    var lenis = null;
    if (!reduce && hasG && typeof w.Lenis !== 'undefined') {
      lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
    function hdrH() { return $('[data-hdr]').offsetHeight || 72; }
    function scrollToEl(el) {
      if (!el) return;
      var y = el.getBoundingClientRect().top + w.scrollY - hdrH() - 12;
      if (lenis) lenis.scrollTo(y); else w.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (!a) return;
      var url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
      var el = d.getElementById(url.hash.slice(1));
      if (!el) return;
      e.preventDefault();
      closeMenu();
      scrollToEl(el);
      history.replaceState(null, '', url.hash);
    });
    if (location.hash) { var h0 = d.getElementById(location.hash.slice(1)); if (h0) setTimeout(function () { scrollToEl(h0); }, 120); }

    /* Header */
    var hdr = $('[data-hdr]'), mbar = $('[data-mbar]'), lastY = w.scrollY;
    function onScroll() {
      var y = w.scrollY;
      hdr.classList.toggle('is-scrolled', y > 40);
      var hide = y > 400 && y > lastY && !d.body.classList.contains('drop-open');
      hdr.classList.toggle('is-hidden', hide);
      if (mbar) mbar.classList.toggle('is-on', y > 600);
      lastY = y;
    }
    w.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* Mega menu */
    $$('[data-drop]').forEach(function (dd) {
      var btn = $('button', dd), t;
      function open() { clearTimeout(t); dd.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); d.body.classList.add('drop-open'); }
      function close() { dd.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); d.body.classList.remove('drop-open'); }
      dd.addEventListener('mouseenter', open);
      dd.addEventListener('mouseleave', function () { t = setTimeout(close, 180); });
      btn.addEventListener('click', function () { dd.classList.contains('is-open') ? close() : open(); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); } });
      d.addEventListener('click', function (e) { if (!dd.contains(e.target)) close(); });
    });

    /* Mobile menu */
    var burger = $('.burger');
    function closeMenu() { d.body.classList.remove('menu-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); }
    if (burger) burger.addEventListener('click', function () {
      var on = d.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (lenis) on ? lenis.stop() : lenis.start();
    });

    /* Headline word reveal */
    $$('[data-split]').forEach(function (el) {
      if (reduce) return;
      var n = 0;
      el.setAttribute('aria-label', el.textContent.trim());
      el.innerHTML = el.innerHTML.split(/<br\s*\/?>/i).map(function (line) {
        var t = d.createElement('div'); t.innerHTML = line;
        return t.textContent.trim().split(/\s+/).map(function (wd) { return '<span class="split-w" aria-hidden="true"><span style="--i:' + (n++) + '">' + wd + '</span></span>'; }).join(' ');
      }).join('<br>');
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-split'); }); });
    });

    /* Reveal on view */
    $$('[data-stagger]').forEach(function (g) { Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--i', i); }); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    $$('[data-reveal],[data-stagger]').forEach(function (el) { io.observe(el); });

    /* Hero video crossfade */
    var hero = $('[data-hero]');
    if (hero) {
      var slides = $$('.hero__slide', hero), vids = slides.map(function (s) { return $('video', s); }), cur = 0, timer;
      var ths = $$('[data-hero-go]', hero), bars = ths.map(function (t) { return $('i', t); });
      var heroLbl = $('[data-hero-lbl]', hero), heroNum = $('[data-hero-n]', hero);
      var playV = function (i) { var v = vids[i]; if (!v || reduce) return; try { v.currentTime = 0; } catch (e) {} var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
      var durOf = function (i) { return parseFloat(slides[i].dataset.dur) || 7; };
      var fillBar = function (i) {
        bars.forEach(function (b, k) { if (hasG) gsap.killTweensOf(b); if (k !== i) b.style.transform = 'scaleX(0)'; });
        if (bars[i] && hasG && !reduce) gsap.fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: durOf(i), ease: 'none' });
      };
      var schedule = function () { clearTimeout(timer); timer = setTimeout(function () { if (d.hidden) schedule(); else heroGo((cur + 1) % slides.length); }, durOf(cur) * 1000); };
      var hH = $('.h1', hero), hT;
      var splitH = function (txt) {
        var n = 0;
        return txt.split('|').map(function (line) { return line.trim().split(/\s+/).map(function (wd) { return '<span class="split-w" aria-hidden="true"><span style="--i:' + (n++) + '">' + wd + '</span></span>'; }).join(' '); }).join('<br>');
      };
      var setH = function (i) {
        var txt = slides[i].dataset.h; if (!hH || !txt) return;
        if (reduce) { hH.innerHTML = txt.replace('|', '<br>'); return; }
        clearTimeout(hT); hH.classList.add('is-out');
        hT = setTimeout(function () {
          hH.classList.remove('is-out', 'is-split');
          hH.innerHTML = splitH(txt); hH.setAttribute('aria-label', txt.replace('|', ' '));
          requestAnimationFrame(function () { requestAnimationFrame(function () { hH.classList.add('is-split'); }); });
        }, 520);
      };
      var heroGo = function (i) {
        if (i === cur) { schedule(); return; }
        var prev = cur; cur = i;
        var nv = vids[(cur + 1) % slides.length]; if (nv && nv.preload !== 'auto') { nv.preload = 'auto'; nv.load(); }
        slides[cur].classList.add('is-on'); playV(cur); setH(cur);
        ths.forEach(function (t, k) { t.classList.toggle('is-on', k === cur); });
        if (heroLbl) heroLbl.textContent = slides[cur].dataset.l || '';
        if (heroNum) heroNum.textContent = '0' + (cur + 1) + ' / 0' + slides.length;
        if (hasG && !reduce) {
          gsap.killTweensOf(slides);
          gsap.fromTo(slides[cur], { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.inOut' });
          slides.forEach(function (s, k) {
            if (k === cur) return;
            gsap.to(s, { opacity: 0, duration: 1.6, ease: 'power2.inOut', onComplete: function () { if (k !== cur) { s.classList.remove('is-on'); if (vids[k]) vids[k].pause(); } } });
          });
        } else { slides.forEach(function (s, k) { s.classList.toggle('is-on', k === cur); s.style.opacity = k === cur ? 1 : 0; if (k !== cur && vids[k]) vids[k].pause(); }); }
        fillBar(cur); if (!reduce) schedule();
      };
      ths.forEach(function (t, k) { t.addEventListener('click', function () { heroGo(k); track('hero_video', { slide: k + 1 }); }); });
      playV(0);
      if (slides.length > 1 && !reduce) { if (vids[1]) vids[1].preload = 'auto'; fillBar(0); schedule(); }
      if (hasG && !reduce) {
        gsap.to($('.hero__grid', hero), { yPercent: -14, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to($('.hero__media', hero), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      }
    }

    /* Solutions carousel */
    $$('[data-cx]').forEach(function (view) {
      var sec = view.closest('section'), prev = $('[data-cx-prev]', sec), next = $('[data-cx-next]', sec), bar = $('[data-cx-bar]', sec);
      var step = function () { var it = $('.cx__item', view); return it ? it.getBoundingClientRect().width + 24 : 400; };
      var upd = function () {
        var max = view.scrollWidth - view.clientWidth;
        prev.disabled = view.scrollLeft < 4; next.disabled = view.scrollLeft > max - 4;
        if (bar) { var r = view.clientWidth / view.scrollWidth; bar.style.width = (r * 100) + '%'; bar.style.transform = 'translateX(' + (max > 0 ? (view.scrollLeft / max) * ((1 - r) / r) * 100 : 0) + '%)'; }
      };
      prev.addEventListener('click', function () { view.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
      next.addEventListener('click', function () { view.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
      view.addEventListener('scroll', upd, { passive: true }); w.addEventListener('resize', upd); upd();
      /* mouse drag */
      var down = false, sx = 0, sl = 0, moved = 0;
      view.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = view.scrollLeft; });
      w.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; moved = Math.abs(dx); if (moved > 5) view.classList.add('is-drag'); view.scrollLeft = sl - dx; });
      w.addEventListener('pointerup', function () {
        if (!down) return; down = false;
        if (view.classList.contains('is-drag')) { view.classList.remove('is-drag'); var i = Math.round(view.scrollLeft / step()); view.scrollTo({ left: i * step(), behavior: 'smooth' }); }
      });
      view.addEventListener('click', function (e) { if (moved > 5) { e.preventDefault(); moved = 0; } }, true);
    });

    /* Scroll-zoom video */
    $$('[data-vx]').forEach(function (sec) {
      var vid = $('[data-vx-vid]', sec), frame = $('[data-vx-frame]', sec);
      var vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (vid.preload === 'none') { vid.preload = 'auto'; vid.load(); } var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
          else vid.pause();
        });
      }, { threshold: 0.05 });
      vio.observe(sec);
      if (!hasG || reduce) { $$('.vx__w>span', sec).forEach(function (s) { s.style.transform = 'none'; }); var sh = $('.vx__shade', sec); if (sh) sh.style.opacity = 1; return; }
      var mm = gsap.matchMedia();
      mm.add({ phone: '(max-width: 640px)', tab: '(min-width: 641px) and (max-width: 1024px)', desk: '(min-width: 1025px)' }, function (c) {
        var from = c.conditions.phone ? 'inset(22% 6% 22% 6% round 18px)' : c.conditions.tab ? 'inset(10% 8% 10% 8% round 20px)' : 'inset(16% 20% 16% 20% round 24px)';
        var tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=110%', scrub: true, pin: true, anticipatePin: 1 } });
        tl.fromTo(frame, { clipPath: from }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
          .fromTo(vid, { scale: 1.18 }, { scale: 1, ease: 'none' }, 0)
          .to($('.vx__shade', sec), { opacity: 1, duration: 0.4, ease: 'none' }, 0.35)
          .fromTo($('.vx__cap p', sec), { yPercent: 35, scale: 0.92 }, { yPercent: 0, scale: 1, duration: 0.7, ease: 'none' }, 0.3)
          .fromTo($$('.vx__w>span', sec), { yPercent: 110, y: 0 }, { yPercent: 0, y: 0, duration: 0.3, stagger: 0.03, ease: 'power2.out' }, 0.4);
      });
    });

    /* FAQ accordion with smooth height */
    $$('.qa').forEach(function (qa) {
      var sum = $('summary', qa), body = $('.qa__a', qa);
      sum.addEventListener('click', function (e) {
        if (!hasG || reduce) return;
        e.preventDefault();
        if (qa.open) {
          gsap.to(body, { height: 0, duration: 0.4, ease: 'power3.inOut', onComplete: function () { qa.open = false; body.style.height = ''; ScrollTrigger.refresh(); } });
        } else {
          qa.open = true;
          gsap.fromTo(body, { height: 0 }, { height: body.scrollHeight, duration: 0.5, ease: 'power3.out', onComplete: function () { body.style.height = ''; ScrollTrigger.refresh(); } });
        }
        track('faq_open', { question: sum.textContent.trim() });
      });
    });

    /* Tabs (timeline, roles) with arrow keys */
    $$('[data-tabs]').forEach(function (box) {
      var tabs = $$('[role="tab"]', box), fill = $('[data-tl-fill]', box);
      function sel(i, focus) {
        tabs.forEach(function (t, j) {
          var on = i === j, p = d.getElementById(t.getAttribute('aria-controls'));
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          t.tabIndex = on ? 0 : -1;
          p.hidden = !on; p.classList.toggle('is-on', on);
        });
        if (fill) fill.style.transform = 'translateX(' + (i * 100) + '%)';
        if (focus) tabs[i].focus();
        if (hasG) ScrollTrigger.refresh();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { sel(i); });
        t.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); sel((i + 1) % tabs.length, true); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); sel((i - 1 + tabs.length) % tabs.length, true); }
        });
      });
    });

    /* Project planner: step-by-step finder with live match */
    var pl = $('[data-planner]');
    if (pl && w.BF_PLANNER) {
      var fxList = $('[data-plan-list]', pl), fxCta = $('[data-plan-cta]', pl), fxCnt = $('[data-fcount]', pl);
      var fxSteps = $$('.fx__s', pl), fxProg = $$('[data-goto]', pl), fxOut = $('.fx__out', pl);
      var fxPrev = $('[data-fprev]', pl), fxNext = $('[data-fnext]', pl), fxNextL = $('[data-fnl]', pl);
      var fxStageL = { precon: 'Design or pre-construction', procure: 'Bidding or procurement', build: 'Under construction', day2: 'Operating facility (Day 2)' };
      var fxTypeL = { datacenter: 'Data center, new build', commercial: 'Commercial or office', healthcare: 'Healthcare or institutional', industrial: 'Industrial or warehouse' };
      var fxIdle = '<div class="fx__idle"><span class="fx__radar" aria-hidden="true"><i></i><i></i><i></i></span><p>Answer the questions to see your matches.</p></div>';
      var fxCur = 0;
      var fxAns = function (i) { return !!$('input:checked', fxSteps[i]); };
      var fxShow = function (i) {
        fxCur = Math.max(0, Math.min(fxSteps.length - 1, i));
        fxSteps.forEach(function (s, k) { s.classList.toggle('is-on', k === fxCur); });
        fxProg.forEach(function (b, k) { b.classList.toggle('is-on', k === fxCur); b.classList.toggle('is-done', k !== fxCur && fxAns(k)); });
        fxPrev.disabled = fxCur === 0;
        fxNextL.textContent = fxCur === fxSteps.length - 1 ? 'See my matches' : 'Next';
      };
      fxProg.forEach(function (b) { b.addEventListener('click', function () { fxShow(+b.dataset.goto); }); });
      fxPrev.addEventListener('click', function () { fxShow(fxCur - 1); });
      fxNext.addEventListener('click', function () {
        if (fxCur < fxSteps.length - 1) { fxShow(fxCur + 1); return; }
        fxOut.classList.remove('is-ping'); void fxOut.offsetWidth; fxOut.classList.add('is-ping');
        if (w.innerWidth < 992) fxOut.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
      var fxRun = function () {
        var type = ($('input[name="p_type"]:checked', pl) || {}).value;
        var stage = ($('input[name="p_stage"]:checked', pl) || {}).value;
        var needs = $$('input[name="p_need"]:checked', pl).map(function (i) { return i.value; });
        fxProg.forEach(function (b, k) { b.classList.toggle('is-done', k !== fxCur && fxAns(k)); });
        var q = new URLSearchParams();
        if (!type && !stage && !needs.length) {
          fxList.innerHTML = fxIdle; fxCnt.textContent = '0 matches'; fxCta.href = 'contact.html'; return;
        }
        var res = Object.keys(w.BF_PLANNER).map(function (k) {
          var r = w.BF_PLANNER[k], s = 0;
          needs.forEach(function (n) { if (r.need.indexOf(n) > -1) s += 3; });
          if (type && r.type.indexOf(type) > -1) s += 1;
          if (stage && r.stage.indexOf(stage) > -1) s += 1;
          if (type === 'datacenter' && stage === 'day2' && k === 'data-center-evolution') s += 3;
          return { k: k, r: r, s: s };
        }).filter(function (x) { return needs.length ? x.s >= 4 : x.s >= 2; })
          .sort(function (a, b) { return b.s - a.s; }).slice(0, 4);
        fxCnt.textContent = res.length + (res.length === 1 ? ' match' : ' matches');
        fxList.innerHTML = res.length ? res.map(function (x, i) {
          return '<a class="fx__tile" href="' + x.k + '.html" style="animation-delay:' + (i * 60) + 'ms"><span class="fx__timg"><img src="assets/img/' + x.r.image + '" alt="" loading="lazy"></span><span class="fx__tk">' + (x.r.kind === 'group' ? 'Building system' : 'Service') + '</span><span class="fx__tname">' + x.r.name + '</span></a>';
        }).join('') : '<p class="fx__none">No direct match yet. Talk to a specialist and we will point you to the right system.</p>';
        res.forEach(function (x) { q.append('scope', x.r.name); });
        if (fxTypeL[type]) q.set('project_type', fxTypeL[type]);
        if (fxStageL[stage]) q.set('stage', fxStageL[stage]);
        fxCta.href = 'contact.html?' + q.toString();
      };
      pl.addEventListener('change', function (e) {
        fxRun(); track('planner_change', {});
        if (e.target.type === 'radio' && fxCur < 2 && e.target.closest('.fx__s') === fxSteps[fxCur]) setTimeout(function () { fxShow(fxCur + 1); }, 380);
      });
      fxShow(0); fxRun();
    }

    /* Lead attribution */
    var params = new URLSearchParams(location.search);
    var utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'];
    var first = null;
    try {
      first = JSON.parse(localStorage.getItem('bf_first_touch') || 'null');
      if (!first) {
        first = { landing: location.href, referrer: d.referrer || '(direct)', at: new Date().toISOString() };
        utmKeys.forEach(function (k) { if (params.get(k)) first[k] = params.get(k); });
        localStorage.setItem('bf_first_touch', JSON.stringify(first));
      }
    } catch (e) { first = {}; }

    /* Forms */
    $$('form.qform').forEach(function (f) {
      function setv(n, v) { var el = f.elements[n]; if (el && v != null) el.value = v; }
      setv('page_url', location.href); setv('landing_page', first && first.landing); setv('referrer', d.referrer || '(direct)');
      utmKeys.forEach(function (k) { setv(k, params.get(k) || (first && first[k]) || ''); });
      setv('first_touch', JSON.stringify(first || {}));

      /* Prefill from URL */
      ['project_type', 'stage', 'role'].forEach(function (k) {
        var v = params.get(k), el = f.elements[k];
        if (!v || !el) return;
        if (el.tagName === 'SELECT') { Array.prototype.forEach.call(el.options, function (o) { if (o.text === v || o.value === v) el.value = o.value; }); }
        else el.value = v;
      });
      var scopes = params.getAll('scope').concat(params.get('product') ? [params.get('product')] : []);
      if (scopes.length) $$('input[name="scope"]', f).forEach(function (c) { if (scopes.indexOf(c.value) > -1) c.checked = true; });
      if (params.get('notes') && f.elements.message) f.elements.message.value = params.get('notes');

      /* File label */
      $$('.file', f).forEach(function (lab) {
        var inp = $('input', lab), txt = $('[data-file-label]', lab), base = txt.innerHTML;
        inp.addEventListener('change', function () {
          var n = inp.files.length;
          txt.textContent = n ? (n === 1 ? inp.files[0].name : n + ' files attached') : '';
          if (!n) txt.innerHTML = base;
        });
        ['dragenter', 'dragover'].forEach(function (ev) { lab.addEventListener(ev, function () { lab.classList.add('is-drag'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { lab.addEventListener(ev, function () { lab.classList.remove('is-drag'); }); });
      });

      function validate(scope) {
        var ok = true, firstBad = null;
        $$('[required]', scope).forEach(function (el) {
          var wrap = el.closest('.f'), bad = !el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
          if (!wrap) return;
          wrap.classList.toggle('is-err', bad);
          var msg = $('.err', wrap);
          if (bad && !msg) { msg = d.createElement('span'); msg.className = 'err'; wrap.appendChild(msg); }
          if (msg) msg.textContent = bad ? (el.type === 'email' && el.value ? 'Enter a valid email address' : 'This field is required') : '';
          if (bad) { ok = false; firstBad = firstBad || el; }
        });
        if (firstBad) firstBad.focus();
        return ok;
      }

      /* Steps */
      var steps = $$('.qstep', f), prog = $$('.qform__prog li', f), cur = 0;
      function go(i) {
        cur = i;
        steps.forEach(function (s, j) { s.classList.toggle('is-on', j === i); });
        prog.forEach(function (p, j) { p.classList.toggle('is-on', j <= i); });
        var top = f.getBoundingClientRect().top;
        if (top < hdrH()) scrollToEl(f);
        var fi = $('input:not([type=hidden]):not([type=checkbox]),select,textarea', steps[i]);
        if (fi && w.innerWidth > 640) fi.focus({ preventScroll: true });
        track('quote_step', { step: i + 1, form: f.elements.form_name.value });
        if (hasG) ScrollTrigger.refresh();
      }
      $$('[data-next]', f).forEach(function (b) { b.addEventListener('click', function () { if (validate(steps[cur])) go(cur + 1); }); });
      $$('[data-prev]', f).forEach(function (b) { b.addEventListener('click', function () { go(cur - 1); }); });

      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!validate(steps.length ? steps[cur] : f)) return;
        var data = {};
        Array.prototype.forEach.call(f.elements, function (el) {
          if (!el.name || el.type === 'file') return;
          if (el.type === 'checkbox') { if (el.checked) data[el.name] = (data[el.name] ? data[el.name] + ', ' : '') + el.value; return; }
          if (el.value) data[el.name] = el.value;
        });
        var fl = $$('input[type=file]', f).reduce(function (n, i) { return n + i.files.length; }, 0);
        if (fl) data.files_attached = fl;
        track('quote_submit', { form: data.form_name, project_type: data.project_type || '', scope: data.scope || '' });
        var ok = f.nextElementSibling;
        var cap = $('[data-captured]', ok);
        if (cap) cap.textContent = JSON.stringify(data, null, 2);
        f.style.display = 'none';
        ok.classList.add('is-on');
        if (hasG) ScrollTrigger.refresh();
      });
    });

    /* Consultation slots */
    $$('[data-slots]').forEach(function (box) {
      var days = 0, dt = new Date(), out = [], times = ['9:00 AM', '1:30 PM'];
      while (days < 3) {
        dt.setDate(dt.getDate() + 1);
        if (dt.getDay() === 0 || dt.getDay() === 6) continue;
        days++;
        var lbl = dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        times.forEach(function (t) { out.push('<button type="button" data-slot="' + lbl + ' ' + t + '"><b>' + lbl + '</b>' + t + ' ET</button>'); });
      }
      box.innerHTML = out.join('');
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        $$('button', box).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        var msg = d.querySelector('form.qform textarea[name="message"]');
        if (msg) msg.value = 'Pre-construction call requested: ' + b.dataset.slot + (msg.value ? '\n' + msg.value : '');
        track('consult_slot', { slot: b.dataset.slot });
        scrollToEl($('#quote'));
      });
    });

    /* Footer: back to top and wordmark */
    $$('[data-totop]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); if (lenis) lenis.scrollTo(0, { duration: 1.4 }); else w.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); });
    var giant = $('[data-giant]');
    if (giant && hasG && !reduce) {
      var letters = $$('span', giant);
      gsap.set(letters, { yPercent: 100, opacity: 0 });
      ScrollTrigger.create({ trigger: giant, start: 'top bottom', once: true, onEnter: function () { gsap.to(letters, { yPercent: 0, opacity: 1, duration: 1.4, ease: 'expo.out', stagger: 0.04 }); } });
    }

    /* Final CTA photo drift */
    if (hasG && !reduce) {
      $$('[data-fcta]').forEach(function (sec) {
        gsap.fromTo($('[data-fcta-img]', sec), { yPercent: -6, scale: 1.08 }, { yPercent: 6, scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }

    /* How we work: stages light up in order as the section scrolls */
    $$('[data-steps]').forEach(function (list) {
      var steps = $$('.step', list);
      if (!hasG || reduce) { steps.forEach(function (st) { st.classList.add('is-on'); }); return; }
      steps.forEach(function (st) { st.style.setProperty('--fill', 0); });
      ScrollTrigger.create({
        trigger: list, start: 'top 75%', end: 'bottom 55%', scrub: true,
        onUpdate: function (self) {
          var p = self.progress * steps.length;
          steps.forEach(function (st, i) {
            var f = Math.max(0, Math.min(1, p - i));
            st.style.setProperty('--fill', f.toFixed(3));
            st.classList.toggle('is-on', f > 0.02);
          });
        }
      });
    });

    /* Click tracking */
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-track]');
      if (t) track('cta_click', { id: t.dataset.track, text: t.textContent.trim().slice(0, 60) });
    });

    if (hasG) w.addEventListener('load', function () { ScrollTrigger.refresh(); });
  });
  // Closing CTA video: play only while visible, never with reduced motion
  (function () {
    var v = d.querySelector('[data-fcta-vid]'); if (!v) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { rootMargin: '200px 0px' }).observe(v);
  })();
  // Services panels: expand the hovered or focused panel
  (function () {
    var ps = d.querySelectorAll('[data-svx-p]'); if (!ps.length) return;
    function on(p) { Array.prototype.forEach.call(ps, function (x) { x.classList.toggle('is-on', x === p); }); }
    Array.prototype.forEach.call(ps, function (p) { p.addEventListener('mouseenter', function () { on(p); }); p.addEventListener('focusin', function () { on(p); }); });
  })();
  // Mega menu: feature card follows the hovered solution
  (function () {
    var card = d.querySelector('[data-feat-card]'), src = d.getElementById('mega-feat'); if (!card || !src) return;
    var data; try { data = JSON.parse(src.textContent); } catch (e) { return; }
    var imgs = card.querySelectorAll('[data-feat-img]'), k = card.querySelector('[data-feat-k]'), t = card.querySelector('[data-feat-t]'), l = card.querySelector('[data-feat-l]'), cur = 'default';
    function show(key) {
      if (key === cur || !data[key]) return; cur = key; var x = data[key];
      Array.prototype.forEach.call(imgs, function (im) { im.classList.toggle('is-on', im.getAttribute('data-feat-img') === key); });
      card.setAttribute('href', x.href); k.textContent = x.k; t.textContent = x.t; l.textContent = x.l;
    }
    d.querySelectorAll('.mega__a[data-feat]').forEach(function (a) {
      a.addEventListener('mouseenter', function () { show(a.getAttribute('data-feat')); });
      a.addEventListener('focus', function () { show(a.getAttribute('data-feat')); });
    });
    var mega = d.getElementById('mega'); if (mega) mega.addEventListener('mouseleave', function () { show('default'); });
  })();
  // Data centers: cycle the active stage while the section is in view
  (function () {
    var sec = d.querySelector('[data-dc]'); if (!sec) return;
    var sts = Array.prototype.slice.call(sec.querySelectorAll('[data-dc-st]')); if (!sts.length) return;
    var rm = w.matchMedia('(prefers-reduced-motion: reduce)').matches, gs = !!w.gsap;
    var at = 0, tm = null, live = false, held = false, DUR = 5;
    function paint(i) {
      at = i;
      sts.forEach(function (s, k) {
        s.classList.toggle('is-on', k === i); s.classList.toggle('is-done', k < i);
        var b = s.querySelector('.dc__bar i'); if (gs) gw.killTweensOf(b);
        if (k !== i) b.style.transform = k < i ? 'scaleX(1)' : 'scaleX(0)';
      });
      var row = sts[0].parentNode;
      if (row.scrollWidth > row.clientWidth + 4 && !held) row.scrollTo({ left: sts[i].offsetLeft - sts[0].offsetLeft, behavior: rm ? 'auto' : 'smooth' });
      var bar = sts[i].querySelector('.dc__bar i');
      if (gs && !rm && !held) gw.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: DUR, ease: 'none' }); else bar.style.transform = 'scaleX(1)';
    }
    var gw = w.gsap;
    function loop() { clearTimeout(tm); if (!live || held || rm) return; tm = setTimeout(function () { paint((at + 1) % sts.length); loop(); }, DUR * 1000); }
    sts.forEach(function (s, k) {
      s.addEventListener('mouseenter', function () { held = true; clearTimeout(tm); paint(k); });
      s.addEventListener('focus', function () { held = true; clearTimeout(tm); paint(k); });
      s.addEventListener('click', function () { held = true; clearTimeout(tm); paint(k); });
    });
    sec.querySelector('.dc__stages').addEventListener('mouseleave', function () { held = false; paint(at); loop(); });
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { sec.classList.add('is-in'); if (!live) { live = true; paint(at); loop(); } }
        else { live = false; clearTimeout(tm); }
      });
    }, { threshold: 0.35 }).observe(sec);
  })();
})();
