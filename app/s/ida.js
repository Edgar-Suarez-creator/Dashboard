// IDA: informe ejecutivo de incorporación de activos. Lee el objeto DATA escrito dentro del script de la página publicada.
// Inventario de funciones que cumple: inventario/12_ida.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, series } from '../graficos.js';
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
const EJE = { max: 100, ticks: [0, 50, 100], fmt: t => `${t} %` };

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
  // La tabla abre por lo más urgente: los de menor avance y, entre iguales, los de más equipos.
  D.urg = [...D.porPozo].sort((a, b) => a.IDA - b.IDA || b.equipos - a.equipos);
  // Los pasos: primero el más atrasado de cada disciplina, luego el segundo de cada una, y así.
  D.pasos = D.discs.flatMap(k => { const ps = D.subactividades[k] || [], s = semanas(D, k), contra = !s.ultP ? 'sin' : s.ult && s.ult.ejecutado >= s.ultP.programado ? 'dia' : 'atras'; return ps.map((p, i) => ({ disc: k, n: i + 1, de: ps.length, paso: limpio(p.paso), pct: p.pct, contra })).sort((a, b) => a.pct - b.pct).map((r, i) => ({ ...r, puesto: i })); }).sort((a, b) => a.puesto - b.puesto || a.pct - b.pct);
  D.fecha = fecha || ''; D.hora = hora || '';
  return D;
}

export const cabecera = c => { const M = c.D.meta;
  return `<span class="eti" data-tip="${h(`${M.subtitulo} · ${M.fuente} · ${M.filtro}`)}">${ico('reloj')}Corte ${h(fechaCorta(c.D.fecha))}${c.D.hora ? `, ${h(c.D.hora)}` : ''}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`; };

// --- Tablas y filtros: una por pestaña ------------------------------------------------
const TP = 'ida-pasos';
const AV_PASO = [['cero', 'Sin iniciar', p => !p], ['veinte', 'Hasta 20 %', p => p > 0 && p <= 20], ['cuarenta', '20 a 40 %', p => p > 20 && p <= 40], ['mas', 'Más de 40 %', p => p > 40]];
const CONTRA = [['atras', 'Inferior al programado'], ['dia', 'Al día'], ['sin', 'Sin programado']];
// «ECU21212 CAÑO SUR ESTE M4» → «Módulo 4»
const modulo = (D, cod) => { const s = sistemaDe(D.porProyecto.find(p => p.codigo === cod) || {}), m = /\bM(\d)$/i.exec(s); return m ? `Módulo ${m[1]}` : s || cod; };
// La disciplina que más le falta a un pozo, para saber por dónde seguir.
function loQueFalta(D, r) {
  const ks = D.discs.filter(k => r[k] < 100), min = Math.min(...ks.map(k => r[k])), xs = ks.filter(k => r[k] === min);
  return !ks.length ? 'Completo' : xs.length === D.discs.length ? 'Todas las disciplinas' : `${xs.map(nombre).join(', ')}<small class="bl">avance ${dec(min, 0)} %</small>`;
}
function def(c) {
  const D = c.D, e = estadoTabla(c.v, T);
  const cols = [
    { k: 'pozo', t: 'Pozo o subproyecto', val: r => r.pozo, html: r => `<b>${h(r.pozo)}</b><small class="bl">${h(r.estacion)}</small>` },
    { k: 'codigo', t: 'Módulo', val: r => r.codigo, html: r => h(modulo(D, r.codigo)) },
    { k: 'equipos', t: 'Equipos', n: 1, val: r => r.equipos, html: r => num(r.equipos) },
    ...(D.hayFecha ? [{ k: 'fecha', t: 'Fecha RSPA', val: r => r.fechaOk, html: r => h(fechaCorta(r.fechaOk)) }] : []),
    { k: 'falta', t: 'Disciplina con menor avance', val: r => Math.min(...D.discs.map(k => r[k])), html: r => loQueFalta(D, r) },
    { k: 'IDA', t: 'Avance IDA', n: 1, val: r => r.IDA, html: r => avance(r.IDA) }];
  // Si el orden lo pide una disciplina o la estación (lo hace el asistente), esa columna se agrega.
  if (D.discs.includes(e.col)) cols.push({ k: e.col, t: `${e.col} %`, n: 1, val: r => r[e.col], html: r => `<b data-tip="${h(nombre(e.col))}">${dec(r[e.col], 0)} %</b>` });
  if (e.col === 'estacion') cols.push({ k: 'estacion', t: 'Estación', val: r => r.estacion, html: r => h(r.estacion) });
  return { id: T, cosa: 'pozos', titulo: 'Priorización de pozos por avance', icono: 'lista', filas: D.urg, por: 8, sinBarra: true, cols,
    filtros: [
      { k: 'estacion', t: 'Estación', ops: opciones(D.porPozo, r => r.estacion), test: (r, x) => r.estacion === x },
      { k: 'codigo', t: 'Módulo', ops: opciones(D.porPozo, r => r.codigo, k => modulo(D, k)), test: (r, x) => r.codigo === x },
      { k: 'tramo', t: 'Avance IDA', ops: TRAMOS.map(t => [t[0], t[1]]), test: (r, x) => r.tramo === x },
      // Solo se pone con un clic en la gráfica de pozos por avance; puesto, aparece en la barra para poder quitarlo.
      { k: 'rango', t: 'Rango de avance', oculto: true, ops: Array.from({ length: 10 }, (_, b) => [String(b), rangoTexto(b)]), test: (r, x) => r.rango === +x },
    ],
    chips: [{ k: 'sinav', t: 'Sin avance', test: r => !r.IDA }, { k: 'completos', t: 'Completos', test: r => r.IDA >= 100 }],
    busca: r => `${r.pozo} ${r.estacion} ${r.codigo} ${modulo(D, r.codigo)}`, fila: r => `class="clic" ${abre(r.i)}` };
}
function defPasos(c) {
  const D = c.D;
  return { id: TP, cosa: 'pasos', titulo: 'Pasos con menor avance', icono: 'lista', filas: D.pasos, por: 8, sinBarra: true,
    cols: [{ k: 'paso', t: 'Paso', clase: 'ida-paso', val: r => r.paso, html: r => `<b>${h(r.paso)}</b><small class="bl">Paso ${r.n} de ${r.de}</small>` }, { k: 'disc', t: 'Disciplina', val: r => nombre(r.disc), html: r => h(nombre(r.disc)) },
      { k: 'contra', t: 'Cumplimiento de la disciplina', val: r => r.contra, html: r => h((CONTRA.find(x => x[0] === r.contra) || [])[1]) }, { k: 'pct', t: 'Avance', n: 1, val: r => r.pct, html: r => avance(r.pct) }],
    filtros: [{ k: 'disc', t: 'Disciplina', ops: D.discs.map(k => [k, nombre(k)]), test: (r, x) => r.disc === x }, { k: 'av', t: 'Avance del paso', ops: AV_PASO.map(x => [x[0], x[1]]), test: (r, x) => AV_PASO.find(a => a[0] === x)[2](r.pct) },
      { k: 'contra', t: 'Cumplimiento', ops: CONTRA, test: (r, x) => r.contra === x }],
    busca: r => `${r.paso} ${nombre(r.disc)} ${r.disc}`, fila: r => `class="clic" ${abre(r.disc, 'disc')}`, vacio: 'Sin pasos para el filtro' };
}

// --- Piezas ---------------------------------------------------------------------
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
  return `<div class="ida-cv${junta ? ' junta' : ''}">${lineas([...(s.prog ? [{ nombre: 'Programado', tipo: 'gris', puntos: s.tl.map(t => t.programado) }] : []), { nombre: 'Ejecutado', tipo: '', puntos: s.tl.map(t => t.ejecutado), area: true }],
    { etiquetas: s.tl.map(t => t.semana), fmt: x => num(x, 1) })}</div>`;
}
const leyendaCurva = s => `<span class="ida-ley">${s.ultP ? mu('gris', `Programado ${num(s.ultP.programado, 1)}`) : ''}${s.ult ? mu('on', `Ejecutado ${num(s.ult.ejecutado, 1)}`) : ''}</span>`;
// Pasos de una disciplina, en su orden. En naranja, el de menor avance (si no están todos iguales).
function pasos(D, k) {
  const ps = D.subactividades[k] || [];
  if (!ps.length) return { html: nada('Sin subactividades'), extra: '' };
  const min = Math.min(...ps.map(s => s.pct)), max = Math.max(...ps.map(s => s.pct)), bajos = ps.filter(s => s.pct === min).length;
  return { extra: min < max ? mu('acento', 'Menor avance') : `<span class="eti">Avance uniforme: ${dec(min, 1)} %</span>`,
    html: `<div class="ida-pasos">${barras(ps.map((s, i) => ({ etiqueta: `${i + 1}. ${limpio(s.paso)}`, valor: s.pct, tipo: min < max && s.pct === min ? 'acento' : '', html: `<b>${dec(s.pct, 1)} %</b>`,
      tip: `Paso ${i + 1} de ${ps.length} · ${limpio(s.paso)} · ${dec(s.pct, 1)} %${min < max && s.pct === min && bajos > 1 ? ` · ${bajos} pasos empatados` : ''}` })), EJE)}</div>` };
}

// --- Pestañas ---------------------------------------------------------------------
// El informe trae el avance del campo, de cada estación y de cada proyecto; no el de otra mezcla de filtros.
function baseDe(D, f, x) {
  const p = f.codigo && D.porProyecto.find(r => r.codigo === f.codigo), e = f.estacion && D.porEstacion.find(r => r.estacion === f.estacion);
  if (p && (!e || x.length === D.porPozo.filter(r => r.codigo === f.codigo).length)) return { n: modulo(D, f.codigo), de: k => p[k] };
  if (e && !p) return { n: e.estacion, de: k => e[k] };
  return { n: 'Todo el campo', todo: true, de: k => D.global[k].pct };
}
function pozos(c, d) {
  const D = c.D, f = estadoTabla(c.v, T).f, F = (...salvo) => filtrar(c.v, d, salvo), x = F(), eq = rs => num(suma(rs, r => r.equipos)), B = baseDe(D, f, F('tramo', 'rango', 'sinav', 'completos'));
  const kpi = (titulo, icono, k, v, si, pie) => { const rs = F(k), y = rs.filter(si); return cifra({ titulo, icono, valor: num(y.length), sufijo: `de ${num(rs.length)}`, pie: `<span>${h(pie(y))}</span>`, sel: f[k] === v || (!v && !!f[k]), attr: v ? filtra(T, k, v) : `data-a="tch" data-t="${T}" data-k="${k}"` }); };
  const discs = [...D.discs].sort((a, b) => B.de(b) - B.de(a)), peor = discs[discs.length - 1], grandes = [...x].sort((a, b) => b.equipos - a.equipos).slice(0, 12);
  const fr = F('rango', 'tramo'), cuentas = Array.from({ length: 10 }, (_, b) => fr.filter(r => r.rango === b)), mayor = Math.max(1, ...cuentas.map(r => r.length));
  const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find(p => mayor / p <= 5) || 5000, tope = Math.ceil(mayor / paso) * paso;
  const grupos = [...D.porEstacion.map(e => ['estacion', e.estacion, e.estacion, e.IDA]), ...D.porProyecto.map(p => ['codigo', p.codigo, modulo(D, p.codigo), p.IDA])]
    .map(([k, v, n, ida]) => ({ k, v, n, ida, rs: F(k).filter(r => r[k] === v) })).filter(g => g.rs.length).sort((a, b) => b.ida - a.ida);
  return `<div class="c12 mosaico cuatro">
      ${cifra({ titulo: 'Avance IDA', icono: 'grafico', valor: dec(B.de('IDA'), 1), sufijo: '%', pie: `<span>${h(B.n)}</span>`, tip: `Peso × avance de cada disciplina: ${D.discs.map(k => `${k} ${dec((D.meta.pesos || {})[k], 2)} × ${dec(B.de(k), 1)} %`).join(' + ')}` })}
      ${kpi('Pozos sin avance', 'alerta', 'sinav', '', r => !r.IDA, y => `${eq(y)} equipos`)}
      ${kpi('Pozos con avance inferior a 40 %', 'reloj', 'tramo', 'bajo', r => r.tramo === 'bajo', y => `${eq(y)} equipos`)}
      ${kpi('Pozos completos', 'visto', 'completos', '', r => r.IDA >= 100, y => `${eq(y)} equipos`)}
    </div>
    ${tarjeta({ ancho: 'c7', titulo: 'Pozos con mayor número de equipos', icono: 'ruta', extra: `<span class="ida-ley">${mu('acento', 'Sin avance')}${mu('on', 'Con avance')}</span>`, cuerpo: grandes.length ? barras(grandes.map(r => ({ etiqueta: r.pozo, valor: r.equipos, tipo: r.IDA ? '' : 'acento', html: `<b>${num(r.equipos)} equipos</b><small>avance ${dec(r.IDA, 0)} %</small>`, tip: `${r.pozo} · ${r.estacion} · ${plural(r.equipos, 'equipo', 'equipos')} · avance IDA ${dec(r.IDA, 1)} %`, attr: abre(r.i) }))) : nada() })}
    <div class="c5 ida-col">${tarjeta({ ancho: '', titulo: 'Avance por disciplina', icono: 'llave', extra: `<span class="eti">${h(B.n)}</span>`, cuerpo: barras(discs.map(k => ({ etiqueta: nombre(k), valor: B.de(k), tipo: k === peor ? 'acento' : '', html: `<b>${dec(B.de(k), 1)} %</b>${B.todo ? `<small>${num(D.global[k].total - D.global[k].avance)} pendientes</small>` : ''}`, tip: `${nombre(k)} · ${dec(B.de(k), 2)} %${B.todo ? ` · pendientes ${num(D.global[k].total - D.global[k].avance, 1)} de ${num(D.global[k].total, 1)} ${unidad(k)}` : ''}`, attr: abre(k, 'disc') })), EJE) })}
      ${tarjeta({ ancho: '', titulo: 'Avance por estación y módulo', icono: 'barras', cuerpo: grupos.length ? barras(grupos.map(g => ({ etiqueta: g.n, valor: g.ida, html: `<b>${dec(g.ida, 1)} %</b><small>${plural(g.rs.length, 'pozo', 'pozos')}</small>`, tip: `${g.n} · ${plural(g.rs.length, 'pozo', 'pozos')} · ${eq(g.rs)} equipos · avance IDA ${dec(g.ida, 1)} %`, sel: f[g.k] === g.v, attr: filtra(T, g.k, g.v) })), EJE) : nada() })}</div>
    ${tarjeta({ ancho: 'c12', titulo: 'Distribución de pozos por avance (%)', icono: 'barras', cuerpo: fr.length ? series(cuentas.map((rs, b) => ({ etiqueta: `${b * 10}–${b * 10 + 10}`, valor: rs.length, sel: f.rango === String(b), attr: filtra(T, 'rango', b), tip: `De ${rangoTexto(b)}: ${plural(rs.length, 'pozo', 'pozos')} · ${eq(rs)} equipos` })), { tope, ticks: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso) }) : nada() })}
    ${tarjetaTabla(c.v, d)}`;
}

// Cada disciplina contra su programa y el paso donde se frena.
function disciplinas(c, d) {
  const D = c.D, f = estadoTabla(c.v, TP).f, hay = rs => D.discs.filter(k => rs.some(r => r.disc === k)), todas = hay(filtrar(c.v, d, ['disc'])), ks = hay(filtrar(c.v, d));
  const cifras = todas.map(k => { const s = semanas(D, k), e = s.ult ? s.ult.ejecutado : null, p = s.ultP ? s.ultP.programado : null, attr = { sel: f.disc === k, attr: filtra(TP, 'disc', k) };
    return p ? cifra({ titulo: nombre(k), icono: icono(k), valor: dec(100 * e / p, 1), sufijo: '% del programado', pie: `<span>${e < p ? `Pendiente: ${num(p - e, 1)} ${h(unidad(k))}` : 'Al día'}</span>`, ...attr })
      : cifra({ titulo: nombre(k), icono: icono(k), valor: num(e, 1), sufijo: unidad(k), pie: '<span>Sin programado en el informe</span>', ...attr }); });
  const una = ks.length === 1 ? ks[0] : '', p = una && pasos(D, una), rs = filtrar(c.v, d, ['av']), porAv = AV_PASO.map(([k, t, si]) => [k, t, rs.filter(r => si(r.pct))]).filter(x => x[2].length || x[0] !== 'cero');
  return `${cifras.length ? `<div class="c12 mosaico cuatro">${cifras.join('')}</div>` : ''}
    ${ks.map(k => { const s = semanas(D, k); return tarjeta({ ancho: 'c6', titulo: `${nombre(k)}: ${s.prog ? 'programado vs. ejecutado' : 'avance ejecutado'}`, icono: icono(k), extra: `<span class="eti" data-tip="${h(s.rango)}">${h(unidad(k))} acumulados</span>${leyendaCurva(s)}`, cuerpo: curva(D, k) }); }).join('')}
    ${una ? tarjeta({ ancho: 'c6', titulo: 'Avance por paso', icono: 'ruta', extra: p.extra, cuerpo: p.html }) : ''}
    ${tarjeta({ ancho: 'c12', titulo: 'Distribución de pasos por avance', icono: 'barras', cuerpo: rs.length ? barras(porAv.map(([k, t, y]) => ({ etiqueta: t, valor: y.length, texto: plural(y.length, 'paso', 'pasos'), tip: `${t}: ${D.discs.map(z => [z, y.filter(r => r.disc === z).length]).filter(z => z[1]).map(z => `${nombre(z[0])} ${z[1]}`).join(' · ') || 'ninguno'}`, sel: f.av === k, attr: filtra(TP, 'av', k) }))) : nada() })}
    ${tarjetaTabla(c.v, d)}`;
}

// Dos pestañas. «pozos» y «pasos» son nombres anteriores de las mismas dos: el asistente y los enlaces guardados los siguen usando.
const tabDe = c => ['curvas', 'pasos'].includes(c.e.tab) ? 'curvas' : 'resumen';
export function vista(c) {
  const tab = tabDe(c), d = tab === 'curvas' ? defPasos(c) : def(c);
  return `${pestanas('tab', tab, [['resumen', 'Pozos y estaciones', c.D.porPozo.length], ['curvas', 'Disciplinas y pasos', c.D.discs.length]])}
  ${barraFiltros(c.v, d)}
  <div class="bento">${tab === 'curvas' ? disciplinas(c, d) : pozos(c, d)}</div>`;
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
  csv: (d, c) => {
    const D = c.D;
    if (tabDe(c) === 'curvas') { const ps = (c.v.res && c.v.res[TP]) || D.pasos; descargarCSV(`ida_pasos_${D.fecha}`, [['Disciplina', r => nombre(r.disc)], ['Paso', r => r.n], ['Nombre del paso', r => r.paso], ['Avance %', r => r.pct]], ps); c.aviso(plural(ps.length, 'paso exportado', 'pasos exportados')); return; }
    const filas = (c.v.res && c.v.res[T]) || D.porPozo;
    descargarCSV(`ida_pozos_${D.fecha}`, [['Pozo', r => r.pozo], ['Estación', r => r.estacion], ['Proyecto', r => r.codigo], ['Equipos', r => r.equipos], ...(D.hayFecha ? [['Fecha RSPA', r => r.fechaOk]] : []),
      ...D.discs.map(k => [`${k} %`, r => r[k]]), ['IDA %', r => r.IDA]], filas);
    c.aviso(plural(filas.length, 'pozo exportado', 'pozos exportados'));
  },
};
