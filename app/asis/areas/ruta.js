// Asistente · Ruta al arranque: qué locación está lista, qué la frena, quién responde y cuánto falta para que llegue el taladro.
// Las cifras salen de s/ruta.js (mismos datos y mismas reglas de la pantalla). Inventario: inventario/02_ruta_arranque.md
// La primera parte (lenguaje, fechas, locaciones, taladros y armado de la respuesta) la comparten taladro.js, panorama.js y estaciones.js.
import { h, num } from '../../util.js';
import { fechaCorta, diasEntre, masDias, plural, MESES } from '../../comun.js';
import { ETAPAS, EST, CATS, CAT_ETAPA, FUENTES, fechaFuente, DET } from '../../s/ruta.js';

// --- Lenguaje ------------------------------------------------------------------------
const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Palabras propias de planeación: una escrita con un error se lee como la correcta.
const VOC = new Set(`locacion locaciones plataforma cluster clusters clusteres taladro taladros pozo pozos perforar perforacion perforados perfora perforan completamiento completamientos movilizacion movilizaciones conexionado
  petroworks iesco cumanday cumandai centauros embrujo campamento estacion estaciones troncal troncales arranque arrancar arranca preparacion ventana construccion construidas entrega entregada entregadas entregado entregados entregar entrada entradas entran
  compra compras comprar llegada llegadas llegar llegan preservacion rutina rutinas vencida vencidas vencido vencidos dossier dossieres garantia garantias alerta alertas critica criticas critico bloquea bloquean bloquear
  pendiente pendientes atraso atrasos atrasado atrasada atrasados atrasadas atrasaron adelantado adelantada diferencia diferencias comparar compare comparacion comparado proximo proximos proxima proximas siguiente siguientes
  responsable responsables responde aliado aliados avance avanza ejecutado ejecutada programado programada pronostico actividad actividades hito hitos semana semanas trimestre equipo equipos bodega asistencia asistencias tracking
  enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre manana inventario materiales certificados tolerancia planeacion exteriores tecnitanques diateco petrolabin biocampamentos discon andinos
  hitachi schneider slacol vendors vendor cercana cercanas cercano cercanos abierta abiertas abierto abiertos cerrada cerradas cerrado cerrados transformador transformadores variador variadores frente frentes riesgo sigue siguen terminan termina termino terminaron motivo motivos significa calcula criterio reglas fuentes corte panorama`.split(/\s+/));
const CORTAS = new Set('entero cuento cuenta cuanto cuantos cuanta cuantas cuando donde desde hasta entre sobre todos todas tiene tienen estan estado estados falta faltan mayor menor lista listo listos listas lugar punto puntos dias meses quien quienes cuales mejor nuevo nueva ahora mucho muestre muestreme lleveme dame deme cerca estar esta este estos estas hacer puede pueden menos terminado terminada terminados terminadas integrada integrado llego entro salio estaba estuvo entra llega sale salen programa programas adelanta material semanal minimo maximo ultimo ultima ultimos ultimas antes despues primero primera pasado pasada tengo quedan queda hechos hecho fecha fechas llevar llevo lleva llevan puedo podemos podria puedan mandar enviar corta cortas corto poca pocas orden linea nivel plazo tarde tardes nada'.split(' '));
const cerca = (a, b, max) => {   // distancia de edición con intercambio de letras vecinas
  if (Math.abs(a.length - b.length) > max) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length] <= max;
};
const YA = new Map();
function corrige(p) {
  if (p.length < 5 || /\d/.test(p) || VOC.has(p) || CORTAS.has(p)) return p;
  if (YA.has(p)) return YA.get(p);
  let r = p;
  for (const max of p.length >= 9 ? [1, 2] : [1]) { const x = [...VOC].find(v => v[0] === p[0] && v.length >= 5 && cerca(p, v, max)); if (x) { r = x; break; } }
  YA.set(p, r);
  return r;
}
// La pregunta en minúsculas, sin tildes ni signos, con los errores corregidos y un espacio a cada lado: así \b y ' palabra ' funcionan igual en todas partes.
export const nor = s => ` ${plano(s).replace(/(\d)[.,](\d)/g, '$1.$2').replace(/[^a-z0-9%.]+|\.(?!\d)/g, ' ').trim().split(/\s+/).map(corrige).join(' ')} `;

// Qué se está pidiendo, con independencia del tablero.
export const PIDE = {
  falta: /\b(falta|faltan|faltaria|pendientes?|para arrancar|listas? para|impide|frena|bloquea|traba|detiene)\b/,
  quien: /\b(quien|quienes|responsables?|encargad[oa]s?|a cargo|duenos?)\b/,
  compara: /\b(compar\w+|versus|vs|contra|diferencias? entre|frente a)\b|\bcual (va|esta|es|tiene|llega|entra|termina)\b.*\b(o|u)\b/,
  cuando: /\b(cuando|que dia|que fecha|en que mes|fecha de|cuanto falta|cuantos dias)\b/,
  porque: /\bpor ?que\b|\bmotivos?\b|\brazon(es)?\b|\bcausa\b/,
  explica: /\b(que (significa|es|son|quiere decir)|como se (calcula|calculan|saca|mide|lee|define)|de donde sale|reglas?|criterios?|formula|definicion|explique|expliqueme)\b/,
  cuantos: /\b(cuant[oa]s?|numero de|cantidad|total)\b/,
  peor: /\b(mas|mayor|peor|peores|criticas?|criticos?|menos|menor|top)\b/,
};
const NUMEROS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30, sesenta: 60, noventa: 90 };
const cifraDe = x => NUMEROS[x] || +x;

// --- Fechas ---------------------------------------------------------------------------
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dos = n => String(n).padStart(2, '0');
const iso = (a, m, d) => `${a}-${dos(m)}-${dos(d)}`;
const finMes = (a, m) => new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
const mesDe = p => { const i = MESL.findIndex(m => m === p || (p.length >= 3 && m.slice(0, 3) === p)); return p === 'setiembre' || p === 'sept' ? 9 : i + 1; };
const RM = '(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|jun|jul|ago|sept|sep|oct|nov|dic)';
// Un mes sin año es el más cercano a hoy; en empate, el que viene.
const anioDe = (m, hoy) => { const a = +hoy.slice(0, 4), k = +hoy.slice(5, 7), d = m - k; return d > 6 ? a - 1 : d <= -6 ? a + 1 : a; };
const lunes = f => masDias(f, -((new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7));
// El período del que habla la pregunta → { a, b, t } con a y b en AAAA-MM-DD y t escrito para la respuesta; null si no nombra ninguno.
export function periodo(q, hoy) {
  const n = nor(q), P = (a, b, t) => ({ a, b, t: t || (a === b ? `el ${fechaCorta(a)}` : `del ${fechaCorta(a)} al ${fechaCorta(b)}`) });
  let m;
  if ((m = n.match(new RegExp(`\\b(?:entre )?(?:el |del )?(\\d{1,2})(?: de)? ${RM}(?:(?: de| del)? (20\\d\\d))? (?:y|al|a|hasta)(?: el)? (\\d{1,2})(?: de)? ${RM}(?:(?: de| del)? (20\\d\\d))?`)))) {
    const m2 = mesDe(m[5]), a2 = +m[6] || +m[3] || anioDe(m2, hoy), m1 = mesDe(m[2]), a1 = +m[3] || (m1 > m2 ? a2 - 1 : a2);
    return P(iso(a1, m1, m[1]), iso(a2, m2, m[4]));
  }
  if ((m = n.match(new RegExp(`\\b(?:entre |del |desde )(?:el )?(\\d{1,2}) (?:y|al|a|hasta)(?: el)? (\\d{1,2})(?: de)? ${RM}(?:(?: de| del)? (20\\d\\d))?`)))) { const k = mesDe(m[3]), a = +m[4] || anioDe(k, hoy); return P(iso(a, k, m[1]), iso(a, k, m[2])); }
  if ((m = String(q).match(/\b(20\d\d)-(\d\d)-(\d\d)\b/))) return P(m[0], m[0]);
  if ((m = String(q).match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/))) return P(iso(m[3], m[2], m[1]), iso(m[3], m[2], m[1]));
  if ((m = n.match(new RegExp(`\\b(\\d{1,2})(?: de)? ${RM}\\b(?:(?: de| del)? (20\\d\\d))?`)))) { const k = mesDe(m[2]), a = +m[3] || anioDe(k, hoy), f = iso(a, k, m[1]); return +m[1] >= 1 && +m[1] <= 31 ? P(f, f) : null; }
  if ((m = n.match(new RegExp(`\\b(?:entre|de|desde) ${RM}(?:(?: de| del)? (20\\d\\d))? (?:y|a|hasta) ${RM}(?:(?: de| del)? (20\\d\\d))?`)))) {
    const m2 = mesDe(m[3]), a2 = +m[4] || +m[2] || anioDe(m2, hoy), m1 = mesDe(m[1]), a1 = +m[2] || (m1 > m2 ? a2 - 1 : a2);
    return P(iso(a1, m1, 1), finMes(a2, m2), `de ${MESL[m1 - 1]} de ${a1} a ${MESL[m2 - 1]} de ${a2}`);
  }
  if ((m = n.match(/\b(?:(primer|segundo|tercer|cuarto|ultimo) trimestre|[qt]([1-4])\b)(?: (?:de |del )?(20\d\d))?/))) {
    const k = m[2] ? +m[2] : { primer: 1, segundo: 2, tercer: 3, cuarto: 4, ultimo: 4 }[m[1]], a = +m[3] || anioDe(k * 3 - 1, hoy);
    return P(iso(a, k * 3 - 2, 1), finMes(a, k * 3), `en el trimestre ${k} de ${a}`);
  }
  if ((m = n.match(new RegExp(`\\b${RM}\\b(?: (?:de |del )?(20\\d\\d))?`))) && !/\bsep\b(?! )/.test(m[0]) && !(m[1] === 'mar' && !/ (en|de|para) mar /.test(n))) {
    const k = mesDe(m[1]), a = +m[2] || anioDe(k, hoy), y = n.match(new RegExp(`\\b${RM} y ${RM}\\b`)), k2 = y ? mesDe(y[2]) : k, b = k2 < k ? a + 1 : a;
    return P(iso(a, k, 1), finMes(b, k2), y ? `en ${MESL[k - 1]} y ${MESL[k2 - 1]} de ${b}` : `en ${MESL[k - 1]} de ${a}`);
  }
  if (/\bpasado manana\b/.test(n)) return P(masDias(hoy, 2), masDias(hoy, 2), `pasado mañana, ${fechaCorta(masDias(hoy, 2))}`);
  if (/\bmanana\b/.test(n)) return P(masDias(hoy, 1), masDias(hoy, 1), `mañana, ${fechaCorta(masDias(hoy, 1))}`);
  if (/\bayer\b/.test(n)) return P(masDias(hoy, -1), masDias(hoy, -1), `ayer, ${fechaCorta(masDias(hoy, -1))}`);
  const L = lunes(hoy), A = +hoy.slice(0, 4), M = +hoy.slice(5, 7), mes = d => { const f = new Date(Date.UTC(A, M - 1 + d, 1)); return [f.getUTCFullYear(), f.getUTCMonth() + 1]; };
  if (/\b(proxima|otra|siguiente) semana\b|\bsemana (que viene|entrante|siguiente|proxima)\b/.test(n)) return P(masDias(L, 7), masDias(L, 13), `la próxima semana (${fechaCorta(masDias(L, 7))} a ${fechaCorta(masDias(L, 13))})`);
  if (/\bsemana pasada\b|\bultima semana\b/.test(n)) return P(masDias(L, -7), masDias(L, -1), `la semana pasada (${fechaCorta(masDias(L, -7))} a ${fechaCorta(masDias(L, -1))})`);
  if (/\besta semana\b|\bsemana actual\b/.test(n)) return P(L, masDias(L, 6), `esta semana (${fechaCorta(L)} a ${fechaCorta(masDias(L, 6))})`);
  if (/\b(proximo|otro|siguiente) mes\b|\bmes (que viene|entrante|siguiente|proximo)\b/.test(n)) { const [a, k] = mes(1); return P(iso(a, k, 1), finMes(a, k), `en ${MESL[k - 1]} de ${a}`); }
  if (/\bmes pasado\b|\bultimo mes\b/.test(n)) { const [a, k] = mes(-1); return P(iso(a, k, 1), finMes(a, k), `en ${MESL[k - 1]} de ${a}`); }
  if (/\beste mes\b|\bmes actual\b/.test(n)) return P(iso(A, M, 1), finMes(A, M), `en ${MESL[M - 1]} de ${A}`);
  if ((m = n.match(/\b(?:(?:proxim[oa]s?|siguientes?|en|dentro de|los|las|a) )+(\d{1,3}|un|una|dos|tres|cuatro|cinco|seis|ocho|diez|quince|veinte|treinta|sesenta|noventa) (dias?|semanas?|meses|mes)\b/)) || (m = n.match(/\b(\d{1,3}) (dias?|semanas?|meses|mes)\b/))) {
    const k = cifraDe(m[1]) * (m[2][0] === 'd' ? 1 : m[2][0] === 's' ? 7 : 30);
    return { ...P(hoy, masDias(hoy, k), `en los próximos ${num(k)} días (hasta el ${fechaCorta(masDias(hoy, k))})`), dias: k };
  }
  if (/\bproximos dias\b/.test(n)) return P(hoy, masDias(hoy, 7), 'en los próximos 7 días');
  if (/\bproximas semanas\b/.test(n)) return P(hoy, masDias(hoy, 28), 'en las próximas 4 semanas');
  if (/\bproximos meses\b/.test(n)) return P(hoy, masDias(hoy, 90), 'en los próximos 90 días');
  if (/\b(proximo ano|ano que viene|ano entrante)\b/.test(n)) return P(iso(A + 1, 1, 1), iso(A + 1, 12, 31), `en ${A + 1}`);
  if (/\b(este ano|ano actual)\b/.test(n)) return P(iso(A, 1, 1), iso(A, 12, 31), `en ${A}`);
  if ((m = n.match(/\b(?:en|de|del|para|durante) (20[23]\d)\b/))) return P(iso(m[1], 1, 1), iso(m[1], 12, 31), `en ${m[1]}`);
  if (/\b(hoy|ahora|ahorita|actualmente|en este momento)\b/.test(n)) return P(hoy, hoy, `hoy, ${fechaCorta(hoy)}`);
  return null;
}
export const diaCorto = f => f ? `${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}` : '—';
export const enDias = d => d == null ? '' : d === 0 ? 'hoy' : d < 0 ? `hace ${plural(-d, 'día', 'días')}` : `en ${plural(d, 'día', 'días')}`;
export const hoyReal = () => { const f = new Date(); return iso(f.getFullYear(), f.getMonth() + 1, f.getDate()); };
export const hoyDe = (t, D) => (typeof t.hoy === 'string' && /^\d{4}-\d\d-\d\d/.test(t.hoy) ? t.hoy.slice(0, 10) : D.hoy || (D.meta || {}).hoy);

// --- Locaciones y taladros ---------------------------------------------------------------
// «CASE 44 - M3 - …», «CASE-0044» y «clúster 44» son la misma locación: CASE-44.
export function canon(s) {
  const x = plano(s).replace(/[^a-z0-9]+/g, ' ');
  let m;
  if ((m = x.match(/\bcase ?0*(\d{1,4})/))) return `CASE-${+m[1]}`;
  if ((m = x.match(/\bcuma(?:nday)? ?0*(\d{1,4})/))) return `CUMA-${+m[1]}`;
  if ((m = x.match(/\bembr(?:ujo)? ?0*(\d{1,4})/))) return `EMBR-${+m[1]}`;
  if ((m = x.match(/\bwdcs ?0*(\d{1,4})/))) return `WDCS-${+m[1]}`;
  if ((m = x.match(/\bcmo ?0*(\d{1,3})/))) return `CMO-${+m[1]}`;
  if ((m = x.match(/\bappraisal ?0*(\d{1,3})/))) return `APPR-${+m[1]}`;
  if ((m = x.match(/\bpad mito ?0*(\d)/))) return `PADMITO-${m[1]}`;
  if ((m = x.match(/\bmito ?0*(\d)/))) return `MITO-${m[1]}`;
  if ((m = x.match(/\bpad ?0*(\d)/))) return `PAD-${m[1]}`;
  if (/\bmanacacias\b/.test(x)) return 'PAD-MAN';
  if (/\bcentauros\b|\bep1\b/.test(x)) return 'CENTAUROS';
  if (/^\s*troncales y redes/.test(x)) return 'TRONCALES';
  return '';
}
// Las locaciones que nombra la pregunta, en su orden, de entre las que hay en `mapa` (canónico → registro).
export function locsEn(q, mapa) {
  const n = nor(q), van = [];
  const pone = (k, i) => { const x = mapa.get(k); if (x && !van.some(v => v.k === k)) van.push({ k, x, i }); return !!x; };
  const RE = /\b(case|cases|caso|casa|cace|cas|c|cluster|clusters|clusteres|locacion|locaciones|plataforma|cumanday|cumandai|cuma|embrujo|embr|wdcs|cmo|appraisal|pad mito|mito|pad)s? ?(?:n |no |numero |la |el |de |del )*0*(\d{1,4})\b((?: (?:y|e|con|contra|vs|versus|o|a|al|frente a|ni)(?: (?:el|la|al|case|cluster))* 0*\d{1,4}\b(?! (?:de|dias?|pozos?|semanas?|meses|%)))*)/g;
  const PRE = { cumanday: 'CUMA', cumandai: 'CUMA', cuma: 'CUMA', embrujo: 'EMBR', embr: 'EMBR', wdcs: 'WDCS', cmo: 'CMO', appraisal: 'APPR', 'pad mito': 'PADMITO', mito: 'MITO', pad: 'PAD' };
  for (const m of n.matchAll(RE)) {
    const p = PRE[m[1]] || 'CASE', todos = [m[2], ...[...m[3].matchAll(/\d{1,4}/g)].map(y => y[0])];
    todos.forEach((d, i) => pone(`${p}-${+d}`, m.index + i));
  }
  for (const m of n.matchAll(/(?<!(?:pozo|pozos|odb|ods|pw|petroworks|at|top) )\b0*(\d{2,4})\b(?! ?(?:dias?|kva|hp|h\b|%|pozos|de |meses|semanas))/g)) {
    const v = +m[1]; if (m[1].length < 3 || [147, 157, 645].includes(v) || (v >= 2020 && v <= 2035)) continue;
    if (!van.some(y => y.k.endsWith(`-${v}`))) pone(`CASE-${v}`, m.index);
  }
  for (const m of n.matchAll(/\bla 0*(\d{1,2})\b(?! ?(?:dias?|de |y |%))/g)) pone(`CASE-${+m[1]}`, m.index) || pone(`CUMA-${+m[1]}`, m.index);
  let m;
  if ((m = n.match(/\b(centauros|ep1|estacion ep 1|ep 1)\b/))) pone('CENTAUROS', m.index);
  if ((m = n.match(/\b(troncales y redes|troncales|redes)\b/))) pone('TRONCALES', m.index);
  if ((m = n.match(/\b(campamento)\b/)) && !van.some(y => y.k.startsWith('MITO'))) pone('MITO-1', m.index);
  if ((m = n.match(/\bembrujo\b/)) && !van.some(y => y.k.startsWith('EMBR'))) pone('EMBR-1', m.index);
  if ((m = n.match(/\bpad mito\b/)) && !van.some(y => y.k.startsWith('PADMITO'))) pone('PADMITO-2', m.index);
  return van.sort((a, b) => a.i - b.i).map(v => v.x);
}
// Códigos escritos como locación que no existen en el tablero: para decirlo en vez de responder otra cosa.
export const pideLoc = q => (nor(q).match(/\b(case|cumanday|cuma|cluster|locacion|plataforma) ?0*\d{1,4}\b/) || [''])[0].trim();
export function talEn(q) {
  const n = nor(q), r = [], pone = k => { if (!r.includes(k)) r.push(k); };
  for (const m of n.matchAll(/\b(147|157|645|t645|t 645|pw147|pw157|iesco|hp t645)\b/g)) pone(/147/.test(m[0]) ? 'PW147' : /157/.test(m[0]) ? 'PW157' : 'T645');
  if (!r.some(k => k !== 'T645') && /\b(petroworks|petrowork)\b/.test(n)) ['PW147', 'PW157'].forEach(pone);
  return r;
}

// --- Respuesta --------------------------------------------------------------------------
const limpio = s => String(s ?? '').replace(/\*\*/g, '');
const neg = s => h(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
// { t: la frase con el dato (**negrita**), mas: [frases], lista: [{t, s, d}], tabla: {cab, filas}, valor, filas, tablero, corte, destino, sugerencias, vacia }
export function arma({ t, mas = [], lista = [], tope = 8, seguir, mover, tabla, valor, filas, tablero, corte, destino, sugerencias = [], sinDatos, ficha }) {
  const tot = filas != null && filas > lista.length ? filas : lista.length, max = Math.min(lista.length, 60);
  const html = `<p class="as-d">${neg(t)}</p>${tabla ? `<div class="as-tw"><table class="as-t"><thead><tr>${tabla.cab.map(c => `<th>${h(c)}</th>`).join('')}</tr></thead><tbody>${tabla.filas.map(f => `<tr>${f.map((c, i) => i ? `<td>${neg(c)}</td>` : `<th scope="row">${neg(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}`
    + `${max ? `<ul class="as-l">${lista.slice(0, max).map((x, i) => `<li${i >= tope ? ' class="as-mas-f" hidden' : ''}><b>${h(x.t)}</b>${x.d ? ` <em>${h(x.d)}</em>` : ''}${x.s ? `<small>${h(x.s)}</small>` : ''}</li>`).join('')}</ul>` : ''}${max > tope ? `<button class="as-mas" data-as="mas">Ver ${tot > max ? `${max} de las ${num(tot)}` : `las ${num(tot)}`}</button>` : ''}${mas.filter(Boolean).map(x => `<p>${neg(x)}</p>`).join('')}`;
  const texto = [limpio(t), ...(tabla ? tabla.filas.map(f => f.map(limpio).join(' · ')) : []), ...lista.map(x => [x.t, x.d, x.s].filter(Boolean).join(' · ')), ...mas.filter(Boolean).map(limpio)].join('\n');
  return { html, texto, valor, filas: filas ?? (lista.length || undefined), fuente: { tablero, corte }, destino, sugerencias, ...(sinDatos ? { sinDatos: true } : {}), ...(ficha ? { ficha: true } : {}), ...(seguir === false ? { seguir } : {}), ...(mover ? { mover } : {}) };
}
export const lst = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
// De los filtros que entrega el motor, los de un solo valor o sí/no: los únicos que tienen las listas de estas pantallas.
export const filtrosDe = f => Object.fromEntries(Object.entries(f || {}).filter(([, v]) => typeof v === 'string' || v === true));
// Un área lista para el motor: sus reglas leen la pregunta tal como se escribió, que ya corrige `nor`. Una regla segura (0,8 o más) pasa por encima de la consulta genérica de las tablas.
// «¿Y a la 391?» después de preguntar por otra locación: la misma pregunta con la locación nueva.
const LOCQ = /\b(?:(?:case|cumanday|cuma|cluster|clúster|embrujo|wdcs)[\s-]*)?\d{2,4}\b/i;
const otraLoc = (q, t, m) => { const n = nor(q), v = t.conv, x = n.match(/^ (?:y|e|ahora) (?:(?:que tal|para|en|a|de|con|la|el|del|al|case|cluster|locacion|cumanday|cuma) )*0*(\d{1,4}) $/); return x && v && v.q && v.clave === m.clave && LOCQ.test(v.q) ? v.q.replace(LOCQ, /\bcuma/.test(n) ? `CUMA-${x[1]}` : `la ${x[1].padStart(4, '0')}`) : ''; };
// Órdenes sobre la vista del tablero abierto o nombrado: «zoom por semana», «despliegue todo».
export const PASO = n => (n.match(/\b(?:zoom|escala|vista|vea|ver|pongal[oa]?|cambie\w*|muestrel[oa]s?)\b.*\b(mes|quincena|semana)\b|^ por (mes|quincena|semana) $/) || []).slice(1).find(Boolean) || '';
// ¿Está en pantalla este tablero? Las órdenes sobre la vista («zoom por semana») valen para el que esté abierto.
export const enPantalla = (t, k) => t.abierto === k || !!t.c && (t.c.S ? t.c.S.tab === k : t.c.clave === k);
const seguida = (q, t, m) => { const n = nor(q), v = t.conv, x = v && v.q && v.clave === m.clave && /^ (?:y |e )?(?:quien (?:responde|es el responsable|es el encargado|esta a cargo)|quienes (?:responden|son los responsables)|el responsable) $/.test(n) && v.q.match(LOCQ); return x ? `quien responde por ${/^\d/.test(x[0]) ? 'la ' : ''}${x[0]}` : otraLoc(q, t, m); };
// Preguntas de Taladros que suenan a otro tablero: se responden con su misma regla.
export const deTaladro = (id, re) => ({ id: `taladro-${id}`, puntaje: q => re(nor(q)) ? 1.7 : 0, responde: async (q, t) => { const a = t.area && await t.area('taladro'), e = a && a.m.especiales.find(x => x.id === id), t2 = a && { ...t, D: a.D }; return e && e.puntaje(q, t2) > .5 ? e.responde(q, t2) : null; } });
export const area = m => {
  const regla = (e, q, t) => { const p = e.puntaje(q, t); return p >= .8 ? .95 + (p - .8) / 4 : p; }, mejor = (q, t) => m.especiales.map(e => [regla(e, q, t), e]).sort((a, b) => b[0] - a[0])[0];
  return { ...m, especiales: [...m.especiales.map(e => ({ ...e, puntaje: (q, t) => regla(e, t.q || q, t) })),
    { id: 'sigue', puntaje: (q, t) => { const q2 = seguida(t.q || q, t, m); return q2 && mejor(q2, t)[0] > .5 ? .99 : 0; }, responde: (q, t) => { const q2 = seguida(t.q || q, t, m); return mejor(q2, t)[1].responde(q2, { ...t, q: q2 }); } }] };
};

// ==========================================================================================
// Ruta al arranque
const TAB = 'Ruta al arranque';
const ir = (e, tabla, ficha) => ({ sec: 'ruta', tab: 'ruta', e: { tab: 'mx', ...e }, ...(tabla ? { tabla: { id: 'ruta', ...tabla }, foco: true } : {}), ...(ficha ? { ficha } : {}) });
const irLoc = r => ir({}, null, { id: String(r.i), tipo: '' });
const irEtapa = (r, k) => ir({}, null, { id: String(r.i), tipo: k });
const MAPA = new WeakMap();
const mapa = D => MAPA.get(D) || (MAPA.set(D, new Map(D.locs.map(r => [canon(r.loc) || plano(r.loc), r]))), MAPA.get(D));
const etapa = k => ETAPAS.find(s => s.k === k);
// Palabras que nombran cada etapa.
const PAL = {
  trk: /\b(compras?|comprar|comprados?|tracking|por llegar|sin llegar|llegan tarde|eta|equipos?( \w+){0,2} (faltan?|pendientes?)|faltan? (los |que )?equipos?)\b/, inv: /\b(en campo|en sitio|recibidos en sitio|en bodega)\b/, pre: /\b(preservacion|rutinas?)\b/,
  cons: /\b(construccion|construid[oa]s?|obra|contratistas?)\b/, prog: /\b(etapa del? taladro|ruta del taladro)\b/, ac1: /\bac ?1\b|\bmecanico\b/, hc1: /\bhc ?1\b/, dos: /\b(dossier|dossieres)\b/, gar: /\bgarantias?\b/, ida: /\b(ida|rbi|rcm)\b/,
  qa: /\b(qa|ncr|no conformidad(es)?|aspectos?|hallazgos?|solicitud(es)? tecnicas?|calidad)\b/,
};
const etapaEn = n => ['ac1', 'hc1', 'dos', 'gar', 'pre', 'qa', 'ida', 'cons', 'trk', 'inv', 'prog'].find(k => PAL[k].test(n));
const MAL = /\b(bloquea|bloquean|bloqueadas?|bloqueando|en rojo|frena|frenan|traba|criticas?|criticos?|problemas?|vencidas?|vencidos?|devueltos?|impide|tarde)\b/;
const sem = s => EST[s.st] ? EST[s.st].toLowerCase() : 'sin datos';
const taladroDe = r => r.S.prog.tipo === 'taladro' ? r.S.prog : null;
const aDias = (r, D) => { const p = taladroDe(r); return !p ? '' : p.fin && p.fin < D.hoy ? `el taladro terminó el ${fechaCorta(p.fin)}` : p.dias <= 0 ? `taladro en sitio hasta el ${fechaCorta(p.fin)}` : `el taladro llega el ${fechaCorta(p.ini)}, a ${plural(p.dias, 'día', 'días')} del corte`; };
const prepT = r => r.ready == null ? 'sin preparación calculada' : `${num(r.ready)} % de preparación`;
const R = (D, x) => arma({ tablero: TAB, corte: D.hoy, ...x });
// Quién responde por cada etapa según lo que traen los datos: el aliado, los proveedores o el tablero que lo sigue.
function responde(r, k) {
  const det = r.det || {}, unos = xs => { const s = [...new Set(xs.filter(Boolean))]; return s.length > 3 ? `${s.slice(0, 3).join(', ')} y ${s.length - 3} más` : lst(s); };
  if (k === 'cons') return (r.S.cons.al || []).join(' y ');
  if (k === 'trk') return unos((det.trk || []).filter(e => !e.rec).map(e => e.prov)) || 'compras (sin proveedor asignado)';
  if (k === 'gar') return unos((det.gar || []).filter(e => e.st === 'ABIERTA').map(e => e.prov));
  if (k === 'prog') return (r.S.prog.taladro || []).join(' y ');
  return '';
}
async function enPanorama(t, r) {
  const a = t.area && await t.area('panorama'), k = a && a.D.clusters.find(x => [x.loc, x.nombre].some(y => canon(y) === canon(r.loc))); if (!k) return null;
  const de = xs => [...new Set(xs.map(x => String(x.resp || '').trim()).filter(Boolean))], g = [['certificados y HC1', de(k.d_hc1.filter(x => x.ent !== 'ENTREGADO' || x.dos !== 'ENTREGADO' || x.cert || x.pend))], ['asistencias', de(k.d_at.filter(x => !/^[67]\./.test(x.etapa)))]];
  return { a, k: { quienes: g.filter(x => x[1].length) } };
}
const FALTA_COLA = { trk: 'tracking', pre: 'preservación', ac1: 'certificación AC1', hc1: 'certificación HC1', dos: 'control de dossieres', qa: 'consolidado QA' };

// Renglones del detalle de una etapa en una locación: { todos, van: los que piden atención, uno, varios }
function renglones(r, k, D) {
  const F = DET[k](r, D.hoy).filas, f = (t, d, s, mal) => ({ t: String(t || '—'), d: d || '', s: s || '', mal: !!mal }), j = (...x) => x.filter(Boolean).join(' · ');
  if (k === 'trk') return F.map(e => ({ ...f(e.t, e.rec ? 'recibido' : e.eta ? `ETA ${fechaCorta(e.eta)}` : String(e.lleg).toLowerCase(), j(e.tag, e.prov, e.odb && `ODB ${e.odb}`, !e.rec && e.eta ? String(e.lleg) : ''), !e.rec), sc: e.lleg === 'Sin compra', ven: e.lleg === 'ETA vencida' || (e.al || []).length > 0 }));
  if (k === 'inv') return F.map(e => f(e.t, e.cant != null ? num(e.cant, 1) : '', j(e.src, e.tag, e.prov || e.alm)));
  if (k === 'pre') return F.map(e => f(e.t, e.venc ? plural(e.venc, 'vencida', 'vencidas') : e.pend ? plural(e.pend, 'pendiente', 'pendientes') : 'al día', j(e.tag, e.ubic, e.ult && `última ${fechaCorta(e.ult)}`), e.venc || e.pend));
  if (k === 'cons') return F.map(e => f(e.d, `${num(Math.floor((e.ejec || 0) * 100))} %`, j(e.al, e.pron && `pronóstico ${fechaCorta(e.pron)}`), (e.ejec || 0) < .999));
  if (k === 'prog') return r.S.prog.tipo === 'taladro' ? F.map(e => f((e.taladro || []).join(', '), `${fechaCorta(e.ini)} → ${fechaCorta(e.fin)}`, j(plural(e.pozos || 0, 'pozo', 'pozos'), e.comp1 && `1.er completamiento ${fechaCorta(e.comp1)}`))) : F.map(e => f(e.d, `${num(Math.round((e.ejec || 0) * 100))} %`, j(e.al, e.fin && `fin ${fechaCorta(e.fin)}`), (e.ejec || 0) < .999));
  if (k === 'ac1') return F.map(e => f(e.ss, e.st === 'CERRADO' ? 'cerrado' : e.fp && e.fp < D.hoy ? `vencido ${fechaCorta(e.fp)}` : 'pendiente', j(e.id, e.fp && `programado ${fechaCorta(e.fp)}`), e.st !== 'CERRADO'));
  if (k === 'hc1') return F.map(e => f(e.s, e.ent === 'ENTREGADO' ? 'entregado' : e.fp && e.fp < D.hoy ? `vencido ${fechaCorta(e.fp)}` : 'sin entregar', j(e.id, e.cert ? plural(e.cert, 'certificado pendiente', 'certificados pendientes') : '', e.pend ? plural(e.pend, 'pendiente abierto', 'pendientes abiertos') : ''), e.ent !== 'ENTREGADO'));
  if (k === 'dos') return F.map(e => f(e.cod, String(e.st || '').toLowerCase(), e.o, !['ENTREGADO', 'AVALADO'].includes(e.st)));
  if (k === 'gar') return F.map(e => f(String(e.t).replace(/\s+/g, ' '), e.st === 'ABIERTA' ? 'abierta' : 'cerrada', j(e.prov, e.ap && `desde el ${fechaCorta(e.ap)}`, e.dias != null && plural(e.dias, 'día', 'días')), e.st === 'ABIERTA'));
  if (k === 'qa') return F.map(e => f(e.cod, e.ab ? 'abierto' : 'cerrado', String(e.d || '').slice(0, 140), e.ab));
  return [];
}

// Reglas de lectura (las de la pestaña «Reglas y fuentes») y siglas.
const REGLAS = [
  [/\b(ventana)\b/, 'La **ventana de preparación** va desde que construcción entrega la locación (o desde hoy, si ya la entregó) hasta el 1.er completamiento del taladro. En ese tiempo se llevan los equipos, se preservan y se piden las asistencias técnicas. Menos de 30 días es una ventana corta.'],
  [/\b(preparacion|porcentaje de preparacion|listas?|lista para arrancar)\b/, 'La **preparación** es el porcentaje de etapas listas sobre las que aplican a la locación. Arranca cuando todas están listas: 80 % o más va bien, de 50 a 79 % está en curso y menos de 50 % pide atención.'],
  [/\b(compras?|tracking)\b/, 'La etapa de **compra** bloquea el arranque cuando un equipo llega después del taladro o tiene la ETA vencida.'],
  [/\b(construccion)\b/, 'La etapa de **construcción** bloquea cuando el taladro llega antes de que el aliado entregue la locación, y está en curso mientras no llegue al 100 %. Hasta esa entrega no se llevan equipos.'],
  [/\b(preservacion)\b/, 'La etapa de **preservación** bloquea cuando hay rutinas vencidas.'],
  [/\b(ac ?1|hc ?1)\b/, '**AC1** es el certificado de completamiento mecánico de un subsistema y **HC1** el de entrega del sistema a operaciones. En esta ruta bloquean cuando tienen fechas programadas vencidas.'],
  [/\b(dossier|dossieres)\b/, 'La etapa de **dossier** bloquea cuando hay dossieres devueltos o un dossier QA crítico.'],
  [/\b(garantias?)\b/, 'La etapa de **garantías** bloquea cuando hay garantías abiertas en la locación.'],
  [/\b(qa|ncr)\b/, 'La etapa de **QA** bloquea cuando hay NCR (no conformidades) abiertas; los aspectos y las solicitudes técnicas abiertas quedan como atención.'],
  [/\b(ida|rbi|rcm)\b/, '**IDA** (RBI / RCM) está por integrar en la ruta: falta su listado por locación o TAG. El informe está en Certificación › IDA.'],
  [/\b(fecha clave)\b/, 'La **fecha clave** es la llegada del taladro; si la locación no está en su ruta, el fin del cronograma de estaciones o la entrega de construcción.'],
  [/\b(alertas?|criticas?)\b/, 'Una **alerta** cruza dos tableros. La que **bloquea** impide arrancar; la de **atención** hay que seguirla pero no lo impide.'],
  [/\b(semaforo|colores?|negro|naranja|rayado|gris|bloquea|estados?)\b/, 'Cada etapa puede estar **lista** (negro), **en curso** (rayado), **bloqueando** el arranque (naranja) o ser **informativa** (gris). Bloquean: equipo que llega tarde, taladro antes de la entrega, rutinas vencidas, AC1 o HC1 vencidos, dossieres devueltos, garantías abiertas y NCR abiertas.'],
  [/\b(etapas?)\b/, `Las **11 etapas** son: ${ETAPAS.map(s => s.t.toLowerCase().replace(/\b(ac1|hc1|ida|rbi|rcm|ncr|qa)\b/g, x => x.toUpperCase())).join(', ')}.`],
  [/\b(rutina semanal|reunion)\b/, '**Rutina semanal:** el lunes se actualizan las fuentes y se regenera; en la reunión se revisan las alertas de los clústeres que el taladro toca en 90 días o menos, y cada alerta queda con responsable y fecha.'],
  [/\b(integrar|falta integrar)\b/, '**Por integrar:** el IDA (RBI / RCM) por locación o TAG, el reporte consolidado de estaciones y un TAG único entre tracking, preservación y garantías.'],
  [/\b(ruta|tablero|locacion)\b/, 'La **ruta al arranque** reúne por locación (clúster, centro de maniobra o sistema de estación) lo que pasa en 11 etapas, desde la compra hasta QA, y cruza sus alertas.'],
];

const ESPECIALES = [
  { id: 'comparar',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); return L.length >= 2 ? (PIDE.compara.test(n) ? .93 : .72) : 0; },
    responde: (q, t) => {
      const D = t.D, [a, b, c] = locsEn(q, mapa(D)), L = [a, b, c].filter(Boolean), ks = ETAPAS.filter(s => L.some(r => r.S[s.k].st !== 'na'));
      const fila = (n, de) => [n, ...L.map(de)], mejor = [...L].sort((x, y) => (y.ready ?? -1) - (x.ready ?? -1) || x.nb - y.nb)[0];
      return R(D, { t: a.ready === b.ready && !c ? `**${a.loc}** y **${b.loc}** tienen la misma preparación, ${num(a.ready)} %.` : `**${mejor.loc}** va mejor: ${prepT(mejor)}${L.length === 2 ? `, frente a ${num((mejor === a ? b : a).ready)} % de ${(mejor === a ? b : a).loc}` : ''}.`, valor: mejor.loc, filas: L.length,
        tabla: { cab: ['', ...L.map(r => r.loc)], filas: [fila('Preparación', r => r.ready == null ? '—' : `**${num(r.ready)} %**`), fila('Alertas', r => `${num(r.al.length)} · ${num(r.nb)} ${r.nb === 1 ? 'bloquea' : 'bloquean'}`), fila('Taladro llega', r => taladroDe(r) ? fechaCorta(r.S.prog.ini) : '—'), fila('Entrega de construcción', r => r.S.cons.st === 'na' ? '—' : `${fechaCorta(r.S.cons.pron)}${r.S.cons.done ? ' · entregada' : ''}`), ...ks.map(s => fila(s.c, r => r.tx[s.k].c))] },
        destino: ir({}, { q: '', f: { alc: 'todas' } }), sugerencias: L.map(r => `¿Qué le falta a ${r.loc}?`) });
    } },
  { id: 'falta',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); if (L.length !== 1) return 0; if (/\basistencias?\b/.test(n)) return PIDE.quien.test(n) ? .95 : 0; return /\b(esta|estan|estara|queda|quedo) (ya )?list[oa]\b/.test(n) ? 1.2 : PIDE.falta.test(n) || (PIDE.quien.test(n) && !etapaEn(n)) || (PIDE.porque.test(n) && /\b(no arranca|atrasad|roja?|bloquea|alerta)/.test(n)) ? (etapaEn(n) && !/\barran/.test(n) ? .5 : .9) : 0; },
    responde: async (q, t) => {
      const D = t.D, r = locsEn(q, mapa(D))[0], n = nor(q), quien = PIDE.quien.test(n), at = /\basistencias?\b/.test(n);
      // Las personas a cargo están en el Panorama: si la locación está en su ventana, responde él o se suman aquí.
      const pan = quien ? await enPanorama(t, r) : null;
      if (pan && (at || !PIDE.falta.test(n))) return pan.a.m.especiales.find(e => e.id === (at ? 'detalle' : 'falta')).responde(q, { ...t, D: pan.a.D });
      if (at) return null;
      const pend = ETAPAS.filter(s => ['bad', 'warn'].includes(r.S[s.k].st)), nLista = ETAPAS.filter(s => r.S[s.k].st === 'ok').length;
      if (!pend.length && !r.al.length) return R(D, { t: `A **${r.loc}** no le falta nada: ninguna etapa bloquea ni está en curso.`, valor: 0, destino: irLoc(r) });
      const orden = [...pend].sort((a, b) => (r.S[b.k].st === 'bad') - (r.S[a.k].st === 'bad'));
      const nb = orden.filter(s => r.S[s.k].st === 'bad').length;
      return R(D, { t: `A **${r.loc}** le ${pend.length === 1 ? 'falta' : 'faltan'} **${plural(pend.length, 'etapa', 'etapas')}** para arrancar${nb ? `, ${num(nb)} de ellas ${nb === 1 ? 'bloquea' : 'bloquean'}` : ''}. Va en ${prepT(r)}${aDias(r, D) ? ` y ${aDias(r, D)}` : ''}.`, valor: pend.length, filas: pend.length, tope: 11,
        lista: orden.map(s => { const al = r.al.filter(a => CAT_ETAPA[a[1]] === s.k).map(a => a[2]), q2 = responde(r, s.k); return { t: s.t, d: r.S[s.k].st === 'bad' ? 'bloquea' : 'en curso', s: [al.length ? al.join(' · ') : r.tx[s.k].l, q2 ? `responde ${q2}` : FALTA_COLA[s.k] ? `se sigue en ${FALTA_COLA[s.k]}` : ''].filter(Boolean).join(' · ') }; }),
        mas: [quien ? (pan && pan.k.quienes.length ? `Personas a cargo, según Panorama 3 meses: ${pan.k.quienes.map(([s, w]) => `${s}, ${lst(w)}`).join('; ')}.` : `${r.loc} no está en la ventana del Panorama 3 meses, que es el que trae las personas a cargo: aquí van el aliado y los proveedores.`) : '', nLista ? `Ya ${nLista === 1 ? 'está lista' : 'están listas'}: ${lst(ETAPAS.filter(s => r.S[s.k].st === 'ok').map(s => s.c))}.` : ''],
        destino: irLoc(r), sugerencias: [`¿Cuántos días de ventana tiene ${r.loc}?`, ...(r.S.trk.pend ? [`¿Qué equipos faltan por llegar a ${r.loc}?`] : []), `¿Quién responde por las asistencias de ${r.loc}?`] });
    } },
  { id: 'ventana',
    puntaje: q => /\b(eventos?|pozos?|ryc|panorama|taladros)\b/.test(nor(q)) ? 0 : /\bventanas?\b/.test(nor(q)) && !PIDE.explica.test(nor(q)) ? .88 : /\b(cuando|ya) (se )?(puedo|puede|podemos|pueden) (llevar|mandar|enviar)\b|\b(llevar|mandar) (los )?equipos\b/.test(nor(q)) ? .86 : 0,
    responde: (q, t) => {
      const D = t.D, n = nor(q), r = locsEn(q, mapa(D))[0];
      if (r) {
        const c = r.S.cons, p = taladroDe(r), hay = c.st !== 'na' || (r.ruta && r.S.prog.ini);
        if (!hay) return R(D, { t: `**${r.loc}** no tiene ventana de preparación: no está en la ruta del taladro ni tiene cronograma de construcción.`, sinDatos: true, destino: irLoc(r) });
        return R(D, { t: r.vt.dias == null ? `**${r.loc}**: ${r.vt.t.toLowerCase()}.` : `**${r.loc}** tiene **${plural(r.vt.dias, 'día', 'días')}** de ventana. ${r.vt.t}.`, valor: r.vt.dias ?? r.vt.t,
          mas: [c.st === 'na' ? 'Sin cronograma de construcción.' : c.done ? `Construcción la entregó el ${fechaCorta(c.pron)}: ya se pueden llevar equipos.` : `Construcción (${(c.al || []).join(', ')}) la entrega el ${fechaCorta(c.pron)} y va en ${num(c.ejec)} %: hasta entonces no se llevan equipos.`,
            p ? `Taladro: llega el ${fechaCorta(p.ini)}${p.comp1 ? ` y hace el 1.er completamiento el ${fechaCorta(p.comp1)}` : ''}.` : 'Sin taladro en la ventana.', r.S.trk.pend ? `Equipos en campo: ${num(r.S.inv.n || 0)}; por llegar: ${num(r.S.trk.pend)}.` : ''], destino: { ...irLoc(r), e: { tab: 'pg' } } });
      }
      const todas = D.locs.filter(x => x.S.cons.st !== 'na' || (x.ruta && x.S.prog.ini)), cortas = /\b(corta|cortas|menos|30|poca|poco|apretada)\b/.test(n), listas = /\b(listas?|ya)\b/.test(n) && !cortas;
      const xs = (cortas ? todas.filter(x => x.vt.dias != null && x.vt.dias < 30) : listas ? todas.filter(x => [4, 5].includes(x.vt.r)) : todas.filter(x => x.vt.dias != null)).sort((a, b) => (a.vt.dias ?? 1e4) - (b.vt.dias ?? 1e4));
      return R(D, { t: xs.length ? `**${plural(xs.length, 'locación', 'locaciones')}** ${cortas ? 'con menos de 30 días de ventana' : listas ? 'donde ya se pueden llevar equipos' : 'con la ventana de preparación abierta'}.` : cortas ? 'Ninguna locación tiene menos de 30 días de ventana.' : 'No hay ventanas abiertas.', valor: xs.length, filas: xs.length,
        lista: xs.map(x => ({ t: x.loc, d: x.vt.dias == null ? '' : plural(x.vt.dias, 'día', 'días'), s: `${x.vt.t}${taladroDe(x) ? ` · taladro ${fechaCorta(x.S.prog.ini)}` : ''}` })), destino: { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'dias', dir: 1 }, foco: true } });
    } },
  { id: 'detalle',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)), k = etapaEn(n); if (L.length !== 1 || !k || PIDE.explica.test(n)) return 0; return k === 'prog' ? .4 : k === 'trk' && /\bequipos?\b/.test(n) && PIDE.falta.test(n) ? 1.5 : .8; },
    responde: async (q, t) => {
      const D = t.D, n = nor(q), r = locsEn(q, mapa(D))[0], k = etapaEn(n), pan = PIDE.quien.test(n) && ['hc1', 'ac1', 'gar'].includes(k) ? await enPanorama(t, r) : null;
      if (pan) return pan.a.m.especiales.find(e => e.id === 'detalle').responde(q, { ...t, D: pan.a.D });
      const s = etapa(k), S = r.S[k], tx = r.tx[k];
      if (k === 'ida') return R(D, { t: `El IDA de **${r.loc}** no está en la ruta: falta el listado por locación o TAG. El informe está en Certificación › IDA.`, sinDatos: true, destino: { sec: 'certificacion', tab: 'ida' } });
      if (S.st === 'na') return R(D, { t: `**${r.loc}** no tiene datos de ${s.t.toLowerCase()} en la ruta.`, sinDatos: true, destino: irLoc(r) });
      const F = renglones(r, k, D), todos = /\b(todos|todas|listado|recibidos?|cerrad[oa]s?|entregados)\b/.test(n) && !/\b(sin|no|falta|por)\b/.test(n);
      let van = todos ? (/\brecibid|cerrad|entregad/.test(n) ? F.filter(x => !x.mal) : F) : F.filter(x => x.mal);
      if (k === 'trk' && /\bsin (orden de )?compra\b/.test(n)) van = F.filter(x => x.sc);
      if (k === 'trk' && /\b(vencid|tarde)/.test(n)) van = F.filter(x => x.ven && x.mal);
      if (['ac1', 'hc1'].includes(k) && /\bvencid/.test(n)) van = F.filter(x => /^vencido/.test(x.d));
      if (k === 'dos' && /\bdevuelt/.test(n)) van = F.filter(x => x.d === 'devuelto');
      const xs = van.length || /\b(vencid|devuelt|sin compra|tarde|abiert)/.test(n) ? van : F;
      const que = k === 'trk' && xs === van && /\bsin (orden de )?compra\b/.test(n) ? 'sin compra' : /\bvencid|\btarde/.test(n) ? 'con la fecha vencida o tarde' : /\bdevuelt/.test(n) ? 'devueltos' : '';
      return R(D, { t: `**${r.loc}** · ${s.t.toLowerCase().replace(/\b(ac1|hc1|ncr|qa)\b/g, x => x.toUpperCase())}: ${que ? `**${num(xs.length)}** ${que}. En total, ` : ''}${tx.l[0].toLowerCase() + tx.l.slice(1)}${S.st === 'bad' ? '. **Bloquea el arranque**' : ''}.`, valor: que ? xs.length : S[{ trk: 'pend', gar: 'ab', qa: 'ab', cons: 'ejec', inv: 'n', pre: 'pend', dos: 'n' }[k]] ?? xs.length, filas: xs.length, lista: xs,
        mas: [responde(r, k) ? `Responde: ${responde(r, k)}.` : ''], destino: irEtapa(r, k), sugerencias: [`¿Qué le falta a ${r.loc} para arrancar?`] });
    } },
  { id: 'bloquea',
    puntaje: (q, t) => { const n = nor(q), k = etapaEn(n); return k && !locsEn(q, mapa(t.D)).length && MAL.test(n) && /\b(locacion|locaciones|clusters?|clusteres|donde|cuales|que|plataformas?|cuantas)\b/.test(n) && !/\b(equipos?|proveedor|tags?)\b/.test(n) && !PIDE.explica.test(n) ? (/\b(locacion|locaciones|clusters?|clusteres|plataformas?|arranque|bloque\w+)\b/.test(n) ? .84 : .45) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), k = etapaEn(n), s = etapa(k), todas = !/\b(ruta|taladro)\b/.test(n), xs = (todas ? D.locs : D.locs.filter(r => r.ruta)).filter(r => r.S[k].st === 'bad').sort((a, b) => b.nb - a.nb || (a.clave || '9').localeCompare(b.clave || '9'));
      if (s.off) return R(D, { t: 'El IDA aún no está integrado en la ruta: no hay locaciones marcadas.', sinDatos: true, destino: ir({ tab: 'gd' }) });
      return R(D, { t: xs.length ? `**${plural(xs.length, 'locación', 'locaciones')}** ${todas ? '' : 'de la ruta del taladro '}con ${s.t.toLowerCase().replace(/\b(ac1|hc1|ncr|qa)\b/g, x => x.toUpperCase())} bloqueando el arranque.` : `Ninguna locación está bloqueada por ${s.t.toLowerCase()}.`, valor: xs.length, filas: xs.length,
        lista: xs.map(r => ({ t: r.loc, d: r.tx[k].c, s: r.tx[k].l })), destino: ir({}, { f: { etapa: k, alc: 'todas' } }) });
    } },
  { id: 'alertas',
    puntaje: q => { const n = nor(q); return /\balertas?\b/.test(n) && !PIDE.explica.test(n) ? .9 : /\bque (nos )?(bloquea|frena|impide)\b/.test(n) && /\b(arranque|arrancar)\b/.test(n) ? .75 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), L = locsEn(q, mapa(D)), fr = /\bexterior/.test(n) ? 'Exteriores' : /\bestacion/.test(n) && !L.length ? 'Estaciones' : '', enRuta = /\b(ruta del taladro|con taladro)\b/.test(n);
      const cat = /\bpreparacion\b/.test(n) ? 'Preparación' : /\bhc ?1\b/.test(n) ? 'HC1 / Dossier' : { trk: 'Compras', pre: 'Preservación', cons: 'Construcción', ac1: 'Certificación', dos: 'Dossier', gar: 'Garantías', qa: 'QA' }[etapaEn(n)] || (/\bcertificacion\b/.test(n) ? 'Certificación' : '');
      const sev = /\b(bloquea\w*|critic\w+|graves?|rojas?|urgentes?)\b/.test(n) ? 'bad' : /\b(atencion|leves?|amarillas?)\b/.test(n) ? 'warn' : '';
      const pasa = a => (!cat || a[1] === cat) && (!sev || a[0] === sev), base = (L.length ? L : D.locs).filter(r => (!fr || r.fr === fr) && (!enRuta || r.ruta));
      const xs = base.map(r => ({ r, al: r.al.filter(pasa) })).filter(x => x.al.length).sort((a, b) => b.al.filter(y => y[0] === 'bad').length - a.al.filter(y => y[0] === 'bad').length || b.al.length - a.al.length);
      const total = xs.reduce((s, x) => s + x.al.length, 0), nb = xs.reduce((s, x) => s + x.al.filter(a => a[0] === 'bad').length, 0), de = [cat ? `de ${cat.toLowerCase().replace('hc1', 'HC1').replace(/^qa$/, 'QA')}` : '', sev === 'bad' ? 'que bloquean el arranque' : sev ? 'de atención' : '', fr ? `en ${fr}` : enRuta ? 'en la ruta del taladro' : ''].filter(Boolean).join(' ');
      const f = { alc: enRuta ? '' : 'todas', ...(fr ? { fr } : {}), ...(cat ? { cat } : {}) };
      if (L.length === 1) { const r = L[0], al = xs.length ? xs[0].al : [];
        return R(D, { t: al.length ? `**${r.loc}** tiene **${plural(al.length, 'alerta', 'alertas')}** ${de ? de + ' ' : ''}${nb && !sev ? `(${plural(nb, 'bloquea', 'bloquean')} el arranque)` : ''}`.trim() + '.' : `**${r.loc}** no tiene alertas${de ? ' ' + de : ''}.`, valor: al.length, filas: al.length, lista: al.map(a => ({ t: a[1], d: a[0] === 'bad' ? 'bloquea' : 'atención', s: a[2] })), destino: irLoc(r), sugerencias: [`¿Quién responde por ${r.loc}?`] }); }
      if (/\bpor (frente|etapa|categoria|tipo|area)\b/.test(n) || /\bcada (frente|etapa)\b/.test(n)) {
        const porFr = /\bfrente\b/.test(n), g = (porFr ? ['Exteriores', 'Estaciones'] : CATS).map(k => { const as = xs.flatMap(x => x.al.filter(a => (porFr ? x.r.fr : a[1]) === k)), l = xs.filter(x => x.al.some(a => (porFr ? x.r.fr : a[1]) === k)).length; return { k, n: as.length, b: as.filter(a => a[0] === 'bad').length, l }; }).filter(x => x.n || porFr).sort((a, b) => b.n - a.n);
        return R(D, { t: `**${plural(total, 'alerta', 'alertas')}** en ${plural(xs.length, 'locación', 'locaciones')}; ${plural(nb, 'bloquea', 'bloquean')} el arranque. ${porFr ? 'Por frente' : 'Por etapa'}:`, valor: total, filas: g.length, tope: 9, lista: g.map(x => ({ t: x.k, d: num(x.n), s: `${plural(x.b, 'bloquea', 'bloquean')} · en ${plural(x.l, 'locación', 'locaciones')}` })), destino: { ...ir({ tab: 'al' }, { f: { alc: 'todas' } }), foco: false } });
      }
      const top = xs.length && /\b(cual|que|locacion|cluster)\b/.test(n) && /\b(mas|mayor) (cantidad de |numero de )?alertas\b/.test(n) ? [...xs].sort((a, b) => b.al.length - a.al.length) : null;
      if (top) { const g = top.filter(x => x.al.length === top[0].al.length); return R(D, { t: `**${lst(g.slice(0, 4).map(x => x.r.loc))}** ${g.length === 1 ? 'es la que más tiene' : 'son las que más tienen'}: **${plural(top[0].al.length, 'alerta', 'alertas')}**${de ? ' ' + de : ''}${g.length > 1 ? ' cada una' : ''}.`, valor: g[0].r.loc, filas: top.length, lista: top.map(x => ({ t: x.r.loc, d: num(x.al.length), s: x.al.map(a => a[2]).join(' · ') })), destino: ir({}, { f, col: 'al', dir: -1 }) }); }
      return R(D, { t: total ? `**${plural(total, 'alerta', 'alertas')}** ${de ? de + ' ' : ''}en **${plural(xs.length, 'locación', 'locaciones')}**${sev ? '' : `; ${plural(nb, 'bloquea', 'bloquean')} el arranque`}.` : `No hay alertas ${de || 'en las locaciones'}.`, valor: total, filas: xs.length,
        lista: xs.map(x => ({ t: x.r.loc, d: num(x.al.length), s: x.al.map(a => a[2]).join(' · ') })), destino: { ...ir({ tab: 'al' }, { f }), foco: false }, sugerencias: ['Alertas por etapa', 'Alertas por frente', 'Alertas que bloquean el arranque'] });
    } },
  { id: 'proximas',
    puntaje: q => { const n = nor(q); return /\b(locaciones?|clusters?|clusteres)\b/.test(n) && /\b(90 dias|toca|revisar|reunion|proximas? a arrancar|mas (cerca|proximas?))\b/.test(n) ? .82 : /\b(lista|listas|listos|preparadas?)\b.*\b(arrancar|arranque)\b|\b(mejor|peor) preparad/.test(n) ? .85 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), prep = /\b(listas?|listos|preparad)/.test(n);
      if (prep) {
        const xs = D.locs.filter(r => r.ready != null && (r.ruta || r.base)), peor = /\b(peor|menos)\b/.test(n), o = [...xs].sort((a, b) => peor ? a.ready - b.ready : b.ready - a.ready), al100 = xs.filter(r => r.ready >= 100);
        return R(D, { t: peor ? `Las menos preparadas para arrancar: **${o[0].loc}**, con ${num(o[0].ready)} %.` : al100.length ? `**${plural(al100.length, 'locación', 'locaciones')}** con todas sus etapas listas.` : `Ninguna de las ${num(xs.length)} locaciones de la ruta tiene todas las etapas listas. La más preparada es **${o[0].loc}**, con ${num(o[0].ready)} %.`, valor: peor ? o[0].loc : al100.length, filas: o.length,
          lista: (peor || !al100.length ? o : al100).map(r => ({ t: r.loc, d: `${num(r.ready)} %`, s: `${plural(r.al.length, 'alerta', 'alertas')}${taladroDe(r) ? ` · ${aDias(r, D)}` : ''}` })), destino: ir({}, { col: 'ready', dir: peor ? 1 : -1 }) });
      }
      const per = periodo(q, D.hoy), tope = (per && per.dias) || 90, xs = D.rutaT.filter(r => r.S.prog.dias <= tope && !(r.S.prog.fin && r.S.prog.fin < D.hoy));
      return R(D, { t: `El taladro está o llega en ${num(tope)} días o menos a **${plural(xs.length, 'clúster', 'clústeres')}**.`, valor: xs.length, filas: xs.length, tope: 10, lista: xs.map(r => ({ t: r.loc, d: r.tx.prog.c.toLowerCase(), s: `${prepT(r)} · ${plural(r.nb, 'alerta bloquea', 'alertas bloquean')} · ${num(r.nw)} de atención` })), destino: ir({ tab: 'gd' }) });
    } },
  { id: 'aliado',
    puntaje: q => { const n = nor(q); return /\b(construccion|entrega\w*)\b/.test(n) && /\b(aliados?|contratistas?)\b/.test(n) ? .92 : 0; },
    responde: (q, t) => {
      const D = t.D, A = D.tot.prog.aliados || [], p = x => Math.round(x * 100);
      return R(D, { t: `**${plural(A.length, 'aliado entrega', 'aliados entregan')}** locaciones con equipos. El más avanzado es **${[...A].sort((a, b) => b.ejec - a.ejec)[0].al}**.`, valor: A.length, filas: A.length, lista: A.map(a => ({ t: a.al, d: `${p(a.ejec)} %`, s: `programado ${p(a.prog)} % · ${a.alcance || ''} · fin ${fechaCorta(a.fin)}${a.pron && a.pron !== a.fin ? ` · pronóstico ${fechaCorta(a.pron)}` : ''}` })), destino: ir({ tab: 'pg' }) });
    } },
  { id: 'construccion',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); return L.length === 1 && PIDE.quien.test(n) && /\b(construccion|obra|obras civiles)\b/.test(n) && !PIDE.falta.test(n) ? .97 : L.length === 1 && /\b(entrega\w*|quien (construye|la construye)|construye)\b/.test(n) && !/\b(taladro|dossier|hc ?1|equipo)/.test(n) ? .83 : !L.length && /\b(entrega\w*|sin entregar)\b/.test(n) && /\b(construccion|locaciones?)\b/.test(n) ? /\bconstruccion\b/.test(n) && /\blocacion/.test(n) ? 1.3 : .8 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), r = locsEn(q, mapa(D))[0];
      if (r) { const c = r.S.cons; if (c.st === 'na') return R(D, { t: `**${r.loc}** no tiene cronograma de construcción en la ruta.`, sinDatos: true, destino: irLoc(r) });
        return R(D, { t: c.done ? `Construcción entregó **${r.loc}** el **${fechaCorta(c.pron)}** (${lst(c.al || [])}).` : `Construcción entrega **${r.loc}** el **${fechaCorta(c.pron)}** (${lst(c.al || [])}); va en ${num(c.ejec)} %.`, valor: c.pron, mas: [c.st === 'bad' ? '**El taladro llega antes de esa entrega.**' : ''], destino: irEtapa(r, 'cons') }); }
      const C = D.locs.filter(x => x.S.cons.st !== 'na'), per = periodo(q, hoyDe(t, D)), antes = /\b(taladro|antes)\b/.test(n), sin = /\b(sin|no|faltan?|pendientes?|por entregar)\b/.test(n);
      const xs = (antes ? C.filter(x => x.S.cons.st === 'bad') : per ? C.filter(x => x.S.cons.pron >= per.a && x.S.cons.pron <= per.b) : sin ? C.filter(x => !x.S.cons.done) : C.filter(x => x.S.cons.done)).sort((a, b) => String(a.S.cons.pron).localeCompare(b.S.cons.pron));
      return R(D, { t: antes ? `**${plural(xs.length, 'locación', 'locaciones')}** con el taladro antes de la entrega de construcción.` : per ? `**${plural(xs.length, 'locación', 'locaciones')}** con entrega de construcción ${per.t}.` : `**${num(xs.length)} de ${num(C.length)}** locaciones ${sin ? 'siguen sin entregar' : 'ya las entregó construcción'}.`, valor: xs.length, filas: xs.length,
        lista: xs.map(x => ({ t: x.loc, d: fechaCorta(x.S.cons.pron), s: `${(x.S.cons.al || []).join(', ')} · ${num(x.S.cons.ejec)} %${taladroDe(x) ? ` · taladro ${fechaCorta(x.S.prog.ini)}` : ''}` })), destino: antes ? ir({}, { f: { etapa: 'cons', alc: 'todas' } }) : { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'ent', dir: 1 }, foco: true } });
    } },
  deTaladro('vendors', n => /\b(hitachi|schneider|slacol|vendors?)\b/.test(n) && /\b(cuando|fecha|dia)\b/.test(n) && /\b(entra\w*|llega\w*)\b/.test(n) && !/\b(equipos?|odb|trafos?|transformador\w*|skids?|compras?|materiales|garantias?)\b/.test(n)),
  { id: 'totales',
    puntaje: (q, t) => { const n = nor(q), k = etapaEn(n); return /\b(ruta al arranque|la ruta|del arranque)\b/.test(n) && !/\b(taladro|construccion|critica)\b/.test(n) && !locsEn(q, mapa(t.D)).length && !PIDE.explica.test(n) && (/\bequipos? en campo\b/.test(n) || k && ['inv', 'pre', 'dos', 'ac1', 'hc1'].includes(k)) && !/\b(alertas?|locacion\w*|clusters?|clusteres|bloque\w*|frena\w*|sin entregar)\b/.test(n) ? 1.2 : 0; },
    responde: (q, t) => {
      const D = t.D, T = D.tot, n = nor(q), k = /\bequipos? en campo\b/.test(n) ? 'inv' : etapaEn(n), pc = (a, b) => `${num(b ? 100 * a / b : 0)} %`;
      const [v, tx] = { inv: () => [T.inv.trk + T.inv.bod, `**${num(T.inv.trk + T.inv.bod)}** equipos en campo: ${num(T.inv.trk)} recibidos en sitio según el tracking y ${num(T.inv.bod)} en bodega según el inventario.`], pre: () => [/\bvencid/.test(n) ? T.pre.venc : /\bpendient/.test(n) ? T.pre.pend : T.pre.n - T.pre.hc1, `**${num(T.pre.n - T.pre.hc1)}** equipos en preservación, con **${plural(T.pre.venc, 'rutina vencida', 'rutinas vencidas')}** y ${num(T.pre.pend)} pendientes. Otros ${num(T.pre.hc1)} ya se entregaron a operaciones.`],
        dos: () => [T.dos.ok, `**${num(T.dos.ok)} de ${num(T.dos.n)}** dossieres entregados o avalados (${pc(T.dos.ok, T.dos.n)}); ${num(T.dos.dev)} devueltos y ${num(T.dos.crit)} QA críticos.`], ac1: () => [T.ac1.ok, `**${num(T.ac1.ok)} de ${num(T.ac1.n)}** AC1 cerrados (${pc(T.ac1.ok, T.ac1.n)}).`], hc1: () => [T.hc1.ok, `**${num(T.hc1.ok)} de ${num(T.hc1.n)}** HC1 entregados (${pc(T.hc1.ok, T.hc1.n)}).`] }[k]();
      return R(D, { t: tx, valor: v, mas: ['Total de todas las locaciones de la ruta.'], destino: ir({}, { f: { etapa: k } }) });
    } },
  { id: 'explica',
    puntaje: q => { const n = nor(q); return /\bida\b/.test(n) && /\b(integra\w*|ruta|arranque)\b/.test(n) && !/\bquien/.test(n) ? 1.8 : /\b(que|cuales|cuantas)( son)?( las)?( \d+)? etapas\b/.test(n) && /\b(ruta|arranque|tiene|son)\b/.test(n) && !MAL.test(n) ? 1.1 : PIDE.explica.test(n) && REGLAS.slice(0, -1).some(([re]) => re.test(n)) ? (/\b(preparacion|ventana|fecha clave|semaforo|etapas?|bloquea|rutina semanal|ruta al arranque|alertas?|integrar)\b/.test(n) ? .88 : .42) : /\b(rutina semanal|falta (por )?integrar|cuando (una etapa )?bloquea|cuales son las (11 )?etapas)\b/.test(n) ? .87 : 0; },
    responde: (q, t) => { const n = nor(q), x = REGLAS.find(([re]) => re.test(n)) || REGLAS.at(-1); return R(t.D, { t: x[1], destino: ir({ tab: 'gd' }) }); } },
  { id: 'fuentes',
    puntaje: q => { const n = nor(q); return /\b(fuentes?|corte|actualizad[oa]s?|de cuando)\b/.test(n) && /\b(ruta|arranque)\b/.test(n) ? .88 : 0; },
    responde: (q, t) => { const D = t.D; return R(D, { t: `La ruta al arranque está actualizada al **${fechaCorta(D.hoy)}**. Corte de cada fuente:`, valor: D.hoy, filas: FUENTES.length, tope: 9, lista: FUENTES.map(([k, n]) => ({ t: n, d: fechaFuente(D.meta.fuentes[k]) })), destino: ir({ tab: 'gd' }) }); } },
  { id: 'locacion',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); return L.length !== 1 ? 0 : /\bavance\b/.test(n) && L[0].fr === 'Estaciones' ? 1.6 : /^ (y )?como (va|esta|vamos|anda) (en |con )?(el |la |los )?/.test(n) && n.trim().split(' ').length <= 6 && !/\b(taladro|panorama|pozos?|dossier\w*|garantias?|preservacion|compras?|inventario)\b/.test(n) ? 1.5 : /\b(estado|status|como (va|esta|vamos|anda)|situacion|resumen|ficha|preparacion|preparad[oa]|avance|informacion|que pasa|arranque|arranca\w*|etapas?|todo (de|lo de|sobre))\b/.test(n) ? .82 : n.trim().split(' ').length <= 3 || /\bque (hay|tiene|sabe)\b/.test(n) ? .85 : .35; },
    responde: async (q, t) => {
      const D = t.D, r = locsEn(q, mapa(D))[0], c = r.S.cons;
      if (/\bavance\b/.test(nor(q)) && r.fr === 'Estaciones') { const a = t.area && await t.area('estaciones'), e = a && a.m.especiales.find(x => x.id === 'lugar'), t2 = a && { ...t, D: a.D }; if (e && e.puntaje(q, t2) > .5) return e.responde(q, t2); }
      return R(D, { t: `**${r.loc}** (${r.fr}): **${prepT(r)}**${r.al.length ? ` y ${plural(r.al.length, 'alerta', 'alertas')}, ${num(r.nb)} ${r.nb === 1 ? 'bloquea' : 'bloquean'} el arranque` : ', sin alertas'}.`, valor: r.ready, ficha: true, tope: 11,
        lista: ETAPAS.filter(s => r.S[s.k].st !== 'na').map(s => ({ t: s.t, d: sem(r.S[s.k]), s: r.tx[s.k].l })), mas: [aDias(r, D) ? `${aDias(r, D)[0].toUpperCase() + aDias(r, D).slice(1)}.` : '', c.st !== 'na' ? `Construcción: ${(c.al || []).join(', ')}.` : ''], destino: irLoc(r),
        sugerencias: [`¿Qué le falta a ${r.loc} para arrancar?`, ...(r.S.cons.st !== 'na' || taladroDe(r) ? [`¿Cuántos días de ventana tiene ${r.loc}?`] : [])] });
    } },
];

// Las piezas de arriba de la matriz y los contadores de las pestañas.
function cifras(D) {
  const T = D.tot, p = (a, b) => b ? Math.round(100 * a / b) : 0, de = (a, b) => `${num(a)} de ${num(b)}`, et = k => ir({}, { f: { etapa: k } }), al = f => D.locs.reduce((s, r) => s + r.al.filter(f).length, 0);
  const c = (id, nombres, valor, texto, destino, como) => ({ id, nombres, valor, texto, destino, ...(como ? { como } : {}) });
  const q = T.qa.asp + T.qa.ncr + T.qa.sol, prom = D.rutaT.length ? Math.round(D.rutaT.reduce((s, r) => s + (r.ready || 0), 0) / D.rutaT.length) : 0;
  return [
    c('trk', ['equipos recibidos en la ruta', 'compra y llegada', 'etapa de compra'], T.trk.rec, `${de(T.trk.rec, T.trk.n)} equipos recibidos. Por llegar ${num(T.trk.pend)}: ${num(T.trk.sc)} sin compra y ${num(T.trk.late)} tarde o vencidos.`, et('trk')),
    c('trk-late', ['equipos tarde para el taladro', 'equipos que llegan tarde o vencidos en la ruta'], T.trk.late, `${plural(T.trk.late, 'equipo llega', 'equipos llegan')} tarde o con la fecha vencida.`, et('trk')),
    c('trk-sc', ['equipos sin compra en la ruta', 'equipos de la ruta sin orden de compra'], T.trk.sc, `${plural(T.trk.sc, 'equipo', 'equipos')} de la ruta sin compra.`, et('trk')),
    c('inv', ['equipos en campo', 'equipos en sitio y bodega'], T.inv.trk + T.inv.bod, `${num(T.inv.trk + T.inv.bod)} equipos en campo: ${num(T.inv.trk)} recibidos en sitio según tracking y ${num(T.inv.bod)} en bodega según inventario.`, ir({})),
    c('pre', ['equipos en preservacion en la ruta', 'etapa de preservacion'], T.pre.n - T.pre.hc1, `${num(T.pre.n - T.pre.hc1)} equipos en preservación, con ${plural(T.pre.venc, 'rutina vencida', 'rutinas vencidas')} y ${num(T.pre.pend)} pendientes. Otros ${num(T.pre.hc1)} ya se entregaron a operaciones.`, et('pre')),
    c('cons', ['locaciones entregadas por construccion', 'entrega de construccion'], T.cons.ok, `${de(T.cons.ok, T.cons.n)} locaciones entregadas por construcción; ${num(T.cons.tarde)} con el taladro antes de la entrega.`, et('cons')),
    c('cons-tarde', ['locaciones con el taladro antes de la entrega', 'taladro antes de la entrega'], T.cons.tarde, `${plural(T.cons.tarde, 'locación', 'locaciones')} con el taladro antes de la entrega de construcción.`, et('cons')),
    c('prog', ['clusteres en la ruta del taladro', 'locaciones en la ruta del taladro'], T.prog.cl, `${num(T.prog.cl)} clústeres en la ruta del taladro, ${num(T.prog.activos)} con taladro al corte.`, ir({ tab: 'al' })),
    c('ac1', ['porcentaje de ac1 cerrados en la ruta', 'avance ac1 total'], p(T.ac1.ok, T.ac1.n), `${p(T.ac1.ok, T.ac1.n)} % de los AC1: ${de(T.ac1.ok, T.ac1.n)} cerrados entre Exteriores y Facilidades.`, et('ac1'), 'AC1 cerrados sobre el total de Exteriores y Facilidades.'),
    c('hc1', ['porcentaje de hc1 entregados en la ruta', 'avance hc1 total'], p(T.hc1.ok, T.hc1.n), `${p(T.hc1.ok, T.hc1.n)} % de los HC1: ${de(T.hc1.ok, T.hc1.n)} entregados entre Exteriores y Facilidades.`, et('hc1'), 'HC1 entregados sobre el total de Exteriores y Facilidades.'),
    c('dos', ['porcentaje de dossieres entregados en la ruta', 'elaboracion de dossier'], p(T.dos.ok, T.dos.n), `${p(T.dos.ok, T.dos.n)} % de los dossieres: ${de(T.dos.ok, T.dos.n)} entregados o avalados, ${num(T.dos.dev)} devueltos y ${num(T.dos.crit)} QA críticos.`, et('dos'), 'Dossieres entregados o avalados sobre el total.'),
    c('gar', ['garantias abiertas en la ruta', 'etapa de garantias'], T.gar.ab, `${num(T.gar.ab)} garantías abiertas de ${num(T.gar.n)}.`, et('gar')),
    c('qa', ['hallazgos de qa abiertos en la ruta', 'ncr y paquete qa', 'etapa de qa'], q, `${num(q)} abiertos en QA: ${num(T.qa.ncr)} NCR, ${num(T.qa.asp)} aspectos y ${num(T.qa.sol)} solicitudes técnicas.`, et('qa')),
    c('ida', ['ida en la ruta', 'rbi rcm en la ruta'], null, 'El IDA (RBI / RCM) está por integrar en la ruta: falta el listado por locación o TAG.', ir({ tab: 'gd' })),
    c('locs', ['locaciones en la ruta al arranque', 'total de locaciones'], D.locs.length, `${num(D.locs.length)} locaciones: ${num(D.locs.filter(r => r.fr === 'Exteriores').length)} de Exteriores y ${num(D.locs.filter(r => r.fr === 'Estaciones').length)} de Estaciones. La pantalla abre con ${num(D.base.length)}: la ruta del taladro, las estaciones y las que siguen en construcción.`, ir({}, { f: { alc: 'todas' } })),
    c('alertas', ['alertas cruzadas', 'total de alertas'], al(() => true), `${num(al(() => true))} alertas en ${num(D.locs.filter(r => r.al.length).length)} locaciones: ${num(al(a => a[0] === 'bad'))} bloquean el arranque y ${num(al(a => a[0] !== 'bad'))} son de atención.`, { ...ir({ tab: 'al' }, { f: { alc: 'todas' } }), foco: false }),
    c('prep', ['preparacion promedio de la ruta del taladro', 'preparacion de la ruta del taladro'], prom, `La ruta del taladro promedia ${num(prom)} % de preparación en sus ${num(D.rutaT.length)} clústeres.`, ir({ tab: 'al' }), 'Promedio simple de la preparación de los clústeres de la ruta del taladro.'),
  ];
}

const cat = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'cat', valor, ...x }), numero = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'num', valor, ...x }), fecha = (k, nombre, valor, x = {}) => ({ k, nombre, tipo: 'fecha', valor: f => valor(f) || '', ...x });
function tablas(D) {
  const verLoc = f0 => { const f = filtrosDe(f0), x = { alc: 'todas' }; if (f.fr) x.fr = f.fr; if (f.alertas) x.alc = 'alertas'; const e = ETAPAS.find(s => f['e_' + s.k] === EST.bad); if (e) x.etapa = e.k; return ir({}, { q: f.loc || '', f: x }); };
  const als = D.locs.flatMap(r => r.al.map(a => ({ r, sev: a[0] === 'bad' ? 'Bloquea' : 'Atención', cat: a[1], t: a[2] })));
  return [
    { id: 'locaciones', uno: 'locación', varios: 'locaciones', sinonimos: ['plataforma', 'plataformas', 'cluster', 'clusteres', 'locacion', 'locaciones'], filas: D.locs, titulo: r => r.loc,
      campos: [
        { k: 'loc', nombre: 'Locación', tipo: 'texto', valor: r => r.loc }, cat('fr', 'Frente', r => r.fr, { valores: { Exteriores: ['exterior', 'exteriores', 'clusteres'], Estaciones: ['estacion', 'estaciones'] } }),
        numero('ready', 'Preparación', r => r.ready, { unidad: '%', sinonimos: ['preparacion', 'alistamiento'] }), numero('al', 'Alertas', r => r.al.length, { suma: true, sinonimos: ['alertas'] }), numero('nb', 'Alertas que bloquean', r => r.nb, { suma: true, sinonimos: ['bloqueos', 'alertas criticas'] }),
        { k: 'ruta', nombre: 'En la ruta del taladro', tipo: 'si', valor: r => !!r.ruta, sinonimos: ['con taladro', 'ruta del taladro'] }, cat('tal', 'Taladro', r => (r.S.prog.taladro || []).join(', ')),
        fecha('llega', 'Llegada del taladro', r => r.S.prog.ini, { sinonimos: ['llegada del taladro', 'entrada del taladro'] }), fecha('comp1', '1.er completamiento', r => r.S.prog.comp1, { sinonimos: ['primer completamiento'] }),
        cat('aliado', 'Aliado de construcción', r => (r.S.cons.al || []).join(', '), { sinonimos: ['aliado', 'contratista'] }), numero('cons', 'Avance de construcción', r => r.S.cons.st === 'na' ? null : r.S.cons.ejec, { unidad: '%', sinonimos: ['avance de construccion'] }), fecha('ent', 'Entrega de construcción', r => r.S.cons.pron, { sinonimos: ['entrega', 'pronostico de entrega'] }),
        numero('ventana', 'Días de ventana', r => r.vt.dias, { unidad: 'días', sinonimos: ['ventana'] }), numero('pend', 'Equipos por llegar', r => r.S.trk.pend || 0, { suma: true, sinonimos: ['equipos por llegar', 'equipos pendientes'] }), numero('campo', 'Equipos en campo', r => r.S.inv.n || 0, { suma: true }),
        ...ETAPAS.filter(s => !s.off).map(s => cat('e_' + s.k, `Etapa de ${s.c}`, r => EST[r.S[s.k].st] || EST.na, { valores: { [EST.bad]: ['bloqueada', 'en rojo', 'bloquea'], [EST.warn]: ['en curso'], [EST.ok]: ['lista'] } })),
      ], columnas: ['loc', 'ready', 'al', 'llega'], orden: { k: 'ready', dir: -1 }, ficha: irLoc, verEn: verLoc },
    { id: 'alertas', uno: 'alerta', varios: 'alertas', sinonimos: ['alerta', 'alertas'], filas: als, titulo: a => `${a.r.loc} · ${a.t}`,
      campos: [{ k: 'loc', nombre: 'Locación', tipo: 'cat', valor: a => a.r.loc }, cat('sev', 'Severidad', a => a.sev, { valores: { Bloquea: ['critica', 'criticas', 'bloquean', 'roja'], 'Atención': ['atencion', 'leve'] } }), cat('cat', 'Etapa', a => a.cat, { sinonimos: ['categoria', 'etapa'] }), cat('fr', 'Frente', a => a.r.fr), { k: 't', nombre: 'Alerta', tipo: 'texto', valor: a => a.t }],
      columnas: ['loc', 'cat', 'sev', 't'], ficha: a => irEtapa(a.r, CAT_ETAPA[a.cat] || ''), verEn: f0 => { const f = filtrosDe(f0); return { ...ir({ tab: 'al' }, { q: f.loc || '', f: { alc: 'todas', ...(f.fr ? { fr: f.fr } : {}), ...(f.cat ? { cat: f.cat } : {}) } }), foco: false }; } },
    { id: 'aliados', uno: 'aliado de construcción', varios: 'aliados de construcción', sinonimos: ['aliado de construccion', 'aliados de construccion'], filas: D.tot.prog.aliados || [], titulo: a => a.al,
      campos: [cat('al', 'Aliado', a => a.al), { k: 'alcance', nombre: 'Alcance', tipo: 'texto', valor: a => a.alcance || '' }, numero('ejec', 'Ejecutado', a => Math.round(a.ejec * 100), { unidad: '%', sinonimos: ['avance'] }), numero('prog', 'Programado', a => Math.round(a.prog * 100), { unidad: '%' }), fecha('fin', 'Fin', a => a.fin), fecha('pron', 'Pronóstico', a => a.pron)],
      columnas: ['al', 'ejec', 'prog', 'pron'], ficha: () => ir({ tab: 'pg' }), verEn: () => ir({ tab: 'pg' }) },
  ];
}

const destinos = () => {
  const d = (nombres, texto, x) => ({ nombres, texto, ir: x });
  return [
    d(['ruta al arranque', 'ruta', 'matriz por locacion', 'matriz de locaciones', 'matriz'], 'Matriz por locación', ir({})),
    d(['alertas cruzadas', 'alertas', 'alertas por etapa', 'grafica de alertas'], 'Alertas cruzadas', ir({ tab: 'al' })),
    d(['alertas por locacion', 'lista de alertas'], 'Alertas por locación', { ...ir({ tab: 'al' }), tabla: { id: 'ruta-al' }, foco: true }),
    d(['preparacion de la ruta del taladro'], 'Preparación de la ruta del taladro', ir({ tab: 'al' })),
    d(['programacion de la ruta', 'programacion', 'entrega de construccion y ruta del taladro', 'avance de construccion por aliado'], 'Programación', ir({ tab: 'pg', zoom: '2' })),
    d(['programacion en detalle', 'zoom de la programacion'], 'Programación, en detalle', ir({ tab: 'pg', zoom: '4' })),
    d(['ventana de preparacion por locacion', 'ventana de preparacion', 'ventanas de preparacion'], 'Ventana de preparación por locación', { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'dias', dir: 1 }, foco: true }),
    d(['reglas y fuentes', 'reglas de la ruta', 'fuentes de la ruta', 'como usar la ruta', 'rutina semanal'], 'Reglas y fuentes', ir({ tab: 'gd' })),
    d(['todas las locaciones'], 'Todas las locaciones', ir({}, { q: '', f: { alc: 'todas' } })), d(['locaciones con alertas', 'solo con alertas'], 'Locaciones con alertas', ir({}, { q: '', f: { alc: 'alertas' } })),
    d(['locaciones de exteriores', 'frente exteriores'], 'Locaciones de Exteriores', ir({}, { q: '', f: { fr: 'Exteriores' } })), d(['locaciones de estaciones', 'frente estaciones'], 'Locaciones de Estaciones', ir({}, { q: '', f: { fr: 'Estaciones' } })),
    ...ETAPAS.filter(s => !s.off).map(s => d([`locaciones bloqueadas por ${plano(s.c)}`, `etapa ${plano(s.c)} en rojo`, `${plano(s.t)} bloqueando`], `Locaciones que bloquea ${s.t}`, ir({}, { q: '', f: { alc: 'todas', etapa: s.k } }))),
    ...CATS.map(k => d([`alertas de ${plano(k).replace(' / ', ' ')}`], `Alertas de ${k}`, { ...ir({ tab: 'al' }, { q: '', f: { alc: 'todas', cat: k } }), foco: false })),
  ];
};

function pruebas(D) {
  const L = D.locs, de = f => L.filter(f), al = f => L.reduce((s, r) => s + r.al.filter(f).length, 0), loc = k => mapa(D).get(k), mx = { sec: 'ruta', tab: 'ruta' };
  const enRuta = D.rutaT.filter(r => r.S.prog.dias > 0), prox = enRuta[0], otra = enRuta[1] || prox, tarde = de(r => r.S.cons.st === 'bad')[0], sinE = de(r => r.S.cons.st !== 'na' && !r.S.cons.done), cent = loc('CENTAUROS');
  const n0 = r => String(+(r.loc.match(/\d+/) || ['0'])[0]), pend = r => ETAPAS.filter(s => ['bad', 'warn'].includes(r.S[s.k].st)).length, bad = k => de(r => r.S[k].st === 'bad').length, vent = de(r => r.vt.dias != null && r.vt.dias < 30).length;
  return [
    { q: `¿Qué le falta a ${prox.loc} para arrancar?`, espera: { valor: pend(prox), contiene: [prox.loc], destino: mx } },
    { q: `que le falta al case ${n0(prox)} para arrancar y quien responde`, espera: { contiene: [prox.loc] } },
    { q: `que nos falta en la ${n0(otra)}`, espera: { valor: pend(otra), contiene: [otra.loc] } },
    { q: `quien responde por la construccion de ${tarde.loc}`, espera: { contiene: [tarde.S.cons.al[0]] } },
    { q: 'por que no arranca centauros', espera: { contiene: [cent.loc] } },
    { q: `¿Cómo va ${tarde.loc} en la ruta al arranque?`, espera: { valor: tarde.ready, ficha: true } },
    { q: `estado de preparacion de la locacion ${prox.loc}`, espera: { valor: prox.ready } },
    { q: `compare ${prox.loc} con ${otra.loc} en la ruta al arranque`, espera: { contiene: [prox.loc, otra.loc], filas: 2 } },
    { q: `cual va mejor preparada ${prox.loc} o ${tarde.loc}`, espera: { valor: (prox.ready ?? -1) >= (tarde.ready ?? -1) ? prox.loc : tarde.loc } },
    { q: '¿Cuántas alertas hay?', espera: { valor: al(() => true), destino: mx } },
    { q: 'alertas criticas de la ruta al arranque', espera: { valor: al(a => a[0] === 'bad') } },
    { q: 'alretas de compras', espera: { valor: al(a => a[1] === 'Compras') } },
    { q: 'Alertas por frente', espera: { valor: al(() => true), contiene: ['Exteriores', 'Estaciones'] } },
    { q: 'cual es la locacion con mas alertas', espera: { contiene: [String(Math.max(...L.map(r => r.al.length)))], destino: mx } },
    { antes: [`que le falta a la ${n0(prox)}`], q: `y a la ${n0(otra)}?`, espera: { valor: pend(otra), contiene: [otra.loc] } },
    { q: `que equipos faltan en ${tarde.loc}`, espera: { contiene: [tarde.loc, 'recibidos'] } },
    { q: 'avance de la estacion centauros', espera: { contiene: ['ejecutado'], destino: { sec: 'planeacion', tab: 'estaciones' } } },
    { q: `como va ${tarde.loc} en la ruta al arranque`, espera: { valor: tarde.ready, ficha: true } },
    { q: `quien hace la construccion de ${otra.loc}`, espera: { contiene: [...(otra.S.cons.al || []).slice(0, 1), otra.loc] } },
    { q: 'locaciones entregadas por construccion', espera: { valor: L.filter(r => r.S.cons.st !== 'na' && r.S.cons.done).length } },
    { q: `esta lista la ${n0(prox)} para el taladro`, espera: { valor: pend(prox) } },
    { antes: [`que le falta a ${prox.loc}`], q: 'y quien responde?', espera: { contiene: [prox.loc, 'responde'] } },
    { q: 'cuantos equipos en campo hay en la ruta al arranque', espera: { valor: D.tot.inv.trk + D.tot.inv.bod } },
    { q: 'dossieres entregados en la ruta al arranque', espera: { valor: D.tot.dos.ok } },
    { q: 'por que ida no esta en la ruta al arranque', espera: { contiene: ['por integrar'] } },
    { q: 'que etapas tiene la ruta al arranque', espera: { contiene: ['11 etapas'] } },
    { q: `como va ${otra.loc}`, espera: { valor: otra.ready, ficha: true } },
    { q: 'alertas por etapa', espera: { valor: al(() => true), contiene: ['Dossier'] } },
    { q: 'alertas de estaciones', espera: { valor: de(r => r.fr === 'Estaciones').reduce((s, r) => s + r.al.length, 0) } },
    { q: `que alertas tiene la ${n0(tarde)}`, espera: { valor: tarde.al.length, contiene: [tarde.loc] } },
    { q: 'alertas de garantias en exteriores', espera: { valor: de(r => r.fr === 'Exteriores').reduce((s, r) => s + r.al.filter(a => a[1] === 'Garantías').length, 0) } },
    { q: '¿Cuántos días de ventana de preparación tiene ' + prox.loc + '?', espera: { valor: prox.vt.dias ?? prox.vt.t } },
    { q: 'locaciones con ventana corta', espera: { valor: vent } },
    { q: `ya puedo llevar equipos a la ${n0(tarde)}?`, espera: { contiene: [tarde.loc, fechaCorta(tarde.S.cons.pron)] } },
    { q: 'que locaciones estan bloqueadas por dossier', espera: { valor: bad('dos'), destino: mx } },
    { q: 'en que locaciones la preservacion bloquea el arranque', espera: { valor: bad('pre') } },
    { q: 'cuantas locaciones estan bloqueadas por AC1 vencidos', espera: { valor: bad('ac1') } },
    { q: 'locaciones con garantias bloqueando el arranque', espera: { valor: bad('gar') } },
    { q: 'locaciones con el taladro antes de la entrega de construccion', espera: { valor: D.tot.cons.tarde } },
    { q: 'que locaciones no ha entregado construccion', espera: { valor: sinE.length } },
    { q: `cuando entrega construccion la locacion ${sinE[0].loc}`, espera: { valor: sinE[0].S.cons.pron, contiene: [fechaCorta(sinE[0].S.cons.pron)] } },
    { q: `que equipos faltan por llegar a ${tarde.loc} segun la ruta al arranque`, espera: { contiene: [tarde.loc] } },
    { q: 'avance de construccion por aliado', espera: { valor: D.tot.prog.aliados.length, contiene: [D.tot.prog.aliados[0].al] } },
    { q: '¿Cuáles locaciones están listas para arrancar?', espera: { valor: de(r => r.ready >= 100 && (r.ruta || r.base)).length } },
    { q: 'cual es la locacion menos preparada para arrancar', espera: { contiene: ['%'] } },
    { q: 'clusteres que el taladro toca en 90 dias', espera: { valor: D.rutaT.filter(r => r.S.prog.dias <= 90 && !(r.S.prog.fin && r.S.prog.fin < D.hoy)).length } },
    { q: '¿Cómo se calcula la preparación de una locación?', espera: { contiene: ['etapas listas'] } },
    { q: 'que es la ventana de preparacion', espera: { contiene: ['1.er completamiento'] } },
    { q: 'cuando una etapa bloquea el arranque', espera: { contiene: ['Bloquean'] } },
    { q: 'cuales son las etapas de la ruta al arranque', espera: { contiene: ['preservación'] } },
    { q: 'que falta por integrar en la ruta al arranque', espera: { contiene: ['IDA'] } },
    { q: 'de cuando son los datos de la ruta al arranque', espera: { valor: D.hoy } },
    { q: 'cuantas locaciones hay en la ruta al arranque', espera: { valor: L.length } },
    { q: 'lleveme a las alertas cruzadas', espera: { destino: mx } },
    { q: 'abra la ventana de preparación por locación', espera: { destino: mx } },
    { q: 'muestreme las reglas y fuentes de la ruta', espera: { destino: mx } },
    { q: 'que le falta al CASE-9999 para arrancar', espera: { sinDatos: true } },
  ];
}

export default area({
  clave: 'ruta', nombre: TAB, sinonimos: ['ruta al arranque', 'avance de construccion', 'entrega de construccion', 'que le falta', 'falta para arrancar', 'arranque', 'arrancar', 'preparacion', 'alertas', 'alerta', 'ventana de preparacion', 'locacion', 'locaciones', 'matriz por locacion'],
  tablas, cifras, destinos, pruebas,
  especiales: [...ESPECIALES,
    // Un código de locación que no existe: se dice, con las más parecidas, en vez de responder por otra.
    { id: 'no-existe', puntaje: (q, t) => pideLoc(q) && !locsEn(q, mapa(t.D)).length && !/\bpozos?\b/.test(nor(q)) ? .58 : 0,
      responde: (q, t) => { const D = t.D, d = (pideLoc(q).match(/\d+/) || [''])[0], ps = D.locs.filter(r => r.loc.includes(d.slice(0, 2)) && /^(CASE|CUMA)/.test(r.loc)).slice(0, 4).map(r => r.loc); return R(D, { t: `No tengo la locación «${pideLoc(q)}» en la ruta al arranque.`, sinDatos: true, mas: [ps.length ? `Las más parecidas: ${lst(ps)}.` : ''], sugerencias: ps.map(x => `¿Cómo va ${x}?`) }); } }],
  ejemplos: ['¿Qué le falta a CASE-0384 para arrancar?', 'Alertas por frente', '¿Qué locaciones no ha entregado construcción?', 'Compare CASE-0566 con CASE-0384', '¿Cuántos días de ventana tiene CASE-0391?', '¿Cómo se calcula la preparación?'],
});
