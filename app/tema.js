// Fija el tema antes de pintar, para que la página no parpadee: claro salvo que se haya elegido el oscuro.
(function () {
  var t = 'light';
  try { t = localStorage.getItem('cse-tema2') === 'dark' ? 'dark' : 'light'; } catch (e) { /* sin almacenamiento */ }
  var q = /[?&]tema=(dark|light)/.exec(location.search);   // ?tema=dark abre en oscuro sin cambiar la preferencia guardada
  if (q) t = q[1];
  document.documentElement.dataset.theme = t;
})();
