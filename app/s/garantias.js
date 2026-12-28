// Garantías: seguimiento a garantías con proveedores. Lee DATA y PREV de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/14_garantias.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, fechaCorta, mesCorto, plural, porc, columnasPar, diasEntre, abre } from '../comun.js';

export const estilos = true;
const T = 'gar';
const NIV = ['CRÍTICO', 'ALTO', 'MEDIO', 'NORMAL', 'BAJO', 'Pendiente', 'Por confirmar', 'No disponible', 'Sin definir', 'N/a'];
export const AG = ['0–90 días', '91–180 días', '181–365 días', 'Más de 365 días'];
export const DUR = ['0–30 días', '31–90 días', '91–180 días', '181–365 días', 'Más de 365 días'];
// Cuánto hace de la última entrada en la bitácora de una garantía abierta.
const SEG = ['Hasta 7 días', '8 a 14 días', '15 a 30 días', 'Más de 30 días', 'Sin bitácora'];
const MOV = { nueva: 'Nueva', cerrada: 'Se cerró', reabierta: 'Reabierta', bitacora: 'Con seguimiento', quieta: 'Sigue igual' };
const DISC = ['Eléctrica', 'I&C', 'Mecánica', 'Civil', '(sin dato)'];
const VIG = ['VIGENTE', 'EXPIRADA', 'Sin registro', 'N/A'];
const EST = { ABIERTA: 'Abierta', CERRADA: 'Cerrada', 'SIN CLASIFICAR': 'Sin clasificar' };
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const mesLargo = ym => `${MESL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
// El mismo sitio escrito con o sin tilde, espacio o guion cuenta una sola vez.
const sitio = u => String(u || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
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
    r.anioc = r.fecha_cierre ? String(r.fecha_cierre).slice(0, 4) : '';
    r.dseg = r.ult_bitacora ? diasEntre(r.ult_bitacora, D.today) : null;
    r.seg = r.estado !== 'ABIERTA' ? '' : r.dseg == null ? SEG[4] : r.dseg <= 7 ? SEG[0] : r.dseg <= 14 ? SEG[1] : r.dseg <= 30 ? SEG[2] : SEG[3];
    r.mov = r.nueva ? 'nueva' : r.cerrada_desde_corte ? 'cerrada' : r.reabierta ? 'reabierta' : r.bitacora_nueva ? 'bitacora' : r.estado === 'ABIERTA' ? 'quieta' : '';
    r.sitio = sitio(r.ubic); r.equipo = r.tipo && r.tipo !== '(sin dato)' ? String(r.tipo).replace(/\s+/g, ' ') : 'Equipo sin nombre';
    r.crit = r.estado === 'ABIERTA' && ((r.dias || 0) > 180 || ['ALTO', 'CRÍTICO'].includes(r.nivel));
  });
  return { ...D, prev, anio: D.today.slice(0, 4) };
}

export const cabecera = c => `<span class="eti">${ico('reloj')}Corte ${h(c.D.corte)}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;

// --- Tabla y filtros ---------------------------------------------------------------
const insEstado = r => r.estado === 'ABIERTA' ? `<span class="ins e-INDETERMINADA">${ico('reloj')}Abierta</span>` : r.estado === 'CERRADA' ? `<span class="ins e-ELEGIBLE">${ico('ok')}Cerrada</span>` : `<span class="ins">${h(EST[r.estado] || r.estado)}</span>`;
const fraseDias = r => r.estado === 'ABIERTA' ? 'Días abierta hasta el corte' : 'Días entre apertura y cierre';
const COLS = {
  gar: { k: 'tipo', t: 'Garantía', clase: 'ancha gar-e', val: r => r.equipo, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.equipo)}</button><small class="bl">${h(r.rep || 'Sin VA')} · ODB ${h(r.odb)}</small>` },
  mov: { k: 'mov', t: 'Cambio registrado', val: r => Object.keys(MOV).indexOf(r.mov), html: r => `<span class="mu"><i class="${r.mov === 'quieta' ? 'gris' : ''}"></i>${h(MOV[r.mov] || '—')}</span>` },
  estado: { k: 'estado', t: 'Estado', val: r => r.estado, html: insEstado },
  proveedor: { k: 'proveedor', t: 'Proveedor', clase: 'ancha', val: r => r.proveedor, html: r => h(r.proveedor) },
  mod: { k: 'mod', t: 'Módulo', val: r => r.mod, html: r => `${h(r.mod)}<small class="bl">${h(r.disc)} · ${h(r.grupo)}</small>` },
  ult: { k: 'ult', t: 'Último seguimiento', val: r => r.ult_bitacora, html: r => `${h(fechaCorta(r.ult_bitacora))}${r.estado === 'ABIERTA' && r.dseg != null ? `<small class="bl">${r.dseg ? `hace ${plural(r.dseg, 'día', 'días')}` : 'el día del corte'}</small>` : ''}` },
  ap: { k: 'ap', t: 'Apertura', val: r => r.fecha_apertura, html: r => h(fechaCorta(r.fecha_apertura)) },
  ci: { k: 'ci', t: 'Cierre', val: r => r.fecha_cierre, html: r => h(fechaCorta(r.fecha_cierre)) },
  dias: { k: 'dias', t: 'Días', n: 1, val: r => r.dias, html: r => r.dias == null ? '—' : `<b class="${r.crit ? 'mal' : ''}" data-tip="${fraseDias(r)}">${num(r.dias)}</b>${r.estado === 'ABIERTA' ? `<small class="bl">desde ${h(fechaCorta(r.fecha_apertura))}</small>` : ''}` },
};
const enOrden = orden => (a, b) => (orden.indexOf(a) - orden.indexOf(b)) || String(a).localeCompare(String(b), 'es', { numeric: true });

// Cada pestaña arranca con lo suyo: el resumen, en las abiertas. Es un filtro como los demás: se ve en la barra y «Quitar filtros» lo quita.
// `auto` recuerda el que puso la página, para cambiarlo al pasar de pestaña sin tocar el que eligió la persona.
function arranque(c, tab) {
  const e = (c.v.t || {})[T], quiere = tab === 'resumen' ? 'ABIERTA' : '';
  if (e && (e.auto == null || e.auto !== (e.f || {}).estado || e.auto === quiere)) return;
  c.v.t = { ...c.v.t, [T]: { ...estadoTabla(c.v, T), f: { ...((e || {}).f || {}), estado: quiere }, auto: quiere } };
}

function def(c, tab) {
  const D = c.D, y = D.anio, igual = k => (r, x) => r[k] === x, e = estadoTabla(c.v, T), cierra = tab === 'cierre', cambia = tab === 'cambios', cer = cierra || e.f.estado === 'CERRADA', por = k => e.col === k;
  const d = {
    id: T, cosa: 'garantías', icono: 'lista', filas: cierra ? cerradas(D.items) : cambia ? D.items.filter(r => r.mov) : D.items, por: 10, sinBarra: true, orden: cambia ? ['mov', 1] : ['dias', -1],
    titulo: cierra ? 'Garantías cerradas por duración' : cambia ? 'Detalle de garantías' : e.f.estado === 'ABIERTA' ? 'Garantías abiertas por antigüedad' : 'Garantías',
    // La fecha que se muestra es la que sirve en cada caso; las otras aparecen si se ordena por ellas.
    cols: [COLS.gar, ...(cambia ? [COLS.mov] : cierra || e.f.estado ? [] : [COLS.estado]), COLS.proveedor, COLS.mod, ...(por('ap') ? [COLS.ap] : []), ...(cer || por('ci') ? [COLS.ci] : []), ...(!cer || por('ult') ? [COLS.ult] : []), COLS.dias],
    filtros: [
      ...(cierra || cambia ? [] : [{ k: 'estado', t: 'Estado', de: r => r.estado, orden: Object.keys(EST), rot: x => EST[x] || x, test: igual('estado') }]),
      ...(cambia ? [{ k: 'mov', t: 'Cambio registrado', de: r => r.mov, orden: Object.keys(MOV), rot: m => MOV[m], test: igual('mov') }] : []),
      { k: 'mod', t: 'Módulo', de: r => r.mod, rot: m => `Módulo ${String(m).replace(/^M/, '')}`, test: igual('mod') },
      { k: 'disc', t: 'Disciplina', de: r => r.disc, orden: DISC, test: igual('disc') },
      { k: 'proveedor', t: 'Proveedor', de: r => r.proveedor, test: igual('proveedor') },
      // Los demás se ponen con un clic en su gráfica; puestos, aparecen en la barra para poder quitarlos.
      { k: 'aging', t: 'Antigüedad', oculto: true, de: r => r.aging, orden: AG, test: igual('aging') },
      { k: 'grupo', t: 'Grupo', oculto: true, de: r => r.grupo, test: igual('grupo') },
      { k: 'mes', t: 'Mes', oculto: true, de: r => [r.mes_apertura, r.mes_cierre], rot: mesLargo, baja: true, test: (r, x) => r.mes_apertura === x || r.mes_cierre === x },
      { k: 'nivel', t: 'Nivel', oculto: true, de: r => r.nivel, orden: NIV, test: igual('nivel') },
      { k: 'anio', t: 'Año de apertura', oculto: true, de: r => r.anio, rot: a => `Abiertas en ${a}`, test: igual('anio') },
      { k: 'anioc', t: 'Año de cierre', oculto: true, de: r => r.anioc, rot: a => `Cerradas en ${a}`, test: igual('anioc') },
      { k: 'durb', t: 'Tiempo de cierre', oculto: true, de: r => r.durb, orden: DUR, test: igual('durb') },
      { k: 'vig', t: 'Vigencia', oculto: true, de: r => r.vig, orden: VIG, rot: vigencia, test: igual('vig') },
      { k: 'seg', t: 'Último seguimiento', oculto: true, de: r => r.seg, orden: SEG, test: igual('seg') },
      ...(cambia ? [] : [{ k: 'mov', t: 'Cambio registrado', oculto: true, de: r => r.mov, orden: Object.keys(MOV), rot: m => MOV[m], test: igual('mov') }]),
      { k: 'mat', t: 'Material', oculto: true, de: r => r.tipo, test: igual('tipo') },
      { k: 'sitio', t: 'Ubicación', oculto: true, de: r => r.sitio, rot: k => lugar(D, k), test: igual('sitio') },
      { k: 'cyr', t: `Cerradas en ${y}`, oculto: true, de: () => '1', rot: () => `Cerradas en ${y}`, test: r => r.estado === 'CERRADA' && String(r.fecha_cierre || '').startsWith(y) },
    ],
    chips: cierra ? [] : [{ k: 'crit', t: 'Críticas', test: r => r.crit }],
    busca: r => r._h || (r._h = [r.odb, r.reporte, r.proveedor, r.tag, r.tipo, r.ubic, r.sistema, r.subsistema, r.cod_material, r.descripcion, r.bitacora, r.obs, r.contacto, r.cerrado_por].join(' ')),
    fila: r => `class="clic" ${abre(r.i)}`, vacio: 'Ninguna garantía con este filtro',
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
const alClic = (f, k, x) => ({ sel: f[k] === x, attr: filtra(T, k, x) });
const vigencia = v => v === 'N/A' ? 'No aplica' : frase(v);
const corta = (t, n = 46) => String(t).length > n ? String(t).slice(0, n).replace(/\s+\S*$/, '') + '…' : t;
const ley = (...x) => `<span class="gar-ley">${x.join('')}</span>`;
// El nombre con el que se muestra un sitio: el que más se usa en la matriz.
function lugar(D, k) {
  const m = D._lug || (D._lug = D.items.reduce((o, r) => { if (r.sitio) { const t = String(r.ubic).replace(/\s+/g, ' ').trim(), x = o[r.sitio] || (o[r.sitio] = {}); x[t] = (x[t] || 0) + 1; } return o; }, {}));
  return m[k] ? Object.entries(m[k]).sort((a, b) => b[1] - a[1])[0][0] : k;
}
// Barras de un campo. Naranja, las abiertas críticas; negro, las demás abiertas; gris, las cerradas (si el filtro las deja).
function porCampo(rs, de, k, f, { orden, tope, rot = x => x, sub, clic = alClic } = {}) {
  const g = new Map();
  rs.forEach(r => { const v = de(r); if (v == null || v === '') return; const o = g.get(v) || g.set(v, { v, rs: [], ab: 0, cr: 0 }).get(v); o.rs.push(r); if (r.estado === 'ABIERTA') o.ab++; if (r.crit) o.cr++; });
  const xs = [...g.values()].sort(orden ? (a, b) => enOrden(orden)(a.v, b.v) : (a, b) => b.rs.length - a.rs.length || b.cr - a.cr || String(a.v).localeCompare(String(b.v), 'es')), ver = tope ? xs.slice(0, tope) : xs;
  if (!xs.length) return nada();
  return barras(ver.map(o => ({ etiqueta: corta(rot(o.v)), sub: sub ? sub(o.rs) : '', valor: o.rs.length, partes: [{ valor: o.cr, tipo: 'acento' }, { valor: o.ab - o.cr }, { valor: o.rs.length - o.ab, tipo: 'gris' }], html: `<b>${num(o.rs.length)}</b>`,
    tip: `${rot(o.v)}: ${plural(o.rs.length, 'garantía', 'garantías')}, ${plural(o.ab, 'abierta', 'abiertas')}${o.cr ? ` y ${plural(o.cr, 'crítica', 'críticas')}` : ''}`, ...clic(f, k, o.v) })))
    + (xs.length > ver.length ? `<p class="nota">Y ${num(xs.slice(tope).reduce((t, o) => t + o.rs.length, 0))} más de otros ${num(xs.length - ver.length)}.</p>` : '');
}
const leyenda = rs => ley(mu('acento', 'Críticas'), mu('', 'Abiertas'), rs.some(r => r.estado !== 'ABIERTA') ? mu('gris', 'Cerradas') : '');
const CRITICA = 'Crítica: más de 180 días abierta, o de nivel alto o crítico';
// Los días de espera más largos de un grupo de abiertas.
const espera = rs => { const x = abiertas(rs).map(r => r.dias || 0); return x.length ? `${x.length > 1 ? 'hasta ' : ''}${num(Math.max(...x))} días` : ''; };
// Una barra por tramo; en naranja, los tramos desde `desde`.
const tramos = (nombres, rs, k, f, desde) => rs.length ? barras(nombres.map((n, i) => { const x = rs.filter(r => r[k] === n); return { etiqueta: n, valor: x.length, tipo: i >= desde ? 'acento' : '', html: `<b>${num(x.length)}</b>`, tip: `${n}: ${x.length} de ${rs.length} (${porc(x.length, rs.length)})`, ...alClic(f, k, n) }; })) : nada('Ninguna garantía con este filtro');

// --- Pestañas ---------------------------------------------------------------------
function resumen(c, d, F, f) {
  const D = c.D, x = F(), base = F('estado', 'crit', 'mov'), abB = abiertas(base), conCrit = abiertas(F('crit', 'estado')), crit = conCrit.filter(r => r.crit), conMov = abiertas(F('mov', 'estado')), quietas = conMov.filter(r => r.mov === 'quieta');
  const vieja = abiertas(x).filter(r => r.dias != null).sort((a, b) => b.dias - a.dias)[0], unAnio = crit.filter(r => r.dias > 365).length, hoyMes = D.today.slice(0, 7);
  // Aperturas y cierres miran toda la historia: no aplican los filtros de estado ni de tiempo.
  const fm = F('mes', 'estado', 'crit', 'aging', 'seg', 'mov', 'anio', 'anioc', 'cyr'), hor = c.e.hor || '12', porAnio = hor === 'anio', desde = fm.map(r => r.mes_apertura).filter(Boolean).sort()[0] || hoyMes, meses = [];
  for (let m = desde; m <= hoyMes; m = (+m.slice(5) === 12 ? `${+m.slice(0, 4) + 1}-01` : `${m.slice(0, 4)}-${String(+m.slice(5) + 1).padStart(2, '0')}`)) meses.push(m);
  const saldo = m => fm.filter(r => r.mes_apertura && r.mes_apertura <= m && !(r.mes_cierre && r.mes_cierre <= m) && !(r.estado === 'CERRADA' && !r.fecha_cierre)).length;
  const flujo = porAnio ? [...new Set(meses.map(m => m.slice(0, 4)))].map(a => ({ m: a, a: fm.filter(r => r.anio === a).length, c: fm.filter(r => r.anioc === a).length, saldo: saldo(a === D.anio ? hoyMes : `${a}-12`) }))
    : (hor === '12' ? meses.slice(-12) : meses).map(m => ({ m, a: fm.filter(r => r.mes_apertura === m).length, c: fm.filter(r => r.mes_cierre === m).length, saldo: saldo(m) }));
  const t = k => num(flujo.reduce((s, o) => s + o[k], 0));
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Garantías abiertas', icono: 'escudo', valor: num(abB.length), sufijo: `de ${num(base.length)}`, sel: f.estado === 'ABIERTA', attr: filtra(T, 'estado', 'ABIERTA'), tip: `De ${plural(distintos(abB, r => r.proveedor), 'proveedor', 'proveedores')}`, pie: `<span>${abB.length ? num(media(abB.map(r => r.dias || 0))) : 0} días en promedio</span>` })}
      ${cifra({ titulo: 'Críticas', icono: 'alerta', valor: num(crit.length), sufijo: `de ${num(conCrit.length)}`, sel: !!f.crit, attr: `data-a="tch" data-t="${T}" data-k="crit"`, tip: CRITICA, pie: `<span>${num(unAnio)} ${unAnio === 1 ? 'supera' : 'superan'} un año</span>` })}
      ${cifra({ titulo: 'Sin movimiento', icono: 'reloj', valor: num(quietas.length), sufijo: `de ${num(conMov.length)}`, sel: f.mov === 'quieta', attr: filtra(T, 'mov', 'quieta'), tip: 'Abiertas sin entradas nuevas en la bitácora frente al corte anterior', pie: `<span>desde el ${h(fechaCorta(D.prev.ref_ant))}</span>` })}
      ${cifra({ titulo: 'Mayor antigüedad', icono: 'calendario', valor: vieja ? num(vieja.dias) : '—', sufijo: vieja ? 'días' : '', attr: vieja ? abre(vieja.i) : '', tip: vieja ? `${vieja.equipo} · ${vieja.proveedor}` : '', pie: vieja ? `<span>${h(corta(vieja.proveedor, 30))}</span>` : '<span>Ninguna abierta con este filtro</span>' })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: f.estado || f.crit ? 'Garantías abiertas por proveedor' : 'Garantías por proveedor', icono: 'usuario', extra: leyenda(x), cuerpo: porCampo(F('proveedor'), r => r.proveedor, 'proveedor', f, { tope: 12, sub: espera }) })}
    <div class="c5 gar-col">
      ${tarjeta({ ancho: '', titulo: 'Antigüedad de garantías abiertas', icono: 'calendario', extra: ley(mu('acento', 'Más de 180 días')), cuerpo: tramos(AG, abiertas(F('aging')), 'aging', f, 2) })}
      ${tarjeta({ ancho: '', titulo: 'Tiempo desde el último seguimiento', icono: 'doc', extra: ley(mu('acento', 'Más de 14 días')), cuerpo: tramos(SEG, abiertas(F('seg')), 'seg', f, 2) })}
    </div>
    <div class="c5 gar-col">
      ${tarjeta({ ancho: '', titulo: 'Garantías por módulo', icono: 'ruta', cuerpo: porCampo(F('mod', 'grupo'), r => `${r.mod}|${r.grupo}`, '', f, { rot: v => v.replace(/^M/, 'Módulo ').replace(/\|0$/, ' · sin grupo').replace('|', ' · '), clic: (e, k, v) => { const [m, g] = v.split('|'); return { sel: e.mod === m && e.grupo === g, attr: `data-a="mg" data-m="${h(m)}" data-g="${h(g)}"` }; } }) })}
      ${tarjeta({ ancho: '', titulo: 'Garantías por disciplina', icono: 'llave', cuerpo: porCampo(F('disc'), r => r.disc, 'disc', f) })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Aperturas vs. cierres', icono: 'barras', extra: `${ley(mu('acento', `Abiertas ${t('a')}`), mu('', `Cerradas ${t('c')}`))}${selector('hor', hor, [['12', '12 meses'], ['anio', 'Por año'], ['todo', 'Todos los meses']])}`,
      cuerpo: columnasPar(flujo.map(o => ({ etiqueta: porAnio ? o.m : flujo.length > 14 ? (o.m.slice(5) === '01' ? o.m.slice(0, 4) : '') : mesCorto(o.m).split(' ')[0], a: o.a, b: o.c, ...alClic(f, porAnio ? 'anio' : 'mes', o.m),
        tip: `${porAnio ? o.m : mesLargo(o.m)}: se abrieron ${o.a} y se cerraron ${o.c}. Al final quedaban ${o.saldo} abiertas.` })), { tipoA: 'acento', tipoB: '' }) })}`;
}

function proveedores(c, d, F, f) {
  const met = c.e.met || 'todas', solo = rs => met === 'abiertas' ? abiertas(rs) : rs, x = F(), sinUbic = x.filter(r => !r.sitio).length;
  return `
    ${tarjeta({ ancho: 'c7', titulo: 'Garantías registradas por proveedor', icono: 'usuario', extra: `${leyenda(solo(x))}${selector('met', met, [['todas', 'Todas'], ['abiertas', 'Solo abiertas']])}`, cuerpo: porCampo(solo(F('proveedor')), r => r.proveedor, 'proveedor', f, { tope: 12 }) })}
    <div class="c5 gar-col">
      ${tarjeta({ ancho: '', titulo: 'Vigencia de la garantía', icono: 'escudo', extra: `<small class="eti">Según la notificación al proveedor</small>`, cuerpo: porCampo(F('vig'), r => r.vig, 'vig', f, { orden: VIG, rot: vigencia }) })}
      ${tarjeta({ ancho: '', titulo: 'Nivel de compromiso', icono: 'alerta', cuerpo: porCampo(F('nivel'), r => r.nivel, 'nivel', f, { orden: NIV, rot: v => v === 'N/a' ? 'Sin nivel' : frase(v) }) })}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Garantías por tipo de material', icono: 'caja', cuerpo: porCampo(F('mat').filter(r => r.tipo !== '(sin dato)'), r => r.tipo, 'mat', f, { tope: 10 }) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Garantías por ubicación', icono: 'ruta', extra: sinUbic ? `<small class="eti">${num(sinUbic)} sin ubicación registrada</small>` : '', cuerpo: porCampo(F('sitio'), r => r.sitio, 'sitio', f, { tope: 10, rot: k => lugar(c.D, k) }) })}`;
}

function cierre(c, d, F, f) {
  const con = rs => rs.filter(r => r.duracion != null), ce = con(F()), ds = ce.map(r => r.duracion).sort((a, b) => a - b), y = c.D.anio, fd = con(F('durb')), pronto = fd.filter(r => r.duracion <= 90).length, lentas = fd.filter(r => r.duracion > 365).length;
  const fc = F('cyr', 'anioc'), cyr = fc.filter(r => r.anioc === y), sinFecha = fc.filter(r => !r.fecha_cierre).length;
  // Días en promedio por grupo; en naranja, los que pasan de un año.
  const por = (rs, k, { orden, max = 99 } = {}) => {
    const g = [...new Set(rs.map(r => r[k]))].filter(Boolean).map(v => { const xs = rs.filter(r => r[k] === v).map(r => r.duracion); return { v, n: xs.length, m: media(xs) }; }).sort(orden || ((a, b) => b.m - a.m)), ver = g.slice(0, max);
    return !g.length ? nada() : barras(ver.map(o => ({ etiqueta: o.v, sub: plural(o.n, 'cierre', 'cierres'), valor: o.m, tipo: o.m > 365 ? 'acento' : '', html: `<b>${num(o.m)} días</b>`, tip: `${o.v}: ${num(o.m)} días en promedio, ${plural(o.n, 'garantía cerrada', 'garantías cerradas')}`, ...alClic(f, k, o.v) })))
      + (g.length > ver.length ? `<p class="nota">Otros ${num(g.length - ver.length)} proveedores tardaron menos.</p>` : '');
  };
  const lento = ley(mu('acento', 'Más de un año'));
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Tiempo medio de cierre', icono: 'reloj', valor: ds.length ? num(media(ds)) : '—', sufijo: 'días', pie: ds.length ? `<span>La mitad cerró en ${num(ds[Math.floor(ds.length / 2)])} días o menos</span>` : '' })}
      ${cifra({ titulo: 'Cerradas en 90 días o menos', icono: 'visto', valor: fd.length ? porc(pronto, fd.length) : '—', pie: `<span>${num(pronto)} de ${num(fd.length)}</span>` })}
      ${cifra({ titulo: 'Cierre superior a un año', icono: 'alerta', valor: num(lentas), sufijo: `de ${num(fd.length)}`, sel: f.durb === DUR[4], attr: filtra(T, 'durb', DUR[4]), pie: `<span>${porc(lentas, fd.length)} de las cerradas</span>` })}
      ${cifra({ titulo: `Cerradas en ${y}`, icono: 'calendario', valor: num(cyr.length), sufijo: `de ${num(fc.length)}`, sel: !!f.cyr, attr: filtra(T, 'cyr', '1'), pie: `<span>${sinFecha ? `${plural(sinFecha, 'cerrada', 'cerradas')} sin fecha de cierre` : 'Todas con fecha de cierre'}</span>` })}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Tiempo de cierre por proveedor', icono: 'usuario', extra: lento, cuerpo: por(con(F('proveedor')), 'proveedor', { max: 16 }) })}
    <div class="c6 gar-col">
      ${tarjeta({ ancho: '', titulo: 'Distribución del tiempo de cierre', icono: 'reloj', extra: ley(mu('acento', 'Más de un año')), cuerpo: tramos(DUR, fd, 'durb', f, 4) })}
      ${tarjeta({ ancho: '', titulo: 'Evolución del tiempo de cierre', icono: 'calendario', extra: `<small class="eti">Por año de cierre</small>`, cuerpo: por(con(fc), 'anioc', { orden: (a, b) => a.v.localeCompare(b.v) }) })}
      ${tarjeta({ ancho: '', titulo: 'Tiempo de cierre por disciplina', icono: 'llave', cuerpo: por(con(F('disc')), 'disc') })}
    </div>`;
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
// Lo que estaba abierto en el corte anterior, con los días que llevaba entonces.
export const antesDe = (D, rs) => rs.filter(r => r.estado_ant === 'ABIERTA').map(r => ({ ...r, dias: r.fecha_apertura ? diasEntre(r.fecha_apertura, D.prev.ref_ant) : r.dias }));
export const AHORA = [['Todas las abiertas', () => true], ['Módulo 3', r => r.mod === 'M3', 'mod', 'M3'], ['Módulo 4', r => r.mod === 'M4', 'mod', 'M4'], ['Eléctrica', r => r.disc === 'Eléctrica', 'disc', 'Eléctrica'], ['I&C', r => r.disc === 'I&C', 'disc', 'I&C'],
  ['Mecánica', r => r.disc === 'Mecánica', 'disc', 'Mecánica'], ['Más de 180 días', r => r.dias > 180], ['Más de un año', r => r.dias > 365]];
function cambios(c, d, F, f) {
  const D = c.D, P = D.prev, x = F('mov'), de = k => x.filter(k === 'bitacora' ? r => r.bitacora_nueva : r => r.mov === k), n = k => de(k).length, ah = abiertas(x), an = antesDe(D, x);
  const pares = AHORA.map(([t, test, k, v]) => ({ t, a: an.filter(test).length, b: ah.filter(test).length, k, v })).filter(o => o.a || o.b);
  // A quién insistir: las abiertas que siguen igual, por proveedor, con los días desde la última entrada de su bitácora.
  const quietas = F('mov', 'proveedor').filter(r => r.mov === 'quieta'), q = [...new Set(quietas.map(r => r.proveedor))].map(p => { const rs = quietas.filter(r => r.proveedor === p); return { p, n: rs.length, m: Math.max(...rs.map(r => r.dseg || 0)) }; }).sort((a, b) => b.m - a.m || b.n - a.n), ver = q.slice(0, 8);
  const uno = k => { const r = de(k)[0]; return r ? `<span>${h(corta(r.proveedor, 30))}</span>` : '<span>Ninguna</span>'; };
  const cif = (k, titulo, icono, pie, sufijo = '') => cifra({ titulo, icono, valor: num(n(k)), sufijo, sel: f.mov === k, attr: filtra(T, 'mov', k), pie });
  return `
    <div class="c12 mosaico cuatro">
      ${cif('nueva', 'Nuevas', 'mas', uno('nueva'))}
      ${cif('cerrada', 'Cerradas en el corte', 'visto', uno('cerrada'))}
      ${cif('bitacora', 'Con seguimiento', 'doc', '<span>Con entradas nuevas en la bitácora</span>', `de ${num(ah.length)}`)}
      ${cif('quieta', 'Sin cambios', 'reloj', `<span>${n('reabierta') ? plural(n('reabierta'), 'reabierta', 'reabiertas') : 'Ninguna reabierta'}</span>`, `de ${num(ah.length)}`)}
    </div>
    ${tarjeta({ ancho: 'c6', titulo: 'Garantías abiertas entre cortes', icono: 'barras', extra: `${ley(mu('', fechaCorta(P.ref_act)), mu('gris', fechaCorta(P.ref_ant)))}<button class="btn" ${abre('totales', 'totales')}>${ico('tabla')}Todos los totales</button>`,
      cuerpo: pares.length ? barras(pares.map(o => ({ etiqueta: o.t, valor: o.b, antes: o.a, html: `<b>${num(o.b)}</b>${o.b !== o.a ? `<small>${o.b > o.a ? '+' : '−'}${num(Math.abs(o.b - o.a))}</small>` : ''}`, tip: `${o.t}: ${num(o.a)} en el corte anterior, ${num(o.b)} ahora`, ...(o.k ? alClic(f, o.k, o.v) : {}) }))) : nada('Ninguna abierta con este filtro') })}
    ${tarjeta({ ancho: 'c6', titulo: 'Prioridad de seguimiento', icono: 'usuario', extra: '<small class="eti">Días desde el último seguimiento</small>', cuerpo: ver.length ? `${barras(ver.map(o => ({ etiqueta: o.p, sub: plural(o.n, 'garantía', 'garantías'), valor: o.m, cero: true, tipo: o.m > 14 ? 'acento' : '', html: `<b>${num(o.m)} días</b>`, tip: `${o.p}: ${plural(o.n, 'garantía sin movimiento', 'garantías sin movimiento')}. La última entrada fue hace ${num(o.m)} días.`, ...alClic(f, 'proveedor', o.p) })))}${q.length > ver.length ? `<p class="nota">Y otros ${num(q.length - ver.length)} proveedores.</p>` : ''}` : nada('Todas tuvieron seguimiento') })}
    ${P.retiradas.length ? `<p class="c12 nota">Retiradas de la matriz: ${P.retiradas.map(r => `${h(r.reporte)} (${h(r.proveedor)}, fila ${h(r.fila)})`).join(' · ')}.</p>` : ''}`;
}
// Todos los totales de un corte al otro, de la matriz completa.
function fichaTotales(D) {
  const P = D.prev, fila = ([t, k, pri, bueno, uni]) => {
    const a = P.tot_ant[k], b = P.tot_act[k], dif = (b ?? 0) - (a ?? 0), cambia = Math.abs(dif) >= .05, fav = dif * bueno > 0, val = n => n == null ? '—' : `${num(n, 1)}${uni === 'pp' ? ' %' : uni ? ' ' + uni : ''}`;
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${cambia ? `<span class="ins ${fav ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}">${dif > 0 ? '+' : '−'}${num(Math.abs(dif), 1)}${uni ? ' ' + uni : ''}${!uni && a ? ` (${dif > 0 ? '+' : '−'}${num(Math.abs(100 * dif / a), 1)} %)` : ''}</span>` : '—'}</td></tr>`;
  };
  return { clase: 'ancha', html: ventana({ titulo: 'Totales de un corte al otro', sub: 'De toda la matriz: no cambian con los filtros', cuerpo: `
    <div class="rollo"><table class="tabla gar-tot"><thead><tr><th>Indicador</th><th class="n">${h(fechaCorta(P.ref_ant))}</th><th class="n">${h(fechaCorta(P.ref_act))}</th><th class="n">Variación</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
    <p class="nota">${P.otros_estado.length ? `Otros cambios de estado: ${P.otros_estado.map(o => `ODB ${h(o.odb)}: ${h(o.de)} → ${h(o.a)}`).join(' · ')}. ` : ''}Las garantías se emparejan entre cortes por número ODB y reporte. Corte anterior: <b>${h(P.archivo_ant)}</b> · corte actual: <b>${h(P.archivo_act)}</b>.</p>` }) };
}

const PEST = ['resumen', 'proveedores', 'cierre', 'cambios'];
export function vista(c) {
  const tab = PEST.includes(c.e.tab) ? c.e.tab : 'resumen'; arranque(c, tab);
  const d = def(c, tab), f = estadoTabla(c.v, T).f, F = (...salvo) => filtrar(c.v, d, salvo), n = c.D.items.filter(r => r.mov && r.mov !== 'quieta').length;
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['proveedores', 'Proveedores y equipos'], ['cierre', 'Tiempo de cierre'], ['cambios', 'Cambios del corte', n]])}
  ${barraFiltros(c.v, d)}
  <div class="bento garan">${{ resumen, proveedores, cierre, cambios }[tab](c, d, F, f)}${tarjetaTabla(c.v, d)}</div>`;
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
  const [t, sub, test, campo] = LISTAS[k], rs = D.items.filter(test).sort((a, b) => (b[campo] ?? -1) - (a[campo] ?? -1)), cols = [COLS.gar, COLS.estado, COLS.proveedor, COLS.mod, COLS.ap, COLS.ci, COLS.ult, COLS.dias];
  return { clase: 'ancha', html: ventana({ titulo: t, sub, cuerpo: `
    ${datos([['Garantías', num(rs.length)], ['Abiertas', num(abiertas(rs).length)], ['Cerradas', num(cerradas(rs).length)], ['Proveedores', num(distintos(rs, r => r.proveedor))]])}
    ${rs.length ? `<div class="rollo"><table class="tabla tg"><thead><tr>${cols.map(x => `<th class="${x.n ? 'n' : ''}">${h(x.t)}</th>`).join('')}</tr></thead><tbody>${rs.map(r => `<tr class="clic" ${abre(r.i)}>${cols.map(x => `<td class="${x.n ? 'n' : ''}">${x.html(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="nada-g corta">No hay garantías en esta condición</p>'}` }) };
}
export const ficha = (d, c) => d.tipo === 'totales' ? fichaTotales(c.D) : d.tipo === 'lista' ? listaGarantias(d.id, c.D) : c.D.items[+d.id] ? { html: fichaGarantia(c.D.items[+d.id]) } : '';

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Módulo y grupo de trabajo a la vez: la barra de la gráfica es la pareja.
  mg: (d, c) => c.tabla(T, e => { const puesto = e.f.mod === d.m && e.f.grupo === d.g; return { f: { ...e.f, mod: puesto ? '' : d.m, grupo: puesto ? '' : d.g } }; }),
  csv: (d, c) => {
    const filas = (c.v.res && c.v.res[T]) || c.D.items;
    descargarCSV(`garantias_${c.D.today}`, [['Fila MATRIZ', r => r.fila], ['Estado', r => r.estado], ['ODB', r => r.odb], ['Reporte QA', r => r.reporte], ['Proveedor', r => r.proveedor], ['Módulo', r => r.mod], ['Disciplina', r => r.disc], ['Grupo', r => r.grupo], ['Nivel', r => r.nivel],
      ['Vigencia', r => r.vigencia], ['Tipo material', r => r.tipo], ['TAG', r => r.tag], ['Código material', r => r.cod_material], ['Ubicación', r => r.ubic], ['Sistema', r => r.sistema], ['Apertura', r => r.fecha_apertura], ['Cierre', r => r.fecha_cierre], ['Días', r => r.dias],
      ['Última bitácora', r => r.ult_bitacora], ['Cerrado por', r => r.cerrado_por], ['Descripción', r => r.descripcion]], filas);
    c.aviso(`${plural(filas.length, 'garantía exportada', 'garantías exportadas')}`);
  },
};
