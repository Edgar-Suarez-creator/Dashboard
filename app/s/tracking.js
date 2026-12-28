// Tracking de materiales y equipos: qué falta por comprar, qué ODB van tarde, qué llega y qué cambió frente al corte anterior.
// La unidad de los gráficos y las listas es el material: las líneas de la misma MR con el mismo material y la misma compra van juntas.
// Lee DATA y PREV de la página publicada del tablero. Inventario de funciones que cumple: inventario/06_tracking.md
import { h, ico, mu, filtra } from '../util.js';
import { barras, partida, carriles } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, hayFiltro, elegidas, ui } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, MESES, diasEntre, masDias, agrupar, abre, boton } from '../comun.js';

export const estilos = true;
// Los mismos num, plural y porc de util.js y comun.js, con el formato de números ya construido: una pantalla escribe cientos de cifras.
const NF = [0, 1, 2].map(d => new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }));
const num = (n, d = 0) => n == null ? '—' : NF[d].format(n);
const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const porc = (a, b, d = 0) => b ? `${num(100 * a / b, d)} %` : '—';
const T = 'trk', TA = 'trk-a', TC = 'trk-c', TO = 'trk-odb', TV = 'trk-mov';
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
const TIP_REP = 'Mismo ítem de MR (MR, versión, ítem, TAG, área, descripción y cantidad) registrado con otra OC o ítem de OC en el mismo archivo';
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fnum = s => s ? +(s.slice(0, 4) + s.slice(5, 7) + s.slice(8, 10)) : null;
const qs = rs => rs.reduce((t, r) => t + (r.q || 0), 0);
const signo = n => n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
const COL = new Intl.Collator('es', { numeric: true });
// Un nombre escrito todo en mayúsculas se muestra en frase normal; se conservan las siglas, las unidades y lo que lleva números.
const SIGLAS = new Set("KVA KV KW HP VSD SUT VFD VDF SDT CDP COC TBT CCP BES UPS WN PVC HDPE RTU PLC ESP CSE FV PAD PAD'S FWKO SKIM EP MT BT AC DC SCI ABB WEG OP CCM CRU API NC PSV".split(' '));
export const nombre = t => { const s = String(t ?? '').trim(); if (!s || s !== s.toUpperCase()) return s;
  const x = s.split(/(\s+)/).map(w => /[\d+_\/]/.test(w) || SIGLAS.has(w.replace(/[^A-ZÁÉÍÓÚÑ']/g, '')) ? w : w.toLowerCase()).join(''); return x[0].toUpperCase() + x.slice(1); };
// El proveedor sin su forma societaria ni el país: «HITACHI ENERGY COLOMBIA LTDA» → Hitachi Energy.
export const provCorto = p => { const s = String(p || '').replace(/\([^)]*\)/g, '').replace(/\s*(?:SOCIEDAD POR ACCIONES|(?:DE )?COLOMBIA\b|\bS\.?\s?A\.?\s?S\b\.?|\bS\.?A\b\.?|\bLTDA\b\.?|\bINC\b\.?|\bY CIA\b)/gi, '').trim() || String(p || '');
  return s !== s.toUpperCase() ? s : s.split(' ').filter(Boolean).map((w, i) => SIGLAS.has(w) ? w : i && /^(DE|LA|DEL|Y|E|&)$/.test(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()).join(' '); };
const recorta = (t, n) => { const s = String(t || ''); return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };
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
  return pasa => { const parte = !!pasa, vale = x => !parte || pasa(x);   // con un filtro, los mismos indicadores para esa parte
  const N = todas.filter(x => !x.dup && vale(x)), P = prev.filter(p => !p.dup && !dupAnt.has(p) && vale(p));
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
      ...(parte ? [] : [['Alertas abiertas', (PV.alertas || []).filter(a => a.abierta).length, (D.alertas || []).filter(a => a.abierta).length, -1]]),
    ],
    // [título corto, título de la ventana, icono, pares (línea actual, línea anterior)]
    mov: [
      ['Pasaron a recibido', 'Pasaron a recibido', 'visto', con((x, p) => p.et !== 'Recibido' && x.et === 'Recibido')],
      ['Comprados', 'Comprados (salieron de planeación)', 'moneda', con((x, p) => plan(p) && !plan(x))],
      ['Avanzaron de etapa', 'Avanzaron de etapa', 'flecha', con((x, p) => EI(x.et) > EI(p.et))],
      ['Retrocedieron de etapa', 'Retrocedieron de etapa', 'atras', con((x, p) => EI(x.et) < EI(p.et))],
      ['Llegada más tarde', 'La fecha de llegada se corrió más tarde', 'reloj', con((x, p) => x.et !== 'Recibido' && p.eta && x.eta && x.eta > p.eta)],
      ['Llegada adelantada', 'La fecha de llegada se adelantó', 'rayo', con((x, p) => x.et !== 'Recibido' && p.eta && x.eta && x.eta < p.eta)],
      ['Cambiaron de subproyecto', 'Cambiaron de subproyecto (renombre)', 'ruta', con((x, p) => p.sp !== x.sp)],
      ['Líneas nuevas', 'Líneas nuevas', 'mas', N.filter(x => !par.has(x)).map(x => [x, null])],
      ['Retirados', 'Líneas que ya no están', 'x', prev.filter(p => !usada.has(p) && vale(p)).map(p => [null, p])],
    ],
  }; };
}

const textoDe = x => plano(`${x.mr} ${x.odb || ''} ${x.tag || ''} ${x.de || ''} ${x.ti || ''} ${x.pv || ''} ${x.loc || ''}`);
// Semana (su lunes) en que llega lo comprado. Lo vencido, lo que llega después de ocho semanas y lo que no tiene fecha van aparte.
const lunes = f => masDias(f, -((new Date(f).getUTCDay() + 6) % 7)), SEMANAS = 8;
const semanaDe = (x, hoy) => { if (x.lli === 0) return 'antes'; if (!x.eta) return 'sin'; const s = lunes(x.eta), s0 = lunes(hoy); return s < s0 ? s0 : s > masDias(s0, 7 * (SEMANAS - 1)) ? 'luego' : s; };
const diaMes = f => `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}`;
const semanaN = v => ({ antes: 'Llegada vencida', luego: 'Llega después', sin: 'Sin fecha de llegada' })[v] || `Llega la semana del ${diaMes(v)}`;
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
    x.bq = textoDe(x); x.sem = x.fte !== 'con' || x.et === 'Recibido' ? '' : semanaDe(x, D.hoy);
  });
  const prevs = PV ? porColumnas(PV.cols, PV.n) : [];
  prevs.forEach(p => { p.idc = idDe(p); p.gs = p.fs || p.et; p.lli = LL.indexOf(p.ll); p.fte = p.fs ? 'ali' : p.et.startsWith('Planeación') ? 'sin' : 'con'; p.bq = textoDe(p); });
  rango(L, x => x.mr, 'o_mr'); rango(L, x => x.de || x.ti, 'o_de'); rango(L, x => x.eq || x.es, 'o_es'); rango(L, x => x.odb, 'o_odb');
  rango(odb, o => o.odb, 'o_odb'); rango(odb, o => o.tipo, 'o_tipo'); rango(odb, o => o.sp, 'o_sp');
  const ids = [...new Set(L.map(x => x.idc))].sort((a, b) => (a === 'Sin ID') - (b === 'Sin ID') || b.startsWith('ID ') - a.startsWith('ID ') || COL.compare(a, b));
  const compara = PV ? comparar(todas, prevs, D, PV) : null, cmp = compara ? { ...compara(), parte: compara } : null;
  return { hoy: D.hoy, corte: D.corte, generado: D.generado, archivos: (D.fuentes || []).length, dup: todas.length - L.length, L, odb, porClave, podb, provDe, ids,
    mods: ['M3', 'M4', 'M5'].filter(m => L.some(x => x.m === m)), cmp };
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
  { k: 'po', t: 'Principales', de: r => r.pok, fijo: D => [...new Set(D.podb.map(o => o.odb))], rot: (v, D) => D.provDe[v] ? `${v} · ${D.provDe[v]}` : v },
  // Los demás solo se ponen con un clic en una cifra o en una gráfica; puestos, aparecen en la barra para poder quitarlos.
  { k: 'gs', t: 'Etapa del reporte', oculto: true, de: r => r.gs, fijo: () => ETG, rot: v => (ET[v] || [v])[0] },
  { k: 'fte', t: 'Suministro', oculto: true, de: r => r.fte, fijo: () => Object.keys(FTE), rot: v => FTE[v] || v, test: (r, v) => v === 'cob' ? r.fte !== 'sin' : r.fte === v },
  { k: 'eq', t: 'Tipo de equipo', oculto: true, de: r => r.eq || '', fijo: () => [] },
  { k: 'loc', t: 'Clúster', oculto: true, de: r => r.loc || '', fijo: () => [] },
  { k: 'sem', t: 'Llegada', oculto: true, de: r => r.sem, fijo: () => [], rot: semanaN },
  { k: 'prox', t: 'Llega en 30 días', chip: true, test: r => r.lli === 1 },
  // Interruptor de la barra.
  { k: 'venc', t: 'Llegada vencida', chip: true, oculto: true, de: () => '', test: r => r.lli === 0 },
];
FIL.forEach(x => { x.test = x.test || ((r, v) => x.de(r) === v); });
// Los filtros que muestra cada pestaña; los otros solo salen en la barra cuando están puestos.
const VER = { resumen: ['m', 'sp', 'es', 'et', 'pv'], sin: ['m', 'sp', 'es', 'et', 'id'], odb: ['m', 'sp', 'pv', 'po'], cambios: ['m', 'sp', 'es', 'et', 'pv'] };

// Una sola pasada por las líneas: de cada una queda qué filtros no cumple (un bit por filtro puesto y otro por la búsqueda).
// Con eso salen las filas de la pantalla, las de cada gráfica (sin su propio filtro) y las opciones de cada lista con su cuenta.
function calc(c) {
  const D = c.D, L = D.L, e = estadoTabla(c.v, T), sel = elegidas.get(e.f._sel), act = FIL.filter(x => e.f[x.k]), vals = act.map(x => String(e.f[x.k]));
  const q = plano(e.q).trim().split(/\s+/).filter(Boolean), QB = 1 << act.length, n = L.length, mask = new Uint16Array(n), x = [];
  for (let i = 0; i < n; i++) {
    const r = L[i]; let m = 0;
    for (let j = 0; j < act.length; j++) if (!act[j].test(r, vals[j])) m |= 1 << j;
    for (let j = 0; j < q.length; j++) if (!r.bq.includes(q[j])) { m |= QB; break; }
    if (sel && !sel.filas.has(r)) m |= QB;   // las filas que eligió el asistente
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
function def(c, K, ver) {
  const D = c.D, L = D.L, vis = FIL.filter(x => !x.chip && ver.includes(x.k)), cu = new Map(vis.map(x => [x.k, new Map()])), bit = new Map(K.act.map((a, j) => [1 << j, a]));
  const suma = (x, r) => { const v = x.de(r); if (v !== '') { const m = cu.get(x.k); m.set(v, (m.get(v) || 0) + 1); } };
  for (let i = 0; i < L.length; i++) { const m = K.mask[i]; if (!m) for (const x of vis) suma(x, L[i]); else if (bit.has(m) && cu.has(bit.get(m).k)) suma(bit.get(m), L[i]); }
  const filtros = FIL.filter(x => !x.chip).map(x => {
    const m = cu.get(x.k), rot = v => x.rot ? x.rot(v, D) : v;
    if (!m) return { k: x.k, t: x.t, oculto: true, test: x.test, nombre: rot, ops: x.oculto ? x.fijo(D).map(v => [v, rot(v)]) : [] };
    const vs = x.fijo ? x.fijo(D).filter(v => m.get(v)) : [...m.keys()].sort((a, b) => m.get(b) - m.get(a) || COL.compare(a, b));
    return { k: x.k, t: x.t, test: x.test, nombre: rot, ops: vs.map(v => [v, `${rot(v)} (${corto(m.get(v))})`]) };
  });
  // La búsqueda ya se resolvió en `calc`: a la tabla se le entrega su resultado, sin volver a comparar 15.000 textos.
  const hallada = r => (K.mask[r.i] & K.QB ? '' : K.q);
  return { id: T, cosa: 'líneas', titulo: 'Prioridades de gestión', icono: 'alerta', filas: L, por: 10, sinBarra: true, orden: ['late', -1], cols: COLS, filtros,
    chips: FIL.filter(x => x.chip && (ver.includes(x.k) || K.f[x.k])).map(x => ({ k: x.k, t: x.t, test: x.test })), busca: hallada, fila: g => `class="clic" ${deMaterial(g)}`, vacio: 'Ningún material con este filtro' };
}

// Una sola barra para la pestaña que además tiene su propia tabla: los filtros de las líneas (`a`) y los de la tabla (`b`) en el mismo renglón.
// La búsqueda es la de `b` si la tiene; la otra, si quedó puesta, se ve como etiqueta para poder quitarla. Los controles llevan los mismos nombres que en tabla.js.
function barraDoble(v, a, b) {
  const ds = [a, b], con = b.busca ? b : a, hay = ds.filter(d => hayFiltro(v, d.id)), e = d => estadoTabla(v, d.id), t = d => `data-t="${d.id}"`;
  const dice = (d, x) => { const val = e(d).f[x.k], o = x.ops.find(z => String(z[0]) === String(val)); return !val ? '' : o ? o[1] : x.nombre ? x.nombre(val) : val; };
  const quita = (id, d, k, rot, tx) => `<button class="chip puesto" id="${id}" data-a="tquita" ${t(d)} data-k="${h(k)}" data-rot="${h(rot)}" data-tip="${h(rot)}" aria-label="Quitar ${h(rot)}">${h(tx)}${ico('x')}</button>`;
  const busq = d => e(d).q.trim() ? quita(`q-${d.id}-c`, d, '', `Buscar: ${e(d).q}`, `«${e(d).q}»`) : '', eleg = d => { const s = elegidas.get(e(d).f._sel); return s ? quita(`c-${d.id}-_sel`, d, '_sel', s.texto, s.texto) : ''; };
  const lista = d => (d.filtros || []).filter(x => !x.oculto || e(d).f[x.k]).map(x => { const val = e(d).f[x.k], ops = val && !x.ops.some(o => String(o[0]) === String(val)) ? [[val, dice(d, x)], ...x.ops] : x.ops;
    return `<select class="tf${val ? ' on' : ''}" id="f-${d.id}-${x.k}" ${t(d)} data-k="${x.k}" aria-label="${h(x.t)}" data-rot="${h(`${x.t}: ${dice(d, x)}`)}"><option value="">${h(x.t)}</option>${ops.map(([o, tx]) => `<option value="${h(o)}"${String(val ?? '') === String(o) ? ' selected' : ''}>${h(tx)}</option>`).join('')}</select>`; }).join('');
  const chips = d => (d.chips || []).filter(x => e(d).f[x.k]).map(x => quita(`c-${d.id}-${x.k}`, d, x.k, x.t, x.t)).join(''), n = filtrar(v, b).length;
  const fin = `${hay.length ? `<button class="chip quitar" data-a="limpia" data-ids="${hay.map(d => d.id).join(' ')}">${ico('x')}Quitar filtros</button>` : ''}<span class="cuenta-t" data-n="${n} de ${b.filas.length}"${hay.length ? '' : ' hidden'}>${num(n)} ${h(b.cosa)}</span>`;
  const caja = (clase, x) => `<section class="card barra-f${clase}" id="b-${b.id}" aria-label="Filtros"><div class="filtros">${x}</div></section>`;
  if (ui.plegada) { const ps = ds.flatMap(d => [busq(d), ...(d.filtros || []).filter(x => e(d).f[x.k]).map(x => quita(`f-${d.id}-${x.k}`, d, x.k, `${x.t}: ${dice(d, x)}`, dice(d, x))), chips(d), eleg(d)]).filter(Boolean);
    return caja(' plegada', `<button class="chip plegar" data-a="plegar" aria-expanded="false">${ico('filtro')}Filtros${ps.length ? ` · ${ps.length}` : ''}${ico('abajo')}</button>${ps.join('')}${fin}`); }
  return caja('', `<label class="buscar" id="q-${con.id}-c" data-rot="Buscar: ${h(e(con).q)}">${ico('buscar')}<input class="tq" id="q-${con.id}" ${t(con)} value="${h(e(con).q)}" placeholder="Buscar" aria-label="Buscar" autocomplete="off" maxlength="80"></label>
    ${ds.map(lista).join('')}${ds.filter(d => d !== con).map(busq).join('')}${ds.map(chips).join('')}${ds.map(eleg).join('')}${fin}
    <button class="icb mini plegar" data-a="plegar" aria-expanded="true" aria-label="Plegar los filtros" data-tip="Plegar los filtros">${ico('arriba')}</button>`);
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
// El material: su nombre y, en pequeño, el código de la MR. El lugar: subproyecto y clúster.
const gris = t => `<span class="trk-g">${t}</span>`;
const celMat = (g, clave) => `<span class="trk-n" data-tip="${h(g.de || g.ti)}">${h(nombre(g.ti) || 'Sin nombre')}</span><small class="bl">${h(clave)}</small>`;
const lugares = g => { const l = [...g.locs]; return !l.length ? '' : l.length <= 2 ? l.join(', ') : `${l.length} clústeres`; };
const celDonde = g => `${h(g.sp)}${lugares(g) ? `<small class="bl" data-tip="${h([...g.locs].join(', '))}">${h(lugares(g))}</small>` : ''}`;
const celCant = g => `${num(g.q, 1)} <small>${h(g.un)}</small>${g.n > 1 ? `<small class="bl">${plural(g.n, 'línea', 'líneas')}</small>` : ''}`;
const deMaterial = g => g.n === 1 ? abre(g.i) : abre(g.i, 'mat');
const atraso = (g, dice) => g.late == null ? gris(dice) : g.late > 0 ? `<b class="mal">${plural(g.late, 'día', 'días')}</b>` : gris(g.late ? `Faltan ${num(-g.late)} días` : 'A tiempo');
const holgura = (n, dice) => n == null ? gris(dice) : n > 0 ? `<b class="mal">${plural(n, 'día', 'días')}</b>` : gris('A tiempo');

const COLS = [
  { k: 'de', t: 'Material', clase: 'ancha', val: g => nombre(g.ti), html: g => celMat(g, g.mr) },
  { k: 'sp', t: 'Ubicación', val: g => g.sp, html: celDonde },
  { k: 'q', t: 'Cantidad', n: 1, val: g => g.q, html: celCant },
  { k: 'et', t: 'Compra', val: g => g.gsi, html: g => { const sub = g.fte === 'sin' ? `va en ${(ETC[g.et] || g.et).toLowerCase()}` : [g.odb, provCorto(prov(g))].filter(Boolean).join(' · ');
    return `${g.fte === 'sin' ? '<span class="ins e-INDETERMINADA">Sin compra</span>' : insEtapa(g)}<small class="bl trk-1l" data-tip="${h(g.fte === 'sin' ? ETN[g.et] || g.et : [g.odb && `ODB ${g.odb}`, prov(g)].filter(Boolean).join(' · '))}">${h(sub)}</small>`; } },
  { k: 'eta', t: 'Requerida', val: g => fnum(g.eta || g.fre), html: g => `${g.fre ? h(fechaCorta(g.fre)) : gris('Sin fecha')}${g.eta ? `<small class="bl">${g.et === 'Recibido' ? 'llegó' : 'llega'} ${h(fechaCorta(g.eta))}</small>` : ''}` },
  { k: 'late', t: 'Atraso', val: g => g.late, html: g => g.et === 'Recibido' ? gris('Recibido') : g.fte === 'sin' ? atraso(g, 'Sin fecha') : holgura(g.late, 'Sin fecha') },
];
const COLS_O = [
  { k: 'tipo', t: 'Equipo o material', clase: 'ancha', val: o => o.o_tipo, html: o => `<span class="trk-n" data-tip="${h(o.tipo)}">${h(nombre(o.tipo))}</span><small class="bl" data-tip="${h(o.prov)}">${h(o.odb)} · ${h(provCorto(o.prov))}</small>` },
  { k: 'odb', t: 'Ubicación', val: o => o.o_sp, html: o => `${h(o.sp)}<small class="bl">${o.n_ab ? `${o.n_ab === 1 ? 'falta' : 'faltan'} ${num(o.n_ab)} de ${plural(o.n, 'línea', 'líneas')}` : 'todo recibido'}</small>` },
  { k: 'est', t: 'Estado', val: o => o.ei, html: o => `${insOdb(o)}${o.insp ? `<small class="bl" data-tip="Inspección">${h(o.insp)}</small>` : ''}` },
  { k: 'n_proy', t: 'Requerida', val: o => o.n_proy, html: o => `${o.f_req ? h(fechaCorta(o.f_req)) : gris('Sin fecha')}${o.f_proy ? `<small class="bl" data-tip="Fecha proyectada de llegada">llega ${h(fechaCorta(o.f_proy))}</small>` : ''}` },
  { k: 'dv', t: 'Atraso', val: o => o.dv, html: o => holgura(o.dv == null ? null : -o.dv, 'Sin fecha') },
  { k: 'ult', t: 'Último seguimiento', clase: 'ancha', html: o => `${o.ult ? dosR(o.ult, 260) : gris('Sin comentarios')}${o.nn > 1 ? `<button class="enl trk-cm" ${abre(o.k, 'com')}>${plural(o.nn, 'comentario', 'comentarios')}</button>` : ''}` },
];
const avances = (o, sep) => [['Ingeniería', o.p_ing], ['Compras', o.p_mat], ['Fabricación', o.p_prod], ['Ensayos', o.p_ens]].filter(z => z[1] != null && z[1] !== '').map(([t, v]) => `${t} ${typeof v === 'number' ? `${num(v)} %` : h(v)}`).join(sep);
const ETC = { 'Planeación PY': 'Proyecto', 'Planeación PC': 'Precontractual', 'Planeación ABA': 'Abastecimiento' };
const COLS_A = [
  { k: 'ti', t: 'Material', clase: 'ancha', val: g => nombre(g.ti), html: g => celMat(g, g.mr) },
  { k: 'mr', t: 'Ubicación', val: g => g.sp, html: celDonde },
  { k: 'q', t: 'Cantidad', n: 1, val: g => g.q, html: celCant },
  { k: 'et', t: 'Avance', clase: 'ancha', val: g => g.eti, html: g => `<span data-tip="${h(ETN[g.et] || g.et)}">${h(ETC[g.et] || g.et)}</span>${g.st || g.av ? `<small class="bl trk-1l" data-tip="${h(recorta([g.st, g.av].filter(Boolean).join(' · '), 400))}">${h([g.st, g.av].filter(Boolean).join(' · '))}</small>` : ''}` },
  { k: 'fre', t: 'Requerida', val: g => g.fre, html: g => g.fre ? h(fechaCorta(g.fre)) : '<span class="trk-g">Sin fecha</span>' },
  { k: 'crit', t: 'Atraso', val: g => g.d == null ? null : -g.d, html: g => atraso({ late: g.d == null ? null : -g.d }, 'Sin fecha') },
];
const COLS_C = [
  { k: 'ti', t: 'Material', clase: 'ancha', val: g => nombre(g.ti), html: g => celMat(g, g.mr) },
  { k: 'sp', t: 'Ubicación', val: g => g.sp, html: g => h(g.sp) },
  { k: 'q', t: 'Cantidad', n: 1, val: g => g.q, html: g => `${num(g.q)} <small>${h(g.un)}</small>` },
  { k: 'et', t: 'Estado', val: g => g.gsi, html: g => `${insEtapa(g)}${g.od ? `<small class="bl">ODB ${h(g.od)}</small>` : ''}` },
  { k: 'eta', t: 'Llega', val: g => g.eta, html: g => g.eta ? h(fechaCorta(g.eta)) : '<span class="trk-g">Sin fecha</span>' },
];

// --- Agrupaciones --------------------------------------------------------------------
// Las líneas de la misma compra en una sola fila: misma MR, mismo material, misma ODB y misma etapa.
const claveMat = r => `${r.g}|${r.odb || ''}|${r.gs}`;
function materiales(x, hoy) {
  const m = new Map();
  for (const r of x) {
    const k = claveMat(r); let g = m.get(k);
    if (!g) m.set(k, g = { i: r.i, sp: r.sp, mr: r.mr, ti: r.ti || r.de || '', de: r.de, eq: r.eq, es: r.es, et: r.et, gs: r.gs, gsi: r.gsi, fte: r.fte, fs: r.fs, odb: r.odb, pv: r.pv, n: 0, q: 0, u: new Set(), locs: new Set(), fre: null, eta: null, dv: null });
    g.n++; g.q += r.q || 0; if (r.u) g.u.add(r.u); if (r.loc) g.locs.add(r.loc);
    const f = r.fte === 'sin' ? r.frp || r.fre || r.eta : r.frq; if (f && (!g.fre || f < g.fre)) g.fre = f;
    if (r.eta && (!g.eta || r.eta > g.eta)) g.eta = r.eta;
    if (r.dv != null && (g.dv == null || r.dv < g.dv)) g.dv = r.dv;
  }
  const gs = [...m.values()];
  // Atraso: lo que no se ha comprado, desde la fecha en que se requería; lo comprado, su llegada proyectada frente a esa fecha.
  gs.forEach(g => { g.un = [...g.u].join('/'); g.late = g.et === 'Recibido' ? null : g.fte === 'sin' ? (g.fre ? diasEntre(g.fre, hoy) : null) : g.dv == null ? null : -g.dv; });
  return gs;
}
const esSbt = r => r.adq === 'TRANSFERENCIA' && r.et !== 'Recibido';
// A. Materiales sin comprar: líneas en planeación (no del aliado) por etapa, subproyecto, MR y material.
export function sinComprar(x, hoy) {
  const m = new Map();
  for (const r of x) if (r.fte === 'sin') {
    const id = `${r.eti}-${r.g}`; let g = m.get(id);
    if (!g) m.set(id, g = { id, sp: r.sp, et: r.et, eti: r.eti, mr: r.mr, ti: r.ti || r.de || '', q: 0, n: 0, i: r.i, de: r.de, eq: r.eq, es: r.es, locs: new Set(), u: new Set(), std: new Set(), fre: null, av: '' });
    g.q += r.q || 0; g.n++; if (r.u) g.u.add(r.u); if (r.exp) g.std.add(r.exp); if (r.loc) g.locs.add(r.loc);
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
// Rangos de atraso de una ODB: días entre la fecha requerida y la proyectada.
const ATR = [['mas', 'Más de 180 días', d => d > 180], ['alto', '91 a 180 días', d => d > 90 && d <= 180], ['medio', '31 a 90 días', d => d > 30 && d <= 90], ['bajo', '1 a 30 días', d => d > 0 && d <= 30], ['no', 'A tiempo', d => d <= 0]];
function defOdb(c, O) {
  const alc = c.e.alc || 'ab', filas = alc === 'todas' ? O : O.filter(alc === 'pend' ? o => o.n_ab > 0 : o => o.ab), hay = new Set(filas.map(o => o.est));
  return { id: TO, cosa: 'ODB', titulo: 'Órdenes de compra', icono: 'doc', filas, por: 10, sinBarra: true, orden: ['dv', 1], cols: COLS_O, busca: o => o.bq, fila: o => `class="clic" ${abre(o.k, 'odb')}`,
    vacio: 'No hay ODB con este filtro',
    filtros: [{ k: 'est', t: 'Estado', ops: OBE.filter(e => hay.has(e[0])).map(e => [e[0], e[1]]), nombre: v => (OBE.find(e => e[0] === v) || [0, v])[1], test: (o, v) => o.est === v },
      { k: 'cl', t: 'Clase', ops: [['eq', 'De equipo'], ['mt', 'De material']], test: (o, v) => !!o.eq === (v === 'eq') },
      { k: 'atr', t: 'Atraso', oculto: true, ops: [['si', 'Llegan tarde'], ...ATR.map(z => [z[0], z[1]])], test: (o, v) => o.dv != null && (v === 'si' ? o.dv < 0 : ATR.find(z => z[0] === v)[2](-o.dv)) }] };
}

// --- Gráficos -----------------------------------------------------------------------
const ley = (...x) => `<span class="trk-ley">${x.join('')}</span>`;
const LEY_M = ley(mu('acento', 'Sin compra y ya requerido'), mu('', 'Sin compra, a tiempo'), mu('gris', 'Comprado, por llegar'));
const LEY_C = ley(mu('acento', 'Requerimiento vencido'), mu('', 'A tiempo'), mu('gris', 'Comprado')), LEY_S = ley(mu('acento', 'Requerimiento vencido'), mu('', 'A tiempo'));
const resto = (n, cuanto, que) => n > 0 ? `<p class="nota">Y ${num(cuanto)} más en otros ${num(n)} ${que}.</p>` : '';
// Materiales que faltan, por un campo (o varios valores a la vez): sin compra ya requeridos, sin compra a tiempo y comprados por llegar.
function faltan(M, de, { k, sel, tope = 10, que, sub, rot = x => x }) {
  const m = new Map();
  for (const g of M) if (g.et !== 'Recibido') for (const v of [de(g)].flat()) if (v) { const o = m.get(v) || m.set(v, { v, t: 0, s: 0, c: 0 }).get(v); if (g.fte !== 'sin') o.c++; else if (g.late > 0) o.t++; else o.s++; }
  const n = o => o.t + o.s + o.c, xs = [...m.values()].sort((a, b) => n(b) - n(a) || b.t - a.t || COL.compare(a.v, b.v)), ver = xs.slice(0, tope); if (!xs.length) return nada('Todo está recibido');
  return barras(ver.map(o => ({ etiqueta: rot(o.v), sub: sub ? sub(o.v) : '', valor: n(o), texto: num(n(o)), partes: [{ valor: o.t, tipo: 'acento' }, { valor: o.s }, { valor: o.c, tipo: 'gris' }], sel: sel === o.v, attr: filtra(T, k, o.v),
    tip: `${rot(o.v)}: ${plural(o.t, 'material', 'materiales')} sin compra y ya requeridos · ${num(o.s)} sin compra a tiempo · ${num(o.c)} comprados por llegar` })), { max: n(xs[0]) * 1.03 })
    + resto(xs.length - ver.length, xs.slice(tope).reduce((t, o) => t + n(o), 0), que);
}
// Columnas con su cifra encima. item: {etiqueta, valor, tipo, tip, sel, attr}
function columnas(items) {
  const mayor = Math.max(1, ...items.map(i => i.valor)), p = 10 ** Math.floor(Math.log10(mayor)), paso = [.2, .5, 1, 2, 5].map(k => k * p).find(x => x >= 1 && mayor / x <= 5) || p * 10, tope = Math.ceil(mayor / paso) * paso, eje = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  return `<div class="gc gmes trk-col"><div class="gc-y">${eje.map(t => `<span style="bottom:${t / tope * 100}%">${num(t)}</span>`).join('')}</div><div class="gc-a"><div class="gc-r">${eje.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
    ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip)}" ${i.attr} ${boton}><div class="gc-b">${i.valor ? `<div style="height:${(i.valor / tope * 100).toFixed(1)}%;animation-delay:${n * 25}ms"><em>${num(i.valor)}</em><i class="${i.tipo || ''}" style="flex:1"></i></div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}</div></div>`;
}
// Qué ODB llegan cada semana. Una ODB con entregas en dos semanas cuenta en las dos.
function llegadas(xs, hoy, sel) {
  const m = new Map(); xs.forEach(r => { if (r.sem) (m.get(r.sem) || m.set(r.sem, new Map()).get(r.sem)).set(r.o ? r.o.k : `${r.m}|${r.mr}`, r); });
  const s0 = lunes(hoy), sem = ['antes', ...Array.from({ length: SEMANAS }, (_, i) => masDias(s0, 7 * i)), 'luego', ...(m.has('sin') ? ['sin'] : [])]; if (!m.size) return nada('Nada por llegar');
  const corto1 = { antes: 'Vencida', luego: 'Luego', sin: 'Sin fecha' };
  return columnas(sem.map(k => { const os = [...(m.get(k) || new Map()).values()], quien = os.slice(0, 6).map(r => recorta(nombre(r.o ? r.o.tipo : r.ti), 34));
    return { etiqueta: corto1[k] || diaMes(k), valor: os.length, tipo: k === 'antes' ? 'acento' : '', sel: sel === k, attr: filtra(T, 'sem', k), tip: `${semanaN(k)}: ${plural(os.length, 'ODB', 'ODB')}${quien.length ? ` · ${quien.join(' · ')}${os.length > 6 ? ` y ${os.length - 6} más` : ''}` : ''}` }; }));
}
// ODB abiertas de cada proveedor: las que llegan después de lo requerido y las que van a tiempo.
const pvDe = o => (o.lin.find(r => r.pv) || {}).pv || o.prov;
function proveedores(os, sel) {
  const xs = [...agrupar(os, pvDe)].map(([p, rs]) => ({ p, n: rs.length, t: rs.filter(o => o.dv < 0).length, d: Math.max(0, ...rs.map(o => -(o.dv ?? 0))) })).sort((a, b) => b.t - a.t || b.d - a.d || b.n - a.n), ver = xs.slice(0, 10); if (!xs.length) return nada('Sin ODB abiertas');
  return barras(ver.map(x => ({ etiqueta: provCorto(x.p), sub: x.d ? `hasta ${num(x.d)} días` : '', valor: x.n, texto: num(x.n), partes: [{ valor: x.t, tipo: 'acento' }, { valor: x.n - x.t }], sel: sel === x.p, attr: filtra(T, 'pv', x.p),
    tip: `${x.p}: ${num(x.t)} de ${plural(x.n, 'ODB abierta llega', 'ODB abiertas llegan')} tarde${x.d ? `, la peor ${plural(x.d, 'día', 'días')} después de lo requerido` : ''}` })), { max: Math.max(...ver.map(x => x.n)) * 1.03 })
    + resto(xs.length - ver.length, xs.slice(10).reduce((t, x) => t + x.n, 0), 'proveedores');
}

// --- Pestañas ---------------------------------------------------------------------
const va = (tab, t, k, v) => `data-a="va" data-tab="${tab}" data-t="${t}" data-k="${k}" data-v="${v}"`;
// La lista de materiales: una fila por compra. La tabla recibe las filas ya filtradas y agrupadas; al asistente se le dejan las líneas, que es lo que él cuenta.
function listaMateriales(c, K, d, M) {
  c.v.res = c.v.res || {};
  const e = K.e, v = { ...c.v, t: { ...c.v.t, [T]: { ...e, q: '', f: {} } } }, n = M.filter(g => g.et !== 'Recibido').length;
  const html = tarjetaTabla(v, { ...d, filas: M, filtros: [], chips: [], busca: null, cabecera: `<span class="eti">${n && n < M.length ? `${num(n)} por llegar de ` : ''}${plural(M.length, 'material', 'materiales')} · ${plural(K.x.length, 'línea', 'líneas')}</span>` });
  c.v.res[T] = K.x; return html;
}
const cobertura = xf => { const s = { tot: 0, sin: 0, nsin: 0, con: 0, ncon: 0, ali: 0, sgf: 0 };
  for (const r of xf) { const q = r.q || 0; s.tot += q; if (r.fte === 'sin') { s.sin += q; s.nsin++; } else if (r.fte === 'con') { s.con += q; s.ncon++; } else { s.ali += q; if (r.gs === SGF) s.sgf += q; } } return s; };

function resumen(c, K, d, A, O) {
  const D = c.D, f = K.f, M = materiales(K.x, D.hoy), sin = k => K.F(k) === K.x ? M : materiales(K.F(k), D.hoy);
  const alta = A.filter(g => g.c === 'alta'), B = O.filter(o => o.ab), tarde = B.filter(o => o.dv < 0), peor = tarde.reduce((m, o) => Math.max(m, -o.dv), 0), s = cobertura(K.F('fte'));
  const p30 = K.x.filter(r => r.lli === 1), ven = K.x.filter(r => r.lli === 0).length, o30 = new Set(p30.map(r => r.o ? r.o.k : `${r.m}|${r.mr}`)).size;
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Requeridos sin compra', icono: 'alerta', valor: num(alta.length), sufijo: `de ${num(A.length)} materiales`, attr: va('sin', TA, 'crit', 'alta'), tip: 'Materiales sin comprar cuya fecha requerida ya pasó', pie: `<span>${alta.length ? `El más antiguo, hace ${plural(Math.max(...alta.map(g => -g.d)), 'día', 'días')}` : 'Ninguno con la fecha vencida'}</span>` })}
      ${cifra({ titulo: 'ODB con atraso', icono: 'reloj', valor: num(tarde.length), sufijo: `de ${num(B.length)} abiertas`, attr: va('odb', TO, 'atr', 'si'), tip: 'La fecha proyectada es posterior a la requerida', pie: `<span>${peor ? `Hasta ${plural(peor, 'día', 'días')} de atraso` : 'Todas a tiempo'}</span>` })}
      ${cifra({ titulo: 'Llegadas en 30 días', icono: 'calendario', valor: num(o30), sufijo: 'ODB', pie: `<span>${ven ? `${plural(ven, 'línea vencida', 'líneas vencidas')} sin llegar` : 'Nada vencido por llegar'}</span>`, tip: `${plural(p30.length, 'línea llega', 'líneas llegan')} en los próximos 30 días`, sel: !!f.prox, attr: `data-a="tch" data-t="${T}" data-k="prox"` })}
      ${cifra({ titulo: 'Cantidades compradas', icono: 'caja', valor: s.tot ? `${num(100 * (s.con + s.ali) / s.tot, 2)} %` : '—', attr: abre('1', 'etapas'), tip: `(Cantidades con ODB + cantidades del aliado) / total de cantidades: ${num(s.con + s.ali)} de ${num(s.tot)}`, pie: `<span>Faltan ${num(s.sin)} unidades</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Material pendiente por ubicación', icono: 'caja', extra: LEY_M, cuerpo: faltan(sin('sp'), g => g.sp, { k: 'sp', sel: f.sp, que: 'subproyectos' }) })}
    ${tarjeta({ ancho: 'c5', titulo: 'ODB atrasadas por proveedor', icono: 'usuario', extra: ley(mu('acento', 'ODB tarde'), mu('', 'A tiempo')), cuerpo: proveedores((f.pv ? odbDe(K.F('pv')) : O).filter(o => o.ab), f.pv) })}
    ${tarjeta({ ancho: 'c7', titulo: 'Llegadas por semana', icono: 'calendario', extra: ley(mu('acento', 'Vencida'), mu('', 'ODB por llegar')), cuerpo: llegadas(K.F('sem'), D.hoy, f.sem) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Equipos pendientes por tipo', icono: 'llave', extra: LEY_C, cuerpo: faltan(sin('eq'), g => g.eq, { k: 'eq', sel: f.eq, que: 'tipos' }) })}
    ${listaMateriales(c, K, d, M)}`;
}

// Las cantidades por etapa y especialidad, completas: la ventana de la cifra «Cantidades compradas».
function fichaEtapas(K) {
  const s = cobertura(K.x), pct = q => porc(q, s.tot, 1);
  return ventana({ titulo: 'Cantidades por etapa y especialidad', sub: `${num(s.tot)} unidades en ${plural(K.x.length, 'línea', 'líneas')} · ${plural(new Set(K.x.map(r => r.mrk)).size, 'MR', 'MR')}`, cuerpo: `
    ${datos([['Sin ODB', `${num(s.sin)} · ${pct(s.sin)}`], ['Con ODB o en tránsito', `${num(s.con)} · ${pct(s.con)}`], ['Aliado, suma global fija', `${num(s.sgf)} · ${pct(s.sgf)}`], ['Aliado, suministro', `${num(s.ali - s.sgf)} · ${pct(s.ali - s.sgf)}`]])}
    ${matrizEtapas(K.x, K.f)}` });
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
    <tr><th>Especialidad</th>${cols.map(e => `<th data-tip="${h(`${e} · ${ET[e][1]}`)}">${h(ET[e][0].replace('Planeación', 'Plan.').replace(' aliado', ''))}</th>`).join('')}<th class="t">Total</th></tr></thead>
    <tbody>${filas.map(g => `<tr><th>${h(g)}</th>${cols.map(e => celda(M.get(g)[e] || 0, mx.get(e), M.get(g).t, `data-a="celda" data-es="${h(g)}" data-gs="${h(e)}"`, `${g} · ${e}: ${num(M.get(g)[e] || 0)}`, f.es === g && f.gs === e)).join('')}${celda(M.get(g).t, mxt, 0, '', `${g}: ${num(M.get(g).t)}`)}</tr>`).join('')}</tbody>
    <tfoot><tr><th>Total general</th>${cols.map(e => `<td class="t" data-tip="${h(`${e}: ${num(tc.get(e))}`)}">${num(tc.get(e))}<small>${porc(tc.get(e), tot, 1)}</small></td>`).join('')}<td class="t">${num(tot)}</td></tr></tfoot></table></div>`;
}

// --- Sin comprar --------------------------------------------------------------------
// Hace cuánto se requería (o cuánto falta), en días. Los rangos parten donde parte la criticidad: hoy y 90 días.
const EDAD = [['a1', 'Hace más de un año', d => d < -365], ['a2', 'Hace 181 a 365 días', d => d < -180], ['a3', 'Hace 91 a 180 días', d => d < -90], ['a4', 'Hace 1 a 90 días', d => d < 0], ['f1', 'En los próximos 90 días', d => d <= 90], ['f2', 'En más de 90 días', d => d > 90]];
const edadDe = g => g.d == null ? 'sin' : EDAD.find(z => z[2](g.d))[0], edadN = v => (EDAD.find(z => z[0] === v) || [0, 'Sin fecha requerida'])[1];
const defSin = A => ({ id: TA, cosa: 'materiales', titulo: 'Prioridad de compra', icono: 'alerta', filas: A, por: 10, sinBarra: true, orden: ['crit', -1], cols: COLS_A, vacio: 'No hay materiales sin comprar con este filtro',
  filtros: [{ k: 'crit', t: 'Urgencia', ops: CRIT.map(z => [z[0], z[0] === 'alta' ? 'Requerimiento vencido' : z[0] === 'media' ? 'En 90 días o menos' : z[0] === 'baja' ? 'En más de 90 días' : 'Sin fecha']), test: (g, v) => g.c === v },
    { k: 'edad', t: 'Requerido', oculto: true, ops: [...EDAD.map(z => [z[0], z[1]]), ['sin', 'Sin fecha requerida']], test: (g, v) => edadDe(g) === v }], fila: g => `class="clic" ${g.n === 1 ? abre(g.i) : abre(g.id, 'gru')}` });
function pendientes(c, K, A, dA) {
  const f = K.f, fa = estadoTabla(c.v, TA).f, x = filtrar(c.v, dA), C = transferencias(K.x), alta = filtrar(c.v, dA, ['crit']).filter(g => g.c === 'alta'), media = filtrar(c.v, dA, ['crit']).filter(g => g.c === 'media'), viejo = x.filter(g => g.d != null).sort((a, b) => a.d - b.d)[0];
  // Las gráficas por especialidad, clúster y etapa dejan fuera su propio filtro, que es de las líneas.
  const A2 = k => f[k] ? filtrar(c.v, defSin(sinComprar(K.F(k), c.D.hoy))) : x, rot = d => d < 0 ? `hace ${plural(-d, 'día', 'días')}` : `en ${plural(d, 'día', 'días')}`;
  const partida2 = (xs, k, sel, o = {}) => faltan(xs.map(g => ({ ...g, fte: 'sin', late: g.d == null ? null : -g.d })), o.de || (g => g[k]), { k, sel, ...o });
  const llega = new Map(); K.x.forEach(r => { if (r.fte === 'sin' && r.loc && r.tin) llega.set(r.loc, r.tin); });
  const cu = e => filtrar(c.v, dA, ['edad']).filter(g => edadDe(g) === e), edades = [...EDAD.map(z => z[0]), 'sin'].map(k => ({ k, n: cu(k).length })).filter(o => o.n), sinPedir = x.filter(g => g.eti === 0).length;
  const dC = { id: TC, cosa: 'materiales', titulo: 'Traslados entre bodegas por recibir', icono: 'ruta', filas: C, por: 10, sinBarra: true, cols: COLS_C, orden: ['eta', 1], vacio: 'No hay transferencias en curso con este filtro', fila: g => `class="clic" ${abre(g.id, 'sbt')}` };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Fecha requerida vencida', icono: 'alerta', valor: num(alta.length), sufijo: `de ${num(A.length)} materiales`, sel: fa.crit === 'alta', attr: filtra(TA, 'crit', 'alta'), tip: 'Criticidad alta: la fecha requerida ya pasó', pie: `<span>${num(qs(alta))} unidades</span>` })}
      ${cifra({ titulo: 'Requeridos en 90 días', icono: 'calendario', valor: num(media.length), sufijo: 'materiales', sel: fa.crit === 'media', attr: filtra(TA, 'crit', 'media'), tip: 'Criticidad media: faltan 90 días o menos', pie: `<span>${num(qs(media))} unidades</span>` })}
      ${cifra({ titulo: 'El más atrasado', icono: 'reloj', valor: viejo && viejo.d < 0 ? plural(-viejo.d, 'día', 'días') : 'Ninguno', attr: viejo ? abre(viejo.id, 'gru') : '', pie: viejo ? `<span>${h(nombre(viejo.ti))} · ${h(viejo.sp)}</span>` : '' })}
      ${cifra({ titulo: 'Sin solicitud de pedido', icono: 'doc', valor: num(sinPedir), sufijo: `de ${num(x.length)}`, sel: f.et === ETAPAS[0], attr: filtra(T, 'et', ETAPAS[0]), tip: 'Siguen en planeación del proyecto: ni solicitud de pedido ni compra', pie: `<span>${num(x.length - sinPedir)} ya en trámite</span>` })}
    </div>
    <div class="c5 trk-pila">${tarjeta({ ancho: '', titulo: 'Antigüedad del requerimiento', icono: 'reloj', extra: ley(mu('acento', 'Vencido'), mu('', 'A tiempo')), cuerpo: edades.length ? barras(edades.map(o => ({ etiqueta: edadN(o.k), valor: o.n, texto: num(o.n), tipo: o.k[0] === 'a' ? 'acento' : o.k === 'sin' ? 'gris' : '', sel: fa.edad === o.k, attr: filtra(TA, 'edad', o.k), tip: `${edadN(o.k)}: ${plural(o.n, 'material', 'materiales')} sin comprar` }))) : nada('Nada por comprar') })}
    ${tarjeta({ ancho: '', titulo: 'Materiales por tipo', icono: 'llave', extra: LEY_S, cuerpo: partida2(A2('es'), 'es', f.es, { que: 'especialidades' }) })}</div>
    ${tarjeta({ ancho: 'c7', titulo: 'Materiales por clúster', icono: 'caja', extra: LEY_S, cuerpo: partida2(A2('loc'), 'loc', f.loc, { de: g => [...g.locs], tope: 17, que: 'clústeres', sub: l => llega.has(l) ? `taladro ${fechaCorta(llega.get(l))}` : '' }) })}
    ${tarjetaTabla(c.v, { ...dA, cabecera: `<span class="eti">${plural(x.length, 'material', 'materiales')} · ${num(qs(x))} unidades</span>` })}
    ${C.length || estadoTabla(c.v, TC).q ? tarjetaTabla(c.v, dC) : `<section class="card c12" id="t-${TC}"><header class="cab-c"><h2>${ico('ruta')}Traslados entre bodegas por recibir</h2></header>${nada('Ninguno con este filtro')}</section>`}`;
}

// --- ODB ----------------------------------------------------------------------------
const finMes = f => { const d = new Date(`${f.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1); return masDias(d.toISOString().slice(0, 10), -1); };
function ordenes(c, d) {
  const fo = estadoTabla(c.v, TO).f, x = filtrar(c.v, d), xe = filtrar(c.v, d, ['est']), xa = filtrar(c.v, d, ['atr']), de = k => xe.filter(o => o.est === k), D = c.D, alc = c.e.alc || 'ab', cu = alc === 'todas' ? 'ODB' : 'abiertas';
  const tarde = xa.filter(o => o.dv < 0), peores = x.filter(o => o.dv < 0 && o.f_req && o.f_proy).sort((a, b) => a.dv - b.dv).slice(0, 10), con = x.filter(o => o.p_prod != null && o.est !== 'CERRADA' && o.est !== 'CANCELADA').sort((a, b) => (a.f_proy || '9') < (b.f_proy || '9') ? -1 : 1), fab = con.slice(0, 12);
  const donde = [...agrupar(x, o => o.sp)].map(([s, rs]) => ({ s, n: rs.length, t: rs.filter(o => o.dv < 0).length })).sort((a, b) => b.t - a.t || b.n - a.n);
  const lim = masDias(D.hoy, 30), vis = x.filter(o => o.ab).length, eq = rs => `<span>${num(rs.filter(o => o.eq).length)} de equipo · ${num(rs.filter(o => !o.eq).length)} de material</span>`;
  const linea = !peores.length ? nada('Ninguna ODB llega tarde') : carriles(peores.map(o => ({ etiqueta: recorta(nombre(o.tipo), 30), barras: [{ ini: o.f_req, fin: o.f_proy, texto: `${num(-o.dv)} días · ${provCorto(o.prov)}`, corto: `${num(-o.dv)} días`, tipo: 'acento', attr: abre(o.k, 'odb'),
    tip: `${nombre(o.tipo)} · ODB ${o.odb} de ${o.prov} · requerida ${fechaCorta(o.f_req)} · llega ${fechaCorta(o.f_proy)}` }] })), { desde: `${peores.reduce((m, o) => o.f_req < m ? o.f_req : m, D.hoy).slice(0, 8)}01`, hasta: finMes(peores.reduce((m, o) => o.f_proy > m ? o.f_proy : m, D.hoy)), hoy: D.hoy }).replace(/>ene \d\d(\d\d)</g, '>ene ’$1<');
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Llegan tarde', icono: 'alerta', valor: num(tarde.length), sufijo: `de ${num(xa.length)} ${cu}`, sel: fo.atr === 'si', attr: filtra(TO, 'atr', 'si'), tip: 'La fecha proyectada es posterior a la requerida', pie: `<span>${tarde.length ? `Hasta ${plural(Math.max(...tarde.map(o => -o.dv)), 'día', 'días')} de atraso` : 'Todas a tiempo'}</span>` })}
      ${cifra({ titulo: 'Con la entrega vencida', icono: 'reloj', valor: num(de('VENCIDA').length), sufijo: `de ${num(xe.length)}`, sel: fo.est === 'VENCIDA', attr: filtra(TO, 'est', 'VENCIDA'), tip: 'Ya pasó la fecha de entrega pactada en la ODB', pie: eq(de('VENCIDA')) })}
      ${cifra({ titulo: 'Vigentes', icono: 'calendario', valor: num(de('VIGENTE').length), sufijo: `de ${num(xe.length)}`, sel: fo.est === 'VIGENTE', attr: filtra(TO, 'est', 'VIGENTE'), pie: eq(de('VIGENTE')) })}
      ${cifra({ titulo: 'Falta cargar en SAP', icono: 'caja', valor: num(de('RECIBIDA PEND. CARGUE SAP').length), sufijo: `de ${num(xe.length)}`, sel: fo.est === 'RECIBIDA PEND. CARGUE SAP', attr: filtra(TO, 'est', 'RECIBIDA PEND. CARGUE SAP'), tip: 'Recibidas, pendientes de cargue en SAP', pie: eq(de('RECIBIDA PEND. CARGUE SAP')) })}
    </div>
    ${tarjeta({ titulo: 'Las más atrasadas: de la fecha requerida a la llegada', icono: 'calendario', extra: `<small class="trk-g">${peores.length < tarde.length ? `Las ${peores.length} peores` : ''}</small>`, cuerpo: linea, clase: 'trk-lin' })}
    <div class="c5 trk-pila">${tarjeta({ ancho: '', titulo: 'Días de atraso', icono: 'reloj', extra: ley(mu('acento', 'Tarde'), mu('', 'A tiempo')), cuerpo: xa.length ? barras(ATR.map(([k, t, en]) => { const n = xa.filter(o => o.dv != null && en(-o.dv)).length; return { etiqueta: t, valor: n, cero: true, texto: num(n), tipo: k === 'no' ? '' : 'acento', sel: fo.atr === k, attr: filtra(TO, 'atr', k), tip: `${t}: ${plural(n, 'ODB', 'ODB')}` }; })) : nada('Sin ODB con este filtro') })}
    ${tarjeta({ ancho: '', titulo: 'ODB por subproyecto', icono: 'caja', cuerpo: donde.length ? barras(donde.slice(0, 5).map(z => ({ etiqueta: z.s, valor: z.n, texto: num(z.n), partes: [{ valor: z.t, tipo: 'acento' }, { valor: z.n - z.t }], sel: estadoTabla(c.v, T).f.sp === z.s, attr: filtra(T, 'sp', z.s), tip: `${z.s}: ${num(z.t)} de ${plural(z.n, 'ODB llega', 'ODB llegan')} tarde` }))) + resto(donde.length - 5, donde.slice(5).reduce((t, z) => t + z.n, 0), 'subproyectos') : nada() })}</div>
    ${tarjeta({ ancho: 'c7', titulo: 'Avance de fabricación', icono: 'llave', extra: '<small class="trk-g">Primero lo que llega antes</small>', cuerpo: fab.length ? barras(fab.map(o => ({ etiqueta: recorta(nombre(o.tipo), 34), sub: o.f_proy ? diaMes(o.f_proy) + (o.f_proy.slice(0, 4) === D.hoy.slice(0, 4) ? '' : ` ${o.f_proy.slice(0, 4)}`) : '', valor: o.p_prod, cero: true, texto: `${num(o.p_prod)} %`, tipo: o.f_proy && o.f_proy < lim && o.p_prod < 100 ? 'acento' : '', attr: abre(o.k, 'odb'),
      tip: `${nombre(o.tipo)} · ${o.prov} · ${avances(o, ' · ')} · llega ${fechaCorta(o.f_proy)}` })), { max: 100, ticks: [0, 25, 50, 75, 100], fmt: n => `${n} %` }) + `<p class="trk-pie">${mu('acento', 'Sin terminar y llega en 30 días o ya venció')}${con.length > fab.length ? `<span>Y ${num(con.length - fab.length)} más</span>` : ''}</p>` : nada('Ninguna reporta avance') })}
    ${tarjetaTabla(c.v, { ...d, cabecera: `${vis ? `<button class="btn mini" ${abre('*', 'com')}>${ico('chat')}Comentarios</button>` : ''}${selector('alc', alc, [['ab', 'Abiertas'], ['pend', 'Con líneas pendientes'], ['todas', 'Todas']])}` })}`;
}

// --- Cambios del corte -----------------------------------------------------------------
// Cada movimiento: qué pasó, en una palabra que se entienda, y si pide atención.
const MOVS = [['Recibido', 0], ['Comprado', 0], ['Avanzó de etapa', 0], ['Retrocedió de etapa', 1], ['Llega más tarde', 1], ['Llega antes', 0], ['Cambió de subproyecto', 0], ['Línea nueva', 0], ['Retirado', 0]];
function movidos(C) {
  const m = new Map(), fe = s => s ? fechaCorta(s) : 'Sin fecha', et = r => (ET[r.gs] || ET[r.et] || [r.et])[0];
  C.mov.forEach(([, , , ps], t) => ps.forEach(([x, p]) => {
    const r = x || p, [a, b] = t === 4 || t === 5 ? [fe(p.eta), fe(x.eta)] : t === 6 ? [p.sp, x.sp] : t === 7 ? ['No estaba', et(x)] : t === 8 ? [et(p), 'Retirado'] : [et(p), et(x)], k = [t, r.sp, r.mr, r.ti || r.de, a, b].join('|');
    let g = m.get(k); if (!g) m.set(k, g = { t, a, b, i: x ? x.i : null, sp: r.sp, mr: r.mr, ti: r.ti || r.de || '', de: r.de, n: 0, q: 0, u: new Set(), locs: new Set(), dd: t === 4 ? diasEntre(p.eta, x.eta) : 0 });
    g.n++; g.q += r.q || 0; if (r.u) g.u.add(r.u); if (r.loc) g.locs.add(r.loc);
  }));
  return [...m.values()].map(g => ({ ...g, un: [...g.u].join('/'), o: [4, 3, 0, 1, 8, 7, 2, 5, 6].indexOf(g.t) }));
}
const defMov = G => ({ id: TV, cosa: 'cambios', titulo: 'Detalle de cambios', icono: 'reinicio', filas: G, por: 10, sinBarra: true, orden: ['t', 1], vacio: 'Nada cambió con este filtro', fila: g => g.i == null ? '' : `class="clic" ${abre(g.i)}`,
  filtros: [{ k: 'tipo', t: 'Movimiento', ops: MOVS.map((z, i) => [String(i), z[0]]).filter(z => G.some(g => String(g.t) === z[0])), nombre: v => (MOVS[v] || [v])[0], test: (g, v) => String(g.t) === String(v) }],
  cols: [{ k: 'ti', t: 'Material', clase: 'ancha', val: g => nombre(g.ti), html: g => celMat(g, g.mr) }, { k: 'sp', t: 'Ubicación', val: g => g.sp, html: celDonde }, { k: 'q', t: 'Cantidad', n: 1, val: g => g.q, html: celCant },
    { k: 't', t: 'Movimiento', val: g => g.o, html: g => `<span class="ins${MOVS[g.t][1] ? ' e-INDETERMINADA' : ''}">${MOVS[g.t][0]}</span>` },
    { k: 'a', t: 'Antes y ahora', val: g => g.b, html: g => `${h(g.a)} → <b>${h(g.b)}</b>${g.dd ? `<small class="bl">${num(g.dd)} días más</small>` : ''}` }] });
function cambios(c, K, C, dM) {
  const fm = estadoTabla(c.v, TV).f, f = K.f, n = i => C.mov[i][3].length, ind = t => C.filas.find(z => z[0] === t) || [t, 0, 0], ven = ind('Llegada vencida'), sin = ind('Sin compra (planeación PY, PC y ABA)'), G = dM.filas;
  const tipos = MOVS.map((z, i) => ({ i, t: z[0], mal: z[1], n: n(i) })).filter(z => z.n).sort((a, b) => b.n - a.n), conSigno = d => d ? `${d > 0 ? '+' : '−'}${num(Math.abs(d))}` : 'igual';
  // Dónde: avanza lo que pasó a una etapa siguiente; pide atención lo que retrocedió o llega más tarde; lo demás son líneas nuevas, retiradas o que cambiaron de subproyecto.
  const bien = new Map(), mal = new Map(), otro = new Map(), mas = (m, [x, p]) => { const s = (x || p).sp; m.set(s, (m.get(s) || 0) + 1); }; C.mov[2][3].forEach(z => mas(bien, z)); [3, 4].forEach(i => C.mov[i][3].forEach(z => mas(mal, z))); [6, 7, 8].forEach(i => C.mov[i][3].forEach(z => mas(otro, z)));
  const sps = [...new Set([...bien.keys(), ...mal.keys(), ...otro.keys()])].map(s => ({ s, b: bien.get(s) || 0, m: mal.get(s) || 0, o: otro.get(s) || 0 })).map(z => ({ ...z, n: z.b + z.m + z.o })).sort((a, b) => b.n - a.n).slice(0, 8);
  const fila = ([t, a, b, bueno, pri, uni]) => {
    const dif = b - a, igual = Math.abs(dif) < (uni ? .05 : 1e-9), val = y => uni ? `${num(y, 1)} %` : num(y);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${igual ? gris('igual') : `<span class="${bueno && dif * bueno < 0 ? 'trk-mal' : ''}">${dif > 0 ? '+' : '−'}${uni ? `${num(Math.abs(dif), 1)} puntos` : num(Math.abs(dif))}</span>`}</td></tr>`;
  };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Recibidas', icono: 'visto', valor: num(n(0)), sufijo: n(0) === 1 ? 'línea' : 'líneas', sel: fm.tipo === '0', attr: filtra(TV, 'tipo', '0'), pie: `<span>Desde el ${h(fechaCorta(C.ant))}</span>` })}
      ${cifra({ titulo: 'Compradas', icono: 'moneda', valor: num(n(1)), sufijo: n(1) === 1 ? 'línea' : 'líneas', sel: fm.tipo === '1', attr: filtra(TV, 'tipo', '1'), pie: `<span>Quedan ${num(sin[2])} sin compra (${conSigno(sin[2] - sin[1])})</span>` })}
      ${cifra({ titulo: 'Llegan más tarde', icono: 'reloj', valor: num(n(4)), sufijo: n(4) === 1 ? 'línea' : 'líneas', sel: fm.tipo === '4', attr: filtra(TV, 'tipo', '4'), pie: `<span>${num(n(5))} ${n(5) === 1 ? 'se adelantó' : 'se adelantaron'}</span>` })}
      ${cifra({ titulo: 'Con la llegada vencida', icono: 'alerta', valor: num(ven[2]), sufijo: ven[2] === 1 ? 'línea' : 'líneas', pie: `<span>Antes eran ${num(ven[1])}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Movimientos por tipo', icono: 'reinicio', extra: ley('<small class="trk-g">Líneas</small>', mu('acento', 'Pide atención')), cuerpo: tipos.length ? barras(tipos.map(z => ({ etiqueta: z.t, valor: z.n, texto: num(z.n), tipo: z.mal ? 'acento' : '', sel: fm.tipo === String(z.i), attr: filtra(TV, 'tipo', String(z.i)), tip: `${C.mov[z.i][1]}: ${plural(z.n, 'línea', 'líneas')}` }))) : nada('Nada cambió con este filtro') })}
    ${tarjeta({ ancho: 'c6', titulo: 'Movimientos por ubicación', icono: 'caja', extra: ley(mu('acento', 'Pide atención'), mu('', 'Avanzó'), mu('gris', 'Otro')), cuerpo: sps.length ? barras(sps.map(z => ({ etiqueta: z.s, valor: z.n, texto: num(z.n), partes: [{ valor: z.m, tipo: 'acento' }, { valor: z.b }, { valor: z.o, tipo: 'gris' }], sel: f.sp === z.s, attr: filtra(T, 'sp', z.s), tip: `${z.s}: ${num(z.b)} avanzaron · ${num(z.m)} retrocedieron o llegan más tarde · ${num(z.o)} nuevas, retiradas o con otro subproyecto` }))) : nada('Nada cambió con este filtro') })}
    ${tarjetaTabla(c.v, { ...dM, cabecera: `<span class="eti">${plural(filtrar(c.v, dM).length, 'cambio', 'cambios')}</span>` })}
    ${tarjeta({ titulo: 'Totales de los dos cortes', icono: 'tabla', cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(fechaCorta(C.ant))}</th><th class="n">${h(fechaCorta(C.act))}</th><th class="n">Cambio</th></tr></thead><tbody>${C.filas.map(fila).join('')}</tbody></table></div>` })}`;
}

export function vista(c) {
  const D = c.D, tab = VER[c.e.tab] ? c.e.tab : 'resumen', K = calc(c), A = sinComprar(K.x, D.hoy), O = odbDe(K.x), d = def(c, K, VER[tab]);
  const tabs = pestanas('tab', tab, [['resumen', 'Resumen'], ['sin', 'Sin comprar', num(A.length)], ['odb', 'ODB', num(O.filter(o => o.ab).length)], ['cambios', 'Cambios del corte']]);
  if (tab === 'cambios') {
    if (!D.cmp) return `${tabs}<div class="bento">${tarjeta({ titulo: 'Cambios frente al corte anterior', icono: 'reinicio', cuerpo: nada('Sin corte anterior para comparar') })}</div>`;
    // Los mismos filtros de las líneas, también para las del corte anterior. Los que solo tiene el corte actual (ODB principal, clúster o semana elegidos en otra pestaña) valen igual para lo que siga existiendo.
    const act = FIL.filter(x => K.f[x.k]), q = plano(K.q).trim().split(/\s+/).filter(Boolean), sel = elegidas.get(K.f._sel), hay = act.length || q.length || sel;
    const C = hay ? D.cmp.parte(r => act.every(x => x.test(r, String(K.f[x.k]))) && q.every(p => r.bq.includes(p)) && (!sel || sel.filas.has(r))) : D.cmp, dM = defMov(movidos(C));
    return `${tabs}${barraDoble(c.v, d, dM)}<div class="bento">${cambios(c, K, C, dM)}</div>`;
  }
  if (tab === 'sin') { const dA = defSin(A); return `${tabs}${barraDoble(c.v, d, dA)}<div class="bento">${pendientes(c, K, A, dA)}</div>`; }
  if (tab === 'odb') { const dO = defOdb(c, O); return `${tabs}${barraDoble(c.v, d, dO)}<div class="bento">${ordenes(c, dO)}</div>`; }
  return `${tabs}${barraFiltros(c.v, d)}<div class="bento">${resumen(c, K, d, A, O)}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------
const TOPE = 1500;
const tablaV = (cab, filas) => `<div class="rollo trk-r"><table class="tabla tg"><thead><tr>${cab.map(t => `<th${t === 'Cant.' ? ' class="n"' : ''}>${h(t)}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody></table></div>`;
// Lista de líneas de un grupo (un material sin comprar, una transferencia).
function listaLineas(titulo, rs) {
  rs = [...rs].sort((a, b) => { const x = a.fre || a.eta || '9', y = b.fre || b.eta || '9'; return x < y ? -1 : x > y ? 1 : 0; });
  const una = de => { const s = [...new Set(rs.map(de).filter(Boolean))]; return s.length === 1 ? h(s[0]) : ''; };   // lo que es igual en todas las líneas va arriba, una sola vez
  return { clase: 'ancha', html: ventana({ titulo, sub: `${num(qs(rs), 1)} unidades en ${plural(rs.length, 'línea', 'líneas')}${rs.length > TOPE ? ` · se muestran las primeras ${num(TOPE)}` : ''}`,
    cuerpo: `${datos([['MR', una(r => r.mr)], ['Subproyecto', una(r => r.sp)], ['Especialidad', una(r => r.es)], ['Etapa', una(r => r.et)], ['Fuente', una(r => r.adq)], ['ODB', una(r => r.odb)], ['Proveedor', una(r => prov(r))], ['Planeación precontractual', una(r => r.opc)]])}
      ${tablaV(['Descripción', 'Ubicación', 'Cant.', 'Etapa', 'Requerida', 'Llega'], rs.slice(0, TOPE).map(r => `<tr class="clic" ${abre(r.i)}><td class="ancha">${dosR(r.de || r.ti)}<small class="bl">${h([r.mr, r.imr && `ítem ${r.imr}`, r.tag].filter(Boolean).join(' · '))}</small></td><td>${h(r.sp)}${r.loc ? `<small class="bl">${h(r.loc)}</small>` : ''}</td>
      <td class="n">${cant(r)}</td><td>${insEtapa(r)}${r.odb ? `<small class="bl">ODB ${h(r.odb)}</small>` : ''}</td><td>${h(fechaCorta(r.fre || r.frp))}</td><td>${r.eta ? h(fechaCorta(r.eta)) : 'Sin fecha'}</td></tr>`))}` }) };
}
function fichaLinea(x) {
  const f = s => s ? h(fechaCorta(s)) : '', v = s => s == null || s === '' ? '' : h(s);
  const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };
  return ventana({ titulo: nombre(x.ti) || x.de || x.mr, sub: `${x.m} · ${x.sp} · ${x.mr}`, insignias: `${insEtapa(x)}${x.lli >= 0 && x.lli < 5 ? insLlegada(x) : ''}${marcaRep(x)}`, cuerpo: `
    ${datos([['Cantidad', cant(x)], ['Etapa', v(x.et)], ['Requerida por el proyecto', f(x.frq)], ['Llegada real / proyectada', f(x.eta)], ['Desviación frente a lo requerido', x.dv == null ? '' : `<span class="${x.dv < 0 ? 'mal' : ''}">${signo(x.dv)} días</span>`],
      ['ODB', x.odb ? (x.o ? `<button class="enl-f" ${abre(x.o.k, 'odb')}>${h(x.odb)}</button>` : v(x.odb)) : '']])}
    ${texto('Descripción', x.de)}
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
  return { clase: 'ancha', html: ventana({ titulo: nombre(o.tipo) || `ODB ${o.odb}`, sub: `ODB ${o.odb} · ${o.prov} · ${o.mod} ${o.sp}`, insignias: `${insOdb(o)}${o.eq ? '<span class="ins">Equipo</span>' : ''}`, cuerpo: `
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
  if (d.tipo === 'etapas') return { clase: 'ancha', html: fichaEtapas(calc(c)) };
  if (d.tipo === 'mat') { const r = D.L[+d.id], k = r && claveMat(r), rs = r ? calc(c).x.filter(x => claveMat(x) === k) : []; return rs.length ? listaLineas(nombre(r.ti || r.de), rs) : ''; }
  if (d.tipo === 'gru' || d.tipo === 'sbt') {
    const x = calc(c).x, [a, b] = String(d.id).split('-').map(Number), rs = d.tipo === 'gru' ? x.filter(r => r.fte === 'sin' && r.eti === a && r.g === b) : x.filter(r => esSbt(r) && r.g === a);
    return rs.length ? listaLineas(nombre(rs[0].ti || rs[0].de), rs) : '';
  }
  const x = D.L[+d.id];
  return x ? { html: fichaLinea(x) } : '';
}

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Una celda de la matriz pone (o quita) a la vez la especialidad y la etapa, y cierra la ventana.
  celda: (d, c) => { c.cerrar(); c.tabla(T, e => { const puesto = e.f.es === d.es && e.f.gs === d.gs; return { f: { ...e.f, es: puesto ? '' : d.es, gs: puesto ? '' : d.gs } }; }, true); },
  // Una cifra del resumen lleva a la pestaña donde se resuelve, con su filtro puesto.
  va: (d, c) => { c.e.tab = d.tab; if (d.tab === 'odb') c.e.alc = 'ab'; c.tabla(d.t, e => ({ f: { ...e.f, [d.k]: d.v } })); },
  limpia: (d, c) => d.ids.split(' ').forEach(id => c.tabla(id, { q: '', f: {} })),
  csv: (d, c) => {
    const filas = calc(c).x;
    descargarCSV(`tracking_${c.D.corte}`, [['Módulo', r => r.m], ['Subproyecto', r => r.sp], ['Especialidad', r => r.es], ['Tipo de equipo', r => r.eq], ['MR', r => r.mr], ['TAG', r => r.tag], ['Tipo de material', r => r.ti], ['Descripción', r => r.de], ['Cantidad', r => r.q], ['Unidad', r => r.u],
      ['Etapa', r => r.et], ['ODB', r => r.odb], ['Proveedor', r => r.pv], ['Entrega ODB', r => r.foc], ['Requerida', r => r.fre], ['Llegada real/proyectada', r => r.eta], ['Recibido SAP', r => r.fsap], ['Estado llegada', r => r.ll], ['Desviación días', r => r.dv]], filas);
    c.aviso(plural(filas.length, 'línea exportada', 'líneas exportadas'));
  },
};
