// Lo que el asistente sabe del tablero de Inventarios: materiales en bodega, su valor, existencias por unidad, evolución por módulo y movimientos del corte.
// Las cifras salen de los mismos datos y funciones de `s/inventarios.js`. La cantidad nunca se suma entre unidades distintas.
import { num } from '../../util.js';
import { fechaCorta, mesCorto, plural, porc, millones, suma, agrupar } from '../../comun.js';
import { ALM, C1, UMB, MOV, ORIGEN, COMP, modN, almN, c1N, umbN, esSobrante, fechaDe, pareto } from '../../s/inventarios.js';
import { numerosEnPalabras } from '../lenguaje.js';
import { plano, palabras, utiles, raiz, parecida, elige, modulosDe, locsDe, quiere, COMPARA, CORTE, resp, enfrentar, definir, deltas, pideVer, dobles, aquiAbierto, ceden, esConsulta } from './tracking.js';

const TAB = 'Inventarios', SEC = 'suministro', CL = 'inventarios', T = 'inv', TM = 'inv-mov';
const a = (tab, mas = {}) => ({ sec: SEC, tab: CL, e: { tab, ...mas.e }, ...(mas.tabla ? { tabla: mas.tabla } : {}), ...(mas.ficha ? { ficha: mas.ficha } : {}), ...(mas.foco ? { foco: true } : {}) });
const v = r => r.valor, cop = n => `${millones(n || 0, 1)} COP`, pesos = n => `$ ${num(Math.round(n || 0))} COP`, items_ = n => plural(n, 'ítem', 'ítems');
const deMod = (D, m) => m ? D.items.filter(r => r.mod === m) : D.items;
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pct = (d, b) => b ? ` (${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(100 * d / b), 1)} %)` : '';
const cambio = (x, y) => Math.abs(y - x) < .5 ? 'sin cambio' : `${deltas(x, y, n => millones(n, 1))}${pct(y - x, x)}`;
const cantidades = rs => [...agrupar(rs, r => r.um)].map(([u, xs]) => ({ u, q: suma(xs, r => r.cantidad) })).sort((x, y) => y.q - x.q);
const enUnidades = rs => cantidades(rs).filter(o => o.q).map(o => `${num(o.q, o.q < 1000 ? 2 : 0)} ${umbN(o.u)}`).join(' · ');

// Los textos breves de SAP vienen en inglés: cada palabra del campo se busca también por su nombre de catálogo.
const INGLES = {
  transformador: ['transformer'], bomba: ['pump'], valvula: ['valve'], tuberia: ['pipe,', 'tube', 'pipe metallic'], tubo: ['pipe,', 'tube'], brida: ['flange'], codo: ['elbow'], empaque: ['gasket', 'packing'], empaquetadura: ['gasket', 'packing'], esparrago: ['stud'], tornillo: ['bolt', 'screw'], perno: ['bolt', 'stud'],
  tablero: ['switchboard', 'panel', 'cabinet'], gabinete: ['cabinet'], variador: ['drive', 'vfd', 'variador'], filtro: ['strainer', 'filter'], medidor: ['meter', 'gauge'], manometro: ['gauge, pressure'], transmisor: ['transmitter'], tanque: ['tank'], bateria: ['battery'], luminaria: ['luminaire', 'light'], cable: ['cable', 'wire'], alambre: ['wire'],
  tee: ['tee'], reduccion: ['reducer'], reductor: ['reducer'], niple: ['nipple'], tapon: ['cap', 'plug'], tapa: ['cap', 'cover'], reconectador: ['recloser'], seccionador: ['sectionalizer', 'disconnect'], pararrayo: ['arrester'], interruptor: ['switch', 'interrupter', 'breaker'], termometro: ['thermometer'], indicador: ['indicator'], extintor: ['extinguisher'],
  fusible: ['fuse'], ups: ['uninterruptable'], motor: ['motor'], modulo: ['module'], cupon: ['coupon'], trampa: ['trap, steam'], figura: ['figure 8'], union: ['coupling'], acople: ['coupling'], repuesto: ['spare parts', 'parts kit', 'repair kit'], plataforma: ['platform'], skid: ['skid'], generador: ['generator'], rodamiento: ['bearing'], conduit: ['conduit'], rejilla: ['grating'],
  bola: ['ball'], compuerta: ['gate'], globo: ['globe'], cheque: ['check'], retencion: ['check'], mariposa: ['butterfly'], alivio: ['relief'], ciega: ['blind'], espiral: ['spiral'], espirometalico: ['spiral'], presion: ['pressure'], temperatura: ['temperature'], nivel: ['level'], flujo: ['flow'], fibra: ['fiber'], instrumentacion: ['instrumentation'], control: ['control'], potencia: ['power'], comunicacion: ['communication'], centrifuga: ['centrifugal'], fuerza: ['power'], metalica: [', metallic'], metalico: [', metallic'], optica: ['optic'],
};
const formas = p => { const k = Object.keys(INGLES).find(x => parecida(raiz(p), raiz(x))); return [...new Set([raiz(p), ...(k ? [raiz(k), ...INGLES[k]] : [])])]; };
const FUERA = 'inventario inventarios bodega bodegas existencia existencias stock cantidad cantidades material materiales item items codigo codigos descripcion disponible disponibles disponibilidad valor vale valen cuesta cuestan plata dinero costo cop pesos queda quedan modulo tipo busqueme encuentre almacen total sap unidad unidades metro metros tablero equipo equipos'.split(' ');
const hay = r => r._as || (r._as = plano([r.material, r.texto_breve, r.texto_ext, r.pep, r.mascara, r.sistema, c1N(r.c1), r.clas2, r.diam, r.tag].filter(Boolean).join(' ')));
const breve = r => r._ab || (r._ab = plano(r.texto_breve));
// Una locación es la clasificación 2 del ítem, como el filtro de la pantalla. Los circuitos y tuberías que solo la nombran se cuentan aparte.
const enLoc = (r, l) => { if (/circuito|troncal/.test(plano(r.c2))) return false; const x = locsDe(r.c2); return x.length === 1 && x[0].p === l.p && x[0].n === l.n; };
function hallar(D, q) {
  const mods = modulosDe(q), locs = locsDe(q), propia = locs.map(l => D.items.some(r => enLoc(r, l)));
  const s = plano(q).replace(/\b(?:de |en )?(\d+(?:[ -]\d\/\d|\/\d)?) (?:pulgadas?|pulg|in)\b|(\d+(?:[ -]\d\/\d)?)["”]/g, ' '), medida = plano(q).match(/\b(\d+(?:[ -]\d\/\d+|\/\d+)?) ?(?:pulgadas?|pulg\b|in\b|["”])/);
  let ps = utiles(s, FUERA).filter(p => !/^m[345]$/.test(p) && !(mods.length && /^[345]$/.test(p)));
  if (/\btablero/.test(s) && !/\btableros? de (?:inventario|control de)/.test(s) && quiere(q, /cuantos tableros|hay tableros|tableros? electric/)) ps.unshift('tablero');
  if (locs.length) ps = ps.filter(p => !/^(case|cuma|embr|embrujo|emb|cmo)/.test(p) && !locs.some(l => +p === l.n));
  const fs = ps.map(formas), base = deMod(D, mods.length === 1 ? mods[0] : '').filter(r => (mods.length < 2 || mods.includes(r.mod)) && locs.every((l, i) => propia[i] ? enLoc(r, l) : l.re.test(hay(r))));
  // Primero por el nombre breve del material; si nada coincide, por todo el texto del ítem.
  let L = fs.length ? base.filter(r => fs.every(f => f.some(x => breve(r).includes(x)))) : base;
  if (!L.length) L = base.filter(r => fs.every(f => f.some(x => breve(r).includes(x) || hay(r).includes(` ${x}`) && f !== fs[0])));
  if (!L.length) L = base.filter(r => fs.every(f => f.some(x => hay(r).includes(x))));
  if (medida) { const n = medida[1].replace(' ', '-'), re = new RegExp(`(?:^|[^\\d/.-])${n.replace(/[/.]/g, '\\$&').replace('-', '[ -]')}(?![\\d/.])\\s*(?:in|"|pulg|x|$)`), M = L.filter(r => re.test(plano(r.diam)) || re.test(plano(r.texto_ext))); if (M.length) L = M; else if (fs.length) L = []; }
  const otros = locs.length && !fs.length ? D.items.filter(r => !L.includes(r) && (!mods.length || mods.includes(r.mod)) && locs.every(l => l.re.test(plano(`${r.clas2} ${r.texto_ext} ${r.pep}`)))) : [];
  return { L, mods, locs, ps, fs, otros, medida: medida ? medida[1] : '' };
}
// «el case 100 o el 392»: el número suelto que sigue a una locación es otra de la misma clase.
const delFiltro = rs => { const g = [...agrupar(rs, r => r.c2)].sort((x, y) => suma(y[1], v) - suma(x[1], v)); return g[0] ? g[0][1] : []; };   // como el filtro de la pantalla: una sola clasificación 2
const locsPar = q => locsDe(plano(q).replace(/\b(case|cuma|embrujo|embr|emb|cmo)([\s-]*\d{1,4})((?: (?:y|o|u|e|con|contra|vs|para|de|del|el|la|al|frente|a|que)){1,5}) (\d{2,4})\b(?! (?:items?|millones|materiales|dias))/g, '$1$2$3 $1 $4'));
const ren = r => ({ t: `${r.material || 'Sin código'} · ${r.tb}`, s: `${num(r.cantidad, 2)} ${umbN(r.um)} · ${cop(r.valor)} · ${r.mod} · ${r.sis} · ${almN(r.alm)}${r.diam && r.diam !== '0' ? ` · ${r.diam}` : ''}`, ficha: { id: String(r.i) } });
const porCodigo = (D, q) => { const ns = plano(q).match(/\b\d{5,12}\b/g) || []; return ns.length ? D.items.filter(r => ns.includes(String(r.material))) : []; };

function deCodigo(rs, D) {
  const r = rs[0], cods = new Set(rs.map(x => x.material));
  return resp({ tablero: TAB, corte: D.corte, filas: rs.length, valor: suma(rs, x => x.cantidad), lista: rs.length > 1 ? rs.map(ren) : [], total: rs.length,
    dato: `${cods.size > 1 ? `${num(cods.size)} códigos` : `${r.material} · ${r.tb}`}: ${enUnidades(rs) || 'sin existencias'}, por ${cop(suma(rs, v))}.`,
    detalle: [rs.length > 1 ? `Está en ${items_(rs.length)} de ${[...new Set(rs.map(x => modN(x.mod)))].join(' y ')}.` : `${modN(r.mod)} · ${c1N(r.c1)} · ${r.c2} · sistema ${r.sis} · almacén ${almN(r.alm)} · tipo ${r.tp}.`, cods.size === 1 && r.texto_ext ? String(r.texto_ext).slice(0, 220) : ''],
    destino: rs.length === 1 ? a('resumen', { ficha: { id: String(r.i) } }) : a('resumen', { foco: true, tabla: { id: T, q: r.material } }), sugerencias: [`¿Qué más hay de ${r.sis} en bodega?`] });
}
const mejorForma = (o, L) => [...o].map(x => [x, L.filter(r => hay(r).includes(x)).length]).sort((x, y) => y[1] - x[1])[0][0];
function deExistencias(q, D) {
  const H = hallar(D, q), que = [H.ps.join(' '), H.medida && `${H.medida}"`, H.locs.map(l => l.texto).join(' y '), H.mods.map(modN).join(' y ')].filter(Boolean).join(' · ');
  if (!H.L.length) return resp({ tablero: TAB, corte: D.corte, sinDatos: true, valor: 0, filas: 0, dato: `No tengo existencias de «${que}» en bodega.`, detalle: ['Pruebe con el código del material o con una palabra de su descripción.'], destino: a('resumen', { foco: true, tabla: { id: T } }) });
  const cs = cantidades(H.L), tipos = [...agrupar(H.L, r => r.tb)].sort((x, y) => y[1].length - x[1].length);
  // La búsqueda de la tabla es literal: se usa la palabra que más encuentra; sin ella, el filtro de módulo.
  const f = H.mods.length === 1 ? { mod: H.mods[0] } : {}, junta = H.fs.map(o => mejorForma(o, H.L)).join(' '), c2s = [...new Set(H.L.map(r => r.c2))], una = !H.locs.length && tipos.length === 1 && tipos[0][0] !== '(sin dato)', deC2 = H.locs.length === 1 && c2s.length === 1 ? c2s[0] : '', pal = una || deC2 && !H.fs[0] ? '' : H.fs[0] ? junta : H.locs[0] ? H.locs[0].texto : '';
  return resp({ tablero: TAB, corte: D.corte, valor: cs.length === 1 ? cs[0].q : H.L.length, filas: H.L.length, total: H.L.length, lista: H.L.map(ren),
    dato: `${que ? que[0].toUpperCase() + que.slice(1) : 'Inventario'}: ${enUnidades(H.L) || 'sin existencias'}, en ${items_(H.L.length)} por ${cop(suma(H.L, v))}.`,
    detalle: [H.otros.length ? `Además, ${plural(H.otros.length, 'ítem', 'ítems')} de circuitos o troncales ${H.otros.length === 1 ? 'la nombra' : 'la nombran'}, por ${cop(suma(H.otros, v))}; no se ${H.otros.length === 1 ? 'suma' : 'suman'} aquí.` : '', tipos.length > 1 ? `Principales: ${tipos.slice(0, 4).map(([t, rs]) => `${t} (${num(rs.length)})`).join(' · ')}.` : '', cs.length > 1 ? 'La cantidad va por unidad de medida: no se suma entre unidades distintas.' : ''],
    destino: a('resumen', { foco: true, tabla: { id: T, q: pal, f: { ...f, ...(una ? { tb: tipos[0][0] } : {}), ...(deC2 ? { clas2: deC2 } : {}) } } }), sugerencias: ['¿Cuáles son los 10 ítems de mayor valor?'] });
}
// Lo más costoso de un tipo de material: «las 3 válvulas más caras».
const TOPV = /\bmas (?:car|costos|valios)\w*|\bmayor(?:es)? valor\b|\bmas valen?\b|\b(?:vale|valen|cuesta|cuestan) mas\b(?! de\b)/, sinTop = q => plano(q).replace(/\bmas (?:car|costos|valios)\w*|\bmayor(?:es)? valor|\bmas valen?|\b(?:vale|valen|cuesta|cuestan) mas|\btop\b/g, ' ').replace(/(^|\b(?:los|las|top) )\d{1,2} (?!pulg|in\b|")/g, '$1 ');
function deTop(q, D) {
  const H = hallar(D, sinTop(q)), n = +(plano(q).match(/(?:^|\b(?:los|las|top) )(\d{1,2}) /) || [])[1] || (/\b(?:los|las)\b/.test(plano(q)) ? 8 : 1), xs = [...H.L].sort((x, y) => y.valor - x.valor).slice(0, n), que = [H.ps.join(' '), H.locs.map(l => l.texto).join(' y '), H.mods.map(modN).join(' y ')].filter(Boolean).join(' · ') || 'inventario';
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(xs[0].valor), filas: xs.length, total: xs.length, dato: n === 1 ? `Lo de mayor valor en «${que}» es ${xs[0].material || 'un ítem sin código'} · ${xs[0].tb}, por ${cop(xs[0].valor)}.` : `${items_(xs.length)} de mayor valor en «${que}», de ${num(H.L.length)}: suman ${cop(suma(xs, v))}.`, lista: xs.map(ren), destino: xs.length === 1 ? a('resumen', { ficha: { id: String(xs[0].i) } }) : a('resumen', { foco: true, tabla: { id: T, q: H.fs.map(o => mejorForma(o, H.L)).join(' '), col: 'valor', dir: -1 } }) });
}
// Valor de un módulo (o del total) y cómo cambió: contra el corte anterior, el cierre anterior y el inicio de la serie.
const serie = (p, m) => m ? p[m] || 0 : p.total;
function deValor(q, D) {
  const ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', rs = deMod(D, m), t = suma(rs, v), A = D.prev && D.prev.totales, x = A ? A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] : null, M = D.evol.mensual, pri = M[0], pen = M[M.length - 2];
  const porMod = !m && (quiere(q, /por modulo|cada modulo|modulos/) || ms.length > 1);
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(t), filas: rs.length,
    dato: `El inventario${m ? ` del ${modN(m).toLowerCase()}` : ''} vale ${cop(t)} en ${items_(rs.length)}${x != null ? `; frente al corte anterior: ${cambio(x, t)}` : ''}.`,
    detalle: [m ? `Es el ${porc(t, D.total, 1)} del valor en bodega.` : '', pri && pen ? `Frente al cierre de ${mesCorto(pen.f.slice(0, 7))}: ${cambio(serie(pen, m), t)} · desde ${mesCorto(pri.f.slice(0, 7))}: ${cambio(serie(pri, m), t)}.` : ''],
    lista: porMod || !m ? D.mods.map(k => { const y = suma(deMod(D, k), v), z = A ? A[`valor_${k.toLowerCase()}`] : null; return { t: `${modN(k)}: ${cop(y)}`, s: `${porc(y, D.total, 1)} del valor · ${items_(deMod(D, k).length)}${z != null ? ` · corte anterior: ${cambio(z, y)}` : ''}` }; }) : [],
    destino: quiere(q, /evolu|cambi|vari|subi|baj|histori|crec/) ? a('evolucion') : a('resumen', { tabla: { id: T, f: m ? { mod: m } : {} } }), sugerencias: ['¿Qué materiales entraron en el último corte?', '¿Cómo ha evolucionado el inventario en el año?'] });
}
function deEvolucion(q, D) {
  const modo = quiere(q, /corte|semana/) ? 'cortes' : 'mensual', pts = D.evol[modo], ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', rot = p => modo === 'mensual' ? mesCorto(p.f.slice(0, 7)) : fechaCorta(p.f), base = { tablero: TAB, corte: D.corte, destino: a('evolucion', { e: { evo: modo } }) };
  if (!pts.length) return resp({ ...base, sinDatos: true, dato: 'El tablero no trae la evolución del inventario.' });
  const n = i => serie(pts[i], m), u = pts.length - 1, mx = pts.reduce((x, p) => serie(p, m) > serie(x, m) ? p : x), mn = pts.reduce((x, p) => serie(p, m) < serie(x, m) ? p : x);
  return resp({ ...base, valor: Math.round(n(u) - n(0)), filas: pts.length, total: pts.length,
    dato: `${m ? modN(m) : 'El inventario'} pasó de ${cop(n(0))} (${rot(pts[0])}) a ${cop(n(u))} (${rot(pts[u])}): ${cambio(n(0), n(u))}.`,
    detalle: [`Máximo ${cop(serie(mx, m))} en ${rot(mx)} · mínimo ${cop(serie(mn, m))} en ${rot(mn)}.`], lista: pts.map((p, i) => ({ t: `${rot(p)}: ${cop(serie(p, m))}`, s: `${i ? `${cambio(n(i - 1), n(i))} frente al anterior` : 'primer dato'}${ORIGEN[p.src] ? ` · ${ORIGEN[p.src]}` : ''}` })).reverse(), sugerencias: ['¿Cómo cambió el inventario frente al corte anterior?'] });
}
// Los cierres de mes que nombra la pregunta. Un mes repetido en la serie se toma del año escrito o, sin él, el más reciente.
function mesesDe(D, q) {
  const s = plano(q), y = (s.match(/\b20\d\d\b/) || [])[0];
  return MES.map((t, i) => [s.search(new RegExp(`\\b${t}\\b`)), i]).filter(x => x[0] >= 0).sort((x, z) => x[0] - z[0]).map(([, i]) => D.evol.mensual.filter(p => +p.f.slice(5, 7) === i + 1 && (!y || p.f.startsWith(y))).pop()).filter(Boolean);
}
function deMeses(q, D) {
  const ps = mesesDe(D, q), ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', nom = p => mesCorto(p.f.slice(0, 7)), base = { tablero: TAB, corte: D.corte, destino: a('evolucion', { e: { evo: 'mensual' } }) }, p = ps[0];
  if (ps.length > 1) { const [x, y] = ps[0].f < ps[1].f ? ps : [ps[1], ps[0]]; return resp({ ...base, valor: Math.round(serie(y, m) - serie(x, m)), dato: `${m ? modN(m) : 'El inventario'} pasó de ${cop(serie(x, m))} en ${nom(x)} a ${cop(serie(y, m))} en ${nom(y)}: ${cambio(serie(x, m), serie(y, m))}.`, lista: D.mods.map(k => ({ t: modN(k), s: `${cop(x[k])} → ${cop(y[k])} · ${cambio(x[k] || 0, y[k] || 0)}` })) }); }
  return resp({ ...base, valor: Math.round(serie(p, m)), dato: `Al cierre de ${nom(p)} ${m ? `el ${modN(m).toLowerCase()}` : 'el inventario'} valía ${cop(serie(p, m))} (corte ${fechaCorta(p.f)}).`, detalle: [m ? '' : D.mods.map(k => `${modN(k)} ${cop(p[k])}`).join(' · '), `Hoy vale ${cop(suma(deMod(D, m), v))}: ${cambio(serie(p, m), suma(deMod(D, m), v))}.`] });
}
const TIPO = [[/entraron|entro|nuev|ingres/, 'nuevo'], [/salieron|salio|retir|despach|ya no/, 'salio'], [/subi|aument|crec/, 'sube'], [/baj|dismin|reduj/, 'baja']];
// «¿Subió o bajó el inventario?», «¿cuánto creció?»: el neto del corte, no la lista de lo que subió.
const VAR = 'subi|baj|aument|dismin|reduj|crec|cambi|vari|cay';
const CIERRE = /\bcierres?\b/, QUECAMBIO = /\bque (?:fue lo que )?(?:mas )?(?:ha |se )?(?:cambi|movi)(?:o|aron|ado)\b|\bcambios\b/;
const neto = q => { const s = plano(q); return !QUECAMBIO.test(s) && !/\b(?:materiales|items|codigos|cuales)\b|que (?:materiales?|items?) /.test(s) && new RegExp(`(?:${VAR})\\w* (?:o|y|u) (?:se )?(?:${VAR})|(?:cuanto|en cuanto|que tanto) (?:se )?(?:ha )?(?:${VAR})|(?:${VAR})\\w* (?:de |el |en )*(?:valor|inventario|bodega|stock)|(?:inventario|valor|bodega|stock)\\b.*\\b(?:${VAR})\\w*`).test(s); };
function deMovs(q, D) {
  const P = D.prev, base = { tablero: TAB, corte: D.corte };
  if (!P) return resp({ ...base, sinDatos: true, dato: 'El tablero no trae el corte anterior del inventario.', destino: a('cambios') });
  const k = neto(q) ? '' : (TIPO.find(x => x[0].test(plano(q))) || [])[1], ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', xs = D.movs.filter(x => (!k || x.tipo === k) && (!m || x.mod === m)), A = P.totales || {}, B = D.totales || {}, ant = fechaDe(P.corte_ant), act = fechaDe(P.corte_act);
  const lista = [...xs].sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif)).map(x => ({ t: `${x.mat} · ${x.tx || 'sin descripción'}`, s: `${MOV[x.tipo][0]} · ${deltas(x.v0, x.v1, n => millones(n, 1))} COP · cantidad ${num(x.q0, 2)} → ${num(x.q1, 2)} · ${x.mod} · ${x.c2 || almN(x.alm)}` }));
  const destino = a('cambios', { foco: !!k, tabla: { id: TM, f: { ...(k ? { tipo: k } : {}), ...(m ? { mod: m } : {}) } } });
  if (k) return resp({ ...base, dato: `${MOV[k][0]}: ${plural(xs.length, 'material', 'materiales')}${m ? ` del ${modN(m).toLowerCase()}` : ''} desde el corte anterior, entre el ${ant} y el ${act}, por ${deltas(0, suma(xs, x => x.dif), n => millones(n, 1))} COP.`, lista, total: xs.length, filas: xs.length, valor: xs.length, destino });
  const cl = m ? COMP.filter(c => c[1].endsWith(m.toLowerCase())) : COMP;
  return resp({ ...base, valor: Math.round((B[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0) - (A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0)), filas: xs.length, destino,
    dato: `Desde el corte anterior (del ${ant} al ${act}) el inventario${m ? ` del ${modN(m).toLowerCase()}` : ''} ${verbo(A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0, B[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0)} ${cambio(A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0, B[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0)}.`,
    detalle: [Object.keys(MOV).map(t => [t, xs.filter(x => x.tipo === t).length]).filter(x => x[1]).map(([t, n]) => `${MOV[t][0].toLowerCase()} ${num(n)}`).join(' · ')], lista: cl.map(([t, c, , d]) => ({ t, s: `${d ? cop(A[c]) : num(A[c])} → ${d ? cop(B[c]) : num(B[c])} · ${Math.abs((B[c] || 0) - (A[c] || 0)) < .5 ? 'sin cambio' : `${deltas(A[c] || 0, B[c] || 0, d ? n => millones(n, 1) : num)}${pct((B[c] || 0) - (A[c] || 0), A[c])}`}` })).slice(0, 8), sugerencias: ['¿Qué materiales entraron?', '¿Qué materiales salieron?', '¿Cuáles subieron de valor?'] });
}
const verbo = (x, y) => Math.abs(y - x) < .5 ? 'quedó' : y > x ? 'subió' : 'bajó';
// El movimiento más grande del corte: el de mayor diferencia de valor, o de un solo tipo si dicen entrada, salida, subida o bajada.
const MAYORMOV = /\b(?:mayor|mas grande|principal|mas (?:fuerte|importante))\b.*\b(?:movimiento|cambio|variacion|entrada|ingreso|salida|aumento|subida|bajada|disminucion)|\b(?:movimiento|cambio|variacion|entrada|ingreso|salida|aumento|subida|bajada)\w* (?:de \w+ )?(?:mas (?:grande|fuerte|importante)|mayor)|\b(?:que|cual) (?:fue el )?(?:material |item |fue lo que )?(?:que )?(?:mas )?(?:subio|bajo|entro|salio|aumento|cambio|vario) mas\b|\blo que mas (?:subio|bajo|entro|salio|cambio|vario)|\b(?:material|item) que mas (?:subio|bajo|cambio|vario)/;
function deMayorMov(q, D) {
  const P = D.prev, base = { tablero: TAB, corte: D.corte }; if (!P) return resp({ ...base, sinDatos: true, dato: 'El tablero no trae el corte anterior del inventario.', destino: a('cambios') });
  const s = plano(q), k = /entrad|entro|ingres/.test(s) ? 'nuevo' : /salid|salio/.test(s) ? 'salio' : /subi|aument/.test(s) ? 'sube' : /baj|dismin/.test(s) ? 'baja' : '', ms = modulosDe(q), xs = D.movs.filter(x => (!k || x.tipo === k) && (!ms.length || ms.includes(x.mod))).sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif)), x = xs[0];
  if (!x) return resp({ ...base, valor: 0, filas: 0, dato: `No hubo ${k ? `materiales en «${MOV[k][0].toLowerCase()}»` : 'movimientos'}${ms.length ? ` en ${ms.join(' y ')}` : ''} en el último corte.`, destino: a('cambios') });
  const ren = y => ({ t: `${y.mat} · ${y.tx || 'sin descripción'}: ${deltas(y.v0, y.v1, n => millones(n, 1))} COP`, s: `${MOV[y.tipo][0]} · cantidad ${num(y.q0, 2)} → ${num(y.q1, 2)} · ${y.mod} · ${y.c2 || almN(y.alm)}` });
  return resp({ ...base, valor: Math.round(Math.abs(x.dif)), filas: xs.length, total: xs.length, lista: xs.slice(0, 6).map(ren), destino: a('cambios', { foco: true, tabla: { id: TM, f: { ...(k ? { tipo: k } : {}), ...(ms.length === 1 ? { mod: ms[0] } : {}) } } }), dato: `El mayor movimiento${k ? ` («${MOV[k][0].toLowerCase()}»)` : ''} de valor del último corte fue ${deltas(x.v0, x.v1, n => millones(n, 1))} COP: ${x.tx || 'material'} ${x.mat}, ${x.c2 || almN(x.alm)} (${modN(x.mod)}).`, detalle: [`${MOV[x.tipo][0]}: cantidad ${num(x.q0, 2)} → ${num(x.q1, 2)}, entre el ${fechaDe(P.corte_ant)} y el ${fechaDe(P.corte_act)}.`] });
}
// «¿Qué clúster tiene más plata?», «¿cuál sistema tiene menos ítems?»: se agrupa y se da el primero con su cifra.
const GRUPOS = [[/\bcluster(?:e?s)?\b|locacion(?:es)?/, 'clúster', r => r.c2, 'clas2', 'sistemas'], [/clasificacion 2|\bdestinos?\b|\bfrentes?\b/, 'destino', r => r.c2, 'clas2', 'sistemas'], [/\bmodulos?\b/, 'módulo', r => r.mod, 'mod', 'resumen'], [/\bsistemas?\b/, 'sistema', r => r.sis, 'sistema', 'sistemas'], [/\balmacen(?:es)?\b/, 'almacén', r => r.alm, 'denom', 'resumen'], [/\btipos?\b/, 'tipo de material', r => r.tp, 'tipo', 'resumen'], [/clasificacion 1|\bareas?\b/, 'área', r => r.c1g, 'clas1', 'resumen']];
const grupoDe = q => { const s = plano(q); if (/\bdonde\b.*\b(?:mas|mayor(?: parte)?|concentra\w*)\b.*\b(?:plata|valor|dinero)\b/.test(s)) return GRUPOS.find(g => g[1] === 'sistema'); return /\b(?:que|cual(?:es)?|donde|en que)\b/.test(s) && /\b(?:mas|menos|mayor|menor)\b/.test(s) ? GRUPOS.find(g => new RegExp(`\\b(?:que|cual(?:es)?)(?: (?:es|son))?(?: (?:el|la|los|las))? (?:${g[0].source})`).test(s)) : null; };
function deMasGrupo(q, D) {
  const [, que, de1, campo, tab] = grupoDe(q), s = plano(q), ms = que === 'módulo' ? [] : modulosDe(q), cuenta = /item|material(?:es)?\b|codigo|referencia/.test(s) && !/plata|valor|vale|dinero|costos/.test(s), sob = /sobrante/.test(s), menos = /\b(?:menos|menor)\b/.test(s), rs = D.items.filter(r => (que !== 'clúster' || /^cluster$/i.test(r.c1g) && locsDe(r.c2).length === 1) && (!ms.length || ms.includes(r.mod)) && (!sob || esSobrante(r.denom_alm)));
  const val = xs => cuenta ? xs.length : suma(xs, v), g = [...agrupar(rs, de1)].filter(x => x[0]).map(([k, xs]) => [k, xs, val(xs)]).sort((x, y) => (menos ? 1 : -1) * (x[2] - y[2])), n1 = k => que === 'almacén' ? almN(k) : que === 'módulo' ? modN(k) : que === 'área' ? c1N(k) : k; if (!g.length) return null;
  const [k, xs, n] = g[0], tot = val(rs);
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(n), filas: g.length, total: g.length, dato: `${n1(k)} es el ${que} con ${menos ? 'menos' : 'más'} ${cuenta ? 'ítems' : 'plata'} en ${sob ? 'sobrantes' : 'inventario'}${ms.length ? ` de ${ms.join(' y ')}` : ''}: ${cuenta ? items_(n) : `${cop(n)} en ${items_(xs.length)}`}.`, detalle: [`Es el ${porc(n, tot, 1)} de lo que hay en ${plural(g.length, que, que === 'almacén' ? 'almacenes' : que === 'tipo de material' ? 'tipos de material' : que === 'clúster' ? 'clústeres' : `${que}s`)}.`], lista: g.map(([z, ys]) => ({ t: `${n1(z)}: ${cop(suma(ys, v))}`, s: `${items_(ys.length)}` })), destino: a(tab, que === 'área' ? {} : { foco: true, tabla: { id: T, f: { [campo]: k } } }) });
}
// «¿Cuántos clústeres tienen inventario?», «¿qué clústeres tienen más de 1.000 millones?»: se cuentan los grupos.
const PLURG = /\b(?:cuant[oa]s|que|cuales|los|las)? ?(clusters|clusteres|locaciones|modulos|sistemas|almacenes|tipos de material|clasificaciones)\b/;
const montoDe = q => { const m = /\b(mas de|menos de|por encima de|por debajo de|al menos|minimo|mayor(?:es)? a|menor(?:es)? a|superior(?:es)? a|superan?|pasan? de)\s*(?:los |las |\$)?\s*(\d[\d.,]*|un|mil)?\s*(mil millones|millones|millon|mil|items?|materiales|m)?\b/.exec(numerosEnPalabras(plano(q))); if (!m || !m[2]) return null; const x = m[2] === 'un' ? 1 : m[2] === 'mil' ? 1000 : +m[2].replace(/\.(?=\d{3})/g, '').replace(',', '.'), it = /item|material/.test(m[3] || ''); return { op: /menos|debajo|menor/.test(m[1]) ? -1 : 1, n: it ? x : x * (m[3] === 'mil millones' ? 1e9 : m[3] === 'mil' ? 1e3 : 1e6), it }; };
function deCuentaGrupo(q, D) {
  const w = PLURG.exec(plano(q))[1], G = GRUPOS.find(g => g[0].test(w.replace(/es\b(?= |$)/, m => /almacenes|locaciones|clasificaciones/.test(w) ? '' : m).replace('clasificacion', 'clasificacion 1'))), ms = G[1] === 'módulo' ? [] : modulosDe(q), u = montoDe(q), rs = D.items.filter(r => (G[1] !== 'clúster' || /^cluster$/i.test(r.c1g) && locsDe(r.c2).length === 1) && (!ms.length || ms.includes(r.mod)) && (!/sobrante/.test(plano(q)) || esSobrante(r.denom_alm)));
  const n1 = k => G[1] === 'almacén' ? almN(k) : G[1] === 'módulo' ? modN(k) : G[1] === 'área' ? c1N(k) : k, g = [...agrupar(rs, G[2])].filter(x => x[0]).map(([k, xs]) => [k, xs, suma(xs, v)]).filter(x => !u || u.op * ((u.it ? x[1].length : x[2]) - u.n) > 0).sort((x, y) => u && u.it ? y[1].length - x[1].length : y[2] - x[2]), pl = G[1] === 'almacén' ? 'almacenes' : G[1] === 'tipo de material' ? 'tipos de material' : G[1] === 'clúster' ? 'clústeres' : `${G[1]}s`;
  return resp({ tablero: TAB, corte: D.corte, valor: g.length, filas: g.length, total: g.length, dato: `${plural(g.length, G[1], pl)} ${g.length === 1 ? 'tiene' : 'tienen'} ${u ? `${u.op > 0 ? 'más' : 'menos'} de ${u.it ? items_(u.n) : cop(u.n)} en inventario` : 'material en bodega'}${ms.length ? ` en ${ms.join(' y ')}` : ''}.`, detalle: [g.length ? `En conjunto valen ${cop(suma(g, x => x[2]))}.` : ''], lista: g.map(([k, xs, n]) => ({ t: `${n1(k)}: ${cop(n)}`, s: items_(xs.length) })), destino: a(G[4]) });
}
// El mes con más o con menos inventario.
function deMesExtremo(q, D) {
  const s = plano(q), ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', menos = /\b(?:menos|menor|minimo|mas bajo|peor)\b/.test(s), xs = D.evol.mensual.map(p => [p, serie(p, m)]).sort((x, y) => (menos ? 1 : -1) * (x[1] - y[1])), nom = p => mesCorto(p.f.slice(0, 7)), x = xs[0]; if (!x) return null;
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(x[1]), filas: xs.length, total: xs.length, dato: `${nom(x[0])} fue el mes con ${menos ? 'menos' : 'más'} inventario${m ? ` en ${modN(m).toLowerCase()}` : ''}: ${cop(x[1])} al cierre.`, detalle: ['Se compara el último corte de cada mes; el mes en curso va parcial.'], lista: xs.map(([p, n]) => ({ t: `${nom(p)}: ${cop(n)}` })), destino: a('evolucion', { e: { evo: 'mensual' } }) });
}
// «¿Qué material tiene más unidades?»: el mayor de cada unidad de medida; no se comparan metros con unidades.
function deMasCantidad(q, D) {
  const H = hallar(D, plano(q).replace(/\b(?:mas|mayor)\b/g, ' ')), g = [...agrupar(H.L, r => r.um)].map(([u, xs]) => [u, [...agrupar(xs, r => r.material || r.tb)].map(([k, rs]) => [k, rs[0].tb, suma(rs, r => r.cantidad), rs]).sort((x, y) => y[2] - x[2])[0], xs.length]).filter(x => x[1][2]).sort((x, y) => y[2] - x[2]), pd = UNI.find(z => new RegExp(`\\b(?:mas|mayor cantidad de) (?:${z[2]})\\b`).test(plano(q))), o = g.find(x => pd && x[0] === pd[1]) || g[0]; if (!o) return null;
  const t = ([u, [k, tb, n]]) => `${k} · ${tb}: ${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}`;
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(o[1][2] * 100) / 100, filas: g.length, total: g.length, dato: `El de mayor cantidad en ${umbN(o[0])} es ${t(o)}.`, detalle: ['Va el mayor de cada unidad de medida: no se comparan unidades distintas.'], lista: g.filter(x => x !== o).map(x => ({ t: t(x) })), destino: a('resumen', { foco: true, tabla: { id: T, q: String(o[1][0]) } }) });
}
const NOAQUI = /tracking|\bodb\b|preservaci|rutina|asistencia|dossier|garantia|taladro|certific|\bods\b/, MESEXT = /\b(?:que|cual|cuando)\b.*\bmes\b.*\b(?:mas|menos|mayor|menor|maximo|minimo)\b|\bmes (?:con|de) (?:mas|menos|mayor|menor)\b/, SINMOV = /sin (?:ningun )?(?:movimiento|rotacion|moverse)|no se (?:han|ha) movido|no (?:han tenido|tienen) movimiento|(?:baja|poca) rotacion|obsolet|inmoviliz/;
// «¿Cuántos metros hay en stock?»: la cantidad de esa unidad, de todo o de un material.
const UNI = [[/\bmetros?\b(?! cu)/, 'M', 'metros'], [/\bunidades\b/, 'UN', 'unidades'], [/\bkits?\b/, 'KIT', 'kits'], [/\bskids?\b(?= en (?:unidad|sk))/, 'SK', 'skids'], [/\bjuegos?\b/, 'JT', 'juegos'], [/\bpies\b/, 'TF', 'pies']];
const uniDe = q => { const s = plano(q), m = /\bcuant[oa]s (\w+)/.exec(s); return m ? UNI.find(u => u[0].test(m[1])) : null; };
function deUnidad(q, D) {
  const [, u, t] = uniDe(q), H = hallar(D, plano(q).replace(/\b(?:kits?|juegos?|pies)\b/g, ' ')), L = H.L.filter(r => r.um === u), que = [H.ps.join(' '), H.locs.map(l => l.texto).join(' y '), H.mods.map(modN).join(' y ')].filter(Boolean).join(' · '), n = suma(L, r => r.cantidad), otras = cantidades(H.L).filter(o => o.u !== u && o.q);
  return resp({ tablero: TAB, corte: D.corte, valor: Math.round(n * 100) / 100, filas: L.length, total: L.length, dato: L.length ? `Hay ${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}${que ? ` de ${que}` : ' de material'} en stock, en ${items_(L.length)} por ${cop(suma(L, v))}.` : `No hay ${que || 'materiales'} en ${t} en este corte.`, detalle: [otras.length ? `Aparte: ${otras.slice(0, 3).map(o => `${num(o.q, o.q < 1000 ? 2 : 0)} ${umbN(o.u)}`).join(' · ')}. Las unidades distintas no se suman.` : ''], lista: [...L].sort((x, y) => y.cantidad - x.cantidad).map(ren), destino: que ? a('resumen', { foco: true, tabla: { id: T, q: H.fs.map(o => mejorForma(o, H.L)).join(' '), f: H.mods.length === 1 ? { mod: H.mods[0] } : {} } }) : a('resumen', { ficha: { id: 'cant', tipo: 'lista' } }) });
}
// Los temas de una pregunta doble sobre el inventario.
function ambitoI(D, q) { const H = hallar(D, q), ms = H.mods; return { L: H.L, D, resto: H.ps.some(p => !SOBRA.has(p)) && !H.L.length ? H.ps.join(' ') : '', txt: [H.ps.filter(p => !SOBRA.has(p)).join(' '), H.locs.map(l => l.texto).join(' y '), ms.map(modN).join(' y ')].filter(Boolean).join(' · '), q }; }
const SOBRA = new Set(['proyecto', 'proyectos']), SOBR = () => ({ foco: true, tabla: { id: T, f: { denom: 'SOBRANTE PROYECT' } } });
const TEMAS = D => [
  [/sobrantes?(?: de proyectos?)?/, A => { const xs = A.L.filter(r => esSobrante(r.denom_alm)), n = suma(xs, v); return [`sobrante de proyecto ${cop(n)} en ${items_(xs.length)}`, Math.round(n), a('resumen', SOBR())]; }],
  [/entraron|entradas|(?:materiales|items) nuevos/, A => movT(A, 'nuevo')], [/salieron|salidas/, A => movT(A, 'salio')], [/subieron(?: de valor)?/, A => movT(A, 'sube')], [/bajaron(?: de valor)?/, A => movT(A, 'baja')],
  [/cuanto (?:vale\w*|cuesta\w*|suma\w*|hay en plata)|\bvalor(?: total)?\b|cuanta plata(?: hay)?|cuanto dinero(?: hay)?|\bplata\b/, A => [`${cop(suma(A.L, v))}`, Math.round(suma(A.L, v)), a('resumen')]],
  [/cuant[oa]s (?:items?|materiales|codigos|referencias)(?! *(?:que |se |han? )*#)|numero de (?:items|materiales)/, A => [items_(A.L.length), A.L.length, a('resumen')]],
  [/cuant[oa]s (?:unidades|metros|kits)|que cantidad|cuanta cantidad/, A => [enUnidades(A.L), A.L.length, a('resumen'), 'Las unidades distintas no se suman.']],
  [/cuant[oa]s sistemas/, A => { const n = new Set(A.L.map(r => r.sis)).size; return [plural(n, 'sistema', 'sistemas'), n, a('sistemas')]; }], [/cuant[oa]s clusters/, A => { const n = new Set(A.L.filter(r => /^cluster$/i.test(r.c1g) && locsDe(r.c2).length === 1).map(r => r.c2)).size; return [plural(n, 'clúster', 'clústeres'), n, a('sistemas')]; }],
];
const movT = (A, k) => { const ms = modulosDe(A.q), xs = A.D.movs.filter(x => x.tipo === k && (!ms.length || ms.includes(x.mod))); return [`${MOV[k][0].toLowerCase()}: ${plural(xs.length, 'material', 'materiales')} (${deltas(0, suma(xs, x => x.dif), n => millones(n, 1))} COP)`, xs.length, a('cambios')]; };
// El catálogo de SAP está en inglés: cada tipología en español, y la familia a la que pertenece. Se lee de arriba abajo: gana la primera que coincide.
const FAMILIAS = [
  ['Válvulas', /VALVE|TRAP, STEAM|MANIFOLD/, ['válvula', 'valvulas'], 'VALVE'], ['Cables', /CABLE|^WIRE|HARNESS/, ['cable', 'cableado', 'alambre'], 'CABLE'],
  ['Codos', /ELBOW/, ['codo'], 'ELBOW'], ['Tes', /^TEE/, ['te', 'tee', 'tees'], 'TEE'], ['Bridas', /FLANGE|FIGURE 8|PADDLE/, ['brida', 'flanche', 'flanches'], 'FLANGE'], ['Reducciones', /REDUCER|SWAGE/, ['reducción', 'reductor', 'reductores'], 'REDUCER'],
  ['Empaques', /GASKET|PACKING|O-RING|^RING/, ['empaque', 'empaquetadura', 'empaquetaduras', 'juntas'], 'GASKET'], ['Espárragos y tornillería', /STUD|BOLT|THREAD$|^PIN/, ['espárragos', 'esparrago', 'tornillos', 'pernos', 'tornillería'], 'STUD'],
  ['Accesorios de tubería', /SOCKOLET|WELDOLET|THREDOLET|OUTLET FITTING|NIPPLE|COUPLING|^CAP|^PLUG|FITTING/, ['accesorios de tubería', 'acoples', 'niples', 'tapones'], 'FITTING'], ['Tubería', /PIPE|TUBE|CONDUIT/, ['tubería', 'tuberías', 'tubos', 'tubo'], 'PIPE'],
  ['Transformadores', /TRANSFORMER/, ['transformador', 'trafos', 'trafo'], 'TRANSFORMER'], ['Skids', /SKID/, ['skid', 'plataformas'], 'SKID'], ['Bombas', /PUMP/, ['bomba'], 'PUMP'], ['Transmisores', /TRANSMITTER/, ['transmisor'], 'TRANSMITTER'],
  ['Manómetros e indicadores', /GAUGE|INDICATOR|THERMOMETER|METER/, ['manómetros', 'manómetro', 'indicadores', 'termómetros', 'medidores'], 'GAUGE'], ['Tableros y gabinetes', /CABINET|SWITCHBOARD|PANEL|BOX/, ['tableros', 'gabinetes', 'tablero eléctrico', 'cajas'], 'CABINET'],
  ['Interruptores y protección eléctrica', /SWITCH|RECLOSER|SECTIONALIZER|ARRESTER|FUSE|INTERRUPTER/, ['interruptores', 'reconectadores', 'seccionadores', 'pararrayos', 'fusibles'], 'SWITCH'], ['Filtros', /STRAINER|FILTER/, ['filtro'], 'FILTER'], ['Repuestos y kits', /KIT|SPARE/, ['repuestos', 'repuesto'], 'KIT'],
];
// «Clúster» a secas nombra la locación, no el área: el área lleva otro nombre para que «qué clústeres…» no la filtre.
const EN_CLU = 'Clúster (clasificación 1)', areaN = x => c1N(x) === 'Clúster' ? EN_CLU : c1N(x);
const famDe = r => r._fam || (r._fam = (FAMILIAS.find(x => x[1].test(r.tb)) || ['Otros'])[0]), FAMV = Object.fromEntries(FAMILIAS.map(x => [x[0], x[2]]));
const ESPANOL = {
  'VALVE, BALL': ['válvula de bola', 'válvulas de bola'], 'VALVE, GATE': ['válvula de compuerta', 'válvulas de compuerta'], 'VALVE, GLOBE': ['válvula de globo', 'válvulas de globo'], 'VALVE, CHECK': ['válvula cheque', 'válvulas cheque', 'válvulas de retención'], 'VALVE, BUTTERFLY': ['válvula mariposa', 'válvulas mariposa'], 'VALVE, SAFETY RELIEF': ['válvula de alivio', 'válvulas de alivio', 'válvulas de seguridad'],
  'PIPE, METALLIC': ['tubería metálica'], 'PIPE, LINE, CARBON STEEL': ['tubería de línea', 'tubería de acero al carbono'], 'PIPE, NON METALLIC': ['tubería no metálica'], 'CARBON STEEL TUBE': ['tubo de acero al carbono'],
  'CABLE, INSTRUMENTATION, CONTROL': ['cable de instrumentación', 'cable de control'], 'CABLE, POWER ELECTRICAL': ['cable de potencia', 'cable de fuerza'], 'CABLE, COMMUNICATION, ASSY': ['cable de comunicación', 'cable de comunicaciones'], 'CABLE, FIBER OPTIC': ['fibra óptica'],
  'GAUGE, PRESSURE': ['manómetro', 'manómetros'], 'TRANSMITTER, TEMPERATURE': ['transmisor de temperatura', 'transmisores de temperatura'], 'TRANSMITTER, PRESSURE': ['transmisor de presión', 'transmisores de presión'], 'TRANSMITTER, LEVEL': ['transmisor de nivel', 'transmisores de nivel'], 'TRANSMITTER, FLOW': ['transmisor de flujo', 'transmisores de flujo'],
  'TRANSFORMER, POWER': ['transformador de potencia', 'transformadores de potencia'], 'PUMP, CENTRIFUGAL': ['bomba centrífuga', 'bombas centrífugas'], 'GASKET, SPIRAL WOUND': ['empaque espirometálico', 'empaques espirometálicos'], 'FLANGE, BLIND': ['brida ciega', 'bridas ciegas'], 'SWITCH, PRESSURE': ['interruptor de presión', 'presostatos'], RECLOSER: ['reconectador', 'reconectadores'],
};
const verItems = (f = {}) => {
  const fs = {}, q = []; Object.entries(f).forEach(([k, y]) => { y = Array.isArray(y) ? y[0] : y; if (typeof y !== 'string') return; const real = (o, x) => Object.keys(o).find(z => o[z] === x) || x;
    if (k === 'mod' || k === 'c2' || k === 'sis' || k === 'tp' || k === 'tb') fs[{ mod: 'mod', c2: 'clas2', sis: 'sistema', tp: 'tipo', tb: 'tb' }[k]] = y; else if (k === 'alm') fs.denom = real(ALM, y); else if (k === 'c1g') fs.clas1 = real(C1, y === EN_CLU ? 'Clúster' : y); else if (k === 'c1') fs.clas1d = real(C1, y); else if (k === 'material' || k === 'ext' || k === 'pep') q.push(y); else if (k === 'fam') { const x = FAMILIAS.find(z => z[0] === y); if (x) q.push(x[3]); } });
  return a('resumen', { foco: true, tabla: { id: T, q: q.join(' '), f: fs } });
};
const MODV = { M3: ['modulo 3', 'm3'], M4: ['modulo 4', 'm4'], M5: ['modulo 5', 'm5'] };
const DEFS = [
  [/pareto|80 ?%|concentra/, D => { const P = pareto(D.items, D.total); return `Concentración del valor: ordenados de mayor a menor valor, ${num(P.k80)} de ${items_(D.items.length)} suman el 80 % del valor en bodega.`; }, a('resumen', { ficha: { id: 'pareto', tipo: 'lista' } })],
  [/sobrante/, 'Sobrante de proyecto: materiales cuyo almacén se llama «Sobrante proyecto»; quedaron de un proyecto y siguen en bodega.', a('resumen', { tabla: { id: T, f: { denom: 'SOBRANTE PROYECT' } } })],
  [/garantia|discrepancia/, 'Equipos en garantía y discrepancia: tabla aparte del informe. Ya están incluidos en el valor en bodega y no se suman otra vez.', a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } })],
  [/\bumb\b|unidad/, `UMB: unidad de medida base de SAP. ${Object.entries(UMB).map(([k, t]) => `${k} ${t}`).join(' · ')}. La cantidad nunca se suma entre unidades distintas.`, a('resumen')],
  [/\bpep\b/, 'PEP: elemento del plan de estructura del proyecto en SAP. De su denominación sale el sistema al que pertenece el material.', a('resumen')],
  [/clasificacion 1/, 'Clasificación 1: área del proyecto a la que pertenece el material (Clúster, Estación Centauros · EP1 o Troncales y PAD).', a('resumen')],
  [/clasificacion 2/, 'Clasificación 2: clúster, troncal o subsistema de destino del material.', a('sistemas')],
  [/buzon|lozano|origen/, 'La evolución une dos fuentes: la tabla J. Lozano para los cierres más antiguos y, desde el cambio marcado en la gráfica, los informes del buzón de Inventarios.', a('evolucion')],
  [/cierre/, 'Cierre mensual: el último corte de cada mes. El mes en curso va parcial.', a('evolucion', { e: { evo: 'mensual' } })],
  [/entraron|salieron|movimiento/, 'Movimientos: entraron, si antes estaban en cero; salieron, si ahora están en cero; subieron o bajaron, si cambió el valor entre los dos cortes.', a('cambios')],
  [/valor|inventario/, 'Valor en bodega = suma del valor de libre utilización de SAP de cada ítem, en pesos colombianos (COP), de los módulos 3, 4 y 5.', a('resumen')],
];
const movN = t => MOV[t][0].replace(/ de valor$/, '');
const DE_AQUI = /inventario|bodega|existencia|\bstock\b|almacen\b|sobrante|guardad[oa]s?\b/;

// Datos de adquisición y almacenamiento: el informe los trae en algunos cortes y en otros vacíos; solo se ofrecen si hay alguno.
const ADQ = [
  [/orden(?:es)? de compra|\bocs?\b/, 'oc', 'la orden de compra', { k: 'oc', nombre: 'Orden de compra', sinonimos: ['oc'], tipo: 'texto', valor: r => r.oc ? String(r.oc) : '' }],
  [/dias? (?:de )?almacen|tiempo (?:de almacen|en bodega)|dias? en bodega|dias? (?:lleva|llevan|tiene|tienen)|antiguedad|mas antigu/, 'dias_alm', 'los días de almacenamiento', { k: 'dal', nombre: 'Días de almacenamiento', sinonimos: ['días almacenado', 'días en bodega', 'tiempo en bodega', 'tiempo de almacenamiento', 'días de almacenamiento'], tipo: 'num', unidad: 'días', valor: r => r.dias_alm === '' || r.dias_alm == null || isNaN(+r.dias_alm) ? null : +r.dias_alm }],
  [/(?:ubicacion|posicion|estante\w*|donde) .*\bbodega/, 'ubic_bodega', 'la ubicación en bodega', { k: 'ubo', nombre: 'Ubicación en bodega', sinonimos: ['posición en bodega', 'estantería'], tipo: 'texto', valor: r => r.ubic_bodega ? String(r.ubic_bodega) : '' }],
];
const conAdq = (D, k) => (D._adq || (D._adq = Object.fromEntries(ADQ.map(x => [x[1], D.items.some(r => r[x[1]] && String(r[x[1]]) !== '0')]))))[k];

export default {
  clave: CL, nombre: 'Inventarios en bodega',
  sinonimos: ['inventario', 'inventarios', 'bodega', 'existencias', 'stock', 'sobrante', 'materiales en bodega', 'valor en bodega', 'inbentario'],
  corte: D => D.corte,
  tablas: D => [
    { id: 'items', uno: 'ítem', varios: 'ítems', sinonimos: ['ítem', 'ítems', 'material', 'materiales', 'materiales en bodega', 'material en bodega', 'existencias', 'inventario'], filas: D.items, titulo: r => `${r.material || 'Sin código'} · ${r.tb}`,
      campos: [
        { k: 'valor', nombre: 'Valor', sinonimos: ['cuánto vale', 'vale', 'costo', 'plata', 'dinero', 'costosos', 'caros', 'valioso', 'valen', 'cuesta', 'cuestan', 'plata guardada', 'plata en bodega'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: v },
        { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: r => r.mod, valores: MODV },
        { k: 'alm', nombre: 'Almacén', sinonimos: ['almacenes', 'tipo de almacén'], tipo: 'cat', valor: r => almN(r.alm), valores: { 'Sobrante proyecto': ['sobrante', 'sobrantes', 'sobrante de proyecto'], 'Otros equipos / activos': ['otros equipos', 'otros activos'] } },
        { k: 'c1g', nombre: 'Clasificación 1', sinonimos: ['área del proyecto', 'clasificación'], tipo: 'cat', valor: r => areaN(r.c1g), valores: { [EN_CLU]: [], 'Estación Centauros · EP1': ['estación centauros', 'ep1', 'estación'], 'Troncales y PAD': ['troncales y pads'] } },
        { k: 'c1', nombre: 'Troncal o PAD', sinonimos: ['troncales', 'pads'], tipo: 'cat', valor: r => c1N(r.c1), valores: { 'PAD de inyección': ['pads de inyección', 'pad de inyeccion'], 'Troncales mecánicas': ['troncal mecánica'], 'Troncales eléctricas': ['troncal eléctrica'] } },
        { k: 'c2', nombre: 'Clasificación 2', sinonimos: ['locación', 'locaciones', 'subsistema', 'destino'], tipo: 'cat', valor: r => r.c2 },
        { k: 'clu', nombre: 'Clúster', sinonimos: ['clústeres', 'clusters', 'cluster', 'caso', 'casos', 'pozo'], tipo: 'cat', valor: r => /^cluster$/i.test(r.c1g) && locsDe(r.c2).length === 1 ? r.c2 : '' },
        { k: 'sis', nombre: 'Sistema', sinonimos: ['sistemas'], tipo: 'cat', valor: r => r.sis },
        { k: 'tp', nombre: 'Tipo', sinonimos: ['tipos', 'tipo de material', 'tipos de material'], tipo: 'cat', valor: r => r.tp, valores: { 'NC. VALVULAS Y ACCES': ['válvulas y accesorios'], 'NC. ELECTRICO': ['eléctrico', 'material eléctrico', 'eléctricos'], 'NC. INSTRUMENTOS/ELE': ['instrumentos', 'instrumentación'], 'NC. TUBERIAS': ['tipo tuberías'], 'NC. MECANICA': ['mecánica', 'mecánico'] } },
        { k: 'tb', nombre: 'Tipología', sinonimos: ['tipologías', 'descripción', 'texto breve'], tipo: 'cat', valor: r => r.tb, valores: ESPANOL },
        { k: 'fam', nombre: 'Familia de material', sinonimos: ['familia', 'familias', 'clase de material', 'clases de material'], tipo: 'cat', valor: famDe, valores: FAMV },
        { k: 'material', nombre: 'Código', sinonimos: ['código de material', 'código sap'], tipo: 'texto', valor: r => r.material || '' },
        { k: 'ext', nombre: 'Texto extendido', sinonimos: ['descripción larga'], tipo: 'texto', valor: r => r.texto_ext || '' },
        { k: 'pep', nombre: 'Elemento PEP', sinonimos: ['pep'], tipo: 'texto', valor: r => r.pep || '' },
        { k: 'diam', nombre: 'Diámetro', sinonimos: ['pulgadas'], tipo: 'texto', valor: r => r.diam && r.diam !== '0' ? r.diam : '' },
        // Sin `suma`: la cantidad solo se suma dentro de una misma unidad (lo hace la respuesta de existencias).
        { k: 'cant', nombre: 'Cantidad', sinonimos: ['cantidades'], tipo: 'num', decimales: 2, valor: r => r.cantidad },
        { k: 'um', nombre: 'Unidad de medida', sinonimos: ['umb', 'unidad'], tipo: 'cat', valor: r => umbN(r.um) },
        ...ADQ.filter(x => conAdq(D, x[1])).map(x => x[3]),
        { k: 'sob', nombre: 'Sobrante', sinonimos: ['es sobrante'], tipo: 'si', valor: r => esSobrante(r.denom_alm) }],
      columnas: ['mod', 'sis', 'alm', 'cant', 'um', 'valor'], orden: { k: 'valor', dir: -1 }, ficha: r => a('resumen', { ficha: { id: String(r.i) } }), verEn: verItems },
    { id: 'movs', uno: 'movimiento de inventario', varios: 'movimientos de inventario', sinonimos: ['movimientos', 'movimientos de materiales', 'movimiento'], filas: D.movs, titulo: m => `${m.mat} · ${m.tx || ''}`,
      campos: [{ k: 'tipo', nombre: 'Movimiento', sinonimos: ['tipo de movimiento'], tipo: 'cat', valor: m => movN(m.tipo), valores: { Entraron: ['entradas', 'entró'], Salieron: ['salidas', 'salió'], Subieron: ['subieron de valor'], Bajaron: ['bajaron de valor'] } }, { k: 'mod', nombre: 'Módulo', sinonimos: [], tipo: 'cat', valor: m => m.mod, valores: MODV },
        { k: 'mat', nombre: 'Código', sinonimos: ['material'], tipo: 'texto', valor: m => m.mat }, { k: 'c2', nombre: 'Clasificación 2', sinonimos: [], tipo: 'cat', valor: m => m.c2 || '' }, { k: 'alm', nombre: 'Almacén', sinonimos: [], tipo: 'cat', valor: m => almN(m.alm) },
        { k: 'dif', nombre: 'Variación del valor', sinonimos: ['variación'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: m => m.dif }, { k: 'v0', nombre: 'Valor antes', sinonimos: ['valor anterior'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: m => m.v0 }, { k: 'v1', nombre: 'Valor ahora', sinonimos: [], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: m => m.v1 }],
      columnas: ['tipo', 'mod', 'c2', 'dif'], orden: { k: 'dif', dir: -1 }, verEn: (f = {}) => { const y = Array.isArray(f.tipo) ? f.tipo[0] : f.tipo, k = Object.keys(MOV).find(z => movN(z) === y), m = Array.isArray(f.mod) ? f.mod[0] : f.mod; return a('cambios', { foco: true, tabla: { id: TM, f: { ...(k ? { tipo: k } : {}), ...(m ? { mod: m } : {}) } } }); } },
    { id: 'cierres', uno: 'cierre mensual del inventario', varios: 'cierres mensuales del inventario', sinonimos: ['cierres', 'cierre mensual', 'cierres mensuales', 'meses del inventario'], filas: (D.evol && D.evol.mensual) || [], titulo: p => mesCorto(p.f), soloNombrada: true,
      campos: [{ k: 'f', nombre: 'Fecha de cierre', sinonimos: ['mes', 'cierre'], tipo: 'fecha', valor: p => p.f }, { k: 'total', nombre: 'Valor total', sinonimos: ['valor', 'total', 'vale', 'valía'], tipo: 'num', unidad: 'COP', decimales: 0, valor: p => p.total }, ...D.mods.map(m => ({ k: m.toLowerCase(), nombre: `Valor de ${m}`, sinonimos: [`valor ${m}`], tipo: 'num', unidad: 'COP', decimales: 0, valor: p => p[m] || 0 }))],
      columnas: ['total', ...D.mods.map(m => m.toLowerCase())], orden: { k: 'f', dir: -1 }, verEn: () => a('evolucion') },
    { id: 'garantia', uno: 'equipo en garantía o discrepancia', varios: 'equipos en garantía o discrepancia', sinonimos: ['equipos en garantía del inventario', 'equipos en discrepancia', 'discrepancia', 'discrepancias'], filas: D.equipos, titulo: e => `${e.material} · ${e.texto_breve}`,
      campos: [{ k: 'est', nombre: 'Estado', sinonimos: [], tipo: 'cat', valor: e => e.est }, { k: 'mod', nombre: 'Módulo', sinonimos: [], tipo: 'cat', valor: e => e.mod, valores: MODV }, { k: 'odb', nombre: 'ODB', sinonimos: [], tipo: 'texto', valor: e => e.odb || '' }, { k: 'c2', nombre: 'Clúster', sinonimos: ['locación', 'caso'], tipo: 'cat', valor: e => e.clas2 || '' }, { k: 'valor', nombre: 'Valor', sinonimos: ['vale'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: v }],
      columnas: ['est', 'odb', 'c2', 'valor'], orden: { k: 'valor', dir: -1 }, ficha: () => a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }), verEn: () => a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }) },
  ],
  cifras: D => {
    const n = D.items.length, P = pareto(D.items, D.total), sob = D.items.filter(r => esSobrante(r.denom_alm)), vs = suma(sob, v), eq = D.equipos, veq = suma(eq, v), cs = cantidades(D.items);
    return [
      { id: 'valor', nombres: ['valor en bodega', 'valor del inventario', 'cuánto vale el inventario', 'valor total del inventario', 'plata en bodega'], valor: Math.round(D.total), texto: `El inventario en bodega vale ${pesos(D.total)} (${millones(D.total)}) en ${items_(n)}: ${D.mods.map(m => `${modN(m)} ${cop(suma(deMod(D, m), v))}`).join(' · ')}.`, como: 'Suma del valor de libre utilización de cada ítem de los módulos 3, 4 y 5.', destino: a('resumen') },
      { id: 'items', nombres: ['ítems de material', 'número de ítems', 'cuántos ítems hay en bodega'], valor: n, texto: `Hay ${items_(n)} en bodega: ${D.mods.map(m => `${modN(m)} ${num(deMod(D, m).length)}`).join(' · ')}.`, como: 'Cada renglón del informe consolidado es un ítem.', destino: a('resumen', { foco: true, tabla: { id: T } }) },
      { id: 'promedio', nombres: ['valor promedio por ítem', 'promedio por ítem'], valor: Math.round(D.total / (n || 1)), texto: `En promedio cada ítem vale ${pesos(D.total / (n || 1))}.`, como: 'Valor en bodega dividido entre el número de ítems.', destino: a('resumen') },
      { id: 'cantidad', nombres: ['cantidad en stock', 'cantidad en bodega', 'cuánto hay en stock'], valor: cs.length ? Math.round(cs[0].q * 100) / 100 : 0, texto: `En stock: ${cs.map(o => `${num(o.q, o.q < 1000 ? 2 : 0)} ${umbN(o.u)}`).join(' · ')}.`, como: 'La cantidad se suma por unidad de medida, nunca entre unidades distintas.', destino: a('resumen', { ficha: { id: 'cant', tipo: 'lista' } }) },
      { id: 'sobrante', nombres: ['sobrante de proyecto', 'valor del sobrante', 'cuánto vale el sobrante'], valor: Math.round(vs), texto: `El sobrante de proyecto vale ${cop(vs)} en ${items_(sob.length)}, el ${porc(vs, D.total, 1)} del valor en bodega.`, como: DEFS[1][1], destino: a('resumen', { tabla: { id: T, f: sob.length ? { denom: sob[0].alm } : {} } }) },
      { id: 'garantia', nombres: ['garantía y discrepancia', 'equipos en garantía del inventario', 'equipos en discrepancia'], valor: eq.length, texto: `Hay ${plural(eq.length, 'equipo', 'equipos')} en garantía o discrepancia por ${cop(veq)}: ${[...agrupar(eq, e => e.est)].map(([k, xs]) => `${k.toLowerCase()} ${num(xs.length)}`).join(' · ')}.`, como: DEFS[2][1], destino: a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }) },
      { id: 'pareto', nombres: ['ítems que concentran el 80 % del valor', 'concentración del valor', 'pareto', 'dónde está concentrado el valor'], valor: P.k80, texto: `${items_(P.k80)} de ${num(n)} (${porc(P.k80, n, 1)}) concentran el 80 % del valor: ${cop(P.v80)}.`, como: 'Ítems de mayor a menor valor hasta acumular el 80 %.', destino: a('resumen', { ficha: { id: 'pareto', tipo: 'lista' } }) },
    ];
  },
  destinos: D => [
    { nombres: ['inventarios', 'inventario', 'resumen del inventario'], texto: 'Inventarios · Resumen', ir: a('resumen') },
    { nombres: ['sistemas y materiales', 'inventario por sistema', 'tipos de material', 'tipologías'], texto: 'Inventarios · Sistemas y materiales', ir: a('sistemas') },
    { nombres: ['evolución del inventario', 'cierre mensual', 'evolución mensual del inventario'], texto: 'Inventarios · Evolución por cierre mensual', ir: a('evolucion', { e: { evo: 'mensual' } }) },
    { nombres: ['cortes semanales', 'evolución semanal del inventario', 'cortes semanales del inventario'], texto: 'Inventarios · Evolución por corte semanal', ir: a('evolucion', { e: { evo: 'cortes' } }) },
    { nombres: ['cambios del inventario', 'cambios del corte del inventario', 'movimientos de materiales', 'movimientos del inventario'], texto: 'Inventarios · Cambios del corte', ir: a('cambios') },
    ...Object.keys(MOV).filter(k => D.movs.some(m => m.tipo === k)).map(k => ({ nombres: [`materiales que ${MOV[k][0].toLowerCase()}`], texto: `Inventarios · ${MOV[k][0]}`, ir: a('cambios', { foco: true, tabla: { id: TM, f: { tipo: k } } }) })),
    { nombres: ['detalle de ítems', 'tabla del inventario', 'lista de ítems'], texto: 'Inventarios · Detalle de ítems', ir: a('resumen', { foco: true, tabla: { id: T } }) },
    { nombres: ['inventario por número de ítems', 'medir el inventario por ítems'], texto: 'Inventarios · Medido por ítems', ir: a('resumen', { e: { met: 'n' } }) },
    { nombres: ['inventario por valor', 'medir el inventario por valor'], texto: 'Inventarios · Medido por valor', ir: a('resumen', { e: { met: 'valor' } }) },
    { nombres: ['pareto del inventario', 'ítems del 80 %', 'concentración del valor'], texto: 'Inventarios · Ítems que concentran el 80 %', ir: a('resumen', { ficha: { id: 'pareto', tipo: 'lista' } }) },
    { nombres: ['garantía y discrepancia del inventario', 'equipos en discrepancia'], texto: 'Inventarios · Garantía y discrepancia', ir: a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }) },
    ...D.mods.map(m => ({ nombres: [`inventario del ${modN(m).toLowerCase()}`, `inventario ${m.toLowerCase()}`], texto: `Inventarios · ${modN(m)}`, ir: a('resumen', { tabla: { id: T, f: { mod: m } } }) })),
    ...[...new Set(D.items.map(r => r.alm))].map(x => ({ nombres: [`almacén ${almN(x).toLowerCase()}`, `inventario ${almN(x).toLowerCase()}`], texto: `Inventarios · Almacén ${almN(x)}`, ir: a('resumen', { tabla: { id: T, f: { denom: x } } }) })),
    ...[...new Set(D.items.map(r => r.c1g))].map(x => ({ nombres: [`inventario de ${c1N(x).toLowerCase()}`], texto: `Inventarios · ${c1N(x)}`, ir: a('resumen', { tabla: { id: T, f: { clas1: x } } }) })),
  ],
  especiales: ceden(['movimientos', 'discrepancia', 'sin-movimiento', 'frente', 'existencias'], [
    { ...definir(DEFS, TAB, D => D.corte), puntaje: q => { const s = plano(q), d = DEFS.findIndex(x => x[0].test(s)); return d < 0 || !quiere(q, /\bque (?:es|son|significa\w*|quiere decir)\b|\bsignific\w*|\bcomo se (?:calcula|mide|saca|cuenta|clasifica|define)\w*|\bdefin\w+|de donde sale/) || quiere(q, /tracking|preservaci|asistencia|dossier/) ? 0 : DE_AQUI.test(s) || d < 9 && d !== 2 ? .95 : 0; } },
    dobles({ temas: TEMAS, ambito: ambitoI, puente: ['cop'], tablero: TAB, clave: CL, corte: D => D.corte, mio: (s, t) => !/tracking|\bodb\b|preservaci|rutina|asistencia|dossier|garantia|taladro|certific|discrepancia|\bpromedio\b|\b\d{5,12}\b|\bods\b/.test(s) && (DE_AQUI.test(s) || aquiAbierto(t, CL)) }),
    { id: 'cuenta-grupo', puntaje: (qn, t, q = t.q || qn) => { const s = plano(q), w = PLURG.exec(s); return !w || NOAQUI.test(s) || /movimiento|clasificaciones 2/.test(s) || quiere(q, COMPARA) || grupoDe(q) || !(DE_AQUI.test(s) || aquiAbierto(t, CL)) ? 0 : montoDe(q) || new RegExp(`cuant[oa]s ${w[1]}\\b`).test(s) && !/\by (?:cuant|que)/.test(s) ? 1.2 : 0; }, responde: (q, t) => deCuentaGrupo(q, t.D) },
    { id: 'frente', puntaje: (qn, t, q = t.q || qn) => { const s = plano(q); if (!/\btroncal(?:es)?\b|\bpads?\b/.test(s) || !(DE_AQUI.test(s) || aquiAbierto(t, CL)) || NOAQUI.test(s) || quiere(q, COMPARA) || !/cuant|valor|vale|plata|\bhay\b|item|material|inventario/.test(s) || grupoDe(q) || montoDe(q) || /\bcorte\b|sobrante|\bpor (?:sistema|tipo|modulo|almacen)|\b(?:pad|troncal) (?!de\b|electric|mecanic|y\b)\w+/.test(s)) return 0; const H = hallar(t.D, s.replace(/\b(?:troncal(?:es)?|pads?|de inyeccion|inyeccion|electric[oa]s?|mecanic[oa]s?)\b/g, ' ')); return H.ps.length || H.locs.length ? 0 : 1.15; }, responde: (q, t) => {
      const D = t.D, s = plano(q), ms = modulosDe(q), tr = /\btroncal/.test(s), pa = /\bpads?\b/.test(s), el = /electric/.test(s), me = /mecanic/.test(s), G = D.items.filter(r => /^troncal|^pad/.test(plano(c1N(r.c1))) && (!ms.length || ms.includes(r.mod))), xs = G.filter(r => { const c = plano(c1N(r.c1)); return /^pad/.test(c) ? pa : tr && (el === me || /electric/.test(c) === el); }), g = [...agrupar(xs, r => c1N(r.c1))].sort((x, y) => suma(y[1], v) - suma(x[1], v)), nom = tr && pa ? 'Troncales y PAD' : g.map(x => x[0]).join(' y ') || (tr ? 'Troncales' : 'PAD'); if (!G.length) return null;
      return resp({ tablero: TAB, corte: D.corte, valor: /cuant[oa]s (?:items|materiales)/.test(s) ? xs.length : Math.round(suma(xs, v)), filas: xs.length, total: xs.length, dato: `${nom}${ms.length ? ` de ${ms.join(' y ')}` : ''}: ${cop(suma(xs, v))} en ${items_(xs.length)}.`, detalle: [g.length > 1 ? g.map(([k, rs]) => `${k} ${cop(suma(rs, v))}`).join(' · ') : '', enUnidades(xs)], lista: [...xs].sort((x, y) => y.valor - x.valor).map(ren), destino: a('resumen', { foco: true, tabla: { id: T, f: { ...(ms.length === 1 ? { mod: ms[0] } : {}), ...(g.length === 1 ? { clas1d: xs[0].c1 } : tr && pa ? { clas1: xs[0].c1g } : {}) } } }) }); } },
    { id: 'mes-extremo', puntaje: (qn, t, q = t.q || qn) => quiere(q, MESEXT) && !NOAQUI.test(plano(q)) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) ? 1.25 : 0, responde: (q, t) => deMesExtremo(q, t.D) },
    { id: 'mas-cantidad', manda: true, puntaje: (qn, t, q = t.q || qn) => quiere(q, /\bmas (?:unidades|metros|cantidad|existencias)\b|mayor cantidad/) && quiere(q, /\b(?:que|cual)\b/) && !quiere(q, /\bmas (?:unidades|metros) de\b/) && !grupoDe(q) && !NOAQUI.test(plano(q)) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) ? 1.2 : 0, responde: (q, t) => deMasCantidad(q, t.D) },
    { id: 'sin-movimiento', puntaje: (qn, t, q = t.q || qn) => quiere(q, SINMOV) && !quiere(q, /\b(?:modulos?|clasificacion|almacen(?:es)?|movimientos? de inventario)\b/) && !NOAQUI.test(plano(q)) && (quiere(q, DE_AQUI) || quiere(q, /material|item/) || aquiAbierto(t, CL)) ? 1.3 : 0, responde: (q, t) => { const D = t.D, mv = new Set(D.movs.map(x => String(x.mat))), xs = D.items.filter(r => !mv.has(String(r.material))); return resp({ tablero: TAB, corte: D.corte, sinDatos: true, valor: xs.length, filas: xs.length, dato: 'No tengo ese dato: el informe no trae la fecha del último movimiento de cada material.', detalle: [D.prev ? `Lo que sí sé: ${items_(xs.length)} de ${num(D.items.length)}, por ${cop(suma(xs, v))}, no cambiaron entre el ${fechaDe(D.prev.corte_ant)} y el ${fechaDe(D.prev.corte_act)}.` : ''], destino: a('cambios'), sugerencias: ['¿Qué materiales salieron en el último corte?'] }); } },
    { id: 'mas-grupo', puntaje: (qn, t, q = t.q || qn) => grupoDe(q) && !quiere(q, COMPARA) && !quiere(q, /tracking|\bodb\b|preservaci|rutina|asistencia|dossier|garantia|taladro|evoluc|corte anterior|corte pasado|movimiento|clasificacion 1 |unidad de medida|sobrante de|\bsubi|\bcrec/) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL) && quiere(q, /plata|valor|vale|dinero|item|material|costos/)) ? 1.2 : 0, responde: (q, t) => deMasGrupo(q, t.D) },
    { id: 'mayor-mov', puntaje: (qn, t, q = t.q || qn) => quiere(q, MAYORMOV) && !locsDe(q).length && !modulosDe(q).length && !quiere(q, /tracking|\bodb\b|preservaci|rutina|asistencia|dossier|garantia|taladro|certific|panorama|schedule/) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) ? 1.2 : 0, responde: (q, t) => deMayorMov(q, t.D) },
    { id: 'unidad-una', puntaje: (qn, t, q = t.q || qn) => uniDe(q) && !quiere(q, /tracking|\bodb\b|preservaci|asistencia|dossier|perfora|taladro|por unidad|requer/) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) && hallar(t.D, plano(q).replace(/\b(?:kits?|juegos?|pies)\b/g, ' ')).L.length ? 1.15 : 0, responde: (q, t) => deUnidad(q, t.D) },
    { id: 'codigo', puntaje: (q, t) => !quiere(q, /movimiento/) && porCodigo(t.D, q).length ? quiere(q, /\bodb\b|orden de compra/) ? .5 : .96 : 0, responde: (q, t) => deCodigo(porCodigo(t.D, q), t.D) },
    { id: 'codigo-no', puntaje: (q, t) => /\b\d{5,12}\b/.test(q) && quiere(q, /codigo|inventario|bodega|existencia|stock/) && !quiere(q, /\bodb\b/) && !porCodigo(t.D, q).length ? .9 : 0, responde: (q, t) => deExistencias(q, t.D) },
    { id: 'movimientos', orden: pideVer, puntaje: (q, t) => { const s = plano(q); if (CIERRE.test(s) || /\bmovimientos? de inventario\b/.test(s) && esConsulta(q, t)) return 0; if (neto(q) && (DE_AQUI.test(s) || aquiAbierto(t, CL)) && /\bcorte\b|semana pasada/.test(s) && !/tracking|odb|preservaci/.test(s)) return 1.1; if (/tracking|odb|linea|preservaci|rutina|asistencia|taladro|turno|dossier/.test(s)) return 0; if (QUECAMBIO.test(s) && (DE_AQUI.test(s) || aquiAbierto(t, CL)) && !mesesDe(t.D, q).length && !/evoluc|en el ano|por mes/.test(s)) return 1.12; const k = TIPO.some(x => x[0].test(s)); return k && (/material|item|bodega|inventario/.test(s) || aquiAbierto(t, CL)) && !/existencia|cuanto vale|\bmes(?:es)?\b|\bano\b|evoluc/.test(s) ? /\bcorte\b/.test(s) && (DE_AQUI.test(s) || aquiAbierto(t, CL)) ? 1.12 : .92 : DE_AQUI.test(s) && CORTE.test(s) && !/cuanto (?:vale|valen)|por modulo|cada modulo|en el ano/.test(s) ? .92 : 0; }, responde: (q, t) => deMovs(q, t.D) },
    { id: 'meses', puntaje: (q, t) => quiere(q, DE_AQUI) && !quiere(q, CIERRE) && mesesDe(t.D, q).length ? .95 : 0, responde: (q, t) => deMeses(q, t.D) },
    { id: 'evolucion', orden: pideVer, puntaje: (q, t) => !quiere(q, CIERRE) && !quiere(q, /\bmovimientos?\b/) && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) && !quiere(q, /tracking|preservaci|dossier|asistencia|taladro/) && (quiere(q, /evoluc|tendencia|histori|en el ano|ultimos meses|mes a mes|por mes|cada mes|crecido|curva|semana a semana|cortes semanales/) || neto(q) && !quiere(q, /\bcorte\b/)) ? .93 : 0, responde: (q, t) => deEvolucion(q, t.D) },
    { id: 'comparar-loc', manda: true, puntaje: (qn, t, q = t.q || qn) => locsPar(q).length > 1 && (quiere(q, DE_AQUI) || aquiAbierto(t, CL)) && (quiere(q, COMPARA) || quiere(q, /\b(?:mas|menos|mayor|menor|cual|donde)\b/)) && !NOAQUI.test(plano(q)) ? 1.25 : 0, responde: (q, t) => { const D = t.D, xs = locsPar(q).map(l => ({ l, rs: delFiltro(D.items.filter(r => enLoc(r, l))) })).map(x => ({ ...x, n: suma(x.rs, v) })).sort((x, y) => y.n - x.n), menos = /\b(?:menos|menor)\b/.test(plano(q)), g = menos ? xs[xs.length - 1] : xs[0], o = menos ? xs[0] : xs[1]; return resp({ tablero: TAB, corte: D.corte, valor: Math.round(g.n), filas: suma(xs, x => x.rs.length), total: xs.length, dato: `${g.l.texto} tiene ${menos ? 'menos' : 'más'} en bodega: ${cop(g.n)}, frente a ${cop(o.n)} de ${o.l.texto}.`, detalle: [`La diferencia es de ${cop(Math.abs(g.n - o.n))}.`], lista: xs.map(x => ({ t: `${x.l.texto}: ${cop(x.n)}`, s: `${items_(x.rs.length)}${x.rs.length ? ` · ${enUnidades(x.rs)}` : ''}` })), destino: a('resumen', { foco: true, tabla: { id: T, f: { ...(g.rs[0] ? { clas2: g.rs[0].c2 } : {}) } } }) }); } },
    { id: 'comparar', manda: true, puntaje: q => quiere(q, COMPARA) && quiere(q, DE_AQUI) && modulosDe(q).length > 1 ? .95 : 0,
      responde: (q, t) => { const [m, n] = modulosDe(q), x = { nombre: m, filas: deMod(t.D, m) }, y = { nombre: n, filas: deMod(t.D, n) }, A = (t.D.prev && t.D.prev.totales) || {}, vx = suma(x.filas, v), vy = suma(y.filas, v);
        return resp({ tablero: TAB, corte: t.D.corte, valor: Math.round(vx - vy), filas: x.filas.length + y.filas.length, dato: `${modN(m)} vale ${cop(vx)} y ${modN(n).toLowerCase()} ${cop(vy)}: ${cop(Math.abs(vx - vy))} de diferencia.`,
          lista: [...enfrentar(x, y, [['Ítems', r => r.length], ['Valor', r => suma(r, v), cop], ['Promedio por ítem', r => r.length ? suma(r, v) / r.length : null, cop], ['Sobrante de proyecto', r => suma(r.filter(z => esSobrante(z.denom_alm)), v), cop], ['Sistemas', r => new Set(r.map(z => z.sis)).size]]), { t: 'Cambio frente al corte anterior', s: `${m} ${cambio(A[`valor_${m.toLowerCase()}`] || 0, vx)} · ${n} ${cambio(A[`valor_${n.toLowerCase()}`] || 0, vy)}` }], destino: a('resumen') }); } },
    { id: 'valor', manda: true, puntaje: (q, t) => { const s = plano(q); return !/cuanto (?:vale|valen|cuesta|hay en plata|suma)|valor|plata|dinero/.test(s) || !(DE_AQUI.test(s) || t && aquiAbierto(t, CL)) || NOAQUI.test(s) || grupoDe(q) || montoDe(q) || /sobrante|garantia|discrepancia|promedio|mayor|menor|menos|mas (?:caro|costoso|valios)|top|por (?:sistema|almacen|tipo|clasific)|80/.test(s) || locsDe(q).length || t && hallar(t.D, q).ps.some(p => !/^(cambi|vari|subi|baj|anterior|corte|cada|bien|evolu|sum)/.test(p)) ? 0 : /cambi|vari|por modulo|cada modulo/.test(s) ? .95 : .9; }, responde: (q, t) => deValor(q, t.D) },
    { id: 'top', puntaje: (q, t) => { if (!TOPV.test(plano(q)) || !(quiere(q, DE_AQUI) || aquiAbierto(t, CL) || quiere(q, /material/)) || grupoDe(q) || quiere(q, /por (?:sistema|almacen|tipo|clasific|modulo)|tracking|preservaci|equipo|\bods\b|\bodb\b/)) return 0; const H = hallar(t.D, sinTop(q)); return !H.L.length ? 0 : H.ps.length || H.locs.length ? .98 : quiere(q, /\b(?:que|cual) (?:es )?(?:el |lo )?(?:material|item|codigo|mas)\b|\bel (?:material|item) (?:que )?mas\b/) && !quiere(q, /\b(?:los|las) \d|cuanto valen/) ? 1.1 : 0; }, responde: (q, t) => deTop(q, t.D) },
    { id: 'sobrante-mod', manda: true, orden: pideVer, puntaje: q => quiere(q, /sobrante/) && !quiere(q, COMPARA) && !quiere(q, /\bque (?:es|significa)\b|preservaci|asistencia|tracking|dias/) ? modulosDe(q).length || quiere(q, /por modulo|cada modulo/) ? .98 : quiere(q, /plata|dinero|cuanto|valor|vale\w*|\bhay\b|tenemos/) && !quiere(q, /mas car|mas costos|\bmayor|\btop\b|por (?:sistema|tipo)|cuantos/) ? 1.2 : 0 : 0, responde: (q, t) => { const D = t.D, ms = modulosDe(q), S = D.items.filter(r => esSobrante(r.denom_alm) && (!ms.length || ms.includes(r.mod))), vs = suma(S, v), f = S.length ? { denom: S[0].denom_alm, ...(ms.length === 1 ? { mod: ms[0] } : {}) } : {}; return resp({ tablero: TAB, corte: D.corte, valor: Math.round(vs), filas: S.length, dato: `El sobrante de proyecto${ms.length ? ` de ${ms.map(modN).join(' y ').toLowerCase()}` : ''} vale ${cop(vs)} en ${items_(S.length)}.`, detalle: [`Es el ${porc(vs, ms.length ? suma(D.items.filter(r => ms.includes(r.mod)), v) : D.total, 1)} del valor en bodega${ms.length ? ' de ese módulo' : ''}.`], lista: ms.length === 1 ? S.sort((x, y) => y.valor - x.valor).map(ren) : D.mods.map(m => [m, S.filter(r => r.mod === m)]).filter(x => x[1].length).map(([m, rs]) => ({ t: `${modN(m)}: ${cop(suma(rs, v))}`, s: items_(rs.length) })), destino: a('resumen', { foco: true, tabla: { id: T, f } }) }); } },
    { id: 'sindato', puntaje: (qn, t, q = t.q || qn) => quiere(q, DE_AQUI) && ADQ.some(x => x[0].test(plano(q)) && !conAdq(t.D, x[1])) ? 1.3 : 0, responde: (q, t) => { const x = ADQ.find(y => y[0].test(plano(q)) && !conAdq(t.D, y[1])), de1 = (plano(q).match(/\b\d{5,12}\b|\b[a-z]{2,5}[- ]?\d{3,5}\b/) || [])[0]; return resp({ tablero: TAB, corte: t.D.corte, sinDatos: true, valor: 0, dato: `No tengo ese dato: el informe de este corte trae ${x[2]} sin diligenciar${de1 ? `, también para ${de1.toUpperCase()}` : ''}.`, detalle: [x[1] === 'dias_alm' ? 'El tablero de Preservación sí tiene los días de almacenamiento de sus equipos.' : x[1] === 'oc' ? 'Las órdenes de compra están en el Tracking.' : ''], destino: a('resumen'), sugerencias: x[1] === 'dias_alm' ? ['¿Qué equipos en preservación tienen más días almacenados?'] : x[1] === 'oc' ? ['¿Qué ODB están abiertas?'] : ['¿Cuánto vale el inventario por almacén?'] }); } },
    { id: 'unidad', puntaje: q => quiere(q, /por unidad|cada unidad|unidad(?:es)? de medida/) && quiere(q, DE_AQUI) ? .98 : 0, responde: (q, t) => { const D = t.D, ms = modulosDe(q), g = [...agrupar(ms.length ? D.items.filter(r => ms.includes(r.mod)) : D.items, r => r.um)].map(([u, xs]) => [u, suma(xs, r => r.cantidad), xs.length, suma(xs, v)]).sort((x, y) => y[1] - x[1]); return resp({ tablero: TAB, corte: D.corte, valor: g.length, filas: g.length, total: g.length, dato: `En stock${ms.length ? ` de ${ms.join(' y ')}` : ''}: ${g.slice(0, 3).map(([u, n]) => `${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}`).join(' · ')}.`, detalle: ['Las unidades distintas no se suman.'], lista: g.map(([u, n, k, val]) => ({ t: `${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}`, s: `${items_(k)} · ${cop(val)}` })), destino: a('resumen', { ficha: { id: 'cant', tipo: 'lista' } }) }); } },
    { id: 'pareto', puntaje: q => quiere(q, /pareto|80 ?%|80 por ciento|concentra/) && !quiere(q, /mayoria|movimiento|entregad|\b(?:que|cual) (?:modulo|sistema|almacen|cluster|tipo|clasific)|\bmas\b/) && !quiere(q, /preservaci|tracking/) ? .93 : 0, responde: (q, t) => { const P = pareto(t.D.items, t.D.total), xs = t.D.items.slice(0, P.k80); return resp({ tablero: TAB, corte: t.D.corte, valor: P.k80, filas: P.k80, total: P.k80, dato: `${items_(P.k80)} de ${num(t.D.items.length)} (${porc(P.k80, t.D.items.length, 1)}) concentran el 80 % del valor: ${cop(P.v80)}.`, lista: xs.map(ren), destino: a('resumen', { ficha: { id: 'pareto', tipo: 'lista' } }) }); } },
    { id: 'discrepancia', puntaje: q => modulosDe(q).length || locsDe(q).length ? 0 : quiere(q, /discrepancia/) || quiere(q, /garantia/) && quiere(q, /inventario|bodega/) ? .93 : 0, responde: (q, t) => { const E = t.D.equipos; return resp({ tablero: TAB, corte: t.D.corte, valor: E.length, filas: E.length, total: E.length, dato: `${plural(E.length, 'equipo', 'equipos')} en garantía o discrepancia, por ${cop(suma(E, v))}.`, detalle: ['Ya están incluidos en el valor en bodega.', E.length && E.every(e => e.est === 'Sin estado') ? 'En este corte el informe no dice cuál está en garantía y cuál en discrepancia.' : ''], lista: E.map(e => ({ t: `${e.material} · ${e.texto_breve}`, s: `${e.est} · ODB ${e.odb || '—'} · ${e.clas2 || '—'} · ${cop(e.valor)}` })), destino: a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }) }); } },
    { id: 'existencias', puntaje: (q, t) => { const s = plano(q); if (montoDe(q) || /movimientos?\b|\bfaltan?\b|tracking|\bodb\b|preservaci|rutina|riesgo|asistencia|dossier|llega|proveedor|garantia|por (?:sistema|almacen|tipo|clasific|modulo|unidad)|\btop\b|mayor|\b(?:los|las) \d+ (?:item|material)|sobrante|promedio|menor/.test(s) || /\bequipos?\b/.test(s) && !/inventario|stock/.test(s) && aquiAbierto(t, 'preservacion')) return 0;
      const pide = DE_AQUI.test(s) || aquiAbierto(t, CL) && /\bhay\b|\bvale|cuant|tenemos/.test(s) || /\bcuant[oa]s?\b.*\b(?:hay|tenemos|quedan?|existen)\b|\bhay\b|\btenemos\b|\bque materiales\b|disponib/.test(s); if (!pide) return 0; const H = hallar(t.D, q); return !H.ps.length && !H.locs.length && !H.medida ? 0 : H.L.length ? /\b(?:valor|vale|valen|plata)\b/.test(s) && !/\bhay\b|existencia/.test(s) && /\btroncales\b|\bpads?\b|\bclusters\b|\bestacion\b|\bep-?1\b/.test(s) ? .5 : DE_AQUI.test(s) || aquiAbierto(t, CL) || /que materiales|disponib/.test(s) ? .9 : .62 : DE_AQUI.test(s) && /existencia|\bstock\b|\bhay\b|tenemos|quedan?\b/.test(s) ? .9 : 0; }, responde: (q, t) => deExistencias(q, t.D) },
  ]),
  ejemplos: ['¿Cuánto vale el inventario por módulo y cómo cambió?', '¿Cuántas válvulas de bola hay en bodega?', '¿Cuáles son los 10 ítems de mayor valor?', '¿Qué materiales salieron en el último corte?', '¿Cuánto vale el sobrante de proyecto?', 'Inventario por sistema', 'Compare el inventario de M3 y M4', '¿Cuánto valía el inventario en octubre?'],
  pruebas: D => {
    const I = D.items, n = f => I.filter(f).length, des = { sec: SEC, tab: CL }, A = (D.prev && D.prev.totales) || {}, mv = k => D.movs.filter(m => m.tipo === k).length, uno = I.find(r => r.material && I.filter(x => x.material === r.material).length === 1), rep = I.find(r => r.material && I.filter(x => x.material === r.material).length > 1), M = D.evol.mensual, oct = M.filter(p => p.f.slice(5, 7) === '10').pop(), nov = M.filter(p => p.f.slice(5, 7) === '11').pop();
    const sob = I.filter(r => esSobrante(r.denom_alm)), P = pareto(I, D.total), mayor = de => [...agrupar(I, de)].map(([k, rs]) => [k, suma(rs, v)]).sort((x, y) => y[1] - x[1])[0][0], val = m => Math.round(suma(deMod(D, m), v)), bola = I.filter(r => /VALVE/.test(r.tb) && /BALL/.test(r.tb)), tr = I.filter(r => /TRANSFORMER/.test(r.tb));
    return [
      { q: '¿Cuánto vale el inventario?', espera: { valor: Math.round(D.total), destino: des } },
      { q: 'cuanto es el sobrante y cuantos items tiene el inventario', espera: { contiene: [num(I.length)] } },
      { q: 'que sistema tiene mas plata en inventario', espera: { valor: Math.round(Math.max(...[...agrupar(I, r => r.sis)].map(x => suma(x[1], v)))) } },
      { q: 'cuantos sistemas tienen mas de 1000 millones en bodega', espera: { valor: [...agrupar(I, r => r.sis)].filter(x => x[0] && suma(x[1], v) > 1e9).length } },
      { q: 'valor de troncales y pads en inventario', espera: { valor: Math.round(suma(I.filter(r => /troncal/i.test(r.c1g)), v)) } },
      { q: 'en que mes hubo menos inventario', espera: { valor: Math.round(Math.min(...M.map(p => p.total))) } },
      { q: 'materiales sin movimiento en bodega', espera: { sinDatos: true } },
      { q: 'cual fue el mayor movimiento del inventario en el ultimo corte', espera: { valor: Math.round(Math.max(...D.movs.map(m => Math.abs(m.dif)))) } },
      { q: 'cuanto vale el inventario por modulo y como cambio', espera: { valor: Math.round(D.total), contiene: D.mods.map(modN) } },
      { q: 'cuánto vale el inventario del módulo 4', espera: { valor: val('M4') } },
      { q: 'valor del inventario m3', espera: { valor: val('M3') } },
      { q: 'cuanta plata hay en bodega en el modulo 5', espera: { valor: val('M5') } },
      { q: 'cuantos items hay en bodega', espera: { valor: I.length } },
      { q: 'cuántos ítems hay en M4', espera: { valor: n(r => r.mod === 'M4') } },
      { q: 'valor promedio por item del inventario', espera: { valor: Math.round(D.total / I.length) } },
      { q: 'cuanto vale el sobrante de proyecto', espera: { valor: Math.round(suma(sob, v)) } },
      { q: 'valor del sobrante por módulo', espera: { valor: Math.round(suma(sob, v)), filas: sob.length } },
      { q: 'cuántos ítems de sobrante hay', espera: { valor: sob.length } },
      { q: 'los 10 items de mayor valor en bodega', espera: { contiene: I.slice(0, 3).map(r => r.material) } },
      { q: 'cantidad en stock por unidad de medida', espera: { valor: new Set(D.items.map(r => r.um)).size } },
      { q: 'las 3 valvulas de bola mas caras en bodega', espera: { filas: 3, valor: Math.round(Math.max(...bola.map(v))) } },
      { q: '5 materiales mas costosos del inventario', espera: { contiene: I.slice(0, 3).map(r => r.material) } },
      { q: `que hay del codigo ${uno.material}`, espera: { contiene: [uno.material, uno.tb], destino: des } },
      { q: `existencias del material ${rep.material}`, espera: { filas: n(r => r.material === rep.material) } },
      { q: 'existencias del codigo 99999999 en bodega', espera: { sinDatos: true } },
      { q: '¿Cuántas válvulas de bola hay en bodega?', espera: { filas: bola.length } },
      { q: 'cuantas balbulas de bola hay en bodega', espera: { filas: bola.length } },
      { q: 'que transformadores hay en inventario', espera: { filas: tr.length } },
      { q: 'cuánto cable hay en bodega', espera: { contiene: ['metros'] } },
      { q: 'hay reconectadores en bodega', espera: { filas: n(r => /RECLOSER/.test(r.tb)) } },
      { q: 'existencias de unicornios en bodega', espera: { sinDatos: true } },
      { q: 'que materiales hay en bodega para el CASE 0020', espera: { contiene: ['CASE'] } },
      { q: 'inventario por sistema', espera: { contiene: [mayor(r => r.sis)] } },
      { q: 'valor del inventario por almacen', espera: { valor: D.total, contiene: [almN(mayor(r => r.alm))] } },
      { q: 'inventario por tipo de material', espera: { contiene: ['NC.'] } },
      { q: 'inventario por clasificación 1', espera: { contiene: ['Clúster'] } },
      { q: 'items en metros del modulo 3', espera: { valor: n(r => r.mod === 'M3' && r.um === 'M') } },
      { q: 'compare el inventario de M3 y M4', espera: { valor: val('M3') - val('M4') } },
      { q: 'compare el inventario de octubre con noviembre', espera: { valor: Math.round(nov.total - oct.total) } },
      { q: 'cuanto valia el inventario en octubre', espera: { valor: Math.round(oct.total) } },
      { q: '¿cómo ha evolucionado el inventario en el año?', espera: { valor: Math.round(M[M.length - 1].total - M[0].total), destino: des } },
      { q: 'evolucion semanal del inventario de M4', espera: { contiene: ['Módulo 4'] } },
      { q: 'qué cambió en el inventario frente al corte anterior', espera: { valor: Math.round((D.totales || {}).valor_total - A.valor_total) } },
      { q: 'que materiales entraron a bodega', espera: { valor: mv('nuevo') } },
      { q: 'qué materiales salieron de bodega en el último corte', espera: { valor: mv('salio') } },
      { q: 'materiales que subieron de valor', espera: { valor: mv('sube') } },
      { q: 'cuales materiales bajaron de valor en el inventario', espera: { valor: mv('baja') } },
      { q: 'cuantos items concentran el 80 % del valor', espera: { valor: P.k80 } },
      { q: 'equipos en garantía y discrepancia del inventario', espera: { valor: D.equipos.length } },
      { q: 'cantidad en stock', espera: { contiene: ['metros'] } },
      { q: 'qué significa UMB', espera: { contiene: ['unidad'] } },
      { q: 'como se calcula el valor en bodega', espera: { contiene: ['suma'] } },
      { q: 'de cuando es el inventario', espera: { contiene: [D.corte] } },
      { q: 'lléveme a la evolución del inventario', espera: { destino: des } },
      { q: 'abra sistemas y materiales', espera: { destino: des } },
      { q: 'muestreme los cambios del inventario', espera: { destino: des } },
      { q: 'INVENTARIO DE TRONCALES ELÉCTRICAS', espera: { destino: des } },
    ];
  },
};
