(() => {
  /**
   * Infinia Longevity · Unified Behavioral Analytics Tracker (Zero PII / Zero Clinical Data)
   * Compatible with:
   *  - Ryan's funnel endpoint: POST /api/summit/events
   *  - Google Tag Manager / GA4: window.dataLayer
   *  - Meta Pixel / CAPI: window.fbq (with eventID dedupe, no clinical fields)
   *  - Built-in Live Event Inspector drawer (bottom-right pill) for QA & previewing behavior
   */
  const VARIANT = document.documentElement.getAttribute("data-lp-variant") || "lp_unknown";
  const EVENTS_ENDPOINT = document.documentElement.getAttribute("data-events-endpoint") || "[PLACEHOLDER_POST_API_SUMMIT_EVENTS]";
  const UTM_KEY = "infinia_launch_utm_v1";
  const VISITOR_KEY = "infinia_visitor_id_v1";
  const LOG_KEY = "infinia_debug_events_v1";

  function getVisitorId() {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) || `v-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  }

  function getDeviceContext() {
    const ua = navigator.userAgent || "";
    const isInstagram = /Instagram/i.test(ua);
    const isFacebook = /FBAN|FBAV/i.test(ua);
    const isMobile = window.innerWidth <= 768 || /Mobi|Android|iPhone/i.test(ua);
    return {
      device: isMobile ? "mobile" : "desktop",
      inAppBrowser: isInstagram ? "instagram" : isFacebook ? "facebook" : "standard",
      viewport: `${window.innerWidth}x${window.innerHeight}`,
    };
  }

  function getAttribution() {
    const params = new URLSearchParams(window.location.search);
    const incoming = {
      source: params.get("utm_source"),
      medium: params.get("utm_medium"),
      campaign: params.get("utm_campaign"),
      content: params.get("utm_content"),
      term: params.get("utm_term"),
    };
    if (Object.values(incoming).some(Boolean)) {
      const saved = { ...incoming, referrer: document.referrer || null, capturedAt: new Date().toISOString() };
      localStorage.setItem(UTM_KEY, JSON.stringify(saved));
      return saved;
    }
    try {
      const existing = localStorage.getItem(UTM_KEY);
      if (existing) return JSON.parse(existing);
    } catch (_) {}
    return {
      source: "direct",
      medium: null,
      campaign: "lanzamiento_20261217",
      content: null,
      term: null,
      referrer: document.referrer || null,
    };
  }

  const visitorId = getVisitorId();
  const attribution = getAttribution();
  const deviceCtx = getDeviceContext();
  const sessionEvents = [];
  let drawerOpen = false;
  let pillBtn = null;
  let drawerEl = null;

  function track(eventName, props = {}) {
    const eventId = `ev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const payload = {
      eventId,
      eventName,
      timestamp: new Date().toISOString(),
      lpVariant: VARIANT,
      pagePath: window.location.pathname,
      visitorId,
      ...deviceCtx,
      source: attribution.source,
      medium: attribution.medium,
      campaign: attribution.campaign,
      content: attribution.content,
      term: attribution.term,
      referrer: attribution.referrer,
      ...props,
    };

    sessionEvents.unshift(payload);
    try {
      sessionStorage.setItem(LOG_KEY, JSON.stringify(sessionEvents.slice(0, 60)));
    } catch (_) {}

    // 1. Push to GA4 / GTM dataLayer
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: `infinia_${eventName}`, ...payload });

    // 2. Meta Pixel safe standard events (zero clinical info)
    if (typeof window.fbq === "function") {
      if (eventName === "page_view") window.fbq("track", "PageView", {}, { eventID: eventId });
      if (eventName === "scroll_depth" && props.percent === 50) window.fbq("track", "ViewContent", { content_name: VARIANT }, { eventID: eventId });
      if (eventName === "registration_completed") window.fbq("track", "CompleteRegistration", { content_name: VARIANT }, { eventID: eventId });
    }

    // 3. Beacon to Infinia events endpoint when wired
    if (EVENTS_ENDPOINT && !EVENTS_ENDPOINT.includes("PLACEHOLDER")) {
      try {
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        if (navigator.sendBeacon) navigator.sendBeacon(EVENTS_ENDPOINT, blob);
        else fetch(EVENTS_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true });
      } catch (_) {}
    }

    renderDebugDrawer();
    return payload;
  }

  // Expose globally for LP scripts & VSL controls
  window.InfiniaAnalytics = { track, getAttribution: () => attribution, getVisitorId: () => visitorId, getEvents: () => sessionEvents };

  // 1. Page View
  track("page_view");

  // 2. Scroll Depth Milestones (25 / 50 / 75 / 90%)
  const scrollMarks = new Set();
  function onScroll() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.round((window.scrollY / maxScroll) * 100));
    [25, 50, 75, 90].forEach((m) => {
      if (pct >= m && !scrollMarks.has(m)) {
        scrollMarks.add(m);
        track("scroll_depth", { percent: m });
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  // 3. Section Visibility Tracking (IntersectionObserver)
  const seenSections = new Set();
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const name = entry.target.getAttribute("data-track-section") || entry.target.id;
            if (name && !seenSections.has(name)) {
              seenSections.add(name);
              track("section_view", { section: name });
            }
          }
        });
      },
      { threshold: 0.3 }
    );
    document.querySelectorAll("[data-track-section], section[id], aside[id]").forEach((el) => io.observe(el));
  }

  // 4. Engaged Time Milestones (15s / 45s / 90s while tab active)
  let activeSec = 0;
  const timeMarks = new Set();
  setInterval(() => {
    if (document.visibilityState === "visible") {
      activeSec += 1;
      [15, 45, 90].forEach((t) => {
        if (activeSec >= t && !timeMarks.has(t)) {
          timeMarks.add(t);
          track("engaged_time", { seconds: t });
        }
      });
    }
  }, 1000);

  // 5. CTA Clicks
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a.btn, button[data-track-cta], a[data-track-cta]");
    if (!el) return;
    const label = el.getAttribute("data-track-cta") || (el.textContent || "").trim().slice(0, 48);
    track("cta_clicked", { element: label });
  });

  // 6. Form Micro-Funnel Tracking (zero PII values ever logged!)
  let formStarted = false;
  const completedFields = new Set();
  document.querySelectorAll("form").forEach((f) => {
    f.addEventListener("focusin", (e) => {
      if (!formStarted && e.target.name && e.target.name !== "company") {
        formStarted = true;
        track("form_start", { firstField: e.target.name });
      }
    });
    f.addEventListener("focusout", (e) => {
      const name = e.target.name;
      if (!name || name === "company") return;
      const filled = e.target.type === "checkbox" ? e.target.checked : Boolean(String(e.target.value || "").trim());
      if (filled && !completedFields.has(name)) {
        completedFields.add(name);
        track("field_completed", { field: name });
      }
    });
  });

  // 7. Collapsible Live Event Inspector (hidden in headless screenshot mode via ?capture=1)
  const isCaptureMode = new URLSearchParams(window.location.search).get("capture") === "1";

  function initDebugUI() {
    if (isCaptureMode || new URLSearchParams(window.location.search).get("debug") !== "1") return; // panel interno: solo con ?debug=1
    const style = document.createElement("style");
    style.textContent = `
      .inf-trk-pill{position:fixed;right:16px;bottom:16px;z-index:9999;background:#081d30;color:#f5f0ea;border:1px solid rgba(200,176,128,.55);border-radius:999px;padding:8px 14px;font:500 11.5px/1 "IBM Plex Mono",monospace;letter-spacing:.06em;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,.28);display:flex;align-items:center;gap:8px}
      .inf-trk-dot{width:8px;height:8px;border-radius:50%;background:#7e9a84}
      .inf-trk-drawer{position:fixed;right:16px;bottom:58px;z-index:9999;width:360px;max-width:calc(100vw - 32px);max-height:380px;background:#081d30;color:#f5f0ea;border:1px solid rgba(200,176,128,.45);border-radius:10px;box-shadow:0 18px 48px rgba(0,0,0,.4);font:400 11px/1.45 "IBM Plex Mono",monospace;display:none;flex-direction:column;overflow:hidden}
      .inf-trk-drawer.open{display:flex}
      .inf-trk-head{padding:10px 12px;border-bottom:1px solid rgba(200,176,128,.22);display:flex;justify-content:space-between;align-items:center;color:#c8b080}
      .inf-trk-list{padding:8px 10px;overflow-y:auto;display:grid;gap:6px}
      .inf-trk-item{background:rgba(255,255,255,.04);border-left:2px solid #c8b080;padding:6px 8px;border-radius:4px}
      .inf-trk-item b{color:#c8b080}
      .inf-trk-meta{color:#b9ad9c;font-size:10px;margin-top:2px;word-break:break-word}
    `;
    document.head.appendChild(style);

    pillBtn = document.createElement("button");
    pillBtn.type = "button";
    pillBtn.className = "inf-trk-pill";
    pillBtn.innerHTML = `<span class="inf-trk-dot"></span><span>TRACKING (${VARIANT}) · <strong id="inf-trk-cnt">0</strong></span>`;
    pillBtn.addEventListener("click", () => {
      drawerOpen = !drawerOpen;
      drawerEl.classList.toggle("open", drawerOpen);
    });

    drawerEl = document.createElement("div");
    drawerEl.className = "inf-trk-drawer";
    drawerEl.innerHTML = `<div class="inf-trk-head"><span>LIVE BEHAVIORAL EVENTS (0 PII)</span><span style="opacity:.7">${deviceCtx.device}</span></div><div class="inf-trk-list" id="inf-trk-list"></div>`;

    document.body.appendChild(drawerEl);
    document.body.appendChild(pillBtn);
    renderDebugDrawer();
  }

  function renderDebugDrawer() {
    if (!drawerEl) return;
    const cnt = document.getElementById("inf-trk-cnt");
    if (cnt) cnt.textContent = String(sessionEvents.length);
    const list = document.getElementById("inf-trk-list");
    if (!list) return;
    list.innerHTML = sessionEvents
      .slice(0, 20)
      .map((ev) => {
        const extra = Object.entries(ev)
          .filter(([k]) => !["eventId", "eventName", "timestamp", "lpVariant", "pagePath", "visitorId", "device", "inAppBrowser", "viewport", "referrer", "source", "medium", "campaign", "content", "term"].includes(k))
          .map(([k, v]) => `${k}=${v}`)
          .join(" · ");
        return `<div class="inf-trk-item"><div><b>${ev.eventName}</b> <span style="opacity:.6">${ev.timestamp.slice(11, 19)}</span></div><div class="inf-trk-meta">${extra || `src=${ev.source} · cmp=${ev.campaign}`}</div></div>`;
      })
      .join("");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initDebugUI);
  else initDebugUI();
})();
