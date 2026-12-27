// Schedule de personal ATIP: turnos, habitaciones, vuelos, avisos y movimientos.
// Lee EMBED de la página publicada y, ya en el navegador, los movimientos de la base en línea.
// Inventario de funciones que cumple: inventario/16_schedule.md
//   schedule_modelo.js  reglas de cálculo (portadas del original, con sus mismos nombres)
//   schedule_base.js    conexión, sesión (la de ../sesion.js), ÚNICO punto de escritura (`enviar`), preferencias y avisos
//   schedule_excel.js   los dos Excel
// Direcciones de prueba: ?sinbase=1 no hace ninguna petición a la base · ?sim=1 simula las escrituras en memoria (usuario «Simulación»,
//   o el ficticio que se elija en «Ingresar»).
import { h, ico, num, mu, bloq } from '../util.js';
import { baseDe, usarBase, usuario } from '../sesion.js';
import { tabla as tablaHtml, opciones } from '../tabla.js';
import { cifra, nada, pestanas, selector, datos, ficha as ventana, descargarCSV, fechaCorta, plural, pon, alterna, abre, boton } from '../comun.js';
import { CODES, GROUPS, ESTADOS, GNAME, VAC, CAP, VHOJAS, VAREAS, MES, DIA, fmt, norm, addDays, parseIso, hoyIso, grp, kL, normHab, ccMatch, vHoja, vDir, vTierra, vId, vRt, crearModelo } from './schedule_modelo.js';
import { R, lee, pone, quita, leeJ, sesion, editor, esAdmin, puedeEditar, sinPermiso, logout, login, enviar, borrarMovimientos, cargarCC, VS, vSave, vDoc, vMail, AV, times, soundOn, proximoAviso, chime, fire, avisosHoy, arrancar, repintar } from './schedule_base.js';
import { exportXlsx, vExport, leerSolicitud, habActual } from './schedule_excel.js';

export const estilos = true;
const TABS = ['hoy', 'prox', 'cal', 'hab', 'vue', 'avi'], RANGOS = ['6', '13', 'todo'];
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], DL = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'];
const CW = 30;   // ancho de una casilla de día
// El grupo decide cómo se ve un código: negro en campo, naranja ingresa, rayado sale, gris remoto, claro descanso, borde naranja novedad.
const GK = { campo: 'sg-c', ingresa: 'sg-i', sale: 'sg-s', remoto: 'sg-r', descanso: 'sg-d', novedad: 'sg-n' };
const MU = { campo: 'on', ingresa: 'acento', sale: 'pend', remoto: 'gris', descanso: 'resto', novedad: 'borde' };

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), EMBED = constante(html, 'EMBED');
  // La dirección y la clave publicable de la base se leen de la página publicada y quedan solo en memoria.
  R.base = baseDe(html); usarBase(R.base);
  R.m = crearModelo(EMBED);
  return { m: R.m };
}

// --- Texto ------------------------------------------------------------------------
const PART = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el']);
// Los nombres vienen en mayúsculas: se muestran como nombre propio. El dato no cambia.
const nombreP = s => String(s || '').toLowerCase().split(' ').map((w, i) => i && PART.has(w) ? w : w.replace(/(^|[-'’.])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join(' ');
const tit = s => String(s || '').split(' ').map(w => w.length <= 3 || /[\d&/]/.test(w) ? w : w[0] + w.slice(1).toLowerCase()).join(' ');   // «EXTERIORES» → «Exteriores»; las siglas quedan
const fdia = f => `${DIA[parseIso(f).getDay()]} ${+f.slice(8, 10)} ${MES[+f.slice(5, 7) - 1]}`;      // sáb 26 dic
const fdiaL = f => `${DIA[parseIso(f).getDay()]} ${fechaCorta(f)}`;                                    // sáb 26 dic 2026
const hora = ts => { const d = new Date(ts); return isNaN(d) ? String(ts || '') : `${d.getDate()} ${MES[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const habTxt = k => k ? nombreP(String(k).replace('|', ' · ')) : 'Sin hotel';
const kk = c => c ? `<b class="k ${GK[grp(c)]}" data-tip="${h(CODES[c] ? CODES[c].l : 'Código que no está en la lista')}">${h(c)}</b>` : '';
const pp = (nombre, txt) => `<button class="enl-f" ${abre(nombre, 'persona')}>${h(txt ?? nombreP(nombre))}</button>`;
const splitKey = k => { const i = k.lastIndexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };
const cuenta = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

// --- Estado -------------------------------------------------------------------------
const M = c => c.D.m;
const selDe = c => /^\d{4}-\d\d-\d\d$/.test(c.e.fecha || '') ? c.e.fecha : hoyIso();   // la fecha seleccionada; sin elegir, hoy
const editando = c => R.editando && (R.sim || R.online) && puedeEditar();
const selC = c => c.e.sel instanceof Set ? c.e.sel : (c.e.sel = new Set());              // casillas seleccionadas: «nombre|fecha»
const pers = c => Array.isArray(c.e.pers) ? c.e.pers : (c.e.pers ? String(c.e.pers).split('|') : []);   // personas fijadas
const seenTs = () => lee('seen') || '';
const sinVer = m => m.ED.log.filter(l => l.ts > seenTs()).length;
const ok = (c, titulo, txt) => { if (!R.sim) c.aviso(`${titulo} · ${String(txt).slice(0, 120)}`); };   // en simulación ya avisó `enviar`
const err = (form, msg) => { const p = form.querySelector('.err'); if (p) p.textContent = msg; };

// --- Filtros de la barra común (510-516) ------------------------------------------------
const MF = [['area', 'Área', (m, p) => p.area || VAC, tit], ['esp', 'Especialidad', (m, p) => p.esp || VAC], ['cargo', 'Cargo', (m, p) => p.cargo || VAC, tit], ['turno', 'Turno', (m, p) => p.turno || VAC],
  ['hotel', 'Hotel', (m, p, sel) => m.hotelOf(p, sel), nombreP], ['estado', 'Estado del día', (m, p, sel) => ESTADOS[grp(m.code(p, sel))] || 'Novedad']];
function passes(c, p, skip) {
  const m = M(c), e = c.e;
  if (skip !== 'txt') { const t = norm(e.q); if (t && !norm(p.nombre).includes(t) && !ccMatch(p, t)) return false; }
  if (skip !== 'per') { const ps = pers(c); if (ps.length && !ps.includes(p.nombre)) return false; }
  const sel = selDe(c);
  return MF.every(([k, , fn]) => k === skip || !e['f_' + k] || fn(m, p, sel) === e['f_' + k]);
}
const filt = c => M(c).DATA.personas.filter(p => passes(c, p));
function selFiltro(c, [k, l, fn, rot]) {
  const m = M(c), sel = selDe(c), cur = c.e['f_' + k] || '', cnt = new Map();
  m.DATA.personas.filter(p => passes(c, p, k)).forEach(p => { const v = fn(m, p, sel); cnt.set(v, (cnt.get(v) || 0) + 1); });
  if (cur && !cnt.has(cur)) cnt.set(cur, 0);
  const vals = [...cnt.keys()].sort((a, b) => a.localeCompare(b, 'es'));
  return `<select class="loc${cur ? ' on' : ''}" data-k="f_${k}" id="sch-f-${k}" aria-label="${l}"><option value="">${l}</option>${vals.map(v => `<option value="${h(v)}"${v === cur ? ' selected' : ''}>${h(rot && v !== VAC ? rot(v) : v)} · ${cnt.get(v)}</option>`).join('')}</select>`;
}
function navFecha(c) {
  const sel = selDe(c);
  return `<span class="sch-nav"><button class="icb mini" data-a="fdia" data-n="-1" aria-label="Día anterior" data-tip="Día anterior">${ico('atras')}</button>
    <input type="date" class="loc" data-k="fecha" id="sch-fecha" value="${sel}" aria-label="Fecha seleccionada">
    <button class="icb mini" data-a="fdia" data-n="1" aria-label="Día siguiente" data-tip="Día siguiente">${ico('flecha')}</button>
    <button class="chip" data-a="fhoy" aria-pressed="${sel === hoyIso()}">Hoy</button><b class="sch-dia">${h(fdiaL(sel))}</b></span>`;
}
function barra(c) {
  const m = M(c), ps = pers(c), act = MF.some(([k]) => c.e['f_' + k]) || ps.length || String(c.e.q || '').trim(), n = filt(c).length;
  const otros = m.DATA.personas.filter(p => passes(c, p, 'per') && !ps.includes(p.nombre)).sort((a, b) => a.nombre.localeCompare(b.nombre));
  return `<section class="card barra-f sch-bar" aria-label="Filtros"><div class="filtros">${navFecha(c)}
    <label class="buscar">${ico('buscar')}<input class="loc" data-k="q" id="sch-q" value="${h(c.e.q || '')}" placeholder="Persona o cédula" aria-label="Buscar persona o cédula" autocomplete="off" maxlength="60"></label>
    <select data-sch="per" id="sch-f-per" class="${ps.length ? 'on' : ''}" aria-label="Personas" data-tip="Fija una o varias personas"><option value="">Personas${ps.length ? ` · ${ps.length}` : ''}</option>${otros.map(p => `<option value="${h(p.nombre)}">${h(nombreP(p.nombre))}</option>`).join('')}</select>
    ${MF.map(f => selFiltro(c, f)).join('')}
    ${act ? `<button class="chip quitar" data-a="limpia">${ico('x')}Quitar filtros</button>` : ''}
    <span class="cuenta-t">${act ? `${num(n)} de ${cuenta(m.DATA.personas.length, 'persona', 'personas')}` : cuenta(n, 'persona', 'personas')}</span></div>
    ${ps.length ? `<div class="fichas sch-pers">${ps.map(x => `<button class="chip puesto" data-a="quitaPer" data-n="${h(x)}" aria-label="Quitar ${h(nombreP(x))}">${h(nombreP(x))}${ico('x')}</button>`).join('')}</div>` : ''}</section>`;
}

// --- Cabecera: estado de la conexión, edición, sonido y exportaciones --------------------------
export const cabecera = c => {
  const m = M(c), D = m.DATA, s = sesion(), ed = editando(c), no = sinPermiso(), g = String(D.generado || '').match(/^(\d\d)-(\d\d)-(\d{4})(.*)$/);
  const est = R.estado === 'sim' ? `<span class="ins e-INDETERMINADA" data-tip="Las escrituras no llegan a la base: se aplican solo en esta pestaña">${ico('info')}Simulación</span>`
    : R.estado === 'sinbase' ? `<span class="ins" data-tip="Solo lo incluido en la página: sin movimientos de la base en línea">${ico('info')}Sin base</span>`
    : R.estado === 'conectando' ? `<span class="ins">${ico('reloj')}Conectando</span>`
    : R.estado === 'sin' ? `<span class="ins e-INDETERMINADA" data-tip="${h(`Sin conexión con la base en línea · ${R.error}`)}">${ico('alerta')}Sin conexión</span>` : '';
  return `${est}<span class="eti" data-tip="${h(`${D.fuente} · hoja ${D.hoja}`)}">${ico('reloj')}${cuenta(D.personas.length, 'persona', 'personas')} · generado ${h(g ? `${fechaCorta(`${g[3]}-${g[2]}-${g[1]}`)}${g[4]}` : D.generado)}</span>
    ${no ? bloq('Edición', 'no incluida en su rol', no) : `<button class="btn${ed ? ' pri' : ''}" data-a="edita" aria-pressed="${ed}" data-tip="${ed ? 'En Calendario, clic en una casilla la cambia y arrastrar selecciona varias (Ctrl+clic agrega o quita, Mayús+clic extiende); en Habitaciones, la flecha traslada a una persona. Cada cambio queda en Movimientos.' : usuario() ? 'Cambiar turnos, habitaciones y personas' : R.sim ? 'Las escrituras se simulan en esta pestaña' : 'Pide la clave personal'}">${ico('llave')}${ed ? `Edición · ${h(s.nombre.split(' ')[0])}${s.admin ? ' · administrador' : ''}` : 'Modo edición'}</button>`}
    ${usuario() ? `<button class="icb" data-a="salir" aria-label="Cambiar usuario" data-tip="${h(`Cerrar la sesión de ${s.nombre} en este computador`)}">${ico('salir')}</button>` : ''}
    <button class="btn" data-a="sonido" aria-pressed="${soundOn()}" data-tip="Avisos con sonido">${ico(soundOn() ? 'ok' : 'no')}Sonido</button>
    <button class="btn" data-a="xls" data-tip="Calendario y hoteles, con todos los cambios y todas las personas">${ico('bajar')}Excel</button><button class="btn" data-a="csv" data-tip="Calendario, con todos los cambios y todas las personas">${ico('bajar')}CSV</button>`;
};

// --- Cifras de arriba (555-560) -----------------------------------------------------------
function cifras(c, ps) {
  const m = M(c), sel = selDe(c), g = m.byGroup(sel, ps), man = addDays(sel, 1), gm = m.byGroup(man, ps), fuera = m.idx[sel] === undefined, nw = sinVer(m), tot = m.ED.log.length;
  const k = (titulo, icono, n, pie, id) => cifra({ titulo, icono, valor: num(n), sufijo: n === 1 ? 'persona' : 'personas', pie: `<span>${h(pie)}</span>`, attr: abre(id, 'grupo') });
  return `<section class="hero c4 fin" ${abre('encampo', 'grupo')} ${boton}><header><span class="hero-ic">${ico('equipo')}</span><div><span class="eti">En campo</span><b>${h(fdiaL(sel))}</b></div></header>
      <p class="xl">${fuera ? '—' : num(g.campo.length + g.ingresa.length)}<small class="suf">de ${cuenta(ps.length, 'persona', 'personas')}</small></p>
      <div class="trio"><div><span class="eti">Ya en turno</span><b class="dato">${num(g.campo.length)}</b></div><div><span class="eti">Ingresan</span><b class="dato">${num(g.ingresa.length)}</b></div><div><span class="eti">Salen</span><b class="dato">${num(g.sale.length)}</b></div></div></section>
    <div class="c8 mosaico cuatro sch-kp">
      ${k('Ingresan', 'flecha', g.ingresa.length, 'Entrada a turno', 'ingresa')}${k('Salen', 'atras', g.sale.length, 'DS · RS · cambio', 'sale')}
      ${k('Ingresan mañana', 'flecha', gm.ingresa.length, fdia(man), 'ingresa:1')}${k('Salen mañana', 'atras', gm.sale.length, fdia(man), 'sale:1')}
      ${k('Remoto', 'usuario', g.remoto.length, 'Trabajo en casa', 'remoto')}${k('Descanso', 'luna', g.descanso.length, 'Fuera de turno', 'descanso')}
      ${k('Novedades', 'alerta', g.novedad.length, 'Vacaciones, licencias…', 'novedad')}
      ${cifra({ titulo: 'Próximo aviso', icono: 'reloj', valor: h({ apagado: 'Apagado', 'mañana': 'Mañana' }[proximoAviso()] || proximoAviso()), attr: pon('tab', 'avi'),
        pie: `<span>${nw ? `<b>${num(nw)}</b> ${nw === 1 ? 'movimiento sin ver' : 'movimientos sin ver'}` : tot ? cuenta(tot, 'movimiento', 'movimientos') : 'Sin movimientos'}</span>` })}
    </div>`;
}

// --- Hoy: seis paneles (561-564) -------------------------------------------------------------
const ANCHO = { ingresa: 'c4', campo: 'c8', sale: 'c4', remoto: 'c4', novedad: 'c4', descanso: 'c12' };
function vHoy(c, ps) {
  const m = M(c), sel = selDe(c), g = m.byGroup(sel, ps);
  const panel = ([k, t]) => {
    const arr = m.sortP(g[k]);
    return `<section class="card ${ANCHO[k]}"><header class="cab-c"><h2><button class="enl-f" ${abre(k, 'grupo')}>${mu(MU[k], t)}</button></h2><span class="eti">${cuenta(arr.length, 'persona', 'personas')}</span></header>
      ${arr.length ? `<div class="sch-lista">${arr.map(p => { const cd = m.code(p, sel); return `<div class="sch-p">${pp(p.nombre)}${k === 'novedad' || k === 'sale' ? `<small> · ${h(CODES[cd] ? CODES[cd].l : cd)}</small>` : ''}<small class="bl">${h([p.esp, tit(p.area), nombreP(m.habOf(p.nombre, sel) || p.hab)].filter(Boolean).join(' · '))}</small></div>`; }).join('')}</div>` : '<p class="nada-g corta">Nadie</p>'}</section>`;
  };
  return `${m.idx[sel] === undefined ? `<section class="card c12"><p class="nada-g corta">${ico('alerta')} La fecha no está en el schedule</p></section>` : ''}${['ingresa', 'campo', 'sale', 'remoto', 'novedad', 'descanso'].map(k => panel(GROUPS.find(x => x[0] === k))).join('')}`;
}

// --- Próximos días: 21 días desde la fecha seleccionada (566-570) ------------------------------
function vProx(c, ps) {
  const m = M(c), sel = selDe(c), hoy = hoyIso(), filas = [];
  const lista = a => a.length ? m.sortP(a).map(p => `<span class="sch-n">${pp(p.nombre)}${p.esp ? `<small> ${h(p.esp)}</small>` : ''}</span>`).join('') : '<span class="sch-0">—</span>';
  for (let i = 0; i < 21; i++) {
    const f = addDays(sel, i); if (m.idx[f] === undefined) continue; const x = m.byGroup(f, ps);
    filas.push(`<tr class="${f === hoy ? 'hoy' : ''}"><th>${h(fdia(f))}${f === hoy ? ' <span class="ins">Hoy</span>' : ''}</th><td class="n"><b>${num(x.campo.length + x.ingresa.length)}</b></td><td>${lista(x.ingresa)}</td><td>${lista(x.sale)}</td><td>${lista(x.novedad)}</td></tr>`);
  }
  return `<section class="card c12"><header class="cab-c"><h2>${ico('calendario')}Próximos 21 días</h2><span class="eti">desde ${h(fdiaL(sel))}</span></header>
    ${filas.length ? `<div class="rollo"><table class="tabla sch-prox"><thead><tr><th>Día</th><th class="n">En campo</th><th>Ingresan</th><th>Salen</th><th>Novedades</th></tr></thead><tbody>${filas.join('')}</tbody></table></div>` : nada('Esas fechas no están en el schedule')}</section>`;
}

// --- Rejilla persona × día (573-585) -----------------------------------------------------------
// No se pintan todos los días: una ventana alrededor de la fecha seleccionada. Con «Todo», el cuerpo se va
// pintando por tramos al desplazar (lo hace `despues`), y lo que no está a la vista es una sola celda ancha.
function ventanaDias(c, F, sel, modo, id) {
  const n = F.length;
  if (modo === 'todo') { const i = Math.max(0, F.indexOf(sel)), a = Math.max(0, i - 20), b = Math.min(n, a + 110); return { dias: F, a, b }; }
  const len = Math.min(n, modo === '13' ? 91 : 42), mem = c.e.win && c.e.win[id];
  let ini = mem && mem.sel === sel && mem.modo === modo ? mem.ini : addDays(sel, -7);
  if (ini > F[n - len]) ini = F[n - len]; if (ini < F[0]) ini = F[0];
  const i0 = Math.max(0, F.indexOf(ini)), dias = F.slice(i0, i0 + len);
  return { dias, a: 0, b: dias.length };
}
function cuerpoRejilla(spec, a, b) {
  const n = spec.dias.length, si = spec.selIdx, antes = a > 0 ? `<td class="sp" colspan="${a}"></td>` : '', desp = b < n ? `<td class="sp" colspan="${n - b}"></td>` : '';
  return spec.filas.map((f, r) => {
    let s = '';
    for (let i = a; i < b; i++) { const [cls, txt] = f.celda(i), k = i === si ? (cls ? cls + ' h' : 'h') : cls; s += k ? `<td class="${k}">${txt}</td>` : `<td>${txt}</td>`; }
    return `<tr data-r="${r}"${f.cls ? ` class="${f.cls}"` : ''}>${f.izq}${antes}${s}${desp}</tr>`;
  }).join('');
}
function rejilla(spec) {
  const { id, dias, a, b, sel, fijas } = spec, hoy = hoyIso(), meses = [];
  dias.forEach(f => { const k = f.slice(0, 7), u = meses[meses.length - 1]; if (u && u.k === k) u.n++; else meses.push({ k, n: 1 }); });
  let x = 0; const cabF = fijas.map(f => { const l = x; x += f.w; return `<th class="fi" rowspan="3" style="left:${l}px">${h(f.t)}</th>`; }).join('');
  const cl = f => { const w = parseIso(f).getDay(); return `${f === sel ? 'h ' : ''}${w === 0 || w === 6 ? 'wk ' : ''}${f === hoy ? 'hoy' : ''}`.trim(); };
  return `<div class="sch-g" data-g="${id}" data-ia="${a}" data-ib="${b}"><table style="width:${x + dias.length * CW}px"><colgroup>${fijas.map(f => `<col style="width:${f.w}px">`).join('')}<col span="${dias.length}" style="width:${CW}px"></colgroup>
    <thead><tr>${cabF}${meses.map(u => `<th class="me" colspan="${u.n}"><span style="left:${x + 8}px">${u.n > 2 ? `${MESL[+u.k.slice(5, 7) - 1]} ${u.k.slice(0, 4)}` : MES[+u.k.slice(5, 7) - 1]}</span></th>`).join('')}</tr>
    <tr>${dias.map(f => `<th class="${cl(f)}">${+f.slice(8, 10)}</th>`).join('')}</tr><tr>${dias.map(f => `<th class="${cl(f)}">${DL[parseIso(f).getDay()]}</th>`).join('')}</tr></thead>
    <tbody>${cuerpoRejilla(spec, a, b)}</tbody></table></div>`;
}
const modoDe = (c, k) => RANGOS.includes(c.e[k]) ? c.e[k] : '6';
// Controles de la ventana de fechas: rango y, si no es todo, tramo anterior y siguiente.
const controles = (c, k, id, spec) => `${selector(k, spec.modo, [['6', '6 semanas'], ['13', '3 meses'], ['todo', 'Todo']])}${spec.modo === 'todo' ? '' : `<span class="sel-c"><button class="icb mini" data-a="calmov" data-g="${id}" data-n="-1" aria-label="Fechas anteriores" data-tip="Fechas anteriores">${ico('atras')}</button><span class="eti">${h(fdia(spec.dias[0]))} a ${h(fdia(spec.dias[spec.dias.length - 1]))}</span><button class="icb mini" data-a="calmov" data-g="${id}" data-n="1" aria-label="Fechas siguientes" data-tip="Fechas siguientes">${ico('flecha')}</button></span>`}`;

function especCal(c) {
  const m = M(c), sel = selDe(c), ps = m.sortP(filt(c)), modo = modoDe(c, 'rango'), { dias, a, b } = ventanaDias(c, m.DATA.fechas, sel, modo, 'cal'), SEL = selC(c);
  const DP = c.e.datos ? [...(m.HASCC() ? [['Cédula', 'cc', 96]] : []), ['Ruta', 'ruta', 128], ['Espec.', 'esp', 70], ['Cargo', 'cargo', 92], ['Turno', 'turno', 62], ['Área', 'area', 104]] : [];
  let x = 236; const lefts = DP.map(([, , w]) => { const l = x; x += w; return l; });
  const filas = ps.map(p => {
    const ret = m.retirado(p);
    return { p, cls: ret ? 'ret' : '',
      izq: `<td class="fi nm" style="left:0"><span class="nmw">${pp(p.nombre)}${ret ? '<small class="t" data-tip="Sin turnos programados desde hoy">ya salió</small>' : ''}${DP.length || !p.esp ? '' : `<small>${h(p.esp)}</small>`}</span></td>${DP.map(([, k], i) => `<td class="fi dp" style="left:${lefts[i]}px" data-tip="${h(p[k] || '')}">${h(k === 'area' || k === 'cargo' ? tit(p[k]) : p[k] || '')}</td>`).join('')}`,
      celda: i => { const f = dias[i], k = m.code(p, f); return [(GK[grp(k)] || '') + (m.isOv(p.nombre, f) ? ' ov' : '') + (SEL.has(p.nombre + '|' + f) ? ' sel' : ''), h(k)]; },
      tip: i => { const f = dias[i], k = m.code(p, f); return `${nombreP(p.nombre)} · ${fdia(f)} · ${CODES[k] ? CODES[k].l : k || 'Sin código'}${m.isOv(p.nombre, f) ? ' · cambiado en la plataforma' : ''}`; } };
  });
  return { id: 'cal', dias, a, b, sel, selIdx: dias.indexOf(sel), modo, virtual: modo === 'todo', fijas: [{ t: 'Funcionario', w: 236 }, ...DP.map(([t, , w]) => ({ t, w }))], fijo: x, filas };
}
const leyenda = `${mu('on', 'En campo')}${mu('acento', 'Ingresa')}${mu('pend', 'Sale')}${mu('gris', 'Remoto')}${mu('resto', 'Descanso')}${mu('borde', 'Novedad')}`;
function vCal(c) {
  const spec = especCal(c), ed = editando(c);
  return `<section class="card c12 sch-cal"><header class="cab-c"><h2>${ico('calendario')}Calendario</h2>${controles(c, 'rango', 'cal', spec)}
      <span class="sel-c"><button class="chip" aria-pressed="${!!c.e.datos}" ${alterna('datos')} data-tip="Ruta, especialidad, cargo, turno y área">Datos</button></span>
      ${ed ? `<button class="btn mini" data-a="pnueva">${ico('mas')}Agregar persona</button>` : ''}</header>
    ${spec.filas.length ? rejilla(spec) : nada('Ninguna persona con este filtro')}
    <div class="sch-ley"><p class="fichas">${leyenda}<span class="mu"><i class="ovm"></i>Cambiado en la plataforma</span></p>
      <p class="fichas">${Object.entries(CODES).map(([k, o]) => `<span class="sch-c">${kk(k)}${h(o.l)}</span>`).join('')}</p></div></section>`;
}

// Barra de selección del calendario (947-959): sumas de las casillas elegidas y, en edición, el cambio masivo.
function selHtml(c) {
  const m = M(c), SEL = selC(c), n = SEL.size; if (!n) return '';
  const cero = () => ({ campo: 0, remoto: 0, descanso: 0, sale: 0, novedad: 0, vacio: 0, t: 0 }), B = cero(), porC = new Map(), porP = new Map(), fechas = [];
  [...SEL].forEach(k => {
    const [nm, f] = splitKey(k), p = m.DATA.personas.find(x => x.nombre === nm); if (!p) return; const cd = m.code(p, f); fechas.push(f);
    const g = grp(cd), b = !cd ? 'vacio' : (g === 'campo' || g === 'ingresa') ? 'campo' : g; B[b]++; if (cd) porC.set(cd, (porC.get(cd) || 0) + 1);
    const P = porP.get(nm) || porP.set(nm, cero()).get(nm); P[b]++; P.t++;
  });
  fechas.sort(); const np = porP.size, dias = new Set(fechas).size;
  return `<header><b>${cuenta(n, 'día seleccionado', 'días seleccionados')}</b><span class="eti">${np > 1 ? `${num(np)} personas · ` : ''}${fechas.length ? (dias === 1 ? h(fdia(fechas[0])) : `del ${h(fdia(fechas[0]))} al ${h(fdia(fechas[fechas.length - 1]))} · ${num(dias)} fechas`) : ''}</span>
      <button class="chip quitar" data-a="selx">${ico('x')}Quitar selección</button></header>
    <p class="fichas">${mu('on', `En campo (T+E+RUB) ${B.campo}`)}${mu('gris', `Remoto ${B.remoto}`)}${mu('resto', `Descanso ${B.descanso}`)}${mu('pend', `Salida (DS/RS/S) ${B.sale}`)}${B.novedad ? mu('borde', `Novedades ${B.novedad}`) : ''}${B.vacio ? `<span class="mu">Sin código ${B.vacio}</span>` : ''}
      ${[...porC].sort((x, y) => y[1] - x[1]).map(([cd, v]) => `<span class="sch-c">${kk(cd)}× ${v}</span>`).join('')}</p>
    ${np > 1 ? `<div class="rollo sch-selp"><table class="tabla"><thead><tr><th>Persona</th><th class="n">Campo</th><th class="n">Remoto</th><th class="n">Descanso</th><th class="n">Salida</th><th class="n">Novedad</th>${B.vacio ? '<th class="n">Sin código</th>' : ''}<th class="n">Total</th></tr></thead><tbody>${[...porP].sort((x, y) => x[0].localeCompare(y[0])).map(([nm, P]) => `<tr><td>${h(nombreP(nm))}</td><td class="n">${P.campo}</td><td class="n">${P.remoto}</td><td class="n">${P.descanso}</td><td class="n">${P.sale}</td><td class="n">${P.novedad}</td>${B.vacio ? `<td class="n">${P.vacio}</td>` : ''}<td class="n"><b>${P.t}</b></td></tr>`).join('')}</tbody></table></div>` : ''}
    ${editando(c) ? `<p class="fichas sch-mas"><span class="eti">Cambiar a</span>${Object.entries(CODES).map(([k, o]) => `<button class="k ${GK[o.g]}" data-a="masivo" data-v="${k}" data-tip="${h(o.l)}">${k}</button>`).join('')}<button class="btn mini" data-a="masivo" data-v="__orig">Restaurar original</button><button class="btn mini" data-a="masivo" data-v="">Dejar vacío</button></p>` : ''}`;
}

// --- Habitaciones (625-651) ---------------------------------------------------------------------
const hotelDe = c => { const hs = M(c).hotelesAll(); return hs.includes(c.e.hotel) ? c.e.hotel : ''; };
function especHab(c) {
  const m = M(c), sel = selDe(c), modo = modoDe(c, 'hrango'), { dias, a, b } = ventanaDias(c, m.DATA.hab.fechas, sel, modo, 'hab'), cur = hotelDe(c);
  const RA = new Map(), en = f => RA.get(f) || RA.set(f, new Map(m.roomsAt(f).map(r => [r.key, r]))).get(f), filas = [];
  m.roomsAt(sel).filter(r => !cur || r.hotel === cur).forEach(r => {
    const est = i => m.roomState(en(dias[i]).get(r.key), dias[i]);
    filas.push({ cls: 'hr', izq: `<td class="fi nm" style="left:0"><span class="nmw"><button class="enl-f" ${abre(r.key, 'hab')}>${h(nombreP(r.hotel))} · ${h(nombreP(r.hab))}</button></span></td>`,
      celda: i => { const s = est(i); return s.cruce ? ['sg-i', '!'] : s.libre ? ['', ''] : ['oc', s.ins.length]; },
      tip: i => { const s = est(i); return `${fdia(dias[i])} · ${s.cruce ? 'cruce · ' : ''}${s.ins.map(o => nombreP(o.nombre)).join(', ') || 'libre'}`; } });
    r.occ.forEach(o => {
      const t = o.terna ? `<small class="t">T${h(o.terna)}</small>` : '';
      if (!o.nombre) { filas.push({ cls: 'ho', izq: `<td class="fi nm sub" style="left:0"><span class="nmw">${t}<em>Cupo disponible</em></span></td>`, celda: () => ['', ''], tip: () => '' }); return; }
      filas.push({ cls: 'ho', izq: `<td class="fi nm sub" style="left:0"><span class="nmw">${t}${pp(o.nombre)}</span></td>`,
        celda: i => { const f = dias[i]; if (m.keyAt(o, f) !== r.key) return ['no', '·']; const k = m.hcode(o, f) || ''; return [GK[grp(k)] || '', h(k)]; },
        tip: i => { const f = dias[i]; if (m.keyAt(o, f) !== r.key) return `${nombreP(o.nombre)} · ${fdia(f)} · en otra habitación`; const k = m.hcode(o, f) || ''; return `${nombreP(o.nombre)} · ${fdia(f)} · ${CODES[k] ? CODES[k].l : k || 'Sin código'}`; } });
    });
  });
  return { id: 'hab', dias, a, b, sel, selIdx: dias.indexOf(sel), modo, virtual: modo === 'todo', fijas: [{ t: 'Hotel · habitación · persona', w: 260 }], fijo: 260, filas };
}
function vHab(c) {
  const m = M(c), H = m.DATA.hab, sel = selDe(c), ed = editando(c);
  if (!H) return `<section class="card barra-f sch-bar"><div class="filtros">${navFecha(c)}</div></section><div class="bento"><section class="card c12">${nada('El archivo no trae la hoja de habitaciones')}</section></div>`;
  const hs = m.hotelesAll(), cur = hotelDe(c), Rm = m.roomsAt(sel).filter(r => !cur || r.hotel === cur), st = Rm.map(r => ({ r, ...m.roomState(r, sel) }));
  const occ = st.filter(x => !x.libre).length, cr = st.filter(x => x.cruce).length, alo = st.reduce((t, x) => t + x.ins.length, 0), asig = Rm.reduce((t, r) => t + r.occ.filter(o => o.nombre).length, 0), movs = m.ED.mv.length;
  const k = (titulo, icono, valor, sufijo, pie, id, clase) => cifra({ titulo, icono, valor, sufijo, pie: `<span>${h(pie)}</span>`, attr: abre(id, 'hl'), clase });
  const bar = `<section class="card barra-f sch-bar" aria-label="Filtros"><div class="filtros">${navFecha(c)}
    <select class="loc${cur ? ' on' : ''}" data-k="hotel" id="sch-hotel" aria-label="Hotel"><option value="">Todos los hoteles</option>${hs.map(x => `<option value="${h(x)}"${x === cur ? ' selected' : ''}>${h(nombreP(x))}</option>`).join('')}</select>
    <button class="chip" aria-pressed="${!!c.e.hcal}" ${alterna('hcal')}>${ico('calendario')}Ver como calendario</button>
    ${ed ? `<span class="der"><button class="btn" data-a="hnueva">${ico('mas')}Nueva habitación u hotel</button><button class="btn" data-a="hren">${ico('llave')}Renombrar hotel</button></span>` : ''}</div></section>`;
  const cifrasH = `<div class="c12 mosaico sch-seis sch-kp">
    ${m.hIdx[sel] === undefined ? cifra({ titulo: 'Fuera de rango', icono: 'alerta', valor: '—', pie: `<span>La hoja va de ${h(fdia(H.fechas[0]))} a ${h(fdiaL(H.fechas[H.fechas.length - 1]))}</span>` }) : ''}
    ${k('Ocupadas', 'caja', num(occ), `de ${num(Rm.length)}`, 'Con alguien en campo', 'hocc')}
    ${k('Libres', 'visto', num(Rm.length - occ), Rm.length - occ === 1 ? 'habitación' : 'habitaciones', 'Nadie en campo', 'hlib')}
    ${k('Personas alojadas', 'equipo', num(alo), alo === 1 ? 'persona' : 'personas', 'En campo esa noche', 'hpers')}
    ${k('Cruces', 'alerta', num(cr), cr === 1 ? 'habitación' : 'habitaciones', `Más de ${CAP} en campo`, 'hcru', cr ? 'sel' : '')}
    ${k('Asignadas', 'usuario', num(asig), asig === 1 ? 'persona' : 'personas', 'Total en ternas', 'hall')}
    ${k('Traslados', 'ruta', num(movs), movs === 1 ? 'traslado' : 'traslados', 'En la plataforma', 'hmov')}</div>`;
  let cuerpo;
  if (c.e.hcal) {
    const spec = especHab(c);
    cuerpo = `<section class="card c12 sch-cal"><header class="cab-c"><h2>${ico('calendario')}Ocupación por día</h2>${controles(c, 'hrango', 'hab', spec)}</header>${rejilla(spec)}
      <div class="sch-ley"><p class="fichas"><span class="mu"><i class="resto"></i>Personas en campo esa noche</span>${mu('acento', `Cruce: más de ${CAP}`)}${leyenda}</p></div></section>`;
  } else {
    cuerpo = hs.filter(x => !cur || x === cur).map(hot => {
      const rs = st.filter(x => x.r.hotel === hot);
      return `<section class="card ${rs.length > 3 && !cur ? 'c12' : cur ? 'c12' : 'c6'} sch-hotel"><header class="cab-c"><h2>${ico('caja')}${h(nombreP(hot))}</h2><span class="eti">${num(rs.filter(x => !x.libre).length)} de ${cuenta(rs.length, 'habitación ocupada', 'habitaciones ocupadas')}</span></header>
        <div class="sch-rooms">${rs.map(x => `<div class="sch-room${x.cruce ? ' cruce' : x.libre ? ' libre' : ''}"><header><button class="enl-f" ${abre(x.r.key, 'hab')}>${h(nombreP(x.r.hab) || 'Sin número')}</button>
            ${x.cruce ? `<span class="ins e-INDETERMINADA">${ico('alerta')}Cruce · ${x.ins.length} de ${CAP}</span>` : x.libre ? '<span class="ins e-DUPLICADA">Libre</span>' : `<span class="ins">${x.ins.length} de ${CAP} camas</span>`}
            ${ed ? `<span class="sch-rb"><button class="icb mini" data-a="hasg" data-k="${h(x.r.key)}" aria-label="Asignar una persona" data-tip="Asignar una persona">${ico('mas')}</button><button class="icb mini" data-a="hedita" data-k="${h(x.r.key)}" aria-label="Cambiar número u hotel" data-tip="Cambiar número u hotel">${ico('llave')}</button><button class="icb mini" data-a="hquita" data-k="${h(x.r.key)}" aria-label="Quitar habitación" data-tip="Quitar habitación (debe estar vacía)">${ico('x')}</button></span>` : ''}</header>
          <ul>${x.r.occ.map(o => { const cd = m.hcode(o, sel) || ''; return `<li class="${o.nombre && m.enCama(o, sel) ? 'in' : ''}"><span>${o.terna ? `<small>T${h(o.terna)}</small>` : ''}${o.nombre ? pp(o.nombre) : '<em>Cupo disponible</em>'}${o.moved ? `<i class="mv" data-tip="Trasladado en la plataforma">${ico('ruta')}</i>` : ''}</span><span>${kk(cd)}${o.nombre && ed ? `<button class="icb mini" data-a="mover" data-n="${h(norm(o.nombre))}" aria-label="Trasladar" data-tip="Trasladar a otra habitación">${ico('flecha')}</button>` : ''}</span></li>`; }).join('')}</ul></div>`).join('')}</div></section>`;
    }).join('') + `<p class="c12 fichas sch-ley"><span class="mu"><b>Negrita</b>&nbsp;en campo esa noche</span>${mu('acento', `Cruce: más de ${CAP} en campo`)}<span class="mu">${ico('ruta')}Trasladado en la plataforma</span></p>`;
  }
  return `${bar}<div class="bento">${cifrasH}${cuerpo}</div>`;
}

// --- Vuelos (1063-1106) -------------------------------------------------------------------------
const vDesde = c => /^\d{4}-\d\d-\d\d$/.test(c.e.vd || '') ? c.e.vd : hoyIso();
const vHasta = c => /^\d{4}-\d\d-\d\d$/.test(c.e.vh || '') ? c.e.vh : addDays(hoyIso(), 13);
const vFaltan = x => !vDoc(x.p) || !vTierra(x.h) && !vMail(x.p);   // (1061) cédula siempre; correo solo si viaja en avión
function vCalc(c) {
  const m = M(c), d1 = vDesde(c), d2 = vHasta(c), q = norm(c.e.vq), out = [], sin = [], vIn = !c.e.vnoin, vOut = !c.e.vnoout;
  if (d1 > d2) return { out, sin, d1, d2 };
  const F = []; for (let f = d1; f <= d2 && F.length < 120; f = addDays(f, 1)) F.push(f);
  const VM = m.vuMap(), okP = p => !q || norm(p.nombre).includes(q) || ccMatch({ cc: vDoc(p) }, q);
  for (const o of Object.values(VM)) {
    const p = o && m.PN[norm(o.nombre)]; if (!p || o.off || !m.vuOK(o) || o.f < d1 || o.f > d2 || !okP(p)) continue;
    const t = vDir(o.h); if (t === 'in' ? !vIn : !vOut) continue; out.push({ p, f: o.f, t, h: o.h, key: o.h + '|' + o.f + '|' + norm(p.nombre), ed: o });
  }
  for (const p of m.DATA.personas) {
    if (!okP(p)) continue;
    for (const f of F) {
      const t = m.vTipo(p, f); if (!t || VM[vId(p.nombre, t, f)]) continue;
      if (t === 'in' && !vIn || t === 'out' && !vOut) continue;
      const hj = vHoja(p.ruta, t); if (!hj) { sin.push({ p, f, t }); continue; }
      out.push({ p, f, t, h: hj, key: hj + '|' + f + '|' + norm(p.nombre) });
    }
  }
  return { out, sin, d1, d2 };
}
const rutaTxt = hj => { const [a, b] = String(hj).split('-'); return `${a} → ${b || ''}`; };
function vVue(c) {
  const m = M(c), vs = VS(), { out, sin, d1, d2 } = vCalc(c), on = out.filter(x => !vs.off[x.key]), pax = new Set(on.map(x => x.p.nombre)), nIn = on.filter(x => x.t === 'in').length, VF = c.e.vf === 'in' || c.e.vf === 'out' ? c.e.vf : '';
  const nCC = m.DATA.personas.filter(p => vDoc(p)).length, nM = m.DATA.personas.filter(p => vMail(p)).length, dias = Math.round((parseIso(d2) - parseIso(d1)) / 864e5) + 1;
  const k = (titulo, icono, n, uno, varios, pie, f) => cifra({ titulo, icono, valor: num(n), sufijo: n === 1 ? uno : varios, pie: `<span>${pie}</span>`, attr: `data-a="vdir" data-v="${f}"`, sel: !!f && VF === f });
  const no = sinPermiso(), clave = no ? '' : `<button class="btn mini" data-a="vclave">${ico('llave')}Ver con mi clave</button>`;
  const bar = `<section class="card barra-f sch-bar" aria-label="Filtros"><div class="filtros">
    <label class="sch-lab" for="sch-vd">Desde</label><input type="date" class="loc" data-k="vd" id="sch-vd" value="${d1}">
    <label class="sch-lab" for="sch-vh">Hasta</label><input type="date" class="loc" data-k="vh" id="sch-vh" value="${d2}">
    <span class="sel-c">${[1, 2, 3].map(n => `<button class="chip" data-a="vsem" data-n="${n}" aria-pressed="${dias === n * 7}">${n === 1 ? '1 semana' : `${n} semanas`}</button>`).join('')}</span>
    <button class="chip" aria-pressed="${!c.e.vnoin}" ${alterna('vnoin')} data-tip="E · hacia campo">${c.e.vnoin ? '' : ico('ok')}Ingresos</button><button class="chip" aria-pressed="${!c.e.vnoout}" ${alterna('vnoout')} data-tip="DS y RS · desde campo">${c.e.vnoout ? '' : ico('ok')}Salidas</button>
    <label class="buscar">${ico('buscar')}<input class="loc" data-k="vq" id="sch-vq" value="${h(c.e.vq || '')}" placeholder="Pasajero o cédula" aria-label="Buscar pasajero" autocomplete="off" maxlength="60"></label>
    <span class="der">${no ? bloq('Movimiento de viaje', 'no incluido en su rol', no) : `<button class="btn" data-a="vform" data-id="">${ico('llave')}Movimiento de viaje</button>`}<button class="btn pri" data-a="vxls">${ico('bajar')}Excel de solicitud</button></span></div>
    <div class="filtros sch-f2"><span class="eti">${ico(nCC ? 'ok' : 'candado')}${nCC ? `Cédulas: ${num(nCC)} disponibles` : 'Cédulas no cargadas'}</span>${nCC ? '' : clave}
      <span class="eti">${ico(nM ? 'ok' : 'candado')}${nM ? `Correos: ${num(nM)} disponibles` : 'Correos no cargados'}</span>
      <span class="der"><button class="chip" aria-pressed="${!!c.e.vcfg}" ${alterna('vcfg')}>${ico('lista')}Datos fijos</button>
      <label class="chip sch-arch" data-tip="Lee cédulas y correos de un Excel de solicitud anterior. El archivo no se sube: los correos quedan en este navegador y las cédulas, solo mientras la página esté abierta.">${ico('subir')}Solicitud anterior<input type="file" accept=".xlsx" data-varch hidden></label></span></div>
    ${c.e.vcfg ? `<div class="filtros sch-f2 sch-fijos">${[['t', 'Tipo de pasajero'], ['a', 'Área'], ['e', 'Empresa'], ['n', 'N. contrato'], ['c', 'Campamento']].map(([kx, l]) => `<label class="sch-lab" for="sch-vc-${kx}">${l}</label>${kx === 'a' ? `<select data-vc="a" id="sch-vc-a">${VAREAS.map(a => `<option${a === vs.cfg.a ? ' selected' : ''}>${h(a)}</option>`).join('')}</select>` : `<input data-vc="${kx}" id="sch-vc-${kx}" value="${h(vs.cfg[kx])}" maxlength="40">`}`).join('')}</div>` : ''}</section>`;
  // Cédula y correo son obligatorios: los que falten se completan aquí.
  const FL = [...new Map(on.filter(vFaltan).map(x => [norm(x.p.nombre), x.p])).values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
  const faltan = !FL.length ? '' : !R.ccOK && !nM && !R.sim
    ? `<section class="card c12 sch-lock"><p>${ico('candado')}<b>Cédulas y correos protegidos</b><span class="eti">faltan los de ${cuenta(FL.length, 'pasajero', 'pasajeros')}</span></p>${no ? `<span class="eti">${h(no)}</span>` : `<button class="btn pri" data-a="vclave">${ico('llave')}Cargar con mi clave</button>`}</section>`
    : `<section class="card c12"><header class="cab-c"><h2 data-tip="Sin cédula (y correo, para quien va en avión) no se descarga la solicitud">${ico('alerta')}Faltan datos obligatorios</h2><span class="eti">${cuenta(FL.length, 'pasajero', 'pasajeros')}</span></header>
        <div class="sch-falta">${FL.map(p => `<div><b>${h(nombreP(p.nombre))}</b>${vDoc(p) ? `<span class="ins">${ico('ok')}Cédula</span>` : `<input data-vfd="${h(p.nombre)}" inputmode="numeric" placeholder="Cédula" aria-label="Cédula de ${h(nombreP(p.nombre))}" autocomplete="off">`}${vMail(p) ? `<span class="ins">${ico('ok')}Correo</span>` : `<input data-vfm="${h(p.nombre)}" type="email" placeholder="Correo" aria-label="Correo de ${h(nombreP(p.nombre))}" autocomplete="off">`}</div>`).join('')}</div></section>`;
  const G = new Map(); out.forEach(x => { const g = G.get(x.h) || G.set(x.h, new Map()).get(x.h); (g.get(x.f) || g.set(x.f, []).get(x.f)).push(x); });
  const todos = hj => [...G.get(hj).values()].flat();
  const orden = [...VHOJAS.filter(hj => G.has(hj)), ...[...G.keys()].filter(hj => !VHOJAS.includes(hj)).sort()].filter(hj => !VF || todos(hj)[0].t === VF);
  const rutas = orden.map(hj => {
    const tot = todos(hj), n = tot.filter(x => !vs.off[x.key]).length, tierra = vTierra(hj);
    return `<section class="card c12 sch-ruta"><header class="cab-c"><h2>${ico(tierra ? 'ruta' : 'flecha')}${h(rutaTxt(hj))}</h2><span class="ins">${tot[0].t === 'in' ? 'Ingreso a campo' : 'Salida de campo'}</span>${tierra ? '<span class="ins e-DUPLICADA">Por tierra</span>' : ''}<span class="eti">${cuenta(n, 'pasajero', 'pasajeros')}</span></header>
      <div class="sch-vdias">${[...G.get(hj).keys()].sort().map(f => {
        const L = G.get(hj).get(f).sort((x, y) => x.p.nombre.localeCompare(y.p.nombre)), np = L.filter(x => !vs.off[x.key]).length;
        return `<div class="sch-vdia"><header><b>${h(fdia(f))}</b><small>${cuenta(np, 'pasajero', 'pasajeros')}</small></header>${L.map(x => `<div class="sch-px${vs.off[x.key] ? ' off' : ''}"${x.ed ? ` data-tip="${h(`Cambiado en el formulario. Antes: ${m.vuTxt(x.ed)[0]}`)}"` : ''}><input type="checkbox" data-vk="${h(x.key)}"${vs.off[x.key] ? '' : ' checked'} aria-label="Incluir en la solicitud">${pp(x.p.nombre)}${vDoc(x.p) ? '' : '<span class="ins e-INDETERMINADA" data-tip="Sin cédula">CC</span>'}${vMail(x.p) || tierra ? '' : '<span class="ins e-INDETERMINADA" data-tip="Sin correo">@</span>'}<small>${x.ed ? 'Editado' : h(tit(x.p.area))}</small>${no ? '' : `<button class="icb mini" data-a="vform" data-id="${h(x.ed ? x.ed.id : vId(x.p.nombre, x.t, x.f))}" aria-label="Cambiar este viaje" data-tip="Cambiar este viaje">${ico('llave')}</button>`}</div>`).join('')}</div>`;
      }).join('')}</div></section>`;
  }).join('') || `<section class="card c12">${nada('No hay ingresos ni salidas en ese rango')}</section>`;
  const S = [...new Map(sin.map(x => [x.p.nombre + x.f, x])).values()];
  const sinRuta = S.length ? `<section class="card c12"><header class="cab-c"><h2 data-tip="Tienen ingreso o salida en el rango, pero la ruta de su ficha no es de vuelo. No entran al Excel.">${ico('alerta')}Sin ruta de vuelo</h2><span class="eti">${cuenta(S.length, 'viaje', 'viajes')}</span></header>
    <div class="sch-lista">${S.map(x => `<div class="sch-p">${pp(x.p.nombre)}${no ? '' : `<button class="icb mini" data-a="vform" data-id="${h(vId(x.p.nombre, x.t, x.f))}" aria-label="Asignar una ruta" data-tip="Asignar una ruta">${ico('llave')}</button>`}<small class="bl">${h(x.p.ruta || 'Sin ruta')} · ${x.t === 'in' ? 'ingreso' : 'salida'} ${h(fdia(x.f))}</small></div>`).join('')}</div></section>` : '';
  return `${bar}<div class="bento"><div class="c12 mosaico cuatro sch-kp">
      ${k('Vuelos', 'flecha', on.length, 'viaje', 'viajes', 'En la solicitud', '')}${k('Ingresos', 'flecha', nIn, 'viaje', 'viajes', 'E · hacia campo', 'in')}
      ${k('Salidas', 'atras', on.length - nIn, 'viaje', 'viajes', 'DS y RS · desde campo', 'out')}${k('Pasajeros', 'equipo', pax.size, 'persona', 'personas', 'Personas distintas', '')}</div>
    ${faltan}${rutas}${sinRuta}</div>`;
}

// --- Avisos y movimientos (798-805, 834-838, 1075-1078) -------------------------------------------
const logFila = (l, ck) => `<li class="${l.ts > seenTs() ? 'nw' : ''}">${ck && l.id ? `<input type="checkbox" class="mvck" value="${h(l.id)}" aria-label="Elegir para borrar">` : ''}<div><p><time>${h(hora(l.ts))}</time><b>${h(l.tipo)}</b><span>${h(l.por)}</span>${l.sim ? '<span class="ins e-INDETERMINADA">Simulado</span>' : ''}</p><p>${h(l.txt)}</p>${l.sim ? `<code>${h(JSON.stringify(l.datos))}</code>` : ''}</div></li>`;
function vAvi(c) {
  const m = M(c), log = m.ED.log, LT = log.filter(l => l.tipo !== 'Habitación'), LH = log.filter(l => l.tipo === 'Habitación'), nw = sinVer(m), ed = editando(c), adm = ed && esAdmin();
  const VL = Object.values(m.vuMap()).sort((a, b) => String(a.f || (a.src && a.src.f) || '').localeCompare(String(b.f || (b.src && b.src.f) || '')) || String(a.nombre).localeCompare(String(b.nombre)));
  const k = (titulo, icono, n, uno, varios, pie) => cifra({ titulo, icono, valor: num(n), sufijo: n === 1 ? uno : varios, pie: `<span>${pie}</span>` });
  const col = (titulo, icono, L, vacio, accion, rot) => `<section class="card c6"><header class="cab-c"><h2>${ico(icono)}${titulo}</h2><span class="eti">${cuenta(L.length, 'movimiento', 'movimientos')}</span>${adm && L.some(l => l.id) ? `<button class="btn mini" data-a="${accion}">${ico('x')}${rot}</button>` : ''}</header>
    ${L.length ? `<ul class="sch-log">${L.slice(0, 300).map(l => logFila(l, adm)).join('')}</ul>${L.length > 300 ? `<p class="nota">Se muestran los 300 más recientes de ${num(L.length)}</p>` : ''}` : `<p class="nada-g corta">${vacio}</p>`}</section>`;
  const av = avisosHoy();
  return `<div class="bento"><div class="c12 mosaico cuatro sch-kp">
      ${k('Movimientos', 'lista', log.length, 'movimiento', 'movimientos', nw ? `<b>${num(nw)}</b> sin ver` : 'Todos vistos')}${k('Cambios de schedule', 'calendario', LT.length, 'movimiento', 'movimientos', 'Turnos, personas, hoteles y vuelos')}
      ${k('Cambios de habitación', 'caja', LH.length, 'movimiento', 'movimientos', 'Traslados y asignaciones')}${k('Viajes editados', 'flecha', VL.length, 'viaje', 'viajes', 'Movimientos de viaje vigentes')}</div>
    <p class="c12 fichas sch-acc"><button class="btn" data-a="vistos"${nw ? '' : ' disabled'}>${ico('visto')}Marcar como vistos</button>${adm ? `<button class="btn" data-a="borraSel">${ico('x')}Borrar seleccionados</button>` : ''}<button class="btn" data-a="json" data-tip="Copia de los cambios hechos en la plataforma">${ico('bajar')}Descargar cambios (.json)</button></p>
    ${VL.length ? `<section class="card c12"><header class="cab-c"><h2>${ico('flecha')}Movimientos de viaje editados</h2><span class="eti">${cuenta(VL.length, 'viaje', 'viajes')}</span></header>
      <div class="rollo"><table class="tabla tg"><thead><tr><th>Persona</th><th>Según el schedule</th><th>Cómo viaja</th><th>Observación</th><th></th></tr></thead><tbody>${VL.map(o => { const [a, b] = m.vuTxt(o); return `<tr><td>${pp(o.nombre)}</td><td>${h(a)}</td><td><b>${h(b)}</b>${m.vuOK(o) ? '' : '<small class="bl sch-mal">Sin efecto: el schedule de esa persona cambió</small>'}</td><td class="ancha">${h(o.nota || '')}</td><td class="acc-f">${sinPermiso() ? '' : `<button class="btn mini" data-a="vform" data-id="${h(o.id)}">${ico('llave')}Editar</button>`}</td></tr>`; }).join('')}</tbody></table></div></section>` : ''}
    ${col('Cambios de schedule (turnos)', 'calendario', LT, 'Sin cambios de turnos todavía', 'borraT', 'Borrar todos')}${col('Cambios de hoteles (habitaciones)', 'caja', LH, 'Sin traslados de habitación todavía', 'borraH', 'Borrar todos')}
    <section class="card c6"><header class="cab-c"><h2>${ico('reloj')}Horarios de los avisos</h2></header>
      <div class="sch-av">${times().map(a => `<label class="check"><input type="checkbox" data-avon="${a.id}"${a.on ? ' checked' : ''}>Activo</label><input type="time" data-avt="${a.id}" value="${h(a.t)}" aria-label="Hora de ${h(a.n)}"><span>${h(a.n)}</span>`).join('')}</div>
      <p class="pie-b"><button class="btn" data-a="probar">${ico('play')}Probar sonido</button><button class="btn" data-a="notif">${ico('info')}Permitir notificaciones</button><button class="btn" data-a="ahora">${ico('rayo')}Dar el resumen ahora</button></p></section>
    <section class="card c6"><header class="cab-c"><h2>${ico('lista')}Avisos de hoy</h2><span class="eti">${cuenta(av.length, 'aviso', 'avisos')}</span>${av.length ? `<button class="btn mini" data-a="limpiaAv">${ico('x')}Limpiar</button>` : ''}</header>
      ${av.length ? `<ul class="sch-log">${av.map(x => `<li><div><p><time>${h(x.h)}</time><b>${h(x.t)}</b>${x.m ? '<span>a mano</span>' : ''}</p><p>${h(x.b)}</p></div></li>`).join('')}</ul>` : '<p class="nada-g corta">Sin avisos todavía</p>'}</section></div>`;
}

export function vista(c) {
  const m = M(c), tab = TABS.includes(c.e.tab) ? c.e.tab : 'cal', nw = sinVer(m);
  let cuerpo;
  if (tab === 'hab') cuerpo = vHab(c);
  else if (tab === 'vue') cuerpo = vVue(c);
  else if (tab === 'avi') cuerpo = vAvi(c);
  else { const ps = filt(c); cuerpo = `${barra(c)}<div class="bento">${cifras(c, ps)}${tab === 'hoy' ? vHoy(c, ps) : tab === 'prox' ? vProx(c, ps) : vCal(c)}</div>`; }
  return `<div class="sch${editando(c) ? ' ed' : ''}">${R.flash ? `<section class="card sch-flash" role="status"><span class="hero-ic">${ico('alerta')}</span><div><b>${h(R.flash.t)}</b><p>${h(R.flash.b)}</p></div><button class="btn pri" data-a="entendido">Entendido</button></section>` : ''}
    ${pestanas('tab', tab, [['hoy', 'Hoy'], ['prox', 'Próximos días'], ['cal', 'Calendario'], ['hab', 'Habitaciones'], ['vue', 'Vuelos'], ['avi', 'Avisos y movimientos', nw || null]])}
    ${cuerpo}${tab === 'cal' ? `<div class="card sch-sel" id="sch-sel"${selC(c).size ? '' : ' hidden'}>${selHtml(c)}</div>` : ''}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------------------
// Persona (700-708): datos, mini calendario de 35 días, próximos ingreso y salida, y sus movimientos.
function fichaPersona(c, nombre) {
  const m = M(c), sel = selDe(c), p = m.persona(nombre);
  if (!p) return ventana({ titulo: nombreP(nombre), sub: 'No aparece en la hoja del schedule', cuerpo: '<p class="nada-g corta">Está en la hoja de habitaciones pero no en el schedule 12x9</p>' });
  const days = []; for (let i = -3; i < 32; i++) { const f = addDays(sel, i); if (m.idx[f] !== undefined) days.push(f); }
  let nxtE = null, nxtS = null; for (let i = 1; i < 120; i++) { const f = addDays(sel, i), k = m.code(p, f); if (!nxtE && k === 'E') nxtE = f; if (!nxtS && grp(k) === 'sale') nxtS = f; }
  const hist = m.ED.log.filter(l => l.txt.includes(p.nombre)).slice(0, 8), cd = m.code(p, sel);
  return ventana({ titulo: nombreP(p.nombre), sub: [p.esp, tit(p.cargo), tit(p.area), p.turno && 'turno ' + p.turno].filter(Boolean).join(' · '), insignias: m.retirado(p) ? '<span class="ins">Ya salió</span>' : '', cuerpo: `
    ${datos([m.HASCC() ? ['Cédula', h(p.cc)] : null, ['Ruta', h(p.ruta)], [`Habitación · ${fdia(sel)}`, h(nombreP(m.habOf(p.nombre, sel) || p.hab))], [sel === hoyIso() ? 'Hoy' : fdia(sel), cd ? `${kk(cd)} ${h(CODES[cd] ? CODES[cd].l : '')}` : 'Sin código'],
      ['Próximo ingreso', nxtE ? h(fdiaL(nxtE)) : '—'], ['Próxima salida', nxtS ? h(fdiaL(nxtS)) : '—']])}
    ${days.length ? `<section class="fd-g"><h3>${cuenta(days.length, 'día', 'días')} desde ${h(fdia(days[0]))}</h3><div class="sch-mini">${days.map(f => { const k = m.code(p, f); return `<div class="${f === sel ? 'h' : ''}" data-tip="${h(`${fdia(f)} · ${CODES[k] ? CODES[k].l : k || 'Sin código'}${m.isOv(p.nombre, f) ? ' · cambiado en la plataforma' : ''}`)}"><small>${DL[parseIso(f).getDay()]} ${+f.slice(8, 10)}</small><b class="k ${GK[grp(k)] || 'sg-0'}${m.isOv(p.nombre, f) ? ' ov' : ''}">${h(k) || '&nbsp;'}</b></div>`; }).join('')}</div><p class="fichas sch-ley">${leyenda}</p></section>` : ''}
    ${hist.length ? `<section class="fd-g"><h3>Movimientos de esta persona</h3><ul class="sch-log">${hist.map(l => logFila(l, false)).join('')}</ul></section>` : ''}` });
}
// Grupo (697): lo abren las cifras de arriba y los títulos de Hoy. Respeta los filtros de la barra.
function fichaGrupo(c, id) {
  const m = M(c), [g, off] = String(id).split(':'), f = addDays(selDe(c), +off || 0), x = m.byGroup(f, filt(c)), arr = g === 'encampo' ? x.campo.concat(x.ingresa) : x[g] || [], cc = m.HASCC();
  const porArea = new Map(); arr.forEach(p => porArea.set(p.area || 'Sin área', (porArea.get(p.area || 'Sin área') || 0) + 1));
  const filas = m.sortP(arr).map((p, i) => ({ p, i: i + 1, hab: nombreP(m.habOf(p.nombre, f) || p.hab), cd: m.code(p, f) }));
  const de = k => r => r.p[k] || VAC, igual = k => (r, v) => (r.p[k] || VAC) === v;
  const def = { id: 'sch-grupo', cosa: 'personas', filas, por: 200, vacio: 'Nadie', busca: r => [r.p.nombre, r.p.cc, r.p.esp, r.p.cargo, r.p.area, r.p.ruta, r.hab, r.cd].join(' '),
    cols: [{ k: 'i', t: '#', n: 1, val: r => r.i, html: r => r.i }, { k: 'nom', t: 'Funcionario', val: r => r.p.nombre, html: r => pp(r.p.nombre) }, ...(cc ? [{ k: 'cc', t: 'Cédula', val: r => r.p.cc, html: r => h(r.p.cc) }] : []),
      { k: 'esp', t: 'Espec.', val: r => r.p.esp, html: r => h(r.p.esp) }, { k: 'cargo', t: 'Cargo', val: r => r.p.cargo, html: r => h(tit(r.p.cargo)) }, { k: 'area', t: 'Área', val: r => r.p.area, html: r => h(tit(r.p.area)) },
      { k: 'turno', t: 'Turno', val: r => r.p.turno, html: r => h(r.p.turno) }, { k: 'ruta', t: 'Ruta', val: r => r.p.ruta, html: r => h(r.p.ruta) }, { k: 'hab', t: 'Habitación', val: r => r.hab, html: r => h(r.hab) }, { k: 'cd', t: 'Código', val: r => r.cd, html: r => kk(r.cd) }],
    filtros: [{ k: 'area', t: 'Área', ops: opciones(filas, de('area'), v => v === VAC ? v : tit(v)), test: igual('area') }, { k: 'esp', t: 'Especialidad', ops: opciones(filas, de('esp')), test: igual('esp') },
      { k: 'cargo', t: 'Cargo', ops: opciones(filas, de('cargo'), v => v === VAC ? v : tit(v)), test: igual('cargo') }, { k: 'turno', t: 'Turno', ops: opciones(filas, de('turno')), test: igual('turno') }] };
  return { clase: 'ancha', html: ventana({ titulo: `${GNAME[g] || g} · ${fdiaL(f)}`, sub: [...porArea].map(([a, n]) => `${tit(a)} ${n}`).join(' · '), insignias: `<span class="ins">${cuenta(arr.length, 'persona', 'personas')}</span>`, cuerpo: tablaHtml(c.v, def) }) };
}
// Habitaciones por cifra y traslados (709-714).
function fichaHabLista(c, k) {
  const m = M(c), sel = selDe(c);
  if (k === 'hmov') {
    const mv = m.ED.mv;
    return { clase: 'ancha', html: ventana({ titulo: 'Traslados de habitación', insignias: `<span class="ins">${cuenta(mv.length, 'traslado', 'traslados')}</span>`, cuerpo: mv.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Persona</th><th>De</th><th>A</th><th>Desde</th><th>Por</th></tr></thead><tbody>${mv.map(x => `<tr><td>${pp(x.nombre)}</td><td>${h(habTxt(x.de))}</td><td>${h(habTxt(x.a))}</td><td>${h(x.desde ? fdiaL(x.desde) : '')}</td><td>${h(x.por || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="nada-g corta">Ninguno</p>' }) };
  }
  const cur = hotelDe(c), st = m.roomsAt(sel).filter(r => !cur || r.hotel === cur).map(r => ({ r, ...m.roomState(r, sel) }));
  const pick = { hocc: x => !x.libre, hlib: x => x.libre, hpers: x => !x.libre, hcru: x => x.cruce, hall: () => true }[k] || (() => true), L = st.filter(pick);
  const T = { hocc: 'Habitaciones ocupadas', hlib: 'Habitaciones libres', hpers: 'Personas alojadas', hcru: 'Cruces de habitación', hall: 'Asignación de habitaciones' }[k] || 'Habitaciones';
  const def = { id: 'sch-hl', cosa: 'habitaciones', filas: L, por: 100, vacio: 'Ninguna', busca: x => [x.r.hotel, x.r.hab, ...x.r.occ.map(o => o.nombre)].join(' '),
    cols: [{ k: 'hotel', t: 'Hotel', val: x => x.r.hotel, html: x => h(nombreP(x.r.hotel)) }, { k: 'hab', t: 'Habitación', val: x => x.r.hab, html: x => `<button class="enl-f" ${abre(x.r.key, 'hab')}>${h(nombreP(x.r.hab))}</button>` },
      { k: 'ins', t: 'En campo esa noche', n: 0, val: x => x.ins.length, html: x => x.ins.map(o => `<b class="sch-n">${pp(o.nombre)}</b>`).join('') || '<span class="sch-0">Libre</span>' },
      { k: 'occ', t: 'Terna asignada', html: x => x.r.occ.map(o => `<span class="sch-n">${o.terna ? `<small>T${h(o.terna)}</small> ` : ''}${o.nombre ? pp(o.nombre) : '<em>Cupo disponible</em>'} ${kk(m.hcode(o, sel) || '')}</span>`).join('') }] };
  return { clase: 'ancha', html: ventana({ titulo: `${T} · ${fdiaL(sel)}`, sub: cur ? nombreP(cur) : 'Todos los hoteles', insignias: `<span class="ins">${cuenta(L.length, 'habitación', 'habitaciones')}</span>`, cuerpo: tablaHtml(c.v, def) }) };
}
// Habitación (715): ocupación de 31 días.
function fichaHab(c, key) {
  const m = M(c), sel = selDe(c), days = []; for (let i = -3; i < 28; i++) { const f = addDays(sel, i); if (m.hIdx[f] !== undefined) days.push(f); }
  const RA = new Map(days.map(f => [f, m.roomsAt(f).find(r => r.key === key)])), who = new Map();
  days.forEach(f => RA.get(f) && RA.get(f).occ.forEach(o => who.set(o.nombre || '~' + o.terna + '#' + o.cupo, o)));
  const j = String(key).indexOf('|'), hotel = String(key).slice(0, j), hab = String(key).slice(j + 1);
  const th = f => `<th class="${f === sel ? 'h' : ''}"><small>${DL[parseIso(f).getDay()]}</small>${+f.slice(8, 10)}</th>`;
  return { clase: 'ancha', html: ventana({ titulo: `${nombreP(hotel)} · ${nombreP(hab)}`, sub: days.length ? `Ocupación del ${fdia(days[0])} al ${fdiaL(days[days.length - 1])}` : 'La fecha está fuera de la hoja de habitaciones', cuerpo: days.length ? `
    <div class="rollo"><table class="sch-rej"><thead><tr><th class="nm">Persona</th>${days.map(th).join('')}</tr></thead><tbody>${[...who.values()].map(o => `<tr><td class="nm">${o.terna ? `<small>T${h(o.terna)}</small> ` : ''}${o.nombre ? pp(o.nombre) : '<em>Cupo disponible</em>'}</td>${days.map(f => { const here = RA.get(f) && RA.get(f).occ.some(x => x.nombre === o.nombre && x.terna === o.terna && x.cupo === o.cupo), k = here ? m.hcode(o, f) || '' : ''; return `<td class="${f === sel ? 'h ' : ''}${here ? GK[grp(k)] || '' : 'no'}">${here ? h(k) : '·'}</td>`; }).join('')}</tr>`).join('')}
      <tr class="tot"><td class="nm"><b>En campo</b></td>${days.map(f => { const s = m.roomState(RA.get(f), f); return `<td class="${f === sel ? 'h ' : ''}${s.cruce ? 'sg-i' : ''}"><b>${s.ins.length}</b></td>`; }).join('')}</tr></tbody></table></div>
    <p class="fichas sch-ley">${leyenda}${mu('acento', `Cruce: más de ${CAP} en campo`)}</p>` : '<p class="nada-g corta">Sin datos de esas fechas</p>' }) };
}
export function ficha(d, c) {
  const r = d.tipo === 'persona' ? fichaPersona(c, d.id) : d.tipo === 'grupo' ? fichaGrupo(c, d.id) : d.tipo === 'hl' ? fichaHabLista(c, d.id) : d.tipo === 'hab' ? fichaHab(c, d.id) : '';
  if (r) { const ant = c.e.dlg; if (!ant || ant.tipo !== d.tipo || ant.id !== d.id) { if (c.v && c.v.t) { delete c.v.t['sch-grupo']; delete c.v.t['sch-hl']; } } c.e.dlg = { tipo: d.tipo, id: d.id }; }   // para refrescarla al repintar
  return r;
}

// --- Formularios (ventanas que escriben) ------------------------------------------------------------
// Los formularios no usan <form data-a> (el armazón dispararía la acción con cualquier clic dentro): llevan data-sch y su propio escucha de envío.
function dlg(c, html, clase = '', alistar) {
  c.e.dlg = null; c.dialogo(html, clase);
  const d = document.getElementById('dlg');
  d.querySelectorAll('form[data-sch]').forEach(f => f.addEventListener('submit', ev => { ev.preventDefault(); const fn = acciones[f.dataset.sch]; if (fn) fn(f.dataset, c, f); }));
  if (alistar) alistar(d);
  const foco = d.querySelector('[data-foco]'); if (foco) foco.focus();
}
const pie = (rot, extra = '') => `<p class="err" role="alert"></p><div class="acc">${extra}<button type="button" class="btn" data-a="cerrar">Cancelar</button><button class="btn pri">${rot}</button></div>`;
function confirmar(c, titulo, texto, si, rot = 'Aceptar') {
  R.confirma = si;
  dlg(c, ventana({ titulo, cuerpo: `${texto ? `<p class="sch-txt">${h(texto)}</p>` : ''}<div class="acc"><button class="btn" data-a="cerrar">Cancelar</button><button class="btn pri" data-a="si" data-foco>${h(rot)}</button></div>` }), 'sch-corta');
}
const informar = (c, titulo, texto) => dlg(c, ventana({ titulo, cuerpo: `<p class="sch-txt">${h(texto)}</p><div class="acc"><button class="btn pri" data-a="cerrar" data-foco>Entendido</button></div>` }), 'sch-corta');
const abierto = {};   // lo que la ventana abierta está editando (casilla, persona que se traslada, habitación que recibe, viajes del formulario)

// (732) Cambiar el código de un día.
function abrirCelda(c, nombre, f) {
  const m = M(c), p = m.DATA.personas.find(x => x.nombre === nombre); if (!p) return; const cur = m.code(p, f), base = m.baseCode(p, f), ov = m.isOv(p.nombre, f);
  abierto.celda = { nombre, f };
  dlg(c, ventana({ titulo: `${nombreP(p.nombre)} · ${fdiaL(f)}`, sub: `Código actual: ${cur || 'vacío'}${ov ? ` · original del schedule: ${base || 'vacío'}` : ''}`, cuerpo: `
    <div class="sch-cods">${Object.entries(CODES).map(([k, o]) => `<button class="sch-cod${k === cur ? ' sel' : ''}" data-a="pcod" data-v="${k}"><b class="k ${GK[o.g]}">${k}</b><span>${h(o.l)}</span></button>`).join('')}</div>
    <div class="acc sch-izq"><button class="btn" data-a="pcod" data-v="">Dejar vacío</button>${ov ? '<button class="btn" data-a="pcod" data-v="__orig">Restaurar el original</button>' : ''}
      <label class="sch-rep" for="sch-rep">Aplicar también a los siguientes<input type="number" id="sch-rep" min="0" max="30" value="0">días</label></div>` }), 'sch-media');
}
// (745) Trasladar de habitación: destinos ordenados por el máximo en campo en los próximos 14 días.
function abrirMover(c, n) {
  const m = M(c), sel = selDe(c), o = m.DATA.hab.filas.find(x => norm(x.nombre) === n); if (!o) return; const from = m.keyAt(o, sel);
  const opts = m.roomsAt(sel).filter(r => r.key !== from).map(r => {
    let max = 0; for (let i = 0; i < 14; i++) { const f = addDays(sel, i); if (m.hIdx[f] === undefined) continue; const rr = m.roomsAt(f).find(x => x.key === r.key); max = Math.max(max, m.roomState(rr, f).ins.length); }
    return { r, now: m.roomState(r, sel).ins.length, max };
  }).sort((a, b) => (a.max - b.max) || a.r.key.localeCompare(b.r.key));
  abierto.mover = { n };
  dlg(c, ventana({ titulo: `Trasladar a ${nombreP(o.nombre)}`, sub: `${fdia(sel)}: ${habTxt(from)}`, cuerpo: `
    <div class="sch-fil"><label for="sch-mvd">Desde</label><input type="date" id="sch-mvd" value="${sel}">${from ? `<button class="btn" data-a="moverA" data-k="" data-tip="Deja a la persona sin habitación desde la fecha elegida">${ico('salir')}Quitar del hotel</button>` : ''}</div>
    <div class="rollo"><table class="tabla tg"><thead><tr><th>Hotel</th><th>Habitación</th><th class="n">En campo ${h(fdia(sel))}</th><th class="n" data-tip="Máximo de personas en campo en los próximos 14 días">Máximo en 14 días</th><th></th></tr></thead><tbody>${opts.map(x => `<tr><td>${h(nombreP(x.r.hotel))}</td><td>${h(nombreP(x.r.hab))}</td><td class="n">${x.now} de ${CAP}</td><td class="n"><span class="ins${x.max > CAP ? ' e-INDETERMINADA' : x.max === CAP ? '' : ' e-DUPLICADA'}">${x.max} de ${CAP}</span></td><td class="acc-f"><button class="btn mini" data-a="moverA" data-k="${h(x.r.key)}">Trasladar aquí</button></td></tr>`).join('')}</tbody></table></div>` }));
}
// (763) Nueva habitación u hotel · cambiar número u hotel de una habitación.
function formHab(c, modo, key) {
  const m = M(c), j = key ? key.indexOf('|') : -1, hotel = modo === 'ren' ? key.slice(0, j) : hotelDe(c), hab = modo === 'ren' ? key.slice(j + 1) : '';
  dlg(c, ventana({ titulo: modo === 'ren' ? `Cambiar ${habTxt(key)}` : 'Nueva habitación', sub: modo === 'ren' ? 'Las personas asignadas se van con ella' : 'En un hotel existente o en uno nuevo', cuerpo: `<form data-sch="fhab" data-modo="${modo}" data-key="${h(key || '')}"><div class="dos">
    <div class="cam"><label for="sch-rfh">Hotel</label><input id="sch-rfh" name="hotel" list="sch-rfl" value="${h(hotel)}" placeholder="Existente o nuevo" autocomplete="off" data-foco><datalist id="sch-rfl">${m.hotelesAll().map(x => `<option value="${h(x)}">`).join('')}</datalist></div>
    <div class="cam"><label for="sch-rfb">Habitación</label><input id="sch-rfb" name="hab" value="${h(hab)}" placeholder="101" autocomplete="off"></div></div>${pie(modo === 'ren' ? 'Guardar' : 'Agregar')}</form>` }), 'sch-media');
}
// (775) Renombrar hotel.
function formHotel(c) {
  const hs = M(c).hotelesAll(), cur = hotelDe(c);
  dlg(c, ventana({ titulo: 'Renombrar hotel', sub: 'Sus habitaciones y personas se mantienen', cuerpo: `<form data-sch="fhren"><div class="dos">
    <div class="cam"><label for="sch-rhd">Hotel</label><select id="sch-rhd" name="de">${hs.map(x => `<option value="${h(x)}"${x === cur ? ' selected' : ''}>${h(x)}</option>`).join('')}</select></div>
    <div class="cam"><label for="sch-rha">Nuevo nombre</label><input id="sch-rha" name="a" autocomplete="off" data-foco></div></div>${pie('Guardar')}</form>` }), 'sch-media');
}
// (785) Asignar persona a una habitación: solo personas sin habitación en la fecha seleccionada.
function abrirAsignar(c, key) {
  const m = M(c), sel = selDe(c), sin = m.DATA.personas.filter(p => { const o = m.filaDe(p.nombre); return !o || !m.keyAt(o, sel); }).sort((a, b) => a.nombre.localeCompare(b.nombre));
  abierto.asignar = { key };
  dlg(c, ventana({ titulo: `Asignar a ${habTxt(key)}`, sub: 'Personas sin habitación', cuerpo: `
    <div class="sch-fil"><label for="sch-asd">Desde</label><input type="date" id="sch-asd" value="${sel}"><label for="sch-ast">Terna</label><input id="sch-ast" placeholder="1" maxlength="2" autocomplete="off"></div>
    ${sin.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Persona</th><th>Turno</th><th>Ruta</th><th></th></tr></thead><tbody>${sin.map(p => `<tr><td>${h(nombreP(p.nombre))}</td><td>${h(p.turno || '')}</td><td>${h(p.ruta || '')}</td><td class="acc-f"><button class="btn mini" data-a="asgA" data-n="${h(p.nombre)}">Asignar aquí</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="nada-g corta">Todas las personas tienen habitación</p>'}` }));
}
// (910) Agregar persona, con programación automática.
function formPersona(c) {
  const m = M(c), D = m.DATA, uniq = k => [...new Set(D.personas.map(p => p[k]).filter(Boolean))].sort(), hs = D.hab ? m.hotelesAll() : [];
  const campo = (id, l, name, lista, extra = '') => `<div class="cam"><label for="sch-np-${id}">${l}</label><input id="sch-np-${id}" name="${name}"${lista ? ` list="sch-dl-${id}"` : ''} autocomplete="off"${extra}>${lista ? `<datalist id="sch-dl-${id}">${lista.map(v => `<option value="${h(v)}">`).join('')}</datalist>` : ''}</div>`;
  dlg(c, ventana({ titulo: 'Agregar persona al schedule', sub: 'Queda registrada en Movimientos · la cédula no se pide', cuerpo: `<form data-sch="fpersona"><div class="dos">
    <div class="cam todo"><label for="sch-np-n">Nombre completo</label><input id="sch-np-n" name="nombre" placeholder="Nombres y apellidos" autocomplete="off" data-foco></div>
    ${campo('e', 'Especialidad', 'esp', uniq('esp'))}${campo('c', 'Cargo', 'cargo', uniq('cargo'))}${campo('a', 'Área', 'area', uniq('area'))}${campo('t', 'Turno', 'turno', uniq('turno'))}${campo('r', 'Ruta', 'ruta', uniq('ruta'))}
    ${campo('d', 'Ubicar después de', 'desp', D.personas.map(p => p.nombre), ' placeholder="Opcional"')}
    <div class="cam"><label for="sch-np-g">Programación</label><select id="sch-np-g" name="prog"><option value="12x9">Turno 12x9 · 12 días en campo, 9 de descanso</option><option value="rem">Remoto u oficina · lunes a viernes</option><option value="">Sin programar</option></select></div>
    <div class="cam"><label for="sch-np-f">Primer día</label><input id="sch-np-f" name="desde" type="date" min="${D.fechas[0]}" max="${D.fechas[D.fechas.length - 1]}"></div>
    <div class="cam"><label for="sch-np-h">Hotel</label><select id="sch-np-h" name="hotel"><option value="">Sin hotel</option>${hs.map(x => `<option value="${h(x)}">${h(x)}</option>`).join('')}</select></div>
    <div class="cam"><label for="sch-np-b">Habitación</label><select id="sch-np-b" name="hab"><option value="">—</option></select></div></div>
    <p class="sch-txt" id="sch-np-v"></p>${pie('Agregar')}</form>` }), '', d => {
    const $ = id => d.querySelector('#sch-np-' + id);
    const ver = () => {
      const g = $('g').value, dd = m.progDias(g, $('f').value), s = dd.filter(x => x.code === 'DS').slice(0, 1), e = dd.filter(x => x.code === 'E')[1]; $('f').disabled = !g;
      $('v').textContent = !g ? 'Queda sin días: se asignan después en Calendario' : !dd.length ? '' : g === '12x9' ? `Ingresa ${fdia(dd[0].fecha)}${s.length ? ` · sale ${fdia(s[0].fecha)}` : ''}${e ? ` · vuelve a ingresar ${fdia(e.fecha)}` : ''} · programado hasta ${fdiaL(dd[dd.length - 1].fecha)}` : `Remoto de lunes a viernes desde ${fdia(dd[0].fecha)} hasta ${fdiaL(dd[dd.length - 1].fecha)}`;
    };
    $('g').addEventListener('change', ver); $('f').addEventListener('change', ver); ver();
    $('h').addEventListener('change', () => { const hv = $('h').value; $('b').innerHTML = '<option value="">—</option>' + m.roomList().filter(r => r.hotel === hv).map(r => `<option value="${h(r.hab)}">${h(r.hab)}</option>`).join(''); });
  });
}
// (1143) Movimiento de viaje: cambia fecha o ruta, agrega un viaje o marca que no viaja. No cambia el calendario de turnos.
function abrirVuelo(c, id) {
  const m = M(c), VM = m.vuMap(); let nom = ''; if (id) { const o = VM[id]; nom = o ? o.nombre : (m.PN[String(id).split('|')[0]] || {}).nombre || ''; }
  abierto.vuelo = { L: Object.create(null), aviso: '' };
  dlg(c, ventana({ titulo: 'Movimiento de viaje', sub: 'El calendario de turnos no cambia', cuerpo: `<form data-sch="fvuelo"><div class="dos">
    <div class="cam todo"><label for="sch-fvp">Persona</label><input id="sch-fvp" name="p" list="sch-fvl" autocomplete="off" placeholder="Nombre" value="${h(nom)}"${id ? '' : ' data-foco'}><datalist id="sch-fvl">${m.DATA.personas.map(p => `<option value="${h(p.nombre)}">`).join('')}</datalist></div>
    <div class="cam todo"><label for="sch-fvv">Viaje</label><select id="sch-fvv" name="v"></select></div>
    <div class="cam"><label for="sch-fvq">Qué cambia</label><select id="sch-fvq" name="q"><option value="v">Fecha o ruta</option><option value="n">No viaja</option></select></div>
    <div class="cam"><label for="sch-fvf">Fecha del viaje</label><input type="date" id="sch-fvf" name="f"></div>
    <div class="cam todo"><label for="sch-fvh">Ruta</label><select id="sch-fvh" name="h"><option value="">Sin elegir</option>${['in', 'out'].map(t => `<optgroup label="${t === 'in' ? 'Ingreso a campo' : 'Salida de campo'}">${VHOJAS.filter(x => vDir(x) === t).map(x => `<option value="${x}">${h(vRt(x))}</option>`).join('')}</optgroup>`).join('')}</select></div>
    <div class="cam todo"><label for="sch-fvn" data-tip="Es visible para todos: no escriba cédulas">Observación · visible para todos</label><input id="sch-fvn" name="n" maxlength="120" autocomplete="off"></div></div>
    ${pie('Guardar', '<button type="button" class="btn sch-vo" id="sch-fvo" data-a="vvolver" hidden>Volver al schedule</button>')}</form>` }), 'sch-media', d => {
    const $ = x => d.querySelector('#sch-fv' + x), per = () => m.PN[norm($('p').value)]; let L = abierto.vuelo.L;
    const dis = () => { const n = $('q').value === 'n', nw = !(L[$('v').value] || {}).src; $('q').disabled = nw; $('f').disabled = $('h').disabled = n && !nw; };
    const fill = () => { const o = L[$('v').value] || {}; $('q').value = o.off ? 'n' : 'v'; $('f').value = o.f || (o.src && o.src.f) || ''; $('h').value = o.h || ''; $('n').value = o.nota || ''; $('o').hidden = !o.ed; $('o').textContent = o.src ? 'Volver al schedule' : 'Quitar este viaje'; dis(); };
    const trips = k => {
      L = abierto.vuelo.L = Object.create(null); const p = per(), Mm = m.vuMap();
      if (p) {
        const h0 = hoyIso(), d0 = vDesde(c), a = addDays(d0 && d0 < h0 ? d0 : h0, -3);
        for (let i = 0, f = a; i < 75; i++, f = addDays(f, 1)) { const t = m.vTipo(p, f); if (!t) continue; const q = vId(p.nombre, t, f); L[q] = Mm[q] ? { ...Mm[q], ed: 1 } : { id: q, nombre: p.nombre, src: { f, t }, f, h: vHoja(p.ruta, t) || '' }; }
        for (const q in Mm) if (norm(Mm[q].nombre) === norm(p.nombre) && !L[q] && m.vuOK(Mm[q])) L[q] = { ...Mm[q], ed: 1 };
      }
      $('v').innerHTML = (p ? Object.values(L).sort((x, y) => String((x.src || x).f).localeCompare(String((y.src || y).f))).map(o => `<option value="${h(o.id)}">${h(o.ed ? m.vuTxt(o).join('  ⇒  ') : `${o.src.t === 'in' ? 'Ingreso' : 'Salida'} ${fmt(o.src.f)} · ${vRt(o.h)}`)}</option>`).join('') : '') + '<option value="__n">Agregar un viaje nuevo</option>';
      if (k && L[k]) $('v').value = k; fill();
    };
    $('p').addEventListener('change', () => trips()); $('v').addEventListener('change', fill); $('q').addEventListener('change', dis);
    trips(id);
  });
}
async function enviarVuelo(c, form, id, v, txt) {
  const bs = form ? [...form.querySelectorAll('button')] : []; bs.forEach(b => { b.disabled = true; });
  if (await enviar(c, 'Vuelo', txt, { k: 'vu', id, v })) { c.cerrar(); ok(c, 'Movimiento de viaje guardado', txt); c.pintar(); } else bs.forEach(b => { b.disabled = false; });
}

// --- Acciones propias --------------------------------------------------------------------------------
const el = id => document.getElementById(id);
const descargar = (nombre, texto, tipo) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo })); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
export const acciones = {
  // Fecha seleccionada y filtros
  fdia: (d, c) => { const f = addDays(selDe(c), +d.n); c.e.fecha = f === hoyIso() ? '' : f; c.pintar(); },
  fhoy: (d, c) => { c.e.fecha = ''; c.pintar(); },
  limpia: (d, c) => { MF.forEach(([k]) => { c.e['f_' + k] = ''; }); c.e.q = ''; c.e.pers = []; c.e.hotel = ''; c.pintar(); },   // (904)
  quitaPer: (d, c) => { c.e.pers = pers(c).filter(x => x !== d.n); c.pintar(); },
  entendido: (d, c) => { R.flash = null; c.pintar(); },
  si: (d, c) => { const f = R.confirma; R.confirma = null; c.cerrar(); if (f) f(); },
  // Modo edición y sesión (979-980)
  edita: async (d, c) => {
    if (R.editando) { R.editando = false; c.pintar(); return; }
    if (!R.sim && !R.online) { c.aviso('Para editar se necesita conexión con la base en línea.', true); return; }
    if (!(await login(c))) return;
    R.editando = true; c.pintar(); cargarCC(c, true);
  },
  salir: (d, c) => confirmar(c, 'Cambiar usuario', `¿Cerrar la sesión de ${editor()} en este computador?`, () => logout(), 'Cerrar sesión'),   // la edición y las cédulas las limpia schedule_base.js al salir, venga de donde venga
  sonido: (d, c) => { pone('sound', soundOn() ? '0' : '1'); if (soundOn()) chime(); c.pintar(); },   // (978)
  // Exportaciones
  xls: async (d, c) => { try { const n = await exportXlsx(M(c)); c.aviso(`Excel generado · ${cuenta(n, 'persona', 'personas')}`); } catch (e) { c.aviso(e.message || 'No se pudo generar el Excel', true); } },
  csv: (d, c) => {   // (1038)
    const m = M(c); m.applyNP(); const ps = m.DATA.personas.slice(), n = new Map(ps.map((p, i) => [p, i + 1])), cc = m.HASCC();
    descargarCSV(`SCHEDULE ATIP 12x9 (con cambios) ${hoyIso()}`, [['#', p => n.get(p)], ['FUNCIONARIO', p => p.nombre], ['HABITACION', p => habActual(m, p)], ...(cc ? [['CC', p => p.cc]] : []), ['RUTA', p => p.ruta], ['ESPEC', p => p.esp], ['CARGO', p => p.cargo], ['TURNO', p => p.turno], ['AREA', p => p.area],
      ...m.DATA.fechas.map(f => { const dd = parseIso(f); return [`${dd.getDate()}-${MES[dd.getMonth()]}-${String(dd.getFullYear()).slice(2)}`, p => m.code(p, f)]; })], ps);
    c.aviso(`CSV generado · ${cuenta(ps.length, 'persona', 'personas')}`);
  },
  json: (d, c) => { descargar(`schedule_cambios_${hoyIso()}.json`, JSON.stringify({ app: 'schedATIP', exportado: new Date().toISOString(), por: editor(), edits: M(c).ED }, null, 1), 'application/json'); },   // (989)
  // Calendario
  calmov: (d, c) => {
    const id = d.g, k = id === 'hab' ? 'hrango' : 'rango', modo = modoDe(c, k), sel = selDe(c), F = id === 'hab' ? M(c).DATA.hab.fechas : M(c).DATA.fechas, ini = ventanaDias(c, F, sel, modo, id).dias[0];
    c.e.win = { ...(c.e.win || {}), [id]: { sel, modo, ini: addDays(ini, (modo === '13' ? 42 : 21) * +d.n) } }; if (c.e.scr) delete c.e.scr[id]; c.pintar();
  },
  selx: (d, c) => { selC(c).clear(); c.pintar(); },
  // (738, setCell) Cambiar el código de un día y, si se pide, de los siguientes.
  pcod: async (d, c) => {
    const m = M(c), { nombre, f } = abierto.celda || {}, p = m.DATA.personas.find(x => x.nombre === nombre); if (!p) return;
    const v = d.v || '', rep = Math.max(0, Math.min(30, +(el('sch-rep') || {}).value || 0)), cambios = [], ch = [];
    for (let i = 0; i <= rep; i++) {
      const dd = addDays(f, i); if (m.idx[dd] === undefined) continue; const old = m.code(p, dd);
      const nc = v === '__orig' ? null : v, nw = nc === null ? m.baseCode(p, dd) : nc;
      if (old !== nw || (nc === null && m.isOv(nombre, dd))) { cambios.push({ nombre, fecha: dd, code: nc }); if (old !== nw) ch.push(`${fmt(dd)}: ${old || '–'} → ${nw || '–'}`); }
    }
    c.cerrar(); if (!cambios.length) return;
    const txt = `${nombre} · ${ch.join(' · ') || 'restaurado al original'}`;
    if (await enviar(c, 'Turno', txt, { k: 'ov', cambios })) ok(c, 'Movimiento registrado', txt);
    c.pintar();
  },
  // (970, setBulk) Cambio masivo de las casillas seleccionadas.
  masivo: (d, c) => {
    const m = M(c), SEL = selC(c), v = d.v || '', cambios = [], porP = new Map();
    [...SEL].forEach(k => {
      const [nombre, f] = splitKey(k), p = m.DATA.personas.find(x => x.nombre === nombre); if (!p || m.idx[f] === undefined) return;
      const old = m.code(p, f), nc = v === '__orig' ? null : v, nw = nc === null ? m.baseCode(p, f) : nc;
      if (old !== nw || (nc === null && m.isOv(nombre, f))) { cambios.push({ nombre, fecha: f, code: nc }); (porP.get(nombre) || porP.set(nombre, []).get(nombre)).push(f); }
    });
    if (!cambios.length) { SEL.clear(); c.pintar(); c.aviso('Las casillas ya tenían ese código.', true); return; }
    const dest = v === '__orig' ? 'original del schedule' : (v || 'vacío') + (CODES[v] ? ' (' + CODES[v].l + ')' : '');
    const txt = [...porP].map(([nm, fs]) => { fs.sort(); return `${nm} · ${fs.length === 1 ? fmt(fs[0]) : fmt(fs[0]) + ' a ' + fmt(fs[fs.length - 1])} (${fs.length} día${fs.length > 1 ? 's' : ''})`; }).join(' | ') + ` → ${dest}`;
    confirmar(c, 'Cambio masivo', `¿Cambiar ${cambios.length} casilla(s) de ${porP.size} persona(s) a: ${dest}?`, async () => {
      if (await enviar(c, 'Turno', txt, { k: 'ov', cambios })) { ok(c, 'Cambio masivo registrado', txt); SEL.clear(); }
      c.pintar();
    }, 'Cambiar');
  },
  // Habitaciones
  mover: (d, c) => abrirMover(c, d.n),
  // (752, doMove) Traslado; con destino vacío, la persona queda sin hotel.
  moverA: async (d, c) => {
    const m = M(c), sel = selDe(c), n = (abierto.mover || {}).n, o = m.DATA.hab.filas.find(x => norm(x.nombre) === n); if (!o) return;
    const desde = (el('sch-mvd') || {}).value || sel, de = m.keyAt(o, desde), to = d.k || '';
    c.cerrar(); if (de === to) return;
    const mv = { n, nombre: o.nombre, de, a: to, desde, por: editor() || 'sin nombre', ts: new Date().toISOString() };
    const L = k => k ? k.replace('|', ' · ') : 'sin hotel';
    const txt = `${o.nombre} · de ${L(de)} a ${L(to)} desde ${fmt(desde)}`;
    if (await enviar(c, 'Habitación', txt, { k: 'mv', mv })) ok(c, to ? 'Traslado registrado' : 'Persona retirada del hotel', `${o.nombre} → ${L(to)} desde ${fmt(desde)}`);
    c.pintar();
  },
  hnueva: (d, c) => formHab(c, 'add', ''),
  hedita: (d, c) => formHab(c, 'ren', d.k),
  // (769 newRoom · 772 editRoom)
  fhab: async (d, c, form) => {
    const m = M(c), hv = form.elements.hotel.value.trim().toUpperCase().replace(/\s+/g, ' '), b = normHab(form.elements.hab.value);
    if (!hv || !b) return err(form, 'Escriba el hotel y la habitación.');
    const k = hv + '|' + b, key = d.key;
    if (d.modo === 'ren') {
      if (k === key) { c.cerrar(); return; }
      if (m.roomExists(k)) return err(form, `${kL(k)} ya existe. Para juntar personas use el traslado.`);
      c.cerrar();
      if (await enviar(c, 'Hotel', `Habitación ${kL(key)} → ${kL(k)}`, { k: 'rm', op: 'ren', de: key, a: k })) ok(c, 'Habitación cambiada', `${kL(key)} → ${kL(k)}`);
    } else {
      if (m.roomExists(k)) return err(form, `${kL(k)} ya existe.`);
      c.cerrar();
      if (await enviar(c, 'Hotel', `Nueva habitación ${kL(k)}`, { k: 'rm', op: 'add', key: k })) ok(c, 'Habitación agregada', kL(k));
    }
    c.pintar();
  },
  hren: (d, c) => formHotel(c),
  // (778, renHotel)
  fhren: async (d, c, form) => {
    const hs = M(c).hotelesAll(), de = form.elements.de.value, a = form.elements.a.value.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!a || a === de) return;
    if (hs.includes(a)) return err(form, 'Ya existe un hotel con ese nombre.');
    c.cerrar();
    if (await enviar(c, 'Hotel', `Hotel ${de} → ${a}`, { k: 'rm', op: 'renh', de, a })) { if (c.e.hotel === de) c.e.hotel = a; ok(c, 'Hotel renombrado', `${de} → ${a}`); }
    c.pintar();
  },
  // (781, delRoom) Solo si nadie está asignado desde la fecha seleccionada.
  hquita: (d, c) => {
    const m = M(c), key = d.k, occ = m.occupantsFrom(key, selDe(c));
    if (occ.length) { informar(c, `No se puede quitar ${habTxt(key)}`, `Tiene asignado(s) a ${occ.map(nombreP).join(', ')}. Primero trasládelos o quítelos del hotel.`); return; }
    confirmar(c, `Quitar ${habTxt(key)}`, 'Si es la última del hotel, el hotel también sale de la lista.', async () => {
      if (await enviar(c, 'Hotel', `Habitación quitada ${kL(key)}`, { k: 'rm', op: 'del', key })) ok(c, 'Habitación quitada', kL(key));
      c.pintar();
    }, 'Quitar');
  },
  hasg: (d, c) => abrirAsignar(c, d.k),
  // (790, doAsg) Si la persona ya tenía fila en habitaciones es un traslado desde «sin hotel»; si no, una asignación nueva.
  asgA: async (d, c) => {
    const m = M(c), key = (abierto.asignar || {}).key, nombre = d.n; if (!key || !nombre) return;
    const desde = (el('sch-asd') || {}).value || selDe(c), t = String((el('sch-ast') || {}).value || '').trim();
    c.cerrar();
    const o = m.DATA.hab.filas.find(x => norm(x.nombre) === norm(nombre)), txt = `${nombre} · asignado a ${kL(key)} desde ${fmt(desde)}`;
    const hecho = o ? await enviar(c, 'Habitación', txt, { k: 'mv', mv: { n: norm(nombre), nombre, de: '', a: key, desde, por: editor() || 'sin nombre', ts: new Date().toISOString() } })
      : await enviar(c, 'Hotel', txt, { k: 'rm', op: 'asg', nombre, key, t, desde });
    if (hecho) ok(c, 'Persona asignada', txt);
    c.pintar();
  },
  // Personas
  pnueva: (d, c) => formPersona(c),
  // (931) Persona nueva y, si hay programación, un segundo movimiento con todos sus días.
  fpersona: async (d, c, form) => {
    const m = M(c), E = form.elements, nombre = E.nombre.value.trim().toUpperCase().replace(/\s+/g, ' ');
    if (nombre.length < 5) return err(form, 'Escriba el nombre completo.');
    if (m.PN[norm(nombre)]) return err(form, 'Esa persona ya está en el schedule.');
    if (E.hotel.value && !E.hab.value) return err(form, 'Escoja la habitación o deje el hotel vacío.');
    const g = E.prog.value, cambios = m.progDias(g, E.desde.value).map(x => ({ nombre, ...x }));
    if (g && !cambios.length) return err(form, 'Escoja el primer día, o deje la programación en «Sin programar».');
    const dq = E.desp.value.trim(), dp = dq ? m.PN[norm(dq)] : null;
    if (dq && !dp) return err(form, 'En «Ubicar después de» escoja un nombre de la lista o déjelo vacío.');
    const np = { nombre, desp: dp ? dp.nombre : '', esp: E.esp.value.trim(), cargo: E.cargo.value.trim(), area: E.area.value.trim().toUpperCase(), turno: E.turno.value.trim(), ruta: E.ruta.value.trim(), hotel: E.hotel.value, hab: E.hab.value };
    const txt = `Nueva persona: ${nombre}${np.esp ? ' · ' + np.esp : ''}${np.area ? ' · ' + np.area : ''}${np.hotel ? ' · ' + np.hotel + ' ' + np.hab : ''}`;
    c.cerrar();
    if (await enviar(c, 'Persona', txt, { k: 'np', p: np })) {
      m.applyNP(); let nota = 'Asígnele los días en Calendario.';
      if (cambios.length) {
        const t2 = `${nombre} · ${fmt(cambios[0].fecha)} a ${fmt(cambios[cambios.length - 1].fecha)} (${cambios.length} días) → ${g === '12x9' ? 'turno 12x9' : 'remoto'}`;
        nota = await enviar(c, 'Turno', t2, { k: 'ov', cambios }) ? t2 : 'La persona quedó agregada pero sin los días: asígnelos en Calendario.';
      }
      ok(c, 'Persona agregada', nota); c.e.q = nombre; c.e.tab = 'cal';
    }
    c.pintar();
  },
  // Vuelos
  vsem: (d, c) => { c.e.vh = addDays(vDesde(c), +d.n * 7 - 1); c.pintar(); },   // (1135)
  vdir: (d, c) => { c.e.vf = d.v && c.e.vf !== d.v ? d.v : ''; c.pintar(); },   // (1141)
  vclave: async (d, c) => { if (!R.online) { c.aviso('Para ver cédulas y correos se necesita conexión con la base en línea.', true); return; } await cargarCC(c, true); c.pintar(); },
  vform: (d, c) => { if (sinPermiso()) c.aviso(sinPermiso(), true); else abrirVuelo(c, d.id || ''); },
  // (1164) Guardar un movimiento de viaje.
  fvuelo: (d, c, form) => {
    const m = M(c), E = form.elements, V = abierto.vuelo, L = V.L, p = m.PN[norm(E.p.value)]; if (!p) return err(form, 'Elija una persona de la lista.');
    const o = L[E.v.value], src = o && o.src || null, off = !!src && E.q.value === 'n', f = E.f.value, hj = E.h.value, nota = E.n.value.trim();
    if (!off && (!f || !hj)) return err(form, 'Falta la fecha o la ruta del viaje.');
    if (!off && src && vDir(hj) !== src.t && V.aviso !== hj + f) { V.aviso = hj + f; return err(form, `Este viaje es ${src.t === 'in' ? 'un ingreso' : 'una salida'} y la ruta elegida es ${vDir(hj) === 'in' ? 'de ingreso' : 'de salida'}. Pulse Guardar otra vez para dejarlo así.`); }
    const id = o ? o.id : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!off) {
      const Mm = m.vuMap(), dup = Object.values(Mm).some(x => x.id !== id && !x.off && m.vuOK(x) && norm(x.nombre) === norm(p.nombre) && x.f === f && x.h === hj) || Object.values(L).some(x => x.id !== id && !x.ed && x.f === f && x.h === hj);
      if (dup) return err(form, 'Esa persona ya tiene ese mismo viaje ese día.');
    }
    const v = { id, nombre: p.nombre, src, nota, por: editor() }; if (off) v.off = 1; else { v.f = f; v.h = hj; }
    const [a, b] = m.vuTxt(v);
    enviarVuelo(c, form, id, v, `${p.nombre} · ${a} ⇒ ${b}${nota ? ' · ' + nota : ''}`);
  },
  // (1163) Deshacer la edición de un viaje: vuelve al schedule o, si era un viaje agregado, se quita.
  vvolver: (d, c, boton_) => {
    const m = M(c), form = boton_.closest('form'), o = abierto.vuelo && abierto.vuelo.L[form.elements.v.value];
    if (o) enviarVuelo(c, form, o.id, null, `${o.nombre} · ${o.src ? 'vuelve al schedule: ' + m.vuTxt(o)[0] : 'se quita el viaje ' + m.vuTxt(o)[1]}`);
  },
  // (1107) Excel de la solicitud: no se descarga si falta la cédula de alguien o el correo de alguien que va en avión.
  vxls: async (d, c) => {
    const { out, d1, d2 } = vCalc(c), on = out.filter(x => !VS().off[x.key]);
    if (!on.length) { c.aviso('No hay vuelos en la solicitud para ese rango.', true); return; }
    if (!R.ccOK) { await cargarCC(c, true); c.pintar(); }
    const falt = [...new Map(on.filter(vFaltan).map(x => [norm(x.p.nombre), x.p])).values()];
    if (falt.length) { c.aviso(`No se puede descargar: faltan datos obligatorios de ${falt.length} pasajero(s).`, true); return; }
    try { await vExport(on, d1, d2); } catch (e) { c.aviso(e.message || 'No se pudo generar el Excel', true); return; }
    c.aviso(`Solicitud de vuelo generada · ${on.length} vuelo(s) de ${new Set(on.map(x => x.p.nombre)).size} pasajero(s)`);
  },
  // Avisos y movimientos
  vistos: (d, c) => { pone('seen', new Date().toISOString()); c.pintar(); },   // (984)
  probar: () => chime(),
  ahora: () => fire(AV[0], true),
  notif: (d, c) => { if (typeof Notification === 'undefined') { c.aviso('Este navegador no tiene notificaciones.', true); return; } Notification.requestPermission().then(p => c.aviso(p === 'granted' ? 'Notificaciones permitidas.' : 'No se permitieron las notificaciones.', p !== 'granted')); },
  limpiaAv: (d, c) => confirmar(c, 'Limpiar avisos de hoy', 'Se borra la lista de avisos de hoy en este computador.', () => { quita('log.' + hoyIso()); c.pintar(); }, 'Limpiar'),
  // (985-987) Borrar movimientos: solo el administrador, en edición.
  borraSel: (d, c) => borrar(c, [...document.querySelectorAll('#vista .mvck:checked')].map(x => +x.value), 'seleccionados'),
  borraT: (d, c) => borrar(c, M(c).ED.log.filter(l => l.tipo !== 'Habitación' && l.id).map(l => l.id), 'de schedule (turnos y personas)'),
  borraH: (d, c) => borrar(c, M(c).ED.log.filter(l => l.tipo === 'Habitación' && l.id).map(l => l.id), 'de hoteles (traslados)'),
};
function borrar(c, ids, desc) {
  if (!R.sim && !R.online) { c.aviso('Para borrar movimientos se necesita conexión con la base en línea.', true); return; }
  if (!ids.length) { c.aviso('No hay movimientos para borrar.', true); return; }
  confirmar(c, 'Borrar movimientos', `¿Borrar ${ids.length} movimiento(s) ${desc}? Se deshacen los cambios que hicieron (turnos, traslados o personas agregadas) para todo el equipo. No se puede recuperar.`, async () => { await borrarMovimientos(c, ids); c.pintar(); }, 'Borrar');
}

// --- Con el DOM ya pintado --------------------------------------------------------------------------
let ancla = null, arrastre = null, unaVez = false;
// Selección de casillas (961-968): clic, arrastre, Ctrl+clic y Mayús+clic. Solo cambia las clases y la barra de sumas; no repinta la pantalla.
function seleccion(c, g, spec, rango) {
  const SEL = selC(c), nf = spec.fijas.length;
  const pos = td => { const tr = td.parentElement, [a] = rango(); if (!tr || tr.dataset.r === undefined || td.classList.contains('fi') || td.classList.contains('sp')) return null; return { r: +tr.dataset.r, i: td.cellIndex - nf - (a > 0 ? 1 : 0) + a }; };
  const clave = q => spec.filas[q.r].p.nombre + '|' + spec.dias[q.i];
  const rect = (p, q) => { const out = []; for (let r = Math.min(p.r, q.r); r <= Math.max(p.r, q.r); r++) for (let i = Math.min(p.i, q.i); i <= Math.max(p.i, q.i); i++) out.push(clave({ r, i })); return out; };
  const pinta = () => {
    const [a, b] = rango(), d0 = nf + (a > 0 ? 1 : 0);
    g.querySelectorAll('tbody tr').forEach(tr => { const nm = spec.filas[+tr.dataset.r].p.nombre; for (let i = a; i < b; i++) { const td = tr.cells[d0 + i - a]; if (td) td.classList.toggle('sel', SEL.has(nm + '|' + spec.dias[i])); } });
    const barraS = el('sch-sel'); if (barraS) { barraS.innerHTML = selHtml(c); barraS.hidden = !SEL.size; }
  };
  g.addEventListener('mousedown', ev => {
    if (ev.button !== 0) return; const td = ev.target.closest('td'), p = td && g.contains(td) ? pos(td) : null; if (!p) return; ev.preventDefault();
    if (ev.ctrlKey || ev.metaKey) { const k = clave(p); if (SEL.has(k)) SEL.delete(k); else SEL.add(k); ancla = k; pinta(); return; }
    if (ev.shiftKey && ancla) { const [nm, f] = splitKey(ancla), q = { r: spec.filas.findIndex(x => x.p.nombre === nm), i: spec.dias.indexOf(f) }; if (q.r >= 0 && q.i >= 0) { rect(q, p).forEach(k => SEL.add(k)); pinta(); return; } }
    R.arrastre = true;   // mientras se arrastra, la pantalla no se repinta
    arrastre = { a: p, u: p, movido: false, fin() {
      ancla = clave(p);
      if (this.movido) return;
      // Clic sin arrastrar: en edición abre la casilla; si no, deja seleccionada solo esa.
      SEL.clear();
      if (editando(c)) { pinta(); abrirCelda(c, spec.filas[p.r].p.nombre, spec.dias[p.i]); } else { SEL.add(clave(p)); pinta(); }
    } };
  });
  g.addEventListener('mouseover', ev => {
    if (!arrastre) return; const td = ev.target.closest('td'), p = td && g.contains(td) ? pos(td) : null; if (!p) return;
    if (p.r !== arrastre.a.r || p.i !== arrastre.a.i) arrastre.movido = true;
    if (!arrastre.movido || (p.r === arrastre.u.r && p.i === arrastre.u.i)) return;
    arrastre.u = p; SEL.clear(); rect(arrastre.a, p).forEach(k => SEL.add(k)); pinta();
  });
}
// Cada rejilla: repone o fija el desplazamiento, pinta por tramos si es «Todo», da los rótulos al pasar y, en el calendario, la selección.
function rejillas(c, raiz) {
  const mem = c.e.scr || (c.e.scr = {});
  raiz.querySelectorAll('.sch-g').forEach(g => {
    const id = g.dataset.g, spec = id === 'cal' ? especCal(c) : especHab(c), k = `${spec.sel}|${spec.modo}|${spec.dias[0]}`, tb = g.querySelector('tbody'), n = spec.dias.length, nf = spec.fijas.length;
    let a = +g.dataset.ia, b = +g.dataset.ib;
    const ajusta = () => {
      if (!spec.virtual) return;
      const i0 = Math.max(0, Math.floor(g.scrollLeft / CW)), i1 = Math.min(n, i0 + Math.ceil(Math.max(0, g.clientWidth - spec.fijo) / CW) + 1);
      if ((i0 < a && a > 0) || (i1 > b && b < n)) { a = Math.max(0, i0 - 45); b = Math.min(n, i1 + 45); tb.innerHTML = cuerpoRejilla(spec, a, b); g.dataset.ia = a; g.dataset.ib = b; }
    };
    const m0 = mem[id];
    if (m0 && m0.k === k) { g.scrollLeft = m0.x; g.scrollTop = m0.y; } else if (spec.selIdx >= 0) g.scrollLeft = Math.max(0, (spec.selIdx - 7) * CW);   // (654) al cambiar de fecha salta a ella, con 7 días antes
    ajusta();
    const guarda = () => { mem[id] = { k, x: g.scrollLeft, y: g.scrollTop }; };
    guarda();
    g.addEventListener('scroll', () => { guarda(); ajusta(); }, { passive: true });
    g.addEventListener('pointerover', ev => {   // el rótulo de cada casilla se calcula al pasar, no al pintar
      const td = ev.target.closest('td'); if (!td || td.dataset.tip !== undefined || td.classList.contains('fi') || td.classList.contains('sp')) return;
      const tr = td.parentElement, f = tr && tr.dataset.r !== undefined ? spec.filas[+tr.dataset.r] : null, i = td.cellIndex - nf - (a > 0 ? 1 : 0) + a;
      if (f && i >= 0 && i < n) td.dataset.tip = f.tip(i);
    });
    if (id === 'cal') seleccion(c, g, spec, () => [a, b]);
  });
}
// Lo que cambia en la página sin pasar por el armazón: listas y casillas propias.
function cambio(ev, c) {
  const x = ev.target, m = M(c), vs = VS();
  if (x.matches('select[data-sch=per]')) { if (x.value) { c.e.pers = [...pers(c), x.value]; c.pintar(); } }
  else if (x.matches('input[data-vk]')) { if (x.checked) delete vs.off[x.dataset.vk]; else vs.off[x.dataset.vk] = 1; vSave(); c.pintar(); }   // (1136) pasajeros desmarcados: se guarda en este navegador
  else if (x.matches('input[data-vfd]')) {   // (1138) cédula escrita a mano: solo en memoria
    const v = x.value.trim().replace(/[\s.,]/g, ''); if (!v) return;
    if (!/^\d{5,11}$/.test(v)) { c.aviso('La cédula debe tener solo números (5 a 11 dígitos).', true); return; }
    R.docMano[norm(x.dataset.vfd)] = v; c.pintar();
  } else if (x.matches('input[data-vfm]')) {   // (1139) correo escrito a mano: se guarda en este navegador
    const v = x.value.trim(); if (!v) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { c.aviso('Revise el correo: ' + v, true); return; }
    vs.mail[norm(x.dataset.vfm)] = v; vSave(); c.pintar();
  } else if (x.matches('[data-vc]')) { vs.cfg[x.dataset.vc] = x.value.trim(); vSave(); }   // (1176) datos fijos de la solicitud
  else if (x.matches('input[data-avon], input[data-avt]')) {   // (838) horarios de los avisos
    const cf = leeJ('cfg', {}), id = x.dataset.avon || x.dataset.avt; cf[id] = cf[id] || {}; if (x.dataset.avon) cf[id].on = x.checked; else cf[id].t = x.value; pone('cfg', JSON.stringify(cf)); c.pintar();
  } else if (x.matches('input[data-varch]')) {   // (1178) solicitud anterior
    const f = x.files && x.files[0]; x.value = ''; if (!f) return;
    leerSolicitud(f).then(r => { c.aviso(`Solicitud anterior leída · ${r.correos} correo(s) y ${r.cedulas} cédula(s)`); c.pintar(); }).catch(e => c.aviso('No se pudo leer el archivo: ' + (e.message || e), true));
  }
  void m;
}
// Estado inicial de prueba, solo en simulación: nuevo.html?sinbase=1&sim=1&e=abre:edita;celda|3|2026-12-28#equipo/schedule
// Las personas y habitaciones se nombran por su posición (#) para no escribir nombres en la dirección.
const PRUEBA = {
  edita: c => { R.editando = true; c.pintar(); },
  persona: (c, i) => c.dialogo(...(r => [r.html || r, r.clase])(ficha({ tipo: 'persona', id: M(c).sortP(M(c).DATA.personas)[+i || 0].nombre }, c))),
  grupo: (c, g) => c.dialogo(...(r => [r.html, r.clase])(ficha({ tipo: 'grupo', id: g || 'encampo' }, c))),
  hl: (c, k) => c.dialogo(...(r => [r.html, r.clase])(ficha({ tipo: 'hl', id: k || 'hocc' }, c))),
  hab: (c, i) => c.dialogo(...(r => [r.html, r.clase])(ficha({ tipo: 'hab', id: M(c).roomList()[+i || 0].key }, c))),
  celda: (c, x) => { const [i, f] = String(x).split('|'); abrirCelda(c, M(c).sortP(M(c).DATA.personas)[+i || 0].nombre, f || hoyIso()); },
  sel: (c, x) => { const [i, j, f, n] = String(x).split('|'), ps = M(c).sortP(M(c).DATA.personas); for (let r = +i; r <= +j; r++) for (let k = 0; k < (+n || 5); k++) selC(c).add(ps[r].nombre + '|' + addDays(f || hoyIso(), k)); c.pintar(); },
  mover: (c, i) => abrirMover(c, norm(M(c).DATA.hab.filas.filter(o => o.nombre)[+i || 0].nombre)),
  hnueva: c => formHab(c, 'add', ''), hedita: (c, i) => formHab(c, 'ren', M(c).roomList()[+i || 0].key), hren: c => formHotel(c),
  hasg: (c, i) => abrirAsignar(c, M(c).roomList()[+i || 0].key), hquita: (c, i) => acciones.hquita({ k: M(c).roomList()[+i || 0].key }, c),
  pnueva: c => formPersona(c), vform: c => abrirVuelo(c, ''),
  cod: (c, x) => { const [i, f, v] = String(x).split('|'); abierto.celda = { nombre: M(c).sortP(M(c).DATA.personas)[+i || 0].nombre, f: f || hoyIso() }; acciones.pcod({ v: v || 'V' }, c); },
  aviso: () => fire(AV[0], true),
};
export function despues(c, raizVista) {
  arrancar(c);
  if (!unaVez) {
    unaVez = true;
    document.addEventListener('mouseup', () => { if (!arrastre) return; const d = arrastre; arrastre = null; R.arrastre = false; d.fin(); if (R.pendiente) { R.pendiente = false; repintar(); } });
    const d = el('dlg');
    if (d) d.addEventListener('close', () => { if (d.open) return; R.confirma = null; if (R.c) R.c.e.dlg = null; });
  }
  const raiz = raizVista.querySelector('.sch'); if (!raiz) return;
  raiz.addEventListener('change', ev => cambio(ev, c));
  raiz.addEventListener('input', ev => {   // (903) buscar por cédula: si aún no están cargadas, pide la clave una sola vez
    if (ev.target.id !== 'sch-q') return; const dg = ev.target.value.replace(/[\s.,]/g, '');
    if (/^\d{4,}$/.test(dg) && !M(c).HASCC() && !R.ccAsk && R.online) { R.ccAsk = true; cargarCC(c, true); }
  });
  rejillas(c, raiz);
  // Una ventana de consulta abierta se refresca con lo último (filtros de su tabla, movimientos nuevos); un formulario no se toca.
  const d = el('dlg');
  if (d && d.open && c.e.dlg) {
    const act = document.activeElement, id = act && d.contains(act) ? act.id : '', cur = id && act.selectionStart != null ? [act.selectionStart, act.selectionEnd] : null, y = d.scrollTop, r = ficha(c.e.dlg, c);
    if (r) { c.dialogo(r.html || r, r.clase); d.scrollTop = y; const e2 = id && el(id); if (e2) { e2.focus({ preventScroll: true }); if (cur) try { e2.setSelectionRange(...cur); } catch (e) { /* no es de texto */ } } }
  }
  if (R.sim && c.e.abre && !R.probado) { R.probado = true; String(c.e.abre).split(';').forEach(x => { const i = x.indexOf('|'), k = i < 0 ? x : x.slice(0, i); if (PRUEBA[k]) PRUEBA[k](c, i < 0 ? '' : x.slice(i + 1)); }); }
}
