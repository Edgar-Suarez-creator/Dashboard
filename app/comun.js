// Piezas que comparten todos los tableros, además de las de Orinoco (util.js, tabla.js, graficos.js).
// Todo devuelve HTML; el texto que viene de los datos pasa por h() antes de entrar.
import { h, ico, num, pct } from './util.js';

// --- Texto y fechas --------------------------------------------------------------
export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const noFecha = x => String(x).replace(/[<>&"]/g, ' ').trim();   // un texto que no es fecha se muestra tal cual, no como «NaN undefined»
export const fechaCorta = iso => iso && !/^\d{4}-\d\d-\d\d/.test(iso) ? noFecha(iso) : iso ? `${+String(iso).slice(8, 10)} ${MESES[+String(iso).slice(5, 7) - 1]} ${String(iso).slice(0, 4)}` : '—';   // 23 dic 2026
export const mesCorto = ym => ym && !/^\d{4}-\d\d/.test(ym) ? noFecha(ym) : ym ? `${MESES[+String(ym).slice(5, 7) - 1]} ${String(ym).slice(2, 4)}` : '—';                                        // dic 26
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const masDias = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
export const millones = (n, d = 1) => n == null ? '—' : Math.abs(n) >= 1e9 ? `${num(n / 1e9, d)} mil M` : Math.abs(n) >= 1e6 ? `${num(n / 1e6, d)} M` : num(n);   // pesos, en corto
export const porc = (a, b, d = 0) => b ? `${num(100 * a / b, d)} %` : '—';
export const agrupar = (filas, de) => filas.reduce((m, f) => { const k = de(f); (m.get(k) || m.set(k, []).get(k)).push(f); return m; }, new Map());
export const suma = (filas, de) => filas.reduce((t, f) => t + (de(f) || 0), 0);

// --- Atributos de acción ---------------------------------------------------------
export const boton = 'role="button" tabindex="0"';
// Guarda un valor en el estado propio del tablero (c.e) y repinta: pestaña interna, modo de una gráfica, zoom…
export const pon = (k, val) => `data-a="pon" data-k="${h(k)}" data-val="${h(val)}"`;
export const alterna = k => `data-a="alt" data-k="${h(k)}"`;
// Abre la ficha: el módulo recibe (d, c) en su función `ficha` y devuelve el HTML de la ventana.
export const abre = (id, tipo = '') => `data-a="ficha" data-id="${h(id)}"${tipo ? ` data-tipo="${h(tipo)}"` : ''}`;

// --- Tarjetas --------------------------------------------------------------------
// Cifra con su gráfico pequeño debajo. `valor` y `pie` ya son HTML. Con `attr` (por ejemplo filtra(...)), la tarjeta entera es un botón.
export const cifra = ({ titulo, icono = 'grafico', valor, sufijo = '', grafico = '', pie = '', tip = '', attr = '', sel = false, clase = '' }) =>
  `<section class="card kpi${sel ? ' sel' : ''}${clase ? ' ' + clase : ''}"${tip ? ` data-tip="${h(tip)}"` : ''}${attr ? ` ${attr} ${boton}` : ''}><span class="eti">${ico(icono)}${h(titulo)}</span><p class="m">${valor}${sufijo ? `<small>${h(sufijo)}</small>` : ''}</p>${grafico}${pie ? `<p class="pie">${pie}</p>` : ''}</section>`;
export const tarjeta = ({ id = '', ancho = 'c12', titulo, icono = 'grafico', extra = '', cuerpo, foco = false, clase = '' }) =>
  `<section class="card ${ancho}${foco ? ' foco' : ''}${clase ? ' ' + clase : ''}"${id ? ` id="${h(id)}"` : ''}><header class="cab-c"><h2>${ico(icono)}${h(titulo)}</h2>${extra}</header>${cuerpo}</section>`;
export const nada = (t = 'Sin datos con este filtro') => `<p class="nada-g">${h(t)}</p>`;
// Pestañas dentro de un tablero. items: [[valor, texto, cuenta]]. El valor elegido queda en c.e[k].
export const pestanas = (k, activa, items) => `<div class="tabs" role="tablist">${items.map(([v, t, n]) => `<button role="tab" aria-selected="${v === activa}" ${pon(k, v)}>${h(t)}${n != null ? `<span class="cta">${h(n)}</span>` : ''}</button>`).join('')}</div>`;
// Selector corto de dos o tres opciones, en la cabecera de una tarjeta.
export const selector = (k, activa, items) => `<span class="sel-c">${items.map(([v, t]) => `<button class="chip" aria-pressed="${v === activa}" ${pon(k, v)}>${h(t)}</button>`).join('')}</span>`;

// --- Ficha (ventana de detalle) ----------------------------------------------------
// pares: [[rótulo, HTML]]; los vacíos no se pintan.
export const datos = pares => `<dl class="fd-d">${pares.filter(p => p && p[1] != null && p[1] !== '').map(([dt, dd]) => `<div><dt>${h(dt)}</dt><dd>${dd}</dd></div>`).join('')}</dl>`;
export const texto = (titulo, t) => t ? `<section class="fd-t"><h3>${h(titulo)}</h3><p>${h(t)}</p></section>` : '';
export const ficha = ({ titulo, sub = '', insignias = '', cuerpo }) =>
  `<header class="fd-c"><div><h2>${h(titulo)}</h2>${sub ? `<p>${h(sub)}</p>` : ''}</div><span class="fichas">${insignias}</span><button class="icb" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button></header><div class="fd-b">${cuerpo}</div>`;

// --- Exportar ----------------------------------------------------------------------
// columnas: [[título, fila => valor]]. Separador «;» y marca de UTF-8, para que Excel lo abra bien.
export function descargarCSV(nombre, columnas, filas) {
  const celda = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\ufeff' + [columnas.map(c => celda(c[0])).join(';'), ...filas.map(f => columnas.map(c => celda(c[1](f))).join(';'))].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nombre.endsWith('.csv') ? nombre : nombre + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// --- Gráficos que Orinoco no traía ---------------------------------------------------
// Paso del eje: el más fino que deja como mucho seis tramos, para que la curva llegue cerca del tope (1.064 → tope 1.200, no 2.000).
const pasoDe = tope => { const p = Math.pow(10, Math.floor(Math.log10(tope || 1))); return [.2, .5, 1, 2, 5, 10].map(k => k * p).filter(x => x >= 1 || tope < 1).find(x => tope / x <= 6) || 10 * p; };
// Líneas sobre una escala común (curva S, evolución). series: [{nombre, tipo: ''|'acento'|'gris'|'pend', puntos: [n|null], area}]
// etiquetas: una por punto. marca: índice de la etiqueta que lleva la línea vertical (hoy, corte). attr: i => atributos del punto i (clic).
export function lineas(series, { etiquetas, fmt = num, max, marca, attr } = {}) {
  const n = etiquetas.length, mayor = max || Math.max(1, ...series.flatMap(s => s.puntos.filter(v => v != null)));
  const paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso, ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  const x = i => (i + .5) / n * 100, y = v => 100 - v / tope * 100, cada = Math.ceil(n / 12);
  const camino = s => { let d = '', sigue = false; s.puntos.forEach((v, i) => { if (v == null) { sigue = false; return; } d += `${sigue ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`; sigue = true; }); return d; };
  const ultimo = s => { for (let i = s.puntos.length - 1; i >= 0; i--) if (s.puntos[i] != null) return i; return 0; };
  return `<div class="gl"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${h(fmt(t))}</span>`).join('')}</div>
    <div class="gl-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.filter(s => s.area).map(s => `<path class="area ${s.tipo || ''}" d="${camino(s)}L${x(ultimo(s)).toFixed(2)} 100L${x(s.puntos.findIndex(v => v != null)).toFixed(2)} 100Z"/>`).join('')}${series.map(s => `<path class="${s.tipo || ''}" d="${camino(s)}"/>`).join('')}</svg>
      ${marca != null && marca >= 0 ? `<u style="left:${x(marca)}%"></u>` : ''}
      <div class="gl-x">${etiquetas.map((e, i) => `<div data-tip="${h(`${e} · ${series.filter(s => s.puntos[i] != null).map(s => `${s.nombre} ${fmt(s.puntos[i])}`).join(' · ')}`)}"${attr ? ` ${attr(i)} ${boton}` : ''}><span>${i % cada === 0 || i === n - 1 ? h(e) : ''}</span></div>`).join('')}</div></div></div>`;
}
// Dos columnas por posición sobre la misma escala (programado y ejecutado, aperturas y cierres).
// items: [{etiqueta, a, b, tip, sel, attr}]. tipoA y tipoB: ''|'acento'|'gris'|'pend'.
export function columnasPar(items, { tipoA = '', tipoB = 'gris', fmt = num, max } = {}) {
  const mayor = max || Math.max(1, ...items.flatMap(i => [i.a || 0, i.b || 0])), paso = pasoDe(mayor), tope = Math.ceil(mayor / paso) * paso;
  const ticks = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso).reverse();
  const col = (v, tipo, n) => `<div style="height:${pct((v || 0) / tope)};animation-delay:${n * 20}ms">${v ? `<i class="${tipo}" style="flex:1"></i>` : ''}</div>`;
  return `<div class="gc gmes"><div class="gc-y">${ticks.map(t => `<span style="bottom:${t / tope * 100}%">${h(fmt(t))}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${ticks.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${i.attr ? ` ${i.attr} ${boton}` : ''}><div class="gc-b gc-dos">${col(i.a, tipoA, n)}${col(i.b, tipoB, n)}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}
// Matriz de dos entradas: la intensidad del fondo es el valor. celda(fila, col) → {valor, tip, attr, sel} o null.
export function matriz(filas, cols, celda, { esquina = '', total = true, fmt = num } = {}) {
  const vals = filas.map(f => cols.map(c => celda(f, c))), mayor = Math.max(1, ...vals.flat().map(v => (v && v.valor) || 0));
  const td = v => !v || !v.valor ? '<td class="cero">—</td>' : `<td class="${v.valor / mayor > .55 ? 'osc' : ''}${v.sel ? ' sel' : ''}" style="--p:${(v.valor / mayor).toFixed(3)}"${v.tip ? ` data-tip="${h(v.tip)}"` : ''}${v.attr ? ` ${v.attr} ${boton}` : ''}>${h(fmt(v.valor))}</td>`;
  const sumaF = i => vals[i].reduce((t, v) => t + ((v && v.valor) || 0), 0), sumaC = j => vals.reduce((t, r) => t + ((r[j] && r[j].valor) || 0), 0);
  return `<div class="rollo"><table class="gmx"><thead><tr><th>${h(esquina)}</th>${cols.map(c => `<th>${h(c)}</th>`).join('')}${total ? '<th class="t">Total</th>' : ''}</tr></thead>
    <tbody>${filas.map((f, i) => `<tr><th>${h(f)}</th>${vals[i].map(td).join('')}${total ? `<td class="t">${h(fmt(sumaF(i)))}</td>` : ''}</tr>`).join('')}</tbody>
    ${total ? `<tfoot><tr><th>Total</th>${cols.map((c, j) => `<td class="t">${h(fmt(sumaC(j)))}</td>`).join('')}<td class="t">${h(fmt(filas.reduce((t, f, i) => t + sumaF(i), 0)))}</td></tr></tfoot>` : ''}</table></div>`;
}
// Línea de tiempo (Gantt). Fechas AAAA-MM-DD. px: ancho de un día.
// filas: [{etiqueta, sub, nivel (sangría), attr, clase, barras: [{ini, fin, tipo: ''|'acento'|'gris'|'pend'|'suave', texto, tip, attr, avance (0–1)}], hitos: [{f, tipo, tip, attr}]}]
export function gantt(filas, { desde, hasta, hoy, px = 4, marcas = [] } = {}) {
  const total = diasEntre(desde, hasta) + 1, X = f => diasEntre(desde, f) * px, meses = [];
  for (let d = new Date(desde.slice(0, 7) + '-01T00:00:00Z'); d.toISOString().slice(0, 10) <= hasta; d.setUTCMonth(d.getUTCMonth() + 1)) {
    const ini = d.toISOString().slice(0, 10), sig = new Date(d); sig.setUTCMonth(sig.getUTCMonth() + 1);
    const a = Math.max(0, X(ini)), b = Math.min(total * px, X(sig.toISOString().slice(0, 10)));
    // Un mes que entra a medias (el eje no empieza en día 1) lleva su rótulo solo si cabe: completo, la inicial o nada.
    if (b > a) meses.push(`<span style="left:${a}px;width:${b - a}px">${px * 30 >= 54 && b - a >= 54 ? mesCorto(ini) : b - a >= 16 ? MESES[d.getUTCMonth()][0].toUpperCase() : ''}</span>`);
  }
  const lineaDe = (f, clase, tip) => f && f >= desde && f <= hasta ? `<u class="${clase}" style="left:${X(f)}px"${tip ? ` data-tip="${h(tip)}"` : ''}></u>` : '';
  const barra = b => { const ini = b.ini < desde ? desde : b.ini, fin = b.fin > hasta ? hasta : b.fin; if (!b.ini || !b.fin || fin < desde || ini > hasta) return '';
    return `<i class="${b.tipo || ''}" style="left:${X(ini)}px;width:${Math.max(3, (diasEntre(ini, fin) + 1) * px)}px"${b.tip ? ` data-tip="${h(b.tip)}"` : ''}${b.attr ? ` ${b.attr} ${boton}` : ''}>${b.avance != null ? `<em style="width:${Math.round(Math.max(0, Math.min(1, b.avance)) * 100)}%"></em>` : ''}${b.texto ? `<b>${h(b.texto)}</b>` : ''}</i>`; };
  return `<div class="gg" style="--ancho:${total * px}px"><div class="gg-r">
    <div class="gg-f gg-m"><div class="gg-e"></div><div class="gg-t">${meses.join('')}</div></div>
    ${filas.map(f => `<div class="gg-f${f.clase ? ' ' + f.clase : ''}"><div class="gg-e n${f.nivel || 0}"${f.attr ? ` ${f.attr} ${boton}` : ''}><b>${h(f.etiqueta)}</b>${f.sub ? `<small>${h(f.sub)}</small>` : ''}</div>
      <div class="gg-t">${(f.barras || []).map(barra).join('')}${(f.hitos || []).map(x => x.f >= desde && x.f <= hasta ? `<s class="${x.tipo || ''}" style="left:${X(x.f)}px"${x.tip ? ` data-tip="${h(x.tip)}"` : ''}${x.attr ? ` ${x.attr} ${boton}` : ''}></s>` : '').join('')}</div></div>`).join('')}
    <div class="gg-l">${lineaDe(hoy, 'hoy', hoy ? `Hoy · ${fechaCorta(hoy)}` : '')}${marcas.map(m => lineaDe(m.f, m.clase || 'marca', m.tip)).join('')}</div>
  </div></div>`;
}
