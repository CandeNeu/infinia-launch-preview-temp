/* Opciones para ser partner: desplegable de rol + especialidad. Guarda la elección en data-content del formulario */
(function () {
  var SPECIALTIES = ["Medicina de la longevidad", "Medicina funcional", "Medicina ortomolecular", "Alergia e inmunología", "Anestesiología", "Bioquímica", "Cardiología", "Cirugía", "Dermatología", "Diabetología", "Endocrinología", "Enfermería", "Farmacia", "Fonoaudiología", "Gastroenterología", "Genética médica", "Geriatría", "Ginecología y obstetricia", "Hematología", "Infectología", "Kinesiología y fisioterapia", "Medicina clínica / interna", "Medicina del deporte", "Medicina del sueño", "Medicina del trabajo", "Medicina estética", "Medicina familiar", "Medicina física y rehabilitación", "Medicina integrativa", "Nefrología", "Neumonología", "Neurología", "Nutrición", "Obstetricia (Lic.)", "Odontología", "Oftalmología", "Oncología", "Osteopatía", "Otorrinolaringología", "Pediatría", "Psicología", "Psiquiatría", "Reumatología", "Terapia ocupacional", "Traumatología y ortopedia", "Urología"];
  // valor, texto, lista que se abre después, texto de esa lista
  var ROLES = [
    ["profesional_salud", "Profesional de la salud", SPECIALTIES, "Elegí tu especialidad"],
    ["clinica_centro", "Director / Socio de clínica o centro médico"],
    ["entrenador_fisico", "Entrenador / Preparador físico"],
    ["salud_empresas", "Responsable de salud en empresas"],
    ["otro", "Otro"]
  ];
  var OTHER = "Otra especialidad";
  function slug(t) { return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60); }
  function opts(first, list) { return '<option value="">' + first + "</option>" + list.map(function (s) { return "<option>" + s + "</option>"; }).join(""); }

  var css = document.createElement("style");
  css.textContent = ".pp{display:grid;gap:12px}.pp [hidden]{display:none!important}.pp select,.pp .pp-text{-webkit-appearance:none;appearance:none;width:100%;height:46px;padding:0 38px 0 14px;border-radius:8px;border:1px solid rgba(226,190,124,.28);background-color:rgba(28,22,18,.78);color:#F4EFE7;font:inherit;font-size:14px}.pp select{background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%23E2BE7C' stroke-width='1.8'%3E%3Cpath d='M1 1.5l5 5 5-5'/%3E%3C/svg%3E\");background-repeat:no-repeat;background-position:right 14px center}.pp-err{color:#F0B8A0;font-size:13px;margin:0}";
  document.head.appendChild(css);

  document.querySelectorAll("[data-partner-picker]").forEach(function (box) {
    var form = box.closest("form");
    box.innerHTML = '<div class="pp"><select name="partnerRole" aria-label="Tu rol principal"><option value="">Tu rol principal</option>' +
      ROLES.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + "</option>"; }).join("") +
      '</select><select name="partnerSpecialty" aria-label="Tu especialidad" hidden></select>' +
      '<input class="pp-text" type="text" maxlength="60" hidden><p class="pp-err" role="alert" hidden></p></div>';
    var role = box.querySelector("[name=partnerRole]"), spec = box.querySelector("[name=partnerSpecialty]");
    var txt = box.querySelector(".pp-text"), err = box.querySelector(".pp-err");
    function sync() {
      var other = !spec.hidden && spec.value === OTHER;
      txt.hidden = !(role.value === "otro" || other);
      txt.placeholder = other ? "¿Cuál es tu especialidad?" : "¿A qué te dedicás?";
      txt.setAttribute("aria-label", txt.placeholder);
      var detail = slug(!txt.hidden ? txt.value : (!spec.hidden ? spec.value : ""));
      form.setAttribute("data-content", "partner_" + role.value + (detail ? "_" + detail : ""));
      err.hidden = true;
    }
    role.addEventListener("change", function () {
      var r = ROLES.filter(function (x) { return x[0] === role.value; })[0];
      spec.hidden = !(r && r[2]);
      spec.innerHTML = r && r[2] ? opts(r[3], r[2].concat(OTHER)) : "";
      txt.value = "";
      sync();
    });
    spec.addEventListener("change", function () { txt.value = ""; sync(); });
    txt.addEventListener("input", sync);
    document.addEventListener("submit", function (e) {
      if (e.target !== form) return;
      var msg = !role.value ? "Elegí tu rol principal." : (!spec.hidden && !spec.value) ? "Elegí tu especialidad." : (!txt.hidden && !slug(txt.value)) ? "Completá este dato." : "";
      if (!msg) return;
      e.preventDefault(); e.stopImmediatePropagation();
      err.textContent = msg; err.hidden = false;
      box.scrollIntoView({ block: "center" });
    }, true);
  });
})();
