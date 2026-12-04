(() => {
  const isCapture = new URLSearchParams(window.location.search).get("capture") === "1";
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isCapture) document.documentElement.classList.add("is-capture");

  // 1. Top Luminous Scroll Progress Rail
  const rail = document.createElement("div");
  rail.className = "inf-scroll-rail";
  rail.innerHTML = '<div class="inf-scroll-fill" id="inf-scroll-fill"></div>';
  document.body.prepend(rail);
  const fill = document.getElementById("inf-scroll-fill");

  // 2. Scroll-Linked Parallax + Scrubbed Text + Scroll Rail (single 60fps loop)
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  const scrubEls = Array.from(document.querySelectorAll(".scrub-text"));

  function onScrollFrame() {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    if (fill) fill.style.transform = `scaleX(${ratio})`;

    if (!isCapture && !reduced) {
      const vh = window.innerHeight;
      parallaxEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const speed = Number(el.getAttribute("data-parallax")) || 0.14;
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
        const shift = Math.max(-36, Math.min(36, centerOffset * 120 * speed));
        el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.06)`;
      });

      scrubEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.48)));
        el.style.backgroundPosition = `${((1 - progress) * 100).toFixed(1)}% 0`;
      });
    }
  }

  let ticking = false;
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        onScrollFrame();
        ticking = false;
      });
    }
  }, { passive: true });
  onScrollFrame();

  // 3. Scroll-Triggered Reveal Animations
  const reveals = document.querySelectorAll(".reveal");
  if (isCapture || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => io.observe(el));
  }

  // 4. Animated Number Roll-Ups
  function animateCount(el) {
    const target = Number(el.getAttribute("data-count-to"));
    const prefix = el.getAttribute("data-prefix") || "";
    const suffix = el.getAttribute("data-suffix") || "";
    if (isCapture) {
      el.textContent = `${prefix}${target.toLocaleString("es-AR")}${suffix}`;
      return;
    }
    const dur = 1200;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${prefix}${Math.round(target * eased).toLocaleString("es-AR")}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  const counters = document.querySelectorAll("[data-count-to]");
  if (isCapture || !("IntersectionObserver" in window)) counters.forEach(animateCount);
  else {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    counters.forEach((el) => cio.observe(el));
  }

  // 5. Tactile 3D Perspective Tilt + Specular Spotlight on .spot-card
  if (!isCapture && !reduced) {
    document.querySelectorAll(".spot-card").forEach((card) => {
      const tiltStrength = card.hasAttribute("data-no-tilt") ? 0 : 4.2;
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        if (tiltStrength > 0) {
          const rx = (0.5 - y) * tiltStrength;
          const ry = (x - 0.5) * tiltStrength;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
        }
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });

    // Subtle magnetic pull on primary buttons
    document.querySelectorAll(".btn--gold, .btn-alive").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.14;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // 6. Living Biomarker Constellation Canvas ([data-constellation])
  function mountConstellation(container) {
    const canvas = document.createElement("canvas");
    canvas.className = "living-canvas";
    container.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const mouse = { x: -999, y: -999 };
    let w = 0, h = 0;

    function resize() {
      const r = container.getBoundingClientRect();
      w = Math.max(300, r.width);
      h = Math.max(200, r.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    container.addEventListener("pointermove", (e) => {
      const r = container.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    container.addEventListener("pointerleave", () => { mouse.x = -999; mouse.y = -999; });

    const count = Math.min(46, Math.max(22, Math.floor((w * h) / 26000)));
    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: 1.5 + (i % 3) * 0.8,
      sage: i % 3 === 0,
    }));

    function drawFrame() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;

        const mdx = mouse.x - n.x;
        const mdy = mouse.y - n.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < 150 && mdist > 1) {
          n.x += (mdx / mdist) * 0.35;
          n.y += (mdy / mdist) * 0.35;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < 135) {
            const alpha = (1 - d / 135) * 0.22;
            ctx.strokeStyle = n.sage ? `rgba(226, 190, 124,${alpha})` : `rgba(226, 190, 124,${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.sage ? "rgba(226, 190, 124,0.68)" : "rgba(226, 190, 124,0.72)";
        ctx.shadowColor = n.sage ? "rgba(226, 190, 124,0.8)" : "rgba(226, 190, 124,0.8)";
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (!isCapture && !reduced) requestAnimationFrame(drawFrame);
    }
    drawFrame();
  }
  document.querySelectorAll("[data-constellation]").forEach(mountConstellation);

  // 7. Real-Time 60fps Streaming Biosignal Waveform ([data-live-wave])
  function mountLiveWave(canvas) {
    const ctx = canvas.getContext("2d");
    let mode = canvas.getAttribute("data-wave-mode") || "calm";
    let phase = 0;

    function getDims() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(240, r.width);
      const h = Math.max(64, r.height);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    }

    canvas._setMode = (m) => { mode = m; };

    function render() {
      const { w, h } = getDims();
      ctx.clearRect(0, 0, w, h);

      // Reference optimal band
      const bandTop = h * 0.34;
      const bandBot = h * 0.72;
      ctx.fillStyle = "rgba(198, 151, 82,0.11)";
      ctx.fillRect(0, bandTop, w, bandBot - bandTop);
      ctx.strokeStyle = "rgba(226, 190, 124,0.28)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, bandTop); ctx.lineTo(w, bandTop);
      ctx.moveTo(0, bandBot); ctx.lineTo(w, bandBot);
      ctx.stroke();
      ctx.setLineDash([]);

      // Primary flowing waveform
      const isSpike = mode === "spike";
      const color = isSpike ? "#E2BE7C" : "#E2BE7C";
      const glow = isSpike ? "rgba(230,210,164,0.85)" : "rgba(226, 190, 124,0.85)";
      const pts = [];
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * (w - 18);
        let y;
        if (isSpike) {
          const spike = Math.exp(-Math.pow((u - 0.34) * 7.5, 2)) * (h * 0.44);
          const dip = Math.exp(-Math.pow((u - 0.64) * 6.5, 2)) * (h * 0.16);
          const ripple = Math.sin(u * 16 - phase * 1.6) * 3.5 + Math.cos(u * 7 - phase) * 2.5;
          y = h * 0.64 - spike + dip + ripple;
        } else {
          const wave = Math.sin(u * 8 - phase) * (h * 0.11) + Math.sin(u * 17 - phase * 1.8) * 3.2;
          y = h * 0.53 + wave;
        }
        pts.push([x, Math.max(10, Math.min(h - 10, y))]);
      }

      // Luminous area fill under wave
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, isSpike ? "rgba(226, 190, 124,0.30)" : "rgba(198, 151, 82,0.28)");
      grad.addColorStop(1, "rgba(28, 22, 18,0)");
      ctx.beginPath();
      ctx.moveTo(pts[0][0], h);
      pts.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(pts[pts.length - 1][0], h);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Glowing stroke
      ctx.beginPath();
      pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 12;
      ctx.stroke();

      // Live beacon at leading edge
      const [lx, ly] = pts[pts.length - 1];
      const pulseR = 4.2 + Math.sin(phase * 3) * 1.4;
      ctx.beginPath();
      ctx.arc(lx, ly, pulseR + 4, 0, Math.PI * 2);
      ctx.fillStyle = isSpike ? "rgba(230,210,164,0.22)" : "rgba(226, 190, 124,0.24)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = glow;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      phase += 0.028;
      if (!isCapture && !reduced) requestAnimationFrame(render);
    }
    render();
  }
  document.querySelectorAll("canvas[data-live-wave]").forEach(mountLiveWave);
})();
