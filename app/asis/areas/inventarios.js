// Lo que el asistente sabe del tablero de Inventarios: materiales en bodega, su valor, existencias por unidad, evolución por módulo y movimientos del corte.
// Las cifras salen de los mismos datos y funciones de `s/inventarios.js`. La cantidad nunca se suma entre unidades distintas.
import { num } from '../../util.js';
import { fechaCorta, mesCorto, plural, porc, millones, suma, agrupar } from '../../comun.js';
import { ALM, C1, UMB, MOV, ORIGEN, COMP, modN, almN, c1N, umbN, esSobrante, fechaDe, pareto } from '../../s/inventarios.js';
import { plano, palabras, utiles, raiz, parecida, elige, modulosDe, locsDe, quiere, COMPARA, CORTE, resp, enfrentar, definir, deltas } from './tracking.js';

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
  bola: ['ball'], compuerta: ['gate'], globo: ['globe'], cheque: ['check'], retencion: ['check'], mariposa: ['butterfly'], alivio: ['relief'], ciega: ['blind'], espiral: ['spiral'], espirometalico: ['spiral'], presion: ['pressure'], temperatura: ['temperature'], nivel: ['level'], flujo: ['flow'], fibra: ['fiber'], instrumentacion: ['instrumentation'], control: ['control'], potencia: ['power'], comunicacion: ['communication'], centrifuga: ['centrifugal'], fuerza: ['power'],
};
const formas = p => { const k = Object.keys(INGLES).find(x => parecida(raiz(p), raiz(x))); return [...new Set([raiz(p), ...(k ? [raiz(k), ...INGLES[k]] : [])])]; };
const FUERA = 'inventario inventarios bodega bodegas existencia existencias stock cantidad cantidades material materiales item items codigo codigos descripcion disponible disponibles disponibilidad valor vale valen cuesta cuestan plata dinero costo cop pesos queda quedan modulo tipo busqueme encuentre almacen total sap unidad unidades metro metros tablero equipo equipos'.split(' ');
const hay = r => r._as || (r._as = plano([r.material, r.texto_breve, r.texto_ext, r.pep, r.mascara, r.sistema, c1N(r.c1), r.clas2, r.diam, r.tag].filter(Boolean).join(' ')));
const breve = r => r._ab || (r._ab = plano(r.texto_breve));
function hallar(D, q) {
  const mods = modulosDe(q), locs = locsDe(q);
  const s = plano(q).replace(/\b(?:de |en )?(\d+(?:[ -]\d\/\d|\/\d)?) (?:pulgadas?|pulg|in)\b|(\d+(?:[ -]\d\/\d)?)["”]/g, ' '), medida = plano(q).match(/\b(\d+(?:[ -]\d\/\d+|\/\d+)?) ?(?:pulgadas?|pulg\b|in\b|["”])/);
  let ps = utiles(s, FUERA).filter(p => !/^m[345]$/.test(p) && !(mods.length && /^[345]$/.test(p)));
  if (/\btablero/.test(s) && !/\btableros? de (?:inventario|control de)/.test(s) && quiere(q, /cuantos tableros|hay tableros|tableros? electric/)) ps.unshift('tablero');
  if (locs.length) ps = ps.filter(p => !/^(case|cuma|embr|embrujo|emb|cmo)/.test(p) && !locs.some(l => +p === l.n));
  const fs = ps.map(formas), base = deMod(D, mods.length === 1 ? mods[0] : '').filter(r => (mods.length < 2 || mods.includes(r.mod)) && locs.every(l => l.re.test(hay(r))));
  // Primero por el nombre breve del material; si nada coincide, por todo el texto del ítem.
  let L = fs.length ? base.filter(r => fs.every(f => f.some(x => breve(r).includes(x)))) : base;
  if (!L.length) L = base.filter(r => fs.every(f => f.some(x => breve(r).includes(x) || hay(r).includes(` ${x}`) && f !== fs[0])));
  if (!L.length) L = base.filter(r => fs.every(f => f.some(x => hay(r).includes(x))));
  if (medida) { const n = medida[1].replace(' ', '-'), re = new RegExp(`(?:^|[^\\d/.-])${n.replace(/[/.]/g, '\\$&').replace('-', '[ -]')}(?![\\d/.])\\s*(?:in|"|pulg|x|$)`), M = L.filter(r => re.test(plano(r.diam)) || re.test(plano(r.texto_ext))); if (M.length) L = M; else if (fs.length) L = []; }
  return { L, mods, locs, ps, fs, medida: medida ? medida[1] : '' };
}
const ren = r => ({ t: `${r.material || 'Sin código'} · ${r.tb}`, s: `${num(r.cantidad, 2)} ${umbN(r.um)} · ${cop(r.valor)} · ${r.mod} · ${r.sis} · ${almN(r.alm)}${r.diam && r.diam !== '0' ? ` · ${r.diam}` : ''}`, ficha: { id: String(r.i) } });
const porCodigo = (D, q) => { const ns = plano(q).match(/\b\d{5,12}\b/g) || []; return ns.length ? D.items.filter(r => ns.includes(String(r.material))) : []; };

function deCodigo(rs, D) {
  const r = rs[0], cods = new Set(rs.map(x => x.material));
  return resp({ tablero: TAB, corte: D.corte, filas: rs.length, valor: suma(rs, x => x.cantidad), lista: rs.length > 1 ? rs.map(ren) : [], total: rs.length,
    dato: `${cods.size > 1 ? `${num(cods.size)} códigos` : `${r.material} · ${r.tb}`}: ${enUnidades(rs) || 'sin existencias'}, por ${cop(suma(rs, v))}.`,
    detalle: [rs.length > 1 ? `Está en ${items_(rs.length)} de ${[...new Set(rs.map(x => modN(x.mod)))].join(' y ')}.` : `${modN(r.mod)} · ${c1N(r.c1)} · ${r.c2} · sistema ${r.sis} · almacén ${almN(r.alm)}.`, cods.size === 1 && r.texto_ext ? String(r.texto_ext).slice(0, 220) : ''],
    destino: rs.length === 1 ? a('resumen', { ficha: { id: String(r.i) } }) : a('resumen', { foco: true, tabla: { id: T, q: r.material } }), sugerencias: [`¿Qué más hay de ${r.sis} en bodega?`] });
}
const mejorForma = (o, L) => [...o].map(x => [x, L.filter(r => hay(r).includes(x)).length]).sort((x, y) => y[1] - x[1])[0][0];
function deExistencias(q, D) {
  const H = hallar(D, q), que = [H.ps.join(' '), H.medida && `${H.medida}"`, H.locs.map(l => l.texto).join(' y '), H.mods.map(modN).join(' y ')].filter(Boolean).join(' · ');
  if (!H.L.length) return resp({ tablero: TAB, corte: D.corte, sinDatos: true, valor: 0, filas: 0, dato: `No tengo existencias de «${que}» en bodega.`, detalle: ['Pruebe con el código del material o con una palabra de su descripción.'], destino: a('resumen', { foco: true, tabla: { id: T } }) });
  const cs = cantidades(H.L), tipos = [...agrupar(H.L, r => r.tb)].sort((x, y) => y[1].length - x[1].length);
  // La búsqueda de la tabla es literal: se usa la palabra que más encuentra; sin ella, el filtro de módulo.
  const f = H.mods.length === 1 ? { mod: H.mods[0] } : {}, junta = H.fs.map(o => mejorForma(o, H.L)).join(' '), una = tipos.length === 1 && tipos[0][0] !== '(sin dato)', pal = una ? '' : H.fs[0] ? junta : H.locs[0] ? H.locs[0].texto : '';
  return resp({ tablero: TAB, corte: D.corte, valor: cs.length === 1 ? cs[0].q : H.L.length, filas: H.L.length, total: H.L.length, lista: H.L.map(ren),
    dato: `${que ? que[0].toUpperCase() + que.slice(1) : 'Inventario'}: ${enUnidades(H.L) || 'sin existencias'}, en ${items_(H.L.length)} por ${cop(suma(H.L, v))}.`,
    detalle: [tipos.length > 1 ? `Principales: ${tipos.slice(0, 4).map(([t, rs]) => `${t} (${num(rs.length)})`).join(' · ')}.` : '', cs.length > 1 ? 'La cantidad va por unidad de medida: no se suma entre unidades distintas.' : ''],
    destino: a('resumen', { foco: true, tabla: { id: T, q: pal, f: { ...f, ...(una ? { tb: tipos[0][0] } : {}) } } }), sugerencias: ['¿Cuáles son los 10 ítems de mayor valor?'] });
}
// Lo más costoso de un tipo de material: «las 3 válvulas más caras».
const TOPV = /\bmas (?:car|costos|valios)\w*|\bmayor(?:es)? valor\b|\bmas valen\b/, sinTop = q => plano(q).replace(/\bmas (?:car|costos|valios)\w*|\bmayor(?:es)? valor|\bmas valen|\btop\b/g, ' ').replace(/(^|\b(?:los|las|top) )\d{1,2} (?!pulg|in\b|")/g, '$1 ');
function deTop(q, D) {
  const H = hallar(D, sinTop(q)), n = +(plano(q).match(/(?:^|\b(?:los|las|top) )(\d{1,2}) /) || [])[1] || (/\b(?:los|las)\b/.test(plano(q)) ? 8 : 1), xs = [...H.L].sort((x, y) => y.valor - x.valor).slice(0, n), que = H.ps.join(' ');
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
function deMovs(q, D) {
  const P = D.prev, base = { tablero: TAB, corte: D.corte };
  if (!P) return resp({ ...base, sinDatos: true, dato: 'El tablero no trae el corte anterior del inventario.', destino: a('cambios') });
  const k = (TIPO.find(x => x[0].test(plano(q))) || [])[1], ms = modulosDe(q), m = ms.length === 1 ? ms[0] : '', xs = D.movs.filter(x => (!k || x.tipo === k) && (!m || x.mod === m)), A = P.totales || {}, B = D.totales || {}, ant = fechaDe(P.corte_ant), act = fechaDe(P.corte_act);
  const lista = [...xs].sort((x, y) => Math.abs(y.dif) - Math.abs(x.dif)).map(x => ({ t: `${x.mat} · ${x.tx || 'sin descripción'}`, s: `${MOV[x.tipo][0]} · ${deltas(x.v0, x.v1, n => millones(n, 1))} COP · cantidad ${num(x.q0, 2)} → ${num(x.q1, 2)} · ${x.mod} · ${x.c2 || almN(x.alm)}` }));
  const destino = a('cambios', { foco: !!k, tabla: { id: TM, f: { ...(k ? { tipo: k } : {}), ...(m ? { mod: m } : {}) } } });
  if (k) return resp({ ...base, dato: `${MOV[k][0]}: ${plural(xs.length, 'material', 'materiales')}${m ? ` del ${modN(m).toLowerCase()}` : ''} entre el ${ant} y el ${act}, por ${deltas(0, suma(xs, x => x.dif), n => millones(n, 1))} COP.`, lista, total: xs.length, filas: xs.length, valor: xs.length, destino });
  const cl = m ? COMP.filter(c => c[1].endsWith(m.toLowerCase())) : COMP;
  return resp({ ...base, valor: Math.round((B[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0) - (A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0)), filas: xs.length, destino,
    dato: `Del ${ant} al ${act} el inventario${m ? ` del ${modN(m).toLowerCase()}` : ''} cambió ${cambio(A[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0, B[m ? `valor_${m.toLowerCase()}` : 'valor_total'] || 0)}.`,
    detalle: [Object.keys(MOV).map(t => [t, xs.filter(x => x.tipo === t).length]).filter(x => x[1]).map(([t, n]) => `${MOV[t][0].toLowerCase()} ${num(n)}`).join(' · ')], lista: cl.map(([t, c, , d]) => ({ t, s: `${d ? cop(A[c]) : num(A[c])} → ${d ? cop(B[c]) : num(B[c])} · ${Math.abs((B[c] || 0) - (A[c] || 0)) < .5 ? 'sin cambio' : `${deltas(A[c] || 0, B[c] || 0, d ? n => millones(n, 1) : num)}${pct((B[c] || 0) - (A[c] || 0), A[c])}`}` })).slice(0, 8), sugerencias: ['¿Qué materiales entraron?', '¿Qué materiales salieron?', '¿Cuáles subieron de valor?'] });
}
const verItems = (f = {}) => {
  const fs = {}, q = []; Object.entries(f).forEach(([k, y]) => { y = Array.isArray(y) ? y[0] : y; if (typeof y !== 'string') return; const real = (o, x) => Object.keys(o).find(z => o[z] === x) || x;
    if (k === 'mod' || k === 'c2' || k === 'sis' || k === 'tp' || k === 'tb') fs[{ mod: 'mod', c2: 'clas2', sis: 'sistema', tp: 'tipo', tb: 'tb' }[k]] = y; else if (k === 'alm') fs.denom = real(ALM, y); else if (k === 'c1g') fs.clas1 = real(C1, y); else if (k === 'c1') fs.clas1d = real(C1, y); else if (k === 'material' || k === 'ext' || k === 'pep') q.push(y); });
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
const DE_AQUI = /inventario|bodega|existencia|\bstock\b|almacen\b|sobrante/;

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
        { k: 'valor', nombre: 'Valor', sinonimos: ['cuánto vale', 'vale', 'costo', 'plata', 'dinero', 'costosos', 'caros', 'valioso'], tipo: 'num', suma: true, unidad: 'COP', decimales: 0, valor: v },
        { k: 'mod', nombre: 'Módulo', sinonimos: ['modulos'], tipo: 'cat', valor: r => r.mod, valores: MODV },
        { k: 'alm', nombre: 'Almacén', sinonimos: ['almacenes', 'tipo de almacén'], tipo: 'cat', valor: r => almN(r.alm), valores: { 'Sobrante proyecto': ['sobrante', 'sobrantes', 'sobrante de proyecto'], 'Otros equipos / activos': ['otros equipos', 'otros activos'] } },
        { k: 'c1g', nombre: 'Clasificación 1', sinonimos: ['área del proyecto', 'clasificación'], tipo: 'cat', valor: r => c1N(r.c1g), valores: { Clúster: ['cluster', 'clusters'], 'Estación Centauros · EP1': ['estación centauros', 'ep1', 'estación'], 'Troncales y PAD': ['troncales y pads'] } },
        { k: 'c1', nombre: 'Troncal o PAD', sinonimos: ['troncales', 'pads'], tipo: 'cat', valor: r => c1N(r.c1), valores: { 'PAD de inyección': ['pads de inyección', 'pad de inyeccion'], 'Troncales mecánicas': ['troncal mecánica'], 'Troncales eléctricas': ['troncal eléctrica'] } },
        { k: 'c2', nombre: 'Clasificación 2', sinonimos: ['locación', 'subsistema', 'destino'], tipo: 'cat', valor: r => r.c2 },
        { k: 'sis', nombre: 'Sistema', sinonimos: ['sistemas'], tipo: 'cat', valor: r => r.sis },
        { k: 'tp', nombre: 'Tipo', sinonimos: ['tipos', 'tipo de material', 'tipos de material'], tipo: 'cat', valor: r => r.tp, valores: { 'NC. VALVULAS Y ACCES': ['válvulas y accesorios'], 'NC. ELECTRICO': ['eléctrico', 'material eléctrico', 'eléctricos'], 'NC. INSTRUMENTOS/ELE': ['instrumentos', 'instrumentación'], 'NC. TUBERIAS': ['tipo tuberías'], 'NC. MECANICA': ['mecánica', 'mecánico'] } },
        { k: 'tb', nombre: 'Tipología', sinonimos: ['tipologías', 'descripción', 'texto breve'], tipo: 'cat', valor: r => r.tb },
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
  especiales: [
    { ...definir(DEFS, TAB, D => D.corte), puntaje: q => { const s = plano(q), d = DEFS.findIndex(x => x[0].test(s)); return d < 0 || !quiere(q, /\bque (?:es|son|significa\w*|quiere decir)\b|\bsignific\w*|\bcomo se (?:calcula|mide|saca|cuenta|clasifica|define)\w*|\bdefin\w+|de donde sale/) || quiere(q, /tracking|preservaci|asistencia|dossier/) ? 0 : DE_AQUI.test(s) || d < 9 && d !== 2 ? .95 : 0; } },
    { id: 'codigo', puntaje: (q, t) => porCodigo(t.D, q).length ? quiere(q, /\bodb\b|orden de compra/) ? .5 : .96 : 0, responde: (q, t) => deCodigo(porCodigo(t.D, q), t.D) },
    { id: 'codigo-no', puntaje: (q, t) => /\b\d{5,12}\b/.test(q) && quiere(q, /codigo|inventario|bodega|existencia|stock/) && !quiere(q, /\bodb\b/) && !porCodigo(t.D, q).length ? .9 : 0, responde: (q, t) => deExistencias(q, t.D) },
    { id: 'movimientos', puntaje: q => { const s = plano(q); if (/tracking|odb|linea|preservaci|rutina|asistencia|taladro|turno|dossier/.test(s)) return 0; const k = TIPO.some(x => x[0].test(s)); return k && /material|item|bodega|inventario/.test(s) && !/existencia|cuanto vale|mes|ano|evoluc/.test(s) ? .92 : DE_AQUI.test(s) && CORTE.test(s) && !/cuanto (?:vale|valen)|por modulo|cada modulo|en el ano/.test(s) ? .92 : 0; }, responde: (q, t) => deMovs(q, t.D) },
    { id: 'meses', puntaje: (q, t) => quiere(q, DE_AQUI) && mesesDe(t.D, q).length ? .95 : 0, responde: (q, t) => deMeses(q, t.D) },
    { id: 'evolucion', puntaje: q => quiere(q, DE_AQUI) && quiere(q, /evoluc|tendencia|histori|en el ano|ultimos meses|mes a mes|por mes|cada mes|crecido|curva|semana a semana|cortes semanales/) ? .93 : 0, responde: (q, t) => deEvolucion(q, t.D) },
    { id: 'comparar', puntaje: q => quiere(q, COMPARA) && quiere(q, DE_AQUI) && modulosDe(q).length > 1 ? .95 : 0,
      responde: (q, t) => { const [m, n] = modulosDe(q), x = { nombre: m, filas: deMod(t.D, m) }, y = { nombre: n, filas: deMod(t.D, n) }, A = (t.D.prev && t.D.prev.totales) || {}, vx = suma(x.filas, v), vy = suma(y.filas, v);
        return resp({ tablero: TAB, corte: t.D.corte, valor: Math.round(vx - vy), filas: x.filas.length + y.filas.length, dato: `${modN(m)} vale ${cop(vx)} y ${modN(n).toLowerCase()} ${cop(vy)}: ${cop(Math.abs(vx - vy))} de diferencia.`,
          lista: [...enfrentar(x, y, [['Ítems', r => r.length], ['Valor', r => suma(r, v), cop], ['Promedio por ítem', r => r.length ? suma(r, v) / r.length : null, cop], ['Sobrante de proyecto', r => suma(r.filter(z => esSobrante(z.denom_alm)), v), cop], ['Sistemas', r => new Set(r.map(z => z.sis)).size]]), { t: 'Cambio frente al corte anterior', s: `${m} ${cambio(A[`valor_${m.toLowerCase()}`] || 0, vx)} · ${n} ${cambio(A[`valor_${n.toLowerCase()}`] || 0, vy)}` }], destino: a('resumen') }); } },
    { id: 'valor', puntaje: (q, t) => { const s = plano(q); return !/cuanto (?:vale|valen|cuesta|hay en plata|suma)|valor|plata|dinero/.test(s) || !DE_AQUI.test(s) || /sobrante|garantia|discrepancia|promedio|mayor|mas (?:caro|costoso|valios)|top|por (?:sistema|almacen|tipo|clasific)|80/.test(s) || locsDe(q).length || t && hallar(t.D, q).ps.some(p => !/^(cambi|vari|subi|baj|anterior|corte|cada|bien|evolu|sum)/.test(p)) ? 0 : /cambi|vari|por modulo|cada modulo/.test(s) ? .95 : .9; }, responde: (q, t) => deValor(q, t.D) },
    { id: 'top', puntaje: (q, t) => { if (!TOPV.test(plano(q)) || !(quiere(q, DE_AQUI) || quiere(q, /material/)) || quiere(q, /por (?:sistema|almacen|tipo|clasific|modulo)|tracking|preservaci/)) return 0; const H = hallar(t.D, sinTop(q)); return H.ps.length && H.L.length ? .98 : 0; }, responde: (q, t) => deTop(q, t.D) },
    { id: 'sobrante-mod', puntaje: q => quiere(q, /sobrante/) && (modulosDe(q).length || quiere(q, /por modulo|cada modulo/)) && !quiere(q, COMPARA) ? .98 : 0, responde: (q, t) => { const D = t.D, ms = modulosDe(q), S = D.items.filter(r => esSobrante(r.denom_alm) && (!ms.length || ms.includes(r.mod))), vs = suma(S, v), f = S.length ? { denom: S[0].denom_alm, ...(ms.length === 1 ? { mod: ms[0] } : {}) } : {}; return resp({ tablero: TAB, corte: D.corte, valor: Math.round(vs), filas: S.length, dato: `El sobrante de proyecto${ms.length ? ` de ${ms.map(modN).join(' y ').toLowerCase()}` : ''} vale ${cop(vs)} en ${items_(S.length)}.`, lista: ms.length === 1 ? S.sort((x, y) => y.valor - x.valor).map(ren) : D.mods.map(m => [m, S.filter(r => r.mod === m)]).filter(x => x[1].length).map(([m, rs]) => ({ t: `${modN(m)}: ${cop(suma(rs, v))}`, s: items_(rs.length) })), destino: a('resumen', { foco: true, tabla: { id: T, f } }) }); } },
    { id: 'sindato', puntaje: (qn, t, q = t.q || qn) => quiere(q, DE_AQUI) && ADQ.some(x => x[0].test(plano(q)) && !conAdq(t.D, x[1])) ? 1.3 : 0, responde: (q, t) => { const x = ADQ.find(y => y[0].test(plano(q)) && !conAdq(t.D, y[1])), de1 = (plano(q).match(/\b\d{5,12}\b|\b[a-z]{2,5}[- ]?\d{3,5}\b/) || [])[0]; return resp({ tablero: TAB, corte: t.D.corte, sinDatos: true, valor: 0, dato: `No tengo ese dato: el informe de este corte trae ${x[2]} sin diligenciar${de1 ? `, también para ${de1.toUpperCase()}` : ''}.`, detalle: [x[1] === 'dias_alm' ? 'El tablero de Preservación sí tiene los días de almacenamiento de sus equipos.' : x[1] === 'oc' ? 'Las órdenes de compra están en el Tracking.' : ''], destino: a('resumen'), sugerencias: x[1] === 'dias_alm' ? ['¿Qué equipos en preservación tienen más días almacenados?'] : x[1] === 'oc' ? ['¿Qué ODB están abiertas?'] : ['¿Cuánto vale el inventario por almacén?'] }); } },
    { id: 'unidad', puntaje: q => quiere(q, /por unidad|cada unidad|unidad(?:es)? de medida/) && quiere(q, DE_AQUI) ? .98 : 0, responde: (q, t) => { const D = t.D, ms = modulosDe(q), g = [...agrupar(ms.length ? D.items.filter(r => ms.includes(r.mod)) : D.items, r => r.um)].map(([u, xs]) => [u, suma(xs, r => r.cantidad), xs.length, suma(xs, v)]).sort((x, y) => y[1] - x[1]); return resp({ tablero: TAB, corte: D.corte, valor: g.length, filas: g.length, total: g.length, dato: `En stock${ms.length ? ` de ${ms.join(' y ')}` : ''}: ${g.slice(0, 3).map(([u, n]) => `${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}`).join(' · ')}.`, detalle: ['No se suman unidades distintas.'], lista: g.map(([u, n, k, val]) => ({ t: `${num(n, n < 1000 ? 2 : 0)} ${umbN(u)}`, s: `${items_(k)} · ${cop(val)}` })), destino: a('resumen', { ficha: { id: 'cant', tipo: 'lista' } }) }); } },
    { id: 'pareto', puntaje: q => quiere(q, /pareto|80 ?%|80 por ciento|concentra/) && !quiere(q, /preservaci|tracking/) ? .93 : 0, responde: (q, t) => { const P = pareto(t.D.items, t.D.total), xs = t.D.items.slice(0, P.k80); return resp({ tablero: TAB, corte: t.D.corte, valor: P.k80, filas: P.k80, total: P.k80, dato: `${items_(P.k80)} de ${num(t.D.items.length)} (${porc(P.k80, t.D.items.length, 1)}) concentran el 80 % del valor: ${cop(P.v80)}.`, lista: xs.map(ren), destino: a('resumen', { ficha: { id: 'pareto', tipo: 'lista' } }) }); } },
    { id: 'discrepancia', puntaje: q => quiere(q, /discrepancia/) || quiere(q, /garantia/) && quiere(q, /inventario|bodega/) ? .93 : 0, responde: (q, t) => { const E = t.D.equipos; return resp({ tablero: TAB, corte: t.D.corte, valor: E.length, filas: E.length, total: E.length, dato: `${plural(E.length, 'equipo', 'equipos')} en garantía o discrepancia, por ${cop(suma(E, v))}.`, detalle: ['Ya están incluidos en el valor en bodega.', E.length && E.every(e => e.est === 'Sin estado') ? 'En este corte el informe no dice cuál está en garantía y cuál en discrepancia.' : ''], lista: E.map(e => ({ t: `${e.material} · ${e.texto_breve}`, s: `${e.est} · ODB ${e.odb || '—'} · ${e.clas2 || '—'} · ${cop(e.valor)}` })), destino: a('resumen', { ficha: { id: 'equipos', tipo: 'equipos' } }) }); } },
    { id: 'existencias', puntaje: (q, t) => { const s = plano(q); if (/tracking|\bodb\b|preservaci|rutina|asistencia|dossier|llega|proveedor|garantia|por (?:sistema|almacen|tipo|clasific|modulo|unidad)|\btop\b|mayor|\b(?:los|las) \d+ (?:item|material)|sobrante|promedio|menor/.test(s)) return 0;
      const pide = DE_AQUI.test(s) || /\bcuant[oa]s?\b.*\b(?:hay|tenemos|quedan?|existen)\b|\bhay\b|\btenemos\b|\bque materiales\b|disponib/.test(s); if (!pide) return 0; const H = hallar(t.D, q); return !H.ps.length && !H.locs.length && !H.medida ? 0 : H.L.length ? DE_AQUI.test(s) || /que materiales|disponib/.test(s) ? .9 : .62 : DE_AQUI.test(s) && /existencia|stock|hay|cuant/.test(s) ? .9 : 0; }, responde: (q, t) => deExistencias(q, t.D) },
  ],
  ejemplos: ['¿Cuánto vale el inventario por módulo y cómo cambió?', '¿Cuántas válvulas de bola hay en bodega?', '¿Cuáles son los 10 ítems de mayor valor?', '¿Qué materiales salieron en el último corte?', '¿Cuánto vale el sobrante de proyecto?', 'Inventario por sistema', 'Compare el inventario de M3 y M4', '¿Cuánto valía el inventario en octubre?'],
  pruebas: D => {
    const I = D.items, n = f => I.filter(f).length, des = { sec: SEC, tab: CL }, A = (D.prev && D.prev.totales) || {}, mv = k => D.movs.filter(m => m.tipo === k).length, uno = I.find(r => r.material && I.filter(x => x.material === r.material).length === 1), rep = I.find(r => r.material && I.filter(x => x.material === r.material).length > 1), M = D.evol.mensual, oct = M.filter(p => p.f.slice(5, 7) === '10').pop(), nov = M.filter(p => p.f.slice(5, 7) === '11').pop();
    const sob = I.filter(r => esSobrante(r.denom_alm)), P = pareto(I, D.total), mayor = de => [...agrupar(I, de)].map(([k, rs]) => [k, suma(rs, v)]).sort((x, y) => y[1] - x[1])[0][0], val = m => Math.round(suma(deMod(D, m), v)), bola = I.filter(r => /VALVE/.test(r.tb) && /BALL/.test(r.tb)), tr = I.filter(r => /TRANSFORMER/.test(r.tb));
    return [
      { q: '¿Cuánto vale el inventario?', espera: { valor: Math.round(D.total), destino: des } },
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
