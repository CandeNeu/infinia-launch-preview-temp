(() => {
  // Fecha oficial del Summit de Prelanzamiento: Jueves 17 de diciembre de 2026, 19:00 ART (UTC-3)
  // [PLACEHOLDER: ajustar hora exacta si Candela define otro horario ART]
  const LAUNCH_ISO = "2026-12-17T19:00:00-03:00";
  const LAUNCH_TS = new Date(LAUNCH_ISO).getTime();

  const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

  function updateCountdowns() {
    const diff = Math.max(0, LAUNCH_TS - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    document.querySelectorAll('[data-cd="days"]').forEach((el) => (el.textContent = pad(days)));
    document.querySelectorAll('[data-cd="hours"]').forEach((el) => (el.textContent = pad(hours)));
    document.querySelectorAll('[data-cd="minutes"]').forEach((el) => (el.textContent = pad(minutes)));
    document.querySelectorAll('[data-cd="seconds"]').forEach((el) => (el.textContent = pad(seconds)));
  }

  updateCountdowns();
  setInterval(updateCountdowns, 1000);

  // Persistencia de atribución UTM (compatible con el funnel técnico de Infinia)
  const UTM_STORAGE_KEY = "infinia_launch_utm_v1";
  const VISITOR_STORAGE_KEY = "infinia_visitor_id_v1";

  function getVisitorId() {
    let id = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!id) {
      id = (crypto.randomUUID && crypto.randomUUID()) || `v-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, id);
    }
    return id;
  }

  function captureAttribution() {
    const params = new URLSearchParams(window.location.search);
    const incoming = {
      source: params.get("utm_source"),
      medium: params.get("utm_medium"),
      campaign: params.get("utm_campaign"),
      content: params.get("utm_content"),
      term: params.get("utm_term"),
    };

    const hasIncoming = Object.values(incoming).some(Boolean);
    if (hasIncoming) {
      const payload = {
        ...incoming,
        referrer: document.referrer || null,
        capturedAt: new Date().toISOString(),
      };
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
      return payload;
    }

    try {
      const saved = localStorage.getItem(UTM_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (_) {
      // ignore storage errors
    }

    return {
      source: "direct",
      medium: null,
      campaign: "lanzamiento_20261217",
      content: null,
      term: null,
      referrer: document.referrer || null,
    };
  }

  const attribution = captureAttribution();

  // Formulario de lista de espera
  const form = document.getElementById("waitlist-form");
  const errorBox = document.getElementById("form-error");
  const successBox = document.getElementById("waitlist-success");
  const successMsg = document.getElementById("success-message");
  const resetBtn = document.getElementById("reset-form");
  const icsBtn = document.getElementById("download-ics");

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  }

  function clearError() {
    if (!errorBox) return;
    errorBox.textContent = "";
    errorBox.hidden = true;
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearError();

      const data = new FormData(form);
      const firstName = String(data.get("firstName") || "").trim();
      const lastName = String(data.get("lastName") || "").trim();
      const email = String(data.get("email") || "").trim().toLowerCase();
      const whatsapp = String(data.get("whatsapp") || "").replace(/[^\d+]/g, "");
      const profile = String(data.get("profile") || "general");
      const consent = Boolean(data.get("consent"));
      const company = String(data.get("company") || "");

      if (!firstName) {
        if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("form_validation_error", { field: "firstName" });
        showError("Ingresá tu nombre para reservar tu lugar.");
        return;
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("form_validation_error", { field: "email" });
        showError("Ingresá un email válido para enviarte la serie previa y el acceso.");
        return;
      }

      if (!consent) {
        if (window.InfiniaAnalytics) window.InfiniaAnalytics.track("form_validation_error", { field: "consent" });
        showError("Necesitamos tu confirmación para enviarte los correos del lanzamiento.");
        return;
      }

      const payload = {
        firstName,
        lastName,
        email,
        whatsapp: whatsapp || null,
        profile,
        consent,
        company,
        visitorId: getVisitorId(),
        source: attribution.source || "instagram",
        medium: attribution.medium || "social",
        campaign: attribution.campaign || "lanzamiento_20261217",
        content: attribution.content,
        term: attribution.term,
        referrer: attribution.referrer,
      };

      const endpoint = form.getAttribute("data-endpoint") || "";
      const isPlaceholder = !endpoint || endpoint.includes("PLACEHOLDER");

      if (!isPlaceholder) {
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error("Error en el servidor");
        } catch (_) {
          showError("No pudimos completar el registro ahora. Intentá nuevamente en unos segundos.");
          return;
        }
      } else {
        // Modo maqueta local: guarda una referencia de prueba en sessionStorage sin enviar nada afuera
        try {
          sessionStorage.setItem("infinia_waitlist_preview_submission", JSON.stringify(payload));
        } catch (_) {
          // ignore
        }
      }

      if (window.InfiniaAnalytics) {
        window.InfiniaAnalytics.track("registration_completed", { profile, hasWhatsapp: Boolean(whatsapp) });
      }

      if (successMsg) {
        successMsg.innerHTML = `Gracias, <strong>${firstName.replace(/[<>]/g, "")}</strong>. Te reservamos lugar para el <strong>jueves 17 de diciembre</strong> y enviaremos la serie previa a <strong>${email.replace(/[<>]/g, "")}</strong>.`;
      }

      form.hidden = true;
      if (successBox) successBox.hidden = false;
    });
  }

  if (resetBtn && form && successBox) {
    resetBtn.addEventListener("click", () => {
      form.reset();
      clearError();
      successBox.hidden = true;
      form.hidden = false;
    });
  }

  // Descarga rápida de recordatorio .ics para el 17/12
  if (icsBtn) {
    icsBtn.addEventListener("click", () => {
      const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Infinia Longevity//Prelanzamiento 2026//ES",
        "BEGIN:VEVENT",
        "UID:infinia-summit-20261217@infinia-longevity.com",
        "DTSTAMP:20261202T150000Z",
        "DTSTART:20261217T220000Z",
        "DTEND:20261217T233000Z",
        "SUMMARY:Infinia Longevity · Summit de Prelanzamiento",
        "DESCRIPTION:Encuentro virtual gratuito de Infinia Longevity. El enlace de acceso llega por mail el mismo día.",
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
    });
  }
})();
