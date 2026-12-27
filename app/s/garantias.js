// Garantías: seguimiento a garantías con proveedores. Lee DATA y PREV de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/14_garantias.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, anillos, chispa, partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, plural, porc, matriz, columnasPar, abre, boton } from '../comun.js';

export const estilos = true;
const T = 'gar';
const NIV = ['CRÍTICO', 'ALTO', 'NORMAL', 'BAJO', 'Pendiente', 'Por confirmar', 'No disponible', 'Sin definir'];
export const AG = ['0–90 días', '91–180 días', '181–365 días', 'Más de 365 días'];
export const DUR = ['0–30 días', '31–90 días', '91–180 días', '181–365 días', 'Más de 365 días'];
const DISC = ['Eléctrica', 'I&C', 'Mecánica', 'Civil', '(sin dato)'];
const VIG = ['VIGENTE', 'EXPIRADA', 'Sin registro'];
const EST = { ABIERTA: 'Abierta', CERRADA: 'Cerrada', 'SIN CLASIFICAR': 'Sin clasificar' };
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const mesLargo = ym => `${MESL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const abiertas = rs => rs.filter(r => r.estado === 'ABIERTA'), cerradas = rs => rs.filter(r => r.estado === 'CERRADA');
const distintos = (rs, de) => new Set(rs.map(de)).size;

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), D = constante(html, 'DATA'), prev = constante(html, 'PREV');
  D.items.forEach((r, i) => {
    const d = r.duracion;
    r.i = i;
    r.rep = String(r.reporte || '').split('\n')[0].trim();
    r.durb = d == null ? '' : d <= 30 ? DUR[0] : d <= 90 ? DUR[1] : d <= 180 ? DUR[2] : d <= 365 ? DUR[3] : DUR[4];
    r.vig = r.vigencia || 'Sin registro';
    r.anio = r.fecha_apertura ? String(r.fecha_apertura).slice(0, 4) : 'Sin fecha';
    r.crit = r.estado === 'ABIERTA' && ((r.dias || 0) > 180 || ['ALTO', 'CRÍTICO'].includes(r.nivel));
  });
  return { ...D, prev, anio: D.today.slice(0, 4) };
}

export const cabecera = c => `<span class="eti">${ico('reloj')}Corte ${h(c.D.corte)}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;

// --- Tabla y filtros ---------------------------------------------------------------
const insEstado = r => r.estado === 'ABIERTA' ? `<span class="ins e-INDETERMINADA">${ico('reloj')}Abierta</span>` : r.estado === 'CERRADA' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Cerrada</span>` : `<span class="ins">${h(EST[r.estado] || r.estado)}</span>`;
const marca = r => { const t = r.nueva ? 'Nueva' : r.cerrada_desde_corte ? 'Cerrada desde el corte' : r.reabierta ? 'Reabierta' : r.bitacora_nueva ? 'Bitácora' : ''; return t ? `<span class="ins min" data-tip="Cambió frente al corte anterior"><i></i>${t}</span>` : ''; };
const dias = r => r.dias == null ? '—' : `<b class="${r.estado === 'ABIERTA' && r.dias > 180 ? 'mal' : ''}" data-tip="${r.estado === 'ABIERTA' ? 'Días abierta hasta el corte' : 'Días entre apertura y cierre'}">${num(r.dias)}</b>`;
const COLS = [
  { k: 'estado', t: 'Estado', val: r => r.estado, html: r => `<span class="fichas">${insEstado(r)}${marca(r)}</span>` },
  { k: 'rep', t: 'Reporte', val: r => r.rep, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.rep || 'Sin VA')}</button><small class="bl">ODB ${h(r.odb)}</small>` },
  { k: 'proveedor', t: 'Proveedor', clase: 'ancha', val: r => r.proveedor, html: r => `${h(r.proveedor)}${r.tipo && r.tipo !== '(sin dato)' ? `<small class="bl">${h(String(r.tipo).slice(0, 70))}</small>` : ''}` },
  { k: 'disc', t: 'Disciplina', val: r => r.disc, html: r => `${h(r.disc)}<small class="bl">${h(r.grupo)}</small>` },
  { k: 'mod', t: 'Mód.', val: r => r.mod, html: r => h(r.mod) },
  { k: 'tag', t: 'TAG', clase: 'cod', val: r => r.tag, html: r => r.tag ? h(String(r.tag).split('\n')[0].slice(0, 28)) : '—' },
  { k: 'nivel', t: 'Nivel', val: r => r.nivel, html: r => h(r.nivel || '—') },
  { k: 'ap', t: 'Apertura', val: r => r.fecha_apertura, html: r => h(fechaCorta(r.fecha_apertura)) },
  { k: 'ci', t: 'Cierre', val: r => r.fecha_cierre, html: r => h(fechaCorta(r.fecha_cierre)) },
  { k: 'dias', t: 'Días', n: 1, val: r => r.dias, html: dias },
  { k: 'ult', t: 'Bitácora', val: r => r.ult_bitacora, html: r => h(fechaCorta(r.ult_bitacora)) },
];
const enOrden = orden => (a, b) => (orden.indexOf(a) - orden.indexOf(b)) || String(a).localeCompare(String(b), 'es', { numeric: true });

function def(c) {
  const D = c.D, y = D.anio, igual = k => (r, x) => r[k] === x;
  const d = {
    id: T, cosa: 'garantías', titulo: 'Garantías', icono: 'lista', filas: D.items, por: 25, sinBarra: true, orden: ['dias', -1], cols: COLS,
    filtros: [
      { k: 'mes', t: 'Mes', de: r => [r.mes_apertura, r.mes_cierre], rot: mesLargo, baja: true, test: (r, x) => r.mes_apertura === x || r.mes_cierre === x },
      { k: 'mod', t: 'Módulo', de: r => r.mod, rot: m => `Módulo ${String(m).replace(/^M/, '')}`, test: igual('mod') },
      { k: 'proveedor', t: 'Proveedor', de: r => r.proveedor, test: igual('proveedor') },
      { k: 'disc', t: 'Disciplina', de: r => r.disc, orden: DISC, test: igual('disc') },
      { k: 'estado', t: 'Estado', de: r => r.estado, orden: Object.keys(EST), rot: e => EST[e] || e, test: igual('estado') },
      { k: 'grupo', t: 'Grupo de trabajo', de: r => r.grupo, test: igual('grupo') },
      { k: 'nivel', t: 'Nivel', de: r => r.nivel, orden: NIV, test: igual('nivel') },
      { k: 'aging', t: 'Antigüedad', de: r => r.aging, orden: AG, test: igual('aging') },
      // Estos tres solo se ponen con un clic en su gráfica; puestos, aparecen en la barra para poder quitarlos.
      { k: 'anio', t: 'Año de apertura', oculto: true, de: r => r.anio, test: igual('anio') },
      { k: 'durb', t: 'Tiempo de cierre', oculto: true, de: r => r.durb, orden: DUR, test: igual('durb') },
      { k: 'vig', t: 'Vigencia', oculto: true, de: r => r.vig, orden: VIG, rot: frase, test: igual('vig') },
    ],
    chips: [{ k: 'crit', t: 'Abiertas críticas', test: r => r.crit }, { k: 'cyr', t: `Cerradas en ${y}`, test: r => r.estado === 'CERRADA' && String(r.fecha_cierre || '').startsWith(y) }],
    busca: r => r._h || (r._h = [r.odb, r.reporte, r.proveedor, r.tag, r.tipo, r.ubic, r.sistema, r.subsistema, r.cod_material, r.descripcion, r.bitacora, r.obs, r.contacto, r.cerrado_por].join(' ')),
    fila: r => `class="clic" ${abre(r.i)}`,
  };
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos.
  d.filtros.forEach(x => {
    const vals = [...new Set(filtrar(c.v, d, [x.k]).flatMap(r => [x.de(r)].flat()).filter(v => v != null && v !== ''))];
    vals.sort(x.orden ? enOrden(x.orden) : (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
    if (x.baja) vals.reverse();
    x.ops = vals.map(v => [v, x.rot ? x.rot(v) : v]); x.nombre = x.rot || (v => v);
  });
  return d;
}

// --- Piezas ---------------------------------------------------------------------
// Barras de un campo: total a la derecha y, en naranja, lo abierto. `clic` da los atributos de cada barra.
function porCampo(rs, de, { orden, tope, rot = x => x, clic, sel, base = rs.length } = {}) {
  const g = new Map();
  rs.forEach(r => { const k = de(r); if (k == null || k === '') return; const o = g.get(k) || g.set(k, { k, n: 0, ab: 0 }).get(k); o.n++; if (r.estado === 'ABIERTA') o.ab++; });
  let xs = [...g.values()];
  xs.sort(orden ? (a, b) => enOrden(orden)(a.k, b.k) : (a, b) => b.n - a.n || String(a.k).localeCompare(String(b.k), 'es'));
  if (tope) xs = xs.slice(0, tope);
  if (!xs.length) return nada();
  return barras(xs.map(o => ({ etiqueta: rot(o.k), partes: [{ valor: o.n - o.ab, tipo: '' }, { valor: o.ab, tipo: 'acento' }], valor: o.n, html: `<b>${num(o.n)}</b><small>${porc(o.n, base)}${o.ab ? ` · ${o.ab} ab.` : ''}</small>`,
    tip: `${rot(o.k)} · ${plural(o.n, 'garantía', 'garantías')} · ${plural(o.ab, 'abierta', 'abiertas')}`, sel: sel === o.k, attr: clic(o.k) })), { max: Math.max(...xs.map(o => o.n)) * 1.05 });
}
const leyenda = `${mu('on', 'Cerradas')}${mu('acento', 'Abiertas')}`;
const busca = q => `data-a="busca" data-q="${h(q)}"`;

// Cada garantía abierta, un punto sobre los días que lleva esperando. En naranja, las críticas.
function tira(ab) {
  const con = ab.filter(r => r.dias != null);
  if (!con.length) return nada('No hay garantías abiertas con este filtro');
  const bruto = Math.max(400, Math.ceil(Math.max(...con.map(r => r.dias)) / 100) * 100), cada = bruto > 1600 ? 400 : bruto > 800 ? 200 : 100;   // con más de ocho tramos las marcas se pisan
  const max = Math.ceil(bruto / cada) * cada, casillas = {};
  const puntos = [...con].sort((a, b) => a.dias - b.dias).map(r => {
    const k = Math.round(r.dias / max * 60), n = casillas[k] = (casillas[k] || 0) + 1, salto = (n >> 1) * 13 * (n % 2 ? 1 : -1);
    return `<i class="${r.crit ? 'acento' : ''}" style="left:${(r.dias / max * 100).toFixed(2)}%;margin-top:${salto - 5}px" ${abre(r.i)} ${boton} data-tip="${h(`${r.rep || 'Sin VA'} · ${r.proveedor} · ${num(r.dias)} días · ${r.disc} · nivel ${r.nivel || '—'}`)}"></i>`;
  });
  const ticks = Array.from({ length: Math.floor(max / cada) + 1 }, (_, i) => i * cada);
  return `<div class="tira"><div class="tira-a">${[90, 180, 365].filter(t => t < max).map(t => `<u style="left:${t / max * 100}%" data-tip="${t} días"></u>`).join('')}${puntos.join('')}</div>
    <div class="gb-eje">${ticks.map(t => `<span style="left:${t / max * 100}%">${num(t)}</span>`).join('')}</div></div>`;
}

// --- Pestañas ---------------------------------------------------------------------
function resumen(c, d, F, f) {
  const D = c.D, x = F(), ab = abiertas(x), ce = cerradas(x), sin = x.length - ab.length - ce.length, y = D.anio, hoyMes = D.today.slice(0, 7);
  const dur = ce.map(r => r.duracion).filter(n => n != null).sort((a, b) => a - b), crit = ab.filter(r => r.crit), anual = ab.filter(r => (r.dias || 0) > 365).length;
  const delAnio = F('cyr').filter(r => r.estado === 'CERRADA' && String(r.fecha_cierre || '').startsWith(y)), sinFecha = ce.filter(r => !r.fecha_cierre).length;
  // Meses seguidos desde la primera apertura hasta el mes del corte, sin el filtro de mes.
  const fm = F('mes'), desde = fm.map(r => r.mes_apertura).filter(Boolean).sort()[0] || hoyMes, meses = [];
  for (let m = desde; m <= hoyMes; m = (+m.slice(5) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5) + 1).padStart(2, '0')}`)) meses.push(m);
  const flujo = meses.map(m => ({ m, a: fm.filter(r => r.mes_apertura === m).length, c: fm.filter(r => r.mes_cierre === m).length,
    saldo: fm.filter(r => r.mes_apertura && r.mes_apertura <= m && !(r.mes_cierre && r.mes_cierre <= m) && !(r.estado === 'CERRADA' && !r.fecha_cierre)).length }));
  const hor = c.e.hor || '12', vistos = hor === '12' ? flujo.slice(-12) : flujo;
  const fd = F('disc'), discs = DISC.filter(k => fd.some(r => r.disc === k)), fa = F('anio');
  const anios = [...new Set(fa.map(r => r.anio))].sort((a, b) => (a === 'Sin fecha') - (b === 'Sin fecha') || a.localeCompare(b));
  const viejas = [...ab].filter(r => r.dias != null).sort((a, b) => b.dias - a.dias);
  const fag = F('aging');

  return `
    <section class="hero c5 fin"><header><span class="hero-ic">${ico('escudo')}</span><div><span class="eti">Garantías abiertas</span></div>
      <span class="hero-i"><span class="ins">${plural(distintos(ab, r => r.proveedor), 'proveedor', 'proveedores')}</span>${ab.length ? `<span class="ins">media ${num(media(ab.map(r => r.dias || 0)))} días</span>` : ''}</span></header>
      <p class="xl">${num(ab.length)}<small class="suf">de ${num(x.length)}</small></p>
      ${chispa(flujo.map(o => o.saldo))}
    </section>
    <div class="c7 mosaico">
      ${cifra({ titulo: 'Cerradas', icono: 'visto', valor: x.length ? num(100 * ce.length / x.length, 1) : '—', sufijo: '%', sel: f.estado === 'CERRADA', attr: filtra(T, 'estado', 'CERRADA'),
        grafico: partida([{ valor: ce.length, clase: 'on', tip: `Cerradas: ${ce.length}` }, { valor: ab.length, clase: 'acento', tip: `Abiertas: ${ab.length}` }, { valor: sin, clase: 'gris', tip: `Sin clasificar: ${sin}` }]),
        pie: `${mu('on', `Cerradas ${num(ce.length)}`)}${mu('acento', `Abiertas ${num(ab.length)}`)}` })}
      ${cifra({ titulo: `Cerradas en ${y}`, icono: 'calendario', valor: num(delAnio.length), sel: !!f.cyr, attr: `data-a="tch" data-t="${T}" data-k="cyr"`, tip: sinFecha ? `${sinFecha} cerradas sin fecha de cierre no se cuentan` : '',
        grafico: minicols(MESL.map((n, i) => { const m = `${y}-${String(i + 1).padStart(2, '0')}`, k = delAnio.filter(r => r.mes_cierre === m).length; return { valor: k, tip: `${n} ${y}: ${k}` }; })),
        pie: '<span>ene</span><span>dic</span>' })}
      ${cifra({ titulo: 'Tiempo medio de cierre', icono: 'reloj', valor: dur.length ? num(media(dur)) : '—', sufijo: 'días', attr: 'data-a="lentas"', tip: 'Muestra las cerradas, de la más lenta a la más rápida',
        pie: dur.length ? `<span>Mediana <b>${num(dur[Math.floor(dur.length / 2)])}</b></span><span><b>${num(dur[0])}</b> a <b>${num(dur[dur.length - 1])}</b></span>` : '' })}
      ${cifra({ titulo: 'Abiertas críticas', icono: 'alerta', valor: num(crit.length), sufijo: `de ${num(ab.length)}`, sel: !!f.crit, attr: `data-a="tch" data-t="${T}" data-k="crit"`, tip: 'Más de 180 días abiertas, o nivel alto o crítico',
        grafico: partida([{ valor: crit.length, clase: 'acento', tip: `Críticas: ${crit.length}` }, { valor: ab.length - crit.length, clase: 'gris', tip: `Las demás: ${ab.length - crit.length}` }]),
        pie: `<span><b>${num(anual)}</b> ${anual === 1 ? 'supera' : 'superan'} un año</span>` })}
      <section class="card kpi dos-c riesgo"><span class="eti">${ico('reloj')}Abiertas más antiguas</span>
        ${viejas.length ? `<ul>${viejas.slice(0, 3).map(r => `<li ${abre(r.i)} ${boton}><b>${h(r.rep || 'Sin VA')}</b><span>${h(String(r.tipo || '').slice(0, 44))}<small> ${h(r.proveedor)}</small></span><em>${num(r.dias)} d</em></li>`).join('')}</ul>${viejas.length > 3 ? `<p class="pie"><span>y ${viejas.length - 3} más</span></p>` : ''}` : '<p class="nada-g corta">Ninguna con este filtro</p>'}</section>
    </div>
    ${tarjeta({ ancho: 'c8', titulo: 'Aperturas y cierres por mes', icono: 'barras', extra: `${mu('acento', `Aperturas ${num(vistos.reduce((t, o) => t + o.a, 0))}`)}${mu('on', `Cierres ${num(vistos.reduce((t, o) => t + o.c, 0))}`)}${selector('hor', hor, [['12', '12 meses'], ['todo', 'Todo']])}`,
      cuerpo: columnasPar(vistos.map(o => ({ etiqueta: vistos.length > 14 ? (o.m.slice(5) === '01' ? o.m.slice(2, 4) : '') : mesCorto(o.m).split(' ')[0], a: o.a, b: o.c, sel: f.mes === o.m, attr: filtra(T, 'mes', o.m),
        tip: `${mesLargo(o.m)}: ${o.a} abiertas en el mes, ${o.c} cerradas. Quedaban ${o.saldo} abiertas al final.` })), { tipoA: 'acento', tipoB: '' }) })}
    ${tarjeta({ ancho: 'c4', titulo: 'Cerradas por disciplina', icono: 'resumen', cuerpo: discs.length ? anillos(discs.map(k => { const rs = fd.filter(r => r.disc === k), a = abiertas(rs), v = a.filter(r => (r.dias || 0) > 180).length;
        return { valor: rs.length ? Math.round(100 * cerradas(rs).length / rs.length) : 0, html: `<b class="dato">${rs.length ? Math.round(100 * cerradas(rs).length / rs.length) : 0}</b>`, unidad: '%', pie: `<span class="eti">${h(k)} · ${num(rs.length)}</span>`,
          tip: `${k}: ${a.length} abiertas, ${cerradas(rs).length} cerradas${v ? `, ${v} con más de 180 días` : ''}`, sel: f.disc === k, attr: filtra(T, 'disc', k) }; }), { max: 100, clase: 'dos' }) : nada() })}
    ${tarjeta({ ancho: 'c6', titulo: 'Por año de apertura', icono: 'calendario', extra: leyenda, cuerpo: anios.length ? barras(anios.map(a => { const rs = fa.filter(r => r.anio === a), nc = cerradas(rs).length, na = abiertas(rs).length;
        return { etiqueta: a, partes: [{ valor: nc, tipo: '' }, { valor: na, tipo: 'acento' }, { valor: rs.length - nc - na, tipo: 'gris' }], valor: rs.length, html: `<b>${num(rs.length)}</b><small>${porc(nc, rs.length)} cerrado</small>`,
          tip: `${a}: ${rs.length} garantías · ${nc} cerradas · ${na} abiertas`, sel: f.anio === a, attr: filtra(T, 'anio', a) }; }), { max: Math.max(...anios.map(a => fa.filter(r => r.anio === a).length)) * 1.05 }) : nada() })}
    ${tarjeta({ ancho: 'c6', titulo: 'Abiertas: días de espera', icono: 'reloj', extra: `${mu('on', 'Hasta 180 días')}${mu('acento', 'Críticas')}`,
      cuerpo: `${tira(ab)}<p class="fichas rangos">${AG.map(k => `<button class="chip" aria-pressed="${f.aging === k}" ${filtra(T, 'aging', k)}>${k.replace(' días', '')} · ${abiertas(fag).filter(r => r.aging === k).length}</button>`).join('')}</p>` })}`;
}

function proveedores(c, d, F, f, q) {
  const met = c.e.met || 'todas', solo = rs => met === 'abiertas' ? abiertas(rs) : rs, x = F();
  const fp = solo(F('proveedor')), fg = solo(F('grupo', 'disc')), grupos = [...new Set(fg.map(r => r.grupo))].sort((a, b) => String(a).localeCompare(String(b), 'es')), discs = DISC.filter(k => fg.some(r => r.disc === k));
  return `
    ${tarjeta({ ancho: 'c7', titulo: 'Proveedores', icono: 'usuario', extra: `<span class="eti">los 12 con más garantías</span>${selector('met', met, [['todas', 'Todas'], ['abiertas', 'Solo abiertas']])}`,
      cuerpo: porCampo(fp, r => r.proveedor, { tope: 12, sel: f.proveedor, clic: k => filtra(T, 'proveedor', k), base: fp.length }) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Grupo de trabajo y disciplina', icono: 'tabla', cuerpo: grupos.length ? matriz(grupos, discs, (g, k) => { const rs = fg.filter(r => r.grupo === g && r.disc === k), a = abiertas(rs).length;
        return { valor: rs.length, tip: `${g} · ${k}: ${rs.length}${a ? ` · ${a} abiertas` : ''}`, sel: f.grupo === g && f.disc === k, attr: `data-a="gd" data-g="${h(g)}" data-d="${h(k)}"` }; }) : nada() })}
    ${tarjeta({ ancho: 'c6', titulo: 'Nivel de compromiso', icono: 'alerta', extra: leyenda, cuerpo: porCampo(F('nivel'), r => r.nivel, { orden: NIV, sel: f.nivel, clic: k => filtra(T, 'nivel', k) }) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Vigencia de la garantía', icono: 'escudo', extra: '<span class="eti">según la notificación al proveedor</span>', cuerpo: porCampo(F('vig'), r => r.vig, { orden: VIG, rot: frase, sel: f.vig, clic: k => filtra(T, 'vig', k) }) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Tipos de material', icono: 'caja', extra: '<span class="eti">los 10 más frecuentes</span>', cuerpo: porCampo(x.filter(r => r.tipo !== '(sin dato)'), r => r.tipo, { tope: 10, sel: q, clic: busca, base: x.length }) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Ubicaciones', icono: 'ruta', extra: '<span class="eti">las 10 con más garantías</span>', cuerpo: porCampo(x, r => r.ubic, { tope: 10, sel: q, clic: busca, base: x.length }) })}`;
}

function cierre(c, d, F, f) {
  const ce = cerradas(F('durb')).filter(r => r.duracion != null), ds = ce.map(r => r.duracion).sort((a, b) => a - b), pronto = ce.filter(r => r.duracion <= 90).length, lentas = ce.filter(r => r.duracion > 365).length;
  const porD = DISC.map(k => { const v = ce.filter(r => r.disc === k).map(r => r.duracion); return { k, n: v.length, m: media(v) }; }).filter(o => o.n).sort((a, b) => a.m - b.m);
  return `
    ${tarjeta({ ancho: 'c7', titulo: 'Cuánto tardó el cierre', icono: 'reloj', extra: '<span class="eti">garantías cerradas</span>', cuerpo: ce.length ? barras(DUR.map(k => { const n = ce.filter(r => r.durb === k).length;
        return { etiqueta: k, valor: n, cero: true, tipo: k === DUR[4] ? 'acento' : '', html: `<b>${num(n)}</b><small>${porc(n, ce.length)}</small>`, tip: `${k}: ${n} de ${ce.length} cerradas`, sel: f.durb === k, attr: filtra(T, 'durb', k) }; })) : nada() })}
    ${tarjeta({ ancho: 'c5', titulo: 'Indicadores de cierre', icono: 'grafico', cuerpo: !ce.length ? nada() : `${datos([['Media', `${num(media(ds))} días`], ['Mediana', `${num(ds[Math.floor(ds.length / 2)])} días`],
        ['Disciplina más rápida', `${h(porD[0].k)} · ${num(porD[0].m)} días (${porD[0].n})`], ['Disciplina más lenta', `${h(porD[porD.length - 1].k)} · ${num(porD[porD.length - 1].m)} días (${porD[porD.length - 1].n})`],
        ['En 90 días o menos', `${porc(pronto, ce.length)} (${pronto} de ${ce.length})`]])}
        <p class="pie-b"><button class="btn" ${abre('lentas', 'lista')}>${ico('lista')}Cierres de más de un año · ${num(lentas)}</button></p>` })}`;
}

// Lo que cambió entre cortes: no depende de los filtros.
export const LISTAS = {
  nuevas: ['Garantías nuevas', 'No estaban en la matriz del corte anterior', r => r.nueva, 'dias'],
  cerradas: ['Cerradas desde el corte anterior', 'Estaban abiertas en el corte anterior y ahora figuran cerradas', r => r.cerrada_desde_corte, 'duracion'],
  reabiertas: ['Reabiertas', 'Cerradas en el corte anterior y abiertas ahora', r => r.reabierta, 'dias'],
  bitacora: ['Abiertas con bitácora actualizada', 'La bitácora tiene entradas nuevas frente al corte anterior', r => r.bitacora_nueva, 'dias'],
  lentas: ['Cierres de más de un año', 'Garantías cerradas con más de 365 días entre apertura y cierre', r => r.estado === 'CERRADA' && r.duracion > 365, 'duracion'],
};
export const COMP = [['Garantías registradas', 'n', 1, 1], ['Módulo 3', 'n_M3', 0, 1], ['Módulo 4', 'n_M4', 0, 1], ['Eléctrica', 'n_Eléctrica', 0, 1], ['I&C', 'n_I&C', 0, 1], ['Mecánica', 'n_Mecánica', 0, 1],
  ['Abiertas', 'abiertas', 1, -1], ['Abiertas M4', 'ab_M4', 0, -1], ['Abiertas eléctrica', 'ab_Eléctrica', 0, -1], ['Abiertas I&C', 'ab_I&C', 0, -1], ['Abiertas mecánica', 'ab_Mecánica', 0, -1],
  ['Abiertas con más de 180 días', 'ab_180', 0, -1], ['Abiertas con más de un año', 'ab_365', 0, -1], ['Abiertas nivel alto o crítico', 'alto', 0, -1], ['Proveedores con garantías abiertas', 'prov_abiertas', 0, -1],
  ['Cerradas', 'cerradas', 1, 1], ['% de cierre', 'pct_cierre', 1, 1, 'pp'], ['Sin clasificar', 'sin', 0, -1], ['Antigüedad media de abiertas', 'aging_medio', 1, -1, 'días'], ['Tiempo medio de cierre', 'dur_media', 0, -1, 'días'], ['Mediana de cierre', 'dur_mediana', 0, -1, 'días']];
function cambios(c) {
  const D = c.D, P = D.prev, G = D.items, de = k => G.filter(LISTAS[k][2]), nu = de('nuevas'), ce = de('cerradas'), re = de('reabiertas'), bi = de('bitacora');
  const quietas = abiertas(G).filter(r => !r.bitacora_nueva && !r.nueva).length, lista = (rs, f) => rs.slice(0, 3).map(f).join('') + (rs.length > 3 ? `<span>y ${rs.length - 3} más</span>` : '') || '<span>Ninguna</span>';
  const fila = ([t, k, pri, bueno, uni]) => {
    const a = P.tot_ant[k], b = P.tot_act[k], dif = (b ?? 0) - (a ?? 0), cambia = Math.abs(dif) >= .05, fav = dif * bueno > 0, val = n => n == null ? '—' : `${num(n, 1)}${uni === 'pp' ? ' %' : uni ? ' ' + uni : ''}`;
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${cambia ? `<span class="ins ${fav ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif), 1)}${uni ? ' ' + uni : ''}${!uni && a ? ` (${dif > 0 ? '+' : '−'}${num(Math.abs(100 * dif / a), 1)} %)` : ''}</span>` : '—'}</td></tr>`;
  };
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Nuevas en la matriz', icono: 'mas', valor: num(nu.length), attr: abre('nuevas', 'lista'), pie: lista(nu, r => `<span><b>${h(r.rep)}</b> ${h(String(r.proveedor).split(' ').slice(0, 2).join(' '))}</span>`) })}
      ${cifra({ titulo: 'Cerradas desde el corte', icono: 'visto', valor: num(ce.length), attr: abre('cerradas', 'lista'), pie: lista(ce, r => `<span><b>${h(r.rep)}</b> ${h(fechaCorta(r.fecha_cierre))}</span>`) })}
      ${cifra({ titulo: 'Reabiertas', icono: 'reinicio', valor: num(re.length), attr: abre('reabiertas', 'lista'), pie: lista(re, r => `<span><b>${h(r.rep)}</b></span>`) })}
      ${cifra({ titulo: 'Bitácora actualizada', icono: 'doc', valor: num(bi.length), sufijo: `de ${num(P.tot_act.abiertas)} abiertas`, attr: abre('bitacora', 'lista'), pie: `<span><b>${num(quietas)}</b> sin movimiento</span>` })}
    </div>
    ${tarjeta({ ancho: 'c12', titulo: 'Totales de un corte al otro', icono: 'tabla', extra: '<span class="eti">de toda la matriz: no cambian con los filtros</span>',
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(P.corte_ant)}</th><th class="n">${h(P.corte_act)}</th><th class="n">Variación</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
        <p class="nota">${P.retiradas.length ? `Retiradas de la matriz: ${P.retiradas.map(r => `${h(r.reporte)} (${h(r.proveedor)}, fila ${h(r.fila)})`).join(' · ')}. ` : ''}${P.otros_estado.length ? `Otros cambios de estado: ${P.otros_estado.map(o => `ODB ${h(o.odb)}: ${h(o.de)} → ${h(o.a)}`).join(' · ')}. ` : ''}Las garantías se emparejan entre cortes por número ODB y reporte. Corte anterior: <b>${h(P.archivo_ant)}</b> · corte actual: <b>${h(P.archivo_act)}</b>.</p>` })}`;
}

export function vista(c) {
  const d = def(c), e = estadoTabla(c.v, T), F = (...salvo) => filtrar(c.v, d, salvo), tab = c.e.tab || 'resumen', G = c.D.items, x = F();
  const n = G.filter(r => r.nueva || r.cerrada_desde_corte || r.reabierta || r.bitacora_nueva).length;
  const totales = `<span class="eti">${plural(abiertas(x).length, 'abierta', 'abiertas')} · ${plural(cerradas(x).length, 'cerrada', 'cerradas')} · ${plural(distintos(x, r => r.proveedor), 'proveedor', 'proveedores')}</span>`;
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['proveedores', 'Proveedores y equipos'], ['cierre', 'Tiempo de cierre'], ['cambios', 'Cambios del corte', n]])}
  ${tab === 'cambios' ? '' : barraFiltros(c.v, d)}
  <div class="bento">${tab === 'cambios' ? cambios(c) : `${tab === 'proveedores' ? proveedores(c, d, F, e.f, e.q) : tab === 'cierre' ? cierre(c, d, F, e.f) : resumen(c, d, F, e.f)}${tarjetaTabla(c.v, { ...d, cabecera: totales })}`}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------
const bitacora = t => {
  if (!t) return '<p class="nada-g corta">Sin bitácora</p>';
  const entradas = [];
  String(t).split('\n').forEach(l => { const m = l.match(/^\s*(\d{1,2}\/\d{1,2}\/\d{4})\s*:?\s*(.*)$/); if (m) entradas.push([m[1], m[2]]); else if (entradas.length) entradas[entradas.length - 1][1] += '\n' + l; else if (l.trim()) entradas.push(['', l]); });
  return `<ul class="bit">${entradas.map(([f, tx]) => `<li><b>${h(f)}</b><p>${h(tx.trim())}</p></li>`).join('')}</ul>`;
};
function fichaGarantia(r) {
  const f = fechaCorta, v = x => x == null || x === '' ? '' : h(x), marcas = `${r.nueva ? '<span class="ins min"><i></i>Nueva en este corte</span>' : ''}${r.cerrada_desde_corte ? '<span class="ins min"><i></i>Cerrada desde el corte anterior</span>' : ''}`;
  const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };
  return ventana({ titulo: `${r.rep || 'Sin VA'} · ${r.proveedor}`, sub: `ODB ${r.odb} · ${r.tipo} · ${r.disc} · ${r.grupo}`, insignias: insEstado(r) + marcas, cuerpo: `
    ${datos([['Apertura', v(f(r.fecha_apertura))], r.estado === 'ABIERTA' ? ['Días abierta', `${num(r.dias)} días`] : ['Cierre', `${v(f(r.fecha_cierre))} · ${num(r.dias)} días`], ['Nivel', v(r.nivel)], ['Última bitácora', r.ult_bitacora ? v(f(r.ult_bitacora)) : ''],
      r.estado_ant && r.estado_ant !== r.estado ? ['Estado en el corte anterior', v(EST[r.estado_ant] || r.estado_ant)] : null])}
    ${texto('Descripción (acciones correctivas)', r.descripcion)}
    <section class="fd-g"><h3>Bitácora${r.bitacora_nueva ? ' <span class="ins min"><i></i>Actualizada desde el corte anterior</span>' : ''}</h3>${bitacora(r.bitacora)}</section>
    ${grupo('Identificación', [['Fila en la hoja MATRIZ', v(r.fila)], ['Línea', v(r.linea)], ['Módulo', v(r.mod)], ['Proyecto', v(r.proyecto)], ['Contacto', v(r.contacto)], ['Número ODB', v(r.odb)], ['Ítem ODB', v(r.item_odb)], ['Fecha de creación de la ODB', r.fecha_odb ? v(f(r.fecha_odb)) : ''],
      ['Código de material', v(r.cod_material)], ['TAG', v(r.tag)], ['Cantidad', r.cant != null ? `${num(r.cant)} ${v(r.umb)}` : '']])}
    ${grupo('Clasificación', [['Grupo de trabajo', v(r.grupo)], ['Disciplina', v(r.disc)], ['Nivel de compromiso', v(r.nivel)], ['Sistema', v(r.sistema)], ['Subsistema', v(r.subsistema)], ['Ubicación física', v(r.ubic)]])}
    ${grupo('Garantía', [['Reporte QA / correo', v(r.reporte)], ['Cerrado por', v(r.cerrado_por)], ['Entrega del material', r.fecha_entrega ? v(f(r.fecha_entrega)) : ''], ['Aceptación HC-1 / arranque', r.aceptacion_hc1 ? v(f(r.aceptacion_hc1)) : ''],
      ['Notificación al proveedor', /^\d{4}-\d\d-\d\d$/.test(r.notif_txt || '') ? v(f(r.notif_txt)) : v(r.notif_txt)], ['Vigencia', v(frase(r.vigencia))], ['Gestión de cierre (días de atraso)', r.atraso != null ? num(r.atraso) : ''], ['Último seguimiento', /^\d{4}-\d\d-\d\d$/.test(r.seguimiento || '') ? v(f(r.seguimiento)) : v(r.seguimiento)], ['Observaciones', v(r.obs)]])}` });
}
function listaGarantias(k, D) {
  const [t, sub, test, campo] = LISTAS[k], rs = D.items.filter(test).sort((a, b) => (b[campo] ?? -1) - (a[campo] ?? -1));
  return { clase: 'ancha', html: ventana({ titulo: t, sub, cuerpo: `
    ${datos([['Garantías', num(rs.length)], ['Abiertas', num(abiertas(rs).length)], ['Cerradas', num(cerradas(rs).length)], ['Proveedores', num(distintos(rs, r => r.proveedor))]])}
    ${rs.length ? `<div class="rollo"><table class="tabla tg"><thead><tr>${COLS.map(x => `<th class="${x.n ? 'n' : ''}">${h(x.t)}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr class="clic" ${abre(r.i)}>${COLS.map(x => `<td class="${x.n ? 'n' : ''}">${x.html(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="nada-g corta">No hay garantías en esta condición</p>'}` }) };
}
export const ficha = (d, c) => d.tipo === 'lista' ? listaGarantias(d.id, c.D) : c.D.items[+d.id] ? { html: fichaGarantia(c.D.items[+d.id]) } : '';

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Cerradas, de la más lenta a la más rápida.
  lentas: (d, c) => c.tabla(T, e => ({ f: { ...e.f, estado: 'CERRADA', crit: '' }, col: 'dias', dir: -1 }), true),
  gd: (d, c) => c.tabla(T, e => { const puesto = e.f.grupo === d.g && e.f.disc === d.d; return { f: { ...e.f, grupo: puesto ? '' : d.g, disc: puesto ? '' : d.d } }; }),
  busca: (d, c) => c.tabla(T, e => ({ q: e.q === d.q ? '' : d.q })),
  csv: (d, c) => {
    const filas = (c.v.res && c.v.res[T]) || c.D.items;
    descargarCSV(`garantias_${c.D.today}`, [['Fila MATRIZ', r => r.fila], ['Estado', r => r.estado], ['ODB', r => r.odb], ['Reporte QA', r => r.reporte], ['Proveedor', r => r.proveedor], ['Módulo', r => r.mod], ['Disciplina', r => r.disc], ['Grupo', r => r.grupo], ['Nivel', r => r.nivel],
      ['Vigencia', r => r.vigencia], ['Tipo material', r => r.tipo], ['TAG', r => r.tag], ['Código material', r => r.cod_material], ['Ubicación', r => r.ubic], ['Sistema', r => r.sistema], ['Apertura', r => r.fecha_apertura], ['Cierre', r => r.fecha_cierre], ['Días', r => r.dias],
      ['Última bitácora', r => r.ult_bitacora], ['Cerrado por', r => r.cerrado_por], ['Descripción', r => r.descripcion]], filas);
    c.aviso(`${plural(filas.length, 'garantía exportada', 'garantías exportadas')}`);
  },
};
