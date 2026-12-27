// Lo que el asistente sabe del tablero de Tracking: líneas de MR, órdenes de compra (ODB), materiales sin comprar, transferencias y cambios del corte.
// Las cifras salen de los mismos datos y funciones de `s/tracking.js`. Las piezas de arriba (texto, listas, comparaciones) las usan las cuatro áreas de Suministro.
import { h, num } from '../../util.js';
import { fechaCorta, diasEntre, masDias, plural, porc, suma, agrupar } from '../../comun.js';
import { hoyIso } from '../lenguaje.js';
import { ETAPAS, ET, FTE, OBE, CRIT, LL, SGF, notas, notasDe, sinComprar, transferencias } from '../../s/tracking.js';

// --- Piezas comunes de Suministro ------------------------------------------------------
export const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const VACIAS = new Set(('de del la el los las un una unos unas y e o u a al en con por para que cual cuales cuanto cuantos cuanta cuantas como cuando donde quien quienes es son esta estan este estos esta estas ese esa esos esas hay tiene tienen tenemos se me lo le les su sus mi si no ya mas menos muy todo todos toda todas hoy manana ahora '
  + 'dame deme digame diga muestre muestreme muestrame mostrar ver liste listame lista listado busque buscar necesito quiero saber favor porfa puede sobre entre desde hasta fue ser sido va van viene vienen llega llegan llegar llegada llegaron falta faltan estado estatus detalle informacion info ficha dato datos algun alguna cualquier otro otra tal asi cada segun llego llegado llegue recibio recibieron todavia aun siguen sigue queda quedan tambien ademas frente actual actualmente general pendiente pendientes proximo proxima proximos proximas fecha fechas dia dias semana mes ano').split(' '));
export const palabras = q => plano(q).split(/[^a-z0-9ñ/."-]+/).map(p => p.replace(/^[-."/]+|[-.]+$/g, '')).filter(Boolean);
export const utiles = (q, fuera = []) => palabras(q).filter(p => !VACIAS.has(p) && !fuera.includes(p) && (p.length > 2 || /\d/.test(p)));
// Raíz de una palabra: sin plural. Con ella se busca «válvulas» dentro de «VÁLVULA COMPUERTA».
export const raiz = p => p.length > 4 ? p.replace(/(?<=[lrndsz])es$|s$/, '') : p;
function dista(a, b, tope) {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; }
  return f[b.length];
}
// Se comparan por su sonido: «balbula» y «válvula», «sellos» y «cellos» son la misma palabra.
const SON = new Map(), suena = p => { let x = SON.get(p); if (x === undefined) SON.set(p, x = raiz(p).replace(/h/g, '').replace(/v/g, 'b').replace(/z|c(?=[ei])/g, 's').replace(/qu|k/g, 'c').replace(/ll/g, 'y').replace(/g(?=[ei])/g, 'j')); return x; };
export const parecida = (a, b) => { if (a === b || raiz(a) === raiz(b)) return true; if (!/^[a-zñ]+$/.test(a + b) || Math.min(a.length, b.length) < 5) return false; const x = suena(a), y = suena(b), t = a.length >= 9 ? 2 : 1; return x[0] === y[0] && dista(x, y, t) <= t; };
// Los valores de una lista que nombra la pregunta («hitachi» → HITACHI ENERGY COLOMBIA LTDA). Una palabra genérica sola no basta.
const GENERICAS = new Set('sas s.a.s s.a sa ltda cia colombia sociedad acciones equipos equipo controles suministros industrias industriales ingenieria ingenieros productos representaciones sistema sistemas casa valvula valvulas articulos vapor process management services soluciones business power oil gas supply modulo modulos electric energy automation inc electricos linea lineas obra control tecnica'.split(' '));
export function elige(q, valores) {
  const ps = palabras(q).filter(p => !VACIAS.has(p)); let mejor = 0, out = [];
  for (const v of valores) {
    if (!v) continue;
    const vs = palabras(v).filter(p => p.length > 2 && !VACIAS.has(p)), con = vs.filter(x => ps.some(p => parecida(p, x))), propias = con.filter(x => !GENERICAS.has(x));
    if (!propias.length && !(con.length > 1 && con.length === vs.filter(x => !/^(sas|ltda|s\.a.*)$/.test(x)).length)) continue;
    const p = propias.length * 10 + (con.length - propias.length) * 3 + con.length / vs.length;
    if (p > mejor + 1) { mejor = p; out = [v]; } else if (Math.abs(p - mejor) <= 1) { out.push(v); mejor = Math.max(p, mejor); }
  }
  return out;
}
export const modulosDe = q => [...new Set([...plano(q).matchAll(/\bm(?:odulos?)?\s*-?\s*([345])\b/g)].map(m => 'M' + m[1]).concat([...plano(q).matchAll(/\bmodulos?\s+([345])(?:\s*(?:y|e|,|con|vs|contra|o)\s*([345]))+/g)].flatMap(m => m[0].match(/[345]/g).map(x => 'M' + x))))];
// Locaciones: «case 610», «CASE-0610» y «CASE0610» son la misma.
export const locsDe = q => [...plano(q).matchAll(/\b(case|cuma|embrujo|embr|emb|cmo)[\s-]*0*(\d{1,4})\b/g)].map(m => { const p = m[1].startsWith('emb') ? 'emb' : m[1], n = +m[2]; return { p, n, texto: `${p === 'emb' ? 'EMBR' : p.toUpperCase()}-${String(n).padStart(4, '0')}`, re: new RegExp(`${p === 'emb' ? 'emb(?:r|rujo)?' : p}[\\s-]*0*${n}(?!\\d)`) }; });
export const quiere = (q, re) => re.test(plano(q));
// Un filtro con varios valores: una lista de la pantalla solo admite uno; la búsqueda usa el comienzo que comparten.
export const solo = v => Array.isArray(v) ? v.length === 1 ? v[0] : undefined : v;
export const comienzo = v => { if (!Array.isArray(v) || v.length < 2) return solo(v); let p = v[0]; for (const x of v) while (p && !plano(x).startsWith(plano(p))) p = p.slice(0, -1); p = p.replace(/[-\s\d.,/]+$/, ''); return p.length > 3 ? p : undefined; };
const texto1 = solo;
export const COMPARA = /\bcompar\w*|\bversus\b|\bvs\b|\bdiferencia (?:entre|de)\b|\bcontra\b/, DEFINE = /\bque (?:es|son|significa\w*|quiere decir)\b|\bsignific\w*|\bcomo se (?:calcula|mide|saca|cuenta|clasifica|define)\w*|\bcomo (?:calcula|saca|mide)n?\b|\bdefin\w+|\bexpli\w+|\bsigla\b|\bde donde sale\b/, CORTE = /\bcorte anterior\b|\bcambi(?:o|os|aron|ado)\b|\bvari(?:o|acion|aciones)\b|\bnovedades del corte\b|\bde un corte a(?:l)? otro\b|\bfrente al corte\b/;
// Respuesta: primero el dato, luego el detalle y hasta ocho renglones. `lista`: [{t, s, ficha}]. Las cadenas llegan sin escapar.
export function resp({ tablero, corte, dato, detalle = [], lista = [], total, valor, filas, destino, sugerencias, sinDatos }) {
  const ver = lista.slice(0, 8), n = total ?? lista.length, det = detalle.filter(Boolean), limpio = s => String(s ?? '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(correo no mostrado)');
  const html = `<p><b>${h(limpio(dato))}</b></p>${det.map(t => `<p>${h(limpio(t))}</p>`).join('')}${ver.length ? `<ul class="as-l">${ver.map(x => `<li><b>${h(limpio(x.t))}</b>${x.s ? `<small>${h(limpio(x.s))}</small>` : ''}</li>`).join('')}</ul>${n > ver.length ? `<p class="as-mas">${ver.length} de ${num(n)}</p>` : ''}` : ''}`;
  return { html, texto: limpio([dato, ...det, ...ver.map(x => [x.t, x.s].filter(Boolean).join(' · '))].join('\n')), valor, filas, fuente: { tablero, corte }, destino, sugerencias, sinDatos };
}
// Compara dos valores de un campo: medidas = [[nombre, filas => número, formato]].
export function enfrentar(a, b, medidas) {
  return medidas.map(([t, de, f = num]) => { const x = de(a.filas), y = de(b.filas); return x == null && y == null ? null : { t, s: `${a.nombre} ${x == null ? '—' : f(x)} · ${b.nombre} ${y == null ? '—' : f(y)}` }; }).filter(Boolean);
}
// Qué significa una sigla o un estado, o cómo se calcula una cifra. defs: [[expresión, respuesta, destino]].
export const definir = (defs, tablero, corte) => ({
  id: 'definicion',
  puntaje: q => { const s = plano(q); return DEFINE.test(s) && defs.some(d => d[0].test(s)) ? .95 : 0; },
  responde: (q, t) => { const s = plano(q), d = defs.find(x => x[0].test(s)); if (!d) return null; const x = typeof d[1] === 'function' ? d[1](t.D) : d[1]; return resp({ tablero, corte: corte(t.D), dato: x, destino: d[2] }); },
});
// «Quiero ver…», «muéstreme…», «abra…»: además de contestar, el asistente se mueve a la pantalla.
export const pideVer = q => /^\W*(?:(?:quiero|quisiera|necesito|deseo|puede|podria|por favor|me|nos)\s+)*(?:ver|veamos|mostrar\w*|muestr\w*|ensen\w*|abr\w*)\b/.test(plano(q));
// ¿Está abierto este tablero? (el motor lo calla cuando la frase trae una palabra de otro)
export const aquiAbierto = (t, k) => t.abierto === k || !!(t.c && (t.c.S ? t.c.S.tab : t.c.clave) === k);
// Preguntas con forma de consulta (agrupar, comparar con un número, negar, promediar, el que más…): las contesta la consulta general del motor sobre las tablas, así que los especiales que solo listan le ceden el paso.
const CONSULTA = /\bpromedio\b|\bsin ningun[oa]?\b|\b(?:que|cuales|cuant[oa]s) (?!asistenc|equipo|ods|items?|material|linea|odb|rutina|dias?)\w+(?: \d)? (?:no )?tienen\b|\bcada (?!un[oa]\b|vez\b)\w+|\bconcentran?\b|\bhay mas\b|\bla mitad\b|\bsum(?:a|an|ar) (?:de |el |la )|\btotal de\b|\bsegun\b|\bdistint[oa]s?\b|\bdiferentes\b|\bmayoria\b|\b(?:en|tienen?|con) cero\b|\breparten?\b|\brepartid[oa]s\b|\bpor (?!favor\b|que\b|cerrar|recibir|comprar|ejecutar|vencer|hacer|ciento|parte|llegar|entregar|debajo|encima|lo\b|las?\b|los\b|el\b)\w+|\bno (?:son|es|estan?|sean?|esten?|pertenecen)\b|\b(?:que|cual) (?:parte|porcentaje|proporcion)\b|\b(?:de|con|el|la|que|tienen?|registran?|acumulan?|suman?|llevan?) (?:el |la )?(?:mas|menos|mayor|menor)\b(?! de\b)/;
export const esConsulta = (q, t) => !!(t && t.comps && t.comps.length) || CONSULTA.test(plano(q));
// Envuelve los especiales de una lista: los nombrados valen 0 cuando la pregunta es una consulta.
export const ceden = (ids, xs) => xs.map(x => ids.includes(x.id) ? { ...x, puntaje: (qn, t) => esConsulta(t.q || qn, t) ? 0 : x.puntaje(qn, t) } : x);
// Umbrales en palabras: «por encima del 70 %», «menos de 90 días», «al menos 5».
export function umbralDe(q) {
  const m = /\b(mas de|por encima de|mayor(?:es)? (?:de|a|que)|supera\w*|pas(?:an|a|aron|o|ado) (?:ya )?de|arriba de|sobre|menos de|por debajo de|menor(?:es)? (?:de|a|que)|debajo de|al menos|minimo|como minimo|maximo|hasta)l? (?:el |los |las |un )?(\d+(?:[.,]\d+)?)/.exec(plano(q)); if (!m) return null;
  const n = +m[2].replace(',', '.'), t = m[1], op = /menos de|debajo|menor/.test(t) ? '<' : /maximo|hasta/.test(t) ? '<=' : /al menos|minimo/.test(t) ? '>=' : '>';
  return { n, op, texto: `${{ '<': 'por debajo del', '<=': 'hasta el', '>=': 'desde el', '>': 'por encima del' }[op]} ${num(n, n % 1 ? 1 : 0)}`, pasa: x => op === '<' ? x < n : op === '<=' ? x <= n : op === '>=' ? x >= n : x > n };
}
// Preguntas dobles: «cuántas hay y cuántas siguen abiertas», «en fabricación y en tránsito». Cada parte se contesta con su cifra.
// temas: [expresión, (ámbito, lo dicho) => [texto, valor, destino, detalle]], de lo más preciso a lo general. ambito(D, resto) lee los filtros en lo que no es tema.
const UNE = /\by\b|\be\b|\bo\b|,|;|\?|cuant|\bque (?:porcentaje|valor)\b/;
function temasDe(q, temas) {
  let s = ` ${plano(q)} `; const hay = [];
  for (const [re, da] of temas) { const m = s.match(re); if (!m) continue; hay.push({ da, i: m.index, f: m.index + m[0].length, dicho: m[0] }); s = s.replace(new RegExp(re.source, 'g'), x => '#'.repeat(x.length)); }
  hay.sort((x, y) => x.i - y.i);
  // «cuántas ODB de Hitachi están vencidas y cuántas vigentes»: el conteo general solo dice de qué se habla.
  const une = () => hay.slice(1).every((x, i) => UNE.test(s.slice(hay[i].f, x.i))); if (hay.length > 2 && !une() && /^(?:cuant|total|numero)/.test(hay[0].dicho.trim())) hay.shift();
  return { hay, junto: une(), resto: s.replace(/#+/g, ' ') };
}
export function dobles({ temas, ambito, puente, tablero, corte, mio, clave }) {
  // Tras una respuesta del mismo tablero («¿y cuántas vencidas?»), basta un tema; el filtro se hereda de la pregunta anterior.
  const sigue = (q, t) => !!(t.conv && t.conv.clave === clave && t.conv.q && /^\W*(?:y|e) /.test(plano(q)));
  const lee = (q, t) => { const D = t.D, x = temasDe(q, temas(D)), sg = sigue(q, t); if (x.hay.length < (sg ? 1 : 2) || !x.junto) return null; let A = ambito(D, x.resto); if (utiles(A.resto, puente).length) return null; if (sg && !A.txt) { const B = ambito(D, temasDe(t.conv.q, temas(D)).resto); if (B.txt) A = B; } return { ...x, A }; };
  return { id: 'partes',
    puntaje: (qn, t) => { const q = t.q || qn, s = plano(q); return !mio(s, t) && !sigue(q, t) || COMPARA.test(s) || /\bpor (?:modulo|proveedor|vendor|tipo|sistema|especialidad|mes|etapa|estado|cada)\b|\bcada\b|\bcorte (?:anterior|pasado)\b|\bmas\b (?!de\b)|\bque (?:es|significa)\b/.test(s) || !lee(q, t) ? 0 : 1.24; },
    responde: (q, t) => {
      const { hay, A } = lee(q, t), xs = hay.map(x => x.da(A, x.dicho, hay)).filter(Boolean); if (!xs.length) return null;
      const une = xs.map(x => x[0]).join(' · ');
      return resp({ tablero, corte: corte(t.D), dato: `${A.txt ? `${A.txt}: ` : ''}${A.txt ? une : une[0].toUpperCase() + une.slice(1)}.`, valor: xs[0][1], filas: xs.length, detalle: [...new Set(xs.map(x => x[3]).filter(Boolean))], destino: (xs.find(x => x[2]) || [])[2] });
    } };
}
const signo = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;
export const deltas = (a, b, f = num) => { const d = b - a; return Math.abs(d) < 1e-9 ? 'sin cambio' : `${d > 0 ? '+' : '−'}${f(Math.abs(d))}`; };

// --- Tracking --------------------------------------------------------------------------
const TAB = 'Tracking', SEC = 'suministro', CL = 'tracking';
const a = (tab, mas = {}) => ({ sec: SEC, tab: CL, e: { tab, ...(tab === 'odb' ? { alc: 'ab' } : {}), ...mas.e }, ...(mas.tabla ? { tabla: mas.tabla } : {}), ...(mas.ficha ? { ficha: mas.ficha } : {}), ...(mas.foco ? { foco: true } : {}) });
const r1 = n => Math.round(n * 10) / 10, r2 = n => Math.round(n * 100) / 100;
const uni = n => `${num(n)} unidades`;
const etO = o => (OBE.find(e => e[0] === o.est) || [0, o.est || 'Sin estado'])[1];
const tarde = o => o.ab && o.dv != null && o.dv < 0;
const desvio = n => n == null ? 'sin desviación registrada' : n < 0 ? `llega ${plural(-n, 'día', 'días')} después de lo requerido` : n > 0 ? `llega ${plural(n, 'día', 'días')} antes de lo requerido` : 'llega en la fecha requerida';
const renOdb = o => ({ t: `ODB ${o.odb} · ${o.tipo}`, s: `${o.prov} · ${o.mod} ${o.sp} · ${etO(o)} · requerida ${fechaCorta(o.f_req)} · proyectada ${fechaCorta(o.f_proy)}${o.dv == null ? '' : ` · ${signo(o.dv)} d`}`, ficha: { id: o.k, tipo: 'odb' } });
const porAtraso = os => [...os].sort((x, y) => (x.dv ?? 9e9) - (y.dv ?? 9e9));
const verOdb = (q, f = {}, alc = 'ab', col = 'dv', dir = 1) => a('odb', { e: { alc }, tabla: { id: 'trk-odb', q: q || '', f, col, dir } });
const provsDe = (D, q) => elige(plano(q).replace(/\btotal\b(?! equip)|\bproveedor(?:es)?\b|\b(?:los |las |el |un |unos )?variador(?:es)?\b(?! s\.?a)|\bcables?\b(?! de energia)|\bvalvulas?\b(?! s\.?a)/g, ' '), D._prov || (D._prov = [...new Set([...D.odb.map(o => o.prov), ...D.L.map(r => r.pv)].filter(Boolean))]));
const odbsDe = (D, q) => { const ns = plano(q).match(/\b\d{6,10}\b/g) || []; return D.odb.filter(o => ns.includes(String(o.odb))); };
const resumenL = rs => { const s = { tot: 0, sin: 0, con: 0, ali: 0, nsin: 0, ncon: 0, nali: 0, sgf: 0 }; for (const r of rs) { const q = r.q || 0; s.tot += q; s[r.fte] += q; s['n' + r.fte]++; if (r.gs === SGF) s.sgf += q; } return s; };
const mrs = rs => new Set(rs.map(r => r.mrk)).size;
const cobertura = rs => { const s = resumenL(rs); return s.tot ? 100 * (s.con + s.ali) / s.tot : null; };
const pc = n => `${num(n, 1)} %`;
const grupos = D => D._sin || (D._sin = sinComprar(D.L, D.hoy)), traslados = D => D._sbt || (D._sbt = transferencias(D.L));
const critN = k => (CRIT.find(z => z[0] === k) || [0, k])[1];

const DEFS = [
  [/\bsbt\b|transferencia|traslado/, 'SBT: transferencia de materiales entre proyectos o bodegas de Ecopetrol. En el tablero salen las que no se han recibido.', a('sin', { foco: true, tabla: { id: 'trk-c' } })],
  [/\bmr\b/, 'MR: requisición de materiales, el documento de ingeniería que pide el material. Se cuentan las MR distintas por módulo.', a('resumen')],
  [/\beta\b/, 'ETA: fecha de llegada, real si ya llegó o proyectada si está por llegar. «Llegada vencida» es una línea comprada, sin recibir, con esa fecha ya pasada.', a('resumen')],
  [/desviacion|\bdv\b|atraso|atrasad/, 'Desviación = fecha requerida por el proyecto − fecha proyectada, en días. Negativa: llega después de lo requerido (atrasada). Cero o positiva: llega a tiempo.', a('odb')],
  [/criticidad|critico|critica/, 'Criticidad de un material sin comprar, por los días que faltan para la fecha requerida: alta si ya venció, media si faltan 90 días o menos, baja si faltan más de 90. Sin fecha requerida queda aparte.', a('sin')],
  [/cobertura|comprado/, 'Cobertura = (cantidades con ODB o en tránsito + cantidades del aliado) ÷ total de cantidades en MR.', a('resumen')],
  [/planeacion py/, 'Planeación PY: sin solped ni compra, todavía en planeación del proyecto.', a('resumen', { tabla: { id: 'trk', f: { et: 'Planeación PY' } } })],
  [/planeacion pc/, 'Planeación PC: planeación precontractual, en proceso de contratación.', a('resumen', { tabla: { id: 'trk', f: { et: 'Planeación PC' } } })],
  [/planeacion aba/, 'Planeación ABA: en abastecimiento, antes de emitir la ODB.', a('resumen', { tabla: { id: 'trk', f: { et: 'Planeación ABA' } } })],
  [/en fabricacion/, 'En fabricación: la ODB ya está emitida y el proveedor fabrica el material.', a('resumen', { tabla: { id: 'trk', f: { et: 'En fabricación' } } })],
  [/en transito/, 'En tránsito: el proveedor ya despachó y el material no se ha recibido.', a('resumen', { tabla: { id: 'trk', f: { et: 'En tránsito' } } })],
  [/suma global/, 'Suma global fija del aliado: materiales que pone el aliado de construcción dentro de su ODS. No llevan ODB de Ecopetrol.', a('resumen', { tabla: { id: 'trk', f: { gs: SGF } } })],
  [/aliado/, 'Aliado de construcción: materiales que suministra el contratista (suma global fija o suministro). No llevan ODB de Ecopetrol y cuentan como comprados.', a('resumen', { tabla: { id: 'trk', f: { fte: 'ali' } } })],
  [/varias oc|repetid/, 'MR en varias OC: el mismo ítem de MR aparece con otra orden de compra o ítem de OC en el mismo archivo. Se cuenta y se marca.', a('resumen')],
  [/duplicad/, D => `Líneas duplicadas: misma MR, ítem, TAG, área, descripción, cantidad y OC en el mismo archivo. Se cuentan una sola vez; en este corte quedaron fuera ${num(D.dup)}.`, a('resumen')],
  [/pendiente (?:de )?cargue|cargue/, 'Pendiente cargue en SAP: la ODB ya se recibió y falta registrarla en SAP.', a('odb', { e: { alc: 'todas' }, tabla: { id: 'trk-odb', f: { est: 'RECIBIDA PEND. CARGUE SAP' } } })],
  [/vencid/, 'ODB vencida: pasó la fecha de entrega pactada y sigue abierta. Llegada vencida: la línea comprada tenía fecha de llegada anterior al corte y no se ha recibido.', a('odb', { tabla: { id: 'trk-odb', f: { est: 'VENCIDA' } } })],
  [/vigente/, 'ODB vigente: abierta y dentro de su fecha de entrega pactada.', a('odb', { tabla: { id: 'trk-odb', f: { est: 'VIGENTE' } } })],
  [/\bid\b|expediente|simbot/, 'ID de compra: número del expediente, ID de compra SIMBOT o SBT con que se tramita el material antes de tener ODB.', a('resumen')],
  [/expediting|seguimiento/, 'Avance de expediting: las notas de seguimiento que se escriben en cada ODB. El último seguimiento es la nota de fecha más reciente.', a('odb')],
  [/\bodb\b/, 'ODB: orden de compra. Una ODB está abierta si tiene líneas pendientes por recibir o si su estado no es cerrada ni cancelada.', a('odb')],
];


// Una ODB: la fecha si preguntan cuándo llega, las notas si preguntan por el seguimiento, sus líneas si preguntan qué trae.
function deOdb(os, q, D) {
  const o = os[0], ficha = a('odb', { e: { alc: 'todas' }, ficha: { id: o.k, tipo: 'odb' } }), base = { tablero: TAB, corte: D.corte, destino: ficha, filas: os.length };
  const otras = os.length > 1 ? `El mismo número está también en ${os.slice(1).map(x => `${x.mod} ${x.sp}`).join(' y ')}.` : '';
  const sug = [`¿Cuál es el último seguimiento de la ODB ${o.odb}?`, `¿Qué materiales trae la ODB ${o.odb}?`, `¿Qué otras ODB tiene ${o.prov}?`];
  if (quiere(q, /coment|seguimiento|novedad|histori|expediting|que (?:ha )?pas|avance|bitacora|nota/)) {
    const ns = notasDe(o.avance, D.hoy), n = notas(o.avance).length;
    return resp({ ...base, dato: ns.length ? `Último comentario de la ODB ${o.odb} (${o.prov}): ${ns[0].t.slice(0, 420)}` : `La ODB ${o.odb} de ${o.prov} no tiene comentarios de seguimiento.`, detalle: [avances(o), n > 1 ? `Tiene ${plural(n, 'comentario', 'comentarios')}, del más reciente al más antiguo:` : '', otras], lista: ns.length > 1 ? ns.slice(0, 6).map(x => ({ t: x.t.slice(0, 220) })) : [], total: n, valor: n, destino: a('odb', { e: { alc: 'todas' }, ficha: { id: o.k, tipo: 'com' } }), sugerencias: sug.slice(1) });
  }
  if (quiere(q, /que (?:trae|incluye|contiene|tiene|materiales|lineas|viene)|lineas|materiales|items/) && !quiere(q, /cuando/))
    return resp({ ...base, dato: `La ODB ${o.odb} de ${o.prov} tiene ${plural(o.lin.length, 'línea vigente', 'líneas vigentes')}, ${num(o.n_ab)} pendientes por recibir.`, detalle: [otras], lista: o.lin.map(r => ({ t: r.de || r.ti, s: `${num(r.q, 1)} ${r.u} · ${ET[r.gs] ? ET[r.gs][0] : r.gs} · MR ${r.mr} · llegada ${fechaCorta(r.eta)}` })), total: o.lin.length, valor: o.lin.length, sugerencias: [sug[0], sug[2]] });
  const cerrada = !o.ab, llega = cerrada ? `ya está ${etO(o).toLowerCase()}${o.f_proy ? `; llegó el ${fechaCorta(o.f_proy)}` : ''}` : o.f_proy ? `${o.f_proy < D.hoy ? `estaba proyectada para el ${fechaCorta(o.f_proy)} y sigue abierta` : `llega el ${fechaCorta(o.f_proy)}`}` : 'no tiene fecha proyectada de llegada';
  const det = `${o.tipo} · ${o.prov} · ${o.mod} ${o.sp} · ${etO(o)}`, s = plano(q);
  const av = (t, x) => x == null || x === '' ? `no tiene avance de ${t} registrado` : `va en ${typeof x === 'number' ? `${num(x)} %` : x} de ${t}`;
  const antes = [[/producci|fabricaci|\bfabricando|porcentaje/, av('fabricación', o.p_prod)], [/avance de ingenieria/, av('ingeniería', o.p_ing)], [/ensayo|pruebas?\b/, av('ensayos', o.p_ens)], [/proveedor|de quien|quien (?:la|lo)? ?(?:fabrica|suministra|entrega|vende)|vendor|fabricante/, `es de ${o.prov}`], [/\bestado\b|vencid|vigente|abierta|cerrada/, `está ${etO(o).toLowerCase()}`], [/atras|retras|desviacion|tarde/, o.dv == null ? 'no tiene desviación registrada' : desvio(o.dv)], [/requerid|requiere|necesita/, `se requiere el ${fechaCorta(o.f_req)}`], [/pactad|contractual/, `tiene entrega pactada el ${fechaCorta(o.f_ent)}`], [/\bmodulo\b|subproyecto/, `es de ${o.mod} ${o.sp}`], [/inspecci|liberad/, o.f_lib ? `se liberó el ${fechaCorta(o.f_lib)}` : o.insp ? `tiene inspección: ${o.insp}` : 'no tiene inspección registrada'], [/cuantas lineas|cuantos items/, `tiene ${plural(o.n, 'línea', 'líneas')}, ${num(o.n_ab)} por recibir`], [/\bvale\b|\bvalor\b|\bprecio\b|cuesta|\bplata\b/, 'no trae su valor en el tracking']].filter(x => x[0].test(s)).map(x => x[1]);
  if (antes.length) return resp({ ...base, dato: `La ODB ${o.odb} ${antes.join('; ')}${/cuando|llega|fecha|entrega/.test(s) ? `; ${llega}` : ''}.`, valor: /atras|retras|desviacion/.test(s) ? o.dv : o.f_proy || o.dv, detalle: [det, `Requerida ${fechaCorta(o.f_req)} · proyectada ${fechaCorta(o.f_proy)}${o.dv == null ? '' : ` · desviación ${signo(o.dv)} días`} · ${num(o.n_ab)} de ${plural(o.n, 'línea pendiente', 'líneas pendientes')}.`, otras], sugerencias: sug });
  return resp({ ...base, dato: `La ODB ${o.odb} ${llega}${cerrada || o.dv == null ? '' : ` (${desvio(o.dv)})`}.`, valor: o.f_proy || o.dv,
    detalle: [det, `Entrega pactada ${fechaCorta(o.f_ent)} · requerida ${fechaCorta(o.f_req)} · proyectada ${fechaCorta(o.f_proy)}${o.dv == null ? '' : ` · desviación ${signo(o.dv)} días`}.`, `${num(o.n_ab)} de ${plural(o.n, 'línea pendiente', 'líneas pendientes')}${o.insp ? ` · inspección: ${o.insp}` : ''}${o.f_lib ? ` · liberada ${fechaCorta(o.f_lib)}` : ''}.`, avances(o), o.avance ? `Último seguimiento: ${notasDe(o.avance, D.hoy)[0].t.slice(0, 260)}` : '', otras], sugerencias: sug });
}
const avances = o => { const xs = [['ingeniería', o.p_ing], ['compras', o.p_mat], ['fabricación', o.p_prod], ['ensayos', o.p_ens]].filter(z => z[1] != null && z[1] !== ''); return xs.length ? `Avance: ${xs.map(([t, v]) => `${t} ${typeof v === 'number' ? `${num(v)} %` : v}`).join(' · ')}.` : ''; };

// Lo que llega de un material, equipo, proveedor o locación.
const FUERA = 'odb orden ordenes compra compras equipo equipos material materiales proveedor proveedores tracking tablero vendor modulo cse linea lineas'.split(' ');
const LLEGA = /\bcuando\b.*\b(?:lleg|entreg|recib|vien|esta)\w*|\bllegada (?:de|del)\b|\bproxim[ao]s? (?:llegada|entrega)s?\b|\bfecha (?:de )?(?:llegada|entrega)\b|\bcuando me lleg\w*|\bya (?:me |nos |se )?(?:lleg|recibi)\w*|\bya esta\w* (?:aca|en sitio|recibid\w*)|\b(?:ha|han) llegado\b|\b(?:si|no) (?:llego|llegaron)\b/;
function hallar(D, q) {
  const mods = modulosDe(q), pv = provsDe(D, q), locs = locsDe(q), deProv = new Set(pv.flatMap(palabras));
  let ps = utiles(q, FUERA).filter(p => !/^m[345]$/.test(p) && !(mods.length && /^[345]$/.test(p)) && !/^cuando$/.test(p) && !(pv.length && [...deProv].some(x => parecida(x, p))));
  if (locs.length) ps = ps.filter(p => !/^(case|cuma|embr|embrujo|emb|cmo)/.test(p) && !locs.some(l => +p === l.n));
  const rz = ps.map(raiz), pasa = r => (!mods.length || mods.includes(r.m)) && (!pv.length || pv.includes(r.pv)) && locs.every(l => l.re.test(r.bq));
  let L = D.L.filter(r => pasa(r) && rz.every(p => r.bq.includes(p))), amplia = false;
  if (!L.length && rz.length) { L = D.L.filter(r => pasa(r) && rz.every(p => r.bq.includes(p) || plano(`${r.eq || ''} ${r.es} ${r.tp} ${r.sp}`).includes(p))); amplia = L.length > 0; }
  return { L, mods, pv, locs, ps, rz, amplia, vacio: !mods.length && !pv.length && !locs.length && !ps.length };
}
// Un TAG del tracking, escrito como sea: «E-HOUSE-CASE-0610-A», «e house case 0610 a».
const junta = s => plano(s).replace(/[^a-z0-9]/g, '');
function tagsDe(D, q) {
  const ix = D._tags || (D._tags = agrupar(D.L.filter(r => r.tag), r => junta(r.tag))), tz = plano(q).split(/[\s,;:¿?¡!()«»"]+/).filter(Boolean); let mejor = null;
  tz.forEach((_, i) => { for (let n = 1; n <= 6 && i + n <= tz.length; n++) { const j = junta(tz.slice(i, i + n).join('')); if (j.length >= 5 && /\d/.test(j) && /[a-z]/.test(j) && !/^(?:case|cuma|embr|embrujo|cmo)\d+$/.test(j) && ix.has(j) && (!mejor || j.length > mejor.length)) mejor = j; } });
  return mejor ? ix.get(mejor) : [];
}
function deTag(rs, D) {
  const orden = [...rs].sort((x, y) => (x.et === 'Recibido') - (y.et === 'Recibido') || (y.eta || '').localeCompare(x.eta || '')), r = orden[0], o = r.o, ll = r.fsap || r.eta;
  const est = x => x.et === 'Recibido' ? `recibido${x.fsap || x.eta ? ` el ${fechaCorta(x.fsap || x.eta)}` : ''}` : x.fte === 'sin' ? `sin comprar todavía (${x.et})${x.frq ? `; se requiere el ${fechaCorta(x.frq)}` : ''}` : `${x.et.toLowerCase()}${x.eta ? x.eta < D.hoy ? `; tenía llegada el ${fechaCorta(x.eta)} y no se ha recibido` : `; llega el ${fechaCorta(x.eta)}` : ', sin fecha de llegada'}`;
  return resp({ tablero: TAB, corte: D.corte, valor: ll || r.et, filas: rs.length, dato: `${r.tag}: ${est(r)}.`, detalle: [[r.pv, r.odb && `ODB ${r.odb}`, `MR ${r.mr}`, `${r.m} ${r.sp}`].filter(Boolean).join(' · '), String(r.de || r.ti || '').slice(0, 200)],
    lista: rs.length > 1 ? orden.map(x => ({ t: String(x.ti || x.de).slice(0, 110), s: `${est(x)} · ${x.pv || 'sin proveedor'}${x.odb ? ` · ODB ${x.odb}` : ''}` })) : [], destino: o ? a('odb', { e: { alc: 'todas' }, ficha: { id: o.k, tipo: 'odb' } }) : a('resumen', { foco: true, tabla: { id: 'trk', q: r.tag } }), sugerencias: r.odb ? [`¿Cuál es el último comentario de la ODB ${r.odb}?`] : [] });
}
const UMBG = /\b(proveedor(?:es)?|subproyectos?|modulos?|especialidad(?:es)?)\b.*\b(?:mas de|menos de|al menos|por encima de|por debajo de|minimo|maximo|mayor(?:es)? (?:a|de))\b/;
// El tipo de equipo que nombra la pregunta, como lo clasifica el tablero.
const TIPOEQ = [[/\btransformador|\btrafo/, 'Transformadores', 'transformador'], [/\bvariador/, 'Variadores', 'variador'], [/\bskids?\b|\be-?houses?\b/, 'Skids VFD/SUT y E-House', ''], [/\btableros electric|\bceldas?\b/, 'Tableros y celdas', '']];
const tipoEq = q => TIPOEQ.find(x => x[0].test(plano(q)));
// Lo que falta por llegar de algo (o de todo), separado en comprado y sin comprar.
const PALLEGA = /\bya (?:me |nos |se )?(?:lleg|recib)\w*|\b(?:ha|han) llegado\b|\bya est\w+ (?:aca|en sitio|recibid\w*)/g, FALTAN = /\bfalta\w* (?:por |de |que )?(?:lleg|recib|entreg)\w*|\bpor (?:llegar|recibir)\b|\bpendientes? (?:de|por) (?:llegar|recib\w*|entreg\w*|llegada)|\bfaltan\s*$|\b(?:no|sin) (?:se |me |nos )?(?:han? )?(?:lleg|recib)\w+/;
function deFaltan(q, D, t = {}) {
  if (t.conv && t.conv.clave === CL && t.conv.q && (/^\W*(?:y|e) /.test(plano(q)) || palabras(plano(q)).length <= 3 && !/linea|material|todo/.test(plano(q))) && !utiles(plano(q).replace(new RegExp(FALTAN.source, 'g'), ' ').replace(/\bcuant[oa]s?\b|\blineas?\b|\bmateriales?\b/g, ' ')).length && !modulosDe(q).length && !locsDe(q).length) q = `${q.replace(/^\W*(?:y|e) /i, '')} ${plano(t.conv.q).replace(new RegExp(FALTAN.source, 'g'), ' ').replace(/\b(?:falta\w*|sin|por|no|se) (?:han )?compra\w*|\bcompra\w*|\b(?:cuant[oa]s?|que|cuales|hay|estan?|en|fabricacion|transito|planeacion|recibid[oa]s?|lineas?|materiales)\b/g, ' ')}`;
  const s0 = plano(q), soloCom = /\b(?:comprad[oa]s?|compraron|con odb)\b/.test(s0) && !/sin compr|no .*comprad/.test(s0), z = s0.replace(new RegExp(FALTAN.source, 'g'), ' ').replace(PALLEGA, ' ').replace(/\b(?:comprad[oa]s?|compraron|pero|aunque|falta\w*|todavia|aun)\b/g, ' '), te = tipoEq(z), H = hallar(D, te ? z.replace(new RegExp(`${te[0].source}\\w*`, 'g'), ' ') : z), L = te ? H.L.filter(r => r.eq === te[1]) : H.L;
  const pen = L.filter(r => r.et !== 'Recibido'), com = pen.filter(r => r.fte !== 'sin'), sin = pen.length - com.length, que = [te && te[1].toLowerCase(), H.ps.join(' '), H.pv.length === 1 && H.pv[0], H.locs.map(l => l.texto).join(' y '), H.mods.join(' y ')].filter(Boolean).join(' · '), base = { tablero: TAB, corte: D.corte };
  const dest = a('resumen', { foco: true, tabla: { id: 'trk', q: [te && te[2], ...(H.amplia ? [] : H.rz), ...H.locs.map(l => l.p === 'emb' ? 'emb' : String(l.n).padStart(4, '0'))].filter(Boolean).join(' '), f: { ...(H.mods.length === 1 ? { m: H.mods[0] } : {}), ...(H.pv.length === 1 ? { pv: H.pv[0] } : {}) }, col: 'eta', dir: -1 } });
  if (!L.length) return resp({ ...base, sinDatos: true, valor: 0, filas: 0, dato: `No tengo en el tracking nada que coincida con «${que}».`, destino: a('resumen') });
  if (!pen.length) return resp({ ...base, valor: 0, filas: 0, dato: `No falta nada por llegar${que ? ` de ${que}` : ''}: las ${plural(L.length, 'línea', 'líneas')} ya se recibieron.`, destino: dest });
  const et = ['En fabricación', 'En tránsito'].map(e => [e, com.filter(r => r.et === e).length]).filter(x => x[1]), prox = com.filter(r => r.eta && r.eta >= D.hoy).sort((x, y) => x.eta < y.eta ? -1 : 1), ven = com.filter(r => r.lli === 0).length;
  return resp({ ...base, valor: soloCom ? com.length : pen.length, filas: soloCom ? com.length : pen.length, total: com.length || pen.length, destino: dest, dato: soloCom ? `${plural(com.length, 'línea ya comprada no ha llegado', 'líneas ya compradas no han llegado')}${que ? ` de ${que}` : ''}${et.length ? `: ${et.map(([e, n]) => `${e.toLowerCase()} ${num(n)}`).join(' · ')}` : ''}.` : `Faltan por llegar ${plural(pen.length, 'línea', 'líneas')}${que ? ` de ${que}` : ''}: ${num(com.length)} ya ${com.length === 1 ? 'comprada' : 'compradas'}${et.length ? ` (${et.map(([e, n]) => `${e.toLowerCase()} ${num(n)}`).join(' · ')})` : ''} y ${num(sin)} sin comprar.`,
    detalle: [`Son ${uni(suma(pen, r => r.q || 0))}; ${num(L.length - pen.length)} de ${plural(L.length, 'línea', 'líneas')} ya se recibieron.`, prox[0] ? `Lo próximo llega el ${fechaCorta(prox[0].eta)}.` : '', ven ? `${plural(ven, 'línea tiene', 'líneas tienen')} la llegada vencida.` : ''],
    lista: (com.length ? [...prox, ...com.filter(r => !prox.includes(r))] : pen).map(r => ({ t: String(r.ti || r.de).slice(0, 110), s: `${r.et} · ${r.eta ? `llegada ${fechaCorta(r.eta)}` : r.frq ? `requerida ${fechaCorta(r.frq)}` : 'sin fecha'}${r.odb ? ` · ODB ${r.odb} · ${r.pv}` : ''} · ${r.m} ${r.sp}`, ficha: r.o ? { id: r.o.k, tipo: 'odb' } : null })), sugerencias: ['¿Qué ODB están atrasadas?'] });
}
function deLlegada(q, D) {
  const te = tipoEq(q), H = hallar(D, q);
  if (/\bya\b|\bha\w* llegado/.test(plano(q)) && (H.L.length > 6 || te && H.vacio) && new Set(H.L.map(r => r.et === 'Recibido')).size > 1) return deFaltan(q, D);
  if (H.vacio) H.L = D.L;
  const que = [H.ps.join(' '), H.pv.length === 1 ? H.pv[0] : '', H.locs.map(l => l.texto).join(' y '), H.mods.join(' y ')].filter(Boolean).join(' · ') || 'todo el tracking';
  if (!H.L.length) return resp({ tablero: TAB, corte: D.corte, sinDatos: true, valor: 0, filas: 0, dato: `No tengo en el tracking nada que coincida con «${que}».`, detalle: ['Pruebe con el número de la ODB, el TAG, la MR o una palabra de la descripción.'], destino: a('resumen') });
  const pen = H.L.filter(r => r.et !== 'Recibido'), comp = pen.filter(r => r.fte !== 'sin'), sinC = pen.filter(r => r.fte === 'sin');
  const g = [...agrupar(comp, r => r.o ? r.o.k : `x${r.m}|${r.mr}`)].map(([, rs]) => { const o = rs[0].o, f = rs.map(r => r.eta).filter(Boolean).sort()[0] || (o && o.f_proy) || ''; return { o, rs, f }; }).sort((x, y) => (x.f || '9') < (y.f || '9') ? -1 : 1);
  const venc = g.filter(x => x.f && x.f < D.hoy), prox = g.filter(x => x.f && x.f >= D.hoy), sf = g.filter(x => !x.f), nom = x => x.o ? `ODB ${x.o.odb} · ${x.o.prov}` : `MR ${x.rs[0].mr}`;
  const f = { ...(H.mods.length === 1 ? { m: H.mods[0] } : {}), ...(H.pv.length === 1 ? { pv: H.pv[0] } : {}), ...(comp.length && !sinC.length ? {} : {}) };
  const destino = g.length === 1 && g[0].o ? a('odb', { e: { alc: 'todas' }, ficha: { id: g[0].o.k, tipo: 'odb' } }) : a('resumen', { foco: true, tabla: { id: 'trk', q: H.amplia ? '' : [...H.rz, ...H.locs.map(l => l.p === 'emb' ? 'emb' : String(l.n).padStart(4, '0'))].join(' '), f, col: 'eta', dir: -1 } });
  const base = { tablero: TAB, corte: D.corte, destino };
  if (!pen.length) { const u = H.L.map(r => r.fsap || r.eta).filter(Boolean).sort().pop(); return resp({ ...base, dato: `${que}: ya se recibió todo (${plural(H.L.length, 'línea', 'líneas')}).`, detalle: [u ? `Lo último llegó el ${fechaCorta(u)}.` : ''], valor: u || '', filas: 0 }); }
  const lista = [...prox, ...venc, ...sf].map(x => ({ t: `${x.f ? `${fechaCorta(x.f)}${x.f < D.hoy ? ' (vencida)' : ''}` : 'Sin fecha'} · ${x.rs[0].ti || x.rs[0].de}`, s: `${nom(x)} · ${x.rs[0].m} ${x.rs[0].sp} · ${plural(x.rs.length, 'línea', 'líneas')}${x.o && x.o.dv != null ? ` · ${desvio(x.o.dv)}` : ''}`, ficha: x.o ? { id: x.o.k, tipo: 'odb' } : null }));
  const p = prox[0] || venc[0];
  const dato = !g.length ? `${que}: todavía no se ha comprado (${plural(sinC.length, 'línea', 'líneas')} en planeación), así que no tiene fecha de llegada.`
    : p ? prox[0] ? `${g.length === 1 ? `${que}: llega` : `${que}: lo próximo llega`} el ${fechaCorta(p.f)}, en ${plural(diasEntre(D.hoy, p.f), 'día', 'días')} (${nom(p)}).` : `${que}: tenía llegada el ${fechaCorta(p.f)} y no se ha recibido (${nom(p)}).` : `${que}: está comprado, pero no tiene fecha de llegada.`;
  const req = sinC.map(r => r.frq).filter(Boolean).sort()[0];
  return resp({ ...base, dato, valor: p ? p.f : '', filas: g.length, lista: g.length > 1 ? lista : [], total: g.length,
    detalle: [g.length > 1 ? `${plural(g.length, 'compra', 'compras')} por llegar${venc.length ? `, ${num(venc.length)} con la fecha ya vencida` : ''}.` : g.length ? lista[0].s : '', sinC.length ? `Además hay ${plural(sinC.length, 'línea', 'líneas')} sin comprar${req ? `; la primera se requiere el ${fechaCorta(req)}` : ''}.` : ''],
    sugerencias: g[0] && g[0].o ? [`¿Qué pasa con la ODB ${g[0].o.odb}?`] : [] });
}
// Un proveedor: sus ODB abiertas, atrasadas y lo próximo que entrega.
function deProveedor(D, q) {
  const pv = provsDe(D, q), os = D.odb.filter(o => pv.includes(o.prov)), ab = porAtraso(os.filter(o => o.ab)), at = ab.filter(tarde), ve = ab.filter(o => o.est === 'VENCIDA'), soloT = quiere(q, /atrasad|retras|tarde|demorad/), soloV = quiere(q, /vencid/), xs = soloT ? at : soloV ? ve : ab;
  const px = ab.filter(o => o.f_proy && o.f_proy >= D.hoy).sort((x, y) => x.f_proy < y.f_proy ? -1 : 1)[0], nom = pv.length === 1 ? pv[0] : pv.join(' y ');
  return resp({ tablero: TAB, corte: D.corte, valor: xs.length, filas: xs.length, dato: xs.length ? `${nom} tiene ${plural(xs.length, soloT ? 'ODB atrasada' : soloV ? 'ODB vencida' : 'ODB abierta', soloT ? 'ODB atrasadas' : soloV ? 'ODB vencidas' : 'ODB abiertas')}.` : `${nom} no tiene ODB ${soloT ? 'atrasadas' : soloV ? 'vencidas' : 'abiertas'}.`,
    detalle: [`De ${plural(os.length, 'ODB', 'ODB')} en total: ${num(ab.length)} abiertas, ${num(ve.length)} vencidas y ${num(at.length)} que llegan después de lo requerido.`, px ? `Próxima llegada: ${fechaCorta(px.f_proy)}, ODB ${px.odb} (${px.tipo}).` : ''], lista: xs.map(renOdb), total: xs.length,
    destino: pv.length === 1 ? { ...a('odb', { e: { alc: ab.length ? 'ab' : 'todas' } }), tabla: { id: 'trk', f: { pv: pv[0] } } } : verOdb(utiles(q, FUERA)[0]), sugerencias: [`¿Cuándo llega lo próximo de ${pv[0]}?`, '¿Cuántas ODB atrasadas hay por proveedor?'] });
}
const MED = [['Líneas', rs => rs.length], ['MR', mrs], ['Comprado (cantidades)', cobertura, pc], ['Recibido (líneas)', rs => rs.length ? 100 * rs.filter(r => r.et === 'Recibido').length / rs.length : null, pc], ['Líneas sin comprar', rs => rs.filter(r => r.fte === 'sin').length], ['En fabricación', rs => rs.filter(r => r.et === 'En fabricación').length], ['En tránsito', rs => rs.filter(r => r.et === 'En tránsito').length],
  ['Llegada vencida', rs => rs.filter(r => r.lli === 0).length], ['ODB abiertas', rs => new Set(rs.filter(r => r.o && r.o.ab).map(r => r.o)).size], ['ODB atrasadas', rs => new Set(rs.filter(r => r.o && tarde(r.o)).map(r => r.o)).size]];
function dePorCobertura(q, D) {
  const ms = modulosDe(q), [que, k] = quiere(q, /especialidad|disciplina/) ? ['especialidad', 'es'] : quiere(q, /subproyecto/) ? ['subproyecto', 'sp'] : ['módulo', 'm'], rs = ms.length ? D.L.filter(r => ms.includes(r.m)) : D.L, s = resumenL(rs), g = [...agrupar(rs, r => r[k])].map(([x, l]) => [x, l, cobertura(l), resumenL(l)]).sort((x, y) => (y[2] ?? -1) - (x[2] ?? -1));
  const sq = plano(q), um = umbralDe(q), menos = /\b(?:menos|menor|peor|mas baj\w*|mas atras\w*)\b/.test(sq), gg = g.filter(x => x[2] != null), w = menos ? gg[gg.length - 1] : gg[0], renG = ([x, l, c, z]) => ({ t: `${x || 'Sin dato'}: ${pc(c)}`, s: `${num(z.con + z.ali)} de ${uni(z.tot)} · ${plural(l.length, 'línea', 'líneas')}` });
  if (um) { const xs = gg.filter(x => um.pasa(x[2])); return resp({ tablero: TAB, corte: D.corte, valor: xs.length, filas: xs.length, total: xs.length, dato: xs.length ? `${plural(xs.length, que, que.endsWith('d') ? `${que}es` : `${que}s`)} ${xs.length === 1 ? 'tiene' : 'tienen'} la cobertura ${um.texto} %.` : `Ninguno tiene la cobertura ${um.texto} %.`, detalle: [w ? `El ${menos ? 'menor' : 'mayor'} es ${w[0]}, con ${pc(w[2])}.` : ''], lista: (menos ? [...xs].reverse() : xs).map(renG), destino: a('resumen') }); }
  if (w && /\b(?:que|cual)\b.*\b(?:mas|menos|mayor|menor|mejor|peor)\b/.test(sq)) return resp({ tablero: TAB, corte: D.corte, valor: r2(w[2]), filas: gg.length, total: gg.length, dato: `${w[0]} es ${que === 'especialidad' ? 'la' : 'el'} ${que} con ${menos ? 'menor' : 'mayor'} cobertura de compra: ${num(w[2], 2)} %.`, lista: (menos ? [...gg].reverse() : gg).map(renG), destino: a('resumen') });
  return resp({ tablero: TAB, corte: D.corte, valor: r2(cobertura(rs)), filas: rs.length, total: g.length, dato: `La cobertura de materiales comprados${ms.length ? ` de ${ms.join(' y ')}` : ''} es del ${num(cobertura(rs), 2)} %: ${num(s.con + s.ali)} de ${uni(s.tot)}.`, detalle: [`Con ODB ${num(s.con)} · del aliado ${num(s.ali)} · sin comprar ${num(s.sin)}.`], lista: g.length > 1 ? g.map(([x, l, c, z]) => ({ t: `${x || 'Sin dato'}: ${c == null ? '—' : pc(c)}`, s: `${num(z.con + z.ali)} de ${uni(z.tot)} · ${plural(l.length, 'línea', 'líneas')}` })) : [], destino: a('resumen', { tabla: { id: 'trk', f: ms.length === 1 ? { m: ms[0] } : {} } }) });
}
function parDe(D, q) {
  const m = modulosDe(q); if (m.length > 1) return { k: 'm', v: m.slice(0, 2) };
  for (const k of ['pv', 'sp', 'es']) {   // cada lado de la comparación, por separado
    const lados = plano(q).replace(/^.*?\b(?:compar\w*|diferencia entre|diferencia de)\b/, '').split(/\s(?:vs|versus|contra|con|y|e)\s/).map(s => elige(s, [...new Set(D.L.map(r => r[k]).filter(Boolean))])[0]).filter(Boolean);
    if (new Set(lados).size > 1) return { k, v: [...new Set(lados)].slice(0, 2) };
  }
  return null;
}
// Cambios frente al corte anterior.
const MOVS = [[/recib|llegaron/, 0], [/\bcompr(?!as?\b)/, 1], [/avanz/, 2], [/retroced/, 3], [/mas tarde|corri|aplaz|atras|retras/, 4], [/adelant/, 5], [/subproyecto|renombr/, 6], [/nuev|entraron/, 7], [/ya no|desapare|salieron|quitaron|elimin/, 8]];
const INDIC = [[/comprad/, 2], [/% recib|porcentaje de recib|porcentaje recib/, 3], [/sin compra|planeacion/, 4], [/fabricacion/, 5], [/transito/, 6], [/recibid/, 7], [/vencid/, 8], [/odb/, 9], [/alerta/, 10], [/\bmr\b/, 1], [/lineas vigentes|cuantas lineas/, 0]];
function deCambios(q, D) {
  const C = D.cmp, s = plano(q), base = { tablero: TAB, corte: D.corte, destino: a('cambios') };
  if (!C) return resp({ ...base, sinDatos: true, dato: 'El tablero no trae un corte anterior para comparar.' });
  const val = (n, u) => u ? pc(n) : num(n), ren = ([t, x, y, , , u]) => ({ t, s: `${val(x, u)} → ${val(y, u)} (${deltas(u ? r1(x) : x, u ? r1(y) : y, n => u ? `${num(n, 1)} pp` : num(n))})` });
  const ms = /pasaron|cambiaron|se (?:les? )?(?:han? )?(?:compr\w*|recibi\w*|corri\w*|adelant\w*|aplaz\w*)|llegaron|avanzaron|retrocedieron|nuev[oa]s|entraron|ya no|desaparec|salieron|movimiento|(?:desde|en) (?:el|este) (?:\w+ )?corte/.test(s) ? MOVS.filter(x => x[0].test(s)) : [], m = ms[0];
  const cual = ([x, p]) => { const r = x || p; return { t: r.ti || r.de, s: `${r.mr} · ${r.m} ${r.sp} · ${r.et}${r.odb ? ` · ODB ${r.odb}` : ''}` }; };
  if (ms.length > 1) { const ns = ms.map(x => C.mov[x[1]]).sort((x, y) => s.search(MOVS[C.mov.indexOf(x)][0]) - s.search(MOVS[C.mov.indexOf(y)][0])); return resp({ ...base, dato: `Desde el corte anterior, entre el ${fechaCorta(C.ant)} y el ${fechaCorta(C.act)}: ${ns.map(x => `${x[1][0].toLowerCase()}${x[1].slice(1)}: ${num(x[3].length)}`).join(' · ')}.`, valor: ns[0][3].length, filas: suma(ns, x => x[3].length), lista: ns.flatMap(x => x[3].slice(0, 3).map(y => ({ ...cual(y), t: `${x[0]}: ${cual(y).t}` }))), total: suma(ns, x => x[3].length), sugerencias: ['¿Qué cambió en el tracking frente al corte anterior?'] }); }
  if (m) { const [t, largo, , ps] = C.mov[m[1]]; return resp({ ...base, dato: `${largo}: ${plural(ps.length, 'línea', 'líneas')} desde el corte anterior, entre el ${fechaCorta(C.ant)} y el ${fechaCorta(C.act)}.`, valor: ps.length, filas: ps.length, total: ps.length,
    lista: ps.map(([x, p]) => { const r = x || p; return { t: r.ti || r.de, s: `${r.mr} · ${r.m} ${r.sp}${x && p && p.et !== x.et ? ` · ${p.et} → ${x.et}` : ` · ${r.et}`}${x && p && p.eta !== x.eta && x.eta ? ` · llegada ${fechaCorta(p.eta)} → ${fechaCorta(x.eta)}` : ''}${r.odb ? ` · ODB ${r.odb}` : ''}` }; }), destino: ps.length ? a('cambios', { ficha: { id: m[1], tipo: 'mov' } }) : a('cambios'), sugerencias: ['¿Qué cambió en el tracking frente al corte anterior?'].filter(() => t) }); }
  const is = INDIC.filter(x => x[0].test(s)), i = is[0];
  if (is.length > 1 && /\by\b|,/.test(s)) return resp({ ...base, dato: `Del corte ${fechaCorta(C.ant)} al ${fechaCorta(C.act)}: ${is.map(x => `${C.filas[x[1]][0].toLowerCase()} ${ren(C.filas[x[1]]).s}`).join(' · ')}.`, valor: C.filas[i[1]][2] - C.filas[i[1]][1], filas: is.length });
  if (i) { const f = C.filas[i[1]], x = ren(f); return resp({ ...base, dato: `${f[0]}: ${x.s}.`, detalle: [`Del corte ${fechaCorta(C.ant)} al ${fechaCorta(C.act)}.`], valor: f[5] ? r1(r1(f[2]) - r1(f[1])) : f[2] - f[1] }); }
  const mov = C.mov.filter(x => x[3].length);
  return resp({ ...base, dato: `Del ${fechaCorta(C.ant)} al ${fechaCorta(C.act)}: ${mov.length ? mov.map(x => `${x[0].toLowerCase()} ${num(x[3].length)}`).join(' · ') : 'sin movimientos'}.`, lista: C.filas.map(ren), total: C.filas.length, valor: mov.length, sugerencias: ['¿Cuántas líneas pasaron a recibido?', '¿A cuántas se les corrió la llegada?'] });
}

// Los temas de una pregunta doble y las líneas u ODB que cuentan, con el módulo, el proveedor, la locación o el tipo de equipo que se diga.
const ESPE = [[/\belectric[oa]s?\b(?! importados)/, r => plano(r.es).startsWith('electric'), 'Eléctrica'], [/\binstrument\w+(?: y control)?\b/, r => /inst/.test(plano(r.es)), 'Instrumentación y control'], [/\bmecanic[oa]s?\b/, r => plano(r.es).startsWith('mec'), 'Mecánica'], [/\bciviles\b|\bcivil\b/, r => plano(r.es).startsWith('civil'), 'Civil']];
function ambitoT(D, q0) {
  const esp = ESPE.find(x => x[0].test(plano(q0)) && D.L.some(x[1])), q = esp ? plano(q0).replace(new RegExp(`(?:\\b(?:de |la |especialidad |material )*)?${esp[0].source}`, 'g'), ' ') : q0;
  const ms = modulosDe(q), pv = provsDe(D, q), ls = locsDe(q), te = tipoEq(q); let L = D.L.filter(r => (!ms.length || ms.includes(r.m)) && (!pv.length || pv.includes(r.pv)) && ls.every(l => l.re.test(r.bq)) && (!te || r.eq === te[1]) && (!esp || esp[1](r))); const dp = pv.flatMap(palabras);
  let resto = plano(q).replace(/\bm(?:odulos?)?\s*-?\s*[345]\b/g, ' ').replace(/\b(?:case|cuma|embrujo|embr|emb|cmo)[\s-]*0*\d{1,4}\b/g, ' '); if (te) resto = resto.replace(new RegExp(`${te[0].source}\\w*`, 'g'), ' '); if (dp.length) resto = palabras(resto).filter(p => !dp.some(x => parecida(x, p))).join(' ');
  // «cuántas válvulas faltan por comprar y cuántas por llegar»: el material que se nombra también acota.
  const mat = utiles(resto, PUENTE).filter(p => p.length > 3); let dMat = ''; if (mat.length && mat.length < 4) { const H = hallar(D, mat.join(' ')), X = new Set(H.L); if (H.ps.length && H.L.length && !H.amplia && H.L.length < D.L.length) { L = L.filter(r => X.has(r)); dMat = H.ps.join(' '); resto = ''; } }
  const de = new Set(L), O = L.length === D.L.length ? D.odb : D.odb.filter(o => (!ms.length || ms.includes(o.mod)) && (!pv.length || pv.includes(o.prov)) && (!ls.length && !te && !dMat && !esp || o.lin.some(r => de.has(r))));
  return { L, O, D, resto, txt: [te && te[1], dMat, esp && esp[2], pv.join(' y '), ls.map(l => l.texto).join(' y '), ms.join(' y ')].filter(Boolean).join(' · ') };
}
const PUENTE = 'porcentaje cuanto cuanta total parte linea lineas proveedor proveedores compra compras orden ordenes odb esta estan sigue siguen comprar falta faltan tracking suministro'.split(' ');
const lin = n => plural(n, 'línea', 'líneas'), temaL = (re, nom, f, dest) => [re, A => { const n = A.L.filter(f).length; return [`${nom} ${lin(n)}`, n, dest]; }], temaO = (re, nom, f, dest) => [re, A => { const n = A.O.filter(f).length; return [`${num(n)} ODB ${nom}`, n, dest]; }];
const verEt = et => a('resumen', { foco: true, tabla: { id: 'trk', f: { et } } });
const TEMAS = [
  temaL(/(?:llegadas?|etas?|lineas?) (?:ya )?vencidas?/, 'con la llegada vencida', r => r.lli === 0, a('resumen', { foco: true, tabla: { id: 'trk', f: { venc: true } } })),
  temaL(/sin (?:comprar|odb|compra|orden de compra)\b|por comprar\b|falta\w* comprar|no (?:se )?(?:han?|esta\w*) comprad\w*/, 'sin comprar', r => r.fte === 'sin', a('resumen', { foco: true, tabla: { id: 'trk', f: { fte: 'sin' } } })),
  temaL(new RegExp(FALTAN.source), 'por llegar', r => r.et !== 'Recibido', a('resumen')),
  temaL(/(?:en |se estan |estan )?fabric\w+/, 'en fabricación', r => r.et === 'En fabricación', verEt('En fabricación')), temaL(/(?:en )?transito|en camino|despachad\w*/, 'en tránsito', r => r.et === 'En tránsito', verEt('En tránsito')), temaL(/(?:en )?planeacion/, 'en planeación', r => /^Planeación/.test(r.et), a('resumen', { foco: true, tabla: { id: 'trk', f: { fte: 'sin' } } })),
  [/(?:ya )?(?:se )?(?:han? )?(?:recibid\w*|recibio|recibieron|llegado|llegaron|llego)\b/, A => { const n = A.L.filter(r => r.et === 'Recibido').length; return [`recibidas ${lin(n)} (${porc(n, A.L.length, 1)})`, n, verEt('Recibido')]; }],
  [/comprad\w*|compraron|cobertura/, A => { const n = A.L.filter(r => r.fte !== 'sin').length; return [`comprado el ${num(cobertura(A.L) || 0, 2)} % de las cantidades (${porc(n, A.L.length, 1)} de las líneas: ${num(n)})`, r2(cobertura(A.L) || 0), a('resumen'), 'Comprado = con ODB, en tránsito, recibido o a cargo del aliado.']; }],
  temaL(/(?:del )?aliado/, 'del aliado', r => r.fte === 'ali', a('resumen', { foco: true, tabla: { id: 'trk', f: { fte: 'ali' } } })),
  [/criticidad alta|critic\w+/, A => { const g = sinComprar(A.L, A.D.hoy).filter(x => x.c === 'alta').length; return [`${plural(g, 'material', 'materiales')} con criticidad alta`, g, a('sin')]; }],
  temaO(/(?:pendientes? (?:de|por) )?carg(?:ue|ar)(?: en sap)?/, 'pendientes de cargue en SAP', o => o.est === 'RECIBIDA PEND. CARGUE SAP', a('odb', { e: { alc: 'todas' } })),
  [/abiert\w*/, A => { const n = A.O.filter(o => o.ab).length, p = A.O.filter(o => o.n_ab > 0).length; return [`${num(n)} ODB abiertas`, n, a('odb'), p !== n ? `De las abiertas, ${num(p)} tienen líneas pendientes por recibir.` : '']; }],
  temaO(/vencid\w*/, 'vencidas', o => o.est === 'VENCIDA', a('odb', { tabla: { id: 'trk-odb', f: { est: 'VENCIDA' } } })), temaO(/vigentes?/, 'vigentes', o => o.est === 'VIGENTE', a('odb', { tabla: { id: 'trk-odb', f: { est: 'VIGENTE' } } })), temaO(/atrasad\w*|retrasad\w*|demorad\w*/, 'atrasadas', tarde, a('odb')), temaO(/cerrad\w*/, 'cerradas', o => o.est === 'CERRADA', a('odb', { e: { alc: 'todas' } })), temaO(/cancelad\w*/, 'canceladas', o => o.est === 'CANCELADA', a('odb', { e: { alc: 'todas' } })),
  [/\bmrs?\b/, A => [`${num(mrs(A.L))} MR`, mrs(A.L), a('resumen')]],
  [/(?:cuant[oa]s|total de|numero de) (?:lineas|odb|ordenes de compra|ordenes)(?: (?:hay|tiene\w*|son|trae\w*|tenemos|van|existen))?(?! *(?:(?:estan|siguen|hay|van|ya|se|en|por|sin|tenemos|tiene|son) )*#)/, (A, d) => /lineas/.test(d) ? [lin(A.L.length), A.L.length, a('resumen')] : [`${num(A.O.length)} ODB en total`, A.O.length, a('odb', { e: { alc: 'todas' } })]],
];

const MODV = { M3: ['modulo 3', 'm3'], M4: ['modulo 4', 'm4'], M5: ['modulo 5', 'm5'] };
const ETV = { 'Planeación PY': ['planeación del proyecto', 'planeación proyecto', 'sin solped', 'PY'], 'Planeación PC': ['precontractual', 'planeación precontractual', 'en contratación', 'PC'], 'Planeación ABA': ['en abastecimiento', 'planeación de abastecimiento', 'ABA'], 'En fabricación': ['fabricando', 'fabricándose', 'fabricacion'], 'En tránsito': ['transito', 'despachado', 'en camino'], Recibido: ['recibidos', 'recibida', 'recibidas', 'ya llegó', 'llegaron', 'en sitio'] };
const LLV = { 'ETA vencida': ['llegada vencida', 'eta vencida', 'con la llegada vencida'], '≤30 días': ['30 días', 'menos de 30 días', 'próximos 30 días', 'en los próximos 30 días'], '31–90 días': ['31 a 90 días'], '>90 días': ['más de 90 días'], 'Sin fecha': ['sin fecha de llegada'], 'Sin compra': ['sin compra'], Recibido: [] };
const OBV = { Vigente: ['vigentes'], Vencida: ['vencidas'], 'Pendiente cargue': ['pendiente de cargue', 'pendientes de cargue en sap', 'por cargar en sap'], Cerrada: ['cerradas'], Cancelada: ['canceladas'] };
const FTV = { [FTE.sin]: ['sin odb', 'sin comprar', 'por comprar', 'faltan por comprar', 'falta por comprar', 'pendientes de compra', 'pendientes por comprar', 'no se han comprado', 'no se ha comprado', 'aun no comprados', 'sin orden de compra', 'no comprado'], [FTE.con]: ['con odb', 'con orden de compra', 'ecopetrol comprado'], [FTE.ali]: ['aliado', 'del aliado', 'contratista de construcción'] };
const est = v => (OBE.find(e => e[1] === v) || [v])[0], fte = v => Object.keys(FTE).find(k => FTE[k] === v) || v, crit = v => (CRIT.find(z => z[1] === v) || [v])[0];
// Los filtros de una pregunta sobre las líneas, como filtros de la tabla del tablero.
const deLineas = { m: v => ['m', v], sp: v => ['sp', v], es: v => ['es', v], et: v => ['et', v], pv: v => ['pv', v], idc: v => ['id', v], fte: v => ['fte', fte(v)], gs: v => ['gs', v], ll: v => v === 'ETA vencida' ? ['venc', true] : null };
function verLineas(f = {}) {
  const fs = {}, q = [];
  Object.entries(f).forEach(([k, v]) => { const libre = ['odb', 'mr', 'tag', 'ti', 'de', 'loc'].includes(k); v = libre ? comienzo(v) : solo(v); if (v === undefined) return; const x = deLineas[k] && deLineas[k](v); if (x) fs[x[0]] = x[1]; else if (libre && typeof v === 'string') q.push(v); });
  return a('resumen', { foco: true, tabla: { id: 'trk', q: q.join(' '), f: fs } });
}
function verOdbs(f = {}) {
  const fs = {}, q = []; let alc = 'todas';
  Object.entries(f).forEach(([k, v]) => { v = ['mod', 'sp', 'prov', 'tipo', 'odb'].includes(k) ? comienzo(v) : solo(v); if (v === undefined) return; if (k === 'est') fs.est = est(v); else if (k === 'eq') fs.cl = v === true || v === 'Sí' || v === 'si' ? 'eq' : 'mt'; else if (k === 'ab' || k === 'tarde') alc = 'ab'; else if (['mod', 'sp', 'prov', 'tipo', 'odb'].includes(k) && typeof v === 'string') q.push(v); });
  return a('odb', { foco: true, e: { alc }, tabla: { id: 'trk-odb', q: q.join(' '), f: fs, col: 'dv', dir: 1 } });
}

const pct = k => o => typeof o[k] === 'number' ? o[k] : null;
export default {
  clave: CL, nombre: 'Tracking de materiales y equipos',
  sinonimos: ['tracking', 'suministro', 'odb', 'orden de compra', 'órdenes de compra', 'compras', 'sbt', 'proveedor', 'expediting', 'traking', 'sin comprar', 'por comprar', 'falta comprar'],
  corte: D => D.corte,
  tablas: D => [
    { id: 'odb', uno: 'ODB', varios: 'ODB', sinonimos: ['odb', 'odbs', 'orden de compra', 'órdenes de compra', 'ordenes', 'oc', 'compras'], filas: D.odb, titulo: o => `ODB ${o.odb} · ${o.tipo}`,
      campos: [
        { k: 'odb', nombre: 'Número de ODB', sinonimos: ['número', 'numero'], tipo: 'texto', valor: o => o.odb },
        { k: 'prov', nombre: 'Proveedor', sinonimos: ['vendor', 'fabricante', 'contratista', 'empresa', 'proveedores'], tipo: 'cat', valor: o => o.prov },
        { k: 'tipo', nombre: 'Material o equipo', sinonimos: ['material', 'equipo', 'descripción'], tipo: 'texto', valor: o => o.tipo },
        { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: o => o.mod, valores: MODV },
        { k: 'sp', nombre: 'Subproyecto', sinonimos: ['proyecto', 'subproyectos'], tipo: 'cat', valor: o => o.sp },
        { k: 'est', nombre: 'Estado', sinonimos: ['estatus', 'estados'], tipo: 'cat', valor: etO, valores: OBV },
        { k: 'ab', nombre: 'Abierta', sinonimos: ['abiertas', 'sin cerrar', 'activas', 'en curso', 'pendientes'], tipo: 'si', valor: o => o.ab },
        { k: 'tarde', nombre: 'Atrasada', sinonimos: ['atrasadas', 'retrasadas', 'demoradas', 'tarde', 'con atraso', 'con retraso', 'después de lo requerido'], tipo: 'si', valor: tarde },
        { k: 'eq', nombre: 'De equipo', sinonimos: ['de equipos'], tipo: 'si', valor: o => !!o.eq },
        { k: 'atr', nombre: 'Atraso', sinonimos: ['días de atraso', 'días de retraso', 'retraso', 'demora'], tipo: 'num', unidad: 'días', valor: o => tarde(o) ? -o.dv : null },
        { k: 'dv', nombre: 'Desviación', sinonimos: ['desvío', 'días de desviación'], tipo: 'num', unidad: 'días', valor: o => o.dv },
        { k: 'f_proy', nombre: 'Fecha proyectada', sinonimos: ['llegada', 'llega', 'llegan', 'proyectada'], tipo: 'fecha', valor: o => o.f_proy || '' },
        { k: 'f_req', nombre: 'Fecha requerida', sinonimos: ['requerida', 'requeridas', 'se requiere'], tipo: 'fecha', valor: o => o.f_req || '' },
        { k: 'f_ent', nombre: 'Entrega pactada', sinonimos: ['entrega', 'pactada'], tipo: 'fecha', valor: o => o.f_ent || '' },
        { k: 'f_lib', nombre: 'Liberación', sinonimos: ['liberada', 'fecha de liberación'], tipo: 'fecha', valor: o => o.f_lib || '' },
        { k: 'insp', nombre: 'Inspección', sinonimos: ['inspecciones'], tipo: 'cat', valor: o => o.insp || '' },
        { k: 'p_prod', nombre: 'Producción', sinonimos: ['avance de fabricación', 'avance de producción', 'fabricación', 'porcentaje de producción', 'porcentaje de fabricación'], tipo: 'num', unidad: '%', valor: pct('p_prod') },
        { k: 'p_ing', nombre: 'Avance de ingeniería', sinonimos: ['ingeniería', 'porcentaje de ingeniería'], tipo: 'num', unidad: '%', valor: pct('p_ing') },
        { k: 'p_mat', nombre: 'Avance de compra de materiales', sinonimos: ['avance de compras', 'porcentaje de compras', 'materias primas'], tipo: 'num', unidad: '%', valor: pct('p_mat') },
        { k: 'p_ens', nombre: 'Avance de ensayos', sinonimos: ['ensayos', 'pruebas', 'porcentaje de ensayos'], tipo: 'num', unidad: '%', valor: pct('p_ens') },
        { k: 'n_ab', nombre: 'Líneas pendientes', sinonimos: ['líneas por recibir'], tipo: 'num', suma: true, valor: o => o.n_ab },
        { k: 'n', nombre: 'Líneas', sinonimos: ['número de líneas'], tipo: 'num', suma: true, valor: o => o.n }],
      columnas: ['prov', 'est', 'f_req', 'f_proy', 'dv'], orden: { k: 'dv', dir: 1 }, ficha: o => a('odb', { e: { alc: 'todas' }, ficha: { id: o.k, tipo: 'odb' } }), verEn: verOdbs },
    { id: 'lineas', uno: 'línea', varios: 'líneas', sinonimos: ['línea', 'líneas', 'material', 'materiales', 'ítem de mr', 'líneas de mr', 'equipos comprados', 'equipo', 'equipos'], filas: D.L, titulo: r => r.de || r.ti || r.mr,
      campos: [
        { k: 'm', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: r => r.m, valores: MODV },
        { k: 'sp', nombre: 'Subproyecto', sinonimos: ['proyecto', 'subproyectos'], tipo: 'cat', valor: r => r.sp },
        { k: 'es', nombre: 'Especialidad', sinonimos: ['especialidades', 'disciplina'], tipo: 'cat', valor: r => r.es },
        { k: 'tp', nombre: 'Tipología', sinonimos: ['tipologías'], tipo: 'cat', valor: r => r.tp },
        { k: 'eq', nombre: 'Tipo de equipo', sinonimos: ['tipos de equipo'], tipo: 'cat', valor: r => r.eq || '' },
        { k: 'et', nombre: 'Etapa', sinonimos: ['etapas', 'estado del material'], tipo: 'cat', valor: r => r.et, valores: ETV },
        { k: 'compr', nombre: 'Comprado', sinonimos: ['comprado', 'comprados', 'comprada', 'compradas', 'ya comprado', 'ya compradas'], tipo: 'si', valor: r => r.fte !== 'sin' },
        { k: 'fte', nombre: 'Suministro', sinonimos: ['fuente de suministro', 'quién suministra'], tipo: 'cat', valor: r => FTE[r.fte], valores: FTV },
        { k: 'll', nombre: 'Estado de llegada', sinonimos: ['estado de la llegada'], tipo: 'cat', valor: r => r.ll, valores: LLV },
        { k: 'pv', nombre: 'Proveedor', sinonimos: ['vendor', 'fabricante', 'empresa', 'proveedores'], tipo: 'cat', valor: r => r.pv || '' },
        { k: 'mr', nombre: 'MR', sinonimos: ['documento de ingeniería', 'requisición'], tipo: 'texto', valor: r => r.mr },
        { k: 'tag', nombre: 'TAG', sinonimos: [], tipo: 'texto', valor: r => r.tag || '' },
        { k: 'odb', nombre: 'ODB', sinonimos: ['orden de compra'], tipo: 'texto', valor: r => r.odb || '' },
        { k: 'idc', nombre: 'ID de compra', sinonimos: ['id', 'expediente', 'simbot'], tipo: 'texto', valor: r => r.idc },
        { k: 'ti', nombre: 'Tipo de material', sinonimos: ['tipo'], tipo: 'texto', valor: r => r.ti || '' },
        { k: 'de', nombre: 'Descripción', sinonimos: [], tipo: 'texto', valor: r => r.de || '' },
        { k: 'loc', nombre: 'Ubicación', sinonimos: ['locación', 'locaciones', 'clúster', 'pad', 'dónde va'], tipo: 'cat', valor: r => r.loc || r.a1 || '' },
        { k: 'tal', nombre: 'Taladro', sinonimos: ['taladros', 'rig'], tipo: 'cat', valor: r => r.tal || '' },
        { k: 'adq', nombre: 'Tipo de adquisición', sinonimos: ['adquisición'], tipo: 'cat', valor: r => r.adq ? r.adq[0] + r.adq.slice(1).toLowerCase() : '', valores: { Transferencia: ['sbt', 'transferencias', 'traslado'] } },
        { k: 'ins', nombre: 'Inspección', sinonimos: ['inspecciones'], tipo: 'cat', valor: r => r.ins || '' },
        { k: 'rep', nombre: 'MR en varias OC', sinonimos: ['repetidas', 'en varias oc', 'varias órdenes'], tipo: 'si', valor: r => !!r.rep },
        { k: 'q', nombre: 'Cantidad', sinonimos: ['cantidades', 'unidades'], tipo: 'num', suma: true, decimales: 1, valor: r => r.q },
        { k: 'pen', nombre: 'Cantidad pendiente', sinonimos: ['por recibir'], tipo: 'num', suma: true, decimales: 1, valor: r => r.pen },
        { k: 'atr', nombre: 'Atraso', sinonimos: ['días de atraso', 'días de retraso', 'retraso', 'demora'], tipo: 'num', unidad: 'días', valor: r => r.et !== 'Recibido' && r.dv < 0 ? -r.dv : null },
        { k: 'dv', nombre: 'Desviación', sinonimos: ['desvío'], tipo: 'num', unidad: 'días', valor: r => r.dv },
        { k: 'eta', nombre: 'Llegada', sinonimos: ['llega', 'llegan', 'llegaron', 'eta', 'fecha de llegada'], tipo: 'fecha', valor: r => r.et === 'Recibido' && r.eta > D.hoy ? '' : r.eta || '' },
        { k: 'frq', nombre: 'Requerida', sinonimos: ['fecha requerida', 'se requiere', 'requeridas'], tipo: 'fecha', valor: r => r.frq || '' },
        { k: 'foc', nombre: 'Entrega pactada', sinonimos: ['pactada'], tipo: 'fecha', valor: r => r.foc || '' },
        { k: 'fsap', nombre: 'Recibido en SAP', sinonimos: ['cargado en sap'], tipo: 'fecha', valor: r => r.fsap || '' },
        { k: 'tin', nombre: 'Llegada del taladro', sinonimos: [], tipo: 'fecha', valor: r => r.tin || '' }],
      columnas: ['mr', 'q', 'et', 'odb', 'eta'], orden: { k: 'eta', dir: -1 }, ficha: r => a('resumen', { ficha: { id: String(r.i) } }), verEn: verLineas },
    { id: 'sincomprar', uno: 'material sin comprar', varios: 'materiales sin comprar', sinonimos: ['materiales sin comprar', 'sin comprar', 'por comprar', 'materiales sin fuente de suministro', 'criticidad'], filas: grupos(D), titulo: g => g.ti || g.mr,
      campos: [
        { k: 'c', nombre: 'Criticidad', sinonimos: ['crítico', 'críticos', 'prioridad'], tipo: 'cat', valor: g => critN(g.c), valores: { Alta: ['criticidad alta', 'alta', 'críticos', 'criticos'], Media: ['criticidad media', 'media'], Baja: ['criticidad baja', 'baja'], 'Sin fecha': ['sin fecha requerida'] } },
        { k: 'sp', nombre: 'Subproyecto', sinonimos: ['proyecto'], tipo: 'cat', valor: g => g.sp },
        { k: 'et', nombre: 'Etapa de planeación', sinonimos: ['etapa'], tipo: 'cat', valor: g => g.et, valores: ETV },
        { k: 'mr', nombre: 'MR', sinonimos: ['documento de ingeniería'], tipo: 'texto', valor: g => g.mr },
        { k: 'ti', nombre: 'Material', sinonimos: [], tipo: 'texto', valor: g => g.ti },
        { k: 'st', nombre: 'ID o expediente', sinonimos: ['std', 'id'], tipo: 'texto', valor: g => g.st },
        { k: 'fre', nombre: 'Fecha requerida', sinonimos: ['requerida', 'se requiere'], tipo: 'fecha', valor: g => g.fre || '' },
        { k: 'd', nombre: 'Días restantes', sinonimos: ['días que faltan'], tipo: 'num', unidad: 'días', valor: g => g.d },
        { k: 'q', nombre: 'Cantidad', sinonimos: ['cantidades', 'unidades'], tipo: 'num', suma: true, valor: g => g.q },
        { k: 'av', nombre: 'Avance en abastecimiento', sinonimos: ['avance'], tipo: 'texto', valor: g => g.av }],
      columnas: ['c', 'sp', 'mr', 'fre', 'd'], orden: { k: 'd', dir: 1 }, ficha: g => a('sin', { ficha: { id: g.id, tipo: 'gru' } }), verEn: (f = {}) => f.c ? a('sin', { foco: true, tabla: { id: 'trk-a', f: { crit: crit(texto1(f.c)) } } }) : f.sp ? a('sin', { foco: true, tabla: { id: 'trk', f: { sp: texto1(f.sp) } } }) : a('sin', { foco: true, tabla: { id: 'trk-a' } }) },
    { id: 'sbt', uno: 'transferencia', varios: 'transferencias', sinonimos: ['sbt', 'transferencia', 'transferencias', 'traslado', 'traslados', 'transferencias pendientes', 'traslados pendientes', 'sbt pendientes', 'transferencias pendientes sbt'], filas: traslados(D), titulo: g => g.ti,
      campos: [
        { k: 'sp', nombre: 'Subproyecto', sinonimos: ['proyecto'], tipo: 'cat', valor: g => g.sp }, { k: 'mr', nombre: 'MR', sinonimos: [], tipo: 'texto', valor: g => g.mr },
        { k: 'gs', nombre: 'Estado', sinonimos: ['etapa'], tipo: 'cat', valor: g => g.gs, valores: ETV }, { k: 'od', nombre: 'ODB o traslado', sinonimos: ['odb'], tipo: 'texto', valor: g => g.od },
        { k: 'q', nombre: 'Cantidad', sinonimos: ['unidades'], tipo: 'num', suma: true, valor: g => g.q }, { k: 'eta', nombre: 'Llegada', sinonimos: ['llega'], tipo: 'fecha', valor: g => g.eta || '' }],
      columnas: ['sp', 'q', 'gs', 'od', 'eta'], orden: { k: 'eta', dir: 1 }, ficha: g => a('sin', { ficha: { id: String(g.id), tipo: 'sbt' } }), verEn: () => a('sin', { foco: true, tabla: { id: 'trk-c' } }) },
  ],
  cifras: D => {
    const s = resumenL(D.L), n = D.L.length, B = D.podb, de = k => D.odb.filter(o => o.est === k).length, vE = D.L.filter(r => r.lli === 0).length, rec = D.L.filter(r => r.et === 'Recibido').length, A = grupos(D), al = A.filter(g => g.c === 'alta'), S = traslados(D), at = B.filter(tarde);
    const parte = (q, k) => `${uni(q)}, el ${porc(q, s.tot, 1)} del total (${plural(s['n' + k], 'línea', 'líneas')}).`;
    return [
      { id: 'cobertura', nombres: ['cobertura', 'cobertura de materiales comprados', 'porcentaje comprado', '% comprado', 'qué porcentaje está comprado', 'cuánto está comprado'], valor: r2(cobertura(D.L)), texto: `La cobertura de materiales comprados es del ${num(cobertura(D.L), 2)} %: ${num(s.con + s.ali)} de ${uni(s.tot)}.`, como: DEFS[6][1], destino: a('resumen', { tabla: { id: 'trk', f: { fte: 'cob' } } }) },
      { id: 'mr', nombres: ['mr emitidas', 'cuántas mr', 'número de mr', 'total de mr'], valor: mrs(D.L), texto: `Hay ${num(mrs(D.L))} MR emitidas, con ${num(n)} líneas vigentes.`, como: DEFS[2][1], destino: a('resumen', { foco: true, tabla: { id: 'trk' } }) },
      { id: 'cantidades', nombres: ['total de cantidades', 'total de cantidades en mr', 'cantidades en mr'], valor: Math.round(s.tot), texto: `Las MR suman ${uni(s.tot)} en ${num(n)} líneas.`, como: 'Suma de la cantidad de cada línea, sin las duplicadas.', destino: a('resumen') },
      { id: 'sinodb', nombres: ['cantidades sin odb', 'cantidades sin comprar', 'cuánto falta por comprar', 'porcentaje sin comprar'], valor: Math.round(s.sin), texto: `Sin ODB: ${parte(s.sin, 'sin')}`, como: 'Líneas de Ecopetrol que siguen en planeación (PY, PC o ABA).', destino: a('resumen', { tabla: { id: 'trk', f: { fte: 'sin' } } }) },
      { id: 'conodb', nombres: ['cantidades con odb', 'con odb o en tránsito', 'cantidades compradas por ecopetrol'], valor: Math.round(s.con), texto: `Con ODB o en tránsito: ${parte(s.con, 'con')}`, como: 'Líneas de Ecopetrol que ya salieron de planeación.', destino: a('resumen', { tabla: { id: 'trk', f: { fte: 'con' } } }) },
      { id: 'aliado', nombres: ['materiales del aliado', 'suministro del aliado', 'suministro aliado de construcción', 'suma global fija'], valor: Math.round(s.ali), texto: `Aliado de construcción: ${parte(s.ali, 'ali')} Suma global fija ${num(s.sgf)} · suministro ${num(s.ali - s.sgf)}.`, como: DEFS[13][1], destino: a('resumen', { tabla: { id: 'trk', f: { fte: 'ali' } } }) },
      { id: 'recibido', nombres: ['porcentaje recibido', '% recibido', 'qué porcentaje se ha recibido', 'cuánto se ha recibido'], valor: r1(100 * rec / n), texto: `Se ha recibido el ${porc(rec, n, 1)} de las líneas: ${num(rec)} de ${num(n)}.`, como: 'Líneas en etapa Recibido sobre las líneas vigentes. Incluye las del aliado.', destino: a('resumen', { tabla: { id: 'trk', f: { et: 'Recibido' } } }) },
      { id: 'vencidas', nombres: ['llegada vencida', 'llegadas vencidas', 'eta vencida', 'líneas con llegada vencida'], valor: vE, texto: `${plural(vE, 'línea tiene', 'líneas tienen')} la llegada vencida: compradas, con la fecha pasada y sin recibir.`, como: DEFS[3][1], destino: a('resumen', { foco: true, tabla: { id: 'trk', f: { venc: true }, col: 'eta', dir: 1 } }) },
      { id: 'odb', nombres: ['cuántas odb', 'total de odb', 'número de odb'], valor: D.odb.length, texto: `Hay ${num(D.odb.length)} ODB: ${OBE.map(([k, t]) => `${t.toLowerCase()} ${num(de(k))}`).join(' · ')}.`, como: 'Órdenes de compra de la hoja ESTADO ODB.', destino: a('odb', { e: { alc: 'todas' } }) },
      { id: 'odbabiertas', nombres: ['odb abiertas', 'cuántas odb abiertas', 'órdenes de compra abiertas', 'principales odb'], valor: B.length, texto: `Hay ${num(B.length)} ODB abiertas: ${num(B.filter(o => o.est === 'VIGENTE').length)} vigentes, ${num(B.filter(o => o.est === 'VENCIDA').length)} vencidas y ${num(B.filter(o => o.est === 'RECIBIDA PEND. CARGUE SAP').length)} pendientes de cargue en SAP. ${num(at.length)} llegan después de lo requerido.`, como: DEFS[0][1], destino: a('odb') },
      { id: 'criticas', nombres: ['materiales críticos sin comprar', 'criticidad alta', 'materiales con criticidad alta'], valor: al.length, texto: `${plural(al.length, 'material sin comprar tiene', 'materiales sin comprar tienen')} criticidad alta (la fecha requerida ya venció), de ${num(A.length)} sin comprar.`, como: DEFS[5][1], destino: a('sin', { tabla: { id: 'trk-a', f: { crit: 'alta' } } }) },
      { id: 'materialessin', nombres: ['materiales sin comprar', 'cuántos materiales faltan por comprar'], valor: A.length, texto: `Hay ${num(A.length)} materiales sin comprar (${uni(suma(A, g => g.q))}): ${CRIT.map(z => `criticidad ${z[1].toLowerCase()} ${num(A.filter(g => g.c === z[0]).length)}`).join(' · ')}.`, como: 'Líneas en planeación agrupadas por etapa, subproyecto, MR y material.', destino: a('sin', { foco: true, tabla: { id: 'trk-a' } }) },
      { id: 'transferencias', nombres: ['transferencias activas', 'sbt en curso', 'sbt sin recibir', 'transferencias sin recibir'], valor: S.length, texto: `Hay ${plural(S.length, 'material', 'materiales')} en transferencia (SBT) sin recibir.`, como: DEFS[1][1], destino: a('sin', { foco: true, tabla: { id: 'trk-c' } }) },
      { id: 'duplicadas', nombres: ['líneas duplicadas', 'cuántas líneas duplicadas', 'duplicadas en tracking'], valor: D.dup || 0, texto: `Hay ${plural(D.dup || 0, 'línea duplicada', 'líneas duplicadas')} en los archivos; se cuentan una sola vez, por eso el tablero trabaja con ${num(n)} líneas vigentes.`, como: 'Misma MR, ítem, TAG, área, descripción, cantidad y OC en el mismo archivo.', destino: a('resumen') },
      { id: 'odbpend', nombres: ['odb en seguimiento', 'odb con líneas pendientes', 'odb con materiales por recibir'], valor: D.odb.filter(o => o.n_ab > 0).length, texto: `Hay ${num(D.odb.filter(o => o.n_ab > 0).length)} ODB en seguimiento: con líneas pendientes por recibir.`, como: 'ODB con al menos una línea sin recibir, esté abierta o cerrada.', destino: a('odb', { e: { alc: 'pend' } }) },
      { id: 'archivos', nombres: ['archivos de tracking', 'cuántos archivos', 'fuente del tracking', 'de dónde sale el tracking'], valor: D.archivos, texto: `El tracking une ${num(D.archivos)} archivos de GyQ (Exteriores y Estaciones), con corte ${fechaCorta(D.corte)} y generado el ${fechaCorta(String(D.generado).slice(0, 10))}.`, como: 'Hojas GENERAL, ESTADO ODB y ALERTAS. Las líneas duplicadas se cuentan una vez.', destino: a('resumen') },
    ];
  },
  destinos: D => [
    { nombres: ['tracking', 'resumen del tracking', 'cobertura'], texto: 'Tracking · Resumen', ir: a('resumen') },
    { nombres: ['materiales sin comprar', 'sin comprar', 'criticidad'], texto: 'Tracking · Materiales sin comprar', ir: a('sin') },
    { nombres: ['odb', 'órdenes de compra', 'odb abiertas', 'principales odb'], texto: 'Tracking · ODB abiertas', ir: a('odb') },
    { nombres: ['odb en seguimiento', 'odb con líneas pendientes'], texto: 'Tracking · ODB con líneas pendientes', ir: a('odb', { e: { alc: 'pend' } }) },
    { nombres: ['todas las odb'], texto: 'Tracking · Todas las ODB', ir: a('odb', { e: { alc: 'todas' } }) },
    ...OBE.filter(e => D.odb.some(o => o.est === e[0])).map(([k, t]) => ({ nombres: [`odb ${t.toLowerCase()}s`, `odb ${t.toLowerCase()}`], texto: `Tracking · ODB: ${t.toLowerCase()}`, ir: a('odb', { foco: true, e: { alc: 'todas' }, tabla: { id: 'trk-odb', f: { est: k } } }) })),
    { nombres: ['odb de equipos'], texto: 'Tracking · ODB de equipos', ir: a('odb', { foco: true, tabla: { id: 'trk-odb', f: { cl: 'eq' } } }) },
    { nombres: ['comentarios de las odb', 'comentarios de odb abiertas', 'seguimiento de las odb'], texto: 'Tracking · Comentarios de las ODB abiertas', ir: a('odb', { ficha: { id: '*', tipo: 'com' } }) },
    { nombres: ['cambios del tracking', 'cambios del corte del tracking', 'comparación del tracking con el corte anterior'], texto: 'Tracking · Cambios del corte', ir: a('cambios') },
    { nombres: ['transferencias', 'sbt'], texto: 'Tracking · Transferencias (SBT)', ir: a('sin', { foco: true, tabla: { id: 'trk-c' } }) },
    { nombres: ['detalle de líneas', 'líneas del tracking', 'tabla de líneas'], texto: 'Tracking · Detalle de líneas', ir: a('resumen', { foco: true, tabla: { id: 'trk' } }) },
    { nombres: ['material por etapa', 'cantidades por etapa', 'estado del proceso de suministro'], texto: 'Tracking · Cantidades por etapa', ir: a('resumen') },
    { nombres: ['líneas con llegada vencida', 'llegadas vencidas'], texto: 'Tracking · Llegada vencida', ir: a('resumen', { foco: true, tabla: { id: 'trk', f: { venc: true } } }) },
    ...CRIT.filter(z => z[0] !== 'sin').map(([k, t]) => ({ nombres: [`criticidad ${t.toLowerCase()}`, `materiales de criticidad ${t.toLowerCase()}`], texto: `Tracking · Criticidad ${t.toLowerCase()}`, ir: a('sin', { foco: true, tabla: { id: 'trk-a', f: { crit: k } } }) })),
    ...ETAPAS.map(e => ({ nombres: [`tracking ${e.toLowerCase()}`, `materiales en ${e.toLowerCase().replace(/^en /, '')}`], texto: `Tracking · Etapa: ${e}`, ir: a('resumen', { foco: true, tabla: { id: 'trk', f: { et: e } } }) })),
    ...[...new Set(D.L.map(r => r.sp))].map(s => ({ nombres: [`tracking de ${s}`, `hoja ${s}`], texto: `Tracking · ${s}`, ir: a('resumen', { tabla: { id: 'trk', f: { sp: s } } }) })),
  ],
  especiales: ceden(['criticos', 'proveedor'], [
    definir(DEFS, TAB, D => D.corte),
    dobles({ temas: () => TEMAS, ambito: ambitoT, puente: 'odb orden ordenes compra compras linea lineas material materiales tracking suministro item items equipos porcentaje cantidades'.split(' '), tablero: TAB, clave: CL, corte: D => D.corte,
      mio: (s, t) => !/transferencia|traslado|criticidad|inventario|bodega|preservaci|rutina|asistencia|dossier|garantia|taladro|certific|\bods\b|\bida\b|\b\d{6,10}\b/.test(s) && (/tracking|suministro|\bodb\b|ordenes de compra|\blineas?\b|\bmrs?\b|fabricacion|en transito|(?:sin|por) comprar|por (?:llegar|recibir)/.test(s) || aquiAbierto(t, CL)) }),
    { id: 'tag', puntaje: (qn, t, q = t.q || qn) => quiere(q, /preservaci|rutina|inventario|bodega|asistencia|dossier|garantia|certific|taladro/) || !tagsDe(t.D, q).length || odbsDe(t.D, q).length ? 0 : quiere(q, LLEGA) || quiere(q, /tracking|\bodb\b|compra|proveedor|lleg|recib|fabrica|entrega/) || aquiAbierto(t, CL) ? 1.06 : quiere(q, /donde|estado|como va|\bque es\b/) ? .9 : .62, responde: (q, t) => deTag(tagsDe(t.D, q), t.D) },
    { id: 'sbt-falta', puntaje: (qn, t, q = t.q || qn) => quiere(q, /transferenc|traslad|\bsbt\b/) && quiere(q, /falta|pendient|sin recibir|por (?:llegar|recibir)|no (?:han|ha) llegado/) && !quiere(q, /preservaci|asistencia|inventario|\bpor (?:modulo|taladro|origen)/) ? 1.4 : 0, responde: (q, t) => { const ms = modulosDe(q), ys = ms.length ? transferencias(t.D.L.filter(r => ms.includes(r.m))) : traslados(t.D); return resp({ tablero: TAB, corte: t.D.corte, valor: ys.length, filas: ys.length, total: ys.length, dato: `${plural(ys.length, 'transferencia SBT sigue', 'transferencias SBT siguen')} sin recibir${ms.length ? ` en ${ms.join(' y ')}` : ''}.`, lista: ys.map(x => ({ t: String(x.ti || x.de || x.mr).slice(0, 110), s: [x.mr, x.sp, x.et].filter(Boolean).join(' · ') })), destino: a('sin', { foco: true, tabla: { id: 'trk-c' } }) }); } },
    { id: 'criticos', puntaje: (qn, t, q = t.q || qn) => quiere(q, /\bcritic[oa]s?\b|\burgentes?\b|criticidad (?:alta|media|baja)/) && quiere(q, /compr|material|tracking|suministro|\bfalta/) && !quiere(q, /\bpor criticidad|\bque (?:es|significa)\b|servicio|tablero de|ruta critica|\bodb\b|inventario|preservaci|asistencia|dossier|certific|garantia|taladro|\by (?:cuant|que)/) && !quiere(q, COMPARA) ? 1.12 : 0, responde: (q, t) => { const D = t.D, s = plano(q), k = /media/.test(s) ? 'media' : /baja/.test(s) ? 'baja' : 'alta', A = ambitoT(D, plano(q).replace(/critic\w+(?: (?:alta|media|baja))?|urgentes?|\b(?:falta\w*|sin|por|no|se) (?:por |han )?compra\w*/g, ' ')), xs = sinComprar(A.L, D.hoy).filter(g => g.c === k).sort((x, y) => (x.d == null ? 1e9 : x.d) - (y.d == null ? 1e9 : y.d)), todos = grupos(D); return resp({ tablero: TAB, corte: D.corte, valor: xs.length, filas: xs.length, total: xs.length, dato: `${plural(xs.length, 'material sin comprar tiene', 'materiales sin comprar tienen')} criticidad ${k}${A.txt ? ` en ${A.txt}` : ''}${k === 'alta' ? ' (la fecha requerida ya venció)' : ''}.`, detalle: [`De ${num(sinComprar(A.L, D.hoy).length)} sin comprar${A.txt ? ` en ${A.txt}` : ''}.`], lista: xs.map(g => { const y = todos.find(z => z.id === g.id); return { t: g.ti || g.mr, s: `${g.mr} · ${g.sp} · requerida ${fechaCorta(g.fre)}${g.d == null ? '' : ` · ${g.d < 0 ? `hace ${plural(-g.d, 'día', 'días')}` : `en ${plural(g.d, 'día', 'días')}`}`}`, ficha: y ? { id: y.id, tipo: 'gru' } : null }; }), destino: a('sin', { foco: true, tabla: { id: 'trk-a', f: { crit: k } } }) }); } },
    { id: 'faltan', puntaje: (qn, t, q = t.q || qn) => !quiere(q, FALTAN) || quiere(q, /falta\w* (?:la |el )?(?:entrega|proveedor|fecha|taladro|tag|ubicacion)|\bodb\b|transferenc|traslad|\bsbt\b|ordenes|inventario|bodega|preservaci|asistencia|vendor|dossier|garantia|certific|taladro|document|firma|\bcuando\b|ingres|por (?:modulo|proveedor|subproyecto|especialidad|etapa)/) || odbsDe(t.D, q).length || quiere(q, COMPARA) ? 0 : quiere(q, /tracking|suministro|material|linea|compra/) || aquiAbierto(t, CL) || tipoEq(q) ? 1.05 : hallar(t.D, plano(q).replace(FALTAN, ' ')).L.length ? .85 : 0, responde: (q, t) => deFaltan(q, t.D, t) },
    { id: 'alertas', manda: true, puntaje: (q, t) => quiere(q, /\balertas?\b/) && !quiere(q, /panorama|cluster|dossier|preservaci|asistencia|inventario|garantia|taladro/) && t.D.cmp ? quiere(q, /suministro|tracking|\bodb\b|compras?\b|material/) ? 1.4 : aquiAbierto(t, CL) ? 1.4 : 0 : 0, responde: (q, t) => { const [, x, y] = t.D.cmp.filas[10]; return resp({ tablero: TAB, corte: t.D.corte, valor: y, dato: `Hay ${plural(y, 'alerta de suministro abierta', 'alertas de suministro abiertas')}.`, detalle: [x === y ? `En el corte anterior (${fechaCorta(t.D.cmp.ant)}) eran las mismas.` : `En el corte anterior (${fechaCorta(t.D.cmp.ant)}) eran ${num(x)}: ${deltas(x, y)}.`, 'Salen de la hoja ALERTAS de los archivos de tracking. El tablero trae el total, no la lista.'], destino: a('cambios'), sugerencias: ['¿Qué líneas tienen la llegada vencida?', '¿Qué ODB están atrasadas?'] }); } },
    { id: 'odb', puntaje: (q, t) => { const os = odbsDe(t.D, q); return !os.length ? 0 : quiere(q, /inventario|bodega|garantia|preservaci|todo (?:sobre|de)/) ? .6 : .97; }, responde: (q, t) => ({ ...deOdb(porAbierta(odbsDe(t.D, q)), q, t.D), manda: /porcentaje|%/.test(plano(q) + q) }) },
    { id: 'aliado', puntaje: q => quiere(q, /suma global fija|suministro (?:del )?aliado|aliado de construccion|(?:material|linea)\w* .*\baliado|\baliado .*(?:material|linea)/) && !quiere(q, /estacion|actividad|cuant|porcentaje|que es|significa|cobertura|por (?:modulo|etapa|especialidad)/) && !modulosDe(q).length ? 1.2 : 0, responde: (q, t) => { const sg = quiere(q, /suma global/), xs = t.D.L.filter(r => sg ? r.gs === SGF : r.fte === 'ali'), g = [...agrupar(xs, r => r.de)].sort((x, y) => y[1].length - x[1].length); return resp({ tablero: TAB, corte: t.D.corte, valor: xs.length, filas: g.length, total: g.length, dato: `${plural(xs.length, 'línea', 'líneas')} ${sg ? 'de suma global fija' : 'del aliado de construcción'}, por ${uni(suma(xs, r => r.q || 0))}.`, lista: g.map(([k, rs]) => ({ t: String(k || 'Sin descripción').slice(0, 110), s: `${plural(rs.length, 'línea', 'líneas')} · ${uni(suma(rs, r => r.q || 0))}` })), destino: a('resumen', { foco: true, tabla: { id: 'trk', f: { fte: 'ali' } } }) }); } },
    // «¿Cuántos materiales sin comprar hay?» es una cifra, aunque también sea el nombre de una pestaña.
    { id: 'cuantos-sin', manda: true, puntaje: (qn, t, q = t.q || qn) => /^\W*(?:y )?cuant[oa]s? (?:material|materiales|items)(?: hay| esta| estan| tenemos| sigue| siguen| queda| quedan)? (?:sin|por) comprar(?: hay| tenemos)?(?: (?:en|del?) (?:el )?tracking)?\W*$/.test(plano(q)) ? .98 : 0, responde: (q, t) => { const A = grupos(t.D); return resp({ tablero: TAB, corte: t.D.corte, valor: A.length, filas: A.length, dato: `Hay ${num(A.length)} materiales sin comprar (${uni(suma(A, g => g.q))}).`, detalle: [`${CRIT.map(z => `criticidad ${z[1].toLowerCase()} ${num(A.filter(g => g.c === z[0]).length)}`).join(' · ')}.`], destino: a('sin', { foco: true, tabla: { id: 'trk-a' } }), sugerencias: ['¿Qué materiales sin comprar tienen criticidad alta?'] }); } },
    { id: 'odb-no', puntaje: (q, t) => quiere(q, /\bodb\b|orden de compra/) && /\b\d{6,10}\b/.test(q) && !odbsDe(t.D, q).length ? .9 : 0,
      responde: (q, t) => { const n = q.match(/\b\d{6,10}\b/)[0], r = t.D.L.filter(x => String(x.odb || '') === n); return r.length ? resp({ tablero: TAB, corte: t.D.corte, dato: `La ODB ${n} aparece en ${plural(r.length, 'línea', 'líneas')} del tracking, sin ficha en la hoja ESTADO ODB.`, detalle: [`${r[0].pv || 'Sin proveedor'} · ${r[0].m} ${r[0].sp} · ${[...new Set(r.map(x => x.et))].join(', ')}.`], lista: r.map(x => ({ t: x.de || x.ti, s: `${num(x.q, 1)} ${x.u} · ${x.et} · llegada ${fechaCorta(x.eta)}` })), total: r.length, valor: r.length, filas: r.length, destino: a('resumen', { foco: true, tabla: { id: 'trk', q: n } }) })
        : resp({ tablero: TAB, corte: t.D.corte, sinDatos: true, valor: 0, dato: `No tengo la ODB ${n} en el tracking.`, detalle: ['Revise el número o búsquela por proveedor o por material.'], destino: a('odb', { e: { alc: 'todas' } }) }); } },
    { id: 'cambios', manda: true, orden: pideVer, puntaje: (q, t) => quiere(q, /inventario|bodega|preservaci|rutina|valor|cuarto|turno/) ? 0 : quiere(q, /\bcorte\b/) && !quiere(q, /\b(?:que|cual|de cuando|fecha)\b.{0,12}\bcorte\b/) && quiere(q, /\brecibi|llegaron|\bcompraron|\bcomprad|avanz|retroced|retras|adelant|\bcorri|nuev[oa]s|entraron|salieron|ya no|desapare/) && (quiere(q, /linea|tracking|suministro|odb|\bmr\b/) || aquiAbierto(t, CL)) ? 1.15 : quiere(q, CORTE) && quiere(q, /tracking|suministro|odb|linea|comprad|recibid|llegada|material|etapa|\bmr\b/) ? .93 : quiere(q, /\bse recibi\w*.*\bcorte\b|\bpasaron a recibid|\bse compraron\b|\bavanzaron de etapa|\bretrocedieron\b|lineas nuevas|llegada se (?:corrio|adelanto)|se les? (?:corrio|corrieron|adelanto)/) ? .95 : 0, responde: (q, t) => deCambios(q, t.D) },
    { id: 'cobertura-por', manda: true, puntaje: q => quiere(q, /comprad|cobertura/) && !quiere(q, /sin comprad|no .*comprad/) && quiere(q, /porcentaje|proporcion|%|por ciento|cobertura|cuanto|\b(?:que|cual)\b.*\b(?:mas|menos)\b/) && (modulosDe(q).length || quiere(q, /(?:por|que|cual|cada|los|las) (?:modulos?|especialidad(?:es)?|disciplinas?|subproyectos?)/)) && !quiere(q, COMPARA) && !quiere(q, CORTE) && !quiere(q, /inventario|bodega/) ? .98 : 0, responde: (q, t) => dePorCobertura(q, t.D) },
    { id: 'ultima', puntaje: q => quiere(q, /\bodb\b|orden de compra|compra/) && quiere(q, /lleg\w* (?:mas tarde|de ultim\w*|al final)|ultim\w* en llegar/) ? .98 : 0, responde: (q, t) => { const ms = modulosDe(q), xs = t.D.odb.filter(o => o.ab && o.f_proy && (!ms.length || ms.includes(o.mod))).sort((x, y) => x.f_proy < y.f_proy ? 1 : -1); return xs.length ? resp({ tablero: TAB, corte: t.D.corte, valor: xs[0].f_proy, filas: xs.length, total: xs.length, dato: `La última ODB en llegar es la ${xs[0].odb} de ${xs[0].prov}, el ${fechaCorta(xs[0].f_proy)}.`, lista: xs.map(renOdb), destino: verOdb('', {}, 'ab', 'f_proy', -1) }) : null; } },
    { id: 'comparar', orden: pideVer, puntaje: (q, t) => quiere(q, COMPARA) && !quiere(q, /inventario|preservaci|asistencia|bodega|corte/) && quiere(q, /tracking|suministro|odb|comprad|recibid|material|proveedor|linea|cobertura/) && parDe(t.D, q) ? .94 : 0,
      responde: (q, t) => { const p = parDe(t.D, q), l = v => ({ nombre: v, filas: t.D.L.filter(r => r[p.k] === v) }), x = l(p.v[0]), y = l(p.v[1]), ca = cobertura(x.filas), cb = cobertura(y.filas); return resp({ tablero: TAB, corte: t.D.corte, dato: `Comprado: ${x.nombre} ${pc(ca)} y ${y.nombre} ${pc(cb)} de las cantidades.`, detalle: [], lista: enfrentar(x, y, MED), total: MED.length > 8 ? 8 : MED.length, valor: r1(ca - cb), filas: x.filas.length + y.filas.length, destino: a('resumen', { tabla: { id: 'trk', f: { [p.k]: p.v[0] } } }) }); } },
    { id: 'llegada', puntaje: (q, t) => !quiere(q, LLEGA) || quiere(q, /porcentaje|%|por ciento|\bcuant[oa]s?\b|sin fecha|taladro|turno|descanso|asistencia|ingres/) || odbsDe(t.D, q).length ? 0 : quiere(q, /equipo|material|odb|tracking|proveedor|transformador|valvula|bomba|tuberia|cable|skid|tablero|e-?house|motor|variador|generador/) ? .97 : hallar(t.D, q).L.length ? .85 : .35, responde: (q, t) => deLlegada(q, t.D) },
    { id: 'mas-atrasada', manda: true, puntaje: (qn, t, q = t.q || qn) => quiere(q, /\b(?:odb|orden(?:es)? de compra|compra|orden)\b/) && quiere(q, /\bmas (?:se )?(?:atrasad|retrasad|demorad|demora)\w*|mayor (?:atraso|retraso|desviacion|demora)|mas dias de (?:atraso|retraso)|peor (?:atraso|desviacion)/) && !quiere(q, /\b(?:que|cual|cuales) (?:proveedor|modulo|subproyecto)|proveedores|\b(?:las|los) \d+\b|\btop\b|asistencia|preservaci/) ? 1.1 : 0, responde: (q, t) => { const ms = modulosDe(q), pv = provsDe(t.D, q), xs = porAtraso(t.D.podb.filter(o => o.dv != null && (!ms.length || ms.includes(o.mod)) && (!pv.length || pv.includes(o.prov)))), o = xs[0]; return o ? resp({ tablero: TAB, corte: t.D.corte, valor: o.dv, filas: xs.length, dato: `La ODB abierta más atrasada${ms.length ? ` de ${ms.join(' y ')}` : ''} es la ${o.odb} de ${o.prov}: ${desvio(o.dv)}.`, detalle: [`${o.tipo} · ${o.mod} ${o.sp} · requerida ${fechaCorta(o.f_req)} · proyectada ${fechaCorta(o.f_proy)}.`, 'Le siguen:'], lista: xs.slice(1, 6).map(renOdb), total: xs.slice(1, 6).length, destino: a('odb', { ficha: { id: o.k, tipo: 'odb' } }), sugerencias: ['¿Qué ODB están atrasadas?'] }) : null; } },
    { id: 'umbral-grupo', puntaje: (qn, t, q = t.q || qn) => UMBG.test(plano(q)) && umbralDe(q) && !quiere(q, /preservaci|asistencia|inventario|bodega|dias|%|por ciento|dossier|garantia/) && (quiere(q, /\bodb\b|ordenes|linea|tracking|compra/) || aquiAbierto(t, CL)) ? 1.12 : 0, responde: (q, t) => { const D = t.D, s = plano(q), u = umbralDe(q), g0 = UMBG.exec(s)[1], k = /subproy/.test(g0) ? 'sp' : /modul/.test(g0) ? 'm' : /espec/.test(g0) ? 'es' : 'pv', L = /linea/.test(s), fO = /atrasad|retrasad/.test(s) ? [tarde, 'atrasadas'] : /vencid/.test(s) ? [o => o.est === 'VENCIDA', 'vencidas'] : /vigente/.test(s) ? [o => o.est === 'VIGENTE', 'vigentes'] : /abiert|pendient/.test(s) ? [o => o.ab, 'abiertas'] : [() => true, ''], fL = /sin (?:comprar|odb)|por comprar/.test(s) ? [r => r.fte === 'sin', 'sin comprar'] : /pendient|por (?:llegar|recibir)|sin recibir/.test(s) ? [r => r.et !== 'Recibido', 'por recibir'] : [() => true, '']; const kO = { pv: 'prov', m: 'mod', sp: 'sp' }[k], xs = L || !kO ? D.L.filter(fL[0]) : D.odb.filter(fO[0]), de1 = L || !kO ? k : kO, nom = L || !kO ? `líneas ${fL[1]}`.trim() : `ODB ${fO[1]}`.trim(), g = [...agrupar(xs, x => x[de1])].filter(x => x[0]).map(x => [x[0], x[1].length]).sort((x, y) => y[1] - x[1]), ok = g.filter(x => u.pasa(x[1])), que = { pv: ['proveedor', 'proveedores'], m: ['módulo', 'módulos'], sp: ['subproyecto', 'subproyectos'], es: ['especialidad', 'especialidades'] }[k]; return resp({ tablero: TAB, corte: D.corte, valor: ok.length, filas: ok.length, total: ok.length, dato: `${plural(ok.length, ...que)} ${ok.length === 1 ? 'tiene' : 'tienen'} ${{ '>': 'más de', '<': 'menos de', '>=': 'al menos', '<=': 'hasta' }[u.op]} ${num(u.n)} ${nom}.`, lista: ok.map(([n, c]) => ({ t: `${n}: ${num(c)}` })), destino: L || !kO ? a('resumen') : a('odb', { e: { alc: fO[1] ? 'ab' : 'todas' } }) }); } },
    { id: 'prox30', manda: true, puntaje: (qn, t, q = t.q || qn) => quiere(q, /\blineas?\b/) && quiere(q, /proximos 30 dias/) && quiere(q, /\bl?lleg|entreg|vien/) && !quiere(q, /preservaci|asistencia|inventario|taladro|schedule/) && !modulosDe(q).length && !provsDe(t.D, q).length ? 1.2 : 0, responde: (q, t) => { const D = t.D, xs = D.L.filter(r => r.lli === 1).sort((x, y) => x.eta < y.eta ? -1 : 1), ve = D.L.filter(r => r.lli === 0).length; return resp({ tablero: TAB, corte: D.corte, valor: xs.length, filas: xs.length, total: xs.length, dato: `${plural(xs.length, 'línea llega', 'líneas llegan')} en los próximos 30 días.`, detalle: ['Se cuentan como en el tablero, desde el corte: es el estado de llegada «≤30 días».', ve ? `Aparte, ${plural(ve, 'línea tiene', 'líneas tienen')} la llegada vencida.` : ''], lista: xs.map(r => ({ t: r.de || r.ti, s: `${fechaCorta(r.eta)} · ${r.m} ${r.sp}${r.odb ? ` · ODB ${r.odb}` : ''}`, ficha: { id: String(r.i) } })), destino: verLineas({ ll: '≤30 días' }) }); } },
    { id: 'llega-rango', puntaje: (qn, t, q = t.q || qn) => t.fecha && (t.fecha.desde || t.fecha.hasta) && quiere(q, /\b(?:llega|llegan|llegara|llegaran|llegando|entregan?|entregaran?|viene|vienen)\b/) && !quiere(q, /\blineas?\b|pactad/) && !odbsDe(t.D, q).length && !quiere(q, /taladro|vendor|asistencia|turno|descanso|personal|ingres|inventario|preservaci|requer|requier|garantia|\bpozo|\bcuarto\b|schedule/) && (quiere(q, /\bodb\b|ordenes|compra|material|equipo|tracking|suministro|proveedor|linea/) || aquiAbierto(t, CL) || tipoEq(q)) ? 1.05 : 0, responde: (q, t) => { const D = t.D, f = t.fecha, ms = modulosDe(q), pv = provsDe(D, q), te = tipoEq(q), d = f.desde && f.desde > D.hoy ? f.desde : D.hoy, xs = D.L.filter(r => r.et !== 'Recibido' && r.fte !== 'sin' && r.eta && r.eta >= d && (!f.hasta || r.eta <= f.hasta) && (!ms.length || ms.includes(r.m)) && (!pv.length || pv.includes(r.pv)) && (!te || r.eq === te[1])), g = [...agrupar(xs, r => `${r.eta}|${r.m}|${r.odb || r.mr}`)].sort((x, y) => x[0] < y[0] ? -1 : 1), os = new Set(xs.map(r => r.odb).filter(Boolean)).size; const cuando = f.desde && f.desde > D.hoy ? f.hasta ? f.desde === f.hasta ? `el ${fechaCorta(f.desde)}` : `entre el ${fechaCorta(f.desde)} y el ${fechaCorta(f.hasta)}` : `desde el ${fechaCorta(f.desde)}` : f.hasta ? `hasta el ${fechaCorta(f.hasta)}` : 'en adelante';
      if (quiere(q, /\bodb\b|ordenes/)) { const ys = D.podb.filter(o => o.f_proy && o.f_proy >= d && (!f.hasta || o.f_proy <= f.hasta) && (!ms.length || ms.includes(o.mod)) && (!pv.length || pv.includes(o.prov)) && (!te || o.lin.some(r => r.eq === te[1]))).sort((x, y) => x.f_proy < y.f_proy ? -1 : 1); return resp({ tablero: TAB, corte: D.corte, valor: ys.length, filas: ys.length, total: ys.length, dato: ys.length ? `${plural(ys.length, 'ODB abierta', 'ODB abiertas')}${pv.length ? ` de ${pv.join(' y ')}` : ''} con llegada proyectada ${cuando}${f.texto ? ` (${f.texto})` : ''}.` : `No hay ODB abiertas con llegada proyectada ${cuando}${f.texto ? ` (${f.texto})` : ''}.`, detalle: [ys[0] ? `La primera, el ${fechaCorta(ys[0].f_proy)}: ODB ${ys[0].odb} de ${ys[0].prov}.` : ''], lista: ys.map(renOdb), destino: a('odb', { tabla: { id: 'trk-odb', col: 'n_proy', dir: 1 } }), sugerencias: ['¿Qué ODB están atrasadas?'] }); }
      return resp({ tablero: TAB, corte: D.corte, valor: os, filas: xs.length, total: g.length, dato: xs.length ? `${te ? `${te[1]}: ` : ''}${plural(os, 'ODB', 'ODB')} con llegada ${cuando} (${plural(xs.length, 'línea', 'líneas')})${f.texto ? `: ${f.texto}` : ''}.` : `No hay compras con llegada ${cuando}${f.texto ? `: ${f.texto}` : ''}.`, lista: g.map(([, rs]) => ({ t: `${fechaCorta(rs[0].eta)} · ${String(rs[0].ti || rs[0].de).slice(0, 90)}`, s: `${rs[0].odb ? `ODB ${rs[0].odb} · ` : ''}${rs[0].pv || 'sin proveedor'} · ${rs[0].m} ${rs[0].sp} · ${plural(rs.length, 'línea', 'líneas')}`, ficha: rs[0].o ? { id: rs[0].o.k, tipo: 'odb' } : null })), destino: a('odb', { tabla: { id: 'trk-odb', col: 'n_proy', dir: 1 } }), sugerencias: ['¿Qué líneas tienen la llegada vencida?'] }); } },
    { id: 'proveedor', puntaje: (q, t) => { const p = provsDe(t.D, q); return p.length !== 1 || quiere(q, COMPARA) || quiere(q, /inventario|preservaci|asistencia|garantia|contrato|ods\b|cuanto vale|por (?:modulo|subproyecto|estado)/) || modulosDe(q).length ? 0 : quiere(q, /como va|estado de|que tiene|que ha|que debe|pendiente|resumen|que (?:odb|ordenes)|cuantas (?:odb|ordenes)|odb/) ? quiere(q, /vigente|cerrad|cancelad|cargue|equipo|en (?:enero|febrero|marzo|abril)|esta semana|este mes/) ? 0 : .98 : quiere(q, /proveedor|odb/) ? .7 : 0; }, responde: (q, t) => deProveedor(t.D, q) },
    { id: 'atrasadas', puntaje: q => quiere(q, /\b(?:atrasad|retrasad|demorad)\w*/) && quiere(q, /\b(?:odb|ordenes|compras|proveedor|proveedores|equipos|materiales)\b/) && !quiere(q, /asistencia|preservaci|dossier|garantia|cuant[oa]s (?:dias|tiene)|\bmas\b|por proveedor|por modulo|por subproyecto|\b(?:los|las)\s+\d+\b|\btop\b/) ? modulosDe(q).length ? .98 : .8 : 0,
      responde: (q, t) => { if (provsDe(t.D, q).length === 1) return deProveedor(t.D, q); const ms = modulosDe(q), en = ms.length ? ` en ${ms.join(' y ')}` : '', xs = porAtraso(t.D.podb.filter(o => tarde(o) && (!quiere(q, /equipo/) || o.eq) && (!ms.length || ms.includes(o.mod)))), g = [...agrupar(xs, o => o.prov)].sort((x, y) => y[1].length - x[1].length); if (!xs.length) return resp({ tablero: TAB, corte: t.D.corte, valor: 0, filas: 0, dato: `No hay ODB atrasadas${en}.`, detalle: [`${en.trim() ? `ODB abiertas${en}` : 'ODB abiertas'}: ${num(t.D.odb.filter(o => o.ab && (!ms.length || ms.includes(o.mod))).length)}.`], destino: verOdb(ms.length === 1 ? ms[0] : '') }); return resp({ tablero: TAB, corte: t.D.corte, dato: `${plural(xs.length, 'ODB abierta', 'ODB abiertas')}${en} ${xs.length === 1 ? 'llega' : 'llegan'} después de lo requerido, de ${plural(g.length, 'proveedor', 'proveedores')}.`, detalle: [`Con más atrasadas: ${g.slice(0, 4).map(([p, os]) => `${p} (${os.length})`).join(', ')}.`, 'De la más atrasada a la menos atrasada:'], lista: xs.map(renOdb), total: xs.length, valor: xs.length, filas: xs.length, destino: verOdb(ms.length === 1 ? ms[0] : '', quiere(q, /equipo/) ? { cl: 'eq' } : {}), sugerencias: ['ODB atrasadas por proveedor', '¿Cuántas ODB están vencidas?'] }); } },
  ]),
  ejemplos: ['¿Qué ODB están atrasadas y de qué proveedor?', '¿Cuándo llega el transformador de 75 kVA?', '¿Cuál es la cobertura de materiales comprados?', '¿Qué materiales sin comprar tienen criticidad alta?', '¿Cómo va Hitachi con las ODB?', '¿Qué cambió en el tracking frente al corte anterior?', 'ODB abiertas por proveedor', 'Compare M3 y M4 en el tracking'],
  pruebas: D => {
    const B = D.podb, o1 = B[0], nk = k => B.filter(o => o.est === k).length, L = D.L, n = f => L.filter(f).length, o2 = B.find(o => o.avance && o.odb !== o1.odb) || o1, A = grupos(D), de = p => D.odb.filter(o => o.prov === p), hit = [...new Set(D.odb.map(o => o.prov))].find(p => /HITACHI/.test(p)), at = B.filter(tarde), des = o => ({ sec: SEC, tab: CL });
    const cer = D.odb.find(o => !o.ab && o.f_proy && D.odb.filter(x => x.odb === o.odb).length === 1), C = D.cmp, hoyR = hoyIso(), sem = masDias(hoyR, 30);
    return [
      { q: '¿Qué ODB están atrasadas y de qué proveedor?', espera: { valor: at.length, contiene: [o1.odb], destino: des() } },
      { q: 'cuantas odb estan vencidas y cuantas abiertas en el tracking', espera: { contiene: [`${num(nk('VENCIDA'))}`, `${num(B.length)}`] } },
      { q: 'cual es la odb mas atrasada', espera: { valor: Math.min(...at.map(o => o.dv)) } },
      { q: `de que proveedor es la odb ${o1.odb}`, espera: { contiene: [`es de ${o1.prov}`] } },
      { q: `cuanto vale la odb ${o1.odb}`, espera: { contiene: ['no trae su valor'] } },
      { q: 'lineas compradas que todavia no han llegado en el tracking', espera: { valor: n(r => r.et !== 'Recibido' && r.fte !== 'sin') } },
      { q: 'especialidades con mas de 100 lineas sin comprar', espera: { valor: [...agrupar(L.filter(r => r.fte === 'sin'), r => r.es)].filter(x => x[0] && x[1].length > 100).length } },
      { q: 'materiales criticos por comprar en M4', espera: { valor: sinComprar(L.filter(r => r.m === 'M4'), D.hoy).filter(g => g.c === 'alta').length } },
      { q: 'cuantas alertas hay en el tracking', espera: { valor: C ? C.filas[10][2] : 0 } },
      { q: 'odb atrazadas de los proveedores', espera: { valor: at.length } },
      { q: `cuando llega la odb ${o1.odb}`, espera: { contiene: [fechaCorta(o1.f_proy)], destino: des() } },
      { q: `que pasa con la ODB ${o2.odb}`, espera: { contiene: [o2.odb, o2.prov], destino: des() } },
      { q: `ultimo seguimiento de la odb ${o2.odb}`, espera: { contiene: [o2.ult.slice(0, 30)] } },
      { q: `que materiales trae la odb ${o2.odb}`, espera: { valor: o2.lin.length } },
      { q: `estado de la odb ${cer.odb}`, espera: { contiene: [etO(cer).toLowerCase()] } },
      { q: 'la odb 99999999 cuando llega', espera: { sinDatos: true } },
      { q: '¿Cuántas ODB abiertas hay?', espera: { valor: B.length } },
      { q: 'cuantas odb vencidas hay', espera: { valor: D.odb.filter(o => o.est === 'VENCIDA').length } },
      { q: 'cuántas ODB vigentes hay', espera: { valor: D.odb.filter(o => o.est === 'VIGENTE').length } },
      { q: 'odb pendientes de cargue en sap', espera: { valor: nk('RECIBIDA PEND. CARGUE SAP') } },
      { q: 'ODB abiertas por proveedor', espera: { contiene: [[...agrupar(B, o => o.prov)].sort((x, y) => y[1].length - x[1].length)[0][0]] } },
      { q: 'ODB abiertas por módulo', espera: { contiene: ['M4'] } },
      { q: 'las 5 odb mas atrasadas', espera: { contiene: B.slice(0, 5).map(o => o.odb) } },
      { q: 'cómo va Hitachi con las ODB', espera: { valor: de(hit).filter(o => o.ab).length, contiene: [hit] } },
      { q: 'que odb tiene pendientes hitachi', espera: { valor: de(hit).filter(o => o.ab).length } },
      { q: 'cuándo llega el transformador de 75 kva', espera: { contiene: ['ODB'], destino: des() } },
      { q: 'cuando llega la bomba booster', espera: { contiene: ['ODB'] } },
      { q: '¿cuándo llega lo próximo de Hitachi?', espera: { contiene: ['ODB'] } },
      { q: 'cuando llega el reactor nuclear del tracking', espera: { sinDatos: true } },
      { q: 'cobertura de materiales comprados', espera: { valor: r2(cobertura(L)) } },
      { q: 'qué porcentaje se ha recibido del tracking', espera: { valor: r1(100 * n(r => r.et === 'Recibido') / L.length) } },
      { q: 'cuantas mr hay emitidas', espera: { valor: mrs(L) } },
      { q: 'cuantas lineas estan en fabricacion', espera: { valor: n(r => r.et === 'En fabricación') } },
      { q: 'cuántas líneas hay en tránsito en M4', espera: { valor: n(r => r.et === 'En tránsito' && r.m === 'M4') } },
      { q: 'lineas en fabricacion por subproyecto', espera: { contiene: [[...agrupar(L.filter(r => r.et === 'En fabricación'), r => r.sp)].sort((x, y) => y[1].length - x[1].length)[0][0]] } },
      { q: 'cuantas lineas tienen la llegada vencida', espera: { valor: n(r => r.lli === 0) } },
      { q: 'lineas de especialidad cables en M3', espera: { valor: n(r => r.es === 'Cables' && r.m === 'M3') } },
      { q: 'materiales sin comprar con criticidad alta', espera: { valor: A.filter(g => g.c === 'alta').length } },
      { q: '¿cuántos materiales sin comprar hay?', espera: { valor: A.length } },
      { q: 'materiales sin comprar por criticidad', espera: { contiene: ['Alta', 'Media'] } },
      { q: 'transferencias sbt sin recibir', espera: { valor: traslados(D).length } },
      { q: 'qué cambió en el tracking frente al corte anterior', espera: { contiene: [fechaCorta(C.ant)], destino: des() } },
      { q: 'cuántas líneas pasaron a recibido', espera: { valor: C.mov[0][3].length } },
      { q: 'a cuantas lineas se les corrio la llegada mas tarde', espera: { valor: C.mov[4][3].length } },
      { q: 'cuanto cambio el % recibido del tracking', espera: { valor: r1(r1(C.filas[3][2]) - r1(C.filas[3][1])) } },
      { q: 'compare M3 y M4 en el tracking', espera: { contiene: ['M3', 'M4', 'Líneas'] } },
      { q: 'compare Hitachi con Schneider en odb', espera: { contiene: ['HITACHI', 'SCHNEIDER'] } },
      { q: 'qué significa SBT', espera: { contiene: ['transferencia'] } },
      { q: 'porcentaje de materiales comprado en m3', espera: { valor: r2(cobertura(D.L.filter(r => r.m === 'M3'))) } },
      { q: 'cual odb llega mas tarde', espera: { valor: D.odb.filter(o => o.ab && o.f_proy).map(o => o.f_proy).sort().pop() } },
      { q: 'odb de m4 atrasadas', espera: { valor: D.podb.filter(o => tarde(o) && o.mod === 'M4').length } },
      { q: 'odb atrasadas de m3', espera: { valor: D.podb.filter(o => tarde(o) && o.mod === 'M3').length } },
      { q: 'como se calcula la desviacion de una odb', espera: { contiene: ['requerida'] } },
      { q: 'qué es la criticidad de un material sin comprar', espera: { contiene: ['90 días'] } },
      { q: 'odb que llegan en los proximos 30 dias', espera: { valor: D.odb.filter(o => o.f_proy && o.f_proy >= hoyR && o.f_proy <= sem).length } },
      { q: 'lléveme a las odb vencidas', espera: { destino: des() } },
      { q: 'abra los cambios del tracking', espera: { destino: des() } },
      { q: 'muéstreme los materiales sin comprar', espera: { destino: des() } },
      { q: 'LINEAS DE PAD TILLAVA', espera: { valor: n(r => r.sp === 'Pad Tillavá') } },
      { q: 'de cuando son los datos del tracking', espera: { contiene: [fechaCorta(D.corte)] } },
    ];
  },
};
const porAbierta = os => [...os].sort((x, y) => y.ab - x.ab);
