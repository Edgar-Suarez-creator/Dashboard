// Ruta al arranque: por locación, el estado de las 11 etapas (compra → campo → preservación → construcción → taladro → AC1 → HC1 → dossier → garantías → IDA → QA).
// Los semáforos, las alertas y la preparación vienen calculados en DATA de la página publicada; aquí se muestran, se filtran y se detallan.
// Inventario de funciones que cumple: inventario/02_ruta_arranque.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles, series } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, ficha as ventana, fechaCorta, masDias, diasEntre, suma, plural, abre, boton, MESES } from '../comun.js';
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
  return { ...D, hoy, base: D.locs.filter(r => r.base), rutaT: D.locs.filter(r => r.ruta && r.S.prog.ini).sort((a, b) => a.S.prog.ini.localeCompare(b.S.prog.ini)) };
}

export const cabecera = c => `<span class="eti" data-tip="${h(FUENTES.map(([k, n]) => `${n} ${fechaFuente(c.D.meta.fuentes[k])}`).join(' · '))}">${ico('reloj')}Actualizado ${h(fechaCorta(c.D.hoy))}</span>${c.clave === T ? `<button class="btn" ${abre('reglas')}>${ico('info')}Reglas y fuentes</button>` : ''}`;

// --- Piezas pequeñas -----------------------------------------------------------------
const estado = (st, t) => `<span class="rt-c ${st}">${h(t)}</span>`;
const barra = (n, cls) => `<span class="bala"><i class="${cls}" style="width:${Math.max(0, Math.min(100, n || 0))}%"></i></span>`;
const prep = n => n == null ? '—' : `<span class="rt-pp">${barra(n, n >= 80 ? '' : n >= 50 ? 'pend' : 'tarde')}<b>${num(n)} %</b></span>`;
const alertasDe = r => `<ul class="rt-als">${r.al.map(a => `<li ${abre(r.i, CAT_ETAPA[a[1]] || '')} ${boton}>${mu(a[0] === 'bad' ? 'acento' : 'pend', a[1])}<span>${h(a[2])}</span></li>`).join('')}</ul>`;
const ley = (...x) => `<span class="rt-ley">${x.join('')}</span>`;
const alClic = (f, k, x) => ({ sel: f[k] === String(x), attr: filtra(T, k, x) });
// Una etapa en la matriz: solo la que bloquea lleva texto, para que se vea de lejos dónde se traba.
const celda = (r, s) => { const st = r.S[s.k].st, t = r.tx[s.k], rot = h(`${r.loc} · ${s.t} · ${EST[st] || EST.na} · ${t.l}`); return st === 'na' || !EST[st] ? '<span class="rt-na">—</span>'
  : `<button class="${st === 'bad' ? 'rt-c bad' : `rt-pt ${st}`}" ${abre(r.i, s.k)} data-tip="${rot}" aria-label="${rot}">${st === 'bad' ? h(t.c) : ''}</button>`; };
// La fecha que manda en la locación: llegada del taladro, fin del cronograma de estaciones o entrega de construcción.
function fechaClave(r) {
  const cs = r.S.cons, p = r.S.prog, tip = [];
  if (p.tipo === 'taladro') tip.push(`${p.taladro.join(', ')}: ${rango(p.ini, p.fin)}`);
  if (p.tipo === 'cronograma') tip.push(`Cronograma de estaciones: fin ${fechaCorta(p.fin)}`);
  if (cs.st !== 'na') tip.push(`Construcción ${cs.done ? 'entregada el' : 'con entrega el'} ${fechaCorta(cs.pron)}`);
  const [f, t] = p.tipo === 'taladro' ? [p.ini, `Taladro${p.fin >= HOY.v && p.dias > 0 ? ` en ${plural(p.dias, 'día', 'días')}` : p.fin < HOY.v ? ' ya pasó' : ' en sitio'}`] : p.tipo === 'cronograma' ? [p.fin, 'Fin del cronograma'] : cs.st !== 'na' ? [cs.pron, cs.done ? 'Obra entregada' : 'Entrega de obra'] : [];
  return t ? `<span class="rt-fk" data-tip="${h(tip.join(' · '))}"><b>${fc(f)}</b><small>${h(t)}</small></span>` : '—';
}
const HOY = { v: '' };

// --- Tablas y filtros ---------------------------------------------------------------
const LOC = { k: 'loc', t: 'Locación', val: r => r.loc, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.loc)}</button><small class="bl">${h(r.fr)}</small>` };
const PREP = { k: 'ready', t: 'Preparación', n: 1, val: r => r.ready, html: r => r.ready == null ? '—' : `${num(r.ready)} %` };
const TAL = { k: 'tal', t: 'Llegada del taladro', val: r => r.S.prog.ini, html: r => r.S.prog.ini ? `<b>${fc(r.S.prog.ini)}</b><small class="bl">${h(r.tx.prog.c)}</small>` : '—' };
const fila = r => `class="clic" ${abre(r.i)}`;
// En campo solo informa e IDA no tiene datos: ninguna traba una locación. Las dos siguen en la ficha.
const TRABAN = ETAPAS.filter(s => !s.off && s.k !== 'inv');
const COLS = [LOC, { k: 'clave', t: 'Fecha clave', val: r => r.clave, html: fechaClave }, PREP,
  { k: 'al', t: 'Alertas', n: 1, val: r => r.nb * 1000 + r.al.length, html: r => `<span data-tip="${h(`${plural(r.nb, 'bloquea', 'bloquean')} el arranque · ${num(r.nw)} de atención`)}">${num(r.al.length)}</span>` },
  ...TRABAN.map(s => ({ k: s.k, t: s.c, clase: 'et', val: r => RANGO[r.S[s.k].st], html: r => celda(r, s) }))];
const COLS_AL = [LOC, TAL,
  { k: 'nb', t: 'Bloquean', n: 1, val: r => r.nb * 1000 + r.al.length, html: r => num(r.nb) },
  { k: 'nw', t: 'Atención', n: 1, val: r => r.nw, html: r => num(r.nw) },
  { k: 'lista', t: 'Condición por resolver', clase: 'ancha', html: r => { const ver = [...r.al].sort((a, b) => (b[0] === 'bad') - (a[0] === 'bad')).slice(0, 4), mas = r.al.length - ver.length;
    return `${alertasDe({ ...r, al: ver })}${mas ? `<button class="enl-f rt-mas" ${abre(r.i)}>${plural(mas, 'alerta más', 'alertas más')}</button>` : ''}`; } }];
const COLS_VT = [LOC,
  { k: 'est', t: 'Acción requerida', val: r => r.vt.r, html: r => mu(TONO[r.vt.st], VT[r.vt.r]) },
  { k: 'dias', t: 'Días disponibles', n: 1, val: r => r.vt.dias, html: r => r.vt.dias == null ? '—' : `<b>${num(r.vt.dias)}</b>` },
  { k: 'ent', t: 'Entrega de obra', val: r => r.S.cons.pron, html: r => { const cs = r.S.cons; return cs.st === 'na' ? '<span class="rt-na">Sin cronograma</span>' : `<b>${fc(cs.pron)}</b><small class="bl">${cs.done ? 'Entregada' : `${num(cs.ejec)} % ejecutado`} · ${v((cs.al || []).join(', '))}</small>`; } },
  { k: 'tal', t: 'Llegada del taladro', val: r => r.S.prog.ini, html: r => r.S.prog.ini ? `<b>${fc(r.S.prog.ini)}</b>${r.S.prog.comp1 ? `<small class="bl">Completa ${fc(r.S.prog.comp1)}</small>` : ''}` : '—' },
  { k: 'eq', t: 'Equipos por llegar', n: 1, val: r => r.S.trk.pend || 0, html: r => `${num(r.S.trk.pend || 0)}<small class="bl">${num(r.S.inv.n || 0)} en campo</small>` }];

// Qué hacer en cada locación según su ventana de preparación (el orden es el de estadoVentana).
const VT = { 1: 'Adelantar la obra', 2: 'Preparar ya', 3: 'Esperar la entrega', 4: 'Llevar los equipos', 5: 'Lista para preparar', 6: 'Entregada, sin taladro', 7: 'Ya se completó', 8: 'El taladro ya pasó' };
const TONO = { bad: 'acento', warn: 'pend', ok: 'on', info: 'gris' };
// Cuándo llega el taladro, por rango de días.
const PLAZO = [['0', 'En sitio', -1e9, 0], ['30', '1 a 30 días', 1, 30], ['90', '31 a 90 días', 31, 90], ['180', '91 a 180 días', 91, 180], ['mas', 'Más de 180', 181, 1e9]];
const plazoDe = r => { const p = r.S.prog; return p.tipo !== 'taladro' || (p.fin && p.fin < HOY.v) ? '' : PLAZO.find(x => p.dias >= x[2] && p.dias <= x[3])[0]; };

function def(c) {
  const D = c.D, e = estadoTabla(c.v, T);
  return {
    id: T, cosa: 'locaciones', titulo: 'Estado por locación', icono: 'tabla', filas: e.f.alc ? D.locs : D.base, por: 15, sinBarra: true, clase: 'rt-mx', cols: COLS, fila, vacio: 'Sin locaciones con este filtro',
    cabecera: ley(mu('acento', 'Bloquea'), mu('pend', 'En curso'), mu('on', 'Listo')),
    filtros: [
      { k: 'fr', t: 'Frente', ops: opciones(D.locs, r => r.fr), test: (r, x) => r.fr === x },
      // Sin elegir nada se ve la ruta del taladro, las estaciones y lo que sigue en construcción.
      { k: 'alc', t: 'Locaciones', ops: [['todas', 'Todas las locaciones'], ['alertas', 'Solo con alertas']], test: (r, x) => x !== 'alertas' || r.al.length > 0 },
      { k: 'tal', t: 'Taladro', ops: opciones(D.locs, r => r.S.prog.tipo === 'taladro' ? r.S.prog.taladro : []), test: (r, x) => r.S.prog.tipo === 'taladro' && r.S.prog.taladro.includes(x) },
      { k: 'ali', t: 'Contratista', ops: opciones(D.locs, r => r.S.cons.al || []), test: (r, x) => (r.S.cons.al || []).includes(x) },
      { k: 'etapa', t: 'Restricción', ops: TRABAN.map(s => [s.k, s.t]), nombre: k => etapaDe(k).t, test: (r, x) => !!r.S[x] && r.S[x].st === 'bad' },
      { k: 'cat', t: 'Alerta de', oculto: true, ops: CATS.map(k => [k, k]), nombre: k => k, test: (r, x) => r.al.some(a => a[1] === x) },
      { k: 'loc', t: 'Locación', oculto: true, ops: opciones(D.locs, r => r.loc), test: (r, x) => r.loc === x },
      { k: 'plazo', t: 'Llegada del taladro', oculto: true, ops: PLAZO.map(p => [p[0], p[1]]), test: (r, x) => plazoDe(r) === x },
      { k: 'vta', t: 'Acción requerida', oculto: true, ops: Object.entries(VT), test: (r, x) => String(r.vt.r) === x },
    ],
    chips: [{ k: 'blo', t: 'Con bloqueo', test: r => r.nb > 0 }],
    busca: r => r.loc,
  };
}

// --- Totales de cada etapa en todo el campo: van en la ventana de reglas y fuentes --------------
function totales(D) {
  const t = D.tot, de = (a, b) => `${num(a)} de ${num(b)}`, por = (a, b) => b ? ` (${Math.round(100 * a / b)} %)` : '';
  const P = {
    trk: `${de(t.trk.rec, t.trk.n)} equipos recibidos · ${plural(t.trk.late, 'tarde o vencido', 'tarde o vencidos')} · ${num(t.trk.pend - t.trk.sc)} por llegar con compra · ${num(t.trk.sc)} sin compra`,
    inv: `${num(t.inv.trk + t.inv.bod)} equipos: ${num(t.inv.trk)} recibidos en sitio según tracking y ${num(t.inv.bod)} en bodega según inventario`,
    pre: `${num(t.pre.n - t.pre.hc1)} equipos en preservación · ${plural(t.pre.venc, 'rutina vencida', 'rutinas vencidas')} · ${plural(t.pre.pend, 'rutina pendiente', 'rutinas pendientes')} · ${num(t.pre.hc1)} ya entregados a operaciones`,
    cons: `${de(t.cons.ok, t.cons.n)} locaciones entregadas · ${num(t.cons.tarde)} con el taladro antes de la entrega`,
    prog: `${num(t.prog.cl)} clústeres en la ruta · ${num(t.prog.activos)} con taladro hoy`,
    ac1: `${de(t.ac1.ok, t.ac1.n)} cerrados${por(t.ac1.ok, t.ac1.n)}`,
    hc1: `${de(t.hc1.ok, t.hc1.n)} entregados${por(t.hc1.ok, t.hc1.n)}`,
    dos: `${de(t.dos.ok, t.dos.n)} entregados o avalados${por(t.dos.ok, t.dos.n)} · ${plural(t.dos.dev, 'devuelto', 'devueltos')} · ${num(t.dos.crit)} en QA crítico`,
    gar: `${plural(t.gar.ab, 'abierta', 'abiertas')} de ${num(t.gar.n)}`,
    ida: 'Por integrar: falta el listado por locación o TAG',
    qa: `Abiertos: ${num(t.qa.ncr)} NCR · ${plural(t.qa.asp, 'aspecto', 'aspectos')} · ${plural(t.qa.sol, 'solicitud técnica', 'solicitudes técnicas')}`,
  };
  return ETAPAS.map(s => [s.href && porHref(s.href) ? `<button class="enl-f" data-a="origen" data-href="${h(s.href)}">${h(s.c)}</button>` : h(s.c), h(P[s.k])]);
}

// --- Pestañas ---------------------------------------------------------------------
const lista4 = rs => rs.slice(0, 12).map(r => r.loc).join(', ') + (rs.length > 12 ? ` y ${num(rs.length - 12)} más` : '');
function matriz(c, d, F, f, x) {
  const cuenta = (rs, k, st) => rs.filter(r => r.S[k].st === st), fe = F('etapa'), fp = F('plazo'), libre = F('blo'), frenadas = libre.filter(r => r.nb);
  const et = TRABAN.map(s => ({ s, b: cuenta(fe, s.k, 'bad'), w: cuenta(fe, s.k, 'warn'), o: cuenta(fe, s.k, 'ok') })).filter(e => e.b.length + e.w.length + e.o.length).sort((a, b) => b.b.length - a.b.length || b.w.length - a.w.length), peor = et[0];
  const viene = x.filter(r => r.nb && r.S.prog.tipo === 'taladro' && r.S.prog.dias > 0).sort((a, b) => a.S.prog.dias - b.S.prog.dias)[0], antes = cuenta(fe, 'cons', 'bad');
  const pz = PLAZO.map(p => { const rs = fp.filter(r => plazoDe(r) === p[0]); return { p, rs, b: rs.filter(r => r.nb) }; }), tope = Math.max(4, ...pz.map(i => i.rs.length)), paso = Math.ceil(tope / 4);
  return `<div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Locaciones con bloqueo', icono: 'alerta', valor: num(frenadas.length), sufijo: `de ${num(libre.length)}`, pie: '<span>Algo impide arrancarlas</span>', sel: !!f.blo, attr: `data-a="tch" data-t="${T}" data-k="blo"` })}
      ${cifra({ titulo: 'Etapa con mayor restricción', icono: 'filtro', valor: peor && peor.b.length ? h(peor.s.c) : '—', pie: `<span>${peor && peor.b.length ? `Bloquea ${plural(peor.b.length, 'locación', 'locaciones')}` : 'Ninguna bloquea'}</span>`, ...(peor && peor.b.length ? alClic(f, 'etapa', peor.s.k) : {}) })}
      ${cifra({ titulo: 'Próxima llegada con bloqueo', icono: 'calendario', valor: viene ? plural(viene.S.prog.dias, 'día', 'días') : '—', pie: viene ? `<span>${h(viene.loc)} · ${fc(viene.S.prog.ini)}</span>` : '<span>Ninguna</span>', attr: viene ? abre(viene.i) : '' })}
      ${cifra({ titulo: 'Taladro previo a la obra', icono: 'llave', valor: num(antes.length), sufijo: antes.length === 1 ? 'locación' : 'locaciones', pie: `<span>${antes.length ? h(lista4(antes)) : 'Ninguna'}</span>`, ...alClic(f, 'etapa', 'cons') })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Locaciones restringidas por etapa', icono: 'filtro', extra: ley(mu('acento', 'Bloquea'), mu('pend', 'En curso'), mu('on', 'Lista')),
      cuerpo: et.length ? barras(et.map(e => ({ etiqueta: e.s.c, valor: e.b.length + e.w.length + e.o.length, partes: [{ valor: e.b.length, tipo: 'acento' }, { valor: e.w.length, tipo: 'suave' }, { valor: e.o.length }], html: `<b>${num(e.b.length)}</b>`, ...alClic(f, 'etapa', e.s.k),
        tip: `${e.s.t}: ${e.b.length ? `bloquea ${lista4(e.b)}` : 'no bloquea a ninguna'} · ${num(e.w.length)} en curso · ${num(e.o.length)} listas` })), { max: Math.max(...et.map(e => e.b.length + e.w.length + e.o.length)) }) : nada('Sin etapas con este filtro') })}
    ${tarjeta({ ancho: 'c5', titulo: 'Días para la llegada del taladro', icono: 'reloj', clase: 'rt-pz', extra: ley(mu('acento', 'Con bloqueo'), mu('gris', 'Total')),
      cuerpo: pz.some(i => i.rs.length) ? series(pz.map(i => ({ etiqueta: i.p[1], valor: i.b.length, antes: i.rs.length, tipo: 'acento', ...alClic(f, 'plazo', i.p[0]), tip: `${i.p[1]}: ${num(i.b.length)} con bloqueo de ${num(i.rs.length)}${i.rs.length ? ` · ${lista4(i.rs)}` : ''}` })), { tope: paso * 4, ticks: [0, 1, 2, 3, 4].map(i => i * paso) }) : nada('Ningún taladro por llegar con este filtro') })}
    ${tarjetaTabla(c.v, d)}`;
}

function alertas(c, F, f, x) {
  const fx = F('cat'), fl = F('loc'), cuenta = (k, sev) => suma(fx, r => r.al.filter(a => a[1] === k && a[0] === sev).length);
  const cats = CATS.map(k => ({ k, b: cuenta(k, 'bad'), w: cuenta(k, 'warn') })).filter(o => o.b + o.w || f.cat === o.k).sort((a, b) => b.b - a.b || b.w - a.w), con = x.filter(r => r.al.length);
  const top = fl.filter(r => r.al.length).sort((a, b) => b.nb - a.nb || b.al.length - a.al.length), ver = top.slice(0, 9), pronto = con.filter(r => ['0', '30', '90'].includes(plazoDe(r))), blo = F('blo');
  return `<div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Alertas que bloquean', icono: 'alerta', valor: num(suma(x, r => r.nb)), pie: '<span>Hay que resolverlas para arrancar</span>' })}
      ${cifra({ titulo: 'Alertas de atención', icono: 'reloj', valor: num(suma(x, r => r.nw)), pie: '<span>Aún no bloquean</span>' })}
      ${cifra({ titulo: 'Locaciones con bloqueo', icono: 'ruta', valor: num(blo.filter(r => r.nb).length), sufijo: `de ${num(blo.length)}`, pie: `<span>${num(blo.filter(r => !r.al.length).length)} sin ninguna alerta</span>`, sel: !!f.blo, attr: `data-a="tch" data-t="${T}" data-k="blo"` })}
      ${cifra({ titulo: 'Bloqueos más urgentes', icono: 'calendario', valor: num(suma(pronto, r => r.nb)), pie: '<span>Taladro en sitio o en 90 días</span>' })}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Alertas por tipo', icono: 'alerta', extra: ley(mu('acento', 'Bloquea'), mu('pend', 'Atención')),
      cuerpo: cats.length ? barras(cats.map(o => ({ etiqueta: o.k, partes: [{ valor: o.b, tipo: 'acento' }, { valor: o.w, tipo: 'suave' }], valor: o.b + o.w, html: `<b>${num(o.b)}</b><small>de ${num(o.b + o.w)}</small>`, tip: `${o.k}: ${plural(o.b, 'alerta bloquea', 'alertas bloquean')} el arranque · ${num(o.w)} de atención`, ...alClic(f, 'cat', o.k) }))) : nada('Sin alertas con este filtro') })}
    ${tarjeta({ ancho: 'c6', titulo: 'Locaciones con más alertas', icono: 'ruta', extra: ley(mu('acento', 'Bloquea'), mu('pend', 'Atención')),
      cuerpo: ver.length ? barras(ver.map(r => ({ etiqueta: r.loc, partes: [{ valor: r.nb, tipo: 'acento' }, { valor: r.nw, tipo: 'suave' }], valor: r.al.length, html: `<b>${num(r.nb)}</b><small>de ${num(r.al.length)}</small>`, tip: `${r.loc}: ${plural(r.nb, 'bloquea', 'bloquean')} · ${num(r.nw)} de atención`, ...alClic(f, 'loc', r.loc) }))) : nada('Sin alertas con este filtro') })}
    ${tarjetaTabla(c.v, { id: 'ruta-al', cosa: 'locaciones', titulo: 'Acciones por locación', icono: 'lista', filas: con, por: 8, sinBarra: true, clase: 'rt-vt rt-al', orden: ['nb', -1], cols: COLS_AL, fila, vacio: 'Sin alertas con este filtro' })}`;
}

const PCT = { max: 100, ticks: [0, 25, 50, 75, 100], fmt: n => `${n} %` };
function programacion(c, F, f, x) {
  const D = c.D, zoom = c.e.zoom === '4' ? '4' : '2', fa = F('ali'), A = (D.tot.prog.aliados || []).filter(a => fa.some(r => (r.S.cons.al || []).includes(a.al)));
  const atraso = a => a.fin && a.pron ? Math.max(0, diasEntre(a.fin, a.pron)) : 0, clicAl = a => alClic(f, 'ali', a.al), peor = [...A].filter(a => !f.ali || a.al === f.ali).sort((a, b) => atraso(b) - atraso(a))[0];
  const falta = a => Math.round(a.prog * 100) - Math.round(a.ejec * 100), tarde = F('etapa').filter(r => r.S.cons.st === 'bad');
  const vivas = x.filter(r => (r.ruta && r.S.prog.ini && !(r.S.prog.fin && r.S.prog.fin < D.hoy)) || (r.S.cons.st !== 'na' && !r.S.cons.done)).sort((a, b) => (a.S.prog.ini || a.S.cons.pron || '9999').localeCompare(b.S.prog.ini || b.S.cons.pron || '9999'));
  const desde = masDias(D.hoy, zoom === '4' ? -30 : -90), hasta = zoom === '4' ? masDias(D.hoy, 120) : finDeMes([D.hoy, ...vivas.flatMap(r => [r.S.cons.pron, r.S.prog.fin])].filter(Boolean).sort().pop());
  const lineas = vivas.map(r => {
    const cs = r.S.cons, p = r.S.prog, bs = [], hitos = [];
    if (cs.st !== 'na') bs.push({ ini: r.cini > cs.pron ? cs.pron : r.cini, fin: cs.pron, texto: '', tipo: `rt-ob ${cs.done ? '' : cs.st === 'bad' ? 'acento' : 'pend'}`, attr: abre(r.i),
      tip: `${r.loc} · obra de ${(cs.al || []).join(', ')}: ${num(cs.ejec)} % · ${cs.done ? 'entregada el' : 'entrega'} ${fechaCorta(cs.pron)}` });
    if (r.ruta && p.ini) {
      bs.push({ ini: p.ini, fin: p.fin || p.ini, texto: '', tipo: 'rt-ta', attr: abre(r.i), tip: `${r.loc} · ${(p.taladro || []).join(', ')}: ${rango(p.ini, p.fin)}${p.comp1 ? ` · 1.er completamiento ${fechaCorta(p.comp1)}` : ''}` });
      if (p.comp1) hitos.push({ f: p.comp1, attr: abre(r.i), tip: `${r.loc} · 1.er completamiento ${fechaCorta(p.comp1)}` });
    }
    return { etiqueta: r.loc, barras: bs, hitos };
  });
  const enVentana = r => r.S.cons.st !== 'na' || (r.ruta && r.S.prog.ini), fv = F('vta').filter(enVentana), ventanas = x.filter(enVentana), dias = F('loc').filter(r => enVentana(r) && r.vt.dias != null).sort((a, b) => a.vt.dias - b.vt.dias);
  const hacer = [1, 2, 3, 4, 5].map(n => ({ n, rs: fv.filter(r => r.vt.r === n) })), obras = x.filter(r => r.S.cons.st !== 'na' && !r.S.cons.done), n2 = fv.filter(r => r.vt.r === 2);
  return `<div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Obras sin entregar', icono: 'llave', valor: num(obras.length), pie: `<span>${obras.length ? `Última entrega ${fc(obras.map(r => r.S.cons.pron).sort().pop())}` : 'Todas entregadas'}</span>` })}
      ${cifra({ titulo: 'Mayor atraso de obra', icono: 'reloj', valor: peor && atraso(peor) ? plural(atraso(peor), 'día', 'días') : '—', pie: `<span>${peor && atraso(peor) ? h(peor.al) : 'Ningún contratista atrasado'}</span>`, ...(peor && atraso(peor) ? clicAl(peor) : {}) })}
      ${cifra({ titulo: 'Taladro previo a la obra', icono: 'alerta', valor: num(tarde.length), pie: `<span>${tarde.length ? h(lista4(tarde)) : 'Ninguna locación'}</span>`, ...alClic(f, 'etapa', 'cons') })}
      ${cifra({ titulo: 'Menos de 30 días', icono: 'calendario', valor: num(n2.length), pie: `<span>${n2.length ? `Para preparar ${h(lista4(n2))}` : 'Para preparar: ninguna'}</span>`, ...alClic(f, 'vta', 2) })}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Avance por contratista', icono: 'equipo', extra: ley(mu('on', 'Ejecutado'), mu('acento', 'Atrasado'), mu('gris', 'Programado')),
      cuerpo: A.length ? barras([...A].sort((a, b) => falta(b) - falta(a) || a.ejec - b.ejec).map(a => { const e = Math.round(a.ejec * 100), p = Math.round(a.prog * 100); return { etiqueta: a.al, valor: e, antes: p, texto: `${num(e)} %`, tipo: e < p ? 'acento' : '', ...clicAl(a), tip: `${a.al} · ${a.alcance || ''} · ejecutado ${num(e)} % · programado ${num(p)} %` }; }), PCT) : nada('Sin contratistas con este filtro') })}
    ${tarjeta({ ancho: 'c6', titulo: 'Días de atraso en la entrega', icono: 'reloj',
      cuerpo: A.length ? barras([...A].sort((a, b) => atraso(b) - atraso(a) || a.al.localeCompare(b.al)).map(a => ({ etiqueta: a.al, valor: atraso(a), cero: true, html: atraso(a) ? `<b>${plural(atraso(a), 'día', 'días')}</b><small>${fc(a.pron)}</small>` : `<b>A tiempo</b><small>${fc(a.fin)}</small>`, tipo: atraso(a) ? 'acento' : '', ...clicAl(a), tip: `${a.al}: fin planeado ${fechaCorta(a.fin)}${a.pron ? ` · pronóstico ${fechaCorta(a.pron)}` : ''}` }))) : nada('Sin contratistas con este filtro') })}
    ${tarjeta({ titulo: 'Obra y taladro por locación', icono: 'calendario', clase: `rt-lt${zoom === '4' ? ' cerca' : ''}`, extra: `${ley(mu('on', 'Obra entregada'), mu('pend', 'Obra en curso'), mu('acento', 'Obra después del taladro'), mu('gris', 'Taladro'), mu('rombo', '1.er completamiento'))}${selector('zoom', zoom, [['2', 'Todo'], ['4', '4 meses']])}`,
      cuerpo: lineas.length ? carriles(lineas, { desde, hasta, hoy: D.hoy }) : nada('Nada pendiente con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Días disponibles por locación', icono: 'reloj', extra: ley(mu('acento', 'Menos de 30 días'), mu('on', '30 días o más')),
      cuerpo: dias.length ? barras(dias.map(r => ({ etiqueta: r.loc, valor: r.vt.dias, cero: true, texto: num(r.vt.dias), tipo: r.vt.dias < 30 ? 'acento' : '', ...alClic(f, 'loc', r.loc), tip: `${r.loc}: ${plural(r.vt.dias, 'día', 'días')} hasta el 1.er completamiento, desde que construcción entrega (o desde hoy, si ya está entregada) · ${r.vt.t}` }))) : nada('Ninguna ventana abierta con este filtro') })}
    ${tarjeta({ ancho: 'c5', titulo: 'Acciones prioritarias', icono: 'lista', clase: 'rt-alta', extra: '<small class="rt-u">Locaciones</small>',
      cuerpo: hacer.some(i => i.rs.length) ? barras(hacer.map(i => ({ etiqueta: VT[i.n], valor: i.rs.length, texto: num(i.rs.length), tipo: i.n < 3 ? 'acento' : i.n < 5 ? 'suave' : '', ...alClic(f, 'vta', i.n), tip: `${VT[i.n]}: ${lista4(i.rs) || 'ninguna'}` }))) : nada('Nada pendiente con este filtro') })}
    ${tarjetaTabla(c.v, { id: 'ruta-vt', cosa: 'locaciones', titulo: 'Preparación por locación', icono: 'lista', filas: ventanas, por: 10, sinBarra: true, clase: 'rt-vt', orden: ['dias', 1], cols: COLS_VT, fila, vacio: 'Sin locaciones con este filtro' })}`;
}

// Reglas de lectura, totales, rutina y fuentes: no salen de un filtro, van en una ventana.
const lista = pares => `<dl class="rt-rg">${pares.map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('')}</dl>`;
function reglas(D) {
  const origen = x => (etapaDe(x) || {}).href || x, grupo = (t, x) => `<section class="fd-g"><h3>${t}</h3>${lista(x)}</section>`;
  const prox = D.rutaT.filter(r => r.S.prog.dias <= 90 && !(r.S.prog.fin && r.S.prog.fin < D.hoy));
  const reunion = prox.length ? `<span class="fichas">${prox.map(r => `<button class="rt-c ${r.nb ? 'bad' : r.nw ? 'warn' : 'ok'}" ${abre(r.i)} data-tip="${h(`${r.loc} · ${r.tx.prog.l} · ${plural(r.nb, 'alerta bloquea', 'alertas bloquean')} · ${num(r.nw)} de atención`)}">${h(r.loc)} · ${h(r.tx.prog.c.toLowerCase())}</button>`).join('')}</span>` : '';
  return ventana({ titulo: 'Reglas y fuentes', sub: `Actualizado ${fechaCorta(D.hoy)} · ${num(D.locs.length)} locaciones`, cuerpo: `
    ${grupo('Criterios de bloqueo del arranque', [['Compra', 'Un equipo llega después del taladro o tiene la ETA vencida'], ['Construcción', 'El taladro llega antes de que el aliado entregue la locación; en curso mientras no esté al 100 %'], ['Preservación', 'Hay rutinas vencidas'],
      ['AC1 y HC1', 'Hay fechas programadas vencidas'], ['Dossier', 'Hay dossieres devueltos o un dossier QA crítico'], ['Garantías', 'Hay garantías abiertas'], ['QA', 'Hay NCR abiertas']])}
    ${grupo('Criterios de lectura', [['Locación', 'Clúster, centro de maniobra o sistema de estación: reúne lo que pasa en los 11 tableros'], ['Preparación', 'Etapas listas sobre las que aplican a la locación; arranca cuando todas están listas'],
      ['Programación', 'Hasta que construcción entregue la locación, con el aliado al 100 %, no se llevan equipos'], ['Días disponibles', 'De esa entrega (o desde hoy, si ya está entregada) al 1.er completamiento del taladro: traslado de equipos, preservación y asistencias técnicas; luego AC1, HC1 y dossier']])}
    ${grupo('Totales de todas las locaciones', totales(D))}
    ${grupo('Fuentes', FUENTES.map(([k, n, o]) => [porHref(origen(o)) ? `<button class="enl-f" data-a="origen" data-href="${h(origen(o))}">${h(n)}</button>` : h(n), h(fechaFuente(D.meta.fuentes[k]))]))}
    ${grupo('Rutina semanal', [['Lunes', 'Actualizar las fuentes (tracking, inventario, preservación, RyC, dossieres, garantías y QA) y regenerar'], ['Reunión', `Revisar las alertas cruzadas de los clústeres que el taladro toca en 90 días o menos${reunion}`], ['Cada alerta', 'Con responsable y fecha en el registro de acciones']])}
    ${grupo('Por integrar', [['IDA', 'RBI / RCM: falta su listado por locación o TAG'], ['Estaciones', 'El reporte consolidado está atrasado; se integra al ponerse al día'], ['TAG único', 'Entre tracking, preservación y garantías, para trazar equipo por equipo']])}` });
}

export function vista(c) {
  HOY.v = c.D.hoy;
  const d = def(c), f = estadoTabla(c.v, T).f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), tab = ['al', 'pg'].includes(c.e.tab) ? c.e.tab : 'mx';
  return `${pestanas('tab', tab, [['mx', 'Restricciones'], ['al', 'Alertas', num(suma(x, r => r.al.length))], ['pg', 'Obra y taladro']])}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'al' ? alertas(c, F, f, x) : tab === 'pg' ? programacion(c, F, f, x) : matriz(c, d, F, f, x)}</div>`;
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
  if (d.id === 'reglas') return { html: reglas(c.D) };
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
