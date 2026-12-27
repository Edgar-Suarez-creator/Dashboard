// Estaciones: avance de los aliados (programado y ejecutado) y su línea de tiempo por actividad, jul 2026 – mar 2027.
// Lee DATA de la página publicada del tablero. Inventario de funciones que cumple: inventario/05_timeline_estaciones.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, selector, datos, ficha as ventana, fechaCorta, diasEntre, masDias, plural, gantt, pon, alterna, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'est';
const DESDE = '2026-07-01', HASTA = '2027-03-31', PARADA = '2026-10-10';   // ventana de la línea de tiempo y parada de planta
const EST = { atr: 'Con atraso', prog: 'En progreso', pend: 'Pendiente', comp: 'Completa' };
const MUESTRA = { comp: 'on', prog: 'gris', atr: 'acento', pend: 'pend' };
const NIVELES = [['0', 'Aliados'], ['1', 'Madres'], ['2', 'Nivel 2'], ['3', 'Todo']], ZOOM = [['4', 'Mes'], ['7', 'Quincena'], ['13', 'Semana']];

// Más de 5 puntos por debajo de lo programado es atraso.
const estadoDe = (e, p) => e >= .995 ? 'comp' : e < p - .05 ? 'atr' : e > .005 ? 'prog' : 'pend';
const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const pc = v => num(Math.round((v || 0) * 100)), pc1 = v => num((v || 0) * 100, 1);
const pp = d => `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 1)} pp`;
const diaMes = iso => `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}`;
const rango = (a, b) => `${a.slice(0, 4) === b.slice(0, 4) ? diaMes(a) : fechaCorta(a)} → ${fechaCorta(b)}`;
// «03-dic-2026» → «3 dic 2026»
const fechaTexto = t => { const m = /^(\d{1,2})-([a-z]{3})-(\d{4})$/i.exec(String(t || '')); return m && MESES.includes(m[2].toLowerCase()) ? `${+m[1]} ${m[2].toLowerCase()} ${m[3]}` : String(t || ''); };
const corta = (t, n) => String(t).length > n ? String(t).slice(0, n - 1).trimEnd() + '…' : String(t);

export async function cargar({ texto: leer, constante, tablero }) {
  const D = constante(await leer(tablero.href), 'DATA'), ahora = new Date(), dos = n => String(n).padStart(2, '0');
  const hoy = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`, acts = [], A = {};
  D.aliados.forEach(al => {
    const L = D.todo[al] || [], por = new Map(L.map(a => [a.id, a]));
    L.forEach(a => {
      const e = a.pctEjec || 0, p = a.pctProg || 0;
      a.i = acts.length; acts.push(a);
      a.al = al; a.kids = []; a.mad = a.parent != null ? por.get(a.parent) || null : null;
      a.est = estadoDe(e, p); a.d = (e - p) * 100; a.rc = a.ruta === 'Sí';
      a.leg = a.fin < DESDE && e >= .995;   // cerrada antes de la ventana
      a.hito = !a.duracion && a.comienzo === a.fin;
    });
    L.forEach(a => {
      if (a.mad) a.mad.kids.push(a);
      a.anc = []; for (let m = a.mad; m; m = m.mad) a.anc.unshift(m);
    });
    L.forEach(a => { a.hoja = !a.kids.length; a.v30 = a.hoja && (a.pctEjec || 0) < .995 && a.fin >= hoy && diasEntre(hoy, a.fin) <= 30; });
    // Avance del aliado: el oficial del PDT si viene; si no, el de sus actividades madre vigentes ponderado por duración.
    const R = (D.resumen || {})[al], raices = L.filter(a => !a.mad && !a.leg), base = raices.length ? raices : L, cta = { comp: 0, atr: 0, prog: 0, pend: 0 };
    const pond = k => { const w = base.reduce((t, a) => t + Math.max(a.duracion || 0, 0), 0); return w > 0 ? base.reduce((t, a) => t + Math.max(a.duracion || 0, 0) * (a[k] || 0), 0) / w : media(base.map(a => a[k] || 0)); };
    const extremo = (k, mayor) => L.map(a => a[k]).filter(Boolean).sort().at(mayor ? -1 : 0) || '';
    L.forEach(a => cta[a.est]++);
    const s = { al, acts: L, total: L.length, madres: L.filter(a => !a.mad).length, rc: L.filter(a => a.rc).length, cta, oficial: !!R, desc: R ? R.descripcion || '' : '',
      ej: R ? R.pctEjec : pond('pctEjec'), pg: R ? R.pctProg : pond('pctProg'), comienzo: (R && R.comienzo) || extremo('comienzo'), fin: (R && R.fin) || extremo('fin', true), pron: (R && R.pronostico) || extremo('pronostico', true) };
    s.est = estadoDe(s.ej, s.pg); s.d = (s.ej - s.pg) * 100;
    A[al] = s;
  });
  return { aliados: D.aliados, A, acts, vivas: acts.filter(a => !a.leg), hoy, corte: fechaTexto(D.corte), actualizado: fechaTexto(D.actualizado), fuente: String(D.fuente || '').replace(/\.xlsx$/i, '') };
}

export const cabecera = c => `<span class="eti" data-tip="${h(`Fuente: ${c.D.fuente}`)}">${ico('reloj')}Corte ${h(c.D.corte)} · actualizado ${h(c.D.actualizado)}</span>`;

// --- Piezas ---------------------------------------------------------------------
const insEstado = a => a.est === 'comp' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Completa</span>` : a.est === 'atr' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Con atraso</span>`
  : a.est === 'pend' ? '<span class="ins"><i class="m-pend"></i>Pendiente</span>' : `<span class="ins">${ico('reloj')}En progreso</span>`;
const insRC = '<span class="ins min" data-tip="Ruta crítica"><i></i>Ruta crítica</span>';
const dif = d => `<b${d < -5 ? ' class="mal"' : ''}>${pp(d)}</b>`;
const tarde = (fin, pron) => { const n = pron && fin ? diasEntre(fin, pron) : 0; return n > 0 ? `<small class="bl mal">${plural(n, 'día', 'días')} después</small>` : n < 0 ? `<small class="bl">${plural(-n, 'día', 'días')} antes</small>` : ''; };
const tipAct = a => `${a.descripcion} · Plan ${rango(a.comienzo, a.fin)} · Pronóstico ${fechaCorta(a.pronostico)} · Programado ${pc(a.pctProg)} % · ejecutado ${pc(a.pctEjec)} % · ${pp(a.d)} · ${a.al} · nivel ${a.nivel}${a.rc ? ' · ruta crítica' : ''}`;
const tipAliado = s => `${plural(s.total, 'actividad', 'actividades')} · ${plural(s.madres, 'madre', 'madres')} · ${plural(s.cta.comp, 'completa', 'completas')} · ${s.cta.prog} en curso · ${plural(s.cta.pend, 'pendiente', 'pendientes')} · ${s.cta.atr} con atraso${s.oficial ? '' : ' · sin avance oficial del PDT: sale de sus actividades madre'}`;
// Pista con lo ejecutado y, encima, la marca de lo programado.
const pista = (e, p, atr) => `<div class="pista"><i class="${atr ? 'acento' : ''}" style="width:${(Math.min(1, e || 0) * 100).toFixed(1)}%"></i><u style="left:${(Math.min(1, p || 0) * 100).toFixed(1)}%"></u></div>`;
const programado = '<span class="mu"><i class="lin"></i>Programado</span>';

// --- Tabla de actividades y filtros ---------------------------------------------------
const COLS = [
  { k: 'est', t: 'Estado', val: a => a.est, html: a => `<span class="fichas">${insEstado(a)}${a.rc ? insRC : ''}</span>` },
  { k: 'desc', t: 'Actividad', clase: 'ancha', val: a => a.descripcion, html: a => `${h(a.descripcion)}${a.mad ? `<small class="bl">${h(a.anc.map(m => m.descripcion).join(' › '))}</small>` : ''}` },
  { k: 'al', t: 'Aliado', val: a => a.al, html: a => `${h(a.al)}<small class="bl">nivel ${a.nivel}</small>` },
  { k: 'com', t: 'Comienzo', val: a => a.comienzo, html: a => h(fechaCorta(a.comienzo)) },
  { k: 'fin', t: 'Fin plan', val: a => a.fin, html: a => h(fechaCorta(a.fin)) },
  { k: 'pron', t: 'Pronóstico', val: a => a.pronostico, html: a => `${h(fechaCorta(a.pronostico))}${a.est === 'comp' ? '' : tarde(a.fin, a.pronostico)}` },
  { k: 'pg', t: 'Programado', n: 1, val: a => a.pctProg, html: a => `${pc(a.pctProg)} %` },
  { k: 'ej', t: 'Ejecutado', n: 1, val: a => a.pctEjec, html: a => `<b>${pc(a.pctEjec)} %</b>` },
  { k: 'd', t: 'Diferencia', n: 1, val: a => a.d, html: a => dif(a.d) },
];
function def(c) {
  const D = c.D, f = estadoTabla(c.v, T).f;
  return {
    id: T, cosa: 'actividades', titulo: 'Actividades', icono: 'lista', filas: f.cerr ? D.acts : D.vivas, por: 25, sinBarra: true, orden: ['d', 1], cols: COLS,
    filtros: [
      { k: 'aliado', t: 'Aliado', ops: D.aliados.map(a => [a, a]), test: (a, x) => a.al === x },
      { k: 'estado', t: 'Estado', ops: Object.entries(EST), test: (a, x) => a.est === x },
    ],
    chips: [{ k: 'rc', t: 'Ruta crítica', test: a => a.rc }, { k: 'v30', t: 'Vencen en 30 días', test: a => a.v30 }, { k: 'hoja', t: 'Solo último nivel', test: a => a.hoja },
      { k: 'cerr', t: 'Ver cerradas antes de jul 2026', test: () => true }],   // sin marcar, las cerradas antes de la ventana no entran (ver `filas`)
    busca: a => a.descripcion,
    fila: a => `class="clic" ${abre(a.i)}`,
  };
}

// --- Resumen ----------------------------------------------------------------------
function resumen(c, d, e, F) {
  const D = c.D, f = e.f, S = (f.aliado && D.A[f.aliado] ? [f.aliado] : D.aliados).map(al => D.A[al]);
  const ej = media(S.map(s => s.ej)), pg = media(S.map(s => s.pg)), x = F(), sinOficial = S.filter(s => !s.oficial).map(s => s.al);
  const hojas = F('estado', 'hoja').filter(a => a.hoja), atr = hojas.filter(a => a.est === 'atr').sort((a, b) => a.d - b.d);
  const v30 = F('v30').filter(a => a.v30).sort((a, b) => a.fin.localeCompare(b.fin)), rcs = F('rc').filter(a => a.rc), rcAb = rcs.filter(a => (a.pctEjec || 0) < .995);
  const porEst = F('estado'), nEst = k => porEst.filter(a => a.est === k).length, ocultas = D.acts.length - D.vivas.length;
  const semanas = [0, 1, 2, 3, 4].map(i => ({ i, n: v30.filter(a => Math.min(4, Math.floor(diasEntre(D.hoy, a.fin) / 7)) === i).length }));
  const lista = (titulo, icono, rs, q, valor, vacio) => tarjeta({ ancho: 'c6', clase: 'riesgo', titulo, icono, extra: `<span class="eti">${plural(rs.length, 'actividad', 'actividades')} de último nivel</span>`,
    cuerpo: rs.length ? `<ul>${rs.slice(0, 6).map(a => `<li ${abre(a.i)} ${boton} data-tip="${h(tipAct(a))}"><b>${h(fechaCorta(a.fin))}</b><span>${h(a.descripcion)}<small>${h(a.al)}${a.mad ? ' · ' + h(a.mad.descripcion) : ''}</small></span>${valor(a)}</li>`).join('')}</ul>
      ${rs.length > 6 ? `<p class="pie-b"><button class="btn mini" data-a="lista" data-q="${q}">${ico('lista')}Ver las ${num(rs.length)}</button></p>` : ''}` : nada(vacio) });
  const dAl = {
    id: 'est-al', cosa: 'aliados', titulo: 'Aliados', icono: 'equipo', filas: D.aliados.map(al => D.A[al]), por: 25, sinBarra: true,
    cabecera: `${mu('on', 'Ejecutado')}${mu('acento', 'Con atraso')}${programado}`,
    cols: [
      { k: 'al', t: 'Aliado', clase: 'ancha', val: s => s.al, html: s => `<b>${h(s.al)}</b>${s.desc ? `<small class="bl" data-tip="${h(s.desc)}">${h(corta(s.desc, 64))}</small>` : '<small class="bl">Sin avance oficial del PDT</small>'}` },
      { k: 'ej', t: 'Avance', val: s => s.ej, html: s => `<div class="est-av" data-tip="${h(`Ejecutado ${pc1(s.ej)} % · programado ${pc1(s.pg)} %`)}">${pista(s.ej, s.pg, s.est === 'atr')}<b>${pc(s.ej)} %</b><small>prog. ${pc(s.pg)} %</small></div>` },
      { k: 'd', t: 'Diferencia', n: 1, val: s => s.d, html: s => dif(s.d) },
      { k: 'fin', t: 'Fin plan', val: s => s.fin, html: s => h(fechaCorta(s.fin)) },
      { k: 'pron', t: 'Pronóstico', val: s => s.pron, html: s => `${h(fechaCorta(s.pron))}${tarde(s.fin, s.pron)}` },
      { k: 'total', t: 'Actividades', n: 1, val: s => s.total, html: s => `${num(s.total)}<small class="bl">${plural(s.madres, 'madre', 'madres')}</small>` },
      { k: 'estado', t: 'Por estado', val: s => s.cta.atr, html: s => `<div class="est-pe" data-tip="${h(tipAliado(s))}">${partida(Object.keys(MUESTRA).map(k => ({ valor: s.cta[k], clase: MUESTRA[k], tip: `${EST[k]}: ${s.cta[k]}` })))}<small>${s.cta.comp} compl. · ${s.cta.prog} en curso · <span class="${s.cta.atr ? 'mal' : ''}">${s.cta.atr} con atraso</span></small></div>` },
      { k: 'rc', t: 'Ruta crítica', n: 1, val: s => s.rc, html: s => s.rc ? num(s.rc) : '—' },
      { k: 'ver', t: '', html: s => `<button class="icb mini" ${abre(s.al, 'aliado')} aria-label="Detalle de ${h(s.al)}" data-tip="Contrato y actividades madre">${ico('info')}</button>` },
    ],
    fila: s => `class="clic${f.aliado === s.al ? ' sel' : ''}" ${filtra(T, 'aliado', s.al)}`,
  };
  return `
    <section class="hero c5"><header><span class="hero-ic">${ico('grafico')}</span><div><span class="eti">Avance ejecutado</span></div>
      <span class="hero-i"><span class="ins"${sinOficial.length ? ` data-tip="${h(`Avance oficial del PDT. ${sinOficial.join(' y ')}: sin avance oficial, sale de sus actividades madre ponderadas por duración.`)}"` : ''}>${S.length === 1 ? h(S[0].al) : `promedio de ${plural(S.length, 'aliado', 'aliados')}`}</span></span></header>
      <p class="xl">${pc1(ej)}<small class="suf">%</small></p>
      <div class="trio"><div><span class="eti">Programado</span><b class="dato">${pc1(pg)} %</b></div><div><span class="eti">Diferencia</span><b class="dato${(ej - pg) * 100 < -5 ? ' mal' : ''}">${pp((ej - pg) * 100)}</b></div>
        <div><span class="eti">Actividades</span><b class="dato">${num(S.reduce((t, s) => t + s.total, 0))}</b></div></div>
    </section>
    <div class="c7 mosaico dos">
      ${cifra({ titulo: 'Con atraso', icono: 'alerta', valor: num(atr.length), sufijo: `de ${num(hojas.length)}`, sel: f.estado === 'atr' && !!f.hoja, attr: 'data-a="atr"', tip: 'Actividades de último nivel con lo ejecutado más de 5 puntos por debajo de lo programado',
        grafico: partida([{ valor: atr.length, clase: 'acento', tip: `Con atraso: ${atr.length}` }, { valor: hojas.length - atr.length, clase: 'gris', tip: `Las demás: ${hojas.length - atr.length}` }]), pie: '<span>actividades de último nivel</span>' })}
      ${cifra({ titulo: 'Vencen en 30 días', icono: 'calendario', valor: num(v30.length), sufijo: v30.length === 1 ? 'actividad abierta' : 'actividades abiertas', sel: !!f.v30, attr: `data-a="tch" data-t="${T}" data-k="v30"`, tip: 'Actividades de último nivel sin terminar cuyo fin del plan cae en los próximos 30 días',
        grafico: minicols(semanas.map(s => ({ valor: s.n, tip: `${fechaCorta(masDias(D.hoy, s.i * 7))} a ${fechaCorta(masDias(D.hoy, s.i === 4 ? 30 : s.i * 7 + 6))}: ${s.n}` }))), pie: `<span>hasta el ${h(fechaCorta(masDias(D.hoy, 30)))}</span>` })}
      ${cifra({ titulo: 'Ruta crítica abierta', icono: 'ruta', valor: num(rcAb.length), sufijo: `de ${num(rcs.length)}`, sel: !!f.rc, attr: `data-a="tch" data-t="${T}" data-k="rc"`, tip: 'Actividades de ruta crítica con menos del 100 % ejecutado',
        grafico: partida([{ valor: rcs.length - rcAb.length, clase: 'on', tip: `Terminadas: ${rcs.length - rcAb.length}` }, { valor: rcAb.length, clase: 'pend', tip: `Abiertas: ${rcAb.length}` }]), pie: `${mu('on', `Terminadas ${rcs.length - rcAb.length}`)}${mu('pend', `Abiertas ${rcAb.length}`)}` })}
      <section class="card kpi"${!f.cerr && ocultas ? ` data-tip="${h(`${num(ocultas)} cerradas antes de jul 2026 no se cuentan`)}"` : ''}><span class="eti">${ico('lista')}Actividades por estado</span>
        <p class="m">${num(porEst.length)}<small>de ${num(D.acts.length)}</small></p>
        ${partida(Object.keys(MUESTRA).map(k => ({ valor: nEst(k), clase: MUESTRA[k], tip: `${EST[k]}: ${nEst(k)}` })))}
        <p class="pie est-ley">${Object.keys(MUESTRA).map(k => `<span class="mu${f.estado === k ? ' sel' : ''}" ${filtra(T, 'estado', k)} ${boton}><i class="${MUESTRA[k]}"></i>${EST[k]} ${num(nEst(k))}</span>`).join('')}</p></section>
    </div>
    ${tarjetaTabla(c.v, dAl)}
    ${lista('Vencen en los próximos 30 días', 'reloj', v30, 'v30', a => `<em class="${a.est === 'atr' ? '' : 'n'}">${pc(a.pctEjec)} %</em>`, 'Sin vencimientos en 30 días')}
    ${lista('Mayor atraso frente a lo programado', 'alerta', atr, 'atr', a => `<em>${pp(a.d)}</em>`, 'Sin atrasos')}
    ${tarjetaTabla(c.v, { ...d, cabecera: `<span class="eti">${plural(x.filter(a => a.est === 'atr').length, 'con atraso', 'con atraso')} · ${plural(x.filter(a => a.rc).length, 'de ruta crítica', 'de ruta crítica')}</span>` })}`;
}

// --- Línea de tiempo ------------------------------------------------------------------
// Lunes de la ventana y primeros de mes: cabecera de semanas y rejilla.
const LUNES = [], MES1 = [];
for (let d = DESDE; d <= HASTA; d = masDias(d, 1)) { if (new Date(d + 'T00:00:00Z').getUTCDay() === 1) LUNES.push(d); if (d.endsWith('-01') && d !== DESDE) MES1.push(d); }
// gantt() escapa sus textos: lo que lleva HTML propio (botones de la etiqueta, marca de lo programado) entra como una marca que después se cambia por su HTML.
const piezas = () => { const p = []; return { pon: html => `\uE000${p.push(html) - 1}\uE001`, quita: s => s.replace(/\uE000(\d+)\uE001/g, (_, n) => p[+n]) }; };
const TIPO = { comp: '', prog: 'suave av', atr: 'suave atr av', pend: 'pend av' };

function barrasDe(a, m) {
  const tip = tipAct(a), attr = abre(a.i), e = a.pctEjec || 0, p = Math.round((a.pctProg || 0) * 100);
  if (a.fin < DESDE) return { barras: [{ ini: DESDE, fin: DESDE, tipo: 'pega', texto: `‹ Fin del plan ${fechaCorta(a.fin)} · ${pc(e)} %${a.est === 'atr' ? ' · vencida' : ''}`, tip, attr }] };
  if (a.comienzo > HASTA) return { barras: [{ ini: HASTA, fin: HASTA, tipo: 'pega der', texto: `Inicia el ${fechaCorta(a.comienzo)} ›`, tip, attr }] };
  const texto = `${a.comienzo < DESDE ? '‹ ' : ''}${rango(a.comienzo, a.fin)}`, rot = f => f < HASTA ? [{ ini: masDias(f, 1), fin: masDias(f, 1), tipo: 'rot', texto }] : a.comienzo > DESDE ? [{ ini: a.comienzo, fin: a.comienzo, tipo: 'rot izq', texto }] : [];
  if (a.hito) return { hitos: [{ f: a.fin, tipo: a.est === 'comp' ? '' : a.est === 'atr' ? 'acento' : 'pend', tip, attr }], barras: rot(a.fin).map(r => ({ ...r, texto: fechaCorta(a.fin) })) };
  const sigue = a.est !== 'comp' && a.pronostico > a.fin && a.fin < HASTA, hasta = sigue ? (a.pronostico > HASTA ? HASTA : a.pronostico) : a.fin;
  return { barras: [
    { ini: a.comienzo, fin: a.fin, tipo: TIPO[a.est], avance: a.est === 'prog' || a.est === 'atr' ? e : null, texto: a.est !== 'comp' && p > 0 && p < 100 ? m.pon(`<u class="pm" style="left:${p}%"></u>`) : '', tip, attr },
    ...(sigue ? [{ ini: masDias(a.fin, 1), fin: a.pronostico, tipo: 'pron', tip: `Pronóstico ${fechaCorta(a.pronostico)} · ${plural(diasEntre(a.fin, a.pronostico), 'día', 'días')} después del plan`, attr }] : []),
    ...rot(hasta)] };
}

function tiempo(c, d, e, F) {
  const D = c.D, f = e.f, px = ZOOM.some(z => z[0] === String(c.e.px)) ? +c.e.px : 7, nivel = NIVELES.some(n => n[0] === c.e.hasta) ? c.e.hasta : '1';
  const filtrando = !!(f.estado || f.rc || f.v30 || f.hoja || String(e.q || '').trim()), dentro = filtrando ? new Set(F().map(a => a.i)) : null;
  const m = piezas(), flecha = (abierta, k) => `<button class="pl" ${k ? alterna(k) : 'disabled'} aria-expanded="${abierta}" aria-label="${abierta ? 'Plegar' : 'Desplegar'}">${ico('abajo')}</button>`;
  const filas = [{ etiqueta: 'Actividad', sub: 'Ejecutado', clase: 'sem', barras: [...(LUNES[0] > DESDE ? [{ ini: DESDE, fin: masDias(LUNES[0], -1), tipo: 'sem' }] : []),
    ...LUNES.map(l => ({ ini: l, fin: masDias(l, 6), tipo: 'sem', texto: px >= 7 || +l.slice(8) <= 7 ? String(+l.slice(8)) : '', tip: `Semana del ${fechaCorta(l)}` }))] }];
  let vistas = 0;
  (f.aliado && D.A[f.aliado] ? [f.aliado] : D.aliados).forEach(al => {
    // Hasta qué nivel se despliega este aliado: el general o el suyo (Expandir, Contraer). Cambiar el general descarta lo que se abrió a mano.
    const s = D.A[al], kn = `h${nivel}|${al}`, suyo = NIVELES.some(n => n[0] === c.e[kn]) ? c.e[kn] : nivel, clave = x => `${x}${nivel}${suyo}|`;
    const abierta = a => filtrando || ((a.nivel < +suyo) !== !!c.e[clave('o') + a.i]), L = f.cerr ? s.acts : s.acts.filter(a => !a.leg), va = new Set(L.map(a => a.i));
    const forzado = filtrando || !!f.aliado, alAbierto = forzado || ((+suyo >= 1) !== !!c.e[clave('p') + al]);
    let vis;
    if (filtrando) {   // lo que cumple el filtro y, para ubicarlo, sus actividades madre
      const van = new Set();
      L.forEach(a => { if (dentro.has(a.i)) { van.add(a.i); a.anc.forEach(x => van.add(x.i)); } });   // `vis` sale de L: una madre cerrada antes de la ventana no vuelve por aquí
      if (!van.size) return;
      vis = L.filter(a => van.has(a.i));
    } else vis = alAbierto ? L.filter(a => a.anc.every(x => !va.has(x.i) || abierta(x))) : [];   // una madre oculta no esconde a sus hijas abiertas
    vistas += vis.length;
    filas.push({ nivel: 0, clase: `ali e-${s.est}`, sub: `${pc(s.ej)} %`,
      etiqueta: m.pon(`${flecha(alAbierto, forzado ? '' : clave('p') + al)}<button class="ds${f.aliado === al ? ' sel' : ''}" ${filtra(T, 'aliado', al)} data-tip="${h(s.desc || tipAliado(s))}">${h(al)}</button>`),
      barras: [{ ini: DESDE, fin: DESDE, tipo: 'pega cab', texto: m.pon(`${filtrando ? '' : `<button class="chip" aria-pressed="${suyo === '3'}" ${pon(kn, '3')}>Expandir</button><button class="chip" aria-pressed="${suyo === '1' && c.e[kn] === '1'}" ${pon(kn, '1')}>Contraer</button>`}
        <button class="res" ${abre(al, 'aliado')} data-tip="${h(tipAliado(s))}">Ejecutado <strong>${pc1(s.ej)} %</strong> · programado <strong>${pc1(s.pg)} %</strong> · <strong${s.d < -5 ? ' class="mal"' : ''}>${pp(s.d)}</strong> · fin <strong>${h(fechaCorta(s.fin))}</strong> · pronóstico <strong${s.pron > s.fin ? ' class="mal"' : ''}>${h(fechaCorta(s.pron))}</strong></button>`) }] });
    vis.forEach(a => {
      const ab = abierta(a), hijos = a.kids.length;
      filas.push({ nivel: a.nivel, clase: `e-${a.est}${filtrando ? dentro.has(a.i) ? ' hit' : ' ctx' : ''}`, sub: `${pc(a.pctEjec)} %`, ...barrasDe(a, m),
        etiqueta: m.pon(`${hijos ? flecha(ab, filtrando ? '' : clave('o') + a.i) : '<i class="pl"></i>'}<button class="ds" ${abre(a.i)} data-tip="${h(a.descripcion)}">${h(a.descripcion)}</button>${hijos && !ab ? `<span class="cta" data-tip="${h(plural(hijos, 'subactividad', 'subactividades'))}">${hijos}</span>` : ''}${a.rc ? '<span class="rc" data-tip="Ruta crítica">RC</span>' : ''}`) });
    });
  });
  const marcas = [...LUNES.map(l => ({ f: l, clase: 'sem' })), ...MES1.map(l => ({ f: l, clase: 'mes' })), { f: PARADA, clase: 'parada', tip: `Parada de planta · ${fechaCorta(PARADA)}` }];
  return tarjeta({ ancho: 'c12', titulo: 'Línea de tiempo', icono: 'calendario',
    extra: `<span class="eti">${plural(vistas, 'actividad', 'actividades')} a la vista</span><span class="eti">Mostrar hasta</span>${selector('hasta', nivel, NIVELES)}<span class="eti">Zoom</span>${selector('px', String(px), ZOOM)}<button class="btn mini" data-a="hoy">${ico('calendario')}Hoy</button>`,
    cuerpo: filas.length > 1 ? `<div class="est-g" style="--px:${px}px">${m.quita(gantt(filas, { desde: DESDE, hasta: HASTA, hoy: D.hoy, px, marcas }))}</div>
      <p class="fichas est-ley">${mu('on', 'Ejecutado o completa')}${mu('resto', 'Por ejecutar')}${mu('acento', 'Atraso de más de 5 pp')}${mu('pend', 'Pendiente o pronóstico')}${programado}<span class="mu"><i class="rombo"></i>Hito</span><span class="mu"><i class="hoy"></i>Hoy</span><span class="mu"><i class="par"></i>Parada de planta · ${h(fechaCorta(PARADA))}</span><span class="mu"><span class="rc">RC</span>Ruta crítica</span></p>` : nada('Sin actividades con este filtro') });
}

export function vista(c) {
  const d = def(c), e = estadoTabla(c.v, T), F = (...salvo) => filtrar(c.v, d, salvo), tab = c.e.tab === 'tiempo' ? 'tiempo' : 'resumen';
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['tiempo', 'Línea de tiempo']])}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'tiempo' ? tiempo(c, d, e, F) : resumen(c, d, e, F)}</div>`;
}

// La línea de tiempo conserva su desplazamiento al repintar; la primera vez, y al cambiar el zoom, queda en hoy.
const xHoy = (hoy, px) => Math.max(0, (diasEntre(DESDE, hoy) - 45) * px);
export function despues(c, el) {
  const g = el.querySelector('.est-g .gg'), px = +c.e.px || 7, s = c.e.sc;
  if (!g) return;
  if (s && s.px === px) { g.scrollLeft = s.x; g.scrollTop = s.y; } else g.scrollLeft = xHoy(c.D.hoy, px);
  g.addEventListener('scroll', () => { c.e.sc = { x: g.scrollLeft, y: g.scrollTop, px }; }, { passive: true });
}

// --- Ventanas ---------------------------------------------------------------------
const avance = (e, p, atr) => barras([{ etiqueta: 'Programado', valor: (p || 0) * 100, cero: true, tipo: 'gris', texto: `${pc(p)} %` }, { etiqueta: 'Ejecutado', valor: (e || 0) * 100, cero: true, tipo: atr ? 'acento' : '', texto: `${pc(e)} %` }], { max: 100, ticks: [0, 25, 50, 75, 100], fmt: t => `${t} %` });
const hijas = (titulo, rs) => rs.length ? `<section class="fd-g"><h3>${h(titulo)}</h3><ul class="est-h">${rs.map(k => `<li ${abre(k.i)} ${boton} data-tip="${h(tipAct(k))}"><span>${h(k.descripcion)}</span>${pista(k.pctEjec, k.pctProg, k.est === 'atr')}<b class="${k.est === 'atr' ? 'mal' : ''}">${pc(k.pctEjec)} %</b></li>`).join('')}</ul></section>` : '';
function fichaActividad(a) {
  return ventana({ titulo: a.descripcion, sub: `${a.al} · nivel ${a.nivel} · ${a.anc.map(m => m.descripcion).join(' › ') || 'actividad madre'}`, insignias: insEstado(a) + (a.rc ? insRC : ''), cuerpo: `
    ${datos([['Comienzo', h(fechaCorta(a.comienzo))], ['Fin plan', h(fechaCorta(a.fin))], ['Pronóstico', `${h(fechaCorta(a.pronostico))}${a.est === 'comp' ? '' : tarde(a.fin, a.pronostico)}`], ['Duración', a.hito ? 'Hito' : plural(Math.round((a.duracion || 0) * 10) / 10, 'día', 'días')],
      ['Ruta crítica', a.rc ? 'Sí' : 'No'], ['Estado', EST[a.est]]])}
    <section class="fd-g"><h3>Avance</h3>${avance(a.pctEjec, a.pctProg, a.est === 'atr')}${datos([['Ejecutado menos programado', dif(a.d)]])}</section>
    ${hijas(plural(a.kids.length, 'subactividad', 'subactividades'), a.kids)}` });
}
function fichaAliado(s) {
  const raices = s.acts.filter(a => !a.mad);
  return { clase: 'ancha', html: ventana({ titulo: s.al, sub: s.desc || 'Sin avance oficial del PDT: el avance sale de sus actividades madre, ponderadas por duración',
    insignias: insEstado(s), cuerpo: `
    ${datos([['Comienzo', h(fechaCorta(s.comienzo))], ['Fin plan', h(fechaCorta(s.fin))], ['Pronóstico', `${h(fechaCorta(s.pron))}${tarde(s.fin, s.pron)}`], ['Ejecutado menos programado', dif(s.d)],
      ['Actividades', `${num(s.total)} · ${plural(s.madres, 'madre', 'madres')}`], ['Completas', num(s.cta.comp)], ['En curso', num(s.cta.prog)], ['Pendientes', num(s.cta.pend)], ['Con atraso', `<span class="${s.cta.atr ? 'mal' : ''}">${num(s.cta.atr)}</span>`], ['Ruta crítica', num(s.rc)]])}
    <section class="fd-g"><h3>Avance</h3>${avance(s.ej, s.pg, s.est === 'atr')}</section>
    ${hijas(plural(raices.length, 'actividad madre', 'actividades madre'), raices)}` }) };
}
export const ficha = (d, c) => d.tipo === 'aliado' ? (c.D.A[d.id] ? fichaAliado(c.D.A[d.id]) : '') : c.D.acts[+d.id] ? fichaActividad(c.D.acts[+d.id]) : '';

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Actividades de último nivel con atraso: se pone y se quita de un clic.
  atr: (d, c) => c.tabla(T, e => { const puesto = e.f.estado === 'atr' && e.f.hoja; return { f: { ...e.f, estado: puesto ? '' : 'atr', hoja: puesto ? '' : true } }; }),
  // Las listas completas, en la tabla: las que vencen por fecha y las atrasadas de mayor a menor atraso.
  lista: (d, c) => c.tabla(T, e => d.q === 'v30' ? { f: { ...e.f, v30: true }, col: 'fin', dir: 1 } : { f: { ...e.f, estado: 'atr', hoja: true }, col: 'd', dir: 1 }, true),
  hoy: (d, c) => { const g = document.querySelector('#vista .est-g .gg'); if (g) g.scrollTo({ left: xHoy(c.D.hoy, +c.e.px || 7), behavior: 'smooth' }); },
};
