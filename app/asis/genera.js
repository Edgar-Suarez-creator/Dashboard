// Generador de pruebas del asistente: recorre las tablas que declara cada área, arma preguntas con los campos y valores reales,
// calcula lo que se espera directamente de las filas y lo compara con lo que respondió el motor. No trae nombres propios escritos: salen de los datos.
//   prueba_asis.html?genera=1[&areas=a,b][&n=3000][&semilla=7][&ver=reservadas]
// Una plantilla es { id, tipo, t: 'texto con {casillas}' } o { id, tipo, pasos: ['…', '…'] } para una conversación.
//   {a|b|c} elige una de las opciones. Casillas: ver CASILLAS más abajo. `tipo` dice qué se calcula (TIPOS).
// Las de genera_reserva.js están apartadas: sirven para medir y no se miran al corregir. Su porcentaje es el que vale.
import * as L from './lenguaje.js';
import { num } from '../util.js';
const { plano, raices, raiz, clave } = L;

// --- Azar con semilla fija: la misma semilla da siempre las mismas preguntas ------------------------------------
export function azar(s) { let a = s >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { r, uno: l => l[Math.floor(r() * l.length)], ent: (a, b) => a + Math.floor(r() * (b - a + 1)) }; }

/* CASILLAS
   {V} varias («garantías»)  {U} una («garantía»)  {cu} cuántas/cuántos  {la} la/el  {las} las/los  {una} una/un  {ellas} ellas/ellos  {esas} esas/esos  {todas} todas/todos  {ninguna}
   {f} una condición («de Hitachi», «del módulo 4», «cerradas», «con riesgo alto»)   {f2} otra, de otro campo   {fB} la misma condición con otro valor («de Schneider»)
   {G} un campo por el que se agrupa («proveedor»)  {Gs} en plural  {elG} el/la con el campo  {losG} los/las con el plural   {A} {B} dos valores de ese campo
   {N} un campo numérico («días», «valor»)   {D} un campo de fecha («fecha de cierre»)   {mes} «mayo de 2026»
   {k} un número en cifras, {kp} el mismo en palabras   {x} una cantidad con su unidad en cifras, {xp} en palabras   {id} un código o nombre de fila   {C} un campo cualquiera */
export const PLANTILLAS = [
  // contar
  { id: 'c1', tipo: 'contar', t: '{cu} {V} {hay|tenemos|existen} {f}' }, { id: 'c2', tipo: 'contar', t: '{cu} {V} {f} {hay|tenemos|van|quedan}' }, { id: 'c3', tipo: 'contar', t: '{f}, {cu} {V} {hay|son|salen}' },
  { id: 'c4', tipo: 'contar', t: 'numero de {V} {f}' }, { id: 'c5', tipo: 'contar', t: 'que cantidad de {V} {hay|se registran|aparecen} {f}' }, { id: 'c6', tipo: 'contar', t: 'de {las} {V}, {cu} {son|van|estan} {f}' },
  { id: 'c7', tipo: 'contar2', t: '{cu} {V} {f} {hay|estan|son} {f2}' }, { id: 'c8', tipo: 'contar2', t: '{cu} de {las} {V} {f} {son|aparecen|figuran} {f2}' },
  { id: 't1', tipo: 'total', t: '{cu} {V} {hay|tenemos|manejamos|existen} en total' }, { id: 't2', tipo: 'total', t: 'total de {V}' },
  { id: 'v1', tipo: 'vacio', t: '{cu} {V} {no tienen|estan sin} {C}' }, { id: 'v2', tipo: 'vacio', t: 'a {cu} {V} les falta {C}' },
  { id: 'n1', tipo: 'negado', t: '{cu} {V} no {son|estan} {f}' }, { id: 'n2', tipo: 'negado', t: '{cu} {V} {hay|tenemos} que no {sean|esten} {f}' },
  // distintos
  { id: 'd1', tipo: 'distintos', t: 'cuantos {Gs} {distintos|diferentes} {hay|aparecen} en {las} {V}' }, { id: 'd2', tipo: 'distintosf', t: 'cuantos {Gs} tienen {V} {f}' },
  // sumas y promedios
  { id: 's1', tipo: 'suma', t: 'cuanto {suma|suman|es el total de} {N} de {las} {V} {f}' }, { id: 's2', tipo: 'suma', t: 'suma de {N} de {las} {V} {f}' }, { id: 's3', tipo: 'suma', t: 'total de {N} en {las} {V} {f}' },
  { id: 'p1', tipo: 'prom', t: 'promedio de {N} de {las} {V} {f}' }, { id: 'p2', tipo: 'prom', t: 'en promedio cuanto {N} {tienen|llevan} {las} {V} {f}' }, { id: 'p3', tipo: 'prom', t: 'cual es el promedio de {N} en {las} {V}' },
  // una fila
  { id: 'x1', tipo: 'maxfila', t: 'cual es {la} {U} con {mas|mayor} {N}' }, { id: 'x2', tipo: 'maxfila', t: 'que {U} {tiene|lleva|acumula|registra} mas {N}' }, { id: 'x3', tipo: 'maxfila', t: '{la} {U} que mas {N} {tiene|lleva}' },
  { id: 'x4', tipo: 'minfila', t: 'cual es {la} {U} con {menos|menor} {N}' }, { id: 'x5', tipo: 'topn', t: '{las} {k} {V} con mas {N}' }, { id: 'x6', tipo: 'maxfila', t: '{la} {U} de mayor {N} {f}' },
  { id: 'dt1', tipo: 'dato', t: '{cual es|digame|deme} {elC} de {la} {U} {id}' }, { id: 'dt2', tipo: 'dato', t: '{id}: {C}' },
  // grupos
  { id: 'g1', tipo: 'gmax', t: 'que {G} {tiene|acumula|junta|concentra|suma} mas {V}' }, { id: 'g2', tipo: 'gmax', t: 'que {G} {tiene|acumula|lleva} mas {V} {f}' }, { id: 'g3', tipo: 'gmax', t: 'cual es {elG} con mas {V} {f}' },
  { id: 'g4', tipo: 'gmax', t: 'en que {G} {hay|se concentran|estan} la mayoria de {las} {V}' }, { id: 'g5', tipo: 'gmax', t: 'de que {G} son la mayoria de {las} {V} {f}' }, { id: 'g6', tipo: 'gmax', t: '{elG} que mas {V} {tiene|maneja|da}' },
  { id: 'g7', tipo: 'gmin', t: 'que {G} {tiene|lleva} menos {V}' }, { id: 'g8', tipo: 'gmin', t: 'cual es {elG} con menos {V} {f}' }, { id: 'g9', tipo: 'gmaxsum', t: 'que {G} {tiene|acumula|suma} mas {N} en {V}' }, { id: 'g10', tipo: 'gmaxsum', t: '{V}: {elG} con mas {N}' },
  { id: 'g11', tipo: 'gtop', t: 'los {k} {Gs} con mas {V}' }, { id: 'g12', tipo: 'grupos', t: '{V} {f} por {G}' }, { id: 'g13', tipo: 'grupos', t: '{cu} {V} {hay|tiene|le tocan a|van en} cada {G}' }, { id: 'g14', tipo: 'grupos', t: 'como se reparten {las} {V} por {G}' },
  { id: 'g15', tipo: 'grupos', t: 'cuantas {V} {hay} segun {elG}' },
  { id: 'u1', tipo: 'gumbral', t: 'que {Gs} {tienen|pasan de|superan} mas de {k} {V}'.replace('|pasan de|superan', '|acumulan') }, { id: 'u2', tipo: 'gumbral', t: 'cuales {Gs} pasan de {k} {V}' }, { id: 'u3', tipo: 'ngumbral', t: 'cuantos {Gs} {tienen|llevan} mas de {k} {V}' },
  { id: 'z1', tipo: 'gcero', t: 'que {Gs} no tienen {V} {f}' }, { id: 'z2', tipo: 'gcero', t: '{Gs} sin {ninguna} {U} {f}' },
  // meses
  { id: 'm1', tipo: 'mesmax', t: 'en que mes {hubo|hay|cayeron} mas {V} por {D}' }, { id: 'm2', tipo: 'pormes', t: '{V} por mes de {D}' }, { id: 'm3', tipo: 'enmes', t: '{cu} {V} con {D} en {mes}' }, { id: 'm4', tipo: 'enmes', t: '{mes}: {cu} {V} por {D}' },
  // partes y comparaciones
  { id: 'q1', tipo: 'parte', t: 'que porcentaje de {las} {V} {son|estan|van} {f}' }, { id: 'q2', tipo: 'parte', t: 'que parte de {las} {V} {es|son} {f}' }, { id: 'q3', tipo: 'partede', t: 'de {las} {V} {f}, que porcentaje {es|esta} {f2}' },
  { id: 'k1', tipo: 'comparar', t: 'quien tiene mas {V}, {A} o {B}' }, { id: 'k2', tipo: 'comparar', t: 'compare {A} y {B} en {V}' }, { id: 'k3', tipo: 'comparar', t: 'hay mas {V} {f} o {fB}' }, { id: 'k4', tipo: 'doble', t: '{cu} {V} {son|hay} {f} y {cu} {fB}' },
  { id: 'k5', tipo: 'sujeto', t: '{f}: {cu} {V} hay y {cu} {son|estan} {f2}' },
  // cantidades
  { id: 'w1', tipo: 'umbral', t: '{cu} {V} {tienen|llevan} mas de {x} de {N}' }, { id: 'w2', tipo: 'umbral', t: '{cu} {V} {superan|pasan de} {xp} de {N}' }, { id: 'w3', tipo: 'umbralm', t: '{cu} {V} no llegan a {xp} de {N}' },
  { id: 'w4', tipo: 'cero', t: '{cu} {V} {estan|siguen|van} en cero de {N}' }, { id: 'w5', tipo: 'cien', t: '{cu} {V} {ya van|estan} al 100 % de {N}' }, { id: 'w6', tipo: 'mitad', t: '{cu} {V} no llegan ni a la mitad de {N}' },
  // conversaciones
  { id: 'h1', tipo: 'cv_otro', pasos: ['{cu} {V} {hay|son} {f}', 'y {fB}?', 'cuales son'] }, { id: 'h2', tipo: 'cv_porc', pasos: ['{cu} {V} {hay} {f}', 'que porcentaje es eso'] }, { id: 'h3', tipo: 'cv_top', pasos: ['los {k} {Gs} con mas {V}', 'cuanto suman'] },
  { id: 'h4', tipo: 'cv_mas', pasos: ['{cu} {V} {hay} {f}', 'de {esas}, {cu} {son|estan} {f2}'] }, { id: 'h5', tipo: 'cv_dato', pasos: ['cual es {la} {U} con mas {N}', 'y {elC}?'] }, { id: 'h6', tipo: 'cv_otro2', pasos: ['{cu} {V} {hay|son} {f}', 'no, perdon, {fB}'] },
  { id: 'h7', tipo: 'cv_menos', pasos: ['que {G} tiene mas {V}', 'y el que menos?'] }, { id: 'h8', tipo: 'cv_mes', pasos: ['{cu} {V} con {D} en {mes}', 'y el mes siguiente'] },
];
export const MULETILLAS = { antes: ['', '', '', '', '', '', 'oiga, ', 'por favor digame ', 'me puede decir ', 'necesito saber ', 'una pregunta: ', 'a ver, ', 'venga, '], despues: ['', '', '', '', '', '', ' por favor', ' gracias', ', porfa'] };

// --- Qué ofrece una tabla ---------------------------------------------------------------------------------------
const PALABRAS = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte'.split(' '), DEC = { 30: 'treinta', 40: 'cuarenta', 50: 'cincuenta', 60: 'sesenta', 70: 'setenta', 80: 'ochenta', 90: 'noventa', 100: 'cien' };
export function enPalabras(n) {
  if (n >= 1e9 && n % 1e9 === 0) return n === 1e9 ? 'mil millones' : `${enPalabras(n / 1e9)} mil millones`;
  if (n >= 1e6 && n % 1e6 === 0) return n === 1e6 ? 'un millon' : `${enPalabras(n / 1e6)} millones`;
  if (n >= 1000 && n % 1000 === 0) return n === 1000 ? 'mil' : `${enPalabras(n / 1000)} mil`;
  if (n <= 20) return PALABRAS[n]; if (n < 30) return 'veinti' + PALABRAS[n - 20]; if (DEC[n]) return DEC[n]; if (n < 100) return `${DEC[Math.floor(n / 10) * 10]} y ${PALABRAS[n % 10]}`; if (n < 200) return `ciento ${enPalabras(n - 100)}`;
  const c = { 200: 'doscientos', 300: 'trescientos', 400: 'cuatrocientos', 500: 'quinientos' }[n]; return c || String(n);
}
const plural = s => { const [a, ...b] = s.split(' '); return [/[aeiou]$/.test(a) ? a + 's' : /z$/.test(a) ? a.slice(0, -1) + 'ces' : /s$/.test(a) || a === a.toUpperCase() ? a : a + 'es', ...b].join(' '); };
const femN = s => /^(?:.*(?:cion|sion|dad|z|a))$/.test(s.split(' ')[0]) && !/^(?:problema|sistema|dia|aliado|tema)$/.test(s.split(' ')[0]);
const vacio = v => v == null || v === '' || v === '—' || (Array.isArray(v) && !v.length);
const limpio = v => plano(v).replace(/[()«»".,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
const LUGAR = /ubicaci|locaci|cl[uú]ster|lugar|destino|frente|almac|[aá]rea|hotel|estaci/i, GENTE = /proveedor|vendor|aliad|contratist|ejecutor|fabricante|responsable|empresa/i, ESTADO = /^estado|estatus|entrega$|semaforo|vencimiento|situaci/i;

function mirar(X) {
  const T = X.T, t = { X, T, V: plano(T.varios), U: plano(T.uno), fem: /(?:as|ones|dades|des)$/.test(plano(T.varios).split(' ')[0]) && !/dias|sistemas/.test(plano(T.varios)) || /^(?:odb|ods)$/.test(plano(T.varios)), cats: [], sis: [], nums: [], fechas: [], ids: [] };
  // Cuántos campos conocen cada palabra: un valor que se llama igual que otra cosa se dice con el nombre de su campo.
  const quien = new Map(); for (const c of X.campos) { for (const r of new Set(raices(c.nombre))) quien.set(r, (quien.get(r) || new Set()).add('#' + c.k)); if (X.vals.has(c.k)) for (const v of X.vals.get(c.k).keys()) for (const r of new Set(raices(v))) quien.set(r, (quien.get(r) || new Set()).add(c.k)); }
  for (const r of [T.uno, T.varios, ...(T.sinonimos || [])].flatMap(raices)) quien.set(r, (quien.get(r) || new Set()).add('#tabla'));
  for (const c of X.campos) {
    const nom = plano(c.nombre).replace(/[^a-z0-9% ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (c.tipo === 'si') { const si = X.filas.filter(f => X.val(f, c.k)).length; if (si && si < X.filas.length && !/\d|oc$/.test(nom)) t.sis.push({ c, nom }); continue; }
    if (c.tipo === 'num') { const vs = X.filas.map(f => X.val(f, c.k)).filter(v => !vacio(v) && !Number.isNaN(+v)).map(Number); if (vs.length > 3 && new Set(vs).size > 2) t.nums.push({ c, nom, vs }); continue; }
    if (c.tipo === 'fecha') { const g = new Map(); for (const f of X.filas) { const v = String(X.val(f, c.k) || ''); if (/^20[2-4]\d-\d\d/.test(v)) g.set(v.slice(0, 7), (g.get(v.slice(0, 7)) || 0) + 1); } if (g.size > 1) t.fechas.push({ c, nom, g }); continue; }
    const vs = X.vals.get(c.k); if (!vs || !vs.size) continue;
    if (c.tipo === 'cat' && vs.size > 1 && vs.size < X.filas.length) {
      const dan = []; for (const [v] of vs) {
        const l = limpio(v), ps = l.split(' '), rs = raices(v); if (!rs.length || l.length < 2) continue;
        let d = ps.length <= 3 && l.length <= 26 ? l : GENTE.test(c.nombre) && ps[0].length > 3 && !/^(?:casa|grupo|sociedad|compania|servicios|industrias|equipos|sistemas|union|consorcio|empresa|ingenieria|soluciones)$/.test(ps[0]) ? ps[0] : ''; if (!d) continue;
        const rd = raices(d); if (!rd.length) continue; const igual = [...vs.keys()].filter(w => { const x = raices(w); return rd.every(r => x.includes(r)); });
        dan.push({ v, d, vs: d === l && vs.has(v) && igual.length > 1 && igual.some(w => limpio(w) === l) ? [v] : igual, solo: rd.every(r => (quien.get(r) || new Set()).size <= 1) && !/^\d+$/.test(d), dudoso: d === l && igual.length > 1 });
      }
      if (dan.length > 1) t.cats.push({ c, nom, dan: dan.filter(x => !x.dudoso) });
    }
    if (c.tipo === 'texto' && c === X.campos.find(x => x.tipo === 'texto')) for (const [v, n] of vs) if (n === 1 && v.length <= 24 && /\d/.test(v) && !/^\d{1,3}$/.test(v)) t.ids.push({ c, v });
  }
  t.cats = t.cats.filter(x => x.dan.length > 1);
  return t;
}
// Una condición dicha en palabras y la regla que cumplen las filas.
function condicion(t, A, no = '') {
  const l = [...t.cats.filter(x => x.c.k !== no).map(x => ['cat', x]), ...t.cats.filter(x => x.c.k !== no && (ESTADO.test(x.c.nombre) || GENTE.test(x.c.nombre) || /m[oó]dulo/i.test(x.c.nombre))).map(x => ['cat', x]), ...t.sis.filter(x => x.c.k !== no).map(x => ['si', x])]; if (!l.length) return null;
  const [q, x] = A.uno(l);
  if (q === 'si') { const n = x.nom, s = /^(?:con|sin|en|de) /.test(n) || n.includes(' ') ? n : n + (/[aeiou]$/.test(n) ? 's' : ''); return { k: x.c.k, txt: s, pasa: f => !!t.X.val(f, x.c.k), adj: true }; }
  const dice = d => forma(t, x, d, A); const a = A.uno(x.dan), b = A.uno(x.dan.filter(z => z.v !== a.v && !z.vs.includes(a.v) && !a.vs.includes(z.v)));
  const F = dice(a); if (!F) return null; const pasa = z => f => [t.X.val(f, x.c.k)].flat().some(v => z.vs.includes(String(v)));
  return { k: x.c.k, x, a, b, txt: F.di(a), pasa: pasa(a), B: b && { txt: F.di(b), pasa: pasa(b) } };
}
function forma(t, x, d, A) {
  const n = x.nom, gen = femN(n) ? ['la', 'de la'] : ['el', 'del'], ambos = !d.solo || x.dan.some(z => !z.solo);
  const l = [z => `con ${n} ${z.d}`, z => `${gen[1]} ${n} ${z.d}`];
  if (/^m[oó]dulo/i.test(x.c.nombre)) l.push(z => `del modulo ${z.d.replace(/^m/, '')}`, z => `de ${z.d}`, z => `en ${z.d}`);
  else if (!ambos) { if (GENTE.test(x.c.nombre)) l.push(z => `de ${z.d}`, z => `de ${z.d}`); else if (LUGAR.test(x.c.nombre)) l.push(z => `en ${z.d}`, z => `de ${z.d}`); else if (ESTADO.test(x.c.nombre)) l.push(z => `en estado ${z.d}`.replace('estado estado', 'estado'), ...(x.dan.every(z => /^[a-z]+[ao]s?$/.test(z.d)) ? [z => z.d.replace(/([ao])$/, '$1s')] : [])); }
  if (/^m[oó]dulo/i.test(x.c.nombre) && !x.dan.every(z => /^m\d$/.test(z.d))) l.splice(2);
  return { di: A.uno(l) };
}
const cuenta = (t, pasa) => t.X.filas.filter(pasa).length;
function porGrupo(t, k, pasa = () => true, n = null) { const g = new Map(); for (const f of t.X.filas) if (pasa(f)) for (const v of [t.X.val(f, k)].flat()) { if (vacio(v)) continue; const z = String(v); let o = n ? +t.X.val(f, n) : 1; if (n && (vacio(t.X.val(f, n)) || Number.isNaN(o))) o = 0; g.set(z, (g.get(z) || 0) + o); } return [...g].sort((a, b) => b[1] - a[1]); }
const titulo = (t, f) => t.T.titulo ? t.T.titulo(f) : t.X.val(f, t.X.campos[0].k);
const con = (t, x) => t.X.filas.filter(f => !vacio(t.X.val(f, x.c.k)) && !Number.isNaN(+t.X.val(f, x.c.k)));
const sumaDe = (t, fs, x) => fs.reduce((a, f) => a + +t.X.val(f, x.c.k), 0), r1 = v => Math.round(v * 10) / 10;

// --- Qué se calcula en cada tipo: llena las casillas y devuelve lo esperado -------------------------------------------
// Lo esperado: { n: [cifras que debe dar], de: [nombres que deben salir], uno: [vale cualquiera de estos nombres], sin: [no deben salir] }
const TIPOS = {
  contar: (t, A) => { const f = condicion(t, A); return f && { s: { f: f.txt }, e: { n: [cuenta(t, f.pasa)] } }; },
  contar2: (t, A) => { const f = condicion(t, A), g = f && condicion(t, A, f.k), n = g && cuenta(t, x => f.pasa(x) && g.pasa(x)); return n ? { s: { f: f.txt, f2: g.txt }, e: { n: [n] } } : null; },
  negado: (t, A) => { const f = condicion(t, A); return f && !/^(?:sin|con) /.test(f.txt) ? { s: { f: f.txt }, e: { n: [cuenta(t, x => !f.pasa(x))] } } : null; },
  total: t => ({ s: {}, e: { n: [t.X.filas.length] } }),
  vacio: (t, A) => { const l = [...t.fechas, ...t.cats].map(x => [x, cuenta(t, f => vacio(t.X.val(f, x.c.k)))]).filter(x => x[1] > 0); if (!l.length) return null; const [x, n] = A.uno(l); return { s: { C: x.nom }, e: { n: [n] } }; },
  distintos: (t, A) => { if (!t.cats.length) return null; const x = A.uno(t.cats); return { s: { G: x }, e: { n: [porGrupo(t, x.c.k).length] } }; },
  distintosf: (t, A) => { if (t.cats.length < 2) return null; const x = A.uno(t.cats), f = condicion(t, A, x.c.k); return f && cuenta(t, f.pasa) ? { s: { G: x, f: f.txt }, e: { n: [porGrupo(t, x.c.k, f.pasa).length] } } : null; },
  suma: (t, A) => { const l = t.nums.filter(x => x.c.suma), f = condicion(t, A); if (!l.length || !f) return null; const x = A.uno(l), fs = con(t, x).filter(f.pasa); return fs.length > 1 ? { s: { N: x.nom, f: f.txt }, e: { n: [sumaDe(t, fs, x)] } } : null; },
  prom: (t, A, p) => { if (!t.nums.length) return null; const x = A.uno(t.nums), f = /\{f\}/.test(p.t) ? condicion(t, A) : { txt: '', pasa: () => true }; if (!f) return null; const fs = con(t, x).filter(f.pasa); return fs.length > 1 ? { s: { N: x.nom, f: f.txt }, e: { n: [r1(sumaDe(t, fs, x) / fs.length)], aprox: true } } : null; },
  maxfila: (t, A, p) => fila(t, A, p, -1), minfila: (t, A, p) => fila(t, A, p, 1),
  topn: (t, A) => { if (!t.nums.length) return null; const x = A.uno(t.nums), k = A.ent(3, 5), fs = con(t, x).sort((a, b) => t.X.val(b, x.c.k) - t.X.val(a, x.c.k)); return fs.length > k && +t.X.val(fs[k - 1], x.c.k) > +t.X.val(fs[k], x.c.k) ? { s: { N: x.nom, k }, e: { n: [], de: fs.slice(0, k).map(f => titulo(t, f)) } } : null; },
  dato: (t, A) => { if (!t.ids.length) return null; const i = A.uno(t.ids), f = t.X.filas.find(f => String(t.X.val(f, i.c.k)) === i.v), l = [...t.cats, ...t.nums, ...t.fechas].filter(x => !vacio(t.X.val(f, x.c.k)) && x.c.k !== i.c.k); if (!l.length) return null; const x = A.uno(l), v = t.X.val(f, x.c.k); return { s: { id: plano(i.v), C: x.nom }, e: x.c.tipo === 'num' ? { n: [+v] } : { n: [], de: [x.c.tipo === 'fecha' ? L.fechaTexto(String(v)) : [v].flat()[0]] } }; },
  gmax: (t, A, p) => grupo(t, A, p, -1), gmin: (t, A, p) => grupo(t, A, p, 1),
  gmaxsum: (t, A) => { const l = t.nums.filter(x => x.c.suma); if (!l.length || !t.cats.length) return null; const n = A.uno(l), x = A.uno(t.cats), g = porGrupo(t, x.c.k, undefined, n.c.k); return g.length > 1 && g[0][1] > 0 ? { s: { G: x, N: n.nom }, e: { n: [g[0][1]], uno: g.filter(z => z[1] === g[0][1]).map(z => z[0]) } } : null; },
  gtop: (t, A) => { const l = t.cats.map(x => [x, porGrupo(t, x.c.k)]).filter(z => z[1].length > 3); if (!l.length) return null; const [x, g] = A.uno(l), k = A.ent(2, Math.min(5, g.length - 1)); return g[k - 1][1] > g[k][1] ? { s: { G: x, k }, e: { n: [], de: g.slice(0, k).map(z => z[0]) } } : null; },
  grupos: (t, A, p) => { if (!t.cats.length) return null; const x = A.uno(t.cats), f = /\{f\}/.test(p.t) ? condicion(t, A, x.c.k) : { txt: '', pasa: () => true }; if (!f) return null; const g = porGrupo(t, x.c.k, f.pasa); return g.length > 1 ? { s: { G: x, f: f.txt }, e: { n: [], pares: g.slice(0, 3) } } : null; },
  gumbral: (t, A) => umbralG(t, A, true), ngumbral: (t, A) => umbralG(t, A, false),
  gcero: (t, A) => { if (!t.cats.length) return null; const x = A.uno(t.cats), f = condicion(t, A, x.c.k); if (!f) return null; const si = new Set(porGrupo(t, x.c.k, f.pasa).map(z => z[0])), no = porGrupo(t, x.c.k).map(z => z[0]).filter(z => !si.has(z)); return si.size && no.length && no.length <= 25 ? { s: { G: x, f: f.txt }, e: { n: [], de: no.slice(0, 5), sin: [...si].filter(z => !no.some(w => plano(w).includes(plano(z)))).slice(0, 2) } } : null; },
  mesmax: (t, A) => { if (!t.fechas.length) return null; const x = A.uno(t.fechas), g = [...x.g].sort((a, b) => b[1] - a[1]); return g[0][1] > 1 ? { s: { D: x.nom }, e: { n: [g[0][1]], uno: g.filter(z => z[1] === g[0][1]).map(z => L.mesTexto(z[0])) } } : null; },
  pormes: (t, A) => { if (!t.fechas.length) return null; const x = A.uno(t.fechas), g = [...x.g].sort((a, b) => b[1] - a[1]); return { s: { D: x.nom }, e: { n: [], pares: g.slice(0, 2).map(z => [L.mesTexto(z[0]), z[1]]) } }; },
  enmes: (t, A) => { if (!t.fechas.length) return null; const x = A.uno(t.fechas), z = A.uno([...x.g]); return { s: { D: x.nom, mes: L.mesTexto(z[0]) }, e: { n: [z[1]] } }; },
  parte: (t, A) => { const f = condicion(t, A); return f && { s: { f: f.txt }, e: { n: [r1(100 * cuenta(t, f.pasa) / t.X.filas.length)] } }; },
  partede: (t, A) => { const f = condicion(t, A), g = f && condicion(t, A, f.k); if (!g) return null; const b = cuenta(t, f.pasa); return b > 1 ? { s: { f: f.txt, f2: g.txt }, e: { n: [r1(100 * cuenta(t, x => f.pasa(x) && g.pasa(x)) / b)] } } : null; },
  comparar: (t, A, p) => { const f = condicion(t, A); if (!f || !f.B) return null; if (/\{A\}/.test(p.t) && (!f.a.solo || !f.b.solo) && !/^m\d$/.test(f.a.d)) return null; return { s: { f: f.txt, fB: f.B.txt, A: f.a.d, B: f.b.d }, e: { n: [cuenta(t, f.pasa), cuenta(t, f.B.pasa)] } }; },
  doble: (t, A) => { const f = condicion(t, A); return f && f.B ? { s: { f: f.txt, fB: f.B.txt }, e: { n: [cuenta(t, f.pasa), cuenta(t, f.B.pasa)] } } : null; },
  sujeto: (t, A) => { const f = condicion(t, A), g = f && condicion(t, A, f.k); return g ? { s: { f: f.txt, f2: g.txt }, e: { n: [cuenta(t, f.pasa), cuenta(t, x => f.pasa(x) && g.pasa(x))] } } : null; },
  umbral: (t, A) => umbralN(t, A, (v, x) => v > x), umbralm: (t, A) => umbralN(t, A, (v, x) => v < x),
  cero: (t, A) => deN(t, A, x => x.vs.includes(0), v => v === 0), cien: (t, A) => deN(t, A, x => x.c.unidad === '%' && x.vs.includes(100), v => v === 100), mitad: (t, A) => deN(t, A, x => x.c.unidad === '%' && Math.max(...x.vs) > 50 && x.vs.some(v => v < 50), v => v < 50),
  cv_otro: (t, A) => { const f = condicion(t, A); if (!f || !f.B) return null; const l = t.X.filas.filter(f.B.pasa); return l.length ? { s: { f: f.txt, fB: f.B.txt }, es: [{ n: [cuenta(t, f.pasa)] }, { n: [l.length] }, { n: [], de: l.length <= 6 ? l.map(z => titulo(t, z)) : [], o: [l.length] }] } : null; },
  cv_otro2: (t, A) => { const f = condicion(t, A); return f && f.B ? { s: { f: f.txt, fB: f.B.txt }, es: [{ n: [cuenta(t, f.pasa)] }, { n: [cuenta(t, f.B.pasa)] }] } : null; },
  cv_porc: (t, A) => { const f = condicion(t, A), n = f && cuenta(t, f.pasa); return n ? { s: { f: f.txt }, es: [{ n: [n] }, { n: [r1(100 * n / t.X.filas.length)] }] } : null; },
  cv_top: (t, A, p) => { const r = TIPOS.gtop(t, A, p); if (!r) return null; const g = porGrupo(t, r.s.G.c.k); return { s: r.s, es: [r.e, { n: [g.slice(0, r.s.k).reduce((a, z) => a + z[1], 0)] }] }; },
  cv_mas: (t, A) => { const f = condicion(t, A), g = f && condicion(t, A, f.k); return g && cuenta(t, f.pasa) > 1 ? { s: { f: f.txt, f2: g.txt }, es: [{ n: [cuenta(t, f.pasa)] }, { n: [cuenta(t, x => f.pasa(x) && g.pasa(x))] }] } : null; },
  cv_dato: (t, A, p) => { const r = fila(t, A, p, -1); if (!r || r.e.uno.length > 1) return null; const l = [...t.cats, ...t.fechas].filter(x => !vacio(t.X.val(r.fila, x.c.k))); if (!l.length) return null; const x = A.uno(l), v = t.X.val(r.fila, x.c.k); return { s: { ...r.s, C: x.nom }, es: [r.e, { n: [], de: [x.c.tipo === 'fecha' ? L.fechaTexto(String(v)) : [v].flat()[0]] }] }; },
  cv_menos: (t, A, p) => { const r = grupo(t, A, p, -1); if (!r) return null; const g = porGrupo(t, r.s.G.c.k), m = g[g.length - 1][1]; return { s: r.s, es: [r.e, { n: [m], uno: g.filter(z => z[1] === m).map(z => z[0]) }] }; },
  cv_mes: (t, A) => { if (!t.fechas.length) return null; const x = A.uno(t.fechas), z = A.uno([...x.g]); return { s: { D: x.nom, mes: L.mesTexto(z[0]) }, es: [{ n: [z[1]] }, { n: [x.g.get(L.sumaMeses(z[0], 1)) || 0] }] }; },
};
function fila(t, A, p, dir) {
  if (!t.nums.length) return null; const x = A.uno(t.nums), f = /\{f\}/.test(p.t || '') ? condicion(t, A) : { txt: '', pasa: () => true }; if (!f) return null; const fs = con(t, x).filter(f.pasa).sort((a, b) => dir * (t.X.val(a, x.c.k) - t.X.val(b, x.c.k))); if (fs.length < 2) return null;
  const v = +t.X.val(fs[0], x.c.k), l = fs.filter(z => +t.X.val(z, x.c.k) === v); return l.length <= 6 ? { fila: fs[0], s: { N: x.nom, f: f.txt }, e: { n: [v], uno: l.map(z => titulo(t, z)) } } : null;
}
function grupo(t, A, p, dir) {
  if (!t.cats.length) return null; const x = A.uno(t.cats), f = /\{f\}/.test(p.t || p.pasos[0]) ? condicion(t, A, x.c.k) : { txt: '', pasa: () => true }; if (!f) return null; const g = porGrupo(t, x.c.k, f.pasa); if (g.length < 2) return null;
  const m = g[dir < 0 ? 0 : g.length - 1][1]; return { s: { G: x, f: f.txt }, e: { n: [m], uno: g.filter(z => z[1] === m).map(z => z[0]) } };
}
function umbralG(t, A, nombres) { const l = t.cats.map(x => [x, porGrupo(t, x.c.k)]).filter(z => z[1].length > 2 && z[1][0][1] > 3); if (!l.length) return null; const [x, g] = A.uno(l), i = A.ent(1, Math.min(8, g.length - 1)), k = g[i][1], si = g.filter(z => z[1] > k); return k > 1 && k <= 400 && si.length ? { s: { G: x, k }, e: nombres ? { n: [], de: si.slice(0, 5).map(z => z[0]) } : { n: [si.length] } } : null; }
const REDONDO = v => { const m = Math.pow(10, Math.floor(Math.log10(Math.max(1, v)))); return Math.max(1, Math.round(v / m) * m); };
function umbralN(t, A, si) { const l = t.nums.filter(x => Math.max(...x.vs) > 3); if (!l.length) return null; const x = A.uno(l), o = [...x.vs].filter(v => v > 0).sort((a, b) => a - b), v = REDONDO(o[A.ent(Math.floor(o.length * .3), Math.floor(o.length * .9))] || 1), u = /cop|\$/i.test(x.c.unidad || '') ? 'pesos' : x.c.unidad === '%' ? '%' : /^(?:d[ií]as)$/i.test(x.c.unidad || '') ? 'dias' : ''; const di = p => `${p}${u === 'pesos' ? /millones$/.test(p) ? ' de pesos' : ' pesos' : u ? ` ${u === '%' && !/^\d/.test(p) ? 'por ciento' : u}` : ''}`; return { s: { N: x.nom, x: di(u === 'pesos' && v >= 1e6 ? `${num(v / 1e6)} millones` : num(v)), xp: di(enPalabras(v)) }, e: { n: [x.vs.filter(z => si(z, v)).length] } }; }
function deN(t, A, sirve, si) { const l = t.nums.filter(sirve); if (!l.length) return null; const x = A.uno(l); return { s: { N: x.nom }, e: { n: [x.vs.filter(si).length] } }; }

function llenar(txt, t, s, A) {
  const G = s.G, gn = G && G.nom, d = { V: t.V, U: t.U, cu: t.fem ? 'cuantas' : 'cuantos', la: t.fem ? 'la' : 'el', las: t.fem ? 'las' : 'los', una: t.fem ? 'una' : 'un', ellas: t.fem ? 'ellas' : 'ellos', esas: t.fem ? 'esas' : 'esos', todas: t.fem ? 'todas' : 'todos', ninguna: t.fem ? 'ninguna' : 'ningun', ...s, kp: s.k && enPalabras(s.k), G: gn, Gs: gn && plural(gn), elG: gn && `${femN(gn) ? 'la' : 'el'} ${gn}`, losG: gn && `${femN(gn) ? 'las' : 'los'} ${plural(gn)}`, elC: s.C && `${femN(s.C) ? 'la' : 'el'} ${s.C}` };
  return txt.replace(/\{([^{}]+)\}/g, (m, x) => x in d ? String(d[x] ?? '') : A.uno(x.split('|'))).replace(/\{([^{}]+)\}/g, (m, x) => String(d[x] ?? m)).replace(/\b(de|a) el\b/g, (m, p) => p === 'a' ? 'al' : 'del').replace(/\s+/g, ' ').replace(/ ([,?])/g, '$1').trim();
}
// Lista de pruebas: `cuantas` preguntas por tablero, repartidas entre tablas y plantillas.
export function generar(areas, { semilla = 7, n = 3000, plantillas = PLANTILLAS, reservadas = [], muletillas = MULETILLAS } = {}) {
  const A = azar(semilla), ts = areas.map(a => a.tablas.filter(X => X.filas.length > 2).map(X => ({ ...mirar(X), area: a.clave }))).filter(l => l.length), ps = [...plantillas.map(p => ({ ...p, reservada: false })), ...reservadas.map(p => ({ ...p, reservada: true }))], out = [], vistas = new Set();
  for (let v = 0; out.length < n && v < n * 12; v++) {
    const p = ps[v % ps.length], t = A.uno(ts[Math.floor(A.r() * ts.length)]); if (!TIPOS[p.tipo]) throw new Error(`tipo sin definir: ${p.tipo}`);
    const r = TIPOS[p.tipo](t, A, { ...p, t: p.t || p.pasos.join(' ') }); if (!r) continue;
    const pasos = (p.pasos || [p.t]).map((x, i) => { const q = llenar(x, t, r.s, A); return i || p.pasos ? q : `${A.uno(muletillas.antes)}${q}${A.uno(muletillas.despues)}`; }), id = t.area + pasos.join('>'); if (vistas.has(id) || pasos.some(q => q.length > 230)) continue; vistas.add(id);
    out.push({ area: t.area, tabla: t.T.id, p: p.id, tipo: p.tipo, reservada: p.reservada, pasos: pasos.map(q => A.r() < .35 ? `¿${q.replace(/\?$/, '')}?` : q), es: r.es || [r.e] });
  }
  return out;
}
// ¿La respuesta trae lo esperado? Las cifras deben estar en la primera frase o en `valor`; los nombres, en cualquier parte de la respuesta.
const cifra = (v, aprox) => { const s = new Set([num(v), num(v, 1)]); if (aprox) s.add(num(Math.round(v))); if (Math.abs(v) >= 1e5) { s.add(`${num(v / 1e6, 1)} M`); s.add(`${num(v / 1e9, 1)} mil M`); } return [...s]; };
const tieneCifra = (t, v, aprox) => (Array.isArray(v) ? v : cifra(v, aprox)).some(c => new RegExp(`(^|[^\\d.,])${plano(c).replace(/[.\-+]/g, '\\$&')}(?![\\d]|[.,]\\d)`).test(t)) || (v === 0 && /\b(?:no hay|ningun[oa]?|cero|nadie)\b/.test(t));
export function calificar(r, e) {
  const quita = h => String(h || '').replace(/<\/(?:td|th|li|p|div|tr|h3|button|small|dd|dt)>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), todo = plano(quita(r.html) + ' ' + (r.texto || '')), lead = plano([...String(r.html || '').matchAll(/<p class="as-d">([\s\S]*?)<\/p>/g)].map(m => quita(m[1])).join(' ')) || todo.slice(0, 200), mal = [], cl = clave(todo);
  const vs = [r.valor, ...(r.partes || []).flat()].filter(v => typeof v === 'number'), da = v => vs.some(x => Math.abs(x - v) <= Math.max(.051, Math.abs(v) * 1e-4)) || tieneCifra(lead, v, e.aprox), dice = x => { const p = plano(x), c1 = p.split(' · ')[0]; return todo.includes(p) || cl.includes(clave(x)) || (p.length > 32 && todo.includes(p.slice(0, 30))) || (/\d/.test(c1) && c1.length > 5 && (todo.includes(c1) || (/^[a-z]+ \S*\d/.test(c1) && c1.length > 9 && todo.includes(c1.replace(/^[a-z]+ /, ''))))) || (/^m\d$/.test(p) && todo.includes('modulo ' + p[1])); };
  for (const v of e.n || []) if (!da(v)) mal.push(`falta ${num(v, 1)}`);
  if (e.o && !e.o.some(v => tieneCifra(todo, v))) mal.push(`falta ${e.o[0]}`);
  for (const x of e.de || []) if (!dice(x)) mal.push(`falta «${x}»`);
  if (e.uno && !e.uno.some(x => plano(lead).includes(plano(x)) || clave(lead).includes(clave(x)) || dice(x))) mal.push(`falta «${e.uno[0]}»`);
  for (const x of e.sin || []) if (dice(x)) mal.push(`sobra «${x}»`);
  for (const [x, v] of e.pares || []) if (!dice(x) || !tieneCifra(todo, v)) mal.push(`falta ${x}: ${v}`);
  return mal;
}
