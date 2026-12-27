// Panorama 3 meses: qué le falta a cada clúster antes de que entre el taladro, las asistencias cercanas y los equipos por llegar.
// Lee DATA de la página publicada del tablero; el estado de cada clúster y las cifras ya vienen calculados. Inventario: inventario/04_panorama.md
import { h, ico, num, mu, filtra } from '../util.js';
import { partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, datos, ficha as ventana, fechaCorta, diasEntre, masDias, plural, suma, gantt, pon, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'pan', TA = 'pan-at', TL = 'pan-lleg';
export const NIVEL = ['Listo', 'Con pendientes', 'En riesgo'], BARRA = ['', 'pend', 'acento'];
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
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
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
const cuenta = (k, key) => { const x = k.cta[key], at = `${abre(k.i, key)} data-tip="${h(x.tip)}"`; return x.col === 'r' ? `<button class="ins e-INDETERMINADA" ${at}>${x.txt}</button>` : x.col === 'y' ? `<button class="ins" ${at}><i class="m-pend"></i>${x.txt}</button>` : `<button class="pan-ok" ${at}>${x.txt}</button>`; };
// Va a otra pestaña y, si se pide, deja puesto un filtro de su tabla.
const va = (tab, t = '', k = '', val = '') => `data-a="va" data-tab="${tab}"${t ? ` data-t="${t}" data-k="${k}" data-val="${h(val)}"` : ''}`;

// --- Tablas y filtros -----------------------------------------------------------------
function defCl(c) {
  const D = c.D;
  const d = {
    id: T, cosa: 'clústeres', titulo: 'Clústeres', icono: 'lista', filas: D.clusters, por: 25, sinBarra: true,
    cabecera: `<button class="btn mini" ${abre('todos', 'req')}>${ico('tabla')}Ver un detalle en todos</button>`,
    cols: [
      { k: 'loc', t: 'Clúster', val: k => k.tit, html: k => `<b>${h(k.tit)}</b>${bl(tal(k.taladro))}${bl(h(k.nota))}` },
      { k: 'ini', t: 'Entrada del taladro', val: k => k.ini, html: k => `${h(fechaCorta(k.ini))}${bl(k.dentro ? 'en sitio' : enDias(k.dias))}${bl(`sale ${h(fechaCorta(k.fin))}`)}` },
      { k: 'nivel', t: 'Estado', val: k => k.nivel, html: k => `${insNivel(k.nivel)}${bl(plural(k.motivos.length, 'motivo', 'motivos'))}` },
      ...SEC.map(([key, t]) => ({ k: key, t, val: k => k.cta[key].n, html: k => `${cuenta(k, key)}${key === 'at' && k.ats[0] ? `<small class="bl nb${k.ats[0].riesgo ? ' mal' : ''}" data-tip="${h(`Próxima: ${k.ats[0].id} · ${fechaCorta(k.ats[0].f)} · ${enDias(k.ats[0].d)}${k.ats[0].sin_ods ? ' · sin ODS' : ''}`)}">próx. ${diaMes(k.ats[0].f)}</small>` : ''}` })),
    ],
    filtros: [
      { k: 'nivel', t: 'Estado', ops: [], test: (k, x) => String(k.nivel) === x },
      { k: 'taladro', t: 'Taladro', ops: opciones(D.clusters, k => k.taladro), test: (k, x) => k.taladro === x },
    ],
    busca: k => `${k.tit} ${k.nombre} ${k.taladro} ${k.nota} ${k.motivos.join(' ')}`,
    fila: k => `class="clic" ${abre(k.i)}`,
  };
  const sinNivel = filtrar(c.v, d, ['nivel']);
  d.filtros[0].ops = [2, 1, 0].map(n => [String(n), `${NIVEL[n]} · ${sinNivel.filter(k => k.nivel === n).length}`]);
  return d;
}
function defAt(c) {
  const D = c.D, igual = k => (a, x) => a[k] === x;
  return {
    id: TA, cosa: 'asistencias', titulo: 'Asistencias técnicas cercanas', icono: 'llave', filas: D.ats, por: 25, sinBarra: true, orden: ['f', 1],
    cabecera: `<span class="eti">próximos 90 días · control de asistencias del ${h(fechaHora(D.meta.fuentes.asistencias))}</span>`,
    cols: [
      { k: 'f', t: 'Fecha', val: a => a.f, html: a => `${h(fechaCorta(a.f))}${bl(enDias(a.d))}` },
      { k: 'id', t: 'AT', val: a => a.id, html: a => `<b>${h(a.id)}</b>` },
      { k: 'ven', t: 'Vendor · equipo', clase: 'ancha', val: a => a.ven, html: a => `${h(a.ven)}${bl(`${h(a.eq)} · ODS ${h(String(a.ods).toUpperCase() === 'POR DEFINIR' ? 'por definir' : a.ods)}`)}` },
      { k: 'ubic', t: 'Ubicación', val: a => a.ubic, html: a => h(a.ubic) },
      { k: 'g', t: 'Plazo', val: a => a.d, html: a => PLAZO[a.g] },
      { k: 'etapa', t: 'Estado', val: a => a.etapa, html: a => `<span class="fichas">${ins(a.sin_ods ? 'mal' : '', a.etapa)}${a.riesgo ? '<span class="ins min" data-tip="A 30 días o menos y sin ODS"><i></i>En riesgo</span>' : ''}</span>` },
    ],
    filtros: [
      { k: 'plazo', t: 'Plazo', ops: PLAZO.map((t, i) => [String(i), t]), test: (a, x) => String(a.g) === x },
      { k: 'ven', t: 'Vendor', ops: opciones(D.ats, a => a.ven), test: igual('ven') },
      { k: 'ubic', t: 'Ubicación', ops: opciones(D.ats, a => a.ubic), test: igual('ubic') },
    ],
    chips: [{ k: 'sinods', t: 'Sin ODS', test: a => a.sin_ods }, { k: 'riesgo', t: 'En riesgo', test: a => a.riesgo }],
    busca: a => `${a.id} ${a.ven} ${a.eq} ${a.ubic} ${a.ods} ${a.etapa}`,
    fila: a => a.ci >= 0 ? `class="clic" ${abre(a.ci, 'at')}` : '',
  };
}
function defLleg(c) {
  const D = c.D, igual = k => (l, x) => l[k] === x;
  return {
    id: TL, cosa: 'equipos', titulo: 'Equipos mayores con ODB abierta', icono: 'caja', filas: D.llegadas, por: 25, sinBarra: true, orden: ['eta', 1],
    cabecera: `<span class="eti">tracking del ${h(fechaCorta(D.meta.fuentes.tracking))}</span>`,
    cols: [
      { k: 'eta', t: 'ETA', val: l => l.eta, html: l => l.eta ? `${l.g ? h(fechaCorta(l.eta)) : `<span data-tip="${LLEGA[0]}">${ins('mal', fechaCorta(l.eta))}</span>`}${bl(enDias(l.d))}` : ins('sin', LLEGA[3]) },
      { k: 'tipo', t: 'Equipo', clase: 'ancha', val: l => l.tipo, html: l => h(l.tipo) },
      { k: 'prov', t: 'Proveedor · ODB', clase: 'ancha', val: l => l.prov, html: l => `${h(l.prov)}${bl(`ODB ${h(l.odb)}`)}` },
      { k: 'sp', t: 'Para', val: l => l.sp, html: l => `${h(l.mod)} · ${h(l.sp)}` },
      { k: 'est', t: 'Estado de la ODB', val: l => l.est, html: l => est(l.est) || '—' },
    ],
    filtros: [
      { k: 'g', t: 'Llegada', ops: LLEGA.map((t, i) => [String(i), t]).filter(([i]) => D.llegadas.some(l => String(l.g) === i)), nombre: i => LLEGA[+i], test: (l, x) => String(l.g) === x },
      { k: 'prov', t: 'Proveedor', ops: opciones(D.llegadas, l => l.prov), test: igual('prov') },
      { k: 'sp', t: 'Para', ops: opciones(D.llegadas, l => l.sp), test: igual('sp') },
    ],
    busca: l => `${l.tipo} ${l.prov} ${l.odb} ${l.mod} ${l.sp} ${l.est}`,
  };
}

// --- Clústeres --------------------------------------------------------------------
// Próximas semanas: la entrada del taladro a cada clúster, las llegadas de equipo mayor y las asistencias.
function semanas(D, vis) {
  const hoy = D.meta.hoy, de = new Map(D.clusters.flatMap(k => [[k.nombre, k], [k.loc, k]])), llegan = D.hitos.filter(x => x.k !== 'parada').length;
  const filas = [
    { etiqueta: 'Semana del', clase: 'sem', barras: D.semanas.map(s => ({ ini: s, fin: masDias(s, 6), tipo: 'sem', texto: diaMes(s) })) },
    ...D.taladros.map(t => ({ etiqueta: t.t, sub: plural(t.bars.length, 'clúster', 'clústeres'), barras: t.bars.map(b => { const k = de.get(b.n);
      return { ini: b.ini, fin: b.fin, tipo: k && !vis.has(k.i) ? 'gris' : BARRA[b.nivel] || '', texto: b.n, tip: `${b.n} · ${fechaCorta(b.ini)} → ${fechaCorta(b.fin)} · ${(NIVEL[b.nivel] || '').toLowerCase()}`, attr: k ? abre(k.i) : '' }; }) })),
    { etiqueta: 'Hitos', sub: [plural(llegan, 'llegada de equipo mayor', 'llegadas de equipo mayor'), D.hitos.length > llegan ? plural(D.hitos.length - llegan, 'parada', 'paradas') : ''].filter(Boolean).join(' · '),
      hitos: D.hitos.map(x => ({ f: x.f, tipo: x.k === 'parada' ? 'gris' : '', tip: `${fechaCorta(x.f)} · ${x.k === 'parada' ? 'Parada · ' : ''}${x.t}`, attr: pon('tab', 'equipos') })) },
    { etiqueta: 'Asistencias técnicas', sub: `${plural(D.ats.length, 'cercana', 'cercanas')}`, hitos: D.ats.map(a => ({ f: a.f, tipo: a.sin_ods ? 'acento' : '', tip: `${fechaCorta(a.f)} · ${a.id} · ${a.ven} · ${a.ubic} · ${a.etapa}`, attr: pon('tab', 'ats') })) },
  ];
  return gantt(filas, { desde: masDias(hoy, -2), hasta: D.meta.fin, hoy, px: 9, marcas: D.semanas.slice(1).map(s => ({ f: s, clase: 'sem' })) });
}

function clusters(c, d, f, F) {
  const D = c.D, K = D.kpi, x = F(), base = F('nivel'), n = v => base.filter(k => k.nivel === v).length, vis = new Set(x.map(k => k.i));
  const prox = D.clusters.filter(k => !k.dentro).sort((a, b) => a.ini.localeCompare(b.ini))[0], nAt = D.ats.length, nLl = D.llegadas.length, porG = (xs, g) => xs.filter(o => o.g === g).length;
  const riesgo = base.filter(k => k.nivel === 2), parada = D.hitos.some(o => o.k === 'parada');
  const reqs = D.clusters.flatMap(k => k.req), nReq = e => reqs.filter(r => r.est === e).length, sinLlegar = reqs.length - nReq('entregado') - nReq('bodega');
  return `
    <section class="hero c5${f.nivel === '2' ? ' sel' : ''}" ${filtra(T, 'nivel', '2')} ${boton} data-tip="${h(REGLA[2])}"><header><span class="hero-ic">${ico('alerta')}</span><div><span class="eti">Clústeres en riesgo</span></div>
      <span class="hero-i"><span class="ins">ventana de ${plural(D.semanas.length, 'semana', 'semanas')}</span></span></header>
      <p class="xl">${num(n(2))}<small class="suf">de ${plural(base.length, 'entrada de taladro', 'entradas de taladro')}</small></p>
      ${riesgo.length ? `<ul class="pan-rg">${riesgo.slice(0, 3).map(k => `<li ${abre(k.i)} ${boton}><b>${h(k.tit)}</b><span>${h(k.taladro)}</span><em>${k.dentro ? 'en sitio' : enDias(k.dias)}</em></li>`).join('')}${riesgo.length > 3 ? `<li class="mas"><span>y ${num(riesgo.length - 3)} más</span></li>` : ''}</ul>` : ''}
      <div class="trio"><div><span class="eti">Listos</span><b class="dato">${num(n(0))}</b></div>
        ${prox ? `<div ${abre(prox.i)} ${boton}><span class="eti">Próxima entrada</span><b class="dato">${h(prox.tit)}</b><span class="eti">${h(fechaCorta(prox.ini))} · ${enDias(prox.dias)}</span></div>` : ''}
        <div ${va('equipos')} ${boton}><span class="eti">Equipos de la ruta sin entregar</span><b class="dato">${num(K.faltan)}</b></div></div>
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Con pendientes', icono: 'reloj', valor: num(n(1)), sufijo: `de ${num(base.length)}`, sel: f.nivel === '1', attr: filtra(T, 'nivel', '1'), tip: REGLA[1],
        grafico: partida([2, 1, 0].map(v => ({ valor: n(v), clase: ['on', 'pend', 'acento'][v], tip: `${NIVEL[v]}: ${n(v)}` }))), pie: `${mu('acento', `En riesgo ${n(2)}`)}${mu('on', `Listos ${n(0)}`)}` })}
      ${cifra({ titulo: 'Asistencias en 30 días', icono: 'llave', valor: num(K.at30), sufijo: `de ${num(nAt)}`, attr: va('ats', TA, 'plazo', '0'),
        grafico: minicols(PLAZO.map((t, g) => ({ valor: porG(D.ats, g), tipo: g ? '' : 'acento', tip: `${t}: ${porG(D.ats, g)}` }))), pie: '<span>cercanas, a 90 días</span>' })}
      ${cifra({ titulo: 'Asistencias sin ODS', icono: 'doc', valor: num(K.at_sin), sufijo: `de ${num(nAt)}`, attr: va('ats', TA, 'sinods', '1'),
        grafico: partida([{ valor: K.at_sin, clase: 'acento', tip: `Sin ODS: ${K.at_sin}` }, { valor: nAt - K.at_sin, clase: 'on', tip: `Con ODS: ${nAt - K.at_sin}` }]), pie: `${mu('acento', 'Sin ODS')}${mu('on', 'Con ODS')}` })}
      ${cifra({ titulo: 'Equipos en bodega', icono: 'caja', valor: num(K.bodega), sufijo: `de ${num(reqs.length)} de la ruta`, attr: abre('bodega', 'lista'), tip: 'Por entregar al contratista',
        grafico: partida([{ valor: nReq('entregado'), clase: 'on', tip: `Entregados: ${nReq('entregado')}` }, { valor: nReq('bodega'), clase: 'pend', tip: `En bodega: ${nReq('bodega')}` }, { valor: sinLlegar, clase: 'acento', tip: `Sin llegar, por comprar o sin estado: ${sinLlegar}` }]),
        pie: `${mu('on', `Entregados ${nReq('entregado')}`)}${mu('acento', `Faltan ${sinLlegar}`)}` })}
      ${cifra({ titulo: 'Equipos mayores por llegar', icono: 'ruta', valor: num(K.llegan), sufijo: `de ${num(nLl)}`, attr: va('equipos'),
        grafico: minicols(LLEGA.map((t, g) => ({ valor: porG(D.llegadas, g), tipo: g ? '' : 'acento', tip: `${t}: ${porG(D.llegadas, g)}` }))), pie: '<span>con ODB abierta</span>' })}
      ${cifra({ titulo: 'Equipos con ETA vencida', icono: 'alerta', valor: num(K.vencidas), sufijo: `de ${num(nLl)}`, attr: va('equipos', TL, 'g', '0'),
        grafico: partida([{ valor: K.vencidas, clase: 'acento', tip: `ETA vencida: ${K.vencidas}` }, { valor: nLl - K.vencidas, clase: 'gris', tip: `Las demás: ${nLl - K.vencidas}` }]), pie: '<span>equipos mayores</span>' })}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: `Próximas ${D.semanas.length} semanas`, icono: 'calendario', cuerpo: semanas(D, vis),
      extra: `${mu('acento', 'En riesgo')}${mu('pend', 'Con pendientes')}${mu('on', 'Listo')}${vis.size < D.clusters.length ? mu('gris', 'Fuera del filtro') : ''}<span class="mu"><i class="rombo"></i>Llegada o asistencia</span><span class="mu"><i class="rombo acento"></i>Asistencia sin ODS</span>${parada ? '<span class="mu"><i class="rombo gris"></i>Parada</span>' : ''}<span class="mu"><i class="hoy"></i>Hoy</span>` })}
    ${tarjetaTabla(c.v, d)}`;
}

// --- Asistencias cercanas -------------------------------------------------------------
function asistencias(c, d, f, F) {
  const porPlazo = F('plazo'), sinOds = F('sinods'), n = sinOds.filter(a => a.sin_ods).length;
  return `
    <div class="c12 mosaico cuatro">
      ${PLAZO.map((t, g) => { const k = porPlazo.filter(a => a.g === g).length; return cifra({ titulo: t, icono: 'calendario', valor: num(k), sufijo: k === 1 ? 'asistencia' : 'asistencias', sel: f.plazo === String(g), attr: filtra(TA, 'plazo', g),
        grafico: partida([{ valor: k, clase: g ? 'on' : 'acento', tip: `${t}: ${k}` }, { valor: porPlazo.length - k, clase: 'resto', tip: `Otros plazos: ${porPlazo.length - k}` }]) }); }).join('')}
      ${cifra({ titulo: 'Sin ODS', icono: 'doc', valor: num(n), sufijo: `de ${num(sinOds.length)}`, sel: !!f.sinods, attr: `data-a="tch" data-t="${TA}" data-k="sinods"`,
        grafico: partida([{ valor: n, clase: 'acento', tip: `Sin ODS: ${n}` }, { valor: sinOds.length - n, clase: 'on', tip: `Con ODS: ${sinOds.length - n}` }]), pie: `${mu('acento', 'Sin ODS')}${mu('on', 'Con ODS')}` })}
    </div>
    ${tarjetaTabla(c.v, d)}`;
}

// --- Equipos que faltan ---------------------------------------------------------------
// La búsqueda de la barra también deja aquí solo lo que coincide.
function sinEntregar(D, q) {
  let antes = '';
  const ps = plano(q).trim().split(/\s+/).filter(Boolean), xs = D.faltan.filter(x => { const t = plano(`${x.loc} ${x.nombre} ${x.taladro} ${x.eq} ${x.pozo} ${x.est} ${x.prov}`); return ps.every(p => t.includes(p)); });
  const filas = xs.map(x => {
    const grupo = `${x.loc}|${x.taladro}`, primera = grupo !== antes; antes = grupo;
    return `<tr${x.ci >= 0 ? ` class="clic" ${abre(x.ci, 'req')}` : ''}><td>${primera ? `<b>${h(x.loc)}</b>${bl(tal(x.taladro))}` : ''}</td><td>${primera ? `${h(fechaCorta(x.ini))}${bl(x.d == null ? '' : x.d <= 0 ? 'taladro en sitio' : enDias(x.d))}` : ''}</td>
      <td class="ancha">${h(x.eq)}${bl(h(x.pozo))}</td><td>${ins(FALTA[x.est] || 'sin', x.est)}</td><td>${v(x.prov)}</td></tr>`;
  });
  return tarjeta({ ancho: 'c12', titulo: 'Equipos de la ruta sin entregar', icono: 'ruta',
    extra: `<span class="eti">${ps.length ? `${num(xs.length)} de ` : ''}${plural(D.faltan.length, 'equipo', 'equipos')} en los clústeres de la ventana</span><button class="btn mini" ${abre('bodega', 'lista')}>${ico('caja')}En bodega · ${num(D.bodega.length)}</button>`,
    cuerpo: filas.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Clúster · taladro</th><th>Entrada del taladro</th><th>Equipo</th><th>Estado</th><th>Proveedor / nota</th></tr></thead><tbody>${filas.join('')}</tbody></table></div>`
      : nada(D.faltan.length ? 'Sin resultados' : 'Todos los equipos de la ruta de estos clústeres están entregados o en bodega') });
}
function equipos(c, d, f, F) {
  const base = F('g');
  return `
    <div class="c12 mosaico cuatro">
      ${LLEGA.map((t, g) => { const k = base.filter(l => l.g === g).length; return cifra({ titulo: t, icono: g ? 'calendario' : 'alerta', valor: num(k), sufijo: `de ${num(base.length)}`, sel: f.g === String(g), attr: filtra(TL, 'g', g),
        grafico: partida([{ valor: k, clase: g ? 'on' : 'acento', tip: `${t}: ${k}` }, { valor: base.length - k, clase: 'resto', tip: `Los demás: ${base.length - k}` }]), pie: '<span>equipos mayores</span>' }); }).join('')}
    </div>
    ${tarjetaTabla(c.v, d)}
    ${sinEntregar(c.D, estadoTabla(c.v, TL).q)}`;
}

export function vista(c) {
  const D = c.D, tab = ['ats', 'equipos'].includes(c.e.tab) ? c.e.tab : 'clusters';
  const d = tab === 'ats' ? defAt(c) : tab === 'equipos' ? defLleg(c) : defCl(c), f = estadoTabla(c.v, d.id).f, F = (...salvo) => filtrar(c.v, d, salvo);
  return `${pestanas('tab', tab, [['clusters', 'Clústeres', D.clusters.length], ['ats', 'Asistencias cercanas', D.ats.length], ['equipos', 'Equipos que faltan', D.faltan.length + D.llegadas.length]])}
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
      ['Etapa y lo que falta', a => `${insEtapa(a.etapa)}${bl(h(String(a.falta || '').replace(/^[✔✓]\s*/, '')))}${bl(h(a.mot), /^al día$/i.test(a.mot || '') ? '' : 'mal')}${bl(`Resp.: ${v(a.resp)} · informe final ${v(a.inff)} · acta de cierre ${v(a.acta)}`)}`, 'ancha'],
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
function fichaFuentes(D) {
  const F = D.meta.fuentes;
  return ventana({ titulo: 'Fuentes y reglas', sub: `Generado el ${fechaHora(D.meta.generado)} con los datos publicados de los tableros`, cuerpo: cuerpoV(`
    ${datos([['Corte', h(fechaCorta(D.meta.hoy))], ['Ventana hasta', h(fechaCorta(D.meta.fin))], ['Fechas de entrada (RyC)', h(F.ruta)], ['Equipos (ruta de construcción)', h(F.ruta_eq)], ['Tracking', h(fechaHora(F.tracking))], ['Inventarios', h(fechaHora(F.inventarios))], ['Control de asistencias técnicas', h(fechaHora(F.asistencias))], ['Consolidado QA', h(fechaHora(F.qa))],
      ['Certificados, HC1 y AC1', 'Control de dossiers'], ['Garantías', 'Seguimiento de garantías']])}
    <section class="fd-g"><h3>Estado de un clúster</h3><dl class="pan-reg">${[2, 1, 0].map(n => `<div><dt>${insNivel(n)}</dt><dd>${h(REGLA[n])}</dd></div>`).join('')}</dl></section>
    <section class="fd-g"><h3>Equipos de la ruta</h3><p class="fichas">${['entregado', 'bodega', 'odb', 'comprar', ''].map(insReq).join('')}</p></section>`) });
}
export const ficha = (d, c) => d.tipo === 'lista' ? fichaBodega(c.D) : d.tipo === 'info' ? fichaFuentes(c.D) : fichaCluster(d, c);

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  va: (d, c) => { c.e.tab = d.tab; if (d.t) c.tabla(d.t, e => ({ f: { ...e.f, [d.k]: d.val } }), true); else c.pintar(); },
};