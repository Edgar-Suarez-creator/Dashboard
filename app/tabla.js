// Tabla con búsqueda, filtros, orden y páginas: la pieza base de todas las secciones.
// Sirve igual para 4 filas que para 4.000. Su estado vive en S.ver.t[id] y lo cambia app.js.
import { h, ico, num } from './util.js';

const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const estadoTabla = (ver, id) => ({ q: '', f: {}, col: null, dir: 1, pag: 0, ...((ver.t || {})[id] || {}) });

// def: {
//   id, titulo, icono, filas, por (filas por página), vacio (texto),
//   cols:    [{ k, t, n (alinea a la derecha), val: fila => valor para ordenar, html: fila => celda }],
//   filtros: [{ k, t, ops: [[valor, texto]], test: (fila, valor) => bool }],   lista desplegable
//   chips:   [{ k, t, test: fila => bool }],                                     interruptor
//   busca:   fila => texto en el que se busca,
//   fila:    fila => atributos del <tr> (acción al hacer clic, clase),
//   orden:   [columna, dirección] inicial,  extra: HTML a la derecha de los filtros (botones)
//   sinBarra: los filtros se pintan aparte, con barraFiltros
// }
// Filtro que pone el asistente cuando la barra no tiene uno igual («más de 100 M»): las filas exactas de su respuesta.
// En el estado solo va su clave (`f._sel`); las filas y el texto de la etiqueta están aquí.
export const elegidas = new Map();
export function elegir(filas, texto) { const k = `sel${elegidas.size ? +[...elegidas.keys()].at(-1).slice(3) + 1 : 1}`; elegidas.set(k, { filas, texto }); if (elegidas.size > 60) elegidas.delete(elegidas.keys().next().value); return k; }
const elegida = e => elegidas.get(e.f._sel);
export const hayFiltro = (ver, id) => { const e = estadoTabla(ver, id); return !!plano(e.q).trim() || Object.values(e.f).some(Boolean); };

// Las filas que deja el filtro. `salvo` nombra filtros que no se aplican: un gráfico por línea ignora el
// filtro de línea, para que la elegida se vea al lado de las demás.
export function filtrar(ver, def, salvo = []) {
  const e = estadoTabla(ver, def.id), q = plano(e.q).trim(), vivo = x => e.f[x.k] && !salvo.includes(x.k), sel = elegida(e);
  return def.filas.filter(f => (!sel || sel.filas.has(f)) && (def.filtros || []).every(x => !vivo(x) || x.test(f, e.f[x.k])) && (def.chips || []).every(x => !vivo(x) || x.test(f))
    && (!q || q.split(/\s+/).every(p => plano(def.busca ? def.busca(f) : '').includes(p))));
}

// Plegada, la barra de filtros ocupa una línea y muestra solo los filtros puestos. Es una preferencia de quien usa la pantalla; en un teléfono arranca plegada.
export const ui = { plegada: (() => { try { const v = localStorage.getItem('cse-filtros'); return v ? v === '1' : innerWidth <= 640; } catch (e) { return false; } })() };
const opsDe = (x, v) => v && x.nombre && !x.ops.some(o => String(o[0]) === String(v)) ? [[v, x.nombre(v)], ...x.ops] : x.ops;
const textoDe = (x, v) => (opsDe(x, v).find(o => String(o[0]) === String(v)) || [0, v])[1];

// Cuántas filas deja el filtro, con su nombre. Sin filtros no se muestra; `data-n` lo lee el asistente.
const COSA = { gar: 'garantías', compras: 'compras', fcompras: 'compras', an: 'compras', docs: 'documentos', acciones: 'acciones', ofertas: 'ofertas', decisiones: 'decisiones', fcot: 'cotizaciones', fprov: 'proveedores' };
function cuenta(ver, def, activos) {
  const hay = filtrar(ver, def).length, n = activos ? `${hay} de ${def.filas.length}` : String(def.filas.length);
  return `<span class="cuenta-t" data-n="${n}"${activos ? '' : ' hidden'}>${activos ? `${num(hay)} de ${num(def.filas.length)}` : num(def.filas.length)} ${def.cosa || COSA[def.id] || 'resultados'}</span>`;
}

function filtrosHtml(ver, def, plegable) {
  const e = estadoTabla(ver, def.id), activos = hayFiltro(ver, def.id), t = `data-t="${h(def.id)}"`;
  return `<div class="filtros">
      ${def.antes || ''}${def.busca ? `<label class="buscar" id="q-${h(def.id)}-c" data-rot="Buscar: ${h(e.q)}">${ico('buscar')}<input class="tq" id="q-${h(def.id)}" ${t} value="${h(e.q)}" placeholder="Buscar" aria-label="Buscar" autocomplete="off" maxlength="80"></label>` : ''}
      ${(def.filtros || []).filter(x => !x.oculto || e.f[x.k]).map(x => `<select class="tf${e.f[x.k] ? ' on' : ''}" id="f-${h(def.id)}-${h(x.k)}" ${t} data-k="${h(x.k)}" aria-label="${h(x.t)}" data-rot="${h(x.t)}: ${h(textoDe(x, e.f[x.k]))}"><option value="">${h(x.t)}</option>${opsDe(x, e.f[x.k]).map(([v, tx]) => `<option value="${h(v)}"${String(e.f[x.k] ?? '') === String(v) ? ' selected' : ''}>${h(tx)}</option>`).join('')}</select>`).join('')}
      ${(def.chips || []).map(x => `<button class="chip" id="c-${h(def.id)}-${h(x.k)}" aria-pressed="${!!e.f[x.k]}" data-a="tch" ${t} data-k="${h(x.k)}" data-rot="${h(x.t)}">${e.f[x.k] ? ico('ok') : ''}${h(x.t)}</button>`).join('')}
      ${elegida(e) ? `<button class="chip puesto" id="c-${h(def.id)}-_sel" data-a="tquita" ${t} data-k="_sel" data-rot="${h(elegida(e).texto)}" data-tip="Filtro del asistente" aria-label="Quitar ${h(elegida(e).texto)}">${h(elegida(e).texto)}${ico('x')}</button>` : ''}
      ${activos ? `<button class="chip quitar" data-a="tlim" ${t}>${ico('x')}Quitar filtros</button>` : ''}
      ${cuenta(ver, def, activos)}
      ${def.extra || ''}${plegable ? `<button class="icb mini plegar" data-a="plegar" aria-expanded="true" aria-label="Plegar los filtros" data-tip="Plegar los filtros">${ico('arriba')}</button>` : ''}</div>`;
}

// La barra en una línea: un botón que la despliega y, al lado, cada filtro puesto, que se quita con un clic.
function filtrosMini(ver, def) {
  const e = estadoTabla(ver, def.id), activos = hayFiltro(ver, def.id), t = `data-t="${h(def.id)}"`, id = h(def.id);
  const puesto = (pid, k, rot, texto) => `<button class="chip puesto" id="${pid}" data-a="tquita" ${t} data-k="${h(k)}" data-rot="${h(rot)}" data-tip="${h(rot)}" aria-label="Quitar ${h(rot)}">${h(texto)}${ico('x')}</button>`;
  const puestos = [...(plano(e.q).trim() ? [puesto(`q-${id}-c`, '', `Buscar: ${e.q}`, `«${e.q}»`)] : []),
    ...(def.filtros || []).filter(x => e.f[x.k]).map(x => puesto(`f-${id}-${h(x.k)}`, x.k, `${x.t}: ${textoDe(x, e.f[x.k])}`, textoDe(x, e.f[x.k]))),
    ...(def.chips || []).filter(x => e.f[x.k]).map(x => puesto(`c-${id}-${h(x.k)}`, x.k, x.t, x.t)),
    ...(elegida(e) ? [puesto(`c-${id}-_sel`, '_sel', elegida(e).texto, elegida(e).texto)] : [])];
  return `<div class="filtros">
      <button class="chip plegar" data-a="plegar" aria-expanded="false">${ico('filtro')}Filtros${puestos.length ? ` · ${puestos.length}` : ''}${ico('abajo')}</button>
      ${def.mini || ''}${puestos.join('')}
      ${activos ? `<button class="chip quitar" data-a="tlim" ${t}>${ico('x')}Quitar filtros</button>` : ''}
      ${cuenta(ver, def, activos)}${def.extra || ''}</div>`;
}

// La barra que va arriba de la sección: filtra a la vez sus cifras, sus gráficos y su tabla (que va con `sinBarra`).
export const barraFiltros = (ver, def) => `<section class="card barra-f${ui.plegada ? ' plegada' : ''}" id="b-${h(def.id)}" aria-label="Filtros">${ui.plegada ? filtrosMini(ver, def) : filtrosHtml(ver, def, true)}</section>`;

// Filtro de fecha por mes, por año o por los últimos meses. `meses` va de más antiguo a más reciente, como AAAA-MM.
export function filtroFecha(meses, etiqueta, de, k = 'mes') {
  const ms = [...new Set(meses)].sort(), anios = [...new Set(ms.map(m => m.slice(0, 4)))].reverse();
  // Un período es un mes (2026-11), los últimos N meses (u6), un año (a2026), un semestre (s2026-2) o un trimestre (t2026-4).
  const tramo = (x, n) => { const [a, i] = x.slice(1).split('-').map(Number), ini = (i - 1) * n + 1; return [`${a}-${String(ini).padStart(2, '0')}`, `${a}-${String(ini + n - 1).padStart(2, '0')}`]; };
  const nombre = x => x[0] === 'u' ? `Últimos ${x.slice(1)} meses` : x[0] === 'a' ? x.slice(1) : x[0] === 's' ? `${x.slice(-1) === '1' ? '1.er' : '2.º'} semestre ${x.slice(1, 5)}` : x[0] === 't' ? `T${x.slice(-1)} ${x.slice(1, 5)}` : etiqueta(x);
  const semestres = [...new Set(ms.map(m => `s${m.slice(0, 4)}-${+m.slice(5) <= 6 ? 1 : 2}`))].reverse();
  return { k, t: 'Fecha', periodo: x => /^[uast]/.test(x || ''), nombre,
    ops: [...[3, 6, 12].filter(n => n < ms.length).map(n => [`u${n}`, `Últimos ${n} meses`]), ...(anios.length > 1 ? anios.map(a => [`a${a}`, `Año ${a}`]) : []), ...semestres.map(x => [x, nombre(x)]), ...[...ms].reverse().map(m => [m, etiqueta(m)])],
    test: (f, x) => { const m = String(de(f) || '').slice(0, 7); return x[0] === 'u' ? m >= ms.at(-x.slice(1)) : x[0] === 'a' ? m.startsWith(x.slice(1)) : /^[st]/.test(x) ? (([i, j]) => m >= i && m <= j)(tramo(x, x[0] === 's' ? 6 : 3)) : m === x; } };
}

// Filtro por monto. Si el asistente pidió otro límite, se suma a la lista.
export function filtroMonto(ver, id, de) {
  const v = estadoTabla(ver, id).f.monto, dice = x => `${x[0] === 'm' ? 'Más' : 'Menos'} de USD ${num(+x.slice(1))}`, base = ['m100000', 'm50000', 'b50000', 'b25000'];
  return { k: 'monto', t: 'Monto', ops: [...new Set([...base, ...(v ? [v] : [])])].map(x => [x, dice(x)]), test: (f, x) => de(f) != null && (x[0] === 'm' ? de(f) > +x.slice(1) : de(f) < +x.slice(1)) };
}

export function tabla(ver, def) {
  const e = estadoTabla(ver, def.id), por = def.por || 25, t = `data-t="${h(def.id)}"`;
  let fs = filtrar(ver, def);
  (ver.res = ver.res || {})[def.id] = fs;  // lo que quedó a la vista, para que el asistente lo resuma
  const [colK, dir] = e.col ? [e.col, e.dir] : def.orden || [null, 1], col = def.cols.find(c => c.k === colK && c.val);
  if (col) {
    const vacio = v => v == null || v === '';
    fs = [...fs].sort((a, b) => {
      const x = col.val(a), y = col.val(b);
      if (vacio(x) || vacio(y)) return vacio(x) - vacio(y);  // lo que no tiene dato, al final
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * dir;
    });
  }
  const paginas = Math.max(1, Math.ceil(fs.length / por)), pag = Math.min(e.pag, paginas - 1), vista = fs.slice(pag * por, pag * por + por);
  const cab = def.cols.map(c => {
    const on = c.k === colK;
    return `<th class="${c.n ? 'n' : ''}"${on ? ` aria-sort="${dir > 0 ? 'ascending' : 'descending'}"` : ''}>${c.val ? `<button class="ord${on ? ' on' : ''}${on && dir < 0 ? ' baja' : ''}" data-a="tor" ${t} data-c="${h(c.k)}" data-d="${on ? -dir : 1}">${h(c.t)}${ico('abajo')}</button>` : h(c.t)}</th>`;
  }).join('');
  const cuerpo = vista.length ? vista.map(f => `<tr${def.fila ? ' ' + def.fila(f) : ''}>${def.cols.map(c => `<td class="${c.n ? 'n' : ''}${c.clase ? ' ' + c.clase : ''}" data-t="${h(c.t)}">${c.html(f)}</td>`).join('')}</tr>`).join('')
    : `<tr class="nada"><td colspan="${def.cols.length}">${h(def.vacio || 'Sin resultados')}</td></tr>`;
  const pie = paginas > 1 ? `<nav class="pags" aria-label="Páginas"><button class="icb mini" data-a="tpg" ${t} data-p="${pag - 1}"${pag ? '' : ' disabled'} aria-label="Anterior">${ico('atras')}</button>
      <span>${num(pag * por + 1)}–${num(pag * por + vista.length)} de ${num(fs.length)}</span>
      <button class="icb mini" data-a="tpg" ${t} data-p="${pag + 1}"${pag < paginas - 1 ? '' : ' disabled'} aria-label="Siguiente">${ico('flecha')}</button></nav>` : '';
  return `${def.sinBarra ? '' : filtrosHtml(ver, def)}<div class="rollo"><table class="tabla tg ${h(def.clase || '')}"><thead><tr>${cab}</tr></thead><tbody>${cuerpo}</tbody></table></div>${pie}`;
}

// Tarjeta con título y una tabla dentro.
export const tarjetaTabla = (ver, def, ancho = 'c12') => `<section class="card ${ancho}${ver.foco === 't-' + def.id ? ' foco' : ''}" id="t-${h(def.id)}">${def.titulo ? `<header class="cab-c"><h2>${def.icono ? ico(def.icono) : ''}${h(def.titulo)}</h2>${def.cabecera || ''}</header>` : ''}${tabla(ver, def)}</section>`;

// Opciones de un filtro, sacadas de las propias filas.
export const opciones = (filas, de, texto = x => x) => [...new Set(filas.flatMap(f => [de(f)].flat()).filter(x => x != null && x !== ''))]
  .sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true })).map(v => [v, texto(v)]);
