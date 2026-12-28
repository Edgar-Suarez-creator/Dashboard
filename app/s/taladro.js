// Taladros: el RyC de Planeación, la ruta de Construcción y la comparación entre los dos. Lee DATA y RUTA de la página publicada.
// Inventario de funciones que cumple: inventario/03_timeline_taladro.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles, series } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, gantt, fechaCorta, mesCorto, diasEntre, masDias, plural, porc, pon, alterna, abre, boton, MESES } from '../comun.js';

export const estilos = true;
const TY = 'taladro-ryc', TR = 'taladro-ruta', TP = 'taladro-pz', TC = 'taladro-cl';
const eti = () => document.getElementById('vista').clientWidth <= 672 ? 132 : 220;   // ancho de la columna de rótulos de `gantt` (estilo.css lo reduce en un teléfono)

// El color es solo estado: negro = en curso · gris = ya pasó · borde = lo que viene · naranja = lo que pide atención (tarde, sin llegar o sin comprar).
// Los taladros y los tipos de evento se distinguen por posición, rótulo y alto de la barra.
export const EV = { MOV: ['Movilización', '', 'ruta'], PERF: ['Perforación', 'Perf', 'llave'], COMP: ['Completamiento', '', 'visto'], CONX: ['Conexionado', 'Conex', 'rayo'], OTRO: ['Otro', '', 'info'] };
export const EST = { ejecutado: ['Ejecutado', 'gris', 'e-ELEGIBLE', 'ok', 'Real'], curso: ['En curso', '', 'e-INDETERMINADA', 'reloj', 'Real, en curso'], proyectado: ['Proyectado', 'suave', 'e-DUPLICADA', 'calendario', 'Proyectado'] };
export const ESTC = { done: ['Terminado', 'gris', 'e-ELEGIBLE', 'ok'], live: ['En ejecución', '', 'e-INDETERMINADA', 'reloj'], next: ['Próximo', 'suave', 'e-DUPLICADA', 'calendario'] };
// Estado del equipo en la ruta de Construcción: nombre, tipo de barra, muestra e icono.
export const ST = { entregado: ['Entregado al contratista', '', 'on', 'visto'], bodega: ['En bodega Caño Sur', 'gris', 'gris', 'caja'], odb: ['Con ODB sin llegar a campo', 'acento', 'acento', 'reloj'], comprar: ['Pendiente comprar', 'pend', 'pend', 'moneda'], sd: ['Sin estado', 'suave', 'resto', 'info'] };
// Resultado de comparar un pozo entre las dos rutas.
export const CS = { ok: ['Coincide', 'gris', 'gris', 'Coincide'], tarde: ['Construcción más tarde', 'acento', 'acento', 'Más tarde'], temprano: ['Construcción más temprano', '', 'on', 'Más temprano'], tal: ['Taladro distinto', 'pend', 'pend', 'Taladro distinto'], soloR: ['Solo en RyC', 'suave', 'resto', 'Solo en RyC'], soloC: ['Solo en Construcción', 'suave', 'resto', 'Solo en Construcción'] };
// Entrada de vendors: días antes de la primera perforación del clúster.
export const VEND = [['Hitachi · transformador SDT', 14], ['Schneider · control CCP', 10], ['Schneider · control SCC', 7], ['Slacol · variador SUT/VDF', 4]];
const MODS = [['ECU17049', 'M3'], ['ECU21212', 'M4'], ['ECU24091', 'M5']];
const ORD = ['PW147', 'PW157', 'T645'];
const ZY = [['5', 'Mes'], ['9', 'Quincena'], ['16', 'Semana']], ZR = [['3', 'Mes'], ['6', 'Quincena'], ['12', 'Semana']];
export const TOL = [['0', '0 días'], ['2', '± 2 días'], ['5', '± 5 días'], ['7', '± 7 días']];

// --- Texto, fechas y llaves ------------------------------------------------------
const frase = s => { s = String(s || '').trim(); return s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : ''; };
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const dia = iso => iso ? `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}` : '—';                        // 23 dic
const rango = (a, b) => !a || !b ? '—' : `${a.slice(0, 4) === b.slice(0, 4) ? dia(a) : fechaCorta(a)} → ${fechaCorta(b)}`;
const signo = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
const sigMes = m => +m.slice(5, 7) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5, 7) + 1).padStart(2, '0')}`;
const mesesDe = (a, b) => { const ms = []; for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = sigMes(m)) ms.push(m); return ms; };
const porIni = (a, b) => String(a.ini).localeCompare(String(b.ini));
const ordenTal = k => { const i = ORD.indexOf(k); return i < 0 ? ORD.length : i; };
const porTal = (a, b) => ordenTal(a) - ordenTal(b) || String(a).localeCompare(String(b), 'es');
// La búsqueda de la barra parte la consulta por espacios: el texto se ofrece también sin espacios ni guiones, para que «CASE 384» encuentre «CASE-384».
const amplio = s => { s = String(s || ''); return `${s} ${s.replace(/[\s-]+/g, '')} ${s.replace(/\s+/g, '-')} ${s.replace(/-+/g, ' ')}`; };
const tipoEv = e => { const s = String(e || '').toUpperCase(); return s.startsWith('MOVIL') ? 'MOV' : s.startsWith('PERFOR') ? 'PERF' : s.startsWith('COMPLET') ? 'COMP' : s.startsWith('CONEX') ? 'CONX' : 'OTRO'; };
export const nomEv = r => r.ek === 'OTRO' ? frase(r.evento) || 'Otro' : EV[r.ek][0];
const est = e => EST[e] || [frase(e) || 'Sin estado', 'suave', '', 'info', 'Fechas'];
const insEst = e => { const x = est(e); return `<span class="ins ${x[2]}">${ico(x[3])}${h(x[0])}</span>`; };
const modulo = cod => (MODS.find(m => new RegExp(m[0], 'i').test(cod || '')) || [0, ''])[1];
// El mismo taladro se llama distinto en cada fuente: «Petroworks 147 - 1500 HP» en el RyC y «TALADRO 1 PW 147» en Construcción.
const claveTal = s => { s = String(s || '').toUpperCase(); return /147/.test(s) ? 'PW147' : /157/.test(s) ? 'PW157' : /645/.test(s) ? 'T645' : s.replace(/\s+-\s+.*$/, '').trim() || 'SIN TALADRO'; };
const cortoPozo = p => String(p || '').replace(/CA[ÑN]O\s+SUR\s+ESTE\s*-?\s*/gi, '').replace(/CUMANDAY\s*-?\s*/gi, '').replace(/^[-·\s]+|[-·\s]+$/g, '').trim() || String(p || '');
export const cortoClu = s => String(s || '').split(' - ')[0].trim();
// Llave de un pozo para cruzar las dos rutas: «CAÑO SUR ESTE 0623H» y «CASE-623H-M4» son CASE-0623.
export const llave = s => { s = String(s || '').toUpperCase(); const pre = /CUMA/.test(s) ? 'CUMA' : /WDCS/.test(s) ? 'WDCS' : 'CASE', m = s.replace(/CAÑO SUR ESTE|CANO SUR ESTE|CUMANDAY|CUMA|CASE|WDCS/g, '').match(/(\d{2,4})/); return m ? `${pre}-${String(+m[1]).padStart(4, '0')}` : null; };
export const nomTal = (D, k) => D.tal[k] ? D.tal[k].n : frase(k);

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), D = constante(html, 'DATA'), R = constante(html, 'RUTA');
  const a = new Date(), hoy = `${a.getFullYear()}-${String(a.getMonth() + 1).padStart(2, '0')}-${String(a.getDate()).padStart(2, '0')}`;
  const ventana = D.ventana && D.ventana.length === 2 ? D.ventana : ['2026-07-01', '2027-08-31'], tal = {}, items = D.items || [];
  // RyC: un evento por fila
  items.forEach((r, i) => {
    const [n, hp] = String(r.taladro || 'Sin taladro').split(/\s+-\s+/), k = claveTal(r.taladro);
    tal[k] = tal[k] || { k, n, hp: hp || '' };
    r.ini = r.ini || r.fin || r.planInicio || ventana[0]; r.fin = r.fin || r.ini;
    Object.assign(r, { id: i, ek: tipoEv(r.evento), mod: modulo(r.codigoProyecta), tal: k, sp: cortoPozo(r.pozo), uwi: r.uwi || '', cluster: r.cluster || 'Sin clúster', pozo: r.pozo || '' });
    r.p30 = r.ek === 'PERF' && r.estado !== 'ejecutado' && diasEntre(hoy, r.ini) <= 30;
  });
  const tals = Object.values(tal).sort((x, y) => porTal(x.k, y.k));
  const mAct = String(D.actualizado || '').match(/^(\d{1,2})-([a-z]{3})-(\d{4})$/i), mesAct = mAct ? MESES.indexOf(mAct[2].toLowerCase()) : -1;
  // Ruta de construcción: clústeres, pozos y equipos eléctricos de cada taladro
  const clus = [], vacios = [];
  const rigs = (R.taladros || []).map((t, i) => {
    const m = String(t.taladro || '').match(/^(TALADRO\s*\d+)\s*(.*)$/i), k = claveTal(t.taladro), propio = m ? m[2].trim() : '';
    if (!tal[k]) tal[k] = { k, n: propio || frase(t.taladro) || `Taladro ${i + 1}`, hp: '' };
    const o = { k, n: tal[k].n, rot: m ? `${frase(m[1])}${propio ? ` · ${propio}` : ''}` : String(t.taladro || ''), cls: [], pzs: [], els: [] };
    o.cls = (t.clusters || []).map(c => { const x = { tipo: 'cl', t: o, id: clus.length, nombre: c.nombre || '', corto: cortoClu(c.nombre), ini: c.ini, fin: c.fin, mod: c.mod || '', nota: c.nota || '', pzs: [], els: [] }; clus.push(x); return x; });
    // Un nombre de clúster puede repetirse en la ruta: el pozo va al que lo contiene en fechas.
    const de = e => { const cs = o.cls.filter(c => c.nombre === e.cluster); return cs.find(c => c.ini <= e.ini && e.ini <= c.fin) || cs.find(c => c.ini <= e.fin && e.ini <= c.fin) || cs[0] || null; };
    const hijo = (e, tipo, nombre, lista) => { const cl = de(e), x = { tipo, t: o, nombre: nombre || '', ini: e.ini, fin: e.fin, cluster: e.cluster || '', cl, equipo: e.equipo || '', st: ST[e.estado] ? e.estado : 'sd', prov: e.prov || '' }; if (cl) cl[lista].push(x); return x; };
    o.pzs = (t.pozos || []).map(p => hijo(p, 'pz', p.pozo, 'pzs'));
    o.els = (t.electricos || []).map(e => hijo(e, 'el', e.equipo, 'els'));
    o.cls.forEach(c => { c._b = amplio(`${c.nombre} ${c.pzs.map(p => p.nombre).join(' ')}`); });
    o.pzs.forEach(p => { p._b = amplio(`${p.nombre} ${p.cluster}`); p._n = plano(amplio(p.nombre)); });
    o.els.forEach(e => { e._b = amplio(`${e.nombre} ${e.cluster}`); });
    if (!o.cls.length && !o.pzs.length && !o.els.length) vacios.push(frase(t.taladro));
    return o;
  }).filter(o => o.cls.length || o.pzs.length || o.els.length).sort((x, y) => porTal(x.k, y.k));
  // Comparación: cada pozo en el RyC (primera perforación → último completamiento) y en Construcción (su barra en la ruta)
  const RY = {}, RU = {};
  items.forEach(r => {
    const k = llave(r.pozo); if (!k) return;
    const o = RY[k] || (RY[k] = { k, pozo: r.pozo, cluster: r.cluster, tal: r.tal, ini: null, fin: null, pf: null });
    if (r.ek === 'PERF') { if (!o.ini || r.ini < o.ini) { o.ini = r.ini; o.id = r.id; } if (!o.pf || r.fin > o.pf) o.pf = r.fin; }
    if (r.ek === 'COMP' && (!o.fin || r.fin > o.fin)) o.fin = r.fin;
  });
  Object.values(RY).forEach(o => { if (!o.ini) delete RY[o.k]; else o.fin = o.fin || o.pf; });
  rigs.forEach(t => t.pzs.forEach(p => { const k = llave(p.nombre); if (k && !RU[k]) RU[k] = { k, pozo: p.nombre, cluster: p.cluster, tal: t.k, ini: p.ini, fin: p.fin, equipo: p.equipo, st: p.st, cl: p.cl ? p.cl.id : null }; }));
  return {
    corte: D.corte, fuente: D.fuente || '', act: mesAct >= 0 ? fechaCorta(`${mAct[3]}-${String(mesAct + 1).padStart(2, '0')}-${mAct[1].padStart(2, '0')}`) : D.actualizado || fechaCorta(hoy),
    ventana, hoy, items, tal, tals, RY, RU, cmp: {},
    deTal: Object.fromEntries(tals.map(t => [t.k, items.filter(r => r.tal === t.k).sort(porIni)])),
    mods: MODS.filter(m => items.some(r => r.mod === m[1])).map(m => [m[1], `${m[1]} · ${m[0]}`]),
    evs: Object.keys(EV).filter(k => items.some(r => r.ek === k)),   // «Conexionado» solo sale si los datos traen eventos de ese tipo
    clus: opciones(items, r => r.cluster),
    ruta: { fuente: R.fuente || '', version: R.version || '', hoja: R.hoja || '', rango: R.rango || [ventana[0], ventana[1]], rigs, clus, vacios, todo: rigs.flatMap(t => [...t.cls, ...t.pzs, ...t.els]) },
  };
}

export const cabecera = c => {
  const D = c.D, R = D.ruta, tab = c.e.tab || 'ryc';
  const ryc = `<span class="eti" data-tip="${h(`Planeación Andina-Oriente · ${D.fuente}`)}">${ico('reloj')}Corte RyC ${h(fechaCorta(D.corte))} · actualizado ${h(D.act)}</span>`;
  const ruta = `<span class="eti" data-tip="${h(`Construcción · ${R.fuente} · hoja ${R.hoja} · fechas de la celda combinada de cada bloque y estado según el color de la hoja${R.vacios.length ? ` · sin clústeres ni pozos: ${R.vacios.join(', ')}` : ''}`)}">${ico('ruta')}Ruta de construcción ${h(R.version)}</span>`;
  return tab === 'cmp' ? ryc + ruta : tab === 'ruta' ? ruta : ryc;
};

// --- Línea de tiempo: lo que `gantt` no trae -------------------------------------------
// La caja guarda con qué escala y desde qué fecha se pintó, para que `despues` reponga el desplazamiento.
const caja = (id, html, { px, desde, ir, frac = 0, q = '' }) => `<div class="tl-g" data-g="${id}" data-px="${px}" data-desde="${desde}" data-ir="${ir}" data-frac="${frac}" data-q="${h(q)}">${html}</div>`;
// Capas de fondo sobre toda la altura: una línea por inicio de mes y las zonas que quedan fuera de una ventana.
const capas = (html, extra) => html.replace('<div class="gg-l">', `<div class="gg-l">${extra}`);
const lineasMes = (desde, hasta, px) => mesesDe(desde, hasta).map(m => `${m}-01`).filter(f => f > desde).map(f => `<u class="tl-mes" style="left:${diasEntre(desde, f) * px}px"></u>`).join('');
// Fila con el día de cada lunes (con poca escala, solo el primer lunes del mes).
function semanas(desde, hasta, px) {
  const bs = []; let mes = '';
  for (let d = masDias(desde, (8 - new Date(`${desde}T00:00:00Z`).getUTCDay()) % 7); d <= hasta; d = masDias(d, 7)) {
    if (px < 9 && d.slice(0, 7) === mes) continue;
    mes = d.slice(0, 7); bs.push({ ini: d, fin: d, texto: String(+d.slice(8, 10)) });
  }
  return { etiqueta: 'Clúster · pozo', sub: 'Próximo evento', clase: 'tl-sem', barras: bs };
}
const controles = (kz, z, ops, hoyF, frac, antes = '', medio = '') => `${antes}${selector(kz, z, ops)}<span class="sel-c">${medio}<button class="chip" data-a="hoy" data-f="${hoyF}" data-frac="${frac}">${ico('calendario')}Hoy</button></span>`;
const leyenda = (...xs) => `<p class="tl-ley">${xs.join('')}</p>`;
const muestra = (clase, t) => `<span class="mu"><i class="${clase}"></i>${h(t)}</span>`;

// --- RyC -----------------------------------------------------------------------
const defRyc = c => {
  const D = c.D;
  return { id: TY, cosa: 'eventos', filas: D.items, sinBarra: true,
    filtros: [
      { k: 'mod', t: 'Módulo', ops: D.mods, test: (r, x) => r.mod === x },
      { k: 'tal', t: 'Taladro', ops: D.tals.map(t => [t.k, t.hp ? `${t.n} · ${t.hp}` : t.n]), test: (r, x) => r.tal === x },
      { k: 'cl', t: 'Clúster', ops: D.clus, test: (r, x) => r.cluster === x },
      { k: 'ev', t: 'Evento', ops: D.evs.map(k => [k, EV[k][0]]), test: (r, x) => r.ek === x },
      { k: 'est', t: 'Estado', ops: Object.keys(EST).map(k => [k, EST[k][0]]), test: (r, x) => r.estado === x },
      { k: 'p30', t: 'Perforaciones en 30 días', oculto: true, ops: [['true', 'Perforaciones en 30 días']], test: r => r.p30 },
      { k: 'tarde', t: 'Después del plan', oculto: true, ops: [['true', 'Después del plan']], test: r => r.estado === 'ejecutado' && r.desvPlan > 0 },
      { k: 'mes', t: 'Mes', oculto: true, ops: mesesDe(...D.ventana).map(m => [m, mesCorto(m)]), test: (r, x) => r.ek === 'PERF' && r.ini.slice(0, 7) === x },
      { k: 'plan', t: 'Fin frente al plan', oculto: true, ops: PLAN.map(p => [p[0], p[1]]), test: (r, x) => planDe(r) === x },
    ],
    busca: r => `${r.pozo} ${r.sp} ${r.uwi}` };
};
// Clústeres por taladro: del primer al último evento, con su avance y su estado.
export function grupos(rows) {
  const m = new Map();
  rows.forEach(r => {
    const k = `${r.tal}|${r.cluster}`, g = m.get(k) || m.set(k, { key: k, tal: r.tal, cluster: r.cluster, rows: [], ini: r.ini, fin: r.fin, pozos: new Set(), mods: new Set() }).get(k);
    g.rows.push(r); if (r.ini < g.ini) g.ini = r.ini; if (r.fin > g.fin) g.fin = r.fin; if (r.pozo) g.pozos.add(r.pozo); if (r.mod) g.mods.add(r.mod);
  });
  return [...m.values()].map(g => {
    const n = g.rows.length, e = g.rows.filter(r => r.estado === 'ejecutado').length, cu = g.rows.filter(r => r.estado === 'curso').length;
    return { ...g, n, e, cu, pct: n ? (e + cu * .5) / n : 0, st: e === n ? 'done' : e || cu ? 'live' : 'next' };
  }).sort(porIni);
}
const tipClu = (g, D) => `${g.cluster} · ${nomTal(D, g.tal)} · ${plural(g.pozos.size, 'pozo', 'pozos')} · ${rango(g.ini, g.fin)} · ${ESTC[g.st][0]} · ${num(g.pct * 100)} % de avance`;
const tipEv = r => [`${nomEv(r)} · ${r.sp}`, `Clúster ${r.cluster}`, `${est(r.estado)[4]}: ${rango(r.ini, r.fin)}`, r.planInicio ? `Plan táctico: ${rango(r.planInicio, r.planFin || r.planInicio)}` : '', r.desvPlan != null ? `Fin frente al plan: ${signo(r.desvPlan)} días` : ''].filter(Boolean).join(' · ');

// --- Piezas de las tres pestañas ------------------------------------------------------
const ley = (...x) => `<span class="tl-le">${x.join('')}</span>`;
const alClic = (T, f, k, x) => ({ sel: String(f[k] ?? '') === String(x), attr: filtra(T, k, x) });
const resumenODetalle = c => selector('det', c.e.det === '1' ? '1' : '', [['', 'Por clúster'], ['1', 'Por pozo']]);
const enCuanto = (ini, fin, hoy) => ini > hoy ? `En ${plural(diasEntre(hoy, ini), 'día', 'días')}` : fin >= hoy ? 'En curso' : `Hace ${plural(diasEntre(fin, hoy), 'día', 'días')}`;
// Un evento sin ejecutar cuya fecha ya pasó: el RyC se cortó antes de hoy.
const cuandoRyc = (r, hoy) => r.estado !== 'ejecutado' && r.fin < hoy ? `Debía terminar hace ${plural(diasEntre(r.fin, hoy), 'día', 'días')}` : enCuanto(r.ini, r.fin, hoy);
const FASE = { done: 'gris', live: '', next: 'tl-prox' };   // carriles: gris ya pasó · negro ahora · borde lo que viene
// Nombre de un clúster dentro de su barra: completo si cabe, si no el número.
const cortoCarril = s => String(s).replace(/^AMPLIACION/i, 'Amp.').replace(/^APPRAISAL/i, 'App.').replace(/^EMBRUJO/i, 'Emb.').replace(/(CASE|CUMA|PAD)[\s-]*0*/i, '');
const enBarra = (s, ini, fin, a, b) => ({ texto: diasEntre(ini, fin) / Math.max(1, diasEntre(a, b)) * 100 < String(s).length ? cortoCarril(s) : s, corto: cortoCarril(s) });
const finMes = f => masDias(`${masDias(`${f.slice(0, 7)}-28`, 5).slice(0, 7)}-01`, -1);
// Columnas de un conteo por mes; un clic deja ese mes.
function porMes(meses, n, hoy, clic, uno, varios) {
  const v = meses.map(n), tope = Math.ceil(Math.max(4, ...v) / 4) * 4;
  return series(meses.map((m, i) => ({ etiqueta: MESES[+m.slice(5, 7) - 1], valor: v[i], tipo: m < hoy.slice(0, 7) ? 'gris' : '', ...clic(m), tip: `${mesCorto(m)}: ${plural(v[i], uno, varios)}` })), { tope, ticks: [0, 1, 2, 3, 4].map(i => i * tope / 4) });
}
// Barras desde un eje central: a la derecha Construcción va más tarde que el RyC y a la izquierda más temprano. item: {etiqueta, valor, tipo, texto, tip, sel, attr}
function desvios(items) {
  const tope = Math.max(1, ...items.map(i => Math.abs(i.valor)));
  return `<div class="gd tl-des">${items.map(i => `<div class="gd-f${i.sel ? ' sel' : ''}" ${i.attr} ${boton} data-tip="${h(i.tip)}"><span class="gb-e"><b>${h(i.etiqueta)}</b></span>
    <div class="gd-t">${i.valor ? `<i class="${i.valor > 0 ? 'sube' : 'baja'} ${i.tipo}" style="width:${(50 * Math.abs(i.valor) / tope).toFixed(2)}%"></i>` : ''}</div><span class="gb-v">${h(i.texto)}</span></div>`).join('')}</div>`;
}

// Línea de tiempo: taladro → clúster (se pliega) → pozo, con una barra por evento.
function ganttRyc(c, gs, f, q) {
  const D = c.D, [W0, W1] = D.ventana, px = +c.e.zy || 9, forz = !!(f.cl || f.ev || f.est || q), filas = [semanas(W0, W1, px)];
  const visto = (a, b) => (diasEntre(a < W0 ? W0 : a, b > W1 ? W1 : b) + 1) * px;
  const barraEv = r => { const w = visto(r.ini, r.fin), sig = EV[r.ek][1];
    return { ini: r.ini, fin: r.fin, tipo: `${est(r.estado)[1]} ev-${r.ek}`, texto: r.ek === 'OTRO' || sig ? (w >= 92 ? nomEv(r) : w >= 36 ? sig : '') : '', tip: tipEv(r), attr: abre(r.id) }; };
  D.tals.forEach(t => {
    const gt = gs.filter(g => g.tal === t.k); if (!gt.length) return;
    const rs = gt.flatMap(g => g.rows), ej = rs.filter(r => r.estado === 'ejecutado').length, n = k => rs.filter(r => r.ek === k).length, cerrado = !!c.e[`pt:${t.k}`];
    filas.push({ etiqueta: t.hp ? `${t.n} · ${t.hp}` : t.n, clase: `tl-tal tl-pl${cerrado ? '' : ' ab'}`, attr: pon(`pt:${t.k}`, cerrado ? '' : '1'),
      sub: `${plural(gt.length, 'clúster', 'clústeres')} · ${plural(new Set(rs.map(r => r.pozo)).size, 'pozo', 'pozos')} · ${plural(rs.length, 'evento', 'eventos')} · ${plural(ej, 'ejecutado', 'ejecutados')} (${porc(ej, rs.length)}) · ${Object.keys(EV).filter(k => n(k)).map(k => `${n(k)} de ${EV[k][0].toLowerCase()}`).join(' · ')}` });
    if (cerrado) return;
    gt.forEach(g => {
      const v = c.e[`ab:${g.key}`], abierto = forz || (v === '1' || v === '0' ? v === '1' : g.st !== 'done'), tog = forz ? '' : pon(`ab:${g.key}`, abierto ? '0' : '1');
      const base = g.rows.filter(r => r.ek === 'PERF').map(r => r.ini).sort()[0] || g.ini;
      filas.push({ etiqueta: g.cluster, sub: `${plural(g.pozos.size, 'pozo', 'pozos')} · ${ESTC[g.st][0]}`, nivel: 1, clase: `tl-clu tl-pl${abierto ? ' ab' : ''}`, attr: tog,
        barras: [{ ini: g.ini, fin: g.fin, tipo: ESTC[g.st][1], texto: `${rango(g.ini, g.fin)} · ${num(g.pct * 100)} %`, tip: tipClu(g, D), attr: tog }],
        hitos: c.e.vend ? VEND.map(([nombre, d]) => { const fv = masDias(base, -d); return { f: fv, tipo: fv < D.hoy ? 'gris' : 'acento', tip: `${nombre} · ${d} días antes de perforar · ${fechaCorta(fv)}` }; }) : [] });
      if (!abierto) return;
      const porPozo = new Map(); g.rows.forEach(r => (porPozo.get(r.pozo) || porPozo.set(r.pozo, []).get(r.pozo)).push(r));
      [...porPozo.values()].map(ev => ev.sort(porIni)).sort((x, y) => porIni(x[0], y[0])).forEach(ev => {
        const nx = ev.find(r => r.estado !== 'ejecutado');
        filas.push({ etiqueta: ev[0].sp, sub: nx ? `${nomEv(nx)} · ${dia(nx.ini)}` : 'Listo', nivel: 2, attr: `${abre(ev[0].id)} data-tip="${h(ev[0].pozo)}"`, barras: ev.map(barraEv) });
      });
    });
  });
  if (filas.length === 1) return nada('Sin eventos con este filtro');
  const html = gantt(filas, { desde: W0, hasta: W1, hoy: D.hoy, px, marcas: [{ f: D.corte, tip: `Corte RyC · ${fechaCorta(D.corte)}` }] });
  return caja('ryc', capas(html, lineasMes(W0, W1, px)), { px, desde: W0, ir: masDias(D.corte, -40) });
}

const PLAN = [['ok', 'A tiempo o antes', -1e9, 0], ['7', '1 a 7 días tarde', 1, 7], ['15', '8 a 15 días tarde', 8, 15], ['mas', 'Más de 15 días', 16, 1e9]];
const planDe = r => r.estado !== 'ejecutado' || r.desvPlan == null ? '' : PLAN.find(p => r.desvPlan >= p[2] && r.desvPlan <= p[3])[0];
const MU_EST = { ejecutado: 'gris', curso: 'on', proyectado: 'resto' };
// Lo que está en curso, luego lo que viene por fecha y al final lo ya ejecutado, de lo más reciente a lo más viejo.
const turno = (r, hoy) => { const n = diasEntre(hoy, r.ini); return r.estado === 'curso' ? n - 1e6 : r.estado === 'ejecutado' ? 1e6 - n : n; };

function vRyc(c) {
  const D = c.D, d = defRyc(c), e = estadoTabla(c.v, TY), f = e.f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), gs = grupos(x), gsc = grupos(F('cl')), det = c.e.det === '1';
  const perf = x.filter(r => r.ek === 'PERF'), hechos = perf.filter(r => r.estado === 'ejecutado').length, pozos = new Set(x.map(r => r.pozo)).size;
  const p30 = new Set(F('p30').filter(r => r.p30).map(r => r.pozo)).size, curso = F('est').filter(r => r.estado === 'curso').sort(porIni);
  const desv = F('tarde').filter(r => r.estado === 'ejecutado' && r.desvPlan != null), tarde = desv.filter(r => r.desvPlan > 0).length;
  const fm = F('mes').filter(r => r.ek === 'PERF'), fp = F('plan').filter(planDe), tals = D.tals.filter(t => gsc.some(g => g.tal === t.k));
  // Pozos de cada clúster que no ha terminado: listo si todo está ejecutado, en curso si ya empezó.
  const faltan = gsc.filter(g => g.st !== 'done').map(g => {
    const m = new Map(); g.rows.forEach(r => (m.get(r.pozo) || m.set(r.pozo, []).get(r.pozo)).push(r));
    const ps = [...m.values()], ok = ps.filter(p => p.every(r => r.estado === 'ejecutado')).length;
    return { g, n: ps.length, ok, cu: ps.filter(p => p.some(r => r.estado !== 'proyectado')).length - ok };
  });
  const tabla = { ...d, titulo: 'Próximas actividades por pozo', icono: 'lista', por: 10, orden: ['cuando', 1], fila: r => `class="clic" ${abre(r.id)}`, vacio: 'Sin eventos con este filtro', cols: [
    { k: 'ev', t: 'Evento', val: r => nomEv(r), html: r => `<button class="enl-f" ${abre(r.id)}>${h(nomEv(r))}</button><small class="bl">Pozo ${h(r.sp)}</small>` },
    { k: 'clu', t: 'Clúster', val: r => r.cluster, html: r => `${h(r.cluster)}<small class="bl">${h(nomTal(D, r.tal))}</small>` },
    { k: 'cuando', t: 'Fechas', val: r => turno(r, D.hoy), html: r => `<b>${h(rango(r.ini, r.fin))}</b><small class="bl">${cuandoRyc(r, D.hoy)}</small>` },
    { k: 'est', t: 'Estado', val: r => Object.keys(EST).indexOf(r.estado), html: r => mu(MU_EST[r.estado] || 'resto', est(r.estado)[0]) },
    { k: 'dv', t: 'Fin frente al plan', n: 1, val: r => r.desvPlan, html: r => r.desvPlan == null ? '—' : `<b class="${r.desvPlan > 0 ? 'mal' : ''}">${r.desvPlan ? `${signo(r.desvPlan)} ${Math.abs(r.desvPlan) === 1 ? 'día' : 'días'}` : 'En la fecha'}</b>` },
  ] };
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Pozos perforados', icono: 'llave', valor: num(hechos), sufijo: `de ${num(perf.length)}`, pie: `<span>${plural(pozos, 'pozo', 'pozos')} en ${plural(gs.length, 'clúster', 'clústeres')}</span>` })}
      ${cifra({ titulo: 'Perforaciones en 30 días', icono: 'calendario', valor: num(p30), sufijo: p30 === 1 ? 'pozo' : 'pozos', sel: !!f.p30, attr: `data-a="tch" data-t="${TY}" data-k="p30"`, tip: 'Pozos con una perforación sin ejecutar que inicia a más tardar en 30 días', pie: `<span>Hasta el ${h(fechaCorta(masDias(D.hoy, 30)))}</span>` })}
      ${cifra({ titulo: 'Finalizados después del plan', icono: 'alerta', valor: num(tarde), sufijo: `de ${num(desv.length)}`, sel: !!f.tarde, attr: `data-a="tch" data-t="${TY}" data-k="tarde"`, tip: 'Eventos ejecutados que terminaron después del plan táctico, entre los que tienen fecha de plan', pie: '<span>Eventos con fecha de plan</span>' })}
      ${cifra({ titulo: 'En curso', icono: 'reloj', valor: num(curso.length), sufijo: curso.length === 1 ? 'evento' : 'eventos', ...alClic(TY, f, 'est', 'curso'), tip: curso.map(r => `${nomTal(D, r.tal)}: ${nomEv(r)} ${r.sp} hasta ${dia(r.fin)}`).join(' · '), pie: `<span>Al corte del ${h(fechaCorta(D.corte))}</span>` })}
    </div>
    ${tarjeta({ titulo: 'Ruta de taladros', icono: 'calendario',
      extra: `${det ? '' : ley(mu('gris', 'Terminado'), mu('on', 'En ejecución'), mu('resto', 'Próximo'))}${resumenODetalle(c)}${det ? controles('zy', String(+c.e.zy || 9), ZY, masDias(D.hoy, -35), 0, `<span class="sel-c"><button class="chip" aria-pressed="${!!c.e.vend}" ${alterna('vend')} data-tip="Entrada de vendors antes de la primera perforación del clúster">Vendors</button></span>`,
        `<button class="chip" data-a="todos" data-v="1" data-tip="Desplegar los clústeres">${ico('abajo')}Desplegar</button><button class="chip" data-a="todos" data-v="0" data-tip="Plegar los clústeres">${ico('arriba')}Plegar</button>`) : ''}`,
      cuerpo: det ? `${ganttRyc(c, gs, f, e.q)}${leyenda(mu('gris', 'Ejecutado'), mu('on', 'En curso'), mu('resto', 'Proyectado'), muestra('gris h1', 'Movilización'), muestra('gris', 'Perforación'), muestra('gris h2', 'Completamiento'),
        D.evs.includes('CONX') ? muestra('gris', 'Conexionado') : '', muestra('lin', 'Hoy'), muestra('lin marca', 'Corte RyC'), c.e.vend ? `${muestra('rombo acento', 'Vendor por entrar')}${muestra('rombo gris', 'Vendor con fecha pasada')}` : '')}`
        : tals.length ? carriles(tals.map(t => ({ etiqueta: t.n, barras: gsc.filter(g => g.tal === t.k).map(g => ({ ini: g.ini, fin: g.fin, ...enBarra(g.cluster, g.ini, g.fin, ...D.ventana), tipo: FASE[g.st], ...alClic(TY, f, 'cl', g.cluster), tip: tipClu(g, D) })) })), { desde: D.ventana[0], hasta: D.ventana[1], hoy: D.hoy }) : nada('Sin eventos con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Pozos pendientes por clúster', icono: 'ruta', extra: ley(mu('gris', 'Listos'), mu('on', 'En curso'), mu('resto', 'Por empezar')),
      cuerpo: faltan.length ? barras(faltan.map(i => ({ etiqueta: i.g.cluster, sub: dia(i.g.ini), valor: i.n, partes: [{ valor: i.ok, tipo: 'gris' }, { valor: i.cu }, { valor: i.n - i.ok - i.cu, tipo: 'tl-prox' }], html: `<b>${num(i.n - i.ok)}</b>`, ...alClic(TY, f, 'cl', i.g.cluster), tip: `${tipClu(i.g, D)} · ${num(i.ok)} listos · ${num(i.cu)} en curso` }))) : nada('Todos los clústeres terminaron') })}
    <div class="c5 tl-col">${tarjeta({ ancho: '', titulo: 'Perforaciones por mes', icono: 'grafico', extra: ley(mu('gris', 'Meses pasados'), mu('on', 'Este mes y los que vienen')), cuerpo: porMes(mesesDe(...D.ventana), m => fm.filter(r => r.ini.slice(0, 7) === m).length, D.hoy, m => alClic(TY, f, 'mes', m), 'perforación', 'perforaciones') })}
    ${tarjeta({ ancho: '', titulo: 'Cumplimiento del plan', icono: 'reloj', extra: ley(mu('on', 'Eventos a tiempo'), mu('acento', 'Tarde')),
      cuerpo: fp.length ? barras(PLAN.map(p => { const n = fp.filter(r => planDe(r) === p[0]).length; return { etiqueta: p[1], valor: n, texto: num(n), tipo: p[0] === 'ok' ? '' : 'acento', ...alClic(TY, f, 'plan', p[0]), tip: `${p[1]}: ${plural(n, 'evento', 'eventos')} de ${num(fp.length)}` }; })) : nada('Sin eventos ejecutados con fecha de plan') })}</div>
    ${tarjetaTabla(c.v, tabla)}
  </div>`;
}

// --- Ruta de construcción ---------------------------------------------------------
const defRuta = c => {
  const R = c.D.ruta, mods = [...new Set(R.clus.map(k => k.mod).filter(Boolean))].sort();
  return { id: TR, cosa: 'pozos, clústeres y equipos', filas: R.todo, sinBarra: true,
    filtros: [
      { k: 'tal', t: 'Taladro', ops: R.rigs.map(t => [t.k, t.n]), test: (r, x) => r.t.k === x },
      { k: 'mod', t: 'Módulo', ops: mods.map(m => [m, m]), test: (r, x) => (r.tipo === 'cl' ? r.mod : r.cl ? r.cl.mod : '') === x },
      { k: 'est', t: 'Estado', ops: Object.keys(ST).map(k => [k, ST[k][0]]), test: (r, x) => r.tipo === 'cl' ? r.pzs.some(p => p.st === x) || r.els.some(p => p.st === x) : r.st === x },
      { k: 'cl', t: 'Clúster', ops: R.clus.filter(k => k.fin >= c.D.hoy).sort(porIni).map(k => [String(k.id), k.corto]), nombre: k => (R.clus[+k] || {}).corto || k, test: (r, x) => String(r.tipo === 'cl' ? r.id : r.cl ? r.cl.id : '') === String(x) },
      { k: 'tipo', t: 'Equipo', ops: [['pz', 'De pozo: skid o VFD'], ['el', 'CCP, trafo o TBT']], test: (r, x) => r.tipo === 'cl' ? (x === 'pz' ? r.pzs : r.els).length > 0 : r.tipo === x },
    ],
    busca: r => r._b };
};
const tipRuta = r => r.tipo === 'cl'
  ? [r.nombre, r.t.n, `${rango(r.ini, r.fin)} · ${r.mod || 'sin módulo'}`, `${plural(r.pzs.length, 'pozo', 'pozos')}${r.pzs.length ? `: ${r.pzs.map(p => p.nombre).join(', ')}` : ''}`, r.els.length ? `Eléctrico: ${r.els.map(e => `${e.nombre} (${ST[e.st][0]})`).join(' · ')}` : '', r.nota ? `Nota: ${r.nota}` : ''].filter(Boolean).join(' · ')
  : [r.nombre, r.t.n, `${rango(r.ini, r.fin)} · ${plural(diasEntre(r.ini, r.fin) + 1, 'día', 'días')}`, `Clúster: ${r.cluster || '—'}`, r.tipo === 'pz' ? `Equipo: ${r.equipo || '—'}` : '', `Estado: ${ST[r.st][0]}`, r.prov ? `ODB / proveedor: ${r.prov}` : ''].filter(Boolean).join(' · ');

function ganttRuta(c, x, q) {
  const D = c.D, R = D.ruta, hoy = D.hoy, px = +c.e.zr || 6, modo = c.e.desde || 'hoy', partes = plano(q).trim().split(/\s+/).filter(Boolean);
  const mesAntes = +hoy.slice(5, 7) === 1 ? `${+hoy.slice(0, 4) - 1}-12-01` : `${hoy.slice(0, 4)}-${String(+hoy.slice(5, 7) - 1).padStart(2, '0')}-01`;
  const desde = modo === 'todo' ? R.rango[0] : modo === '2026' ? '2026-01-01' : mesAntes, hasta = R.rango[1] > desde ? R.rango[1] : masDias(desde, 365);
  const ve = r => r.ini && r.fin && r.fin >= desde, filas = [];
  const barra = (r, tipo, t) => ({ ini: r.ini, fin: r.fin, tipo, texto: t, tip: tipRuta(r), attr: r.tipo === 'cl' ? abre(r.id, 'rcl') : r.cl ? abre(r.cl.id, 'rcl') : '' });
  R.rigs.forEach(t => {
    const de = tipo => x.filter(r => r.t === t && r.tipo === tipo && ve(r)), cls = de('cl'), pzs = de('pz'), els = de('el');
    if (!cls.length && !pzs.length && !els.length) return;
    filas.push({ etiqueta: t.n, sub: `${t.rot ? `${t.rot} · ` : ''}${plural(pzs.length, 'pozo', 'pozos')} · ${plural(cls.length, 'clúster', 'clústeres')}`, clase: 'tl-tal' },
      { etiqueta: 'Clústeres', sub: 'Contratista', nivel: 1, barras: cls.map(r => barra(r, 'suave', r.mod && !new RegExp(`\\b${r.mod}\\b`, 'i').test(r.nombre) ? `${r.mod} · ${r.nombre}` : r.nombre)) },
      { etiqueta: 'Pozos', sub: 'Equipo: skid o VFD', nivel: 1, barras: pzs.map(r => barra(r, `${ST[r.st][1]}${partes.length && partes.every(p => r._n.includes(p)) ? ' tl-hit' : ''}`, r.nombre.replace(/^(POZO\s+)?(CASE[\s-]*)?/i, '').replace(/-M\d$/i, ''))) },
      { etiqueta: 'CCP, trafo y TBT', sub: 'Equipo eléctrico', nivel: 1, barras: els.map(r => barra(r, ST[r.st][1], r.nombre)) });
  });
  if (!filas.length) return nada('Sin elementos de la ruta con este filtro');
  return caja('ruta', capas(gantt(filas, { desde, hasta, hoy, px }), lineasMes(desde, hasta, px)), { px, desde, ir: hoy, frac: .15, q: partes.join(' ') });
}

const FALTA = r => r.st === 'odb' || r.st === 'comprar';
function vRuta(c) {
  const D = c.D, R = D.ruta, d = defRuta(c), e = estadoTabla(c.v, TR), f = e.f, F = (...salvo) => filtrar(c.v, d, salvo), hoy = D.hoy, x = F(), det = c.e.det === '1', modo = c.e.desde || 'hoy';
  const fut = rs => rs.filter(r => r.fin >= hoy), xf = fut(x), P = xf.filter(r => r.tipo === 'pz'), C = xf.filter(r => r.tipo === 'cl'), eq = fut(F('est')).filter(r => r.tipo !== 'cl'), prox = C.filter(k => k.ini > hoy).sort(porIni)[0];
  const cls = fut(F('cl')).filter(r => r.tipo === 'cl').sort(porIni), de = k => [...k.pzs, ...k.els].filter(r => r.fin >= hoy && (!f.est || r.st === f.est) && (!f.tipo || r.tipo === f.tipo)), meses = mesesDe(hoy, R.rango[1] > hoy ? R.rango[1] : hoy);
  const falta = cls.map(k => { const rs = de(k); return { k, a: rs.filter(r => r.st === 'comprar').length, b: rs.filter(r => r.st === 'odb').length }; }).filter(i => i.a + i.b), rigs = R.rigs.filter(t => cls.some(k => k.t === t));
  const cual = (k, titulo, icono) => { const mios = eq.filter(r => r.st === k), np = mios.filter(r => r.tipo === 'pz').length;
    return cifra({ titulo, icono, valor: num(mios.length), sufijo: mios.length === 1 ? 'equipo' : 'equipos', ...alClic(TR, f, 'est', k), tip: `${ST[k][0]}: equipos de pozo y CCP, trafo o TBT con fin desde hoy`, pie: `<span>${num(np)} de pozo · ${num(mios.length - np)} CCP, trafo o TBT</span>` }); };
  const desde = masDias(hoy, -30), hasta = finMes(cls.reduce((m, k) => k.fin > m ? k.fin : m, masDias(hoy, 120)));
  const urge = r => { const n = diasEntre(hoy, r.ini); return r.fin < hoy ? 1e7 - n : FALTA(r) ? n : 1e5 + n; };   // primero lo que falta, por fecha
  const tabla = { ...d, cosa: 'equipos', titulo: 'Equipos requeridos por la ruta', icono: 'caja', filas: R.todo.filter(r => r.tipo !== 'cl'), por: 10, orden: ['cuando', 1], fila: r => r.cl ? `class="clic" ${abre(r.cl.id, 'rcl')}` : '', vacio: 'Sin equipos con este filtro', cols: [
    { k: 'eq', t: 'Equipo', clase: 'ancha', val: r => r.tipo === 'pz' ? r.equipo : r.nombre, html: r => `<button class="enl-f" ${r.cl ? abre(r.cl.id, 'rcl') : ''}>${h((r.tipo === 'pz' ? r.equipo : r.nombre) || 'Sin equipo asignado')}</button><small class="bl">${r.tipo === 'pz' ? `Pozo ${h(r.nombre)}` : 'CCP, trafo o TBT'}</small>` },
    { k: 'clu', t: 'Clúster', val: r => r.cl && r.cl.corto, html: r => `${h(r.cl ? r.cl.corto : '—')}<small class="bl">${h(r.t.n)}</small>` },
    { k: 'cuando', t: 'Fecha requerida', val: urge, html: r => `<b>${h(fechaCorta(r.ini))}</b><small class="bl">${enCuanto(r.ini, r.fin, hoy)}</small>` },
    { k: 'st', t: 'Estado', val: r => Object.keys(ST).indexOf(r.st), html: r => `${mu(ST[r.st][2], ST[r.st][0])}${r.prov ? `<small class="bl">${h(r.prov)}</small>` : ''}` },
  ] };
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Pozos por perforar', icono: 'llave', valor: num(P.length), pie: `<span>Hasta el ${h(fechaCorta(R.rango[1]))}</span>` })}
      ${cifra({ titulo: 'Clústeres por perforar', icono: 'ruta', valor: num(C.length), pie: prox ? `<span>Sigue ${h(prox.corto)} · ${h(dia(prox.ini))}</span>` : '<span>Ninguno por empezar</span>', attr: prox ? abre(prox.id, 'rcl') : '' })}
      ${cual('odb', 'Con ODB sin llegar', 'reloj')}
      ${cual('comprar', 'Pendiente comprar', 'moneda')}
    </div>
    ${tarjeta({ titulo: 'Ruta de construcción', icono: 'calendario',
      extra: `${det ? '' : ley(mu('acento', 'Con equipos pendientes'), mu('on', 'Equipos listos'))}${resumenODetalle(c)}${det ? controles('zr', String(+c.e.zr || 6), ZR, hoy, .15, `<select class="loc" data-k="desde" aria-label="Desde">${[['hoy', 'Desde un mes antes de hoy'], ['2026', 'Desde el inicio de 2026'], ['todo', `Toda la ruta (${R.rango[0].slice(0, 4)})`]].map(([v, t]) => `<option value="${v}"${v === modo ? ' selected' : ''}>${h(t)}</option>`).join('')}</select>`) : ''}`,
      cuerpo: det ? `${ganttRuta(c, x, e.q)}${leyenda(...Object.keys(ST).map(k => mu(ST[k][2], ST[k][0])), muestra('lin', 'Hoy'))}`
        : rigs.length ? carriles(rigs.map(t => ({ etiqueta: t.n, barras: cls.filter(k => k.t === t).map(k => { const n = de(k).filter(FALTA).length;
          return { ini: k.ini, fin: k.fin, ...enBarra(k.corto, k.ini, k.fin, desde, hasta), tipo: n ? 'acento' : '', ...alClic(TR, f, 'cl', k.id), tip: `${k.nombre} · ${rango(k.ini, k.fin)} · ${plural(k.pzs.length, 'pozo', 'pozos')} · ${n ? `${plural(n, 'equipo', 'equipos')} sin llegar o sin comprar` : 'ningún equipo sin llegar'}` }; }) })), { desde, hasta, hoy }) : nada('Ningún clúster por perforar con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Equipos pendientes por clúster', icono: 'alerta', extra: ley(mu('acento', 'Sin comprar'), mu('pend', 'Con ODB sin llegar')),
      cuerpo: falta.length ? barras(falta.map(i => ({ etiqueta: i.k.corto, sub: dia(i.k.ini), valor: i.a + i.b, partes: [{ valor: i.a, tipo: 'acento' }, { valor: i.b, tipo: 'suave' }], texto: num(i.a + i.b), ...alClic(TR, f, 'cl', i.k.id), tip: `${i.k.nombre}: ${num(i.a)} sin comprar · ${num(i.b)} con ODB sin llegar · empieza el ${fechaCorta(i.k.ini)}` }))) : nada('Sin equipos pendientes con este filtro') })}
    ${tarjeta({ ancho: 'c5', titulo: 'Estado de los equipos', icono: 'caja', extra: ley(mu('acento', 'Falta'), mu('on', 'En Caño Sur')),
      cuerpo: eq.length ? barras(Object.keys(ST).map(k => { const n = eq.filter(r => r.st === k).length, np = eq.filter(r => r.st === k && r.tipo === 'pz').length;
        return { etiqueta: k === 'odb' ? 'Con ODB sin llegar' : ST[k][0], valor: n, texto: num(n), tipo: k === 'odb' || k === 'comprar' ? 'acento' : k === 'sd' ? 'gris' : '', ...alClic(TR, f, 'est', k), tip: `${ST[k][0]}: ${num(np)} de pozo · ${num(n - np)} CCP, trafo o TBT` }; })) : nada('Sin equipos con este filtro') })}
    ${tarjeta({ titulo: 'Pozos por perforar por mes', icono: 'grafico', cuerpo: porMes(meses, m => P.filter(r => r.ini.slice(0, 7) === m || (m === meses[0] && r.ini < hoy)).length, hoy, () => ({}), 'pozo', 'pozos') })}
    ${tarjetaTabla(c.v, tabla)}
  </div>`;
}

// --- Comparación -------------------------------------------------------------------
// Δ = Construcción − RyC, en días. La clasificación depende de la tolerancia; se guarda una por tolerancia.
export function cruzar(D, tol) {
  if (D.cmp[tol]) return D.cmp[tol];
  const [W0, W1] = D.ventana, out = [];
  Object.values(D.RY).forEach(r => {
    const k = D.RU[r.k];
    if (!k) { out.push({ k: r.k, tal: r.tal, r, c: null, di: null, df: null, est: 'soloR' }); return; }
    const di = diasEntre(r.ini, k.ini), df = diasEntre(r.fin, k.fin);
    out.push({ k: r.k, tal: r.tal, r, c: k, di, df, est: k.tal !== r.tal ? 'tal' : Math.abs(di) > tol || Math.abs(df) > tol ? ((Math.abs(di) >= Math.abs(df) ? di : df) > 0 ? 'tarde' : 'temprano') : 'ok' });
  });
  Object.values(D.RU).forEach(k => { if (!D.RY[k.k] && k.ini <= W1 && k.fin >= W0) out.push({ k: k.k, tal: k.tal, r: null, c: k, di: null, df: null, est: 'soloC' }); });
  out.forEach(o => { o.ini = (o.r || o.c).ini; o.cl = o.r ? o.r.cluster : cortoClu(o.c.cluster); o._b = amplio(`${o.k} ${o.r ? `${o.r.pozo} ${o.r.cluster}` : ''} ${o.c ? `${o.c.pozo} ${o.c.cluster}` : ''}`); });
  return (D.cmp[tol] = out.sort((x, y) => porTal(x.tal, y.tal) || porIni(x, y)));
}
const tolDe = c => TOL.some(t => t[0] === String(c.e.tol)) ? +c.e.tol : 2;
// Lo que abre un pozo de la comparación: su primera perforación en el RyC y su clúster en la ruta de Construcción.
const abreRyc = o => o.r && o.r.id != null ? abre(o.r.id) : '', abreCon = o => o.c && o.c.cl != null ? abre(o.c.cl, 'rcl') : '';
const delta = (v, tol) => v == null ? '—' : `<span class="ins${v > tol ? ' e-INDETERMINADA' : ''}">${signo(v)} d</span>`;

// Por clúster del RyC; los pozos que solo tiene Construcción se suman al clúster que comparte su nombre o forman fila aparte.
export function filasClu(L) {
  const g = new Map(), une = (x, k) => { x.pzC++; if (!x.cI || k.ini < x.cI) x.cI = k.ini; if (!x.cF || k.fin > x.cF) x.cF = k.fin; };
  L.filter(o => o.r).forEach(o => {
    const k = `${o.tal}|${o.r.cluster}`, x = g.get(k) || g.set(k, { tal: o.tal, cl: o.r.cluster, rI: o.r.ini, rF: o.r.fin, cI: null, cF: null, pzR: 0, pzC: 0, clC: new Set() }).get(k);
    if (o.r.ini < x.rI) x.rI = o.r.ini; if (o.r.fin > x.rF) x.rF = o.r.fin; x.pzR++;
    if (o.c) { une(x, o.c); x.clC.add(cortoClu(o.c.cluster)); }
  });
  L.filter(o => o.est === 'soloC').forEach(o => {
    const cc = cortoClu(o.c.cluster), k = `${o.tal}|C|${cc}`;
    une([...g.values()].find(z => z.tal === o.tal && z.clC.has(cc)) || g.set(k, { tal: o.tal, cl: '', rI: null, rF: null, cI: null, cF: null, pzR: 0, pzC: 0, clC: new Set([cc]) }).get(k), o.c);
  });
  return [...g.values()].map(x => ({ ...x, clC: [...x.clC].join(' · '), di: x.rI && x.cI ? diasEntre(x.rI, x.cI) : null, df: x.rF && x.cF ? diasEntre(x.rF, x.cF) : null }))
    .sort((x, y) => porTal(x.tal, y.tal) || String(x.rI || x.cI).localeCompare(String(y.rI || y.cI)));
}

function ganttCmp(c, x, ALL) {
  const D = c.D, [W0, W1] = D.ventana, px = +c.e.zc || 6, filas = [];
  const fechas = ALL.flatMap(o => [o.r && o.r.ini, o.r && o.r.fin, o.c && o.c.ini, o.c && o.c.fin]).filter(Boolean).sort();
  const desde = `${(fechas.length && fechas[0] < W0 ? fechas[0] : W0).slice(0, 7)}-01`, hasta = fechas.length && fechas[fechas.length - 1] > W1 ? fechas[fechas.length - 1] : W1;
  const junta = (arr, de) => { const m = new Map(); arr.forEach(o => { const s = de(o), g = m.get(s.k) || m.set(s.k, { n: s.k, ini: s.ini, fin: s.fin, pz: 0 }).get(s.k); if (s.ini < g.ini) g.ini = s.ini; if (s.fin > g.fin) g.fin = s.fin; g.pz++; }); return [...m.values()]; };
  const tipPozo = o => [o.k, nomTal(D, o.tal), CS[o.est][0], `RyC: ${o.r ? `${rango(o.r.ini, o.r.fin)} · ${o.r.cluster}` : '—'}`, `Construcción: ${o.c ? `${rango(o.c.ini, o.c.fin)} · ${cortoClu(o.c.cluster)}` : '—'}`,
    o.r && o.c ? `Δ inicio ${signo(o.di)} d · Δ fin ${signo(o.df)} d` : '', o.est === 'tal' ? `Taladro en Construcción: ${nomTal(D, o.c.tal)}` : ''].filter(Boolean).join(' · ');
  [...new Set(x.map(o => o.tal))].sort(porTal).forEach(tk => {
    const P = x.filter(o => o.tal === tk), n = nomTal(D, tk), clu = (g, fuente, tipo) => ({ ini: g.ini, fin: g.fin, tipo, texto: `${g.n} · ${plural(g.pz, 'pozo', 'pozos')}`, tip: `${g.n} · ${n} · ${fuente}: ${rango(g.ini, g.fin)} · ${plural(g.pz, 'pozo', 'pozos')}` });
    filas.push({ etiqueta: n, sub: plural(P.length, 'pozo', 'pozos'), clase: 'tl-tal' },
      { etiqueta: 'Clústeres', sub: 'RyC', nivel: 1, barras: junta(P.filter(o => o.r), o => ({ k: o.r.cluster, ini: o.r.ini, fin: o.r.fin })).map(g => clu(g, 'RyC', 'suave')) },
      { etiqueta: 'Clústeres', sub: 'Construcción', nivel: 1, barras: junta(P.filter(o => o.c), o => ({ k: cortoClu(o.c.cluster), ini: o.c.ini, fin: o.c.fin })).map(g => clu(g, 'Construcción', 'suave')) },
      { etiqueta: 'Pozos', sub: 'RyC', nivel: 1, barras: P.filter(o => o.r).map(o => ({ ini: o.r.ini, fin: o.r.fin, tipo: 'suave', texto: o.k.replace(/^CASE-/, ''), tip: tipPozo(o), attr: abreRyc(o) })) },
      { etiqueta: 'Pozos', sub: 'Construcción', nivel: 1, barras: P.filter(o => o.c).map(o => ({ ini: o.c.ini, fin: o.c.fin, tipo: CS[o.est][1], texto: o.k.replace(/^CASE-/, ''), tip: tipPozo(o), attr: abreCon(o) })) });
  });
  if (!filas.length) return nada('Sin pozos con este filtro');
  const X = f2 => diasEntre(desde, f2) * px, total = (diasEntre(desde, hasta) + 1) * px, fuera = `${X(W0) > 0 ? `<span class="tl-fuera" style="left:0;width:${X(W0)}px"></span>` : ''}${X(W1) + px < total ? `<span class="tl-fuera" style="left:${X(W1) + px}px;width:${total - X(W1) - px}px"></span>` : ''}`;
  return caja('cmp', capas(gantt(filas, { desde, hasta, hoy: D.hoy, px, marcas: [{ f: W0, tip: `Inicio de la ventana del RyC · ${fechaCorta(W0)}` }, { f: W1, tip: `Fin de la ventana del RyC · ${fechaCorta(W1)}` }] }), fuera + lineasMes(desde, hasta, px)), { px, desde, ir: D.hoy, frac: .35 });
}

const DIF = [['0', 'Hasta 2 días', 0, 2], ['7', '3 a 7 días', 3, 7], ['14', '8 a 14 días', 8, 14], ['21', '15 a 21 días', 15, 21], ['mas', 'Más de 21 días', 22, 1e9]];
const difDe = o => { if (!o.r || !o.c) return ''; const n = Math.max(Math.abs(o.di), Math.abs(o.df)); return DIF.find(b => n >= b[2] && n <= b[3])[0]; };
function vCmp(c) {
  const D = c.D, tol = tolDe(c), ALL = cruzar(D, tol), tals = [...new Set(ALL.map(o => o.tal))].sort(porTal), tolTxt = TOL.find(t => +t[0] === tol)[1], todos = filasClu(ALL).map(r => ({ ...r, n: r.cl || r.clC }));
  // El clúster de cada pozo es el de su fila en la comparación por clúster: un pozo que solo tiene Construcción va con el que comparte su nombre.
  ALL.forEach(o => { o.fc = o.fc || (o.r ? o.r.cluster : (todos.find(z => z.tal === o.tal && z.clC.split(' · ').includes(cortoClu(o.c.cluster))) || { n: o.cl }).n); });
  const abreP = o => abreRyc(o) || abreCon(o);
  const d = { id: TP, cosa: 'pozos', titulo: 'Diferencias por pozo', icono: 'lista', filas: ALL, por: 10, sinBarra: true, orden: ['df', -1], fila: o => abreP(o) ? `class="clic" ${abreP(o)}` : '', vacio: 'Sin pozos con este filtro',
    cols: [
      { k: 'k', t: 'Pozo', val: o => o.k, html: o => `${abreP(o) ? `<button class="enl-f" ${abreP(o)}>${h(o.k)}</button>` : `<b>${h(o.k)}</b>`}<small class="bl">${h(o.fc)} · ${h(nomTal(D, o.tal))}</small>` },
      { k: 'ryc', t: 'RyC', val: o => o.r && o.r.ini, html: o => o.r ? h(rango(o.r.ini, o.r.fin)) : '—' },
      { k: 'con', t: 'Construcción', val: o => o.c && o.c.ini, html: o => !o.c ? '—' : `${abreCon(o) ? `<button class="enl-f tl-fino" ${abreCon(o)}>${h(rango(o.c.ini, o.c.fin))}</button>` : h(rango(o.c.ini, o.c.fin))}${o.c.equipo ? `<small class="bl">${h(o.c.equipo)}</small>` : ''}` },
      { k: 'di', t: 'Inicio', n: 1, val: o => o.di == null ? null : Math.abs(o.di), html: o => delta(o.di, tol) },
      { k: 'df', t: 'Fin', n: 1, val: o => o.df == null ? null : Math.abs(o.df), html: o => delta(o.df, tol) },
      { k: 'est', t: 'Resultado', clase: 'tl-r', val: o => Object.keys(CS).indexOf(o.est), html: o => mu(CS[o.est][2], CS[o.est][3]) },
    ],
    filtros: [{ k: 'tal', t: 'Taladro', ops: tals.map(k => [k, nomTal(D, k)]), test: (o, x) => o.tal === x }, { k: 'cl', t: 'Clúster', ops: opciones(ALL, o => o.fc), test: (o, x) => o.fc === x },
      { k: 'res', t: 'Resultado', ops: Object.keys(CS).map(k => [k, CS[k][0]]), test: (o, x) => o.est === x }, { k: 'dif', t: 'Diferencia', oculto: true, ops: DIF.map(b => [b[0], b[1]]), test: (o, x) => difDe(o) === x }],
    busca: o => o._b,
    extra: `<span class="der"><span class="eti" data-tip="Diferencia de días hasta la que inicio y fin se dan por iguales">Tolerancia</span>${selector('tol', String(tol), TOL)}</span>` };
  const f = estadoTabla(c.v, TP).f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), base = F('res'), n = k => base.filter(o => o.est === k).length, fd = F('dif').filter(difDe), det = c.e.det === '1', vc = c.e.vc === 'cl';
  // Las fechas de un clúster salen siempre de todos sus pozos; el filtro solo decide qué clústeres se ven.
  const clus = rs => { const v = new Set(rs.map(o => `${o.tal}|${o.fc}`)); return todos.filter(r => v.has(`${r.tal}|${r.n}`)); }, dudas = clus(F('cl')), cd = dudas.filter(r => r.df != null).sort((a, b) => b.df - a.df), rigs = tals.filter(t => dudas.some(r => r.tal === t));
  const ambos = base.filter(o => o.r && o.c), dfs = ambos.map(o => o.df).sort((p, q) => p - q), med = dfs.length ? dfs[Math.floor(dfs.length / 2)] : null;
  const una = (k, titulo, icono, pie) => cifra({ titulo, icono, valor: num(n(k)), sufijo: n(k) === 1 ? 'pozo' : 'pozos', ...alClic(TP, f, 'res', k), pie: `<span>${pie}</span>` });
  const cual = selector('vc', vc ? 'cl' : '', [['', 'Por pozo'], ['cl', 'Por clúster']]), color = v => v > tol ? 'acento' : v < -tol ? '' : 'gris', enDias = v => `${signo(v)} ${Math.abs(v) === 1 ? 'día' : 'días'}`;
  const dc = { id: TC, cosa: 'clústeres', titulo: 'Diferencias por clúster', icono: 'tabla', filas: clus(x), por: 10, sinBarra: true, orden: ['df', -1], cabecera: cual, vacio: 'Sin clústeres con este filtro',
    cols: [
      { k: 'cl', t: 'Clúster', val: r => r.n, html: r => `<b>${h(r.n)}</b><small class="bl">${h(nomTal(D, r.tal))}</small>` },
      { k: 'ryc', t: 'RyC', val: r => r.rI, html: r => r.rI ? h(rango(r.rI, r.rF)) : '—' },
      { k: 'con', t: 'Construcción', val: r => r.cI, html: r => r.cI ? `${h(rango(r.cI, r.cF))}<small class="bl">${h(r.clC)}</small>` : '—' },
      { k: 'di', t: 'Inicio', n: 1, val: r => r.di == null ? null : Math.abs(r.di), html: r => delta(r.di, tol) },
      { k: 'df', t: 'Fin', n: 1, val: r => r.df == null ? null : Math.abs(r.df), html: r => delta(r.df, tol) },
      { k: 'pz', t: 'Pozos RyC / Constr.', n: 1, val: r => r.pzR - r.pzC, html: r => `<b class="${r.pzR !== r.pzC ? 'mal' : ''}"${r.pzR !== r.pzC ? ' data-tip="Las dos rutas no tienen los mismos pozos"' : ''}>${num(r.pzR)} / ${num(r.pzC)}</b>` },
    ] };
  const fechas = dudas.flatMap(r => [r.rI, r.rF, r.cI, r.cF]).filter(Boolean).sort();
  const fila = (t, fuente, a, b, tipo) => ({ etiqueta: `${nomTal(D, t)} · ${fuente}`, barras: dudas.filter(r => r.tal === t && r[a]).map(r => ({ ini: r[a], fin: r[b], ...enBarra(r.n, r[a], r[b], fechas[0], finMes(fechas.at(-1))), tipo: tipo(r), ...alClic(TP, f, 'cl', r.n), tip: `${r.n} · RyC ${rango(r.rI, r.rF)} · Construcción ${rango(r.cI, r.cF)}${r.df == null ? '' : ` · inicio ${enDias(r.di)} · fin ${enDias(r.df)}`}` })) });
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Pozos con diferencia', icono: 'distinto', valor: num(base.length - n('ok')), sufijo: `de ${num(base.length)}`, tip: `${num(ambos.length)} pozos están en las dos rutas. Para cada pozo, el RyC va del inicio de la perforación al fin del completamiento; Construcción, la barra del pozo en su ruta`, pie: `<span>Mediana del fin: ${med == null ? '—' : enDias(med)}</span>` })}
      ${una('tarde', 'Construcción más tarde', 'reloj', 'Entrega después que el RyC')}
      ${una('temprano', 'Construcción más temprano', 'rayo', 'Requiere equipos antes que el RyC')}
      ${una('ok', 'Coinciden', 'visto', `Dentro de ${h(tolTxt)}`)}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Diferencia de finalización por clúster', icono: 'distinto', extra: ley(mu('acento', 'Construcción después'), mu('on', 'Construcción antes')),
      cuerpo: cd.length ? desvios(cd.map(r => ({ etiqueta: r.n, valor: r.df, tipo: color(r.df), texto: r.df ? enDias(r.df) : 'Igual', ...alClic(TP, f, 'cl', r.n), tip: `${r.n} · ${nomTal(D, r.tal)} · RyC termina el ${fechaCorta(r.rF)} · Construcción el ${fechaCorta(r.cF)} · inicio ${enDias(r.di)}` }))) : nada('Sin clústeres en las dos rutas con este filtro') })}
    <div class="c5 tl-col tl-par">${tarjeta({ ancho: '', titulo: 'Resultado por pozo', icono: 'filtro', cuerpo: base.length ? barras(Object.keys(CS).map(k => ({ etiqueta: CS[k][0], valor: n(k), texto: num(n(k)), tipo: k === 'tarde' ? 'acento' : k === 'temprano' ? '' : 'gris', ...alClic(TP, f, 'res', k), tip: `${CS[k][0]}: ${plural(n(k), 'pozo', 'pozos')} de ${num(base.length)}` }))) : nada('Sin pozos con este filtro') })}
    ${tarjeta({ ancho: '', titulo: 'Magnitud de la diferencia', icono: 'reloj', extra: ley(mu('on', 'Una semana o menos'), mu('acento', 'Más')), cuerpo: fd.length ? barras(DIF.map(b => { const k = fd.filter(o => difDe(o) === b[0]).length; return { etiqueta: b[1], valor: k, texto: num(k), tipo: b[2] > 7 ? 'acento' : '', ...alClic(TP, f, 'dif', b[0]), tip: `${b[1]} entre las dos rutas, en el inicio o en el fin: ${plural(k, 'pozo', 'pozos')}` }; })) : nada('Sin pozos en las dos rutas') })}</div>
    ${tarjeta({ titulo: 'Comparación de rutas por taladro', icono: 'calendario',
      extra: `${det ? '' : ley(mu('gris', 'RyC'), mu('acento', 'Construcción termina después'), mu('on', 'Igual o antes'))}${resumenODetalle(c)}${det ? controles('zc', String(+c.e.zc || 6), ZR, D.hoy, .35) : ''}`,
      cuerpo: det ? `${ganttCmp(c, x, ALL)}${leyenda(mu('resto', 'RyC'), mu('gris', 'Coincide'), mu('acento', 'Construcción más tarde'), mu('on', 'Construcción más temprano'), mu('pend', 'Taladro distinto'), muestra('lin', 'Hoy'), muestra('fuera', 'Fuera de la ventana del RyC'))}`
        : rigs.length ? carriles(rigs.flatMap(t => [fila(t, 'RyC', 'rI', 'rF', () => 'gris'), fila(t, 'Construcción', 'cI', 'cF', r => r.df > tol ? 'acento' : '')]), { desde: fechas[0], hasta: finMes(fechas.at(-1)), hoy: D.hoy }) : nada('Sin pozos con este filtro') })}
    ${vc ? tarjetaTabla(c.v, dc) : tarjetaTabla(c.v, { ...d, extra: '', cabecera: cual })}
  </div>`;
}

export function vista(c) {
  const tab = ['ryc', 'ruta', 'cmp'].includes(c.e.tab) ? c.e.tab : 'ryc', nDif = cruzar(c.D, tolDe(c)).filter(o => o.est !== 'ok').length;
  return `${pestanas('tab', tab, [['ryc', 'Programa RyC'], ['ruta', 'Ruta de construcción'], ['cmp', 'Comparación', num(nDif)]])}${tab === 'ruta' ? vRuta(c) : tab === 'cmp' ? vCmp(c) : vRyc(c)}`;
}

// --- Ventanas ---------------------------------------------------------------------
function fichaEvento(r, D) {
  const dv = r.desvPlan, hermanos = D.items.filter(x => x.pozo === r.pozo).sort(porIni);
  const desv = dv == null ? '' : dv > 0 ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Termina ${plural(dv, 'día', 'días')} después del plan táctico</span>`
    : `<span class="ins e-ELEGIBLE">${ico('ok')}${dv < 0 ? `Termina ${plural(-dv, 'día', 'días')} antes del plan táctico` : 'Termina en la fecha del plan táctico'}</span>`;
  return ventana({ titulo: r.pozo || r.sp, sub: `${r.cluster} · ${r.taladro || nomTal(D, r.tal)} · ${r.codigoProyecta || ''} ${r.proyecto || ''}`, insignias: `<span class="ins">${ico(EV[r.ek][2])}${h(nomEv(r))}</span>${insEst(r.estado)}`, cuerpo: `
    ${datos([['Clúster', h(r.cluster)], ['Módulo', h(r.mod || '—')], ['Taladro', h(r.taladro || nomTal(D, r.tal))], ['Clasificación', h(r.clasificacion || '—')], ['Tipo de pozo', h(r.tipoPozo || '—')], ['UWI', h(r.uwi || '—')]])}
    ${datos([['Plan táctico', r.planInicio ? h(rango(r.planInicio, r.planFin || r.planInicio)) : '—'], [r.estado === 'proyectado' ? 'Proyectado (RyC)' : 'Real (RyC)', h(rango(r.ini, r.fin))], ['Fin frente al plan', desv]])}
    ${texto('Observación', r.obs)}
    <section class="fd-g"><h3>Secuencia del pozo</h3><div class="rollo"><table class="tabla tg"><thead><tr><th>Evento</th><th>Estado</th><th>Fechas</th><th class="n">Fin frente al plan</th></tr></thead>
      <tbody>${hermanos.map(x => `<tr class="clic${x === r ? ' sel' : ''}" ${abre(x.id)}><td><b>${h(nomEv(x))}</b></td><td>${insEst(x.estado)}</td><td>${h(rango(x.ini, x.fin))}</td><td class="n">${x.desvPlan != null ? `<b class="${x.desvPlan > 0 ? 'mal' : ''}">${signo(x.desvPlan)} d</b>` : '—'}</td></tr>`).join('')}</tbody></table></div></section>` });
}
function fichaClu(k, D) {
  const hoy = D.hoy, fase = k.fin < hoy ? ['Terminado', 'e-ELEGIBLE', 'ok'] : k.ini <= hoy ? ['En perforación', 'e-INDETERMINADA', 'reloj'] : ['Por perforar', 'e-DUPLICADA', 'calendario'];
  const lista = (rs, conEquipo) => rs.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>${conEquipo ? 'Pozo' : 'Equipo'}</th><th>Fechas</th><th class="n">Días</th>${conEquipo ? '<th>Equipo</th>' : ''}<th>Estado</th><th>ODB / proveedor</th></tr></thead>
    <tbody>${rs.map(r => `<tr><td class="ancha"><b>${h(r.nombre)}</b></td><td>${h(rango(r.ini, r.fin))}</td><td class="n">${num(diasEntre(r.ini, r.fin) + 1)}</td>${conEquipo ? `<td class="ancha">${h(r.equipo || '—')}</td>` : ''}<td>${mu(ST[r.st][2], ST[r.st][0])}</td><td class="ancha">${h(r.prov || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="nada-g corta">Ninguno en la ruta</p>';
  return { clase: 'ancha', html: ventana({ titulo: k.nombre, sub: `${k.t.n}${k.t.rot ? ` · ${k.t.rot}` : ''} · ruta de construcción ${D.ruta.version}`, insignias: `<span class="ins ${fase[1]}">${ico(fase[2])}${fase[0]}</span>`, cuerpo: `
    ${datos([['Fechas', h(rango(k.ini, k.fin))], ['Duración', plural(diasEntre(k.ini, k.fin) + 1, 'día', 'días')], ['Módulo', h(k.mod || 'Sin módulo')], ['Pozos', num(k.pzs.length)], ['Equipos eléctricos', num(k.els.length)], ['Nota', h(k.nota)]])}
    <section class="fd-g"><h3>Pozos y su equipo</h3>${lista(k.pzs, true)}</section>
    <section class="fd-g"><h3>CCP, trafo y TBT</h3>${lista(k.els, false)}</section>` }) };
}
export const ficha = (d, c) => d.tipo === 'rcl' ? (c.D.ruta.clus[+d.id] ? fichaClu(c.D.ruta.clus[+d.id], c.D) : '') : c.D.items[+d.id] ? { html: fichaEvento(c.D.items[+d.id], c.D) } : '';

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Lleva la línea de tiempo de la tarjeta a la fecha pedida.
  hoy: (d, c, el) => {
    const g = el.closest('.card').querySelector('.tl-g'), gg = g && g.querySelector('.gg');
    if (gg) gg.scrollTo({ left: Math.max(0, diasEntre(g.dataset.desde, d.f) * +g.dataset.px - (+d.frac || 0) * Math.max(0, gg.clientWidth - eti())), behavior: 'smooth' });
  },
  // Despliega o pliega los clústeres que el filtro deja a la vista; al desplegar, también abre los taladros plegados.
  todos: (d, c) => {
    grupos(filtrar(c.v, defRyc(c))).forEach(g => { c.e[`ab:${g.key}`] = d.v === '1' ? '1' : '0'; });
    if (d.v === '1') Object.keys(c.e).filter(k => k.startsWith('pt:')).forEach(k => { c.e[k] = ''; });
    c.pintar();
  },
};

// Con el DOM ya pintado: repone el desplazamiento de cada línea de tiempo (o la lleva a hoy la primera vez) y permite arrastrarla con el ratón.
export function despues(c, el) {
  const mem = c.e.sc || (c.e.sc = {});
  el.querySelectorAll('.tl-g').forEach(cj => {
    const g = cj.querySelector('.gg'); if (!g) return;
    const d = cj.dataset, px = +d.px, m = mem[d.g], ancho = Math.max(0, g.clientWidth - eti());
    const acierto = d.q && (!m || m.q !== d.q) ? g.querySelector('.gg-t i.tl-hit') : null;   // búsqueda nueva: al primer pozo que coincide
    g.scrollLeft = acierto ? Math.max(0, acierto.offsetLeft - .15 * ancho) : m && m.desde === d.desde ? m.dia * px : Math.max(0, diasEntre(d.desde, d.ir) * px - (+d.frac || 0) * ancho);
    if (m) g.scrollTop = m.y || 0;
    const guarda = () => { mem[d.g] = { dia: g.scrollLeft / px, y: g.scrollTop, desde: d.desde, q: d.q }; };
    guarda();
    g.addEventListener('scroll', guarda, { passive: true });
    let ini = null, movido = false;
    const suelta = () => { ini = null; g.classList.remove('arr'); };
    g.addEventListener('pointerdown', ev => {
      const r = g.getBoundingClientRect();
      if (ev.pointerType !== 'mouse' || ev.button || ev.clientX - r.left > g.clientWidth || ev.clientY - r.top > g.clientHeight) return;   // ni táctil ni sobre la barra de desplazamiento
      ini = { x: ev.clientX, y: ev.clientY, l: g.scrollLeft, t: g.scrollTop }; movido = false;
    });
    g.addEventListener('pointermove', ev => {
      if (!ini) return;
      if (!(ev.buttons & 1)) { suelta(); return; }
      const dx = ev.clientX - ini.x, dy = ev.clientY - ini.y;
      if (!movido && Math.abs(dx) + Math.abs(dy) < 5) return;
      movido = true; g.classList.add('arr'); g.scrollLeft = ini.l - dx; g.scrollTop = ini.t - dy;
    });
    g.addEventListener('pointerup', suelta); g.addEventListener('pointerleave', suelta);
    g.addEventListener('click', ev => { if (movido) { movido = false; ev.stopPropagation(); ev.preventDefault(); } }, true);   // un arrastre no cuenta como clic
  });
}
