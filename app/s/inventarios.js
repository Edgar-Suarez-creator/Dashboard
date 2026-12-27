// Inventarios: materiales en bodega de los módulos M3, M4 y M5. Lee DATA, PREV y EVOL de la página publicada del tablero.
// Inventario de funciones que cumple: inventario/07_inventarios.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, dona, partida, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, fechaCorta, mesCorto, plural, porc, millones, suma, abre, boton, MESES } from '../comun.js';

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
  { k: 'mod', t: 'Mód.', val: r => r.mod, html: r => h(r.mod) },
  { k: 'material', t: 'Material', val: r => r.material, html: r => `<button class="enl-f" ${abre(r.i)}>${h(r.material || 'Sin código')}</button>` },
  { k: 'tb', t: 'Descripción', clase: 'ancha', val: r => r.texto_breve, html: r => `<span${r.texto_ext ? ` data-tip="${h(String(r.texto_ext).slice(0, 400))}"` : ''}>${h(r.tb)}</span>${diam(r) ? `<small class="bl">${h(r.diam)}</small>` : ''}` },
  { k: 'c2', t: 'Clasificación', clase: 'ancha', val: r => r.c2, html: r => `${h(r.c2)}<small class="bl">${h(c1N(r.c1))}</small>` },
  { k: 'sis', t: 'Sistema', clase: 'ancha', val: r => r.sis, html: r => h(r.sis) },
  { k: 'alm', t: 'Almacén', val: r => almN(r.alm), html: r => h(almN(r.alm)) },
  { k: 'cant', t: 'Cantidad', n: 1, val: r => r.cantidad, html: r => `${num(r.cantidad, 2)} ${h(r.umb)}` },
  { k: 'valor', t: 'Valor (COP)', n: 1, val: v, html: r => `<b data-tip="${pesos(r.valor)}">${millones(r.valor)}</b><small class="bl" data-tip="Parte del valor del filtro">${parte(r.valor, total)}</small>` },
];

// La definición de la tabla y F(...salvo): las filas que deja el filtro sin contar los filtros nombrados (se calcula una vez por pintada).
function def(c) {
  const met = c.e.met === 'n' ? 'n' : 'valor';
  const d = {
    id: T, cosa: 'ítems', titulo: 'Detalle de ítems', icono: 'lista', filas: c.D.items, por: 25, sinBarra: true, orden: ['valor', -1],
    filtros: [
      { k: 'mod', t: 'Módulo', de: r => r.mod, rot: modN },
      { k: 'denom', t: 'Almacén', de: r => r.alm, rot: almN },
      { k: 'clas1', t: 'Clasificación 1', de: r => r.c1g, rot: c1N },
      { k: 'clas2', t: 'Clasificación 2', de: r => r.c2 },
      { k: 'sistema', t: 'Sistema', de: r => r.sis },
      { k: 'tipo', t: 'Tipo', de: r => r.tp },
      // Estos dos solo se ponen con un clic en su gráfica; puestos, aparecen en la barra para poder quitarlos.
      { k: 'clas1d', t: 'Troncal / PAD', oculto: true, de: r => r.c1, rot: c1N },
      { k: 'tb', t: 'Tipología', oculto: true, de: r => r.tb },
    ],
    busca: r => r._h || (r._h = [r.material, r.texto_breve, r.texto_ext, r.pep, r.mascara, r.sistema, r.clas1, r.clas2, r.tag].filter(Boolean).join(' ')),
    fila: r => `class="clic" ${abre(r.i)}`,
    extra: `<span class="fichas"><span class="eti">Medir por</span>${selector('met', met, [['valor', 'Valor'], ['n', 'Ítems']])}</span>`,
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
function barrasDe(rs, de, { met, k, sel, tope, rot = x => x }) {
  const m = o => met === 'n' ? o.n : o.v, todos = grupos(rs, de, met), xs = tope ? todos.slice(0, tope) : todos, base = met === 'n' ? rs.length : suma(rs, v);
  if (!xs.length) return { n: 0, html: nada() };
  return { n: todos.length, html: barras(xs.map(o => ({ etiqueta: rot(o.k), valor: m(o), cero: true, html: `<b>${met === 'n' ? num(o.n) : millones(o.v)}</b><small>${porc(m(o), base, 1)}</small>`,
    tip: `${rot(o.k)} · ${pesos(o.v)} · ${items_(o.n)}`, sel: sel === o.k, attr: filtra(T, k, o.k) })), { max: m(xs[0]) * 1.05 || 1 }) };
}
// Tarjeta con los primeros grupos de un campo; un clic en la barra filtra por ese valor.
function topDe(F, f, met, { k, de, titulo, icono, tope, cosas }) {
  const b = barrasDe(F(k), de, { met, k, sel: f[k], tope });
  return tarjeta({ ancho: 'c6', titulo, icono, extra: `<span class="eti">${b.n > tope ? `${tope} de ${num(b.n)} ${cosas} · ${met === 'n' ? 'con más ítems' : 'de mayor valor'}` : `${num(b.n)} ${cosas}`}</span>`, cuerpo: b.html });
}

// Curva de concentración: ítems de mayor a menor valor frente al valor acumulado. Marca dónde se alcanza el 80 %.
export function pareto(x, total) {
  const n = x.length; let ac = 0;
  const cum = x.map(r => (ac += r.valor) / (total || 1)), k80 = n && total ? (cum.findIndex(p => p >= .8) + 1 || n) : 0;
  if (!k80) return { k80: 0, v80: 0, html: nada() };
  const paso = Math.ceil(n / 150), x80 = k80 / n * 100, ticks = [100, 75, 50, 25, 0];
  const camino = cum.map((p, i) => i % paso === 0 || i === n - 1 || i === k80 - 1 ? `L${((i + 1) / n * 100).toFixed(2)} ${(100 - p * 100).toFixed(2)}` : '').join('');
  return { k80, v80: suma(x.slice(0, k80), v), html: `<div class="gl inv-par"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t}%">${t} %</span>`).join('')}</div>
    <div class="gl-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t}%">`).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="M0 100${camino}L100 100Z"/><path d="M0 100${camino}"/></svg>
      <div class="inv-80${x80 > 55 ? ' izq' : ''}" style="width:${x80.toFixed(2)}%"><i></i><em>${items_(k80)} = 80 % del valor</em></div>
      <div class="inv-px"><span>Mayor valor</span><span>${items_(n)}</span></div></div></div>` };
}

// --- Pestañas ---------------------------------------------------------------------
function resumen(c, F, f, met) {
  const D = c.D, x = F(), total = suma(x, v), fm = F('mod'), tm = suma(fm, v);
  // Cantidad por unidad de medida: nunca se suma entre unidades distintas.
  const um = grupos(x, r => r.um, 'n').map(o => ({ u: o.k, q: suma(x.filter(r => r.um === o.k), r => r.cantidad) })).sort((a, b) => b.q - a.q);
  const fd = F('denom'), td = suma(fd, v), sob = fd.filter(r => esSobrante(r.denom_alm)), vs = suma(sob, v), kSob = sob.length ? sob[0].alm : '';
  const eq = D.equipos, veq = suma(eq, v), est = grupos(eq, e => e.est, 'n');
  const det = f.clas1 === GRP1 || !!f.clas1d, c1 = det ? barrasDe(F('clas1d'), r => r.c1, { met, k: 'clas1d', sel: f.clas1d, rot: c1N }) : barrasDe(F('clas1'), r => r.c1g, { met, k: 'clas1', sel: f.clas1, rot: c1N });
  const ga = grupos(fd, r => r.alm, met), tono = {}; let libre = 2;
  ga.forEach(o => { tono[o.k] = o.k === 'PROYECTOS' ? 0 : esSobrante(o.k) ? 1 : Math.min(4, libre++); });
  const P = pareto(x, total);

  return `
    <section class="hero c5"><header><span class="hero-ic">${ico('caja')}</span><div><span class="eti">Valor en bodega</span></div>
      <span class="hero-i"><span class="ins">${items_(x.length)}</span><button class="ins" ${abre('valor', 'lista')}>${ico('lista')}Ver ítems</button></span></header>
      <p class="xl" data-tip="${pesos(total)} COP">${millones(total)}<small class="suf">COP</small></p>
      <div class="inv-mods">${D.mods.map(m => { const rs = fm.filter(r => r.mod === m), vm = suma(rs, v);
        return `<div class="${f.mod === m ? 'sel' : ''}" style="--p:${tm ? (100 * vm / tm).toFixed(1) : 0}%" ${filtra(T, 'mod', m)} ${boton} data-tip="${h(`${modN(m)} · ${pesos(vm)} · ${items_(rs.length)}`)}"><span>${h(modN(m))}<em>${porc(vm, tm, 1)}</em></span><b>${millones(vm)}</b><small>${items_(rs.length)}</small><i></i></div>`; }).join('')}</div>
    </section>
    <div class="c7 mosaico dos">
      ${cifra({ titulo: 'Ítems de material', icono: 'lista', valor: num(x.length), sufijo: x.length ? `${millones(total / x.length)} por ítem` : '', attr: abre('items', 'lista'), tip: x.length ? `Valor promedio por ítem: ${pesos(total / x.length)}` : '',
        grafico: partida(D.mods.map((m, i) => { const k = x.filter(r => r.mod === m).length; return { valor: k, clase: `md${i}`, tip: `${modN(m)}: ${items_(k)}` }; })),
        pie: D.mods.map((m, i) => mu(`md${i}`, `${m} ${num(x.filter(r => r.mod === m).length)}`)).join('') })}
      ${cifra({ titulo: 'Cantidad en stock', icono: 'caja', valor: um.length ? num(um[0].q, um[0].q < 1000 ? 2 : 0) : '—', sufijo: um.length ? umbN(um[0].u) : '', attr: abre('cant', 'lista'), tip: 'La cantidad no se suma entre unidades distintas',
        pie: um.slice(1, 4).map(o => `<span><b>${num(o.q, o.q < 1000 ? 2 : 0)}</b> ${h(umbN(o.u))}</span>`).join('') || '<span>Una sola unidad de medida</span>' })}
      ${cifra({ titulo: 'Sobrante de proyecto', icono: 'alerta', valor: millones(vs), sufijo: 'COP', sel: !!kSob && f.denom === kSob, attr: kSob ? filtra(T, 'denom', kSob) : '', tip: `${pesos(vs)} COP`,
        grafico: partida([{ valor: vs, clase: 'acento', tip: `Sobrante: ${pesos(vs)}` }, { valor: td - vs, clase: 'gris', tip: `Resto: ${pesos(td - vs)}` }]),
        pie: `<span><b>${num(sob.length)}</b> de ${items_(fd.length)}</span><span><b>${porc(vs, td, 1)}</b> del valor</span>` })}
      ${eq.length ? cifra({ titulo: 'Garantía y discrepancia', icono: 'escudo', valor: millones(veq), sufijo: plural(eq.length, 'equipo', 'equipos'), attr: abre('equipos', 'equipos'), tip: `${pesos(veq)} COP · ya incluidos en el valor en bodega: no cambian con los filtros`,
        pie: est.map(o => `<span><b>${num(o.n)}</b> ${h(o.k === 'Garantía' ? 'en garantía' : o.k === 'Discrepancia' ? 'en discrepancia' : o.k.toLowerCase())}</span>`).join('') }) : ''}
    </div>
    ${tarjeta({ ancho: 'c5', titulo: 'Por clasificación 1', icono: 'resumen', extra: det ? `<button class="chip puesto" data-a="c1fuera" data-tip="Volver a la clasificación 1 completa">${h(c1N(GRP1))}${ico('x')}</button>` : '', cuerpo: c1.html })}
    ${tarjeta({ ancho: 'c7', titulo: 'Por almacén', icono: 'caja', cuerpo: ga.length ? dona(ga.map(o => ({ etiqueta: almN(o.k), valor: met === 'n' ? o.n : o.v, texto: met === 'n' ? num(o.n) : millones(o.v), c: tono[o.k],
        tip: `${almN(o.k)}: ${pesos(o.v)} · ${items_(o.n)}`, sel: f.denom === o.k, attr: filtra(T, 'denom', o.k) })), { centro: met === 'n' ? num(fd.length) : millones(td), sub: met === 'n' ? 'ítems' : 'COP' }) : nada() })}
    ${tarjeta({ ancho: 'c8', titulo: 'Concentración del valor', icono: 'ahorro', extra: '<span class="eti">valor acumulado</span>', cuerpo: P.html })}
    <section class="card kpi c4 riesgo"><span class="eti">${ico('rayo')}80 % del valor</span>
      ${P.k80 ? `<p class="m" data-tip="${pesos(P.v80)} COP">${num(P.k80)}<small>de ${items_(x.length)}</small></p>
      ${partida([{ valor: P.k80, clase: 'acento', tip: `${items_(P.k80)}: 80 % del valor` }, { valor: x.length - P.k80, clase: 'gris', tip: `${items_(x.length - P.k80)}: el 20 % restante` }])}
      <p class="pie"><span><b>${porc(P.k80, x.length, 1)}</b> de los ítems</span><span><b>${millones(P.v80)}</b> COP</span></p>
      <ul>${x.slice(0, Math.min(4, P.k80)).map(r => `<li ${abre(r.i)} ${boton} data-tip="${h(`${r.material} · ${r.sis}`)}"><span><b>${h(r.tb)}</b><small>${h(r.c2)}</small></span><em data-tip="${pesos(r.valor)}">${millones(r.valor)}</em></li>`).join('')}</ul>
      <p class="pie-b"><button class="btn" ${abre('pareto', 'lista')}>${ico('lista')}Ver los ${items_(P.k80)}</button></p>` : '<p class="nada-g corta">Sin datos con este filtro</p>'}
    </section>`;
}

function sistemas(F, f, met) {
  return `
    ${topDe(F, f, met, { k: 'sistema', de: r => r.sis, titulo: 'Sistemas', icono: 'ruta', tope: 10, cosas: 'sistemas' })}
    ${topDe(F, f, met, { k: 'tipo', de: r => r.tp, titulo: 'Tipos de material', icono: 'llave', tope: 10, cosas: 'tipos' })}
    ${topDe(F, f, met, { k: 'clas2', de: r => r.c2, titulo: 'Clasificación 2', icono: 'resumen', tope: 12, cosas: 'clasificaciones' })}
    ${topDe(F, f, met, { k: 'tb', de: r => r.tb, titulo: 'Materiales por tipología', icono: 'caja', tope: 12, cosas: 'tipologías' })}`;
}

// Líneas de la evolución: una por módulo y un punto por corte. Entre el último dato de la tabla J. Lozano y el primero del buzón va una marca.
function curvas(pts, mods, rot, tips) {
  const n = pts.length, mayor = Math.max(1, ...pts.flatMap(p => mods.map(m => p[m] || 0))) * 1.08, pot = 10 ** Math.floor(Math.log10(mayor));
  const paso = [1, 2, 5, 10].map(k => k * pot).find(s => mayor / s <= 5), tope = Math.ceil(mayor / paso) * paso, ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  const X = i => (i + .5) / n * 100, Y = val => val / tope * 100, cada = Math.ceil(n / 12), cambio = pts.findIndex((p, i) => i && pts[i - 1].src === 'J' && p.src === 'B');
  return `<div class="gl inv-evo"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${t ? millones(t, 0) : '0'}</span>`).join('')}</div>
    <div class="gl-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${mods.map((m, k) => `<path class="md${k}" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${(100 - Y(p[m] || 0)).toFixed(2)}`).join('')}"/>`).join('')}</svg>
      <div class="inv-pts">${mods.map((m, k) => pts.map((p, i) => `<i class="md${k}" style="left:${X(i).toFixed(2)}%;bottom:${Y(p[m] || 0).toFixed(2)}%"></i>`).join('')).join('')}</div>
      ${cambio > 0 ? `<u class="inv-fte" style="left:${(cambio / n * 100).toFixed(2)}%"><em>Tabla J. Lozano</em><em>Buzón</em></u>` : ''}
      <div class="gl-x">${pts.map((p, i) => `<div data-tip="${h(tips[i])}"><span>${i % cada === 0 || i === n - 1 ? h(rot(p)) : ''}</span></div>`).join('')}</div></div></div>`;
}

// Evolución del valor por módulo: no depende de los filtros.
function evolucion(c) {
  const D = c.D, modo = c.e.evo === 'cortes' ? 'cortes' : 'mensual', pts = D.evol[modo], mods = D.mods, sel = selector('evo', modo, [['mensual', 'Cierre mensual'], ['cortes', 'Cortes semanales']]);
  const barra = nota => `<section class="card barra-f" aria-label="Serie"><div class="filtros"><span class="eti">Serie</span>${sel}${nota}</div></section>`;
  if (!pts.length) return `${barra('')}<div class="bento">${tarjeta({ titulo: 'Evolución del inventario por módulo', icono: 'grafico', cuerpo: nada('Sin datos de evolución') })}</div>`;
  const ult = pts[pts.length - 1], ant = pts[pts.length - 2], pri = pts[0], rot = p => modo === 'mensual' ? mesCorto(p.f.slice(0, 7)) : diaMes(p.f);
  const medidas = [...mods.map(m => [modN(m), p => p[m] || 0, 'caja']), ['Total CSE', p => p.total, 'moneda']];
  const tips = pts.map((p, i) => { const a = pts[i - 1], dif = (val, w) => a ? variacion(val - w, w) : '';
    return `${modo === 'mensual' ? `${mesCorto(p.f.slice(0, 7))} · ` : ''}corte ${fechaCorta(p.f)}${ORIGEN[p.src] ? ` · ${ORIGEN[p.src]}` : ''} · ${mods.map(m => `${modN(m)} ${millones(p[m] || 0)}${dif(p[m] || 0, a && a[m])}`).join(' · ')} · Total ${millones(p.total)}${dif(p.total, a && a.total)}`; });
  // El último mes va parcial si después de su corte aún cabe otro corte semanal: el mes sale de la fecha del dato.
  const finMes = new Date(Date.UTC(+ult.f.slice(0, 4), +ult.f.slice(5, 7), 0)).getUTCDate(), parcial = modo === 'mensual' && finMes - +ult.f.slice(8, 10) >= 7;
  const nota = modo === 'mensual' ? (parcial ? `<span class="eti" data-tip="Cierre: último corte de cada mes">${ico('reloj')}${MESL[+ult.f.slice(5, 7) - 1]} parcial al ${h(fechaCorta(ult.f))}</span>` : '')
    : `<span class="eti">${plural(pts.length, 'informe', 'informes')} del buzón de Inventarios</span>`;
  const m2 = y => millones(y, 2);
  // Las minicolumnas parten cerca del mínimo de la serie, para que se vea el cambio entre cortes.
  const piso = de => { const vs = pts.map(de), mn = Math.min(...vs), mx = Math.max(...vs); return Math.max(0, mn - (mx - mn) * .25); };
  return `${barra(nota)}<div class="bento">
    <div class="c12 mosaico cuatro">${medidas.map(([t, de, icono]) => cifra({ titulo: t, icono, valor: millones(de(ult), 2), sufijo: 'COP', tip: `${pesos(de(ult))} COP · corte ${fechaCorta(ult.f)}`,
      grafico: minicols(pts.map(p => ({ valor: de(p) - piso(de), tip: `${rot(p)}: ${millones(de(p))}` }))),
      pie: `${ant ? `<span data-tip="${conSigno(de(ult) - de(ant), pesos)}"><b>${conSigno(de(ult) - de(ant))}</b> vs ${h(rot(ant))}</span>` : ''}${pts.length > 2 ? `<span data-tip="${conSigno(de(ult) - de(pri), pesos)}"><b>${conSigno(de(ult) - de(pri))}</b> desde ${h(rot(pri))}</span>` : ''}` })).join('')}</div>
    ${tarjeta({ ancho: 'c12', titulo: modo === 'mensual' ? 'Valor en bodega al cierre de cada mes' : 'Valor en bodega en cada corte semanal', icono: 'grafico',
      extra: mods.map((m, k) => mu(`md${k}`, `${modN(m)} · ${millones(ult[m] || 0)}`)).join(''), cuerpo: curvas(pts, mods, rot, tips) })}
    ${tarjeta({ ancho: 'c12', titulo: modo === 'mensual' ? 'Cierres mensuales' : 'Cortes semanales', icono: 'tabla', extra: '<span class="eti">valor en COP</span>',
      cuerpo: `<div class="rollo"><table class="tabla tg"><thead><tr><th>Fecha de corte</th><th>${modo === 'mensual' ? 'Mes' : 'Archivo'}</th>${mods.map(m => `<th class="n">${h(modN(m))}</th>`).join('')}<th class="n">Total</th><th class="n">Variación del total</th></tr></thead>
        <tbody>${pts.map((p, i) => `<tr><td>${h(fechaCorta(p.f))}</td><td>${modo === 'mensual' ? `${h(mesCorto(p.f.slice(0, 7)))}${ORIGEN[p.src] ? ` <span class="ins">${p.src === 'J' ? 'J. Lozano' : 'Buzón'}</span>` : ''}` : h(p.arch || '—')}</td>${mods.map(m => `<td class="n">${corto(p[m], 2)}</td>`).join('')}
          <td class="n"><b>${corto(p.total, 2)}</b></td><td class="n">${i ? `<span data-tip="${conSigno(p.total - pts[i - 1].total, pesos)}">${conSigno(p.total - pts[i - 1].total, m2)}</span>` : '—'}</td></tr>`).join('')}</tbody></table></div>` })}</div>`;
}

// --- Cambios frente al corte anterior: no dependen de los filtros del inventario ----------------
export const COMP = [['Total de ítems', 'n', 1], ['Módulo 3', 'n_m3'], ['Módulo 4', 'n_m4'], ['Módulo 5', 'n_m5'], ['Valor total (COP)', 'valor_total', 1, 1], ['Valor del módulo 3', 'valor_m3', 0, 1], ['Valor del módulo 4', 'valor_m4', 0, 1], ['Valor del módulo 5', 'valor_m5', 0, 1], ['Cantidad total', 'cant_total', 1]];
const DIMS = { clas1: 'Clasificación 1', clas2: 'Clasificación 2', sistema: 'Sistema', tipo: 'Tipo', almacen: 'Código de almacén', denom_alm: 'Almacén' };
function defMov(c) {
  const D = c.D, igual = k => (m, x) => m[k] === x;
  return {
    id: TM, cosa: 'materiales', titulo: 'Movimientos de materiales', icono: 'reinicio', filas: D.movs, por: 25,
    cols: [
      { k: 'mod', t: 'Mód.', val: m => m.mod, html: m => h(m.mod) },
      { k: 'mat', t: 'Material', clase: 'ancha', val: m => m.mat, html: m => `<b>${h(m.mat)}</b><small class="bl">${h(m.tx || SIN)}</small>` },
      { k: 'c2', t: 'Clasificación 2', clase: 'ancha', val: m => m.c2, html: m => `${h(m.c2 || '—')}<small class="bl">${h(almN(m.alm))}</small>` },
      { k: 'tipo', t: 'Movimiento', val: m => MOV[m.tipo][0], html: m => `<span class="ins">${ico(MOV[m.tipo][1])}${MOV[m.tipo][0]}</span>` },
      { k: 'q', t: 'Cantidad', n: 1, val: m => m.q1 - m.q0, html: m => `${num(m.q0, 2)} → ${num(m.q1, 2)}` },
      { k: 'v0', t: 'Valor antes', n: 1, val: m => m.v0, html: m => corto(m.v0) },
      { k: 'v1', t: 'Valor ahora', n: 1, val: m => m.v1, html: m => corto(m.v1) },
      { k: 'dif', t: 'Variación', n: 1, val: m => m.dif, html: m => `<b data-tip="${conSigno(m.dif, pesos)}">${conSigno(m.dif)}</b>` },
    ],
    filtros: [{ k: 'tipo', t: 'Movimiento', ops: Object.keys(MOV).filter(k => D.movs.some(m => m.tipo === k)).map(k => [k, MOV[k][0]]), test: igual('tipo') }, { k: 'mod', t: 'Módulo', ops: opciones(D.movs, m => m.mod, modN), test: igual('mod') }],
    busca: m => `${m.mat} ${m.tx} ${m.c2} ${almN(m.alm)} ${m.pep || ''}`,
  };
}
function cambios(c) {
  const D = c.D, P = D.prev;
  if (!P) return tarjeta({ titulo: 'Cambios frente al corte anterior', icono: 'reinicio', cuerpo: nada('Sin datos del corte anterior') });
  const dm = defMov(c), fm = estadoTabla(c.v, TM), x = filtrar(c.v, dm), sinTipo = filtrar(c.v, dm, ['tipo']), ant = fechaDe(P.corte_ant), act = fechaDe(P.corte_act), A = P.totales || {}, B = D.totales || {};
  const fila = ([t, k, pri, dinero]) => {
    const a = A[k], b = B[k], dif = (b || 0) - (a || 0), val = y => y == null ? '—' : dinero ? corto(y, 2) : num(y);
    return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${a == null || b == null ? '—' : Math.abs(dif) < .5 ? '<span class="eti">sin cambio</span>'
      : `<span class="ins" data-tip="${conSigno(dif, dinero ? pesos : num)}">${conSigno(dif, dinero ? y => millones(y, 2) : num)}${variacion(dif, a)}</span>`}</td></tr>`;
  };
  const listas = [...Object.entries(P.dims_quitadas || {}).filter(([, l]) => l.length).map(([k, l]) => `<b>${h(DIMS[k] || k)}</b>, ya no aparecen: ${l.map(h).join(' · ')}`),
    ...Object.entries(P.dims_nuevas || {}).filter(([, l]) => l.length).map(([k, l]) => `<b>${h(DIMS[k] || k)}</b>, nuevos: ${l.map(h).join(' · ')}`)];
  const sub = `<span class="eti">${plural(x.length, 'material', 'materiales')} · antes <b>${corto(suma(x, m => m.v0))}</b> · ahora <b>${corto(suma(x, m => m.v1))}</b> · variación <b>${conSigno(suma(x, m => m.dif))}</b></span>`;
  return `
    <div class="c12 mosaico cuatro">${['nuevo', 'salio', 'sube', 'baja'].map(k => { const rs = sinTipo.filter(m => m.tipo === k), dv = suma(rs, m => m.dif), total = P.movs && P.movs[k] ? P.movs[k].n : null;
      return cifra({ titulo: MOV[k][0], icono: MOV[k][1], valor: num(rs.length), sufijo: rs.length === 1 ? 'material' : 'materiales', sel: fm.f.tipo === k, attr: filtra(TM, 'tipo', k), tip: `${MOV[k][2]} · ${conSigno(dv, pesos)}`,
        pie: `<span>Valor <b>${conSigno(dv)}</b></span>${total != null && total !== rs.length && !fm.q && !fm.f.mod ? `<span data-tip="La lista del corte trae los de mayor movimiento">${num(total)} en el corte</span>` : ''}` }); }).join('')}</div>
    ${tarjeta({ ancho: 'c12', titulo: 'Totales de un corte al otro', icono: 'tabla', extra: '<span class="eti">de todo el inventario: no cambian con los filtros</span>',
      cuerpo: `<div class="rollo"><table class="tabla comp"><thead><tr><th>Indicador</th><th class="n">${h(ant)}</th><th class="n">${h(act)}</th><th class="n">Variación</th></tr></thead><tbody>${COMP.map(fila).join('')}</tbody></table></div>
        <p class="nota">${P.ajuste ? `<b>Ajuste</b>: ${h(P.ajuste)}. ` : ''}${listas.length ? `${listas.join('. ')}. ` : ''}${P.fuente_act ? `Fuente: <b>${h(P.fuente_act)}</b>` : ''}${D.archivos.length ? ` · archivo <b>${h(D.archivos.join(' · '))}</b>` : ''}${generado(D) ? ` · datos generados el ${h(generado(D))}` : ''}.</p>` })}
    ${tarjetaTabla(c.v, { ...dm, cabecera: sub })}`;
}

export function vista(c) {
  const tab = c.e.tab || 'resumen', tabs = pestanas('tab', tab, [['resumen', 'Resumen'], ['sistemas', 'Sistemas y materiales'], ['evolucion', 'Evolución'], ['cambios', 'Cambios del corte', c.D.movs.length || null]]);
  if (tab === 'evolucion') return `${tabs}${evolucion(c)}`;
  if (tab === 'cambios') return `${tabs}<div class="bento">${cambios(c)}</div>`;
  const { d, F, met } = def(c), f = estadoTabla(c.v, T).f, x = F(), total = suma(x, v), ums = [...new Set(x.map(r => r.um))];
  const totales = `<span class="eti">${items_(x.length)} · <b data-tip="${pesos(total)} COP">${millones(total)}</b> COP · ${porc(total, c.D.total, 1)} del inventario · ${ums.length === 1 ? `${num(suma(x, r => r.cantidad), 2)} ${h(umbN(ums[0]))}`
    : `<span data-tip="Unidades distintas: la cantidad no se suma">${ums.length ? 'varias unidades' : '—'}</span>`}</span>`;
  return `${tabs}${barraFiltros(c.v, d)}<div class="bento">${tab === 'sistemas' ? sistemas(F, f, met) : resumen(c, F, f, met)}${tarjetaTabla(c.v, { ...d, cabecera: totales })}</div>`;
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
  return ventana({ titulo: `${r.material || 'Sin código'} · ${r.tb}`, sub: `${c1N(r.c1)} · ${r.c2} · ${almN(r.alm)}`, insignias: `<span class="ins">${h(modN(r.mod))}</span>`, cuerpo: `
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
    ${rs.length ? `<div class="rollo"><table class="tabla tg"><thead><tr><th>Mód.</th><th>Material</th><th>Descripción</th><th>Clasificación 2</th><th>Sistema</th><th class="n">Cantidad</th><th class="n">Valor (COP)</th></tr></thead>
      <tbody>${vis.map(r => `<tr class="clic" ${abre(r.i)}><td>${h(r.mod)}</td><td><b>${h(r.material)}</b></td><td class="ancha">${h(r.tb)}${diam(r) ? `<small class="bl">${h(r.diam)}</small>` : ''}</td><td class="ancha">${h(r.c2)}</td><td class="ancha">${h(r.sis)}</td><td class="n">${num(r.cantidad, 2)} ${h(r.umb)}</td><td class="n"><b data-tip="${pesos(r.valor)}">${millones(r.valor)}</b></td></tr>`).join('')}</tbody></table></div>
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
export function ficha(d, c) {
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
