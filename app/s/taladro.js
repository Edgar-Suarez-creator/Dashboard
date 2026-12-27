// Taladros: el RyC de Planeación, la ruta de Construcción y la comparación entre los dos. Lee DATA y RUTA de la página publicada.
// Inventario de funciones que cumple: inventario/03_timeline_taladro.md
import { h, ico, num, mu, filtra } from '../util.js';
import { chispa, partida, minicols, puntos } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, gantt, fechaCorta, mesCorto, diasEntre, masDias, plural, porc, pon, alterna, abre, boton, MESES } from '../comun.js';

export const estilos = true;
const TY = 'taladro-ryc', TR = 'taladro-ruta', TP = 'taladro-pz', TC = 'taladro-cl';
const eti = () => document.getElementById('vista').clientWidth <= 672 ? 132 : 220;   // ancho de la columna de rótulos de `gantt` (estilo.css lo reduce en un teléfono)

// El color es solo estado: negro = ejecutado o listo · naranja = en curso o atrasado · rayado = proyectado · gris = otra parte.
// Los taladros y los tipos de evento se distinguen por posición, rótulo y alto de la barra.
export const EV = { MOV: ['Movilización', '', 'ruta'], PERF: ['Perforación', 'Perf', 'llave'], COMP: ['Completamiento', '', 'visto'], CONX: ['Conexionado', 'Conex', 'rayo'], OTRO: ['Otro', '', 'info'] };
export const EST = { ejecutado: ['Ejecutado', '', 'e-ELEGIBLE', 'ok', 'Real'], curso: ['En curso', 'acento', 'e-INDETERMINADA', 'reloj', 'Real, en curso'], proyectado: ['Proyectado', 'pend', 'e-DUPLICADA', 'calendario', 'Proyectado'] };
export const ESTC = { done: ['Terminado', '', 'e-ELEGIBLE', 'ok'], live: ['En ejecución', 'acento', 'e-INDETERMINADA', 'reloj'], next: ['Próximo', 'pend', 'e-DUPLICADA', 'calendario'] };
// Estado del equipo en la ruta de Construcción: nombre, tipo de barra, muestra e icono.
export const ST = { entregado: ['Entregado al contratista', '', 'on', 'visto'], bodega: ['En bodega Caño Sur', 'gris', 'gris', 'caja'], odb: ['Con ODB sin llegar a campo', 'acento', 'acento', 'reloj'], comprar: ['Pendiente comprar', 'pend', 'pend', 'moneda'], sd: ['Sin estado', 'suave', 'resto', 'info'] };
// Resultado de comparar un pozo entre las dos rutas.
export const CS = { ok: ['Coincide', '', 'on', 'Coincide'], tarde: ['Construcción más tarde', 'acento', 'acento', 'Más tarde'], temprano: ['Construcción más temprano', 'pend', 'pend', 'Más temprano'], tal: ['Taladro distinto', 'suave', 'resto', 'Taladro distinto'], soloR: ['Solo en RyC', 'gris', 'gris', 'Solo en RyC'], soloC: ['Solo en Construcción', 'suave', 'resto', 'Solo en Construcción'] };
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
  const ruta = `<span class="eti" data-tip="${h(`Construcción · ${R.fuente} · hoja ${R.hoja}`)}">${ico('ruta')}Ruta de construcción ${h(R.version)}</span>`;
  return tab === 'cmp' ? ryc + ruta : tab === 'ruta' ? `${ruta}<span class="eti">${ico('doc')}${h(R.fuente)}</span>` : `${ryc}<span class="eti">${ico('doc')}${h(D.fuente)}</span>`;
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
    ],
    chips: [{ k: 'p30', t: 'Perforan en 30 días', test: r => r.p30 }, { k: 'tarde', t: 'Terminaron después del plan', test: r => r.estado === 'ejecutado' && r.desvPlan > 0 }],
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

// Dónde está cada taladro: el evento en curso o, si no hay, el último ejecutado. No depende de los filtros.
function ahoraRyc(c, f) {
  const D = c.D, ancho = D.tals.length === 2 ? 'c6' : D.tals.length === 1 ? 'c12' : 'c4';
  return D.tals.map(t => {
    const rs = D.deTal[t.k], cur = rs.find(r => r.estado === 'curso') || rs.filter(r => r.estado === 'ejecutado').slice(-1)[0] || rs[0];
    const sig = rs.filter(r => r.estado !== 'ejecutado' && r !== cur).slice(0, 3), hechos = rs.filter(r => r.estado === 'ejecutado').length, vivos = rs.filter(r => r.estado === 'curso').length;
    const rot = cur.estado === 'curso' ? ['En curso', 'e-INDETERMINADA', 'reloj'] : cur.estado === 'ejecutado' ? ['Último ejecutado', 'e-ELEGIBLE', 'ok'] : ['Próximo', 'e-DUPLICADA', 'calendario'];
    return `<section class="card kpi riesgo tl-now ${ancho}${f.tal === t.k ? ' sel' : ''}" ${filtra(TY, 'tal', t.k)} ${boton}>
      <p class="tl-cab"><span class="eti">${ico('llave')}${h(t.n)}${t.hp ? ` · ${h(t.hp)}` : ''}</span><span class="ins ${rot[1]}">${ico(rot[2])}${rot[0]}</span></p>
      <p class="m">${h(cur.sp)}<small>${h(cur.cluster)}</small></p>
      <p class="tl-d">${ico(EV[cur.ek][2])}${h(nomEv(cur))} · ${h(rango(cur.ini, cur.fin))}</p>
      ${sig.length ? `<ul>${sig.map(r => `<li ${abre(r.id)} ${boton}><b>${h(nomEv(r))}</b><span>${h(r.sp)}<small> ${h(r.cluster)}</small></span><em>${h(dia(r.ini))}</em></li>`).join('')}</ul>` : '<p class="nada-g corta">Sin eventos posteriores en la ventana</p>'}
      <p class="pie"><span>Avance de la ruta en la ventana</span><b>${num(hechos)} de ${plural(rs.length, 'evento', 'eventos')}</b></p>
      ${partida([{ valor: hechos, clase: 'on', tip: `Ejecutados: ${hechos}` }, { valor: vivos, clase: 'acento', tip: `En curso: ${vivos}` }, { valor: rs.length - hechos - vivos, clase: 'pend', tip: `Proyectados: ${rs.length - hechos - vivos}` }])}
    </section>`;
  }).join('');
}

// Carriles: la secuencia de clústeres de cada taladro, ajustada al ancho de la tarjeta.
function carriles(c, gs, f) {
  const D = c.D, [W0, W1] = D.ventana, dias = diasEntre(W0, W1) + 1, P = d => +(Math.max(0, Math.min(dias, d)) / dias * 100).toFixed(3), X = iso => P(diasEntre(W0, iso));
  const tals = D.tals.filter(t => gs.some(g => g.tal === t.k));
  if (!tals.length) return nada('Sin eventos con este filtro');
  const meses = mesesDe(W0, W1), tramo = (a, b, t, tip) => { const i = X(a < W0 ? W0 : a), j = P(diasEntre(W0, b)); return j > i ? `<span style="left:${i}%;width:${+(j - i).toFixed(3)}%"${tip ? ` data-tip="${h(tip)}"` : ''}>${h(t)}</span>` : ''; };
  const trim = new Map(); meses.forEach(m => { const k = `T${Math.ceil(+m.slice(5, 7) / 3)} ${m.slice(0, 4)}`; trim.set(k, [(trim.get(k) || [m])[0], m]); });
  const linea = (f2, clase, tip) => f2 >= W0 && f2 <= W1 ? `<u class="${clase}" style="left:${X(f2)}%"${tip ? ` data-tip="${h(tip)}"` : ''}></u>` : '';
  return `<div class="rollo"><div class="tl-car">
    <div class="tl-cf cab tri"><div class="tl-ce"></div><div class="tl-ct">${[...trim].map(([k, [a, b]]) => tramo(`${a}-01`, `${sigMes(b)}-01`, k)).join('')}</div></div>
    <div class="tl-cf cab"><div class="tl-ce"></div><div class="tl-ct">${meses.map(m => tramo(`${m}-01`, `${sigMes(m)}-01`, MESES[+m.slice(5, 7) - 1], mesCorto(m))).join('')}</div></div>
    ${tals.map(t => { const gt = gs.filter(g => g.tal === t.k);
      return `<div class="tl-cf"><div class="tl-ce"><b>${h(t.n)}</b><small>${plural(gt.length, 'clúster', 'clústeres')} · ${plural(new Set(gt.flatMap(g => [...g.pozos])).size, 'pozo', 'pozos')}</small></div>
        <div class="tl-ct gg-t">${gt.map(g => { const i = X(g.ini), j = P(diasEntre(W0, g.fin) + 1); return j > i ? `<i class="${ESTC[g.st][1]}${f.cl === g.cluster ? ' sel' : ''}" style="left:${i}%;width:${+(j - i).toFixed(3)}%" ${filtra(TY, 'cl', g.cluster)} data-foco="1" ${boton} data-tip="${h(tipClu(g, D))}">${g.st === 'live' ? `<em style="width:${Math.round(g.pct * 100)}%"></em>` : ''}<b>${h(g.cluster.replace(/^CASE-/, 'C-').replace(/^CUMA-/, 'CU-'))}</b></i>` : ''; }).join('')}</div></div>`; }).join('')}
    <div class="tl-cv">${meses.slice(1).map(m => `<u class="${(+m.slice(5, 7) - 1) % 3 ? '' : 'tri'}" style="left:${X(`${m}-01`)}%"></u>`).join('')}${linea(D.corte, 'marca', `Corte RyC · ${fechaCorta(D.corte)}`)}${linea(D.hoy, 'hoy', `Hoy · ${fechaCorta(D.hoy)}`)}</div>
  </div></div>`;
}

// Un clúster por ficha: estado, taladro, cuánto lleva ejecutado y sus fechas.
function fichasClu(c, gs, f) {
  const D = c.D;
  if (!gs.length) return nada('Sin clústeres con este filtro');
  return `<div class="tl-cls${f.cl ? ' con-sel' : ''}">${gs.map(g => {
    const n = k => g.rows.filter(r => r.ek === k).length, tipos = Object.keys(EV).filter(k => n(k)).map(k => `${n(k)} de ${EV[k][0].toLowerCase()}`).join(' · ');
    return `<div class="tl-cz${f.cl === g.cluster ? ' sel' : ''}" ${filtra(TY, 'cl', g.cluster)} ${boton} data-tip="${h(`${plural(g.n, 'evento', 'eventos')}: ${tipos}`)}">
      <p class="tl-cab"><b>${h(g.cluster)}</b><span class="ins ${ESTC[g.st][2]}">${ESTC[g.st][0]}</span></p>
      <small>${h(nomTal(D, g.tal))}${g.mods.size ? ` · ${h([...g.mods].join('/'))}` : ''} · ${plural(g.pozos.size, 'pozo', 'pozos').replace(' ', '\u00a0')}</small>
      ${partida([{ valor: g.e, clase: 'on', tip: `Ejecutados: ${g.e}` }, { valor: g.cu, clase: 'acento', tip: `En curso: ${g.cu}` }, { valor: g.n - g.e - g.cu, clase: 'pend', tip: `Proyectados: ${g.n - g.e - g.cu}` }])}
      <p class="tl-cab tl-pie"><small>${h(rango(g.ini, g.fin))}</small><b>${num(g.pct * 100)} %</b></p>
    </div>`; }).join('')}</div>`;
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
        barras: [{ ini: g.ini, fin: g.fin, tipo: ESTC[g.st][1], avance: g.st === 'live' ? g.pct : null, texto: `${rango(g.ini, g.fin)} · ${num(g.pct * 100)} %`, tip: tipClu(g, D), attr: tog }],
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

function vRyc(c) {
  const D = c.D, d = defRyc(c), e = estadoTabla(c.v, TY), f = e.f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), gs = grupos(x), gsc = grupos(F('cl'));
  const perf = x.filter(r => r.ek === 'PERF'), hechos = perf.filter(r => r.estado === 'ejecutado').length, ritmo = mesesDe(...D.ventana).map(m => perf.filter(r => r.ini.slice(0, 7) === m).length);
  const pozos = new Map(); x.forEach(r => (pozos.get(r.pozo) || pozos.set(r.pozo, []).get(r.pozo)).push(r));
  const listos = [...pozos.values()].filter(ev => ev.every(r => r.estado === 'ejecutado')).length, enObra = [...pozos.values()].filter(ev => ev.some(r => r.estado !== 'proyectado') && !ev.every(r => r.estado === 'ejecutado')).length;
  const p30 = new Set(F('p30').filter(r => r.p30).map(r => r.pozo)).size, curso = F('est').filter(r => r.estado === 'curso').sort(porIni);
  const desv = F('tarde').filter(r => r.estado === 'ejecutado' && r.desvPlan != null), tarde = desv.filter(r => r.desvPlan > 0).length;
  const zy = String(+c.e.zy || 9);
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <section class="hero c5 fin"><header><span class="hero-ic">${ico('llave')}</span><div><span class="eti">Pozos perforados</span></div>
      <span class="hero-i"><span class="ins">${porc(hechos, perf.length)} de la perforación de la ventana</span></span></header>
      <p class="xl">${num(hechos)}<small class="suf">de ${plural(perf.length, 'perforación', 'perforaciones')}</small></p>
      ${chispa(ritmo.length > 1 ? ritmo : [0, 0])}
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Taladros', icono: 'llave', valor: num(D.tals.filter(t => x.some(r => r.tal === t.k)).length), sufijo: `con ${plural(x.length, 'evento', 'eventos')}`,
        grafico: minicols(D.tals.map(t => { const n = x.filter(r => r.tal === t.k).length; return { valor: n, tip: `${t.n}: ${plural(n, 'evento', 'eventos')}` }; })), pie: `<span>${h(rango(...D.ventana))}</span>` })}
      ${cifra({ titulo: 'Pozos', icono: 'ruta', valor: num(pozos.size), sufijo: `en ${plural(gs.length, 'clúster', 'clústeres')}`, tip: 'Clústeres contados por taladro',
        grafico: partida([{ valor: listos, clase: 'on', tip: `Con todo ejecutado: ${listos}` }, { valor: enObra, clase: 'acento', tip: `En ejecución: ${enObra}` }, { valor: pozos.size - listos - enObra, clase: 'pend', tip: `Por iniciar: ${pozos.size - listos - enObra}` }]),
        pie: `${mu('on', `Listos ${num(listos)}`)}${mu('acento', `En ejecución ${num(enObra)}`)}` })}
      ${cifra({ titulo: 'Perforan en 30 días', icono: 'calendario', valor: num(p30), sufijo: p30 === 1 ? 'pozo' : 'pozos', sel: !!f.p30, attr: `data-a="tch" data-t="${TY}" data-k="p30"`,
        tip: 'Pozos con una perforación sin ejecutar que inicia a más tardar en 30 días', pie: `<span>hasta el <b>${h(fechaCorta(masDias(D.hoy, 30)))}</b></span>` })}
      <section class="card kpi dos-c riesgo"><p class="tl-cab"><span class="eti">${ico('reloj')}En curso al corte del ${h(fechaCorta(D.corte))}</span>
        <button class="chip mini" aria-pressed="${f.est === 'curso'}" ${filtra(TY, 'est', 'curso')}>${plural(curso.length, 'evento', 'eventos')}</button></p>
        ${curso.length ? `<ul>${curso.slice(0, 3).map(r => `<li ${abre(r.id)} ${boton}><b>${h(nomTal(D, r.tal))}</b><span>${h(nomEv(r))} · ${h(r.sp)}<small> ${h(r.cluster)}</small></span><em>hasta ${h(dia(r.fin))}</em></li>`).join('')}</ul>${curso.length > 3 ? `<p class="pie"><span>y ${curso.length - 3} más</span></p>` : ''}` : '<p class="nada-g corta">Ninguno con este filtro</p>'}</section>
      ${cifra({ titulo: 'Fin frente al plan táctico', icono: 'alerta', valor: num(tarde), sufijo: `de ${num(desv.length)}`, sel: !!f.tarde, attr: `data-a="tch" data-t="${TY}" data-k="tarde"`, tip: 'Eventos ejecutados que terminaron después del plan táctico, entre los que tienen fecha de plan',
        grafico: partida([{ valor: tarde, clase: 'acento', tip: `Después del plan: ${tarde}` }, { valor: desv.length - tarde, clase: 'on', tip: `En la fecha o antes: ${desv.length - tarde}` }]), pie: `${mu('acento', 'Después del plan')}${mu('on', 'A tiempo')}` })}
    </div>
    ${ahoraRyc(c, f)}
    ${tarjeta({ ancho: 'c12', titulo: 'Ruta de taladros', icono: 'ruta', extra: `${mu('on', 'Terminado')}${mu('acento', 'En ejecución')}${mu('pend', 'Próximo')}`, cuerpo: carriles(c, gsc, f) })}
    ${tarjeta({ ancho: 'c12', titulo: 'Clústeres en la ventana', icono: 'resumen', extra: `<span class="eti">${plural(gsc.length, 'clúster', 'clústeres')}</span>`, cuerpo: fichasClu(c, gsc, f) })}
    ${tarjeta({ id: `t-${TY}`, foco: c.v.foco === `t-${TY}`, ancho: 'c12', titulo: 'Línea de tiempo por taladro', icono: 'calendario',
      extra: controles('zy', zy, ZY, masDias(D.hoy, -35), 0, `<span class="sel-c"><button class="chip" aria-pressed="${!!c.e.vend}" ${alterna('vend')} data-tip="Entrada de vendors antes de la primera perforación del clúster">Vendors</button></span>`,
        `<button class="chip" data-a="todos" data-v="1" data-tip="Desplegar los clústeres">${ico('abajo')}Desplegar</button><button class="chip" data-a="todos" data-v="0" data-tip="Plegar los clústeres">${ico('arriba')}Plegar</button>`),
      cuerpo: `${ganttRyc(c, gs, f, e.q)}${leyenda(mu('on', 'Ejecutado'), mu('acento', 'En curso'), mu('pend', 'Proyectado'), muestra('gris h1', 'Movilización'), muestra('gris', 'Perforación'), muestra('gris h2', 'Completamiento'),
        D.evs.includes('CONX') ? muestra('gris', 'Conexionado') : '', muestra('lin', 'Hoy'), muestra('lin marca', 'Corte RyC'), c.e.vend ? `${muestra('rombo acento', 'Vendor por entrar')}${muestra('rombo gris', 'Vendor con fecha pasada')}` : '')}` })}
  </div>`;
}

// --- Ruta de construcción ---------------------------------------------------------
const defRuta = c => {
  const R = c.D.ruta, mods = [...new Set(R.clus.map(k => k.mod).filter(Boolean))].sort();
  return { id: TR, cosa: 'pozos, clústeres y equipos', filas: R.todo, sinBarra: true,
    filtros: [
      { k: 'tal', t: 'Taladro', ops: R.rigs.map(t => [t.k, t.n]), test: (r, x) => r.t.k === x },
      { k: 'mod', t: 'Módulo', ops: mods.map(m => [m, m]), test: (r, x) => (r.tipo === 'cl' ? r.mod : r.cl ? r.cl.mod : '') === x },
      { k: 'est', t: 'Estado del equipo', ops: Object.keys(ST).map(k => [k, ST[k][0]]), test: (r, x) => r.tipo === 'cl' ? r.pzs.some(p => p.st === x) || r.els.some(p => p.st === x) : r.st === x },
    ],
    busca: r => r._b };
};
const tipRuta = r => r.tipo === 'cl'
  ? [r.nombre, r.t.n, `${rango(r.ini, r.fin)} · ${r.mod || 'sin módulo'}`, `${plural(r.pzs.length, 'pozo', 'pozos')}${r.pzs.length ? `: ${r.pzs.map(p => p.nombre).join(', ')}` : ''}`, r.els.length ? `Eléctrico: ${r.els.map(e => `${e.nombre} (${ST[e.st][0]})`).join(' · ')}` : '', r.nota ? `Nota: ${r.nota}` : ''].filter(Boolean).join(' · ')
  : [r.nombre, r.t.n, `${rango(r.ini, r.fin)} · ${plural(diasEntre(r.ini, r.fin) + 1, 'día', 'días')}`, `Clúster: ${r.cluster || '—'}`, r.tipo === 'pz' ? `Equipo: ${r.equipo || '—'}` : '', `Estado: ${ST[r.st][0]}`, r.prov ? `ODB / proveedor: ${r.prov}` : ''].filter(Boolean).join(' · ');

// Dónde está cada taladro hoy según la ruta de Construcción. No depende de los filtros.
function ahoraRuta(c, f) {
  const D = c.D, hoy = D.hoy, rigs = D.ruta.rigs, ancho = rigs.length === 2 || rigs.length === 4 ? 'c6' : rigs.length === 1 ? 'c12' : 'c4';
  return rigs.map(t => {
    const cur = t.pzs.find(p => p.ini <= hoy && p.fin >= hoy), cl = t.cls.find(k => k.ini <= hoy && k.fin >= hoy), sig = t.cls.filter(k => k.ini > hoy).slice(0, 3), ult = t.cls.filter(k => k.fin <= hoy).slice(-1)[0];
    const pz = cl ? cl.pzs : [], hechos = pz.filter(p => p.fin < hoy).length;
    return `<section class="card kpi riesgo tl-now ${ancho}${f.tal === t.k ? ' sel' : ''}" ${filtra(TR, 'tal', t.k)} ${boton}>
      <p class="tl-cab"><span class="eti"${t.rot ? ` data-tip="${h(`${t.rot} en la ruta de Construcción`)}"` : ''}>${ico('llave')}${h(t.n)}</span><span class="ins ${cur ? 'e-INDETERMINADA' : ''}">${ico(cur ? 'reloj' : 'calendario')}${cur ? 'Perforando' : 'Sin pozo hoy'}</span></p>
      <p class="m">${cur ? h(cur.nombre) : '—'}</p>
      <p class="tl-d">${cl ? h(cl.nombre) : `Entre clústeres${ult ? ` · terminó ${h(ult.corto)}` : ''}`}</p>
      ${cur ? `<p class="tl-d">${mu(ST[cur.st][2], ST[cur.st][0])}<span>${h(rango(cur.ini, cur.fin))} · ${h(cur.equipo || 'sin equipo')}</span></p>` : ''}
      ${sig.length ? `<ul>${sig.map(k => `<li ${abre(k.id, 'rcl')} ${boton}><b>${h(k.mod || '—')}</b><span>${h(k.nombre)}</span><em>${h(dia(k.ini))}</em></li>`).join('')}</ul>` : '<p class="nada-g corta">Sin clústeres siguientes en la ruta</p>'}
      ${cl ? `<p class="pie"><span>Pozos del clúster terminados</span><b>${num(hechos)} de ${num(pz.length)}</b></p>${partida([{ valor: hechos, clase: 'on', tip: `Terminados: ${hechos}` }, { valor: pz.length - hechos, clase: 'resto', tip: `Por terminar: ${pz.length - hechos}` }])}` : ''}
    </section>`;
  }).join('');
}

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

function vRuta(c) {
  const D = c.D, R = D.ruta, d = defRuta(c), e = estadoTabla(c.v, TR), f = e.f, F = (...salvo) => filtrar(c.v, d, salvo), hoy = D.hoy, x = F();
  const fut = rs => rs.filter(r => r.fin >= hoy), xf = fut(x), P = xf.filter(r => r.tipo === 'pz'), C = xf.filter(r => r.tipo === 'cl'), eq = fut(F('est')).filter(r => r.tipo !== 'cl');
  const meses = mesesDe(hoy, R.rango[1] > hoy ? R.rango[1] : hoy), ritmo = meses.map(m => P.filter(r => r.ini.slice(0, 7) === m || (m === meses[0] && r.ini < hoy)).length);
  const prox = C.filter(k => k.ini > hoy).sort(porIni)[0], zr = String(+c.e.zr || 6), modo = c.e.desde || 'hoy';
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <section class="hero c5 fin"><header><span class="hero-ic">${ico('ruta')}</span><div><span class="eti">Pozos por perforar</span></div>
      <span class="hero-i"><span class="ins">hasta el ${h(fechaCorta(R.rango[1]))}</span></span></header>
      <p class="xl">${num(P.length)}<small class="suf">según la ruta de Construcción</small></p>
      ${chispa(ritmo.length > 1 ? ritmo : [0, 0])}
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Clústeres por perforar', icono: 'resumen', valor: num(C.length), sufijo: C.length === 1 ? 'clúster' : 'clústeres', pie: prox ? `<span>Sigue <b>${h(prox.corto)}</b> · ${h(dia(prox.ini))}</span>` : '<span>Ninguno por empezar</span>' })}
      ${Object.keys(ST).map(k => { const mios = eq.filter(r => r.st === k), np = mios.filter(r => r.tipo === 'pz').length;
        return cifra({ titulo: k === 'odb' ? 'Con ODB sin llegar' : ST[k][0], icono: ST[k][3], valor: num(mios.length), sufijo: mios.length === 1 ? 'equipo' : 'equipos', sel: f.est === k, attr: filtra(TR, 'est', k), tip: `${ST[k][0]}: equipos de pozo y CCP, trafo o TBT con fin desde hoy`,
          grafico: partida([{ valor: mios.length, clase: ST[k][2], tip: `${ST[k][0]}: ${mios.length}` }, { valor: eq.length - mios.length, clase: 'resto', tip: `Los demás: ${eq.length - mios.length}` }]),
          pie: `<span><b>${num(np)}</b> de pozo</span><span><b>${num(mios.length - np)}</b> CCP, trafo o TBT</span>` }); }).join('')}
    </div>
    ${ahoraRuta(c, f)}
    ${tarjeta({ ancho: 'c12', titulo: 'Ruta de construcción', icono: 'calendario',
      extra: controles('zr', zr, ZR, hoy, .15, `<select class="loc" data-k="desde" aria-label="Desde">${[['hoy', 'Desde un mes antes de hoy'], ['2026', 'Desde el inicio de 2026'], ['todo', `Toda la ruta (${R.rango[0].slice(0, 4)})`]].map(([v, t]) => `<option value="${v}"${v === modo ? ' selected' : ''}>${h(t)}</option>`).join('')}</select>`),
      cuerpo: `${ganttRuta(c, x, e.q)}${leyenda(...Object.keys(ST).map(k => mu(ST[k][2], ST[k][0])), muestra('lin', 'Hoy'))}
        <p class="nota">Fuente: <b>${h(R.fuente)}</b> · hoja ${h(R.hoja)} · fechas de la celda combinada de cada bloque y estado según el color de la leyenda de la hoja.${R.vacios.length ? ` Sin clústeres ni pozos en la hoja: ${h(R.vacios.join(', '))}.` : ''}</p>` })}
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
const delta = (v, tol) => v == null ? '—' : `<span class="ins${Math.abs(v) > tol ? ' e-INDETERMINADA' : ''}">${signo(v)} d</span>`;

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
      { etiqueta: 'Clústeres', sub: 'RyC', nivel: 1, barras: junta(P.filter(o => o.r), o => ({ k: o.r.cluster, ini: o.r.ini, fin: o.r.fin })).map(g => clu(g, 'RyC', 'gris')) },
      { etiqueta: 'Clústeres', sub: 'Construcción', nivel: 1, barras: junta(P.filter(o => o.c), o => ({ k: cortoClu(o.c.cluster), ini: o.c.ini, fin: o.c.fin })).map(g => clu(g, 'Construcción', 'suave')) },
      { etiqueta: 'Pozos', sub: 'RyC', nivel: 1, barras: P.filter(o => o.r).map(o => ({ ini: o.r.ini, fin: o.r.fin, tipo: 'gris', texto: o.k.replace(/^CASE-/, ''), tip: tipPozo(o), attr: abreRyc(o) })) },
      { etiqueta: 'Pozos', sub: 'Construcción', nivel: 1, barras: P.filter(o => o.c).map(o => ({ ini: o.c.ini, fin: o.c.fin, tipo: CS[o.est][1], texto: o.k.replace(/^CASE-/, ''), tip: tipPozo(o), attr: abreCon(o) })) });
  });
  if (!filas.length) return nada('Sin pozos con este filtro');
  const X = f2 => diasEntre(desde, f2) * px, total = (diasEntre(desde, hasta) + 1) * px, fuera = `${X(W0) > 0 ? `<span class="tl-fuera" style="left:0;width:${X(W0)}px"></span>` : ''}${X(W1) + px < total ? `<span class="tl-fuera" style="left:${X(W1) + px}px;width:${total - X(W1) - px}px"></span>` : ''}`;
  return caja('cmp', capas(gantt(filas, { desde, hasta, hoy: D.hoy, px, marcas: [{ f: W0, tip: `Inicio de la ventana del RyC · ${fechaCorta(W0)}` }, { f: W1, tip: `Fin de la ventana del RyC · ${fechaCorta(W1)}` }] }), fuera + lineasMes(desde, hasta, px)), { px, desde, ir: D.hoy, frac: .35 });
}

function vCmp(c) {
  const D = c.D, tol = tolDe(c), ALL = cruzar(D, tol), tals = [...new Set(ALL.map(o => o.tal))].sort(porTal), res = o => `<span data-tip="${CS[o.est][0]}">${mu(CS[o.est][2], CS[o.est][3])}</span>`, tolTxt = TOL.find(t => +t[0] === tol)[1];
  const d = { id: TP, cosa: 'pozos', titulo: 'Diferencias por pozo', icono: 'lista', filas: ALL, por: 25, sinBarra: true,
    cols: [
      { k: 'tal', t: 'Taladro', val: o => ordenTal(o.tal) * 1e3 + tals.indexOf(o.tal), html: o => h(nomTal(D, o.tal)) },
      { k: 'k', t: 'Pozo', val: o => o.k, html: o => abreRyc(o) || abreCon(o) ? `<button class="enl-f" ${abreRyc(o) || abreCon(o)}>${h(o.k)}</button>` : `<b>${h(o.k)}</b>` },
      { k: 'cl', t: 'Clúster', val: o => o.cl, html: o => h(o.cl) },
      { k: 'ryc', t: 'RyC', val: o => o.r && o.r.ini, html: o => o.r ? h(rango(o.r.ini, o.r.fin)) : '—' },
      { k: 'con', t: 'Construcción', val: o => o.c && o.c.ini, html: o => !o.c ? '—' : abreCon(o) ? `<button class="enl-f tl-fino" ${abreCon(o)}>${h(rango(o.c.ini, o.c.fin))}</button>` : h(rango(o.c.ini, o.c.fin)) },
      { k: 'di', t: 'Δ inicio', n: 1, val: o => o.di, html: o => delta(o.di, tol) },
      { k: 'df', t: 'Δ fin', n: 1, val: o => o.df, html: o => delta(o.df, tol) },
      { k: 'est', t: 'Resultado', val: o => Object.keys(CS).indexOf(o.est), html: res },
      { k: 'eq', t: 'Equipo', clase: 'tl-eq', val: o => o.c && o.c.equipo, html: o => o.c && o.c.equipo ? h(o.c.equipo) : '—' },
    ],
    filtros: [{ k: 'tal', t: 'Taladro', ops: tals.map(k => [k, nomTal(D, k)]), test: (o, x) => o.tal === x }, { k: 'res', t: 'Resultado', ops: Object.keys(CS).map(k => [k, CS[k][0]]), test: (o, x) => o.est === x }],
    busca: o => o._b,
    extra: `<span class="der"><span class="eti" data-tip="Diferencia de días hasta la que inicio y fin se dan por iguales">Tolerancia</span>${selector('tol', String(tol), TOL)}</span>` };
  const e = estadoTabla(c.v, TP), f = e.f, x = filtrar(c.v, d), base = filtrar(c.v, d, ['res']), ambos = base.filter(o => o.r && o.c), n = k => base.filter(o => o.est === k).length, dif = base.filter(o => o.est !== 'ok').length;
  const dfs = ambos.map(o => o.df).sort((p, q) => p - q), med = dfs.length ? dfs[Math.floor(dfs.length / 2)] : null, zc = String(+c.e.zc || 6);
  const porClu = filasClu(ALL.filter(o => !f.tal || o.tal === f.tal));
  const una = (k, titulo, icono, pie, extra = 0) => cifra({ titulo, icono, valor: num(n(k) + extra), sufijo: n(k) + extra === 1 ? 'pozo' : 'pozos', sel: f.res === k, attr: filtra(TP, 'res', k), pie,
    grafico: partida([{ valor: n(k) + extra, clase: CS[k][2], tip: `${titulo}: ${n(k) + extra}` }, { valor: base.length - n(k) - extra, clase: 'resto', tip: `Los demás: ${base.length - n(k) - extra}` }]) });
  const dc = { id: TC, cosa: 'clústeres', titulo: 'Diferencias por clúster', icono: 'tabla', filas: porClu, por: 25, sinBarra: true,
    cabecera: `<span class="eti" data-tip="Inicio = primera perforación · fin = último completamiento · Δ = Construcción − RyC, en días">${ico('info')}${plural(porClu.length, 'clúster', 'clústeres')} · Δ = Construcción − RyC</span>`,
    cols: [
      { k: 'tal', t: 'Taladro', val: r => ordenTal(r.tal) * 1e3 + tals.indexOf(r.tal), html: r => h(nomTal(D, r.tal)) },
      { k: 'cl', t: 'Clúster RyC', val: r => r.cl, html: r => r.cl ? `<b>${h(r.cl)}</b>` : '—' },
      { k: 'clC', t: 'Clúster Construcción', clase: 'tl-eq', val: r => r.clC, html: r => h(r.clC || '—') },
      { k: 'ryc', t: 'RyC', val: r => r.rI, html: r => r.rI ? h(rango(r.rI, r.rF)) : '—' },
      { k: 'con', t: 'Construcción', val: r => r.cI, html: r => r.cI ? h(rango(r.cI, r.cF)) : '—' },
      { k: 'di', t: 'Δ inicio', n: 1, val: r => r.di, html: r => delta(r.di, tol) },
      { k: 'df', t: 'Δ fin', n: 1, val: r => r.df, html: r => delta(r.df, tol) },
      { k: 'pz', t: 'Pozos RyC / Constr.', n: 1, val: r => r.pzR - r.pzC, html: r => `<b class="${r.pzR !== r.pzC ? 'mal' : ''}"${r.pzR !== r.pzC ? ' data-tip="Las dos rutas no tienen los mismos pozos"' : ''}>${num(r.pzR)} / ${num(r.pzC)}</b>` },
    ] };
  return `${barraFiltros(c.v, d)}
  <div class="bento">
    <section class="hero c5 fin"><header><span class="hero-ic">${ico('distinto')}</span><div><span class="eti">Pozos con diferencia</span></div>
      <span class="hero-i"><span class="ins" data-tip="Para cada pozo, el RyC va del inicio de la perforación al fin del completamiento; Construcción, la barra del pozo en su ruta. Δ positivo: Construcción lo programa más tarde.">${ico('info')}Δ = Construcción − RyC</span><span class="ins">tolerancia ${h(tolTxt)}</span></span></header>
      <p class="xl">${num(dif)}<small class="suf">de ${plural(base.length, 'pozo', 'pozos')}</small></p>
      ${base.length ? puntos(base.map(o => ({ on: o.est === 'ok', tipo: o.est === 'ok' ? '' : 'mal', tip: `${o.k} · ${CS[o.est][0]}` }))) : ''}
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Pozos en ambas rutas', icono: 'copia', valor: num(ambos.length), sufijo: `de ${num(base.length)}`, tip: `Ventana del RyC: ${rango(...D.ventana)}`, pie: `<span>RyC ${h(mesCorto(D.ventana[0]))} → ${h(mesCorto(D.ventana[1]))}</span>` })}
      ${una('ok', 'Coinciden', 'visto', `<span>dentro de ${h(tolTxt)}</span>`)}
      ${una('tarde', 'Construcción más tarde', 'reloj', `<span>mediana Δ fin <b>${med == null ? '—' : `${signo(med)} d`}</b></span>`)}
      ${una('temprano', 'Construcción más temprano', 'rayo', `<span>por más de ${h(tolTxt)}</span>`)}
      ${una('soloR', 'Solo en RyC', 'no', '<span>Construcción no los tiene</span>')}
      ${una('soloC', 'Solo en Construcción', 'mas', `<span>en la ventana del RyC</span>${n('tal') ? `<button class="ins${f.res === 'tal' ? ' e-INDETERMINADA' : ''}" ${filtra(TP, 'res', 'tal')}>${plural(n('tal'), 'con taladro distinto', 'con taladro distinto')}</button>` : '<span>0 con taladro distinto</span>'}`)}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: 'Ruta por taladro: RyC y Construcción', icono: 'calendario', extra: controles('zc', zc, ZR, D.hoy, .35),
      cuerpo: `${ganttCmp(c, x, ALL)}${leyenda(mu('gris', 'RyC'), mu('on', 'Coincide'), mu('acento', 'Construcción más tarde'), mu('pend', 'Construcción más temprano'), mu('resto', 'Solo en Construcción o taladro distinto'), muestra('lin', 'Hoy'), muestra('fuera', 'Fuera de la ventana del RyC'))}` })}
    ${tarjetaTabla(c.v, dc)}
    ${tarjetaTabla(c.v, { ...d, extra: '', cabecera: `<span class="eti">${plural(x.length, 'pozo', 'pozos')} · inicio = primera perforación · fin = último completamiento</span>` })}
  </div>`;
}

export function vista(c) {
  const tab = ['ryc', 'ruta', 'cmp'].includes(c.e.tab) ? c.e.tab : 'ryc', nDif = cruzar(c.D, tolDe(c)).filter(o => o.est !== 'ok').length;
  return `${pestanas('tab', tab, [['ryc', 'RyC · ruta y conexionado'], ['ruta', 'Ruta de construcción'], ['cmp', 'Comparación', nDif]])}${tab === 'ruta' ? vRuta(c) : tab === 'cmp' ? vCmp(c) : vRyc(c)}`;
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
