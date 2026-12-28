// Inventarios: dónde está la plata en bodega, cuál está quieta (sobrante de proyecto) y qué cambió desde el corte anterior. Módulos M3, M4 y M5. Lee DATA, PREV y EVOL de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/07_inventarios.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, fechaCorta, mesCorto, plural, porc, millones, suma, pon, abre, boton, MESES } from '../comun.js';

export const estilos = true;
const T = 'inv', TM = 'inv-mov', SIN = '(sin dato)', GRP1 = "TRONCALES Y PAD'S";
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const ALM = { PROYECTOS: 'Proyectos', 'SOBRANTE PROYECT': 'Sobrante proyecto', 'Otros equi Activ': 'Otros equipos / activos' };
export const C1 = { CLUSTER: 'Clúster', 'ESTACION CENTAUROS - EP1': 'Estación Centauros · EP1', [GRP1]: 'Troncales y PAD', "PAD'S DE INYECCION": 'PAD de inyección', 'TRONCALES MECANICAS': 'Troncales mecánicas', 'TRONCALES ELECTRICAS': 'Troncales eléctricas' };
export const UMB = { M: 'metros', UN: 'unidades', KIT: 'kits', TF: 'tramos', SK: 'skids', JT: 'juegos', SET: 'sets' };
export const ORIGEN = { J: 'tabla J. Lozano', B: 'buzón' };
export const MOV = {
  nuevo: ['Entraron', 'mas', 'Valor y cantidad anteriores en cero'], salio: ['Salieron', 'x', 'Valor y cantidad actuales en cero'],
  sube: ['Subieron de valor', 'arriba', 'Valor actual mayor que el anterior'], baja: ['Bajaron de valor', 'abajo', 'Valor actual menor que el anterior'], otro: ['Otro cambio', 'reinicio', 'Cambió sin entrar, salir, subir ni bajar de valor'],
};
export const modN = m => `Módulo ${String(m).replace(/^M/, '')}`, almN = a => ALM[a] || a || SIN, c1N = x => C1[x] || x, umbN = u => UMB[u] || u;
export const esSobrante = a => String(a || '').toUpperCase().startsWith('SOBRANTE');
// Un texto escrito todo en mayúsculas se muestra en frase normal; se conservan las siglas y lo que lleva números. «NC. ELECTRICO» → Electrico.
const SIGLAS = new Set('KVA KV KW HP UPS CCP EP PAD FWKO SKIM CCM CRU CCO PVC HDPE LED RTU PLC CASE CUMA EMBR WN'.split(' '));
const nombre = t => { const s = String(t ?? '').replace(/^NC\.\s*/, '').trim(); if (!s || s !== s.toUpperCase() || s === SIN) return s;
  const x = s.split(/(\s+)/).map(w => /[\d_\/]/.test(w) || SIGLAS.has(w.replace(/[^A-ZÁÉÍÓÚÑ]/g, '')) ? w : w.toLowerCase()).join(''); return x[0].toUpperCase() + x.slice(1); };
// El tipo de SAP llega cortado y sin tildes: aquí va completo.
const TIPO = { 'NC. ELECTRICO': 'Eléctrico', 'NC. PRODUCCION': 'Producción', 'NC. TUBERIAS': 'Tuberías', 'NC. VALVULAS Y ACCES': 'Válvulas y accesorios', 'NC. INSTRUMENTOS/ELE': 'Instrumentos', 'NC. MECANICA': 'Mecánica', 'NC. FERRETERIA Y CON': 'Ferretería', 'NC. SEGURIDAD Y CONT': 'Seguridad', 'NC. AGOTAR EXISTENCI': 'Agotar existencias', 'NC. TRANSFER. CALOR(': 'Transferencia de calor' };
const tipoN = t => TIPO[t] || nombre(t), MOV1 = { nuevo: 'Entró', salio: 'Salió', sube: 'Subió de valor', baja: 'Bajó de valor', otro: 'Otro cambio' };
const items_ = n => plural(n, 'ítem', 'ítems');
const v = r => r.valor;
// Pesos: completos, en corto con el completo al pasar el cursor, y con signo.
const pesos = n => `$ ${num(Math.round(n || 0))}`;
const corto = (n, d = 1) => `<span data-tip="${pesos(n)}">${millones(n || 0, d)}</span>`;
const conSigno = (n, f = millones) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${f(Math.abs(n))}`;
const variacion = (dif, base) => base && Math.abs(dif / base) >= .0005 ? ` (${conSigno(100 * dif / base, y => num(y, 1))} %)` : '';
// «20 de diciembre de 2026» → 20 dic 2026
export const fechaDe = s => { const m = String(s || '').match(/(\d{1,2}) de (\w+) de (\d{4})/), i = m ? MESL.findIndex(x => x.toLowerCase() === m[2].toLowerCase()) : -1; return i < 0 ? String(s || '') : fechaCorta(`${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`); };
const diaMes = iso => `${+iso.slice(8, 10)} ${MESES[+iso.slice(5, 7) - 1]}`;
const diam = r => r.diam && r.diam !== '0' ? r.diam : '';

export async function cargar({ texto: leer, constante, tablero }) {
  const html = await leer(tablero.href), D = constante(html, 'DATA'), opc = n => { try { return constante(html, n); } catch (e) { return null; } };
  const prev = opc('PREV'), evol = opc('EVOL') || {};
  // De mayor a menor valor: es el orden del Pareto, de las listas y de la tabla.
  const items = [...D.items].sort((a, b) => (b.valor || 0) - (a.valor || 0));
  items.forEach((r, i) => {
    r.i = i; r.valor = r.valor || 0; r.cantidad = r.cantidad || 0; r.um = String(r.umb || '').toUpperCase();
    // Lo que no trae dato queda en su propio grupo, para poder filtrarlo.
    r.alm = r.denom_alm || SIN; r.c1 = r.clas1 || SIN; r.c1g = !r.clas1 ? SIN : r.clas1 === 'CLUSTER' || r.clas1 === 'ESTACION CENTAUROS - EP1' ? r.clas1 : GRP1;
    r.c2 = r.clas2 || SIN; r.sis = r.sistema || SIN; r.tp = r.tipo || SIN; r.tb = r.texto_breve || SIN;
  });
  const mods = [...new Set(items.map(r => r.mod))].sort();
  // Los movimientos se clasifican aquí, sobre la misma lista que muestra la tabla: indicadores y tabla salen de ella.
  const clase = m => !m.v0 && !m.q0 ? 'nuevo' : !m.v1 && !m.q1 ? 'salio' : m.v1 > m.v0 && m.v0 > 0 ? 'sube' : m.v1 < m.v0 && m.v1 > 0 ? 'baja' : 'otro';
  const movs = ((prev && prev.movs && prev.movs.top) || []).map((m, i) => ({ ...m, i, v0: m.v0 || 0, v1: m.v1 || 0, q0: m.q0 || 0, q1: m.q1 || 0, tipo: clase(m), dif: (m.v1 || 0) - (m.v0 || 0) }));
  const equipos = (D.equipos || []).map(e => ({ ...e, valor: e.valor || 0, est: /^GAR/i.test(e.estado || '') ? 'Garantía' : /^DISC/i.test(e.estado || '') ? 'Discrepancia' : e.estado || 'Sin estado' }))
    .sort((a, b) => b.est.localeCompare(a.est, 'es') || b.valor - a.valor);
  const punto = p => ({ ...p, f: p.f || String(p.dl || '').split('/').reverse().join('-'), total: mods.reduce((t, m) => t + (p[m] || 0), 0) });
  return { ...D, items, mods, equipos, prev, movs, total: suma(items, v), corte: prev && prev.corte_act ? fechaDe(prev.corte_act) : fechaCorta(D.today),
    archivos: [...new Set(Object.values(D.fuentes || {}).filter(Boolean))], evol: { mensual: (evol.mensual || []).map(punto), cortes: (evol.cortes || []).map(punto) } };
}

const generado = D => D.generated_at ? `${fechaCorta(String(D.generated_at).slice(0, 10))} ${String(D.generated_at).slice(11, 16)}` : '';
export const cabecera = c => {
  const D = c.D, fuente = (D.prev && D.prev.fuente_act) || '', arch = D.archivos.join(' · ');
  return `<span class="eti">${ico('reloj')}Corte ${h(D.corte)}</span>${arch || fuente ? `<span class="eti inv-arch" data-tip="${h([arch && fuente, generado(D) && `datos generados el ${generado(D)}`].filter(Boolean).join(' · '))}">${ico('doc')}<span>${h(arch || fuente)}</span></span>` : ''}`;
};

// --- Tabla y filtros ---------------------------------------------------------------
const parte = (a, b) => !b ? '—' : a > 0 && a / b < .0005 ? '&lt; 0,1 %' : `${num(100 * a / b, 1)} %`;
const cols = total => [
  { k: 'tb', t: 'Material', clase: 'ancha', val: r => r.tb, html: r => `<span class="inv-n"${r.texto_ext ? ` data-tip="${h(String(r.texto_ext).slice(0, 400))}"` : ''}>${h(nombre(r.tb))}${diam(r) ? ` · ${h(r.diam)}` : ''}</span><small class="bl">${h(r.material || 'Sin código')}</small>` },
  { k: 'c2', t: 'Destino', clase: 'ancha', val: r => r.c2, html: r => `${h(nombre(r.c2))}<small class="bl">${h(modN(r.mod))} · ${h(c1N(r.c1))}</small>` },
  { k: 'alm', t: 'Almacén', clase: 'ancha', val: r => almN(r.alm), html: r => `${esSobrante(r.denom_alm) ? `<span class="ins e-INDETERMINADA">${h(almN(r.alm))}</span>` : h(almN(r.alm))}<small class="bl">${h(r.sis)}</small>` },
  { k: 'cant', t: 'Cantidad', n: 1, val: r => r.cantidad, html: r => `${num(r.cantidad, 2)} <small>${h(r.umb)}</small>` },
  { k: 'valor', t: 'Valor', n: 1, val: v, html: r => `<b data-tip="${pesos(r.valor)}">${millones(r.valor)}</b><small class="bl" data-tip="Parte del valor del filtro">${parte(r.valor, total)}</small>` },
];

// La definición de la tabla y F(...salvo): las filas que deja el filtro sin contar los filtros nombrados (se calcula una vez por pintada).
function def(c) {
  const met = c.e.met === 'n' ? 'n' : 'valor';
  const d = {
    id: T, cosa: 'ítems', titulo: 'Detalle de ítems', icono: 'lista', filas: c.D.items, por: 10, sinBarra: true, orden: ['valor', -1],
    filtros: [
      { k: 'mod', t: 'Módulo', de: r => r.mod, rot: modN },
      { k: 'denom', t: 'Almacén', de: r => r.alm, rot: almN },
      { k: 'clas1', t: 'Clasificación 1', oculto: c.e.tab === 'sistemas', de: r => r.c1g, rot: c1N },
      { k: 'clas2', t: 'Clasificación 2', de: r => r.c2 },
      { k: 'sistema', t: 'Sistema', oculto: c.e.tab !== 'sistemas', de: r => r.sis },
      { k: 'tipo', t: 'Tipo', de: r => r.tp, rot: tipoN },
      // Estos dos solo se ponen con un clic en su gráfica; puestos, aparecen en la barra para poder quitarlos.
      { k: 'clas1d', t: 'Troncal / PAD', oculto: true, de: r => r.c1, rot: c1N },
      { k: 'tb', t: 'Material', oculto: true, de: r => r.tb, rot: nombre },
    ],
    busca: r => r._h || (r._h = [r.material, r.texto_breve, r.texto_ext, r.pep, r.mascara, r.sistema, r.clas1, r.clas2, r.tag].filter(Boolean).join(' ')),
    fila: r => `class="clic" ${abre(r.i)}`,
  };
  d.filtros.forEach(x => { x.test = (r, val) => x.de(r) === val; });
  // Un filtro que no está puesto no cambia el resultado: así casi todas las piezas comparten el mismo cálculo.
  const puestos = estadoTabla(c.v, T).f, memo = {}, F = (...salvo) => { const k = salvo.filter(x => puestos[x]).join('|'); return memo[k] || (memo[k] = filtrar(c.v, d, salvo)); };
  // Cada lista ofrece solo los valores que quedan con los demás filtros puestos.
  d.filtros.forEach(x => {
    const vals = [...new Set(F(x.k).map(x.de))].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
    x.ops = vals.map(val => [val, x.rot ? x.rot(val) : val]); x.nombre = x.rot || (val => val);
  });
  d.cols = cols(suma(F(), v));
  return { d, F, met };
}

// --- Piezas ---------------------------------------------------------------------
// Grupos de un campo, de mayor a menor según la medida elegida (valor o número de ítems).
function grupos(rs, de, met) {
  const g = new Map(), m = o => met === 'n' ? o.n : o.v;
  rs.forEach(r => { const k = de(r), o = g.get(k) || g.set(k, { k, n: 0, v: 0 }).get(k); o.n++; o.v += r.valor; });
  return [...g.values()].sort((a, b) => m(b) - m(a) || String(a.k).localeCompare(String(b.k), 'es'));
}
// Barras de un campo con el sobrante de proyecto aparte. Un clic en la barra filtra por ese valor.
const LEY = `<span class="inv-ley">${mu('acento', 'Sobrante')}${mu('', 'Lo demás')}</span>`;
function barrasDe(rs, de, { met, k, sel, tope, que = '', rot = x => x, sub }) {
  const cu = xs => met === 'n' ? xs.length : suma(xs, v), g = grupos(rs, de, met), xs = g.slice(0, tope || g.length), base = cu(rs), m = o => met === 'n' ? o.n : o.v, dice = y => met === 'n' ? num(y) : millones(y); if (!xs.length) return nada();
  const sob = new Map(grupos(rs.filter(r => esSobrante(r.denom_alm)), de, met).map(o => [o.k, m(o)]));
  return barras(xs.map(o => { const q = sob.get(o.k) || 0; return { etiqueta: rot(o.k), sub: sub ? sub(o.k) : '', valor: m(o), partes: [{ valor: q, tipo: 'acento' }, { valor: m(o) - q }], html: `<b>${dice(m(o))}</b><small>${porc(m(o), base, 1)}</small>`,
    tip: `${rot(o.k)} · ${pesos(o.v)} · ${items_(o.n)}${q ? ` · sobrante ${dice(q)}` : ''}`, sel: sel === o.k, attr: filtra(T, k, o.k) }; }), { max: m(xs[0]) * 1.03 || 1 })
    + (g.length > xs.length ? `<p class="nota">Y ${dice(g.slice(xs.length).reduce((t, o) => t + m(o), 0))} más en otros ${num(g.length - xs.length)} ${que}.</p>` : '');
}
// Barras que salen de un eje central: a la derecha lo que sube y a la izquierda lo que baja. item: {etiqueta, sub, valor (con signo), tip, sel, attr}
function diverge(items) {
  const tope = Math.max(...items.map(i => Math.abs(i.valor)), 0) || 1;
  return items.length ? `<div class="gd inv-gd">${items.map(i => `<div class="gd-f${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><span class="gb-e"><b>${h(i.etiqueta)}</b>${i.sub ? `<small>${h(i.sub)}</small>` : ''}</span>
    <div class="gd-t">${i.valor ? `<i class="${i.valor > 0 ? 'sube' : 'baja'}" style="width:${(50 * Math.abs(i.valor) / tope).toFixed(2)}%"></i>` : ''}</div><span class="gb-v">${i.valor ? conSigno(i.valor) : 'igual'}</span></div>`).join('')}</div>` : nada();
}

// Concentración: cuántos ítems, de mayor a menor valor, suman el 80 % del total.
export function pareto(x, total) {
  const n = x.length; let ac = 0;
  const k80 = n && total ? x.findIndex(r => (ac += r.valor) / total >= .8) + 1 || n : 0;
  return { k80, v80: suma(x.slice(0, k80), v) };
}

// --- Pestañas ---------------------------------------------------------------------
const medir = met => selector('met', met, [['valor', 'Valor'], ['n', 'Ítems']]);
function resumen(c, F, f, met) {
  const D = c.D, x = F(), total = suma(x, v), P = D.prev, fd = F('denom'), sob = fd.filter(r => esSobrante(r.denom_alm)), vs = suma(sob, v), kSob = sob.length ? sob[0].alm : (D.items.find(r => esSobrante(r.denom_alm)) || {}).alm || '', K = pareto(x, total), eq = D.equipos;
  // Cambio desde el corte anterior: de los totales de los dos cortes. Con otro filtro, de los movimientos que lo cumplen; si el movimiento no trae ese dato, se dice que es el de todo el inventario.
  const e = estadoTabla(c.v, T), otros = Object.keys(f).filter(k => f[k] && k !== 'mod'), sirve = !e.q.trim() && otros.every(k => ['denom', 'clas2', 'tb'].includes(k)), A = (P && P.totales) || {}, B = D.totales || {}, kv = sirve && f.mod ? `valor_${f.mod.toLowerCase()}` : 'valor_total';
  const porMov = sirve && otros.length, dif = porMov ? suma(D.movs.filter(m => (!f.mod || m.mod === f.mod) && (!f.denom || (m.alm || SIN) === f.denom) && (!f.clas2 || (m.c2 || SIN) === f.clas2) && (!f.tb || m.tx === f.tb)), m => m.dif) : (B[kv] || 0) - (A[kv] || 0);
  const det = f.clas1 === GRP1 || !!f.clas1d, o = { met };
  const fs = F('tb').filter(r => esSobrante(r.denom_alm)), gs = grupos(fs, r => r.tb, met), cant = new Map(gs.map(z => { const rs = fs.filter(r => r.tb === z.k), us = [...new Set(rs.map(r => r.umb))]; return [z.k, us.length === 1 ? `${num(suma(rs, r => r.cantidad), 1)} ${us[0] === 'M' ? 'metros' : us[0].toLowerCase()}` : items_(rs.length)]; }));
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Valor en bodega', icono: 'moneda', valor: millones(total), sufijo: 'COP', attr: abre('valor', 'lista'), tip: `${pesos(total)} COP`, pie: `<span>${items_(x.length)}</span>` })}
      ${cifra({ titulo: 'Sobrante de proyecto', icono: 'alerta', valor: millones(vs), sufijo: 'COP', sel: !!kSob && f.denom === kSob, attr: kSob ? filtra(T, 'denom', kSob) : '', tip: `${pesos(vs)} COP · materiales que quedaron de un proyecto y siguen en bodega`, pie: `<span>${items_(sob.length)} · ${porc(vs, suma(fd, v), 1)} del valor</span>` })}
      ${P ? cifra({ titulo: 'Cambio desde el corte anterior', icono: 'reinicio', valor: conSigno(dif), sufijo: 'COP', attr: pon('tab', 'cambios'), tip: conSigno(dif, pesos), pie: `<span>Desde el ${h(fechaDe(P.corte_ant))}${sirve ? '' : ' · todo el inventario'}</span>` }) : ''}
      ${cifra({ titulo: 'Ítems que concentran el 80 %', icono: 'lista', valor: num(K.k80), sufijo: `de ${num(x.length)}`, attr: K.k80 ? abre('pareto', 'lista') : '', tip: `${pesos(K.v80)} COP`, pie: `<span>Los de mayor valor</span>` })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Inventario por destino', icono: 'caja', extra: `<span class="fichas">${LEY}${medir(met)}</span>`, cuerpo: barrasDe(F('clas2'), r => r.c2, { ...o, k: 'clas2', sel: f.clas2, tope: 13, que: 'destinos', rot: nombre }) })}
    <div class="c5 inv-pila">
      ${tarjeta({ ancho: '', titulo: 'Distribución por almacén', icono: 'caja', cuerpo: barrasDe(fd, r => r.alm, { ...o, k: 'denom', sel: f.denom, rot: almN }) })}
      ${tarjeta({ ancho: '', titulo: 'Distribución por módulo', icono: 'resumen', cuerpo: barrasDe(F('mod'), r => r.mod, { ...o, k: 'mod', sel: f.mod, rot: modN }) })}
      ${tarjeta({ ancho: '', titulo: 'Distribución por tipo de obra', icono: 'ruta', extra: det ? `<button class="chip puesto" data-a="c1fuera" data-tip="Volver a todas las obras">${h(c1N(GRP1))}${ico('x')}</button>` : '', cuerpo: det ? barrasDe(F('clas1d'), r => r.c1, { ...o, k: 'clas1d', sel: f.clas1d, rot: c1N }) : barrasDe(F('clas1'), r => r.c1g, { ...o, k: 'clas1', sel: f.clas1, rot: c1N }) })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Sobrantes disponibles por material', icono: 'ahorro', cuerpo: barrasDe(fs, r => r.tb, { ...o, k: 'tb', sel: f.tb, tope: 10, que: 'materiales', rot: nombre, sub: k => cant.get(k) }) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Sobrantes por origen', icono: 'ruta', cuerpo: barrasDe(F('clas2').filter(r => esSobrante(r.denom_alm)), r => r.c2, { ...o, k: 'clas2', sel: f.clas2, tope: 10, que: 'destinos', rot: nombre }) })}`;
}

function sistemas(F, f, met) {
  const de = (k, val, tope, que, rot) => barrasDe(F(k), val, { met, k, sel: f[k], tope, que, rot });
  return `
    ${tarjeta({ ancho: 'c7', titulo: 'Inventario por material', icono: 'caja', extra: `<span class="fichas">${LEY}${medir(met)}</span>`, cuerpo: de('tb', r => r.tb, 14, 'materiales', nombre) })}
    ${tarjeta({ ancho: 'c5', titulo: 'Distribución por tipo', icono: 'llave', cuerpo: de('tipo', r => r.tp, 14, 'tipos', tipoN) })}
    ${tarjeta({ titulo: 'Distribución por sistema', icono: 'ruta', cuerpo: de('sistema', r => r.sis, 10, 'sistemas') })}`;
}

// Líneas de la evolución: una por módulo y un punto por corte. Entre el último dato de la tabla J. Lozano y el primero del buzón va una marca.
function curvas(pts, mods, todos, rot, tips) {
  const n = pts.length, mayor = Math.max(1, ...pts.flatMap(p => mods.map(m => p[m] || 0))) * 1.08, pot = 10 ** Math.floor(Math.log10(mayor)), md = m => `md${todos.indexOf(m)}`;
  const paso = [1, 2, 5, 10].map(k => k * pot).find(s => mayor / s <= 5), tope = Math.ceil(mayor / paso) * paso, ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  const X = i => (i + .5) / n * 100, Y = val => val / tope * 100, cada = Math.ceil(n / 14), cambio = pts.findIndex((p, i) => i && pts[i - 1].src === 'J' && p.src === 'B');
  return `<div class="gl inv-evo"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${t ? millones(t, 0) : '0'}</span>`).join('')}</div>
    <div class="gl-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${mods.map(m => `<path class="${md(m)}" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${(100 - Y(p[m] || 0)).toFixed(2)}`).join('')}"/>`).join('')}</svg>
      <div class="inv-pts">${mods.map(m => pts.map((p, i) => `<i class="${md(m)}" style="left:${X(i).toFixed(2)}%;bottom:${Y(p[m] || 0).toFixed(2)}%"></i>`).join('')).join('')}</div>
      ${cambio > 0 ? `<u class="inv-fte" style="left:${(cambio / n * 100).toFixed(2)}%"><em>Tabla J. Lozano</em><em>Buzón</em></u>` : ''}
      <div class="gl-x">${pts.map((p, i) => `<div data-tip="${h(tips[i])}"><span>${i % cada === 0 || i === n - 1 ? h(rot(p)) : ''}</span></div>`).join('')}</div></div></div>`;
}

// Evolución del valor por módulo. Los cierres solo traen el valor de cada módulo: de los filtros del inventario vale el módulo.
function evolucion(c) {
  const D = c.D, modo = c.e.evo === 'cortes' ? 'cortes' : 'mensual', todos = D.evol[modo], per = +c.e.per || 0, pts = per ? todos.slice(-per) : todos, mod = D.mods.includes(estadoTabla(c.v, T).f.mod) ? estadoTabla(c.v, T).f.mod : '', mods = mod ? [mod] : D.mods, uno = modo === 'mensual' ? 'mes' : 'corte';
  const lista = (attr, val, t, ops) => `<select ${attr} aria-label="${t}">${ops.map(([o, tx]) => `<option value="${o}"${String(val) === o ? ' selected' : ''}>${h(tx)}</option>`).join('')}</select>`;
  const barra = `<section class="card barra-f" aria-label="Filtros"><div class="filtros">${lista(`class="tf${mod ? ' on' : ''}" id="f-${T}-mod" data-t="${T}" data-k="mod" data-rot="Módulo: ${h(mod ? modN(mod) : '')}"`, mod, 'Módulo', [['', 'Módulo'], ...D.mods.map(m => [m, modN(m)])])}
    ${lista(`class="loc${per ? ' on' : ''}" id="inv-per" data-k="per"`, per || '', 'Período', [['', 'Todo el período'], ...[12, 6, 3].filter(n => n < todos.length).map(n => [String(n), `Últimos ${n} ${modo === 'mensual' ? 'meses' : 'cortes'}`])])}
    ${selector('evo', modo, [['mensual', 'Cierre mensual'], ['cortes', 'Cortes semanales']])}</div></section>`;
  if (!pts.length) return `${barra}<div class="bento">${tarjeta({ titulo: 'Valor en bodega por módulo', icono: 'grafico', cuerpo: nada('Sin datos de evolución') })}</div>`;
  const val = p => mod ? p[mod] || 0 : p.total, ult = pts[pts.length - 1], ant = pts[pts.length - 2], pri = pts[0], rot = p => modo === 'mensual' ? mesCorto(p.f.slice(0, 7)) : diaMes(p.f), pc = (a, b) => b ? `${conSigno(100 * (a - b) / b, y => num(y, 1))} %` : '';
  const tips = pts.map((p, i) => { const a = pts[i - 1], dif = (y, w) => a ? variacion(y - w, w) : '';
    return `${modo === 'mensual' ? `${mesCorto(p.f.slice(0, 7))} · ` : ''}corte ${fechaCorta(p.f)}${ORIGEN[p.src] ? ` · ${ORIGEN[p.src]}` : ''} · ${mods.map(m => `${modN(m)} ${millones(p[m] || 0)}${dif(p[m] || 0, a && a[m])}`).join(' · ')}${mod ? '' : ` · Total ${millones(p.total)}${dif(p.total, a && a.total)}`}`; });
  // El último mes va parcial si después de su corte aún cabe otro corte semanal: el mes sale de la fecha del dato.
  const finMes = new Date(Date.UTC(+ult.f.slice(0, 4), +ult.f.slice(5, 7), 0)).getUTCDate(), parcial = modo === 'mensual' && finMes - +ult.f.slice(8, 10) >= 7;
  const saltos = pts.map((p, i) => ({ p, d: i ? val(p) - val(pts[i - 1]) : null })).slice(1), max = [...saltos].sort((a, b) => b.d - a.d)[0];
  return `${barra}<div class="bento">
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: mod ? `Valor del ${modN(mod).toLowerCase()}` : 'Valor en bodega', icono: 'moneda', valor: millones(val(ult), 2), sufijo: 'COP', tip: `${pesos(val(ult))} COP`, pie: `<span>Corte del ${h(fechaCorta(ult.f))}</span>` })}
      ${ant ? cifra({ titulo: `Frente al ${uno} anterior`, icono: 'reinicio', valor: conSigno(val(ult) - val(ant)), sufijo: 'COP', tip: conSigno(val(ult) - val(ant), pesos), pie: `<span>${pc(val(ult), val(ant))} desde ${h(rot(ant))}</span>` }) : ''}
      ${ant ? cifra({ titulo: 'Variación del período', icono: 'calendario', valor: conSigno(val(ult) - val(pri)), sufijo: 'COP', tip: conSigno(val(ult) - val(pri), pesos), pie: `<span>${pc(val(ult), val(pri))} desde ${h(rot(pri))}</span>` }) : ''}
      ${max && max.d > 0 ? cifra({ titulo: `${uno === 'mes' ? 'Mes' : 'Corte'} de mayor incremento`, icono: 'arriba', valor: h(rot(max.p)), pie: `<span>${conSigno(max.d)} COP</span>` }) : ''}
    </div>
    ${tarjeta({ titulo: modo === 'mensual' ? 'Valor en bodega al cierre mensual' : 'Valor en bodega por corte', icono: 'grafico',
      extra: `<span class="inv-ley">${parcial ? `<span class="eti" data-tip="Cierre: último corte de cada mes">${MESL[+ult.f.slice(5, 7) - 1]} va parcial</span>` : ''}${mods.map(m => mu(`md${D.mods.indexOf(m)}`, modN(m))).join('')}</span>`, cuerpo: curvas(pts, mods, D.mods, rot, tips) })}
    ${tarjeta({ ancho: 'c5', titulo: `Variación por ${uno}`, icono: 'reinicio', extra: `<span class="inv-ley">${mu('', 'Subió')}${mu('gris', 'Bajó')}</span>`, cuerpo: diverge([...saltos].reverse().map(z => ({ etiqueta: rot(z.p), valor: z.d, tip: `${fechaCorta(z.p.f)}: ${conSigno(z.d, pesos)}` }))) })}
    ${tarjeta({ ancho: 'c7', titulo: modo === 'mensual' ? 'Cierres mensuales' : 'Cortes semanales', icono: 'tabla',
      cuerpo: `<div class="rollo"><table class="tabla tg"><thead><tr><th>${modo === 'mensual' ? 'Mes' : 'Corte'}</th>${mods.map(m => `<th class="n">${h(modN(m))}</th>`).join('')}${mod ? '' : '<th class="n">Total</th>'}<th class="n">Cambio</th></tr></thead>
        <tbody>${pts.map((p, i) => [p, i]).reverse().map(([p, i]) => `<tr><td data-tip="${h([p.arch, ORIGEN[p.src] && `Fuente: ${ORIGEN[p.src]}`].filter(Boolean).join(' · '))}">${h(modo === 'mensual' ? mesCorto(p.f.slice(0, 7)) : fechaCorta(p.f))}${modo === 'mensual' ? ` <small>${h(fechaCorta(p.f))}</small>` : ''}</td>${mods.map(m => `<td class="n">${corto(p[m], 2)}</td>`).join('')}
          ${mod ? '' : `<td class="n"><b>${corto(p.total, 2)}</b></td>`}<td class="n">${i ? `<span data-tip="${conSigno(val(p) - val(pts[i - 1]), pesos)}">${conSigno(val(p) - val(pts[i - 1]))}</span>` : '—'}</td></tr>`).join('')}</tbody></table></div>` })}</div>`;
}

// --- Cambios frente al corte anterior ----------------------------------------------------
export const COMP = [['Total de ítems', 'n', 1], ['Módulo 3', 'n_m3'], ['Módulo 4', 'n_m4'], ['Módulo 5', 'n_m5'], ['Valor total (COP)', 'valor_total', 1, 1], ['Valor del módulo 3', 'valor_m3', 0, 1], ['Valor del módulo 4', 'valor_m4', 0, 1], ['Valor del módulo 5', 'valor_m5', 0, 1], ['Cantidad total', 'cant_total', 1]];
const DIMS = { clas1: 'Clasificación 1', clas2: 'Clasificación 2', sistema: 'Sistema', tipo: 'Tipo', almacen: 'Código de almacén', denom_alm: 'Almacén' };
function defMov(c) {
  const D = c.D, igual = k => (m, x) => (m[k] || SIN) === x;
  return {
    id: TM, cosa: 'materiales', titulo: 'Materiales con movimiento', icono: 'reinicio', filas: D.movs, por: 10, sinBarra: true, orden: ['dif', -1], fila: m => `class="clic" ${abre(m.i, 'mov')}`,
    cols: [
      { k: 'mat', t: 'Material', clase: 'ancha', val: m => m.tx, html: m => `<span class="inv-n">${h(nombre(m.tx) || SIN)}</span><small class="bl">${h(m.mat)}</small>` },
      { k: 'c2', t: 'Destino', clase: 'ancha', val: m => m.c2, html: m => `${h(nombre(m.c2) || '—')}<small class="bl">${h(modN(m.mod))} · ${h(almN(m.alm))}</small>` },
      { k: 'tipo', t: 'Movimiento', val: m => MOV[m.tipo][0], html: m => `<span class="ins">${ico(MOV[m.tipo][1])}${MOV1[m.tipo]}</span>` },
      { k: 'q', t: 'Cantidad', n: 1, val: m => m.q1 - m.q0, html: m => `${num(m.q0, 2)} → ${num(m.q1, 2)}` },
      { k: 'dif', t: 'Cambio de valor', n: 1, val: m => Math.abs(m.dif), html: m => `<b data-tip="${conSigno(m.dif, pesos)}">${conSigno(m.dif)}</b><small class="bl">${millones(m.v0)} → ${millones(m.v1)}</small>` },
    ],
    filtros: [{ k: 'tipo', t: 'Movimiento', ops: Object.keys(MOV).filter(k => D.movs.some(m => m.tipo === k)).map(k => [k, MOV[k][0]]), nombre: k => MOV[k] ? MOV[k][0] : k, test: igual('tipo') }, { k: 'mod', t: 'Módulo', ops: opciones(D.movs, m => m.mod, modN), nombre: modN, test: igual('mod') },
      { k: 'alm', t: 'Almacén', ops: opciones(D.movs, m => m.alm || SIN, almN), nombre: almN, test: igual('alm') }, { k: 'c2', t: 'Clasificación 2', ops: opciones(D.movs, m => m.c2 || SIN, nombre), nombre, test: igual('c2') }],
    busca: m => `${m.mat} ${m.tx} ${m.c2} ${almN(m.alm)} ${m.pep || ''}`,
  };
}
function cambios(c, dm) {
  const D = c.D, P = D.prev, fm = estadoTabla(c.v, TM), x = filtrar(c.v, dm), ant = fechaDe(P.corte_ant), act = fechaDe(P.corte_act), A = P.totales || {}, B = D.totales || {}, de = k => filtrar(c.v, dm, [k]), sd = rs => suma(rs, m => m.dif), sinTipo = de('tipo'), hay = fm.q.trim() || Object.values(fm.f).some(Boolean);
  const neto = hay ? sd(x) : (B.valor_total || 0) - (A.valor_total || 0), top = [...x].sort((a, b) => Math.abs(b.dif) - Math.abs(a.dif));
  const fila = ([t, k, pri, dinero]) => {
    const a = A[k], b = B[k], dif = (b || 0) - (a || 0), val = y => y == null ? '—' : dinero ? corto(y, 2) : num(y);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${a == null || b == null ? '—' : Math.abs(dif) < .5 ? '<span class="eti">igual</span>'
      : `<span data-tip="${conSigno(dif, dinero ? pesos : num)}">${conSigno(dif, dinero ? y => millones(y, 2) : num)}${variacion(dif, a)}</span>`}</td></tr>`;
  };
  const listas = [...Object.entries(P.dims_quitadas || {}).filter(([, l]) => l.length).map(([k, l]) => `<b>${h(DIMS[k] || k)}</b>, ya no aparecen: ${l.map(h).join(' · ')}`),
    ...Object.entries(P.dims_nuevas || {}).filter(([, l]) => l.length).map(([k, l]) => `<b>${h(DIMS[k] || k)}</b>, nuevos: ${l.map(h).join(' · ')}`)];
  // Entradas y salidas: el corte puede traer más movimientos de los que lista (solo los mayores); si es así, se dice.
  const tipo = (k, titulo) => { const rs = sinTipo.filter(m => m.tipo === k), n = P.movs && P.movs[k] ? P.movs[k].n : null;
    return cifra({ titulo, icono: MOV[k][1], valor: num(rs.length), sufijo: rs.length === 1 ? 'material' : 'materiales', sel: fm.f.tipo === k, attr: filtra(TM, 'tipo', k), tip: `${MOV[k][2]} · ${conSigno(sd(rs), pesos)}`,
      pie: `<span>${conSigno(sd(rs))} COP</span>${n != null && n !== rs.length && !hay ? `<span data-tip="La lista del corte trae los de mayor movimiento">${num(n)} en el corte</span>` : ''}` }); };
  const por = (rs, k, f, rot) => diverge([...new Set(rs.map(m => m[f] || SIN))].map(z => { const xs = rs.filter(m => (m[f] || SIN) === z); return { etiqueta: rot(z), sub: plural(xs.length, 'material', 'materiales'), valor: sd(xs), sel: fm.f[k] === z, attr: filtra(TM, k, z), tip: `${rot(z)}: ${conSigno(sd(xs), pesos)} en ${plural(xs.length, 'material', 'materiales')}` }; }).sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor)));
  const ley = `<span class="inv-ley">${mu('', 'Subió')}${mu('gris', 'Bajó')}</span>`, d1 = top[0];
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Cambio del valor en bodega', icono: 'moneda', valor: conSigno(neto), sufijo: 'COP', tip: conSigno(neto, pesos), pie: `<span>Del ${h(ant)} al ${h(act)}</span>` })}
      ${tipo('nuevo', 'Entraron')}${tipo('salio', 'Salieron')}
      ${d1 ? cifra({ titulo: 'El cambio más grande', icono: 'alerta', valor: conSigno(d1.dif), sufijo: 'COP', attr: abre(d1.i, 'mov'), tip: conSigno(d1.dif, pesos), pie: `<span>${h(nombre(d1.tx))} · ${h(nombre(d1.c2))}</span>` }) : ''}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Los cambios más grandes', icono: 'reinicio', extra: ley, cuerpo: diverge(top.slice(0, 14).map(m => ({ etiqueta: nombre(m.tx) || m.mat, sub: nombre(m.c2), valor: m.dif, attr: abre(m.i, 'mov'), tip: `${m.mat} · ${m.tx} · ${m.c2 || SIN} · ${conSigno(m.dif, pesos)}` }))) })}
    <div class="c5 inv-pila">
      ${tarjeta({ ancho: '', titulo: 'Causa de la variación', icono: 'resumen', cuerpo: por(sinTipo, 'tipo', 'tipo', k => MOV[k][0]) })}
      ${tarjeta({ ancho: '', titulo: 'Distribución por almacén', icono: 'caja', cuerpo: por(de('alm'), 'alm', 'alm', almN) })}
      ${tarjeta({ ancho: '', titulo: 'Distribución por módulo', icono: 'resumen', cuerpo: por(de('mod'), 'mod', 'mod', modN) })}
    </div>
    ${tarjetaTabla(c.v, { ...dm, cabecera: `<span class="eti">${plural(x.length, 'material', 'materiales')} · ${millones(suma(x, m => m.v0))} → ${millones(suma(x, m => m.v1))}</span>` })}
    ${tarjeta({ ancho: 'c12', titulo: 'Totales de los dos cortes', icono: 'tabla', extra: hay ? '<span class="eti">De todo el inventario</span>' : '',
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(ant)}</th><th class="n">${h(act)}</th><th class="n">Cambio</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
        ${P.ajuste || listas.length || P.fuente_act ? `<p class="nota">${P.ajuste ? `<b>Ajuste</b>: ${h(P.ajuste)}. ` : ''}${listas.length ? `${listas.join('. ')}. ` : ''}${P.fuente_act ? `Fuente: ${h(P.fuente_act)}.` : ''}</p>` : ''}` })}`;
}

export function vista(c) {
  const tab = ['sistemas', 'evolucion', 'cambios'].includes(c.e.tab) ? c.e.tab : 'resumen', tabs = pestanas('tab', tab, [['resumen', 'Resumen'], ['sistemas', 'Sistemas y materiales'], ['evolucion', 'Evolución'], ['cambios', 'Cambios del corte', c.D.movs.length || null]]);
  if (tab === 'evolucion') return `${tabs}${evolucion(c)}`;
  if (tab === 'cambios') { if (!c.D.prev) return `${tabs}<div class="bento">${tarjeta({ titulo: 'Cambios frente al corte anterior', icono: 'reinicio', cuerpo: nada('Sin datos del corte anterior') })}</div>`; const dm = defMov(c); return `${tabs}${barraFiltros(c.v, dm)}<div class="bento">${cambios(c, dm)}</div>`; }
  const { d, F, met } = def(c), f = estadoTabla(c.v, T).f, x = F(), total = suma(x, v), eq = c.D.equipos;
  const cab = `<span class="fichas"><span class="eti">${items_(x.length)} · ${millones(total)} COP</span><button class="btn mini" ${abre('cant', 'lista')}>${ico('lista')}Por cantidad</button>${eq.length ? `<button class="btn mini" ${abre('equipos', 'equipos')}>${ico('escudo')}Garantía y discrepancia</button>` : ''}</span>`;
  return `${tabs}${barraFiltros(c.v, d)}<div class="bento">${tab === 'sistemas' ? sistemas(F, f, met) : resumen(c, F, f, met)}${tarjetaTabla(c.v, { ...d, cabecera: cab })}</div>`;
}

// --- Ventanas ---------------------------------------------------------------------
const CAMPOS = [
  ['Identificación', [['Módulo', 'mod'], ['Centro', 'centro'], ['Nombre 1', 'nombre1'], ['Almacén', 'almacen'], ['Denominación de almacén', 'denom_alm'], ['Material (código)', 'material'], ['Texto breve', 'texto_breve'], ['Diámetro', 'diam']]],
  ['Stock y valor', [['Stock especial', 'stock_esp'], ['Libre utilización', 'cantidad'], ['UMB', 'umb'], ['Valor libre utilización (COP)', 'valor'], ['Máscara', 'mascara'], ['Elemento PEP', 'pep']]],
  ['Clasificación', [['Clasificación 1', 'clas1'], ['Clasificación 2', 'clas2'], ['Sistema (denominación PEP)', 'sistema'], ['Tipo', 'tipo'], ['Nombre del proyecto', 'proyecto'], ['%', 'pct'], ['Validación', 'validacion']]],
  ['Adquisición (M4 y M5)', [['OC', 'oc'], ['Ítem OC', 'item_oc'], ['Denominación IC/OC', 'denom_ic'], ['Nombre', 'nombre_bod'], ['Cantidad comprada', 'cant_comprada'], ['Diferencia de stock frente a la OC', 'delta_stock'], ['Centro suministrador', 'centro_sum'], ['SBT', 'sbt'], ['Ítem SBT', 'item_sbt']]],
  ['Almacenamiento y preservación (M4 y M5)', [['Llegada a bodega', 'fecha_llegada'], ['Días de almacenamiento', 'dias_alm'], ['Rango de años', 'rango_anios'], ['Disciplina', 'disciplina'], ['Ubicación en bodega', 'ubic_bodega'], ['TAG', 'tag'], ['Preservación básica', 'preserv_basica'], ['Preservación especializada', 'preserv_esp']]],
];
function fichaItem(r) {
  const dato = (k, y) => k === 'valor' ? pesos(y) : typeof y === 'number' ? num(y, 2) : /^\d{4}-\d\d-\d\d/.test(y) ? h(fechaCorta(y)) : h(y);
  const grupo = ([t, campos]) => { const pares = campos.filter(([, k]) => r[k] != null && r[k] !== '' && r[k] !== 0).map(([rot, k]) => [rot, dato(k, r[k])]); return pares.length ? `<section class="fd-g"><h3>${h(t)}</h3>${datos(pares)}</section>` : ''; };
  return ventana({ titulo: `${nombre(r.tb)}${diam(r) ? ` · ${r.diam}` : ''}`, sub: `${r.material || 'Sin código'} · ${c1N(r.c1)} · ${r.c2} · ${almN(r.alm)}`, insignias: `<span class="ins">${h(modN(r.mod))}</span>`, cuerpo: `
    ${datos([['Valor', `${pesos(r.valor)} COP`], ['Cantidad', `${num(r.cantidad, 2)} ${h(r.umb)}`], ['Sistema', h(r.sistema) || '—']])}
    ${texto('Texto extendido', r.texto_ext)}
    ${CAMPOS.map(grupo).join('')}` });
}
const LISTAS = {
  valor: ['Valor en bodega', 'Ítems del filtro, de mayor a menor valor'], items: ['Ítems de material', 'Ítems del filtro, de mayor a menor valor'],
  cant: ['Cantidad en stock', 'Ítems del filtro, de mayor a menor cantidad'], pareto: ['Ítems que concentran el 80 % del valor', 'Los de mayor valor del filtro, hasta acumular el 80 %'],
};
function listaItems(k, c) {
  if (!LISTAS[k]) return '';
  const D = c.D, x = def(c).F(), [t, sub] = LISTAS[k], rs = k === 'cant' ? [...x].sort((a, b) => b.cantidad - a.cantidad) : k === 'pareto' ? x.slice(0, pareto(x, suma(x, v)).k80) : x, vis = rs.slice(0, 500);
  return ventana({ titulo: t, sub, cuerpo: `
    ${datos([['Ítems', num(rs.length)], ['Valor', `${corto(suma(rs, v))} COP`], ...D.mods.map(m => [modN(m), corto(suma(rs.filter(r => r.mod === m), v))])])}
    ${rs.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Material</th><th>Destino</th><th>Sistema</th><th class="n">Cantidad</th><th class="n">Valor</th></tr></thead>
      <tbody>${vis.map(r => `<tr class="clic" ${abre(r.i)}><td class="ancha"><b>${h(nombre(r.tb))}${diam(r) ? ` · ${h(r.diam)}` : ''}</b><small class="bl">${h(r.material)}</small></td><td class="ancha">${h(nombre(r.c2))}<small class="bl">${h(modN(r.mod))}</small></td><td class="ancha">${h(r.sis)}</td><td class="n">${num(r.cantidad, 2)} ${h(r.umb)}</td><td class="n"><b data-tip="${pesos(r.valor)}">${millones(r.valor)}</b></td></tr>`).join('')}</tbody></table></div>
      ${rs.length > vis.length ? `<p class="nota">Se muestran ${num(vis.length)} de ${items_(rs.length)}.</p>` : ''}` : '<p class="nada-g corta">No hay ítems con este filtro</p>'}` });
}
function fichaEquipos(D) {
  const eq = D.equipos, est = grupos(eq, e => e.est, 'n');
  return ventana({ titulo: 'Equipos en garantía y discrepancia', sub: 'Tabla aparte del informe (final de la hoja Inventario General). Ya están en el inventario: no se suman al valor en bodega ni cambian con los filtros.', cuerpo: `
    ${datos([['Equipos', num(eq.length)], ['Valor', `${corto(suma(eq, v))} COP`], ...est.map(o => [o.k, `${num(o.n)} · ${corto(o.v)}`])])}
    <div class="rollo"><table class="tabla tg inv-eq"><thead><tr><th>Estado</th><th>ODB · pos.</th><th>Material</th><th>Descripción</th><th>Clúster / caso</th><th>Elemento PEP</th><th>Mód.</th><th class="n">Cantidad</th><th class="n">Valor (COP)</th></tr></thead>
      <tbody>${eq.map(e => `<tr><td><span class="ins${e.est === 'Discrepancia' ? ' e-INDETERMINADA' : ''}">${h(e.est)}</span></td><td>${h(e.odb)} · ${h(e.pos)}</td><td><b>${h(e.material)}</b></td>
        <td class="ancha"><span${e.texto_ext ? ` data-tip="${h(String(e.texto_ext).slice(0, 400))}"` : ''}>${h(e.texto_breve)}</span>${diam(e) ? `<small class="bl">${h(e.diam)}</small>` : ''}</td><td>${h(e.clas2 || '—')}</td><td>${h(e.pep || '—')}</td><td>${h(e.mod)}</td>
        <td class="n">${num(e.cantidad, 2)} ${h(e.umb)}</td><td class="n"><b data-tip="${pesos(e.valor)}">${millones(e.valor)}</b></td></tr>`).join('')}</tbody>
      <tfoot><tr><th colspan="8">Total · ${plural(eq.length, 'equipo', 'equipos')}</th><td class="n"><b data-tip="${pesos(suma(eq, v))}">${millones(suma(eq, v))}</b></td></tr></tfoot></table></div>` });
}
// Un movimiento del corte: antes, ahora y cuánto cambió.
function fichaMov(m, D) {
  const P = D.prev, u = (D.items.find(r => r.material === m.mat) || {}).umb || '';
  return ventana({ titulo: nombre(m.tx) || m.mat, sub: `${m.mat} · ${nombre(m.c2) || SIN}`, insignias: `<span class="ins">${ico(MOV[m.tipo][1])}${MOV1[m.tipo]}</span>`, cuerpo: `
    ${datos([['Cambio de valor', `<b>${conSigno(m.dif, pesos)}</b>`], ['Módulo', h(modN(m.mod))], ['Almacén', h(almN(m.alm))], ['Elemento PEP', h(m.pep || '')]])}
    <div class="rollo"><table class="tabla"><thead><tr><th></th><th class="n">${h(fechaDe(P.corte_ant))}</th><th class="n">${h(fechaDe(P.corte_act))}</th></tr></thead><tbody>
      <tr><td>Cantidad</td><td class="n">${num(m.q0, 2)} ${h(u)}</td><td class="n">${num(m.q1, 2)} ${h(u)}</td></tr><tr><td>Valor</td><td class="n">${pesos(m.v0)}</td><td class="n">${pesos(m.v1)}</td></tr></tbody></table></div>` });
}
export function ficha(d, c) {
  if (d.tipo === 'mov') { const m = c.D.movs[+d.id]; return m ? { html: fichaMov(m, c.D) } : ''; }
  if (d.tipo === 'equipos') return { clase: 'ancha', html: fichaEquipos(c.D) };
  if (d.tipo === 'lista') { const html = listaItems(d.id, c); return html ? { clase: 'ancha', html } : ''; }
  const r = c.D.items[+d.id];
  return r ? { html: fichaItem(r) } : '';
}

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // De las troncales y PAD vuelve a la clasificación 1 completa: quita el grupo y su desglose.
  c1fuera: (d, c) => c.tabla(T, e => ({ f: { ...e.f, clas1: '', clas1d: '' } })),
};
