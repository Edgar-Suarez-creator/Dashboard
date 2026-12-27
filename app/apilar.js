// Tablas en una pantalla angosta. Una tabla que no cabe en su caja se aprieta un poco y, si aun así no cabe, cada fila
// pasa a ser una ficha: el dato principal arriba y los demás debajo, cada uno con el nombre de su columna.
// Se mide la tabla ya pintada: donde cabe no cambia nada. Las matrices (.gmx) no se apilan; conservan su desplazamiento.
const LARGO = 46;   // un texto más largo que esto ocupa todo el ancho de la ficha
const cabe = r => r.scrollWidth <= r.clientWidth + 1;
const texto = x => x.textContent.replace(/\s+/g, ' ').trim();

// Pone a cada celda el nombre de su columna y elige la que hace de título. Devuelve false si la tabla no se puede leer como fichas.
function preparar(t) {
  if (t.dataset.ap) return t.dataset.ap === '1';
  const cab = t.tHead && t.tHead.rows.length === 1 ? [...t.tHead.rows[0].cells] : [];
  if (!cab.length || cab.some(x => x.colSpan > 1)) { t.dataset.ap = '0'; return false; }
  const filas = [...t.tBodies].flatMap(b => [...b.rows]).concat(t.tFoot ? [...t.tFoot.rows] : []);
  if (filas.some(f => f.cells.length > 1 && [...f.cells].reduce((n, x) => n + x.colSpan, 0) !== cab.length)) { t.dataset.ap = '0'; return false; }
  const nombres = cab.map(texto);
  filas.forEach(f => {
    const cs = [...f.cells];
    if (cs.length === 1) { cs[0].classList.add('ap-l'); return; }
    let i = 0;
    cs.forEach(x => {
      if (!x.dataset.t && nombres[i]) x.dataset.t = nombres[i];
      i += x.colSpan;
      const s = texto(x);
      if (!s && !x.querySelector('svg, i, img, input, button')) x.classList.add('ap-v');
      else if (s.length > LARGO || x.querySelectorAll('.ins').length > 1 || x.querySelector('.gg, .rt-als')) x.classList.add('ap-l');
    });
    (cs.find(x => x.tagName === 'TH' || x.querySelector('.enl-f')) || cs[0]).classList.add('ap-t');
  });
  t.dataset.ap = '1';
  return true;
}

// Una tarjeta que queda sola en su fila ocupa todo el ancho, en vez de dejar media fila vacía. Solo en pantalla angosta.
function cerrarFilas(raiz) {
  const vista = raiz.id === 'vista' ? raiz : null;
  if (!vista) return;
  vista.querySelectorAll('.sola').forEach(x => x.classList.remove('sola'));
  if (vista.clientWidth > 972) return;   // 940 de contenido + los márgenes de la vista
  vista.querySelectorAll('.bento, .mosaico').forEach(b => {
    const w = b.clientWidth, hijos = [...b.children].filter(x => x.offsetWidth);
    hijos.filter(x => x.matches('.card') && x.offsetWidth < w - 20 && !hijos.some(y => y !== x && y.offsetTop < x.offsetTop + x.offsetHeight && y.offsetTop + y.offsetHeight > x.offsetTop))
      .forEach(x => x.classList.add('sola'));
  });
}
// Si las pestañas no caben, la elegida queda a la vista.
const verPestana = raiz => raiz.querySelectorAll('.tabs').forEach(t => {
  const b = t.querySelector('[aria-selected=true]');
  if (b && t.scrollWidth > t.clientWidth + 1) t.scrollLeft = b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2;
});

// Los rótulos de un gráfico que se montan sobre otro ya puesto, o que se salen de la tarjeta, se ocultan; el dato sigue en la etiqueta al pasar o tocar.
function aclararEjes(raiz) {
  raiz.querySelectorAll('.monta').forEach(x => x.classList.remove('monta'));
  if (raiz.clientWidth > 700) return;
  const caja = x => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); };
  const tapa = (a, b) => a.left < b.right + 3 && a.right > b.left - 3 && a.top < b.bottom && a.bottom > b.top;
  raiz.querySelectorAll('.gl-x, .gc-a, .gb-eje, .gp-eje').forEach(g => {
    const c = g.closest('.card'), tope = c ? c.getBoundingClientRect().right - 2 : Infinity;
    const xs = [...g.querySelectorAll('span, em')].filter(x => x.textContent.trim()), puestos = [];
    xs.map(x => [x, caja(x)]).forEach(([x, r]) => { if (r.right > tope || puestos.some(p => tapa(r, p))) x.classList.add('monta'); else puestos.push(r); });
  });
}

export function apilar(raiz) {
  if (!raiz) return;
  cerrarFilas(raiz); verPestana(raiz); aclararEjes(raiz);
  raiz.querySelectorAll('.rollo > table.tabla').forEach(t => {
    const r = t.parentElement;
    if (!r.clientWidth) return;   // dentro de un bloque plegado: se mide al abrirlo
    t.classList.remove('prieta', 'apila');
    if (cabe(r)) return;
    t.classList.add('prieta');
    if (cabe(r) || !preparar(t)) return;
    t.classList.replace('prieta', 'apila');
  });
}

// Vuelve a medir cuando cambia el ancho (girar el teléfono, abrir el asistente, mover el divisor de la ventana).
export function vigilarAncho() {
  let ancho = 0, pide = 0;
  const todo = () => { apilar(document.getElementById('vista')); apilar(document.getElementById('dlg')); };
  new ResizeObserver(es => {
    const w = Math.round(es[0].contentRect.width);
    if (w === ancho) return;
    ancho = w; cancelAnimationFrame(pide); pide = requestAnimationFrame(todo);
  }).observe(document.getElementById('vista'));
  if (document.fonts) document.fonts.ready.then(todo);
  document.addEventListener('toggle', e => { if (e.target.open && e.target.matches && e.target.matches('details')) apilar(e.target); }, true);
}