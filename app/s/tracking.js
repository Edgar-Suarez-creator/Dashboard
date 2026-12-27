// Tracking de materiales y equipos: líneas de MR, órdenes de compra (ODB) y cambios frente al corte anterior.
// Lee DATA y PREV de la página publicada del tablero. Inventario de funciones que cumple: inventario/06_tracking.md
import { h, ico, mu, filtra } from '../util.js';
import { barras, partida } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, diasEntre, abre, boton } from '../comun.js';

export const estilos = true;
// Los mismos num, plural y porc de util.js y comun.js, con el formato de números ya construido: una pantalla escribe cientos de cifras.
const NF = [0, 1, 2].map(d => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }));
const num = (n, d = 0) => n == null ? '—' : NF[d].format(n);
const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const porc = (a, b, d = 0) => b ? `${num(100 * a / b, d)} %` : '—';
const T = 'trk', TA = 'trk-a', TC = 'trk-c', TO = 'trk-odb';
export const ETAPAS = ['Planeación PY', 'Planeación PC', 'Planeación ABA', 'En fabricación', 'En tránsito', 'Recibido'];
export const SGF = 'Suma global fija aliado construcción', SAL = 'Suministro aliado de construcción', ETG = [...ETAPAS, SGF, SAL];
// Etapa → nombre corto, qué significa y estado: naranja sin comprar · rayado por llegar · negro recibido · gris aliado.
export const ET = {
  'Planeación PY': ['Planeación PY', 'Sin solped / sin compra', 'acento'], 'Planeación PC': ['Planeación PC', 'En proceso de contratación', 'acento'], 'Planeación ABA': ['Planeación ABA', 'En abastecimiento', 'acento'],
  'En fabricación': ['En fabricación', 'ODB emitida', 'suave'], 'En tránsito': ['En tránsito', 'Despachado', 'suave'], Recibido: ['Recibido', 'En sitio / bodega', ''],
  [SGF]: ['Suma global fija', 'Aliado · ODS', 'gris'], [SAL]: ['Suministro aliado', 'Aliado · contratista', 'gris'],
};
const ETN = { 'Planeación PY': 'Planeación proyecto', 'Planeación PC': 'Planeación precontractual', 'Planeación ABA': 'Planeación de abastecimiento' };
const GRUPOS = [['Ecopetrol · sin comprar', ETAPAS.slice(0, 3)], ['Ecopetrol · comprado', ETAPAS.slice(3)], ['Aliado de construcción', [SGF, SAL]]];
export const LL = ['ETA vencida', '≤30 días', '31–90 días', '>90 días', 'Sin fecha', 'Sin compra', 'Recibido'];
export const OBE = [['VIGENTE', 'Vigente', 'pend'], ['VENCIDA', 'Vencida', 'acento'], ['RECIBIDA PEND. CARGUE SAP', 'Pendiente cargue', 'gris'], ['CERRADA', 'Cerrada', 'on'], ['CANCELADA', 'Cancelada', 'resto']];
export const CRIT = [['alta', 'Alta', 'Fecha requerida vencida'], ['media', 'Media', 'Faltan 90 días o menos'], ['baja', 'Baja', 'Faltan más de 90 días'], ['sin', 'Sin fecha', 'Sin fecha requerida']];
export const FTE = { sin: 'Sin ODB', con: 'Con ODB o en tránsito', ali: 'Aliado de construcción', cob: 'Comprado (con ODB o aliado)' };
const HOJAS = ['Pad Tillavá', 'Troncales Eléctricas', 'Troncales Mecánicas'];
const TIP_REP = 'Mismo ítem de MR (MR, versión, ítem, TAG, área, descripción y cantidad) registrado con otra OC o ítem de OC en el mismo archivo';
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fnum = s => s ? +(s.slice(0, 4) + s.slice(5, 7) + s.slice(8, 10)) : null;
const qs = rs => rs.reduce((t, r) => t + (r.q || 0), 0);
const signo = n => n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
const COL = new Intl.Collator('es', { numeric: true });
const corto = n => n < 1000 ? String(n) : num(n);   // las cuentas de las listas son cientos de números: los pequeños no pasan por el formato

// --- Datos ------------------------------------------------------------------------
// Las líneas vienen por columnas: cols.v[campo][i] es el valor o su posición en el diccionario cols.d[campo].
function porColumnas(C, n) {
  const ks = Object.keys(C.v), out = new Array(n);
  for (let i = 0; i < n; i++) { const o = {}; for (const k of ks) { let v = C.v[k][i]; if (v == null) continue; if (C.d[k]) v = C.d[k][v]; o[k] = v; } out[i] = o; }
  return out;
}
// ID de compra: «ID-1492», «ID1492», «ID 1492» y «1492» son el mismo.
const idDe = x => { const v = String(x.exp || '').trim(), m = /^(?:ID\s*-?\s*(?=\d{3,5}$)|(?=\d{4}$))(\d+)$/i.exec(v); return !v ? 'Sin ID' : m ? 'ID ' + m[1] : v; };
// Anotaciones: un renglón que empieza por día y «/» o «-» abre una nueva; los demás siguen a la anterior.
export const notas = av => { const out = []; String(av || '').split('\n').forEach(l => { if (!l.trim()) return; if (!out.length || /^\W*\d{1,2}\s*[\/\-]/.test(l)) out.push(l); else out[out.length - 1] += '\n' + l; }); return out; };
// El último comentario es el de fecha más reciente: en la celda, las prórrogas van al final aunque sean anteriores. Una fecha posterior al corte es un error de digitación y no cuenta.
const MESC = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, jan: 1, apr: 4, aug: 8, dec: 12 };
const fechaNota = s => { const m = /^\W*(\d{1,2})\s*[\/-]\s*(\d{1,2}|[a-z]{3})[a-z]*\.?\s*[\/-]?\s*(\d{4}|\d{2})\b/.exec(plano(s)); if (!m) return ''; const me = /^\d/.test(m[2]) ? +m[2] : MESC[m[2]]; return me >= 1 && me <= 12 ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${String(me).padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
export const notasDe = (av, corte) => { const ns = notas(av).map((t, i) => ({ t: t.trim(), i, f: fechaNota(t) })), ok = ns.filter(n => n.f && n.f <= corte).sort((x, y) => x.f === y.f ? y.i - x.i : x.f < y.f ? 1 : -1); return ok.length ? ok : ns.reverse(); };
// Último seguimiento: { t: texto, i: posición en la lista de notas, o −1 si no es una nota completa }.
const ultimo = (av, corte) => { const n = notasDe(av, corte)[0]; return n && n.f && n.f <= corte ? n : { t: ultimaFecha(av), i: -1 }; };
// Sin notas con fecha: desde la última fecha del texto seguida de «:» o «.»; si no hay, desde la última fecha.
function ultimaFecha(av) {
  const s = String(av || ''), busca = re => { let m, i = -1; while ((m = re.exec(s))) i = m.index; return i; };
  let i = busca(/\d{1,2}\s*[\/\-]\s*(?:\d{1,2}|[A-Za-zé]{3,4})\.?\s*[\/\-]?\s*\d{2,4}\s*[:.]/g);
  if (i < 0) i = busca(/\d{1,2}\s*[\/\-]\s*(?:\d{1,2}|[A-Za-zé]{3,4})\.?\s*[\/\-]?\s*\d{2,4}/g);
  return (i >= 0 ? s.slice(i) : s).trim();
}
// Posición de cada valor en orden alfabético: así las tablas ordenan números y no comparan 15.000 textos.
function rango(filas, de, k) {
  const m = new Map([...new Set(filas.map(de).filter(v => v != null && v !== ''))].sort(COL.compare).map((v, i) => [v, i + 1]));
  filas.forEach(r => { const v = de(r); r[k] = v == null || v === '' ? null : m.get(v); });
}

// Corte anterior: totales generales (sin duplicadas en los dos cortes) y movimientos de las líneas emparejadas.
function comparar(todas, prev, D, PV) {
  const k1 = x => x.imr ? `${x.m}|${x.mr}|${x.imr}` : null, k2 = x => `${x.m}|${x.mr}|${(x.de || '').slice(0, 90)}|${x.q}`;
  const b1 = new Map(), b2 = new Map(), usada = new Set(), par = new Map(), mete = (b, k, p) => (b.get(k) || b.set(k, []).get(k)).push(p);
  prev.forEach(p => { const a = k1(p); if (a) mete(b1, a, p); mete(b2, k2(p), p); });
  const toma = (cand, x) => { const p = (cand || []).find(q => !usada.has(q)); if (p) { usada.add(p); par.set(x, p); } };
  todas.forEach(x => { const a = k1(x); if (a) toma(b1.get(a), x); });
  todas.forEach(x => { if (!par.has(x)) toma(b2.get(k2(x)), x); });
  const plan = x => x.et.startsWith('Planeación'), EI = e => ETAPAS.indexOf(e);
  const dupAnt = new Set(todas.filter(x => x.dup && par.has(x)).map(x => par.get(x)));
  const N = todas.filter(x => !x.dup), P = prev.filter(p => !p.dup && !dupAnt.has(p));
  const n = (rs, f) => rs.filter(f).length, mr = rs => new Set(rs.map(x => x.m + x.mr)).size, ab = rs => new Set(rs.filter(x => x.odb && x.et !== 'Recibido').map(x => x.m + x.odb)).size;
  const pc = (rs, f) => 100 * n(rs, f) / (rs.length || 1), rec = x => x.et === 'Recibido', en = e => x => x.et === e, venc = x => x.ll === 'ETA vencida';
  const con = f => N.filter(x => { const p = par.get(x); return p && f(x, p); }).map(x => [x, par.get(x)]);
  return {
    ant: PV.corte, act: D.corte,
    // [indicador, anterior, actual, sentido bueno (1 subir, −1 bajar, 0 neutro), destacado, unidad]
    filas: [
      ['Líneas vigentes', P.length, N.length, 0, 1], ['MR', mr(P), mr(N), 0],
      ['% comprado (con ODB o traslado)', pc(P, x => !plan(x)), pc(N, x => !plan(x)), 1, 1, '%'], ['% recibido', pc(P, rec), pc(N, rec), 1, 1, '%'],
      ['Sin compra (planeación PY, PC y ABA)', n(P, plan), n(N, plan), -1], ['En fabricación', n(P, en('En fabricación')), n(N, en('En fabricación')), 0],
      ['En tránsito', n(P, en('En tránsito')), n(N, en('En tránsito')), 0], ['Recibido', n(P, rec), n(N, rec), 1],
      ['Llegada vencida', n(P, venc), n(N, venc), -1, 1], ['ODB abiertas', ab(P), ab(N), 0],
      ['Alertas abiertas', (PV.alertas || []).filter(a => a.abierta).length, (D.alertas || []).filter(a => a.abierta).length, -1],
    ],
    // [título corto, título de la ventana, icono, pares (línea actual, línea anterior)]
    mov: [
      ['Pasaron a recibido', 'Pasaron a recibido', 'visto', con((x, p) => p.et !== 'Recibido' && x.et === 'Recibido')],
      ['Se compraron', 'Se compraron (salieron de planeación)', 'moneda', con((x, p) => plan(p) && !plan(x))],
      ['Avanzaron de etapa', 'Avanzaron de etapa', 'flecha', con((x, p) => EI(x.et) > EI(p.et))],
      ['Retrocedieron de etapa', 'Retrocedieron de etapa', 'atras', con((x, p) => EI(x.et) < EI(p.et))],
      ['Llegada más tarde', 'La fecha de llegada se corrió más tarde', 'reloj', con((x, p) => x.et !== 'Recibido' && p.eta && x.eta && x.eta > p.eta)],
      ['Llegada adelantada', 'La fecha de llegada se adelantó', 'rayo', con((x, p) => x.et !== 'Recibido' && p.eta && x.eta && x.eta < p.eta)],
      ['Cambiaron de subproyecto', 'Cambiaron de subproyecto (renombre)', 'ruta', con((x, p) => p.sp !== x.sp)],
      ['Líneas nuevas', 'Líneas nuevas', 'mas', N.filter(x => !par.has(x)).map(x => [x, null])],
      ['Ya no están', 'Líneas que ya no están', 'x', prev.filter(p => !usada.has(p)).map(p => [null, p])],
    ],
  };
}

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), D = constante(html, 'DATA');
  let PV = null;
  try { PV = constante(html, 'PREV'); } catch (e) { /* sin corte anterior */ }
  const todas = porColumnas(D.cols, D.n), L = todas.filter(x => !x.dup);   // las líneas duplicadas se cuentan una vez: quedan fuera de todo
  const odb = D.odb || [], porClave = new Map(), grupos = new Map(), mrs = new Map();
  odb.forEach((o, i) => {
    o.i = i; o.k = `${o.mod}|${o.odb}`; const u = ultimo(o.avance, D.hoy); o.ult = u.t; o.iu = u.i; o.nn = notas(o.avance).length; o.lin = [];
    o.ab = o.n_ab > 0 || (o.est !== 'CERRADA' && o.est !== 'CANCELADA');   // ODB principal: con líneas pendientes o sin cerrar
    o.ei = Math.max(0, OBE.findIndex(e => e[0] === o.est)); o.bq = plano([o.odb, o.tipo, o.prov, o.sp, o.mod, o.insp, o.avance].join(' '));
    o.n_ent = fnum(o.f_ent); o.n_req = fnum(o.f_req); o.n_proy = fnum(o.f_proy);
    porClave.set(o.k, o);
  });
  // Principales ODB: las abiertas, de la más atrasada a la menos atrasada.
  const podb = odb.filter(o => o.ab).sort((a, b) => (a.dv ?? 9e9) - (b.dv ?? 9e9)), provDe = {};
  podb.forEach(o => { provDe[o.odb] = provDe[o.odb] || o.prov; });
  const indice = (m, k) => m.get(k) ?? m.set(k, m.size).get(k);
  L.forEach((x, i) => {
    x.i = i; x.idc = idDe(x); x.gs = x.fs || x.et; x.eti = ETAPAS.indexOf(x.et); x.gsi = ETG.indexOf(x.gs); x.lli = LL.indexOf(x.ll);
    x.fte = x.fs ? 'ali' : x.et.startsWith('Planeación') ? 'sin' : 'con';
    x.o = x.odb ? porClave.get(`${x.m}|${x.odb}`) : undefined; x.pok = x.o && x.o.ab ? x.odb : '';
    if (x.o) x.o.lin.push(x);
    x.mrk = indice(mrs, `${x.m}|${x.mr}`); x.g = indice(grupos, `${x.sp}|${x.mr}|${x.ti || x.de || ''}`);
    x.frq = x.fre || x.frp; x.n_frq = fnum(x.frq); x.n_eta = fnum(x.eta) || 0;   // sin fecha de llegada, primero
    x.bq = plano(`${x.mr} ${x.odb || ''} ${x.tag || ''} ${x.de || ''} ${x.ti || ''} ${x.pv || ''} ${x.loc || ''}`);
  });
  rango(L, x => x.mr, 'o_mr'); rango(L, x => x.de || x.ti, 'o_de'); rango(L, x => x.eq || x.es, 'o_es'); rango(L, x => x.odb, 'o_odb');
  rango(odb, o => o.odb, 'o_odb'); rango(odb, o => o.tipo, 'o_tipo'); rango(odb, o => o.sp, 'o_sp');
  const ids = [...new Set(L.map(x => x.idc))].sort((a, b) => (a === 'Sin ID') - (b === 'Sin ID') || b.startsWith('ID ') - a.startsWith('ID ') || COL.compare(a, b));
  return { hoy: D.hoy, corte: D.corte, generado: D.generado, archivos: (D.fuentes || []).length, dup: todas.length - L.length, L, odb, porClave, podb, provDe, ids,
    mods: ['M3', 'M4', 'M5'].filter(m => L.some(x => x.m === m)), hojas: HOJAS.filter(s => L.some(x => x.sp === s)), cmp: PV ? comparar(todas, porColumnas(PV.cols, PV.n), D, PV) : null };
}

export const cabecera = c => {
  const D = c.D;
  return `<span class="eti" data-tip="${h(`${num(D.L.length)} líneas vigentes de ${D.archivos} archivos${D.dup ? ` · ${num(D.dup)} líneas duplicadas contadas una vez` : ''} · hojas GENERAL, ESTADO ODB y ALERTAS · datos generados ${D.generado} · fuente: archivos de tracking GyQ (Exteriores / Estaciones)`)}">${ico('reloj')}Corte ${h(fechaCorta(D.corte))}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;
};

// --- Filtros ----------------------------------------------------------------------
// Las listas de la barra. `de` da el valor de la línea; `fijo`, el orden de las opciones (sin él, de más a menos líneas).
const FIL = [
  { k: 'm', t: 'Módulo', de: r => r.m, fijo: D => D.mods },
  { k: 'sp', t: 'Subproyecto', de: r => r.sp },
  { k: 'es', t: 'Especialidad', de: r => r.es },
  { k: 'et', t: 'Etapa', de: r => r.et, fijo: () => ETAPAS },
  { k: 'pv', t: 'Proveedor', de: r => r.pv || '—' },
  { k: 'id', t: 'ID de compra', de: r => r.idc, fijo: D => D.ids },
  { k: 'po', t: 'Principales ODB', de: r => r.pok, fijo: D => [...new Set(D.podb.map(o => o.odb))], rot: (v, D) => D.provDe[v] ? `${v} · ${D.provDe[v]}` : v },
  // Estos dos solo se ponen con un clic en una cifra o en una gráfica; puestos, aparecen en la barra para poder quitarlos.
  { k: 'gs', t: 'Etapa del reporte', oculto: true, de: r => r.gs, fijo: () => ETG, rot: v => (ET[v] || [v])[0] },
  { k: 'fte', t: 'Suministro', oculto: true, de: r => r.fte, fijo: () => Object.keys(FTE), rot: v => FTE[v] || v, test: (r, v) => v === 'cob' ? r.fte !== 'sin' : r.fte === v },
  // Interruptor de la barra.
  { k: 'venc', t: 'Llegada vencida', chip: true, oculto: true, de: () => '', test: r => r.lli === 0 },
];
FIL.forEach(x => { x.test = x.test || ((r, v) => x.de(r) === v); });

// Una sola pasada por las líneas: de cada una queda qué filtros no cumple (un bit por filtro puesto y otro por la búsqueda).
// Con eso salen las filas de la pantalla, las de cada gráfica (sin su propio filtro) y las opciones de cada lista con su cuenta.
function calc(c) {
  const D = c.D, L = D.L, e = estadoTabla(c.v, T), act = FIL.filter(x => e.f[x.k]), vals = act.map(x => String(e.f[x.k]));
  const q = plano(e.q).trim().split(/\s+/).filter(Boolean), QB = 1 << act.length, n = L.length, mask = new Uint16Array(n), x = [];
  for (let i = 0; i < n; i++) {
    const r = L[i]; let m = 0;
    for (let j = 0; j < act.length; j++) if (!act[j].test(r, vals[j])) m |= 1 << j;
    for (let j = 0; j < q.length; j++) if (!r.bq.includes(q[j])) { m |= QB; break; }
    mask[i] = m; if (!m) x.push(r);
  }
  const memo = {};
  const F = (...salvo) => {
    let bits = 0;
    salvo.forEach(k => { const j = act.findIndex(a => a.k === k); if (j >= 0) bits |= 1 << j; });
    return !bits ? x : memo[bits] || (memo[bits] = L.filter((r, i) => !(mask[i] & ~bits)));
  };
  return { e, f: e.f, q: e.q, x, F, mask, act, QB };
}

// Definición de la tabla de líneas y de la barra de filtros. Cada lista ofrece solo los valores que quedan con los demás filtros, con su número de líneas.
function def(c, K) {
  const D = c.D, L = D.L, vis = FIL.filter(x => !x.oculto), cu = new Map(FIL.map(x => [x.k, new Map()])), bit = new Map(K.act.map((a, j) => [1 << j, a]));
  const suma = (x, r) => { const v = x.de(r); if (v !== '') { const m = cu.get(x.k); m.set(v, (m.get(v) || 0) + 1); } };
  for (let i = 0; i < L.length; i++) { const m = K.mask[i]; if (!m) for (const x of vis) suma(x, L[i]); else if (bit.has(m) && !bit.get(m).oculto) suma(bit.get(m), L[i]); }
  const filtros = FIL.filter(x => !x.chip).map(x => {
    const m = cu.get(x.k), rot = v => x.rot ? x.rot(v, D) : v;
    const vs = x.oculto ? x.fijo(D) : x.fijo ? x.fijo(D).filter(v => m.get(v)) : [...m.keys()].sort((a, b) => m.get(b) - m.get(a) || COL.compare(a, b));
    return { k: x.k, t: x.t, oculto: x.oculto, test: x.test, nombre: rot, ops: vs.map(v => [v, x.oculto ? rot(v) : `${rot(v)} (${corto(m.get(v))})`]) };
  });
  const hojas = D.hojas.map(s => `<button class="chip" aria-pressed="${K.f.sp === s}" ${filtra(T, 'sp', s)}>${h(s)}</button>`).join('');
  const com = K.f.po ? `<button class="chip" ${abre(K.f.po, 'com')}>${ico('chat')}Comentarios de la ODB</button>` : '';
  // La búsqueda ya se resolvió en `calc`: a la tabla se le entrega su resultado, sin volver a comparar 15.000 textos.
  const hallada = r => (K.mask[r.i] & K.QB ? '' : K.q);
  return { id: T, cosa: 'líneas', titulo: 'Detalle de líneas', icono: 'lista', filas: L, por: 25, sinBarra: true, orden: ['eta', 1], cols: COLS, filtros, chips: FIL.filter(x => x.chip).map(x => ({ k: x.k, t: x.t, test: x.test })), busca: hallada, fila: r => `class="clic" ${abre(r.i)}`, antes: hojas, mini: hojas, extra: com };
}

// --- Insignias y celdas -------------------------------------------------------------
const insEtapa = r => {
  const [nom, , tipo] = ET[r.gs] || [r.gs, '', 'gris'];
  return tipo === 'acento' ? `<span class="ins e-INDETERMINADA">${h(nom)}</span>` : tipo === 'suave' ? `<span class="ins t-pend">${h(nom)}</span>` : tipo === '' ? `<span class="ins e-ELEGIBLE">${ico('ok')}${h(nom)}</span>`
    : `<span class="ins" data-tip="${h(r.gs)} · no lleva ODB de Ecopetrol">${h(nom)}</span>`;
};
const insLlegada = r => r.ll === 'ETA vencida' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Llegada vencida</span>` : r.lli > 0 && r.lli < 4 ? `<span class="ins t-pend">${h(r.ll)}</span>` : r.ll === 'Sin fecha' ? '<span class="ins e-DUPLICADA">Sin fecha</span>' : h(r.ll || '—');
const insOdb = o => { const t = (OBE.find(e => e[0] === o.est) || [0, o.est || '—'])[1]; return o.est === 'VENCIDA' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}${t}</span>` : o.est === 'VIGENTE' ? `<span class="ins t-pend">${t}</span>` : o.est === 'CERRADA' ? `<span class="ins e-ELEGIBLE">${ico('ok')}${t}</span>` : o.est === 'CANCELADA' ? `<span class="ins e-NO_CUMPLE">${t}</span>` : `<span class="ins">${h(t)}</span>`; };
const insCrit = k => k === 'alta' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Alta</span>` : k === 'media' ? '<span class="ins t-pend">Media</span>' : k === 'baja' ? '<span class="ins">Baja</span>' : '<span class="ins e-DUPLICADA">Sin fecha</span>';
const marcaRep = r => r.rep ? `<span class="ins min" data-tip="${TIP_REP}"><i></i>MR en varias OC</span>` : '';
const cant = r => `${num(r.q, 1)} <small>${h(r.u)}</small>`;
const dosR = (t, tope = 0) => t ? `<span class="trk-2l" data-tip="${h(tope ? String(t).slice(0, tope) : t)}">${h(tope ? String(t).slice(0, tope) : t)}</span>` : '—';
const enlOdb = r => !r.odb ? '—' : r.o ? `<button class="enl-f" ${abre(r.o.k, 'odb')}>${h(r.odb)}</button>` : h(r.odb);
const prov = r => r.pv || (r.fs ? 'Aliado construcción' : '');

const COLS = [
  { k: 'mr', t: 'MR', clase: 'trk-mr', val: r => r.o_mr, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.mr)}</button><small class="bl">${h(r.m)} · ${h(r.sp)}${marcaRep(r)}</small>` },
  { k: 'de', t: 'Descripción', clase: 'ancha', val: r => r.o_de, html: r => `${dosR(r.de || r.ti)}<small class="bl">${h(r.eq || r.es)}</small>` },
  { k: 'q', t: 'Cant.', n: 1, val: r => r.q, html: cant },
  { k: 'et', t: 'Etapa', val: r => r.gsi, html: insEtapa },
  { k: 'odb', t: 'ODB', val: r => r.o_odb, html: r => `${enlOdb(r)}${prov(r) ? `<small class="bl trk-1l" data-tip="${h(prov(r))}">${h(prov(r))}</small>` : ''}` },
  { k: 'fre', t: 'Requerida', val: r => r.n_frq, html: r => h(fechaCorta(r.frq)) },
  // El estado de llegada solo se escribe cuando dice algo que la etapa no dice: vencida, por llegar o sin fecha.
  { k: 'eta', t: 'Llegada', val: r => r.n_eta, html: r => `${h(fechaCorta(r.eta))}${r.lli >= 0 && r.lli < 5 ? `<small class="bl">${insLlegada(r)}</small>` : ''}` },
];
const COLS_O = [
  { k: 'odb', t: 'ODB', val: o => o.o_odb, html: o => `<button class="enl-f" ${abre(o.k, 'odb')}>${h(o.odb)}</button>${o.eq ? ' <span class="ins">Equipo</span>' : ''}<small class="bl">${h(o.mod)} · ${h(o.sp)}</small><small class="bl">${num(o.n_ab)} de ${plural(o.n, 'línea pend.', 'líneas pend.')}</small>` },
  { k: 'tipo', t: 'Material / equipo', clase: 'ancha', val: o => o.o_tipo, html: o => `${dosR(o.tipo)}<small class="bl">${h(o.prov)}</small>` },
  { k: 'est', t: 'Estado', val: o => o.ei, html: o => `${insOdb(o)}${o.insp ? `<small class="bl" data-tip="Inspección">${h(o.insp)}</small>` : ''}` },
  { k: 'f_req', t: 'Requerida', val: o => o.n_req, html: o => `${h(fechaCorta(o.f_req))}${o.f_ent ? `<small class="bl" data-tip="Fecha de entrega pactada en la ODB">ODB ${h(fechaCorta(o.f_ent))}</small>` : ''}` },
  { k: 'dv', t: 'Desviación', val: o => o.dv, html: o => `${o.dv == null ? '—' : `<b class="${o.dv < 0 ? 'mal' : ''}" data-tip="Fecha requerida − fecha proyectada${o.dv < 0 ? ': llega después de lo requerido' : ''}">${signo(o.dv)} d</b>`}${o.f_proy ? `<small class="bl" data-tip="Fecha proyectada">proy. ${h(fechaCorta(o.f_proy))}</small>` : ''}` },
  { k: 'p_prod', t: 'Producción', val: o => o.p_prod, html: o => o.p_prod == null ? '—' : `<span class="trk-av"><i style="width:${Math.max(0, Math.min(100, o.p_prod))}%"></i></span>${num(o.p_prod)} %<small class="bl" data-tip="${avances(o, ' · ')}">${[['Ing.', o.p_ing], ['Compras', o.p_mat], ['Ensayos', o.p_ens]].filter(z => typeof z[1] === 'number').map(z => `${z[0]} ${num(z[1])}`).join(' · ')}</small>` },
  { k: 'ult', t: 'Último seguimiento', clase: 'ancha', html: o => `${dosR(o.ult, 260)}${o.avance ? `<button class="btn mini trk-cm" ${abre(o.k, 'com')}>${ico('chat')}${plural(o.nn, 'comentario', 'comentarios')}</button>` : ''}` },
];
const avances = (o, sep) => [['Ingeniería', o.p_ing], ['Compras', o.p_mat], ['Fabricación', o.p_prod], ['Ensayos', o.p_ens]].filter(z => z[1] != null && z[1] !== '').map(([t, v]) => `${t} ${typeof v === 'number' ? `${num(v)} %` : h(v)}`).join(sep);
const ETC = { 'Planeación PY': 'Proyecto', 'Planeación PC': 'Precontractual', 'Planeación ABA': 'Abastecimiento' };
const COLS_A = [
  { k: 'crit', t: 'Criticidad', val: g => CRIT.findIndex(z => z[0] === g.c), html: g => insCrit(g.c) },
  { k: 'mr', t: 'Documento de ingeniería', clase: 'trk-mr', val: g => g.mr, html: g => `<button class="enl-f" ${abre(g.id, 'gru')}>${h(g.mr)}</button><small class="bl">${h(g.sp)}</small>` },
  { k: 'ti', t: 'Material sin fuente de suministro', clase: 'ancha', val: g => g.ti, html: g => `${dosR(g.ti)}<small class="bl">${num(g.q)} ${h(g.un)} · ${plural(g.n, 'línea', 'líneas')}</small>` },
  { k: 'et', t: 'Etapa de planeación', val: g => g.eti, html: g => `<span data-tip="${h(ETN[g.et] || g.et)}">${h(ETC[g.et] || g.et)}</span>` },
  { k: 'std', t: 'STD', val: g => g.st, html: g => h(g.st || '—') },
  { k: 'fre', t: 'Requerida', val: g => g.fre, html: g => `${h(fechaCorta(g.fre))}${g.d == null ? '' : `<small class="bl${g.d < 0 ? ' mal' : ''}" data-tip="Días restantes frente a la fecha requerida por el proyecto">${g.d < 0 ? `hace ${plural(-g.d, 'día', 'días')}` : `en ${plural(g.d, 'día', 'días')}`}</small>`}` },
  { k: 'av', t: 'Avance en abastecimiento', clase: 'ancha', html: g => dosR(g.av, 230) },
];
const COLS_C = [
  { k: 'sp', t: 'Subproyecto', val: g => g.sp, html: g => h(g.sp) },
  { k: 'mr', t: 'Documento (MR)', val: g => g.mr, html: g => `<button class="enl-f" ${abre(g.id, 'sbt')}>${h(g.mr)}</button>` },
  { k: 'ti', t: 'Material', clase: 'ancha', val: g => g.ti, html: g => dosR(g.ti) },
  { k: 'q', t: 'Cant.', n: 1, val: g => g.q, html: g => `${num(g.q)} <small>${h(g.un)}</small>` },
  { k: 'et', t: 'Estado', val: g => g.gsi, html: g => insEtapa(g) },
  { k: 'odb', t: 'ODB / traslado', val: g => g.od, html: g => h(g.od || '—') },
  { k: 'eta', t: 'Llegada', val: g => g.eta, html: g => h(fechaCorta(g.eta)) },
];

// --- Agrupaciones --------------------------------------------------------------------
const esSbt = r => r.adq === 'TRANSFERENCIA' && r.et !== 'Recibido';
// A. Materiales sin comprar: líneas en planeación (no del aliado) por etapa, subproyecto, MR y material.
export function sinComprar(x, hoy) {
  const m = new Map();
  for (const r of x) if (r.fte === 'sin') {
    const id = `${r.eti}-${r.g}`; let g = m.get(id);
    if (!g) m.set(id, g = { id, sp: r.sp, et: r.et, eti: r.eti, mr: r.mr, ti: r.ti || r.de || '', q: 0, n: 0, u: new Set(), std: new Set(), fre: null, av: '' });
    g.q += r.q || 0; g.n++; if (r.u) g.u.add(r.u); if (r.exp) g.std.add(r.exp);
    const fx = r.frp || r.fre || r.eta; if (fx && (!g.fre || fx < g.fre)) g.fre = fx;
    if (!g.av && r.opc) g.av = r.opc;
  }
  const gs = [...m.values()];
  gs.forEach(g => { g.d = g.fre ? diasEntre(hoy, g.fre) : null; g.c = g.d == null ? 'sin' : g.d < 0 ? 'alta' : g.d <= 90 ? 'media' : 'baja'; g.un = [...g.u].join('/'); g.st = [...g.std].join(', '); });
  return gs.sort((a, b) => a.eti - b.eti || (a.d ?? 9e9) - (b.d ?? 9e9) || (a.mr < b.mr ? -1 : a.mr > b.mr ? 1 : 0));
}
// C. Transferencias (SBT) sin recibir, por subproyecto, MR y material.
export function transferencias(x) {
  const m = new Map();
  for (const r of x) if (esSbt(r)) {
    let g = m.get(r.g);
    if (!g) m.set(r.g, g = { id: r.g, sp: r.sp, mr: r.mr, ti: r.ti || r.de || '', q: 0, u: new Set(), gs: r.gs, gsi: r.gsi, odb: new Set(), eta: null });
    g.q += r.q || 0; if (r.u) g.u.add(r.u); if (r.odb) g.odb.add(r.odb); if (r.eta && (!g.eta || r.eta < g.eta)) g.eta = r.eta;
  }
  const gs = [...m.values()];
  gs.forEach(g => { g.un = [...g.u].join('/'); g.od = [...g.odb].join(', '); });
  return gs;
}
// Las ODB que aparecen en las líneas, en el orden del archivo.
const odbDe = x => { const s = new Set(); for (const r of x) if (r.o) s.add(r.o); return [...s].sort((a, b) => a.i - b.i); };
function defOdb(c, O) {
  const alc = c.e.alc || 'ab', filas = alc === 'todas' ? O : O.filter(alc === 'pend' ? o => o.n_ab > 0 : o => o.ab), hay = new Set(filas.map(o => o.est));
  return { id: TO, cosa: 'ODB', titulo: 'Órdenes de compra', icono: 'doc', filas, por: 25, orden: ['dv', 1], cols: COLS_O, busca: o => o.bq, fila: o => `class="clic" ${abre(o.k, 'odb')}`,
    vacio: 'No hay ODB con este filtro',
    filtros: [{ k: 'est', t: 'Estado', ops: OBE.filter(e => hay.has(e[0])).map(e => [e[0], e[1]]), nombre: v => (OBE.find(e => e[0] === v) || [0, v])[1], test: (o, v) => o.est === v },
      { k: 'cl', t: 'Clase', ops: [['eq', 'De equipo'], ['mt', 'De material']], test: (o, v) => !!o.eq === (v === 'eq') }] };
}

// --- Pestañas ---------------------------------------------------------------------
const leyenda = `${mu('acento', 'Sin comprar')}${mu('pend', 'Por llegar')}${mu('on', 'Recibido')}${mu('gris', 'Aliado')}`;
// Barra partida cuyos tramos son botones.
const tramos = partes => { const t = partes.reduce((s, p) => s + p.valor, 0) || 1; return `<div class="gpa">${partes.filter(p => p.valor > 0).map(p => `<i class="${p.clase}" style="flex:${(p.valor / t * 100).toFixed(2)}" data-tip="${h(p.tip)}" ${p.attr} ${boton}></i>`).join('')}</div>`; };

function resumen(c, K, d, O) {
  const x = K.x, f = K.f, xf = K.F('fte'), s = { tot: 0, sin: 0, nsin: 0, con: 0, ncon: 0, ali: 0, sgf: 0 };
  for (const r of xf) { const q = r.q || 0; s.tot += q; if (r.fte === 'sin') { s.sin += q; s.nsin++; } else if (r.fte === 'con') { s.con += q; s.ncon++; } else { s.ali += q; if (r.gs === SGF) s.sgf += q; } }
  const pe = rs => { const m = new Map(); for (const r of rs) m.set(r.gs, (m.get(r.gs) || 0) + (r.q || 0)); return m; };
  const tot = qs(x), ex = pe(x), xg = K.F('gs'), eg = xg === x ? ex : pe(xg), totG = xg === x ? tot : qs(xg), v = (m, k) => m.get(k) || 0;
  const porLlegar = v(ex, 'En fabricación') + v(ex, 'En tránsito'), plan = ETAPAS.slice(0, 3).reduce((t, k) => t + v(ex, k), 0), ali = v(ex, SGF) + v(ex, SAL);
  const ab = O.filter(o => o.est !== 'CERRADA' && o.est !== 'CANCELADA').length, est = OBE.map(([k, t, cl]) => ({ k, t, cl, n: O.filter(o => o.est === k).length })).filter(z => z.n);
  const etapas = ETG.filter(k => ETAPAS.includes(k) || v(eg, k));
  const pct = (a, b) => porc(a, b, 1);

  // Líneas y MR por módulo, sin el filtro de módulo, para que el elegido se vea junto a los demás.
  const pm = new Map(); for (const r of K.F('m')) pm.set(r.m, (pm.get(r.m) || 0) + 1);
  const mods = c.D.mods.filter(m => pm.get(m)).map((m, i) => ({ m, n: pm.get(m), cl: ['on', 'gris', 'resto'][i % 3] })), nmr = new Set(x.map(r => r.mrk)).size;
  const parte = (k, cl, t, sub, q) => `<li class="${f.fte === k ? 'sel' : ''}" ${filtra(T, 'fte', k)} ${boton}><i class="${cl}"></i><span>${t}<small>${sub}</small></span><b>${num(q)}</b><em>${pct(q, s.tot)}</em></li>`;

  return `
    <section class="hero c5">
      <header><span class="hero-ic">${ico('caja')}</span><div><span class="eti">Cobertura de materiales comprados</span></div>
        <span class="hero-i"><span class="ins">${num(s.tot)} unidades</span></span></header>
      <p class="xl${f.fte === 'cob' ? ' sel' : ''}" ${filtra(T, 'fte', 'cob')} ${boton} data-tip="(Cantidades con ODB + cantidades del aliado) / total de cantidades">${s.tot ? num(100 * (s.con + s.ali) / s.tot, 2) : '—'}<small class="suf">% comprado</small></p>
      ${partida([{ valor: s.sin, clase: 'acento', tip: `Sin ODB: ${num(s.sin)}` }, { valor: s.con, clase: 'on', tip: `Con ODB o en tránsito: ${num(s.con)}` }, { valor: s.ali, clase: 'gris', tip: `Aliado de construcción: ${num(s.ali)}` }])}
      <ul class="des">
        ${parte('sin', 'acento', 'Sin ODB', `Ecopetrol · ${plural(s.nsin, 'línea', 'líneas')} en planeación`, s.sin)}
        ${parte('con', 'on', 'Con ODB o en tránsito', `Ecopetrol · ${plural(s.ncon, 'línea', 'líneas')}`, s.con)}
        ${parte('ali', 'gris', 'Aliado de construcción', `Suma global fija ${num(s.sgf)} · suministro ${num(s.ali - s.sgf)}`, s.ali)}
      </ul>
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'MR emitidas', icono: 'doc', valor: num(nmr), sufijo: 'MR', attr: 'data-a="lineas"',
        grafico: tramos(mods.map(z => ({ valor: z.n, clase: z.cl, tip: `${z.m}: ${num(z.n)} líneas`, attr: filtra(T, 'm', z.m) }))),
        pie: mods.map(z => `<button class="mu" aria-pressed="${f.m === z.m}" ${filtra(T, 'm', z.m)}><i class="${z.cl}"></i>${h(z.m)} · ${plural(z.n, 'línea', 'líneas')}</button>`).join('') })}
      ${cifra({ titulo: 'Total de cantidades en MR', icono: 'barras', valor: num(tot), sufijo: 'un.', attr: 'data-a="lineas"', tip: 'Suma de cantidades de las líneas',
        grafico: partida([{ valor: plan, clase: 'acento', tip: `Sin comprar: ${num(plan)}` }, { valor: porLlegar, clase: 'pend', tip: `Por llegar: ${num(porLlegar)}` }, { valor: v(ex, 'Recibido'), clase: 'on', tip: `Recibido: ${num(v(ex, 'Recibido'))}` }, { valor: ali, clase: 'gris', tip: `Aliado: ${num(ali)}` }]),
        pie: `${mu('acento', `Sin comprar ${pct(plan, tot)}`)}${mu('pend', `Por llegar ${pct(porLlegar, tot)}`)}${mu('on', `Recibido ${pct(v(ex, 'Recibido'), tot)}`)}${mu('gris', `Aliado ${pct(ali, tot)}`)}` })}
      ${cifra({ titulo: 'ODB', icono: 'lista', valor: num(O.length), sufijo: O.length ? `· ${ab === 1 ? '1 abierta' : `${num(ab)} abiertas`}` : 'ODB asignadas',
        grafico: tramos(est.map(z => ({ valor: Math.max(z.n, O.length * .06), clase: z.cl, tip: `${z.t}: ${num(z.n)}`, attr: `data-a="odbest" data-est="${h(z.k)}"` }))),
        pie: est.map(z => `<button class="mu" data-a="odbest" data-est="${h(z.k)}"><i class="${z.cl}"></i>${z.t} ${num(z.n)}</button>`).join('') })}
    </div>
    ${tarjeta({ ancho: 'c4', titulo: 'Cantidades por etapa', icono: 'barras', cuerpo: xg.length ? `${barras(etapas.map(k => ({ etiqueta: ET[k][0], valor: v(eg, k), cero: true, tipo: ET[k][2], html: `<b>${num(v(eg, k))}</b><small>${pct(v(eg, k), totG)}</small>`,
        tip: `${k} · ${ET[k][1]}: ${num(v(eg, k))} (${pct(v(eg, k), totG)})`, sel: f.gs === k, attr: filtra(T, 'gs', k) })))}<p class="fichas ley">${leyenda}</p>` : nada() })}
    ${tarjeta({ ancho: 'c8', titulo: 'Material por etapa', icono: 'tabla', extra: '<span class="eti">cantidades · % de la especialidad</span>', cuerpo: matrizEtapas(K.F('es', 'gs'), f) })}
    ${tarjetaTabla(c.v, { ...d, filas: x, busca: () => K.q, cabecera: `<span class="eti">${plural(x.length, 'línea', 'líneas')} · ${num(tot)} unidades</span>` })}`;
}

// Matriz especialidad × etapa, en cantidades. La intensidad sube con la cantidad dentro de su columna.
function matrizEtapas(rs, f) {
  if (!rs.length) return nada('Sin líneas con este filtro');
  const M = new Map(), hay = new Set(), tc = new Map(); let tot = 0;
  for (const r of rs) { const g = r.es || '—', q = r.q || 0; let m = M.get(g); if (!m) M.set(g, m = { t: 0 }); m[r.gs] = (m[r.gs] || 0) + q; m.t += q; tc.set(r.gs, (tc.get(r.gs) || 0) + q); tot += q; hay.add(r.gs); }
  const filas = [...M.keys()].sort(COL.compare), gr = GRUPOS.map(([t, es]) => [t, es.filter(e => hay.has(e))]).filter(z => z[1].length), cols = gr.flatMap(z => z[1]);
  const mx = new Map(cols.map(e => [e, Math.max(1, ...filas.map(g => M.get(g)[e] || 0))])), mxt = Math.max(1, ...filas.map(g => M.get(g).t));
  const celda = (val, max, base, attr, tip, sel) => !val ? `<td class="cero" data-tip="${h(tip)}">—</td>`
    : `<td class="${val / max > .55 ? 'osc' : ''}${sel ? ' sel' : ''}" style="--p:${(val / max).toFixed(3)}" data-tip="${h(tip)}"${attr ? ` ${attr} ${boton}` : ''}>${num(val)}${base ? `<small>${porc(val, base, 1)}</small>` : ''}</td>`;
  return `<div class="rollo"><table class="gmx mxe"><thead>
    <tr><th></th>${gr.map(([t, es]) => `<th class="g" colspan="${es.length}">${h(t)}</th>`).join('')}<th></th></tr>
    <tr><th>Especialidad</th>${cols.map(e => `<th${f.gs === e ? ' class="on"' : ''} ${filtra(T, 'gs', e)} ${boton} data-tip="${h(`${e} · ${ET[e][1]}`)}">${h(ET[e][0].replace('Planeación', 'Plan.').replace(' aliado', ''))}</th>`).join('')}<th class="t">Total</th></tr></thead>
    <tbody>${filas.map(g => `<tr><th${f.es === g ? ' class="on"' : ''} ${filtra(T, 'es', g)} ${boton}>${h(g)}</th>${cols.map(e => celda(M.get(g)[e] || 0, mx.get(e), M.get(g).t, `data-a="celda" data-es="${h(g)}" data-gs="${h(e)}"`, `${g} · ${e}: ${num(M.get(g)[e] || 0)}`, f.es === g && f.gs === e)).join('')}${celda(M.get(g).t, mxt, 0, '', `${g}: ${num(M.get(g).t)}`)}</tr>`).join('')}</tbody>
    <tfoot><tr><th>Total general</th>${cols.map(e => `<td class="t" data-tip="${h(`${e}: ${num(tc.get(e))}`)}" ${filtra(T, 'gs', e)} ${boton}>${num(tc.get(e))}<small>${porc(tc.get(e), tot, 1)}</small></td>`).join('')}<td class="t">${num(tot)}</td></tr></tfoot></table></div>`;
}

function pendientes(c, K, A) {
  const fa = estadoTabla(c.v, TA).f, C = transferencias(K.x), qa = qs(A);
  const dA = { id: TA, cosa: 'materiales', titulo: 'Materiales sin comprar', icono: 'alerta', filas: A, por: 25, sinBarra: true, cols: COLS_A, vacio: 'No hay materiales sin comprar con este filtro',
    filtros: [{ k: 'crit', t: 'Criticidad', ops: CRIT.map(z => [z[0], z[1]]), test: (g, v) => g.c === v }], fila: g => `class="clic" ${abre(g.id, 'gru')}`,
    cabecera: `<span class="eti">${plural(A.length, 'material', 'materiales')} · ${num(qa)} unidades en planeación</span>` };
  const dC = { id: TC, cosa: 'materiales', titulo: 'Transferencias de materiales (SBT) sin recibir', icono: 'ruta', filas: C, por: 25, sinBarra: true, cols: COLS_C, vacio: 'No hay transferencias en curso con este filtro',
    fila: g => `class="clic" ${abre(g.id, 'sbt')}`, cabecera: `<span class="eti">${plural(C.length, 'material', 'materiales')} en transferencia</span>` };
  return `
    <div class="c12 mosaico cuatro">${CRIT.map(([k, t, tip]) => { const gs = A.filter(g => g.c === k);
      return cifra({ titulo: `Criticidad ${t.toLowerCase()}`, icono: k === 'alta' ? 'alerta' : k === 'sin' ? 'calendario' : 'reloj', valor: num(gs.length), sufijo: `de ${plural(A.length, 'material', 'materiales')}`, tip, sel: fa.crit === k, attr: filtra(TA, 'crit', k),
        grafico: partida([{ valor: gs.length, clase: k === 'alta' ? 'acento' : k === 'media' ? 'pend' : k === 'baja' ? 'on' : 'gris', tip: `${t}: ${gs.length}` }, { valor: A.length - gs.length, clase: 'resto', tip: `Las demás: ${A.length - gs.length}` }]),
        pie: `<span><b>${num(qs(gs))}</b> unidades</span><span>${h(tip)}</span>` }); }).join('')}</div>
    ${tarjetaTabla(c.v, dA)}
    ${tarjetaTabla(c.v, dC)}`;
}

function ordenes(c, O) {
  const d = defOdb(c, O), alc = c.e.alc || 'ab', fo = estadoTabla(c.v, TO).f, B = O.filter(o => o.ab), de = k => B.filter(o => o.est === k), tarde = B.filter(o => o.dv != null && o.dv < 0).length;
  const vistas = filtrar(c.v, d).filter(o => o.ab).length;
  const una = (k, t, ic, cl) => { const rs = de(k), eq = rs.filter(o => o.eq).length;
    return cifra({ titulo: t, icono: ic, valor: num(rs.length), sufijo: `de ${num(B.length)} abiertas`, sel: fo.est === k, attr: filtra(TO, 'est', k),
      grafico: partida([{ valor: rs.length, clase: cl, tip: `${t}: ${rs.length}` }, { valor: B.length - rs.length, clase: 'resto', tip: `Las demás: ${B.length - rs.length}` }]), pie: `<span><b>${num(eq)}</b> de equipo</span><span><b>${num(rs.length - eq)}</b> de material</span>` }); };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'ODB abiertas', icono: 'doc', valor: num(B.length), sufijo: `de ${num(O.length)} ODB`, tip: 'Con líneas pendientes o sin cerrar',
        grafico: partida(OBE.map(([k, t, cl]) => ({ valor: de(k).length, clase: cl, tip: `${t}: ${de(k).length}` }))),
        pie: `<span><b>${num(B.filter(o => o.n_ab > 0).length)}</b> con líneas pendientes</span><span><b>${num(tarde)}</b> ${tarde === 1 ? 'llega' : 'llegan'} después de lo requerido</span>` })}
      ${una('VIGENTE', 'Vigentes', 'reloj', 'pend')}${una('VENCIDA', 'Vencidas', 'alerta', 'acento')}${una('RECIBIDA PEND. CARGUE SAP', 'Pendiente cargue en SAP', 'caja', 'gris')}
    </div>
    ${tarjetaTabla(c.v, { ...d, cabecera: `${selector('alc', alc, [['ab', 'Abiertas'], ['pend', 'Con líneas pendientes'], ['todas', 'Todas']])}`,
      extra: vistas ? `<button class="chip" ${abre('*', 'com')}>${ico('chat')}Comentarios de ${vistas === 1 ? 'la ODB abierta' : `las ${num(vistas)} ODB abiertas`}</button>` : '' })}`;
}

// Lo que cambió entre cortes: totales generales, no dependen de los filtros.
function cambios(c) {
  const C = c.D.cmp;
  if (!C) return tarjeta({ titulo: 'Cambios frente al corte anterior', icono: 'reinicio', cuerpo: nada('Sin corte anterior para comparar') });
  const fila = ([t, a, b, bueno, pri, uni]) => {
    const dif = b - a, igual = Math.abs(dif) < (uni ? .05 : 1e-9), val = n => uni ? `${num(n, 1)} %` : num(n);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${igual ? '=' : `<span class="ins ${!bueno ? '' : dif * bueno > 0 ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}">${dif > 0 ? '+' : '−'}${uni ? `${num(Math.abs(dif), 1)} pp` : num(Math.abs(dif))}</span>`}</td></tr>`;
  };
  return `
    ${tarjeta({ ancho: 'c5', titulo: 'Totales de un corte al otro', icono: 'tabla', extra: '<span class="eti">equipos y materiales · sin filtros</span>',
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(fechaCorta(C.ant))}</th><th class="n">${h(fechaCorta(C.act))}</th><th class="n">Variación</th></tr></thead><tbody>${C.filas.map(fila).join('')}</tbody></table></div>` })}
    <div class="c7 mosaico">${C.mov.map(([t, largo, ic, ps], i) => cifra({ titulo: t, icono: ic, valor: num(ps.length), sufijo: ps.length === 1 ? 'línea' : 'líneas', tip: largo === t ? '' : largo, attr: ps.length ? abre(i, 'mov') : '' })).join('')}</div>`;
}

export function vista(c) {
  const D = c.D, tab = c.e.tab || 'resumen', K = calc(c), A = sinComprar(K.x, D.hoy), O = odbDe(K.x);
  const tabs = pestanas('tab', tab, [['resumen', 'Resumen'], ['sin', 'Sin comprar', num(A.length)], ['odb', 'ODB', num(O.filter(o => o.ab).length)], ['cambios', 'Cambios del corte']]);
  if (tab === 'cambios') return `${tabs}<div class="bento">${cambios(c)}</div>`;
  const d = def(c, K);
  return `${tabs}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'sin' ? pendientes(c, K, A) : tab === 'odb' ? ordenes(c, O) : resumen(c, K, d, O)}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------
const TOPE = 1500;
const tablaV = (cab, filas) => `<div class="rollo trk-r"><table class="tabla tg"><thead><tr>${cab.map(t => `<th${t === 'Cant.' ? ' class="n"' : ''}>${h(t)}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;
// Lista de líneas de un grupo (un material sin comprar, una transferencia).
function listaLineas(titulo, rs) {
  rs = [...rs].sort((a, b) => { const x = a.fre || a.eta || '9', y = b.fre || b.eta || '9'; return x < y ? -1 : x > y ? 1 : 0; });
  return { clase: 'ancha', html: ventana({ titulo, sub: `${num(qs(rs), 1)} unidades en ${plural(rs.length, 'línea', 'líneas')}${rs.length > TOPE ? ` · se muestran las primeras ${num(TOPE)}` : ''}`,
    cuerpo: tablaV(['MR', 'Equipo / material', 'Subproyecto', 'Especialidad', 'Cant.', 'Etapa', 'Fuente', 'ODB', 'Llegada'], rs.slice(0, TOPE).map(r => `<tr class="clic" ${abre(r.i)}><td><b>${h(r.mr)}</b></td><td class="ancha">${h(r.ti || r.de || '')}${r.ti && r.de ? `<small class="bl">${h(r.de)}</small>` : ''}</td><td>${h(r.sp)}</td><td>${h(r.es)}</td>
      <td class="n">${cant(r)}</td><td>${insEtapa(r)}</td><td>${h(r.adq || '—')}</td><td>${h(r.odb || '—')}</td><td>${h(fechaCorta(r.eta))}</td></tr>`)) }) };
}
function fichaLinea(x) {
  const f = s => s ? h(fechaCorta(s)) : '', v = s => s == null || s === '' ? '' : h(s);
  const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };
  return ventana({ titulo: x.de || x.ti || x.mr, sub: `${x.m} · ${x.sp} · ${x.mr}`, insignias: `${insEtapa(x)}${x.lli >= 0 && x.lli < 5 ? insLlegada(x) : ''}${marcaRep(x)}`, cuerpo: `
    ${datos([['Cantidad', cant(x)], ['Etapa', v(x.et)], ['Requerida por el proyecto', f(x.frq)], ['Llegada real / proyectada', f(x.eta)], ['Desviación frente a lo requerido', x.dv == null ? '' : `<span class="${x.dv < 0 ? 'mal' : ''}">${signo(x.dv)} días</span>`],
      ['ODB', x.odb ? (x.o ? `<button class="enl-f" ${abre(x.o.k, 'odb')}>${h(x.odb)}</button>` : v(x.odb)) : '']])}
    ${texto('Planeación precontractual', x.opc)}
    ${texto('Observaciones', x.ob)}
    ${grupo('Material', [['Módulo', v(x.m)], ['Subproyecto', v(x.sp)], ['Especialidad', v(x.es)], ['Tipología', v(x.tp)], ['Tipo de material', v(x.ti)], ['Tipo de equipo (ATIP)', v(x.eq || 'No es equipo')], ['Código de MR', v(x.mr)], ['Ítem MR', v(x.imr)], ['TAG', v(x.tag)],
      ['Diámetro', v(x.dia)], ['Ubicación', v(x.loc || x.a1)], ['Área 2', v(x.a2)]])}
    ${grupo('Compra', [['Fuente de suministro', x.fs ? `${v(x.fs)} (no lleva ODB de Ecopetrol)` : ''], ['Solped', v(x.sol)], ['Expediente / SBT', v(x.exp)], ['Tipo de adquisición', v(x.adq)], ['Proveedor', v(x.pv)], ['Ítem OC', v(x.ioc)], ['Estado ODB', v(x.eo)], ['Entrega pactada ODB', f(x.foc)]])}
    ${grupo('Recibo e inspección', [['Recibido en SAP', f(x.fsap)], ['Cant. recibida', x.rec == null ? '' : num(x.rec, 1)], ['Cant. pendiente', x.pen == null ? '' : num(x.pen, 1)], ['Inspección', v(x.ins)], ['Liberación', f(x.flib)],
      ['Taladro (clúster)', x.tal ? `${v(x.tal)}${x.tin ? ` · llega ${f(x.tin)}` : ''}` : '']])}` });
}
const listaNotas = o => { const ns = notas(o.avance); return ns.length ? `<ul class="trk-nt">${ns.map((t, i) => `<li${i === (o.iu < 0 ? ns.length - 1 : o.iu) ? ' class="ult"' : ''}>${h(t)}</li>`).join('')}</ul>` : '<p class="nada-g corta">La celda no tiene comentarios</p>'; };
function fichaOdb(o) {
  const f = s => s ? h(fechaCorta(s)) : '', p = n => n == null || n === '' ? '' : typeof n === 'number' ? `${num(n)} %` : h(n), rs = o.lin, ns = notas(o.avance);   // el último seguimiento va resaltado en la lista; aparte, si no es el del final
  return { clase: 'ancha', html: ventana({ titulo: `ODB ${o.odb} · ${o.prov}`, sub: `${o.mod} · ${o.sp} · ${o.tipo}`, insignias: `${insOdb(o)}${o.eq ? '<span class="ins">Equipo</span>' : ''}`, cuerpo: `
    ${datos([['Fecha de entrega ODB', f(o.f_ent)], ['Fecha requerida por el proyecto', f(o.f_req)], ['Fecha proyectada', f(o.f_proy)], ['Desviación', o.dv == null ? '' : `<span class="${o.dv < 0 ? 'mal' : ''}">${signo(o.dv)} días</span>`], ['Inspección', h(o.insp || '')], ['Liberación', f(o.f_lib)],
      ['Avance de ingeniería', p(o.p_ing)], ['Avance de materiales', p(o.p_mat)], ['Avance de producción', p(o.p_prod)], ['Avance de ensayos', p(o.p_ens)], ['Líneas', `${num(o.n)} (${plural(o.n_ab, 'pendiente', 'pendientes')})`]])}
    ${ns.length && ns[ns.length - 1].trim() === o.ult ? '' : texto('Último seguimiento', o.ult)}
    <section class="fd-g"><h3>Avance tracking · ${plural(o.nn, 'comentario', 'comentarios')}</h3>${listaNotas(o)}</section>
    <section class="fd-g"><h3>Líneas de la ODB · ${num(rs.length)}</h3>${rs.length ? tablaV(['MR', 'Descripción', 'Cant.', 'Etapa', 'Llegada'], rs.map(r => `<tr class="clic" ${abre(r.i)}><td><b>${h(r.mr)}</b></td><td class="ancha">${h(r.de || r.ti)}</td><td class="n">${cant(r)}</td><td>${insEtapa(r)}</td><td>${h(fechaCorta(r.eta))}</td></tr>`)) : '<p class="nada-g corta">Sin líneas vigentes</p>'}</section>` }) };
}
// Comentarios de la columna AVANCE TRACKING, completos y en el orden del archivo; resaltado el último de cada ODB.
function comentarios(os) {
  const n = os.reduce((t, o) => t + o.nn, 0);
  return { clase: 'ancha', html: ventana({ titulo: os.length === 1 ? `Comentarios · ODB ${os[0].odb}` : `Comentarios · ${num(os.length)} ODB`, sub: `${plural(n, 'comentario', 'comentarios')} de la columna AVANCE TRACKING, en el orden del archivo`,
    cuerpo: os.map(o => `<section class="fd-g trk-oc"><h3><button class="enl-f" ${abre(o.k, 'odb')}>ODB ${h(o.odb)}</button>${insOdb(o)}<span class="eti">Requerida ${h(fechaCorta(o.f_req))} · Proyectada ${h(fechaCorta(o.f_proy))}</span></h3>
      <p class="trk-sub">${h(o.prov)} · ${h(o.tipo)} · ${h(o.mod)} ${h(o.sp)}</p>${listaNotas(o)}</section>`).join('') || '<p class="nada-g corta">Sin ODB abiertas para mostrar</p>' }) };
}
// Movimientos frente al corte anterior: lo que tenía la línea y lo que tiene ahora.
function movimientos(C, i) {
  const [, titulo, , ps] = C.mov[i] || [];
  if (!ps || !ps.length) return '';
  const cambio = (a, b, fmt = h) => a != null && a !== '' && a !== b ? `${fmt(a)} → ${fmt(b)}` : fmt(b), fe = s => h(fechaCorta(s));
  return { clase: 'ancha', html: ventana({ titulo, sub: `${plural(ps.length, 'línea', 'líneas')}${ps.length > TOPE ? ` · se muestran las primeras ${num(TOPE)}` : ''} · corte ${fechaCorta(C.ant)} → ${fechaCorta(C.act)}`,
    cuerpo: tablaV(['Material / equipo', 'Mód.', 'Subproyecto', 'Etapa', 'Llegada', 'ODB'], ps.slice(0, TOPE).map(([x, p]) => { const r = x || p, a = x ? p || {} : {};
      return `<tr${x ? ` class="clic" ${abre(x.i)}` : ''}><td class="ancha">${r.eq ? '<span class="ins">Equipo</span> ' : ''}${h(r.ti || r.de || '')}<small class="bl">${h(r.mr)} · ${h(String(r.de || '').slice(0, 70))}</small></td><td>${h(r.m)}</td><td>${cambio(a.sp, r.sp)}</td><td>${cambio(a.et, r.et)}</td>
        <td>${x && p ? cambio(a.eta || '', r.eta || '', fe) : fe(r.eta)}</td><td>${h(r.odb || '—')}</td></tr>`; })) }) };
}

export function ficha(d, c) {
  const D = c.D;
  if (d.tipo === 'odb') { const o = D.porClave.get(d.id); return o ? fichaOdb(o) : ''; }
  if (d.tipo === 'mov') return D.cmp ? movimientos(D.cmp, +d.id) : '';
  if (d.tipo === 'com') {
    if (d.id === '*') { const K = calc(c); return comentarios(filtrar(c.v, defOdb(c, odbDe(K.x))).filter(o => o.ab).sort((a, b) => (a.dv ?? 9e9) - (b.dv ?? 9e9))); }
    const o = D.porClave.get(d.id), m = estadoTabla(c.v, T).f.m;   // una ODB por su clave, o las abiertas con ese número (del módulo filtrado)
    return comentarios(o ? [o] : D.podb.filter(z => z.odb === d.id && (!m || z.mod === m)));
  }
  if (d.tipo === 'gru' || d.tipo === 'sbt') {
    const x = calc(c).x, [a, b] = String(d.id).split('-').map(Number), rs = d.tipo === 'gru' ? x.filter(r => r.fte === 'sin' && r.eti === a && r.g === b) : x.filter(r => esSbt(r) && r.g === a);
    return rs.length ? listaLineas(`${rs[0].mr} · ${rs[0].ti || rs[0].de || ''}`, rs) : '';
  }
  const x = D.L[+d.id];
  return x ? { html: fichaLinea(x) } : '';
}

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Trae a la vista la tabla con las líneas del filtro.
  lineas: (d, c) => c.tabla(T, e => ({ pag: e.pag }), true),
  // Una celda de la matriz pone (o quita) a la vez la especialidad y la etapa.
  celda: (d, c) => c.tabla(T, e => { const puesto = e.f.es === d.es && e.f.gs === d.gs; return { f: { ...e.f, es: puesto ? '' : d.es, gs: puesto ? '' : d.gs } }; }),
  // Un estado de la barra de ODB lleva a la pestaña de ODB con ese estado elegido, entre todas las ODB del filtro.
  odbest: (d, c) => { c.e.tab = 'odb'; c.e.alc = 'todas'; c.tabla(TO, e => ({ f: { ...e.f, est: d.est } }), true); },
  csv: (d, c) => {
    const filas = calc(c).x;
    descargarCSV(`tracking_${c.D.corte}`, [['Módulo', r => r.m], ['Subproyecto', r => r.sp], ['Especialidad', r => r.es], ['Tipo de equipo', r => r.eq], ['MR', r => r.mr], ['TAG', r => r.tag], ['Tipo de material', r => r.ti], ['Descripción', r => r.de], ['Cantidad', r => r.q], ['Unidad', r => r.u],
      ['Etapa', r => r.et], ['ODB', r => r.odb], ['Proveedor', r => r.pv], ['Entrega ODB', r => r.foc], ['Requerida', r => r.fre], ['Llegada real/proyectada', r => r.eta], ['Recibido SAP', r => r.fsap], ['Estado llegada', r => r.ll], ['Desviación días', r => r.dv]], filas);
    c.aviso(plural(filas.length, 'línea exportada', 'líneas exportadas'));
  },
};
