// Preservación: qué rutinas están vencidas o por vencerse, dónde y de qué especialidad; cómo se cumple y qué equipos llevan más tiempo sin rutina.
// Lee DATA y PREV de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/08_preservacion.md
import { h, ico, num, mu, filtra, pct } from '../util.js';
import { barras } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, diasEntre, masDias, millones, porc, plural, agrupar, suma, pon, abre, boton, MESES } from '../comun.js';

export const estilos = true;
const T = 'pre', TE = 'pre-eq', TV = 'pre-mov', SIN = '(sin dato)';
export const EST = { ejecutada: 'Ejecutada', vencida: 'Vencida', pendiente: 'Proyectada' }, ESTS = { ejecutada: 'Ejecutadas', vencida: 'Vencidas', pendiente: 'Proyectadas' }, EST_ORD = Object.keys(EST);
export const RIESGO = ['Alto', 'Medio', 'Bajo', 'Sin dato'], RIESGO_D = { Alto: 'más de 180 días', Medio: '90 a 180 días', Bajo: 'menos de 90 días' };
const RIESGO_L = { Alto: 'Más de 180 días', Medio: '90 a 180 días', Bajo: 'Menos de 90 días' };
export const ESP = { Electrica: 'Eléctrica', Rotativa: 'Rotativa', 'Instrumentacion y Control': 'Instrumentación y control' };
export const RET = ['A tiempo', '1 a 7 días', '8 a 30 días', 'Más de 30 días'];
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const mesLargo = ym => `${MESL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
export const masMes = (ym, k) => { const n = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + k; return `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, '0')}`; };
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const esOps = u => String(u || '').startsWith('Entregado');
export const esp = e => ESP[e] || e;
// Un tipo escrito todo en mayúsculas se muestra en frase normal; las siglas entre paréntesis se conservan.
export const nomTipo = t => { const s = String(t || ''); return s && s === s.toUpperCase() ? (s[0] + s.slice(1).toLowerCase()).replace(/\(([^)]*)\)/g, m => m.toUpperCase()) : s; };
// El fabricante sin su forma societaria ni el país, y en frase normal.
const nomFab = t => { const x = String(t || '').replace(/\s*(?:(?:DE )?COLOMBIA\b|\bS\.?\s?A\.?\s?S\b\.?|\bS\.?A\b\.?|\bLTDA\b\.?)/gi, '').trim() || String(t || ''); return x !== x.toUpperCase() ? x : x.split(' ').map((w, i) => w.length <= 3 && !/^(DE|LA|Y|E)$/.test(w) ? w : i && /^(DE|LA|Y|E)$/.test(w) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()).join(' '); };
// Semana de una rutina por hacer: la fecha de su lunes; las vencidas van aparte.
const lunes = f => masDias(f, -((new Date(f).getUTCDay() + 6) % 7)), diaMes = f => `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}`, semanaN = k => k === 'venc' ? 'Vencidas' : `Semana del ${diaMes(k)}`;
const cop = n => `$ ${num(n)}`;                                                      // pesos completos, para data-tip y fichas
const corto = n => `<span data-tip="${cop(n)} COP">${millones(n)}</span>`;           // pesos en corto, con el valor completo al pasar
export const distintos = rs => new Set(rs.map(a => a.ek)).size;                            // equipos distintos de un grupo de rutinas
const de = (rs, estado) => rs.filter(a => a.estado === estado);
const enOrden = orden => (a, b) => (orden.indexOf(a) - orden.indexOf(b)) || String(a).localeCompare(String(b), 'es', { numeric: true });
const alfa = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
const web = u => /^https?:\/\//i.test(u || '') ? u : '';

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), D = constante(html, 'DATA'), prev = constante(html, 'PREV');
  const EQ = D.equipos, ACT = D.actividades, cat = D.tipos_act || {}, nomRut = {};
  EQ.forEach((e, i) => {
    e.i = i; e.acts = [];
    ['mod', 'ubic', 'tipo', 'area'].forEach(k => { e[k] = e[k] || SIN; });      // sin dato: se puede filtrar por él
    e.riesgo = e.riesgo || 'Sin dato'; e.fab = e.fabricante || SIN; e.alm = e.almacen || SIN;
    e._h = plano([e.codigo, e.tag, e.subtag, e.tipo, e.desc, e.desc_ext, e.fabricante, e.ubic, e.destino, e.pep, e.elem_pep, e.obs, e.denominacion, e.mascara, e.proyecto].filter(Boolean).join(' '));
  });
  ACT.forEach((a, i) => {
    const eqo = a.eq_ref >= 0 ? EQ[a.eq_ref] || null : null, propio = a.eq >= 0 ? EQ[a.eq] : null;
    a.i = i; a.eqo = eqo;
    if (propio) propio.acts.push(a);
    a.area = a.area || SIN; a.esp = a.esp || SIN; a.tipo = a.tipo || SIN;
    a.riesgo = propio ? propio.riesgo : 'Sin dato';
    a.fab = eqo ? eqo.fab : SIN; a.alm = eqo ? eqo.alm : SIN;
    a.tact = a.tipo_act || SIN;
    // El tipo de rutina que no está en el catálogo (OTR) lleva un rótulo legible, no el código.
    a.rut = (cat[a.tipo_act] || {}).nombre || (!a.tipo_act || a.tipo_act === 'OTR' ? 'Otra rutina' : `Rutina ${a.tipo_act}`);
    nomRut[a.tact] = a.rut;
    a.ret_d = a.fecha_ejec ? diasEntre(a.fecha_prog, a.fecha_ejec) : null;
    a.ret = a.ret_d == null ? '' : a.ret_d <= 0 ? RET[0] : a.ret_d <= 7 ? RET[1] : a.ret_d <= 30 ? RET[2] : RET[3];
    a.dias = a.fecha_ejec ? a.ret_d : a.dias_falt;
    a.causa = a.causa || '';
    a.mesEj = a.fecha_ejec ? String(a.fecha_ejec).slice(0, 7) : '';
    a.sem = a.estado === 'vencida' ? 'venc' : a.estado === 'pendiente' && a.fecha_prog ? lunes(a.fecha_prog) : '';
    a.pl = a.estado === 'pendiente' && a.fecha_prog <= masDias(D.today, 30) ? '30' : '';
    a.ek = a.eq >= 0 ? 'e' + a.eq : 'c' + a.codigo;
    a._h = plano([a.codigo, a.tag, a.reporte, a.coment, a.causa, a.rut, esp(a.esp)].filter(Boolean).join(' ')) + ' ' + (eqo ? eqo._h : '');
  });
  const TM = D.today.slice(0, 7), meses = [...new Set(ACT.map(a => a.mes).filter(Boolean))].sort();
  return { ...D, prev, nomRut, TM, meses, desde: masMes(TM, -8), lim30: masDias(D.today, 30), mods: [...new Set(EQ.map(e => e.mod))].sort(alfa),
    eqSin: EQ.filter(e => !esOps(e.ubic)), actSin: ACT.filter(a => !esOps(a.ubic)), eqOps: EQ.filter(e => esOps(e.ubic)) };
}

export const cabecera = c => `<span class="eti" data-tip="${h(c.D.fuente)}">${ico('reloj')}Corte ${h(fechaCorta(c.D.today))}</span>
  <button class="btn" data-a="csv" data-que="rut" data-tip="Las rutinas del filtro, en el orden de su tabla">${ico('bajar')}Rutinas CSV</button><button class="btn" data-a="csv" data-que="eq" data-tip="Los equipos del filtro, en el orden de su tabla">${ico('bajar')}Equipos CSV</button>`;

// --- Tablas ------------------------------------------------------------------------
const insEstado = a => a.estado === 'ejecutada' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Ejecutada</span>` : a.estado === 'vencida' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Vencida</span>` : `<span class="ins">${h(EST[a.estado] || a.estado)}</span>`;
const insRiesgo = r => r === 'Alto' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Alto</span>` : r === 'Bajo' ? '<span class="ins e-ELEGIBLE">Bajo</span>' : `<span class="ins">${h(r)}</span>`;
const marcaR = a => { const t = a.ejec_nueva ? 'Nueva ejecución' : a.nueva ? 'Nueva' : a.reprog_de ? 'Reprogramada' : ''; return t ? `<span class="ins min" data-tip="${h(t === 'Reprogramada' ? `Antes programada para el ${fechaCorta(a.reprog_de)}` : 'Cambió frente al corte anterior')}"><i></i>${t}</span>` : ''; };
const marcaE = e => e.nuevo ? ' <span class="ins min" data-tip="No estaba en el corte anterior"><i></i>Nuevo</span>' : e.recod_de ? ` <span class="ins min" data-tip="${h(`Antes: ${e.recod_de}`)}"><i></i>Recodificado</span>` : '';
const reporte = (a, largo = 20) => !a.reporte ? '—' : web(a.link)
  ? `<a class="enl-f rep" data-a="enlace" href="${h(a.link)}" target="_blank" rel="noopener" data-tip="${h(`${a.reporte} · se abre en SharePoint`)}">${h(String(a.reporte).slice(0, largo))}${a.reporte.length > largo ? '…' : ''}${ico('flecha')}</a>`
  : `<span data-tip="${h(a.reporte)}">${h(String(a.reporte).slice(0, largo))}${a.reporte.length > largo ? '…' : ''}</span>`;
const sinFicha = a => a.via !== 'ficha' ? ' · <span data-tip="Sin ficha propia en la base de datos: sus atributos son los del equipo hermano">ficha del equipo hermano</span>' : a.eq_ref < 0 ? ' · sin ficha' : '';
// Orden de atención: las vencidas, luego lo que viene por fecha y al final lo ejecutado, de lo más reciente a lo más viejo.
const DIA = 864e5, turno = a => { const d = a.fecha_prog ? Date.parse(a.fecha_prog) / DIA : 0; return a.estado === 'vencida' ? d - 1e6 : a.estado === 'pendiente' ? d : 1e6 - d; };
const cuando = a => a.estado === 'ejecutada' ? '' : a.dias_falt == null ? '' : `<small class="bl nw${a.dias_falt < 0 ? ' mal' : ''}">${enDias(a.dias_falt)}</small>`;
const COLS_R = [
  { k: 'tag', t: 'Equipo', clase: 'ancha', val: a => nomTipo(a.tipo), html: a => `<b>${h(nomTipo(a.tipo))}</b><small class="bl nw">${h(a.tag)}${sinFicha(a)}</small>` },
  { k: 'rut', t: 'Rutina', val: a => a.rut, html: a => `${h(a.rut)}<small class="bl nw">${h(esp(a.esp))}</small>` },
  { k: 'ubic', t: 'Ubicación', val: a => a.ubic, html: a => `${h(a.ubic)}<small class="bl nw">${a.mod === '?' ? '' : h(`Módulo ${String(a.mod).replace(/^M/, '')}`)}</small>` },
  { k: 'prog', t: 'Programada', val: turno, html: a => `${h(fechaCorta(a.fecha_prog))}${cuando(a)}` },
  { k: 'estado', t: 'Estado', val: a => EST_ORD.indexOf(a.estado), html: a => `<span class="fichas">${insEstado(a)}${marcaR(a)}</span>${a.fecha_ejec ? `<small class="bl nw">${h(fechaCorta(a.fecha_ejec))}${a.ret_d > 0 ? ` · <span class="${a.ret_d > 7 ? 'mal' : ''}">${plural(a.ret_d, 'día', 'días')} tarde</span>` : ''}</small>` : ''}` },
];
const COLS_E = [
  { k: 'tag', t: 'Equipo', clase: 'ancha', val: e => nomTipo(e.tipo), html: e => `<b data-tip="${h(e.desc || '')}">${h(nomTipo(e.tipo))}</b>${marcaE(e)}<small class="bl nw">${h([e.tag, e.subtag].filter(Boolean).join(' · '))}</small>` },
  { k: 'ubic', t: 'Ubicación', val: e => e.ubic, html: e => `${h(e.ubic)}<small class="bl">${h(`Módulo ${String(e.mod).replace(/^M/, '')}`)} · ${h(e.area)}</small>` },
  { k: 'ult', t: 'Última rutina', val: e => e.ultima_ejec, html: e => `${e.ultima_ejec ? h(fechaCorta(e.ultima_ejec)) : 'Ninguna'}<small class="bl nw">${e.proxima ? `próxima ${h(fechaCorta(e.proxima))}` : 'sin próxima fecha'}</small>` },
  { k: 'rut', t: 'Ejecutadas', n: 1, val: e => e.n_ejec, html: e => e.n_act ? `<span data-tip="Rutinas ejecutadas de las registradas">${num(e.n_ejec)} de ${num(e.n_act)}</span>${e.n_venc ? `<small class="bl mal">${plural(e.n_venc, 'vencida', 'vencidas')}</small>` : ''}` : 'Sin rutinas' },
  { k: 'valor', t: 'Valor', n: 1, val: e => e.valor, html: e => corto(e.valor) },
  { k: 'sin', t: 'Días sin rutina', n: 1, val: e => e.dias_sin, html: e => e.dias_sin == null ? '—' : `<b class="${e.riesgo === 'Alto' ? 'mal' : ''}">${num(e.dias_sin)}</b>` },
];
const tablaFija = (cols, rs, fila) => `<div class="rollo"><table class="tabla tg"><thead><tr>${cols.map(x => `<th class="${x.n ? 'n' : ''}">${h(x.t)}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr${fila ? ' ' + fila(r) : ''}>${cols.map(x => `<td class="${x.n ? 'n' : ''}">${x.html(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// --- Filtros -----------------------------------------------------------------------
// `eq`: el filtro es del equipo (sus opciones salen de los equipos). Los que una pestaña no muestra solo se ponen con un clic en su gráfica.
const FILTROS = [
  { k: 'mod', t: 'Módulo', eq: 1, rot: m => `Módulo ${String(m).replace(/^M/, '')}` },
  { k: 'ubic', t: 'Ubicación', eq: 1 },
  { k: 'tipo', t: 'Equipo', eq: 1, rot: nomTipo },
  { k: 'area', t: 'Área', eq: 1 },
  { k: 'riesgo', t: 'Riesgo', eq: 1, orden: RIESGO },
  { k: 'esp', t: 'Especialidad', rot: esp },
  { k: 'estado', t: 'Estado', orden: EST_ORD, rot: e => EST[e] || e },
  { k: 'mes', t: 'Mes', rot: mesLargo },
  { k: 'alm', t: 'Almacén', eq: 1, oculto: true },
  { k: 'fab', t: 'Fabricante', eq: 1, oculto: true },
  { k: 'tact', t: 'Tipo de rutina', oculto: true },
  { k: 'ret', t: 'Puntualidad', oculto: true, orden: RET },
  { k: 'causa', t: 'Causa', oculto: true },
  { k: 'sem', t: 'Semana', oculto: true, rot: semanaN },
  { k: 'pl', t: 'Plazo', oculto: true, rot: () => 'Próximos 30 días' },
];
// Los filtros que muestra cada pestaña; los otros solo salen en la barra cuando están puestos.
const VER = { resumen: ['mod', 'ubic', 'tipo', 'esp', 'estado'], programacion: ['mod', 'ubic', 'esp', 'estado', 'mes'], equipos: ['mod', 'ubic', 'tipo', 'area', 'riesgo'] };
// Las pestañas «Rutinas» y «Riesgo» de antes viven ahora en «Resumen» y en «Equipos».
const pestana = c => ({ rutinas: 'resumen', riesgo: 'equipos', programacion: 'programacion', equipos: 'equipos', cambios: 'cambios' })[c.e.tab] || 'resumen';
const EQD = FILTROS.filter(x => x.eq).map(x => x.k), ACD = FILTROS.filter(x => !x.eq).map(x => x.k);

// Todo lo que depende del filtro, una vez por pintado: R(...salvo) son las rutinas y E(...salvo) los equipos,
// sin aplicar los filtros que se nombran (cada gráfica deja fuera el suyo, para que lo elegido se vea junto a lo demás).
function contexto(c) {
  const D = c.D, ops = c.e.ops === '1', base = ops ? D.actividades : D.actSin, eqBase = ops ? D.equipos : D.eqSin;
  const e = estadoTabla(c.v, T), f = e.f, pals = plano(e.q).trim().split(/\s+/).filter(Boolean);
  const d = { id: T, cosa: 'rutinas', titulo: 'Detalle de rutinas', icono: 'lista', filas: base, por: 10, sinBarra: true, orden: ['prog', 1], cols: COLS_R,
    filtros: FILTROS.map(x => ({ ...x, oculto: !(VER[pestana(c)] || []).includes(x.k), ops: [], nombre: x.k === 'tact' ? (v => D.nomRut[v] || v) : x.rot || (v => v), test: (a, v) => a[x.k] === v })),
    busca: a => a._h, fila: a => `class="clic" ${abre(a.i, 'rut')}` };
  // La búsqueda se resuelve una vez; las demás pasadas trabajan sobre lo que ya coincide.
  const dq = pals.length ? { ...d, filas: base.filter(a => pals.every(p => a._h.includes(p))) } : d;
  const mR = new Map(), mE = new Map(), memo = (m, salvo, hacer) => { const k = salvo.join('|'); if (!m.has(k)) m.set(k, hacer()); return m.get(k); };
  const R = (...salvo) => memo(mR, salvo, () => filtrar(c.v, dq, salvo));
  const pasaEq = (x, salvo) => EQD.every(k => salvo.includes(k) || !f[k] || x[k] === f[k]);
  // Un equipo queda si cumple los filtros de equipo y, cuando hay filtros de rutina, tiene alguna rutina del filtro;
  // con búsqueda sola, si su propio texto coincide o lo hace alguna de sus rutinas.
  const E = (...salvo) => memo(mE, salvo, () => {
    const dim = ACD.some(k => f[k] && !salvo.includes(k));
    if (!dim && !pals.length) return eqBase.filter(x => pasaEq(x, salvo));
    const ok = new Set(R(...salvo).map(a => a.eq));
    return eqBase.filter(x => pasaEq(x, salvo) && (ok.has(x.i) || (!dim && pals.every(p => x._h.includes(p)))));
  });
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos.
  d.filtros.forEach(x => {
    const vals = [...new Set((x.eq ? eqBase.filter(q => pasaEq(q, [x.k])) : R(x.k)).map(r => r[x.k]).filter(v => v != null && v !== ''))];
    vals.sort(x.orden ? enOrden(x.orden) : alfa);
    x.ops = vals.map(v => [v, x.nombre(v)]);
  });
  return { d, dq, f, q: e.q, R, E, ops, eqBase };
}
const defEq = (c, X) => ({ id: TE, cosa: 'equipos', titulo: 'Detalle de equipos', icono: 'caja', filas: X.E(), por: 10, sinBarra: true, orden: ['sin', -1], cols: COLS_E, busca: e => e._h, fila: e => `class="clic" ${abre(e.i, 'eq')}` });
// Las filas de una tabla en el orden en que se ven, para exportarlas.
function ordenadas(c, def) {
  const e = estadoTabla(c.v, def.id), [k, dir] = e.col ? [e.col, e.dir] : def.orden, col = def.cols.find(x => x.k === k && x.val), fs = filtrar(c.v, def), vacio = v => v == null || v === '';
  return !col ? fs : [...fs].sort((a, b) => { const x = col.val(a), y = col.val(b); if (vacio(x) || vacio(y)) return vacio(x) - vacio(y); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * dir; });
}

// --- Piezas ------------------------------------------------------------------------
// Paso del eje: el menor valor redondo (entero) que deja cinco divisiones o menos.
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [.1, .2, .25, .5, 1, 2, 2.5, 5, 10].map(k => k * p).find(x => x >= 1 && Number.isInteger(x) && tope / x <= 5) || 10 * p; };
const escala = mayor => { const paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso; return { tope, ticks: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse() }; };
// Columnas apiladas por estado sobre una escala común.
// item: {etiqueta, total, texto (sobre la columna), partes: [{valor, tipo: ''|'acento'|'gris'}] de arriba abajo, tip, sel, attr}
function apiladas(items, { fmt = num, clase = '' } = {}) {
  const { tope, ticks } = escala(Math.max(1, ...items.map(i => i.total)));
  return `<div class="gc gmes ${clase}${items.length > 14 ? ' pre-muchas' : ''}"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${h(fmt(t))}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><div class="gc-b">${i.total ? `<div style="height:${pct(i.total / tope)};animation-delay:${n * 20}ms">${i.texto ? `<em>${h(i.texto)}</em>` : ''}${i.partes.filter(p => p.valor > 0).map(p => `<i class="${p.tipo}" style="flex:${p.valor}"></i>`).join('')}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}
// Rutinas por mes y estado. Un equipo cuenta una vez por mes, con el estado que prima: vencida, luego proyectada, luego ejecutada.
export function porMes(base, meses, EQ) {
  const PR = { vencida: 3, pendiente: 2, ejecutada: 1 }, cero = () => ({ ejecutada: 0, vencida: 0, pendiente: 0 });
  const g = new Map(meses.map(m => [m, { n: cero(), e: cero(), v: cero(), esp: {}, pesp: {}, eq: new Map() }]));
  base.forEach(a => {
    const o = g.get(a.mes); if (!o) return;
    o.n[a.estado] = (o.n[a.estado] || 0) + 1; o.esp[a.esp] = (o.esp[a.esp] || 0) + 1;
    if (a.estado === 'pendiente') o.pesp[a.esp] = (o.pesp[a.esp] || 0) + 1;
    const s = o.eq.get(a.ek); if (!s || PR[a.estado] > PR[s]) o.eq.set(a.ek, a.estado);
  });
  g.forEach(o => {
    o.eq.forEach((s, k) => { o.e[s] = (o.e[s] || 0) + 1; if (k[0] === 'e') o.v[s] = (o.v[s] || 0) + (+EQ[+k.slice(1)].valor || 0); });   // la rutina sin equipo cuenta como equipo, con valor 0
    o.na = EST_ORD.reduce((t, k) => t + o.n[k], 0); o.ne = o.eq.size; o.vt = EST_ORD.reduce((t, k) => t + o.v[k], 0);
  });
  return g;
}
const cuentaEsp = rs => rs.reduce((o, a) => { o[a.esp] = (o[a.esp] || 0) + 1; return o; }, {});
const porEsp = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esp(k)} ${num(n)}`).join(' · ');
const horizonte = c => (c.e.hor || '12') === '12' ? c.D.meses.filter(m => m >= c.D.desde) : c.D.meses;
// El botón dice lo que muestra: desde ocho meses antes del corte hasta el último mes programado.
const selHorizonte = c => selector('hor', c.e.hor || '12', [['12', `Desde ${mesCorto(c.D.desde)}`], ['todo', 'Todo el registro']]);
const selMedida = c => selector('wm', c.e.wm || 'n', [['n', 'N.º de equipos'], ['v', 'Valor']]);

// Barras de equipos por un campo, en número o en valor; en naranja, los de más de 180 días sin rutina. El grupo sin dato se llama «(sin dato)» y también filtra.
function porEquipo(c, X, k, { tope, orden, rot = x => x } = {}) {
  const v = (c.e.wm || 'n') === 'v', rs = X.E(k), med = es => v ? suma(es, e => e.valor) : es.length, dice = v ? millones : num, total = med(rs);
  let xs = [...agrupar(rs, e => e[k])].map(([g, es]) => ({ k: g, es, m: med(es), a: med(es.filter(e => e.riesgo === 'Alto')) })); if (!xs.length) return nada();
  xs.sort(orden ? (a, b) => enOrden(orden)(a.k, b.k) : (a, b) => b.m - a.m || alfa(a.k, b.k));
  const mas = tope && xs.length > tope ? xs.slice(tope) : []; xs = xs.slice(0, tope || xs.length);
  return barras(xs.map(o => ({ etiqueta: rot(o.k), valor: o.m, partes: [{ valor: o.a, tipo: 'acento' }, { valor: o.m - o.a }], html: `<b>${dice(o.m)}</b><small>${porc(o.m, total)}</small>`,
    tip: `${rot(o.k)} · ${plural(o.es.length, 'equipo', 'equipos')} · ${cop(suma(o.es, e => e.valor))} COP · ${num(o.es.filter(e => e.riesgo === 'Alto').length)} con más de 180 días sin rutina`, sel: X.f[k] === o.k, attr: filtra(T, k, o.k) })), { max: Math.max(...xs.map(o => o.m)) * 1.05 || 1 })
    + (mas.length ? `<p class="nota">Y ${dice(mas.reduce((t, o) => t + o.m, 0))} más en otros ${num(mas.length)}.</p>` : '');
}
// Barras de rutinas por un campo, partidas como diga `partes` (rutinas → [[cuántas, tipo]]).
function porPartes(rs, k, { tope, orden, rot = x => x, partes, dice, sel }) {
  let xs = [...agrupar(rs.filter(a => a[k] != null && a[k] !== ''), a => a[k])].map(([g, as]) => ({ k: g, as, n: as.length })); if (!xs.length) return nada();
  xs.sort(orden ? (a, b) => enOrden(orden)(a.k, b.k) : (a, b) => b.n - a.n || alfa(a.k, b.k));
  const mas = tope && xs.length > tope ? xs.slice(tope) : []; xs = xs.slice(0, tope || xs.length);
  return barras(xs.map(o => ({ etiqueta: rot(o.k), valor: o.n, texto: num(o.n), partes: partes(o.as).map(([valor, tipo]) => ({ valor, tipo })), tip: `${rot(o.k)}: ${plural(o.n, 'rutina', 'rutinas')} · ${dice(o.as)}`, sel: sel === o.k, attr: filtra(T, k, o.k) })), { max: Math.max(...xs.map(o => o.n)) * 1.05 })
    + (mas.length ? `<p class="nota">Y ${num(mas.reduce((t, o) => t + o.n, 0))} más en otros ${num(mas.length)}.</p>` : '');
}
// Lo que falta por hacer: vencidas, en los próximos 30 días y después.
const porHacer = (rs, k, o) => porPartes(rs.filter(a => a.estado !== 'ejecutada'), k, { ...o, partes: as => { const v = de(as, 'vencida').length, p = as.filter(a => a.pl === '30').length; return [[v, 'acento'], [p, ''], [as.length - v - p, 'gris']]; },
  dice: as => `${num(de(as, 'vencida').length)} vencidas · ${num(as.filter(a => a.pl === '30').length)} en los próximos 30 días · ${plural(distintos(as), 'equipo', 'equipos')}` });

// --- Pestañas ----------------------------------------------------------------------
const ley = (...x) => `<span class="pre-ley">${x.join('')}</span>`;
const LEY_H = ley(mu('acento', 'Vencida'), mu('', 'En 30 días'), mu('gris', 'Después')), LEY_A = ley(mu('acento', 'Más de 180 días sin rutina'), mu('', 'Al día'));
// Lleva a otra pestaña con un filtro puesto.
const va = (tab, k, v) => `data-a="va" data-tab="${tab}" data-k="${k}" data-v="${h(v)}"`;
const enDias = n => n < 0 ? `hace ${plural(-n, 'día', 'días')}` : n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${num(n)} días`;

function resumen(c, X) {
  const D = c.D, f = X.f, ae = X.R('estado', 'sem', 'pl'), ej = de(ae, 'ejecutada').length, ve = de(ae, 'vencida').length, hacer = ae.filter(a => a.estado !== 'ejecutada'), p30 = hacer.filter(a => a.pl === '30');
  const sig = hacer.filter(a => a.estado === 'pendiente').sort((a, b) => a.fecha_prog < b.fecha_prog ? -1 : 1)[0], er = X.E('riesgo', 'estado', 'sem', 'pl'), alto = er.filter(e => e.riesgo === 'Alto');
  // Semanas: las vencidas aparte y luego doce semanas. La semana en curso solo sale si le queda alguna rutina.
  const xs = X.R('sem', 'pl'), en = k => xs.filter(a => a.sem === k), s0 = lunes(D.today), ini = en(s0).length ? 0 : 1, sem = [...(en('venc').length ? ['venc'] : []), ...Array.from({ length: 12 }, (_, i) => masDias(s0, 7 * (i + ini)))], fin = masDias(sem[sem.length - 1], 6), luego = xs.filter(a => a.estado === 'pendiente' && a.fecha_prog > fin).length;
  const cols = sem.map(k => { const as = en(k); return { etiqueta: k === 'venc' ? 'Vencidas' : diaMes(k), total: as.length, texto: as.length ? num(as.length) : '', partes: [{ valor: as.length, tipo: k === 'venc' ? 'acento' : '' }], sel: f.sem === k, attr: filtra(T, 'sem', k),
    tip: `${semanaN(k)}: ${plural(as.length, 'rutina', 'rutinas')} en ${plural(distintos(as), 'equipo', 'equipos')}${as.length ? ` · ${porEsp(cuentaEsp(as))}` : ''}` }; });
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Rutinas vencidas', icono: ve ? 'alerta' : 'visto', valor: ve ? num(ve) : 'Ninguna', sel: f.estado === 'vencida', attr: ve ? filtra(T, 'estado', 'vencida') : abre('vencidas', 'lrut'), tip: 'Programadas antes del corte y sin ejecutar', pie: `<span>${ej + ve ? `${num(ej)} de ${num(ej + ve)} hechas a la fecha` : 'Sin rutinas hasta el corte'}</span>` })}
      ${cifra({ titulo: 'Vencimientos en 30 días', icono: 'calendario', valor: num(p30.length), sufijo: p30.length === 1 ? 'rutina' : 'rutinas', sel: f.pl === '30', attr: filtra(T, 'pl', '30'), tip: `Programadas hasta el ${fechaCorta(D.lim30)}`, pie: `<span>En ${plural(distintos(p30), 'equipo', 'equipos')}</span>` })}
      ${cifra({ titulo: 'Próxima rutina', icono: 'reloj', valor: sig ? h(enDias(sig.dias_falt)[0].toUpperCase() + enDias(sig.dias_falt).slice(1)) : '—', attr: sig ? abre(sig.i, 'rut') : '', tip: sig ? `${sig.rut} · ${fechaCorta(sig.fecha_prog)}` : '', pie: sig ? `<span>${h(nomTipo(sig.tipo))} ${h(sig.tag)} · ${h(diaMes(sig.fecha_prog))}</span>` : '<span>Nada programado</span>' })}
      ${cifra({ titulo: 'Más de 180 días sin rutina', icono: 'alerta', valor: num(alto.length), sufijo: `de ${plural(er.length, 'equipo', 'equipos')}`, attr: va('equipos', 'riesgo', 'Alto'), tip: 'Riesgo alto: más de 180 días desde la última rutina o desde el ingreso', pie: `<span>${millones(suma(alto, e => e.valor))} COP</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', icono: 'calendario', titulo: 'Rutinas programadas por semana', extra: ve ? ley(mu('acento', 'Vencidas'), mu('', 'Por hacer')) : '', cuerpo: `${apiladas(cols)}${luego ? `<p class="nota">Y ${num(luego)} más después del ${h(fechaCorta(fin))}.</p>` : ''}` })}
    ${tarjeta({ ancho: 'c5', icono: 'llave', titulo: 'Rutinas por tipo de equipo', extra: LEY_H, cuerpo: porHacer(X.R('tipo'), 'tipo', { rot: nomTipo, sel: f.tipo, tope: 6 }) })}
    ${tarjeta({ ancho: 'c7', icono: 'ruta', titulo: 'Rutinas por ubicación', extra: LEY_H, cuerpo: porHacer(X.R('ubic'), 'ubic', { sel: f.ubic }) })}
    ${tarjeta({ ancho: 'c5', icono: 'equipo', titulo: 'Rutinas por especialidad', extra: LEY_H, cuerpo: porHacer(X.R('esp'), 'esp', { rot: esp, sel: f.esp }) })}
    ${tablaRutinas(c, X, 'Próximas rutinas')}`;
}
const tablaRutinas = (c, X, titulo) => { const x = X.R(); return tarjetaTabla(c.v, { ...X.dq, titulo, cabecera: `<span class="eti">${EST_ORD.filter(s => s !== 'vencida' || de(x, s).length).map(s => `${num(de(x, s).length)} ${ESTS[s].toLowerCase()}`).join(' · ')}</span>` }); };

// Rutinas por mes: ejecutadas, vencidas y proyectadas, en rutinas, equipos o valor. No aplica el filtro de mes.
function mensual(c, X) {
  const D = c.D, f = X.f, met = ['equipos', 'valor'].includes(c.e.pm) ? c.e.pm : 'rutinas', meses = horizonte(c), base = X.R('mes'), g = porMes(base, meses, D.equipos);
  const val = (o, s) => met === 'valor' ? o.v[s] : met === 'equipos' ? o.e[s] : o.n[s], fmt = met === 'valor' ? millones : num, tot = o => EST_ORD.reduce((t, s) => t + val(o, s), 0), cada = Math.ceil(meses.length / 14);
  const items = meses.map((m, i) => { const o = g.get(m), t = tot(o), on = f.mes === m, ap = base.filter(a => a.mes && a.mes <= m).length, ae = base.filter(a => a.mesEj && a.mesEj <= m).length;
    return { etiqueta: i % cada === 0 ? mesCorto(m) : '', total: t, texto: on || (met !== 'valor' && meses.length <= 24) ? fmt(t) : '', sel: on, attr: filtra(T, 'mes', m),
      partes: [{ valor: val(o, 'pendiente'), tipo: 'gris' }, { valor: val(o, 'vencida'), tipo: 'acento' }, { valor: val(o, 'ejecutada'), tipo: '' }],
      tip: `${mesLargo(m)} · ${plural(o.na, 'rutina', 'rutinas')} en ${plural(o.ne, 'equipo', 'equipos')} · ${cop(o.vt)} COP · ${EST_ORD.map(s => `${ESTS[s].toLowerCase()} ${fmt(val(o, s))}`).join(' · ')}${o.na ? ` · ${porEsp(o.esp)}` : ''} · acumulado: ${num(ap)} programadas${m <= D.TM ? `, ${num(ae)} ejecutadas` : ''}` }; });
  return tarjeta({ ancho: 'c12', icono: 'barras', titulo: met === 'valor' ? 'Valor de los equipos con rutina por mes' : met === 'equipos' ? 'Equipos con rutina por mes' : 'Rutinas por mes',
    extra: `<span class="fichas">${ley(mu('', 'Ejecutadas'), mu('acento', 'Vencidas'), mu('gris', 'Proyectadas'))}${selector('pm', met, [['rutinas', 'Rutinas'], ['equipos', 'Equipos'], ['valor', 'Valor']])}${selHorizonte(c)}</span>`, cuerpo: meses.length ? apiladas(items, { fmt, clase: met === 'valor' ? 'ancha' : '' }) : nada() });
}

function programacion(c, X) {
  const D = c.D, f = X.f, TM = D.TM, base = X.R('mes'), meses = horizonte(c), cerrados = meses.filter(m => m < TM), media = k => cerrados.length ? base.filter(a => cerrados.includes(a[k])).length / cerrados.length : 0;
  const ae = X.R('estado', 'mes'), ej = de(ae, 'ejecutada').length, ve = de(ae, 'vencida').length, fr = de(X.R('ret'), 'ejecutada'), bien = fr.filter(a => a.ret === RET[0]).length;
  // El mes más flojo: solo entre los meses cerrados con tres rutinas o más.
  const razon = cerrados.map(m => { const as = base.filter(a => a.mes === m); return { m, p: as.length, e: de(as, 'ejecutada').length }; }).filter(o => o.p >= 3), peor = razon.length ? razon.reduce((a, b) => b.e / b.p < a.e / a.p ? b : a) : null;
  const g = porMes(base, D.meses.filter(m => m >= TM), D.equipos), carga = [...g].map(([m, o]) => ({ m, n: o.n.pendiente, e: o.e.pendiente })).filter(o => o.n).sort((a, b) => b.n - a.n || (a.m < b.m ? -1 : 1))[0];
  // Tarde: ejecutadas después de la fecha programada.
  const tarde = (rs, k, o) => porPartes(de(rs, 'ejecutada'), k, { ...o, partes: as => { const t = as.filter(a => a.ret_d > 0).length; return [[t, 'acento'], [as.length - t, '']]; }, dice: as => `${num(as.filter(a => a.ret_d > 0).length)} de ${plural(as.length, 'ejecutada', 'ejecutadas')} después de la fecha` });
  const LEY_T = ley(mu('acento', 'Tarde'), mu('', 'A tiempo'));
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Cumplimiento a la fecha', icono: 'visto', valor: ej + ve ? `${num(100 * ej / (ej + ve), 1)} %` : '—', attr: abre('brecha', 'lrut'), tip: peor ? (peor.e === peor.p ? 'Todos los meses cerrados están al 100 %' : `El mes más bajo: ${mesCorto(peor.m)}, ${porc(peor.e, peor.p)}`) : '', pie: `<span>${num(ej)} de ${num(ej + ve)} rutinas hechas</span>` })}
      ${cifra({ titulo: 'Ejecutadas a tiempo', icono: 'reloj', valor: num(bien), sufijo: `de ${num(fr.length)}`, sel: f.ret === RET[0], attr: filtra(T, 'ret', RET[0]), tip: 'Ejecutadas en la fecha programada o antes', pie: `<span>${porc(bien, fr.length)} · las demás, tarde</span>` })}
      ${cifra({ titulo: 'Ritmo de ejecución', icono: 'grafico', valor: num(media('mesEj'), 1), sufijo: 'al mes', tip: `Promedio de ${plural(cerrados.length, 'mes cerrado', 'meses cerrados')}: el mes en curso no se cuenta`, pie: `<span>Programadas: ${num(media('mes'), 1)} al mes</span>` })}
      ${cifra({ titulo: 'Mes con mayor carga', icono: 'calendario', valor: carga ? h(mesCorto(carga.m)) : '—', sel: !!carga && f.mes === carga.m, attr: carga ? filtra(T, 'mes', carga.m) : '', pie: carga ? `<span>${plural(carga.n, 'rutina', 'rutinas')} en ${plural(carga.e, 'equipo', 'equipos')}</span>` : '<span>Nada programado</span>' })}
    </div>
    ${mensual(c, X)}
    ${tarjeta({ ancho: 'c6', icono: 'reloj', titulo: 'Oportunidad de ejecución', extra: ley(mu('acento', 'Tarde'), mu('', 'A tiempo')), cuerpo: porPartes(fr, 'ret', { orden: RET, partes: as => [[as.length, as[0].ret === RET[0] ? '' : 'acento']], sel: f.ret, dice: as => `${porc(as.length, fr.length)} de las ejecutadas` }) })}
    ${tarjeta({ ancho: 'c6', icono: 'llave', titulo: 'Oportunidad por tipo de rutina', extra: LEY_T, cuerpo: tarde(X.R('tact', 'ret'), 'tact', { rot: k => D.nomRut[k] || k, sel: f.tact }) })}
    ${tarjeta({ ancho: 'c6', icono: 'ruta', titulo: 'Oportunidad por ubicación', extra: LEY_T, cuerpo: tarde(X.R('ubic', 'ret'), 'ubic', { sel: f.ubic }) })}
    ${tarjeta({ ancho: 'c6', icono: 'alerta', titulo: 'Causas de no ejecución o reprogramación', cuerpo: porPartes(X.R('causa'), 'causa', { partes: as => [[as.length, 'acento']], sel: f.causa, tope: 5, dice: as => plural(distintos(as), 'equipo', 'equipos') }) })}
    ${tablaRutinas(c, X, 'Detalle de rutinas')}`;
}

function equipos(c, X) {
  const v = (c.e.wm || 'n') === 'v', eqs = X.E(), er = X.E('riesgo'), alto = er.filter(e => e.riesgo === 'Alto'), nunca = eqs.filter(e => e.sin_base === 'ingreso'), sinProx = eqs.filter(e => !e.proxima).length, en = p => eqs.filter(e => e.ubic.startsWith(p)).length, val = suma(eqs, e => e.valor);
  const top = eqs.filter(e => e.dias_sin != null).sort((a, b) => b.dias_sin - a.dias_sin).slice(0, 14), por = (k, o) => porEquipo(c, X, k, o), mods = c.D.mods.map(m => ({ m, v: suma(eqs.filter(e => e.mod === m), e => e.valor) })), mayor = [...mods].sort((a, b) => b.v - a.v)[0];
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Equipos bajo control', icono: 'escudo', valor: num(eqs.length), attr: abre('control', 'leq'), tip: `${num(suma(eqs, e => e.n_ejec))} de ${num(suma(eqs, e => e.n_act))} rutinas ejecutadas`, pie: `<span>${num(en('Bodega'))} en bodega · ${num(en('Sitio'))} en sitio</span>` })}
      ${cifra({ titulo: 'Valor bajo preservación', icono: 'moneda', valor: millones(val), sufijo: 'COP', tip: `${cop(val)} COP · ${mods.map(o => `${o.m} ${millones(o.v)}`).join(' · ')}`, attr: abre('valor', 'leq'), pie: `<span>${mayor ? `${millones(mayor.v)} en ${mayor.m === '?' ? 'equipos sin módulo' : `el módulo ${h(String(mayor.m).replace(/^M/, ''))}`}` : ''}</span>` })}
      ${cifra({ titulo: 'Más de 180 días sin rutina', icono: 'alerta', valor: num(alto.length), sufijo: `de ${num(er.length)}`, sel: X.f.riesgo === 'Alto', attr: filtra(T, 'riesgo', 'Alto'), tip: 'Riesgo alto', pie: `<span>${millones(suma(alto, e => e.valor))} COP</span>` })}
      ${cifra({ titulo: 'Sin rutina registrada', icono: 'no', valor: num(nunca.length), sufijo: `de ${num(eqs.length)}`, attr: abre('sinrutina', 'leq'), tip: 'Sin fecha de ejecución en ninguna rutina del anexo: sus días se cuentan desde el ingreso', pie: `<span>${plural(sinProx, 'equipo', 'equipos')} sin próxima fecha</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', icono: 'reloj', clase: 'pre-largo', titulo: 'Equipos con mayor tiempo sin rutina', extra: ley(mu('acento', 'Más de 180'), mu('', '180 o menos')), cuerpo: top.length ? barras(top.map(e => ({ etiqueta: nomTipo(e.tipo), sub: e.subtag || e.tag, valor: e.dias_sin, cero: true, texto: num(e.dias_sin), tipo: e.riesgo === 'Alto' ? 'acento' : '', attr: abre(e.i, 'eq'),
      tip: `${[e.tag, e.subtag].filter(Boolean).join(' · ')} · ${e.ubic} · ${e.ultima_ejec ? `última rutina el ${fechaCorta(e.ultima_ejec)}` : `sin rutina desde su ingreso, el ${fechaCorta(e.fecha_ingreso)}`}${e.proxima ? ` · próxima el ${fechaCorta(e.proxima)}` : ' · sin próxima fecha'}` })), { max: top[0].dias_sin * 1.03 || 1 }) : nada() })}
    <div class="c5 pre-pila">
      ${tarjeta({ ancho: '', icono: 'alerta', titulo: 'Tiempo sin rutina', extra: selMedida(c), cuerpo: por('riesgo', { orden: RIESGO, rot: k => RIESGO_L[k] || k }) })}
      ${tarjeta({ ancho: '', icono: 'ruta', titulo: 'Equipos por ubicación', extra: LEY_A, cuerpo: por('ubic') })}
      ${tarjeta({ ancho: '', icono: 'caja', titulo: 'Equipos por almacén', cuerpo: por('alm') })}
    </div>
    ${tarjeta({ ancho: 'c6', icono: 'llave', titulo: `${v ? 'Valor por tipo' : 'Equipos por tipo'}`, extra: LEY_A, cuerpo: por('tipo', { rot: nomTipo, tope: 9 }) })}
    ${tarjeta({ ancho: 'c6', icono: 'usuario', titulo: `${v ? 'Valor por fabricante' : 'Equipos por fabricante'}`, extra: LEY_A, cuerpo: por('fab', { tope: 9, rot: nomFab }) })}
    ${tarjetaTabla(c.v, { ...defEq(c, X), cabecera: `<span class="eti">${plural(eqs.length, 'equipo', 'equipos')} · ${millones(val)} COP</span>` })}`;
}

// --- Cambios del corte ---------------------------------------------------------------
export const COMP = [['Equipos bajo control', 'n', 'n', 1], ['Módulo 3', 'n_M3', 'n'], ['Módulo 4', 'n_M4', 'n'], ['Módulo 5', 'n_M5', 'n'], ['En bodega ECP', 'bodega', 'n'], ['En sitio (construcción o comisionamiento)', 'sitio', 'n'], ['Entregados a operaciones (HC-1)', 'ops', 'n'],
  ['Valor bajo preservación (COP)', 'valor', 'm', 1], ['Valor del módulo 3', 'valor_M3', 'm'], ['Valor del módulo 4', 'valor_M4', 'm'], ['Valor del módulo 5', 'valor_M5', 'm'],
  ['Rutinas registradas', 'act', 'n', 1], ['Ejecutadas', 'ejec', 'n'], ['Vencidas sin ejecutar', 'venc', 'n', 0, 1], ['Proyectadas', 'pend', 'n'],
  ['Cumplimiento a la fecha del corte', 'cumpl', 'p', 1], ['Equipos en riesgo alto (más de 180 días sin rutina)', 'riesgo_alto', 'n', 1, 1]];
const lista = xs => Array.isArray(xs) ? xs : [];
const nCambios = P => lista(P.nuevos).length + lista(P.retirados).length + lista(P.recodificados).length + (P.ejec_nuevas || 0) + lista(P.reprogramadas).length + (P.act_nuevas || 0);
// Qué pudo pasar de un corte al otro: rótulo y ventana con su lista completa.
const QUE = { ejec: ['Rutina ejecutada', 'ejecnuevas', 'lrut'], apl: ['Rutina aplazada', 'reprog', 'cmp'], adel: ['Rutina adelantada', 'reprog', 'cmp'], nuevar: ['Rutina nueva', 'nuevas', 'lrut'], fuera: ['Rutina retirada', 'retiradas', 'cmp'], nuevo: ['Equipo nuevo', 'nuevos', 'leq'], ret: ['Equipo retirado', 'retirados', 'cmp'], recod: ['Equipo con otro TAG', 'recod', 'cmp'], ubic: ['Equipo cambió de lugar', '', ''], valor: ['Equipo cambió de valor', 'valor', 'cmp'] };
function movidos(D) {
  const P = D.prev, eq = cod => D.equipos.find(e => e.codigo === cod) || {}, f = x => x ? fechaCorta(x) : 'Sin fecha', out = [];
  const pone = (q, x, e, antes, ahora, attr) => out.push({ q, tag: x.tag || e.tag || '', tipo: x.tipo || e.tipo || SIN, mod: x.mod || e.mod || SIN, ubic: x.ubic || e.ubic || SIN, esp: x.esp || '', antes, ahora, attr: attr || (e.codigo ? abre(e.codigo, 'cod') : '') });
  D.actividades.filter(a => a.ejec_nueva).forEach(a => pone('ejec', a, {}, `Programada ${f(a.fecha_prog)}`, `Hecha ${f(a.fecha_ejec)}`, abre(a.i, 'rut')));
  lista(P.reprogramadas).forEach(r => pone(r.a >= r.de ? 'apl' : 'adel', r, eq(r.codigo), f(r.de), f(r.a)));
  D.actividades.filter(a => a.nueva).forEach(a => pone('nuevar', a, {}, 'No estaba', f(a.fecha_prog), abre(a.i, 'rut')));
  lista(P.act_retiradas_lista).forEach(r => pone('fuera', r, eq(r.codigo), f(r.fecha_prog), 'Retirado'));
  D.equipos.filter(e => e.nuevo).forEach(e => pone('nuevo', e, e, 'No estaba', e.ubic, abre(e.i, 'eq')));
  lista(P.retirados).forEach(e => pone('ret', e, {}, e.ubic || 'En el anexo', 'Retirado'));
  lista(P.recodificados).forEach(x => pone('recod', { tag: x.tag_a, tipo: x.tipo, ubic: x.ubic }, eq(x.a), x.tag_de, x.tag_a));
  lista(P.cambios_ubic).forEach(x => pone('ubic', { tag: x.tag, tipo: x.tipo, ubic: x.a }, eq(x.codigo), x.de, x.a));
  lista(P.cambios_valor).forEach(x => pone('valor', { tag: x.tag, tipo: x.tipo }, eq(x.codigo), millones(x.de || 0), millones(x.a || 0)));
  return out.map((r, i) => ({ ...r, o: Object.keys(QUE).indexOf(r.q), _h: plano(`${r.tag} ${nomTipo(r.tipo)} ${QUE[r.q][0]} ${r.ubic} ${esp(r.esp)}`), i }));
}
const defMov = M => { const fil = (k, t, rot = x => x, val = r => r[k]) => ({ k, t, nombre: rot, ops: [...new Set(M.map(val).filter(Boolean))].sort(alfa).map(x => [x, rot(x)]), test: (r, x) => val(r) === x });
  return { id: TV, cosa: 'cambios', titulo: 'Detalle de cambios', icono: 'reinicio', filas: M, por: 10, sinBarra: true, orden: ['q', 1], busca: r => r._h, fila: r => r.attr ? `class="clic" ${r.attr}` : '', vacio: 'Nada cambió con este filtro',
    filtros: [fil('q', 'Movimiento', k => QUE[k][0]), fil('mod', 'Módulo', m => m === SIN ? m : `Módulo ${String(m).replace(/^M/, '')}`), fil('ubic', 'Ubicación'), fil('tipo', 'Equipo', nomTipo), fil('esp', 'Especialidad', esp)],
    cols: [{ k: 'tag', t: 'Equipo', clase: 'ancha', val: r => nomTipo(r.tipo), html: r => `<b>${h(nomTipo(r.tipo))}</b><small class="bl nw">${h(r.tag)}</small>` }, { k: 'ubic', t: 'Ubicación', val: r => r.ubic, html: r => `${h(r.ubic)}${r.esp ? `<small class="bl nw">${h(esp(r.esp))}</small>` : ''}` },
      { k: 'q', t: 'Movimiento', val: r => r.o, html: r => `<span class="ins${r.q === 'apl' ? ' e-INDETERMINADA' : ''}">${QUE[r.q][0]}</span>` }, { k: 'ahora', t: 'Antes y ahora', val: r => r.ahora, html: r => `${h(r.antes)}<small class="bl nw">→ <b>${h(r.ahora)}</b></small>` }] }; };
function cambios(c, dm) {
  const D = c.D, P = D.prev, A = P.tot_ant || {}, B = P.tot_act || {}, fm = estadoTabla(c.v, TV), hay = fm.q.trim() || Object.values(fm.f).some(Boolean), xs = filtrar(c.v, dm, ['q']), n = (...ks) => xs.filter(r => ks.includes(r.q)).length;
  const val = (x, t) => x == null ? '—' : t === 'm' ? corto(x) : t === 'p' ? `${num(x, 1)} %` : num(x);
  const fila = ([rot, k, t, pri, inv]) => {
    const a = A[k], b = B[k], dif = (b || 0) - (a || 0), abs = Math.abs(dif), mal = inv && dif > 0 || (t === 'p' && dif < 0);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(rot)}</th><td class="n">${val(a, t)}</td><td class="n">${val(b, t)}</td><td class="n">${abs >= .05 ? `<span class="${mal ? 'mal' : ''}"${t === 'm' ? ` data-tip="${cop(abs)} COP"` : ''}>${dif > 0 ? '+' : '−'}${t === 'm' ? millones(abs, 2) : t === 'p' ? `${num(abs, 1)} puntos` : num(abs)}${t !== 'p' && a ? ` (${dif > 0 ? '+' : '−'}${num(100 * abs / a, 1)} %)` : ''}</span>` : '<span class="eti">igual</span>'}</td></tr>`;
  };
  const rp = n('apl', 'adel'), eqc = n('nuevo', 'ret', 'recod', 'ubic', 'valor'), tipos = Object.keys(QUE).map(k => ({ k, n: n(k) })), con = tipos.filter(z => z.n), lugares = [...agrupar(filtrar(c.v, dm, ['ubic']), r => r.ubic)].sort((a, b) => b[1].length - a[1].length), sin = tipos.filter(z => !z.n), listas = Object.keys(QUE).filter((k, i, ks) => QUE[k][1] && dm.filas.some(r => r.q === k) && ks.findIndex(z => QUE[z][1] === QUE[k][1] && dm.filas.some(r => r.q === z)) === i);
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Rutinas ejecutadas', icono: 'visto', valor: num(n('ejec')), sel: fm.f.q === 'ejec', attr: filtra(TV, 'q', 'ejec'), pie: `<span>Desde el ${h(P.corte_ant)}</span>` })}
      ${cifra({ titulo: 'Rutinas reprogramadas', icono: 'reinicio', valor: num(rp), sel: fm.f.q === 'apl', attr: n('apl') ? filtra(TV, 'q', 'apl') : abre('reprog', 'cmp'), pie: `<span>${num(n('apl'))} ${n('apl') === 1 ? 'aplazada' : 'aplazadas'} · ${num(n('adel'))} ${n('adel') === 1 ? 'adelantada' : 'adelantadas'}</span>` })}
      ${cifra({ titulo: 'Rutinas vencidas', icono: 'alerta', valor: B.venc ? num(B.venc) : 'Ninguna', attr: abre('vencidas', 'lrut'), pie: `<span>${A.venc === 1 ? 'Antes había una' : `Antes había ${num(A.venc)}`}</span>` })}
      ${cifra({ titulo: 'Equipos con cambios', icono: 'caja', valor: eqc ? num(eqc) : 'Ninguno', attr: abre('nuevos', 'leq'), pie: `<span>${num(n('nuevo'))} ${n('nuevo') === 1 ? 'nuevo' : 'nuevos'} · ${num(n('ret'))} ${n('ret') === 1 ? 'retirado' : 'retirados'}</span>` })}
    </div>
    <div class="c5 pre-pila">${tarjeta({ ancho: '', icono: 'reinicio', titulo: 'Movimientos por tipo', extra: ley(mu('acento', 'Pide atención')), cuerpo: (con.length ? barras(con.map(z => ({ etiqueta: QUE[z.k][0], valor: z.n, texto: num(z.n), tipo: z.k === 'apl' ? 'acento' : '', sel: fm.f.q === z.k, attr: z.n ? filtra(TV, 'q', z.k) : '', tip: `${QUE[z.k][0]}: ${num(z.n)}` })), { max: Math.max(1, ...con.map(z => z.n)) * 1.05 }) : nada()) + (sin.length ? `<p class="nota">No hubo ningún caso de: ${sin.map(z => QUE[z.k][0].toLowerCase().replace('tag', 'TAG')).join(', ')}.</p>` : '') })}
    ${tarjeta({ ancho: '', icono: 'ruta', titulo: 'Movimientos por ubicación', cuerpo: lugares.length ? barras(lugares.map(([k, rs]) => ({ etiqueta: k, valor: rs.length, texto: num(rs.length), sel: fm.f.ubic === k, attr: filtra(TV, 'ubic', k), tip: `${k}: ${plural(rs.length, 'cambio', 'cambios')}` })), { max: lugares[0][1].length * 1.05 }) : nada() })}</div>
    ${tarjetaTabla(c.v, { ...dm, cabecera: `<span class="eti">${plural(filtrar(c.v, dm).length, 'cambio', 'cambios')}</span>` }, 'c7')}
    ${tarjeta({ icono: 'tabla', titulo: 'Comparativo entre cortes', extra: `<span class="eti">Todo el anexo, con los entregados${hay ? ' y sin filtros' : ''}</span>`,
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(P.corte_ant)}</th><th class="n">${h(P.corte_act)}</th><th class="n">Cambio</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
        <p class="nota">${listas.length ? `Listas completas: ${listas.map(k => `<button class="enl" ${abre(QUE[k][1], QUE[k][2])}>${({ apl: 'rutinas reprogramadas', adel: 'rutinas reprogramadas', ejec: 'rutinas ejecutadas', nuevar: 'rutinas nuevas', fuera: 'rutinas retiradas', nuevo: 'equipos nuevos', ret: 'equipos retirados', recod: 'equipos con otro TAG', valor: 'equipos con otro valor' })[k]}</button>`).join(' · ')}. ` : ''}Corte anterior: ${h(P.archivo_ant)} (${h(fechaCorta(P.ref_ant))}) · corte actual: ${h(P.archivo_act)} (${h(fechaCorta(P.ref_act))}).</p>` })}`;
}

export function vista(c) {
  const D = c.D, tab = pestana(c), X = contexto(c);
  // Entregados a operaciones (HC-1): fuera de todo el tablero hasta que se incluyen. «Quitar filtros» no lo toca.
  const entregados = `<button class="chip" aria-pressed="${X.ops}" ${X.ops ? 'data-a="ops"' : pon('ops', '1')} data-tip="${h(`${plural(D.eqOps.length, 'equipo entregado', 'equipos entregados')} a operaciones (HC-1) · ${cop(suma(D.eqOps, e => e.valor))} COP · ${X.ops ? 'incluidos' : 'excluidos'}`)}">${X.ops ? ico('ok') : ''}Con entregados (${num(D.eqOps.length)})</button>`;
  const tabs = pestanas('tab', tab, [['resumen', 'Resumen'], ['programacion', 'Cumplimiento'], ['equipos', 'Equipos', num(X.E().length)], ['cambios', 'Cambios del corte', nCambios(D.prev)]]);
  if (tab === 'cambios') { const dm = defMov(movidos(D)); return `${tabs}${barraFiltros(c.v, dm)}<div class="bento">${cambios(c, dm)}</div>`; }
  return `${tabs}${barraFiltros(c.v, { ...X.d, extra: entregados })}<div class="bento">${tab === 'programacion' ? programacion(c, X) : tab === 'equipos' ? equipos(c, X) : resumen(c, X)}</div>`;
}

// --- Ventanas ----------------------------------------------------------------------
const dato = x => x == null || x === '' || x === SIN ? '' : h(x);
const fecha = x => x ? h(fechaCorta(x)) : '';
const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };

function fichaEquipo(e) {
  const acts = [...e.acts].sort((a, b) => String(b.fecha_prog || '').localeCompare(String(a.fecha_prog || '')));
  const COLS = [COLS_R[1], COLS_R[3], COLS_R[4],
    { t: 'Causa o comentario', html: a => { const t = a.causa || a.coment || ''; return t ? `<span data-tip="${h(a.coment || a.causa)}">${h(t.slice(0, 44))}${t.length > 44 ? '…' : ''}</span>` : '—'; } }, { t: 'Reporte', html: a => reporte(a, 26) }];
  return ventana({ titulo: `${nomTipo(e.tipo)} ${e.tag}${e.subtag ? ` · ${e.subtag}` : ''}`, sub: [e.desc, e.ubic, e.fabricante].filter(Boolean).join(' · '),
    insignias: `<span class="ins">${h(e.mod)}</span>${insRiesgo(e.riesgo)}${e.nuevo ? '<span class="ins min"><i></i>Nuevo en este corte</span>' : ''}`, cuerpo: `
    ${datos([['Valor', `${corto(e.valor)} COP`], ['Días almacenado', e.dias_alm != null ? num(e.dias_alm) : ''], ['Rutinas ejecutadas', `${num(e.n_ejec)} de ${num(e.n_act)}`], ['Días sin rutina', e.dias_sin != null ? num(e.dias_sin) : ''], ['Próxima programada', fecha(e.proxima)]])}
    ${grupo('Identificación', [['Código único', dato(e.codigo)], ['ODB / ODS', dato(e.odb)], ['Ítem', dato(e.item)], ['Código SAP', dato(e.sap)], ['TAG principal o serial', dato(e.tag)], ['TAG del subequipo', dato(e.subtag)], ['Descripción corta', dato(e.desc)], ['Descripción extendida', dato(e.desc_ext)], ['Fabricante o proveedor', dato(e.fabricante)]])}
    ${grupo('Proyecto y ubicación', [['Módulo', dato(e.mod)], ['Proyecto', dato(e.proyecto)], ['Código del proyecto', dato(e.cod_proy)], ['Código PEP', dato(e.pep)], ['Elemento PEP', dato(e.elem_pep)], ['Denominación', dato(e.denominacion)], ['Destino', dato(e.destino)], ['Ubicación', dato(e.ubic)], ['Área', dato(e.area)],
      ['Almacén', dato(e.almacen)], ['Almacén SAP', dato(e.almacen2)], ['Ubicación SAP', dato(e.ubic2)], ['Grupo ATIP', dato(e.grupo)], ['Estado del equipo o material', dato(e.estado_eq)]])}
    ${grupo('Valor y almacenamiento', [['Cantidad SAP', e.cantidad != null ? `${num(e.cantidad, 2)} ${dato(e.umb)}` : ''], ['Valor unitario (COP)', e.valor_unit != null ? cop(e.valor_unit) : ''], ['Valor total (COP)', e.valor != null ? cop(e.valor) : ''], ['Ingreso al sistema', fecha(e.fecha_ingreso)],
      ['Días de almacenamiento', e.dias_alm != null ? num(e.dias_alm) : ''], ['Rango de tiempo', dato(e.rango)], ['Requiere preservación', e.requiere === 'SI' ? 'Sí' : dato(e.requiere)]])}
    ${grupo('Preservación', [['Rutinas registradas', num(e.n_act)], ['Ejecutadas', num(e.n_ejec)], ['Vencidas', num(e.n_venc)], ['Proyectadas', num(e.n_pend)], ['Última rutina ejecutada', fecha(e.ultima_ejec)], ['Próxima programada', fecha(e.proxima)],
      ['Días sin rutina', e.dias_sin != null ? `${num(e.dias_sin)}${e.sin_base === 'ingreso' ? ' · desde el ingreso' : ''}` : ''], ['Riesgo', dato(e.riesgo)], ['Observación', dato(e.obs)], ['Información del equipo', dato(e.info)]])}
    <section class="fd-g"><h3>Rutinas de este equipo · ${num(acts.length)}</h3>${acts.length ? tablaFija(COLS, acts, a => `class="clic" ${abre(a.i, 'rut')}`) : '<p class="nada-g corta">Sin rutinas registradas en el anexo</p>'}</section>` });
}

function fichaRutina(a, D) {
  const e = a.eqo, prot = (D.tipos_act[a.tipo_act] || {}).texto;
  return ventana({ titulo: `${a.rut} · ${a.tag}`, sub: `${esp(a.esp)} · programada ${fechaCorta(a.fecha_prog)} · ejecutada ${fechaCorta(a.fecha_ejec)}`, insignias: insEstado(a) + marcaR(a), cuerpo: `
    ${datos([['Módulo', a.mod === '?' ? '' : dato(a.mod)], ['Ubicación', dato(a.ubic)], [a.fecha_ejec ? 'Retraso' : 'Días para la fecha', a.dias != null ? plural(a.dias, 'día', 'días') : ''], ['Fecha programada', fecha(a.fecha_prog)], ['Fecha de ejecución', fecha(a.fecha_ejec)], ['Próxima preservación', fecha(a.proxima)],
      ['Especialidad', h(esp(a.esp))], ['Estado', h(EST[a.estado] || a.estado)], ['Código único', dato(a.codigo)],
      ['Equipo', e ? `<button class="enl" ${abre(e.i, 'eq')}>${h(e.tag)} · ${h(nomTipo(e.tipo))}</button>${a.via !== 'ficha' ? '<small class="bl">ficha del equipo hermano: esta rutina no tiene ficha propia</small>' : ''}` : 'Sin ficha en la base de datos'],
      ['Reporte', a.reporte ? reporte(a, 60) : '']])}
    ${texto('Causa de no ejecución', a.causa)}
    ${texto('Comentarios', a.coment)}
    ${texto(`Protocolo de la rutina · ${a.rut}`, prot)}` });
}

const LISTAS_E = {
  control: ['Equipos bajo control', () => 'Equipos del filtro', X => X.E(), 'valor'],
  valor: ['Valor bajo preservación', () => 'Equipos del filtro, por valor', X => X.E(), 'valor'],
  sinrutina: ['Equipos sin rutina ejecutada', () => 'Sin fecha de ejecución en ninguna rutina del anexo', X => X.E().filter(e => e.sin_base === 'ingreso'), 'dias_sin'],
  nuevos: ['Equipos nuevos frente al corte anterior', D => `No estaban en el anexo del ${D.prev.corte_ant}`, (X, D) => D.equipos.filter(e => e.nuevo), 'valor'],
};
const LISTAS_R = {
  vencidas: ['Rutinas vencidas', () => 'Programadas antes del corte y sin ejecutar', X => de(X.R('estado'), 'vencida')],
  brecha: ['Rutinas vencidas', () => 'Programadas antes del corte y sin fecha de ejecución', X => de(X.R('mes'), 'vencida')],
  proyectadas: ['Rutinas proyectadas desde el corte', D => `Sin ejecutar, con fecha programada desde el ${fechaCorta(D.today)}`, X => de(X.R('mes'), 'pendiente')],
  ejecnuevas: ['Rutinas ejecutadas desde el corte anterior', () => 'En el anexo anterior no tenían fecha de ejecución', (X, D) => D.actividades.filter(a => a.ejec_nueva)],
  nuevas: ['Rutinas nuevas en el anexo', () => 'No estaban en el corte anterior con el mismo equipo, rutina, especialidad y fecha', (X, D) => D.actividades.filter(a => a.nueva)],
};
function listaEquipos(k, c) {
  const D = c.D, [t, sub, filas, campo] = LISTAS_E[k], rs = [...filas(contexto(c), D)].sort((a, b) => (b[campo] ?? -1) - (a[campo] ?? -1));
  return { clase: 'ancha pre', html: ventana({ titulo: t, sub: sub(D), cuerpo: `
    ${datos([['Equipos', num(rs.length)], ['Valor', `${corto(suma(rs, e => e.valor))} COP`], ...D.mods.map(m => [`Módulo ${String(m).replace(/^M/, '')}`, num(rs.filter(e => e.mod === m).length)]), ['Rutinas ejecutadas', `${num(suma(rs, e => e.n_ejec))} de ${num(suma(rs, e => e.n_act))}`], ['En riesgo alto', num(rs.filter(e => e.riesgo === 'Alto').length)]])}
    ${rs.length ? tablaFija(COLS_E, rs, e => `class="clic" ${abre(e.i, 'eq')}`) : '<p class="nada-g corta">No hay equipos en esta condición</p>'}` }) };
}
function listaRutinas(k, c) {
  const D = c.D, [t, sub, filas] = LISTAS_R[k], rs = [...filas(contexto(c), D)].sort((a, b) => String(a.fecha_prog || '').localeCompare(String(b.fecha_prog || '')));
  return { clase: 'ancha pre', html: ventana({ titulo: t, sub: sub(D), cuerpo: `
    ${datos([['Rutinas', num(rs.length)], ['Equipos distintos', num(distintos(rs))], ...Object.keys(ESP).map(s => [ESP[s], num(rs.filter(a => a.esp === s).length)])])}
    ${rs.length ? tablaFija(COLS_R, rs, a => `class="clic" ${abre(a.i, 'rut')}`) : '<p class="nada-g corta">No hay rutinas en esta condición</p>'}` }) };
}
// Las listas de la comparación entre cortes que no son equipos ni rutinas del corte actual.
function ventanaCorte(k, D) {
  const P = D.prev, vacio = '<p class="nada-g corta">Ninguno</p>', porCodigo = x => `class="clic" ${abre(x, 'cod')}`, mas = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
  const arma = (titulo, sub, franja, cols, rs, fila) => ({ clase: 'ancha pre', html: ventana({ titulo, sub, cuerpo: `${datos(franja)}${rs.length ? tablaFija(cols, rs, fila) : vacio}` }) });
  if (k === 'retirados') { const rs = lista(P.retirados);
    return arma('Equipos retirados del anexo', `Estaban en el corte del ${P.corte_ant} y ya no aparecen`, [['Equipos', num(rs.length)], ['Valor', `${corto(suma(rs, e => e.valor))} COP`]],
      [{ t: 'Mód.', html: e => h(e.mod) }, { t: 'TAG', html: e => `<b>${h(e.tag)}</b>` }, { t: 'Código único', html: e => h(e.codigo) }, { t: 'Tipo', html: e => h(nomTipo(e.tipo)) }, { t: 'Ubicación anterior', html: e => h(e.ubic) }, { t: 'Valor (COP)', n: 1, html: e => corto(e.valor) }], rs); }
  if (k === 'valor') { const rs = [...lista(P.cambios_valor)].sort((a, b) => Math.abs(b.a - b.de) - Math.abs(a.a - a.de)), neto = suma(rs, x => (x.a || 0) - (x.de || 0));
    return arma('Equipos con valor actualizado', 'Diferencia del valor total SAP entre cortes', [['Equipos', num(rs.length)], ['Variación neta', `<span data-tip="${cop(neto)} COP">${neto < 0 ? '−' : ''}${millones(Math.abs(neto))}</span> COP`]],
      [{ t: 'TAG', html: x => `<b>${h(x.tag)}</b>` }, { t: 'Tipo', html: x => h(nomTipo(x.tipo)) }, { t: 'Antes', n: 1, html: x => corto(x.de) }, { t: 'Ahora', n: 1, html: x => corto(x.a) }, { t: 'Variación', n: 1, html: x => `<b data-tip="${cop(x.a - x.de)} COP">${x.a < x.de ? '−' : '+'}${millones(Math.abs(x.a - x.de))}</b>` }], rs, x => porCodigo(x.codigo)); }
  if (k === 'recod') { const rs = lista(P.recodificados);
    return arma('Equipos recodificados', 'Mismo ODB, ítem, código SAP, tipo y valor: cambió el TAG y, por tanto, el código único. La correspondencia se asigna por coincidencia de rutinas (fechas programadas y ejecutadas).', [['Equipos', num(rs.length)], ['Valor', `${corto(suma(rs, e => e.valor))} COP`]],
      [{ t: 'Código único anterior', html: x => h(x.de) }, { t: 'TAG anterior', html: x => h(x.tag_de) }, { t: 'Código único actual', html: x => h(x.a) }, { t: 'TAG actual', html: x => `<b>${h(x.tag_a)}</b>` }, { t: 'Tipo', html: x => h(nomTipo(x.tipo)) }, { t: 'Ubicación', html: x => h(x.ubic) },
        { t: 'Rutinas que coinciden', n: 1, html: x => num(x.rutinas_coinciden) }, { t: 'Valor (COP)', n: 1, html: x => corto(x.valor) }], rs, x => porCodigo(x.a)); }
  if (k === 'reprog') { const rs = [...lista(P.reprogramadas)].sort((a, b) => String(a.a || '').localeCompare(String(b.a || '')));
    return arma('Rutinas reprogramadas', 'La misma rutina (equipo, tipo y especialidad) del corte anterior, ahora con otra fecha programada', [['Rutinas', num(rs.length)], ['Aplazadas', num(rs.filter(r => r.a > r.de).length)], ['Adelantadas', num(rs.filter(r => r.a < r.de).length)], ['Ya ejecutadas', num(rs.filter(r => r.fecha_ejec).length)]],
      [{ t: 'TAG', html: r => `<b>${h(r.tag)}</b>` }, { t: 'Especialidad', html: r => h(esp(r.esp)) }, { t: 'Rutina', html: r => h(D.nomRut[r.tipo_act] || 'Otra rutina') }, { t: 'Fecha anterior', html: r => h(fechaCorta(r.de)) }, { t: 'Fecha actual', html: r => h(fechaCorta(r.a)) },
        { t: 'Días', n: 1, html: r => r.de && r.a ? `<b class="${r.a > r.de ? 'mal' : ''}">${mas(diasEntre(r.de, r.a))}</b>` : '—' }, { t: 'Ejecutada', html: r => h(fechaCorta(r.fecha_ejec)) }, { t: 'Estado', html: r => insEstado(r) }], rs, r => porCodigo(r.codigo)); }
  if (k === 'retiradas') { const rs = [...lista(P.act_retiradas_lista)].sort((a, b) => String(b.fecha_prog || '').localeCompare(String(a.fecha_prog || '')));
    return arma('Rutinas que ya no aparecen en el anexo', `Registros del corte del ${P.corte_ant} sin equivalente exacto en el corte actual`, [['Rutinas', num(rs.length)], ...EST_ORD.map(s => [`${ESTS[s]} en ese corte`, num(de(rs, s).length)])],
      [{ t: 'Código único', html: r => h(r.codigo) }, { t: 'TAG', html: r => `<b>${h(r.tag)}</b>` }, { t: 'Especialidad', html: r => h(esp(r.esp)) }, { t: 'Fecha programada', html: r => h(fechaCorta(r.fecha_prog)) }, { t: 'Estado en el corte anterior', html: r => insEstado(r) }], rs); }
  return '';
}
export function ficha(d, c) {
  const D = c.D;
  if (d.tipo === 'eq' || d.tipo === 'cod') { const e = d.tipo === 'eq' ? D.equipos[+d.id] : D.equipos.find(x => x.codigo === d.id); return e ? { clase: 'ancha pre', html: fichaEquipo(e) } : ''; }
  if (d.tipo === 'rut') return D.actividades[+d.id] ? { clase: 'pre', html: fichaRutina(D.actividades[+d.id], D) } : '';
  if (d.tipo === 'leq') return LISTAS_E[d.id] ? listaEquipos(d.id, c) : '';
  if (d.tipo === 'lrut') return LISTAS_R[d.id] ? listaRutinas(d.id, c) : '';
  return d.tipo === 'cmp' ? ventanaCorte(d.id, D) : '';
}

// --- Acciones propias --------------------------------------------------------------
export const acciones = {
  // Deja de incluir los entregados a operaciones; si el filtro de ubicación apuntaba a ellos, lo quita.
  ops: (d, c) => { c.e.ops = ''; if (esOps(estadoTabla(c.v, T).f.ubic)) c.tabla(T, e => ({ f: { ...e.f, ubic: '' } })); else c.pintar(); },
  va: (d, c) => { c.e.tab = d.tab; c.tabla(T, e => ({ f: { ...e.f, [d.k]: d.v } })); },
  enlace: () => {},   // el reporte se abre en SharePoint sin abrir la ficha de la fila
  csv: (d, c) => {
    const D = c.D, X = contexto(c);
    if (d.que === 'eq') {
      const filas = ordenadas(c, defEq(c, X));
      descargarCSV(`preservacion_equipos_${D.today}`, [['Código único', e => e.codigo], ['TAG', e => e.tag], ['Subequipo', e => e.subtag], ['Tipo', e => e.tipo], ['Descripción', e => e.desc], ['Fabricante', e => e.fabricante], ['Módulo', e => e.mod], ['Ubicación', e => e.ubic], ['Área', e => e.area], ['Almacén', e => e.almacen],
        ['Valor COP', e => e.valor], ['Fecha ingreso', e => e.fecha_ingreso], ['Días almacenamiento', e => e.dias_alm], ['Rutinas', e => e.n_act], ['Ejecutadas', e => e.n_ejec], ['Vencidas', e => e.n_venc], ['Proyectadas', e => e.n_pend], ['Última rutina', e => e.ultima_ejec], ['Próxima', e => e.proxima],
        ['Días sin rutina', e => e.dias_sin], ['Riesgo', e => e.riesgo], ['Observación', e => e.obs]], filas);
      c.aviso(plural(filas.length, 'equipo exportado', 'equipos exportados'));
    } else {
      const filas = ordenadas(c, X.dq);
      descargarCSV(`preservacion_rutinas_${D.today}`, [['Código único', a => a.codigo], ['TAG', a => a.tag], ['Tipo equipo', a => a.tipo], ['Módulo', a => a.mod], ['Ubicación', a => a.ubic], ['Especialidad', a => esp(a.esp)], ['Rutina', a => a.rut], ['Programada', a => a.fecha_prog], ['Ejecutada', a => a.fecha_ejec],
        ['Estado', a => EST[a.estado] || a.estado], ['Días', a => a.dias], ['Causa', a => a.causa], ['Comentarios', a => a.coment], ['Reporte', a => a.reporte], ['Link', a => a.link]], filas);
      c.aviso(plural(filas.length, 'rutina exportada', 'rutinas exportadas'));
    }
  },
};
