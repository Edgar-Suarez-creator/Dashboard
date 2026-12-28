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
const CORTAS = new Set('perforando completando movilizando partir perforo perforaron completo completaron movilizo movilizaron llegaron considera criterio vigente vigentes muestrame primo entero cuento cuenta cuanto cuantos cuanta cuantas cuando donde desde hasta entre sobre todos todas tiene tienen estan estado estados falta faltan mayor menor lista listo listos listas lugar punto puntos dias meses quien quienes cuales mejor nuevo nueva ahora mucho muestre muestreme lleveme dame deme cerca estar esta este estos estas hacer puede pueden menos terminado terminada terminados terminadas integrada integrado llego entro salio estaba estuvo entra llega sale salen programa programas adelanta material semanal minimo maximo ultimo ultima ultimos ultimas antes despues primero primera pasado pasada tengo quedan queda hechos hecho fecha fechas llevar llevo lleva llevan puedo podemos podria puedan mandar enviar corta cortas corto poca pocas orden linea nivel plazo tarde tardes nada'.split(' '));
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
// El subjuntivo se lee como el presente: «antes de que entregue construcción» es «entrega».
const LEMA = new Map(Object.entries({ entregue: 'entrega', entreguen: 'entregan', entrego: 'entregaron', llegue: 'llega', lleguen: 'llegan', termine: 'termina', terminen: 'terminan', empiece: 'empieza', empiecen: 'empiezan', salga: 'sale', salgan: 'salen', venza: 'vence', venzan: 'vencen', inicie: 'inicia', inicien: 'inician', acabe: 'acaba', acaben: 'acaban',
  perfore: 'perfora', perforen: 'perforan', complete: 'completa', completen: 'completan', falte: 'falta', falten: 'faltan', responda: 'responde', respondan: 'responden', siga: 'sigue', sigan: 'siguen', bloquee: 'bloquea', bloqueen: 'bloquean' }));
export const nor = s => ` ${plano(s).replace(/(\d)[.,](\d)/g, '$1.$2').replace(/[^a-z0-9%.]+|\.(?!\d)/g, ' ').trim().split(/\s+/).map(p => LEMA.get(p) || corrige(p)).join(' ')} `;
export const conocida = p => VOC.has(p) || CORTAS.has(p);
// «más de 20 puntos», «por debajo del 90 %», «menos de 15 días» → { op: '>' | '<', v, dice }
export function umbral(q) {
  const m = nor(q).match(/\b(?:(mas|mayor(?:es)?|superior(?:es)?|por encima|arriba|supera\w*|pasa\w*)|(menos|menor(?:es)?|inferior(?:es)?|por debajo|debajo|no llega\w*))(?: (?:de|del|que|a|al|los|las|el))* (\d+(?:\.\d+)?|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|sesenta|noventa)\b/);
  return m ? { op: m[1] ? '>' : '<', v: cifraDe(m[3]), dice: `${m[1] ? 'más' : 'menos'} de ${num(cifraDe(m[3]))}` } : null;
}
export const cumpleU = (u, x) => !u || (x != null && (u.op === '>' ? x > u.v : x < u.v));

// Qué se está pidiendo, con independencia del tablero.
export const PIDE = {
  falta: /\b(falta|faltan|faltaria|pendientes?|para arrancar|listas? para|impide|frena|bloquea|traba|detiene)\b/,
  quien: /\b(quien|quienes|responsables?|encargad[oa]s?|a cargo|duenos?)\b/,
  compara: /\b(compar\w+|versus|vs|contra|diferencias? entre|frente a)\b|\bcual (va|esta|es|tiene|llega|entra|termina)\b.*\b(o|u)\b/,
  cuando: /\b(cuando|que dia|que fecha|en que mes|fecha de|cuanto falta|cuantos dias)\b/,
  porque: /\bpor ?que\b|\bmotivos?\b|\brazon(es)?\b|\bcausa\b/,
  explica: /\b(que (significa|es|son|quiere decir)|como se (calcula|calculan|saca|mide|lee|define)|cuando se (considera|dice|cuenta|toma|marca|da por)|a partir de (cuando|cuanto|que|cuantos)|a que se (le )?llama|que se entiende|con que criterio|como (se sabe|saben|se decide)|cuando (un|una) \w+( de \w+)? (esta|va|tiene|queda|cuenta)|de donde sale|reglas?|criterios?|formula|definicion|explique|expliqueme)\b/,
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
  const p = enPeriodo(q, hoy), n = nor(q), m = p && !(/\b(desde|entre)\b/.test(n) && /\bhasta\b/.test(n)) && n.match(new RegExp(`\\b(antes|despues|a partir|luego|desde|hasta) (?:(?:de|del|el|la|los|las|que|termine|acabe|empiece) )*(?:\\d{1,2} (?:de )?)?(?:${RM}|20\\d\\d|proxim[oa] (?:mes|semana)|este (?:mes|ano)|esta semana|hoy|manana)\\b`)); if (!m) return p;
  // «antes de marzo», «después del 15 de abril», «hasta enero»: el período queda abierto por un lado.
  const dia = p.a === p.b, cual = dia ? `el ${fechaCorta(p.a)}` : p.t.replace(/^en (?:el )?/, ''), del = dia ? `del ${fechaCorta(p.a)}` : `de ${cual}`, por = /\b(vencen?|entran?|entradas?|salen?|salidas?|llegan?|llegadas?|terminan?|empiezan?|inician?|perforan?|completan?|quedan?|faltan?|hitos?)\b/.test(n) && hoy < p.b;
  return m[1] === 'antes' ? { a: por && hoy < p.a ? hoy : '2000-01-01', b: masDias(p.a, -1), t: `antes ${del}` } : m[1] === 'hasta' ? { a: por ? hoy : '2000-01-01', b: p.b, t: `hasta ${cual}` } : m[1] === 'desde' || m[1] === 'a partir' ? { a: p.a, b: '2099-12-31', t: `desde ${dia ? cual : `el ${fechaCorta(p.a)}`}` } : { a: masDias(p.b, 1), b: '2099-12-31', t: `después ${del}` };
}
function enPeriodo(q, hoy) {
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
const otraLoc = (q, t, m) => { const n = nor(q), v = t.conv, x = n.match(/^ (?:(?:y|e|ahora|no|perdon|disculpe|digo|mejor|era|es|quise decir|queria decir|me equivoque|corrijo|corrija) )+(?:(?:que tal|para|en|a|de|con|la|el|del|al|case|cluster|locacion|cumanday|cuma) )*0*(\d{1,4}) $/); return x && v && v.q && v.clave === m.clave && LOCQ.test(v.q) ? v.q.replace(LOCQ, /\bcuma/.test(n) ? `CUMA-${x[1]}` : `la ${x[1].padStart(4, '0')}`) : ''; };
// Órdenes sobre la vista del tablero abierto o nombrado: «zoom por semana», «despliegue todo».
export const PASO = n => (n.match(/\b(?:zoom|escala|vista|vea|ver|pongal[oa]?|cambie\w*|muestrel[oa]s?)\b.*\b(mes|quincena|semana)\b|^ por (mes|quincena|semana) $/) || []).slice(1).find(Boolean) || '';
// ¿Está en pantalla este tablero? Las órdenes sobre la vista («zoom por semana») valen para el que esté abierto.
export const enPantalla = (t, k) => t.abierto === k || !!t.c && (t.c.S ? t.c.S.tab === k : t.c.clave === k);
const locQ = n => LOCQ.test(n);
// La locación de la última respuesta, para «¿y qué le falta?» cuando la pregunta anterior no la nombró («el próximo clúster»).
const ULTIMA = { q: '', loc: '' };
const seguida = (q, t, m) => { const n = nor(q), v = t.conv, dicho = v && v.q && String(v.q), pe = dicho ? ` ${n.replace(LOCQ, ' ').replace(/\b(?:petroworks|iesco|t ?645|147|157|645|case|cuma)\b/g, ' ').replace(/\s+/g, ' ').replace(/ (?:(?:de|del|en|a|al|la|el|para) )*$/, ' ').trim()} ` : n;
  // «¿y en qué estado están?» tras una lista: la misma lista, que ya lo trae. «¿qué le falta?» tras una locación: la ruta al arranque lo sabe.
  if (dicho && v.clave === m.clave && / (?:y |e )?(?:en que (?:estado|va|van)|como (?:estan?|van?))(?: estan?| van?)? $|^ estado que $/.test(pe) && pe.trim().split(' ').length <= 5 && (pe === n || locQ(nor(dicho)) && !/^ (?:y |e )?como/.test(pe))) return /^ ?(?:y |e )/.test(nor(dicho)) ? '' : dicho;
  if (dicho && v.clave === m.clave && /^ (?:y |e )?(?:(?:cual|de cuando) (?:es|son) )?(?:su |el |sus |los )?(?:corte|fecha de corte|datos)(?: tiene)? $/.test(n)) return `corte de ${m.nombre}`;
  const l = dicho && m.clave === 'ruta' && !LOCQ.test(n.replace(/\b(?:t ?645|147|157|645)\b/g, ' ')) && ['ruta', 'taladro', 'panorama'].includes(v.clave) && / (?:y |e )?(?:que|cuanto) (?:le |les )?(?:falta|faltan|queda pendiente)(?: para (?:arrancar|el arranque|estar list[oa]))? $/.test(pe) && (nor(dicho).match(LOCQ) || (ULTIMA.loc && nor(ULTIMA.q) === nor(dicho) ? [ULTIMA.loc] : null)); if (l) return `que le falta a ${/^\d/.test(l[0]) ? 'la ' : ''}${l[0]}`;
  const x = v && v.q && v.clave === m.clave && /^ (?:y |e )?(?:quien (?:responde|es el responsable|es el encargado|esta a cargo)|quienes (?:responden|son los responsables)|el responsable) $/.test(n) && v.q.match(LOCQ); return x ? `quien responde por ${/^\d/.test(x[0]) ? 'la ' : ''}${x[0]}` : otraLoc(q, t, m); };
// Preguntas de Taladros que suenan a otro tablero: se responden con su misma regla.
export const deTaladro = (id, re) => ({ id: `taladro-${id}`, puntaje: q => re(nor(q)) ? 1.7 : 0, responde: async (q, t) => { const a = t.area && await t.area('taladro'), e = a && a.m.especiales.find(x => x.id === id), t2 = a && { ...t, D: a.D }; return e && e.puntaje(q, t2) > .5 ? e.responde(q, t2) : null; } });
// --- «Quiero ver…», «muéstreme…», «abra…»: además de responder, se va a la pantalla -------
const VER = /^ (?:(?:por favor|quiero|necesito|puede|podria|dejeme|deje|me|yo|quisiera|ahora) )*(?:ver|vea|veamos|muestr\w+|mostr\w+|ensen\w+|abra\w*|abrir|abre\w*|presente\w*|visuali[cz]\w+|ponga\w*|lleveme|ir|vaya)\b/;
// «¿Con qué fecha de estaciones está armada la ruta?»: el corte de una fuente.
export const DATO_DE = /\b(?:con|de|a) (?:que|cual) (?:fecha|corte|datos|dia|version|informacion|archivo)\b.*\b(?:armad|hech|construid|alimentad|basad|calculad|generad|trabaja|usa|toma|trae|esta|va|sale)\w*|\bque (?:fecha|corte|version) (?:de|del) \w+( \w+)? (?:usa|tiene|toma|trae)\b/;
const VACIAS = new Set('numero cantidad a al de del el la los las un una lo en por para con y e o que se es son hay tiene tienen me mi quiero necesito favor puede podria ver vea veamos ahora hoy actual actualmente cual cuales cuanto cuantos cuanta cuantas total como donde cuando quien estan esta este ya su sus todo todos toda todas lleveme ir vaya'.split(' '));
const miga = p => p.length > 4 ? p.replace(/(?:es|s)$/, '') : p;
const claves = s => [...new Set(nor(s).trim().split(' ').filter(p => p && !VACIAS.has(p) && !/^(?:muestr|mostr|ensen|abra|abri|abre|presente|visuali|ponga)/.test(p)).map(miga))];
const LUG = new WeakMap(), CIF = new WeakMap();
const guarda = (M, D, f) => M.get(D) || (M.set(D, f()), M.get(D));
const suyas = m => new Set([...claves(m.nombre), miga(m.clave), 'tablero', 'pestana', 'pantalla', 'grafica', 'grafico', 'vista', 'planeacion', ...(m.clave === 'taladro' ? ['ryc', 'taladro'] : [])]);
// La pestaña, tabla o gráfica del tablero que la frase nombra completa.
function pantallaDe(q, D, m) {
  if (!VER.test(nor(q))) return null;
  const mias = suyas(m), k0 = claves(q), k = k0.filter(x => !mias.has(x)); if (!k.length) return null;
  const x = guarda(LUG, D, () => m.destinos(D).flatMap(x => x.nombres.map(n => ({ x, ks: claves(n).filter(y => !mias.has(y)) }))).sort((a, b) => !!b.x.primero - !!a.x.primero)).find(y => y.ks.length === k.length && y.ks.every(z => k.includes(z)));
  return x ? { x: x.x, nombra: k0.length > k.length } : null;
}
// --- Preguntas dobles: «cuántos pozos hay y cuántos eventos», «equipos por comprar y en bodega» ---
const Y_PREG = / (?:y|e|ademas|tambien)(?: tambien| ademas)? (?=(?:(?:a|de|en|con|por|para|desde|hasta) )?(?:cuant[oa]s?|cual|cuales|quien|quienes|donde|cuando|como|que|adonde)\b)/;
const EDO = '(?:vencid[oa]s?|pendientes?(?: de comprar| por comprar)?|complet[oa]s?|completad[oa]s?|terminad[oa]s?|atrasad[oa]s?|con atraso|en curso|en progreso|en ejecucion|proyectad[oa]s?|ejecutad[oa]s?|en bodega|por comprar|entregad[oa]s?|con odb|perforad[oa]s?|por perforar|en riesgo|list[oa]s?|con pendientes|critic[oa]s?|de atencion|por llegar|recibid[oa]s?|proxim[oa]s?)';
const Y_EDO = new RegExp(`\\b(${EDO}) y (?:(?:cuant[oa]s|los|las|estan|van|que) )*(${EDO})\\b`);
const COSA = /\b(actividad(?:es)?|pozos?|clusters?|clusteres|eventos?|locacion(?:es)?|equipos?|asistencias?|alertas?|aliados?|hitos?|taladros?|dossieres|garantias?|certificados?)\b/;
const SUELTA = /^ ?(?:en que (?:estado|fecha|va\w*)(?: estan?)?|cual(?:es)?(?: es| son)?|quien(?:es)?(?: es| son)?|para cuando(?: es| son)?|como (?:esta|estan|va|van)|que (?:es|son)) ?$/;
const PERS = new RegExp(`\\b(?:en |de )?${RM}(?: (?:de )?20\\d\\d)?\\b|\\b(?:este|esta|proximo|proxima) (?:mes|semana|ano)\\b|\\b(?:en )?(?:los )?proximos \\d+ (?:dias|semanas|meses)\\b`);
function partesDe(q) {
  const n = nor(q), e = n.match(Y_EDO);
  if (e && !Y_PREG.test(n.replace(e[0], e[1]))) return { edo: true, ps: [e[1], e[2]].map(x => n.replace(e[0], x).trim()) };
  let ps = String(q).split(/[?;]\s*(?:y\s+)?¿?/).flatMap(x => nor(x).split(Y_PREG)).map(x => x.trim()).filter(Boolean);
  if (ps.length < 2 || ps.length > 3 || ps.some(p => SUELTA.test(p) || !claves(p).length)) return null;
  // Lo que una parte calla se toma de la otra: la cosa que se cuenta, la locación, el taladro y el período.
  const de = re => { for (const p of ps) { const m = p.match(re); if (m) return m[0]; } return ''; }, cosa = de(COSA), una = cosa.replace(/^clusteres$/, 'cluster').replace(/(?:(d|n)es|s)$/, '$1'), loc = (ps.map(p => p.replace(PERS, ' ').replace(/\b20[23]\d\b|\b\d+ (?:dias?|semanas?|mes|meses|puntos?|kva|hp|%)/g, ' ').match(LOCQ)).find(Boolean) || [''])[0], tal = de(/\b(?:petroworks|iesco|pw) ?\d*\b/), per = de(PERS);
  ps = ps.map((p, i) => { let r = p; if (cosa && /^cuant[oa]s?\b/.test(r) && !COSA.test(r)) r = r.replace(/^cuant[oa]s?/, `$& ${cosa}`); if (una && !COSA.test(r)) r = r.replace(/^cual (?=va|esta|tiene|lleva|es (?:el|la) (?:mas|menos|peor|mejor|que))/, `cual ${una} `); if (i && per && !HACE.test(r) && PERS.test(r)) r = r.replace(/^cuant[oa]s? \w+/, `$& se ${(ps[0].match(HACE) || ['hay'])[0]}`); if (i && loc && !tal && !LOCQ.test(r)) r += ` de ${/^\d/.test(loc) ? 'la ' : ''}${loc}`; if (i && tal && !/\b(?:petroworks|iesco|pw)/.test(r)) r += ` del ${tal}`; if (per && !PERS.test(r) && /\b(?:perfora|completa|movili|vence|termina|empieza|entra|sale|llega)/.test(r)) r += ` ${per.trim()}`; return r; });
  return { ps };
}
const HACE = /\b(?:perforan?|completan|movilizan|vencen?|terminan?|empiezan?|entran?|salen?|llegan?|hay)\b/;
const LIBRES = new Set(['ruta', 'ryc', 'ventana', 'proyecto', 'cano', 'sur']);
function cifraDe2(p, D, m) {
  const k = claves(p), mias = suyas(m); let r = null;
  for (const { x, ks } of guarda(CIF, D, () => m.cifras(D).flatMap(x => x.nombres.map(n => ({ x, ks: claves(n) }))))) if (ks.length && ks.every(z => k.includes(z)) && k.every(z => ks.includes(z) || LIBRES.has(z) || mias.has(z)) && (!r || ks.length > r.n)) r = { x, n: ks.length };
  return r && r.x;
}
const PLANEA = ['ruta', 'taladro', 'panorama', 'estaciones'], frase = r => (r.html.match(/^<p class="as-d">.*?<\/p>/) || [''])[0];
async function resuelve(p, t, m, mejor) {
  const t2 = { ...t, q: p, conv: null }, v = [];
  for (const k of [m.clave, ...PLANEA.filter(x => x !== m.clave)]) {
    const a = k === m.clave ? { D: t.D, m } : t.area && await t.area(k); if (!a) continue;
    const t3 = { ...t2, D: a.D, abierto: k === m.clave ? t.abierto : '' }, c = cifraDe2(p, a.D, a.m), e = a.m.especiales.map(x => [x.id === 'doble' || x.id === 'pantalla' ? 0 : k === m.clave ? 0 : x.puntaje(p, t3), x]).sort((x, y) => y[0] - x[0])[0], [s, x] = k === m.clave ? mejor(p, t3) : e;
    if (s >= .95) v.push({ s: s + (k === m.clave ? .04 : 0), id: x.id, da: () => x.responde(p, t3) });
    if (c) v.push({ s: 1.02 + (k === m.clave ? .04 : 0), id: `${k}:${c.id}`, da: () => arma({ t: c.texto, valor: c.valor, destino: c.destino, tablero: a.m.nombre }) });
  }
  v.sort((a, b) => b.s - a.s);
  if (v[0]) return { id: v[0].id, r: await v[0].da() };
  const T = t.consultar && await t.consultar(m.clave, p); if (!T || T.C.no.length || T.C.cubre < .93 || !(T.C.filtros.length || T.C.nombrada)) return null;
  return { id: `tabla:${p}`, r: arma({ t: `**${num(T.filas.length)}** ${T.filas.length === 1 ? T.C.X.T.uno : T.C.X.T.varios}${T.C.filtros.length ? ` (${p.replace(/^(?:cuant[oa]s?|cual(?:es)?|que)(?: (?:estan?|son|es))? /, '').replace(/ (?:hay|tenemos|van)\b/, '')})` : ''}.`, valor: T.filas.length, tablero: m.nombre }) };
}
const CALCULO = /\b(mas|menos) de (?!l[oa]s?\b)\w+ |\b(superan?|pasan? de|no llegan? a|al menos|por lo menos)\b|\b(mas|menos|mayor|menor)\b(?! (de|o menos|tarde|de l[oa]s?)\b)|\bpromedio\b|\b(distint|diferent)[oa]s\b|\bque (porcentaje|parte|proporcion)\b|\b(por|cada|que) mes\b|\bla mayoria\b|\ben cero\b|\bla mitad\b|\b(sum\w+|total) de\b|\b(por|segun( el| la)?) (estado|proveedor|vendor|aliado|modulo|taladro|cluster|locacion|etapa|frente|nivel|plazo|ubicacion|resultado|evento)\b|\bcuant[oa]s \w+( \w+){0,5} no\b/;
export const area = m0 => {
  // Toda respuesta a «muéstreme…» lleva a su pantalla; las que abren una ficha encima solo si se pide la ficha.
  const m = { ...m0, especiales: m0.especiales.map(e => ({ ...e, responde: async (q, t) => { const r = await e.responde(q, t), n = nor(t.q || q); if (r && !r.sinDatos) { ULTIMA.q = t.q || q; ULTIMA.loc = /^(?:CASE|CUMA|EMBR|WDCS)-\d+$/.test(r.valor) ? r.valor : ''; } if (r && r.destino && !r.sinDatos && VER.test(n) && (!r.destino.ficha || /\b(?:ficha|detalles?)\b/.test(n))) r.mover = true; return r; } })) };
  // `cede` (true, o lo que sí conserva): el especial muestra una lista o un resumen; si se pide una cuenta sobre las filas (umbral, extremo, promedio, porcentaje, distintos, por mes) contesta la tabla.
  const regla = (e, q, t) => { let p = e.puntaje(q, t); if (p > .79 && p < 2 && e.cede && CALCULO.test(nor(q)) && !(e.cede.test && e.cede.test(nor(q)))) p = .79; return p >= .8 ? .95 + (p - .8) / 4 : p; }, mejor = (q, t) => m.especiales.map(e => [regla(e, q, t), e]).sort((a, b) => b[0] - a[0])[0];
  return { ...m, especiales: [...m.especiales.map(e => ({ ...e, puntaje: (q, t) => regla(e, t.q || q, t) })),
    { id: 'pantalla', puntaje: (q, t) => { const p = pantallaDe(t.q || q, t.D, m); return !p ? 0 : enPantalla(t, m.clave) ? 2 : p.nombra ? 1.3 : p.x.primero ? .94 : .9; },
      responde: async (q, t) => { const { x } = pantallaDe(t.q || q, t.D, m), [s, e] = mejor(t.q || q, t), r = s >= .95 ? await e.responde(q, t) : null, d = x.ir || {}, w = claves(q).filter(y => !suyas(m).has(y)), n = x.nombres.find(y => { const z = claves(y).filter(v => !suyas(m).has(v)); return z.length === w.length && z.every(v => w.includes(v)); }), dice = n && !w.some(y => nor(x.texto).includes(y)) ? ` (${n.replace('linea', 'línea')})` : ''; return r && r.destino && r.destino.tab === d.tab && (r.destino.e || {}).tab === (d.e || {}).tab ? { ...r, mover: true } : arma({ t: `**${x.texto}**${dice}, en ${m.nombre}.`, tablero: m.nombre, destino: d, mover: true, sugerencias: x.otras || [] }); } },
    { id: 'doble', puntaje: (q, t) => { const x = partesDe(t.q || q); return x && x.ps.some(p => cifraDe2(p, t.D, m) || mejor(p, { ...t, q: p, conv: null })[0] >= .95) ? 1.5 : 0; },
      responde: async (q, t) => {
        const x = partesDe(t.q || q), rs = []; for (const p of x.ps) { const y = await resuelve(p, t, m, mejor); if (!y || !y.r) return null; rs.push({ ...y, p }); }
        // La misma regla para las dos partes: ya las contesta juntas.
        if (rs.some((a, i) => rs.some((b, j) => j < i && a.r.texto === b.r.texto))) return null;
        const f = rs[0].r.fuente || {};
        return { html: rs.map(y => /^(?:que|cuales|quien|quienes)\b/.test(y.p) && (y.r.filas || 0) <= 8 ? y.r.html : frase(y.r)).join(''), texto: rs.map(y => y.r.texto.split('\n')[0]).join('\n'), valor: rs[0].r.valor, fuente: { tablero: [...new Set(rs.map(y => (y.r.fuente || {}).tablero).filter(Boolean))].join(' y '), corte: f.corte }, destino: (rs.find(y => y.r.destino) || rs[0]).r.destino, seguir: false, sugerencias: rs.map(y => y.p[0].toUpperCase() + y.p.slice(1)) };
      } },
    { id: 'sigue', puntaje: (q, t) => { const q2 = seguida(t.q || q, t, m); return q2 && mejor(q2, t)[0] > .5 ? (/\b(?:falta|estado|como|corte)\b/.test(nor(q2 === t.q ? '' : t.q || q)) ? 1.6 : .99) : 0; }, responde: (q, t) => { const q2 = seguida(t.q || q, t, m); return mejor(q2, t)[1].responde(q2, { ...t, q: q2 }); } }] };
};

// ==========================================================================================
// Ruta al arranque
const TAB = 'Ruta al arranque';
const ir = (e, tabla, ficha) => ({ sec: 'ruta', tab: 'ruta', e: { tab: 'mx', ...e }, ...(tabla ? { tabla: { id: 'ruta', ...tabla }, foco: true } : {}), ...(ficha ? { ficha } : {}) });
const irLoc = r => ir({}, null, { id: String(r.i), tipo: '' });
const irReglas = () => ir({}, null, { id: 'reglas', tipo: '' });
const irEtapa = (r, k) => ir({}, null, { id: String(r.i), tipo: k });
const MAPA = new WeakMap();
const mapa = D => MAPA.get(D) || (MAPA.set(D, new Map(D.locs.map(r => [canon(r.loc) || plano(r.loc), r]))), MAPA.get(D));
const etapa = k => ETAPAS.find(s => s.k === k), FALTA = /\b(falta\w*|pendientes?|por (?:cerrar|entregar)|sin (?:cerrar|entregar))\b/;
// Palabras que nombran cada etapa.
const PAL = {
  trk: /\b(compras?|comprar|comprados?|tracking|por llegar|sin llegar|equipos?( \w+){0,3} (llegad\w*|llegaron|recibid\w*|recibieron)|(llegad\w*|llegaron|recibid\w*|recibieron)( \w+){0,2} equipos?|llegan tarde|eta|equipos?( \w+){0,2} (faltan?|pendientes?)|faltan? (los |que )?equipos?)\b/, inv: /\b(en campo|en sitio|recibidos en sitio|en bodega)\b/, pre: /\b(preservacion|rutinas?)\b/,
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

// «¿Dónde llega el taladro antes de que esté lista la obra?», con cualquiera de sus palabras.
export const ANTES_DE = n => /\btaladros?\b/.test(n) && /\b(antes|primero|sin que|sin estar|todavia|aun|no (ha|han|este|esta))\b/.test(n) && /\b(construccion|obras?|aliados?|contratistas?|locacion(es)?|plataformas?|clusters?|clusteres|sitios?)\b/.test(n) && /\b(entreg\w*|list[oa]s?|termin\w*|acab\w*|construccion)\b/.test(n) && !/\b(ryc|pozos?|vendors?|perfora\w*)\b/.test(n);
const ESPECIALES = [
  { id: 'comparar',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); return L.length >= 2 ? (PIDE.compara.test(n) ? .93 : .72) : 0; },
    responde: (q, t) => {
      const D = t.D, [a, b, c] = locsEn(q, mapa(D)), L = [a, b, c].filter(Boolean), ks = ETAPAS.filter(s => L.some(r => r.S[s.k].st !== 'na'));
      const fila = (n, de) => [n, ...L.map(de)], mejor = [...L].sort((x, y) => (y.ready ?? -1) - (x.ready ?? -1) || x.nb - y.nb)[0];
      return R(D, { t: a.ready === b.ready && !c ? `**${a.loc}** y **${b.loc}** tienen la misma preparación, ${num(a.ready)} %.` : `**${mejor.loc}** va mejor: ${prepT(mejor)}${L.length === 2 ? `, frente a ${num((mejor === a ? b : a).ready)} % de ${(mejor === a ? b : a).loc}` : ''}.`, valor: mejor.loc, filas: L.length,
        tabla: { cab: ['', ...L.map(r => r.loc)], filas: [fila('Preparación', r => r.ready == null ? '—' : `**${num(r.ready)} %**`), fila('Alertas', r => `${num(r.al.length)} · ${num(r.nb)} ${r.nb === 1 ? 'bloquea' : 'bloquean'}`), fila('Llegada del taladro', r => taladroDe(r) ? fechaCorta(r.S.prog.ini) : '—'), fila('Entrega de construcción', r => r.S.cons.st === 'na' ? '—' : `${fechaCorta(r.S.cons.pron)}${r.S.cons.done ? ' · entregada' : ''}`), ...ks.map(s => fila(s.c, r => r.tx[s.k].c))] },
        destino: ir({}, { q: '', f: { alc: 'todas' } }), sugerencias: L.map(r => `¿Qué le falta a ${r.loc}?`) });
    } },
  { id: 'falta',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); if (L.length !== 1) return 0; if (/\basistencias?\b/.test(n)) return PIDE.quien.test(n) ? .95 : 0; return /\b(esta|estan|estara|queda|quedo) (ya )?list[oa]\b/.test(n) ? 1.9 : /\b(responden?|responsables?|encargad[oa]s?|a cargo)\b/.test(n) && !etapaEn(n) ? 1.7 : PIDE.falta.test(n) || (PIDE.quien.test(n) && !etapaEn(n)) || (PIDE.porque.test(n) && /\b(no arranca|atrasad|roja?|bloquea|alerta)/.test(n)) ? (etapaEn(n) && !/\barran/.test(n) ? .5 : .9) : 0; },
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
    puntaje: q => /\b(eventos?|pozos?|ryc|panorama|taladros)\b/.test(nor(q)) ? 0 : /\bventanas?\b/.test(nor(q)) && !PIDE.explica.test(nor(q)) ? .88 : /\b(cuando|ya) (se )?(puedo|puede|podemos|pueden) (llevar|mandar|enviar)\b|\b(llevar|mandar) (los )?equipos\b/.test(nor(q)) ? 1.9 : 0,
    responde: (q, t) => {
      const D = t.D, n = nor(q), r = locsEn(q, mapa(D))[0];
      if (r) {
        const c = r.S.cons, p = taladroDe(r), hay = c.st !== 'na' || (r.ruta && r.S.prog.ini);
        if (!hay) return R(D, { t: `**${r.loc}** no tiene ventana de preparación: no está en la ruta del taladro ni tiene cronograma de construcción.`, sinDatos: true, destino: irLoc(r) });
        return R(D, { t: r.vt.dias == null ? `**${r.loc}**: ${r.vt.t.toLowerCase()}.` : `**${r.loc}** tiene **${plural(r.vt.dias, 'día', 'días')}** de ventana. ${r.vt.t}.`, valor: r.vt.dias ?? r.vt.t,
          mas: [c.st === 'na' ? 'Sin cronograma de construcción.' : c.done ? `Construcción la entregó el ${fechaCorta(c.pron)}: ya se pueden llevar equipos.` : `Construcción (${(c.al || []).join(', ')}) la entrega el ${fechaCorta(c.pron)} y va en ${num(c.ejec)} %: hasta entonces no se llevan equipos.`,
            p ? `Taladro: llega el ${fechaCorta(p.ini)}${p.comp1 ? ` y hace el 1.er completamiento el ${fechaCorta(p.comp1)}` : ''}.` : 'Sin taladro en la ventana.', r.S.trk.pend ? `Equipos en campo: ${num(r.S.inv.n || 0)}; por llegar: ${num(r.S.trk.pend)}.` : ''], destino: { ...irLoc(r), e: { tab: 'pg' } } });
      }
      const todas = D.locs.filter(x => x.S.cons.st !== 'na' || (x.ruta && x.S.prog.ini)), u = umbral(q), cortas = !!u || /\b(corta|cortas|menos|30|poca|poco|apretada)\b/.test(n), listas = /\b(listas?|ya)\b/.test(n) && !cortas;
      const xs = (cortas ? todas.filter(x => x.vt.dias != null && (u ? cumpleU(u, x.vt.dias) : x.vt.dias < 30)) : listas ? todas.filter(x => [4, 5].includes(x.vt.r)) : todas.filter(x => x.vt.dias != null)).sort((a, b) => (a.vt.dias ?? 1e4) - (b.vt.dias ?? 1e4));
      return R(D, { t: xs.length ? `**${plural(xs.length, 'locación', 'locaciones')}** ${cortas ? `con ${u ? u.dice : 'menos de 30'} días de ventana` : listas ? 'donde ya se pueden llevar equipos' : 'con la ventana de preparación abierta'}.` : cortas ? `Ninguna locación tiene ${u ? u.dice : 'menos de 30'} días de ventana.` : 'No hay ventanas abiertas.', valor: xs.length, filas: xs.length,
        lista: xs.map(x => ({ t: x.loc, d: x.vt.dias == null ? '' : plural(x.vt.dias, 'día', 'días'), s: `${x.vt.t}${taladroDe(x) ? ` · taladro ${fechaCorta(x.S.prog.ini)}` : ''}` })), destino: { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'dias', dir: 1 }, foco: true } });
    } },
  { id: 'detalle',
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)), k = etapaEn(n); if (L.length !== 1 || !k || PIDE.explica.test(n)) return 0; return k === 'prog' ? .4 : k === 'trk' && !enPantalla(t, 'panorama') && /\bequipos?\b/.test(n) && (PIDE.falta.test(n) || /\b(llegad\w*|llegaron|recib\w*)\b/.test(n)) && !/\btracking\b/.test(n) ? 1.8 : .8; },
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
      return R(D, { t: `**${r.loc}** · ${s.t.toLowerCase().replace(/\b(ac1|hc1|ncr|qa)\b/g, x => x.toUpperCase())}: ${que ? `**${num(xs.length)}** ${que}. En total, ` : ''}${tx.l[0].toLowerCase() + tx.l.slice(1)}${['ac1', 'hc1', 'dos'].includes(k) && S.n > S.ok ? `; faltan **${num(S.n - S.ok)}**` : ''}${S.st === 'bad' ? '. **Bloquea el arranque**' : ''}.`, valor: que ? xs.length : S[{ trk: 'pend', gar: 'ab', qa: 'ab', cons: 'ejec', inv: 'n', pre: 'pend', dos: 'n' }[k]] ?? xs.length, filas: xs.length, lista: xs,
        mas: [responde(r, k) ? `Responde: ${responde(r, k)}.` : ''], destino: irEtapa(r, k), sugerencias: [`¿Qué le falta a ${r.loc} para arrancar?`] });
    } },
  { id: 'bloquea', cede: true, manda: true,
    puntaje: (q, t) => { const n = nor(q), k = etapaEn(n); return k && !locsEn(q, mapa(t.D)).length && MAL.test(n) && /\b(locacion|locaciones|clusters?|clusteres|donde|cuales|que|plataformas?|cuantas)\b/.test(n) && !/\b(equipos?|proveedor|tags?)\b/.test(n) && !PIDE.explica.test(n) ? (/\b(locacion|locaciones|clusters?|clusteres|plataformas?|arranque|bloque\w+)\b/.test(n) ? (/\b(ruta|arranque)\b/.test(n) ? 1.5 : .84) : .45) : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), k = etapaEn(n), s = etapa(k), todas = !/\b(ruta del taladro|con taladro|taladro)\b/.test(n), xs = (todas ? D.locs : D.locs.filter(r => r.ruta)).filter(r => r.S[k].st === 'bad').sort((a, b) => b.nb - a.nb || (a.clave || '9').localeCompare(b.clave || '9'));
      if (s.off) return R(D, { t: 'El IDA aún no está integrado en la ruta: no hay locaciones marcadas.', sinDatos: true, destino: irReglas() });
      return R(D, { t: xs.length ? `**${plural(xs.length, 'locación', 'locaciones')}** ${todas ? '' : 'de la ruta del taladro '}con ${s.t.toLowerCase().replace(/\b(ac1|hc1|ncr|qa)\b/g, x => x.toUpperCase())} bloqueando el arranque.` : `Ninguna locación está bloqueada por ${s.t.toLowerCase()}.`, valor: xs.length, filas: xs.length,
        lista: xs.map(r => ({ t: r.loc, d: r.tx[k].c, s: r.tx[k].l })), destino: ir({}, { f: { etapa: k, alc: 'todas' } }) });
    } },
  { id: 'alertas', cede: true,
    puntaje: (q, t) => { const n = nor(q); return /\balertas?\b/.test(n) && !PIDE.explica.test(n) ? (/\b(cruzadas?|locacion(es)?|clusters?|clusteres|frentes?|etapas?|estaciones|exteriores|arranque|ruta|taladros?|bloquean?)\b/.test(n) || locsEn(q, mapa(t.D)).length ? 1.9 : .9) : /\bque (nos )?(bloquea|frena|impide)\b/.test(n) && /\b(arranque|arrancar)\b/.test(n) ? .75 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), L = locsEn(q, mapa(D)), fr = /\bexterior/.test(n) ? 'Exteriores' : /\bestacion/.test(n) && !L.length ? 'Estaciones' : '', enRuta = /\b(ruta del taladro|con taladro)\b/.test(n);
      const cat = /\bpreparacion\b/.test(n) ? 'Preparación' : /\bhc ?1\b/.test(n) ? 'HC1 / Dossier' : { trk: 'Compras', pre: 'Preservación', cons: 'Construcción', ac1: 'Certificación', dos: 'Dossier', gar: 'Garantías', qa: 'QA' }[etapaEn(n)] || (/\bcertificacion\b/.test(n) ? 'Certificación' : '');
      const sev = /\b(bloquea\w*|critic\w+|graves?|rojas?|urgentes?)\b/.test(n) ? 'bad' : /\b(atencion|leves?|amarillas?)\b/.test(n) ? 'warn' : '';
      const pasa = a => (!cat || a[1] === cat) && (!sev || a[0] === sev), base = (L.length ? L : D.locs).filter(r => (!fr || r.fr === fr) && (!enRuta || r.ruta));
      const u = L.length || !/\balertas\b/.test(n) ? null : umbral(q), xs = base.map(r => ({ r, al: r.al.filter(pasa) })).filter(x => x.al.length && cumpleU(u, x.al.length)).sort((a, b) => b.al.filter(y => y[0] === 'bad').length - a.al.filter(y => y[0] === 'bad').length || b.al.length - a.al.length);
      const total = xs.reduce((s, x) => s + x.al.length, 0), nb = xs.reduce((s, x) => s + x.al.filter(a => a[0] === 'bad').length, 0), de = [cat ? `de ${cat.toLowerCase().replace('hc1', 'HC1').replace(/^qa$/, 'QA')}` : '', sev === 'bad' ? 'que bloquean el arranque' : sev ? 'de atención' : '', fr ? `en ${fr}` : enRuta ? 'en la ruta del taladro' : '', u ? `en las locaciones con ${u.dice}` : ''].filter(Boolean).join(' ');
      const f = { alc: enRuta ? '' : 'todas', ...(fr ? { fr } : {}), ...(cat ? { cat } : {}) };
      if (L.length === 1) { const r = L[0], al = xs.length ? xs[0].al : [];
        return R(D, { t: al.length ? `**${r.loc}** tiene **${plural(al.length, 'alerta', 'alertas')}** ${de ? de + ' ' : ''}${nb && !sev ? `(${plural(nb, 'bloquea', 'bloquean')} el arranque)` : ''}`.trim() + '.' : `**${r.loc}** no tiene alertas${de ? ' ' + de : ''}.`, valor: al.length, filas: al.length, lista: al.map(a => ({ t: a[1], d: a[0] === 'bad' ? 'bloquea' : 'atención', s: a[2] })), destino: irLoc(r), sugerencias: [`¿Quién responde por ${r.loc}?`] }); }
      if (/\bpor (frente|etapa|categoria|tipo|area)\b/.test(n) || /\bcada (frente|etapa)\b/.test(n)) {
        const porFr = /\bfrente\b/.test(n), g = (porFr ? ['Exteriores', 'Estaciones'] : CATS).map(k => { const as = xs.flatMap(x => x.al.filter(a => (porFr ? x.r.fr : a[1]) === k)), l = xs.filter(x => x.al.some(a => (porFr ? x.r.fr : a[1]) === k)).length; return { k, n: as.length, b: as.filter(a => a[0] === 'bad').length, l }; }).filter(x => x.n || porFr).sort((a, b) => b.n - a.n);
        return R(D, { t: `**${plural(total, 'alerta', 'alertas')}** en ${plural(xs.length, 'locación', 'locaciones')}; ${plural(nb, 'bloquea', 'bloquean')} el arranque. ${porFr ? 'Por frente' : 'Por etapa'}:`, valor: total, filas: g.length, tope: 9, lista: g.map(x => ({ t: x.k, d: num(x.n), s: `${plural(x.b, 'bloquea', 'bloquean')} · en ${plural(x.l, 'locación', 'locaciones')}` })), destino: { ...ir({ tab: 'al' }, { f: { alc: 'todas' } }), foco: false } });
      }
      if (!L.length && /\b(sin|ningun[oa]?|nunca|no (tienen?|hay|han tenido|presentan?|traen?)|libres? de)\b[^,]*\balertas?\b/.test(n) && /\b(locacion(es)?|clusters?|clusteres|plataformas?|cuales|donde)\b/.test(n)) {
        const o = base.filter(r => !r.al.some(pasa)); return R(D, { t: `**${num(o.length)} de ${num(base.length)}** locaciones no tienen alertas${de ? ` ${de}` : ''} en este corte.`, valor: o.length, filas: o.length, lista: o.map(r => ({ t: r.loc, d: r.ready == null ? '' : `${num(r.ready)} %`, s: r.ruta ? 'en la ruta del taladro' : '' })), mas: [/\bnunca\b/.test(n) ? 'Solo tengo el corte actual: no sé si las tuvieron antes.' : ''], destino: ir({}, { f, col: 'al', dir: 1 }) });
      }
      const mas = xs.length && /\b(mas|mayor|top) (cantidad de |numero de )?(alertas|\d+|criticas)\b/.test(n);
      if (mas && !L.length && /\b(cual|que|cada|por) (es el |de los )?taladros?\b/.test(n)) {
        const g = new Map(); xs.forEach(x => (x.r.S.prog.taladro || []).forEach(k => g.set(k, [...(g.get(k) || []), x]))); const o = [...g].map(([k, v]) => ({ k, n: v.reduce((s, x) => s + x.al.length, 0), v })).sort((a, b) => b.n - a.n);
        const g1 = o.filter(x => x.n === o[0].n); if (o.length) return R(D, { t: g1.length > 1 ? `**${lst(g1.map(x => x.k))}** empatan con **${num(o[0].n)}** alertas${de ? ` ${de}` : ''} cada uno.` : `Las locaciones de **${o[0].k}** son las que más alertas suman: **${num(o[0].n)}**${de ? ` ${de}` : ''}.`, valor: o[0].k, filas: o.length, lista: o.map(x => ({ t: x.k, d: num(x.n), s: `en ${lst(x.v.map(y => y.r.loc).slice(0, 6))}` })), destino: ir({}, { f: { ...f, alc: '' }, col: 'al', dir: -1 }) });
      }
      const cu = mas && (n.match(/\b(?:las|los|top) (\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/) || n.match(/\b(\d{1,2}|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) (?:locaciones|clusteres|plataformas)\b/) || (/\b(cuales|locaciones|clusteres)\b/.test(n) ? [0, '5'] : null));
      if (cu) { const o = [...xs].sort((a, b) => b.al.length - a.al.length).slice(0, cifraDe(cu[1])); return R(D, { t: `Las ${num(o.length)} locaciones con más alertas${de ? ` ${de}` : ''}: ${lst(o.map(x => `**${x.r.loc}** (${num(x.al.length)})`))}.`, valor: o[0].r.loc, filas: o.length, tope: 10, lista: o.map(x => ({ t: x.r.loc, d: num(x.al.length), s: x.al.map(a => a[2]).join(' · ') })), destino: ir({}, { f, col: 'al', dir: -1 }) }); }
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
      return R(D, { t: `El taladro está o llega en ${num(tope)} días o menos a **${plural(xs.length, 'clúster', 'clústeres')}**.`, valor: xs.length, filas: xs.length, tope: 10, lista: xs.map(r => ({ t: r.loc, d: r.tx.prog.c.toLowerCase(), s: `${prepT(r)} · ${plural(r.nb, 'alerta bloquea', 'alertas bloquean')} · ${num(r.nw)} de atención` })), destino: irReglas() });
    } },
  { id: 'aliado', cede: /\bpor aliado\b/,
    puntaje: q => { const n = nor(q); return /\b(construccion|entrega\w*)\b/.test(n) && /\b(aliados?|contratistas?)\b/.test(n) ? .92 : 0; },
    responde: (q, t) => {
      const D = t.D, A = D.tot.prog.aliados || [], p = x => Math.round(x * 100);
      return R(D, { t: `**${plural(A.length, 'aliado entrega', 'aliados entregan')}** locaciones con equipos. El más avanzado es **${[...A].sort((a, b) => b.ejec - a.ejec)[0].al}**.`, valor: A.length, filas: A.length, lista: A.map(a => ({ t: a.al, d: `${p(a.ejec)} %`, s: `programado ${p(a.prog)} % · ${a.alcance || ''} · fin ${fechaCorta(a.fin)}${a.pron && a.pron !== a.fin ? ` · pronóstico ${fechaCorta(a.pron)}` : ''}` })), destino: ir({ tab: 'pg' }) });
    } },
  { id: 'construccion',   // entrega de una locación, y dónde el taladro llega primero
    puntaje: (q, t) => { const n = nor(q), L = locsEn(q, mapa(t.D)); return !L.length && ANTES_DE(n) ? 1.8 : L.length === 1 && PIDE.quien.test(n) && /\b(construccion|obra|obras civiles|constru[iy]\w*)\b/.test(n) && !PIDE.falta.test(n) ? .97 : L.length === 1 && /\b(entrega\w*|quien (construye|la construye)|construye)\b/.test(n) && !/\b(taladro|dossier|hc ?1|equipo)/.test(n) ? .83 : !L.length && /\b(entrega\w*|sin entregar)\b/.test(n) && /\b(construccion|locaciones?)\b/.test(n) ? /\bconstruccion\b/.test(n) && /\blocacion/.test(n) ? 1.3 : .8 : 0; },
    responde: (q, t) => {
      const D = t.D, n = nor(q), r = locsEn(q, mapa(D))[0];
      if (r) { const c = r.S.cons; if (c.st === 'na') return R(D, { t: `**${r.loc}** no tiene cronograma de construcción en la ruta.`, sinDatos: true, destino: irLoc(r) });
        const ob = PIDE.quien.test(n) && (c.al || []).length ? `**${lst(c.al)}** ${c.done ? 'construyó' : c.al.length > 1 ? 'construyen' : 'construye'} ${r.loc}. ` : '';
        return R(D, { t: ob + (c.done ? `Construcción entregó **${r.loc}** el **${fechaCorta(c.pron)}**${ob ? '' : ` (${lst(c.al || [])})`}.` : `Construcción entrega **${r.loc}** el **${fechaCorta(c.pron)}**${ob ? '' : ` (${lst(c.al || [])})`}; va en ${num(c.ejec)} %.`), valor: c.pron, mas: [c.st === 'bad' ? '**El taladro llega antes de esa entrega.**' : ''], destino: irEtapa(r, 'cons') }); }
      const C = D.locs.filter(x => x.S.cons.st !== 'na'), per = periodo(q, hoyDe(t, D)), antes = /\b(taladro|antes)\b/.test(n), sin = /\b(sin|no|faltan?|pendientes?|por entregar)\b/.test(n) && !/\bya\b.*\by cuant/.test(n);
      const xs = (antes ? C.filter(x => x.S.cons.st === 'bad') : per ? C.filter(x => x.S.cons.pron >= per.a && x.S.cons.pron <= per.b) : sin ? C.filter(x => !x.S.cons.done) : C.filter(x => x.S.cons.done)).sort((a, b) => String(a.S.cons.pron).localeCompare(b.S.cons.pron));
      return R(D, { t: antes ? `**${plural(xs.length, 'locación', 'locaciones')}** con el taladro antes de la entrega de construcción.` : per ? `**${plural(xs.length, 'locación', 'locaciones')}** con entrega de construcción ${per.t}.` : `**${num(xs.length)} de ${num(C.length)}** locaciones ${sin ? 'siguen sin entregar' : 'ya las entregó construcción'}; ${num(C.length - xs.length)} ${sin ? 'ya están entregadas' : 'siguen sin entregar'}.`, valor: xs.length, filas: xs.length,
        lista: xs.map(x => ({ t: x.loc, d: fechaCorta(x.S.cons.pron), s: `${(x.S.cons.al || []).join(', ')} · ${num(x.S.cons.ejec)} %${taladroDe(x) ? ` · taladro ${fechaCorta(x.S.prog.ini)}` : ''}` })), destino: antes ? ir({}, { f: { etapa: 'cons', alc: 'todas' } }) : { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'ent', dir: 1 }, foco: true } });
    } },
  deTaladro('vendors', n => /\b(hitachi|schneider|slacol|vendors?)\b/.test(n) && /\b(cuando|fecha|dia)\b/.test(n) && /\b(entra\w*|llega\w*)\b/.test(n) && !/\b(equipos?|odb|trafos?|transformador\w*|skids?|compras?|materiales|garantias?)\b/.test(n)),
  { id: 'totales',
    puntaje: (q, t) => { const n = nor(q), k = etapaEn(n); return !(/\bbodega\b/.test(n) && !/\barranque\b/.test(n)) && /\b(ruta al arranque|la ruta|del arranque)\b/.test(n) && !/\b(taladro|construccion|critica)\b/.test(n) && !locsEn(q, mapa(t.D)).length && !PIDE.explica.test(n) && (/\bequipos? en campo\b/.test(n) || k && ['trk', 'inv', 'pre', 'dos', 'ac1', 'hc1', 'gar'].includes(k)) && !/\b(alertas?|locacion\w*|clusters?|clusteres|bloque\w*|frena\w*|sin entregar)\b/.test(n) ? 1.2 : 0; },
    responde: (q, t) => {
      const D = t.D, T = D.tot, n = nor(q), k = /\bequipos? en campo\b/.test(n) ? 'inv' : etapaEn(n), pc = (a, b) => `${num(b ? 100 * a / b : 0)} %`;
      const [v, tx] = { trk: () => /\b(sin compra\w*|por comprar|comprad\w+|comprar)\b/.test(n) ? [T.trk.sc, `**${num(T.trk.sc)}** equipos sin compra, de los ${num(T.trk.pend)} que faltan por llegar.`] : /\b(tarde|vencid\w+|atras\w+)\b/.test(n) ? [T.trk.late, `**${num(T.trk.late)}** equipos tarde o con la fecha vencida.`] : /\b(falta\w*|por llegar|sin llegar|pendientes?)\b/.test(n) ? [T.trk.pend, `Faltan por llegar **${num(T.trk.pend)} de ${num(T.trk.n)}** equipos; ${num(T.trk.sc)} no tienen compra.`] : [T.trk.rec, `**${num(T.trk.rec)} de ${num(T.trk.n)}** equipos recibidos (${pc(T.trk.rec, T.trk.n)}); faltan ${num(T.trk.pend)}, ${num(T.trk.sc)} de ellos sin compra.`],
        gar: () => [T.gar.ab, `**${num(T.gar.ab)}** garantías abiertas, de ${num(T.gar.n)}.`], inv: () => [T.inv.trk + T.inv.bod, `**${num(T.inv.trk + T.inv.bod)}** equipos en campo: ${num(T.inv.trk)} recibidos en sitio según el tracking y ${num(T.inv.bod)} en bodega según el inventario.`], pre: () => [/\bvencid/.test(n) ? T.pre.venc : /\bpendient/.test(n) ? T.pre.pend : T.pre.n - T.pre.hc1, `**${num(T.pre.n - T.pre.hc1)}** equipos en preservación, con **${plural(T.pre.venc, 'rutina vencida', 'rutinas vencidas')}** y ${num(T.pre.pend)} pendientes. Otros ${num(T.pre.hc1)} ya se entregaron a operaciones.`],
        dos: () => /\bdevuelt/.test(n) ? [T.dos.dev, `**${num(T.dos.dev)} de ${num(T.dos.n)}** dossieres devueltos; ${num(T.dos.ok)} entregados o avalados.`] : /\bcritic/.test(n) ? [T.dos.crit, `**${num(T.dos.crit)}** dossieres con QA crítico, de ${num(T.dos.n)}.`] : FALTA.test(n) ? [T.dos.n - T.dos.ok, `**${num(T.dos.n - T.dos.ok)}** dossieres sin entregar, de ${num(T.dos.n)}; ${num(T.dos.dev)} están devueltos.`] : [T.dos.ok, `**${num(T.dos.ok)} de ${num(T.dos.n)}** dossieres entregados o avalados (${pc(T.dos.ok, T.dos.n)}); ${num(T.dos.dev)} devueltos y ${num(T.dos.crit)} QA críticos.`], ac1: () => FALTA.test(n) ? [T.ac1.n - T.ac1.ok, `Faltan **${num(T.ac1.n - T.ac1.ok)}** AC1 por cerrar, de ${num(T.ac1.n)}.`] : [T.ac1.ok, `**${num(T.ac1.ok)} de ${num(T.ac1.n)}** AC1 cerrados (${pc(T.ac1.ok, T.ac1.n)}).`], hc1: () => FALTA.test(n) ? [T.hc1.n - T.hc1.ok, `Faltan **${num(T.hc1.n - T.hc1.ok)}** HC1 por entregar, de ${num(T.hc1.n)}.`] : [T.hc1.ok, `**${num(T.hc1.ok)} de ${num(T.hc1.n)}** HC1 entregados (${pc(T.hc1.ok, T.hc1.n)}).`] }[k]();
      return R(D, { t: tx, valor: v, mas: ['Total de todas las locaciones de la ruta.'], destino: ir({}, { f: { etapa: k } }) });
    } },
  { id: 'explica',
    puntaje: q => { const n = nor(q); return /\bida\b/.test(n) && /\b(integra\w*|ruta|arranque)\b/.test(n) && !/\bquien/.test(n) ? 1.8 : /\b(que|cuales|cuantas)( son)?( las)?( \d+)? etapas\b/.test(n) && /\b(ruta|arranque|tiene|son)\b/.test(n) && !MAL.test(n) ? 1.1 : PIDE.explica.test(n) && REGLAS.slice(0, -1).some(([re]) => re.test(n)) ? (/\b(preparacion|ventana|fecha clave|semaforo|etapas?|bloquea|rutina semanal|ruta al arranque|alertas?|integrar)\b/.test(n) ? .88 : .42) : /\b(rutina semanal|falta (por )?integrar|cuando (una etapa )?bloquea|cuales son las (11 )?etapas)\b/.test(n) ? .87 : 0; },
    responde: (q, t) => { const n = nor(q), x = REGLAS.find(([re]) => re.test(n)) || REGLAS.at(-1); return R(t.D, { t: x[1], destino: irReglas() }); } },
  { id: 'fuentes',
    puntaje: q => { const n = nor(q); return /\bruta de construccion\b/.test(n) || !/\b(ruta|arranque)\b/.test(n) ? 0 : DATO_DE.test(n) ? 2.4 : /\b(fuentes?|corte|actualizad[oa]s?|de cuando)\b/.test(n) ? .88 : 0; },
    responde: (q, t) => { const D = t.D, ks = claves(q), una = FUENTES.filter(([, n]) => claves(n).some(x => ks.includes(x))).sort((a, b) => a[1].length - b[1].length)[0]; return R(D, { t: una ? `La ruta al arranque usa **${una[1]}** con corte **${fechaFuente(D.meta.fuentes[una[0]])}**. La ruta está actualizada al ${fechaCorta(D.hoy)}; corte de cada fuente:` : `La ruta al arranque está actualizada al **${fechaCorta(D.hoy)}**. Corte de cada fuente:`, valor: una ? D.meta.fuentes[una[0]] : D.hoy, filas: FUENTES.length, tope: 9, lista: FUENTES.map(([k, n]) => ({ t: n, d: fechaFuente(D.meta.fuentes[k]) })), destino: irReglas() }); } },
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
    c('trk-pend', ['equipos por llegar', 'equipos faltan por llegar', 'equipos que faltan por llegar', 'equipos sin llegar', 'equipos por llegar en la ruta'], T.trk.pend, `${num(T.trk.pend)} de ${num(T.trk.n)} equipos por llegar: ${num(T.trk.sc)} sin compra y ${num(T.trk.late)} tarde o vencidos.`, et('trk')),
    c('trk-late', ['equipos tarde o vencidos', 'equipos tarde para el taladro', 'equipos que llegan tarde o vencidos en la ruta'], T.trk.late, `${plural(T.trk.late, 'equipo llega', 'equipos llegan')} tarde o con la fecha vencida.`, et('trk')),
    c('trk-sc', ['equipos sin compra', 'equipos sin comprar', 'equipos por comprar', 'se han comprado', 'siquiera se han comprado', 'equipos sin compra en la ruta', 'equipos de la ruta sin orden de compra'], T.trk.sc, `${plural(T.trk.sc, 'equipo', 'equipos')} de la ruta sin compra.`, et('trk')),
    c('inv', ['equipos en campo', 'equipos en sitio y bodega'], T.inv.trk + T.inv.bod, `${num(T.inv.trk + T.inv.bod)} equipos en campo: ${num(T.inv.trk)} recibidos en sitio según tracking y ${num(T.inv.bod)} en bodega según inventario.`, ir({})),
    c('pre', ['equipos en preservacion en la ruta', 'etapa de preservacion'], T.pre.n - T.pre.hc1, `${num(T.pre.n - T.pre.hc1)} equipos en preservación, con ${plural(T.pre.venc, 'rutina vencida', 'rutinas vencidas')} y ${num(T.pre.pend)} pendientes. Otros ${num(T.pre.hc1)} ya se entregaron a operaciones.`, et('pre')),
    c('cons', ['locaciones entregadas por construccion', 'entrega de construccion'], T.cons.ok, `${de(T.cons.ok, T.cons.n)} locaciones entregadas por construcción; ${num(T.cons.tarde)} con el taladro antes de la entrega.`, et('cons')),
    c('cons-tarde', ['locaciones con el taladro antes de la entrega', 'taladro antes de la entrega'], T.cons.tarde, `${plural(T.cons.tarde, 'locación', 'locaciones')} con el taladro antes de la entrega de construcción.`, et('cons')),
    c('prog', ['clusteres en la ruta del taladro', 'locaciones en la ruta del taladro'], T.prog.cl, `${num(T.prog.cl)} clústeres en la ruta del taladro, ${num(T.prog.activos)} con taladro al corte.`, ir({ tab: 'pg' })),
    c('ac1', ['porcentaje de ac1 cerrados en la ruta', 'avance ac1 total'], p(T.ac1.ok, T.ac1.n), `${p(T.ac1.ok, T.ac1.n)} % de los AC1: ${de(T.ac1.ok, T.ac1.n)} cerrados entre Exteriores y Facilidades.`, et('ac1'), 'AC1 cerrados sobre el total de Exteriores y Facilidades.'),
    c('hc1', ['porcentaje de hc1 entregados en la ruta', 'avance hc1 total'], p(T.hc1.ok, T.hc1.n), `${p(T.hc1.ok, T.hc1.n)} % de los HC1: ${de(T.hc1.ok, T.hc1.n)} entregados entre Exteriores y Facilidades.`, et('hc1'), 'HC1 entregados sobre el total de Exteriores y Facilidades.'),
    c('dos', ['porcentaje de dossieres entregados en la ruta', 'elaboracion de dossier'], p(T.dos.ok, T.dos.n), `${p(T.dos.ok, T.dos.n)} % de los dossieres: ${de(T.dos.ok, T.dos.n)} entregados o avalados, ${num(T.dos.dev)} devueltos y ${num(T.dos.crit)} QA críticos.`, et('dos'), 'Dossieres entregados o avalados sobre el total.'),
    c('dos-dev', ['dossieres devueltos', 'dossieres devueltos en total'], T.dos.dev, `${num(T.dos.dev)} dossieres devueltos, de ${num(T.dos.n)}.`, et('dos')), c('dos-pend', ['dossieres pendientes', 'dossieres sin entregar', 'dossieres por entregar'], T.dos.n - T.dos.ok, `${num(T.dos.n - T.dos.ok)} dossieres sin entregar, de ${num(T.dos.n)}; ${num(T.dos.dev)} están devueltos.`, et('dos')),
    c('ac1-pend', ['ac1 pendientes en la ruta', 'ac1 por cerrar en la ruta'], T.ac1.n - T.ac1.ok, `${num(T.ac1.n - T.ac1.ok)} AC1 por cerrar, de ${num(T.ac1.n)}.`, et('ac1')), c('hc1-pend', ['hc1 pendientes en la ruta', 'hc1 por entregar en la ruta'], T.hc1.n - T.hc1.ok, `${num(T.hc1.n - T.hc1.ok)} HC1 por entregar, de ${num(T.hc1.n)}.`, et('hc1')),
    c('gar', ['garantias abiertas en la ruta', 'etapa de garantias'], T.gar.ab, `${num(T.gar.ab)} garantías abiertas de ${num(T.gar.n)}.`, et('gar')),
    c('qa', ['hallazgos de qa abiertos en la ruta', 'ncr y paquete qa', 'etapa de qa'], q, `${num(q)} abiertos en QA: ${num(T.qa.ncr)} NCR, ${num(T.qa.asp)} aspectos y ${num(T.qa.sol)} solicitudes técnicas.`, et('qa')),
    c('ida', ['ida en la ruta', 'rbi rcm en la ruta'], null, 'El IDA (RBI / RCM) está por integrar en la ruta: falta el listado por locación o TAG.', irReglas()),
    c('locs', ['locaciones en la ruta al arranque', 'total de locaciones'], D.locs.length, `${num(D.locs.length)} locaciones: ${num(D.locs.filter(r => r.fr === 'Exteriores').length)} de Exteriores y ${num(D.locs.filter(r => r.fr === 'Estaciones').length)} de Estaciones. La pantalla abre con ${num(D.base.length)}: la ruta del taladro, las estaciones y las que siguen en construcción.`, ir({}, { f: { alc: 'todas' } })),
    c('alertas', ['alertas cruzadas', 'total de alertas'], al(() => true), `${num(al(() => true))} alertas en ${num(D.locs.filter(r => r.al.length).length)} locaciones: ${num(al(a => a[0] === 'bad'))} bloquean el arranque y ${num(al(a => a[0] !== 'bad'))} son de atención.`, { ...ir({ tab: 'al' }, { f: { alc: 'todas' } }), foco: false }),
    c('prep', ['preparacion promedio de la ruta del taladro', 'preparacion de la ruta del taladro'], prom, `La ruta del taladro promedia ${num(prom)} % de preparación en sus ${num(D.rutaT.length)} clústeres.`, ir({}, { col: 'ready', dir: 1 }), 'Promedio simple de la preparación de los clústeres de la ruta del taladro.'),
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
        numero('ready', 'Preparación', r => r.ready, { unidad: '%', sinonimos: ['preparacion', 'alistamiento', 'preparada', 'preparadas', 'preparado', 'porcentaje de preparacion'] }), numero('al', 'Alertas', r => r.al.length, { suma: true, sinonimos: ['alertas'] }), numero('nb', 'Alertas que bloquean', r => r.nb, { suma: true, sinonimos: ['bloqueos', 'alertas criticas', 'alertas rojas', 'alertas que bloquean'] }), numero('nw', 'Alertas leves', r => r.nw, { suma: true, sinonimos: ['alertas de atencion', 'alertas amarillas', 'alertas leves'] }),
        { k: 'ruta', nombre: 'En la ruta del taladro', tipo: 'si', valor: r => !!r.ruta, sinonimos: ['con taladro', 'ruta del taladro'] }, cat('tal', 'Taladro', r => (r.S.prog.taladro || []).join(', ')),
        fecha('llega', 'Llegada del taladro', r => r.S.prog.ini, { sinonimos: ['llegada del taladro', 'entrada del taladro'] }), fecha('comp1', '1.er completamiento', r => r.S.prog.comp1, { sinonimos: ['primer completamiento'] }),
        cat('aliado', 'Aliado de construcción', r => r.S.cons.al || [], { sinonimos: ['aliado', 'contratista'] }), numero('cons', 'Avance de construcción', r => r.S.cons.st === 'na' ? null : r.S.cons.ejec, { unidad: '%', sinonimos: ['avance de construccion'] }), fecha('ent', 'Entrega de construcción', r => r.S.cons.pron, { sinonimos: ['entrega', 'pronostico de entrega'] }),
        fecha('sale', 'Salida del taladro', r => r.S.prog.fin, { sinonimos: ['salida del taladro', 'se va el taladro'] }), numero('faltad', 'Días para que llegue el taladro', r => r.S.prog.tipo === 'taladro' && r.S.prog.ini >= D.hoy ? r.S.prog.dias : null, { unidad: 'días', sinonimos: ['dias para el taladro', 'dias para la llegada del taladro'] }), numero('pozos', 'Pozos', r => r.S.prog.tipo === 'taladro' ? +r.S.prog.pozos || 0 : null, { suma: true }),
        { k: 'sitio', nombre: 'Taladro en sitio', tipo: 'si', valor: r => !!r.ruta && r.S.prog.tipo === 'taladro' && r.S.prog.ini <= D.hoy && r.S.prog.fin >= D.hoy, sinonimos: ['taladro en sitio', 'taladro encima', 'con el taladro encima', 'con taladro hoy'] }, { k: 'entg', nombre: 'Construcción entregada', tipo: 'si', valor: r => r.S.cons.st !== 'na' && !!r.S.cons.done, sinonimos: ['entregadas por construccion', 'obra entregada', 'obra terminada', 'construccion terminada', 'locacion entregada'] }, { k: 'conal', nombre: 'Con alertas', tipo: 'si', valor: r => r.al.length > 0, sinonimos: ['con alerta', 'alguna alerta'] },
        numero('ventana', 'Días de ventana', r => r.vt.dias, { unidad: 'días', sinonimos: ['ventana', 'dias de ventana', 'ventana de preparacion'] }), cat('estv', 'Semáforo de la ventana', r => r.vt.t.split(' · ')[0], { valores: { 'Ventana corta': ['ventanas cortas'], 'Lista para preparar': ['listas para preparar'], 'Esperar la entrega': ['esperando la entrega', 'esperando construccion'], 'Taladro antes de la entrega': ['taladro antes que la obra'] } }),
        numero('eq', 'Equipos comprados y por comprar', r => r.S.trk.n || 0, { suma: true, sinonimos: ['total de equipos', 'equipos en total'] }), numero('rec', 'Equipos recibidos', r => r.S.trk.ok || 0, { suma: true, sinonimos: ['equipos recibidos', 'equipos que ya llegaron', 'equipos llegaron'] }), numero('pend', 'Equipos por llegar', r => r.S.trk.pend || 0, { suma: true, sinonimos: ['equipos por llegar', 'equipos pendientes', 'equipos faltan por llegar', 'faltan por llegar', 'equipos sin llegar', 'equipos que faltan', 'equipos faltan'] }), numero('sc', 'Equipos sin compra', r => r.S.trk.sc || 0, { suma: true, sinonimos: ['equipos sin comprar', 'equipos por comprar', 'sin comprar', 'sin compra', 'por comprar', 'no se han comprado', 'ni siquiera se han comprado', 'faltan por comprar'] }), numero('tarde', 'Equipos tarde o vencidos', r => r.S.trk.late || 0, { suma: true, sinonimos: ['equipos tarde', 'equipos vencidos', 'equipos atrasados', 'equipos con eta vencida', 'llegan tarde'] }),
        numero('campo', 'Equipos en campo', r => r.S.inv.n || 0, { suma: true, sinonimos: ['equipos en campo', 'equipos en sitio'] }),
        numero('pren', 'Equipos en preservación', r => r.S.pre.n || 0, { suma: true, sinonimos: ['equipos en preservacion', 'equipos preservados'] }), numero('prev', 'Rutinas de preservación vencidas', r => r.S.pre.venc || 0, { suma: true, sinonimos: ['rutinas vencidas', 'preservaciones vencidas', 'preservacion vencida'] }), numero('prep', 'Rutinas de preservación pendientes', r => r.S.pre.pend || 0, { suma: true, sinonimos: ['rutinas pendientes', 'preservaciones pendientes'] }),
        ...[['ac1', 'AC1', 'cerrados', 'cerrar'], ['hc1', 'HC1', 'entregados', 'entregar']].flatMap(([k, c, ya, verbo]) => [numero(`${k}n`, `Total de ${c}`, r => r.S[k].n || 0, { suma: true, sinonimos: [`total de ${k}`, `${k} en total`] }), numero(`${k}ok`, `${c} ${ya}`, r => r.S[k].ok || 0, { suma: true, sinonimos: [`${k} ${ya}`, `${k} listos`, `${k} firmados`] }), numero(`${k}p`, `${c} pendientes`, r => (r.S[k].n || 0) - (r.S[k].ok || 0), { suma: true, sinonimos: [`${k} pendientes`, `${k} por ${verbo}`, `${k} faltan`, `${k} que faltan`, `${k} sin ${verbo}`, `${k} abiertos`, `faltan ${k}`] }), numero(`${k}v`, `${c} vencidos`, r => r.S[k].venc || 0, { suma: true, sinonimos: [`${k} vencidos`, `${k} atrasados`] })]),
        numero('dosp', 'Dossieres pendientes', r => (r.S.dos.n || 0) - (r.S.dos.ok || 0), { suma: true, sinonimos: ['dossieres pendientes', 'dossieres sin entregar', 'dossieres faltan'] }), numero('dosd', 'Dossieres devueltos', r => r.S.dos.dev || 0, { suma: true, sinonimos: ['dossieres devueltos'] }), numero('dosc', 'Dossieres en QA crítico', r => r.S.dos.crit || 0, { suma: true, sinonimos: ['dossieres criticos', 'qa critico'] }),
        numero('gara', 'Garantías abiertas', r => r.S.gar.ab || 0, { suma: true, sinonimos: ['garantias abiertas'] }), numero('garn', 'Garantías registradas', r => r.S.gar.n || 0, { suma: true }), numero('qaa', 'Hallazgos de QA abiertos', r => r.S.qa.ab || 0, { suma: true, sinonimos: ['hallazgos abiertos', 'hallazgos de qa', 'ncr abiertas'] }),
        ...ETAPAS.filter(s => !s.off).map(s => cat('e_' + s.k, `Etapa de ${s.c}`, r => EST[r.S[s.k].st] || EST.na, { valores: { [EST.bad]: ['bloqueada', 'en rojo', 'bloquea'], [EST.warn]: ['en curso'], [EST.ok]: ['lista'] } })),
      ], columnas: ['loc', 'ready', 'al', 'llega'], orden: { k: 'ready', dir: -1 }, ficha: irLoc, verEn: verLoc },
    { id: 'alertas', uno: 'alerta', varios: 'alertas', sinonimos: ['alerta', 'alertas'], filas: als, titulo: a => `${a.r.loc} · ${a.t}`,
      campos: [{ k: 'loc', nombre: 'Locación', tipo: 'cat', valor: a => a.r.loc }, cat('sev', 'Severidad', a => a.sev, { valores: { Bloquea: ['critica', 'criticas', 'bloquean', 'roja', 'rojas', 'rojo', 'graves'], 'Atención': ['atencion', 'leve', 'leves', 'amarilla', 'amarillas', 'amarillo'] } }), cat('cat', 'Etapa', a => a.cat, { sinonimos: ['categoria', 'etapa'] }), cat('fr', 'Frente', a => a.r.fr), { k: 't', nombre: 'Alerta', tipo: 'texto', valor: a => a.t }],
      columnas: ['loc', 'cat', 'sev', 't'], ficha: a => irEtapa(a.r, CAT_ETAPA[a.cat] || ''), verEn: f0 => { const f = filtrosDe(f0); return { ...ir({ tab: 'al' }, { q: f.loc || '', f: { alc: 'todas', ...(f.fr ? { fr: f.fr } : {}), ...(f.cat ? { cat: f.cat } : {}) } }), foco: false }; } },
    { id: 'aliados', uno: 'aliado de construcción', varios: 'aliados de construcción', sinonimos: ['aliado de construccion', 'aliados de construccion'], filas: D.tot.prog.aliados || [], titulo: a => a.al,
      campos: [cat('al', 'Aliado', a => a.al), { k: 'alcance', nombre: 'Alcance', tipo: 'texto', valor: a => a.alcance || '' }, numero('ejec', 'Ejecutado', a => Math.round(a.ejec * 100), { unidad: '%', sinonimos: ['avance'] }), numero('prog', 'Programado', a => Math.round(a.prog * 100), { unidad: '%' }), numero('dif', 'Diferencia', a => Math.round((a.ejec - a.prog) * 100), { unidad: 'puntos', sinonimos: ['atraso', 'diferencia', 'brecha'] }), fecha('fin', 'Fin del plan', a => a.fin, { sinonimos: ['fin', 'termina', 'acaba'] }), fecha('pron', 'Pronóstico', a => a.pron, { sinonimos: ['pronostico', 'entrega'] })],
      columnas: ['al', 'ejec', 'prog', 'pron'], ficha: () => ir({ tab: 'pg' }), verEn: () => ir({ tab: 'pg' }) },
  ];
}

const destinos = () => {
  const d = (nombres, texto, x) => ({ nombres, texto, ir: x });
  return [
    d(['ruta al arranque', 'ruta', 'matriz por locacion', 'matriz de locaciones', 'matriz', 'donde se traba', 'etapas por locacion'], 'Dónde se traba cada locación', ir({})),
    d(['alertas cruzadas', 'alertas', 'alertas por etapa', 'grafica de alertas'], 'Alertas', ir({ tab: 'al' })),
    d(['alertas por locacion', 'lista de alertas'], 'Alertas por locación', { ...ir({ tab: 'al' }), tabla: { id: 'ruta-al' }, foco: true }),
    d(['preparacion de la ruta del taladro'], 'Preparación por locación', ir({}, { col: 'ready', dir: 1 })),
    d(['programacion de la ruta', 'programacion', 'programacion de construccion y taladro', 'construccion y taladro', 'programacion de construccion', 'linea de tiempo', 'cronograma', 'gantt', 'linea de tiempo de la ruta', 'cronograma de la ruta', 'gantt de la ruta', 'entrega de construccion y ruta del taladro', 'avance de construccion por aliado', 'obra y taladro'], 'Obra y taladro', ir({ tab: 'pg', zoom: '2' })),
    d(['programacion en detalle', 'zoom de la programacion'], 'Obra y taladro, próximos 4 meses', ir({ tab: 'pg', zoom: '4' })),
    d(['ventana de preparacion por locacion', 'ventana de preparacion', 'ventanas de preparacion'], 'Ventana de preparación por locación', { ...ir({ tab: 'pg' }), tabla: { id: 'ruta-vt', col: 'dias', dir: 1 }, foco: true }),
    d(['reglas y fuentes', 'reglas de la ruta', 'fuentes de la ruta', 'como usar la ruta', 'rutina semanal'], 'Reglas y fuentes', irReglas()),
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
    ...['en que locaciones el taladro llega antes de que entregue construccion', 'donde llega el taladro primero que la entrega de construccion', 'a que clusteres llega el taladro sin que la obra este lista'].map(q => ({ q, espera: { valor: D.tot.cons.tarde, contiene: [tarde.loc] } })),
    ...['que locacion tiene rutinas de preservacion vencidas en la ruta', 'locaciones de la ruta con rutinas vencidas', 'en cuales locaciones de la ruta al arranque hay rutinas vencidas'].map(q => ({ q, espera: { valor: bad('pre') } })),
    ...['cuantos equipos han llegado a centauros', 'equipos recibidos en centauros', 'cuantos equipos llegaron a la estacion centauros'].map(q => ({ q, espera: { contiene: [`${num(cent.S.trk.ok)} de ${num(cent.S.trk.n)}`] } })),
    ...['muestrame las alertas cruzadas', 'quiero ver las alertas de la ruta al arranque'].map(q => ({ q, espera: { valor: al(() => true), destino: mx } })),
    ...['con que fecha de estaciones esta armada la ruta al arranque', 'que corte de estaciones usa la ruta al arranque', 'con que datos de estaciones esta hecha la ruta al arranque'].map(q => ({ q, espera: { contiene: ['Estaciones', fechaFuente(D.meta.fuentes[FUENTES.find(f => /estaciones/i.test(f[1]))[0]])] } })),
    { q: `quien construye ${tarde.loc}`, espera: { contiene: ['Construcción', tarde.loc] } },
    { q: 'cuantas locaciones ya entrego construccion y cuantas faltan', espera: { contiene: [`${num(D.locs.filter(r => r.S.cons.st !== 'na' && r.S.cons.done).length)} de`, num(D.locs.filter(r => r.S.cons.st !== 'na' && !r.S.cons.done).length)] } },
    { q: 'que locaciones no tienen alertas', espera: { valor: L.filter(r => !r.al.length).length } },
    { q: 'cuantos dossieres devueltos hay en la ruta al arranque', espera: { valor: D.tot.dos.dev } },
    { q: 'que aliado tiene mas locaciones', espera: { contiene: (([a, n]) => [a, String(n)])([...L.flatMap(r => r.S.cons.al || []).reduce((g, a) => g.set(a, (g.get(a) || 0) + 1), new Map())].sort((x, y) => y[1] - x[1])[0]) } },
    { q: 'cuales son las tres locaciones con mas alertas', espera: { filas: 3, contiene: [[...L].sort((a, b) => b.al.length - a.al.length)[0].al.length + ''] } },
    { q: 'que le falta?', antes: [`cuando entra el taladro a ${tarde.loc}`], espera: { contiene: [tarde.loc] } },
    { q: 'locaciones con ventana de menos de 15 dias', espera: { valor: de(r => r.vt.dias != null && r.vt.dias < 15).length } },
    { q: 'cuantas locaciones hay en la ruta al arranque y cuantas alertas', espera: { contiene: [num(L.length), num(al(() => true))] } },
    { q: 'cuantas alertas criticas y de atencion hay en la ruta al arranque', espera: { contiene: [num(al(a => a[0] === 'bad')), num(al(a => a[0] !== 'bad'))] } },
    { q: 'lleveme a las alertas cruzadas', espera: { destino: mx } },
    { q: 'abra la ventana de preparación por locación', espera: { destino: mx } },
    { q: 'muestreme las reglas y fuentes de la ruta', espera: { destino: mx } },
    { q: 'que le falta al CASE-9999 para arrancar', espera: { sinDatos: true } },
  ];
}

export default area({
  clave: 'ruta', nombre: TAB, sinonimos: ['ruta al arranque', 'avance de construccion', 'entrega de construccion', 'que le falta', 'falta para arrancar', 'arranque', 'arrancar', 'preparacion', 'alertas', 'alerta', 'ventana de preparacion', 'locacion', 'locaciones', 'matriz por locacion', 'linea de tiempo', 'llevar equipos', 'mandar equipos'],
  tablas, cifras, destinos, pruebas,
  especiales: [...ESPECIALES,
    // Un código de locación que no existe: se dice, con las más parecidas, en vez de responder por otra.
    { id: 'no-existe', puntaje: (q, t) => pideLoc(q) && !locsEn(q, mapa(t.D)).length && !/\bpozos?\b/.test(nor(q)) ? (/\b(ruta|arranque|arrancar|estado|preparacion|alertas?|falta|como (va|esta))\b/.test(nor(q)) && !/\b(ryc|panorama|taladro)\b/.test(nor(q)) ? .9 : .58) : 0,
      responde: (q, t) => { const D = t.D, d = (pideLoc(q).match(/\d+/) || [''])[0], ps = D.locs.filter(r => r.loc.includes(d.slice(0, 2)) && /^(CASE|CUMA)/.test(r.loc)).slice(0, 4).map(r => r.loc); return R(D, { t: `No tengo la locación «${pideLoc(q)}» en la ruta al arranque.`, sinDatos: true, mas: [ps.length ? `Las más parecidas: ${lst(ps)}.` : ''], sugerencias: ps.map(x => `¿Cómo va ${x}?`) }); } }],
  ejemplos: ['¿Qué le falta a CASE-0384 para arrancar?', 'Alertas por frente', '¿Qué locaciones no ha entregado construcción?', 'Compare CASE-0566 con CASE-0384', '¿Cuántos días de ventana tiene CASE-0391?', '¿Cómo se calcula la preparación?'],
});
