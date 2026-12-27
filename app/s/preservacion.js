// Preservación: equipos bajo control y sus rutinas de preservación. Lee DATA y PREV de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/08_preservacion.md
import { h, ico, num, mu, filtra, pct } from '../util.js';
import { barras, anillos, dona, partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, diasEntre, masDias, millones, porc, plural, agrupar, suma, pon, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'pre', TE = 'pre-eq', SIN = '(sin dato)';
export const EST = { ejecutada: 'Ejecutada', vencida: 'Vencida', pendiente: 'Proyectada' }, ESTS = { ejecutada: 'Ejecutadas', vencida: 'Vencidas', pendiente: 'Proyectadas' }, EST_ORD = Object.keys(EST);
const MU_E = { ejecutada: 'on', vencida: 'acento', pendiente: 'pend' };            // muestra de color de cada estado
export const RIESGO = ['Alto', 'Medio', 'Bajo', 'Sin dato'], RIESGO_D = { Alto: 'más de 180 días', Medio: '90 a 180 días', Bajo: 'menos de 90 días' };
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
const insEstado = a => a.estado === 'ejecutada' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Ejecutada</span>` : a.estado === 'vencida' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Vencida</span>` : `<span class="ins"><i class="m-pend"></i>${h(EST[a.estado] || a.estado)}</span>`;
const insRiesgo = r => r === 'Alto' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Alto</span>` : r === 'Bajo' ? '<span class="ins e-ELEGIBLE">Bajo</span>' : `<span class="ins">${h(r)}</span>`;
const marcaR = a => { const t = a.ejec_nueva ? 'Nueva ejecución' : a.nueva ? 'Nueva' : a.reprog_de ? 'Reprogramada' : ''; return t ? `<span class="ins min" data-tip="${h(t === 'Reprogramada' ? `Antes programada para el ${fechaCorta(a.reprog_de)}` : 'Cambió frente al corte anterior')}"><i></i>${t}</span>` : ''; };
const marcaE = e => e.nuevo ? ' <span class="ins min" data-tip="No estaba en el corte anterior"><i></i>Nuevo</span>' : e.recod_de ? ` <span class="ins min" data-tip="${h(`Antes: ${e.recod_de}`)}"><i></i>Recodificado</span>` : '';
const diasR = a => a.dias == null ? '—' : `<b class="${(a.fecha_ejec ? a.ret_d > 7 : a.dias_falt < 0) ? 'mal' : ''}" data-tip="${a.fecha_ejec ? 'Días de retraso frente a lo programado' : 'Días hasta la fecha programada'}">${!a.fecha_ejec && a.dias > 0 ? '+' : ''}${num(a.dias)}</b>`;
const reporte = (a, largo = 20) => !a.reporte ? '—' : web(a.link)
  ? `<a class="enl-f rep" data-a="enlace" href="${h(a.link)}" target="_blank" rel="noopener" data-tip="${h(`${a.reporte} · se abre en SharePoint`)}">${h(String(a.reporte).slice(0, largo))}${a.reporte.length > largo ? '…' : ''}${ico('flecha')}</a>`
  : `<span data-tip="${h(a.reporte)}">${h(String(a.reporte).slice(0, largo))}${a.reporte.length > largo ? '…' : ''}</span>`;
const sinFicha = a => a.via !== 'ficha' ? ' · <span data-tip="Sin ficha propia en la base de datos: sus atributos son los del equipo hermano">ficha del equipo hermano</span>' : a.eq_ref < 0 ? ' · sin ficha' : '';
const COLS_R = [
  { k: 'estado', t: 'Estado', val: a => EST_ORD.indexOf(a.estado), html: a => `<span class="fichas">${insEstado(a)}${marcaR(a)}</span>` },
  { k: 'prog', t: 'Programada', val: a => a.fecha_prog, html: a => h(fechaCorta(a.fecha_prog)) },
  { k: 'ejec', t: 'Ejecutada', val: a => a.fecha_ejec, html: a => h(fechaCorta(a.fecha_ejec)) },
  { k: 'tag', t: 'Equipo', val: a => a.tag, html: a => `<b>${h(a.tag)}</b><small class="bl nw">${h(nomTipo(a.tipo))}${sinFicha(a)}</small>` },
  { k: 'mod', t: 'Mód.', val: a => a.mod, html: a => a.mod === '?' ? '—' : h(a.mod) },
  { k: 'rut', t: 'Rutina', val: a => a.rut, html: a => `${h(a.rut)}<small class="bl nw">${h(esp(a.esp))}</small>` },
  { k: 'dias', t: 'Días', n: 1, val: a => a.dias, html: diasR },
  { k: 'rep', t: 'Reporte', val: a => a.reporte, html: a => reporte(a) },
];
const COLS_E = [
  { k: 'mod', t: 'Mód.', val: e => e.mod, html: e => h(e.mod) },
  { k: 'tag', t: 'TAG', val: e => e.tag, html: e => `<button class="enl-f" ${abre(e.i, 'eq')}>${h(e.tag)}</button>${marcaE(e)}${e.subtag ? `<small class="bl">${h(e.subtag)}</small>` : ''}` },
  { k: 'tipo', t: 'Tipo y fabricante', val: e => e.tipo, html: e => `<span data-tip="${h(e.desc || '')}">${h(nomTipo(e.tipo))}</span><small class="bl nw">${h(e.fabricante || 'Sin fabricante')}</small>` },
  { k: 'ubic', t: 'Ubicación y área', val: e => e.ubic, html: e => `${h(e.ubic)}<small class="bl">${h(e.area)}</small>` },
  { k: 'valor', t: 'Valor (COP)', n: 1, val: e => e.valor, html: e => `<b>${corto(e.valor)}</b>` },
  { k: 'rut', t: 'Ejecutadas', n: 1, val: e => e.n_ejec, html: e => e.n_act ? `<span data-tip="Rutinas ejecutadas de las registradas">${num(e.n_ejec)} de ${num(e.n_act)}</span>${e.n_venc ? `<small class="bl mal">${plural(e.n_venc, 'vencida', 'vencidas')}</small>` : ''}` : 'Sin rutinas' },
  { k: 'ult', t: 'Última rutina', val: e => e.ultima_ejec, html: e => `${e.ultima_ejec ? h(fechaCorta(e.ultima_ejec)) : 'Sin rutina'}${e.proxima ? `<small class="bl nw">próxima ${h(fechaCorta(e.proxima))}</small>` : ''}` },
  // El riesgo sale de los días sin rutina: van juntos y se ordenan a la vez.
  { k: 'sin', t: 'Días sin rutina', n: 1, val: e => e.dias_sin, html: e => `${e.dias_sin == null ? '—' : `<b class="${e.riesgo === 'Alto' ? 'mal' : ''}">${num(e.dias_sin)}</b>`}<small class="bl nw${e.riesgo === 'Alto' ? ' mal' : ''}">riesgo ${h(String(e.riesgo).toLowerCase())}</small>` },
];
const tablaFija = (cols, rs, fila) => `<div class="rollo"><table class="tabla tg"><thead><tr>${cols.map(x => `<th class="${x.n ? 'n' : ''}">${h(x.t)}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr${fila ? ' ' + fila(r) : ''}>${cols.map(x => `<td class="${x.n ? 'n' : ''}">${x.html(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// --- Filtros -----------------------------------------------------------------------
// `eq`: el filtro es del equipo (sus opciones salen de los equipos). Los `oculto` solo se ponen con un clic en su gráfica.
const FILTROS = [
  { k: 'mod', t: 'Módulo', eq: 1, rot: m => `Módulo ${String(m).replace(/^M/, '')}` },
  { k: 'ubic', t: 'Ubicación', eq: 1 },
  { k: 'tipo', t: 'Tipo de equipo', eq: 1, rot: nomTipo },
  { k: 'area', t: 'Área', eq: 1 },
  { k: 'riesgo', t: 'Riesgo', eq: 1, orden: RIESGO },
  { k: 'esp', t: 'Especialidad', rot: esp },
  { k: 'estado', t: 'Estado de la rutina', orden: EST_ORD, rot: e => EST[e] || e },
  { k: 'mes', t: 'Mes programado', rot: mesLargo },
  { k: 'alm', t: 'Almacén', eq: 1, oculto: true },
  { k: 'fab', t: 'Fabricante', eq: 1, oculto: true },
  { k: 'tact', t: 'Tipo de rutina', oculto: true },
  { k: 'ret', t: 'Puntualidad', oculto: true, orden: RET },
  { k: 'causa', t: 'Causa', oculto: true },
];
const EQD = FILTROS.filter(x => x.eq).map(x => x.k), ACD = FILTROS.filter(x => !x.eq).map(x => x.k);

// Todo lo que depende del filtro, una vez por pintado: R(...salvo) son las rutinas y E(...salvo) los equipos,
// sin aplicar los filtros que se nombran (cada gráfica deja fuera el suyo, para que lo elegido se vea junto a lo demás).
function contexto(c) {
  const D = c.D, ops = c.e.ops === '1', base = ops ? D.actividades : D.actSin, eqBase = ops ? D.equipos : D.eqSin;
  const e = estadoTabla(c.v, T), f = e.f, pals = plano(e.q).trim().split(/\s+/).filter(Boolean);
  const d = { id: T, cosa: 'rutinas', titulo: 'Detalle de rutinas', icono: 'lista', filas: base, por: 25, sinBarra: true, orden: ['prog', -1], cols: COLS_R,
    filtros: FILTROS.map(x => ({ ...x, ops: [], nombre: x.k === 'tact' ? (v => D.nomRut[v] || v) : x.rot || (v => v), test: (a, v) => a[x.k] === v })),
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
const defEq = (c, X) => ({ id: TE, cosa: 'equipos', titulo: 'Detalle de equipos', icono: 'caja', filas: X.E(), por: 25, sinBarra: true, orden: ['valor', -1], cols: COLS_E, busca: e => e._h, fila: e => `class="clic" ${abre(e.i, 'eq')}` });
// Las filas de una tabla en el orden en que se ven, para exportarlas.
function ordenadas(c, def) {
  const e = estadoTabla(c.v, def.id), [k, dir] = e.col ? [e.col, e.dir] : def.orden, col = def.cols.find(x => x.k === k && x.val), fs = filtrar(c.v, def), vacio = v => v == null || v === '';
  return !col ? fs : [...fs].sort((a, b) => { const x = col.val(a), y = col.val(b); if (vacio(x) || vacio(y)) return vacio(x) - vacio(y); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * dir; });
}

// --- Piezas ------------------------------------------------------------------------
// Paso del eje: el menor valor redondo (entero) que deja cinco divisiones o menos.
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [.1, .2, .25, .5, 1, 2, 2.5, 5, 10].map(k => k * p).find(x => x >= 1 && Number.isInteger(x) && tope / x <= 5) || 10 * p; };
const escala = mayor => { const paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso; return { tope, ticks: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse() }; };
// Líneas sobre una escala común, como `lineas` de comun.js pero con el eje ajustado al dato y el mes elegido marcado.
// series: [{nombre, tipo: ''|'gris'|'pend'|'nulo' (no se dibuja: solo va en la etiqueta), puntos: [n|null], area, calla (punto que no repite en la etiqueta)}]
function curva(series, { etiquetas, marca, sel, attr }) {
  const n = etiquetas.length, { tope, ticks } = escala(Math.max(1, ...series.filter(s => s.tipo !== 'nulo').flatMap(s => s.puntos.filter(v => v != null))));
  const x = i => (i + .5) / n * 100, y = v => 100 - v / tope * 100, cada = Math.ceil(n / 12);
  const camino = s => { let d = '', sigue = false; s.puntos.forEach((v, i) => { if (v == null) { sigue = false; return; } d += `${sigue ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`; sigue = true; }); return d; };
  const extremos = s => { const con = s.puntos.map((v, i) => v == null ? -1 : i).filter(i => i >= 0); return [con[0], con[con.length - 1]]; };
  const ver = series.filter(s => s.tipo !== 'nulo' && s.puntos.some(v => v != null));
  return `<div class="gl"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${num(t)}</span>`).join('')}</div>
    <div class="gl-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${ver.filter(s => s.area).map(s => { const [a, b] = extremos(s); return `<path class="area ${s.tipo || ''}" d="${camino(s)}L${x(b).toFixed(2)} 100L${x(a).toFixed(2)} 100Z"/>`; }).join('')}${ver.map(s => `<path class="${s.tipo || ''}" d="${camino(s)}"/>`).join('')}</svg>
      ${marca != null && marca >= 0 ? `<u style="left:${x(marca)}%"></u>` : ''}
      <div class="gl-x">${etiquetas.map((e, i) => `<div class="${sel === i ? 'sel' : ''}" data-tip="${h(`${e} · ${series.filter(s => s.puntos[i] != null && s.calla !== i).map(s => `${s.nombre} ${num(s.puntos[i])}`).join(' · ')}`)}" ${attr(i)} ${boton}><span>${i % cada === 0 || i === n - 1 || sel === i ? h(e) : ''}</span></div>`).join('')}</div></div></div>`;
}
// Columnas apiladas por estado sobre una escala común.
// item: {etiqueta, total, texto (sobre la columna), partes: [{valor, tipo: ''|'acento'|'pend'}] de arriba abajo, tip, sel, attr}. marca: {x (%), tip}
function apiladas(items, { fmt = num, marca, clase = '' } = {}) {
  const { tope, ticks } = escala(Math.max(1, ...items.map(i => i.total)));
  return `<div class="gc gmes ${clase}"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${h(fmt(t))}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><div class="gc-b">${i.total ? `<div style="height:${pct(i.total / tope)};animation-delay:${n * 20}ms">${i.texto ? `<em>${h(i.texto)}</em>` : ''}${i.partes.filter(p => p.valor > 0).map(p => `<i class="${p.tipo}" style="flex:${p.valor}"></i>`).join('')}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
      ${marca ? `<u class="corte" style="left:${marca.x.toFixed(2)}%" data-tip="${h(marca.tip)}"></u>` : ''}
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
const porEsp = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esp(k)} ${num(n)}`).join(' · ');
const horizonte = c => (c.e.hor || '12') === '12' ? c.D.meses.filter(m => m >= c.D.desde) : c.D.meses;
// El botón dice lo que muestra: desde ocho meses antes del corte hasta el último mes programado.
const selHorizonte = c => selector('hor', c.e.hor || '12', [['12', `Desde ${mesCorto(c.D.desde)}`], ['todo', 'Todo el registro']]);
const selMedida = c => selector('wm', c.e.wm || 'n', [['n', 'N.º de equipos'], ['v', 'Valor']]);
const leyendaE = `${mu('on', 'Ejecutadas')}${mu('acento', 'Vencidas')}${mu('pend', 'Proyectadas')}`;

// Barras de equipos por un campo, en número o en valor. El grupo sin dato se llama «(sin dato)» y también filtra.
function porEquipo(c, X, k, { tope, orden, rot = x => x, sub, tipoDe } = {}) {
  const v = (c.e.wm || 'n') === 'v', rs = X.E(k), med = o => v ? o.v : o.n, total = v ? suma(rs, e => e.valor) : rs.length;
  let xs = [...agrupar(rs, e => e[k])].map(([g, es]) => ({ k: g, n: es.length, v: suma(es, e => e.valor) }));
  xs.sort(orden ? (a, b) => enOrden(orden)(a.k, b.k) : (a, b) => med(b) - med(a) || alfa(a.k, b.k));
  if (tope) xs = xs.slice(0, tope);
  if (!xs.length) return nada();
  return barras(xs.map(o => ({ etiqueta: rot(o.k), sub: sub ? sub(o.k) : '', valor: med(o), tipo: tipoDe ? tipoDe(o.k) : '', html: `<b>${v ? millones(o.v) : num(o.n)}</b><small>${porc(med(o), total)}</small>`,
    tip: `${rot(o.k)} · ${plural(o.n, 'equipo', 'equipos')} · ${cop(o.v)} COP`, sel: X.f[k] === o.k, attr: filtra(T, k, o.k) })), { max: Math.max(...xs.map(med)) * 1.05 || 1 });
}
// Barras de rutinas por un campo. Con `estados`, cada barra se parte en ejecutadas, vencidas y proyectadas.
function porRutina(rs, k, { tope, orden, rot = x => x, base = rs.length, dec = 0, tipoDe, estados, sel, clic }) {
  let xs = [...agrupar(rs.filter(a => a[k] != null && a[k] !== ''), a => a[k])].map(([g, as]) => ({ k: g, as, n: as.length }));
  xs.sort(orden ? (a, b) => enOrden(orden)(a.k, b.k) : (a, b) => b.n - a.n || alfa(a.k, b.k));
  if (tope) xs = xs.slice(0, tope);
  if (!xs.length) return nada();
  return barras(xs.map(o => ({ etiqueta: rot(o.k), valor: o.n, tipo: tipoDe ? tipoDe(o.k) : '', html: `<b>${num(o.n)}</b><small>${porc(o.n, base, dec)}</small>`,
    partes: estados ? [{ valor: de(o.as, 'ejecutada').length, tipo: '' }, { valor: de(o.as, 'vencida').length, tipo: 'acento' }, { valor: de(o.as, 'pendiente').length, tipo: 'suave' }] : null,
    tip: `${rot(o.k)} · ${plural(o.n, 'rutina', 'rutinas')} · ${plural(distintos(o.as), 'equipo', 'equipos')}${estados ? ` · ${EST_ORD.map(s => `${ESTS[s].toLowerCase()} ${de(o.as, s).length}`).join(' · ')}` : ''}`,
    sel: sel === o.k, attr: clic(o.k) })), { max: Math.max(...xs.map(o => o.n)) * 1.05 });
}

// --- Pestañas ----------------------------------------------------------------------
function resumen(c, X) {
  const D = c.D, f = X.f, eqs = X.E(), acts = X.R(), n = eqs.length, v = suma(eqs, e => e.valor);
  const ae = X.R('estado'), ej = de(ae, 'ejecutada').length, ven = de(ae, 'vencida'), ve = ven.length, pen = de(ae, 'pendiente');
  const er = X.E('riesgo'), alto = er.filter(e => e.riesgo === 'Alto'), nivel = r => er.filter(e => e.riesgo === r).length;
  // «Bodega aliado construcción» cuenta en bodega, con su parte a la vista.
  const lugar = pre => { const rs = eqs.filter(e => e.ubic.startsWith(pre)); return { n: rs.length, sub: [...agrupar(rs, e => e.ubic)].map(([u, es]) => `${num(es.length)} ${u.replace(/^(Bodega|Sitio)\s*·?\s*/, '')}`).join(' · ') }; };
  const bod = lugar('Bodega'), sit = lugar('Sitio'), ent = eqs.filter(e => esOps(e.ubic)).length, clases = ['on', 'gris', 'resto'];
  const porMod = D.mods.map((m, i) => { const rs = eqs.filter(e => e.mod === m); return { m, n: rs.length, v: suma(rs, e => e.valor), clase: clases[Math.min(i, 2)] }; });
  const futuros = D.meses.filter(m => m >= D.TM), p30 = pen.filter(a => a.fecha_prog <= D.lim30).length, vieja = ven.map(a => a.fecha_prog).sort()[0];
  return `
    <section class="hero c5" ${abre('control', 'leq')} ${boton}><header><span class="hero-ic">${ico('escudo')}</span><div><span class="eti">Equipos bajo control</span></div>
      <span class="hero-i"><span class="ins" data-tip="${cop(v)} COP">${millones(v)} COP</span><span class="ins">${plural(acts.length, 'rutina', 'rutinas')}</span></span></header>
      <p class="xl">${num(n)}<small class="suf">${n === X.eqBase.length ? 'equipos' : `de ${num(X.eqBase.length)} equipos`}</small></p>
      <div class="trio"><div><span class="eti">En bodega</span><b class="dato">${num(bod.n)}</b><small>${h(bod.sub)}</small></div>
        <div><span class="eti">En sitio</span><b class="dato">${num(sit.n)}</b><small>${h(sit.sub)}</small></div>
        <div><span class="eti">Entregados HC-1</span><b class="dato">${X.ops ? num(ent) : '—'}</b><small>${X.ops ? 'incluidos' : `${num(D.eqOps.length)} excluidos`}</small></div></div>
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Valor bajo preservación', icono: 'moneda', clase: 'dos-c', valor: millones(v), sufijo: 'COP', tip: `${cop(v)} COP en ${plural(n, 'equipo', 'equipos')}`, attr: abre('valor', 'leq'),
        grafico: partida(porMod.map(o => ({ valor: o.v, clase: o.clase, tip: `${o.m}: ${cop(o.v)} COP en ${plural(o.n, 'equipo', 'equipos')}` }))), pie: porMod.map(o => mu(o.clase, `${o.m} ${millones(o.v)}`)).join('') })}
      ${cifra({ titulo: 'Cumplimiento a la fecha', icono: 'visto', valor: ej + ve ? num(100 * ej / (ej + ve), 1) : '—', sufijo: '%', tip: `${num(ej)} ejecutadas de ${num(ej + ve)} con fecha hasta el corte`, attr: abre('vencidas', 'lrut'),
        grafico: partida([{ valor: ej, clase: 'on', tip: `Ejecutadas: ${ej}` }, { valor: ve, clase: 'acento', tip: `Vencidas: ${ve}` }]), pie: `${mu('on', `Ejecutadas ${num(ej)}`)}${mu('acento', `Vencidas ${num(ve)}`)}` })}
      ${cifra({ titulo: 'Rutinas proyectadas', icono: 'calendario', valor: num(pen.length), sufijo: `en ${plural(distintos(pen), 'equipo', 'equipos')}`, sel: f.estado === 'pendiente', attr: filtra(T, 'estado', 'pendiente'), tip: 'Sin ejecutar, con fecha desde el corte',
        grafico: minicols(futuros.map(m => { const k = pen.filter(a => a.mes === m).length; return { valor: k, tipo: 'pend', tip: `${mesLargo(m)}: ${k}` }; })), pie: `<span>Próximos 30 días <b>${num(p30)}</b></span>` })}
      ${cifra({ titulo: 'Rutinas vencidas', icono: 'alerta', valor: num(ve), sufijo: 'sin ejecutar', sel: f.estado === 'vencida', attr: filtra(T, 'estado', 'vencida'), tip: 'Programadas antes del corte y sin ejecutar',
        grafico: partida([{ valor: ve, clase: 'acento', tip: `Vencidas: ${ve}` }, { valor: ej, clase: 'resto', tip: `Ejecutadas: ${ej}` }]), pie: ve ? `<span>Desde <b>${h(fechaCorta(vieja))}</b></span>` : '<span>Ninguna con este filtro</span>' })}
      ${cifra({ titulo: 'Equipos en riesgo alto', icono: 'reloj', valor: num(alto.length), sufijo: `de ${num(er.length)}`, sel: f.riesgo === 'Alto', attr: filtra(T, 'riesgo', 'Alto'), tip: `Más de 180 días sin rutina · ${cop(suma(alto, e => e.valor))} COP`,
        grafico: partida([{ valor: alto.length, clase: 'acento', tip: `Alto: ${alto.length}` }, { valor: nivel('Medio'), clase: 'gris', tip: `Medio: ${nivel('Medio')}` }, { valor: nivel('Bajo'), clase: 'on', tip: `Bajo: ${nivel('Bajo')}` }]),
        pie: `<span><b>${millones(suma(alto, e => e.valor))}</b> COP</span>` })}
    </div>
    ${proyeccion(c, X)}
    ${modulos(c, X)}`;
}

// Proyección mensual: rutinas, equipos o valor por mes y estado. No aplica el filtro de mes.
function proyeccion(c, X) {
  const D = c.D, f = X.f, met = ['equipos', 'valor'].includes(c.e.pm) ? c.e.pm : 'rutinas', meses = horizonte(c), g = porMes(X.R('mes'), meses, D.equipos);
  const val = (o, s) => met === 'valor' ? o.v[s] : met === 'equipos' ? o.e[s] : o.n[s], fmt = met === 'valor' ? millones : num, tot = o => EST_ORD.reduce((t, s) => t + val(o, s), 0);
  const cada = Math.ceil(meses.length / 11), ti = meses.indexOf(D.TM), dim = new Date(Date.UTC(+D.TM.slice(0, 4), +D.TM.slice(5, 7), 0)).getUTCDate();
  const items = meses.map((m, i) => { const o = g.get(m), t = tot(o), on = f.mes === m;
    return { etiqueta: i % cada === 0 ? mesCorto(m) : '', total: t, texto: on || (met !== 'valor' && meses.length <= 24) ? fmt(t) : '', sel: on, attr: filtra(T, 'mes', m),
      partes: [{ valor: val(o, 'pendiente'), tipo: 'pend' }, { valor: val(o, 'vencida'), tipo: 'acento' }, { valor: val(o, 'ejecutada'), tipo: '' }],
      tip: `${mesLargo(m)}${m >= D.TM ? ' · proyección' : ''} · ${plural(o.na, 'rutina', 'rutinas')} en ${plural(o.ne, 'equipo', 'equipos')} · ${cop(o.vt)} COP · ${EST_ORD.map(s => `${ESTS[s].toLowerCase()} ${fmt(val(o, s))}`).join(' · ')}${o.na ? ` · ${porEsp(o.esp)}` : ''}` }; });
  const unicos = s => { const u = new Set(); g.forEach(o => o.eq.forEach((e, k) => { if (e === s) u.add(k); })); return u.size; };
  const nota = met === 'valor' ? 'Suma de los meses. Valor de los equipos distintos con alguna rutina en el mes: cada equipo cuenta una vez por mes y prima vencida, luego proyectada, luego ejecutada'
    : met === 'equipos' ? 'Suma de los meses. Equipos distintos con alguna rutina en el mes: si tiene rutinas en varios estados prima vencida, luego proyectada, luego ejecutada' : 'Rutinas programadas en el mes, por estado';
  return tarjeta({ ancho: 'c8', icono: 'barras', titulo: met === 'valor' ? 'Valor de los equipos con rutina programada por mes' : met === 'equipos' ? 'Equipos con rutina programada por mes' : 'Rutinas programadas por mes',
    extra: `${selector('pm', met, [['rutinas', 'Rutinas'], ['equipos', 'Equipos'], ['valor', 'Valor']])}${selHorizonte(c)}`,
    cuerpo: !meses.length ? nada() : `${apiladas(items, { fmt, clase: met === 'valor' ? 'ancha' : '', marca: ti >= 0 ? { x: (ti + +D.today.slice(8, 10) / dim) / meses.length * 100, tip: `Corte · ${fechaCorta(D.today)}` } : null })}
      <p class="lcl" data-tip="${h(nota)}">${EST_ORD.map(s => `<button aria-pressed="${f.estado === s}" ${filtra(T, 'estado', s)}${met === 'equipos' ? ` data-tip="${h(`${plural(unicos(s), 'equipo distinto', 'equipos distintos')} en los meses a la vista`)}"` : ''}>${mu(MU_E[s], `${ESTS[s]} · ${fmt(meses.reduce((t, m) => t + val(g.get(m), s), 0))}${met === 'valor' ? ' COP' : ''}`)}</button>`).join('')}</p>` });
}

// Cumplimiento por módulo. No aplica el filtro de módulo.
function modulos(c, X) {
  const D = c.D, eqs = X.E('mod'), acts = X.R('mod');
  return tarjeta({ ancho: 'c4', icono: 'resumen', titulo: 'Cumplimiento por módulo', cuerpo: anillos(D.mods.map(m => {
    const rs = eqs.filter(e => e.mod === m), am = acts.filter(a => a.mod === m), ej = de(am, 'ejecutada').length, ve = de(am, 'vencida').length, pe = de(am, 'pendiente').length, v = suma(rs, e => e.valor), alto = rs.filter(e => e.riesgo === 'Alto').length;
    return { valor: ej + ve ? 100 * ej / (ej + ve) : 0, html: `<b class="dato">${ej + ve ? num(100 * ej / (ej + ve), 1) : '—'}</b>`, unidad: ej + ve ? '%' : 'sin fecha', sel: X.f.mod === m, attr: filtra(T, 'mod', m),
      pie: `<span class="eti">Módulo ${h(String(m).replace(/^M/, ''))}</span><small>${plural(rs.length, 'equipo', 'equipos')}</small><small>${millones(v)} COP</small><small class="${alto ? 'mal' : ''}">${num(alto)} en riesgo alto</small>`,
      tip: `Módulo ${String(m).replace(/^M/, '')}: ${plural(rs.length, 'equipo', 'equipos')} · ${cop(v)} COP · ${num(ej)} ejecutadas · ${num(ve)} vencidas · ${num(pe)} proyectadas · ${num(alto)} en riesgo alto` }; }), { max: 100 }) });
}

function programacion(c, X) {
  const D = c.D, f = X.f, TM = D.TM, base = X.R('mes'), meses = horizonte(c), cerrados = meses.filter(m => m < TM);
  const cuenta = (m, k) => base.filter(a => a[k] === m).length, prog = cerrados.map(m => cuenta(m, 'mes')), ejec = cerrados.map(m => cuenta(m, 'mesEj')), media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  // Mes de mayor cumplimiento y mes crítico: solo meses cerrados con tres rutinas o más.
  const razon = cerrados.map((m, i) => ({ m, p: prog[i], e: base.filter(a => a.mes === m && a.estado === 'ejecutada').length })).filter(o => o.p >= 3).map(o => ({ ...o, r: o.e / o.p }));
  const mejor = razon.length ? razon.reduce((a, b) => b.r >= a.r ? b : a) : null, peor = razon.length ? razon.reduce((a, b) => b.r < a.r ? b : a) : null;
  const iguales = o => razon.filter(x => x !== o && x.r === o.r), tambien = o => { const xs = iguales(o); return xs.length ? { pie: `<span>igual en ${xs.length === 1 ? h(mesCorto(xs[0].m)) : `${xs.length} meses más`}</span>`, tip: `Con el mismo cumplimiento: ${[o, ...xs].map(x => x.m).sort().map(mesCorto).join(', ')}` } : { pie: '', tip: '' }; };
  const ven = de(base, 'vencida'), aFecha = base.filter(a => a.fecha_prog && a.fecha_prog <= D.today).length, hechas = base.filter(a => a.fecha_ejec).length;
  // Curva: programado acumulado desde el inicio del registro; ejecutado, hasta el mes del corte.
  const cp = meses.map(m => base.filter(a => a.mes && a.mes <= m).length), ce = meses.map(m => m <= TM ? base.filter(a => a.mesEj && a.mesEj <= m).length : null);
  const ti = meses.indexOf(TM), li = ti >= 0 ? ti : !meses.length || meses[0] > TM ? -1 : meses.length - 1;
  const series = [{ nombre: 'Programado', tipo: 'gris', puntos: cp.map((x, i) => i <= li ? x : null) }, ...(li < meses.length - 1 ? [{ nombre: 'Programado (proyección)', tipo: 'pend', calla: li, puntos: cp.map((x, i) => i >= Math.max(li, 0) ? x : null) }] : []),
    ...(li >= 0 ? [{ nombre: 'Ejecutado', tipo: '', area: true, puntos: ce }, { nombre: 'Brecha', tipo: 'nulo', puntos: ce.map((x, i) => x == null ? null : cp[i] - x) }] : [])];
  // Carga proyectada: del mes del corte al último mes programado, sin depender del horizonte.
  const futuros = D.meses.filter(m => m >= TM), g = porMes(base, futuros, D.equipos), pend = de(base, 'pendiente'), sinEsp = de(X.R('mes', 'esp'), 'pendiente');
  const m1 = mejor ? tambien(mejor) : null, m2 = peor && peor.r < 1 ? tambien(peor) : null;
  return `
    <section class="hero c5" ${abre('brecha', 'lrut')} ${boton}><header><span class="hero-ic">${ico('reloj')}</span><div><span class="eti">Brecha al corte</span></div>
      <span class="hero-i"><span class="ins">${h(fechaCorta(D.today))}</span></span></header>
      <p class="xl">${num(aFecha - hechas)}<small class="suf">${aFecha - hechas === 1 ? 'rutina' : 'rutinas'}</small></p>
      <div class="trio"><div data-tip="Rutinas con fecha programada hasta el corte"><span class="eti">Con fecha hasta el corte</span><b class="dato">${num(aFecha)}</b></div>
        <div data-tip="Rutinas con fecha de ejecución"><span class="eti">Ejecutadas</span><b class="dato">${num(hechas)}</b></div>
        <div><span class="eti">Vencidas sin ejecutar</span><b class="dato">${num(ven.length)}</b></div></div>
    </section>
    <div class="c7 mosaico dos">
      ${cifra({ titulo: 'Promedio mensual programado', icono: 'calendario', valor: num(media(prog), 1), sufijo: 'rutinas al mes', tip: 'Meses cerrados del horizonte: el mes del corte sigue en curso y no se cuenta',
        grafico: minicols(cerrados.map((m, i) => ({ valor: prog[i], tipo: 'gris', tip: `${mesLargo(m)}: ${prog[i]} programadas` }))), pie: `<span>${plural(cerrados.length, 'mes cerrado', 'meses cerrados')}</span>` })}
      ${cifra({ titulo: 'Promedio mensual ejecutado', icono: 'visto', valor: num(media(ejec), 1), sufijo: 'rutinas al mes', tip: 'Rutinas con fecha de ejecución en cada mes cerrado del horizonte',
        grafico: minicols(cerrados.map((m, i) => ({ valor: ejec[i], tip: `${mesLargo(m)}: ${ejec[i]} ejecutadas` }))), pie: `<span>${plural(cerrados.length, 'mes cerrado', 'meses cerrados')}</span>` })}
      ${cifra({ titulo: 'Mes de mayor cumplimiento', icono: 'ahorro', valor: mejor ? h(mesCorto(mejor.m)) : '—', sel: !!mejor && f.mes === mejor.m, attr: mejor ? filtra(T, 'mes', mejor.m) : '', tip: (m1 && m1.tip) || 'Entre los meses cerrados con tres rutinas o más',
        pie: mejor ? `<span><b>${porc(mejor.e, mejor.p)}</b> · ${num(mejor.e)} de ${num(mejor.p)} rutinas</span>${m1.pie}` : '<span>Sin meses cerrados con tres rutinas o más</span>' })}
      ${cifra({ titulo: 'Mes crítico', icono: 'alerta', valor: m2 ? h(mesCorto(peor.m)) : 'Ninguno', sel: !!m2 && f.mes === peor.m, attr: m2 ? filtra(T, 'mes', peor.m) : '', tip: (m2 && m2.tip) || 'El de menor cumplimiento entre los meses cerrados con tres rutinas o más',
        pie: m2 ? `<span><b>${porc(peor.e, peor.p)}</b> · ${num(peor.e)} de ${num(peor.p)} rutinas</span>${m2.pie}` : `<span>${razon.length ? 'Todos los meses cerrados al 100 %' : 'Sin meses cerrados con tres rutinas o más'}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', icono: 'ahorro', titulo: 'Acumulado: programado y ejecutado', extra: `${li >= 0 ? `${mu('gris', `Programado ${num(cp[li])}`)}${mu('on', `Ejecutado ${num(ce[li])}`)}` : ''}${mu('pend', 'Proyección')}${selHorizonte(c)}`,
      cuerpo: meses.length ? curva(series, { etiquetas: meses.map(mesCorto), marca: ti, sel: meses.indexOf(f.mes), attr: i => filtra(T, 'mes', meses[i]) }) : nada() })}
    ${tarjeta({ ancho: 'c5', icono: 'calendario', titulo: 'Carga proyectada', extra: `<span class="eti">${plural(pend.length, 'rutina', 'rutinas')} en ${plural(distintos(pend), 'equipo', 'equipos')}</span>`,
      cuerpo: `${futuros.length ? barras(futuros.map(m => { const o = g.get(m), k = o.n.pendiente; return { etiqueta: mesCorto(m), sub: m === TM ? 'en curso' : '', valor: k, tipo: 'suave', html: `<b>${num(k)}</b><small>${plural(o.e.pendiente, 'equipo', 'equipos')}</small>`,
        tip: `${mesLargo(m)}: ${plural(k, 'rutina proyectada', 'rutinas proyectadas')}${k ? ` · ${porEsp(o.pesp)}` : ''}`, sel: f.mes === m, attr: filtra(T, 'mes', m) }; }), { max: Math.max(1, ...futuros.map(m => g.get(m).n.pendiente)) * 1.05 }) : nada()}
        <p class="pie-b">${Object.keys(ESP).map(k => `<button class="chip" aria-pressed="${f.esp === k}" ${filtra(T, 'esp', k)}>${h(ESP[k])} · ${num(sinEsp.filter(a => a.esp === k).length)}</button>`).join('')}
          <button class="chip" ${abre('proyectadas', 'lrut')}>${ico('lista')}Ver las ${num(pend.length)}</button></p>` })}`;
}

function equipos(c, X) {
  const v = (c.e.wm || 'n') === 'v', que = v ? 'Valor' : 'Equipos', fa = X.E('area'), tot = v ? suma(fa, e => e.valor) : fa.length, tonos = [0, 2, 3, 4], eqs = X.E();
  const areas = [...agrupar(fa, e => e.area)].map(([k, es]) => ({ k, n: es.length, v: suma(es, e => e.valor) })).sort((a, b) => (v ? b.v - a.v : b.n - a.n) || alfa(a.k, b.k));
  const totales = `<span class="eti">${corto(suma(eqs, e => e.valor))} COP · ${num(suma(eqs, e => e.n_ejec))} de ${num(suma(eqs, e => e.n_act))} rutinas ejecutadas · ${num(eqs.filter(e => e.riesgo === 'Alto').length)} en riesgo alto</span>`;
  return `
    <div class="modo"><span class="eti">${ico('grafico')}Medir por</span>${selMedida(c)}</div>
    ${tarjeta({ ancho: 'c4', icono: 'ruta', titulo: `${que} por ubicación`, cuerpo: porEquipo(c, X, 'ubic') })}
    ${tarjeta({ ancho: 'c4', icono: 'resumen', titulo: `${que} por área`, cuerpo: areas.length ? dona(areas.map((o, i) => ({ etiqueta: o.k, valor: v ? o.v : o.n, texto: v ? millones(o.v) : num(o.n), c: tonos[Math.min(i, 3)],
      tip: `${o.k}: ${plural(o.n, 'equipo', 'equipos')} · ${cop(o.v)} COP`, sel: X.f.area === o.k, attr: filtra(T, 'area', o.k) })), { centro: v ? millones(tot).split(' ')[0] : num(tot), sub: v ? `${millones(tot).split(' ').slice(1).join(' ')} COP`.trim() : 'equipos' }) : nada() })}
    ${tarjeta({ ancho: 'c4', icono: 'caja', titulo: `${que} por almacén SAP`, cuerpo: porEquipo(c, X, 'alm') })}
    ${tarjeta({ ancho: 'c6', icono: 'llave', titulo: `${que} por tipo de equipo`, cuerpo: porEquipo(c, X, 'tipo', { rot: nomTipo }) })}
    ${tarjeta({ ancho: 'c6', icono: 'usuario', titulo: `${que} por fabricante`, extra: `<span class="eti">los 10 primeros por ${v ? 'valor' : 'número de equipos'}</span>`, clase: 'largas', cuerpo: porEquipo(c, X, 'fab', { tope: 10 }) })}
    ${tarjetaTabla(c.v, { ...defEq(c, X), cabecera: totales })}`;
}

function rutinas(c, X) {
  const f = X.f, x = X.R(), fr = de(X.R('ret'), 'ejecutada'), fc = X.R('causa');
  const totales = `<span class="eti">${EST_ORD.map(s => `${num(de(x, s).length)} ${ESTS[s].toLowerCase()}`).join(' · ')} · ${plural(distintos(x), 'equipo', 'equipos')}</span>`;
  return `
    ${tarjeta({ ancho: 'c4', icono: 'equipo', titulo: 'Rutinas por especialidad', cuerpo: `${porRutina(X.R('esp'), 'esp', { rot: esp, estados: true, sel: f.esp, clic: k => filtra(T, 'esp', k) })}<p class="pie-l">${leyendaE}</p>` })}
    ${tarjeta({ ancho: 'c4', icono: 'llave', titulo: 'Rutinas por tipo', cuerpo: `${porRutina(X.R('tact'), 'tact', { rot: k => c.D.nomRut[k] || k, estados: true, sel: f.tact, clic: k => filtra(T, 'tact', k) })}<p class="pie-l">${leyendaE}</p>` })}
    ${tarjeta({ ancho: 'c4', icono: 'reloj', titulo: 'Puntualidad de ejecución', extra: `<span class="eti">${plural(fr.length, 'ejecutada', 'ejecutadas')}</span>`,
      cuerpo: `${porRutina(fr, 'ret', { orden: RET, tipoDe: k => k === RET[0] ? '' : k === RET[1] ? 'gris' : 'acento', sel: f.ret, clic: k => filtra(T, 'ret', k) })}<p class="pie-l">${mu('on', 'A tiempo')}${mu('gris', 'Hasta 7 días')}${mu('acento', 'Más de 7 días')}</p>` })}
    ${tarjeta({ ancho: 'c5', icono: 'alerta', titulo: 'Causas de no ejecución o reprogramación', clase: 'largas', cuerpo: porRutina(fc, 'causa', { base: fc.length, dec: 1, tipoDe: () => 'acento', sel: f.causa, clic: k => filtra(T, 'causa', k) }) })}
    ${tarjeta({ ancho: 'c7', icono: 'chat', titulo: 'Comentarios más frecuentes', extra: '<span class="eti">los 8 más repetidos</span>', clase: 'largas', cuerpo: porRutina(x, 'coment', { tope: 8, base: x.length, dec: 1, sel: X.q, clic: k => `data-a="busca" data-q="${h(k)}"` }) })}
    ${tarjetaTabla(c.v, { ...X.dq, cabecera: totales })}`;
}

function riesgo(c, X) {
  const eqs = X.E(), sinr = eqs.filter(e => e.sin_base === 'ingreso'), v = (c.e.wm || 'n') === 'v';
  const top = eqs.filter(e => e.dias_sin != null).sort((a, b) => b.dias_sin - a.dias_sin).slice(0, 12);
  const COLS = [
    { t: 'TAG', html: e => `<b>${h(e.tag)}</b>${marcaE(e)}` }, { t: 'Tipo', html: e => h(nomTipo(e.tipo)) }, { t: 'Mód.', html: e => h(e.mod) }, { t: 'Ubicación', html: e => h(e.ubic) },
    { t: 'Última rutina', html: e => e.ultima_ejec ? h(fechaCorta(e.ultima_ejec)) : `Sin rutina<small class="bl nw">ingreso ${h(fechaCorta(e.fecha_ingreso))}</small>` }, { t: 'Próxima', html: e => h(fechaCorta(e.proxima)) },
    { t: 'Días sin rutina', n: 1, html: e => `<b class="${e.riesgo === 'Alto' ? 'mal' : ''}">${num(e.dias_sin)}</b>` }, { t: 'Riesgo', html: e => insRiesgo(e.riesgo) }];
  return `
    ${tarjeta({ ancho: 'c8', icono: 'alerta', titulo: `${v ? 'Valor' : 'Equipos'} por nivel de riesgo`, extra: selMedida(c),
      cuerpo: `<div data-tip="Días desde la última rutina ejecutada o, si no hay ninguna, desde el ingreso al sistema">${porEquipo(c, X, 'riesgo', { orden: RIESGO, sub: k => RIESGO_D[k] || '', tipoDe: k => k === 'Alto' ? 'acento' : k === 'Bajo' ? '' : 'gris' })}</div>` })}
    ${cifra({ titulo: 'Sin rutina ejecutada', icono: 'no', clase: 'c4', valor: num(sinr.length), sufijo: `de ${plural(eqs.length, 'equipo', 'equipos')}`, attr: abre('sinrutina', 'leq'), tip: 'Sin fecha de ejecución en ninguna rutina del anexo: su riesgo se cuenta desde el ingreso al sistema',
      grafico: partida([{ valor: sinr.length, clase: 'acento', tip: `Sin rutina ejecutada: ${sinr.length}` }, { valor: eqs.length - sinr.length, clase: 'on', tip: `Con alguna rutina ejecutada: ${eqs.length - sinr.length}` }]),
      pie: `${mu('acento', 'Riesgo desde el ingreso')}${mu('on', 'Desde la última rutina')}` })}
    ${tarjeta({ ancho: 'c12', icono: 'reloj', titulo: 'Equipos con más tiempo sin rutina', extra: `<span class="eti">${top.length < eqs.length ? `los ${top.length} primeros de ${num(eqs.length)}` : plural(eqs.length, 'equipo', 'equipos')}</span>${eqs.length > top.length ? `<button class="btn mini" ${pon('tab', 'equipos')}>${ico('lista')}Ver todos</button>` : ''}`,
      cuerpo: top.length ? tablaFija(COLS, top, e => `class="clic" ${abre(e.i, 'eq')}`) : nada() })}`;
}

// Lo que cambió entre cortes: no depende de los filtros.
export const COMP = [['Equipos bajo control', 'n', 'n', 1], ['Módulo 3', 'n_M3', 'n'], ['Módulo 4', 'n_M4', 'n'], ['Módulo 5', 'n_M5', 'n'], ['En bodega ECP', 'bodega', 'n'], ['En sitio (construcción o comisionamiento)', 'sitio', 'n'], ['Entregados a operaciones (HC-1)', 'ops', 'n'],
  ['Valor bajo preservación (COP)', 'valor', 'm', 1], ['Valor del módulo 3', 'valor_M3', 'm'], ['Valor del módulo 4', 'valor_M4', 'm'], ['Valor del módulo 5', 'valor_M5', 'm'],
  ['Rutinas registradas', 'act', 'n', 1], ['Ejecutadas', 'ejec', 'n'], ['Vencidas sin ejecutar', 'venc', 'n', 0, 1], ['Proyectadas', 'pend', 'n'],
  ['Cumplimiento a la fecha del corte', 'cumpl', 'p', 1], ['Equipos en riesgo alto (más de 180 días sin rutina)', 'riesgo_alto', 'n', 1, 1]];
const lista = xs => Array.isArray(xs) ? xs : [];
const nCambios = P => lista(P.nuevos).length + lista(P.retirados).length + lista(P.recodificados).length + (P.ejec_nuevas || 0) + lista(P.reprogramadas).length + (P.act_nuevas || 0);
function cambios(c) {
  const D = c.D, P = D.prev, A = P.tot_ant || {}, B = P.tot_act || {}, nv = lista(P.nuevos), rt = lista(P.retirados), rc = lista(P.recodificados), rp = lista(P.reprogramadas), cu = lista(P.cambios_ubic), cv = lista(P.cambios_valor);
  const tipos = xs => [...new Set(xs.map(e => nomTipo(e.tipo)))].join(', '), neto = suma(cv, x => (x.a || 0) - (x.de || 0));
  const val = (x, t) => x == null ? '—' : t === 'm' ? corto(x) : t === 'p' ? `${num(x, 1)} %` : num(x);
  const fila = ([rot, k, t, pri, inv]) => {
    const a = A[k], b = B[k], dif = (b || 0) - (a || 0), cambia = Math.abs(dif) >= .05, fav = inv ? dif < 0 : dif > 0, abs = Math.abs(dif);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(rot)}</th><td class="n">${val(a, t)}</td><td class="n">${val(b, t)}</td><td class="n">${cambia ? `<span class="ins ${fav ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}"${t === 'm' ? ` data-tip="${cop(abs)} COP"` : ''}>${dif > 0 ? '+' : '−'}${t === 'm' ? millones(abs, 2) : t === 'p' ? `${num(abs, 1)} pp` : num(abs)}${t !== 'p' && a ? ` (${dif > 0 ? '+' : '−'}${num(100 * abs / a, 1)} %)` : ''}</span>` : '—'}</td></tr>`;
  };
  return `
    <div class="c12 mosaico">
      ${cifra({ titulo: 'Equipos nuevos en el anexo', icono: 'mas', valor: num(nv.length), attr: abre('nuevos', 'leq'), pie: nv.length ? `<span><b>${millones(suma(nv, e => e.valor))}</b> COP</span><span>${num(nv.filter(e => String(e.ubic).startsWith('Bodega')).length)} en bodega · ${num(nv.filter(e => String(e.ubic).startsWith('Sitio')).length)} en sitio</span>` : '<span>Ninguno</span>' })}
      ${cifra({ titulo: 'Equipos retirados del anexo', icono: 'no', valor: num(rt.length), attr: abre('retirados', 'cmp'), pie: rt.length ? `<span>${h(tipos(rt))}</span><span><b>${millones(suma(rt, e => e.valor))}</b> COP</span>` : '<span>Ninguno</span>' })}
      ${cifra({ titulo: 'Equipos recodificados', icono: 'copia', valor: num(rc.length), attr: abre('recod', 'cmp'), tip: 'El mismo equipo con otro TAG y, por tanto, otro código único', pie: rc.length ? `<span>${h(tipos(rc))}</span>` : '<span>Ninguno</span>' })}
      ${cifra({ titulo: 'Rutinas ejecutadas desde el corte anterior', icono: 'visto', valor: num(P.ejec_nuevas || 0), attr: abre('ejecnuevas', 'lrut'), pie: Object.entries(P.ejec_nuevas_mes || {}).map(([m, k]) => `<span>${h(mesCorto(m))} <b>${num(k)}</b></span>`).join('') || '<span>Ninguna</span>' })}
      ${cifra({ titulo: 'Rutinas reprogramadas', icono: 'reinicio', valor: num(rp.length), attr: abre('reprog', 'cmp'), pie: rp.length ? `<span><b>${num(rp.filter(r => r.a > r.de).length)}</b> aplazadas · <b>${num(rp.filter(r => r.a < r.de).length)}</b> adelantadas</span><span>${num(rp.filter(r => r.fecha_ejec).length)} ya ejecutadas</span>` : '<span>Ninguna</span>' })}
      ${cifra({ titulo: 'Rutinas nuevas programadas', icono: 'calendario', valor: num(P.act_nuevas || 0), attr: abre('nuevas', 'lrut'), pie: `<span><b>${num(D.actividades.filter(a => a.nueva && a.estado === 'pendiente').length)}</b> proyectadas</span><span>${num(P.act_retiradas || 0)} del anexo anterior ya no aparecen</span>` })}
    </div>
    ${tarjeta({ ancho: 'c12', icono: 'tabla', titulo: 'Totales de un corte al otro', extra: '<span class="eti">de todo el anexo: no cambian con los filtros</span>',
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(P.corte_ant)}</th><th class="n">${h(P.corte_act)}</th><th class="n">Variación</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
        <p class="nota">${cu.length ? `Cambios de ubicación: ${cu.map(x => `<button class="enl" ${abre(x.codigo, 'cod')}>${h(x.tag)}</button> (${h(nomTipo(x.tipo))}): ${h(x.de)} → ${h(x.a)}`).join(' · ')}. ` : ''}${cv.length ? `Valor actualizado en ${plural(cv.length, 'equipo', 'equipos')} (${corto(neto)} COP netos): <button class="enl" ${abre('valor', 'cmp')}>ver la lista</button>. ` : ''}${P.act_retiradas ? `${plural(P.act_retiradas, 'rutina', 'rutinas')} del anexo anterior sin equivalente en el actual, ya descontadas las recodificaciones y reprogramaciones: <button class="enl" ${abre('retiradas', 'cmp')}>ver la lista</button>. ` : ''}Corte anterior: <b>${h(P.archivo_ant)}</b> (referencia ${h(fechaCorta(P.ref_ant))}) · corte actual: <b>${h(P.archivo_act)}</b> (referencia ${h(fechaCorta(P.ref_act))}).</p>` })}`;
}

export function vista(c) {
  const D = c.D, X = contexto(c), tab = ['programacion', 'equipos', 'rutinas', 'riesgo', 'cambios'].includes(c.e.tab) ? c.e.tab : 'resumen', n = nCambios(D.prev);
  // Entregados a operaciones (HC-1): fuera de todo el tablero hasta que se incluyen. «Quitar filtros» no lo toca.
  const entregados = `<button class="chip" aria-pressed="${X.ops}" ${X.ops ? 'data-a="ops"' : pon('ops', '1')} data-tip="${h(`${plural(D.eqOps.length, 'equipo entregado', 'equipos entregados')} a operaciones (HC-1) · ${cop(suma(D.eqOps, e => e.valor))} COP · ${X.ops ? 'incluidos' : 'excluidos'}`)}">${X.ops ? ico('ok') : ''}Incluir entregados (HC-1) · ${num(D.eqOps.length)}</button>`;
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['programacion', 'Programación'], ['equipos', 'Equipos', num(X.E().length)], ['rutinas', 'Rutinas', num(X.R().length)], ['riesgo', 'Riesgo'], ['cambios', 'Cambios del corte', n]])}
  ${tab === 'cambios' ? '' : barraFiltros(c.v, { ...X.d, extra: entregados })}
  <div class="bento">${tab === 'cambios' ? cambios(c) : tab === 'programacion' ? programacion(c, X) : tab === 'equipos' ? equipos(c, X) : tab === 'rutinas' ? rutinas(c, X) : tab === 'riesgo' ? riesgo(c, X) : resumen(c, X)}</div>`;
}

// --- Ventanas ----------------------------------------------------------------------
const dato = x => x == null || x === '' || x === SIN ? '' : h(x);
const fecha = x => x ? h(fechaCorta(x)) : '';
const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };

function fichaEquipo(e) {
  const acts = [...e.acts].sort((a, b) => String(b.fecha_prog || '').localeCompare(String(a.fecha_prog || '')));
  const COLS = [COLS_R[0], COLS_R[1], COLS_R[2], COLS_R[5], COLS_R[6],
    { t: 'Causa o comentario', html: a => { const t = a.causa || a.coment || ''; return t ? `<span data-tip="${h(a.coment || a.causa)}">${h(t.slice(0, 44))}${t.length > 44 ? '…' : ''}</span>` : '—'; } }, { t: 'Reporte', html: a => reporte(a, 26) }];
  return ventana({ titulo: `${e.tag}${e.subtag ? ` · ${e.subtag}` : ''} · ${nomTipo(e.tipo)}`, sub: [e.desc, e.ubic, e.fabricante].filter(Boolean).join(' · '),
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
  busca: (d, c) => c.tabla(T, e => ({ q: e.q === d.q ? '' : d.q })),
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
