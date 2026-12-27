// Asistencias técnicas de vendors: checklist de ingreso, calendario de días, contratos (ODS) y bitácora.
// Lee DATA de la página publicada del tablero. Inventario de funciones que cumple: inventario/09_asistencias.md
import { h, ico, num, mu } from '../util.js';
import { barras, partida } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, fechaCorta, mesCorto, diasEntre, masDias, millones, porc, plural, agrupar, suma, columnasPar, gantt, pon, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'asi', TC = 'asi-con', TB = 'asi-bit';
// Código de color (muestras de `mu`): on negro = listo · acento naranja = atención o atraso · pend rayado = en trámite o programado ·
// borde naranja hueco = programado que ya pasó · gris2, gris, resto y hueco = partes sin estado.
export const ETAPAS = ['Sin solicitud', 'Solicitud enviada', 'ODS creada · en trámites', 'Lista para ingresar', 'En ejecución', 'Ejecutada · falta cierre', 'Cerrada'];
const ET_M = ['resto', 'gris', 'pend', 'pend', 'on', 'acento', 'on'];
// Un solo agrupamiento de etapas para la tabla de estatus y para la gráfica por vendor.
export const GRUPOS = [['Por gestionar', [0, 1], 'gris'], ['En trámite', [2, 3], 'pend'], ['Ejecución y cierre', [4, 5, 6], 'on']];
export const SEM = { 2: ['Atender hoy', 'acento', 'Rojo en el control'], 3: ['Esta semana', 'pend', 'Amarillo en el control'], 4: ['Al día', 'on', 'Verde en el control'], 1: ['Cerrada', 'gris', 'Asistencia cerrada'] }, SEM_O = [2, 3, 4, 1];
export const semDe = s => SEM[s] || ['Sin semáforo', 'resto', ''];
export const DCAT = [['E', 'Ejecutado con informe', 'on'], ['X', 'Ejecutado sin informe', 'acento'], ['PV', 'Programado ya pasado sin registrar', 'borde'], ['P', 'Programado', 'pend'], ['S', 'Stand-by', 'gris2'], ['R', 'Reprogramado', 'gris'], ['C', 'Cancelado', 'resto']];
export const catDe = g => DCAT.find(x => x[0] === g) || [g, `Código ${g}`, 'gris'];
const MES_S = [['E', 'Ejecutados', 'on'], ['P', 'Programados', 'pend'], ['S', 'Stand-by', 'gris2'], ['R', 'Reprogramados', 'gris'], ['C', 'Cancelados', 'resto']];
export const VIG = [['Vigente', 'on', 'Vigentes'], ['Vence en ≤30 días', 'pend', 'Vencen en 30 días o menos'], ['Vencida', 'acento', 'Vencidas'], ['Suspendida', 'gris2', 'Suspendidas'], ['Sin vigencia registrada', 'gris', 'Sin vigencia registrada']];
const vigDe = e => VIG.find(x => x[0] === e) || [e, 'resto', e];
const FRENTES = [['Exteriores', 'Exteriores', a => a.fr === 'Exteriores'], ['Centauros', 'Estaciones', a => a.fr !== 'Exteriores']];
export const frente = fr => fr === 'Centauros' ? 'Estaciones' : fr;
export const esExt = FRENTES[0][2], listo = v => v === 'Sí' || v === 'N.A.';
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
const ver = (k, val) => `data-a="ver" data-k="${h(k)}" data-val="${h(val)}"`;
const cruza = (fr, etapa = '', sem = '') => `data-a="cruce" data-fr="${h(fr)}" data-etapa="${h(etapa)}" data-sem="${h(sem)}"`;
const leyenda = (pares, total) => pares.filter(([g]) => total[g]).map(([g, n, m]) => mu(m, `${n} ${dia(total[g])}`)).join('');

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
    porId.set(a.id, a);
  });
  (D.hitos || []).forEach((n, i) => { n.i = i; n.a = porId.get(n.at) || null; if (n.a) n.a.notas.push(n); });
  D.contratos.forEach((k, i) => {
    k.i = i;
    k.val = k.v1 || k.v0 || 0;
    k.hechos = (k.dant || 0) + (k.dej || 0);
    k.ejec = k.val && k.dc ? k.val * Math.min(1, k.hechos / k.dc) : 0;   // ejecutado estimado, en proporción a los días
    k.anio = String(k.ini || '').slice(0, 4) || (String(k.ods).match(/-(20\d\d)-/) || [])[1] || 'Sin fecha';
    k.clave = String(k.ven || '').toUpperCase().split(' ')[0].replace(/[()]/g, '');
    k.sal = Math.max(0, (k.dc || 0) - k.hechos - (k.dpro || 0));
    k.est = k.est || 'Sin vigencia registrada';
  });
  return D;
}

export const cabecera = c => `<span class="eti">${ico('reloj')}Actualizado ${h(fechaCorta(c.D.meta.hoy))}</span><span class="eti" data-tip="Fuente de los datos y momento en que se generó">${ico('doc')}${h(c.D.meta.fuente)} · ${h(fechaCorta(c.D.meta.generado))} ${h(String(c.D.meta.generado).slice(11, 16))}</span>`;

// --- Tablas y filtros --------------------------------------------------------------
const etapaMu = a => mu(ET_M[a.ei], ETAPAS[a.ei]);
const semMu = a => { const [n, m, t] = semDe(a.sem); return `<span data-tip="${h([t, a.mot].filter(Boolean).join(' · '))}">${mu(m, n)}</span>`; };
const cuadros = (a, CK) => `<span class="chk">${a.chk.map((v, j) => `<i class="${v === 'Sí' ? 'si' : v === 'No' ? 'no' : v === 'N.A.' ? 'na' : ''}" data-tip="${h(`${CK[j]}: ${v || 'vacío'}`)}"></i>`).join('')}</span>`;
const LEY_CHK = `<span class="eti">Checklist</span>${mu('on', 'Sí')}${mu('acento', 'No')}${mu('gris', 'N.A.')}${mu('resto', 'Vacío')}`;

function def(c) {
  const D = c.D, CK = D.meta.chk;
  const d = {
    id: T, cosa: 'asistencias', titulo: 'Asistencias', icono: 'lista', filas: D.ats, por: 25, sinBarra: true, vacio: 'Sin asistencias con los filtros actuales',
    cols: [
      { k: 'id', t: 'ID', val: a => a.id, html: a => `<button class="enl-f" ${abre(a.i)}>${h(a.id)}</button>` },
      { k: 'eq', t: 'Equipo / alcance · vendor', clase: 'as-w', val: a => a.eq, html: a => `${h(a.eq)}<small class="bl">${h(a.ven)} · ODS ${h(a.ods || '—')}</small>` },
      { k: 'ubic', t: 'Ubicación', clase: 'as-u', val: a => a.ubic, html: a => `${h(a.ubic)}<small class="bl">${h(frente(a.fr))}${a.mod ? ` · ${h(a.mod)}` : ''}</small>` },
      { k: 'chk', t: 'Checklist', val: a => a.listos, html: a => `${cuadros(a, CK)}<small class="bl">${a.listos} de ${CK.length}</small>` },
      { k: 'freq', t: 'Fecha req.', val: a => a.freq, html: a => `<span data-tip="Fecha requerida por la ruta del taladro">${h(fechaCorta(a.freq))}</span>${a.prox ? `<small class="bl">Próximo día ${h(fechaCorta(a.prox))}</small>` : ''}` },
      { k: 'cons', t: 'Constr.', n: 1, val: a => a.cons, html: a => a.cons == null ? '—' : `<b class="${a.cons >= .999 ? '' : 'mal'}" data-tip="Avance de construcción">${num(a.cons * 100)} %</b>` },
      { k: 'etapa', t: 'Etapa · semáforo', val: a => a.ei * 10 + SEM_O.indexOf(a.sem), html: a => `${etapaMu(a)}<small class="bl">${semMu(a)}</small>` },
      { k: 'falta', t: '¿Qué falta?', clase: 'as-q', val: a => a.pend, html: a => a.pend ? `<span data-tip="${h(a.pend)}">${h(corta(a.pend, 95))}</span>` : 'Nada pendiente' },
    ],
    filtros: [
      { k: 'fr', t: 'Frente', rot: frente },
      { k: 'mod', t: 'Módulo' },
      { k: 'ubic', t: 'Ubicación / clúster' },
      { k: 'ven', t: 'Vendor' },
      { k: 'ods', t: 'ODS' },
      { k: 'marco', t: 'Contrato marco' },
      { k: 'etapa', t: 'Etapa', de: a => a.ei, rot: i => ETAPAS[i] || i, pos: i => +i },
      { k: 'sem', t: 'Semáforo', rot: s => semDe(s)[0], pos: s => SEM_O.indexOf(+s) },
    ],
    busca: a => a.txt,
    fila: a => `class="clic" ${abre(a.i)}`,
  };
  d.filtros.forEach(x => { x.de = x.de || (a => a[x.k]); x.rot = x.rot || (v => v); x.nombre = x.rot; x.test = (a, v) => String(x.de(a)) === String(v); });
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos, con cuántas asistencias tiene cada uno.
  d.filtros.forEach(x => {
    const n = new Map();
    filtrar(c.v, d, [x.k]).forEach(a => { const v = x.de(a); if (v != null && v !== '') n.set(v, (n.get(v) || 0) + 1); });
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
const usoDias = k => `<span class="gpa uso" data-tip="${h(`${dia(k.hechos)} ejecutados · ${dia(k.dpro || 0)} programados · saldo ${dia(k.saldo)}`)}">${[[k.hechos, 'on'], [k.dpro || 0, 'pend'], [Math.max(0, k.dc - k.hechos - (k.dpro || 0)), 'resto']].filter(p => p[0] > 0).map(([v, m]) => `<i class="${m}" style="flex:${v}"></i>`).join('')}</span>`;
const defCon = Co => ({
  id: TC, cosa: 'contratos', titulo: 'Contratos', icono: 'doc', filas: Co, por: 25, sinBarra: true, vacio: 'Sin contratos con los filtros actuales',
  cabecera: `${mu('on', 'Días ejecutados')}${mu('pend', 'Programados')}${mu('resto', 'Saldo')}`,
  cols: [
    { k: 'ods', t: 'ODS', val: k => k.ods, html: k => `<button class="enl-f" ${abre(k.i, 'ods')}>${h(k.ods)}</button><small class="bl">${k.marco ? `Marco ${h(k.marco)}` : 'Sin contrato marco'}</small>` },
    { k: 'ven', t: 'Vendor · administrador ECP', clase: 'as-u', val: k => k.ven, html: k => `${h(k.ven)}<small class="bl">${h(frente(k.fr))}${k.adm ? ` · ${h(k.adm)}` : ''}</small>` },
    { k: 'fin', t: 'Vigencia', val: k => k.fin, html: k => `${mu(vigDe(k.est)[1], k.est)}<small class="bl">${k.fin ? `Hasta ${h(fechaCorta(k.fin))}` : 'Sin fecha de fin'}</small>` },
    { k: 'val', t: 'Valor actual', n: 1, val: k => k.val || null, html: k => k.val ? `<b data-tip="${h(pesos(k.val))}">${corto(k.val)}</b><small class="bl" data-tip="${h(`Ejecutado estimado ${pesos(k.ejec)} · ${porc(k.ejec, k.val)} del valor actual`)}">${k.ejec ? `${corto(k.ejec)} ejec. est.` : 'Sin ejec. est.'}</small>` : '—' },
    { k: 'dc', t: 'Días', n: 1, val: k => k.dc, html: k => k.dc ? `<b>${dia(k.dc)}</b><small class="bl">${usoDias(k)}</small>` : '—' },
    { k: 'nat', t: 'Asist.', n: 1, val: k => k.nat, html: k => dia(k.nat) },
    { k: 'notas', t: 'Notas', clase: 'as-q', html: k => k.notas ? `<span data-tip="${h(corta(k.notas, 600))}">${h(corta(k.notas, 110))}</span>` : '—' },
  ],
  busca: k => [k.ven, k.ods, k.marco, k.adm, k.obj, k.notas].join(' '),
  fila: k => `class="clic" ${abre(k.i, 'ods')}`,
});
// La bitácora: notas de las asistencias filtradas, con su propio buscador (no lo borra «Quitar filtros» de la barra).
function defBit(D, R) {
  const ids = new Set(R.map(a => a.id));
  return {
    id: TB, cosa: 'notas', titulo: 'Bitácora de gestión', icono: 'chat', filas: (D.hitos || []).filter(n => ids.has(n.at)), por: 25, orden: ['f', -1], vacio: 'Sin notas con ese filtro',
    cols: [
      { k: 'f', t: 'Fecha', val: n => n.f, html: n => h(fechaCorta(n.f)) },
      { k: 'at', t: 'Asistencia', clase: 'as-a', val: n => n.at, html: n => `${n.a ? `<button class="enl-f" ${abre(n.a.i)}>${h(n.at)}</button>` : `<b>${h(n.at)}</b>`}<small class="bl">${h(n.ven)} · ${h(n.ubic)}</small>` },
      { k: 't', t: 'Nota', clase: 'ancha', html: n => h(n.t) },
    ],
    busca: n => `${n.at} ${n.ven} ${n.ubic} ${n.t}`,
    fila: n => n.a ? `class="clic" ${abre(n.a.i)}` : '',
  };
}

// --- Gráficos que faltaban ------------------------------------------------------------
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [1, 2, 5, 10].map(k => k * p).find(v => tope / v <= 5) || 10 * p; };
// Columnas apiladas por periodo. item: {etiqueta, partes: [{valor, tipo}], tip, hoy, attr}. La primera parte queda abajo.
function apiladas(items) {
  const total = i => suma(i.partes, p => p.valor), mayor = Math.max(1, ...items.map(total)), paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso;
  const ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, k) => k * paso).reverse();
  return `<div class="gc gmes${items.length > 20 ? ' densa' : ''}"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${num(t)}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.hoy ? ' hoy' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><div class="gc-b">${total(i) ? `<div style="height:${(total(i) / tope * 100).toFixed(2)}%;animation-delay:${n * 12}ms">${[...i.partes].reverse().filter(p => p.valor > 0).map(p => `<i class="${p.tipo}" style="flex:${p.valor}"></i>`).join('')}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}
// Dona con el código de color de la app, rayado incluido. item: {etiqueta, valor, tipo, tip, sel, attr}
function rosca(items, { centro, sub }) {
  const total = suma(items, i => i.valor);
  if (!total) return nada();
  let giro = 0;
  const arcos = items.map(i => {
    const p = i.valor / total * 100, a = p ? `<circle class="t-${i.tipo}"${i.tipo === 'pend' ? ' stroke="url(#asi-raya)"' : ''} r="15.915" cx="21" cy="21" pathLength="100" stroke-dasharray="${Math.max(0, p - 1).toFixed(2)} ${(100 - p + 1).toFixed(2)}" stroke-dashoffset="${(25 - giro).toFixed(2)}" data-tip="${h(i.tip || '')}"/>` : '';
    giro += p;
    return a;
  }).join('');
  return `<div class="gdn"><div class="gdn-a"><svg viewBox="0 0 42 42" role="img" aria-label="${h(centro)} ${h(sub)}"><defs><pattern id="asi-raya" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1=".4" y1="0" x2=".4" y2="1.5"/></pattern></defs><circle class="base" r="15.915" cx="21" cy="21"/>${arcos}</svg>
    <p><b>${h(centro)}</b><small>${h(sub)}</small></p></div>
    <ul>${items.map(i => `<li class="${i.sel ? 'sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><i class="t-${i.tipo}"></i><span>${h(i.etiqueta)}</span><b>${num(i.valor)}</b><small>${num(i.valor / total * 100)} %</small></li>`).join('')}</ul></div>`;
}
// Indicadores por frente: una fila por indicador y las columnas Exteriores, Estaciones y Total.
const porFrente = filas => `<div class="rollo"><table class="tabla pf"><thead><tr><th></th>${FRENTES.map(fr => `<th class="n">${fr[1]}</th>`).join('')}<th class="n">Total</th></tr></thead>
  <tbody>${filas.map(([t, vals]) => `<tr><th>${t}</th>${vals.map(v => `<td class="n">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const partes = (de, fr) => [...FRENTES.map(x => de(x[2])), de(() => true)].map((v, i) => fr ? fr(v, i < 2 ? FRENTES[i][0] : '') : v);
const notaLi = n => `<li${n.a ? ` ${abre(n.a.i)} ${boton}` : ''}><b>${h(fechaCorta(n.f))}</b><p><strong>${h(n.at)}</strong> · ${h(n.ven)} · ${h(n.ubic)}<small>${h(corta(n.t, 220))}</small></p></li>`;
// Días programados desde hoy hasta dentro de 21 días, por fecha.
export function proximos(R, hoy) {
  const fin = masDias(hoy, 21), m = new Map();
  R.forEach(a => a.cal.forEach(p => { if (p.cod === 'P' && p.d >= hoy && p.d <= fin) (m.get(p.d) || m.set(p.d, []).get(p.d)).push(a); }));
  return [...m.entries()].sort((p, q) => p[0].localeCompare(q[0]));
}

// --- Resumen ------------------------------------------------------------------------
// Frente por etapa y semáforo. Un número lleva a la lista con esos filtros (frente, etapa y semáforo se sustituyen).
function estatus(x) {
  const { F, f } = x, B = F('fr', 'etapa', 'sem'), filas = [...FRENTES, ['', 'Total', () => true]], en = (rs, i) => rs.filter(a => a.ei === i).length;
  const mayor = Math.max(1, ...FRENTES.flatMap(fr => ETAPAS.map((_, i) => en(B.filter(fr[2]), i))));
  const puesto = (fr, et, sem) => !!(fr || et !== '' || sem !== '') && (f.fr || '') === fr && String(f.etapa ?? '') === String(et) && String(f.sem ?? '') === String(sem);
  const td = (n, fr, et, sem, tip, llano) => `<td class="${llano ? 't' : !n ? 'cero' : n / mayor > .55 ? 'osc' : ''}${puesto(fr, et, sem) ? ' sel' : ''}"${!llano && n ? ` style="--p:${Math.min(1, n / mayor).toFixed(3)}"` : ''}${n ? ` ${cruza(fr, et, sem)} ${boton}` : ''} data-tip="${h(`${tip}: ${plural(n, 'asistencia', 'asistencias')}`)}">${num(n)}</td>`;
  const fila = ([fr, nom, de]) => {
    const rs = B.filter(de), llano = !fr;
    return `<tr><th>${nom}<small>${plural(new Set(rs.map(a => a.ven)).size, 'vendor', 'vendors')}</small></th>${GRUPOS.map(([g, ets]) => ets.map(i => td(en(rs, i), fr, i, '', `${nom} · ${ETAPAS[i]}`, llano)).join('') + `<td class="t" data-tip="${h(`${nom} · ${g}`)}">${num(rs.filter(a => ets.includes(a.ei)).length)}</td>`).join('')}${td(rs.length, fr, '', '', nom, true)}${[2, 3, 4].map(s => td(rs.filter(a => a.sem === s).length, fr, '', s, `${nom} · ${SEM[s][0]}`, llano)).join('')}</tr>`;
  };
  return `<div class="rollo"><table class="gmx cruce"><thead><tr><th rowspan="2"></th>${GRUPOS.map(([g, ets]) => `<th class="g" colspan="${ets.length + 1}">${g}</th>`).join('')}<th rowspan="2" class="t">Total</th><th class="g" colspan="3">Semáforo</th></tr>
    <tr>${GRUPOS.map(([, ets]) => ets.map(i => `<th>${h(ETAPAS[i])}</th>`).join('') + '<th class="t">Total</th>').join('')}${[2, 3, 4].map(s => `<th data-tip="${h(SEM[s][2])}">${mu(SEM[s][1], SEM[s][0])}</th>`).join('')}</tr></thead>
    <tbody>${filas.slice(0, 2).map(fila).join('')}</tbody><tfoot>${fila(filas[2])}</tfoot></table></div>`;
}

function resumen(x) {
  const { D, f, F, R, Co, hoy, db } = x, N = D.ats.length, CK = D.meta.chk;
  const val = suma(Co, k => k.val), v0 = suma(Co, k => k.v0), ej = suma(Co, k => k.ejec), conVal = Co.filter(k => k.val).length;
  const ext = R.filter(esExt).length, Fs = F('sem'), nS = s => Fs.filter(a => a.sem === s).length;
  const dc = suma(R, a => a.dias), dj = suma(R, a => a.dejec), dp = suma(R, a => a.dpend), pas = suma(R, a => a.pas);
  const nV = e => Co.filter(k => k.est === e).length, px = proximos(R, hoy), nPx = new Set(px.flatMap(p => p[1].map(a => a.id))).size;
  const Fe = F('etapa'), Fv = F('ven'), ab = R.filter(a => a.ei < 6);
  const etapas = ETAPAS.map((n, i) => { const rs = Fe.filter(a => a.ei === i), e1 = rs.filter(esExt).length; return { n, i, t: rs.length, e1, e2: rs.length - e1 }; });
  const vens = [...agrupar(Fv, a => a.ven)].sort((p, q) => q[1].length - p[1].length || String(p[0]).localeCompare(String(q[0]), 'es'));
  const enG = (rs, ets) => rs.filter(a => ets.includes(a.ei)).length;
  // Días del calendario por mes: los ejecutados sin informe cuentan como ejecutados y los programados no se separan.
  const M = new Map(), tm = {};
  R.forEach(a => a.cal.forEach(p => { const k = p.d.slice(0, 7), g = p.cod === 'X' ? 'E' : p.cod, o = M.get(k) || M.set(k, {}).get(k); o[g] = (o[g] || 0) + 1; tm[g] = (tm[g] || 0) + 1; }));
  const mk = [...M.keys()].sort(), meses = mk.length ? serie(mk[0], mk[mk.length - 1], sigMes) : [];
  const A = D.ats, si = j => A.filter(a => a.chk[j] === 'Sí').length;

  return `
    <section class="hero c5" ${pon('tab', 'contratos')} ${boton}><header><span class="hero-ic">${ico('moneda')}</span><div><span class="eti">Valor de las ODS</span></div>
      <span class="hero-i"><span class="ins">${num(conVal)} de ${num(Co.length)} ODS con valor</span></span></header>
      <p class="xl" data-tip="${h(pesos(val))}">${val ? millones(val, 2) : '0'}<small class="suf">COP</small></p>
      <div class="trio">${[['Valor inicial', v0, ''], ['Adiciones', val - v0, ''], ['Ejecutado estimado', ej, `${porc(ej, val)} del actual`]].map(([t, v, p]) => `<div data-tip="${h(`${t}: ${pesos(v)}${p ? ' · valor actual × días ejecutados ÷ días contratados' : ''}`)}"><span class="eti">${t}</span><b class="dato">${millones(v)}</b>${p ? `<span class="eti">${p}</span>` : ''}</div>`).join('')}</div>
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Asistencias', icono: 'llave', valor: num(R.length), sufijo: R.length === N ? '' : `de ${num(N)}`, attr: pon('tab', 'lista'),
        grafico: partida([{ valor: ext, clase: 'on', tip: `Exteriores: ${ext}` }, { valor: R.length - ext, clase: 'gris', tip: `Estaciones: ${R.length - ext}` }]),
        pie: `${mu('on', `Exteriores ${num(ext)}`)}${mu('gris', `Estaciones ${num(R.length - ext)}`)}` })}
      ${cifra({ titulo: 'Atender hoy', icono: 'alerta', valor: num(nS(2)), sufijo: `de ${num(Fs.length)}`, sel: es(f.sem, 2), attr: ver('sem', 2), tip: SEM[2][2],
        grafico: partida(SEM_O.map(s => ({ valor: nS(s), clase: SEM[s][1], tip: `${SEM[s][0]}: ${nS(s)}` }))),
        pie: `${mu('pend', `Esta semana ${num(nS(3))}`)}${mu('on', `Al día ${num(nS(4))}`)}` })}
      ${cifra({ titulo: 'Ingresos en 21 días', icono: 'reloj', valor: num(nPx), sufijo: nPx === 1 ? 'asistencia' : 'asistencias', attr: pon('tab', 'dias'), tip: 'Asistencias con días programados desde hoy hasta dentro de 21 días',
        pie: px.length ? `<span>Próximo <b>${h(fechaCorta(px[0][0]))}</b></span><span><b>${num(suma(px, p => p[1].length))}</b> días</span>` : '<span>Sin días programados</span>' })}
      ${cifra({ titulo: 'Días ejecutados', icono: 'visto', valor: dia(dj), sufijo: `de ${dia(dc)}`, attr: pon('tab', 'dias'), tip: 'Días ejecutados frente a los días contratados',
        grafico: partida([{ valor: dj, clase: 'on', tip: `Ejecutados: ${dia(dj)}` }, { valor: dp, clase: 'pend', tip: `Programados: ${dia(dp)}` }, { valor: Math.max(0, dc - dj - dp), clase: 'resto', tip: `Sin programar: ${dia(Math.max(0, dc - dj - dp))}` }]),
        pie: `<span><b>${dc ? `${num(100 * dj / dc)} %` : '—'}</b> de lo contratado</span>` })}
      ${cifra({ titulo: 'Días programados', icono: 'calendario', valor: dia(dp), sufijo: 'por ejecutar', attr: pon('tab', 'dias'), tip: 'Días programados pendientes y días programados que ya pasaron sin registrar',
        grafico: partida([{ valor: dp, clase: 'pend', tip: `Programados: ${dia(dp)}` }, { valor: pas, clase: 'borde', tip: `Ya pasaron sin registrar: ${dia(pas)}` }]),
        pie: `<span><b class="${pas ? 'mal' : ''}">${dia(pas)}</b> sin registrar</span>` })}
      ${cifra({ titulo: 'ODS vigentes', icono: 'doc', valor: num(nV('Vigente')), sufijo: `de ${num(Co.length)}`, attr: pon('tab', 'contratos'),
        grafico: partida(VIG.map(([e, m]) => ({ valor: nV(e), clase: m, tip: `${e}: ${nV(e)}` }))),
        pie: `${mu('acento', `Vencidas ${num(nV('Vencida'))}`)}${mu('pend', `Por vencer ${num(nV('Vence en ≤30 días'))}`)}` })}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: 'Estatus por frente y etapa', icono: 'tabla', cuerpo: estatus(x) })}
    ${tarjeta({ ancho: 'c7', titulo: 'Asistencias por etapa', icono: 'barras', extra: `${mu('on', 'Exteriores')}${mu('gris', 'Estaciones')}`,
      cuerpo: barras(etapas.map(o => ({ etiqueta: o.n, partes: [{ valor: o.e1, tipo: 'on' }, { valor: o.e2, tipo: 'gris' }], valor: o.t, html: `<b>${num(o.t)}</b><small>${o.e1} ext. · ${o.e2} est.</small>`,
        tip: `${o.n}: ${plural(o.t, 'asistencia', 'asistencias')} · Exteriores ${o.e1} · Estaciones ${o.e2}`, sel: es(f.etapa, o.i), attr: ver('etapa', o.i) })), { max: Math.max(1, ...etapas.map(o => o.t)) * 1.05 }) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Semáforo', icono: 'alerta', cuerpo: rosca(SEM_O.map(s => ({ etiqueta: SEM[s][0], valor: nS(s), tipo: SEM[s][1], tip: `${SEM[s][0]} · ${SEM[s][2]}: ${plural(nS(s), 'asistencia', 'asistencias')}`, sel: es(f.sem, s), attr: ver('sem', s) })),
      { centro: num(Fs.length), sub: Fs.length === 1 ? 'asistencia' : 'asistencias' }) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Avance del checklist', icono: 'visto', extra: `${mu('on', '80 % o más')}${mu('pend', '40 a 79 %')}${mu('acento', 'Menos de 40 %')}`,
      cuerpo: ab.length ? barras(CK.map((t, j) => { const k = ab.filter(a => listo(a.chk[j])).length, p = Math.round(100 * k / ab.length);
        return { etiqueta: t, valor: p, cero: true, tipo: p >= 80 ? '' : p >= 40 ? 'suave' : 'acento', html: `<b>${p} %</b><small>${k} de ${ab.length}</small>`, tip: `${t}: ${k} de ${plural(ab.length, 'asistencia abierta', 'asistencias abiertas')} con el ítem en Sí o N.A.` }; }), { max: 100, ticks: [0, 50, 100], fmt: t => `${t} %` }) : nada('Sin asistencias abiertas con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Asistencias por vendor', icono: 'usuario', extra: GRUPOS.map(([g, , m]) => mu(m, g)).join(''),
      cuerpo: vens.length ? barras(vens.map(([v, rs]) => ({ etiqueta: v, partes: GRUPOS.map(([, ets, m]) => ({ valor: enG(rs, ets), tipo: m })), valor: rs.length, html: `<b>${num(rs.length)}</b><small>${porc(rs.length, Fv.length)}</small>`,
        tip: `${v}: ${plural(rs.length, 'asistencia', 'asistencias')} · ${GRUPOS.map(([g, ets]) => `${g} ${enG(rs, ets)}`).join(' · ')}`, sel: es(f.ven, v), attr: ver('ven', v) })), { max: vens[0][1].length * 1.05 }) : nada() })}
    ${tarjeta({ ancho: 'c8', titulo: 'Días de asistencia por mes', icono: 'calendario', extra: leyenda(MES_S, tm),
      cuerpo: meses.length ? apiladas(meses.map(k => { const o = M.get(k) || {}, n = suma(MES_S, s => o[s[0]]);
        return { etiqueta: rotMes(k, k === meses[0]), partes: MES_S.map(([g, , m]) => ({ valor: o[g] || 0, tipo: m })), hoy: k === hoy.slice(0, 7), attr: n ? abre('m' + k, 'per') : '',
          tip: `${mesCorto(k)}: ${plural(n, 'día', 'días')}${MES_S.filter(s => o[s[0]]).map(s => ` · ${s[1]} ${o[s[0]]}`).join('')}` }; })) : nada('Sin días en el calendario con este filtro') })}
    ${tarjeta({ ancho: 'c4', titulo: 'Últimos movimientos', icono: 'chat', extra: `<span class="eti">${num(Math.min(25, db.filas.length))} de ${plural(db.filas.length, 'nota', 'notas')}</span>`,
      cuerpo: db.filas.length ? `<ul class="as-mov as-rollo">${db.filas.slice(0, 25).map(notaLi).join('')}</ul>` : nada('Sin movimientos') })}
    ${tarjeta({ ancho: 'c12', titulo: 'Lo que hemos hecho', icono: 'ok', clase: 'logros', extra: '<span class="eti">de todo el control: no cambia con los filtros</span>',
      cuerpo: datos([['Asistencias registradas con su checklist', num(A.length)], ['ODS y contratos con vigencia y saldo', num(D.contratos.length)], ['Días ejecutados y registrados', dia(suma(A, a => a.dejec))],
        ['Asistencias con ODS creada', num(si(1))], ['Con acta de inicio firmada', num(si(6))], ['Movimientos en los últimos 30 días', num((D.hitos || []).filter(n => diasEntre(n.f, hoy) <= 30).length)],
        ['En ejecución, ejecutadas o cerradas', num(A.filter(a => a.ei >= 4).length)], ['Con el equipo ya en sitio', num(si(7))], ['Vendors en seguimiento', num(new Set(A.map(a => a.ven)).size)]]) })}`;
}

// --- Calendario: días programados y ejecutados -----------------------------------------
const VISTAS = [['sem', 'Semana'], ['mes', 'Mes'], ['at', 'Asistencia'], ['ods', 'ODS']];
const LEY_ODS = [['dant', 'Ejecutados antes del control', 'gris2'], ['dej', 'Ejecutados en el control', 'on'], ['dpro', 'Programados pendientes', 'pend'], ['sal', 'Saldo sin programar', 'hueco']];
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
function porAsistencia(R) {
  const as = R.filter(a => a.cal.length || a.sp).sort((p, q) => q.ejec - p.ejec || ((q.cc.PV || 0) + (q.cc.P || 0)) - ((p.cc.PV || 0) + (p.cc.P || 0)));
  if (!as.length) return nada('Sin días con este filtro');
  return barras(as.map(a => ({ etiqueta: a.id, sub: `${corta(a.ven, 16)} · ${corta(a.ubic, 16)}`, partes: [...DCAT.map(([g, , m]) => ({ valor: a.cc[g] || 0, tipo: m })), { valor: a.sp, tipo: 'hueco' }], valor: a.cal.length + a.sp,
    html: `<b>${num(a.ejec)}</b><small>${a.dias != null ? `de ${dia(a.dias)} contratados` : 'ejecutados'}</small>`, attr: abre(a.i),
    tip: `${a.id} · ${a.ven} · ${a.ubic}${DCAT.filter(s => a.cc[s[0]]).map(s => ` · ${s[1]} ${a.cc[s[0]]}`).join('')}${a.sp ? ` · Contratados sin programar ${dia(a.sp)}` : ''}` })), { max: Math.max(1, ...as.map(a => a.cal.length + a.sp)) * 1.05 });
}
function porOds(Co, saldo) {
  const ks = Co.filter(k => saldo ? k.dc : k.dc || k.dpro || k.dej).sort((p, q) => (q.dc || 0) - (p.dc || 0)), sal = k => saldo ? Math.max(0, k.saldo || 0) : k.sal, largo = k => (k.dant || 0) + (k.dej || 0) + (k.dpro || 0) + sal(k);
  if (!ks.length) return nada('Sin ODS con días con este filtro');
  return barras(ks.map(k => ({ etiqueta: k.ods, sub: corta(k.ven, 22), partes: LEY_ODS.map(([c, , m]) => ({ valor: c === 'sal' ? sal(k) : k[c] || 0, tipo: m })), valor: largo(k),
    html: `<b>${dia(k.dc || 0)}</b><small>contratados</small>`, attr: abre(k.i, 'ods'),
    tip: `${k.ven} · ODS ${k.ods} · Contratados ${dia(k.dc || 0)} · Antes del control ${dia(k.dant || 0)} · En el control ${dia(k.dej || 0)} · Programados ${dia(k.dpro || 0)} · Saldo ${dia(sal(k))}` })), { max: Math.max(1, ...ks.map(largo)) * 1.05 });
}
// Una fila por asistencia con días marcados; cada tramo son días seguidos con el mismo estado.
function calendario(x) {
  const { c, R, hoy } = x, con = R.filter(a => a.cal.length), px = +(c.e.zm || 6);
  if (!con.length) return nada('Sin días marcados');
  const fs = con.flatMap(a => [a.cal[0].d, a.cal[a.cal.length - 1].d]).concat(hoy).sort(), desde = masDias(fs[0], -3), hasta = masDias(fs[fs.length - 1], 3);
  return `<div class="cal" data-sx="${Math.max(0, (diasEntre(desde, hoy) - 20) * px)}">${gantt(con.map(a => ({ etiqueta: a.id, sub: `${a.ven} · ${a.ubic}`, attr: abre(a.i),
    barras: a.tramos.map(t => ({ ini: t.ini, fin: t.fin, tipo: catDe(t.g)[2], tip: `${a.id} · ${rango(t.ini, t.fin)} · ${catDe(t.g)[1]}${t.n > 1 ? ` · ${t.n} días` : ''}` })) })), { desde, hasta, hoy, px })}</div>`;
}
function dias(x) {
  const { c, R, Co, hoy } = x, modo = VISTAS.some(v => v[0] === c.e.dv) ? c.e.dv : 'sem', tot = {};
  R.forEach(a => Object.entries(a.cc).forEach(([g, n]) => { tot[g] = (tot[g] || 0) + n; }));
  const ley = modo === 'ods' ? LEY_ODS.map(([, n, m]) => mu(m, n)).join('') : `${leyenda(DCAT, tot)}${modo === 'at' ? mu('hueco', 'Contratados sin programar') : '<span class="mu"><i class="linea"></i>Hoy</span>'}`;
  const px = proximos(R, hoy), dc = de => suma(R.filter(de), a => a.dias), dj = de => suma(R.filter(de), a => a.dejec);
  return `
    ${tarjeta({ ancho: 'c8', titulo: 'Días programados y ejecutados', icono: 'barras', clase: 'larga', extra: selector('dv', modo, VISTAS),
      cuerpo: `<p class="fichas ley-d">${ley}</p>${modo === 'at' ? porAsistencia(R) : modo === 'ods' ? porOds(Co, false) : porPeriodo(R, hoy, modo)}` })}
    ${tarjeta({ ancho: 'c4', titulo: 'Días por frente', icono: 'tabla', clase: 'arriba', cuerpo: porFrente([
      ['Contratados', partes(dc, (v, fr) => `<button class="enl-f" ${cruza(fr)} data-tip="Ver las asistencias">${dia(v)}</button>`)],
      ['Ejecutados', partes(dj, v => dia(v))],
      ['Programados', partes(de => suma(R.filter(de), a => a.dpend), v => dia(v))],
      ['Sin registrar', partes(de => suma(R.filter(de), a => a.pas), v => `<span class="${v ? 'mal' : ''}">${dia(v)}</span>`)],
      ['Ejecución', partes(de => dc(de) ? `${num(100 * dj(de) / dc(de))} %` : '—')]]) })}
    ${tarjeta({ ancho: 'c8', titulo: 'Calendario por asistencia', icono: 'calendario', extra: selector('zm', String(c.e.zm || 6), [['6', 'Compacto'], ['14', 'Por día']]),
      cuerpo: `<p class="fichas ley-d">${leyenda(DCAT, tot) || '<span class="eti">Sin días marcados</span>'}</p>${calendario(x)}` })}
    ${tarjeta({ ancho: 'c4', titulo: 'Próximos ingresos', icono: 'reloj', extra: '<span class="eti">21 días</span>',
      cuerpo: px.length ? `<ul class="as-mov as-rollo">${px.map(([d, as]) => `<li><b>${h(fechaCorta(d))}</b><div>${as.map(a => `<button class="as-pi" ${abre(a.i)} data-tip="${h(`${semDe(a.sem)[0]} · ${a.eq}`)}">${mu(semDe(a.sem)[1], a.id)}<span>${h(a.ven)} · ${h(a.ubic)}</span></button>`).join('')}</div></li>`).join('')}</ul>` : nada('Sin días programados en los próximos 21 días') })}`;
}

// --- Contratos ----------------------------------------------------------------------
function contratos(x) {
  const { c, Co } = x, cv = Co.filter(k => k.v0 || k.v1), t0 = suma(cv, k => k.v0), t1 = suma(cv, k => k.val), te = suma(cv, k => k.ejec);
  const anios = [...agrupar(cv, k => k.anio)].sort((p, q) => (p[0] === 'Sin fecha') - (q[0] === 'Sin fecha') || p[0].localeCompare(q[0]));
  const estados = [...VIG, ...[...new Set(Co.map(k => k.est))].filter(e => !VIG.some(v => v[0] === e)).map(e => [e, 'resto', e])];
  const conValor = Co.filter(k => k.val).sort((p, q) => q.val - p.val), de = f => Co.filter(f), dinero = v => `<span data-tip="${h(pesos(v))}">${corto(v)}</span>`;
  return `
    ${tarjeta({ ancho: 'c8', titulo: 'Valor de las ODS por año', icono: 'moneda', clase: 'eje-a', extra: `${mu('gris', `Valor inicial ${corto(t0)}`)}${mu('on', `Ejecutado estimado ${corto(te)}`)}<span class="eti" data-tip="${h(`${plural(cv.length, 'ODS', 'ODS')} con valor · valor actual con adiciones ${pesos(t1)} · año de inicio de la vigencia o, si falta, el del número de la ODS`)}">${porc(te, t1)} de ${corto(t1)}</span>`,
      cuerpo: anios.length ? columnasPar(anios.map(([y, ks]) => { const a = suma(ks, k => k.v0), b = suma(ks, k => k.ejec), v = suma(ks, k => k.val);
        return { etiqueta: y, a, b, attr: abre(y, 'anio'), tip: `${y} · ${plural(ks.length, 'ODS', 'ODS')} · Valor inicial ${corto(a)} · Valor actual ${corto(v)} · Ejecutado estimado ${corto(b)} (${porc(b, v)} del actual)` }; }), { tipoA: 'gris', tipoB: '', fmt: v => v ? millones(v) : '0' }) : nada('Sin ODS con valor con este filtro') })}
    ${tarjeta({ ancho: 'c4', titulo: 'Vigencia de los contratos', icono: 'escudo', cuerpo: rosca(estados.map(([e, m]) => ({ etiqueta: e, valor: de(k => k.est === e).length, tipo: m, tip: `${e}: ${de(k => k.est === e).length} de ${plural(Co.length, 'ODS', 'ODS')}` })).filter((i, n) => n < VIG.length || i.valor),
      { centro: num(Co.length), sub: 'ODS' }) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Valor por frente', icono: 'moneda', cuerpo: porFrente([
      ['Valor inicial', partes(f => suma(de(f), k => k.v0), dinero)],
      ['Adiciones', partes(f => suma(de(f), k => k.val) - suma(de(f), k => k.v0), dinero)],
      ['Valor actual', partes(f => suma(de(f), k => k.val), dinero)],
      ['Ejecutado estimado', partes(f => suma(de(f), k => k.ejec), dinero)],
      ['Saldo estimado', partes(f => suma(de(f), k => k.val - k.ejec), dinero)],
      ['ODS con valor', partes(f => `${num(de(f).filter(k => k.val).length)} de ${num(de(f).length)}`)]]) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Vigencia por frente', icono: 'escudo', cuerpo: porFrente(estados.filter(([e], n) => n < VIG.length || Co.some(k => k.est === e)).map(([e, m, t]) => [mu(m, t), partes(f => num(de(f).filter(k => k.est === e).length))])) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Días por ODS', icono: 'barras', clase: 'larga', extra: LEY_ODS.map(([, n, m], i) => mu(m, ['Antes del control', 'En el control', 'Programados', 'Saldo'][i])).join(''), cuerpo: porOds(Co, true) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Valor por ODS', icono: 'moneda', clase: 'larga', extra: `${mu('on', 'Ejecutado estimado')}${mu('gris', 'Saldo estimado')}`,
      cuerpo: conValor.length ? barras(conValor.map(k => ({ etiqueta: k.ods, sub: corta(k.ven, 22), partes: [{ valor: k.ejec, tipo: 'on' }, { valor: k.val - k.ejec, tipo: 'gris' }], valor: k.val, html: `<b>${corto(k.val)}</b><small>${porc(k.ejec, k.val)} ejecutado</small>`, attr: abre(k.i, 'ods'),
        tip: `${k.ven} · ODS ${k.ods} · Valor actual ${pesos(k.val)} · Ejecutado estimado ${pesos(k.ejec)} · Saldo estimado ${pesos(k.val - k.ejec)}` })), { max: conValor[0].val * 1.05 }) : nada('Sin ODS con valor con este filtro') })}
    ${tarjetaTabla(c.v, defCon(Co))}`;
}

export function vista(c) {
  const D = c.D, d = def(c), e = estadoTabla(c.v, T), F = (...salvo) => filtrar(c.v, d, salvo), R = F(), Co = contratosDe(D, R, e), db = defBit(D, R);
  const tab = c.e.tab || 'resumen', x = { c, D, d, f: e.f, F, R, Co, db, hoy: D.meta.hoy };
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['lista', 'Asistencias', num(R.length)], ['dias', 'Calendario', num(R.filter(a => a.cal.length).length)], ['contratos', 'Contratos', num(Co.length)], ['bitacora', 'Bitácora', num(filtrar(c.v, db).length)]])}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'lista' ? tarjetaTabla(c.v, { ...d, cabecera: LEY_CHK }) : tab === 'dias' ? dias(x) : tab === 'contratos' ? contratos(x) : tab === 'bitacora' ? tarjetaTabla(c.v, db) : resumen(x)}</div>`;
}
// El calendario se abre unos 20 días antes de hoy.
export function despues(c, el) {
  el.querySelectorAll('[data-sx]').forEach(w => { const g = w.querySelector('.gg'); if (g) g.scrollLeft = +w.dataset.sx; });
}

// --- Ventanas -------------------------------------------------------------------------
function fichaAsistencia(a, D) {
  const f = fechaCorta, v = t => t == null || t === '' ? '—' : h(t), [sn, sm, st] = semDe(a.sem);
  const grupo = (t, cuerpo) => `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>`;
  const marcas = DCAT.filter(s => a.cc[s[0]]).map(s => mu(s[2], `${s[1]} ${a.cc[s[0]]}`)).join('');
  return ventana({ titulo: `${a.id} · ${a.eq}`, sub: `${a.ven} · ${a.ubic} · ${frente(a.fr)}${a.mod ? ` ${a.mod}` : ''}`,
    insignias: `<span class="ins">${etapaMu(a)}</span><span class="ins" data-tip="${h(st)}">${mu(sm, sn)}</span>`, cuerpo: `
    ${datos([['Motivo del semáforo', v(a.mot)], ['¿Qué falta?', a.pend ? h(a.pend) : 'Nada pendiente']])}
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
      ['Vigencia', k.ini || k.fin ? `${h(fechaCorta(k.ini))} → ${h(fechaCorta(k.fin))}` : ''], ['Valor actual', k.val ? `<span data-tip="${h(pesos(k.val))}">${corto(k.val)}</span>` : ''], ['Ejecutado estimado', k.ejec ? `${corto(k.ejec)} · ${porc(k.ejec, k.val)}` : ''], ['Administrador ECP', h(k.adm || '')]])}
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

// --- Acciones propias -------------------------------------------------------------------
export const acciones = {
  // Una barra o un sector: pone el filtro y lleva a la lista; si ya estaba puesto, lo quita y se queda.
  ver: (d, c) => { const puesto = es(estadoTabla(c.v, T).f[d.k], d.val); if (!puesto) c.e.tab = 'lista'; c.tabla(T, e => ({ f: { ...e.f, [d.k]: puesto ? '' : d.val } }), !puesto); },
  // Un número de la tabla de estatus: sustituye frente, etapa y semáforo, y lleva a la lista.
  cruce: (d, c) => { c.e.tab = 'lista'; c.tabla(T, e => ({ f: { ...e.f, fr: d.fr || '', etapa: d.etapa || '', sem: d.sem || '' } }), true); },
};
