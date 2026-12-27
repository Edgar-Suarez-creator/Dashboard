// Gráficos sin bibliotecas. El estado nunca depende solo del color: siempre hay forma y rótulo.
import { $, h, num, pct, ico } from './util.js';

// Un elemento del gráfico puede ser un botón: `attr` trae sus atributos ya escapados.
const accion = i => i.attr ? ` ${i.attr} role="button" tabindex="0"` : i.a ? ` data-a="${i.a}" data-o="${h(i.o)}" role="button" tabindex="0"` : '';

// Barras horizontales sobre una escala común.
// item: {pre (HTML propio), etiqueta, sub, valor, texto, html (HTML propio), tipo: ''|'acento'|'suave'|'rayado', partes: [{valor, tipo}], nota, tip, sel, a, o}
export function barras(items, { max, marca, ticks, fmt = num } = {}) {
  max = max || Math.max(...items.map(i => i.valor || 0)) * 1.1 || 1;
  const eje = (ticks || []).filter(t => t <= max), n = items.length;
  return `<div class="gb">
    <div class="gb-rej" style="grid-row:1/span ${n}">${eje.map(t => `<i style="left:${pct(t / max)}"></i>`).join('')}${marca ? `<u style="left:${pct(marca.valor / max)}"><em>${h(marca.texto)}</em></u>` : ''}</div>
    ${items.map((i, f) => `<div class="gb-f${i.sel ? ' sel' : ''}" style="grid-row:${f + 1}" data-tip="${h(i.tip || '')}"${accion(i)}>
      <span class="gb-e">${i.pre || ''}${i.etiqueta ? `<b>${h(i.etiqueta)}</b>` : ''}${i.sub ? `<small>${h(i.sub)}</small>` : ''}</span>
      <div class="gb-t${i.antes != null ? ' doble' : ''}">${i.antes != null ? `<i class="${i.tipo || ''}" style="width:${pct(i.valor / max)}"></i><i class="gris" style="width:${pct(i.antes / max)}"></i>` : i.tipo === 'rayado' ? `<i class="rayado"><s>${h(i.nota || '')}</s></i>` : i.partes ? `<div class="gb-p">${i.partes.filter(p => p.valor > 0).map(p => `<i class="${p.tipo || ''}" style="width:${pct(p.valor / max)}"></i>`).join('')}</div>` : i.valor || i.cero ? `<i class="${i.tipo || ''}" style="width:${pct(i.valor / max)};animation-delay:${f * 60}ms"></i>` : ''}</div>
      <span class="gb-v">${i.html || h(i.texto)}</span>
    </div>`).join('')}
    ${eje.length ? `<div class="gb-eje" style="grid-row:${n + 1}">${eje.map(t => `<span style="left:${pct(t / max)}">${h(fmt(t))}</span>`).join('')}</div>` : ''}
  </div>`;
}

// Columnas por periodo, con rejilla; lo pendiente va encima de lo comprado. item: {etiqueta, valor, pendiente, tip, sel}
export function columnas(items) {
  const total = i => (i.valor || 0) + (i.pendiente || 0), max = Math.max(...items.map(total)) || 1;
  const salto = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1e6].find(x => max / x <= 6) || 5e6, tope = Math.ceil(max / salto) * salto;
  const pasos = Array.from({ length: Math.round(tope / salto) + 1 }, (_, i) => i * salto).reverse();
  return `<div class="gc"><div class="gc-y">${pasos.map(p => `<span style="bottom:${p / tope * 100}%">${p ? num(p / 1000) + 'k' : '0'}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${pasos.map(p => `<hr style="bottom:${p / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${accion(i)}><div class="gc-b">${total(i) ? `<div style="height:${pct(total(i) / tope)};animation-delay:${n * 25}ms">${i.sel ? `<em>${num(total(i) / 1000)}k</em>` : ''}${i.pendiente ? `<i class="pend" style="flex:${i.pendiente}"></i>` : ''}${i.valor ? `<i style="flex:${i.valor}"></i>` : ''}</div>` : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}

// Línea de tiempo que cabe siempre en su tarjeta: un carril por recurso (taladro), sus visitas como barras y los hitos como rombos.
// carriles: [{etiqueta, barras: [{ini, fin, texto, corto, tipo, tip, sel, attr}], hitos: [{f, tip, attr}]}]. Fechas AAAA-MM-DD.
export function carriles(filas, { desde, hasta, hoy }) {
  const d = f => Date.parse(f) / 864e5, a = d(desde), total = d(hasta) - a + 1, x = f => Math.max(0, Math.min(1, (d(f) - a) / total)), meses = [], M = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
  for (let t = new Date(desde.slice(0, 7) + '-01T00:00:00Z'); t.toISOString().slice(0, 10) <= hasta; t.setUTCMonth(t.getUTCMonth() + 1)) { const f = t.toISOString().slice(0, 10); if (f >= desde) meses.push([x(f), M[t.getUTCMonth()] + (t.getUTCMonth() ? '' : ' ' + f.slice(0, 4))]); }
  return `<div class="gca"><div class="gca-r"><div class="gca-m">${meses.map(([p, t]) => `<span style="left:${pct(p)}">${t}</span>`).join('')}<em style="left:${pct(x(hoy))}">Hoy</em></div>
    ${filas.map(f => `<b class="gca-e">${h(f.etiqueta)}</b><div class="gca-t">${meses.map(([p]) => `<u style="left:${pct(p)}"></u>`).join('')}<u class="hoy" style="left:${pct(x(hoy))}"></u>${f.barras.filter(b => b.fin >= desde && b.ini <= hasta).map(b => `<div class="gca-b ${b.tipo || ''}${b.sel ? ' sel' : ''}" style="left:${pct(x(b.ini))};width:calc(${pct(x(b.fin) - x(b.ini))} - 2px)" data-tip="${h(b.tip || '')}"${accion(b)}><span>${h(b.texto)}</span><span class="co">${h(b.corto || b.texto)}</span></div>`).join('')}${(f.hitos || []).filter(b => b.f >= desde && b.f <= hasta).map(b => `<s style="left:${pct(x(b.f))}" data-tip="${h(b.tip || '')}"${accion(b)}></s>`).join('')}</div>`).join('')}</div></div>`;
}

// Dona de composición. item: {etiqueta, valor, texto, tip, c (número de color, si no es el de su orden)}
// Columnas sobre una escala dada. Con `antes`, cada posición lleva dos: la que se mide y, en gris, la referencia.
// item: {etiqueta, valor, antes, tipo: ''|'acento', tip, sel, attr}
export function series(items, { tope, ticks, fmt = num }) {
  const par = items.some(i => i.antes != null), eje = [...ticks].reverse();
  const col = (v, tipo, n, cero) => cero ? `<div class="cero"><i class="${tipo || ''}"></i></div>` : `<div style="height:${pct((v || 0) / tope)};animation-delay:${n * 25}ms">${v ? `<i class="${tipo || ''}" style="flex:1"></i>` : ''}</div>`;
  return `<div class="gc gmes"><div class="gc-y">${eje.map(t => `<span style="bottom:${t / tope * 100}%">${h(fmt(t))}</span>`).join('')}</div>
    <div class="gc-a"><div class="gc-r">${eje.map(t => `<hr style="bottom:${t / tope * 100}%">`).join('')}</div>
      ${items.map((i, n) => `<div class="gc-c${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${accion(i)}><div class="gc-b${par ? ' gc-dos' : ''}">${col(i.valor, i.tipo, n, i.cero)}${par ? col(i.antes, 'gris', n) : ''}</div><span>${h(i.etiqueta)}</span></div>`).join('')}
    </div></div>`;
}
// Barras que salen de un eje central: a la derecha lo que sube y a la izquierda lo que baja. item: {etiqueta, valor (con signo), texto, tip}
export function cambios(items) {
  const tope = Math.max(...items.map(i => Math.abs(i.valor)), 0) || 1;
  return `<div class="gd">${items.map(i => `<div class="gd-f" data-tip="${h(i.tip || '')}"><span class="gb-e"><b>${h(i.etiqueta)}</b></span>
    <div class="gd-t">${i.valor ? `<i class="${i.valor > 0 ? 'sube' : 'baja'}" style="width:${(50 * Math.abs(i.valor) / tope).toFixed(2)}%"></i>` : ''}</div><span class="gb-v">${h(i.texto)}</span></div>`).join('')}</div>`;
}
export function dona(items, { centro, sub }) {
  const total = items.reduce((s, i) => s + i.valor, 0) || 1;
  let giro = 0;
  const arcos = items.map((i, n) => {
    const p = i.valor / total * 100, a = `<circle class="q${i.c ?? n}" r="15.915" cx="21" cy="21" pathLength="100" stroke-dasharray="${Math.max(0, p - 1).toFixed(2)} ${(100 - p + 1).toFixed(2)}" stroke-dashoffset="${(25 - giro).toFixed(2)}" data-tip="${h(i.tip || '')}"/>`;
    giro += p;
    return a;
  }).join('');
  return `<div class="gdn"><div class="gdn-a"><svg viewBox="0 0 42 42" role="img" aria-label="${h(centro)} ${h(sub)}"><circle class="base" r="15.915" cx="21" cy="21"/>${arcos}</svg>
    <p><b${String(centro).length > 6 ? ' class="lg"' : ''}>${h(centro)}</b><small>${h(sub)}</small></p></div>
    <ul>${items.map((i, n) => `<li class="${i.sel ? 'sel' : ''}" data-tip="${h(i.tip || '')}"${accion(i)}><i class="q${i.c ?? n}"></i><span>${h(i.etiqueta)}</span><b>${h(i.texto)}</b><small>${num(i.valor / total * 100)} %</small></li>`).join('')}</ul></div>`;
}

// Medidores de media luna frente a un mínimo común.
// item: {pre, valor, html, unidad, tipo: ''|'na'|'sim'|'copia'|'bajo', pie (HTML propio), tip, sel, a, o}
export function medidores(items, { minimo, max, marca }) {
  const R = 50, cx = 60, cy = 60, arco = `M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}`;
  const a = Math.PI * (minimo / max), x = r => (cx - r * Math.cos(a)).toFixed(1), y = r => (cy - r * Math.sin(a)).toFixed(1);
  return `<div class="gm">${items.map((i, n) => {
    const medible = i.valor != null && i.tipo !== 'na' && i.tipo !== 'copia';
    return `<div class="gm-i ${i.tipo || ''}${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${accion(i)}>
      <div class="gm-a"><svg viewBox="0 0 120 66" aria-hidden="true"><path class="base" d="${arco}"/>
        ${medible ? `<path class="val" d="${arco}" pathLength="100" style="--p:${(Math.min(1, i.valor / max) * 100).toFixed(2)};animation-delay:${n * 80}ms"/>
        <path class="min" d="M${x(R - 9)} ${y(R - 9)}L${x(R + 9)} ${y(R + 9)}"/>` : ''}</svg>
        <div class="gm-c">${i.html || ''}<small>${h(i.unidad || '')}</small></div></div>
      <p class="gm-p">${i.pre || ''}${i.pie || ''}</p>
    </div>`;
  }).join('')}</div>${marca ? `<p class="gm-l"><i></i>${h(marca)}</p>` : ''}`;
}

// Plazos sobre una línea de tiempo común. item: {pre, valor, html, tipo: ''|'suave'|'rayado', nota, tip, sel, a, o}
export function plazos(items, { paso = 7, unidad = '' } = {}) {
  const max = Math.max(paso, Math.ceil(Math.max(...items.map(i => i.valor || 0)) / paso) * paso), n = items.length;
  const eje = Array.from({ length: Math.round(max / paso) + 1 }, (_, i) => i * paso);
  return `<div class="gp">
    <div class="gp-rej" style="grid-row:1/span ${n}">${eje.map(t => `<i style="left:${pct(t / max)}"></i>`).join('')}</div>
    ${items.map((i, f) => `<div class="gp-f${i.sel ? ' sel' : ''}" style="grid-row:${f + 1}" data-tip="${h(i.tip || '')}"${accion(i)}>
      <span class="gp-e">${i.pre || ''}</span>
      <div class="gp-t">${i.tipo === 'rayado' ? `<s>${h(i.nota || '')}</s>` : `<i class="${i.tipo || ''}" style="width:${pct((i.valor || 0) / max)};animation-delay:${f * 70}ms"></i><span style="left:${pct((i.valor || 0) / max)}">${i.html || ''}</span>`}</div>
    </div>`).join('')}
    <div class="gp-eje" style="grid-row:${n + 1}">${eje.map(t => `<span style="left:${pct(t / max)}">${t}</span>`).join('')}</div>
  </div>`;
}

// Anillos de proporción. item: {pre, valor, html, unidad, falta (texto), pie (HTML propio), tip, sel, a, o, tipo}
export function anillos(items, { max, partes, clase = '' }) {
  const cortes = partes && partes <= 24 ? Array.from({ length: partes }, (_, i) => `<path class="corte" d="M21 2V8" transform="rotate(${i * 360 / partes} 21 21)"/>`).join('') : '';
  return `<div class="ga ${clase}">${items.map((i, n) => `<div class="ga-i ${i.tipo || ''}${i.valor == null ? ' sin' : ''}${i.sel ? ' sel' : ''}" data-tip="${h(i.tip || '')}"${accion(i)}>
    <div class="ga-a"><svg viewBox="0 0 42 42" aria-hidden="true"><circle class="base" r="16" cx="21" cy="21"/>
      ${i.valor != null ? `<circle class="val" r="16" cx="21" cy="21" pathLength="100" style="--p:${(Math.min(1, i.valor / max) * 100).toFixed(2)};animation-delay:${n * 80}ms"/>${cortes}` : ''}</svg>
      <div class="ga-c">${i.valor != null ? `${i.html || ''}<small>${h(i.unidad || '')}</small>` : ico(i.tipo === 'copia' ? 'copia' : 'alerta')}</div></div>
    <p class="ga-p">${i.pre || ''}${i.pie || ''}</p>
  </div>`).join('')}</div>`;
}

// Línea de tendencia mínima para acompañar una cifra.
export function chispa(vals) {
  const max = Math.max(...vals) || 1, n = vals.length - 1 || 1;
  const pts = vals.map((v, i) => `${(i / n * 100).toFixed(2)} ${(30 - v / max * 27).toFixed(2)}`);
  return `<svg class="gs" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="M0 32L${pts.join('L')}L100 32Z"/><path class="linea" d="M${pts.join('L')}"/></svg>`;
}

// Matriz de puntos: una unidad por punto. item: {on, tipo, tip}
export const puntos = (items, clase = '') => `<div class="gpt ${clase}">${items.map(i => `<i class="${i.on ? 'on' : ''} ${i.tipo || ''}" data-tip="${h(i.tip || '')}"></i>`).join('')}</div>`;

// Columnas diminutas para acompañar una cifra: una por elemento. item: {valor, tipo, tip}
export const minicols = items => {
  const max = Math.max(1, ...items.map(i => i.valor || 0));
  return `<div class="gmc">${items.map(i => `<i class="${i.tipo || ''}" style="height:${pct((i.valor || 0) / max)}" data-tip="${h(i.tip || '')}"></i>`).join('')}</div>`;
};

// Barra partida en proporciones. parte: {valor, clase, tip}
export const partida = partes => {
  const total = partes.reduce((s, p) => s + p.valor, 0) || 1;
  return `<div class="gpa">${partes.filter(p => p.valor > 0).map(p => `<i class="${p.clase || ''}" style="flex:${(p.valor / total * 100).toFixed(2)}" data-tip="${h(p.tip || '')}"></i>`).join('')}</div>`;
};

// Cadena de huellas: cada eslabón guarda la huella del anterior. entrada: {n, huella, tip}
export function cadena(entradas, { rota, max = 7 } = {}) {
  const vis = entradas.slice(-max), ocultas = entradas.length - vis.length;
  return `<div class="gk">${vis.reverse().map(e => `<span class="es${rota && e.n >= rota ? ' rota' : ''}" data-tip="${h(e.tip || '')}"><b>${e.n}</b><code>${h(e.huella.slice(0, 6))}</code></span>`).join('')}${ocultas ? `<span class="es mas" data-tip="${ocultas} eslabones anteriores">+${ocultas}</span>` : ''}</div>`;
}

// Una sola etiqueta flotante para toda la aplicación.
export function activarTips() {
  const tip = $('#tip');
  document.addEventListener('pointermove', e => {
    const el = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!el || !el.dataset.tip) { tip.hidden = true; return; }
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, e.clientX + 14)) + 'px';
    tip.style.top = Math.max(8, e.clientY - r.height - 12) + 'px';
  });
  document.addEventListener('pointerleave', () => { tip.hidden = true; });
}
