// Fija el tema antes de pintar, para que la página no parpadee: claro salvo que se haya elegido el oscuro.
(function () {
  var t = 'light';
  try { t = localStorage.getItem('cse-tema2') === 'dark' ? 'dark' : 'light'; } catch (e) { /* sin almacenamiento */ }
  document.documentElement.dataset.theme = t;
})();
