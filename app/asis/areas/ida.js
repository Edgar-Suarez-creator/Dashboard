// Qué sabe el asistente de IDA (incorporación de activos): pozos, disciplinas, pasos y curvas semanales de app/s/ida.js.
import { num } from '../../util.js';
import { fechaCorta, plural, suma } from '../../comun.js';
import { U } from './dossieres.js';
const { norma, plano, tiene, natural, y, filtros, cumple, plegar, R, sobran, cubrir } = U;

const DISC = {
  CAR: ['Caracterización', 'equipos', ['caracterizacion', 'car', 'caracterizar', 'caracterizados', 'jerarquizacion']], CAT: ['Catalogación', 'repuestos', ['catalogacion', 'cat', 'catalogar', 'catalogados', 'repuestos', 'bom']],
  RBI: ['Mantenimiento RBI', 'equipos', ['rbi', 'mantenimiento rbi', 'inspeccion basada en riesgo']], RCM: ['Mantenimiento RCM', 'equipos', ['rcm', 'mantenimiento rcm', 'confiabilidad']],
};
const nombre = k => (DISC[k] || [k])[0], unidad = k => (DISC[k] || [0, 'unidades'])[1], sin = k => (DISC[k] || [0, 0, [plano(k)]])[2];
const p1 = n => `${num(n, 1)} %`, p2 = n => `${num(n, 2)} %`, limpio = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const TRAMOS = { alto: '70 % o más', medio: '40 a 70 %', bajo: 'Menos de 40 %' };
const EST = { 'CSE-POZOS': ['pozos cse', 'estacion pozos', 'cse pozos', 'pozos y clusteres'], 'CSE-FAC': ['cse fac', 'facilidades', 'cse facilidades', 'estacion facilidades'] };
const MOD = { ECU17049: ['m3', 'modulo 3', '17049'], ECU21212: ['m4', 'modulo 4', '21212'], ECU24091: ['m5', 'modulo 5', '24091'] };
const ir = (tab, tabla, ficha) => ({ sec: 'certificacion', tab: 'ida', e: { tab }, ...(tabla ? { tabla: { id: 'ida', f: {}, q: '', ...tabla }, foco: true } : {}), ...(ficha ? { ficha } : {}) });
const Rd = (D, o) => R({ tablero: 'IDA', corte: D.fecha, ...o });
const peso = (D, k) => (D.meta.pesos || {})[k] || 0;
// La última semana con ejecutado y con programado, como en la pestaña de curvas.
const ultima = (D, k) => { const t = D.timelines[k] || [], e = [...t].reverse().find(x => x.ejecutado != null), p = [...t].reverse().find(x => x.programado != null); return { t, e, p, pct: e && p && p.programado ? 100 * e.ejecutado / p.programado : null }; };

function campos(D) {
  const usa = (o, vs) => Object.fromEntries(vs.map(v => [v, o[v] || []]));
  return [
    { k: 'pozo', nombre: 'Pozo o subproyecto', sinonimos: ['pozo', 'subproyecto', 'nombre'], tipo: 'texto', valor: r => r.pozo },
    { k: 'estacion', nombre: 'Estación', sinonimos: ['estacion', 'estaciones'], tipo: 'cat', valor: r => r.estacion, valores: usa(EST, [...new Set(D.porPozo.map(r => r.estacion))]) },
    { k: 'codigo', nombre: 'Proyecto', sinonimos: ['proyecto', 'proyectos', 'modulo', 'modulos', 'sistema', 'sistemas'], tipo: 'cat', valor: r => r.codigo, valores: usa(MOD, [...new Set(D.porPozo.map(r => r.codigo))]) },
    { k: 'equipos', nombre: 'Equipos', sinonimos: ['equipos', 'cantidad de equipos'], tipo: 'num', suma: true, valor: r => r.equipos },
    ...D.discs.map(k => ({ k, nombre: `Avance ${k}`, sinonimos: sin(k).map(s => `avance de ${s}`), tipo: 'num', unidad: '%', decimales: 1, valor: r => r[k] })),
    { k: 'IDA', nombre: 'Avance IDA', sinonimos: ['avance', 'avance ida', 'ida', 'porcentaje'], tipo: 'num', unidad: '%', decimales: 1, valor: r => r.IDA },
    { k: 'tramo', nombre: 'Tramo de avance', sinonimos: ['tramo', 'tramos', 'rango de avance'], tipo: 'cat', valor: r => TRAMOS[r.tramo], valores: { '70 % o más': [], '40 a 70 %': [], 'Menos de 40 %': [] } },
    { k: 'completos', nombre: 'Completo', sinonimos: ['completo', 'completos', 'terminados', 'al 100 %', 'listos'], tipo: 'si', valor: r => r.IDA >= 100 },
    { k: 'sinav', nombre: 'Sin avance', sinonimos: ['sin avance', 'en cero', 'no han empezado', 'sin empezar', 'sin iniciar'], tipo: 'si', valor: r => !r.IDA },
  ];
}
const tablas = D => D._as || (D._as = [
  { id: 'pozos', uno: 'pozo o subproyecto', varios: 'pozos y subproyectos', sinonimos: ['pozo', 'pozos', 'subproyecto', 'subproyectos', 'pozos ida', 'activos'], filas: D.porPozo, titulo: r => r.pozo, campos: campos(D), columnas: ['pozo', 'estacion', 'codigo', 'equipos', 'IDA'], orden: { k: 'IDA', dir: -1 }, ficha: r => ir('pozos', null, { id: r.i }),
    verEn: (fs, { orden } = {}) => { const o = orden || Object.keys(fs || {}).filter(k => fs[k] && fs[k].op).map(k => ({ k, dir: String(fs[k].op).startsWith('<') ? 1 : -1 }))[0], col = o && ['equipos', 'IDA', 'CAR', 'CAT', 'RBI', 'RCM'].includes(o.k) ? o.k : null, v = plegar(fs), f = {}, si = x => x === true || /^(si|sí|true|1)$/i.test(String(x)); ['estacion', 'codigo'].forEach(k => { if (v[k]) f[k] = v[k]; }); if (v.tramo) f.tramo = Object.keys(TRAMOS).find(k => TRAMOS[k] === v.tramo); ['completos', 'sinav'].forEach(k => { if (v[k] != null && si(v[k])) f[k] = '1'; }); return ir('pozos', { f, ...(col ? { col, dir: o.dir } : {}), ...(v.pozo ? { q: String(v.pozo) } : {}) }); } },
  { id: 'pasos', uno: 'paso', varios: 'pasos', sinonimos: ['paso', 'pasos', 'subactividad', 'subactividades', 'pasos ida'], filas: D.discs.flatMap(k => (D.subactividades[k] || []).map((s, i) => ({ k, n: i + 1, paso: limpio(s.paso), pct: s.pct }))), titulo: r => `${r.n}. ${r.paso}`,
    campos: [{ k: 'paso', nombre: 'Paso', sinonimos: ['paso', 'subactividad'], tipo: 'texto', valor: r => r.paso }, { k: 'disc', nombre: 'Disciplina', sinonimos: ['disciplina', 'disciplinas'], tipo: 'cat', valor: r => nombre(r.k), valores: Object.fromEntries(D.discs.map(k => [nombre(k), sin(k)])) }, { k: 'n', nombre: 'Orden', sinonimos: [], tipo: 'num', valor: r => r.n }, { k: 'pct', nombre: 'Avance', sinonimos: ['avance', 'porcentaje'], tipo: 'num', unidad: '%', decimales: 1, valor: r => r.pct }],
    columnas: ['n', 'paso', 'disc', 'pct'], ficha: r => ir('pasos', null, { id: r.k, tipo: 'disc' }), verEn: () => ir('pasos') },
]);

function cifras(D) {
  const G = D.global, n = D.porPozo.length, ce = D.porPozo.filter(r => !r.IDA).length, co = D.porPozo.filter(r => r.IDA >= 100).length, eq = suma(D.porPozo, r => r.equipos);
  return [
    { id: 'ida', nombres: ['avance ida', 'avance final ida', 'avance de ida', 'como va ida', 'porcentaje ida', 'incorporacion de activos'], valor: G.IDA.pct, texto: `Avance final IDA: ${p1(G.IDA.pct)}. ${y(D.discs.map(k => `${nombre(k)} ${p1(G[k].pct)}`))}.`, como: `Suma de peso × avance de cada disciplina: ${D.discs.map(k => `${k} ${num(peso(D, k), 2)}`).join(', ')}.`, destino: ir('resumen') },
    ...D.discs.map(k => ({ id: k, nombres: sin(k).flatMap(s => [`avance de ${s}`, `avance ${s}`, `como va ${s}`, `como va ${s} ida`, `avance ${s} ida`, `cuanto va ${s}`, `cuanto lleva ${s}`]), valor: G[k].pct, texto: `${nombre(k)}: ${p2(G[k].pct)}. Van ${num(G[k].avance, 1)} de ${num(G[k].total, 1)} ${unidad(k)} y aporta ${p2(peso(D, k) * G[k].pct)} al IDA.`, como: `Avance ÷ total de ${unidad(k)}. Su peso en el IDA es ${num(peso(D, k), 2)}.`, destino: ir('resumen', null, { id: k, tipo: 'disc' }) })),
    { id: 'pozos', nombres: ['cuantos pozos ida', 'pozos y subproyectos', 'total de pozos ida'], valor: n, texto: `IDA tiene ${num(n)} pozos y subproyectos, con ${num(eq)} equipos.`, destino: ir('pozos', {}) },
    { id: 'equipos', nombres: ['equipos ida', 'total de equipos ida', 'cuantos equipos ida'], valor: eq, texto: `Hay ${num(eq)} equipos en ${num(n)} pozos y subproyectos de IDA.`, destino: ir('pozos', {}) },
    { id: 'completos', nombres: ['pozos completos', 'pozos completos ida', 'pozos al 100 % ida'], valor: co, texto: `${plural(co, 'pozo o subproyecto está', 'pozos o subproyectos están')} completos en IDA (avance de 100 %), de ${num(n)}.`, destino: ir('pozos', { f: { completos: '1' } }) },
    { id: 'sinav', nombres: ['pozos sin avance', 'pozos en cero', 'pozos sin avance ida'], valor: ce, texto: `${plural(ce, 'pozo o subproyecto sigue', 'pozos o subproyectos siguen')} sin avance en IDA, de ${num(n)}.`, destino: ir('pozos', { f: { sinav: '1' } }) },
  ];
}
const destinos = D => [
  { nombres: ['ida', 'tablero ida', 'resumen ida', 'incorporacion de activos', 'contribucion al ida', 'avance por estacion ida', 'estaciones y proyectos ida'], texto: 'Resumen de IDA', ir: ir('resumen') },
  { nombres: ['curvas ida', 'curvas semanales', 'curva s ida', 'curvas semanales ida'], texto: 'Curvas semanales de IDA', ir: ir('curvas') },
  { nombres: ['subactividades', 'subactividades ida', 'pasos ida'], texto: 'Subactividades de IDA', ir: ir('pasos') },
  { nombres: ['pozos ida', 'tabla de pozos ida', 'pozos por avance ida', 'pozos y subproyectos ida'], texto: 'Pozos de IDA', ir: ir('pozos', {}) },
  { nombres: ['pozos completos ida'], texto: 'Pozos completos en IDA', ir: ir('pozos', { f: { completos: '1' } }) }, { nombres: ['pozos sin avance ida'], texto: 'Pozos sin avance en IDA', ir: ir('pozos', { f: { sinav: '1' } }) },
  ...D.discs.map(k => ({ nombres: sin(k).slice(0, 2).flatMap(s => [`ficha de ${s}`, `detalle de ${s}`, `${s} ida`]), texto: nombre(k), ir: ir('resumen', null, { id: k, tipo: 'disc' }) })),
];

// Lo que la pregunta nombra: disciplinas y pozos.
const discsDe = (D, q) => { const n = norma(q); return D.discs.filter(k => sin(k).some(s => tiene(n, norma(s)))); };
const VAGAS = new Set('de la el los las m3 m4 m5 fase en y a b c'.split(' '));
function pozoDe(D, q) {
  const n = norma(q), loc = r => (norma(r.pozo).match(/\b(?:case|cuma)\d{4}/) || [])[0], num0 = (n.match(/\b(?:cluster|locacion|clouster)\s0*(\d{1,4})\b/) || [])[1];
  const porLoc = D.porPozo.filter(r => loc(r) && (tiene(n, loc(r)) || (num0 && +loc(r).slice(4) === +num0))); if (porLoc.length) return porLoc;
  const et = D.porPozo.map(r => { const ps = norma(r.pozo).replace(/ fase 3.*$/, '').split(' '), claves = ps.filter(p => /\d/.test(p) && p.length > 2 && !VAGAS.has(p)); return [r, norma(r.pozo).replace(/ fase 3.*$/, ''), claves]; });
  const exacto = et.filter(([, t]) => t.length > 3 && tiene(n, t)); if (exacto.length) { const m = Math.max(...exacto.map(x => x[1].length)); return exacto.filter(x => x[1].length === m).map(x => x[0]); }
  return et.filter(([, , c]) => c.some(p => /^\d{4}[a-z]?$/.test(p) && tiene(n, p))).map(x => x[0]);
}
const nombraIda = qn => /\bida\b|incorporacion|caracterizacion|catalogacion|\brbi\b|\brcm\b|\bcar\b|\bcat\b|subactividad/.test(qn);
const fPozo = (D, r) => { const d = [...D.discs].sort((a, b) => peso(D, a) * r[a] - peso(D, b) * r[b]), antes = D.porPozo.filter(x => x.IDA > r.IDA).length, ig = D.porPozo.filter(x => x.IDA === r.IDA).length - 1;
  return Rd(D, { dice: `*${r.pozo}* va en *${p1(r.IDA)}* de avance IDA (puesto ${num(antes + 1)} de ${num(D.porPozo.length)}${ig ? `, empatado con ${num(ig)}` : ''}).`, lista: [['Estación', r.estacion], ['Proyecto', r.codigo], ['Equipos', num(r.equipos)], ...D.discs.map(k => [nombre(k), `*${p1(r[k])}* × ${num(peso(D, k), 2)} = ${p2(peso(D, k) * r[k])}`])], pie: r.IDA < 100 ? `Lo que menos aporta es ${nombre(d[0]).toLowerCase().replace(/rbi|rcm/, x => x.toUpperCase())}.` : '', valor: r.IDA, filas: 1, destino: ir('pozos', null, { id: r.i }) }); };

const MAS = 'exteriores facilidades centauros ep1 rbi rcm car cat bom sap repuestos jerarquia inspeccion confiabilidad fuente archivo origen sale taller significa mide explique';
const COMPS = { '>': (v, c) => v > c.a, '<': (v, c) => v < c.a, '>=': (v, c) => v >= c.a, '<=': (v, c) => v <= c.a, entre: (v, c) => v >= Math.min(c.a, c.b) && v <= Math.max(c.a, c.b) };
const especiales = [
  // «¿Cómo va IDA?» y sus formas, con errores de escritura.
  { id: 'general', puntaje: qn => /\bida\b/.test(qn) && !/que es/.test(qn) && qn.split(' ').every(w => /^(ida|a?[vb]an[csz]\w*|como|va|vamos|esta|de|del|el|la|en|cual|es|que|cuanto|lleva|llevamos|estado|general|resumen|porcentaje|final|total|%|y|hoy|informe|cse)$/.test(w)) ? .97 : 0, responde(q, { D }) { const c = cifras(D)[0]; return Rd(D, { dice: c.texto.replace(/: ([\d.,]+ %)/, ': *$1*'), lista: D.discs.map(k => [nombre(k), `*${p2(D.global[k].pct)}* · aporta ${p2(peso(D, k) * D.global[k].pct)}`]), valor: c.valor, destino: c.destino, sugerencias: ['Avance IDA por estación', '¿Cómo se calcula el IDA?'] }); } },
  { id: 'fuente', puntaje: qn => /\bida\b/.test(qn) && /fuente|de donde sale|que archivo|origen/.test(qn) ? .97 : 0, responde: (q, { D }) => Rd(D, { dice: `La fuente del IDA es *${D.meta.fuente}*.`, lista: [['Filtro', D.meta.filtro], ['Corte', fechaCorta(D.fecha)]], destino: ir('resumen') }) },
  // Contar, listar u ordenar pozos y subproyectos de IDA con sus filtros.
  { id: 'lista', puntaje: (qn, t) => /\bida\b/.test(qn) && /pozos|subproyecto|pozo (con|de|que tiene) (mas|menos|mayor|menor)/.test(qn) && !/como va|por (cada )?(estacion|proyecto|modulo|sistema)|promedio|compar|contra/.test(qn) && !(t && t.D && pozoDe(t.D, qn).length === 1) ? .97 : 0, responde(q, { D, comps }) {
    const n = plano(q), C = campos(D), f = filtros(q, C, ['estacion', 'codigo']); let rs = D.porPozo.filter(cumple(C, f)); const que = Object.values(f), ks = discsDe(D, q), k = ks.length === 1 ? ks[0] : 'IDA', dest = { f: { ...f } };
    if (/sin avance|en cero|en 0\b|no han (empezado|iniciado)|sin (empezar|iniciar)/.test(n)) { rs = rs.filter(r => !r.IDA); que.push('sin avance'); dest.f.sinav = '1'; } else if (/complet|al 100|terminad/.test(n)) { rs = rs.filter(r => r.IDA >= 100); que.push('completos'); dest.f.completos = '1'; }
    for (const c of comps || []) if (COMPS[c.op]) { rs = rs.filter(r => COMPS[c.op](/equipo/.test(n) && c.unidad !== '%' ? r.equipos : r[k], c)); que.push(c.dicho); }
    const eq = /mas equipos|mayor cantidad de equipos/.test(n), menos = /menos|menor|peor|atrasad/.test(n), top = +(n.match(/\b(\d{1,2}) (pozos|subproyectos|mas|menos|mejores|peores)/) || [])[1] || 0, ord = top || /\b(mas|menos|mayor|menor|mejor|peor)/.test(n) && !(comps || []).length, de = r => eq ? r.equipos : r[k];
    rs = [...rs].sort((a, b) => (de(b) - de(a)) * (menos ? -1 : 1)); const ver = top ? rs.slice(0, top) : rs, en = que.length ? ` (${que.join(' · ')})` : '';
    return Rd(D, { dice: ord && rs.length ? `${menos ? 'Con menos' : 'Con más'} ${eq ? 'equipos' : `avance ${k}`}${en}: *${rs[0].pozo}*, ${eq ? `${num(de(rs[0]))} equipos` : p1(de(rs[0]))}${rs.filter(r => de(r) === de(rs[0])).length > 1 ? `; hay ${num(rs.filter(r => de(r) === de(rs[0])).length)} con ese mismo valor` : ''}.` : rs.length ? `Hay *${num(rs.length)}* ${rs.length === 1 ? 'pozo o subproyecto' : 'pozos y subproyectos'} en IDA${en}, con ${num(suma(rs, r => r.equipos))} equipos.` : `No hay pozos en IDA${en}.`, lista: ver.map(r => [r.pozo, `*${p1(r[k])}* · ${num(r.equipos)} equipos · ${r.estacion}`]), valor: ord ? rs[0] && de(rs[0]) : rs.length, filas: ver.length, destino: ir('pozos', { ...dest, ...(!ord && (comps || []).length ? { col: /equipo/.test(n) ? 'equipos' : k, dir: -1 } : {}), ...(ord ? { col: eq ? 'equipos' : k, dir: menos ? 1 : -1 } : {}) }) });
  } },
  { id: 'glosario', puntaje: qn => /que (es|son|significa|quiere decir|mide)|significado|definicion|explique/.test(qn) && nombraIda(qn) && !/avance|pozo/.test(qn) ? .93 : 0, responde(q, { D }) {
    const k = discsDe(D, q)[0], T = { CAR: 'Es el registro técnico de cada equipo: jerarquía, código (EID), clases y atributos en SAP.', CAT: 'Es la identificación de los repuestos de cada equipo y su cargue en SAP, con su lista de materiales (BOM).', RBI: 'Es la inspección basada en riesgo: define lazos de corrosión, riesgo y planes de inspección de equipos y tuberías.', RCM: 'Es el mantenimiento centrado en confiabilidad: criticidad, planes de mantenimiento y repuestos, con su taller de validación.' };
    if (!k) return Rd(D, { dice: `*IDA* es la incorporación de activos: dejar los equipos del proyecto registrados y con su mantenimiento definido en los sistemas de Ecopetrol. Se mide con ${D.discs.length} disciplinas.`, lista: D.discs.map(x => [`${nombre(x)} (${x})`, `peso ${num(peso(D, x), 2)}`]), destino: ir('resumen') });
    return Rd(D, { dice: `*${nombre(k)}* (${k}). ${T[k] || ''} Pesa ${num(peso(D, k), 2)} en el IDA y va en ${p2(D.global[k].pct)}.`, destino: ir('resumen', null, { id: k, tipo: 'disc' }) });
  } },
  { id: 'peso', puntaje: qn => /(peso|pesa|pesan|aporta|aporte|contribu|pondera|como se calcula|como calculan|formula)/.test(qn) && nombraIda(qn) ? .94 : 0, responde(q, { D }) {
    const G = D.global, ks = discsDe(D, q), k = ks.length === 1 ? ks[0] : null;
    return Rd(D, { dice: k ? `*${nombre(k)}* pesa ${num(peso(D, k), 2)} y aporta *${p2(peso(D, k) * G[k].pct)}* de los ${p2(G.IDA.pct)} del IDA.` : `El IDA es la suma de peso × avance de cada disciplina: *${p2(G.IDA.pct)}*.`, lista: D.discs.map(x => [nombre(x), `${num(peso(D, x), 2)} × ${p2(G[x].pct)} = *${p2(peso(D, x) * G[x].pct)}*`]), valor: k ? peso(D, k) * G[k].pct : G.IDA.pct, destino: ir('resumen', null, k ? { id: k, tipo: 'disc' } : null) });
  } },
  { id: 'curva', puntaje: qn => /(programad|deberia|atrasad|atraso|curva|semana|ejecutad|segun (el )?plan|va al dia)/.test(qn) && nombraIda(qn) && !/pozo|equipo.*cuantos/.test(qn) && !(/disciplina|que .*(mas|menos) (atras|adelant|avanz)/.test(qn) && !/programad|plan|curva|semana/.test(qn)) ? .92 : 0, responde(q, { D }) {
    const ks = discsDe(D, q), s = (norma(q).match(/\b(?:s|semana )0*(\d{1,2})\b/) || [])[1], L = (ks.length ? ks : D.discs);
    if (s != null) { const sem = 'S' + s.padStart(2, '0'), v = L.map(k => [k, (D.timelines[k] || []).find(t => t.semana === sem)]); if (!v.some(x => x[1])) return Rd(D, { dice: `No tengo la semana ${sem}. La serie va de ${ultima(D, L[0]).t[0].semana} a ${ultima(D, L[0]).e.semana}.`, destino: ir('curvas') });
      return Rd(D, { dice: `Acumulado a la semana *${sem}*:`, lista: v.filter(x => x[1]).map(([k, t]) => [nombre(k), `ejecutado *${num(t.ejecutado, 1)}*${t.programado != null ? ` de ${num(t.programado, 1)} programados` : ' · sin programado'} ${unidad(k)}`]), valor: v[0][1] ? v[0][1].ejecutado : undefined, destino: ir('curvas') }); }
    const X = L.map(k => ({ k, ...ultima(D, k) })), con = X.filter(x => x.pct != null).sort((a, b) => a.pct - b.pct);
    return Rd(D, { dice: X.length === 1 ? (con.length ? `*${nombre(X[0].k)}* va en *${p1(X[0].pct)}* de lo programado a la ${X[0].e.semana}: ${num(X[0].e.ejecutado, 1)} de ${num(X[0].p.programado, 1)} ${unidad(X[0].k)}.` : `*${nombre(X[0].k)}* lleva *${num(X[0].e.ejecutado, 1)}* ${unidad(X[0].k)} a la ${X[0].e.semana}. No tiene programado en la fuente.`) : `La más atrasada frente a lo programado es *${nombre(con[0].k)}*, con *${p1(con[0].pct)}*.`,
      lista: X.length === 1 ? X[0].t.slice(-5).reverse().map(t => [t.semana, `ejecutado ${num(t.ejecutado, 1)}${t.programado != null ? ` · programado ${num(t.programado, 1)}` : ''}`]) : X.map(x => [nombre(x.k), x.pct != null ? `*${p1(x.pct)}* · ${num(x.e.ejecutado, 1)} de ${num(x.p.programado, 1)} ${unidad(x.k)}` : `${num(x.e.ejecutado, 1)} ${unidad(x.k)} · sin programado`]), valor: X.length === 1 ? X[0].pct ?? X[0].e.ejecutado : con[0].pct, destino: X.length === 1 ? ir('curvas', null, { id: X[0].k, tipo: 'disc' }) : ir('curvas') });
  } },
  { id: 'pasos', puntaje: qn => /(paso|subactividad|cuello de botella|trabad|frenad|etapa)/.test(qn) && nombraIda(qn) ? .95 : 0, responde(q, { D }) {
    const ks = discsDe(D, q), n = norma(q), menor = ps => { const m = Math.min(...ps.map(p => p.pct)); return ps.filter(p => p.pct === m); };
    if (ks.length !== 1) return Rd(D, { dice: 'El paso con menor avance de cada disciplina:', lista: D.discs.map(k => { const ps = D.subactividades[k] || [], b = menor(ps), ig = b.length === ps.length; return [nombre(k), ig ? `los ${num(ps.length)} pasos van en *${p1(b[0].pct)}*` : `${limpio(b[0].paso)}${b.length > 1 ? ` (y ${num(b.length - 1)} más)` : ''} · *${p1(b[0].pct)}*`]; }), destino: ir('pasos') });
    const k = ks[0], ps = D.subactividades[k] || [], b = menor(ps), i = +(n.match(/paso (\d{1,2})\b/) || [])[1]; if (i && ps[i - 1]) return Rd(D, { dice: `Paso ${i} de ${nombre(k)}: ${limpio(ps[i - 1].paso)}. Va en *${p1(ps[i - 1].pct)}*.`, valor: ps[i - 1].pct, destino: ir('pasos', null, { id: k, tipo: 'disc' }) });
    return Rd(D, { dice: b.length === ps.length ? `Los ${num(ps.length)} pasos de *${nombre(k)}* van iguales, en *${p1(b[0].pct)}*.` : `*${nombre(k)}* tiene ${num(ps.length)} pasos. El de menor avance es «${limpio(b[0].paso)}», con *${p1(b[0].pct)}*.`, lista: ps.map((p, j) => [`${j + 1}. ${limpio(p.paso)}`, `*${p1(p.pct)}*`]), tope: 10, valor: b[0].pct, filas: ps.length, destino: ir('pasos', null, { id: k, tipo: 'disc' }) });
  } },
  // Un pozo o un subproyecto por su nombre, por su equipo o por su locación.
  { id: 'pozo', puntaje: (qn, t) => t && t.D && /\bida\b|rbi|rcm|caracteriz|cataloga|incorporacion/.test(qn) && pozoDe(t.D, qn).length ? .96 : 0, responde(q, { D }) {
    const rs = pozoDe(D, q), ks = discsDe(D, q); if (rs.length === 1) { if (ks.length === 1) return Rd(D, { dice: `*${rs[0].pozo}* va en *${p1(rs[0][ks[0]])}* de ${nombre(ks[0]).toLowerCase().replace(/rbi|rcm/, x => x.toUpperCase())}. Su avance IDA es ${p1(rs[0].IDA)}.`, valor: rs[0][ks[0]], filas: 1, destino: ir('pozos', null, { id: rs[0].i }) }); return fPozo(D, rs[0]); }
    return Rd(D, { dice: `Hay *${num(rs.length)}* registros con ese nombre en IDA.`, lista: rs.map(r => [r.pozo, `*${p1(r.IDA)}* · ${num(r.equipos)} equipos`]), filas: rs.length, destino: ir('pozos', {}) });
  } },
  // Avance por estación o por proyecto (los valores ponderados del tablero, no el promedio de sus pozos).
  { id: 'grupos', puntaje: qn => /\bida\b|rbi|rcm|caracteriz|cataloga|\bcse[ -]?(pozos|fac)\b/.test(qn) && /\bcse[ -]?(pozos|fac)\b|por (cada )?(estacion|proyecto|modulo|sistema)|estacion|modulo|\bm[345]\b|ecu\d|facilidades|pozos (y|con|contra|vs)|compar/.test(norma(qn)) && !/cuant|lista|sin avance|complet|cuales|mas de|menos de/.test(qn) ? .9 : 0, responde(q, { D }) {
    const C = campos(D), f = filtros(q, C, ['estacion', 'codigo']), ks = discsDe(D, q), k = ks.length === 1 ? ks[0] : 'IDA', que = k === 'IDA' ? 'avance IDA' : nombre(k).toLowerCase().replace(/rbi|rcm/, x => x.toUpperCase()), n = norma(q);
    const mods = Object.keys(MOD).filter(m => MOD[m].some(s => tiene(n, norma(s)))), G = [...D.porEstacion.map(e => ({ n: e.estacion, tipo: 'estacion', ...e })), ...D.porProyecto.map(p => ({ n: `${p.codigo}${MOD[p.codigo] ? ` (${MOD[p.codigo][0].toUpperCase()})` : ''}`, tipo: 'codigo', cod: p.codigo, ...p }))];
    const una = !/compar|contra|\bvs\b| y /.test(n) && mods.length < 2 && (f.codigo || f.estacion), g = una && G.find(x => x.tipo === 'codigo' ? x.cod === f.codigo : x.estacion === f.estacion && !f.codigo);
    if (g) return Rd(D, { dice: `*${g.n}* va en *${p1(g[k])}* de ${que}.`, lista: [...D.discs.map(x => [nombre(x), p1(g[x])]), ['Avance IDA', p1(g.IDA)], ['Equipos', num(g.equipos)], ['Pozos y subproyectos', num(D.porPozo.filter(p => p[g.tipo] === (g.cod || g.estacion)).length)]], valor: g[k], destino: ir('pozos', { f: { [g.tipo]: g.cod || g.estacion } }) });
    const L = (mods.length > 1 ? G.filter(x => mods.includes(x.cod)) : /modulo|proyecto|sistema/.test(n) ? G.filter(x => x.tipo === 'codigo') : G.filter(x => x.tipo === 'estacion')).sort((a, b) => b[k] - a[k]);
    return Rd(D, { dice: `En ${que} va adelante *${L[0].n}*, con *${p1(L[0][k])}*${L.length > 1 ? `; de último, ${L[L.length - 1].n} con ${p1(L[L.length - 1][k])}` : ''}.`, lista: L.map(x => [x.n, `*${p1(x[k])}* · ${num(x.equipos)} equipos${k === 'IDA' ? ` · ${D.discs.map(z => `${z} ${num(x[z], 1)}`).join(', ')}` : ''}`]), valor: L[0][k], filas: L.length, destino: ir('resumen') });
  } },
  { id: 'disciplinas', puntaje: qn => /\bida\b/.test(qn) && /disciplina|mas (atrasad|adelantad|avanzad|quedad)|peor|mejor/.test(qn) && !/pozo/.test(qn) ? .91 : 0, responde(q, { D }) {
    const L = D.discs.map(k => ({ k, ...D.global[k] })).sort((a, b) => a.pct - b.pct); return Rd(D, { dice: `La disciplina más atrasada es *${nombre(L[0].k)}*, con *${p2(L[0].pct)}*; la más adelantada, ${nombre(L[L.length - 1].k)}, con ${p2(L[L.length - 1].pct)}.`, lista: L.map(x => [nombre(x.k), `*${p2(x.pct)}* · ${num(x.avance, 1)} de ${num(x.total, 1)} ${unidad(x.k)}`]), valor: L[0].pct, filas: L.length, destino: ir('resumen') });
  } },
  // Cuánto le falta al IDA completo, por disciplina.
  { id: 'faltan', puntaje: (qn, t) => /\bida\b/.test(qn) && /falta|quedan|resta/.test(qn) && !/programad|plan|pozo|paso|caracteriz|cataloga|\brbi\b|\brcm\b/.test(qn) && !(t && t.D && pozoDe(t.D, qn).length) ? .95 : 0, responde(q, { D }) {
    const T0 = D.global.IDA.pct, L = [...D.discs].sort((a, b) => peso(D, b) * (100 - D.global[b].pct) - peso(D, a) * (100 - D.global[a].pct));
    return Rd(D, { dice: `Al IDA le falta *${p1(100 - T0)}*: va en ${p1(T0)}. Lo que más pesa en lo que falta es ${nombre(L[0])}.`, lista: L.map(k => [nombre(k), `faltan *${num(D.global[k].total - D.global[k].avance, 1)}* ${unidad(k)} · va en ${p1(D.global[k].pct)}`]), valor: 100 - T0, filas: L.length, destino: ir('resumen') });
  } },
  // Una locación que el informe no trae: se dice, en vez de responder con otro tablero.
  { id: 'noesta', puntaje: (qn, t) => /\bida\b/.test(qn) && t && t.D && !pozoDe(t.D, qn).length && (/\b(?:case|cuma)\d+/.test(norma(qn)) || /\b(?:cluster|clouster|locacion) \d+/.test(qn) || /centauros|\bep1\b|facilidad/.test(qn) && !/compar|contra|por estacion/.test(qn)) ? .97 : 0, responde(q, { D }) {
    const n = norma(q); if (/centauros|\bep1\b|facilidad/.test(n)) { const g = D.porEstacion.find(e => /FAC/.test(e.estacion)); if (g) return Rd(D, { dice: `El informe IDA no separa Centauros: va dentro de *${g.estacion}*, con *${p1(g.IDA)}*.`, lista: D.discs.map(k => [nombre(k), p1(g[k])]), valor: g.IDA, destino: ir('pozos', { f: { estacion: g.estacion } }) }); }
    const m = n.match(/\b(?:cluster|clouster|locacion) 0*(\d+)/), l = (n.match(/\b(case|cuma)(\d{4})/) || []).slice(1).join('-').toUpperCase() || (m ? `CASE-${m[1].padStart(4, '0')}` : 'Esa locación'); return Rd(D, { sinDatos: true, dice: `No tengo ese dato: *${l}* no está en el informe IDA. Trae ${num(D.porPozo.length)} pozos y subproyectos.`, valor: 'no está', destino: ir('pozos', {}), sugerencias: ['Avance IDA por estación', 'Pozos de IDA sin avance'] });
  } },
  // Cuánto falta de una disciplina, en sus unidades.
  { id: 'falta', puntaje: qn => /falta|quedan|resta|(equipos|repuestos) (caracteriz|cataloga)|cuantos (equipos|repuestos)/.test(qn) && /caracteriz|cataloga|\brbi\b|\brcm\b/.test(qn) && !/pozo/.test(qn) ? .97 : 0, responde(q, { D }) {
    const k = discsDe(D, q).filter(x => !(x === 'CAT' && /caracteriz|rbi|rcm/.test(plano(q))))[0] || 'CAR', g = D.global[k], falta = /falta|quedan|resta|sin /.test(plano(q));
    return Rd(D, { dice: falta ? `Faltan *${num(g.total - g.avance, 1)}* ${unidad(k)} de ${num(g.total, 1)} en ${nombre(k).toLowerCase().replace(/rbi|rcm/, x => x.toUpperCase())}. Va en ${p2(g.pct)}.` : `*${nombre(k)}*: van *${num(g.avance, 1)}* ${unidad(k)} de ${num(g.total, 1)} (${p2(g.pct)}).`, pie: 'Son avances ponderados por paso: por eso traen decimales.', valor: falta ? g.total - g.avance : g.avance, destino: ir('resumen', null, { id: k, tipo: 'disc' }) });
  } },
  { id: 'notrae', puntaje: (qn, t) => /\bida\b/.test(qn) && /avance|como va|porcentaje|estado|resumen|cuanto|falta/.test(qn) && t && t.D && !pozoDe(t.D, qn).length && sobran(qn, tablas(t.D), MAS).length ? .99 : 0, responde: (q, { D }) => Rd(D, { sinDatos: true, dice: `No tengo ese dato: el informe *IDA* no lo separa por «${sobran(q, tablas(D), MAS).join(' ')}».`, pie: 'Sí lo separa por pozo o subproyecto, estación, módulo y por caracterización, catalogación, RBI y RCM. No trae contratista ni disciplina de obra.', destino: ir('resumen'), sugerencias: ['Avance IDA por estación', '¿Cómo va IDA?'] }) },
];
cubrir(especiales);
// Si la pregunta dice «IDA», es de este tablero aunque nombre un pozo, una estación o una locación de otros.
especiales.forEach(e => { const f = e.puntaje; e.puntaje = (qn, t) => { const p = f(qn, t); return p && /\bida\b/.test(qn) ? p + .2 : p; }; });

function pruebas(D) {
  const G = D.global, P = D.porPozo, n = f => P.filter(f).length, loc = P.find(r => /^CASE 0\d{3}$/.test(r.pozo) && r.IDA > 0 && r.IDA < 100) || P[0], fac = P.find(r => /^ED-/.test(r.pozo)) || P.find(r => r.estacion === 'CSE-FAC'), por = m => D.porProyecto.find(p => p.codigo === m) || {}, est = e => D.porEstacion.find(x => x.estacion === e) || {}, u = k => ultima(D, k), con = D.discs.filter(k => u(k).pct != null), peor = con.map(k => u(k).pct).sort((a, b) => a - b)[0], min = Math.min(...D.discs.map(k => G[k].pct)), dest = { sec: 'certificacion', tab: 'ida' };
  const X = [
    ['cual es el avance de ida', { valor: G.IDA.pct }], ['como va IDA', { valor: G.IDA.pct }], ['cómo va la caracterización', { valor: G.CAR.pct }], ['avance de catalogacion', { valor: G.CAT.pct }], ['avance rbi', { valor: G.RBI.pct }], ['como va el RCM de ida', { valor: G.RCM.pct }], ['avanse de ida', { valor: G.IDA.pct }],
    ['avance ida por estacion', { filas: D.porEstacion.length }], ['avance ida por sistema', { filas: D.porProyecto.length }], ['avance ida por modulo', { filas: D.porProyecto.length }], ['avance ida del m4', { valor: por('ECU21212').IDA }], ['avance de ida en el módulo 3', { valor: por('ECU17049').IDA }], ['como va ida en facilidades', { valor: est('CSE-FAC').IDA }], ['avance rcm del modulo 4 en ida', { valor: por('ECU21212').RCM }], ['compare ida de m3 y m4', { contiene: ['ECU17049', 'ECU21212'] }],
    [`avance ida de ${loc.pozo.toLowerCase()}`, { valor: loc.IDA }], [`ida del cluster ${+loc.pozo.replace(/\D/g, '')}`, { valor: loc.IDA }], [`cuanto lleva el ${fac.pozo.split('-Fase')[0]} en ida`, { contiene: [fac.pozo] }], [`rcm de ${loc.pozo} en ida`, { valor: loc.RCM }],
    ['cuantos pozos estan sin avance en ida', { valor: n(r => !r.IDA) }], ['pozos completos ida', { valor: n(r => r.IDA >= 100) }], ['cuantos pozos hay en ida', { valor: P.length }], ['cuántos equipos hay en IDA', { valor: suma(P, r => r.equipos) }], ['cuantos pozos de ida en el m4', { valor: n(r => r.codigo === 'ECU21212') }], ['pozos de ida con mas de 40 % de avance', { valor: n(r => r.IDA > 40) }], ['los 5 pozos con mas avance en ida', { filas: 5 }], ['pozos ida de facilidades sin avance', { valor: n(r => r.estacion === 'CSE-FAC' && !r.IDA) }],
    ['que paso va mas atrasado en caracterizacion', { valor: Math.min(...D.subactividades.CAR.map(s => s.pct)) }], ['subactividades de rcm', { filas: D.subactividades.RCM.length }], ['cuello de botella de ida', { contiene: D.discs.map(nombre) }], ['paso 3 de catalogación', { valor: D.subactividades.CAT[2].pct }],
    ['ida va atrasado frente al programado', { valor: peor }], ['cuanto del programado lleva el rbi', { valor: u('RBI').pct }], ['curva semanal de caracterizacion', { valor: u('CAR').pct }], ['cuanto pesa cada disciplina en el ida', { valor: G.IDA.pct }], ['cuanto aporta el RCM al IDA', { valor: peso(D, 'RCM') * G.RCM.pct }], ['cómo se calcula el IDA', { contiene: ['peso'] }], ['que disciplina de ida va mas atrasada', { valor: min }],
    ['cuantos equipos faltan por caracterizar', { valor: G.CAR.total - G.CAR.avance }], ['cuantos repuestos faltan por catalogar', { valor: G.CAT.total - G.CAT.avance }], ['cual es la fuente del ida', { contiene: ['fuente'] }], ['compare CSE-POZOS y CSE-FAC', { contiene: ['CSE-POZOS', 'CSE-FAC'] }], ['el pozo con menos avance ida', { valor: Math.min(...P.map(r => r.IDA)) }], ['avance ida de la 9877', { contiene: ['No tengo'] }], ['avance ida de marcianos', { sinDatos: true }], ['como va ida con slacol', { sinDatos: true }], ['que es ida', { contiene: ['incorporación de activos'] }], ['qué significa RCM', { contiene: ['confiabilidad'] }], ['que quiere decir rbi', { contiene: ['riesgo'] }], ['lleveme a las curvas de ida', { destino: dest }], ['abra las subactividades de ida', { destino: dest }], ['muéstreme los pozos sin avance de ida', { destino: dest }], ['de cuando son los datos de ida', { contiene: [String(+D.fecha.slice(8, 10))] }],
  ];
  return X.map(([q, espera]) => ({ q, espera }));
}

export default { clave: 'ida', nombre: 'IDA', corte: D => D.fecha, sinonimos: ['ida', 'incorporacion de activos', 'caracterizacion', 'catalogacion', 'rbi', 'rcm', 'activos'], tablas, cifras, destinos, especiales, pruebas,
  ejemplos: ['¿Cómo va IDA?', 'Avance IDA por estación', '¿Qué pozos siguen sin avance en IDA?', '¿Cuánto lleva el RBI frente a lo programado?', '¿Qué paso frena la caracterización?', '¿Cómo se calcula el IDA?'] };
