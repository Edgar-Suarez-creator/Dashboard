// Inicio: el panorama para decidir. Cada tema lleva el gráfico que lo muestra mejor y todos se mueven con los mismos filtros.
// Las filas son los frentes (clústeres y estaciones) de Ruta al arranque, que ya cruza taladro, compras, construcción, certificación, garantías y QA.
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, carriles } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, opciones, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, fechaCorta, plural, diasEntre, masDias, abre, suma } from '../comun.js';
import { porHref, tableroDe } from '../secciones.js';
import { texto, constante } from '../datos.js';
import * as Ruta from './ruta.js';

export const estilos = true;
const T = 'inicio';

// --- Portada publicada -------------------------------------------------------------
// Dos tarjetas de la portada traen cifras que no son las de su tablero: Estaciones promedia solo los aliados con resumen oficial
// (6 de 8) y la de Panorama se escribió a mano y nadie la renueva. Aquí se calculan con el tablero; las usa el asistente.
const PROPIAS = {
  estaciones: D => {
    const S = D.aliados.map(a => D.A[a]), pct = k => num(S.reduce((t, s) => t + s[k], 0) / S.length * 100, 1);
    return { con: /^Ejec/i, por: [`Ejec ${pct('ej')} % · Prog ${pct('pg')} %`] };
  },
  panorama: D => ({
    con: /entradas? de taladro|en riesgo|sin ODS/i, corte: D.meta.hoy,
    por: [plural(D.kpi.entradas, 'entrada de taladro', 'entradas de taladro'), `${plural(D.kpi.rojo, 'clúster', 'clústeres')} en riesgo`, `${plural(D.kpi.at_sin, 'asistencia', 'asistencias')} sin ODS`],
  }),
};
const tableroCon = async (clave, P) => { const M = await import(`./${clave}.js`); return M.cargar({ texto, constante, P, tablero: tableroDe(clave) }); };
async function corregir(P, clave) {
  try {
    const t = P.tableros.find(x => (porHref(x.href) || {}).clave === clave);
    if (!t) return;
    const r = PROPIAS[clave](await tableroCon(clave, P)), i = t.indicadores.findIndex(x => r.con.test(x));
    t.indicadores = t.indicadores.filter(x => !r.con.test(x));
    t.indicadores.splice(Math.max(i, 0), 0, ...r.por);
    if (r.corte > t.corte) t.corte = r.corte;
    if (r.corte > t.actualizado) t.actualizado = r.corte;
  } catch (e) { console.warn(`Portada: ${clave} queda como está publicado:`, e.message); }
}
let hecho = null;
export const alDia = P => hecho || (hecho = Promise.all(Object.keys(PROPIAS).map(k => corregir(P, k))).then(() => P));

// --- Los frentes -------------------------------------------------------------------
const SITUA = ['Taladro en sitio', 'Taladro por llegar', 'Obra en curso', 'Obra entregada', 'Taladro ya pasó'];
const COD = [['ECU17049', 'M3'], ['ECU21212', 'M4'], ['ECU24091', 'M5']];
const llave = s => { const m = String(s || '').toUpperCase().match(/\b(CASE|CUMA|PAD)[A-Z]*[\s-]*0*(\d+)/); return m ? `${m[1]}-${m[2]}` : ''; };
// El módulo de un clúster sale del programa de taladros (si aparece dos veces, la visita más cercana a la suya); si no está ahí, de los códigos de sus certificados.
function modulosDe(r, clus) {
  const k = llave(r.loc), p = r.S.prog, cs = clus.filter(x => x.mod && llave(x.nombre) === k), cerca = x => Math.abs(diasEntre(x.ini || '1970-01-01', p.ini || p.fin || '2026-01-01'));
  if (k && cs.length) return [cs.sort((a, b) => cerca(a) - cerca(b))[0].mod];
  const t = JSON.stringify([(r.det || {}).ac1, (r.det || {}).hc1]), n = COD.map(([c, m]) => [m, t.split(c).length - 1]), tot = n.reduce((s, x) => s + x[1], 0);
  return n.filter(x => x[1] && x[1] >= tot * (r.fr === 'Estaciones' ? .2 : .5)).map(x => x[0]);
}
function situacion(r, hoy) {
  const p = r.S.prog, c = r.S.cons;
  return p.tipo === 'taladro' ? (p.fin && p.fin < hoy ? SITUA[4] : p.ini <= hoy ? SITUA[0] : SITUA[1]) : c.done ? SITUA[3] : SITUA[2];
}
// Lo que está vencido o abierto en cada frente: clave, nombre, si ya se pasó de fecha y de dónde sale.
const PEND = [
  ['dev', 'Dossieres devueltos', 1, S => S.dos.dev], ['hc1', 'HC1 con la fecha vencida', 1, S => S.hc1.venc], ['ac1', 'AC1 con la fecha vencida', 1, S => S.ac1.venc],
  ['eq', 'Equipos tarde', 1, S => S.trk.late], ['rut', 'Rutinas de preservación vencidas', 1, S => S.pre.venc],
  ['crit', 'Dossieres en QA crítico', 0, S => S.dos.crit], ['qa', 'Hallazgos de QA abiertos', 0, S => S.qa.ab], ['gar', 'Garantías abiertas', 0, S => S.gar.ab],
];
export async function cargar({ P }) {
  if (!document.getElementById('css-ruta')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'css-ruta'; l.href = 'app/s/ruta.css'; document.head.appendChild(l); }   // la ficha es la de Ruta
  const [R, clus] = await Promise.all([tableroCon('ruta', P), tableroCon('taladro', P).then(D => D.ruta.rigs.flatMap(t => t.cls), () => [])]);
  R.base.forEach(r => {
    const p = r.S.prog;
    r.mods = modulosDe(r, clus); r.sit = situacion(r, R.hoy); r.tal = p.tipo === 'taladro' ? p.taladro : [];
    r.frena = [...new Set(r.al.filter(a => a[0] === 'bad').map(a => a[1]))];
    r.pen = Object.fromEntries(PEND.map(([k, , , de]) => [k, de(r.S) || 0]));
    r.turno = SITUA.indexOf(r.sit) + (p.ini || r.S.cons.pron || p.fin || '9999');   // primero lo que está más cerca
  });
  return { ...R, P, frentes: [...R.base].sort((a, b) => a.turno.localeCompare(b.turno)) };
}
export const cabecera = c => Ruta.cabecera(c);
export const ficha = (d, c) => Ruta.ficha(d, c);
export const acciones = Ruta.acciones;

// --- Filtros y lista ---------------------------------------------------------------
const llegada = r => r.sit === SITUA[0] ? 'En sitio' : r.sit === SITUA[1] ? `En ${plural(r.S.prog.dias, 'día', 'días')}` : r.sit;
const FECHA = r => r.S.prog.tipo === 'taladro' ? r.S.prog.ini : r.S.cons.pron || r.S.prog.fin;
function def(c) {
  const fs = c.D.frentes;
  return {
    id: T, cosa: 'frentes', titulo: 'Prioridades de gestión', icono: 'alerta', filas: fs, por: 8, sinBarra: true, orden: ['llega', 1],
    cols: [
      { k: 'loc', t: 'Clúster', val: r => r.loc, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.loc)}</button>${r.mods.length ? `<small class="bl">${h(r.mods.join(' y '))}</small>` : ''}` },
      { k: 'llega', t: 'Taladro', val: r => r.turno, html: r => `<b>${h(llegada(r))}</b><small class="bl">${FECHA(r) ? h(fechaCorta(FECHA(r))) : ''}</small>` },
      { k: 'frena', t: 'Restricción', clase: 'ancha', val: r => r.nb, html: r => r.nb ? `<ul class="in-al">${r.al.filter(a => a[0] === 'bad').map(a => `<li>${h(a[2])}</li>`).join('')}</ul>` : `<span class="in-ok">${ico('ok')}Nada lo bloquea</span>` },
      { k: 'ready', t: 'Preparación', n: 1, val: r => r.ready, html: r => r.ready == null ? '—' : `${num(r.ready)} %` },
    ],
    filtros: [
      { k: 'mod', t: 'Módulo', ops: opciones(fs, r => r.mods, m => `Módulo ${m.slice(1)}`), test: (r, x) => r.mods.includes(x) },
      { k: 'tal', t: 'Taladro', ops: opciones(fs, r => r.tal), test: (r, x) => r.tal.includes(x) },
      { k: 'loc', t: 'Clúster', ops: opciones(fs, r => r.loc), test: (r, x) => r.loc === x },
      { k: 'sit', t: 'Situación', ops: SITUA.filter(s => fs.some(r => r.sit === s)).map(s => [s, s]), test: (r, x) => r.sit === x },
      { k: 'fre', t: 'Restricción', ops: opciones(fs, r => r.frena), test: (r, x) => r.frena.includes(x) },
      { k: 'pen', t: 'Pendiente', oculto: true, ops: PEND.map(([k, t]) => [k, t]), test: (r, x) => r.pen[x] > 0 },
    ],
    chips: [{ k: 'blo', t: 'Con bloqueo', test: r => r.nb > 0 }],
    fila: r => `class="clic" ${abre(r.i)}`, vacio: 'Ningún frente con este filtro',
  };
}

// --- Gráficos ----------------------------------------------------------------------
const alClic = (f, k, x) => ({ sel: f[k] === x, attr: filtra(T, k, x) });
function programa(D, fs, f) {
  const vivos = fs.filter(r => [SITUA[0], SITUA[1]].includes(r.sit)); if (!vivos.length) return nada('Ningún taladro en estos frentes');
  const rigs = [...new Set(vivos.flatMap(r => r.tal))].sort();
  return carriles(rigs.map(t => ({ etiqueta: t, barras: vivos.filter(r => r.tal.includes(t)).map(r => ({ ini: r.S.prog.ini, fin: r.S.prog.fin, texto: r.loc, corto: r.loc.replace(/^CASE-0?/, ''), tipo: r.nb ? 'acento' : '', ...alClic(f, 'loc', r.loc),
    tip: `${r.loc} · ${fechaCorta(r.S.prog.ini)} a ${fechaCorta(r.S.prog.fin)} · ${r.nb ? `restricción: ${r.frena.join(', ')}` : 'nada lo bloquea'}` })),
  hitos: vivos.filter(r => r.tal.includes(t) && r.S.cons.st !== 'na' && !r.S.cons.done && r.S.cons.pron > r.S.prog.ini).map(r => ({ f: r.S.cons.pron, tip: `${r.loc}: el taladro llega el ${fechaCorta(r.S.prog.ini)} y la construcción se entrega el ${fechaCorta(r.S.cons.pron)}`, attr: abre(r.i, 'cons') })) })),
  { desde: masDias(D.hoy, -45), hasta: vivos.reduce((m, r) => r.S.prog.fin > m ? r.S.prog.fin : m, masDias(D.hoy, 120)), hoy: D.hoy });
}
function preparacion(fs, f) {
  const x = fs.filter(r => [SITUA[0], SITUA[1]].includes(r.sit) && r.ready != null); if (!x.length) return nada('Ningún taladro en estos frentes');
  return barras(x.map(r => ({ etiqueta: r.loc, sub: llegada(r), valor: r.ready, texto: `${num(r.ready)} %`, tipo: r.nb ? 'acento' : '', ...alClic(f, 'loc', r.loc), tip: `${r.loc}: ${num(r.ready)} % listo · ${r.nb ? `restricción: ${r.frena.join(', ')}` : 'nada lo bloquea'}` })), { max: 100, ticks: [0, 25, 50, 75, 100], fmt: n => `${n} %` });
}
function frenos(fs, f) {
  const m = new Map(); fs.forEach(r => r.frena.forEach(k => m.set(k, (m.get(k) || []).concat(r)))); if (!m.size) return nada('Nada bloquea estos frentes');
  return barras([...m].sort((a, b) => b[1].length - a[1].length).map(([k, rs]) => ({ etiqueta: k, valor: rs.length, texto: num(rs.length), tipo: 'acento', ...alClic(f, 'fre', k), tip: `${k}: ${rs.map(r => r.loc).join(', ')}` })));
}
function pendientes(fs, f) {
  const x = PEND.map(([k, t, v]) => ({ k, t, v, n: suma(fs, r => r.pen[k]), rs: fs.filter(r => r.pen[k]) })).filter(i => i.n).sort((a, b) => b.n - a.n); if (!x.length) return nada('Nada vencido ni abierto');
  return barras(x.map(i => ({ etiqueta: i.t, valor: i.n, texto: num(i.n), tipo: i.v ? 'acento' : '', ...alClic(f, 'pen', i.k), tip: `${i.t}: ${i.rs.map(r => `${r.loc} (${num(r.pen[i.k])})`).join(', ')}` })));
}
function equipos(fs, f) {
  const x = fs.filter(r => r.S.trk.pend > 0).sort((a, b) => b.S.trk.pend - a.S.trk.pend), ver = x.slice(0, 8); if (!x.length) return nada('Todos los equipos llegaron');
  return barras(ver.map(r => { const s = r.S.trk, sc = Math.min(s.sc || 0, s.pend); return { etiqueta: r.loc, valor: s.pend, texto: num(s.pend), partes: [{ valor: sc, tipo: 'acento' }, { valor: s.pend - sc }], ...alClic(f, 'loc', r.loc), tip: `${r.loc}: ${num(sc)} sin compra · ${num(s.pend - sc)} comprados sin llegar · ${num(s.ok)} de ${num(s.n)} recibidos` }; }))
    + (x.length > 8 ? `<p class="nota">Y ${num(suma(x.slice(8), r => r.S.trk.pend))} más en otros ${num(x.length - 8)} frentes.</p>` : '');
}
function construccion(fs, f) {
  const x = fs.filter(r => r.S.cons.st !== 'na' && !r.S.cons.done).sort((a, b) => (a.S.cons.ejec - a.S.cons.prog) - (b.S.cons.ejec - b.S.cons.prog)); if (!x.length) return nada('Sin construcción pendiente');
  return barras(x.map(r => { const s = r.S.cons, atras = s.ejec < s.prog - 2; return { etiqueta: r.loc, valor: s.ejec, antes: s.prog, texto: `${num(s.ejec)} %`, tipo: atras ? 'acento' : '', ...alClic(f, 'loc', r.loc), tip: `${r.loc}: ejecutado ${num(s.ejec)} % · programado ${num(s.prog)} % · entrega ${fechaCorta(s.pron)} · ${(s.al || []).join(', ')}` }; }), { max: 100, ticks: [0, 25, 50, 75, 100], fmt: n => `${n} %` });
}
function certificacion(fs) {
  const x = [['ac1', 'AC1 cerrados'], ['hc1', 'HC1 entregados'], ['dos', 'Dossieres entregados']].map(([k, t]) => ({ t, ok: suma(fs, r => r.S[k].ok), n: suma(fs, r => r.S[k].n) })).filter(i => i.n); if (!x.length) return nada('Sin certificados en estos frentes');
  return `<div class="in-ce">${x.map(i => `<div data-tip="${h(`${i.t}: ${num(i.ok)} de ${num(i.n)}`)}"><p><span>${h(i.t)}</span><b>${num(100 * i.ok / i.n)} %</b></p><span class="in-m"><i style="width:${100 * i.ok / i.n}%"></i></span><small>${num(i.n - i.ok)} por cerrar de ${num(i.n)}</small></div>`).join('')}</div>`;
}

export function vista(c) {
  const D = c.D, d = def(c), f = estadoTabla(c.v, T).f, fs = filtrar(c.v, d), sin = k => filtrar(c.v, d, [k]);
  const vienen = fs.filter(r => r.sit === SITUA[1]), prox = vienen[0], llegan = sin('blo').filter(r => r.sit === SITUA[1]), blo = llegan.filter(r => r.nb), eq = suma(fs, r => r.S.trk.pend), sc = suma(fs, r => Math.min(r.S.trk.sc || 0, r.S.trk.pend || 0)), venc = suma(fs, r => suma(PEND.filter(p => p[2]), p => r.pen[p[0]]));
  const bloq = `${mu('acento', 'Con bloqueo')}${mu('', 'Sin bloqueo')}`, ley = (...x) => `<span class="in-ley">${x.join('')}</span>`;
  return `${barraFiltros(c.v, d)}
  <div class="bento inicio">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Próximo taladro', icono: 'calendario', valor: prox ? plural(prox.S.prog.dias, 'día', 'días') : '—', pie: prox ? `<span>${h(prox.loc)} · ${h(fechaCorta(prox.S.prog.ini))}</span>` : '<span>Ninguno por llegar</span>', attr: prox ? abre(prox.i) : '' })}
      ${cifra({ titulo: 'Llegadas con bloqueo', icono: 'alerta', valor: num(blo.length), sufijo: `de ${num(llegan.length)}`, pie: '<span>Clústeres que esperan taladro</span>', sel: !!f.blo, attr: `data-a="tch" data-t="${T}" data-k="blo"` })}
      ${cifra({ titulo: 'Equipos sin llegar', icono: 'caja', valor: num(eq), pie: `<span>${num(sc)} todavía sin compra</span>` })}
      ${cifra({ titulo: 'Vencidos y devueltos', icono: 'reloj', valor: num(venc), pie: '<span>Certificados, dossieres y equipos</span>' })}
    </div>
    ${tarjeta({ titulo: 'Llegada de taladros por clúster', icono: 'calendario', extra: ley(bloq, '<span class="mu"><i class="in-ro"></i>Construcción entrega después</span>'), cuerpo: programa(D, sin('loc'), f) })}
    ${tarjeta({ ancho: 'c7', titulo: 'Preparación por clúster', icono: 'grafico', extra: ley(bloq), cuerpo: preparacion(sin('loc'), f) })}
    <div class="c5 in-col">${tarjeta({ ancho: '', titulo: 'Restricciones para el arranque', icono: 'alerta', extra: '<small class="in-u">Frentes bloqueados</small>', cuerpo: frenos(sin('fre'), f) })}
    ${tarjeta({ ancho: '', titulo: 'Avance de certificación', icono: 'visto', cuerpo: certificacion(fs) })}</div>
    ${tarjeta({ ancho: 'c6', titulo: 'Equipos pendientes por clúster', icono: 'caja', extra: ley(mu('acento', 'Sin compra'), mu('', 'Comprado')), cuerpo: equipos(sin('loc'), f) })}
    ${tarjeta({ ancho: 'c6', titulo: 'Vencidos y pendientes', icono: 'reloj', extra: ley(mu('acento', 'Vencido o devuelto'), mu('', 'Abierto')), cuerpo: pendientes(sin('pen'), f) })}
    ${tarjeta({ titulo: 'Avance de construcción', icono: 'llave', extra: ley(mu('acento', 'Atrasado'), mu('', 'Al día'), mu('gris', 'Programado')), cuerpo: construccion(sin('loc'), f) })}
    ${tarjetaTabla(c.v, d)}
  </div>`;
}
