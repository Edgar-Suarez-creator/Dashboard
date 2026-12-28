// Estaciones: avance de los aliados (programado y ejecutado) y su línea de tiempo por actividad, jul 2026 – mar 2027.
// Lee DATA de la página publicada del tablero. Inventario de funciones que cumple: inventario/05_timeline_estaciones.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles, series } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, selector, datos, ficha as ventana, fechaCorta, diasEntre, masDias, plural, gantt, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'est';
export const DESDE = '2026-07-01', HASTA = '2027-03-31', PARADA = '2026-10-10';   // ventana de la línea de tiempo y parada de planta
export const EST = { atr: 'Con atraso', prog: 'En progreso', pend: 'Pendiente', comp: 'Completa' };
const NIVELES = [['0', 'Contratistas'], ['1', 'Madres'], ['2', 'Nivel 2'], ['3', 'Todo']], ZOOM = [['4', 'Mes'], ['7', 'Quincena'], ['13', 'Semana']];

// Más de 5 puntos por debajo de lo programado es atraso.
const estadoDe = (e, p) => e >= .995 ? 'comp' : e < p - .05 ? 'atr' : e > .005 ? 'prog' : 'pend';
export const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
const pc = v => num(Math.round((v || 0) * 100)), pc1 = v => num((v || 0) * 100, 1);
const pp = d => `${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d), 1)} pp`;
const diaMes = iso => `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}`;
const rango = (a, b) => `${a.slice(0, 4) === b.slice(0, 4) ? diaMes(a) : fechaCorta(a)} → ${fechaCorta(b)}`;
// «03-dic-2026» → «3 dic 2026»
const fechaTexto = t => { const m = /^(\d{1,2})-([a-z]{3})-(\d{4})$/i.exec(String(t || '')); return m && MESES.includes(m[2].toLowerCase()) ? `${+m[1]} ${m[2].toLowerCase()} ${m[3]}` : String(t || ''); };
// Zoom, nivel y lo desplegado a mano se recuerdan en el navegador, como en el tablero anterior.
const CLAVE = 'cse-estaciones';
const guardado = () => { try { const o = JSON.parse(localStorage.getItem(CLAVE)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
const nivelDe = c => [c.e.hasta, c.D.pref.hasta].find(v => NIVELES.some(n => n[0] === v)) || '1';
const pxDe = c => +[c.e.px, c.D.pref.px].map(String).find(v => ZOOM.some(z => z[0] === v)) || 7;
// Lo desplegado a mano vale mientras no cambie «Mostrar hasta»: { n: nivel general, al: { aliado: nivel }, o: { 'aliado|id': 1 }, p: { aliado: 1 } }.
// `o` y `p` son excepciones a lo que el nivel deja abierto: una actividad o un aliado plegado o desplegado a mano.
const manual = (c, nivel) => { const x = c.e.x || c.D.pref.x; return x && x.n === nivel && x.al && x.o && x.p ? x : { n: nivel, al: {}, o: {}, p: {} }; };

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
    // Se oculta lo cerrado antes de la ventana, salvo la madre que aún tiene algo vigente debajo: así nada vigente queda sin su madre.
    const oculta = a => a.oc ?? (a.oc = a.leg && a.kids.every(oculta));
    L.forEach(oculta);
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
  return { aliados: D.aliados, A, acts, vivas: acts.filter(a => !a.oc), pref: guardado(), hoy, corte: fechaTexto(D.corte), actualizado: fechaTexto(D.actualizado), fuente: String(D.fuente || '').replace(/\.xlsx$/i, '') };
}

export const cabecera = c => `<span class="eti" data-tip="${h(`Fuente: ${c.D.fuente}`)}">${ico('reloj')}Corte ${h(c.D.corte)} · actualizado ${h(c.D.actualizado)}</span>`;

// --- Piezas ---------------------------------------------------------------------
const insEstado = a => a.est === 'comp' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Completa</span>` : a.est === 'atr' ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Con atraso</span>`
  : a.est === 'pend' ? '<span class="ins"><i class="m-pend"></i>Pendiente</span>' : `<span class="ins">${ico('reloj')}En progreso</span>`;
const insRC = '<span class="ins min" data-tip="Ruta crítica"><i></i>Ruta crítica</span>';
const dif = d => `<b${d < -5 ? ' class="mal"' : ''}>${pp(d)}</b>`;
const tarde = (fin, pron) => { const n = pron && fin ? diasEntre(fin, pron) : 0; return n > 0 ? `<small class="bl dias mal">${plural(n, 'día', 'días')} después</small>` : n < 0 ? `<small class="bl dias">${plural(-n, 'día', 'días')} antes</small>` : ''; };
const tipAct = a => `${a.descripcion} · Plan ${rango(a.comienzo, a.fin)} · Pronóstico ${fechaCorta(a.pronostico)} · Programado ${pc(a.pctProg)} % · ejecutado ${pc(a.pctEjec)} % · ${pp(a.d)} · ${a.al} · nivel ${a.nivel}${a.rc ? ' · ruta crítica' : ''}`;
const tipAliado = s => `${plural(s.total, 'actividad', 'actividades')} · ${plural(s.madres, 'madre', 'madres')} · ${plural(s.cta.comp, 'completa', 'completas')} · ${s.cta.prog} en curso · ${plural(s.cta.pend, 'pendiente', 'pendientes')} · ${s.cta.atr} con atraso${s.oficial ? '' : ' · sin avance oficial del PDT: sale de sus actividades madre'}`;
// Pista con lo ejecutado y, encima, la marca de lo programado.
const pista = (e, p, atr) => `<div class="pista"><i class="${atr ? 'acento' : ''}" style="width:${(Math.min(1, e || 0) * 100).toFixed(1)}%"></i><u style="left:${(Math.min(1, p || 0) * 100).toFixed(1)}%"></u></div>`;
const programado = '<span class="mu"><i class="lin"></i>Programado</span>';

// --- Tabla de actividades y filtros ---------------------------------------------------
const COLS = [
  { k: 'desc', t: 'Actividad', clase: 'ancha', val: a => a.descripcion, html: a => { const ruta = a.anc.map(m => m.descripcion).join(' › '); return `<button class="enl-f" ${abre(a.i)}>${h(a.descripcion)}</button>${a.mad ? `<small class="bl" data-tip="${h(ruta)}">${h(ruta)}</small>` : ''}`; } },
  { k: 'al', t: 'Contratista', val: a => a.al, html: a => `<button class="est-ct" ${abre(a.al, 'aliado')} data-tip="Ver el contratista">${h(a.al)}</button>` },
  { k: 'fin', t: 'Fin plan', val: a => a.fin, html: a => h(fechaCorta(a.fin)) },
  { k: 'pron', t: 'Pronóstico', val: a => a.pronostico, html: a => `${h(fechaCorta(a.pronostico))}${a.est === 'comp' ? '' : tarde(a.fin, a.pronostico)}` },
  { k: 'd', t: 'Avance', n: 1, val: a => a.d, html: a => `<span data-tip="${h(`Ejecutado ${pc1(a.pctEjec)} % · programado ${pc1(a.pctProg)} % · ${pp(a.d)}`)}"><b class="${a.est === 'atr' ? 'mal' : ''}">${pc(a.pctEjec)} %</b><small class="bl dias">de ${pc(a.pctProg)} % programado</small></span>` },
  { k: 'est', t: 'Estado', val: a => a.est, html: a => `${insEstado(a)}${a.rc ? '<small class="bl dias">Ruta crítica</small>' : ''}` },
];
const SEMANA = i => i < 4 ? [i * 7, i * 7 + 6] : [28, 30], semDe = (D, a) => a.v30 ? Math.min(4, Math.floor(diasEntre(D.hoy, a.fin) / 7)) : -1;
function def(c) {
  const D = c.D, f = estadoTabla(c.v, T).f;
  return {
    id: T, cosa: 'actividades', titulo: 'Actividades', icono: 'lista', filas: f.cerr ? D.acts : D.vivas, por: 10, sinBarra: true, orden: ['d', 1], cols: COLS,
    filtros: [
      { k: 'aliado', t: 'Contratista', ops: D.aliados.map(a => [a, a]), test: (a, x) => a.al === x },
      { k: 'estado', t: 'Estado', ops: Object.entries(EST), test: (a, x) => a.est === x },
      { k: 'sem', t: 'Vence', oculto: true, ops: [0, 1, 2, 3, 4].map(i => [String(i), `Del ${diaMes(masDias(D.hoy, SEMANA(i)[0]))} al ${diaMes(masDias(D.hoy, SEMANA(i)[1]))}`]), test: (a, x) => semDe(D, a) === +x },
    ],
    chips: [{ k: 'rc', t: 'Ruta crítica', test: a => a.rc }, { k: 'v30', t: 'En 30 días', test: a => a.v30 }, { k: 'hoja', t: 'Último nivel', test: a => a.hoja },
      { k: 'cerr', t: 'Cerradas', test: () => true }],   // sin marcar, las cerradas antes de jul 2026 no entran (ver `filas`)
    busca: a => a.descripcion,
    fila: a => `class="clic" ${abre(a.i)}`,
  };
}

// --- Resumen ----------------------------------------------------------------------
const ley = (...x) => `<span class="est-le">${x.join('')}</span>`;
const alClic = (f, k, x) => ({ sel: String(f[k] ?? '') === String(x), attr: filtra(T, k, x) });
const PARTES = [['comp', 'gris'], ['prog', ''], ['atr', 'acento'], ['pend', 'est-pe']], MU = { comp: 'gris', prog: 'on', atr: 'acento', pend: 'resto' };
const atraso = s => s.pron && s.fin ? diasEntre(s.fin, s.pron) : 0;
function resumen(c, d, e, F) {
  const D = c.D, f = e.f, S = (f.aliado && D.A[f.aliado] ? [f.aliado] : D.aliados).map(al => D.A[al]), x = F();
  const ej = media(S.map(s => s.ej)), pg = media(S.map(s => s.pg)), sinOficial = S.filter(s => !s.oficial).map(s => s.al);
  const hojas = F('estado', 'hoja').filter(a => a.hoja), atr = hojas.filter(a => a.est === 'atr').length, v30 = F('v30', 'sem').filter(a => a.v30), rcs = F('rc').filter(a => a.rc), rcAb = rcs.filter(a => (a.pctEjec || 0) < .995).length;
  // Contratistas con alguna actividad que cumpla los demás filtros; el elegido se ve junto a los otros.
  const libres = F('aliado'), vivos = D.aliados.map(al => D.A[al]).filter(s => libres.some(a => a.al === s.al)), oa = estadoTabla(c.v, 'est-al'), ka = oa.col === 'ej' ? 'ej' : 'd', da = oa.col ? oa.dir : 1;
  const porAvance = [...vivos].sort((a, b) => (a[ka] - b[ka]) * da), porAtraso = [...vivos].sort((a, b) => atraso(b) - atraso(a) || b.fin.localeCompare(a.fin));
  const libreE = F('estado'), nEst = k => libreE.filter(a => a.est === k).length, ocultas = D.acts.length - D.vivas.length;
  const cargas = vivos.map(s => { const rs = libres.filter(a => a.al === s.al); return { s, n: rs.length, cta: Object.fromEntries(PARTES.map(([k]) => [k, rs.filter(a => a.est === k).length])) }; }).sort((a, b) => b.cta.atr - a.cta.atr || b.n - a.n);
  const semanas = [0, 1, 2, 3, 4].map(i => { const rs = v30.filter(a => semDe(D, a) === i); return { i, n: rs.length, atr: rs.filter(a => a.est === 'atr').length }; }), tope = Math.ceil(Math.max(4, ...semanas.map(s => s.n)) / 4) * 4;
  const elegido = f.aliado && D.A[f.aliado] ? `<button class="btn mini" ${abre(f.aliado, 'aliado')}>${ico('info')}Ver ${h(f.aliado)}</button>` : '';
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Avance ejecutado', icono: 'grafico', valor: `${pc1(ej)} %`, tip: `${S.length === 1 ? `Avance de ${S[0].al}` : `Promedio de ${S.length} contratistas`}, según el PDT${sinOficial.length ? `. ${sinOficial.join(' y ')}: sin avance oficial, sale de sus actividades madre ponderadas por duración` : ''}`, pie: `<span>Programado ${pc1(pg)} % · ${pp((ej - pg) * 100)}</span>` })}
      ${cifra({ titulo: 'Con atraso', icono: 'alerta', valor: num(atr), sufijo: `de ${num(hojas.length)}`, sel: f.estado === 'atr' && !!f.hoja, attr: 'data-a="atr"', tip: 'Actividades de último nivel con lo ejecutado más de 5 puntos por debajo de lo programado', pie: '<span>Actividades de último nivel</span>' })}
      ${cifra({ titulo: 'Vencimientos en 30 días', icono: 'calendario', valor: num(v30.length), sufijo: v30.length === 1 ? 'abierta' : 'abiertas', sel: !!f.v30, attr: 'data-a="v30"', tip: 'Actividades de último nivel sin terminar cuyo fin del plan cae en los próximos 30 días', pie: `<span>Hasta el ${h(fechaCorta(masDias(D.hoy, 30)))}</span>` })}
      ${cifra({ titulo: 'Ruta crítica abierta', icono: 'ruta', valor: num(rcAb), sufijo: `de ${num(rcs.length)}`, sel: !!f.rc, attr: `data-a="tch" data-t="${T}" data-k="rc"`, tip: 'Actividades de ruta crítica con menos del 100 % ejecutado', pie: `<span>${plural(rcs.length - rcAb, 'terminada', 'terminadas')}</span>` })}
    </div>
    ${tarjeta({ id: 't-est-al', foco: c.v.foco === 't-est-al', ancho: 'c7', titulo: 'Avance por contratista', icono: 'equipo', extra: `${ley(mu('acento', 'Atrasado'), mu('on', 'Ejecutado'), mu('gris', 'Programado'))}${elegido}`,
      cuerpo: vivos.length ? barras(porAvance.map(s => ({ etiqueta: s.al, valor: s.ej * 100, antes: s.pg * 100, tipo: s.est === 'atr' ? 'acento' : '', texto: `${pc(s.ej)} %`, ...alClic(f, 'aliado', s.al), tip: `${s.al}: ejecutado ${pc1(s.ej)} % · programado ${pc1(s.pg)} % · ${pp(s.d)}${s.oficial ? '' : ' · sin avance oficial del PDT'}` })), { max: 100, ticks: [0, 25, 50, 75, 100], fmt: t => `${t} %` }) : nada('Sin contratistas con este filtro') })}
    ${tarjeta({ ancho: 'c5 est-alta', titulo: 'Días de atraso del pronóstico', icono: 'reloj', extra: '<small class="est-u">Frente al fin del plan</small>',
      cuerpo: vivos.length ? barras(porAtraso.map(s => { const n = atraso(s); return { etiqueta: s.al, valor: Math.max(0, n), tipo: 'acento', texto: n > 0 ? plural(n, 'día', 'días') : n < 0 ? `${plural(-n, 'día', 'días')} antes` : 'En fecha', ...alClic(f, 'aliado', s.al), tip: `${s.al}: fin del plan ${fechaCorta(s.fin)} · pronóstico ${fechaCorta(s.pron)}` }; })) : nada('Sin contratistas con este filtro') })}
    ${tarjeta({ ancho: 'c7', titulo: 'Actividades por contratista', icono: 'lista', extra: `<span class="est-le"${!f.cerr && ocultas ? ` data-tip="${h(`${num(ocultas)} cerradas antes de jul 2026 no se cuentan`)}"` : ''}>${PARTES.map(([k]) => `<span class="mu est-es${f.estado === k ? ' sel' : ''}" ${filtra(T, 'estado', k)} ${boton}><i class="${MU[k]}"></i>${EST[k]} ${num(nEst(k))}</span>`).join('')}</span>`,
      cuerpo: cargas.length ? barras(cargas.map(o => ({ etiqueta: o.s.al, valor: o.n, partes: PARTES.map(([k, tipo]) => ({ valor: o.cta[k], tipo })), texto: num(o.n), ...alClic(f, 'aliado', o.s.al), tip: `${o.s.al}: ${PARTES.map(([k]) => `${EST[k].toLowerCase()} ${num(o.cta[k])}`).join(' · ')}` }))) : nada('Sin actividades con este filtro') })}
    ${tarjeta({ ancho: 'c5 est-sem', titulo: 'Vencimientos por semana', icono: 'calendario', extra: ley(mu('on', 'Actividades abiertas')),
      cuerpo: series(semanas.map(s => ({ etiqueta: diaMes(masDias(D.hoy, SEMANA(s.i)[0])), valor: s.n, ...alClic(f, 'sem', s.i), tip: `Del ${fechaCorta(masDias(D.hoy, SEMANA(s.i)[0]))} al ${fechaCorta(masDias(D.hoy, SEMANA(s.i)[1]))}: ${plural(s.n, 'actividad vence', 'actividades vencen')}${s.atr ? ` · ${num(s.atr)} con atraso` : ''}` })), { tope, ticks: [0, 1, 2, 3, 4].map(i => i * tope / 4) }) })}
    ${tarjetaTabla(c.v, { ...d, titulo: f.v30 || f.sem ? 'Próximos vencimientos' : 'Actividades con mayor atraso', cabecera: `<span class="eti">${num(x.filter(a => a.est === 'atr').length)} con atraso · ${num(x.filter(a => a.rc).length)} de ruta crítica</span>` })}`;
}

// --- Línea de tiempo ------------------------------------------------------------------
// Lunes de la ventana y primeros de mes: cabecera de semanas y rejilla.
const LUNES = [], MES1 = [];
for (let d = DESDE; d <= HASTA; d = masDias(d, 1)) { if (new Date(d + 'T00:00:00Z').getUTCDay() === 1) LUNES.push(d); if (d.endsWith('-01') && d !== DESDE) MES1.push(d); }
// gantt() escapa sus textos: lo que lleva HTML propio (botones de la etiqueta, marca de lo programado) entra como una marca que después se cambia por su HTML.
const piezas = () => { const p = []; return { pon: html => `\uE000${p.push(html) - 1}\uE001`, quita: s => s.replace(/\uE000(\d+)\uE001/g, (_, n) => p[+n]) }; };
const TIPO = { comp: '', prog: 'suave av', atr: 'suave atr av', pend: 'pend av' };

// El rótulo de fechas va después de la barra y se queda en el borde cuando la barra sale de la vista: 'esp' ocupa hasta el fin de la barra y 'fch' es el rótulo, que va en el flujo.
// Si a la derecha no cabe va antes de la barra, y si tampoco, queda en la descripción emergente.
function rotulo(a, f, texto, px) {
  const ancho = texto.length * 6.5 + 16;
  if (diasEntre(f, HASTA) * px >= ancho) return [{ ini: DESDE, fin: f, tipo: 'esp' }, { ini: f, fin: f, tipo: 'fch', texto }];
  return diasEntre(DESDE, a.comienzo) * px >= ancho ? [{ ini: a.comienzo, fin: a.comienzo, tipo: 'rot izq', texto }] : [];
}
function barrasDe(a, m, px) {
  const tip = tipAct(a), attr = abre(a.i), e = a.pctEjec || 0, p = Math.round((a.pctProg || 0) * 100);
  if (a.fin < DESDE) return { barras: [{ ini: DESDE, fin: DESDE, tipo: 'pega', texto: `‹ Fin del plan ${fechaCorta(a.fin)} · ${pc(e)} %${a.est === 'atr' ? ' · vencida' : ''}`, tip, attr }] };
  if (a.comienzo > HASTA) return { barras: [{ ini: HASTA, fin: HASTA, tipo: 'pega der', texto: `Inicia el ${fechaCorta(a.comienzo)} ›`, tip, attr }] };
  const texto = `${a.comienzo < DESDE ? '‹ ' : ''}${rango(a.comienzo, a.fin)}`, rot = f => rotulo(a, f, texto, px);
  if (a.hito) return { hitos: [{ f: a.fin, tipo: a.est === 'comp' ? '' : a.est === 'atr' ? 'acento' : 'pend', tip, attr }], barras: rotulo(a, a.fin, fechaCorta(a.fin), px) };
  const sigue = a.est !== 'comp' && a.pronostico > a.fin && a.fin < HASTA, hasta = sigue ? (a.pronostico > HASTA ? HASTA : a.pronostico) : a.fin;
  return { barras: [
    { ini: a.comienzo, fin: a.fin, tipo: TIPO[a.est], avance: a.est === 'prog' || a.est === 'atr' ? e : null, texto: a.est !== 'comp' && p > 0 && p < 100 ? m.pon(`<u class="pm" style="left:${p}%"></u>`) : '', tip, attr },
    ...(sigue ? [{ ini: masDias(a.fin, 1), fin: a.pronostico, tipo: 'pron', tip: `Pronóstico ${fechaCorta(a.pronostico)} · ${plural(diasEntre(a.fin, a.pronostico), 'día', 'días')} después del plan`, attr }] : []),
    ...rot(hasta)] };
}

// Un carril por contratista: del comienzo al fin del plan y, rayado, lo que el pronóstico se pasa.
function planes(c, f, F) {
  const D = c.D, libres = F('aliado'), S = D.aliados.map(al => D.A[al]).filter(s => libres.some(a => a.al === s.al)).sort((a, b) => a.fin.localeCompare(b.fin)), fin = S.map(s => s.pron > s.fin ? s.pron : s.fin).concat(HASTA).sort().at(-1);
  if (!S.length) return nada('Sin contratistas con este filtro');
  return carriles(S.map(s => { const n = atraso(s), x = { ...alClic(f, 'aliado', s.al), tip: `${s.al} · plan ${fechaCorta(s.comienzo)} → ${fechaCorta(s.fin)} · pronóstico ${fechaCorta(s.pron)}${n > 0 ? ` · ${plural(n, 'día', 'días')} después` : ''} · ejecutado ${pc1(s.ej)} %` };
    return { etiqueta: s.al, barras: [{ ini: s.comienzo, fin: s.fin, texto: `Hasta el ${fechaCorta(s.fin)}`, corto: diaMes(s.fin), tipo: '', ...x }, ...(n > 0 ? [{ ini: s.fin, fin: s.pron, texto: n > 60 ? `${num(n)} días de atraso` : '', tipo: 'pend', ...x }] : [])] }; }), { desde: DESDE, hasta: masDias(`${masDias(`${fin.slice(0, 7)}-28`, 5).slice(0, 7)}-01`, -1), hoy: D.hoy });
}

function tiempo(c, d, e, F) {
  const D = c.D, f = e.f, px = pxDe(c), nivel = nivelDe(c), X = manual(c, nivel);
  const filtrando = !!(f.estado || f.rc || f.v30 || f.hoja || String(e.q || '').trim()), dentro = filtrando ? new Set(F().map(a => a.i)) : null;
  // g: 'o' una actividad, 'p' un aliado. Con un filtro puesto todo va desplegado y la flecha no hace nada.
  const m = piezas(), flecha = (abierta, g, k) => `<button class="pl" ${g ? `data-a="plega" data-g="${g}" data-k="${h(k)}"` : 'disabled'} aria-expanded="${abierta}" aria-label="${abierta ? 'Plegar' : 'Desplegar'}">${ico('abajo')}</button>`;
  const filas = [{ etiqueta: 'Actividad', sub: 'Ejecutado', clase: 'sem', barras: [...(LUNES[0] > DESDE ? [{ ini: DESDE, fin: masDias(LUNES[0], -1), tipo: 'sem' }] : []),
    ...LUNES.map(l => ({ ini: l, fin: masDias(l, 6), tipo: 'sem', texto: px >= 7 || +l.slice(8) <= 7 ? String(+l.slice(8)) : '', tip: `Semana del ${fechaCorta(l)}` }))] }];
  let vistas = 0;
  (f.aliado && D.A[f.aliado] ? [f.aliado] : D.aliados).forEach(al => {
    // Hasta qué nivel se despliega este aliado: el general o el suyo (Expandir, Contraer).
    const s = D.A[al], suyo = NIVELES.some(n => n[0] === X.al[al]) ? X.al[al] : nivel, ko = a => `${al}|${a.id}`;
    const abierta = a => filtrando || ((a.nivel < +suyo) !== !!X.o[ko(a)]), L = f.cerr ? s.acts : s.acts.filter(a => !a.oc), va = new Set(L.map(a => a.i));
    const forzado = filtrando || !!f.aliado, alAbierto = forzado || ((+suyo >= 1) !== !!X.p[al]);
    let vis;
    if (filtrando) {   // lo que cumple el filtro y, para ubicarlo, sus actividades madre
      const van = new Set();
      L.forEach(a => { if (dentro.has(a.i)) { van.add(a.i); a.anc.forEach(x => van.add(x.i)); } });
      if (!van.size) return;
      vis = L.filter(a => van.has(a.i));
    } else vis = alAbierto ? L.filter(a => a.anc.every(abierta)) : [];
    vistas += vis.length;
    const nivelAl = (n, texto) => `<button class="chip" aria-pressed="${X.al[al] === n}" data-a="nivel" data-al="${h(al)}" data-n="${n}">${texto}</button>`;
    filas.push({ nivel: 0, clase: `ali e-${s.est}`, sub: `${pc1(s.ej)} %`,
      etiqueta: m.pon(`${flecha(alAbierto, forzado ? '' : 'p', al)}<button class="ds${f.aliado === al ? ' sel' : ''}" ${filtra(T, 'aliado', al)} data-tip="${h(s.desc || tipAliado(s))}">${h(al)}</button>`),
      barras: [{ ini: DESDE, fin: DESDE, tipo: 'pega gru', texto: m.pon(`${filtrando ? '' : nivelAl('3', 'Expandir') + nivelAl('1', 'Contraer')}
        <button class="res" ${abre(al, 'aliado')} data-tip="${h(`${tipAliado(s)} · pronóstico ${fechaCorta(s.pron)}`)}">Programado <strong>${pc1(s.pg)} %</strong> · <strong${s.d < -5 ? ' class="mal"' : ''}>${pp(s.d)}</strong> · fin <strong>${h(fechaCorta(s.fin))}</strong>${s.pron && s.pron !== s.fin ? ` · pronóstico <strong${s.pron > s.fin ? ' class="mal"' : ''}>${h(fechaCorta(s.pron))}</strong>` : ''}</button>`) }] });
    vis.forEach(a => {
      const ab = abierta(a), hijos = a.kids.filter(k => va.has(k.i)).length;   // las cerradas antes de la ventana no cuentan mientras estén ocultas
      filas.push({ nivel: a.nivel, clase: `e-${a.est}${filtrando ? dentro.has(a.i) ? ' hit' : ' ctx' : ''}`, sub: `${pc(a.pctEjec)} %`, ...barrasDe(a, m, px),
        etiqueta: m.pon(`${hijos ? flecha(ab, filtrando ? '' : 'o', ko(a)) : '<i class="pl"></i>'}<button class="ds" ${abre(a.i)} data-tip="${h(a.descripcion)}">${h(a.descripcion)}</button>${hijos && !ab ? `<span class="cta" data-tip="${h(plural(hijos, 'subactividad', 'subactividades'))}">${hijos}</span>` : ''}${a.rc ? '<span class="rc" data-tip="Ruta crítica">RC</span>' : ''}`) });
    });
  });
  const marcas = [...LUNES.map(l => ({ f: l, clase: 'sem' })), ...MES1.map(l => ({ f: l, clase: 'mes' })), { f: PARADA, clase: 'parada', tip: `Parada de planta · ${fechaCorta(PARADA)}` }];
  return `${tarjeta({ titulo: 'Plan y pronóstico por contratista', icono: 'calendario', extra: ley(mu('on', 'Plan'), mu('pend', 'Atraso del pronóstico')), clase: 'est-lt', cuerpo: planes(c, f, F) })}
  ${tarjeta({ ancho: 'c12', titulo: 'Detalle de actividades', icono: 'lista',
    extra: `<span class="eti">${plural(vistas, 'actividad', 'actividades')} a la vista</span><span class="est-op"><span class="eti">Mostrar hasta</span>${selector('hasta', nivel, NIVELES)}</span><span class="est-op"><span class="eti">Zoom</span>${selector('px', String(px), ZOOM)}</span><button class="btn mini" data-a="hoy">${ico('calendario')}Hoy</button>`,
    cuerpo: filas.length > 1 ? `<div class="est-g" style="--px:${px}px">${m.quita(gantt(filas, { desde: DESDE, hasta: HASTA, hoy: D.hoy, px, marcas }))}</div>
      <p class="fichas est-ley">${mu('on', 'Ejecutado o completa')}${mu('resto', 'Por ejecutar')}${mu('acento', 'Atraso de más de 5 pp')}${mu('pend', 'Pendiente o pronóstico')}${programado}<span class="mu"><i class="rombo"></i>Hito</span><span class="mu"><i class="hoy"></i>Hoy</span><span class="mu"><i class="prd"></i>Parada de planta · ${h(fechaCorta(PARADA))}</span><span class="mu"><span class="rc">RC</span>Ruta crítica</span></p>` : nada('Sin actividades con este filtro') })}`;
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
  const g = el.querySelector('.est-g .gg'), px = pxDe(c), nivel = nivelDe(c), s = c.e.sc;
  try { const t = JSON.stringify({ px: String(px), hasta: nivel, x: manual(c, nivel) }); if (localStorage.getItem(CLAVE) !== t) localStorage.setItem(CLAVE, t); } catch (e) { /* sin almacenamiento */ }
  if (!g) return;
  if (s && s.px === px) { g.scrollLeft = s.x; g.scrollTop = s.y; } else g.scrollLeft = xHoy(c.D.hoy, px);
  g.addEventListener('scroll', () => { c.e.sc = { x: g.scrollLeft, y: g.scrollTop, px }; }, { passive: true });
}

// --- Ventanas ---------------------------------------------------------------------
const avance = (e, p, atr) => barras([{ etiqueta: 'Programado', valor: (p || 0) * 100, cero: true, tipo: 'gris', texto: `${pc(p)} %` }, { etiqueta: 'Ejecutado', valor: (e || 0) * 100, cero: true, tipo: atr ? 'acento' : '', texto: `${pc(e)} %` }], { max: 100, ticks: [0, 25, 50, 75, 100], fmt: t => `${t} %` });
const hijas = (titulo, rs) => rs.length ? `<section class="fd-g"><h3>${h(titulo)}</h3><ul class="est-h">${rs.map(k => `<li ${abre(k.i)} ${boton} data-tip="${h(tipAct(k))}"><span>${h(k.descripcion)}</span>${pista(k.pctEjec, k.pctProg, k.est === 'atr')}<b class="${k.est === 'atr' ? 'mal' : ''}">${pc(k.pctEjec)} %</b></li>`).join('')}</ul></section>` : '';
function fichaActividad(a) {
  return ventana({ titulo: a.descripcion, sub: `${a.al} · nivel ${a.nivel} · ${a.anc.map(m => m.descripcion).join(' › ') || 'actividad madre'}`, insignias: insEstado(a) + (a.rc ? insRC : ''), cuerpo: `<div class="est-f">
    ${datos([['Comienzo', h(fechaCorta(a.comienzo))], ['Fin plan', h(fechaCorta(a.fin))], ['Pronóstico', `${h(fechaCorta(a.pronostico))}${a.est === 'comp' ? '' : tarde(a.fin, a.pronostico)}`], ['Duración', a.hito ? 'Hito' : plural(Math.round((a.duracion || 0) * 10) / 10, 'día', 'días')],
      ['Ruta crítica', a.rc ? 'Sí' : 'No'], ['Estado', EST[a.est]]])}
    <section class="fd-g"><h3>Avance</h3>${avance(a.pctEjec, a.pctProg, a.est === 'atr')}${datos([['Ejecutado menos programado', dif(a.d)]])}</section>
    ${hijas(plural(a.kids.length, 'subactividad', 'subactividades'), a.kids)}</div>` });
}
function fichaAliado(s) {
  const raices = s.acts.filter(a => !a.mad);
  return { clase: 'ancha', html: ventana({ titulo: s.al, sub: s.desc,
    insignias: `${insEstado(s)}${s.oficial ? '' : '<span class="ins" data-tip="El avance sale de sus actividades madre, ponderadas por duración">Sin avance oficial del PDT</span>'}`, cuerpo: `<div class="est-f">
    ${datos([['Comienzo', h(fechaCorta(s.comienzo))], ['Fin plan', h(fechaCorta(s.fin))], ['Pronóstico', `${h(fechaCorta(s.pron))}${tarde(s.fin, s.pron)}`], ['Ejecutado menos programado', dif(s.d)],
      ['Actividades', `${num(s.total)} · ${plural(s.madres, 'madre', 'madres')}`], ['Completas', num(s.cta.comp)], ['En curso', num(s.cta.prog)], ['Pendientes', num(s.cta.pend)], ['Con atraso', `<span class="${s.cta.atr ? 'mal' : ''}">${num(s.cta.atr)}</span>`], ['Ruta crítica', num(s.rc)]])}
    <section class="fd-g"><h3>Avance</h3>${avance(s.ej, s.pg, s.est === 'atr')}</section>
    ${hijas(plural(raices.length, 'actividad madre', 'actividades madre'), raices)}</div>` }) };
}
export const ficha = (d, c) => d.tipo === 'aliado' ? (c.D.A[d.id] ? fichaAliado(c.D.A[d.id]) : '') : c.D.acts[+d.id] ? fichaActividad(c.D.acts[+d.id]) : '';

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Actividades de último nivel con atraso: se pone y se quita de un clic.
  atr: (d, c) => c.tabla(T, e => { const puesto = e.f.estado === 'atr' && e.f.hoja; return { f: { ...e.f, estado: puesto ? '' : 'atr', hoja: puesto ? '' : true } }; }),
  // Las que vencen en 30 días, ordenadas por fecha; otro clic las quita y vuelve al orden por atraso.
  v30: (d, c) => c.tabla(T, e => e.f.v30 ? { f: { ...e.f, v30: '' }, col: 'd', dir: 1 } : { f: { ...e.f, v30: true }, col: 'fin', dir: 1 }),
  hoy: (d, c) => { const g = document.querySelector('#vista .est-g .gg'); if (g) g.scrollTo({ left: xHoy(c.D.hoy, pxDe(c)), behavior: 'smooth' }); },
  // Expandir o Contraer un aliado: fija su nivel (otro clic lo devuelve al general), lo deja abierto y descarta lo que se le había plegado a mano.
  nivel: (d, c) => despliega(c, x => { if (x.al[d.al] === d.n) delete x.al[d.al]; else x.al[d.al] = d.n; delete x.p[d.al]; Object.keys(x.o).forEach(k => { if (k.startsWith(d.al + '|')) delete x.o[k]; }); }),
  // La flecha de una actividad (g = 'o') o de un aliado (g = 'p').
  plega: (d, c) => despliega(c, x => { if (x[d.g][d.k]) delete x[d.g][d.k]; else x[d.g][d.k] = 1; }),
};
function despliega(c, cambio) {
  const nivel = nivelDe(c), x = manual(c, nivel);
  c.e.x = { n: nivel, al: { ...x.al }, o: { ...x.o }, p: { ...x.p } };
  cambio(c.e.x);
  c.pintar();
}
