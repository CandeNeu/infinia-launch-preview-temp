/* Versión de prueba: los formularios muestran la confirmación pero no envían ni guardan datos. Quitar al publicar. */
(function () {
  var real = window.fetch;
  window.fetch = function (url, opts) {
    if (String(url).indexOf("/api/prelaunch/register") !== -1) {
      return Promise.resolve(new Response('{"ok":true}', { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return real.apply(this, arguments);
  };
})();
