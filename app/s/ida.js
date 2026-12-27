// IDA: informe ejecutivo de incorporación de activos. Lee el objeto DATA escrito dentro del script de la página publicada.
// Inventario de funciones que cumple: inventario/12_ida.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, anillos, series, partida } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla, opciones } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, datos, ficha as ventana, descargarCSV, fechaCorta, plural, lineas, abre, suma } from '../comun.js';

export const estilos = true;
const T = 'ida';
// Nombre, unidad e icono de cada disciplina. Una disciplina nueva en los datos sale con su sigla.
const DISC = { CAR: ['Caracterización', 'equipos', 'lista'], CAT: ['Catalogación', 'repuestos', 'caja'], RBI: ['Mantenimiento RBI', 'equipos', 'escudo'], RCM: ['Mantenimiento RCM', 'equipos', 'llave'] };
const nombre = k => (DISC[k] || [k])[0], unidad = k => (DISC[k] || [0, 'unidades'])[1], icono = k => (DISC[k] || [0, 0, 'grafico'])[2];
const dec = (n, d = 1) => n == null ? '—' : Number(n).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const limpio = s => String(s ?? '').replace(/\s+/g, ' ').trim();
// «ECU21212 CAÑO SUR ESTE M4» → «Caño Sur Este M4»
const sistemaDe = p => limpio(String(p.sistema || '').replace(p.codigo, '')).toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
// Semáforo de avance: 70 % o más, de 40 a 70 % y menos de 40 %.
const TRAMOS = [['alto', '70 % o más', 'on', ''], ['medio', '40 a 70 %', 'gris', 'gris'], ['bajo', 'Menos de 40 %', 'acento', 'acento']];
const tramo = p => p >= 70 ? 'alto' : p >= 40 ? 'medio' : 'bajo';
const tipoDe = p => TRAMOS.find(t => t[0] === tramo(p))[3];
const semaforo = TRAMOS.map(t => mu(t[2], t[1])).join('');
const avance = (p, d = 1) => `<span class="ida-av" data-tip="${TRAMOS.find(t => t[0] === tramo(p))[1]}"><span class="ida-b ${tipoDe(p)}"><i style="width:${Math.max(0, Math.min(p, 100)).toFixed(1)}%"></i></span><b>${dec(p, d)} %</b></span>`;
const rangoTexto = b => `${b * 10} a ${b * 10 + 10} %`;
const EJE = { max: 100, ticks: [0, 25, 50, 75, 100], fmt: t => t === 100 ? '100 %' : String(t) };

// El objeto no está en una línea de JSON: se localiza su literal por llaves y solo ese texto se convierte en datos.
function literal(html, nombreConst) {
  const m = new RegExp('(?:const|let|var)\\s+' + nombreConst + '\\s*=\\s*(?=[{\\[])').exec(html);
  if (!m) throw new Error(`No se encontró ${nombreConst}`);
  const ini = m.index + m[0].length;
  for (let i = ini, n = 0, comilla = ''; i < html.length; i++) {
    const ch = html[i];
    if (comilla) { if (ch === '\\') i++; else if (ch === comilla) comilla = ''; }
    else if (ch === '"' || ch === "'" || ch === '`') comilla = ch;
    else if (ch === '{' || ch === '[') n++;
    else if ((ch === '}' || ch === ']') && --n === 0) return html.slice(ini, i + 1);
  }
  throw new Error(`${nombreConst} no termina`);
}

export async function cargar({ texto: leer, tablero }) {
  const txt = literal(await leer(tablero.href), 'DATA');
  let D;
  try { D = JSON.parse(txt); } catch (e) { D = new Function('"use strict"; return (' + txt + ');')(); }   // si algún día deja de ser JSON estricto
  const M = D.meta || {}, [fecha, hora] = String(M.corte || '').split(' ');
  D.discs = Object.keys(M.pesos || {}).filter(k => D.global && D.global[k]);
  D.porPozo = (D.porPozo || []).map((r, i) => ({ ...r, i, fechaOk: r.fecha && r.fecha !== '1970-01-01' ? r.fecha : '', tramo: tramo(r.IDA), rango: Math.max(0, Math.min(9, Math.floor(r.IDA / 10))) }));
  D.hayFecha = D.porPozo.some(r => r.fechaOk);   // la fecha vacía (1970-01-01) no es un dato
  D.porEstacion = D.porEstacion || []; D.porProyecto = D.porProyecto || []; D.subactividades = D.subactividades || {}; D.timelines = D.timelines || {};
  D.fecha = fecha || ''; D.hora = hora || '';
  return D;
}

export const cabecera = c => { const M = c.D.meta;
  return `<span class="eti" data-tip="${h(`${M.fuente} · ${M.filtro}`)}">${ico('doc')}${h(M.subtitulo)}</span><span class="eti">${ico('reloj')}Corte ${h(fechaCorta(c.D.fecha))}${c.D.hora ? `, ${h(c.D.hora)}` : ''}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`; };

// --- Tabla de pozos y sus filtros -----------------------------------------------------
function def(c) {
  const D = c.D, sistema = Object.fromEntries(D.porProyecto.map(p => [p.codigo, sistemaDe(p)]));
  return {
    id: T, cosa: 'pozos', titulo: 'Pozos y subproyectos', icono: 'lista', filas: D.porPozo, por: 25, sinBarra: true, orden: ['IDA', -1],
    cols: [
      { k: 'pozo', t: 'Pozo', clase: 'ancha', val: r => r.pozo, html: r => `<b>${h(r.pozo)}</b>` },
      { k: 'estacion', t: 'Estación', val: r => r.estacion, html: r => h(r.estacion) },
      { k: 'codigo', t: 'Proyecto', val: r => r.codigo, html: r => h(r.codigo) },
      { k: 'equipos', t: 'Equipos', n: 1, val: r => r.equipos, html: r => num(r.equipos) },
      ...(D.hayFecha ? [{ k: 'fecha', t: 'Fecha RSPA', val: r => r.fechaOk, html: r => h(fechaCorta(r.fechaOk)) }] : []),
      ...D.discs.map(k => ({ k, t: `${k} %`, n: 1, val: r => r[k], html: r => dec(r[k], 0) })),
      { k: 'IDA', t: 'Avance IDA', n: 1, val: r => r.IDA, html: r => avance(r.IDA) },
    ],
    filtros: [
      { k: 'estacion', t: 'Estación', ops: opciones(D.porPozo, r => r.estacion), test: (r, x) => r.estacion === x },
      { k: 'codigo', t: 'Proyecto', ops: opciones(D.porPozo, r => r.codigo, k => sistema[k] ? `${k} · ${sistema[k]}` : k), test: (r, x) => r.codigo === x },
      { k: 'tramo', t: 'Avance IDA', ops: TRAMOS.map(t => [t[0], t[1]]), test: (r, x) => r.tramo === x },
      // Solo se pone con un clic en la gráfica de pozos por avance; puesto, aparece en la barra para poder quitarlo.
      { k: 'rango', t: 'Rango de avance', oculto: true, ops: Array.from({ length: 10 }, (_, b) => [String(b), rangoTexto(b)]), test: (r, x) => r.rango === +x },
    ],
    chips: [{ k: 'completos', t: 'Completos', test: r => r.IDA >= 100 }, { k: 'sinav', t: 'Sin avance', test: r => !r.IDA }],
    busca: r => `${r.pozo} ${r.estacion} ${r.codigo} ${sistema[r.codigo] || ''}`,
    fila: r => `class="clic" ${abre(r.i)}`,
  };
}

// --- Piezas ---------------------------------------------------------------------
const verPozos = (k, val) => `class="clic" data-a="verpozos" data-k="${h(k)}" data-val="${h(val)}"`;
// Estaciones y proyectos comparten columnas: van en una sola tabla, cada grupo con su rótulo. Un clic lleva a sus pozos.
function tablaGrupos(D) {
  const grupo = (titulo, filas, k, de, sub) => !filas.length ? '' : `<tr class="ida-gr"><th colspan="${4 + D.discs.length}">${titulo}</th></tr>${filas.map(r => { const n = D.porPozo.filter(p => p[k] === de(r)).length || r.pozos || r.filas;
    return `<tr ${verPozos(k, de(r))}><th>${h(de(r))}${sub && sub(r) ? `<small class="bl">${h(sub(r))}</small>` : ''}</th><td class="n">${num(n)}</td><td class="n">${num(r.equipos)}</td>${D.discs.map(x => `<td class="n">${dec(r[x], 1)}</td>`).join('')}<td class="n">${avance(r.IDA)}</td></tr>`; }).join('')}`;
  return `<div class="rollo"><table class="tabla tg ida-t"><thead><tr><th></th><th class="n">Pozos</th><th class="n">Equipos</th>${D.discs.map(x => `<th class="n" data-tip="${h(nombre(x))}">${h(x)} %</th>`).join('')}<th class="n">Avance IDA</th></tr></thead>
    <tbody>${grupo('Estaciones', D.porEstacion, 'estacion', r => r.estacion)}${grupo('Proyectos', D.porProyecto, 'codigo', r => r.codigo, r => sistemaDe(r))}</tbody></table></div>`;
}
// Cada disciplina e IDA, una barra por estación sobre la misma escala.
function porEstacion(D) {
  const E = D.porEstacion, ks = [...D.discs, 'IDA'], rot = k => k === 'IDA' ? 'IDA' : k;
  if (!E.length) return nada('Sin estaciones');
  if (E.length === 2) return barras(ks.map(k => ({ etiqueta: rot(k), valor: E[0][k], antes: E[1][k], html: `<b>${dec(E[0][k], 1)} %</b><small>${dec(E[1][k], 1)} %</small>`,
    tip: `${k === 'IDA' ? 'Avance IDA' : nombre(k)} · ${E.map(e => `${e.estacion} ${dec(e[k], 1)} %`).join(' · ')}`, attr: k === 'IDA' ? '' : abre(k, 'disc') })), EJE);
  return barras(ks.flatMap(k => E.map((e, i) => ({ etiqueta: i ? '' : rot(k), sub: e.estacion, valor: e[k], cero: true, tipo: i % 2 ? 'gris' : '', html: `<b>${dec(e[k], 1)} %</b>`, tip: `${k === 'IDA' ? 'Avance IDA' : nombre(k)} · ${e.estacion} ${dec(e[k], 1)} %` }))), EJE);
}
// Curva semanal acumulada: ejecutado y, si lo hay, programado.
function semanas(D, k) {
  const tl = D.timelines[k] || [], con = tl.filter(t => t.ejecutado != null), ult = con[con.length - 1], prog = tl.some(t => t.programado != null);
  const ultP = prog ? [...tl].reverse().find(t => t.programado != null) : null;
  return { tl, ult, prog, ultP, rango: tl.length ? `${tl[0].semana} a ${tl[tl.length - 1].semana} · ${plural(tl.length, 'semana', 'semanas')}` : '' };
}
function curva(D, k) {
  const s = semanas(D, k);
  if (!s.tl.length) return nada('Sin serie semanal');
  const n = s.tl.length, junta = n > 12 && (n - 1) % Math.ceil(n / 12) > 0;   // la última semana siempre lleva rótulo: el de la anterior se quita para que no se monten
  return `<div class="ida-cv${junta ? ' junta' : ''}">${lineas([{ nombre: 'Ejecutado', tipo: '', puntos: s.tl.map(t => t.ejecutado), area: true }, ...(s.prog ? [{ nombre: 'Programado', tipo: 'pend', puntos: s.tl.map(t => t.programado) }] : [])],
    { etiquetas: s.tl.map(t => t.semana), fmt: x => num(x, 1) })}</div>`;
}
const leyendaCurva = s => `${s.ult ? mu('on', `Ejecutado ${num(s.ult.ejecutado, 1)}`) : ''}${s.ultP ? mu('pend', `Programado ${num(s.ultP.programado, 1)}`) : '<span class="eti">sin programado</span>'}`;
// Pasos de una disciplina, en su orden. En naranja, el de menor avance (si no están todos iguales).
function pasos(D, k) {
  const ps = D.subactividades[k] || [];
  if (!ps.length) return { html: nada('Sin subactividades'), extra: '' };
  const min = Math.min(...ps.map(s => s.pct)), max = Math.max(...ps.map(s => s.pct)), bajos = ps.filter(s => s.pct === min).length;
  return { extra: `<span class="eti">${plural(ps.length, 'paso', 'pasos')}${min === max ? ` · todos en ${dec(min, 1)} %` : ''}</span>${min < max ? mu('acento', `Menor avance · ${dec(min, 1)} %`) : ''}`,
    html: `<div class="ida-pasos">${barras(ps.map((s, i) => ({ pre: `<span class="letra mini">${i + 1}</span>`, etiqueta: limpio(s.paso), valor: s.pct, cero: true, tipo: min < max && s.pct === min ? 'acento' : '', html: `<b>${dec(s.pct, 1)} %</b>`,
      tip: `Paso ${i + 1} de ${ps.length} · ${limpio(s.paso)} · ${dec(s.pct, 1)} %${min < max && s.pct === min ? ` · menor avance${bajos > 1 ? ` (${bajos} pasos empatados)` : ''}` : ''}` })), EJE)}</div>` };
}

// --- Pestañas ---------------------------------------------------------------------
function resumen(c) {
  const D = c.D, G = D.global, M = D.meta, pesos = M.pesos || {}, E = D.porEstacion, n = D.porPozo.length;
  return `
    <section class="hero c5"><header><span class="hero-ic">${ico('ruta')}</span><div><span class="eti">Avance final IDA</span></div>
      <span class="hero-i"><span class="ins">${plural(n, 'pozo', 'pozos')}</span><span class="ins">${num(suma(D.porPozo, r => r.equipos))} equipos</span></span></header>
      <p class="xl">${dec(G.IDA.pct, 1)}<small class="suf">%</small></p>
      ${anillos(D.discs.map(k => ({ valor: G[k].pct, html: `<b class="dato">${dec(G[k].pct, 1)}</b>`, unidad: '%', pie: `<span class="eti">${h(k)}</span>`, tip: `${nombre(k)} · ${dec(G[k].pct, 2)} % · aporta ${dec(pesos[k] * G[k].pct, 2)} % al IDA`, attr: abre(k, 'disc') })), { max: 100 })}
    </section>
    <div class="c7 mosaico dos">
      ${D.discs.map(k => cifra({ titulo: nombre(k), icono: icono(k), valor: dec(G[k].pct, 2), sufijo: '%', attr: abre(k, 'disc'),
        grafico: partida([{ valor: G[k].avance, clase: 'on', tip: `Avance: ${num(G[k].avance, 1)} ${unidad(k)}` }, { valor: Math.max(0, G[k].total - G[k].avance), clase: 'resto', tip: `Falta: ${num(G[k].total - G[k].avance, 1)} ${unidad(k)}` }]),
        pie: `<span><b>${num(G[k].avance, 1)}</b> de ${num(G[k].total, 1)} ${h(unidad(k))}</span><span>peso <b>${dec(pesos[k], 2)}</b></span>` })).join('')}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Contribución al IDA', icono: 'tabla', extra: semaforo, cuerpo: `<div class="rollo"><table class="tabla tg ida-t"><thead><tr><th>Disciplina</th><th class="n">Total</th><th class="n">Avance</th><th class="n">% de avance</th><th class="n">Peso</th><th class="n" data-tip="Peso × % de avance">Contribución</th></tr></thead>
        <tbody>${D.discs.map(k => `<tr class="clic" ${abre(k, 'disc')}><th>${h(nombre(k))}<small class="bl">${h(unidad(k))}</small></th><td class="n">${num(G[k].total, 1)}</td><td class="n">${num(G[k].avance, 1)}</td><td class="n">${avance(G[k].pct, 2)}</td><td class="n">${dec(pesos[k], 2)}</td><td class="n">${dec(pesos[k] * G[k].pct, 2)} %</td></tr>`).join('')}</tbody>
        <tfoot><tr><th>IDA final</th><td class="n">—</td><td class="n">—</td><td class="n">${avance(G.IDA.pct, 2)}</td><td class="n">${dec(suma(D.discs, k => pesos[k]), 2)}</td><td class="n">${dec(G.IDA.pct, 2)} %</td></tr></tfoot></table></div>` })}
    ${tarjeta({ ancho: 'c5', titulo: 'Avance por estación', icono: 'barras', extra: E.length === 2 ? `${mu('on', E[0].estacion)}${mu('gris', E[1].estacion)}` : '', cuerpo: porEstacion(D) })}
    ${tarjeta({ ancho: 'c12', titulo: 'Estaciones y proyectos', icono: 'ruta', extra: `<span class="eti">${plural(E.length, 'estación', 'estaciones')} · ${plural(D.porProyecto.length, 'proyecto', 'proyectos')}</span>`, cuerpo: `${tablaGrupos(D)}<p class="nota">Fuente: <b>${h(M.fuente)}</b> · ${h(M.filtro)} · ${plural(M.filas ?? n, 'registro', 'registros')}</p>` })}`;
}

function curvas(c) {
  const D = c.D;
  return `
    <div class="c12 mosaico cuatro">
      ${D.discs.map(k => { const s = semanas(D, k), e = s.ult ? s.ult.ejecutado : null, p = s.ultP ? s.ultP.programado : null, sem = s.ult ? s.ult.semana : '';
        return p ? cifra({ titulo: nombre(k), icono: icono(k), valor: dec(100 * e / p, 1), sufijo: '% del programado', attr: abre(k, 'disc'),
            grafico: partida([{ valor: Math.min(e, p), clase: 'on', tip: `Ejecutado: ${num(e, 1)}` }, { valor: Math.max(0, p - e), clase: 'acento', tip: `Por debajo del programado: ${num(p - e, 1)}` }]),
            pie: `<span><b>${num(e, 1)}</b> de ${num(p, 1)} ${h(unidad(k))}</span><span>${h(sem)}</span>` })
          : cifra({ titulo: nombre(k), icono: icono(k), valor: num(e, 1), sufijo: unidad(k), attr: abre(k, 'disc'), pie: `<span>sin programado</span><span>${h(sem)}</span>` }); }).join('')}
    </div>
    ${D.discs.map(k => { const s = semanas(D, k);
      return tarjeta({ ancho: 'c6', titulo: nombre(k), icono: icono(k), extra: `<span class="eti">${h(unidad(k))} acumulados · ${h(s.rango)}</span>${leyendaCurva(s)}`, cuerpo: curva(D, k) }); }).join('')}`;
}

const subactividades = c => c.D.discs.map(k => { const p = pasos(c.D, k); return tarjeta({ ancho: 'c6', titulo: nombre(k), icono: icono(k), extra: p.extra, cuerpo: p.html }); }).join('');

function pozos(c, d) {
  const D = c.D, f = estadoTabla(c.v, T).f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), total = D.porPozo.length;
  const porTramo = rs => TRAMOS.map(t => ({ valor: rs.filter(r => r.tramo === t[0]).length, clase: t[2], tipo: t[3], tip: `${t[1]}: ${rs.filter(r => r.tramo === t[0]).length}` }));
  const est = [...new Set(x.map(r => r.estacion))], sinC = F('completos'), sinS = F('sinav'), comp = sinC.filter(r => r.IDA >= 100).length, cero = sinS.filter(r => !r.IDA).length;
  const fr = F('rango', 'tramo'), cuentas = Array.from({ length: 10 }, (_, b) => fr.filter(r => r.rango === b).length), mayor = Math.max(1, ...cuentas);
  const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(p => mayor / p <= 5) || 5000, tope = Math.ceil(mayor / paso) * paso;
  const grupos = [...D.porEstacion.map(e => ['estacion', e.estacion, 'estación', e.IDA]), ...D.porProyecto.map(p => ['codigo', p.codigo, 'proyecto', p.IDA])]
    .map(([k, v, rot, ida]) => ({ k, v, rot, ida, rs: F(k).filter(r => r[k] === v) })).filter(g => g.rs.length);
  return `
    <div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Pozos y subproyectos', icono: 'lista', valor: num(x.length), sufijo: x.length === total ? '' : `de ${num(total)}`, grafico: partida(porTramo(x)), pie: `<span><b>${num(suma(x, r => r.equipos))}</b> equipos</span>` })}
      ${cifra({ titulo: 'Equipos', icono: 'caja', valor: num(suma(x, r => r.equipos)), sufijo: `en ${plural(x.length, 'pozo', 'pozos')}`,
        grafico: partida(est.map((e, i) => ({ valor: suma(x.filter(r => r.estacion === e), r => r.equipos), clase: i ? 'gris' : 'on', tip: `${e}: ${num(suma(x.filter(r => r.estacion === e), r => r.equipos))} equipos` }))),
        pie: est.slice(0, 2).map((e, i) => mu(i ? 'gris' : 'on', e)).join('') })}
      ${cifra({ titulo: 'Completos', icono: 'visto', valor: num(comp), sufijo: `de ${num(sinC.length)}`, sel: !!f.completos, attr: `data-a="tch" data-t="${T}" data-k="completos"`, tip: 'Avance IDA de 100 %',
        grafico: partida([{ valor: comp, clase: 'on', tip: `Completos: ${comp}` }, { valor: sinC.length - comp, clase: 'resto', tip: `Los demás: ${sinC.length - comp}` }]), pie: '<span>avance IDA de 100 %</span>' })}
      ${cifra({ titulo: 'Sin avance', icono: 'alerta', valor: num(cero), sufijo: `de ${num(sinS.length)}`, sel: !!f.sinav, attr: `data-a="tch" data-t="${T}" data-k="sinav"`, tip: 'Avance IDA de 0 %',
        grafico: partida([{ valor: cero, clase: 'acento', tip: `Sin avance: ${cero}` }, { valor: sinS.length - cero, clase: 'resto', tip: `Los demás: ${sinS.length - cero}` }]), pie: '<span>avance IDA de 0 %</span>' })}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Pozos por avance IDA', icono: 'barras', extra: semaforo, cuerpo: fr.length ? series(cuentas.map((n, b) => ({ etiqueta: `${b * 10}–${b * 10 + 10}`, valor: n, tipo: tipoDe(b * 10), sel: f.rango === String(b), attr: filtra(T, 'rango', b),
        tip: `De ${rangoTexto(b)}: ${plural(n, 'pozo', 'pozos')}` })), { tope, ticks: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso) }) : nada() })}
    ${tarjeta({ ancho: 'c5', titulo: 'Estaciones y proyectos', icono: 'ruta', cuerpo: grupos.length ? barras(grupos.map(g => ({ etiqueta: g.v, sub: g.rot, partes: porTramo(g.rs), valor: g.rs.length, html: `<b>${num(g.rs.length)}</b><small>${g.rs.length === 1 ? 'pozo' : 'pozos'}</small>`,
        tip: `${g.v} · ${plural(g.rs.length, 'pozo', 'pozos')} · ${num(suma(g.rs, r => r.equipos))} equipos · avance IDA ${dec(g.ida, 1)} %`, sel: f[g.k] === g.v, attr: filtra(T, g.k, g.v) })), { max: Math.max(...grupos.map(g => g.rs.length)) * 1.05 }) : nada() })}
    ${tarjetaTabla(c.v, d)}`;
}

export function vista(c) {
  const tab = c.e.tab || 'resumen', d = def(c);
  return `${pestanas('tab', tab, [['resumen', 'Resumen'], ['curvas', 'Curvas semanales'], ['pasos', 'Subactividades'], ['pozos', 'Pozos', c.D.porPozo.length]])}
  ${tab === 'pozos' ? barraFiltros(c.v, d) : ''}
  <div class="bento">${tab === 'pozos' ? pozos(c, d) : tab === 'curvas' ? curvas(c) : tab === 'pasos' ? subactividades(c) : resumen(c)}</div>`;
}

// --- Ventanas: un pozo, o una disciplina con sus cifras, su curva y sus pasos -------------
// Ventana de un pozo: de dónde sale su avance IDA (peso × avance de cada disciplina).
function fichaPozo(r, D) {
  const pesos = D.meta.pesos || {}, sis = D.porProyecto.find(p => p.codigo === r.codigo), antes = D.porPozo.filter(x => x.IDA > r.IDA).length, iguales = D.porPozo.filter(x => x.IDA === r.IDA).length - 1;
  return ventana({ titulo: r.pozo, sub: `${r.estacion} · ${r.codigo}${sis && sistemaDe(sis) ? ` ${sistemaDe(sis)}` : ''}`, insignias: `<span class="ins">${dec(r.IDA, 1)} % de avance IDA</span>`, cuerpo: `
    ${datos([['Estación', h(r.estacion)], ['Proyecto', h(r.codigo)], ['Equipos', num(r.equipos)], D.hayFecha && r.fechaOk ? ['Fecha RSPA', h(fechaCorta(r.fechaOk))] : null,
      ['Puesto por avance IDA', `${num(antes + 1)} de ${num(D.porPozo.length)}${iguales ? ` · ${plural(iguales, 'pozo', 'pozos')} con el mismo avance` : ''}`]])}
    <section class="fd-g ida-g"><h3>Avance por disciplina${semaforo}</h3>${barras(D.discs.map(k => ({ etiqueta: nombre(k), valor: r[k], cero: true, tipo: tipoDe(r[k]),
      html: `<b>${dec(r[k], 1)} %</b><small>× ${dec(pesos[k], 2)} = ${dec(pesos[k] * r[k], 2)} %</small>`, tip: `${nombre(k)} · ${dec(r[k], 1)} % × peso ${dec(pesos[k], 2)} = ${dec(pesos[k] * r[k], 2)} % del IDA` })), EJE)}</section>` });
}
export function ficha(d, c) {
  const D = c.D, k = d.id, g = D.global[k];
  if (d.tipo !== 'disc') return D.porPozo[+d.id] ? fichaPozo(D.porPozo[+d.id], D) : '';
  if (!g || !D.discs.includes(k)) return '';
  const peso = (D.meta.pesos || {})[k], s = semanas(D, k), p = pasos(D, k);
  return { clase: 'ancha', html: ventana({ titulo: nombre(k), sub: `${k} · peso ${dec(peso, 2)} en el IDA`, insignias: `<span class="ins">${dec(g.pct, 2)} % de avance</span>`, cuerpo: `
    ${datos([['Avance', `${num(g.avance, 1)} de ${num(g.total, 1)} ${h(unidad(k))}`], ['Contribución al IDA', `${dec(peso * g.pct, 2)} %`],
      ...D.porEstacion.map(e => [e.estacion, `${dec(e[k], 1)} %`]), ...D.porProyecto.map(x => [x.codigo, `${dec(x[k], 1)} %`])])}
    <section class="fd-g ida-g"><h3>Curva semanal<span class="eti">${h(unidad(k))} acumulados · ${h(s.rango)}</span>${leyendaCurva(s)}</h3>${curva(D, k)}</section>
    <section class="fd-g ida-g"><h3>Subactividades${p.extra}</h3>${p.html}</section>` }) };
}

// --- Acciones propias ---------------------------------------------------------------
export const acciones = {
  // Desde el resumen: abre la pestaña de pozos con la estación o el proyecto ya filtrado.
  verpozos: (d, c) => { c.e.tab = 'pozos'; c.tabla(T, e => ({ f: { ...e.f, [d.k]: d.val } }), true); },
  csv: (d, c) => {
    const D = c.D, filas = (c.v.res && c.v.res[T]) || D.porPozo;
    descargarCSV(`ida_pozos_${D.fecha}`, [['Pozo', r => r.pozo], ['Estación', r => r.estacion], ['Proyecto', r => r.codigo], ['Equipos', r => r.equipos], ...(D.hayFecha ? [['Fecha RSPA', r => r.fechaOk]] : []),
      ...D.discs.map(k => [`${k} %`, r => r[k]]), ['IDA %', r => r.IDA]], filas);
    c.aviso(plural(filas.length, 'pozo exportado', 'pozos exportados'));
  },
};
