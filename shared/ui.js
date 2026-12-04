(() => {
  const params = new URLSearchParams(window.location.search);
  if (params.get("review") === "1") document.documentElement.classList.add("is-review");
  const isCapture = params.get("capture") === "1";

  // 1. Playable Specialist Voice Snippets (single active audio player across cards)
  let currentAudio = null;
  let currentBtn = null;

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".voice-btn[data-audio]");
    if (!btn) return;
    const src = btn.getAttribute("data-audio");
    const speaker = btn.getAttribute("data-speaker") || "specialist";

    if (currentBtn === btn && currentAudio && !currentAudio.paused) {
      currentAudio.pause();
      btn.classList.remove("playing");
      btn.querySelector(".v-label").textContent = btn.getAttribute("data-label") || "Escuchar voz";
      return;
    }

    if (currentAudio) {
      currentAudio.pause();
      if (currentBtn) {
        currentBtn.classList.remove("playing");
        currentBtn.querySelector(".v-label").textContent = currentBtn.getAttribute("data-label") || "Escuchar voz";
      }
    }

    const audio = new Audio(src);
    currentAudio = audio;
    currentBtn = btn;
    btn.classList.add("playing");
    btn.querySelector(".v-label").textContent = "Reproduciendo...";
    audio.play().catch(() => {
      btn.classList.remove("playing");
      btn.querySelector(".v-label").textContent = "Audio no disponible";
    });
    if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("expert_audio_play", { speaker });

    audio.addEventListener("ended", () => {
      btn.classList.remove("playing");
      btn.querySelector(".v-label").textContent = btn.getAttribute("data-label") || "Escuchar voz";
    });
  });

  // 2. Unified 2-Step Smart Form with B2C Consumer vs B2B Partner Segmentation
  function buildIcsDownload() {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Infinia Longevity//Prelanzamiento 2026//ES",
      "BEGIN:VEVENT",
      "UID:infinia-summit-20261217@infinia-longevity.com",
      "DTSTAMP:20261203T000000Z",
      "DTSTART:20261217T220000Z",
      "DTEND:20261217T233000Z",
      "SUMMARY:Infinia Longevity · Summit de Prelanzamiento",
      "DESCRIPTION:Encuentro virtual gratuito de Infinia Longevity. El enlace de acceso llega por email el mismo dia.",
      "LOCATION:Online (acceso por email)",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "infinia-summit-17-diciembre.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.querySelectorAll("[data-smart-form]").forEach((wrapper) => {
    const segBtns = wrapper.querySelectorAll(".seg-btn");
    const roleWrap = wrapper.querySelector(".b2b-role-wrap");
    const roleSelect = wrapper.querySelector('select[name="partnerRole"]');
    const form = wrapper.querySelector("form");
    const step2 = wrapper.querySelector(".step2-card");
    const errEl = wrapper.querySelector(".form-err");
    let segment = "b2c_consumer";

    segBtns.forEach((b) => {
      b.addEventListener("click", () => {
        segBtns.forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        segment = b.getAttribute("data-seg") || "b2c_consumer";
        if (roleWrap) roleWrap.hidden = segment !== "b2b_partner";
        if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("audience_segment_selected", { segment });
      });
    });

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (errEl) errEl.hidden = true;
        const d = new FormData(form);
        const firstName = String(d.get("firstName") || "").trim();
        const email = String(d.get("email") || "").trim().toLowerCase();
        const consent = Boolean(d.get("consent"));
        const endpoint = form.getAttribute("data-endpoint");
        const lastName = String(d.get("lastName") || "").trim();
        if (form.querySelector('[name="lastName"]') && !lastName) {
          if (errEl) { errEl.textContent = "Completá tu apellido."; errEl.hidden = false; }
          return;
        }
        const partnerRole = segment === "b2b_partner" && roleSelect ? roleSelect.value : null;

        if (!firstName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !consent) {
          if (errEl) {
            errEl.textContent = "Completá tu nombre, un email válido y la confirmación para reservar tu lugar.";
            errEl.hidden = false;
          }
          if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("form_validation_error", { segment });
          return;
        }

        const listTag = segment === "b2b_partner" ? "waitlist_b2b_partners_20261217" : "waitlist_b2c_subscription_20261217";
        const payload = {
          firstName,
          email,
          audience_segment: segment,
          partner_role: partnerRole,
          list_tag: listTag,
          consent: true,
          ...(window.InfiniaAnalytics ? window.InfiniaAnalytics.getAttribution() : {}),
        };
        // Registro real: solo muestra la confirmación si el servidor guardó los datos.
        if (endpoint) {
          const btn = form.querySelector('[type="submit"]');
          if (btn) btn.disabled = true;
          try {
            const at = window.InfiniaAnalytics ? window.InfiniaAnalytics.getAttribution() : {};
            const res = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                firstName, lastName, email, consent: true,
                phone: String(d.get("phone") || "").trim() || null,
                company: String(d.get("company") || ""),
                source: at.source || null, medium: at.medium || null, campaign: at.campaign || null,
                content: form.getAttribute("data-content") || at.content || null, term: at.term || null, referrer: at.referrer || null,
              }),
            });
            if (!res.ok) {
              const out = await res.json().catch(() => ({}));
              throw new Error(out.error || "");
            }
          } catch (err) {
            if (errEl) {
              errEl.textContent = (err && err.message && err.name === "Error" && err.message) || "No pudimos anotarte. Probá de nuevo en un momento.";
              errEl.hidden = false;
            }
            return;
          } finally {
            if (btn) btn.disabled = false;
          }
        }
        try {
          sessionStorage.setItem("infinia_last_lead", JSON.stringify(payload));
        } catch (_) {}

        if (window.InfiniaAnalytics) {
          window.InfiniaAnalytics.track("registration_completed", {
            audience_segment: segment,
            list_tag: listTag,
            partner_role: partnerRole || "none",
          });
        }

        // Switch smoothly to Step 2
        if (step2) {
          form.hidden = true;
          const segSwitch = wrapper.querySelector(".seg-switch");
          if (segSwitch) segSwitch.hidden = true;
          step2.hidden = false;
          const badge = step2.querySelector(".step2-badge");
          const msg = step2.querySelector(".step2-msg");
          if (badge) {
            badge.textContent = segment === "b2b_partner"
              ? "LISTA PROFESIONAL / PARTNER CONFIRMADA"
              : "LUGAR RESERVADO";
          }
          const okMsg = form.getAttribute("data-ok-msg");
          const okTitle = step2.querySelector("h3");
          if (okMsg && okTitle) okTitle.textContent = form.getAttribute("data-ok-title") || "Listo.";
          if (msg && okMsg) {
            msg.textContent = okMsg;
          } else if (msg) {
            msg.innerHTML = segment === "b2b_partner"
              ? `Gracias, <strong>${firstName.replace(/[<>]/g, "")}</strong>. Reservamos tu lugar para el 17/12 y te etiquetamos en el carril de <strong>Profesionales y Partners</strong> (${email}).`
              : `Gracias, <strong>${firstName.replace(/[<>]/g, "")}</strong>. Reservamos tu lugar para el 17/12. Te escribimos a <strong>${email.replace(/[<>]/g, "")}</strong>.`;
          }
        }
      });
    }

    if (step2) {
      const icsBtn = step2.querySelector("[data-ics-btn]");
      if (icsBtn) {
        icsBtn.addEventListener("click", () => {
          buildIcsDownload();
          if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("calendar_ics_download", { segment });
        });
      }
      const waSave = step2.querySelector("[data-wa-save]");
      const waInput = step2.querySelector('input[name="step2Whatsapp"]');
      if (waSave && waInput) {
        waSave.addEventListener("click", () => {
          const val = String(waInput.value || "").replace(/[^\d+]/g, "");
          if (val.length < 7) return;
          waSave.textContent = "Guardado ✓";
          waSave.disabled = true;
          if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("step2_whatsapp_optin", { segment });
        });
      }
      const resetBtn = step2.querySelector("[data-reset-btn]");
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          form.reset();
          form.hidden = false;
          const segSwitch = wrapper.querySelector(".seg-switch");
          if (segSwitch) segSwitch.hidden = false;
          step2.hidden = true;
        });
      }
    }
  });

  // 3. Mobile Sticky Bottom CTA Bar (appears after 30% scroll on mobile)
  const stickyBar = document.querySelector(".mobile-sticky-cta");
  const slideInvite = document.querySelector(".slide-invite");
  let slideDismissed = false;

  if (slideInvite) {
    const closeBtn = slideInvite.querySelector(".slide-invite__close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        slideDismissed = true;
        slideInvite.classList.remove("visible");
      });
    }
  }

  if (!isCapture) {
    window.addEventListener("scroll", () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = window.scrollY / max;
      if (stickyBar) stickyBar.classList.toggle("visible", pct > 0.28 && pct < 0.92);
      if (slideInvite && !slideDismissed) slideInvite.classList.toggle("visible", pct > 0.65 && pct < 0.90);
    }, { passive: true });
  }
})();
