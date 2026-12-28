// Panorama 3 meses: qué le falta a cada clúster antes de que entre el taladro, las asistencias cercanas y los equipos por llegar.
// Lee DATA de la página publicada del tablero; el estado de cada clúster y las cifras ya vienen calculados. Inventario: inventario/04_panorama.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles, series } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, datos, ficha as ventana, fechaCorta, diasEntre, masDias, plural, suma, abre } from '../comun.js';

export const estilos = true;
const T = 'pan', TA = 'pan-at', TL = 'pan-lleg';
export const NIVEL = ['Listo', 'Con pendientes', 'En riesgo'];
export const REGLA = [
  'Sin pendientes',
  'Equipo en bodega por entregar, ODB sin llegar con más margen, ETA vencida en tracking, asistencia sin ODS, certificados o pendientes (punch) abiertos, HC1 próximo a vencer sin entregar, AC1 pendiente, garantía abierta o no conformidad abierta',
  'Equipo pendiente de comprar, sin estado o con ODB sin llegar cuando el taladro ya está o entra en 30 días o menos; asistencia en 30 días o menos sin ODS; AC1 vencido, o garantía abierta de nivel alto',
];
// Los nueve detalles de un clúster: clave, nombre corto (columna), título y nombre del botón.
export const SEC = [
  ['req', 'Equipos', 'Equipos que requiere · ruta de construcción', 'Equipos (ruta)'],
  ['at', 'Asistencias', 'Asistencias técnicas · control de asistencias', 'Asistencias técnicas'],
  ['trk', 'Tracking', 'Tracking de materiales y equipos', 'Tracking'],
  ['inv', 'Inventario', 'Inventario en bodega', 'Inventario'],
  ['cert', 'Certificados', 'Certificados y pendientes abiertos', 'Certificados pendientes'],
  ['hc1', 'HC1', 'HC1 · entrega a operaciones y dossier', 'HC1'],
  ['ac1', 'AC1', 'AC1 · certificados de completamiento mecánico', 'AC1'],
  ['gar', 'Garantías', 'Garantías · seguimiento de garantías', 'Garantías'],
  ['ncr', 'NCR / QA', 'No conformidades, aspectos de calidad y solicitudes técnicas', 'No conformidades / QA'],
];
export const PLAZO = ['Próximos 30 días', '31 a 60 días', '61 a 90 días'], LLEGA = ['ETA vencida', 'Llega en 30 días o menos', 'Llega en 31 a 90 días', 'Sin fecha de llegada'];

const diaMes = iso => `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}`;
const fechaHora = t => t ? `${fechaCorta(t)}${String(t).length > 10 ? ` · ${String(t).slice(11, 16)}` : ''}` : '';
const siFecha = t => /^\d{4}-\d\d-\d\d$/.test(String(t || '')) ? fechaCorta(t) : String(t || '');
const frase = t => { const s = String(t || ''); return s && s === s.toUpperCase() ? (s[0] + s.slice(1).toLowerCase()).replace(/\b(sap|odb|ods|hc1|ac1|qa)\b/g, x => x.toUpperCase()) : s; };
const tal = t => h(t).replace(/(\d) HP\b/g, '$1&nbsp;HP');   // «1500 HP» no se parte entre renglones
const enDias = d => d === 0 ? 'hoy' : d < 0 ? `hace ${plural(-d, 'día', 'días')}` : `en ${plural(d, 'día', 'días')}`;
const pesos = n => n == null ? '—' : `$ ${num(Math.round(n))}`;
const v = x => x == null || x === '' ? '—' : h(x);
const junta = (...xs) => xs.map(x => String(x ?? '').trim()).filter(Boolean).join(' · ');
const bl = (t, clase = '') => t ? `<small class="bl${clase ? ' ' + clase : ''}">${t}</small>` : '';
export const abierto = e => String(e || '').toUpperCase().startsWith('ABIERT');
export const cumple = x => /^(s[ií]|n\.?\s?a\.?)$/i.test(String(x ?? '').trim());   // un punto del checklist cumplido o que no aplica

// Lo que cuenta cada detalle de un clúster y si pide atención: 'r' en riesgo · 'y' con pendientes · 'g' listo.
function contadores(k) {
  const de = (p, t) => t ? `${p}/${t}` : '0', sinEnt = k.req.filter(r => r.est !== 'entregado').length;
  const atP = k.d_at.filter(a => !/^[67]\./.test(a.etapa)), hcP = k.d_hc1.filter(x => x.ent !== 'ENTREGADO' || x.dos !== 'ENTREGADO'), acP = k.d_ac1.filter(x => x.est !== 'CERRADO');
  const cert = suma(k.d_hc1, x => x.cert), pend = suma(k.d_hc1, x => x.pend), gaA = k.d_gar.filter(x => x.est === 'ABIERTA').length, ncA = k.d_ncr.filter(x => abierto(x.est)).length, inv = (k.inv_mat || 0) + k.inv_eq.length;
  return {
    req: { txt: de(sinEnt, k.req.length), n: sinEnt, col: sinEnt ? 'y' : 'g', tip: `${sinEnt} de ${plural(k.req.length, 'equipo', 'equipos')} sin entregar` },
    at: { txt: de(atP.length, k.d_at.length), n: atP.length, col: atP.some(a => /^[01]\./.test(a.etapa)) ? 'r' : atP.length ? 'y' : 'g', tip: `${atP.length} de ${plural(k.d_at.length, 'asistencia', 'asistencias')} sin cerrar` },
    trk: { txt: num(k.trk_n), n: k.trk_n, col: k.trk_maj.some(x => x.ll === 'ETA vencida') ? 'r' : k.trk_n ? 'y' : 'g', tip: `${plural(k.trk_n, 'ítem', 'ítems')} sin recibir · ${num(k.trk_sin)} sin orden de compra (en planeación)` },
    inv: { txt: num(inv), n: inv, col: inv ? 'y' : '', tip: `${plural(k.inv_eq.length, 'equipo', 'equipos')} y ${plural(k.inv_mat || 0, 'material', 'materiales')} en bodega · ${pesos(k.inv_val)}` },
    cert: { txt: num(cert + pend), n: cert + pend, col: cert + pend ? 'r' : 'g', tip: `${plural(cert, 'certificado pendiente', 'certificados pendientes')} y ${plural(pend, 'pendiente (punch) abierto', 'pendientes (punch) abiertos')}` },
    hc1: { txt: de(hcP.length, k.d_hc1.length), n: hcP.length, col: hcP.length ? 'y' : 'g', tip: `${hcP.length} de ${plural(k.d_hc1.length, 'sistema', 'sistemas')} con entrega o dossier pendiente` },
    ac1: { txt: de(acP.length, k.d_ac1.length), n: acP.length, col: acP.some(x => x.venc === 'VENCIDO') ? 'r' : acP.length ? 'y' : 'g', tip: `${acP.length} de ${plural(k.d_ac1.length, 'subsistema', 'subsistemas')} sin cerrar` },
    gar: { txt: de(gaA, k.d_gar.length), n: gaA, col: gaA ? 'r' : 'g', tip: `${gaA} de ${plural(k.d_gar.length, 'garantía', 'garantías')} abiertas` },
    ncr: { txt: de(ncA, k.d_ncr.length), n: ncA, col: ncA ? 'r' : 'g', tip: `${ncA} de ${plural(k.d_ncr.length, 'registro', 'registros')} abiertos` },
  };
}

export async function cargar({ texto: leer, constante, tablero }) {
  const D = constante(await leer(tablero.href), 'DATA'), hoy = D.meta.hoy, porLoc = new Map();
  D.clusters.forEach((k, i) => {
    k.i = i; k.tit = k.loc || k.nombre;
    [k.nombre, k.loc].filter(Boolean).forEach(n => porLoc.set(n, i));
    for (const campo of ['req', 'd_at', 'trk_maj', 'trk_men', 'inv_eq', 'inv_it', 'd_hc1', 'd_ac1', 'd_gar', 'd_ncr', 'motivos', 'ats']) k[campo] = k[campo] || [];
    k.ats = [...k.ats].sort((a, b) => a.d - b.d);   // asistencias próximas de la locación, de la más cercana a la más lejana
    k.motivos = k.motivos.map(m => String(m).replace(/\b\d{4}-\d\d-\d\d\b/g, fechaCorta).replace(/\bodb\b/g, 'ODB'));
    k.cta = contadores(k);
  });
  const ci = loc => porLoc.has(loc) ? porLoc.get(loc) : -1;
  D.ats.forEach(a => { a.g = a.d <= 30 ? 0 : a.d <= 60 ? 1 : 2; a.ci = ci(a.loc); });
  D.llegadas.forEach(l => { l.g = l.eta == null ? 3 : l.d < 0 ? 0 : l.d <= 30 ? 1 : 2; });
  D.faltan.forEach(x => { x.ci = ci(x.loc); x.d = x.ini ? diasEntre(hoy, x.ini) : null; });
  D.bodega.forEach(x => { x.ci = ci(x.loc); });
  D.semanas = [];
  for (let s = hoy; diasEntre(s, D.meta.fin) >= 3; s = masDias(s, 7)) D.semanas.push(s);
  return D;
}

export const cabecera = c => `<span class="eti">${ico('reloj')}Corte ${h(fechaCorta(c.D.meta.hoy))} · ventana hasta ${h(fechaCorta(c.D.meta.fin))}</span><button class="btn" ${abre('fuentes', 'info')}>${ico('info')}Fuentes y reglas</button>`;

// --- Insignias ----------------------------------------------------------------------
// 'ok' listo · 'mal' pide atención · 'pend' pendiente · 'sin' sin dato · '' neutro
const ins = (clase, texto) => clase === 'ok' ? `<span class="ins e-ELEGIBLE">${ico('ok')}${h(texto)}</span>` : clase === 'mal' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}${h(texto)}</span>`
  : clase === 'pend' ? `<span class="ins"><i class="m-pend"></i>${h(texto)}</span>` : clase === 'sin' ? `<span class="ins e-DUPLICADA">${h(texto)}</span>` : `<span class="ins">${h(texto)}</span>`;
const insNivel = n => ins(['ok', 'pend', 'mal'][n] || '', NIVEL[n] || 'Sin estado');
// Estados que llegan como texto de los controles (ENTREGADO, NO ARRANCADO, A TIEMPO…).
function est(t) {
  if (t == null || t === '') return '';
  const s = String(t).toUpperCase();
  return ins((/CERRAD|ENTREGADO|APROBADO|ARRANCADO|AVALADO/.test(s) || s === 'SÍ' || s === 'SI') && !s.includes('NO ') ? 'ok' : /ABIERT|PENDIENTE|DEVUELTO|VENCID|NO ENTREGADO|NO ARRANCADO/.test(s) || s === 'NO' ? 'mal' : /OBSERV|TIEMPO|PROXIMO|ENVIADO/.test(s) ? 'pend' : '', frase(t));
}
const REQ = { entregado: ['ok', 'Entregado'], bodega: ['pend', 'En bodega'], odb: ['pend', 'Con ODB sin llegar'], comprar: ['mal', 'Pendiente comprar'] };
const insReq = e => ins(...(REQ[e] || ['sin', 'Sin estado']));
const FALTA = { 'Pendiente comprar': 'mal', 'Con ODB sin llegar': 'pend' };
const insEtapa = e => ins(/^[67]\./.test(e) ? 'ok' : /^[01]\./.test(e) ? 'mal' : 'pend', e);
const muestra = col => col === 'r' ? '<i class="m-acento"></i>' : col === 'y' ? '<i class="m-pend"></i>' : '';
// Va a otra pestaña y, si se pide, deja puesto un filtro de su tabla.
const va = (tab, t = '', k = '', val = '') => `data-a="va" data-tab="${tab}"${t ? ` data-t="${t}" data-k="${k}" data-val="${h(val)}"` : ''}`;

// --- Tablas y filtros -----------------------------------------------------------------
const ENTRA = [['sitio', 'Ya en sitio'], ['30', 'En 30 días o menos'], ['60', 'En 31 a 60 días'], ['90', 'En más de 60 días']];
const entraDe = k => k.dentro ? 'sitio' : k.dias <= 30 ? '30' : k.dias <= 60 ? '60' : '90';
// Lo que se cuenta en cada frente, dicho como pendiente.
const FRENTE = { req: 'Equipos sin entregar', at: 'Asistencias sin cerrar', trk: 'Materiales por recibir', inv: 'Material en bodega', cert: 'Certificados y punch', hc1: 'HC1 sin entregar', ac1: 'AC1 sin cerrar', gar: 'Garantías abiertas', ncr: 'No conformidades' };
function defCl(c) {
  const D = c.D;
  const d = {
    id: T, cosa: 'clústeres', titulo: 'Clústeres', icono: 'lista', filas: D.clusters, por: 10, sinBarra: true, orden: ['nivel', -1],
    cabecera: `<button class="btn mini" ${abre('todos', 'req')}>${ico('tabla')}Ver un detalle en todos</button>`,
    cols: [
      { k: 'loc', t: 'Clúster', val: k => k.tit, html: k => `<button class="enl-f" ${abre(k.i)}>${h(k.tit)}</button>${bl(tal(k.taladro))}` },
      { k: 'ini', t: 'Entrada del taladro', val: k => k.ini, html: k => `<b>${h(fechaCorta(k.ini))}</b>${bl(k.dentro ? `en sitio, sale el ${h(diaMes(k.fin))}` : enDias(k.dias))}` },
      { k: 'nivel', t: 'Estado', val: k => k.nivel, html: k => insNivel(k.nivel) },
      { k: 'motivos', t: 'Pendientes', clase: 'ancha', val: k => k.motivos.length, html: k => k.motivos.length ? `${k.motivos.slice(0, 2).map(m => `<span class="pan-m">${h(m)}</span>`).join('')}${k.motivos.length > 2 ? bl(`y ${plural(k.motivos.length - 2, 'motivo', 'motivos')} más`) : ''}` : 'Nada pendiente' },
    ],
    filtros: [
      { k: 'nivel', t: 'Estado', ops: [], test: (k, x) => String(k.nivel) === x },
      { k: 'taladro', t: 'Taladro', ops: opciones(D.clusters, k => k.taladro), test: (k, x) => k.taladro === x },
      { k: 'entra', t: 'Entrada', ops: ENTRA.filter(([v]) => D.clusters.some(k => entraDe(k) === v)), test: (k, x) => entraDe(k) === x },
      { k: 'frente', t: 'Pendiente', ops: Object.entries(FRENTE), test: (k, x) => !!k.cta[x] && k.cta[x].n > 0 },
    ],
    busca: k => `${k.tit} ${k.nombre} ${k.taladro} ${k.nota} ${k.motivos.join(' ')}`,
    fila: k => `class="clic" ${abre(k.i)}`,
  };
  const sinNivel = filtrar(c.v, d, ['nivel']);
  d.filtros[0].ops = [2, 1, 0].map(n => [String(n), `${NIVEL[n]} · ${sinNivel.filter(k => k.nivel === n).length}`]);
  return d;
}
const conOds = o => String(o || '').toUpperCase() === 'POR DEFINIR' || !o ? 'por definir' : o;
function defAt(c) {
  const D = c.D, igual = k => (a, x) => a[k] === x;
  return {
    id: TA, cosa: 'asistencias', titulo: 'Asistencias por fecha', icono: 'lista', filas: D.ats, por: 10, sinBarra: true, orden: ['f', 1],
    cabecera: `<span class="eti" data-tip="Control de asistencias del ${h(fechaHora(D.meta.fuentes.asistencias))}">Próximos 90 días</span>`,
    cols: [
      { k: 'f', t: 'Fecha', val: a => a.f, html: a => `<b>${h(fechaCorta(a.f))}</b>${bl(enDias(a.d))}` },
      { k: 'ven', t: 'Asistencia', clase: 'ancha', val: a => a.ven, html: a => `<b>${h(a.ven)}</b>${bl(`${h(a.id)} · ${h(a.eq)}`)}` },
      { k: 'ubic', t: 'Clúster', val: a => a.ubic, html: a => h(a.ubic) },
      { k: 'ods', t: 'ODS', val: a => conOds(a.ods), html: a => a.sin_ods ? ins('mal', 'Sin ODS') : h(conOds(a.ods)) },
      { k: 'etapa', t: 'Estado', val: a => a.etapa, html: a => `${h(sinNum(a.etapa))}${a.riesgo ? bl('30 días o menos y sin ODS', 'mal') : ''}` },
    ],
    filtros: [
      { k: 'plazo', t: 'Plazo', ops: PLAZO.map((t, i) => [String(i), t]), test: (a, x) => String(a.g) === x },
      { k: 'ven', t: 'Vendor', ops: opciones(D.ats, a => a.ven), test: igual('ven') },
      { k: 'ubic', t: 'Clúster', ops: opciones(D.ats, a => a.ubic), test: igual('ubic') },
      { k: 'etapa', t: 'Estado', ops: opciones(D.ats, a => a.etapa).map(o => { const v = Array.isArray(o) ? o[0] : o; return [v, sinNum(v)]; }), test: igual('etapa') },
    ],
    chips: [{ k: 'sinods', t: 'Sin ODS', test: a => a.sin_ods }, { k: 'riesgo', t: 'En riesgo', test: a => a.riesgo }],
    busca: a => `${a.id} ${a.ven} ${a.eq} ${a.ubic} ${a.ods} ${a.etapa}`,
    fila: a => a.ci >= 0 ? `class="clic" ${abre(a.ci, 'at')}` : '',
  };
}
const sinNum = e => String(e || '').replace(/^\d\.\s*/, '');
function defLleg(c) {
  const D = c.D, igual = k => (l, x) => l[k] === x;
  return {
    id: TL, cosa: 'equipos', titulo: 'Equipos por fecha de llegada', icono: 'lista', filas: D.llegadas, por: 10, sinBarra: true, orden: ['eta', 1],
    cabecera: `<span class="eti">Tracking del ${h(fechaCorta(D.meta.fuentes.tracking))}</span>`,
    cols: [
      { k: 'eta', t: 'Llegada', val: l => l.eta, html: l => l.eta ? `<b class="${l.g ? '' : 'mal'}">${h(fechaCorta(l.eta))}</b>${bl(l.g ? enDias(l.d) : enDias(l.d), l.g ? '' : 'mal')}` : LLEGA[3] },
      { k: 'tipo', t: 'Equipo', clase: 'ancha', val: l => l.tipo, html: l => `<b>${h(l.tipo)}</b>${bl(`ODB ${h(l.odb)}`)}` },
      { k: 'prov', t: 'Proveedor', clase: 'ancha', val: l => l.prov, html: l => h(l.prov) },
      { k: 'sp', t: 'Para', val: l => l.sp, html: l => `${h(l.sp)}${bl(h(l.mod))}` },
      { k: 'est', t: 'Orden de compra', val: l => l.est, html: l => ins(vencOdb(l) ? 'mal' : '', frase(l.est) || 'Sin estado') },
    ],
    filtros: [
      { k: 'g', t: 'Llegada', ops: LLEGA.map((t, i) => [String(i), t]).filter(([i]) => D.llegadas.some(l => String(l.g) === i)), nombre: i => LLEGA[+i], test: (l, x) => String(l.g) === x },
      { k: 'prov', t: 'Proveedor', ops: opciones(D.llegadas, l => l.prov), test: igual('prov') },
      { k: 'sp', t: 'Para', ops: opciones(D.llegadas, l => l.sp), test: igual('sp') },
      { k: 'est', t: 'Orden', ops: [...new Set(D.llegadas.map(l => l.est))].map(e => [e, frase(e) || 'Sin estado']), test: igual('est') },
      { k: 'mes', t: 'Mes', oculto: true, ops: mesesLl(D).map(m => [m, `${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}`]), test: (l, x) => String(l.eta || '').slice(0, 7) === x },
    ],
    busca: l => `${l.tipo} ${l.prov} ${l.odb} ${l.mod} ${l.sp} ${l.est}`,
  };
}
const mesesLl = D => { const f = D.llegadas.map(l => l.eta).filter(Boolean).sort(), r = []; for (let m = (f[0] || '').slice(0, 7); f.length && m <= f.at(-1).slice(0, 7); m = masDias(`${m}-28`, 5).slice(0, 7)) r.push(m); return r; };
const vencOdb = l => /VENCID/i.test(l.est || '');

// --- Piezas de las tres pestañas ------------------------------------------------------
const ley = (...x) => `<span class="pan-le">${x.join('')}</span>`;
const alClic = (t, f, k, x) => ({ sel: String(f[k] ?? '') === String(x), attr: filtra(t, k, x) });
const TONO = ['gris', '', 'acento'];   // nivel del clúster en la línea de tiempo: gris listo · negro con pendientes · naranja en riesgo
const hito = (f, tip, attr, mal) => ({ f, tip, attr: `class="${mal ? 'pan-no' : ''}" ${attr}` });
// Cuenta de filas por una clave, de mayor a menor: [clave, filas]
const porClave = (xs, k) => { const m = new Map(); xs.forEach(x => (m.get(x[k]) || m.set(x[k], []).get(x[k])).push(x)); return [...m].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0]))); };

// --- Clústeres --------------------------------------------------------------------
function clusters(c, d, f, F) {
  const D = c.D, x = F(), base = F('nivel'), n = v => base.filter(k => k.nivel === v).length, vis = new Set(x.map(k => k.i)), todos = x.length === D.clusters.length, hoy = D.meta.hoy;
  const de = new Map(D.clusters.flatMap(k => [[k.nombre, k], [k.loc, k]])), prox = x.filter(k => !k.dentro).sort((a, b) => a.ini.localeCompare(b.ini))[0];
  const ats = D.ats.filter(a => todos || vis.has(a.ci)), faltan = D.faltan.filter(o => todos || vis.has(o.ci)), sinOds = ats.filter(a => a.sin_ods).length;
  const orden = [...x].sort((a, b) => a.ini.localeCompare(b.ini)), bf = F('frente'), frentes = SEC.map(([key]) => { const ks = bf.filter(k => k.cta[key].n > 0), r = ks.filter(k => k.cta[key].col === 'r').length; return { key, n: ks.length, r }; }).sort((a, b) => b.n - a.n || b.r - a.r);
  const nReq = (k, e) => k.req.filter(r => r.est === e).length, reqs = x.flatMap(k => k.req), nE = reqs.filter(r => r.est === 'entregado').length, nB = reqs.filter(r => r.est === 'bodega').length;
  const cert = x.map(k => ({ k, a: suma(k.d_hc1, o => o.cert), b: suma(k.d_hc1, o => o.pend) })).filter(o => o.a + o.b).sort((p, q) => q.a + q.b - p.a - p.b), hc = x.map(k => ({ k, a: k.cta.hc1.n, b: k.cta.ac1.n })).filter(o => o.a + o.b).sort((p, q) => q.a + q.b - p.a - p.b);
  const taladros = D.taladros.map(t => ({ t: t.t, bars: t.bars.filter(b => { const k = de.get(b.n); return !k || vis.has(k.i); }) })).filter(t => t.bars.length), llegan = todos ? D.hitos : [];
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Clústeres en riesgo', icono: 'alerta', valor: num(n(2)), sufijo: `de ${num(base.length)}`, ...alClic(T, f, 'nivel', '2'), tip: REGLA[2], pie: `<span>${num(n(1))} con pendientes · ${plural(n(0), 'listo', 'listos')}</span>` })}
      ${prox ? cifra({ titulo: 'Próxima entrada', icono: 'calendario', valor: num(prox.dias), sufijo: prox.dias === 1 ? 'día' : 'días', attr: abre(prox.i), pie: `<span>${h(prox.tit)} · ${h(fechaCorta(prox.ini))}</span>` }) : cifra({ titulo: 'Próxima entrada', icono: 'calendario', valor: '—', pie: '<span>Ninguna por entrar</span>' })}
      ${cifra({ titulo: 'Equipos sin llegar', icono: 'caja', valor: num(faltan.length), sufijo: `de ${num(reqs.length)}`, attr: abre('faltan', 'lista'), tip: 'Equipos de la ruta con ODB sin llegar, por comprar o sin estado', pie: `<span>${num(nE)} entregados · ${num(nB)} en bodega</span>` })}
      ${cifra({ titulo: 'Asistencias sin ODS', icono: 'doc', valor: num(sinOds), sufijo: `de ${num(ats.length)}`, attr: va('ats', TA, 'sinods', '1'), pie: '<span>En los próximos 90 días</span>' })}
    </div>
    ${tarjeta({ titulo: `Próximas ${D.semanas.length} semanas`, icono: 'calendario', extra: ley(mu('acento', 'En riesgo'), mu('on', 'Con pendientes'), mu('gris', 'Listo'), '<span class="mu"><i class="rombo"></i>Llegada o asistencia</span>', '<span class="mu"><i class="rombo acento"></i>Asistencia sin ODS</span>'),
      cuerpo: carriles([...taladros.map(t => ({ etiqueta: t.t.replace(/\s*-\s*\d+\s*HP/i, ''), barras: t.bars.map(b => { const k = de.get(b.n); return { ini: b.ini, fin: b.fin, texto: b.n, corto: String(b.n).replace(/^[A-Z]+-0*/, ''), tipo: TONO[b.nivel] || '', tip: `${b.n} · ${fechaCorta(b.ini)} → ${fechaCorta(b.fin)} · ${(NIVEL[b.nivel] || '').toLowerCase()}`, attr: k ? abre(k.i) : '' }; }) })),
        ...(llegan.length ? [{ etiqueta: 'Llegada de equipos', barras: [], hitos: llegan.map(o => hito(o.f, `${fechaCorta(o.f)} · ${o.k === 'parada' ? 'Parada · ' : ''}${o.t}`, va('equipos'))) }] : []),
        ...(ats.length ? [{ etiqueta: 'Asistencias', barras: [], hitos: ats.map(a => hito(a.f, `${fechaCorta(a.f)} · ${a.id} · ${a.ven} · ${a.ubic} · ${sinNum(a.etapa)}`, va('ats'), a.sin_ods)) }] : [])], { desde: masDias(hoy, -5), hasta: D.meta.fin, hoy }) })}
    ${tarjeta({ ancho: 'c6 pan-alta', titulo: 'Clústeres con pendientes por tema', icono: 'filtro', extra: ley(mu('acento', 'Pide atención'), mu('on', 'Pendiente')),
      cuerpo: barras(frentes.map(o => ({ etiqueta: FRENTE[o.key], valor: o.n, partes: [{ valor: o.r, tipo: 'acento' }, { valor: o.n - o.r }], html: `<b>${num(o.n)}</b><small>de ${num(bf.length)}</small>`, ...alClic(T, f, 'frente', o.key), tip: `${FRENTE[o.key]}: ${plural(o.n, 'clúster', 'clústeres')} de ${num(bf.length)}${o.r ? ` · ${num(o.r)} ${o.r === 1 ? 'pide' : 'piden'} atención` : ''}` })), { max: Math.max(1, bf.length) }) })}
    ${tarjeta({ ancho: 'c6 pan-alta', titulo: 'Equipos de la ruta', icono: 'caja', extra: `${ley(mu('gris', 'Entregado'), mu('on', 'En bodega'), mu('acento', 'Sin llegar'))}<button class="btn mini" ${abre('bodega', 'lista')} data-tip="Equipos en bodega por entregar, de la ruta y de inventarios">Bodega</button>`,
      cuerpo: orden.length ? barras(orden.map(k => { const e = nReq(k, 'entregado'), b = nReq(k, 'bodega'), t = k.req.length; return { etiqueta: k.tit, sub: k.dentro ? 'en sitio' : diaMes(k.ini), valor: t, partes: [{ valor: e, tipo: 'gris' }, { valor: b }, { valor: t - e - b, tipo: 'acento' }], html: `<b>${num(t - e)}</b><small>de ${num(t)}</small>`, attr: abre(k.i, 'req'), tip: `${k.tit}: ${k.cta.req.tip} · ${num(b)} en bodega · ${num(t - e - b)} sin llegar, por comprar o sin estado` }; })) : nada('Sin clústeres con este filtro') })}
    ${tarjeta({ ancho: 'c6 pan-alta', titulo: 'Certificados y punch abiertos', icono: 'doc', extra: ley(mu('on', 'Certificados'), mu('gris', 'Punch')),
      cuerpo: cert.length ? barras(cert.map(o => ({ etiqueta: o.k.tit, valor: o.a + o.b, partes: [{ valor: o.a }, { valor: o.b, tipo: 'gris' }], texto: num(o.a + o.b), attr: abre(o.k.i, 'cert'), tip: `${o.k.tit}: ${o.k.cta.cert.tip}` }))) : nada('Sin certificados ni punch abiertos') })}
    ${tarjeta({ ancho: 'c6 pan-alta', titulo: 'HC1 y AC1 sin cerrar', icono: 'visto', extra: ley(mu('on', 'HC1'), mu('gris', 'AC1')),
      cuerpo: hc.length ? barras(hc.map(o => ({ etiqueta: o.k.tit, valor: o.a + o.b, partes: [{ valor: o.a }, { valor: o.b, tipo: 'gris' }], texto: num(o.a + o.b), attr: abre(o.k.i, o.a ? 'hc1' : 'ac1'), tip: `${o.k.tit}: ${o.k.cta.hc1.tip} · ${o.k.cta.ac1.tip}` }))) : nada('Todo cerrado') })}
    ${tarjetaTabla(c.v, d)}`;
}

// --- Asistencias cercanas -------------------------------------------------------------
const deOds = xs => { const s = xs.filter(a => a.sin_ods).length; return { valor: xs.length, partes: [{ valor: s, tipo: 'acento' }, { valor: xs.length - s }], texto: num(xs.length), dice: `${plural(xs.length, 'asistencia', 'asistencias')} · ${num(s)} sin ODS` }; };
function asistencias(c, d, f, F) {
  const D = c.D, x = F(), porPlazo = F('plazo'), sinOds = F('sinods'), ri = F('riesgo'), n = sinOds.filter(a => a.sin_ods).length, g = v => porPlazo.filter(a => a.g === v).length, prox = [...x].sort((a, b) => a.f.localeCompare(b.f))[0];
  const barra = (k, titulo, icono, sub = () => '', nombre = s => s) => { const xs = porClave(F(k), k); return tarjeta({ ancho: 'c4 pan-alta', titulo, icono, cuerpo: xs.length ? barras(xs.map(([v, as]) => { const o = deOds(as); return { ...o, etiqueta: nombre(v), sub: sub(as[0]), ...alClic(TA, f, k, v), tip: `${nombre(v)}: ${o.dice}` }; })) : nada('Sin asistencias con este filtro') }); };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'En 30 días o menos', icono: 'calendario', valor: num(g(0)), sufijo: `de ${num(porPlazo.length)}`, ...alClic(TA, f, 'plazo', '0'), pie: `<span>${num(g(1))} de 31 a 60 días · ${num(g(2))} de 61 a 90</span>` })}
      ${cifra({ titulo: 'Sin ODS', icono: 'doc', valor: num(n), sufijo: `de ${num(sinOds.length)}`, sel: !!f.sinods, attr: `data-a="tch" data-t="${TA}" data-k="sinods"`, tip: 'La ODS es la orden con la que se contrata la asistencia: sin ella el vendor no puede ir a campo', pie: '<span>Sin habilitación para ingresar</span>' })}
      ${cifra({ titulo: 'En riesgo', icono: 'alerta', valor: num(ri.filter(a => a.riesgo).length), sufijo: `de ${num(ri.length)}`, sel: !!f.riesgo, attr: `data-a="tch" data-t="${TA}" data-k="riesgo"`, pie: '<span>30 días o menos y sin ODS</span>' })}
      ${prox ? cifra({ titulo: 'La más cercana', icono: 'reloj', valor: prox.d ? num(prox.d) : 'Hoy', sufijo: !prox.d ? '' : prox.d === 1 ? 'día' : 'días', attr: prox.ci >= 0 ? abre(prox.ci, 'at') : '', pie: `<span>${h(prox.ven)} · ${h(prox.ubic)}</span>` }) : cifra({ titulo: 'La más cercana', icono: 'reloj', valor: '—' })}
    </div>
    ${tarjeta({ titulo: 'Programación por vendor', icono: 'calendario', extra: ley('<span class="mu"><i class="rombo acento"></i>Sin ODS</span>', '<span class="mu"><i class="rombo"></i>Con ODS</span>'),
      cuerpo: x.length ? carriles(porClave(x, 'ven').map(([v, as]) => ({ etiqueta: v, barras: [], hitos: as.map(a => hito(a.f, `${fechaCorta(a.f)} · ${a.id} · ${a.ubic} · ${a.eq} · ${sinNum(a.etapa)}`, a.ci >= 0 ? abre(a.ci, 'at') : '', a.sin_ods)) })), { desde: masDias(D.meta.hoy, -5), hasta: D.meta.fin, hoy: D.meta.hoy }) : nada('Sin asistencias con este filtro') })}
    ${barra('ven', 'Por vendor', 'equipo')}
    ${barra('ubic', 'Por clúster', 'ruta', a => a.ci >= 0 ? (D.clusters[a.ci].dentro ? 'en sitio' : diaMes(D.clusters[a.ci].ini)) : '')}
    ${barra('etapa', 'Estado del trámite', 'doc', undefined, sinNum)}
    ${tarjetaTabla(c.v, d)}`;
}

// --- Equipos mayores por llegar -------------------------------------------------------
function equipos(c, d, f, F) {
  const D = c.D, x = F(), base = F('g'), g = v => base.filter(l => l.g === v).length, bo = F('est'), nv = bo.filter(vencOdb).length, venc = D.llegadas.find(vencOdb), fechas = x.map(l => l.eta).filter(Boolean).sort(), desde = [masDias(D.meta.hoy, -5), masDias(fechas[0] || D.meta.hoy, -3)].sort()[0];
  const meses = mesesLl(D), fm = F('mes'), porMes = meses.map(m => fm.filter(l => String(l.eta || '').slice(0, 7) === m).length), tope = Math.ceil(Math.max(4, ...porMes) / 4) * 4;
  const barra = (k, titulo, icono, nombre = s => s) => { const xs = porClave(F(k), k); return tarjeta({ ancho: 'c6 pan-alta', titulo, icono, extra: ley(mu('acento', 'Orden vencida'), mu('on', 'Vigente o recibida')), cuerpo: xs.length ? barras(xs.map(([v, ls]) => { const m = ls.filter(vencOdb).length; return { etiqueta: nombre(v), valor: ls.length, partes: [{ valor: m, tipo: 'acento' }, { valor: ls.length - m }], texto: num(ls.length), ...alClic(TL, f, k, v), tip: `${v}: ${plural(ls.length, 'equipo', 'equipos')}${m ? ` · ${num(m)} con la orden vencida` : ''}` }; })) : nada('Sin equipos con este filtro') }); };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Equipos por llegar', icono: 'ruta', valor: num(g(1) + g(2)), sufijo: `de ${num(base.length)}`, tip: 'Equipos mayores con ODB abierta que llegan en los próximos 90 días', pie: `<span>${num(g(2))} en 31 a 90 días${g(3) ? ` · ${num(g(3))} sin fecha` : ''}</span>` })}
      ${cifra({ titulo: 'Llegadas en 30 días', icono: 'calendario', valor: num(g(1)), sufijo: g(1) === 1 ? 'equipo' : 'equipos', ...alClic(TL, f, 'g', '1'), pie: `<span>Hasta el ${h(fechaCorta(masDias(D.meta.hoy, 30)))}</span>` })}
      ${cifra({ titulo: 'Fecha de llegada vencida', icono: 'alerta', valor: num(g(0)), sufijo: g(0) === 1 ? 'equipo' : 'equipos', ...alClic(TL, f, 'g', '0'), pie: '<span>Debía estar en campo</span>' })}
      ${cifra({ titulo: 'Orden de compra vencida', icono: 'doc', valor: num(nv), sufijo: `de ${num(bo.length)}`, ...(venc ? alClic(TL, f, 'est', venc.est) : {}), pie: '<span>Hay que ampliar el plazo</span>' })}
    </div>
    ${tarjeta({ titulo: 'Programación de llegada de equipos', icono: 'calendario', extra: ley('<span class="mu"><i class="rombo acento"></i>Fecha u orden vencida</span>', '<span class="mu"><i class="rombo"></i>En plazo</span>'),
      cuerpo: fechas.length ? carriles(porClave(x, 'sp').map(([v, ls]) => ({ etiqueta: v === 'Cluster' ? 'Clústeres' : v, barras: [], hitos: ls.filter(l => l.eta).map(l => hito(l.eta, `${fechaCorta(l.eta)} · ${l.tipo} · ${l.prov} · ODB ${l.odb}`, filtra(TL, 'sp', v), !l.g || vencOdb(l))) })), { desde, hasta: [D.meta.fin, fechas.at(-1)].sort()[1], hoy: D.meta.hoy }) : nada('Sin equipos con este filtro') })}
    ${barra('prov', 'Por proveedor', 'equipo', proveedor)}
    ${tarjeta({ ancho: 'c6 pan-mes', titulo: 'Llegadas por mes', icono: 'grafico', cuerpo: series(meses.map((m, i) => ({ etiqueta: MESES[+m.slice(5) - 1], valor: porMes[i], ...alClic(TL, f, 'mes', m), tip: `${MESES[+m.slice(5) - 1]} ${m.slice(0, 4)}: ${plural(porMes[i], 'equipo', 'equipos')}` })), { tope, ticks: [0, 1, 2, 3, 4].map(i => i * tope / 4) }) })}
    ${tarjetaTabla(c.v, d)}`;
}
// «INDUSTRIAS ECTRICOL S.A.S.» → «Industrias Ectricol»
const proveedor = s => String(s || 'Sin proveedor').replace(/\s+(DE\s+)?(COLOMBIA\s*)?(S\.?\s?A\.?(\s?S\.?)?|LTDA\.?|INC\.?)?\s*$/i, '').toLowerCase().replace(/(^|\s)\p{L}/gu, x => x.toUpperCase());

export function vista(c) {
  const D = c.D, tab = ['ats', 'equipos'].includes(c.e.tab) ? c.e.tab : 'clusters';
  const d = tab === 'ats' ? defAt(c) : tab === 'equipos' ? defLleg(c) : defCl(c), f = estadoTabla(c.v, d.id).f, F = (...salvo) => filtrar(c.v, d, salvo);
  return `${pestanas('tab', tab, [['clusters', 'Clústeres', D.clusters.length], ['ats', 'Asistencias cercanas', D.ats.length], ['equipos', 'Equipos por llegar', D.llegadas.length]])}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'ats' ? asistencias(c, d, f, F) : tab === 'equipos' ? equipos(c, d, f, F) : clusters(c, d, f, F)}</div>`;
}

// --- Ventana del clúster: sus nueve detalles ---------------------------------------------
// cols: [título, fila => HTML, clase de la celda]
const tb = (cols, filas, vacio = 'Sin registros para esta locación') => filas.length ? `<div class="rollo"><table class="tabla tg pan-t"><thead><tr>${cols.map(x => `<th${x[2] === 'n' ? ' class="n"' : ''}>${h(x[0])}</th>`).join('')}</tr></thead>
  <tbody>${filas.map(r => `<tr>${cols.map(x => `<td${x[2] ? ` class="${x[2]}"` : ''}>${x[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="nada-g corta">${h(vacio)}</p>`;
const sub = t => `<p class="eti pan-sub">${h(t)}</p>`;
const LLEGADA = x => x === 'Sin compra' ? 'Sin orden de compra (en planeación)' : String(x || '').replace(/^>\s*/, 'Más de ').replace(/^≤\s*/, 'Hasta ');
const CLASE = { ncr: 'NCR / PNC / OBS', qa: 'Aspecto QA', tq: 'Solicitud técnica' };

const DETALLE = {
  req: k => tb([['Equipo', r => h(r.eq), 'ancha'], ['Pozo', r => v(r.pozo)], ['Proveedor', r => v(r.prov)], ['Estado', r => insReq(r.est)]], k.req, 'Sin equipos en la ruta'),

  at: (k, D) => `${k.ats.length ? `<p class="fichas"><span class="eti">Próximas</span>${k.ats.map(a => ins(a.riesgo ? 'mal' : a.sin_ods ? 'pend' : '', `${a.id} · ${fechaCorta(a.f)} · ${enDias(a.d)}${a.sin_ods ? ' · sin ODS' : ''}`)).join('')}</p>` : ''}
    ${tb([
      ['AT · vendor', a => `<b>${h(a.id)}</b>${bl(h(a.ven))}${bl(h(a.ubic))}`],
      ['Equipo / ODS', a => { const falta = D.chkn.filter((n, i) => !cumple((a.chk || [])[i]));
        return `${h(a.eq)}${bl(`ODS ${h(String(a.ods || '').toUpperCase() === 'POR DEFINIR' || !a.ods ? 'por definir' : a.ods)}${a.vig ? ` · vigencia ${h(fechaCorta(a.vig))}` : ''}`)}${a.odb ? bl(`${h(a.odb)}${a.esteq ? ` · ${h(a.esteq)}` : ''}`) : ''}
          <span class="fichas">${ins(falta.length ? 'pend' : 'ok', `Checklist ${D.chkn.length - falta.length}/${D.chkn.length}`)}</span>${falta.length ? bl(`Falta: ${h(falta.join(', '))}`) : ''}`; }, 'ancha'],
      ['Días', a => `${a.dias == null ? '—' : plural(a.dias, 'contratado', 'contratados')}${bl(plural(a.dejec || 0, 'ejecutado', 'ejecutados'))}${bl(plural(a.p || 0, 'programado', 'programados'))}${a.prox ? `<small class="bl nb"><b>próximo ${h(fechaCorta(a.prox))}</b></small>` : ''}`],
      ['Etapa y pendientes', a => `${insEtapa(a.etapa)}${bl(h(String(a.falta || '').replace(/^[✔✓]\s*/, '')))}${bl(h(a.mot), /^al día$/i.test(a.mot || '') ? '' : 'mal')}${bl(`Resp.: ${v(a.resp)} · informe final ${v(a.inff)} · acta de cierre ${v(a.acta)}`)}`, 'ancha'],
      ['Última novedad', a => h(a.obs), 'larga'],
    ], k.d_at)}`,

  trk: k => {
    const g = new Map();
    k.trk_maj.forEach(x => { const id = `${x.ti}|${x.ll}|${x.tag}`, o = g.get(id) || g.set(id, { ...x, q: 0 }).get(id); o.q += +x.q || 0; });
    return `${datos([['Ítems sin recibir', num(k.trk_n)], ['Sin orden de compra (en planeación)', `<span data-tip="Líneas de las requisiciones de ingeniería sin pedido SAP ni ODB. Si la ruta cubre el pozo con otro equipo, validar con el responsable si siguen requiriéndose.">${num(k.trk_sin)}</span>`]])}
      ${sub('Equipos mayores')}${tb([
        ['Equipo mayor', x => `${h(x.ti)} <b>×${num(x.q)}</b>`, 'ancha'], ['Tag', x => v(x.tag), 'larga'],
        ['Estado', x => `${ins(x.ll === 'Sin compra' ? 'pend' : x.ll === 'ETA vencida' ? 'mal' : '', LLEGADA(x.ll))}${bl(h(x.et))}`],
        ['ODB / proveedor', x => `${x.odb ? `ODB ${h(x.odb)}` : '—'}${bl(h(x.pv))}`], ['ETA', x => x.eta ? h(fechaCorta(x.eta)) : '—'],
      ], [...g.values()], 'Sin equipos mayores por recibir')}
      ${k.trk_men.length ? `${sub('Materiales menores')}<p class="fichas">${k.trk_men.map(x => ins(x.ll === 'ETA vencida' ? 'mal' : '', `${x.g} · ${num(x.n)} · ${LLEGADA(x.ll)}`)).join('')}</p>` : ''}`;
  },

  inv: k => `${datos([['Equipos', num(k.inv_eq.length)], ['Materiales', num(k.inv_mat || 0)], ['Valor de los materiales', pesos(k.inv_val)], ['Situación', 'En bodega, por entregar al contratista']])}
    ${k.inv_eq.length ? `${sub('Equipos')}${tb([['Equipo', x => h(x.desc), 'ancha'], ['Detalle', x => v(x.det)], ['ODB', x => v(x.odb)], ['Cantidad', x => `${num(x.cant, 2)} un`, 'n']], k.inv_eq)}` : ''}
    ${k.inv_it.length ? `${sub('Materiales')}${tb([
      ['Material', x => `${h(x.desc)}${bl(`${h(x.mat)} · ${h(x.det)}`)}`, 'ancha'], ['Descripción', x => h(x.ext), 'larga'], ['Cantidad', x => `${num(x.cant, 2)} ${h(x.u)}`, 'n'], ['Valor', x => pesos(x.val), 'n'], ['Almacén · sistema', x => `${h(x.alm)}${bl(h(x.sis))}`],
    ], k.inv_it)}` : ''}`,

  cert: k => tb([
    ['Sistema', x => `${h(x.sis)}${bl(h(x.id))}`, 'ancha'],
    ['Certificados pendientes', x => x.cert ? `<b>${num(x.cert)}</b>${bl(`eléctrica ${num(x.ce)} · instrumentación ${num(x.ci)} · tubería ${num(x.ct)}`)}` : '0'],
    ['Pendientes abiertos', x => `${x.pend ? `<b>${num(x.pend)}</b>${bl(`civil ${num(x.pc)} · eléctrica ${num(x.pe)} · instr. ${num(x.pi)} · tubería ${num(x.pt)}`)}` : '0'}${x.pa || x.pb ? bl(`punch A ${num(x.pa)} · B ${num(x.pb)}`) : ''}`],
    ['Responsable', x => v(x.resp)],
  ], k.d_hc1.filter(x => (x.cert || 0) + (x.pend || 0) + (x.pa || 0) + (x.pb || 0) > 0), 'Sin certificados ni pendientes abiertos'),

  hc1: k => tb([
    ['Sistema', x => `${h(x.sis)}${bl(`${h(x.id)}${x.fprog ? ` · prog. ${h(fechaCorta(x.fprog))}` : ''}`)}`, 'ancha'],
    ['Arranque / entrega', x => `<span class="fichas">${est(x.arr)}${est(x.ent)}</span>${x.firma ? bl(`firma ops ${h(fechaCorta(x.firma))}`) : ''}`],
    ['Dossier', x => `<span class="fichas">${est(x.dos)}${est(x.obs)}</span>`],
    ['Exclusiones', x => (x.excl || []).length ? h(x.excl.join(', ')) : '—'],
    ['Comentarios', x => `${h(x.com)}${bl(`Resp.: ${v(x.resp)}`)}`, 'ancha'],
  ], k.d_hc1),

  ac1: k => tb([
    ['Subsistema', x => `${h(x.sub)}${bl(h(x.id))}`, 'ancha'],
    ['Estado', x => `<span class="fichas">${est(x.est)}${x.venc === x.est ? '' : est(x.venc)}${est(x.arr)}</span>`],
    ['Certificados', x => `<span data-tip="Cerrados de los requeridos">${num(x.cer)} de ${num(x.req)}</span>${bl(h(x.obs))}`],
    ['Fechas', x => `prog. ${x.fprog ? h(fechaCorta(x.fprog)) : '—'}${x.fcie ? bl(`cierre ${h(fechaCorta(x.fcie))}`) : ''}`],
  ], k.d_ac1),

  gar: k => tb([
    ['Proveedor · equipo', x => `${h(x.prov)}${bl(h(junta(x.tipo, x.tag, x.odb ? `ODB ${x.odb}` : '')))}`, 'ancha'],
    ['Reporte', x => `${h(x.rep)}${bl(`abierta ${h(fechaCorta(x.fa))}${x.fc ? ` · cerrada ${h(fechaCorta(x.fc))}` : ''}`)}`],
    ['Estado', x => `<span class="fichas">${est(x.est)}${x.nivel && !/^n\/a$/i.test(x.nivel) ? ins(String(x.nivel).toUpperCase() === 'ALTO' ? 'mal' : 'pend', `Nivel ${String(x.nivel).toLowerCase()}`) : ''}</span>`],
    ['Descripción', x => `${h(x.desc)}${x.seg ? bl(`Seguimiento: ${h(siFecha(x.seg))}`) : ''}`, 'larga'],
  ], k.d_gar),

  ncr: (k, D) => `${tb([
    ['Código', x => `${h(x.cod)}${bl(`${h(fechaCorta(x.fh))} → ${h(fechaCorta(x.fc))}`)}`],
    ['Tipo · ejecutor', x => `${h(junta(CLASE[x.k] || x.k, x.tipo))}${bl(h(junta(x.ejec, x.disc)))}`],
    ['Estado', x => est(x.est)],
    ['Descripción', x => h(x.desc), 'larga'],
  ], k.d_ncr)}<p class="nota">Consolidado QA del ${h(fechaHora(D.meta.fuentes.qa))}</p>`,
};
const seccion = (key, k, D) => { const s = SEC.find(x => x[0] === key), x = k.cta[key]; return `<section class="fd-g"><h3>${h(s[2])}<span class="ins">${muestra(x.col)}${h(x.tip)}</span></h3>${DETALLE[key](k, D)}</section>`; };

// El cuerpo de la ventana va en una sola columna que no crece con las tablas: cada tabla se desplaza dentro de su caja.
const cuerpoV = t => `<div class="pan-v">${t}</div>`;
function fichaCluster(d, c) {
  const D = c.D, todos = d.id === 'todos', ks = todos ? filtrar(c.v, defCl(c)) : [D.clusters[+d.id]].filter(Boolean);
  if (!ks.length) return '';
  const k = ks[0], id = todos ? 'todos' : k.i, sec = SEC.some(s => s[0] === d.tipo) ? d.tipo : d.tipo === 'todo' ? 'todo' : todos ? 'req' : '', s = SEC.find(x => x[0] === sec);
  const nav = `<nav class="pan-nav"><span class="eti">Clúster</span>${D.clusters.map(x => `<button class="chip" aria-pressed="${!todos && x.i === k.i}" ${abre(x.i, sec)}>${h(x.tit)}</button>`).join('')}<button class="chip" aria-pressed="${todos}" ${abre('todos', sec || 'req')}>Todos</button></nav>
    <nav class="pan-nav"><span class="eti">Detalle</span>${SEC.map(([key, , , nombre]) => `<button class="chip" aria-pressed="${sec === key}" ${abre(id, sec === key && !todos ? '' : key)}>${todos ? '' : muestra(k.cta[key].col)}${h(nombre)}${todos ? '' : ` · ${k.cta[key].txt}`}</button>`).join('')}<button class="chip" aria-pressed="${sec === 'todo'}" ${abre(id, sec === 'todo' ? (todos ? 'req' : '') : 'todo')}>Ver todo</button></nav>`;
  if (todos) return { clase: 'ancha', html: ventana({ titulo: s ? s[2] : 'Todos los detalles', sub: `${plural(ks.length, 'clúster', 'clústeres')}, en el orden en que entra el taladro`, cuerpo: cuerpoV(`${nav}
    ${ks.map(x => `<section class="fd-g${s ? '' : ' pan-cl'}"><h3><button class="enl-f" ${abre(x.i, sec)}>${h(x.tit)}</button>${s ? '' : `<span class="eti">${h(x.taladro)}</span>`}${insNivel(x.nivel)}${s ? `<span class="ins">${muestra(x.cta[sec].col)}${h(x.cta[sec].tip)}</span>` : ''}</h3>${s ? DETALLE[sec](x, D) : ''}</section>${s ? '' : SEC.map(y => seccion(y[0], x, D)).join('')}`).join('')}`) }) };
  return { clase: 'ancha', html: ventana({ titulo: `${k.tit} · ${k.taladro}`, insignias: insNivel(k.nivel),
    sub: k.dentro ? `Taladro en sitio desde el ${fechaCorta(k.ini)} hasta el ${fechaCorta(k.fin)}` : `Entra el ${fechaCorta(k.ini)} (${enDias(k.dias)}) · sale el ${fechaCorta(k.fin)}`,
    cuerpo: cuerpoV(`${k.nombre && k.nombre !== k.tit || k.nota ? datos([['Nombre', k.nombre !== k.tit ? h(k.nombre) : ''], ['Nota', h(k.nota)]]) : ''}
    ${k.motivos.length ? `<section class="fd-g"><h3>${plural(k.motivos.length, 'motivo', 'motivos')}</h3><ul class="pan-mot">${k.motivos.map(m => `<li>${h(m)}</li>`).join('')}</ul></section>` : ''}
    ${nav}${sec === 'todo' ? SEC.map(x => seccion(x[0], k, D)).join('') : sec ? seccion(sec, k, D) : ''}`) }) };
}
function fichaBodega(D) {
  const deRuta = D.bodega.filter(x => x.fuente === 'Ruta de construcción').length;
  let antes = '';
  return { clase: 'ancha', html: ventana({ titulo: 'Equipos en bodega', sub: 'Por entregar al contratista', cuerpo: cuerpoV(`
    ${datos([['De la ruta de construcción', plural(deRuta, 'equipo', 'equipos')], ['De inventarios', plural(D.bodega.length - deRuta, 'equipo', 'equipos')], ['Inventarios del', h(fechaCorta(D.meta.fuentes.inventarios))]])}
    <div class="rollo"><table class="tabla tg pan-t"><thead><tr><th>Clúster · taladro</th><th>Entrada del taladro</th><th>Equipo</th><th>Pozos o cantidad</th><th>Nota</th><th>Fuente</th></tr></thead>
      <tbody>${D.bodega.map(x => { const grupo = `${x.loc}|${x.taladro}`, primera = grupo !== antes; antes = grupo;
        return `<tr${x.ci >= 0 ? ` class="clic" ${abre(x.ci, 'req')}` : ''}><td>${primera ? `<b>${h(x.loc)}</b>${bl(tal(x.taladro))}` : ''}</td><td>${!primera ? '' : x.ini ? `${h(fechaCorta(x.ini))}${bl(enDias(diasEntre(D.meta.hoy, x.ini)))}` : '—'}</td><td class="ancha">${h(x.eq)}</td><td>${v(x.pozo)}</td><td>${v(x.prov)}</td><td>${h(x.fuente)}</td></tr>`; }).join('')}</tbody></table></div>`) }) };
}
// Equipos de la ruta sin entregar: con ODB sin llegar, por comprar o sin estado.
function fichaFaltan(D) {
  return { clase: 'ancha', html: ventana({ titulo: 'Equipos de la ruta sin llegar', sub: `${plural(D.faltan.length, 'equipo', 'equipos')} en los clústeres de la ventana`, cuerpo: cuerpoV(tb([
    ['Clúster', x => `${x.ci >= 0 ? `<button class="enl-f" ${abre(x.ci, 'req')}>${h(x.loc)}</button>` : `<b>${h(x.loc)}</b>`}${bl(tal(x.taladro))}`],
    ['Entrada del taladro', x => `${h(fechaCorta(x.ini))}${bl(x.d == null ? '' : x.d <= 0 ? 'taladro en sitio' : enDias(x.d))}`],
    ['Equipo', x => `${h(x.eq)}${bl(h(x.pozo))}`, 'ancha'], ['Estado', x => ins(FALTA[x.est] || 'sin', x.est)], ['Proveedor o nota', x => v(x.prov)],
  ], D.faltan, 'Todos los equipos de la ruta de estos clústeres están entregados o en bodega')) }) };
}
function fichaFuentes(D) {
  const F = D.meta.fuentes;
  return ventana({ titulo: 'Fuentes y reglas', sub: `Generado el ${fechaHora(D.meta.generado)} con los datos publicados de los tableros`, cuerpo: cuerpoV(`
    ${datos([['Corte', h(fechaCorta(D.meta.hoy))], ['Ventana hasta', h(fechaCorta(D.meta.fin))], ['Fechas de entrada (RyC)', h(F.ruta)], ['Equipos (ruta de construcción)', h(F.ruta_eq)], ['Tracking', h(fechaHora(F.tracking))], ['Inventarios', h(fechaHora(F.inventarios))], ['Control de asistencias técnicas', h(fechaHora(F.asistencias))], ['Consolidado QA', h(fechaHora(F.qa))],
      ['Certificados, HC1 y AC1', 'Control de dossiers'], ['Garantías', 'Seguimiento de garantías']])}
    <section class="fd-g"><h3>Estado de un clúster</h3><dl class="pan-reg">${[2, 1, 0].map(n => `<div><dt>${insNivel(n)}</dt><dd>${h(REGLA[n])}</dd></div>`).join('')}</dl></section>
    <section class="fd-g"><h3>Equipos de la ruta</h3><p class="fichas">${['entregado', 'bodega', 'odb', 'comprar', ''].map(insReq).join('')}</p></section>`) });
}
export const ficha = (d, c) => d.tipo === 'lista' ? (d.id === 'faltan' ? fichaFaltan(c.D) : fichaBodega(c.D)) : d.tipo === 'info' ? fichaFuentes(c.D) : fichaCluster(d, c);

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  va: (d, c) => { c.e.tab = d.tab; if (d.t) c.tabla(d.t, e => ({ f: { ...e.f, [d.k]: d.val } }), true); else c.pintar(); },
};