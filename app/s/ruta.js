// Ruta al arranque: por locación, el estado de las 11 etapas (compra → campo → preservación → construcción → taladro → AC1 → HC1 → dossier → garantías → IDA → QA).
// Los semáforos, las alertas y la preparación vienen calculados en DATA de la página publicada; aquí se muestran, se filtran y se detallan.
// Inventario de funciones que cumple: inventario/02_ruta_arranque.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, partida } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { tarjeta, nada, pestanas, selector, datos, ficha as ventana, gantt, fechaCorta, masDias, plural, abre, boton, MESES } from '../comun.js';
import { porHref } from '../secciones.js';

export const estilos = true;
const T = 'ruta';
// Las 11 etapas: clave, número, nombre largo, nombre de columna y página del tablero de origen.
export const ETAPAS = [
  { k: 'trk', n: '01', t: 'Compra y llegada', c: 'Compra', href: 'Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html' },
  { k: 'inv', n: '02', t: 'En campo · equipos', c: 'En campo', href: 'Inventarios/Ejecutable/Dashboard_Inventarios.html' },
  { k: 'pre', n: '03', t: 'Preservación', c: 'Preservación', href: 'Dashboard_Preservaci%C3%B3n/Ejecutable/Dashboard_Preservacion.html' },
  { k: 'cons', n: '04', t: 'Entrega de construcción', c: 'Construcción', href: 'Timeline_Estaciones/Ejecutable/Timeline_Estaciones_Q3Q4_2026.html' },
  { k: 'prog', n: '05', t: 'Ruta del taladro', c: 'Taladro', href: 'Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html' },
  { k: 'ac1', n: '06', t: 'Certificación AC1', c: 'AC1', href: 'Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html' },
  { k: 'hc1', n: '07', t: 'Certificación HC1', c: 'HC1', href: 'Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html' },
  { k: 'dos', n: '08', t: 'Elaboración de dossier', c: 'Dossier', href: 'Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html' },
  { k: 'gar', n: '09', t: 'Garantías', c: 'Garantías', href: 'Garantias/Ejecutable/Dashboard_Garantias.html' },
  { k: 'ida', n: '10', t: 'IDA · RBI / RCM', c: 'IDA', off: true },
  { k: 'qa', n: '11', t: 'NCR y paquete QA', c: 'QA', href: 'Consolidado_QA/Ejecutable/Dashboard_QA_CSE.html' },
];
// Semáforo que trae cada etapa: ok negro · bad naranja · warn borde rayado · info gris · na sin datos.
export const EST = { ok: 'Listo', warn: 'En curso', bad: 'Bloquea', info: 'Informativo', na: 'Sin datos' };
const RANGO = { bad: 1, warn: 2, info: 3, ok: 4 };
export const CATS = ['Construcción', 'Preparación', 'Compras', 'Preservación', 'Certificación', 'HC1 / Dossier', 'Dossier', 'Garantías', 'QA'];
// Etapa cuyo detalle abre cada categoría de alerta.
export const CAT_ETAPA = { 'Construcción': 'cons', 'Preparación': 'prog', Compras: 'trk', 'Preservación': 'pre', 'Certificación': 'ac1', 'HC1 / Dossier': 'hc1', Dossier: 'dos', 'Garantías': 'gar', QA: 'qa' };
export const FUENTES = [['tracking', 'Tracking', 'trk'], ['inventarios', 'Inventarios', 'inv'], ['preservacion', 'Preservación', 'pre'], ['dossier', 'Dossieres', 'dos'], ['facilidades', 'Dossieres Facilidades', 'Control_Dossiers_AC1-HC1/Facilidades/Ejecutable/Dashboard_Control_Dossiers_Facilidades.html'],
  ['garantias', 'Garantías', 'gar'], ['qa', 'QA', 'qa'], ['taladro', 'RyC taladro', 'prog'], ['estaciones', 'Estaciones', 'cons']];
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const v = x => x == null || x === '' ? '—' : h(x);
const fc = iso => iso ? h(fechaCorta(iso)) : '—';
const pc = n => n == null ? '—' : `${num(n)} %`;
const diaMes = iso => `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}`;
const rango = (a, b) => !b || a === b ? fechaCorta(a) : `${a.slice(0, 4) === b.slice(0, 4) ? diaMes(a) : fechaCorta(a)} → ${fechaCorta(b)}`;
// Texto de una alerta, como el resto de la pantalla: «3 equipo(s)» → «3 equipos» y «1 dossier(es) devuelto(s)» → «1 dossier devuelto»
// (decide el número que va antes), las fechas en corto y la primera letra en mayúscula.
const UNO = [[/equipo llegan/, 'equipo llega'], [/certificados pendientes/, 'certificado pendiente'], [/abiertos y/, 'abierto y'], [/técnica abiertas/, 'técnica abierta'], [/quedan 1 días/, 'queda 1 día']];
function conFechas(t) {
  let s = String(t ?? '');
  s = s.replace(/\((e?s)\)/g, (m, pl, i) => { const n = [...s.slice(0, i).matchAll(/(?<![A-Za-z\d-])\d+(?![A-Za-z\d-])/g)].pop(); return n && +n[0] === 1 ? '' : pl; });
  if (/^(?:solo quedan )?1 /.test(s)) UNO.forEach(([de, a]) => { s = s.replace(de, a); });
  return s.replace(/\b\d{4}-\d\d-\d\d\b/g, m => fechaCorta(m)).replace(/\b1er\b/g, '1.er').replace(/^./, x => x.toUpperCase());
}
const etapaDe = k => ETAPAS.find(s => s.k === k);
const finDeMes = iso => { const d = new Date(`${iso.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1, 0); return d.toISOString().slice(0, 10); };
// La fecha de cada fuente llega escrita de varias maneras: todas se muestran igual.
export function fechaFuente(x) {
  const s = String(x || '').trim();
  let m = s.match(/^(\d{4}-\d\d-\d\d)(?:[ T](\d\d:\d\d))?/);
  if (m) return fechaCorta(m[1]) + (m[2] ? ` · ${m[2]}` : '');
  m = s.match(/^(\d{1,2}) de ([a-zñ]+) de (\d{4})$/i);
  if (m && MESL.includes(m[2].toLowerCase())) return `${+m[1]} ${MESES[MESL.indexOf(m[2].toLowerCase())]} ${m[3]}`;
  m = s.match(/^(\d{1,2})-([a-zñ]{3})-(\d{4})$/i);
  if (m) return `${+m[1]} ${m[2].toLowerCase()} ${m[3]}`;
  return s.slice(0, 22) || '—';
}

// Texto de una etapa en una locación: corto para la celda de la matriz y largo para la ficha.
function textos(k, s, hoy) {
  if (!s || s.st === 'na') return { c: '—', l: k === 'ida' ? 'Por integrar' : 'Sin datos para la locación' };
  const de = (a, b, uno, varios) => `${num(a)} de ${plural(b, uno, varios)}`, vencL = s.venc ? ` · ${num(s.venc)} con la fecha vencida` : '';
  switch (k) {
    case 'trk': return { c: `${num(s.ok)}/${num(s.n)}`,
      l: `${de(s.ok, s.n, 'equipo recibido', 'equipos recibidos')}${s.late ? ` · ${plural(s.late, 'tarde o vencido', 'tarde o vencidos')}` : ''}${s.sc ? ` · ${num(s.sc)} sin compra` : ''}` };
    case 'inv': return { c: num(s.n), l: `${plural(s.n, 'equipo', 'equipos')} en campo` };
    case 'pre': return s.venc ? { c: `${num(s.venc)} venc.`, l: plural(s.venc, 'rutina vencida', 'rutinas vencidas') } : s.pend ? { c: `${num(s.pend)} pend.`, l: plural(s.pend, 'rutina pendiente', 'rutinas pendientes') } : { c: `${num(s.n)} al día`, l: `${plural(s.n, 'equipo', 'equipos')} al día` };
    case 'cons': return s.done ? { c: 'Entregada', l: `Entregada el ${fechaCorta(s.pron)}` } : { c: `${num(s.ejec)} %`, l: `${num(s.ejec)} % ejecutado · entrega ${fechaCorta(s.pron)}` };
    case 'prog': return s.tipo !== 'taladro' ? { c: `${num(s.ejec)} %`, l: `Cronograma ${num(s.ejec)} % ejecutado` } : s.fin && s.fin < hoy ? { c: 'Terminó', l: 'El taladro terminó' }
      : s.dias <= 0 ? { c: 'En sitio', l: 'Taladro en sitio' } : { c: `En ${num(s.dias)} d`, l: `El taladro llega en ${plural(s.dias, 'día', 'días')}` };
    case 'ac1': return { c: `${num(s.ok)}/${num(s.n)}`, l: `${de(s.ok, s.n, 'AC1 cerrado', 'AC1 cerrados')}${vencL}` };
    case 'hc1': return { c: `${num(s.ok)}/${num(s.n)}`, l: `${de(s.ok, s.n, 'HC1 entregado', 'HC1 entregados')}${vencL}` };
    case 'dos': return s.dev ? { c: `${num(s.dev)} dev.`, l: plural(s.dev, 'dossier devuelto', 'dossieres devueltos') } : s.crit ? { c: `${num(s.crit)} crít.`, l: `${num(s.crit)} en QA crítico` }
      : { c: `${num(s.ok)}/${num(s.n)}`, l: de(s.ok, s.n, 'dossier entregado', 'dossieres entregados') };
    case 'gar': return s.ab ? { c: `${num(s.ab)} ab.`, l: plural(s.ab, 'garantía abierta', 'garantías abiertas') } : { c: `${num(s.n)} cerr.`, l: plural(s.n, 'garantía cerrada', 'garantías cerradas') };
    case 'qa': return s.ab ? { c: `${num(s.ab)} ab.`, l: plural(s.ab, 'hallazgo abierto', 'hallazgos abiertos') } : { c: '0 ab.', l: 'Sin hallazgos abiertos' };
    default: return { c: '—', l: 'Por integrar' };
  }
}
// Estado de la ventana de preparación: gana la primera condición que se cumple. → { r: orden por urgencia, t: texto, st: semáforo, dias }
function estadoVentana(r, hoy) {
  const c = r.S.cons, p = r.S.prog, w = p.vent || {}, tal = p.tipo === 'taladro', pas = !!(w.fin && w.fin < hoy), dias = w.fin && w.dias != null && !pas ? w.dias : null;
  const e = (r, t, st) => ({ r, t, st, dias });
  if (tal && p.fin && p.fin < hoy) return e(8, 'El taladro ya pasó', 'info');
  if (pas) return e(7, 'El 1.er completamiento ya pasó', 'info');
  if (!tal && c.st !== 'na' && c.done) return e(6, 'Entregada · sin taladro', 'info');
  if (c.st === 'bad') return e(1, 'Taladro antes de la entrega', 'bad');
  if (c.st !== 'na' && !c.done) return e(3, 'Esperar la entrega', 'warn');
  if (w.fin && w.dias != null && w.dias < 30) return e(2, `Ventana corta · ${plural(w.dias, 'día', 'días')}`, 'bad');
  if (r.S.trk.pend) return e(4, `Llevar equipos · ${num(r.S.trk.pend)} sin llegar`, 'warn');
  return e(5, 'Lista para preparar', 'ok');
}

export async function cargar({ texto: leer, constante, tablero }) {
  const D = constante(await leer(tablero.href), 'DATA'), hoy = D.meta.hoy;
  D.locs.forEach((r, i) => {
    const cs = r.S.cons, p = r.S.prog, fin = (p.vent || {}).fin;
    r.i = i;
    r.al = (r.al || []).map(a => [a[0], a[1], conFechas(a[2])]);
    r.nb = r.al.filter(a => a[0] === 'bad').length; r.nw = r.al.length - r.nb;
    r.base = !!(r.ruta || r.fr === 'Estaciones' || (cs.st !== 'na' && !cs.done));   // lo que se ve al entrar
    r.clave = p.ini || cs.pron || p.fin || '';
    r.cini = cs.st === 'na' ? '' : (r.cons || []).map(k => k.ini).filter(Boolean).sort()[0] || cs.pron;
    r.tx = Object.fromEntries(ETAPAS.map(s => [s.k, textos(s.k, r.S[s.k], hoy)]));
    r.vt = estadoVentana(r, hoy);
    r.vk = (fin && fin < hoy ? '2' : '1') + (fin || '9999') + (cs.pron || '');   // orden de la tabla de ventanas
    ((r.det || {}).trk || []).forEach(e => { e.al = (e.al || []).map(conFechas); });
  });
  return { ...D, hoy, base: D.locs.filter(r => r.base), rutaT: D.locs.filter(r => r.ruta && r.S.prog.ini).sort((a, b) => a.S.prog.ini.localeCompare(b.S.prog.ini)),
    desde: `${masDias(hoy, -182).slice(0, 7)}-01` };   // la línea de tiempo arranca en el mes de hace 182 días, completo
}

export const cabecera = c => `<span class="eti" data-tip="${h(FUENTES.map(([k, n]) => `${n} ${fechaFuente(c.D.meta.fuentes[k])}`).join(' · '))}">${ico('reloj')}Actualizado ${h(fechaCorta(c.D.hoy))}</span>`;

// --- Piezas pequeñas -----------------------------------------------------------------
const estado = (st, t) => `<span class="rt-c ${st}">${h(t)}</span>`;
const barra = (n, cls) => `<span class="bala"><i class="${cls}" style="width:${Math.max(0, Math.min(100, n || 0))}%"></i></span>`;
const prep = n => n == null ? '—' : `<span class="rt-pp">${barra(n, n >= 80 ? '' : n >= 50 ? 'pend' : 'tarde')}<b>${num(n)} %</b></span>`;
const LEY_PREP = `${mu('on', '80 % o más')}${mu('pend', '50 a 79 %')}${mu('acento', 'Menos de 50 %')}`;
const alertasDe = r => `<ul class="rt-als">${r.al.map(a => `<li ${abre(r.i, CAT_ETAPA[a[1]] || '')} ${boton}>${mu(a[0] === 'bad' ? 'acento' : 'pend', a[1])}<span>${h(a[2])}</span></li>`).join('')}</ul>`;
const celda = (r, s) => { const st = r.S[s.k].st, t = r.tx[s.k]; return st === 'na' || !EST[st] ? '<span class="rt-c na">—</span>'
  : `<button class="rt-c ${st}" ${abre(r.i, s.k)} data-tip="${h(`${s.t} · ${EST[st]} · ${t.l}`)}">${h(t.c)}</button>${s.k === 'cons' && r.S.cons.pron ? `<small class="bl">${fc(r.S.cons.pron)}</small>` : ''}`; };
function fechaClave(r) {
  // La fecha que manda en la locación y qué es: llegada del taladro, fin del cronograma de estaciones o entrega de construcción.
  const cs = r.S.cons, p = r.S.prog, tip = [];
  if (p.tipo === 'taladro') tip.push(`${p.taladro.join(', ')}: ${rango(p.ini, p.fin)}`);
  if (p.tipo === 'cronograma') tip.push(`Cronograma de estaciones: fin ${fechaCorta(p.fin)}`);
  if (cs.st !== 'na') tip.push(`Construcción ${cs.done ? 'entregada el' : 'con entrega el'} ${fechaCorta(cs.pron)}`);
  const [f, t] = p.tipo === 'taladro' ? [p.ini, p.taladro.join(', ')] : p.tipo === 'cronograma' ? [p.fin, 'Fin del cronograma'] : cs.st !== 'na' ? [cs.pron, cs.done ? 'Construcción entregada' : 'Entrega de construcción'] : [];
  return t ? `<span class="rt-fk" data-tip="${h(tip.join(' · '))}"><b>${fc(f)}</b><span>${h(t)}</span></span>` : '—';
}

// --- Tablas y filtros ---------------------------------------------------------------
const LOC = { k: 'loc', t: 'Locación', val: r => r.loc, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.loc)}</button><small class="bl">${h(r.fr)}</small>` };
const PREP = { k: 'ready', t: 'Preparación', val: r => r.ready, html: r => prep(r.ready) };
const TAL = { k: 'tal', t: 'Taladro llega', val: r => r.S.prog.ini, html: r => fc(r.S.prog.ini) };
const fila = r => `class="clic" ${abre(r.i)}`;
const COLS = [LOC, PREP,
  { k: 'al', t: 'Alertas', val: r => r.nb * 1000 + r.al.length, html: r => r.al.length ? `<span class="rt-c ${r.nb ? 'bad' : 'warn'}" data-tip="${h(`${plural(r.nb, 'bloquea', 'bloquean')} el arranque · ${num(r.nw)} de atención`)}">${num(r.al.length)}</span>` : '<span class="rt-c na">0</span>' },
  ...ETAPAS.map(s => ({ k: s.k, t: s.c, val: r => RANGO[r.S[s.k].st], html: r => celda(r, s) })),
  { k: 'clave', t: 'Fecha clave', val: r => r.clave, html: fechaClave }];
const COLS_AL = [LOC, TAL, PREP,
  { k: 'nb', t: 'Bloquean', n: 1, val: r => r.nb * 1000 + r.al.length, html: r => r.nb ? `<span class="rt-c bad">${num(r.nb)}</span>` : '0' },
  { k: 'nw', t: 'Atención', n: 1, val: r => r.nw, html: r => r.nw ? `<span class="rt-c warn">${num(r.nw)}</span>` : '0' },
  { k: 'lista', t: 'Alertas', clase: 'ancha', html: alertasDe }];
const COLS_VT = [LOC,
  { k: 'est', t: 'Estado', val: r => r.vt.r, html: r => estado(r.vt.st, r.vt.t) },
  { k: 'dias', t: 'Días de ventana', val: r => r.vk, html: r => r.vt.dias == null ? '—' : r.vt.dias < 90 ? `<span class="rt-c ${r.vt.dias < 30 ? 'bad' : 'warn'}">${num(r.vt.dias)}</span>` : `<b>${num(r.vt.dias)}</b>` },
  { k: 'cons', t: 'Construcción', val: r => r.S.cons.st === 'na' ? null : r.S.cons.ejec, html: r => { const cs = r.S.cons; return cs.st === 'na' ? '<span class="rt-c na">Sin cronograma</span>'
    : `<span class="rt-pp">${barra(cs.ejec, cs.done ? '' : cs.st === 'bad' ? 'tarde' : 'pend')}<b>${num(cs.ejec)} %</b></span><small class="bl">${v((cs.al || []).join(', '))}</small>`; } },
  { k: 'ent', t: 'Entrega', val: r => r.S.cons.pron, html: r => r.S.cons.st === 'na' ? '—' : `${fc(r.S.cons.pron)}<small class="bl">${r.S.cons.done ? 'Entregada' : 'Pronóstico'}</small>` },
  TAL,
  { k: 'comp', t: '1.er completamiento', val: r => r.S.prog.comp1, html: r => fc(r.S.prog.comp1) },
  { k: 'eq', t: 'Equipos en campo', n: 1, val: r => r.S.inv.n || 0, html: r => `${r.S.inv.n ? num(r.S.inv.n) : '—'}${r.S.trk.pend ? `<small class="bl">${num(r.S.trk.pend)} por llegar</small>` : ''}` }];

function def(c) {
  const D = c.D, e = estadoTabla(c.v, T);
  return {
    id: T, cosa: 'locaciones', titulo: 'Matriz por locación', icono: 'tabla', filas: e.f.alc ? D.locs : D.base, por: 25, sinBarra: true, clase: 'rt-mx', cols: COLS, fila, vacio: 'Sin locaciones con este filtro',
    filtros: [
      { k: 'fr', t: 'Frente', ops: opciones(D.locs, r => r.fr), test: (r, x) => r.fr === x },
      // Sin elegir nada se ve la ruta del taladro, las estaciones y lo que sigue en construcción.
      { k: 'alc', t: 'Ruta, estaciones y en construcción', ops: [['todas', 'Todas las locaciones'], ['alertas', 'Solo con alertas']], test: (r, x) => x !== 'alertas' || r.al.length > 0 },
      { k: 'etapa', t: 'Etapa que bloquea', ops: ETAPAS.filter(s => !s.off).map(s => [s.k, s.t]), test: (r, x) => !!r.S[x] && r.S[x].st === 'bad' },
      { k: 'cat', t: 'Alerta de', oculto: true, ops: CATS.map(k => [k, k]), nombre: k => k, test: (r, x) => r.al.some(a => a[1] === x) },
    ],
    busca: r => r.loc,
  };
}

// --- Etapas: las cifras de toda la ruta. Un clic deja las locaciones que esa etapa bloquea -------
function etapas(c, F, f, x) {
  const D = c.D, t = D.tot, fe = F('etapa'), de = (a, b) => `${num(a)} de ${num(b)}`, por = (a, b) => b ? Math.round(100 * a / b) : 0;
  // v: cifra · s: qué cuenta · x: lo que la acompaña · g: reparto [valor, color, nombre] · tip: todo junto
  const P = {
    trk: { v: num(t.trk.rec), s: `de ${num(t.trk.n)} recibidos`, x: `${num(t.trk.late)} tarde · ${num(t.trk.sc)} sin compra`, tip: `${de(t.trk.rec, t.trk.n)} equipos recibidos · ${plural(t.trk.late, 'tarde o vencido', 'tarde o vencidos')} · ${num(t.trk.sc)} sin compra`,
      g: [[t.trk.rec, 'on', 'Recibidos'], [t.trk.pend - t.trk.sc, 'pend', 'Por llegar, con compra'], [t.trk.sc, 'acento', 'Sin compra']] },
    inv: { v: num(t.inv.trk + t.inv.bod), s: 'equipos en campo', x: `${num(t.inv.bod)} de ellos en bodega`, tip: `${num(t.inv.trk)} recibidos en sitio según tracking · ${num(t.inv.bod)} en bodega según inventario`, g: [[t.inv.trk, 'on', 'Recibidos en sitio'], [t.inv.bod, 'gris', 'En bodega']] },
    pre: { v: num(t.pre.n - t.pre.hc1), s: 'en preservación', x: `${plural(t.pre.venc, 'vencida', 'vencidas')} · ${num(t.pre.pend)} pend.`, tip: `${num(t.pre.n - t.pre.hc1)} equipos en preservación · ${plural(t.pre.venc, 'rutina vencida', 'rutinas vencidas')} · ${plural(t.pre.pend, 'rutina pendiente', 'rutinas pendientes')}`,
      g: [[t.pre.n - t.pre.hc1, 'on', 'En preservación'], [t.pre.hc1, 'gris', 'Ya entregados a operaciones (HC1)']] },
    cons: { v: num(t.cons.ok), s: `de ${num(t.cons.n)} entregadas`, x: `${num(t.cons.tarde)} con taladro antes`, tip: `${de(t.cons.ok, t.cons.n)} locaciones entregadas por construcción · ${num(t.cons.tarde)} con el taladro antes de la entrega`,
      g: [[t.cons.ok, 'on', 'Entregadas'], [t.cons.n - t.cons.ok - t.cons.tarde, 'pend', 'En curso'], [t.cons.tarde, 'acento', 'Taladro antes de la entrega']] },
    prog: { v: num(t.prog.cl), s: 'clústeres en ruta', x: `${num(t.prog.activos)} con taladro hoy`, tip: `${num(t.prog.cl)} clústeres en la ruta del taladro · ${num(t.prog.activos)} con taladro hoy` },
    ac1: { v: `${por(t.ac1.ok, t.ac1.n)} %`, s: `de ${num(t.ac1.n)} cerrados`, x: `${num(t.ac1.n - t.ac1.ok)} sin cerrar`, tip: `${de(t.ac1.ok, t.ac1.n)} AC1 cerrados · Exteriores y Facilidades`, g: [[t.ac1.ok, 'on', 'Cerrados'], [t.ac1.n - t.ac1.ok, 'pend', 'Sin cerrar']] },
    hc1: { v: `${por(t.hc1.ok, t.hc1.n)} %`, s: `de ${num(t.hc1.n)} entregados`, x: `${num(t.hc1.n - t.hc1.ok)} sin entregar`, tip: `${de(t.hc1.ok, t.hc1.n)} HC1 entregados · Exteriores y Facilidades`, g: [[t.hc1.ok, 'on', 'Entregados'], [t.hc1.n - t.hc1.ok, 'pend', 'Sin entregar']] },
    dos: { v: `${por(t.dos.ok, t.dos.n)} %`, s: `de ${num(t.dos.n)} entregados`, x: `${plural(t.dos.dev, 'devuelto', 'devueltos')} · ${num(t.dos.crit)} QA crít.`, tip: `${de(t.dos.ok, t.dos.n)} dossieres entregados o avalados · ${num(t.dos.dev)} devueltos · ${num(t.dos.crit)} QA críticos`,
      g: [[t.dos.ok, 'on', 'Entregados o avalados'], [t.dos.n - t.dos.ok - t.dos.dev, 'pend', 'Pendientes'], [t.dos.dev, 'acento', 'Devueltos']] },
    gar: { v: num(t.gar.ab), s: `abiertas de ${num(t.gar.n)}`, x: plural(t.gar.n - t.gar.ab, 'cerrada', 'cerradas'), tip: `${plural(t.gar.ab, 'garantía abierta', 'garantías abiertas')} de ${num(t.gar.n)}`, g: [[t.gar.n - t.gar.ab, 'on', 'Cerradas'], [t.gar.ab, 'acento', 'Abiertas']] },
    ida: { v: '—', s: 'por integrar', x: 'RBI / RCM', tip: 'RBI / RCM: falta el listado por locación o TAG' },
    qa: { v: num(t.qa.asp + t.qa.ncr + t.qa.sol), s: 'abiertos', x: `${num(t.qa.ncr)} NCR · ${num(t.qa.asp)} asp. · ${num(t.qa.sol)} sol.`, tip: `Abiertos: ${num(t.qa.ncr)} NCR · ${plural(t.qa.asp, 'aspecto', 'aspectos')} · ${plural(t.qa.sol, 'solicitud técnica', 'solicitudes técnicas')}`,
      g: [[t.qa.ncr, 'acento', 'NCR'], [t.qa.asp, 'pend', 'Aspectos'], [t.qa.sol, 'gris', 'Solicitudes técnicas']] },
  };
  const pieza = s => {
    const p = P[s.k], nb = s.off ? 0 : fe.filter(r => r.S[s.k].st === 'bad').length, org = s.href && porHref(s.href);
    return `<div class="rt-et${f.etapa === s.k ? ' sel' : ''}${s.off ? ' off' : ''}" data-tip="${h(`${s.t} · ${p.tip}`)}"${s.off ? '' : ` ${filtra(T, 'etapa', s.k)} ${boton}`}>
      <span class="rt-et-c"><span class="eti"><b>${s.n}</b>${h(s.c)}</span>${org ? `<button class="icb mini" data-a="abrir" data-href="${h(s.href)}" aria-label="Abrir ${h(org.nombre)}" data-tip="Abrir ${h(org.nombre)}">${ico('flecha')}</button>` : ''}</span>
      <p class="rt-et-v">${p.v}<small>${h(p.s)}</small></p>
      <p class="rt-et-x">${h(p.x)}</p>
      <div class="rt-et-p">${p.g ? partida(p.g.map(([valor, clase, n]) => ({ valor: Math.max(0, valor), clase, tip: `${n}: ${num(valor)}` }))) : ''}${nb ? `<span class="rt-et-n" data-tip="${h(`${plural(nb, 'locación', 'locaciones')} de ${num(fe.length)} con esta etapa bloqueando el arranque`)}">${ico('alerta')}${num(nb)}</span>` : ''}</div>
    </div>`;
  };
  const nb = x.reduce((s, r) => s + r.nb, 0), nw = x.reduce((s, r) => s + r.nw, 0), con = x.filter(r => r.al.length).length;
  return `<div class="rt-etapas">${ETAPAS.map(pieza).join('')}
    <div class="rt-et" data-tip="${h(`${plural(nb, 'alerta bloquea', 'alertas bloquean')} el arranque · ${num(nw)} de atención`)}" data-a="pon" data-k="tab" data-val="al" ${boton}>
      <span class="rt-et-c"><span class="eti">${ico('alerta')}Alertas cruzadas</span>${ico('flecha')}</span>
      <p class="rt-et-v">${num(nb + nw)}<small>en ${plural(con, 'locación', 'locaciones')}</small></p>
      <p class="rt-et-x">${nb + nw ? `${plural(nb, 'bloquea', 'bloquean')} · ${num(nw)} de atención` : 'Sin alertas con este filtro'}</p>
      <div class="rt-et-p">${nb + nw ? partida([{ valor: nb, clase: 'acento', tip: `Bloquean el arranque: ${num(nb)}` }, { valor: nw, clase: 'pend', tip: `Atención: ${num(nw)}` }]) : ''}</div>
    </div>
    <p class="rt-ley">${mu('on', 'Listo')}${mu('pend', 'En curso o pendiente')}${mu('acento', 'Bloquea el arranque o falta')}${mu('gris', 'Informativo')}<span class="mu">— Sin datos</span><span class="eti">Etapas: totales de las ${num(D.locs.length)} locaciones</span></p>
  </div>`;
}

// --- Pestañas ---------------------------------------------------------------------
function alertas(c, F, f, x) {
  const D = c.D, fx = F('cat'), cuenta = (k, sev) => fx.reduce((s, r) => s + r.al.filter(a => a[1] === k && a[0] === sev).length, 0);
  const cats = CATS.map(k => ({ k, b: cuenta(k, 'bad'), w: cuenta(k, 'warn') })), con = x.filter(r => r.al.length), total = con.reduce((s, r) => s + r.al.length, 0);
  return `
    ${tarjeta({ ancho: 'c5', titulo: 'Alertas por etapa', icono: 'alerta', extra: `${mu('acento', 'Bloquea el arranque')}${mu('pend', 'Atención')}`,
      cuerpo: barras(cats.map(o => ({ etiqueta: o.k, partes: [{ valor: o.b, tipo: 'acento' }, { valor: o.w, tipo: 'suave' }], valor: o.b + o.w, html: `<b>${num(o.b + o.w)}</b>${o.b ? `<small>${num(o.b)} bloq.</small>` : ''}`,
        tip: `${o.k}: ${plural(o.b, 'alerta bloquea', 'alertas bloquean')} el arranque · ${num(o.w)} de atención`, sel: f.cat === o.k, attr: o.b + o.w || f.cat === o.k ? filtra(T, 'cat', o.k) : '' })), { max: Math.max(1, ...cats.map(o => o.b + o.w)) * 1.05 }) })}
    ${tarjeta({ ancho: 'c7', titulo: 'Preparación de la ruta del taladro', icono: 'ruta', extra: LEY_PREP,
      cuerpo: D.rutaT.length ? `<div class="rt-pr">${D.rutaT.map(r => `<div class="rt-pr-i" ${abre(r.i)} ${boton} data-tip="${h(`${r.loc} · ${r.tx.prog.l} · preparación ${pc(r.ready)} · ${plural(r.al.length, 'alerta', 'alertas')}`)}"><b>${h(r.loc)}</b><small>${fc(r.S.prog.ini)}</small>${barra(r.ready, r.ready >= 80 ? '' : r.ready >= 50 ? 'pend' : 'tarde')}<em>${pc(r.ready)}</em></div>`).join('')}</div>` : nada('Sin clústeres en la ruta del taladro') })}
    ${tarjetaTabla(c.v, { id: 'ruta-al', cosa: 'locaciones', titulo: 'Alertas por locación', icono: 'lista', filas: con, por: 25, sinBarra: true, clase: 'rt-vt rt-al', orden: ['nb', -1], cols: COLS_AL, fila, vacio: 'Sin alertas con este filtro',
      cabecera: `<span class="eti">${plural(total, 'alerta', 'alertas')} en ${plural(con.length, 'locación', 'locaciones')}</span>` })}`;
}

function programacion(c, x) {
  const D = c.D, zoom = c.e.zoom === '4' ? '4' : '2', anio = `${D.hoy.slice(0, 4)}-01-01`, A = D.tot.prog.aliados || [];
  const enLinea = x.filter(r => (r.ruta && r.S.prog.ini) || (r.S.cons.st !== 'na' && !r.S.cons.done)).sort((a, b) => (a.S.prog.ini || a.S.cons.pron || '9999').localeCompare(b.S.prog.ini || b.S.cons.pron || '9999'));
  const hasta = finDeMes([D.hoy, ...enLinea.flatMap(r => [r.S.cons.pron, r.S.prog.fin])].filter(Boolean).sort().pop());
  const lineas = enLinea.map(r => {
    const cs = r.S.cons, p = r.S.prog, attr = abre(r.i), pie = `preparación ${pc(r.ready)} · ${plural(r.al.length, 'alerta', 'alertas')}`, bs = [], hitos = [];
    if (cs.st !== 'na') bs.push({ ini: r.cini > cs.pron ? cs.pron : r.cini, fin: cs.pron, tipo: cs.done ? '' : cs.st === 'bad' ? 'acento' : 'pend', avance: cs.done ? undefined : cs.ejec / 100, attr,
      tip: `${r.loc} · construcción ${(cs.al || []).join(', ')}: ${num(cs.ejec)} % · ${cs.done ? 'entregada el' : 'entrega'} ${fechaCorta(cs.pron)} · ${pie}` });
    if (r.ruta && p.ini && (p.fin || p.ini) >= anio) {
      bs.push({ ini: p.ini, fin: p.fin || p.ini, tipo: 'gris', attr, tip: `${r.loc} · taladro ${(p.taladro || []).join(', ')}: ${rango(p.ini, p.fin)}${p.comp1 ? ` · 1.er completamiento ${fechaCorta(p.comp1)}` : ''} · ${pie}` });
      if (p.comp1) hitos.push({ f: p.comp1, attr, tip: `${r.loc} · 1.er completamiento ${fechaCorta(p.comp1)}` });
    }
    return { etiqueta: r.loc, sub: [(cs.al || []).join(', '), (p.taladro || []).join(', ')].filter(Boolean).join(' · ') || r.fr, attr, barras: bs, hitos };
  });
  const ventanas = x.filter(r => r.S.cons.st !== 'na' || (r.ruta && r.S.prog.ini));
  return `
    <div class="c12 mosaico cinco">${A.map(a => { const e = Math.round(a.ejec * 100), p = Math.round(a.prog * 100);
      return `<section class="card kpi rt-ali" data-tip="${h(`${a.al} · ${a.alcance || ''} · fin ${fechaCorta(a.fin)} · pronóstico ${fechaCorta(a.pron)}`)}"><span class="eti">${ico('equipo')}${h(a.al)}</span>
        <p class="m">${num(e)}<small>% ejecutado</small></p><p class="rt-alc">${h(a.alcance || '')}</p>
        <div class="pista"><i style="width:${e}%"></i></div><div class="pista"><i class="gris" style="width:${p}%"></i></div>
        <p class="pie">${mu('on', 'Ejecutado')}${mu('gris', `Prog. ${p} %`)}</p><p class="pie"><span>Fin <b>${fc(a.fin)}</b></span>${a.pron ? `<span>Pronóstico <b class="${a.pron > a.fin ? 'mal' : ''}">${fc(a.pron)}</b></span>` : ''}</p></section>`; }).join('')}</div>
    ${tarjeta({ ancho: 'c12', titulo: 'Entrega de construcción y ruta del taladro', icono: 'calendario', clase: 'rt-gg',
      extra: `${mu('on', 'Construida')}${mu('pend', 'En construcción')}${mu('acento', 'Taladro antes de la entrega')}${mu('gris', 'Taladro')}${mu('rombo', '1.er completamiento')}${selector('zoom', zoom, [['2', 'Todo'], ['4', 'Detalle']])}`,
      cuerpo: lineas.length ? gantt(lineas, { desde: D.desde, hasta, hoy: D.hoy, px: +zoom }) : nada('Sin locaciones con este filtro') })}
    ${tarjetaTabla(c.v, { id: 'ruta-vt', cosa: 'locaciones', titulo: 'Ventana de preparación por locación', icono: 'reloj', filas: ventanas, por: 25, sinBarra: true, clase: 'rt-vt', orden: ['dias', 1], cols: COLS_VT, fila, vacio: 'Sin locaciones con este filtro',
      cabecera: `<span class="eti" data-tip="Desde que construcción entrega la locación (o desde hoy, si ya está entregada) hasta el 1.er completamiento del taladro: en esa ventana se llevan los equipos, se preservan y se piden las asistencias técnicas">${ico('info')}De la entrega al 1.er completamiento</span>` })}`;
}

// Reglas de lectura, rutina y fuentes: lo que no sale de un filtro.
const lista = pares => `<dl class="rt-rg">${pares.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('')}</dl>`;
function reglas(c) {
  const D = c.D, origen = x => (etapaDe(x) || {}).href || x;
  const prox = D.rutaT.filter(r => r.S.prog.dias <= 90 && !(r.S.prog.fin && r.S.prog.fin < D.hoy));
  const reunion = prox.length ? `<span class="fichas">${prox.map(r => `<button class="rt-c ${r.nb ? 'bad' : r.nw ? 'warn' : 'ok'}" ${abre(r.i)} data-tip="${h(`${r.loc} · ${r.tx.prog.l} · ${plural(r.nb, 'alerta bloquea', 'alertas bloquean')} · ${num(r.nw)} de atención`)}">${h(r.loc)} · ${h(r.tx.prog.c.toLowerCase())}</button>`).join('')}</span>` : '';
  return `
    ${tarjeta({ ancho: 'c7', titulo: 'Cuándo una etapa bloquea el arranque', icono: 'alerta', extra: `${mu('on', 'Listo')}${mu('pend', 'En curso')}${mu('acento', 'Bloquea')}${mu('gris', 'Informativo')}`,
      cuerpo: lista([['Compra', 'Un equipo llega después del taladro o tiene la ETA vencida'], ['Construcción', 'El taladro llega antes de que el aliado entregue la locación; en curso mientras no esté al 100 %'], ['Preservación', 'Hay rutinas vencidas'],
        ['AC1 y HC1', 'Hay fechas programadas vencidas'], ['Dossier', 'Hay dossieres devueltos o un dossier QA crítico'], ['Garantías', 'Hay garantías abiertas'], ['QA', 'Hay NCR abiertas']]) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Cómo se lee', icono: 'info',
      cuerpo: lista([['Locación', 'Clúster, centro de maniobra o sistema de estación: reúne lo que pasa en los 11 tableros'], ['Preparación', 'Etapas listas sobre las que aplican a la locación; arranca cuando todas están listas'],
        ['Programación', 'Hasta que construcción entregue la locación, con el aliado al 100 %, no se llevan equipos'], ['Ventana', 'De esa entrega al 1.er completamiento del taladro: traslado de equipos, preservación y asistencias técnicas; luego AC1, HC1 y dossier']]) })}
    ${tarjeta({ ancho: 'c4', titulo: 'Fuentes', icono: 'doc', extra: `<span class="eti">Actualizado ${h(fechaCorta(D.hoy))}</span>`,
      cuerpo: lista(FUENTES.map(([k, n, o]) => [porHref(origen(o)) ? `<button class="enl-f" data-a="abrir" data-href="${h(origen(o))}">${h(n)}</button>` : h(n), h(fechaFuente(D.meta.fuentes[k]))])) })}
    ${tarjeta({ ancho: 'c4', titulo: 'Rutina semanal', icono: 'calendario',
      cuerpo: lista([['Lunes', 'Actualizar las fuentes (tracking, inventario, preservación, RyC, dossieres, garantías y QA) y regenerar'], ['Reunión', `Revisar las alertas cruzadas de los clústeres que el taladro toca en 90 días o menos${reunion}`], ['Cada alerta', 'Con responsable y fecha en el registro de acciones']]) })}
    ${tarjeta({ ancho: 'c4', titulo: 'Por integrar', icono: 'mas',
      cuerpo: lista([['IDA', 'RBI / RCM: falta su listado por locación o TAG'], ['Estaciones', 'El reporte consolidado está atrasado; se integra al ponerse al día'], ['TAG único', 'Entre tracking, preservación y garantías, para trazar equipo por equipo']]) })}`;
}

export function vista(c) {
  const d = def(c), f = estadoTabla(c.v, T).f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), tab = ['al', 'pg', 'gd'].includes(c.e.tab) ? c.e.tab : 'mx';
  return `${pestanas('tab', tab, [['mx', 'Matriz por locación', num(x.length)], ['al', 'Alertas cruzadas', num(x.reduce((s, r) => s + r.al.length, 0))], ['pg', 'Programación'], ['gd', 'Reglas y fuentes']])}
  ${tab === 'gd' ? '' : barraFiltros(c.v, d)}
  <div class="bento">${tab === 'gd' ? reglas(c) : tab === 'al' ? alertas(c, F, f, x) : tab === 'pg' ? programacion(c, x) : `${etapas(c, F, f, x)}${tarjetaTabla(c.v, d)}`}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------
// Detalle de cada etapa: columnas {t, n, clase, val (para ordenar), html} y sus filas, en el orden en que se abren:
// primero lo que sigue abierto (en AC1 y HC1, antes lo que tiene la fecha vencida) y al final lo cerrado.
const primero = (rs, cerrado) => [...rs].sort((a, b) => cerrado(a) - cerrado(b));
const texto = (t, k, clase) => ({ t, clase, val: e => e[k], html: e => v(e[k]) });
const fecha = (t, k) => ({ t, val: e => e[k], html: e => fc(e[k]) });
const numero = (t, k) => ({ t, n: 1, val: e => e[k], html: e => e[k] == null ? '—' : num(e[k]) });
const pct100 = (t, k, al) => ({ t, n: 1, val: e => e[k], html: e => e[k] == null ? '—' : al ? `<b class="${e[k] >= .999 ? '' : 'mal'}">${num(Math.floor(e[k] * 100))} %</b>` : `${num(Math.round(e[k] * 100))} %` });
const dossier = x => !x ? '—' : estado(x === 'ENTREGADO' ? 'ok' : x === 'DEVUELTO' ? 'bad' : 'warn', frase(x));
export const DET = {
  trk: r => ({ filas: r.det.trk, cols: [
    { t: 'Llegada', val: e => e.eta || e.lleg, html: e => e.rec ? `${estado('ok', 'Recibido')}${e.eta ? `<small class="bl">${fc(e.eta)}</small>` : ''}` : `${estado(e.lleg === 'ETA vencida' || e.lleg === 'Sin compra' ? 'bad' : 'warn', e.eta ? fechaCorta(e.eta) : e.lleg)}${e.eta ? `<small class="bl">${h(e.lleg)}</small>` : ''}` },
    texto('Equipo', 't', 'ancha'), texto('TAG', 'tag'), texto('Proveedor', 'prov', 'ancha'), texto('ODB', 'odb'), { t: 'Alertas', clase: 'ancha', val: e => e.al.join(' · '), html: e => e.al.length ? `<b class="mal">${h(e.al.join(' · '))}</b>` : '—' }] }),
  inv: r => ({ filas: r.det.inv, cols: [
    { t: 'Origen', val: e => e.src, html: e => estado(String(e.src).startsWith('Tracking') ? 'ok' : 'info', e.src) }, texto('Equipo', 't', 'ancha'), texto('TAG / material', 'tag'), numero('Cantidad', 'cant'),
    { t: 'Proveedor / almacén', clase: 'ancha', val: e => e.prov || e.alm, html: e => v(e.prov || e.alm) }, fecha('Fecha', 'f')] }),
  pre: r => ({ filas: r.det.pre, cols: [texto('Equipo', 't', 'ancha'), texto('TAG', 'tag'), texto('Ubicación', 'ubic', 'ancha'),
    { t: 'Vencidas', n: 1, val: e => e.venc, html: e => e.venc ? `<b class="mal">${num(e.venc)}</b>` : '0' }, numero('Pendientes', 'pend'), numero('Ejecutadas', 'ejec'), fecha('Última ejecución', 'ult')] }),
  cons: r => ({ filas: r.cons || [], cols: [texto('Aliado', 'al'), texto('Actividad', 'd', 'ancha'), fecha('Inicio', 'ini'), fecha('Fin plan', 'fin'), fecha('Pronóstico', 'pron'), pct100('% programado', 'prog'), pct100('% ejecutado', 'ejec', true)] }),
  prog: r => r.S.prog.tipo === 'taladro'
    ? { filas: [r.S.prog], cols: [{ t: 'Taladro', val: e => (e.taladro || []).join(', '), html: e => v((e.taladro || []).join(', ')) }, fecha('Inicio', 'ini'), fecha('Fin', 'fin'), fecha('1.er completamiento', 'comp1'), numero('Pozos', 'pozos')] }
    : { filas: r.ep || [], cols: [texto('Aliado', 'al'), texto('Actividad', 'd', 'ancha'), fecha('Fin', 'fin'), fecha('Pronóstico', 'pron'), pct100('% programado', 'prog'), pct100('% ejecutado', 'ejec')] },
  ac1: (r, hoy) => ({ filas: primero(r.det.ac1, e => e.st === 'CERRADO' ? 2 : e.fp && e.fp < hoy ? 0 : 1), cols: [texto('Certificado', 'id'), texto('Subsistema', 'ss', 'ancha'),
    { t: 'Estatus', val: e => e.st, html: e => estado(e.st === 'CERRADO' ? 'ok' : e.fp && e.fp < hoy ? 'bad' : 'warn', frase(e.st)) }, fecha('Fecha programada', 'fp'), { t: 'Arranque', val: e => e.arr, html: e => v(frase(e.arr)) }] }),
  hc1: (r, hoy) => ({ filas: primero(r.det.hc1, e => e.ent === 'ENTREGADO' ? 2 : e.fp && e.fp < hoy ? 0 : 1), cols: [texto('HC1', 'id'), texto('Sistema', 's', 'ancha'),
    { t: 'Entrega', val: e => e.ent, html: e => estado(e.ent === 'ENTREGADO' ? 'ok' : e.fp && e.fp < hoy ? 'bad' : 'warn', frase(e.ent)) }, fecha('Fecha programada', 'fp'), numero('Certificados pendientes', 'cert'), numero('Pendientes abiertos', 'pend'),
    { t: 'Dossier', val: e => e.dos, html: e => dossier(e.dos) }] }),
  dos: r => ({ filas: [...r.det.hc1.filter(e => e.dos).map(e => ({ o: 'HC1', cod: `${e.id} · ${e.s || ''}`, p: dossier(e.dos), st: e.dos, f: e.fp })),
    ...r.det.qa.filter(e => e.sec === 'dossier').map(e => ({ o: 'Dossier QA', cod: e.cod, p: estado(e.st === 'CRITICO' ? 'bad' : e.ab ? 'warn' : 'ok', frase(e.st)), st: e.st, f: e.f }))],
    cols: [texto('Origen', 'o'), texto('Código / sistema', 'cod', 'ancha'), { t: 'Estatus del dossier', val: e => e.st, html: e => e.p }, fecha('Fecha', 'f')] }),
  gar: r => ({ filas: primero(r.det.gar, e => e.st === 'CERRADA'), cols: [{ t: 'Estado', val: e => e.st, html: e => estado(e.st === 'ABIERTA' ? 'bad' : 'ok', frase(e.st)) }, texto('Equipo', 't', 'ancha'), texto('Proveedor', 'prov', 'ancha'),
    fecha('Apertura', 'ap'), numero('Días', 'dias'), { t: 'Nivel', val: e => e.niv, html: e => v(frase(e.niv)) }] }),
  qa: r => ({ filas: primero(r.det.qa.filter(e => e.sec !== 'dossier'), e => !e.ab), cols: [{ t: 'Tipo', val: e => e.sec, html: e => v({ aspectos: 'Aspecto', ncr: 'NCR', soltec: 'Solicitud técnica' }[e.sec] || e.sec) }, texto('Código', 'cod'),
    { t: 'Estado', val: e => e.st, html: e => estado(e.ab ? (e.sec === 'ncr' || e.st === 'CRITICO' ? 'bad' : 'warn') : 'ok', frase(e.st)) }, fecha('Fecha', 'f'), texto('Descripción', 'd', 'ancha')] }),
};
// Tabla de la ventana: ordena al pulsar un encabezado (acción `dord`). o: { c: columna, dir }
function tablaDet({ cols, filas }, o, id, tipo) {
  const col = o ? cols[o.c] : null, vacio = x => x == null || x === '';
  const fs = !col ? filas : [...filas].sort((a, b) => { const x = col.val(a), y = col.val(b); return vacio(x) || vacio(y) ? vacio(x) - vacio(y) : (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * o.dir; });
  const th = cols.map((x, j) => { const on = col === x; return `<th class="${x.n ? 'n' : ''}"${on ? ` aria-sort="${o.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button class="ord${on ? ' on' : ''}${on && o.dir < 0 ? ' baja' : ''}" data-a="dord" data-id="${h(id)}" data-tipo="${h(tipo)}" data-c="${j}" data-d="${on ? -o.dir : 1}">${h(x.t)}${ico('abajo')}</button></th>`; }).join('');
  return `<div class="rollo"><table class="tabla tg rt-det"><thead><tr>${th}</tr></thead><tbody>${fs.length ? fs.map(e => `<tr>${cols.map(x => `<td class="${x.n ? 'n' : ''}${x.clase ? ' ' + x.clase : ''}">${x.html(e)}</td>`).join('')}</tr>`).join('') : `<tr class="nada"><td colspan="${cols.length}">Sin registros</td></tr>`}</tbody></table></div>`;
}

function fichaLoc(r) {
  const p = r.S.prog, cs = r.S.cons, tal = p.tipo === 'taladro', enVentana = cs.st !== 'na' || (r.ruta && p.ini);
  return ventana({ titulo: r.loc, sub: `${r.fr} · preparación ${pc(r.ready)}${tal ? ` · ${p.taladro.join(', ')} del ${fechaCorta(p.ini)} al ${fechaCorta(p.fin)}` : ''}`,
    insignias: r.al.length ? `${r.nb ? estado('bad', plural(r.nb, 'alerta bloquea', 'alertas bloquean')) : ''}${r.nw ? estado('warn', `${num(r.nw)} de atención`) : ''}` : estado('ok', 'Sin alertas'),
    cuerpo: `
    ${datos([['Preparación', prep(r.ready)], ['Construcción', cs.st === 'na' ? '' : `${h(r.tx.cons.l)}${(cs.al || []).length ? ` · ${h(cs.al.join(', '))}` : ''}`], ['Taladro en la locación', tal ? `${h(rango(p.ini, p.fin))} · ${plural(p.pozos || 0, 'pozo', 'pozos')}` : ''],
      ['1.er completamiento', tal && p.comp1 ? fc(p.comp1) : ''], ['Cronograma', p.tipo === 'cronograma' ? `${num(p.ejec)} % ejecutado · fin ${fc(p.fin)}` : ''], ['Ventana de preparación', enVentana ? estado(r.vt.st, r.vt.t) : '']])}
    ${r.al.length ? `<section class="fd-g"><h3>Alertas</h3>${alertasDe(r)}</section>` : ''}
    <section class="fd-g"><h3>Etapas</h3><div class="rt-fe">${ETAPAS.map(s => { const st = EST[r.S[s.k].st] ? r.S[s.k].st : 'na', hay = st !== 'na', cuerpo = `<span class="eti"><b>${s.n}</b>${h(s.t)}</span><b>${h(r.tx[s.k].l)}</b>${hay ? estado(st, EST[st]) : ''}`;
      return hay ? `<button class="${st}" ${abre(r.i, s.k)}>${cuerpo}</button>` : `<div class="na">${cuerpo}</div>`; }).join('')}</div></section>` });
}
function fichaEtapa(r, s, c) {
  const st = r.S[s.k].st, tabla = DET[s.k](r, c.D.hoy), org = s.href && porHref(s.href), o = c.e.dord && c.e.dord.id === `${r.i}|${s.k}` ? c.e.dord : null;
  return ventana({ titulo: `${r.loc} · ${s.t}`, sub: `${r.fr} · ${r.tx[s.k].l}`, insignias: `${estado(st, EST[st] || st)}<span class="ins">${plural(tabla.filas.length, 'registro', 'registros')}</span>`,
    cuerpo: `<p class="rt-bt"><button class="btn" ${abre(r.i)}>${ico('atras')}${h(r.loc)}</button>${org ? `<button class="btn" data-a="origen" data-href="${h(s.href)}">${ico('flecha')}Abrir ${h(org.nombre)}</button>` : ''}</p>
    ${tablaDet(tabla, o, r.i, s.k)}` });
}
export function ficha(d, c) {
  const r = c.D.locs[+d.id], s = d.tipo ? etapaDe(d.tipo) : null;
  if (!r) return '';
  return s && DET[s.k] && r.S[s.k].st !== 'na' ? { html: fichaEtapa(r, s, c), clase: 'ancha' } : { html: fichaLoc(r) };
}

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Ordena la tabla de la ventana abierta y la vuelve a pintar.
  dord: (d, c) => { c.e.dord = { id: `${d.id}|${d.tipo}`, c: +d.c, dir: +d.d || 1 }; const r = ficha(d, c); if (r) c.dialogo(r.html, r.clase); },
  // Va al tablero de origen de la etapa y cierra la ventana.
  origen: (d, c) => { const t = porHref(d.href); c.cerrar(); if (t) c.ir(t.seccion, t.clave); },
};
