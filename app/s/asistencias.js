// Asistencias técnicas de vendors: checklist de ingreso, calendario de días, contratos (ODS) y bitácora.
// Lee DATA de la página publicada del tablero. Inventario de funciones que cumple: inventario/09_asistencias.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, fechaCorta, mesCorto, diasEntre, masDias, millones, porc, plural, agrupar, suma, pon, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'asi', TC = 'asi-con', TB = 'asi-bit';
// Código de color: naranja = atención o atraso · negro = normal o hecho · prog (hueco con borde negro) = programado · grises = referencia.
export const ETAPAS = ['Sin solicitud', 'Solicitud enviada', 'ODS creada · en trámites', 'Lista para ingresar', 'En ejecución', 'Ejecutada · falta cierre', 'Cerrada'];
const ET_M = ['resto', 'gris', 'gris2', 'gris2', 'on', 'acento', 'on'];
// Un solo agrupamiento de etapas para la tabla de estatus y para la gráfica por vendor.
export const GRUPOS = [['Por gestionar', [0, 1], 'gris'], ['En trámite', [2, 3], 'gris2'], ['Ejecución y cierre', [4, 5, 6], 'on']];
export const SEM = { 2: ['Atender hoy', 'acento', 'Rojo en el control'], 3: ['Esta semana', 'on', 'Amarillo en el control'], 4: ['Al día', 'gris2', 'Verde en el control'], 1: ['Cerrada', 'gris', 'Asistencia cerrada'] }, SEM_O = [2, 3, 4, 1];
export const semDe = s => SEM[s] || ['Sin semáforo', 'resto', ''];
export const DCAT = [['E', 'Ejecutado con informe', 'on'], ['X', 'Ejecutado sin informe', 'gris2'], ['PV', 'Pasó sin registrar', 'acento'], ['P', 'Programado', 'prog'], ['S', 'Stand-by', 'gris'], ['R', 'Reprogramado', 'gris'], ['C', 'Cancelado', 'resto']];
export const catDe = g => DCAT.find(x => x[0] === g) || [g, `Código ${g}`, 'gris'];
export const VIG = [['Vigente', 'on', 'Vigentes'], ['Vence en ≤30 días', 'on', 'Vencen en 30 días o menos'], ['Vencida', 'acento', 'Vencidas'], ['Suspendida', 'gris2', 'Suspendidas'], ['Sin vigencia registrada', 'gris', 'Sin vigencia registrada']];
// Primero las vencidas, luego las que están por vencer.
const VIG_O = ['Vencida', 'Vence en ≤30 días', 'Vigente', 'Suspendida', 'Sin vigencia registrada'];
// Cuántos documentos le faltan a una asistencia abierta y hace cuánto no tiene novedades en la bitácora.
const NF = ['Ninguno', 'De 1 a 3', 'De 4 a 6', '7 o más'], MOV = ['Hasta 7 días', '8 a 14 días', '15 a 30 días', 'Más de 30 días', 'Nunca'];
// Los pasos del control, dichos completos.
const DOCS = { 'ODS creada': 'ODS creada', Suscrita: 'ODS suscrita', 'Acta inicio': 'Acta de inicio', 'Equipo sitio': 'Equipo en sitio', HSE: 'Ingreso HSE' }, doc = (D, j) => DOCS[D.meta.chk[j]] || D.meta.chk[j];
const vigDe = e => VIG.find(x => x[0] === e) || [e, 'resto', e];
export const frente = fr => fr === 'Centauros' ? 'Estaciones' : fr;
export const esExt = a => a.fr === 'Exteriores', listo = v => v === 'Sí' || v === 'N.A.';
const es = (v, x) => v != null && v !== '' && String(v) === String(x);
const corta = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const pesos = n => `$ ${num(Math.round(n || 0))} COP`, corto = n => `$ ${millones(n || 0)}`;
const dia = (n, d = 1) => n == null ? '—' : num(n, d);
export const lunes = d => masDias(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
const sigMes = m => +m.slice(5) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5) + 1).padStart(2, '0')}`;
const rotMes = (k, primero) => primero || k.slice(5, 7) === '01' ? mesCorto(k) : MESES[+k.slice(5, 7) - 1];
const serie = (a, b, sig) => { const ks = []; for (let k = a; k <= b && ks.length < 400; k = sig(k)) ks.push(k); return ks; };
const rango = (a, b) => a === b ? fechaCorta(a) : a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)}–${fechaCorta(b)}` : `${fechaCorta(a)} – ${fechaCorta(b)}`;
// Días seguidos con la misma categoría, como un solo tramo.
const tramos = cal => cal.reduce((ts, p) => { const u = ts[ts.length - 1]; if (u && u.g === p.g && masDias(u.fin, 1) === p.d) { u.fin = p.d; u.n++; } else ts.push({ ini: p.d, fin: p.d, g: p.g, n: 1 }); return ts; }, []);
export const rangos = ds => tramos([...ds].sort().map(d => ({ d, g: '' }))).map(t => rango(t.ini, t.fin)).join(', ');
const leyenda = (pares, total) => pares.filter(([g]) => total[g]).map(([g, n, m]) => mu(m, n)).join('');

export async function cargar({ texto: leer, constante, tablero }) {
  const D = constante(await leer(tablero.href), 'DATA'), hoy = D.meta.hoy, porId = new Map();
  D.ats.forEach((a, i) => {
    const m = /^\s*(\d)\./.exec(a.etapa || '');
    a.i = i;
    a.ei = m && +m[1] < ETAPAS.length ? +m[1] : 0;   // una etapa desconocida cuenta como la 0
    a.chk = D.meta.chk.map((_, j) => (a.chk || [])[j] || '');
    a.listos = a.chk.filter(listo).length;
    // Un día programado que ya pasó y sigue sin registrar es su propia categoría (PV).
    a.cal = ((D.cal || {})[a.id] || []).map(([d, cod]) => ({ d, cod, g: cod === 'P' && d < hoy ? 'PV' : cod })).sort((p, q) => p.d.localeCompare(q.d));
    a.cc = {}; a.cal.forEach(p => { a.cc[p.g] = (a.cc[p.g] || 0) + 1; });
    a.ejec = (a.cc.E || 0) + (a.cc.X || 0);
    a.sp = Math.max(0, (a.dias || 0) - (a.cal.length - (a.cc.C || 0) - (a.cc.R || 0)));   // contratados sin programar
    a.tramos = tramos(a.cal);
    a.pend = String(a.falta || '').replace(/^[^\wÀ-ÿ¿¡]+/, '');
    a.txt = [a.id, a.ubic, a.eq, a.ven, a.ods, a.marco, a.falta, a.obs].join(' ');
    a.notas = [];
    a.docs = a.ei < 6 ? a.chk.map((v, j) => listo(v) ? -1 : j).filter(j => j >= 0) : [];   // los que le faltan
    a.nf = a.ei < 6 ? (n => !n ? 0 : n < 4 ? 1 : n < 7 ? 2 : 3)(a.docs.length) : '';
    a.mreq = a.freq ? String(a.freq).slice(0, 7) : 'sin';
    a.urg = 'abcde'[SEM_O.indexOf(a.sem) + 1] + (a.prox || a.freq || '9999');   // primero el semáforo, luego lo más cercano
    porId.set(a.id, a);
  });
  (D.hitos || []).forEach((n, i) => { n.i = i; n.a = porId.get(n.at) || null; if (n.a) n.a.notas.push(n); });
  const porOds = {};
  D.contratos.forEach((k, i) => {
    k.i = i; (porOds[k.ods] = porOds[k.ods] || k);
    k.val = k.v1 || k.v0 || 0;
    k.hechos = (k.dant || 0) + (k.dej || 0);
    k.ejec = k.val && k.dc ? k.val * Math.min(1, k.hechos / k.dc) : 0;   // ejecutado estimado, en proporción a los días
    k.anio = String(k.ini || '').slice(0, 4) || (String(k.ods).match(/-(20\d\d)-/) || [])[1] || 'Sin fecha';
    k.clave = String(k.ven || '').toUpperCase().split(' ')[0].replace(/[()]/g, '');
    k.est = k.est || 'Sin vigencia registrada';
  });
  D.ats.forEach(a => {
    a.est = (porOds[a.ods] || {}).est || '';
    a.un = a.notas.map(n => n.f).sort().pop() || ''; a.dsn = a.un ? diasEntre(a.un, hoy) : null;
    a.mov = a.ei === 6 ? '' : a.dsn == null ? 4 : a.dsn <= 7 ? 0 : a.dsn <= 14 ? 1 : a.dsn <= 30 ? 2 : 3;
  });
  return D;
}

export const cabecera = c => `<span class="eti" data-tip="${h(`Fuente: ${c.D.meta.fuente} · generado ${fechaCorta(c.D.meta.generado)} ${String(c.D.meta.generado).slice(11, 16)}`)}">${ico('reloj')}Actualizado ${h(fechaCorta(c.D.meta.hoy))}</span>`;

// --- Tablas y filtros --------------------------------------------------------------
const etapaMu = a => mu(ET_M[a.ei], ETAPAS[a.ei]);
const semMu = a => { const [n, m, t] = semDe(a.sem); return `<span data-tip="${h([t, a.mot].filter(Boolean).join(' · '))}">${mu(m, n)}</span>`; };
const cuadros = (a, CK) => `<span class="chk">${a.chk.map((v, j) => `<i class="${v === 'Sí' ? 'si' : v === 'No' ? 'no' : v === 'N.A.' ? 'na' : ''}" data-tip="${h(`${CK[j]}: ${v || 'vacío'}`)}"></i>`).join('')}</span>`;
const LEY_CHK = `${mu('on', 'Lo tiene')}${mu('acento', 'Requisito pendiente')}${mu('gris', 'No aplica')}${mu('resto', 'Sin dato')}`;
const ley = (...x) => `<span class="as-ley">${x.join('')}</span>`;
const alClic = (f, k, x) => ({ sel: es(f[k], x), attr: filtra(T, k, x) });
// «en 12 días», «hace 9 días», «hoy»: la distancia a la fecha del control.
const falta = (f, hoy) => { const n = diasEntre(hoy, f); return !n ? 'hoy' : n > 0 ? `en ${plural(n, 'día', 'días')}` : `hace ${plural(-n, 'día', 'días')}`; };
const cuando = a => a.prox ? [a.prox, 'Próximo día programado'] : a.freq ? [a.freq, 'La requiere el taladro'] : null;

function def(c, tab) {
  const D = c.D, CK = D.meta.chk, hoy = D.meta.hoy, larga = tab === 'lista';
  const COL = {
    eq: { k: 'eq', t: 'Asistencia', clase: 'as-w', val: a => a.eq, html: a => `<button class="enl-f" ${abre(a.i)}>${h(a.eq)}</button><small class="bl">${h(a.id)} · ${h(a.ven)}</small>` },
    ubic: { k: 'ubic', t: 'Ubicación', clase: 'as-u', val: a => a.ubic, html: a => `${h(a.ubic)}<small class="bl">${h(frente(a.fr))}${a.mod ? ` · ${h(a.mod)}` : ''}</small>` },
    sem: { k: 'sem', t: 'Etapa', val: a => SEM_O.indexOf(a.sem) * 10 + a.ei, html: a => `${semMu(a)}<small class="bl">${h(ETAPAS[a.ei])}</small>` },
    chk: { k: 'chk', t: 'Documentos', val: a => a.listos, html: a => `${cuadros(a, CK)}<small class="bl">${a.listos} de ${CK.length} listos</small>` },
    falta: { k: 'falta', t: 'Requisitos pendientes', clase: 'as-q', val: a => a.ei < 6 ? a.docs.length : -1, html: a => a.docs.length || a.pend ? `<span data-tip="${h(a.pend)}">${h(a.docs.length ? a.docs.map(j => doc(D, j)).join(', ') : corta(a.pend, 95))}</span>` : 'Nada pendiente' },
    urg: { k: 'urg', t: 'Fecha requerida', val: a => a.urg, html: a => { const x = cuando(a); return !x ? '<span class="eti">Sin fecha</span>' : `<span data-tip="${x[1]}">${h(fechaCorta(x[0]))}</span><small class="bl${x[0] < hoy && a.ei < 4 ? ' mal' : ''}">${falta(x[0], hoy)}</small>`; } },
    cons: { k: 'cons', t: 'Obra', n: 1, val: a => a.cons, html: a => a.cons == null ? '—' : `<span data-tip="Avance de construcción">${num(a.cons * 100)} %</span>` },
  };
  const d = {
    id: T, cosa: 'asistencias', titulo: larga ? 'Detalle de asistencias' : 'Prioridades de atención', icono: larga ? 'lista' : 'alerta', filas: D.ats, por: larga ? 10 : 8, sinBarra: true, orden: ['urg', 1], vacio: 'Ninguna asistencia con este filtro',
    cols: larga ? [COL.eq, COL.ubic, COL.sem, COL.chk, COL.urg, COL.cons] : [COL.eq, COL.ubic, COL.sem, COL.falta, COL.urg],
    filtros: [
      { k: 'ven', t: 'Vendor' },
      { k: 'fr', t: 'Frente', rot: frente },
      { k: 'etapa', t: 'Etapa', de: a => a.ei, rot: i => ETAPAS[i] || i, pos: i => +i },
      { k: 'doc', t: 'Requisito', de: a => a.ei < 6 ? a.docs : [], rot: j => CK[j] ? doc(D, j) : j, pos: j => +j },
      { k: 'est', t: 'Vigencia', oculto: tab !== 'contratos', pos: e => VIG.findIndex(v => v[0] === e) },
      // Los demás se ponen con un clic en su gráfica o desde el asistente; puestos, aparecen en la barra.
      { k: 'sem', t: 'Semáforo', oculto: true, rot: s => semDe(s)[0], pos: s => SEM_O.indexOf(+s) },
      { k: 'mod', t: 'Módulo', oculto: true },
      { k: 'ubic', t: 'Clúster', oculto: true },
      { k: 'ods', t: 'ODS', oculto: true },
      { k: 'marco', t: 'Contrato marco', oculto: true },
      { k: 'pas', t: 'Días sin registrar', oculto: true, de: a => a.pas > 0 ? '1' : '', rot: () => 'Con días sin registrar' },
      { k: 'inf', t: 'Informes diarios', oculto: true, de: a => a.infp > 0 ? '1' : '', rot: () => 'Debe informes diarios' },
      { k: 'mreq', t: 'Fecha requerida', oculto: true, rot: m => m === 'sin' ? 'Sin fecha requerida' : `Se requiere en ${mesCorto(m)}` },
      { k: 'nf', t: 'Documentos pendientes', oculto: true, rot: i => NF[i] || i, pos: i => +i },
      { k: 'mov', t: 'Último movimiento', oculto: true, rot: i => MOV[i] || i, pos: i => +i },
    ],
    busca: a => a.txt,
    fila: a => `class="clic" ${abre(a.i)}`,
  };
  d.filtros.forEach(x => { x.de = x.de || (a => a[x.k]); x.rot = x.rot || (v => v); x.nombre = x.rot; x.test = (a, v) => [x.de(a)].flat().some(z => String(z) === String(v)); });
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos, con cuántas asistencias tiene cada uno.
  d.filtros.forEach(x => {
    const n = new Map();
    filtrar(c.v, d, [x.k]).forEach(a => [x.de(a)].flat().forEach(v => { if (v != null && v !== '') n.set(v, (n.get(v) || 0) + 1); }));
    x.ops = [...n.keys()].sort(x.pos ? (p, q) => x.pos(p) - x.pos(q) : (p, q) => String(p).localeCompare(String(q), 'es', { numeric: true })).map(v => [v, `${x.rot(v)} · ${n.get(v)}`]);
  });
  return d;
}

// Los contratos que corresponden a las asistencias filtradas: por frente, contrato marco y ODS; con cualquier filtro puesto,
// además su ODS es la de alguna asistencia o (sin filtro de ODS) su vendor coincide en la primera palabra.
export function contratosDe(D, R, e) {
  const f = e.f, activo = !!String(e.q || '').trim() || Object.values(f).some(Boolean);
  const ods = new Set(R.map(a => a.ods)), ven = new Set(R.map(a => String(a.ven || '').toUpperCase().split(' ')[0]));
  return D.contratos.filter(k => (!f.fr || k.fr === f.fr) && (!f.marco || k.marco === f.marco) && (!f.ods || k.ods === f.ods) && (!activo || ods.has(k.ods) || (!f.ods && ven.has(k.clave))));
}
const defCon = Co => ({
  id: TC, cosa: 'contratos', titulo: 'Detalle de contratos', icono: 'doc', filas: Co, por: 10, sinBarra: true, orden: ['est', 1], vacio: 'Ningún contrato con este filtro',
  cols: [
    { k: 'ven', t: 'Contrato', clase: 'as-w', val: k => k.ven, html: k => `<button class="enl-f" ${abre(k.i, 'ods')}>${h(k.ven)}</button><small class="bl">ODS ${h(k.ods)}</small>` },
    { k: 'est', t: 'Vigencia', val: k => 'fabcde'[VIG_O.indexOf(k.est) + 1] + (k.fin || '9999'), html: k => `${mu(vigDe(k.est)[1], k.est)}<small class="bl">${k.fin ? `hasta ${h(fechaCorta(k.fin))}` : 'sin fecha de fin'}</small>` },
    { k: 'dc', t: 'Días contratados', n: 1, val: k => k.dc, html: k => k.dc ? `<b>${dia(k.dc)}</b><small class="bl">${dia(k.hechos)} ejecutados</small>` : '—' },
    { k: 'saldo', t: 'Días disponibles', n: 1, val: k => k.saldo, html: k => k.saldo == null ? '—' : `<b class="${k.saldo > 0 && k.est === 'Vencida' ? 'mal' : ''}">${dia(k.saldo)}</b>${k.dpro ? `<small class="bl">${dia(k.dpro)} programados aparte</small>` : ''}` },
    { k: 'val', t: 'Valor', n: 1, val: k => k.val || null, html: k => k.val ? `<b data-tip="${h(pesos(k.val))}">${corto(k.val)}</b><small class="bl" data-tip="${h(`Ejecutado estimado ${pesos(k.ejec)}`)}">${porc(k.ejec, k.val)} ejecutado</small>` : '—' },
  ],
  busca: k => [k.ven, k.ods, k.marco, k.adm, k.obj, k.notas].join(' '),
  fila: k => `class="clic" ${abre(k.i, 'ods')}`,
});
// La bitácora: notas de las asistencias filtradas, con su propio buscador (no lo borra «Quitar filtros» de la barra).
function defBit(D, R) {
  const ids = new Set(R.map(a => a.id)), filas = (D.hitos || []).filter(n => ids.has(n.at));
  return {
    id: TB, cosa: 'notas', titulo: 'Notas', icono: 'chat', filas, por: 10, orden: ['f', -1], vacio: 'Ninguna nota con este filtro',
    filtros: [{ k: 'mes', t: 'Mes', ops: [...new Set(filas.map(n => String(n.f).slice(0, 7)))].sort().reverse().map(m => [m, mesCorto(m)]), nombre: mesCorto, test: (n, m) => String(n.f).slice(0, 7) === m }],
    cols: [
      { k: 'f', t: 'Fecha', val: n => n.f, html: n => h(fechaCorta(n.f)) },
      { k: 'at', t: 'Asistencia', clase: 'as-a', val: n => n.a ? n.a.eq : n.at, html: n => `${n.a ? `<button class="enl-f" ${abre(n.a.i)}>${h(n.a.eq)}</button>` : `<b>${h(n.at)}</b>`}<small class="bl">${n.a ? `${h(n.at)} · ` : ''}${h(n.ven)} · ${h(n.ubic)}</small>` },
      { k: 't', t: 'Nota', clase: 'ancha', html: n => h(n.t) },
    ],
    busca: n => `${n.at} ${n.ven} ${n.ubic} ${n.t}`,
    fila: n => n.a ? `class="clic" ${abre(n.a.i)}` : '',
  };
}

// --- Gráficos que faltaban ------------------------------------------------------------
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [1, 2, 5, 10].map(k => k * p).find(v => tope / v <= 5) || 10 * p; };
// Columnas apiladas por periodo. item: {etiqueta, partes: [{valor, tipo}], tip, hoy, attr, sel}. La primera parte queda abajo.
function apiladas(items) {
  const total = i => suma(i.partes, p => p.valor), mayor = Math.max(1, ...items.map(total)), paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso;
  const ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, k) => k * paso).reverse();
  return `<div class="gc gmes${items.length > 20 ? ' densa' : ''}"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${num(t)}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.hoy ? ' hoy' : ''}${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><div class="gc-b">${total(i) ? `<div style="height:${(total(i) / tope * 100).toFixed(2)}%;animation-delay:${n * 12}ms">${[...i.partes].reverse().filter(p => p.valor > 0).map(p => `<i class="${p.tipo}" style="flex:${p.valor}"></i>`).join('')}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}
// Días programados desde hoy hasta dentro de 21 días, por fecha.
export function proximos(R, hoy) {
  const fin = masDias(hoy, 21), m = new Map();
  R.forEach(a => a.cal.forEach(p => { if (p.cod === 'P' && p.d >= hoy && p.d <= fin) (m.get(p.d) || m.set(p.d, []).get(p.d)).push(a); }));
  return [...m.entries()].sort((p, q) => p[0].localeCompare(q[0]));
}
// Barras de asistencias: en naranja, las de atender hoy; en negro, las demás. `clic`: {sel, attr}.
const HOY = a => a.sem === 2, LEY_HOY = ley(mu('acento', 'Atender hoy'), mu('', 'Las demás'));
const barraAsis = (rs, etiqueta, clic, extra = {}) => { const n = rs.filter(HOY).length; return { etiqueta, valor: rs.length, partes: [{ valor: n, tipo: 'acento' }, { valor: rs.length - n }], html: `<b>${num(rs.length)}</b>`, tip: `${etiqueta}: ${plural(rs.length, 'asistencia', 'asistencias')}, ${num(n)} para atender hoy`, ...clic, ...extra }; };
// Los días contratados con cada vendor: lo ejecutado, lo que pasó sin registrar, lo que viene y lo que no tiene fecha.
const USO = [['Ejecutados', '', a => a.dejec || 0], ['Vencidos sin registro', 'acento', a => a.pas || 0], ['Programados', 'prog', a => Math.max(0, (a.dpend || 0) - (a.pas || 0))], ['Sin fecha', 'resto', a => Math.max(0, (a.dias || 0) - (a.dejec || 0) - (a.dpend || 0))]];
const LEY_USO = ley(...USO.map(([t, m]) => mu(m, t)));
const barraUso = (rs, etiqueta, sub, clic) => { const p = USO.map(([t, tipo, de]) => ({ t, tipo, valor: suma(rs, de) })), dc = suma(rs, a => a.dias); return { etiqueta, sub, valor: suma(p, x => x.valor), partes: p, html: `<b>${dia(p[0].valor)}</b><small>${dc ? `de ${dia(dc)}` : 'sin contratar'}</small>`, tip: `${etiqueta}: ${dia(dc)} días contratados · ${p.filter(x => x.valor).map(x => `${x.t.toLowerCase()} ${dia(x.valor)}`).join(' · ')}`, ...clic }; };

// --- Resumen ------------------------------------------------------------------------
function resumen(x) {
  const { D, f, F, R, hoy } = x, CK = D.meta.chk, Fs = F('sem'), nS = s => Fs.filter(a => a.sem === s).length, Fp = F('pas').filter(a => a.pas > 0);
  const dc = suma(R, a => a.dias), dj = suma(R, a => a.dejec), px = proximos(R, hoy), nPx = new Set(px.flatMap(p => p[1].map(a => a.id))).size;
  const ab = F('doc').filter(a => a.ei < 6), docs = CK.map((_, j) => ({ t: doc(D, j), j, rs: ab.filter(a => a.docs.includes(j)) })).filter(o => o.rs.length).sort((p, q) => q.rs.length - p.rs.length);
  const Fe = F('etapa'), vens = [...agrupar(F('ven'), a => a.ven)], porN = [...vens].sort((p, q) => q[1].length - p[1].length || String(p[0]).localeCompare(String(q[0]), 'es')), porD = vens.filter(v => suma(v[1], a => (a.dias || 0) + (a.dejec || 0) + (a.dpend || 0))).sort((p, q) => suma(q[1], a => a.dias) - suma(p[1], a => a.dias));
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Atender hoy', icono: 'alerta', valor: num(nS(2)), sufijo: `de ${num(Fs.length)}`, ...alClic(f, 'sem', 2), tip: SEM[2][2], pie: `<span>${num(nS(3))} más para esta semana</span>` })}
      ${cifra({ titulo: 'Ingresos en 21 días', icono: 'calendario', valor: num(nPx), sufijo: nPx === 1 ? 'asistencia' : 'asistencias', attr: pon('tab', 'dias'), tip: 'Con días programados desde hoy hasta dentro de 21 días', pie: px.length ? `<span>La primera, ${h(falta(px[0][0], hoy))}</span>` : '<span>Ninguna programada</span>' })}
      ${cifra({ titulo: 'Días vencidos sin registro', icono: 'reloj', valor: dia(suma(Fp, a => a.pas)), ...alClic(f, 'pas', '1'), tip: 'Días programados que ya pasaron y nadie registró', pie: `<span>En ${plural(Fp.length, 'asistencia', 'asistencias')}</span>` })}
      ${cifra({ titulo: 'Días ejecutados', icono: 'visto', valor: dia(dj), sufijo: `de ${dia(dc)}`, attr: pon('tab', 'dias'), tip: 'Días ejecutados frente a los días contratados', pie: `<span>${porc(dj, dc)} de lo contratado</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Documentos pendientes por tipo', icono: 'doc', extra: LEY_HOY, cuerpo: docs.length ? barras(docs.map(o => barraAsis(o.rs, o.t, alClic(f, 'doc', o.j)))) : nada('Sin documentos pendientes') })}
    ${tarjeta({ ancho: 'c5', titulo: 'Asistencias por etapa', icono: 'barras', extra: LEY_HOY, cuerpo: Fe.length ? barras(ETAPAS.map((n, i) => barraAsis(Fe.filter(a => a.ei === i), n, alClic(f, 'etapa', i)))) : nada() })}
    ${tarjeta({ ancho: 'c5', titulo: 'Asistencias por vendor', icono: 'usuario', extra: LEY_HOY, cuerpo: porN.length ? barras(porN.map(([v, rs]) => barraAsis(rs, corta(v, 34), alClic(f, 'ven', v)))) : nada() })}
    ${tarjeta({ ancho: 'c7', titulo: 'Ejecución de días contratados', icono: 'calendario', extra: LEY_USO, cuerpo: porD.length ? barras(porD.map(([v, rs]) => barraUso(rs, corta(v, 34), '', alClic(f, 'ven', v)))) : nada('Sin días contratados con este filtro') })}
    ${tarjetaTabla(x.c.v, x.d)}`;
}

// --- Lista: documentos y fechas de cada asistencia ---------------------------------------
function lista(x) {
  const { D, f, F, R, hoy } = x, CK = D.meta.chk, ab = R.filter(a => a.ei < 6), Fn = F('nf').filter(a => a.ei < 6), Fm = F('mreq').filter(a => a.ei < 6), Fl = F('etapa'), con = (j, v) => ab.filter(a => a.chk[j] === v).length;
  const conFecha = Fm.filter(a => a.freq).map(a => a.mreq).sort(), meses = conFecha.length ? serie(conFecha[0], conFecha[conFecha.length - 1], sigMes) : [], sin = Fm.filter(a => !a.freq), hm = hoy.slice(0, 7), venc = ab.filter(a => a.freq && a.freq < hoy && a.ei < 4);
  const jo = CK.indexOf('ODS creada'), je = CK.indexOf('Equipo sitio');
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Asistencias abiertas', icono: 'llave', valor: num(ab.length), sufijo: `de ${num(R.length)}`, pie: `<span>${plural(new Set(ab.map(a => a.ven)).size, 'vendor', 'vendors')}</span>` })}
      ${cifra({ titulo: 'Sin ODS creada', icono: 'doc', valor: num(jo < 0 ? 0 : F('doc').filter(a => a.ei < 6 && a.docs.includes(jo)).length), ...alClic(f, 'doc', jo), pie: `<span>de ${num(F('doc').filter(a => a.ei < 6).length)} abiertas</span>` })}
      ${cifra({ titulo: 'Con equipo en sitio', icono: 'caja', valor: num(je < 0 ? 0 : con(je, 'Sí')), sufijo: `de ${num(ab.length)}`, pie: `<span>${num(ab.filter(a => a.chk[je] === 'Sí' && a.ei < 4).length)} todavía sin ingresar</span>` })}
      ${cifra({ titulo: 'Fecha requerida vencida', icono: 'alerta', valor: num(venc.length), tip: 'La ruta del taladro ya las requería y no han entrado', pie: '<span>Requeridas y sin ingresar</span>' })}
    </div>
    ${tarjeta({ ancho: 'c5', titulo: 'Número de documentos pendientes', icono: 'doc', extra: LEY_HOY, cuerpo: Fn.length ? barras(NF.map((n, i) => barraAsis(Fn.filter(a => a.nf === i), n, alClic(f, 'nf', i)))) : nada('Ninguna abierta con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Fecha requerida por el taladro', icono: 'calendario', extra: LEY_HOY, cuerpo: meses.length ? `${apiladas(meses.map((m, i) => { const rs = Fm.filter(a => a.mreq === m), n = rs.filter(HOY).length; return { etiqueta: rotMes(m, !i), partes: [{ valor: rs.length - n, tipo: '' }, { valor: n, tipo: 'acento' }], hoy: m === hm, ...(rs.length ? alClic(f, 'mreq', m) : {}), tip: `${mesCorto(m)}: ${plural(rs.length, 'asistencia', 'asistencias')}${rs.length ? ` · ${rs.map(a => a.ubic).slice(0, 5).join(', ')}` : ''}` }; }))}
      ${sin.length ? `<p class="nota"><button class="enl-f" ${filtra(T, 'mreq', 'sin')}>${plural(sin.length, 'asistencia', 'asistencias')} sin fecha requerida</button></p>` : ''}` : nada('Sin fechas requeridas con este filtro') })}
    ${tarjetaTabla(x.c.v, { ...x.d, cabecera: ley(LEY_CHK) })}`;
}

// --- Calendario: días programados y ejecutados -----------------------------------------
function porPeriodo(R, hoy, modo) {
  const clave = modo === 'sem' ? lunes : d => d.slice(0, 7), M = new Map();
  R.forEach(a => a.cal.forEach(p => { const k = clave(p.d), o = M.get(k) || M.set(k, {}).get(k); o[p.g] = (o[p.g] || 0) + 1; }));
  if (!M.size) return nada('Sin días en el calendario con este filtro');
  const ks = [...M.keys()].sort(), todos = serie(ks[0], ks[ks.length - 1], modo === 'sem' ? k => masDias(k, 7) : sigMes), hk = clave(hoy);
  const rot = (k, i) => modo === 'mes' ? rotMes(k, !i) : todos.length <= 14 ? `${+k.slice(8)} ${MESES[+k.slice(5, 7) - 1]}` : +k.slice(8) <= 7 ? (k.slice(5, 7) === '01' || i < 4 ? mesCorto(k) : MESES[+k.slice(5, 7) - 1]) : '';
  return apiladas(todos.map((k, i) => {
    const o = M.get(k) || {}, n = suma(DCAT, s => o[s[0]]);
    return { etiqueta: rot(k, i), partes: DCAT.map(([g, , m]) => ({ valor: o[g] || 0, tipo: m })), hoy: k === hk, attr: n ? abre((modo === 'sem' ? 's' : 'm') + k, 'per') : '',
      tip: `${modo === 'sem' ? `Semana del ${fechaCorta(k)}` : mesCorto(k)}${k === hk ? ' · hoy' : ''}: ${plural(n, 'día', 'días')}${DCAT.filter(s => o[s[0]]).map(s => ` · ${s[1]} ${o[s[0]]}`).join('')}` };
  }));
}
// Un carril por asistencia; cada tramo son días seguidos con el mismo estado. De cerca se ven las semanas alrededor de hoy.
function calendario(R, hoy, todo) {
  const con = R.filter(a => a.cal.length); if (!con.length) return nada('Sin días marcados con este filtro');
  const fs = con.flatMap(a => [a.cal[0].d, a.cal[a.cal.length - 1].d]).concat(hoy).sort(), desde = todo ? masDias(fs[0], -3) : masDias(hoy, -42), hasta = todo ? masDias(fs[fs.length - 1], 3) : masDias(hoy, 56);
  const en = con.filter(a => a.cal[a.cal.length - 1].d >= desde && a.cal[0].d <= hasta && a.cal.some(p => p.d >= desde && p.d <= hasta)), prim = a => (a.cal.find(p => p.d >= hoy) || { d: '9' + a.cal[a.cal.length - 1].d }).d;
  if (!en.length) return nada('Ninguna tiene días cerca de hoy: elija «Todo»');
  return `${carriles(en.sort((p, q) => prim(p).localeCompare(prim(q))).map(a => ({ etiqueta: `${corta(a.ven.split(' ').slice(0, 2).join(' '), 20)} · ${corta(a.ubic, 22)}`, barras: a.tramos.map(t => ({ ini: t.ini, fin: masDias(t.fin, 1), texto: '', tipo: catDe(t.g)[2], attr: abre(a.i), tip: `${a.eq} · ${rango(t.ini, t.fin)} · ${catDe(t.g)[1]}${t.n > 1 ? ` · ${t.n} días` : ''}` })) })), { desde, hasta, hoy })}
    ${en.length < con.length ? `<p class="nota">Otras ${num(con.length - en.length)} tienen días fuera de estas fechas.</p>` : ''}`;
}
function dias(x) {
  const { c, f, F, R, hoy } = x, modo = c.e.dv === 'sem' ? 'sem' : 'mes', todo = c.e.zm === 'todo', tot = {};
  R.forEach(a => Object.entries(a.cc).forEach(([g, n]) => { tot[g] = (tot[g] || 0) + n; }));
  const lg = ley(leyenda(DCAT, tot)), Fp = F('pas').filter(a => a.pas > 0), Fi = F('inf').filter(a => a.infp > 0), dc = suma(R, a => a.dias), dj = suma(R, a => a.dejec), ven = suma(R, a => Math.max(0, (a.dpend || 0) - (a.pas || 0)));
  const entran = [...proximos(R, hoy).reduce((m, [d, as]) => (as.forEach(a => (m.get(a) || m.set(a, []).get(a)).push(d)), m), new Map())], ult = R.flatMap(a => a.cal.filter(p => p.g === 'P').map(p => p.d)).sort().pop();
  const uso = R.filter(a => (a.dias || 0) + (a.dejec || 0) + (a.dpend || 0) > 0).sort((p, q) => (q.pas || 0) - (p.pas || 0) || (q.dias || 0) - (p.dias || 0)), ver = uso.slice(0, 12);
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Días ejecutados', icono: 'visto', valor: dia(dj), sufijo: `de ${dia(dc)}`, pie: `<span>${porc(dj, dc)} de lo contratado</span>` })}
      ${cifra({ titulo: 'Vencidos sin registro', icono: 'alerta', valor: dia(suma(Fp, a => a.pas)), ...alClic(f, 'pas', '1'), pie: `<span>En ${plural(Fp.length, 'asistencia', 'asistencias')}</span>` })}
      ${cifra({ titulo: 'Días programados', icono: 'calendario', valor: dia(ven), pie: `<span>${ult ? `Hasta el ${h(fechaCorta(ult))}` : 'Ninguno'}</span>` })}
      ${cifra({ titulo: 'Informes diarios pendientes', icono: 'doc', valor: dia(suma(Fi, a => a.infp)), ...alClic(f, 'inf', '1'), pie: `<span>En ${plural(Fi.length, 'asistencia', 'asistencias')}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: 'Programación de asistencias', icono: 'calendario', clase: 'as-carr', extra: `${lg}${selector('zm', todo ? 'todo' : 'cerca', [['cerca', 'Cerca de hoy'], ['todo', 'Todo']])}`, cuerpo: calendario(R, hoy, todo) })}
    ${tarjeta({ ancho: 'c7', titulo: modo === 'sem' ? 'Días por semana' : 'Días por mes', icono: 'barras', extra: `${lg}${selector('dv', modo, [['sem', 'Semana'], ['mes', 'Mes']])}`, cuerpo: porPeriodo(R, hoy, modo) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Ingresos de los próximos 21 días', icono: 'reloj', cuerpo: entran.length ? `<ul class="as-ent">${entran.map(([a, ds]) => `<li ${abre(a.i)} ${boton}><p><b>${h(rangos(ds))}</b><small>${falta(ds[0], hoy)}</small></p><div><b>${h(a.eq)}</b><small>${h(a.ven)} · ${h(a.ubic)}</small><small class="${a.docs.length ? 'mal' : ''}">${a.docs.length ? `Le falta ${h(a.docs.map(j => doc(x.D, j)).join(', '))}` : 'Tiene todos los documentos'}</small></div></li>`).join('')}</ul>` : nada('Ninguna programada') })}
    ${tarjeta({ ancho: 'c12', titulo: 'Distribución de días por asistencia', icono: 'llave', extra: LEY_USO, cuerpo: ver.length ? `${barras(ver.map(a => barraUso([a], corta(a.eq, 46), `${a.id} · ${corta(a.ven, 26)}`, { attr: abre(a.i) })))}${uso.length > ver.length ? `<p class="nota">Y otras ${num(uso.length - ver.length)} asistencias: búsquelas arriba o ábralas en la pestaña Asistencias.</p>` : ''}` : nada('Sin días con este filtro') })}`;
}

// --- Contratos ----------------------------------------------------------------------
const LEY_ODS = [['hechos', 'Ejecutados', ''], ['dpro', 'Programados', 'prog'], ['sal', 'Por usar', 'gris']];
function contratos(x) {
  const { c, f, Co, CoV } = x, cv = Co.filter(k => k.val), t0 = suma(cv, k => k.v0), t1 = suma(cv, k => k.val), te = suma(cv, k => k.ejec), anios = [...agrupar(cv, k => k.anio)].sort((p, q) => (p[0] === 'Sin fecha') - (q[0] === 'Sin fecha') || p[0].localeCompare(q[0]));
  const estados = [...new Set([...VIG.map(v => v[0]), ...CoV.map(k => k.est)])].map(e => ({ e, ks: CoV.filter(k => k.est === e) })).filter(o => o.ks.length), venc = CoV.filter(k => k.est === 'Vencida'), pronto = CoV.filter(k => k.est === 'Vence en ≤30 días');
  const conDias = Co.filter(k => k.dc).sort((p, q) => q.dc - p.dc), conVal = [...cv].sort((p, q) => q.val - p.val), rot = k => ({ etiqueta: corta(k.ven, 34), sub: k.ods, attr: abre(k.i, 'ods') }), sal = k => Math.max(0, k.saldo || 0);
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Valor de las ODS', icono: 'moneda', valor: cv.length ? corto(t1) : '—', tip: `${pesos(t1)} · valor inicial ${pesos(t0)} · adiciones ${pesos(t1 - t0)}`, pie: `<span>${num(cv.length)} de ${num(Co.length)} ODS tienen valor</span>` })}
      ${cifra({ titulo: 'Ejecutado estimado', icono: 'visto', valor: cv.length ? porc(te, t1) : '—', tip: `${pesos(te)} · valor actual × días ejecutados ÷ días contratados`, pie: `<span>${corto(te)}, quedan ${corto(t1 - te)}</span>` })}
      ${cifra({ titulo: 'ODS vencidas', icono: 'alerta', valor: num(venc.length), sufijo: `de ${num(CoV.length)}`, ...alClic(f, 'est', 'Vencida'), pie: `<span>Con ${dia(suma(venc, sal))} días sin usar</span>` })}
      ${cifra({ titulo: 'Vencimientos en 30 días', icono: 'reloj', valor: num(pronto.length), ...alClic(f, 'est', 'Vence en ≤30 días'), pie: `<span>${pronto.length ? `La primera, el ${h(fechaCorta(pronto.map(k => k.fin).sort()[0]))}` : 'Ninguna'}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Días disponibles por ODS', icono: 'calendario', extra: ley(...LEY_ODS.map(([, n, m]) => mu(m, n))), cuerpo: conDias.length ? barras(conDias.slice(0, 13).map(k => ({ ...rot(k), valor: k.hechos + (k.dpro || 0) + sal(k), partes: LEY_ODS.map(([q, , m]) => ({ valor: q === 'sal' ? sal(k) : k[q] || 0, tipo: m })), html: `<b>${dia(sal(k))}</b><small>de ${dia(k.dc)}</small>`,
      tip: `${k.ven} · ${dia(k.dc)} días contratados · ejecutados ${dia(k.hechos)} (${dia(k.dant || 0)} antes del control) · programados ${dia(k.dpro || 0)} · por usar ${dia(sal(k))}` }))) + masDe(conDias.length - 13) : nada('Ninguna ODS con días en este filtro') })}
    <div class="c5 as-col">
      ${tarjeta({ ancho: '', titulo: 'Vigencia de las ODS', icono: 'escudo', extra: ley(mu('acento', 'Vencidas')), cuerpo: estados.length ? barras(estados.map(o => ({ etiqueta: o.e, valor: o.ks.length, tipo: o.e === 'Vencida' ? 'acento' : '', html: `<b>${num(o.ks.length)}</b>`, tip: `${o.e}: ${o.ks.map(k => k.ven).join(', ')}`, ...alClic(f, 'est', o.e) }))) : nada() })}
      ${tarjeta({ ancho: '', titulo: 'Valor por año de inicio', icono: 'moneda', extra: ley(mu('', 'Ejecutado'), mu('gris', 'Por ejecutar')), cuerpo: anios.length ? barras(anios.map(([y, ks]) => { const v = suma(ks, k => k.val), b = suma(ks, k => k.ejec); return { etiqueta: y, sub: `${num(ks.length)} ODS`, valor: v, partes: [{ valor: b }, { valor: v - b, tipo: 'gris' }], html: `<b>${corto(v)}</b><small>${porc(b, v)}</small>`, attr: abre(y, 'anio'), tip: `${y} · ${num(ks.length)} ODS · valor inicial ${corto(suma(ks, k => k.v0))} · valor actual ${corto(v)} · ejecutado estimado ${corto(b)}` }; })) : nada('Ninguna ODS con valor en este filtro') })}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: 'Valor contratado por ODS', icono: 'moneda', extra: ley(mu('', 'Ejecutado estimado'), mu('gris', 'Por ejecutar')), cuerpo: conVal.length ? barras(conVal.slice(0, 10).map(k => ({ ...rot(k), valor: k.val, partes: [{ valor: k.ejec }, { valor: k.val - k.ejec, tipo: 'gris' }], html: `<b>${corto(k.val)}</b><small>${porc(k.ejec, k.val)} ejecutado</small>`,
      tip: `${k.ven} · ODS ${k.ods} · valor actual ${pesos(k.val)} · ejecutado estimado ${pesos(k.ejec)} · por ejecutar ${pesos(k.val - k.ejec)}` }))) + masDe(conVal.length - 10) : nada('Ninguna ODS con valor en este filtro') })}
    ${tarjetaTabla(c.v, defCon(Co))}`;
}
const masDe = n => n > 0 ? `<p class="nota">Otras ${num(n)} son más pequeñas: están en la tabla.</p>` : '';

// --- Bitácora -------------------------------------------------------------------------
function bitacora(x) {
  const { c, f, F, R, db, hoy } = x, ab = F('mov').filter(a => a.ei < 6), notas = db.filas, u7 = notas.filter(n => diasEntre(n.f, hoy) <= 7), mudas = ab.filter(a => a.mov === 3), fb = estadoTabla(c.v, TB).f;
  const ms = [...new Set(notas.map(n => String(n.f).slice(0, 7)))].sort(), meses = ms.length ? serie(ms[0], hoy.slice(0, 7), sigMes) : [], sm = meses.length < 5, per = sm ? serie(lunes(notas.map(n => n.f).sort()[0] || hoy), lunes(hoy), k => masDias(k, 7)) : meses;
  const largas = R.filter(a => a.ei < 6 && a.dsn != null).sort((p, q) => q.dsn - p.dsn).slice(0, 8), nunca = ab.filter(a => a.dsn == null), ultima = notas.map(n => n.f).sort().pop();
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Notas de los últimos 7 días', icono: 'chat', valor: num(u7.length), pie: `<span>${ultima ? `La última, ${h(falta(ultima, hoy))}` : 'Sin notas'}</span>` })}
      ${cifra({ titulo: 'Abiertas sin notas', icono: 'alerta', valor: num(nunca.length), sufijo: `de ${num(ab.length)}`, ...alClic(f, 'mov', 4), pie: '<span>Sin entradas en la bitácora</span>' })}
      ${cifra({ titulo: 'Más de 30 días sin novedad', icono: 'reloj', valor: num(mudas.length), sufijo: `de ${num(ab.length)}`, ...alClic(f, 'mov', 3), pie: `<span>${mudas.length ? `La que más, ${plural(Math.max(...mudas.map(a => a.dsn)), 'día', 'días')}` : 'Ninguna'}</span>` })}
      ${cifra({ titulo: 'Notas en total', icono: 'doc', valor: num(notas.length), pie: `<span>De ${plural(new Set(notas.map(n => n.at)).size, 'asistencia', 'asistencias')}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c5', titulo: 'Tiempo sin novedad', icono: 'reloj', extra: ley(mu('acento', 'Más de 30 días')), cuerpo: ab.length ? barras(MOV.map((n, i) => { const rs = ab.filter(a => a.mov === i); return { etiqueta: n, valor: rs.length, tipo: i > 2 ? 'acento' : '', html: `<b>${num(rs.length)}</b>`, tip: `${n}: ${rs.map(a => a.id).join(', ') || 'ninguna'}`, ...alClic(f, 'mov', i) }; })) : nada('Ninguna abierta con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: sm ? 'Notas por semana' : 'Notas por mes', icono: 'barras', cuerpo: notas.length ? apiladas(per.map((k, i) => { const n = notas.filter(z => sm ? lunes(z.f) === k : z.f.slice(0, 7) === k).length, m = k.slice(0, 7); return { etiqueta: sm ? (per.length < 9 || i % 2 === 0 ? `${+k.slice(8)} ${MESES[+k.slice(5, 7) - 1]}` : '') : rotMes(k, !i), partes: [{ valor: n, tipo: '' }], sel: fb.mes === m, attr: n ? filtra(TB, 'mes', m) : '', tip: `${sm ? `Semana del ${fechaCorta(k)}` : mesCorto(k)}: ${plural(n, 'nota', 'notas')}` }; })) : nada('Sin notas con este filtro') })}
    ${tarjeta({ ancho: 'c12', titulo: 'Asistencias con mayor tiempo sin novedad', icono: 'alerta', extra: ley(mu('acento', 'Más de 30 días')), cuerpo: largas.length ? barras(largas.map(a => ({ etiqueta: corta(a.eq, 46), sub: `${a.id} · ${corta(a.ven, 26)}`, valor: a.dsn, tipo: a.dsn > 30 ? 'acento' : '', html: `<b>${plural(a.dsn, 'día', 'días')}</b>`, tip: `${a.eq} · ${a.ven} · ${a.ubic}. Última nota: ${fechaCorta(a.un)}`, attr: abre(a.i) }))) : nada('Ninguna con este filtro') })}
    ${tarjetaTabla(c.v, db)}`;
}

const PEST = { resumen, lista, dias, contratos, bitacora };
export function vista(c) {
  const tab = PEST[c.e.tab] ? c.e.tab : 'resumen', D = c.D, d = def(c, tab), e = estadoTabla(c.v, T), F = (...salvo) => filtrar(c.v, d, salvo), R = F(), db = defBit(D, R);
  // La vigencia filtra los contratos por la suya, tengan o no asistencias.
  const CoV = contratosDe(D, F('est'), { q: e.q, f: { ...e.f, est: '' } }), Co = e.f.est ? CoV.filter(k => k.est === e.f.est) : CoV, x = { c, D, d, f: e.f, F, R, Co, CoV, db, hoy: D.meta.hoy };
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['lista', 'Asistencias', num(R.length)], ['dias', 'Calendario', num(R.filter(a => a.cal.length).length)], ['contratos', 'Contratos', num(Co.length)], ['bitacora', 'Bitácora', num(filtrar(c.v, db).length)]])}
  ${barraFiltros(c.v, d)}
  <div class="bento asist">${PEST[tab](x)}</div>`;
}

// --- Ventanas -------------------------------------------------------------------------
function fichaAsistencia(a, D) {
  const f = fechaCorta, v = t => t == null || t === '' ? '—' : h(t), [sn, sm, st] = semDe(a.sem);
  const grupo = (t, cuerpo) => `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>`;
  const marcas = DCAT.filter(s => a.cc[s[0]]).map(s => mu(s[2], `${s[1]} ${a.cc[s[0]]}`)).join('');
  return ventana({ titulo: `${a.id} · ${a.eq}`, sub: `${a.ven} · ${a.ubic} · ${frente(a.fr)}${a.mod ? ` ${a.mod}` : ''}`,
    insignias: `<span class="ins">${etapaMu(a)}</span><span class="ins" data-tip="${h(st)}">${mu(sm, sn)}</span>`, cuerpo: `
    ${datos([['Motivo del semáforo', v(a.mot)], ['Requisitos pendientes', a.pend ? h(a.pend) : 'Nada pendiente']])}
    ${grupo('Contrato', datos([['ODS', v(a.ods)], ['Contrato marco', v(a.marco)], ['Vigencia de la ODS', f(a.vig)], ['Responsable', v(a.resp)]]))}
    ${grupo('Checklist antes de ingresar', `<ol class="as-pasos">${D.meta.chk.map((t, j) => { const val = a.chk[j]; return `<li class="${listo(val) ? 'as-ok' : val === 'No' ? 'as-no' : ''}"><i>${ico(listo(val) ? 'ok' : val === 'No' ? 'x' : 'reloj')}</i><b>${h(t)}</b><small>${v(val)}</small></li>`; }).join('')}</ol>`)}
    ${grupo('Días, fecha límite y construcción', datos([['Días contratados', dia(a.dias)], ['Fecha requerida por la ruta del taladro', f(a.freq)], ['Avance de construcción', a.cons == null ? '—' : `${num(a.cons * 100)} %`]]))}
    ${grupo('Equipo', datos([['ODB (tracking)', v(a.odb)], ['Llegada a sitio', f(a.lleg)], ['Estado del equipo', v(a.esteq)]]))}
    ${grupo('Calendario', `${datos([['Días ejecutados', dia(a.dejec)], ['Programados pendientes', dia(a.dpend)], ['Próximo día', f(a.prox)], ['Último día', f(a.ult)], ['Informes diarios pendientes', dia(a.infp)], ['Días pasados sin registrar', dia(a.pas)]])}
      <p class="fichas as-marcas">${marcas || '<span class="eti">Sin marcas en el calendario</span>'}</p>`)}
    ${grupo('Cierre', datos([['Informe final', v(a.inff)], ['Acta de cierre', v(a.acta)]]))}
    ${texto('Observaciones y próximo paso', a.obs)}
    ${a.notas.length ? grupo(`Bitácora · ${plural(a.notas.length, 'nota', 'notas')}`, `<ul class="as-mov">${a.notas.map(n => `<li><b>${h(f(n.f))}</b><p>${h(n.t)}</p></li>`).join('')}</ul>`) : ''}` });
}
// Días de calendario por asistencia y estado. L: [{a, d, g}]
function tablaDias(L) {
  const g = new Map();
  L.forEach(o => { const k = o.a.id + '|' + o.g; (g.get(k) || g.set(k, { a: o.a, g: o.g, ds: [] }).get(k)).ds.push(o.d); });
  const orden = k => DCAT.findIndex(s => s[0] === k), filas = [...g.values()].sort((p, q) => String(p.a.id).localeCompare(String(q.a.id), 'es', { numeric: true }) || orden(p.g) - orden(q.g));
  return `<div class="rollo"><table class="tabla tg"><thead><tr><th>Asistencia</th><th>Vendor</th><th>Ubicación</th><th>Estado del día</th><th class="n">Días</th><th>Fechas</th></tr></thead>
    <tbody>${filas.map(o => `<tr class="clic" ${abre(o.a.i)}><td><b>${h(o.a.id)}</b></td><td>${h(o.a.ven)}</td><td>${h(o.a.ubic)}</td><td>${mu(catDe(o.g)[2], catDe(o.g)[1])}</td><td class="n">${num(o.ds.length)}</td><td class="ancha">${h(rangos(o.ds))}</td></tr>`).join('')}</tbody></table></div>`;
}
const diasDe = (R, test) => R.flatMap(a => a.cal.filter(p => test(p.d)).map(p => ({ a, d: p.d, g: p.g })));
function ventanaPeriodo(id, R) {
  const semana = id[0] === 's', k = id.slice(1), L = diasDe(R, semana ? d => lunes(d) === k : d => d.slice(0, 7) === k);
  return { clase: 'ancha', html: ventana({ titulo: `Días de asistencia · ${semana ? `semana del ${fechaCorta(k)}` : mesCorto(k)}`, sub: `${plural(L.length, 'día', 'días')} en el calendario · ${plural(new Set(L.map(o => o.a.id)).size, 'asistencia', 'asistencias')}`,
    cuerpo: L.length ? tablaDias(L) : nada('Sin días en este periodo con los filtros actuales') }) };
}
function ventanaOds(k, R) {
  const as = R.filter(a => a.ods === k.ods), L = diasDe(as, () => true);
  return { clase: 'ancha', html: ventana({ titulo: `${k.ven} · ODS ${k.ods}`, sub: [k.obj, frente(k.fr), k.marco ? `Marco ${k.marco}` : ''].filter(Boolean).join(' · '), insignias: `<span class="ins">${mu(vigDe(k.est)[1], k.est)}</span>`, cuerpo: `
    ${datos([['Días contratados', dia(k.dc)], ['Ejecutados antes del control', dia(k.dant)], ['Ejecutados en el control', dia(k.dej)], ['Programados', dia(k.dpro)], ['Saldo', dia(k.saldo)], ['Asistencias', num(as.length)],
      ['Vigencia', k.ini || k.fin ? `${h(fechaCorta(k.ini))} → ${h(fechaCorta(k.fin))}` : ''], ['Valor inicial', k.v0 ? `<span data-tip="${h(pesos(k.v0))}">${corto(k.v0)}</span>` : ''], ['Adiciones', k.val && k.v0 && k.val !== k.v0 ? `<span data-tip="${h(pesos(k.val - k.v0))}">${corto(k.val - k.v0)}</span>` : ''], ['Valor actual', k.val ? `<span data-tip="${h(pesos(k.val))}">${corto(k.val)}</span>` : ''], ['Ejecutado estimado', k.ejec ? `${corto(k.ejec)} · ${porc(k.ejec, k.val)}` : ''], ['Administrador ECP', h(k.adm || '')]])}
    ${L.length ? tablaDias(L) : `<p class="nada-g corta">Esta ODS no tiene días marcados en el calendario</p>${as.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Asistencia</th><th>Equipo / alcance</th><th>Ubicación</th><th>Etapa</th></tr></thead><tbody>${as.map(a => `<tr class="clic" ${abre(a.i)}><td><b>${h(a.id)}</b></td><td class="ancha">${h(a.eq)}</td><td>${h(a.ubic)}</td><td>${etapaMu(a)}</td></tr>`).join('')}</tbody></table></div>` : ''}`}
    ${texto('Notas del contrato', k.notas)}` }) };
}
function ventanaAnio(y, Co) {
  const ks = Co.filter(k => (k.v0 || k.v1) && k.anio === y).sort((p, q) => q.val - p.val);
  return { clase: 'ancha', html: ventana({ titulo: y === 'Sin fecha' ? 'ODS sin fecha de inicio de vigencia' : `ODS con vigencia que inicia en ${y}`, sub: plural(ks.length, 'ODS con valor', 'ODS con valor'), cuerpo: `
    ${datos([['Valor inicial', `<span data-tip="${h(pesos(suma(ks, k => k.v0)))}">${corto(suma(ks, k => k.v0))}</span>`], ['Valor actual', `<span data-tip="${h(pesos(suma(ks, k => k.val)))}">${corto(suma(ks, k => k.val))}</span>`], ['Ejecutado estimado', `<span data-tip="${h(pesos(suma(ks, k => k.ejec)))}">${corto(suma(ks, k => k.ejec))} · ${porc(suma(ks, k => k.ejec), suma(ks, k => k.val))}</span>`]])}
    ${ks.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Vendor</th><th>ODS</th><th>Vigencia</th><th class="n">Valor inicial</th><th class="n">Valor actual</th><th class="n">Días ejec. / contr.</th><th class="n">Ejecutado est.</th></tr></thead>
      <tbody>${ks.map(k => `<tr class="clic" ${abre(k.i, 'ods')}><td>${h(k.ven)}</td><td class="ancha"><b>${h(k.ods)}</b><small class="bl">${h(corta(k.obj, 60))}</small></td><td>${k.ini || k.fin ? `${h(fechaCorta(k.ini))} → ${h(fechaCorta(k.fin))}` : 'Sin fechas'}<small class="bl">${mu(vigDe(k.est)[1], k.est)}</small></td>
        <td class="n" data-tip="${h(pesos(k.v0))}">${k.v0 ? corto(k.v0) : '—'}</td><td class="n" data-tip="${h(pesos(k.val))}">${corto(k.val)}</td><td class="n">${dia(k.hechos)} / ${dia(k.dc)}</td><td class="n" data-tip="${h(pesos(k.ejec))}"><b>${corto(k.ejec)}</b><small class="bl">${porc(k.ejec, k.val)}</small></td></tr>`).join('')}</tbody></table></div>` : nada('Sin ODS de ese año con los filtros actuales')}` }) };
}
export function ficha(d, c) {
  const D = c.D, R = () => filtrar(c.v, def(c));
  if (d.tipo === 'per') return ventanaPeriodo(String(d.id), R());
  if (d.tipo === 'ods') return D.contratos[+d.id] ? ventanaOds(D.contratos[+d.id], R()) : '';
  if (d.tipo === 'anio') { const rs = R(); return ventanaAnio(String(d.id), contratosDe(D, rs, estadoTabla(c.v, T))); }
  return D.ats[+d.id] ? { html: fichaAsistencia(D.ats[+d.id], D) } : '';
}
