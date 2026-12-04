/* eslint-disable -- vendored Claude Design runtime; preserved verbatim. */
/* fusion-landing.js — behaviour for the "Landing Fusion Video v2" marketing page
   (app/page.tsx). Consolidated from the design's inline <script> blocks (Claude
   Design handoff). The dev-only "Tweaks" panel and its edit-mode host protocol
   are intentionally omitted for production. Every block self-guards, so blocks
   whose DOM isn't present simply no-op. Generated, do not edit by hand. */
(function(){var r=document.documentElement;r.classList.add('js');r.setAttribute('data-accent','horizonte');r.setAttribute('data-atmo','cine');r.setAttribute('data-serif','gambetta');})();

(function () {
  "use strict";

  /* fail-safe reveal: rAF-based reveal is throttled in background tabs */
  (function () {
    setTimeout(function () {
      var h = document.querySelector('.hero--cine-video');
      if (!h) return;
      h.querySelectorAll('.hero-anim').forEach(function (el) { el.classList.add('hero-in'); });
    }, 340);
  })();

  /* problema-card scroll-in */
  (function () {
    var els = document.querySelectorAll('.problema-card');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(function (c) { c.classList.add('in-view'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in-view');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.2 });
    els.forEach(function (c) { io.observe(c); });
  })();

  /* "Lo que medimos" — acordeón horizontal interactivo */
  (function () {
    var acc = document.getElementById('medimosAccordion');
    if (!acc) return;
    var panels = Array.prototype.slice.call(acc.querySelectorAll('.med-panel'));
    var touch = window.matchMedia && window.matchMedia('(hover: none)').matches;
    function open(p, allowClose) {
      var already = p.classList.contains('is-open');
      panels.forEach(function (x) {
        var on = x === p && !(allowClose && already);
        x.classList.toggle('is-open', on);
        x.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    }
    panels.forEach(function (p) {
      p.addEventListener('click', function () { open(p, touch); });
      if (!touch) p.addEventListener('mouseenter', function () { open(p); });
      p.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(p, touch); }
      });
    });
  })();

  /* "El proceso" — stepper interactivo con auto-avance */
  (function () {
    var stepper = document.getElementById('procesoStepper');
    if (!stepper) return;
    var nodes = Array.prototype.slice.call(stepper.querySelectorAll('.proceso-node'));
    var panels = Array.prototype.slice.call(stepper.querySelectorAll('.proceso-panel'));
    var fill = document.getElementById('procesoFill');
    var n = nodes.length;
    var cur = 0;
    var timer = null;
    var AUTO = 5200;
    var started = false;

    function show(i) {
      cur = i;
      nodes.forEach(function (nd, k) {
        nd.classList.toggle('is-active', k === i);
        nd.classList.toggle('is-done', k < i);
        nd.setAttribute('aria-selected', k === i ? 'true' : 'false');
      });
      panels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
      var pct = n > 1 ? (i / (n - 1)) * 100 : 0;
      if (fill) fill.style.right = (100 - pct) + '%';
    }
    function next() { show((cur + 1) % n); }
    function motionOK() { return document.documentElement.getAttribute('data-motion') !== 'sereno'; }
    function play() { stop(); if (!motionOK()) return; timer = setInterval(next, AUTO); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    window.addEventListener('landingtweak', function () {
      if (started) { motionOK() ? play() : stop(); }
    });

    nodes.forEach(function (nd, i) {
      nd.addEventListener('click', function () { show(i); play(); });
    });
    stepper.addEventListener('mouseenter', stop);
    stepper.addEventListener('mouseleave', function () { if (started) play(); });

    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !started) { started = true; play(); }
        });
      }, { threshold: 0.3 });
      io2.observe(stepper);
    } else { started = true; play(); }

    show(0);
  })();

  /* Proceso — lazy-play video bg solo al entrar en viewport */
  (function () {
    var sec = document.querySelector('.proceso--cine');
    if (!sec) return;
    var v = sec.querySelector('.proceso-video');
    if (!v) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var small = window.matchMedia && window.matchMedia('(max-width: 760px)').matches;
    if (reduce || small) return;
    function live() { if (v.readyState >= 2) v.classList.add('is-playing'); }
    v.addEventListener('loadeddata', live);
    v.addEventListener('playing', live);
    v.addEventListener('error', function () { v.style.display = 'none'; }, true);
    var started = false;
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !started) {
            started = true;
            try { v.load(); } catch (x) {}
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          }
        });
      }, { threshold: 0.2 });
      io.observe(sec);
    } else {
      try { v.load(); v.play(); } catch (x) {}
    }
  })();

  /* Generic scroll-reveal: section heads + intermediate content
     that wasn't already animated, with per-group stagger. */
  (function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var groups = [
      ['.section-head', 'eyebrow'],
      ['.statement-inner > *', 'rise'],
      ['.testimonio', 'rise'],
      ['.plan', 'rise'],
      ['.cta-final-inner > *', 'rise'],
      ['.medimos-accordion', 'rise'],
      ['.proceso-rail', 'rise'],
    ];
    var items = [];
    groups.forEach(function (g) {
      var nodes = Array.prototype.slice.call(document.querySelectorAll(g[0]));
      var perParent = {};
      nodes.forEach(function (el) {
        if (el.hasAttribute('data-reveal')) return;
        el.setAttribute('data-reveal', g[1]);
        var pid = (el.parentNode && el.parentNode.className) || 'x';
        perParent[pid] = (perParent[pid] || 0);
        el.style.setProperty('--reveal-delay', (perParent[pid] * 0.09).toFixed(2) + 's');
        perParent[pid]++;
        items.push(el);
      });
    });
    if (!items.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    var ioR = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in-view'); ioR.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { ioR.observe(el); });
  })();

  /* Mobile nav — hamburguesa + drawer */
  (function () {
    var burger = document.getElementById('navBurger');
    var menu = document.getElementById('mobileMenu');
    if (!burger || !menu) return;
    function setOpen(on) {
      burger.classList.toggle('is-open', on);
      menu.classList.toggle('is-open', on);
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
      menu.setAttribute('aria-hidden', on ? 'false' : 'true');
      document.body.style.overflow = on ? 'hidden' : '';
    }
    burger.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });
    var closeBtn = document.getElementById('mobileMenuClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
  })();

  /* Scroll progress bar + parallax layers */
  (function () {
    var bar = document.getElementById('scrollProgressBar');
    var parallax = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ticking = false;
    function update() {
      var h = document.documentElement;
      if (bar) {
        var max = h.scrollHeight - h.clientHeight;
        var pct = max > 0 ? (h.scrollTop || document.body.scrollTop) / max * 100 : 0;
        bar.style.width = pct.toFixed(2) + '%';
      }
      if (!reduce) {
        var vh = h.clientHeight;
        parallax.forEach(function (el) {
          var host = el.closest('section') || el.parentNode;
          var r = host.getBoundingClientRect();
          var prog = (r.top + r.height / 2 - vh / 2) / vh;
          var speed = parseFloat(el.getAttribute('data-parallax')) || 0.12;
          el.style.transform = 'translate3d(0,' + (prog * speed * -100).toFixed(1) + 'px,0)';
        });
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  })();

  /* Nav siempre visible; solo cambia de transparente a sólido al bajar */
  (function () {
    var nav = document.querySelector('.nav');
    if (!nav) return;
    var ntick = false;
    function solidAt() { return 40; }
    function navUpd() {
      var y = window.scrollY || 0;
      nav.classList.remove('nav--hidden');
      if (y < solidAt()) nav.classList.add('nav--top');
      else nav.classList.remove('nav--top');
      ntick = false;
    }
    nav.classList.add('nav--top');
    navUpd();
    window.addEventListener('scroll', function () {
      if (!ntick) { ntick = true; requestAnimationFrame(navUpd); }
    }, { passive: true });
  })();

  /* Animated section dividers on dark↔light boundaries */
  (function () {
    var secs = Array.prototype.slice.call(document.querySelectorAll('.statement, .cta-final'));
    if (!secs.length) return;
    if (!('IntersectionObserver' in window)) {
      secs.forEach(function (s) { s.classList.add('divider-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('divider-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -20% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  })();

  /* Hero video: mobile-safe autoplay. iOS/Android (incl. Chrome-on-iPhone =
     WebKit) autoplay a muted + playsinline video with no audio track, but gate
     it on the muted flag being a JS PROPERTY and, in practice, on an explicit
     play() call. IMPORTANT: we do NOT call v.load() — on iOS load() aborts the
     pending autoplay. The <source> is already in the markup, so we just set the
     flags and call play(), retrying on the readiness events and on ANY user tap
     (covers iOS Low Power Mode / Android Data Saver). If playback stays blocked,
     the poster frame remains as the background. */
  (function () {
    var v = document.querySelector('.hero-video');
    var hero = document.querySelector('.hero');
    if (!v) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { v.removeAttribute('autoplay'); v.pause && v.pause(); return; }

    // iOS gates muted-autoplay on the muted PROPERTY (not just the attribute)
    // and on inline playback — set both defensively before attempting play().
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute('muted', '');
    v.playsInline = true;
    v.setAttribute('playsinline', '');

    function live() {
      if (!v.classList.contains('is-playing')) {
        v.classList.add('is-playing');
        hero && hero.classList.add('hero--video-live');
      }
    }
    function attempt() {
      if (!v.paused) return;
      var p = v.play();
      if (p && p.then) { p.then(live).catch(function () {}); }
    }

    v.addEventListener('playing', live);
    v.addEventListener('loadeddata', attempt);
    v.addEventListener('canplay', attempt);

    // Loop only the first part of the film — reset before the closing DNA scene.
    var HERO_VIDEO_CUT = 11.2; // seconds
    v.addEventListener('timeupdate', function () {
      if (isFinite(v.duration) && v.duration > HERO_VIDEO_CUT && v.currentTime >= HERO_VIDEO_CUT) {
        try { v.currentTime = 0; } catch (e) {}
      }
    });
    // Hide only on a GENUINE media error (reveals the poster behind the video).
    v.addEventListener('error', function () { if (v.error) v.style.display = 'none'; }, true);

    // Kick it off immediately — NO load() (that would abort iOS autoplay).
    attempt();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) attempt(); });

    // If the browser blocked autoplay, start on ANY tap/click. Keep listening
    // (not once) so a mis-timed first tap still recovers; drop once it plays.
    function onGesture() { attempt(); }
    ['touchend', 'click'].forEach(function (ev) {
      document.addEventListener(ev, onGesture, { passive: true });
    });
    v.addEventListener('playing', function () {
      ['touchend', 'click'].forEach(function (ev) { document.removeEventListener(ev, onGesture); });
    });
  })();

  /* FUSION motion layer: hero reveal (+ optional biochip stagger) */
  (function () {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var anims = hero.querySelectorAll('.hero-anim');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        anims.forEach(function (el) { el.classList.add('hero-in'); });
        var fig = hero.querySelector('.hero-figure');
        if (fig) {
          var chips = fig.querySelectorAll('.biochip');
          chips.forEach(function (c, i) { c.style.transitionDelay = (0.55 + i * 0.13).toFixed(2) + 's'; });
          fig.classList.add('chips-in');
        }
      });
    });
  })();

  /* FUSION motion layer: magnetic buttons (desktop, fine pointer) */
  (function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !matchMedia('(pointer:fine)').matches) return;
    var btns = document.querySelectorAll('.cta-primary, .nav-cta, .cta-final-btn, .plan-cta');
    btns.forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.06).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.10).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  })();

  /* FUSION: contadores animados al entrar en viewport */
  (function () {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length || !('IntersectionObserver' in window)) {
      nums.forEach(function (n) { n.textContent = n.getAttribute('data-count'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; io.unobserve(el);
        var target = parseFloat(el.getAttribute('data-count'));
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        var t0 = null, dur = 1500;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * eased).toFixed(dec);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = target.toFixed(dec);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io.observe(n); });
  })();

  /* "Qué medimos" — flip cards. Desktop (fine pointer) flips on :hover via CSS;
     touch devices toggle .is-flipped on tap; keyboard toggles on Enter/Space
     and un-flips on Escape. */
  (function () {
    var cards = document.querySelectorAll('.bento .b.m.flip');
    if (!cards.length) return;
    var canHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    cards.forEach(function (card) {
      card.addEventListener('click', function () { card.classList.toggle('is-flipped'); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          card.classList.toggle('is-flipped');
        } else if (e.key === 'Escape') {
          card.classList.remove('is-flipped');
        }
      });
    });
  })();

  /* v2 — palabra rotatoria del hero (fade + slide up) */
  (function () {
    var el = document.getElementById('rotWord');
    if (!el) return;
    var FINAL = 'cada sistema de tu cuerpo.';
    var WORDS = [
      'tu metabolismo',
      'tu sistema cardiovascular',
      'tu composición corporal',
      'tu capacidad aeróbica',
      'tu rendimiento cognitivo',
      'tu sueño y tu recuperación',
      'tu perfil hormonal',
      'tu estado inflamatorio',
      'tu respuesta al estrés',
      'tu edad biológica'
    ];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = FINAL;
      return;
    }
    var FADE = 360, HOLD = 1040, HOLD_FINAL = 3500;
    var i = 0;
    function swap(txt, hold) {
      el.classList.add('is-out');
      setTimeout(function () {
        el.textContent = txt;
        el.classList.remove('is-out');
        el.classList.add('is-in');
        void el.offsetWidth;
        el.classList.remove('is-in');
        setTimeout(next, hold + FADE);
      }, FADE);
    }
    function next() {
      i++;
      if (i < WORDS.length) swap(WORDS[i], HOLD);
      else if (i === WORDS.length) swap(FINAL, HOLD_FINAL);
      else { i = 0; swap(WORDS[0], HOLD); }
    }
    setTimeout(next, 1400);
  })();
})();


/* Infinia hero explainer — click-to-play for the "Lo que hace Infinia" video.
   Kept separate from the generated fusion-landing.js so a Design re-import
   never clobbers it. Enhances the existing .statement-video placeholder. */
(function () {
  function init() {
    var box = document.querySelector('.statement-video.problema-video');
    if (!box) return;
    var video = box.querySelector('.problema-video-el');
    if (!video) return;

    var started = false;
    function play() {
      if (started) return;
      started = true;
      box.classList.add('is-playing');
      box.setAttribute('aria-label', 'Reproduciendo video');
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }

    box.addEventListener('click', function () {
      // Once playing, let the native <video> controls handle clicks (pause/seek).
      if (!started) play();
    });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        play();
      }
    });

    // Return to the poster when the film ends.
    video.addEventListener('ended', function () {
      box.classList.remove('is-playing');
      box.setAttribute('aria-label', 'Reproducir video');
      started = false;
      try { video.currentTime = 0; } catch { /* no-op */ }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();



/* Pre-launch form: posts to the endpoint and only confirms when the server stored the data */
(function () {
  var form = document.getElementById('prelaunchForm');
  var status = document.getElementById('prelaunchStatus');
  var after = document.getElementById('prelaunchAfter');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = (form.elements.firstName && form.elements.firstName.value || '').trim();
    var last = (form.elements.lastName && form.elements.lastName.value || '').trim();
    var email = (form.elements.email && form.elements.email.value || '').trim();
    var consent = form.elements.consent && form.elements.consent.checked;

    if (!first || !last) {
      if (status) status.textContent = 'Completá tu nombre y apellido para continuar.';
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      if (status) status.textContent = 'Ingresá un email válido para recibir la confirmación.';
      return;
    }
    if (!consent) {
      if (status) status.textContent = 'Marcá la casilla para aceptar recibir novedades del pre-lanzamiento.';
      return;
    }
    var q = new URLSearchParams(location.search);
    var btn = form.querySelector('[type="submit"]');
    if (btn) btn.disabled = true;
    if (status) status.textContent = '';
    fetch(form.getAttribute('data-endpoint'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: first, lastName: last, email: email, consent: true,
        phone: (form.elements.phone && form.elements.phone.value || '').trim() || null,
        company: form.elements.company ? form.elements.company.value : '',
        source: q.get('utm_source'), medium: q.get('utm_medium'), campaign: q.get('utm_campaign'),
        content: q.get('utm_content'), term: q.get('utm_term'), referrer: document.referrer.slice(0, 500) || null
      })
    }).then(function (res) {
      if (!res.ok) throw new Error();
      form.hidden = true;
      if (after) {
        after.hidden = false;
        after.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }).catch(function () {
      if (status) status.textContent = 'No pudimos anotarte. Probá de nuevo en un momento.';
    }).then(function () { if (btn) btn.disabled = false; });
  });
})();


/* 3D Perspective Tilt + Specular Spotlight on .spot-card (speaker-card style) */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (reduce || !fine) return;
  document.querySelectorAll('.spot-card').forEach(function (card) {
    var tilt = 5.2;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width;
      var y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      var rx = (0.5 - y) * tilt;
      var ry = (x - 0.5) * tilt;
      card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
    });
    card.addEventListener('pointerleave', function () {
      card.style.transform = '';
    });
  });
})();


/* Interactive testimonials: role filter + click-to-expand longitudinal snapshot */
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.testimonio.spot-card'));
  var pills = Array.prototype.slice.call(document.querySelectorAll('[data-testi-filter]'));
  if (!cards.length) return;

  function toggleCard(card) {
    var on = !card.classList.contains('is-expanded');
    card.classList.toggle('is-expanded', on);
    var btn = card.querySelector('.testi-toggle');
    var delta = card.querySelector('.testi-delta');
    if (btn) {
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
      var base = card.getAttribute('data-role') === 'medico' ? 'impacto' : 'evolución';
      btn.textContent = on ? 'Ocultar −' : ('Ver ' + base + ' +');
    }
    if (delta) delta.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  cards.forEach(function (card) {
    card.addEventListener('click', function () { toggleCard(card); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleCard(card);
      }
    });
  });

  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      var f = pill.getAttribute('data-testi-filter');
      pills.forEach(function (p) {
        var active = p === pill;
        p.classList.toggle('is-active', active);
        p.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      cards.forEach(function (c) {
        var match = (f === 'all') || (c.getAttribute('data-role') === f);
        c.classList.toggle('is-dimmed', !match);
        if (match && f !== 'all' && !c.classList.contains('is-expanded')) {
          toggleCard(c);
        }
      });
    });
  });
})();
