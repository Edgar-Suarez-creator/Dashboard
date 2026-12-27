// Motor del asistente. Entiende la pregunta (lenguaje.js), elige el tablero, consulta sus mismos datos y arma la respuesta.
// Qué sabe cada tablero lo declara app/asis/areas/<clave>.js. No llama a ningún servicio ni modelo.
//
//   responder(pregunta, c) → promesa de { html, texto, valor?, filas?, fuente, destino?, sugerencias? }
//   ejecutar(destino, c)   → va al lugar: sección, pestaña, estado, filtro, orden, ficha
//   sugerencias(c)         → preguntas de ejemplo para el tablero abierto
//   olvidar()              → empieza una conversación nueva
//   `c` es el contexto del armazón (ctx() de app.js). `c.preparar(clave)` carga un tablero; sin él, el motor lo carga por su cuenta.
//
// Lo que reciben los módulos de área:
//   puntaje(qn, t), responde(q, t): qn es la pregunta sin tildes ni signos; q, tal como se escribió. `responde` puede ser asíncrona.
//   t = { D, P, hoy (AAAA-MM-DD), fecha: {desde, hasta, texto, iso} | null, fechas, comps, entidades: { loc, odb, at, tag, modulo, taladro, todas },
//         toks, q, qn, abierto (tablero en pantalla), conv (última respuesta: {clave, q, filas, fila, filtros}), c,
//         area(clave) → promesa del tablero preparado { D, m, tablas } o null, h, num, plano, raiz, parecido, fechaTexto }
//   verEn(filtros, extra): filtros = { campo: valor } — texto si es un valor, arreglo si son varios, true/false en un campo 'si',
//         { desde, hasta } en una fecha y { op, a, b } en un número. extra = { orden: {k, dir}, limite, negados: {campo: valor} }.
//   Campos opcionales de una tabla: `fecha` (campo de fecha al que se refiere un período sin más datos), `grupo` (campo para «por…» sin decir cuál).
//   Órdenes y consultas: una consulta responde y ofrece «Ver en el tablero»; una orden se ejecuta sola. Es orden:
//         a) toda frase que empieza con un verbo de movimiento (VERBO: «lléveme a…», «filtre por…», «ir a hoy»; IMPERA: «zoom por semana», «despliegue todo»);
//         b) lo que el área marque: `orden: true` en un especial, `orden: (qn, t) => boolean` si depende de la frase, o `mover: true` en la respuesta.
//         En los tres casos el motor ejecuta el `destino` de la respuesta (sección, pestaña, estado `e`, filtro, ficha o ancla). El área nunca toca la pantalla.
//   t.abierto llega vacío cuando la pregunta trae palabras que el tablero abierto no conoce: así la respuesta no depende de dónde esté parada la persona.
//   Una prueba puede traer `antes: ['pregunta previa', …]` para comprobar una conversación.
import { h, ico, num } from '../util.js';
import { SECCIONES, TABLEROS, tableroDe } from '../secciones.js';
import { estadoTabla } from '../tabla.js';
import * as L from './lenguaje.js';

const { plano, raiz, clave: claveDe, parecido, leer, raices, fechaTexto, rangoTexto, sumaDias } = L;
const rayar = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
const may = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const min = s => s && !/^[A-ZÁÉÍÓÚ0-9&]{2,}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
const cuantas = (n, T) => `${num(n)} ${n === 1 ? T.uno : T.varios}`;
const SIN_BASE = typeof location !== 'undefined' && /[?&](sinbase|sim)=1/.test(location.search);
const PRIVADO = /cedula|correo|e-?mail|contrasena|documento de identidad|numero de documento/;
const sinCorreo = s => String(s ?? '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(correo reservado)');

// =====================================================================================================
// 1. Tableros: módulo de área y datos
// =====================================================================================================
const CLAVES = ['general', ...TABLEROS.map(t => t.clave).filter(k => k !== 'inicio')];
const deTab = k => k === 'inicio' ? 'general' : k;
const A = {};          // clave → { prom, listo }
let PORT = null, propio = {};

// Palabras que apuntan a un tablero antes de cargarlo. Las de cada módulo (`sinonimos`) se suman a estas.
const PISTAS = {
  ruta: 'ruta arranque arrancar alerta alertas bloquea ventana preparacion semaforo listo etapa', taladro: 'taladro pozo rig perforacion completamiento perforar movilizacion petroworks iesco rampa', panorama: 'panorama trimestre',
  estaciones: 'estacion estaciones aliado obra construccion centauros', tracking: 'material linea tracking compra odb eta proveedor fabricacion transito orden mr sbt subproyecto llegar compras transformador valvula tuberia variador generador ehouse medidor', inventarios: 'item inventario bodega almacen sobrante material existencia stock',
  preservacion: 'preservacion preservar rutina transformador', asistencias: 'asistencia vendor ods visita tecnica contrato', dossieres: 'arrancar arranque dossier ac1 hc1 certificado exterior sistema subsistema', facilidades: 'arrancar arranque dossier facilidades ac1 hc1 certificado',
  ida: 'ida integridad rbi rcm', qa: 'qa tq visita ncr hallazgo conformidad aspecto calidad solicitud', garantias: 'garantia reclamo reclamacion bitacora', organigrama: 'organigrama personal ingeniero cargo coordinador coordina lider jefe reporta especialidad integrante',
  schedule: 'json schedule turno descanso campo hotel habitacion cuarto vuelo remoto vacaciones ingresa sale duerme comparte viaja persona personal bajan incapacidad baja sube',
};
const PISTA = new Map();
for (const [k, s] of Object.entries(PISTAS)) for (const p of s.split(' ')) { const r = raiz(p); PISTA.set(r, [...(PISTA.get(r) || []), k]); }
const POR_CLASE = { odb: ['tracking', 'garantias', 'inventarios'], at: ['asistencias'], loc: ['ruta'], taladro: ['taladro'], tag: ['tracking', 'preservacion', 'garantias'] };

const espera = ms => new Promise(r => setTimeout(r, ms));
async function hasta(f, ms = 45000) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('tardó demasiado en cargar'); await espera(25); } }
const enApp = c => !!(c && c.S && c.S.D && c.S.M && c.preparar);
async function portada(c) { if (c && c.S && c.S.P) return c.S.P; if (c && c.P) return c.P; return PORT || (PORT = (await import('../datos.js')).portada()); }

const MODS = {};
// Si un módulo no carga, se intenta otra vez con la siguiente pregunta: un fallo de red no deja al asistente sin esa área.
const INTENTOS = {};
const moduloDe = k => MODS[k] || (MODS[k] = import(`./areas/${k}.js${INTENTOS[k] ? `?r=${INTENTOS[k]}` : ''}`).then(m => m.default || null).catch(e => { console.warn(`Asistente: el área ${k} no está disponible (${e.message}).`); INTENTOS[k] = (INTENTOS[k] || 0) + 1; SIN = null; if (INTENTOS[k] < 4) setTimeout(() => { delete MODS[k]; SIN = null; }, 300); return null; }));
async function datosDe(k, c) {
  const P = await portada(c);
  if (k === 'general') return { D: P, P };
  if (enApp(c)) {
    c.preparar(k);
    await hasta(() => c.S.D[k] != null || c.S.error[k]);
    if (c.S.D[k] == null) throw new Error(c.S.error[k]);
    return { D: c.S.D[k], P };
  }
  if (!propio[k]) propio[k] = (async () => { const [M, d] = await Promise.all([import(`../s/${k}.js`), import('../datos.js')]); return M.cargar({ texto: d.texto, constante: d.constante, json: d.json, P, tablero: tableroDe(k) }); })();
  return { D: await propio[k], P };
}
// Un área lista para consultar. Lo que falle en ella (una tabla, una cifra) se omite y lo demás sigue.
async function area(k, c) {
  const x = A[k];
  if (x && x.listo && (!enApp(c) || k === 'general' || c.S.D[k] === x.listo.D) && !x.listo.m.vivo) return x.listo;
  if (x && x.prom) return x.prom;
  const prom = (async () => {
    const m = await moduloDe(k);
    if (!m) return null;
    const { D, P } = await datosDe(k, c), falla = (que, f, si) => { try { return f() || si; } catch (e) { console.warn(`Asistente: ${k}, ${que}: ${e.message}`); return si; } };
    const tb = tableroDe(k), pub = tb && (P.tableros || []).find(t => t.href && decodeURIComponent(t.href) === decodeURIComponent(tb.href || ''));
    const a = { clave: k, m, D, P, nombre: m.nombre || (tb ? tb.nombre : 'Inicio'), sec: tb ? tb.seccion : 'inicio', corte: falla('corte', () => typeof m.corte === 'function' ? m.corte(D, P) : m.corte, '') || (pub ? pub.corte : '') || P.publicado || '' };
    a.tablas = falla('tablas', () => m.tablas ? m.tablas(D, P) : [], []).filter(Boolean).map(T => falla(`tabla ${T.id}`, () => indexar(T, a), null)).filter(Boolean);
    a.vocab = new Set(a.tablas.flatMap(X => [...X.palabras.keys(), ...X.unicas.keys(), ...[...X.frases.values()].flat().flatMap(f => f.rs)]));
    a.sabe = new Set(a.tablas.flatMap(X => [...X.unicas.keys(), ...[...X.frases.values()].flat().flatMap(f => f.rs)]));
    a.cifras = falla('cifras', () => m.cifras ? m.cifras(D, P) : [], []).filter(Boolean).map(x => ({ x, rs: (x.nombres || []).map(raices).filter(r => r.length) }));
    a.destinos = falla('destinos', () => m.destinos ? m.destinos(D, P) : [], []).filter(Boolean).map(x => ({ x, rs: (x.nombres || []).map(raices).filter(r => r.length) }));
    return a;
  })().then(a => { A[k] = { listo: a }; return a; }, e => { delete A[k]; console.warn(`Asistente: no se pudo leer ${k} (${e.message}).`); return null; });
  A[k] = { prom };
  return prom;
}

// =====================================================================================================
// 2. Índice de una tabla: nombres de campos, valores y palabras
// =====================================================================================================
const vacio = v => v == null || v === '' || v === '—' || (Array.isArray(v) && !v.length);
function indexar(T, a) {
  const X = { T, a, filas: T.filas || [], campos: [], K: new Map(), frases: new Map(), palabras: new Map(), claves: new Map(), cods: [], vals: new Map() };
  const frase = (rs, o) => { if (!rs.length) return; const l = X.frases.get(rs[0]); if (l) l.push({ rs, ...o }); else X.frases.set(rs[0], [{ rs, ...o }]); };
  for (const n of [T.uno, T.varios, ...(T.sinonimos || [])]) frase(raices(n), { tipo: 'tabla' });
  for (const c of T.campos || []) {
    if (!c || !c.k || PRIVADO.test(plano(c.nombre))) continue;
    const campo = { ...c, nombre: c.nombre || c.k, tipo: c.tipo || 'texto' };
    X.campos.push(campo); X.K.set(c.k, campo);
    for (const n of [c.nombre, ...(c.sinonimos || [])]) frase(raices(n), { tipo: campo.tipo === 'si' ? 'si' : 'campo', k: c.k });
  }
  X.val = (f, k) => { const c = X.K.get(k); let v; try { v = c.valor(f); } catch (e) { v = ''; } return v; };
  for (const c of X.campos) {
    if (c.tipo !== 'cat' && c.tipo !== 'texto') continue;
    const vistos = new Map();
    for (const f of X.filas) for (const v of [X.val(f, c.k)].flat()) if (!vacio(v)) vistos.set(String(v), (vistos.get(String(v)) || 0) + 1);
    X.vals.set(c.k, vistos);
    let largo = 0; for (const v of vistos.keys()) largo += v.length;
    c.largo = vistos.size ? largo / vistos.size : 0;
    for (const [v, n] of vistos) {
      if (v.length > 90) continue;
      const cl = claveDe(v), l = X.claves.get(cl); if (l) l.push({ k: c.k, v }); else X.claves.set(cl, [{ k: c.k, v }]);
      if (/\d/.test(cl) || c.tipo === 'cat') X.cods.push([cl, c.k, v]);
      const rs = raices(v);
      if (c.tipo === 'cat') frase(rs, { tipo: 'valor', k: c.k, v });
      if (c.largo <= 70) for (const r of new Set(rs)) { if (r.length < 2) continue; let m = X.palabras.get(r); if (!m) X.palabras.set(r, m = new Map()); let s = m.get(c.k); if (!s) m.set(c.k, s = new Set()); s.add(v); }
    }
    for (const [v, ss] of Object.entries(c.valores || {})) {
      const real = vistos.has(v) ? v : [...vistos.keys()].find(x => plano(x) === plano(v)) || v;
      for (const s of [v, ...[ss].flat()]) frase(raices(s), { tipo: 'valor', k: c.k, v: real });
    }
  }
  X.unicas = new Map(); for (const c of X.campos) for (const w of new Set(raices(c.nombre))) if (w.length > 2) X.unicas.set(w, X.unicas.has(w) ? '' : c.k);
  X.texto = f => { let t = (X.txt || (X.txt = new Map())).get(f); if (t === undefined) { t = plano([T.titulo ? T.titulo(f) : '', ...X.campos.filter(c => c.tipo === 'texto' || c.tipo === 'cat').map(c => X.val(f, c.k))].flat().join(' ')); X.txt.set(f, t); } return t; };
  return X;
}

// =====================================================================================================
// 3. De la pregunta a una consulta sobre una tabla
// =====================================================================================================
const OPS = {};
for (const [op, s] of Object.entries({
  promedio: 'promedio promedia media promedian', sumar: 'suma sumar suman sumatoria acumulado sume valorizado', max: 'mayor mayores maximo maxima maximos peor peores', min: 'menor menores minimo minima mejor', porcentaje: 'porcentaje % proporcion porciento',
  comparar: 'compare comparar comparacion compara comparado contra diferencia diferencias comparativo', orden: 'ordene ordenar ordenado ordenada ordenados ordenadas ordenelas ordenelos ordenela ordena orden organice', agrupar: 'agrupe agrupar agrupado agrupada agrupados agrupadas desglose desglosado distribucion discriminado discriminada reparto repartidas repartidos agrupelas agrupelos',
  reciente: 'ultimo ultima ultimos ultimas reciente recientes', antiguo: 'primero primera primeros primeras antiguo antigua antiguos antiguas viejo vieja viejos viejas', distintos: 'distintos distintas unicos unicas',
})) for (const p of s.split(' ')) OPS[p] = op;
// «más <adjetivo>»: qué campo ordena y en qué dirección.
const ADJ = [
  [/^(atras|retras|demor|tard|vencid)/, /desviaci|atras|retras|demora|vencid|d[ií]as|antig/i, -1], [/^(antigu|viej)/, /antig|d[ií]as|edad/i, -1, 'fecha', 1], [/^(recient|nuev)/, /$^/, -1, 'fecha', -1],
  [/^(car|costos|valios|cost)/, /valor|costo|precio|monto|total/i, -1], [/^(barat|econom)/, /valor|costo|precio|monto/i, 1], [/^(larg|lent|durad)/, /duraci|d[ií]as|tiempo/i, -1], [/^(rapid|cort)/, /duraci|d[ií]as|tiempo/i, 1],
  [/^(grand|abund)/, /cantidad|valor|total|n[uú]mero/i, -1], [/^(avanzad|adelantad)/, /avance|ejecut|progreso|%/i, -1], [/^(cercan|proxim|pront)/, /$^/, 1, 'futuro', 1], [/^(pes)/, /peso/i, -1], [/^(carg|ocupad)/, /cantidad|total|d[ií]as/i, -1], [/^(critic|urgent|grav)/, /d[ií]as|antig|vencid|desviaci/i, -1],
];
const EQUIV = { falt: ['pendient', 'sin'], gastad: ['ejecutad', 'valor'], gast: ['ejecutad', 'valor'], pendient: ['abiert', 'falt'], termin: ['ejecutad', 'finalizad', 'cerrad', 'complet'], list: ['aprobad', 'complet'], solucionad: ['cerrad'], resuelt: ['cerrad'], activ: ['abiert', 'vigent'], plat: ['valor'], cost: ['valor'], cuest: ['valor'], val: ['valor'], preci: ['valor'], atrasad: ['vencid'], vencid: ['atrasad'], retrasad: ['atrasad', 'vencid'], demorad: ['atrasad', 'vencid'], locacion: ['ubicacion'], ubicacion: ['locacion'], cluster: ['locacion', 'ubicacion'], empres: ['proveedor', 'aliad'], fabricant: ['proveedor'], contratist: ['aliad', 'proveedor'], elementc: ['equip'], disciplin: ['especialidad'], especialidad: ['disciplin'], statu: ['estad'], elev: ['alt'] };
const VENCE = /venc|l[ií]mite|plan|requer|program|proyect|eta|fin|cierre/i;
const VERBOF = [[/^cerr|^cierr/, /cierre|cerrad/], [/^ejecut|^realiz|^hici/, /ejecuc|ejecutad|real/], [/^entreg/, /entreg/], [/^lleg/, /llega|eta\b/], [/^venc/, /venc|limite/], [/^program/, /program/], [/^envi/, /envi/], [/^aprob|^avalad/, /aprob|aval/], [/^abri|^abiert|^cread|^registr|^radic/, /apertura|creaci|registro|solicitud|radic/], [/^inici|^arranc|^empiez|^empez/, /inicio|arranque/], [/^termin|^finaliz/, /\bfin|termin|cierre/]];
const LIGA = /^(?:por|segun|cada)$/, UNI_FECHA = { mes: 'mes', semana: 'semana', ano: 'anio', dia: 'dia' };

// Lee la pregunta contra una tabla. Devuelve la consulta y qué tanto de la pregunta quedó cubierto.
function compilar(X, Q, extra = {}) {
  const T = X.T, U = Q.toks.filter(t => !t.relleno && !t.mover), usado = new Map(), piezas = [], no = [], corr = [];
  const gasta = (i, n, peso = 1) => { for (let j = i; j < i + n; j++) usado.set(U[j], peso); };
  const frasesEn = (i, difuso) => {
    const dan = [], prueba = l => { for (const f of l) { if (i + f.rs.length > U.length) continue; let d = 0, ok = true; for (let j = 0; j < f.rs.length && ok; j++) { const a = U[i + j], q = a.r === f.rs[j] || (a.tipo === 'fecha' && j > 0 && raiz(a.t) === f.rs[j]) ? 0 : difuso && !a.vacia && !(a.t in OPS) && a.tipo === 'pal' ? parecido(a.r, f.rs[j]) : -1; if (q < 0) ok = false; else d += q; } if (ok) dan.push({ ...f, d }); } };
    if (X.frases.has(U[i].r)) prueba(X.frases.get(U[i].r));
    if (difuso && !dan.length && U[i].tipo === 'pal' && !U[i].vacia && !(U[i].t in OPS) && U[i].r.length > 3) for (const [k, l] of X.frases) if (parecido(U[i].r, k) > 0) prueba(l);
    return difuso ? dan.filter(f => !(f.tipo === 'valor' && f.d && f.rs.length === 1 && f.rs[0].slice(0, -1) === U[i].r.slice(0, f.rs[0].length - 1))) : dan;
  };
  const antesDe = i => i > 0 ? U[i - 1] : null;
  const campoPrevio = i => { const p = piezas[piezas.length - 1]; return p && p.tipo === 'campo' && p.i + p.n === i ? p.k : ''; };
  // Primera pasada: nombres y valores escritos bien; segunda: con errores de escritura.
  const elegir = (i, dan) => {
    const n = Math.max(...dan.map(f => f.rs.length)); let l = dan.filter(f => f.rs.length === n); const d = Math.min(...l.map(f => f.d)); l = l.filter(f => f.d === d);
    const p = antesDe(i), ligado = p && (LIGA.test(p.t) || p.t in OPS), previo = campoPrevio(i), val = l.filter(f => f.tipo === 'valor');
    const campo = l.find(f => f.tipo === 'campo'), si = l.find(f => f.tipo === 'si'), tabla = l.find(f => f.tipo === 'tabla');
    if (ligado && campo) return [{ tipo: 'campo', k: campo.k, n, d }];
    if (tabla && !(ligado && val.length)) return [{ tipo: 'tabla', n, d, tambien: campo && campo.k, si: si && si.k, val: val.length ? val : null }];
    if (previo && val.some(f => f.k === previo)) return [{ tipo: 'valor', alts: [{ k: previo, vs: val.filter(f => f.k === previo).map(f => f.v) }], n, d }];
    if (campo && !val.length) return [{ tipo: 'campo', k: campo.k, n, d, otros: l.filter(f => f.tipo === 'campo').map(f => f.k) }];
    if (val.length || si) { const g = new Map(); val.forEach(f => g.set(f.k, [...(g.get(f.k) || []), f.v])); const alts = [...g].map(([k, vs]) => ({ k, vs: [...new Set(vs)] })); if (si) alts.push({ k: si.k, si: true }); return [{ tipo: 'valor', alts, n, d, campo: campo && campo.k }]; }
    return [];
  };
  const codigo = (t, i) => {
    const claves = t.clase === 'modulo' ? [t.r, 'modulo' + t.r.slice(1), 'mod' + t.r.slice(1)] : t.clase === 'loc' && /^case/.test(t.r) ? [t.r, 'cluster' + t.r, 'cluster' + t.r.slice(4)] : t.clase === 'taladro' ? [t.r, t.r.replace('pw', 'petroworks')] : [t.r];
    const g = new Map(), pon = (k, v, ex) => { const o = g.get(k) || g.set(k, { k, vs: new Set(), ex: 0 }).get(k); o.vs.add(v); o.ex += ex; };
    for (const c of claves) for (const x of X.claves.get(c) || []) pon(x.k, x.v, 1);
    if (t.clase !== 'modulo' || !g.size) { const nums = t.clase === 'taladro' ? t.r.replace(/\D/g, '') : ''; for (const [cl, k, v] of X.cods) { if (claves.some(c => { const p = cl.indexOf(c); return p >= 0 && !/\d/.test(cl[p + c.length] || '') && (!/^\d/.test(c) || !/\d/.test(cl[p - 1] || '')); }) || (nums && cl.includes(nums) && /taladro|rig|equipo/i.test(X.K.get(k).nombre))) pon(k, v, 0); } }
    const previo = campoPrevio(i), orden = X.campos.map(c => c.k);
    return [...g.values()].sort((a, b) => (b.k === previo) - (a.k === previo) || (b.ex > 0) - (a.ex > 0) || (X.K.get(b.k).tipo === 'cat') - (X.K.get(a.k).tipo === 'cat') || orden.indexOf(a.k) - orden.indexOf(b.k)).map(o => ({ k: o.k, vs: [...o.vs] }));
  };
  for (let i = 0; i < U.length;) {
    const t = U[i];
    if (extra.propias && extra.propias.has(t) && !frasesEn(i).some(f => f.tipo === 'tabla' || f.rs.length > 1 || (f.tipo === 'campo' && antesDe(i) && LIGA.test(antesDe(i).t)))) { usado.set(t, 1); i++; continue; }
    if (t.niega || LIGA.test(t.t) || t.t === 'y' || t.t === 'o' || t.t === 'u') { const f = t.niega ? frasesEn(i).filter(x => x.rs.length > 1) : []; if (!f.length) {       // «por llegar», «por vencer»: lo que está de hoy en adelante, no una agrupación
      if (LIGA.test(t.t) && U[i + 1] && /[aei]r$/.test(U[i + 1].t) && !frasesEn(i).some(x => x.rs.length > 1)) { const vb = VERBOF.find(([a]) => a.test(U[i + 1].r)), c = X.campos.find(c => c.tipo === 'fecha' && vb && vb[1].test(plano(c.nombre))) || (vb && (X.campos.find(c => c.tipo === 'fecha' && c.k === T.fecha) || X.campos.find(c => c.tipo === 'fecha' && VENCE.test(c.nombre)))); if (c) { piezas.push({ tipo: 'fecha', ref: { desde: Q.hoy, hasta: '', texto: 'de hoy en adelante' }, k: c.k, i: i + 1, n: 1 }); usado.set(t, 0); usado.set(U[i + 1], 1); i += 2; continue; } }
      usado.set(t, 0); i++; continue; } const p = elegir(i, f)[0]; if (p) { piezas.push({ ...p, i }); gasta(i, p.n); i += p.n; continue; } }
    if (t.tipo === 'fecha' || t.tipo === 'comp') { piezas.push({ tipo: t.tipo, ref: t.ref, i, n: 1, neg: t.neg }); i++; continue; }
    if (t.tipo === 'cod') {
      const fr = frasesEn(i).filter(f => f.rs.length > 1);
      const alts = fr.length ? null : codigo(t, i);
      if (fr.length) { const p = elegir(i, fr)[0]; piezas.push({ ...p, i }); gasta(i, p.n); i += p.n; continue; }
      if (alts.length) { piezas.push({ tipo: 'valor', alts, i, n: 1, d: 0, cod: true, neg: t.neg }); gasta(i, 1, 1.3); } else { const en = X.filas.some(f => claveDe(X.texto(f)).includes(t.r)); if (en) { piezas.push({ tipo: 'libre', ps: [t.r], cod: true, txt: t.cod, i, n: 1 }); gasta(i, 1); } else no.push(t); }
      i++; continue;
    }
    if (t.tipo === 'num') { const a = antesDe(i), b = U[i + 1]; const lim = t.n > 0 && t.n <= 100 && Number.isInteger(t.n) && ((b && (/^(mas|menos)$/.test(b.t) || b.t in OPS)) || /^(los|las|top|estos|estas)$/.test(t.antes) || (b && b.tipo === 'pal' && !/^(dia|mes|semana|ano|hora|metro|kva|hp|pulgada)$/.test(b.r) && t.antes !== 'los' && i < 2 && U.some(x => /^(mas|menos)$/.test(x.t) || /^(max|min|reciente|antiguo)$/.test(OPS[x.t]))) || (a && (a.t === 'top' || /^(primer|ultim|mayor|menor|peor|mejor)/.test(a.t))));
      if (lim) { piezas.push({ tipo: 'limite', n: 1, v: t.n, i }); usado.set(t, .5); i++; continue; } }
    let dan = frasesEn(i), max = dan.length ? Math.max(...dan.map(f => f.rs.length)) : 0;
    const masAntes = antesDe(i) && /^(mas|menos)$/.test(antesDe(i).t) && ADJ.find(x => x[0].test(t.r));
    if (masAntes && t.t in OPS && max < 2) { piezas.push({ tipo: 'adj', j: masAntes, i, n: 1, inv: antesDe(i).t === 'menos' }); usado.set(t, .8); i++; continue; }
    if (t.t in OPS && max < 2 && !(OPS[t.t] === 'reciente' && dan.some(f => f.tipo !== 'tabla'))) { piezas.push({ tipo: 'op', op: OPS[t.t], i, n: 1, neg: t.neg }); usado.set(t, .5); i++; continue; }
    if (t.t === 'top') { usado.set(t, .5); i++; continue; }
    if (dan.length && !(t.vacia && max < 2 && !dan.some(f => f.tipo === 'valor' || f.tipo === 'tabla' || f.tipo === 'campo'))) { const p = elegir(i, dan)[0]; if (p) { piezas.push({ ...p, i, neg: t.neg }); gasta(i, p.n); i += p.n; continue; } }
    if (t.vacia) { i++; continue; }
    if (UNI_FECHA[t.r] && antesDe(i) && LIGA.test(antesDe(i).t)) { piezas.push({ tipo: 'unidad', u: UNI_FECHA[t.r], i, n: 1 }); usado.set(t, 1); i++; continue; }
    if (antesDe(i) && /^(mas|menos)$/.test(antesDe(i).t)) { const j = ADJ.find(x => x[0].test(t.r)); if (j) { piezas.push({ tipo: 'adj', j, i, n: 1, inv: antesDe(i).t === 'menos' }); usado.set(t, .8); i++; continue; } }
    // Palabra de un valor («schneider» dentro de «SCHNEIDER ELECTRIC …»), y las que le siguen en el mismo campo.
    const mapaDe = (tk, dif) => { let m = X.palabras.get(tk.r); if (m || tk.tipo !== 'pal') return [m, '']; if (tk.r.length >= 4) { const g = new Map(); for (const [r, mm] of X.palabras) if (r.startsWith(tk.r) && r.length - tk.r.length <= 6) for (const [k, s] of mm) g.set(k, new Set([...(g.get(k) || []), ...s])); if (g.size) return [g, '']; } if (dif && tk.r.length > 3) { let mejor = 9, g = null, como = ''; for (const [r, mm] of X.palabras) { const d = parecido(tk.r, r); if (d > 0 && d < mejor) { mejor = d; g = mm; como = r; } } if (g) return [g, como]; } return [null, '']; };
    let [m, como] = t.tipo === 'num' && String(t.n).length < 3 ? [null, ''] : mapaDe(t, false);
    if (!m) { const f = frasesEn(i, true); if (f.length) { const p = elegir(i, f)[0]; if (p) { piezas.push({ ...p, i, neg: t.neg }); corr.push([U.slice(i, i + p.n).map(x => x.t).join(' '), p.tipo === 'valor' ? p.alts[0].si ? X.K.get(p.alts[0].k).nombre : p.alts[0].vs[0] : p.tipo === 'campo' ? X.K.get(p.k).nombre : T.varios]); gasta(i, p.n, .9); i += p.n; continue; } } [m, como] = t.tipo === 'num' ? [null, ''] : mapaDe(t, true); }
    if (m) {
      let g = new Map([...m].map(([k, s]) => [k, new Set(s)])), n = 1;
      while (i + n < U.length && U[i + n].tipo !== 'fecha' && U[i + n].tipo !== 'comp' && !U[i + n].niega && !(U[i + n].t in OPS)) {
        const m2 = X.palabras.get(U[i + n].r) || (U[i + n].vacia ? null : mapaDe(U[i + n], true)[0]); if (!m2) break;
        const sig = new Map(); for (const [k, s] of g) { const s2 = m2.get(k); if (s2) { const x = new Set([...s].filter(v => s2.has(v))); if (x.size) sig.set(k, x); } }
        if (!sig.size) break; g = sig; n++;
      }
      const previo = campoPrevio(i), orden = X.campos.map(c => c.k), alts = [...g].map(([k, s]) => ({ k, vs: [...s] })).sort((a, b) => (b.k === previo) - (a.k === previo) || (X.K.get(b.k).tipo === 'cat') - (X.K.get(a.k).tipo === 'cat') || orden.indexOf(a.k) - orden.indexOf(b.k));
      if (como) corr.push([t.t, alts[0].vs[0].split(/\s+/).find(w => raiz(plano(w).replace(/[^a-z0-9]/g, '')) === como) || como]);
      const largo = Math.min(...alts[0].vs.slice(0, 20).map(v => raices(v).length)); piezas.push({ tipo: 'valor', alts, i, n, d: como ? 1 : 0, parcial: true, neg: t.neg }); gasta(i, n, (como ? .8 : .95) - (largo > 4 * n ? .3 : 0)); i += n; continue;
    }
    if (t.r === 'fech') { const k = T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { piezas.push({ tipo: 'campo', k, i, n: 1, d: 0 }); gasta(i, 1); i++; continue; } }
    if (X.unicas.get(t.r)) { piezas.push({ tipo: X.K.get(X.unicas.get(t.r)).tipo === 'si' ? 'si' : 'campo', k: X.unicas.get(t.r), i, n: 1, d: 0, neg: t.neg }); gasta(i, 1, .9); i++; continue; }
    const eq = (EQUIV[t.r] || []).map(r => (X.frases.get(r) || []).filter(f => f.rs.length === 1 && (!/^gast/.test(t.r) || (f.tipo === 'campo' && X.K.get(f.k).tipo === 'num')))).find(l => l.length);
    if (eq) { const p = elegir(i, eq.map(f => ({ ...f, d: 0 })))[0]; if (p) { piezas.push({ ...p, i, neg: t.neg }); gasta(i, 1, .85); if (p.tipo === 'valor') corr.push([t.t, p.alts[0].si ? X.K.get(p.alts[0].k).nombre : p.alts[0].vs[0]]); i++; continue; } }
    if (/^vencid|^atrasad|^retrasad|^demorad/.test(t.r) && !Q.fechas.length) { const c = X.campos.find(x => x.tipo === 'fecha' && VENCE.test(x.nombre + ' ' + (x.sinonimos || []).join(' '))); if (c) { piezas.push({ tipo: 'fecha', ref: { desde: '', hasta: sumaDias(Q.hoy, -1), texto: 'antes de hoy' }, k: c.k, i, n: 1 }); usado.set(t, .7); i++; continue; } }
    no.push(t); i++;
  }
  // Lo que no es campo ni valor se busca en el texto completo de las filas (descripciones, notas).
  const libres = no.filter(t => t.tipo === 'pal' && t.r.length > 3 && !(extra.area && extra.area.has(t)));
  if (libres.length && X.filas.length) for (const t of libres) if (X.filas.some(f => X.texto(f).includes(t.r))) { piezas.push({ tipo: 'libre', ps: [t.r], txt: t.t, i: U.indexOf(t), n: 1, neg: t.neg }); usado.set(t, .55); no.splice(no.indexOf(t), 1); }
  piezas.sort((a, b) => a.i - b.i);
  return armar(X, Q, U, piezas, no, corr, usado, extra);
}

const esCat = c => c && (c.tipo === 'cat' || c.tipo === 'texto');
const dosPalabras = t => /^cuant/.test(t.t);
function armar(X, Q, U, piezas, no, corr, usado, extra) {
  const T = X.T, C = { X, filtros: [], pide: [], no, corr, op: '', campo: '', grupo: [], orden: null, limite: 0, notas: [] };
  const campos = piezas.filter(p => p.tipo === 'campo'), K = k => X.K.get(k), sig = p => piezas[piezas.indexOf(p) + 1], ant = p => piezas[piezas.indexOf(p) - 1];
  const previa = p => U[p.i - 1], cuant = U.find(dosPalabras), cuanto = cuant && /^cuant[oa]$/.test(cuant.t);
  C.nombrada = piezas.some(p => p.tipo === 'tabla' && !(extra.propias && U.slice(p.i, p.i + p.n).every(t => extra.propias.has(t))));
  const ops = piezas.filter(p => p.tipo === 'op').map(p => p.op);
  const gastados = new Set();
  // --- Agrupación: «por proveedor», «qué proveedor tiene más…», «cuántos proveedores…»
  if (!ops.includes('orden') || ops.includes('agrupar')) for (const p of campos) { const a = previa(p), aa = a && a.t === 'y' && ant(p) && gastados.has(ant(p)); if ((a && (LIGA.test(a.t) || (a.t in OPS && /^(agrupar)$/.test(OPS[a.t])))) || aa) { if (K(p.k).tipo === 'fecha') { C.grupo.push(p.k); C.unidad = C.unidad || 'mes'; } else C.grupo.push(p.k); gastados.add(p); } }
  for (const p of piezas) if (p.tipo === 'tabla' && p.tambien && previa(p) && LIGA.test(previa(p).t)) { C.grupo.push(p.tambien); gastados.add(p); }
  const un = piezas.find(p => p.tipo === 'unidad');
  if (un) { const f = campos.find(p => K(p.k).tipo === 'fecha' && !gastados.has(p)), k = f ? f.k : T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { C.grupo.push(k); C.unidad = un.u; if (f) gastados.add(f); } else no.push(U[un.i]); }
  const lim = piezas.find(p => p.tipo === 'limite'); if (lim) C.limite = lim.v;
  const mas = U.findIndex(t => /^(mas|menos)$/.test(t.t) || (t.t in OPS && /^(max|min)$/.test(OPS[t.t])));
  if (!C.grupo.length && mas >= 0) {   // «qué proveedor tiene más garantías abiertas», «los 5 proveedores con más …»
    const tras = piezas.find(p => p.i > mas), q = campos.find(p => p.i < mas && esCat(K(p.k)) && !gastados.has(p)), tb = piezas.find(p => p.tipo === 'tabla' && p.i < mas && p.tambien);
    const menos = U[mas].t === 'menos' || OPS[U[mas].t] === 'min', qk = q ? q.k : tb && tb.tambien;
    if (qk && tras && (tras.tipo === 'tabla' || (tras.tipo === 'campo' && ['num'].includes(K(tras.k).tipo)) || tras.tipo === 'valor')) { C.grupo = [qk]; if (q) gastados.add(q); C.extremo = menos ? 1 : -1; if (tras.tipo === 'campo') { C.campo = tras.k; C.op = K(tras.k).suma ? 'sumar' : 'promedio'; gastados.add(tras); } }
  }
  if (ops.includes('agrupar') && !C.grupo.length) { const p = campos.find(p => esCat(K(p.k)) && !gastados.has(p)); if (p) { C.grupo.push(p.k); gastados.add(p); } else if (T.grupo) C.grupo.push(T.grupo); }
  // «cuántos proveedores…»: valores distintos de un campo
  if (cuant && !C.grupo.length) { const i = U.indexOf(cuant), p = piezas.find(x => x.i === i + 1 || (x.i === i + 2 && U[i + 1].t in OPS)); if (p && p.tipo === 'campo' && esCat(K(p.k))) { C.distintos = p.k; gastados.add(p); } }
  if (ops.includes('distintos') && !C.distintos) { const p = campos.find(x => esCat(K(x.k)) && !gastados.has(x)); if (p) { C.distintos = p.k; gastados.add(p); } }

  // --- Filtros por valor, sí/no y vacío
  const elegibles = [];
  for (const p of piezas) {
    if (p.tipo === 'valor') elegibles.push(p);
    else if (p.tipo === 'si') { C.filtros.push({ k: p.k, op: 'si', v: !p.neg, i: p.i }); }
    else if (p.tipo === 'tabla' && p.si) { /* el nombre de la tabla manda */ }
    else if (p.tipo === 'libre') C.filtros.push({ op: 'libre', ps: p.ps, txt: p.txt, cod: p.cod, neg: p.neg, i: p.i });
    else if (p.tipo === 'campo' && !gastados.has(p)) {
      const s = sig(p), a = previa(p), pegado = s && s.i === p.i + p.n;
      if (p.neg || (a && /^falta/.test(a.t))) { C.filtros.push({ k: p.k, op: 'vacio', i: p.i }); gastados.add(p); }
      else if (U[p.i].antes === 'con' && esCat(K(p.k)) && !(pegado && ['valor', 'libre', 'fecha', 'comp'].includes(s.tipo)) && mas < 0 && !ops.length) { C.filtros.push({ k: p.k, op: 'novacio', i: p.i }); gastados.add(p); }
      else if (pegado && s.tipo === 'valor' && s.alts.some(x => x.k === p.k)) gastados.add(p);
      else if (K(p.k).tipo === 'si') { C.filtros.push({ k: p.k, op: 'si', v: !p.neg, i: p.i }); gastados.add(p); }
    }
  }
  // Una palabra puede ser valor de varios campos: se toma la combinación más natural que deje resultados.
  const combos = elegibles.reduce((l, p) => l.length > 60 ? l.map(c => [...c, [p, p.alts[0]]]) : l.flatMap(c => p.alts.slice(0, 4).map(a => [...c, [p, a]])), [[]]);
  const junta = combo => { const fs = []; for (const [p, a] of combo) { if (a.si) { fs.push({ k: a.k, op: 'si', v: !p.neg, i: p.i }); continue; } const y = fs.find(f => f.k === a.k && f.op === (p.neg ? 'noen' : 'en')); if (y) { if (p.parcial && a.vs.some(v => y.vs.has(v)) && y.parcial) y.vs = new Set(a.vs.filter(v => y.vs.has(v))); else a.vs.forEach(v => y.vs.add(v)); y.partes.push(a.vs); } else fs.push({ k: a.k, op: p.neg ? 'noen' : 'en', vs: new Set(a.vs), partes: [a.vs], i: p.i, parcial: p.parcial, cod: p.cod }); } return fs; };
  const base = X.filas.filter(f => C.filtros.every(x => pasa(X, x, f)));
  let elegido = junta(combos[0]);
  if (combos.length > 1 && !base.some(f => elegido.every(x => pasa(X, x, f)))) { const otro = combos.slice(1).map(junta).find(fs => base.some(f => fs.every(x => pasa(X, x, f)))); if (otro) elegido = otro; }
  C.filtros.push(...elegido);
  C.alternos = elegibles.filter(p => p.alts.length > 1).map(p => p.alts.map(a => a.k));

  // --- Fechas y números
  const libresDe = tipo => campos.filter(p => K(p.k).tipo === tipo && !gastados.has(p));
  for (const p of piezas.filter(x => x.tipo === 'fecha')) {
    const cs = libresDe('fecha').sort((a, b) => Math.abs(a.i - p.i) - Math.abs(b.i - p.i)), ks = X.campos.filter(c => c.tipo === 'fecha').map(c => c.k);
    const vb = VERBOF.find(([a, b]) => U.some(t => a.test(t.r)) && X.campos.some(c => c.tipo === 'fecha' && b.test(plano(c.nombre)))), kv = vb && X.campos.find(c => c.tipo === 'fecha' && vb[1].test(plano(c.nombre))).k;
    let k = p.k || (cs[0] && cs[0].k) || kv || (T.fecha && X.K.has(T.fecha) ? T.fecha : '');
    if (!k) { const dan = ks.find(x => X.filas.some(f => pasa(X, { k: x, op: 'rango', ...p.ref }, f))); k = dan || ks[0]; }
    if (!k) { no.push(U[p.i]); continue; }
    if (cs[0]) gastados.add(cs[0]);
    C.filtros.push({ k, op: 'rango', desde: p.ref.desde, hasta: p.ref.hasta, texto: p.ref.texto, i: p.i }); usado.set(U[p.i], 1);
  }
  for (const p of piezas.filter(x => x.tipo === 'comp')) {
    const c = p.ref, dias = { dias: 1, semanas: 7, meses: 30, anos: 365 }[c.unidad], ns = X.campos.filter(x => x.tipo === 'num'), nombre = libresDe('num').sort((a, b) => Math.abs(a.i - p.i) - Math.abs(b.i - p.i))[0];
    const esDia = x => /d[ií]a/i.test(x.unidad || '') || /\bd[ií]as\b|antig/i.test(x.nombre), esPlata = x => /\$|peso|cop/i.test(x.unidad || '') || /valor|costo/i.test(x.nombre), esPor = x => /%/.test(x.unidad || '') || /porcentaje|avance/i.test(x.nombre);
    const fecha = libresDe('fecha')[0];
    let campo = nombre ? K(nombre.k) : dias && fecha ? null : ns.find(dias ? esDia : c.unidad === 'pesos' ? esPlata : c.unidad === '%' ? esPor : x => x.unidad && c.unidad && plano(x.unidad).startsWith(c.unidad.slice(0, 4))) || (!c.unidad && ns.length ? ns.find(x => x.suma) || ns[0] : null);
    if (campo) { if (nombre) gastados.add(nombre); const k = dias && esDia(campo) ? dias : 1; C.filtros.push({ k: campo.k, op: 'num', c: c.op, a: c.a * k, b: c.b == null ? null : c.b * k, i: p.i }); usado.set(U[p.i], 1); continue; }
    const kf = fecha ? fecha.k : T.fecha || (X.campos.find(x => x.tipo === 'fecha') || {}).k;
    if (dias && kf) { if (fecha) gastados.add(fecha); const n = c.a * dias, m = /^</.test(c.op); C.filtros.push({ k: kf, op: 'rango', ...(m ? { desde: Q.hoy, hasta: sumaDias(Q.hoy, n) } : { desde: sumaDias(Q.hoy, n), hasta: '' }), texto: m ? `de hoy a ${num(n)} días` : `a más de ${num(n)} días`, i: p.i }); usado.set(U[p.i], 1); continue; }
    no.push(U[p.i]);
  }

  // --- Operación
  const ncampo = libresDe('num')[0], quedan = campos.filter(p => !gastados.has(p));
  const opn = ops.find(o => ['promedio', 'sumar', 'max', 'min', 'porcentaje', 'comparar'].includes(o));
  if (!C.op) {
    if (opn === 'promedio' || opn === 'sumar') { const f = ncampo ? K(ncampo.k) : X.campos.find(c => c.tipo === 'num' && (opn === 'sumar' ? c.suma : true)); if (f) { C.op = opn; C.campo = f.k; if (ncampo) gastados.add(ncampo); } else if (opn === 'promedio') C.falta = 'un número para promediar'; }
    else if (/\b(peor|peores|mejor|mejores)\b/.test(Q.q) && !ncampo && X.campos.some(c => c.tipo === 'num' && /%/.test(c.unidad || '')) && !C.grupo.length) { const f = X.campos.find(c => c.tipo === 'num' && /%/.test(c.unidad || '')); C.orden = { k: f.k, dir: /\bmejor/.test(Q.q) ? -1 : 1 }; C.op = 'extremo'; }
    else if (opn === 'max' || opn === 'min') { const f = ncampo || libresDe('fecha')[0]; const k = f ? f.k : (X.campos.find(c => c.tipo === 'num') || {}).k; if (k && !C.grupo.length) { C.orden = { k, dir: opn === 'max' ? -1 : 1 }; C.op = 'extremo'; if (f) gastados.add(f); } else if (C.grupo.length) C.extremo = opn === 'max' ? -1 : 1; }
    else if (opn === 'porcentaje') C.op = 'porcentaje';
    else if (opn === 'comparar') C.op = 'comparar';
    // «cuántos días…», «cuántas unidades…»: se pregunta por el número del campo, no por cuántas filas hay.
    else if (ncampo && cuant && !cuanto && !C.grupo.length && (ncampo.i === U.indexOf(cuant) + 1) && !piezas.some(p => p.tipo === 'tabla' && !p.tambien && p.i <= ncampo.i && p.i + p.n > ncampo.i)) {
      const f = K(ncampo.k), rotulo = f.nombre.toLowerCase();
      if (/\bcada\b/.test(Q.q)) { C.orden = { k: f.k, dir: -1 }; C.op = 'listar'; } else { C.op = f.suma ? 'sumar' : 'promedio'; C.campo = f.k; gastados.add(ncampo); C.notas = [...(C.notas || []), f.suma ? `Sumé «${rotulo}»: no es el número de ${T.varios}.` : `Promedié «${rotulo}», porque sumarlo no dice nada: no es el número de ${T.varios}.`]; }
    }
    else if (ncampo && cuanto && !C.grupo.length) { C.op = K(ncampo.k).suma ? 'sumar' : 'valor'; C.campo = ncampo.k; gastados.add(ncampo); }
    else if (ncampo && C.grupo.length) { C.op = K(ncampo.k).suma ? 'sumar' : 'promedio'; C.campo = ncampo.k; gastados.add(ncampo); }
  }
  const adj = piezas.find(p => p.tipo === 'adj');
  if (adj) { const [, re, dir, clase, dirF] = adj.j; const n = ncampo && re.test(K(ncampo.k).nombre) ? K(ncampo.k) : X.campos.find(c => c.tipo === 'num' && re.test(c.nombre + ' ' + (c.unidad || '') + ' ' + (c.sinonimos || []).join(' '))), f = clase && (K(T.fecha) || X.campos.find(c => c.tipo === 'fecha'));
    const k = n ? [n.k, dir] : f ? [f.k, dirF] : null; if (k) { C.orden = { k: k[0], dir: adj.inv ? -k[1] : k[1] }; C.op = C.op || 'extremo'; if (clase === 'futuro') C.filtros.push({ k: k[0], op: 'rango', desde: Q.hoy, hasta: '', texto: 'desde hoy' }); } else { no.push(U[adj.i]); usado.set(U[adj.i], 0); } }
  const tiempo = ops.find(o => o === 'reciente' || o === 'antiguo');
  if (tiempo && !C.orden && !C.grupo.length) { const f = libresDe('fecha')[0], k = f ? f.k : T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { C.orden = { k, dir: tiempo === 'reciente' ? -1 : 1 }; C.op = 'extremo'; if (f) gastados.add(f); } }
  if (mas >= 0 && !C.orden && !C.extremo && !C.op) { const p = piezas.find(x => x.i > mas && x.tipo === 'campo' && ['num', 'fecha'].includes(K(x.k).tipo)); if (p) { C.orden = { k: p.k, dir: U[mas].t === 'menos' ? 1 : -1 }; C.op = 'extremo'; gastados.add(p); } }
  if (ops.includes('orden')) { const p = campos.find(x => !gastados.has(x)) || campos[campos.length - 1]; if (p) { const desc = /\b(descendente|mayor a menor|mas reciente|desc|de mayor)\b/.test(Q.q) || (K(p.k).tipo === 'num' && !/\b(ascendente|menor a mayor|asc|de menor)\b/.test(Q.q)); C.orden = { k: p.k, dir: desc ? -1 : 1 }; C.ordenada = true; if (C.op === 'extremo') C.op = ''; gastados.add(p); } }
  if (C.op === 'comparar' && !C.grupo.length) { const f = C.filtros.find(x => x.op === 'en' && x.partes.length > 1); if (f) C.grupo = [f.k]; else C.op = ''; }
  C.pide = quedan.filter(p => !gastados.has(p)).map(p => p.k).filter((k, i, l) => l.indexOf(k) === i);
  if (C.pide.length > 1 && extra.area) { const propias = quedan.filter(p => { for (let j = p.i; j < p.i + p.n; j++) if (!extra.area.has(U[j])) return true; return false; }).map(p => p.k); if (propias.length) C.pide = [...new Set(propias)]; }
  if (!C.op && !cuant && C.nombrada && C.pide.length && K(C.pide[0]).tipo === 'num' && K(C.pide[0]).suma && /^(?:y )?(?:que|cuales)\b/.test(Q.q)) { const k = C.pide[0]; C.filtros.push({ k, op: 'num', c: '>', a: 0, i: 0 }); C.orden = { k, dir: -1 }; C.op = 'listar'; C.pide = []; }
  if (C.grupo.length && !C.op) C.op = 'agrupar';
  if (!C.op) C.op = C.distintos ? 'distintos' : cuant && !cuanto ? 'contar' : cuant && !C.pide.length ? 'contar' : 'listar';
  C.agrupa = C.grupo.length > 0;
  C.cuenta = !!cuant;
  // --- Cuánto de la pregunta quedó cubierto
  let tot = 0, cub = 0;
  for (const t of U) { if (t.tipo === 'pal' && (t.niega || LIGA.test(t.t) || /^[youae]$/.test(t.t))) continue; const enA = extra.area && extra.area.has(t), p = usado.get(t); if (t.vacia && p === undefined) continue; const peso = t.tipo === 'cod' ? 1.5 : t.t in OPS || t.t === 'top' ? .5 : 1; tot += peso; cub += peso * Math.min(1, enA && !(p > .7) ? .7 : p === undefined ? 0 : p >= .5 && peso === .5 ? 1 : p); }
  C.no = no.filter(t => !(extra.area && extra.area.has(t)));
  const ng = U.findIndex(t => t.niega && t.t !== 'ni'); if (ng >= 0 && !piezas.some(p => p.neg && p.tipo !== 'tabla' && p.tipo !== 'campo') && !C.filtros.some(x => x.op === 'vacio' || x.op === 'noen') && !piezas.some(p => p.i <= ng && p.i + p.n > ng)) { C.sinNo = true; C.no.push({ t: [U[ng], ...U.slice(ng + 1).filter(t => !t.vacia).slice(0, 1)].map(t => t.t).join(' '), tipo: 'niega', r: 'no' }); }
  C.cubre = tot ? cub / tot * (C.sinNo ? .8 : 1) : 0; C.hay = tot > 0; C.debiles = U.filter(t => t.tipo === 'pal' && !t.vacia && (usado.get(t) || 0) < 1);
  const suyo = raices(T.uno)[0], afin = !C.nombrada && C.filtros.some(x => x.k && x.op === 'en' && raices(K(x.k).nombre).includes(suyo));
  C.puntos = tot ? .2 + .65 * C.cubre + (C.nombrada ? .06 : afin ? .04 : 0) + (C.filtros.length ? .02 : 0) : (C.nombrada ? .3 : 0);
  return C;
}

// --- Filtros -----------------------------------------------------------------------------------------------
function pasa(X, x, f) {
  if (x.op === 'libre') { const t = X.texto(f), si = x.cod ? claveDe(t).includes(x.ps[0]) : x.ps.every(p => t.includes(p)); return x.neg ? !si : si; }
  const v = X.val(f, x.k);
  if (x.op === 'en') return [v].flat().some(y => x.vs.has(String(y)));
  if (x.op === 'noen') return ![v].flat().some(y => x.vs.has(String(y)));
  if (x.op === 'si') return !!v === x.v;
  if (x.op === 'vacio') return vacio(v) || (typeof v === 'boolean' && !v);
  if (x.op === 'novacio') return !vacio(v) && v !== false;
  if (x.op === 'rango') { const s = String(v || '').slice(0, 10); return /^\d{4}-\d\d/.test(s) && (!x.desde || s >= x.desde) && (!x.hasta || s <= x.hasta); }
  if (x.op === 'num') { if (vacio(v) || Number.isNaN(+v)) return false; const n = +v; return x.c === '>' ? n > x.a : x.c === '<' ? n < x.a : x.c === '>=' ? n >= x.a : x.c === '<=' ? n <= x.a : x.c === 'entre' ? n >= Math.min(x.a, x.b) && n <= Math.max(x.a, x.b) : n === x.a; }
  return true;
}
const corto = (vs, n = 2) => { const l = [...vs]; return l.length <= n ? rayar(l.map(v => String(v))) : `${l.slice(0, n).join(', ')} y ${num(l.length - n)} más`; };
function fmt(c, v) {
  if (c.tipo === 'fecha') return v ? fechaTexto(String(v)) : '—';
  if (c.tipo === 'si') return v ? 'Sí' : 'No';
  if (vacio(v)) return '—';
  if (c.tipo !== 'num') return sinCorreo([v].flat().join(', '));
  const n = +v, u = c.unidad || '';
  if (/\$|peso|cop/i.test(u)) return `$ ${Math.abs(n) >= 1e6 ? `${num(n / 1e6, 1)} M` : num(n)}`;
  return `${num(n, c.decimales ?? (Number.isInteger(n) ? 0 : 1))}${u ? (u === '%' ? ' %' : ` ${Math.abs(n) === 1 && /d[ií]as/.test(u) ? 'día' : u}`) : ''}`;
}
const entiende = (X, x) => {
  if (x.op === 'libre') return `${x.neg ? 'sin' : 'con'} «${x.txt}» en el texto`;
  const c = X.K.get(x.k), n = min(c.nombre);
  return x.op === 'en' ? `${n}: ${corto(x.vs)}` : x.op === 'noen' ? `${n}: todos menos ${corto(x.vs)}` : x.op === 'si' ? (x.v ? n : `no ${n}`) : x.op === 'vacio' ? `sin ${n}` : x.op === 'novacio' ? `con ${n}`
    : x.op === 'rango' ? `${n}: ${x.texto || rangoTexto(x)}${x.texto && /mes|semana|d[ií]as|trimestre|a[nñ]o/.test(x.texto) ? ` (${rangoTexto(x)})` : ''}` : `${n}: ${x.c === 'entre' ? `entre ${fmt(c, x.a)} y ${fmt(c, x.b)}` : `${{ '>': 'más de', '<': 'menos de', '>=': 'desde', '<=': 'hasta' }[x.c] || ''} ${fmt(c, x.a)}`}`;
};

// =====================================================================================================
// 4. Respuestas
// =====================================================================================================
const REG = [];   // destinos de los botones, por número
const guarda = d => REG.push(d) - 1;
const irA = (d, texto, clase = 'as-b') => `<button class="${clase}" data-as="ir" data-n="${guarda(d)}">${ico('flecha')}${h(texto)}</button>`;
const pregunta = (q, texto = q) => `<button class="as-q" data-as="q" data-q="${h(q)}">${h(texto)}</button>`;
const TOPE = 8;
const quita = s => String(s).replace(/<\/(?:td|th|li|p|div|tr|h3|button|small|dd|dt|em)>/g, ' ').replace(/<(?:br|small)[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const destinoArea = a => ({ sec: a.sec, tab: a.clave === 'general' ? 'inicio' : a.clave });
function completa(d, a) { if (!d) return a ? destinoArea(a) : null; const tb = tableroDe(d.tab || d.sec); return { ...d, sec: tb ? tb.seccion : d.sec, tab: tb ? tb.clave : d.tab }; }

// Envuelve cualquier respuesta (del motor o de un área) con su fuente, el botón al tablero y las preguntas que siguen.
function vestir(r, a, { nota = '' } = {}) {
  if (typeof r === 'string') r = { texto: r };
  const cuerpo = r.html || `<p class="as-d">${h(r.texto || '')}</p>`, f = r.fuente || {}, tab = f.tablero || (a && a.clave !== 'general' ? a.nombre : ''), corte = f.corte ?? (a ? a.corte : '');
  const destino = r.destino ? completa(r.destino) : null, sug = [...new Set((r.sugerencias || []).filter(Boolean))].slice(0, 4);
  const cor = !corte ? '' : /^\d{4}-\d\d-\d\d/.test(corte) ? fechaTexto(String(corte).slice(0, 10)) : String(corte);
  const html = sinCorreo(`<div class="as-r">${cuerpo}${nota}${tab || destino ? `<div class="as-pie">${tab ? `<span>${h(tab)}${cor ? ` · corte ${h(cor)}` : ''}</span>` : '<span></span>'}${destino && !r.hecho ? irA(destino, r.verTexto || 'Ver en el tablero') : ''}</div>` : ''}${sug.length ? `<div class="as-sug">${sug.map(q => typeof q === 'string' ? pregunta(q) : pregunta(q.q, q.t)).join('')}</div>` : ''}</div>`);
  return { ...r, html, texto: sinCorreo([r.texto || quita(cuerpo), quita(nota)].filter(Boolean).join('\n')), fuente: { tablero: tab, corte }, destino, sugerencias: sug.map(q => typeof q === 'string' ? q : q.q) };
}
function tablaHtml(cab, filas, { attr = () => '', tope = TOPE, nums = [] } = {}) {
  const tr = (r, i) => { const x = attr(i); return `<tr class="${x ? 'clic' : ''}${i >= tope ? ' as-mas-f' : ''}"${x}${i >= tope ? ' hidden' : ''}>${r.map((x, j) => `<td${nums[j] ? ' class="n"' : ''}>${x}</td>`).join('')}</tr>`; }, max = Math.min(filas.length, 60);
  return `<div class="as-tw"><table class="as-t"><thead><tr>${cab.map((x, j) => `<th${nums[j] ? ' class="n"' : ''}>${h(x)}</th>`).join('')}</tr></thead><tbody>${filas.slice(0, max).map(tr).join('')}</tbody></table></div>${filas.length > tope ? `<button class="as-mas" data-as="mas">Ver ${filas.length > max ? `${max} de las ${num(filas.length)}` : `las ${num(filas.length)}`}</button>` : ''}`;
}
const seguro = (f, si) => { try { return f(); } catch (e) { return si; } };
const intento = async (f, si) => { try { return await f(); } catch (e) { console.warn(`Asistente: ${e.message}`); return si; } };

function filtrosPara(C) {
  const o = {}, negados = {};
  for (const x of C.filtros) { if (!x.k) { if (x.op === 'libre' && !x.neg) o.q = [o.q, x.txt].filter(Boolean).join(' '); continue; }
    if (x.op === 'en') o[x.k] = x.vs.size === 1 ? [...x.vs][0] : [...x.vs]; else if (x.op === 'si') o[x.k] = x.v; else if (x.op === 'rango') o[x.k] = { desde: x.desde, hasta: x.hasta }; else if (x.op === 'num') o[x.k] = { op: x.c, a: x.a, b: x.b }; else if (x.op === 'noen') negados[x.k] = x.vs.size === 1 ? [...x.vs][0] : [...x.vs]; }
  return [o, { orden: C.orden, limite: C.limite, negados, vacios: C.filtros.filter(x => x.op === 'vacio').map(x => x.k) }];
}
function destinoDe(C) { const { X } = C; let d = null; if (X.T.verEn) d = seguro(() => X.T.verEn(...filtrosPara(C)), null); return completa(d, X.a); }

function filasDe(C) {
  const { X } = C; let fs = X.filas.filter(f => C.filtros.every(x => pasa(X, x, f)));
  const o = C.orden || X.T.orden;
  if (o && X.K.has(o.k)) { const vs = new Map(fs.map(f => [f, X.val(f, o.k)])); fs = [...fs].sort((a, b) => { const x = vs.get(a), y = vs.get(b); if (vacio(x) || vacio(y)) return vacio(x) - vacio(y); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })) * (o.dir || 1); }); }
  return fs;
}
const notaDe = C => {
  const e = C.filtros.map(x => entiende(C.X, x)), c = C.corr.filter(([a, b]) => plano(a) !== plano(b)).map(([a, b]) => `«${a}» como «${sinCorreo(b)}»`), n = [...new Set(C.no.map(t => t.t))];
  if (C.ordenada) e.push(`orden: ${min(C.X.K.get(C.orden.k).nombre)}, ${C.orden.dir > 0 ? 'ascendente' : 'descendente'}`);
  return `${e.length ? `<p class="as-ent">${ico('filtro')}<span>${h(e.join(' · '))}</span></p>` : ''}${c.length ? `<p class="as-ent">${ico('info')}<span>Leí ${h(rayar(c))}.</span></p>` : ''}${n.length ? `<p class="as-no">${ico('alerta')}<span>No entendí ${h(rayar(n.map(x => `«${x}»`)))}: la respuesta no lo tiene en cuenta.</span></p>` : ''}${C.notas.map(x => `<p class="as-ent">${ico('info')}<span>${h(x)}</span></p>`).join('')}`;
};
// Condiciones que el tablero no puede mostrar: si quitarlas no cambia el destino, allá se verán más filas.
const sinMostrar = C => { const T = C.X.T; if (!T.verEn || !C.filtros.length) return []; const ver = fs => JSON.stringify(seguro(() => T.verEn(...filtrosPara({ ...C, filtros: fs })), null)), t = ver(C.filtros); return C.filtros.filter(x => ver(C.filtros.filter(y => y !== x)) === t || (x.op === 'en' && x.vs.size > 1 && [...x.vs].some(v => ver(C.filtros.map(y => y === x ? { ...x, vs: new Set([v]) } : y)) === t))); };
const notaDestino = (C, r) => { if (!r.destino || r.destino.ficha || r.sinDatos) return ''; const f = C.X.T.verEn ? sinMostrar(C) : C.filtros; return f.length ? `<p class="as-ent">${ico('info')}<span>El tablero no filtra por ${h(rayar(f.map(x => x.k ? min(C.X.K.get(x.k).nombre) : `«${x.txt}»`)))}: allá verá una cantidad distinta. La lista exacta es la de aquí.</span></p>` : ''; };
// Género de lo que se cuenta, para «abiertas» o «abiertos».
const fem = T => /(as|ones|dades|o?des)$/.test(plano(T.varios).split(' ')[0]) && !/dias|sistemas|problemas/.test(plano(T.varios));

function contestar(C, Q) {
  const { X } = C, T = X.T, K = k => X.K.get(k), fs = filasDe(C), n = fs.length, r = { filas: n, C }, G = fem(T);
  const cols = (T.columnas || X.campos.slice(0, 4).map(c => c.k)).filter(k => X.K.has(k)), sinFiltro = !C.filtros.length;
  const partes = C.filtros.map(x => entiende(X, x)), que = sinFiltro ? T.varios : `${T.varios} ${/^(?:con|sin|no) /.test(partes[0]) ? '' : 'con '}${rayar(partes.map(x => x.replace(/^con «/, '«')))}`.replace(`${T.varios} «`, `${T.varios} con «`);
  r.destino = destinoDe(C);
  const tit = f => plano(T.titulo ? T.titulo(f) : X.val(f, cols[0]));
  const listaDe = (rows, extras = []) => {
    const ks = [...new Set([...extras, ...(C.orden ? [C.orden.k] : []), ...cols])].filter(k => { if (rows.slice(0, 6).every(f => { const v = plano(X.val(f, k)); return v && tit(f).includes(v); })) return false; const x = C.filtros.find(f => f.k === k); return !(x && x.op === 'en' && x.vs.size === 1 && rows.length > 1); }).slice(0, 3), cs = ks.map(K);
    return tablaHtml([may(T.uno), ...cs.map(c => c.nombre)], rows.map(f => [`<b>${h(sinCorreo(T.titulo ? T.titulo(f) : X.val(f, cols[0])))}</b>`, ...cs.map(c => { const t = fmt(c, X.val(f, c.k)); return h(t.length > 60 ? t.slice(0, 58).trimEnd() + '…' : t); })]), { nums: [0, ...cs.map(c => c.tipo === 'num')], attr: i => { const d = T.ficha && seguro(() => T.ficha(rows[i]), null); return d ? ` data-as="ir" data-n="${guarda(completa(d, X.a))}" tabindex="0"` : ''; } });
  };
  const detalle = f => {
    const cs = [...new Set([...C.pide, ...cols, ...X.campos.map(c => c.k)])].map(K).filter(c => !vacio(X.val(f, c.k)) && !(c.tipo === 'si' && !X.val(f, c.k)) && String(X.val(f, c.k)).length < 260).slice(0, 10);
    return `<dl class="as-dl">${cs.map(c => { const t = fmt(c, X.val(f, c.k)); return `<div${t.length > 42 ? ' class="largo"' : ''}><dt>${h(c.nombre)}</dt><dd>${h(t)}</dd></div>`; }).join('')}</dl>`;
  };
  const cierra = (lead, cuerpo = '', x = {}) => Object.assign(r, { html: `<p class="as-d">${lead}</p>${cuerpo}` }, x);
  const uno = f => { const d = T.ficha && seguro(() => T.ficha(f), null); if (d) { r.destino = completa(d, X.a); r.verTexto = 'Abrir la ficha'; } r.fila = f; return detalle(f); };
  if (!n && C.op !== 'porcentaje') {
    // Sin resultados: se dice cuál filtro los deja en cero.
    const sobra = C.filtros.length > 1 ? C.filtros.map(x => [x, X.filas.filter(f => C.filtros.every(y => y === x || pasa(X, y, f))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0] : null;
    return cierra(`No hay ${h(sinFiltro ? T.varios : que)}.`, sobra ? `<p>${sobra[0].op === 'libre' ? `Sin buscar «${h(sobra[0].txt)}»` : `Sin el filtro «${h(entiende(X, sobra[0]))}»`} quedan ${h(cuantas(sobra[1], T))}.</p>` : `<p>En total hay ${h(cuantas(X.filas.length, T))}.</p>`, { valor: 0, sinDatos: true });
  }
  const val = (rows, k) => rows.map(f => X.val(f, k)).filter(v => !vacio(v) && !Number.isNaN(+v)).map(Number);
  const agrega = (rows, op, k) => { if (!k) return rows.length; const v = val(rows, k); if (!v.length) return null; const s = v.reduce((a, b) => a + b, 0); return op === 'promedio' ? s / v.length : s; };

  if (C.agrupa) {
    const k = C.grupo[0], c = K(k), k2 = C.grupo[1] && K(C.grupo[1]), g = new Map(), corta = v => C.unidad === 'mes' ? String(v).slice(0, 7) : C.unidad === 'anio' ? String(v).slice(0, 4) : C.unidad === 'semana' ? L.lunesDe(String(v).slice(0, 10)) : String(v).slice(0, 10);
    const pon = (v, f) => { const l = g.get(v); if (l) l.push(f); else g.set(v, [f]); };
    for (const f of fs) for (const v of [X.val(f, k)].flat()) { if (c.tipo === 'fecha') { if (/^\d{4}-\d\d/.test(v || '')) pon(corta(v), f); else pon('Sin fecha', f); } else pon(vacio(v) ? 'Sin dato' : c.tipo === 'si' ? (v ? 'Sí' : 'No') : String(v), f); if (k2) break; }
    const nom = v => c.tipo === 'fecha' && v !== 'Sin fecha' ? C.unidad === 'mes' ? may(L.mesTexto(v)) : C.unidad === 'anio' ? v : C.unidad === 'semana' ? `Semana del ${fechaTexto(v)}` : fechaTexto(v) : v;
    let rows = [...g].map(([v, l]) => ({ v, l, n: C.campo ? agrega(l, C.op, C.campo) : l.length }));
    const f = C.filtros.find(x => x.k === k && x.op === 'en'); if (f) rows = rows.filter(x => f.vs.has(x.v));
    rows.sort(c.tipo === 'fecha' ? (a, b) => (a.v === 'Sin fecha') - (b.v === 'Sin fecha') || a.v.localeCompare(b.v) : (a, b) => ((b.n ?? -1e18) - (a.n ?? -1e18)) * (C.extremo === 1 ? -1 : 1) || a.v.localeCompare(b.v, 'es', { numeric: true }));
    const cm = C.campo && K(C.campo), di = v => cm ? fmt(cm, cm.unidad === '%' || C.op === 'promedio' ? Math.round(v * 10) / 10 : v) : num(v), max = Math.max(...rows.map(x => x.n || 0), 1), tot = rows.reduce((a, x) => a + (x.n || 0), 0), mide = cm ? `${C.op === 'promedio' ? 'promedio de ' : ''}${min(cm.nombre)}` : T.varios;
    r.grupo = { k, rows }; r.filas = rows.length;
    const cuerpo = tablaHtml([c.tipo === 'fecha' ? { mes: 'Mes', anio: 'Año', semana: 'Semana', dia: 'Día' }[C.unidad] || c.nombre : c.nombre, may(mide), ''], rows.map(x => [h(nom(x.v)), x.n == null ? '—' : h(di(x.n)), `<i class="as-barra" style="width:${Math.max(3, Math.round(100 * (x.n || 0) / max))}%"></i>`]), { nums: [0, 1, 0], attr: i => ` data-as="q" data-q="${h(c.tipo === 'fecha' ? `${T.varios} por ${min(c.nombre)}` : `${T.varios} ${rows[i].v === 'Sin dato' ? `sin ${min(c.nombre)}` : `con ${min(c.nombre)} ${rows[i].v}`}${C.filtros.filter(x => x.k !== k && x.op === 'en').map(x => ' ' + [...x.vs][0]).join('')}`)}" tabindex="0"`, tope: c.tipo === 'fecha' ? 13 : TOPE });
    if (C.extremo || (C.op === 'comparar' && rows.length)) {
      const top = rows[0], iguales = rows.filter(x => x.n === top.n), lista = C.limite > 1 ? rows.slice(0, C.limite) : iguales;
      r.valor = top.n; r.nombre = top.v;
      if (C.op === 'comparar') { const [a, b] = rows; return cierra(b ? (a.n === b.n ? `<b>${h(nom(a.v))}</b> y <b>${h(nom(b.v))}</b> tienen lo mismo: ${h(di(a.n))} ${cm ? '' : h(T.varios)}.` : `<b>${h(nom(a.v))}</b> tiene más: ${h(di(a.n))} ${cm ? `de ${h(mide)}` : h(T.varios)}, frente a ${h(di(b.n))} de <b>${h(nom(b.v))}</b> (${h(di(a.n - b.n))} de diferencia).`) : `${h(nom(a.v))}: ${h(di(a.n))}.`, cuerpo); }
      return cierra(C.limite > 1 ? `Los ${num(lista.length)} con ${C.extremo > 0 ? 'menos' : 'más'} ${h(mide)}:` : `<b>${h(rayar(lista.slice(0, 4).map(x => nom(x.v))))}</b>${lista.length > 4 ? ` y ${lista.length - 4} más` : ''}, con ${h(di(top.n))} ${cm ? `de ${h(mide)}` : h(top.n === 1 ? T.uno : T.varios)}${!cm && tot ? ` (${num(100 * top.n / tot)} % de ${num(tot)})` : ''}.`, cuerpo);
    }
    r.valor = cm ? agrega(fs, C.op, C.campo) : n;
    return cierra(`<b>${h(cm ? di(r.valor) : cuantas(n, T))}</b>${cm ? ` de ${h(mide)}` : ''} en ${num(rows.length)} ${rows.length === 1 ? 'grupo' : 'grupos'} por ${h(min(c.nombre))}.`, cuerpo);
  }
  if (C.op === 'distintos') {
    const c = K(C.distintos), g = new Map(); let sin = 0; for (const f of fs) for (const v of [X.val(f, c.k)].flat()) if (vacio(v)) sin++; else g.set(String(v), (g.get(String(v)) || 0) + 1);
    const rows = [...g].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es', { numeric: true }));
    r.valor = rows.length; r.filas = rows.length; r.grupo = { k: c.k, rows: rows.map(([v, k]) => ({ v, n: k })) };
    return cierra(`<b>${num(rows.length)}</b> ${/^qu[eé] /i.test(c.nombre) ? `valores de «${h(c.nombre)}»` : h(rows.length === 1 ? min(c.nombre) : plural(min(c.nombre)))} distintos en ${h(cuantas(n, T))}${sin ? ` (${num(sin)} sin ese dato)` : ''}.`, tablaHtml([c.nombre, may(T.varios)], rows.map(([v, k]) => [h(sinCorreo(v)), num(k)]), { nums: [0, 1] }));
  }
  if (C.op === 'porcentaje') {
    // El numerador es la condición que va tras el verbo («qué porcentaje de las de M4 están cerradas»); si no hay verbo, la última.
    const vs = C.filtros.filter(x => x.i != null), iv = Q.toks.filter(t => !t.relleno && !t.mover).findIndex(t => /^(estan|esta|tienen|tiene|fueron|van|siguen|quedan|llevan|son)$/.test(t.t));
    let numr = vs.filter(x => iv >= 0 && x.i > iv); if (!numr.length || numr.length === vs.length && vs.length > 1 && iv < 0) numr = vs.slice(-1);
    if (!numr.length) { const c = K(T.grupo) || X.campos.find(x => x.tipo === 'cat'); if (c) return contestar({ ...C, op: 'agrupar', grupo: [c.k], agrupa: true, notas: ['No dijo de qué condición: estas son las partes del total.'] }, Q); }
    const base = X.filas.filter(f => C.filtros.every(x => numr.includes(x) || pasa(X, x, f))), si = base.filter(f => numr.every(x => pasa(X, x, f))), p = base.length ? 100 * si.length / base.length : 0;
    r.valor = Math.round(p * 10) / 10; r.filas = si.length;
    return cierra(`<b>${num(p, 1)} %</b>: ${num(si.length)} de ${h(cuantas(base.length, T))}${numr.length < C.filtros.length ? ` con ${h(rayar(C.filtros.filter(x => !numr.includes(x)).map(x => entiende(X, x))))}` : ''} ${si.length === 1 ? 'cumple' : 'cumplen'} ${h(rayar(numr.map(x => x.op === 'libre' ? entiende(X, x) : `«${entiende(X, x)}»`)))}.`);
  }
  if ((C.op === 'sumar' || C.op === 'promedio' || C.op === 'valor') && C.campo) {
    const c = K(C.campo), v = val(fs, c.k);
    if (n === 1) { r.valor = v[0]; return cierra(`<b>${h(fmt(c, X.val(fs[0], c.k)))}</b> de ${h(min(c.nombre))}: ${h(sinCorreo(T.titulo ? T.titulo(fs[0]) : ''))}.`, uno(fs[0])); }
    if (!v.length) return cierra(`Ninguna de las ${h(cuantas(n, T))} tiene ${h(min(c.nombre))}.`, '', { sinDatos: true });
    const prom = v.reduce((a, b) => a + b, 0) / v.length, tot = v.reduce((a, b) => a + b, 0), op = C.op === 'sumar' ? 'sumar' : 'promedio';
    r.valor = op === 'sumar' ? tot : prom; const sinD = n - v.length;
    return cierra(op === 'sumar' ? `<b>${h(fmt(c, tot))}</b>${repite(c) ? '' : c.unidad ? ` de ${h(min(c.nombre))}` : /^cantidad/i.test(c.nombre) ? ' unidades' : ` ${h(min(c.nombre))}`} en ${h(cuantas(n, T))}${sinD ? ` (${num(sinD)} sin ese dato)` : ''}.` : `<b>${h(fmt({ ...c, decimales: 1 }, prom))}</b>${repite(c) ? '' : ` de ${h(min(c.nombre))}`} en promedio, sobre ${h(cuantas(v.length, T))}${sinD ? ` con ese dato (${num(sinD)} no lo tienen)` : ''}. Va de ${h(fmt(c, Math.min(...v)))} a ${h(fmt(c, Math.max(...v)))}.`,
      n <= TOPE ? listaDe(fs, [c.k]) : '', { sugerencias: [`Los 5 con más ${min(c.nombre)}`, ...(T.grupo && K(T.grupo) ? [`${may(c.nombre)} por ${min(K(T.grupo).nombre)}`] : [])] });
  }
  if (C.op === 'extremo' && C.orden) {
    const c = K(C.orden.k), con = fs.filter(f => !vacio(X.val(f, c.k))); if (!con.length) return cierra(`Ninguna de las ${h(cuantas(n, T))} tiene ${h(min(c.nombre))}.`, '', { sinDatos: true });
    const v0 = X.val(con[0], c.k), iguales = con.filter(f => X.val(f, c.k) === v0), plur = Q.toks.some(t => /^(los|las|cuales|mayores|menores|peores|ultimos|ultimas|primeros|primeras|recientes|antiguos|antiguas)$/.test(t.t)), lista = C.limite ? con.slice(0, C.limite) : plur ? con.slice(0, Math.max(5, Math.min(iguales.length, 20))) : iguales;
    r.valor = typeof v0 === 'number' ? v0 : String(v0); r.filas = lista.length; r.lista = lista;
    if (lista.length === 1) return cierra(`<b>${h(sinCorreo(T.titulo ? T.titulo(con[0]) : ''))}</b>, con ${h(min(c.nombre))} ${h(fmt(c, v0))}.`, uno(con[0]));
    return cierra(!C.limite && !plur ? `<b>${h(fmt(c, v0))}</b> de ${h(min(c.nombre))}, en ${num(iguales.length)} empatad${G ? 'as' : 'os'}.` : `${G ? 'Las' : 'Los'} <b>${num(lista.length)}</b> con ${c.tipo === 'fecha' ? `${h(min(c.nombre))} más ${C.orden.dir > 0 ? 'próxima o antigua' : 'reciente'}` : `${C.orden.dir > 0 ? 'menor' : 'mayor'} ${h(min(c.nombre))}`}, de ${h(cuantas(con.length, T))}.`, listaDe(lista, [c.k]));
  }
  // Contar y listar
  r.valor = n;
  if (n === 1) { const f = fs[0], ps = C.pide.map(K), t = sinCorreo(T.titulo ? T.titulo(f) : ''); if (ps.length) { const v = X.val(f, ps[0].k); r.valor = ps[0].tipo === 'num' ? +v : C.op === 'contar' ? 1 : ps[0].tipo === 'fecha' ? v : fmt(ps[0], v); return cierra(`${ps.map(c => `${h(c.nombre)}: <b>${h(fmt(c, X.val(f, c.k)))}</b>`).join(' · ')}.`, `<p>${h(t)}</p>${uno(f)}`); } return cierra(C.op === 'contar' ? `<b>1</b> ${h(T.uno)}: ${h(t)}.` : `<b>${h(t)}</b>`, uno(f)); }
  if (C.pide.length && !C.cuenta) {   // «de qué proveedores son», «fechas de entrega de …»
    const c = K(C.pide[0]); if (esCat(c) && n > TOPE && (X.vals.get(c.k) || new Map()).size < n) return contestar({ ...C, op: 'distintos', distintos: c.k, pide: [] }, Q);
    if (c.tipo === 'num' && c.suma && !C.ordenada) return contestar({ ...C, op: 'sumar', campo: c.k, pide: [] }, Q);
  }
  const ver = C.op === 'listar' || n <= TOPE;
  return cierra(`<b>${num(n)}</b> ${h(n === 1 ? T.uno : T.varios)}${sinFiltro ? ' en total' : ''}.`, ver ? listaDe(fs, C.pide) : '', { sugerencias: ver ? (T.grupo && K(T.grupo) && !C.filtros.some(f => f.k === T.grupo) ? [`Por ${min(K(T.grupo).nombre)}`] : []) : ['¿Cuáles son?', ...(T.grupo && K(T.grupo) ? [`Por ${min(K(T.grupo).nombre)}`] : [])] });
}
const repite = c => !!c.unidad && raices(c.nombre).join() === raices(c.unidad).join();   // «255 días de días»
const plural = s => { const [a, ...b] = String(s).split(' '); return [/[aeiou]$/i.test(a) ? a + 's' : /z$/i.test(a) ? a.slice(0, -1) + 'ces' : /ón$/.test(a) ? a.replace(/ón$/, 'ones') : /s$/i.test(a) || a === a.toUpperCase() ? a : a + 'es', ...b].join(' '); };

// =====================================================================================================
// 5. Conversación
// =====================================================================================================
let conv = null, ULTIMO = null;   // conv: { clave, q, C, filas, fila, r, cifra }
export function olvidar() { conv = null; ULTIMO = null; }
const ESE = /\b(?:es[eao]s?|est[eao]s?|dich[oa]s?|mism[oa]s?|aquell?[oa]s?|su)\s+([a-z]+)/;
const SIGUE = /^(?:y|e|pero|tambien|ahora|entonces|solo|solamente|unicamente|de esas|de esos|de ellas|de ellos|de las|de los|cuales son|cuales|cuantas son|cuantos son|cuantas|cuantos|quienes son|quienes|listelas|listelos|muestrelas|muestrelos|muestremelas|muestremelos|ordene\w*|ordena\w*|agrupe\w*|por|desglose\w*|esas|esos|las|los|la|el|en|con|sin|de|del)\b/;
const mismas = (X, Y) => X && Y && X.a.clave === Y.a.clave && X.T.id === Y.T.id;

// Sobre la consulta anterior: cambia el filtro del mismo campo, agrega otros, cambia el orden, la agrupación o la operación.
function fusionar(C0, C1, Q) {
  const X = C0.X, C = { ...C0, no: C1.no, corr: C1.corr, notas: [], pide: C1.pide, cuenta: C1.cuenta, ordenada: false };
  const nuevos = C1.filtros, tapa = new Set(nuevos.filter(x => x.k).map(x => x.k));
  C.filtros = [...C0.filtros.filter(x => !(x.k && tapa.has(x.k))), ...nuevos];
  const cambia = C1.agrupa || C1.distintos || ['sumar', 'promedio', 'valor', 'extremo', 'porcentaje', 'comparar'].includes(C1.op);
  if (cambia) Object.assign(C, { op: C1.op, campo: C1.campo, grupo: C1.grupo, agrupa: C1.agrupa, unidad: C1.unidad, extremo: C1.extremo, distintos: C1.distintos, orden: C1.orden || C0.orden, limite: C1.limite });
  else if (C1.ordenada) Object.assign(C, { orden: C1.orden, ordenada: true, op: 'listar', agrupa: false, grupo: [], limite: C1.limite || C0.limite });
  else if (/\b(cuales|quienes|liste\w*|muestre\w*|dame|deme|detalle|ver)\b/.test(Q.q) && !nuevos.length) Object.assign(C, { op: 'listar', agrupa: false, grupo: [], distintos: '', campo: '', extremo: 0, orden: C0.op === 'extremo' ? C0.orden : null });
  else if (C1.cuenta && !nuevos.length) Object.assign(C, { op: 'contar', agrupa: false, grupo: [], distintos: '' });
  else if (C1.pide.length && !nuevos.length) Object.assign(C, { op: 'listar', agrupa: false, grupo: [], distintos: '' });
  if (C1.limite) C.limite = C1.limite;
  return C;
}
// «ese proveedor», «esa locación»: el valor sale de la última fila, del primer grupo o del filtro anterior.
function referido(Q) {
  if (!conv || !conv.C) return null;
  const m = Q.q.match(ESE); if (!m) return null;
  const { X } = conv.C, r = raiz(m[1]), f = (X.frases.get(r) || []).find(x => x.tipo === 'campo' && x.rs.length === 1) || (X.frases.get((EQUIV[r] || [])[0]) || []).find(x => x.tipo === 'campo'), k = f && f.k;
  if (!k) return null;
  const g = conv.r && conv.r.grupo, x = conv.C.filtros.find(y => y.k === k && y.op === 'en');
  const v = g && g.k === k && g.rows[0] ? g.rows[0].v : conv.fila ? X.val(conv.fila, k) : x ? [...x.vs][0] : conv.filas && conv.filas[0] ? X.val(conv.filas[0], k) : null;
  return vacio(v) ? null : { k, v: String([v].flat()[0]), dicho: m[0], nombre: X.K.get(k).nombre };
}
// Un seguimiento de una respuesta que no fue una consulta («¿y mañana?», «¿y Pérez?»): se rehace la pregunta anterior con el cambio.
function reescribir(Q) {
  const q0 = conv && conv.q; if (!q0) return '';
  const Q0 = leer(q0, Q.hoy); let q = Q0.q, hecho = false;
  for (const t of Q.toks) {
    if (t.tipo === 'fecha') { const v = Q0.fechas[0]; q = v ? q.replace(v.dicho, t.ref.dicho) : `${q} ${t.ref.dicho}`; hecho = true; }
    else if (t.tipo === 'cod') { const v = Q0.codigos.find(x => x.clase === t.clase) || Q0.codigos[0]; q = v ? q.replace(v.dicho, t.ref.dicho) : `${q} ${t.ref.dicho}`; hecho = true; }
  }
  // «¿y a la 384?»: un número suelto reemplaza al número o al código anterior.
  const nu = Q.toks.filter(t => t.tipo === 'num'); if (!hecho && nu.length === 1) { const v = Q0.toks.find(t => t.tipo === 'num' && t.n >= 10 === nu[0].n >= 10), k = Q0.codigos[0]; if (v) { q = q.replace(new RegExp(`\\b${v.t}\\b`), nu[0].t); hecho = true; } else if (k && /\d/.test(k.dicho)) { q = q.replace(k.dicho, k.dicho.replace(/\d+/, nu[0].t)); hecho = true; } else if (nu[0].n >= 3 && nu[0].n <= 5) return `${q} del modulo ${nu[0].t}`; }
  if (hecho) return q;
  // «¿y de exteriores?»: reemplaza lo que iba tras la misma preposición
  const pr = Q.toks.findIndex(t => /^(?:de|del|en|con|para|a|al)$/.test(t.t)), dice = t => t.tipo === 'pal' && !t.vacia;
  if (pr >= 0 && Q.toks.slice(0, pr).every(t => /^(?:y|e)$/.test(t.t))) { const w = Q.toks.slice(pr + 1).filter(dice), p0 = Q.toks[pr].t.slice(0, 2), T0 = Q0.toks; for (let i = T0.length - 1; i > 0; i--) if (dice(T0[i]) && /^(?:de|del|en|con|para|a|al|la|el|las|los)$/.test(T0[i - 1].t)) { let j = i - 1; while (j > 0 && /^(?:la|el|las|los)$/.test(T0[j].t)) j--; if (T0[j].t.slice(0, 2) === p0 && w.length) return T0.map((t, z) => z === i ? w.map(x => x.t).join(' ') : t.t).join(' '); } }
  const nuevas = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && !/^[yeoua]$/.test(t.t)).map(t => t.t); if (!nuevas.length) return '';
  const conocida = t => t.vacia || PISTA.has(t.r) || t.t in OPS || t.tipo !== 'pal';
  if (nuevas.every(x => PISTA.has(raiz(x)))) return `${q} ${nuevas.join(' ')}`;
  const viejas = Q0.toks.filter(t => !conocida(t)); if (!viejas.length) return `${q} ${nuevas.join(' ')}`;
  let i = 0; return Q0.toks.map(t => viejas.includes(t) ? (i++ ? '' : nuevas.join(' ')) : t.t).filter(Boolean).join(' ');
}

// =====================================================================================================
// 6. Movimiento por la plataforma
// =====================================================================================================
const historial = [];
let CTX = null;
const copia = x => x == null ? x : JSON.parse(JSON.stringify(x));
const foto = S => ({ sec: S.sec, tab: S.tab, e: copia(S.ver.s[S.tab] || {}), t: copia(S.ver.t || {}) });
const angosta = () => typeof innerWidth !== 'undefined' && innerWidth <= 860;
function cerrarPanel(c) { if (!c.S || !c.S.panel) return; const b = document.querySelector('.asis [data-a=panel]'); if (b) b.click(); }
const ctxDe = (c, tab) => { const e = c.S.ver.s[tab] || (c.S.ver.s[tab] = {}); return { ...c, clave: tab, D: c.S.D[tab], v: c.S.ver, e }; };

export async function ejecutar(destino, c, { recuerda = true } = {}) {
  if (!destino || !c || !c.S || !c.ir) return false;
  CTX = c;
  const d = completa(destino), S = c.S, dlg = document.getElementById('dlg');
  if (recuerda) { historial.push(foto(S)); if (historial.length > 30) historial.shift(); }
  if (dlg && dlg.open) dlg.close();
  const e = S.ver.s[d.tab] || (S.ver.s[d.tab] = {});
  if (d.e) Object.assign(e, d.e);
  if (d.tabla && d.tabla.id) { const { id, ...x } = d.tabla; S.ver = { ...S.ver, t: { ...S.ver.t, [id]: { ...estadoTabla(S.ver, id), q: '', f: {}, ...(x.col ? {} : { col: null, dir: 1 }), pag: 0, ...x } } }; }
  c.ir(d.sec, d.tab);
  if (angosta()) cerrarPanel(c);
  if (S.D[d.tab] == null || !S.M[d.tab]) { await hasta(() => (S.M[d.tab] && S.D[d.tab] != null) || S.error[d.tab]); if (S.tab !== d.tab) return false; c.pintar(); }
  if (S.error[d.tab]) return false;
  const M = S.M[d.tab];
  if (d.tabla && d.tabla.id && (d.foco || d.tabla)) { S.ver = { ...S.ver, foco: 't-' + d.tabla.id }; c.pintar(); S.ver = { ...S.ver, foco: null }; }
  if (d.ficha && M.ficha) { const r = M.ficha(d.ficha, ctxDe(c, d.tab)); if (r) c.dialogo(r.html || r, r.clase); else return false; }
  if (d.ancla) { const x = document.getElementById(d.ancla); if (x) x.scrollIntoView({ block: 'start' }); }
  return true;
}
// En pantalla angosta el panel se cierra al moverse, y lo que pasó se dice en un aviso breve.
const avisar = (c, texto) => { if (angosta() && c.aviso && texto) c.aviso(String(texto).split('\n')[0].slice(0, 110)); };
async function volver(c) {
  const a = historial.pop(); if (!a) return null;
  c.S.ver = { ...c.S.ver, t: a.t, s: { ...c.S.ver.s, [a.tab]: a.e } };
  const dlg = document.getElementById('dlg'); if (dlg && dlg.open) dlg.close();
  c.ir(a.sec, a.tab); if (angosta()) cerrarPanel(c);
  return a;
}
const VERBO = /^(?:vuelva|volver|vuelve|regrese|regresar|regreseme|devuelvame|lleve(?:me|nos)?|lleva(?:me|nos)?|vaya(?:mos|se)?|vamos|ir|ve|abra(?:me)?|abrir|abre(?:me)?|navegue|navegar|pase(?:me)?|pasar|muevase|entre|entrar|dirijase|cambie(?:me)?|filtre(?:me|las|los)?|filtrar|filtra|ubique(?:me)?|lleveme|llevame)$/;
const IMPERA = /^(?:por favor |ahora )?(?:zoom|acerque|aleje|amplie|despliegue|expanda|pliegue|contraiga|recoja|ir a hoy|vaya a hoy|ponga(?:lo|la)?|pongalo) ?/;
const MUESTRA = /^(?:muestre(?:me)?|mostrar|muestra(?:me)?|ver|ensene(?:me)?|veamos)$/;
const tituloTab = k => k === 'inicio' ? 'Inicio' : (tableroDe(k) || {}).nombre || k;
const dondeEs = d => { const s = SECCIONES.find(x => x.clave === d.sec), t = tituloTab(d.tab); return s && s.nombre !== t ? `${s.nombre} › ${t}` : t; };

// Lo que se puede tocar en la pantalla abierta: pestañas, listas de filtro, interruptores y tarjetas, por su texto.
function enPantalla(rs, c, soloFiltros) {
  const v = typeof document !== 'undefined' && document.getElementById('vista'); if (!v || !rs.length) return null;
  const dan = [], mira = (texto, hacer, que, tipo) => { const s = raices(texto).filter(x => !/^\d+$/.test(x) || rs.includes(x)); if (!s.length) return; const hit = s.filter(x => rs.some(y => y === x || parecido(y, x) >= 0)).length, h2 = rs.filter(y => s.some(x => y === x || parecido(y, x) >= 0)).length; const p = h2 / rs.length * .6 + hit / s.length * .4; if (h2 === rs.length || (hit === s.length && h2 >= rs.length / 2)) dan.push({ p, hacer, texto: texto.trim(), que, tipo }); };
  if (!soloFiltros) v.querySelectorAll('.tabs button[data-a=pon], .sel-c button[data-a=pon]').forEach(b => { const t = [...b.childNodes].filter(x => x.nodeType === 3 || !x.classList.contains('cta')).map(x => x.textContent).join(' '); mira(t, () => { c.e[b.dataset.k] = b.dataset.val; c.pintar(); }, b.closest('.tabs') ? 'Abrí la pestaña' : 'Puse', 'pestana'); });
  v.querySelectorAll('select.tf').forEach(s => { const { t, k } = s.dataset; [...s.options].forEach(o => { if (o.value) { const f = () => c.tabla(t, x => ({ f: { ...x.f, [k]: o.value } }), true); mira(o.textContent, f, `Filtré ${min(s.options[0].textContent)}:`, 'filtro'); mira(`${s.options[0].textContent} ${o.textContent}`, f, `Filtré ${min(s.options[0].textContent)}:`, 'filtro'); } }); });
  v.querySelectorAll('button.chip[data-a=tch]').forEach(b => { const { t, k } = b.dataset; mira(b.textContent, () => c.tabla(t, x => ({ f: { ...x.f, [k]: true } }), true), 'Filtré', 'filtro'); });
  v.querySelectorAll('select.loc[data-k]').forEach(s => [...s.options].forEach(o => o.value && mira(o.textContent, () => { c.e[s.dataset.k] = o.value; c.pintar(); }, 'Elegí', 'filtro')));
  if (!soloFiltros) v.querySelectorAll('.card .cab-c h2').forEach(x => mira(x.textContent, () => { const y = [...document.querySelectorAll('#vista .card .cab-c h2')].find(z => z.textContent === x.textContent); if (y) y.closest('.card').scrollIntoView({ block: 'start' }); }, 'Esta es la tarjeta', 'tarjeta'));
  return dan.sort((a, b) => b.p - a.p)[0] || null;
}
const conFiltro = S => Object.entries(S.ver.t || {}).filter(([, e]) => (e.q || '').trim() || Object.values(e.f || {}).some(Boolean)).map(x => x[0]);

const di = (texto, x = {}) => ({ html: `<p class="as-d">${h(texto)}</p>`, texto, hecho: true, ...x });
// Órdenes que no consultan datos. Devuelve la respuesta, o null si la frase no es una orden.
async function orden(Q, c) {
  const q = Q.q, app = !!(c.S && c.ir);
  if (/\b(cedula|cedulas|documento de identidad|numero de documento|contrasena|contrasenas|password|clave de (?!color)|claves de|correo electronico|correos electronicos|correos? del? (?!reclam|notific)|e-?mails?|llave de (la )?base)\b/.test(q)) { const que = /cedula|documento/.test(q) ? 'cédulas' : /correo|mail/.test(q) ? 'correos' : 'claves', k = /schedule/.test(q) ? 'schedule' : que === 'claves' || /garantia|proveedor/.test(q) ? '' : c.S && c.S.tab === 'schedule' || c.clave === 'schedule' ? 'schedule' : 'organigrama'; return di(`No muestro ${que}. Las cédulas, los correos y las claves no salen por el asistente: eso no lo muestro. Le puedo decir el cargo, el turno o dónde está una persona.`, { privado: true, sinDatos: true, hecho: false, destino: k ? { sec: 'equipo', tab: k } : null, valor: 0 }); }
  if (/^(?:vuelv\w*|volver|regres\w* (?:a (?:la|donde)|atras)|regrese|regresar|atras|devuelv\w*|devolver\w*|retroced\w*|(?:pantalla|vista) anterior|deshag\w*)(?: (?:a|al|la|lo|atras|anterior|pantalla|vista|tablero|donde|estaba|un|paso|por|favor|donde estaba))*$/.test(q)) {
    if (!app) return di('Vuelvo a la pantalla anterior.', { accion: 'volver' });
    const a = await volver(c); return a ? di(`Volví a ${dondeEs(a)}.`, { accion: 'volver' }) : di('No hay una pantalla anterior a la que volver.', { accion: 'volver' });
  }
  if (/\b(?:quit\w*|borr\w*|limpi\w*|elimin\w*|remuev\w*|retir\w*|sac\w*|resete\w*|reinici\w*)\b.*\bfiltros?\b|^sin filtros?$/.test(q) || (/^(?:quit\w*|limpi\w*) (?:todo|eso|la busqueda)$/.test(q))) {
    if (conv && conv.C) conv.C = { ...conv.C, filtros: [] };
    if (!app) return di('Quité los filtros.', { accion: 'limpiar' });
    const ids = conFiltro(c.S); historial.push(foto(c.S));
    if (!ids.length) return di(`${dondeEs(c.S)} no tiene filtros puestos.`, { accion: 'limpiar' });
    c.S.ver = { ...c.S.ver, t: Object.fromEntries(Object.entries(c.S.ver.t).map(([k, e]) => [k, { ...e, q: '', f: {}, pag: 0 }])) }; c.pintar(); if (angosta()) cerrarPanel(c);
    return di(`Quité los filtros de ${dondeEs(c.S)}.`, { accion: 'limpiar' });
  }
  let m = q.match(/\b(?:modo|tema|fondo|pantalla|vista|version)\s+(?:en )?(oscur\w*|noche|nocturn\w*|dark|negr\w*|clar\w*|dia|light|blanc\w*)\b/) || (/^(?:pong\w*|cambi\w*|active|pase\w*)\b/.test(q) ? q.match(/\b(oscur\w*|noche|dark|clar\w*|light)\b/) : null);
  if (m || /\b(?:cambi\w*|alterne)\s+(?:el |de )?(?:tema|modo|color\w*)\b/.test(q)) {
    const actual = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', quiere = m ? (/^(oscur|noc|dark|negr)/.test(m[1]) ? 'dark' : 'light') : actual === 'dark' ? 'light' : 'dark', n = quiere === 'dark' ? 'oscuro' : 'claro';
    if (quiere === actual && app) return di(`Ya está en modo ${n}.`, { accion: 'tema' });
    const b = app && document.getElementById('btema'); if (b) b.click();
    return di(`Puse el modo ${n}.`, { accion: 'tema' });
  }
  if (!/\bjson\b/.test(q) && (/^(?:export\w*|descarg\w*|baj(?:e|ar|eme|arme)\b|saqu\w*|gener\w*|imprim\w*)/.test(q) && (/^(?:export|descarg)/.test(q) || /\b(excel|csv|archivo|lista|tabla|datos|pdf)\b/.test(q)) || /\bexportar\b.*\b(excel|csv)\b/.test(q))) {
    const k = await areaNombrada(Q);
    if (!app) return di(`Abro la descarga para Excel${k ? ` de ${tituloTab(k)}` : ''}.`, { accion: 'exportar', destino: k ? { sec: tableroDe(k).seccion, tab: k } : null }); if (k && k !== c.S.tab) await ejecutar(destinoArea({ clave: k, sec: tableroDe(k).seccion }), c);
    const bs = [...document.querySelectorAll('#vista button')].filter(b => /export|descargar|csv|excel/i.test(b.textContent + ' ' + (b.dataset.tip || '')) && !b.disabled);
    if (!bs.length) return di(`${dondeEs(c.S)} no tiene botón para exportar.`, { accion: 'exportar', sinDatos: true });
    const pide = Q.toks.map(t => t.r), b = bs.find(x => raices(x.textContent).some(r => pide.includes(r) && !/^(export|csv|excel|dat)$/.test(r))) || bs[0], t = b.textContent.trim(); b.click();
    return di(`Usé «${t}» de ${dondeEs(c.S)}. Sale con los filtros que estén puestos.`, { accion: 'exportar' });
  }
  if (/^(?:ir|vaya|vamos|lleve(?:me)?|llevame|volver|vuelva|regrese|ubique(?:me)?|muestre(?:me)?) (?:a|al|en) (?:el dia de |dia de )?hoy\b/.test(q)) {
    const k = await areaNombrada(Q) || (app ? deTab(c.S.tab) : c.clave) || ''; if (!app) return di(`Voy a hoy${k && k !== 'general' ? ` en ${tituloTab(k)}` : ''}.`, { accion: 'hoy', destino: tableroDe(k) ? { sec: tableroDe(k).seccion, tab: k } : null });
    if (k !== 'general' && k !== c.S.tab) await ejecutar({ sec: tableroDe(k).seccion, tab: k }, c);
    const b = [...document.querySelectorAll('#vista button')].find(x => /^(?:ir a )?hoy$/i.test(x.textContent.trim())); if (b) { b.click(); if (angosta()) cerrarPanel(c); return di(`Fui a hoy en ${dondeEs(c.S)}.`, { accion: 'hoy', destino: { sec: c.S.sec, tab: c.S.tab } }); }
    const m = document.querySelector('#vista .hoy, #vista [data-hoy]'); if (m) { m.scrollIntoView({ block: 'nearest', inline: 'center' }); return di(`Esta es la línea de hoy en ${dondeEs(c.S)}.`, { accion: 'hoy', destino: { sec: c.S.sec, tab: c.S.tab } }); }
    return di(`Esta vista de ${dondeEs(c.S)} no tiene línea de tiempo, así que no hay un «hoy» al que ir.`, { accion: 'hoy', sinDatos: true, sugerencias: [{ q: 'ir a hoy en taladros', t: 'Abrir Taladros en hoy' }, { q: 'ir a hoy en el schedule', t: 'Abrir Schedule en hoy' }] });
  }
  if (/^cierr\w* (?:el |la )?(?:ficha|ventana|detalle|cuadro)/.test(q)) { const d = app && document.getElementById('dlg'); if (d && d.open) { d.close(); return di('Cerré la ventana.', { accion: 'cerrar' }); } return di('No hay una ventana abierta.', { accion: 'cerrar' }); }
  if (/^(?:cierr\w*|ocult\w*) (?:el )?(?:asistente|panel|chat)/.test(q)) { if (app) setTimeout(() => cerrarPanel(c), 300); return di('Cierro el asistente.', { accion: 'panel' }); }
  if (/^(?:olvid\w*|empec\w* de nuevo|nueva conversacion|borr\w* (?:la )?conversacion)/.test(q)) { olvidar(); return di('Listo, empezamos de nuevo.', { accion: 'olvidar' }); }
  if (/\b(?:telefonos?|celulares|celular|numero de contacto|datos de contacto|contacto) (?:de|del) /.test(q)) return di('No muestro teléfonos: los tableros no traen datos de contacto.', { sinDatos: true, hecho: false });
  const es = q.match(/^(?:por favor |quiero |necesito |puede )?(borr(?:e|ar|eme)|elimin(?:e|ar)|aprueb\w+|aprobar|modifi\w+|edit(?:e|ar)|agreg(?:ue|ar)|cre(?:e|ar)|registr(?:e|ar)|asign(?:e|ar)|envi(?:e|ar|ele)|mand(?:e|ar|ele)|cancel(?:e|ar)|programe|reprogram\w+|marque|muev\w+|cambi(?:e|ar|eme)|cierre|cerrar) (?:un |una |el |la |los |las |a |al |como )/);
  if (es && (!/^(?:cambi|muev|cierr|cerr)/.test(es[1]) || /\b(?:turno|estado|fecha|cuarto|habitacion|responsable|cargo|garantia|odb|asistencia|ncr|hallazgo|valor|cantidad|rutina|vuelo|persona)\b/.test(q)) && !/\b(?:usuarios?|filtros?)\b/.test(q)) { const k = await areaNombrada(Q); return di(`No hago cambios: solo consulto y lo llevo a la pantalla.${k === 'schedule' || /turno|cuarto|habitacion|vuelo/.test(q) ? ' Los cambios de turno los hace en Schedule quien ingrese con permiso de edición.' : ' Los datos se actualizan con el archivo de cada tablero, en «Subir datos».'}`, { destino: k ? { sec: tableroDe(k).seccion, tab: k } : null, hecho: false, verTexto: k ? `Abrir ${tituloTab(k)}` : '', accion: 'nocambia' }); }
  if (/^(?:hola|buenas|buenos dias|buenas tardes|buenas noches|saludos)(?: (?:hola|buenas|buenos dias|tardes|noches|como esta|que tal))*$/.test(q)) return di('Hola. Pregúnteme por cualquier tablero o dígame a dónde ir.', { sugerencias: sugerencias(c).slice(0, 4), hecho: false });
  if (/^(?:gracias|muchas gracias|listo|ok|vale|perfecto|excelente)(?: gracias)?$/.test(q)) return di('Con gusto.');
  return sesion(Q, c, app);
}
// Lo que depende de quién ingresó. Solo abre la ventana que corresponde: nunca escribe.
async function sesion(Q, c, app) {
  const q = Q.q, rol = /\b(?:que (?:puedo|me deja|permite|permisos)|mis? (?:rol|permisos?|usuario|sesion)|quien soy|que permisos tengo|con que usuario|que rol tengo|estoy (?:dentro|ingresado|logueado))\b/.test(q) && /\b(?:rol|permiso|permisos|usuario|sesion|soy|ingresado|logueado|subir|editar|dentro)\b/.test(q);
  const entrar = /^(?:quiero |deseo |necesito )?(?:ingresar|iniciar sesion|loguearme|login|inicie sesion|abra (?:el )?(?:ingreso|login)|como (?:ingreso|inicio sesion|entro con mi (?:usuario|clave)))(?: (?:con|a|al) .*)?$/.test(q), sale = /^(?:cerrar|cierre|cierra|salir de(?: la)?) (?:la |mi )?(?:sesion|cuenta)/.test(q);
  const subir = /\b(?:subir|sube|suba|cargar|cargue|actualizar|actualice|montar)\b.*\b(?:datos|archivo|excel|informacion|corte|tablero|libro)\b/.test(q) && !/\b(?:cuando|ultima|fecha)\b/.test(q), usuarios = /\b(?:administrar|abra|abrir|ver|crear|cree|lleveme a|gestionar|ventana de|agregar)\b.*\busuarios?\b/.test(q);
  if (!rol && !entrar && !sale && !subir && !usuarios) return null;
  const S = await import('../sesion.js').catch(() => null); if (!S) return di('El ingreso de usuarios no está disponible.');
  const u = S.usuario(), clic = s => { const b = app && document.querySelector(s); if (b) { b.click(); return true; } return false; };
  if (rol) return u ? { ...di(`Ingresó como ${u.nombre}, con el rol ${S.rolTexto(u.rol)}.`), html: `<p class="as-d">Ingresó como <b>${h(u.nombre)}</b>, con el rol <b>${h(S.rolTexto(u.rol))}</b>.</p><ul class="as-l">${S.permisos(u).map(([si, t]) => `<li><b>${si ? 'Sí' : 'No'}</b><small>${h(t)}</small></li>`).join('')}</ul>` } : di('No ha ingresado. Así puede consultar todos los tableros; para subir datos o editar el Schedule, ingrese con su usuario.', { sugerencias: ['Ingresar'] });
  if (sale) return di(u ? 'Para salir, use su nombre arriba a la derecha y luego «Salir».' : 'No hay una sesión abierta.');
  if (entrar) { if (u) return di(`Ya ingresó como ${u.nombre}.`); if (app) S.ingresar(c); return di('Abrí la ventana para ingresar. La clave la escribe usted.', { accion: 'ingresar' }); }
  if (usuarios) { if (!S.puede('usuarios')) return di(u ? `Su rol (${S.rolTexto(u.rol).toLowerCase()}) no administra usuarios.` : 'Para administrar usuarios debe ingresar como administrador.', { sugerencias: u ? [] : ['Ingresar'], accion: 'usuarios' }); if (app) import('../usuarios.js').then(m => m.abrirUsuarios(c)); return di('Abrí la ventana de usuarios. Los cambios los hace usted allí.', { accion: 'usuarios' }); }
  const k = await areaNombrada(Q); if (app && k && k !== c.S.tab) await ejecutar(destinoArea({ clave: k, sec: tableroDe(k).seccion }), c);
  if (!app) return di('Abro «Subir datos» del tablero.', { accion: 'subir' });
  return clic('#vista [data-a=cg-abrir]') ? di(`Abrí «Subir datos» de ${dondeEs(c.S)}. El archivo lo elige y lo envía usted.`, { accion: 'subir' }) : clic('#vista [data-a=cg-origen]') ? di(`${dondeEs(c.S)} no recibe archivos: abrí de dónde salen sus datos.`, { accion: 'subir' }) : di(`${dondeEs(c.S)} no tiene carga de datos. Abra el tablero que quiere actualizar y pídamelo ahí.`, { accion: 'subir' });
}

// =====================================================================================================
// 7. Qué tableros mirar
// =====================================================================================================
let SIN = null;   // clave → listas de raíces de su nombre y sus sinónimos
async function sinonimosDe() {
  if (SIN) return SIN;
  const ms = await Promise.all(CLAVES.map(async k => [k, await moduloDe(k)])); SIN = {};
  for (const [k, m] of ms) { const tb = tableroDe(k), xs = [...(m ? [m.nombre, ...(m.sinonimos || [])] : []), ...(tb ? [tb.nombre] : ['inicio', 'portada'])]; SIN[k] = xs.map(raices).filter(r => r.length); }
  return SIN;
}
// Puntos por tablero y qué palabras de la pregunta lo nombran.
const NOMBRES = {};
async function rango(Q, c) {
  const S = await sinonimosDe(), U = Q.toks.filter(t => !t.relleno), r = {}, abierto = c && c.S ? deTab(c.S.tab) : c ? deTab(c.clave || '') : '';
  for (const k of CLAVES) {
    const o = r[k] = { k, p: 0, toks: new Set(), propias: new Set(), nombrada: 0 }; let mejor = 0; const nom = NOMBRES[k] || (NOMBRES[k] = [raices(k), raices(k === 'general' ? 'inicio' : tituloTab(k)), raices((SECCIONES.find(x => x.clave === (tableroDe(k) || {}).seccion) || {}).nombre || '')].map(x => x.join(' ')));
    for (const rs of S[k]) for (let i = 0; i + rs.length <= U.length; i++) { let d = 0; const ok = !(U[i - 1] && LIGA.test(U[i - 1].t)) && rs.every((x, j) => { const y = U[i + j]; if (y.tipo !== 'pal' && y.r !== x) return false; const q = y.r === x ? 0 : y.vacia || rs.length > 1 && x.length < 5 ? -1 : parecido(y.r, x); if (q < 0) return false; d += q; return true; }); if (ok) { const pt = .7 + .25 * rs.length - .1 * d; if (pt > mejor) mejor = pt; for (let j = 0; j < rs.length; j++) { o.toks.add(U[i + j]); if (nom.includes(rs.join(' '))) o.propias.add(U[i + j]); } o.nombrada = Math.max(o.nombrada, rs.length - d * .2); } }
    o.p += mejor;
  }
  for (const t of U) for (const k of PISTA.get(t.r) || []) r[k].p += .5;
  if (PERSONA.test(Q.q)) for (const k of ['organigrama', 'schedule']) r[k].p += .5;
  for (const x of Q.codigos) for (const k of POR_CLASE[x.clase] || []) r[k].p += .6;
  // «facilidades» nombra su tablero de dossieres solo si la frase no nombra otro (también es un grupo en otros tableros).
  const fac = U.find(t => t.t === 'facilidades'); if (fac && !CLAVES.some(k => !/general|dossieres|facilidades/.test(k) && r[k].nombrada)) { const f = r.facilidades; f.toks.add(fac); f.propias.add(fac); f.nombrada = Math.max(1, f.nombrada); f.p += .8; }
  for (const k of CLAVES) r[k].hayOtra = CLAVES.some(x => x !== k && x !== 'general' && r[x].nombrada && !r[k].nombrada);
  if (abierto && r[abierto]) { r[abierto].p += .3; r[abierto].abierta = true; }
  return { r, abierto, lista: Object.values(r).sort((a, b) => b.p - a.p) };
}
async function areaNombrada(Q) { const { lista } = await rango(Q, null), x = lista[0]; return x && x.nombrada && x.k !== 'general' ? x.k : ''; }

const entidades = Q => { const o = { todas: Q.codigos.map(x => ({ ...x })) }; for (const x of Q.codigos) if (!(x.clase in o)) o[x.clase] = x.cod; return o; };
const boton = (d, texto) => irA(completa(d), texto, 'as-b chico');
function paraArea(a, Q, c, abierto, nombrado = '') {
  return { D: a.D, P: a.P, hoy: Q.hoy, fecha: Q.fechas[0] || null, fechas: Q.fechas, comps: Q.comps, entidades: entidades(Q), toks: Q.toks, q: Q.crudo, qn: Q.plana, ql: Q.q, abierto, c, conv: conv ? { clave: conv.clave, q: conv.q, filas: conv.filas, fila: conv.fila, filtros: conv.C ? filtrosPara(conv.C)[0] : {} } : null,
    nombrado, desnuda: !!Q.desnuda, buscar: (k, q) => buscar(k, q, c), boton, pregunta, tabla: (cab, filas, nums) => tablaHtml(cab, filas, { nums, tope: 20 }),
    area: k => area(k, c), tablas: a.tablas, claves: CLAVES, consultar: (k, q) => soloTabla(k, q, c), glosa: k => sinonimosDe().then(s => s[k]), h, num, plano, raiz, raices, parecido, clave: claveDe, fechaTexto, rangoTexto, sumaDias, irA: d => completa(d), nombres: CLAVES.map(k => [k, k === 'general' ? 'Inicio' : tituloTab(k)]), pestana: tituloTab };
}
// ¿Leyó un nombre como otro parecido?
const aproximada = C => C.corr.some(([a, b]) => { const p = plano(b).split(' '); return a.length > 4 && !p.includes(plano(a)) && !p.some(w => raiz(w) === raiz(plano(a))); });
// En qué tablas de un tablero aparece un código o un nombre: [{ T, n, destino }], de más a menos.
async function buscar(k, q, c) {
  const a = await area(k, c); if (!a) return [];
  const Q = leer(q);
  return a.tablas.map(X => { const C = compilar(X, Q); if (C.no.length || !C.filtros.length || C.cubre < .5 || aproximada(C)) return null; const n = filasDe(C).length; return n ? { uno: X.T.uno, varios: X.T.varios, n, destino: destinoDe(C) } : null; }).filter(Boolean);
}
async function soloTabla(k, q, c) { const a = await area(k, c); if (!a) return null; const Q = leer(q), C = a.tablas.map(X => compilar(X, Q)).sort((x, y) => y.puntos - x.puntos)[0]; return C ? { C, filas: filasDe(C), puntos: C.puntos } : null; }

// Palabras de la pregunta que otro tablero conoce y este no: si la respuesta las pasa por alto, hay que decirlo.
const conoce = (a, t) => a.vocab.has(t.r) || (PISTA.get(t.r) || []).includes(a.clave) || ((SIN || {})[a.clave] || []).some(l => l.includes(t.r));
const deOtro = (a, Q) => a.clave === 'general' ? [] : Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && !t.niega && !(t.t in OPS) && PISTA.has(t.r) && !conoce(a, t));
// Todo lo que un tablero puede responder a la pregunta, con sus puntos.
// ¿La pregunta se entiende con lo que sabe el tablero abierto? Si trae algo ajeno, estar en ese tablero no pesa.
const COMUN = /^(?:(?:cort|dat|dia|mes|pas|tot|list|fech|numer|seman|valor|recib)$|cambi|ultim|nuev|falt|recibid|resum|estad|situac|diferenc|compar|evoluc|tendenc|urgent|atras|vencid|pendient|detall|promedi|grafic|histor|period|anterior|actual|mayor|menor|terminad?|complet|cantidad|trimestr|an[io]o?$)/;
const huerfana = (a, Q, o) => Q.toks.every(t => t.tipo !== 'pal' || t.vacia || t.niega || t.t in OPS || o.toks.has(t) || a.sabe.has(t.r) || COMUN.test(t.r) || ADJ.some(x => x[0].test(t.r)));
const PERSONA = /\b(?:quien(?:es)?|personal|personas?)\b|\bdonde (?:esta|anda|se encuentra) (?!(?:el|la|los|las|un|una)\b)[a-z]{4,}/;
const puntos = (e, a, Q, t) => { try { return +e.puntaje(Q.plana, t) || 0; } catch (x) { console.warn(`Asistente: ${a.clave}, puntaje de ${e.id}: ${x.message}`); return 0; } };
function candidatos(a, Q, o, c, abierto0) {
  const aqui = abierto0 === a.clave && a.clave !== 'general', mio = aqui && !o.hayOtra && !TODOS.test(Q.q) && huerfana(a, Q, o), abierto = aqui && !mio ? '' : abierto0;
  const dan = [], extra = { area: o.toks, propias: o.propias }, gente = PERSONA.test(Q.q) && !Q.codigos.length && !/organigrama|schedule/.test(a.clave) ? (/\bquienes (?:son|trabajan|estan|hay)\b/.test(Q.q) ? -.3 : -.12) : 0, plus = gente + (o.propias.size ? .16 : o.nombrada ? .09 : o.hayOtra ? -.05 : 0) + (aqui ? (mio ? .1 : .03) : 0), t = paraArea(a, Q, c, abierto, Q.nombrado);
  const cosa = /organigrama|schedule/.test(a.clave) && /\bequipos?\b/.test(Q.q) && !PERSONA.test(Q.q) && !/\b(?:equipo de trabajo|integrante|lider|coordinador|cargo|jefe|turno|organigrama|schedule)/.test(Q.q) ? .3 : 0;   // «equipo» casi siempre es una máquina, no la gente
  const ajeno = deOtro(a, Q).length * .2 + cosa;
  // «¿qué cambió este mes?» con un tablero abierto: se entiende de ese tablero.
  const pal = Q.toks.filter(z => z.tipo === 'pal' && !z.vacia), generica = mio && pal.length > 0 && pal.every(z => COMUN.test(z.r));
  for (const e of a.m.especiales || []) { let p = puntos(e, a, Q, t) - ajeno, q; if (p <= .3 && generica) { q = `${Q.plana} en ${a.clave}`; p = puntos(e, a, { ...Q, plana: q }, t) * .98; } if (p > .3) dan.push({ tipo: 'especial', mio, q, p: p + (p >= .8 ? (o.p >= .3 && !o.hayOtra ? .16 : .06) : 0) + (p > .5 ? plus * .8 : 0), a, e, t }); }
  for (const X of a.tablas) { const C = compilar(X, Q, extra); if (X.T.soloNombrada && !C.nombrada && !o.nombrada) continue; const ajena = C.debiles.some(t => PISTA.has(t.r) && !PISTA.get(t.r).includes(a.clave) && !o.toks.has(t)); if (C.hay || C.nombrada) dan.push({ tipo: 'tabla', mio, p: C.puntos + plus - cosa - (ajena ? .14 : 0) - a.tablas.indexOf(X) * .002, a, C }); }
  if (dan.some(x => x.tipo === 'tabla' && x.C.cubre >= .75 && x.C.filtros.some(f => f.op === 'noen' || f.op === 'vacio' || (f.op === 'si' && !f.v)))) for (const x of dan) if (x.tipo === 'especial' && !/falta|pendiente|no-?existe|notrae/.test(x.e.id)) x.p -= dan.some(y => y.C && y.C.filtros.some(f => f.op === 'noen')) ? .4 : .2;
  if (/^(?:y )?(?:como (?:va|van|esta|estan|vamos)|en que va|estado de)\b/.test(Q.q)) { const av = dan.find(x => x.tipo === 'especial' && /avance|resumen|estado|general|locacion|falta/.test(x.e.id) && x.p >= .5); if (av) for (const x of dan) if (x.tipo === 'tabla' && x.C.op === 'listar') x.p -= .3; }
  // Una cifra con nombre propio gana si la pregunta la nombra completa y no trae nada más.
  const U = Q.toks.filter(x => !x.relleno && !x.mover), nucleo = U.filter(x => !x.vacia && !x.niega && !/^[yo]$/.test(x.t) && !LIGA.test(x.t));
  for (const { x, rs } of a.cifras) for (const r of rs) {
    const van = new Set(), ok = r.every(w => { const y = U.find(z => !van.has(z) && (z.r === w || (!z.vacia && parecido(z.r, w) >= 0))); if (y) van.add(y); return !!y; }); if (!ok) continue;
    const resto = nucleo.filter(z => !van.has(z) && !o.toks.has(z) && !/^(cuent|calcul|calcula|significa|signific|mid|obtien|sac|defin)/.test(z.r)), suma = [...van].filter(z => !z.vacia).length;
    const parte = typeof x.valor === 'number' && (x.unidad === '%' || String(x.texto || '').includes(`${num(x.valor, 1)} %`)) && !r.includes('avanc') && !/porcent|%|proporcion|avance|cumplimiento|como (?:va|esta|vamos)|que tan/.test(Q.q), propias = [...van].every(z => o.toks.has(z));
    const corta = U.some((z, i) => LIGA.test(z.t) && U[i + 1] && !van.has(U[i + 1])), ajenas = [...o.toks].filter(z => !o.propias.has(z) && !van.has(z)).length;
    dan.push({ tipo: 'cifra', mio, p: (parte ? -.2 : 0) - (corta ? .25 : 0) - .05 * ajenas - (propias && van.size ? .06 : 0) + (resto.length ? .3 + .5 * suma / (suma + resto.length) : .9 + Math.min(.12, .03 * suma)) + plus, a, x, resto });
  }
  return dan;
}
// Un lugar con nombre: pestañas, modos, gráficas y tablas que declara cada área.
function lugar(a, Q, o) {
  const U = Q.toks.filter(x => !x.relleno && !x.mover), nucleo = U.filter(x => !x.vacia && !x.niega && !/^[yo]$/.test(x.t) && !LIGA.test(x.t)); let mejor = null;
  for (const { x, rs } of a.destinos) for (const r of rs) {
    const van = new Set(), hit = r.filter(w => { const y = U.find(z => !van.has(z) && (z.r === w || (!z.vacia && parecido(z.r, w) >= 0))); if (y) van.add(y); return !!y; }).length; if (!hit) continue;
    const libres = nucleo.filter(z => !van.has(z) && !o.toks.has(z)), prec = nucleo.length ? 1 - libres.length / nucleo.length : 1, p = .5 * hit / r.length + .5 * prec + .004 * hit;
    if (!mejor || p > mejor.p + 1e-6) mejor = { p, a, x, resto: libres, hit, de: r.length, propio: [...van].some(z => !o.toks.has(z)) || r.length > 1 };
  }
  return mejor;
}

// =====================================================================================================
// 8. Responder
// =====================================================================================================
const TODOS = /\b(?:todo (?:sobre|lo de|lo que)|que hay de(?:l)?|en que tableros?|busque|buscar|(?:todo|va|esta) el proyecto|en general)\b/;
const COMO = /\b(?:como se (?:calcula|calculan|mide|miden|obtiene|saca|define|cuenta|cuentan)|de donde sale|que significa|que quiere decir|por que|como lo (?:calcula|saca)|formula|criterio)\b/;
export async function responder(pregunta, c = {}) {
  const t0 = Date.now(); let r;
  try { r = await resolver(String(pregunta ?? '').slice(0, 300), c); } catch (e) { console.error(e); r = vestir({ texto: `No pude responder (${e.message}). Pruebe con otras palabras.`, sinDatos: true }); }
  r.ms = Date.now() - t0;
  if (r.destino && !r.accion) ULTIMO = r.destino;
  if (c.S && !c.S.panel && r.texto) avisar(c, r.fue && r.destino ? `Abrí ${dondeEs(r.destino)}.` : r.texto);
  oir(c);
  return r;
}
async function resolver(pregunta, c, vuelta = 0) {
  CTX = c;
  let Q = leer(pregunta); if (!Q.toks.length) return vestir(di('Escriba una pregunta.', { hecho: false }));
  // Modo de escribir: «filtre por…», «lléveme a…», «muéstreme…»
  const v0 = Q.toks.find(t => !t.relleno && !/^(quiero|necesito|por|favor|puede|podria|deseo|ahora|y)$/.test(t.t));
  const mueve = !!v0 && VERBO.test(v0.t) && !(v0.t === 'entre' && Q.toks.indexOf(v0) > 0), muestra = !!v0 && MUESTRA.test(v0.t);
  if (mueve || muestra) { v0.mover = true; v0.vacia = true; }
  const o = vuelta ? null : await orden(Q, c); if (o) return vestir(o);
  const R = await rango(Q, c), { r: puntos, lista, abierto } = R;

  // --- «Lléveme allá», «ábralo en el tablero»: al lugar de la última respuesta
  if (ULTIMO && /^(?:(?:lleve(?:me)?|lleva(?:me)?|vamos|vaya|ir|abra(?:lo|la|los|las)?|abrir(?:lo|la)?|muestre(?:me)?(?:lo|la|los|las)?|ver(?:lo|la|los|las)?|pase(?:me)?) )?(?:para |por |a |en |hasta )?(?:alla|alli|ahi|ese lugar|esa pantalla|ese tablero|el tablero|al tablero|la pantalla)$|^(?:abralo|abrala|abralos|abralas|vamos)$/.test(Q.q)) { const ok = !(c.S && c.ir) || await intento(() => ejecutar(ULTIMO, c), false); return vestir({ ...di(ok ? `Abrí ${dondeEs(completa(ULTIMO))}.` : `No pude abrir ${dondeEs(completa(ULTIMO))}.`), destino: ULTIMO, accion: 'ir' }); }
  // --- Señalar una fila de la respuesta anterior: «abra la segunda», «el primero»
  const nth = conv && conv.filas && conv.filas.length && Q.q.match(/^(?:(?:abra|abrir|abre|muestre\w*|ver|detalle|la ficha|ficha)\b.*?)?(?:y |el |la |los |las )*\b(primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|ultim[oa]|numero \d+)$/);
  const laFicha = conv && Q.q.match(/^(?:abra\w*|abrir|abre|muestre\w*|ver|lleveme a) (?:la |su |esa |el )?(?:ficha|detalle)$|^(?:abra|abrala|abralo|abrala|mas detalle|detalle|detalles)$/);
  if (nth || (laFicha && conv.filas && conv.filas.length)) { const i = nth ? (/^numero/.test(nth[1]) ? +nth[1].slice(7) - 1 : { prim: 0, segu: 1, terc: 2, cuar: 3, quin: 4, ulti: conv.filas.length - 1 }[nth[1].slice(0, 4)]) : 0, f = conv.fila && !nth ? conv.fila : conv.filas[i], X = conv.C && conv.C.X; if (f && X) return cerrar({ tipo: 'tabla', a: X.a, C: { ...conv.C, filtros: [...conv.C.filtros, { op: 'libre', ps: [''], txt: '', solo: f }] } }, Q, c, { fila: f, mueve }); }

  // Un nombre suelto («emerson»): solo palabras que ningún tablero usa como tema.
  const sus = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia); Q.desnuda = sus.length > 0 && sus.length <= 3 && Q.toks.length <= 4 && Q.toks.every(t => t.tipo === 'pal') && !/^(?:que|cual|cuant|como|cuando|donde|quien)/.test(Q.q) && sus.every(t => t.t.length > 3 && !(t.t in OPS) && !PISTA.has(t.r) && !COMUN.test(t.r) && !ADJ.some(x => x[0].test(t.r)) && !Object.values(SIN || {}).some(l => l.some(w => w.includes(t.r))));
  Q.nombrado = (lista.find(x => x.nombrada && x.k !== 'general') || {}).k || '';
  // --- ¿Continúa la conversación?
  if (conv && !vuelta) {
    const s = await seguimiento(Q, c, R, mueve); if (s) return s;
  }
  // --- Tableros por mirar: los que la pregunta sugiere y el abierto; si no alcanza, todos.
  const clase = Q.codigos.length && !lista[0].nombrada, primera = lista.filter(x => x.p >= .5).slice(0, 4).map(x => x.k);
  if (abierto && !primera.includes(abierto)) primera.push(abierto);
  if (!primera.includes('general')) primera.push('general');
  let dan = [], hechas = new Set(), lugares = [];
  const mira = async ks => { const as = await Promise.all(ks.filter(k => !hechas.has(k)).map(k => { hechas.add(k); return area(k, c); })); for (const a of as) if (a) { dan.push(...candidatos(a, Q, puntos[a.clave], c, abierto)); const l = lugar(a, Q, puntos[a.clave]); if (l) lugares.push({ ...l, p: l.p + (puntos[a.clave].nombrada ? .12 : 0) + (puntos[a.clave].abierta ? .06 : 0) }); } if (COMO.test(Q.q) || /^que (?:es|son)\b/.test(Q.q)) for (const x of dan) if (x.tipo === 'tabla' && (x.C.filtros.length && !COMO.test(Q.q))) continue; else if (x.tipo === 'tabla' && !x.bajo) { x.bajo = true; x.p -= .35; } else if (x.tipo === 'cifra' && x.x.como && !x.alto) { x.alto = true; x.p += .06; }
    // Lo escrito igual gana a lo parecido: «emerson» es el proveedor, no una persona de nombre cercano.
    const aprox = x => x.tipo === 'tabla' && aproximada(x.C);
    if (dan.some(x => x.tipo === 'tabla' && x.C.cubre >= .9 && x.C.filtros.length && !aprox(x))) for (const x of dan) if (!x.aprox && aprox(x)) { x.aprox = true; x.p -= .25; }
    dan.sort((x, y) => y.p - x.p);
    if (/^que (?:es|son|significa|quiere decir)\b/.test(Q.q)) { for (const x of dan) if (!x.def) { x.def = true; if (x.tipo === 'cifra' && !x.x.como) x.p -= .15; if (x.tipo === 'especial' && /glos|defin|explic|sigla|regla|que-?es/.test(x.e.id)) x.p += .08; } dan.sort((x, y) => y.p - x.p); }
    for (let i = 0; i < 4 && dan[0] && dan[0].tipo === 'tabla' && !dan[0].visto; i++) { const x = dan[0], C = x.C; x.visto = true; if ((C.filtros.length > 1 || (C.filtros.length && !C.nombrada && !Q.nombrado)) && !filasDe(C).length) x.p -= .15; if (/^(?:y )?cuando\b/.test(Q.q) && !C.orden && ![...C.pide, C.campo].some(k => k && C.X.K.get(k).tipo === 'fecha')) x.p -= .1; dan.sort((a, b) => b.p - a.p); }
    lugares.sort((x, y) => y.p - x.p); };
  await mira(primera);
  const firme = x => x && (x.tipo !== 'tabla' ? x.p >= .8 : x.C.cubre >= .93 || (!x.C.no.length && x.C.cubre >= .72));
  // Alcanza con lo mirado si la respuesta es firme y no se debe solo a que ese tablero está abierto.
  const llena = x => x && x.p >= .6 && !(x.C && x.C.corr.some(([a]) => a.length > 4)) && (x.mio || x.a.clave === 'general' || puntos[x.a.clave].p >= .5 + (puntos[x.a.clave].abierta ? .3 : 0)) && !(x.tipo === 'tabla' && x.C.filtros.some(f => f.op === 'libre' && !f.solo)) && (x.tipo !== 'tabla' ? x.p >= .8 : x.C.cubre >= .93 || (!x.C.no.length && x.C.cubre >= .72)), nombrado = lista.find(x => x.nombrada && x.k !== 'general');
  if (mueve) {
    // «lléveme a garantías»: el tablero mismo. Con algo más, el lugar o el filtro.
    const n = Q.toks.filter(t => !t.vacia && !t.niega && !/^[yo]$/.test(t.t)), solo = nombrado && n.length && n.every(t => nombrado.toks.has(t)) && (n.every(t => nombrado.propias.has(t)) || !(lugares[0] && lugares[0].a.clave === nombrado.k && lugares[0].hit === lugares[0].de && !lugares[0].resto.length));
    if ((!lugares[0] || lugares[0].p < 1.1) && !solo && !llena(dan[0])) await mira(CLAVES);
    const s = solo ? null : SECCIONES.find(x => raices(x.nombre).length && raices(x.nombre).every(w => n.some(t => t.r === w || parecido(t.r, w) >= 0)) && n.length <= raices(x.nombre).length);
    return moverse(Q, c, { solo: solo && nombrado, seccion: s, lugar: lugares[0], mejor: dan[0], tabla: dan.find(x => x.tipo === 'tabla'), nombrado, abierto });
  }
  if (muestra && nombrado) { const n = Q.toks.filter(t => !t.vacia && !t.niega); if (n.length && n.every(t => nombrado.propias.has(t))) return moverse(Q, c, { solo: nombrado, abierto }); }
  if (!llena(dan[0]) && !(nombrado && dan[0] && dan[0].p >= .7 && dan[0].a.clave === nombrado.k)) await mira(CLAVES);
  traza = trazar(dan);
  // «muéstreme el tiempo de cierre»: si es el nombre de un lugar y no una consulta, se va allá.
  const l = lugares[0];
  if (l && l.x.ir && l.hit === l.de && l.resto.length && l.propio && muestra && dan[0] && dan[0].p < .85) return moverse(Q, c, { lugar: l, abierto });
  // Una pregunta («cuántos…», «cuál…») se contesta aunque un lugar se llame igual; solo se abre el lugar si no hay respuesta.
  const pide = /^(?:y )?(?:cuant|cual|quien|cuando|que |por que|como )/.test(Q.q);
  if (l && l.x.ir && l.hit === l.de && !l.resto.length && l.propio && !(pide && dan[0] && dan[0].p >= .5) && (muestra ? !(dan[0] && dan[0].p >= .97 && dan[0].tipo !== 'tabla') && !(dan[0] && dan[0].tipo === 'tabla' && dan[0].C.filtros.length && firme(dan[0])) : !firme(dan[0]))) return moverse(Q, c, { lugar: l, abierto });
  const mejor = dan[0];
  if (!mejor || (mejor.tipo === 'tabla' && mejor.C.cubre < .5) || mejor.p < .5) { const b = await respaldo(Q, c, dan, vuelta); if (b) return b; }
  if (!mejor) return noSe(Q, c, dan);
  return cerrar(mejor, Q, c, { muestra, dan });
}

async function seguimiento(Q, c, R, mueve) {
  const q = Q.q, U = Q.toks.filter(t => !t.relleno && !t.mover), nucleo = U.filter(t => !t.vacia && !t.niega && !/^[yoe]$/.test(t.t) && !LIGA.test(t.t)), propio = new Set([...R.r[conv.clave] ? R.r[conv.clave].toks : []]), sueltas = nucleo.filter(t => !propio.has(t)), nombrado = R.lista.find(x => x.nombrada && x.k !== 'general' && x.k !== conv.clave && !(x.k === 'facilidades' && x.toks.size === 1 && conv.clave !== 'dossieres') && (x.propias.size || /^(?:y |e )?en (?:el |la |los |las )?/.test(q) || sueltas.every(t => x.toks.has(t)) && !(A[conv.clave] && A[conv.clave].listo && sueltas.every(t => A[conv.clave].listo.vocab.has(t.r)))));
  const arranca = SIGUE.test(q), y = /^(?:y|e)\b/.test(q), corta = nucleo.length <= 4, ref = referido(Q);
  if (COMO.test(q) && nucleo.filter(t => !/^(calcul|significa|signific|formul|criteri|mid|obtien|sac|defin)/.test(t.r)).length === 0 && conv.cifra) { const x = conv.cifra; return vestir({ html: `<p class="as-d">${h(x.como || 'Ese indicador no trae escrita su regla de cálculo.')}</p>`, destino: x.destino }, A[conv.clave] && A[conv.clave].listo); }
  const qu = q.match(/^(?:y )?(?:quit\w*|sac\w*|elimin\w*|borr\w*)(?: el filtro)?(?: (?:lo|el|la|los|las))?(?: de(?:l| la| los| las)?)? (.+)$/);
  if (qu && conv.C) { const Y = conv.C.X, C1 = compilar(Y, leer(qu[1], Q.hoy)), ks = new Set([...C1.filtros.map(x => x.k), ...C1.pide]), fs = conv.C.filtros.filter(x => !ks.has(x.k)); if (fs.length < conv.C.filtros.length) return cerrar({ tipo: 'tabla', a: Y.a, C: { ...conv.C, filtros: fs, no: [], corr: [], notas: [] } }, Q, c, { mueve }); }
  if (!arranca && !ref && !mueve) return null;
  const C0 = conv.C || (!Q.fechas.length && !Q.codigos.length && conv.C2) || null, X = C0 && C0.X;
  if (ref && X) {   // «las garantías de ese proveedor»
    const q2 = Q.q.replace(ref.dicho, ` ${plano(ref.v)} `), Q2 = leer(q2, Q.hoy), otra = nombrado || R.lista.find(x => x.p >= .5 && x.k !== conv.clave && x.k !== 'general');
    const a = await area(otra ? otra.k : conv.clave, c); if (!a) return null;
    const dan = a.tablas.map(Y => compilar(Y, Q2, { area: otra ? otra.toks : new Set() })).sort((p, s) => s.puntos - p.puntos); let C = dan[0];
    if (!otra) { const C1 = compilar(X, leer(Q.q.replace(ref.dicho, ' '), Q.hoy)); C = { ...C1, filtros: [...C1.filtros.filter(x => x.k !== ref.k), { k: ref.k, op: 'en', vs: new Set([ref.v]), partes: [[ref.v]], i: 0 }] }; C.op = C.op === 'extremo' ? C.op : C1.cuenta ? 'contar' : C.agrupa ? C.op : 'listar'; C.pide = []; }
    if (C) { C.notas = [`${may(ref.nombre)}: ${ref.v}, de la respuesta anterior.`]; return cerrar({ tipo: 'tabla', a, C }, Q, c, { mueve }); }
  }
  const c0 = conv.q && !Q.codigos.length && !Q.fechas.length && /\b(?:que|cuant\w+|cuando|quien|donde|como|cual)\b/.test(q) && nucleo.length && leer(conv.q, Q.hoy).codigos[0];
  if (y && corta && c0 && !conv.nueva && (!conv.C || nombrado)) return resolver(`${q.replace(/^(?:y|e) /, '')} ${/falta/.test(q) ? 'a' : 'de'} ${c0.cod}`, c, 1);
  if (nombrado) {   // «¿y en garantías?»: la misma condición en otro tablero
    if (!y || !X || !conv.C) return (X && conv.C) || !y ? null : resolver(reescribir(Q), c, 1);
    const resto = nucleo.filter(t => !nombrado.toks.has(t)); if (resto.length > 2) return null;
    const a = await area(nombrado.k, c); if (!a) return null;
    const vs = C0.filtros.filter(x => x.op === 'en' && x.vs.size <= 3).flatMap(x => [...x.vs]), q2 = `${vs.join(' y ')} ${resto.map(t => t.t).join(' ')}`.trim(); if (!vs.length) return null;
    const C = a.tablas.map(Y => { const C1 = compilar(Y, leer(q2, Q.hoy)); return C1; }).sort((p, s) => s.cubre - p.cubre)[0]; if (!C || C.cubre < .6) return null;
    C.op = C0.op === 'contar' ? 'contar' : C.op; return cerrar({ tipo: 'tabla', a, C }, Q, c, { mueve });
  }
  if (X && corta) {
    const C1 = compilar(X, Q), algo = C1.filtros.length || C1.agrupa || C1.ordenada || C1.distintos || C1.pide.length || C1.op !== 'listar' || C1.limite || /\b(cuales|quienes|liste\w*|muestre\w*|detalle)\b/.test(q);
    const otraTabla = C1.nombrada ? null : (A[conv.clave].listo ? A[conv.clave].listo.tablas : []).filter(Y => Y !== X).map(Y => compilar(Y, Q)).find(z => z.nombrada && z.cubre >= .95 && z.puntos > C1.puntos);
    const completo = !y && C1.nombrada && C1.filtros.length;   // «las garantías abiertas de M4» es una pregunta entera, no un seguimiento
    if (algo && (conv.C || !C1.filtros.length) && C1.cubre >= .6 && !completo && !otraTabla && !(C1.no.length && !y)) return cerrar({ tipo: 'tabla', a: X.a, C: fusionar(C0, C1, Q) }, Q, c, { mueve });
    if (!nucleo.length && algo) return cerrar({ tipo: 'tabla', a: X.a, C: fusionar(C0, C1, Q) }, Q, c, { mueve });
  }
  if (y && corta && !conv.nueva) { const q2 = reescribir(Q); if (q2) return resolver(q2, c, 1); }
  return null;
}

// ¿La respuesta de un área menciona el código o la fecha por la que se preguntó?
const trae = (plan, z) => { const p = claveDe(plan), k = claveDe(z.cod); return p.includes(k) || p.includes(claveDe(z.dicho)) || (z.clase === 'modulo' && (p.includes('modulo' + k.slice(1)) || new RegExp(`\\bm${k.slice(1)}\\b`).test(plan))) || (z.clase === 'loc' && (/\d/.test(k) ? p.includes(k.replace(/^\D+/, '')) : /centauros|ep1/.test(p))) || (z.clase === 'taladro' && p.includes(k.replace(/\D/g, ''))); };
const traeFecha = (plan, f) => [f.texto, f.dicho].some(x => x && plan.includes(plano(x))) || /\b\d{1,2} (?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)|\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)|\b(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic) \d\d|proxim|ultim|\bhoy\b|\b20\d\d\b/.test(plan);
// ¿La mayor parte de lo que se preguntó no existe ni en el tablero ni en lo que respondió? Entonces respondió a otra cosa.
function ajenas(a, Q, r) {
  if (a.clave === 'general' || Q.nombrado || Q.codigos.length) return false;
  const plan = plano(r.texto || quita(r.html || '')), n = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && t.r.length > 3 && !(t.t in OPS)), sin = SIN || {};
  const no = n.filter(t => !PISTA.has(t.r) && !plan.includes(t.r.slice(0, 5)) && !ADJ.some(x => x[0].test(t.r)) && !(sin[a.clave] || []).some(l => l.includes(t.r)) && !a.tablas.some(X => X.palabras.has(t.r) || X.unicas.has(t.r) || [...X.frases.values()].some(l => l.some(f => f.rs.some(w => w === t.r || parecido(t.r, w) > 0)))));
  return no.length >= 2 && no.length >= n.length / 2;
}
async function cerrar(x, Q, c, { muestra, mueve, dan = [], fila } = {}) {
  let r; const a = x.a, notas = [];
  if (x.tipo === 'especial') {
    try { r = await x.e.responde(x.q || Q.crudo, x.t); } catch (e) { console.warn(`Asistente: ${a.clave}, ${x.e.id}: ${e.message}`); r = null; }
    if (!r) { const sig = dan.filter(y => y !== x && y.e !== x.e); if (sig.length) return cerrar(sig[0], Q, c, { muestra, mueve, dan: sig }); return noSe(Q, c, dan); }
    if (typeof r === 'string') r = { texto: r };
    if (dan.length && !r.sinDatos && ajenas(a, Q, r)) { const sig = dan.filter(y => y !== x && y.tipo !== 'especial'); return sig.length ? cerrar(sig[0], Q, c, { muestra, mueve, dan: sig }) : noSe(Q, c, dan); }
    const plan = plano(r.texto || quita(r.html || '')), sinCod = Q.codigos.filter(z => !trae(plan, z)), sinFec = r.sinDatos ? [] : Q.fechas.filter(f => !traeFecha(plan, f));
    if (sinCod.length || sinFec.length) { const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .9 && !y.C.no.length && y.C.filtros.length); if (T) return cerrar(T, Q, c, { muestra, mueve, dan }); }
    // Un «no tiene…» del área solo cede ante una consulta que entendió todo y sí trae lo pedido.
    if (r.sinDatos && !r.privado && x.p < 1.3) { const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .97 && !y.C.no.length && y.C.filtros.length && Q.codigos.every(z => trae(plano(notaDe(y.C)), z)) && filasDe(y.C).some(f => y.C.pide.every(k => !vacio(y.C.X.val(f, k))))); if (T) return cerrar(T, Q, c, { muestra, mueve, dan }); }
    conv = { clave: a.clave, q: Q.crudo, C: null, filas: null, r };
    // La misma pregunta como consulta de tabla, para poder seguir con «¿y en M4?».
    const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .97 && !y.C.no.length); if (T && r.seguir !== false) { const n = filasDe(T.C).length; if (n === r.valor || n === r.filas) { conv.C = T.C; conv.filas = filasDe(T.C); } else conv.C2 = T.C; }
    const om = [...new Set([...deOtro(a, Q), ...Q.toks.filter(t => t.tipo === 'pal' && decisiva(t) && !a.sabe.has(t.r) && !((SIN || {})[a.clave] || []).some(l => l.includes(t.r)))])].filter(t => !plano(r.texto || quita(r.html || '')).includes(t.r.slice(0, 5))).map(t => `«${t.t}»`).concat([...sinCod, ...sinFec].map(z => `«${z.dicho}»`)), nota = om.length ? `<p class="as-no">${ico('alerta')}<span>No tuve en cuenta ${h(rayar([...new Set(om)]))}.</span></p>` : '';
    const manda = r.mover || (typeof x.e.orden === 'function' ? seguro(() => x.e.orden(Q.plana, x.t), false) : x.e.orden) || IMPERA.test(Q.q);
    if (manda && r.destino && !mueve && await irSiPuede(r, c)) r.fue = true;
    return vestir({ sugerencias: otras(dan, x, Q), ...r }, a, { nota });
  }
  if (x.tipo === 'cifra') {
    const k = x.x, como = COMO.test(Q.q); r = { valor: k.valor, destino: k.destino, texto: undefined, html: `<p class="as-d">${como && k.como ? h(k.como) : h(k.texto || `${may(k.nombres[0])}: ${typeof k.valor === 'number' ? num(k.valor, 1) : k.valor}.`)}</p>${como && k.como && k.texto ? `<p>${h(k.texto)}</p>` : ''}` };
    if (x.resto.length) notas.push(`<p class="as-no">${ico('alerta')}<span>No entendí ${h(rayar(x.resto.map(t => `«${t.t}»`)))}: la respuesta no lo tiene en cuenta.</span></p>`);
    const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .97 && !y.C.no.length);
    conv = { clave: a.clave, q: Q.crudo, C: T ? T.C : null, cifra: k, r, filas: T ? filasDe(T.C) : null };
    return vestir({ ...r, sugerencias: [...(k.como && !como ? ['¿Cómo se calcula?'] : []), ...(T ? ['¿Cuáles son?'] : []), ...otras(dan, x, Q)] }, a, { nota: notas.join('') });
  }
  if (!fila && dan.length && x.C.no.length && x.C.cubre < .6 && !x.C.nombrada && !Q.nombrado) return noSe(Q, c, dan);
  if (!fila && x.C.no.some(t => t.tipo === 'pal' || t.tipo === 'cod') && !x.C.filtros.length && !x.C.agrupa) return noSe(Q, c, dan.length ? dan : [x], x);
  const faltan = fila ? [] : x.C.no.filter(t => Q.toks.includes(t) && decisiva(t)); if (faltan.length) return noSepara(x, faltan, Q, c);
  let C = x.C; if (fila) C = { ...C, filtros: C.filtros.filter(f => !f.solo), op: 'listar', agrupa: false, distintos: '', pide: [], no: [], corr: [] };
  const C2 = fila ? { ...C, X: Object.assign(Object.create(C.X), { filas: [fila] }), filtros: [] } : C;
  r = contestar(C2, Q);
  conv = { clave: a.clave, q: Q.crudo, C, r, filas: r.lista || (fila ? conv.filas : filasDe(C)), fila: r.fila || fila || null };
  const v = vestir({ ...r, sugerencias: [...(r.sugerencias || []), ...otras(dan, x, Q)] }, a, { nota: notaDe(C2) + (fila ? '' : notaDestino(C2, r)) });
  if (mueve || IMPERA.test(Q.q) || (muestra && !angosta() && C.filtros.length && C.X.T.verEn)) { if (await irSiPuede(v, c)) v.fue = true; }
  return v;
}
// Una palabra que hacía de filtro («de hitachi», «en pintura») y no se pudo aplicar: cambia el resultado, así que no se da la cantidad como respuesta.
const PREP = /^(?:de|del|en|con|para|por|a|al|la|el|los|las|sin|y|o)$/;
const decisiva = t => (t.tipo === 'pal' || t.tipo === 'cod') && !t.vacia && !t.niega && !(t.t in OPS) && t.t.length > 2 && !COMUN.test(t.r) && !ADJ.some(x => x[0].test(t.r)) && PREP.test(t.antes || '');
async function noSepara(x, faltan, Q, c, { mueve } = {}) {
  const a = x.a, T = x.C.X.T, dicho = rayar(faltan.map(t => `«${t.t}»`)), C = { ...x.C, no: x.C.no.filter(t => !faltan.includes(t)) }, n = filasDe(C).length, d = destinoDe(C), es = C.filtros.map(f => entiende(C.X, f)), sug = [];
  for (const k of ['asistencias', 'garantias', 'tracking', 'estaciones', 'qa']) if (k !== a.clave && sug.length < 3 && faltan.length === 1) { const z = (await buscar(k, faltan[0].t, c))[0]; if (z) sug.push({ q: `${z.varios} de ${faltan[0].t}`, t: `${may(z.varios)} de ${may(faltan[0].t)}: ${num(z.n)}` }); }
  conv = { clave: a.clave, q: Q.crudo, C, r: {}, filas: filasDe(C), fila: null };
  return vestir({ html: `<p class="as-d">${dicho} no figura en ${h(a.nombre)}: no puedo separar ${h(T.varios)} por eso.</p><p>Sin esa condición hay <b>${h(cuantas(n, T))}</b>${es.length ? ` (${h(es.join(' · '))})` : ''}.</p>`, sinDatos: true, sinAplicar: faltan.map(t => t.t), destino: d, verTexto: n === 1 ? 'Verla en el tablero' : `Ver ${fem(T) ? 'las' : 'los'} ${num(n)}`, sugerencias: sug }, a);
}
const irSiPuede = async (r, c) => { if (!r.destino || !c.S || !c.ir) return false; return intento(() => ejecutar(r.destino, c), false); };
// Otra lectura casi tan buena en otro tablero: se ofrece, no se calla.
function otras(dan, x, Q) {
  const z = dan.find(y => y.a.clave !== x.a.clave && y.a.clave !== 'general' && y.p >= x.p - .06 && y.p >= .85 && !(y.tipo === 'tabla' && y.C.no.length));
  return z ? [{ q: `${Q.crudo.replace(/[?¿.]/g, '')} en ${z.a.nombre}`, t: `Lo mismo en ${z.a.nombre}` }] : [];
}

// Va al lugar pedido y lo cuenta en una frase.
async function moverse(Q, c, { solo, seccion, lugar: l, mejor, tabla, nombrado, abierto }) {
  const app = !!(c.S && c.ir), hacer = async (d, texto, a, x = {}) => { const ok = app ? await intento(() => ejecutar(d, c), false) : true; conv = x.C ? { clave: a.clave, q: Q.crudo, C: x.C, filas: filasDe(x.C), r: x.r || {} } : { clave: a ? a.clave : '', q: '', nueva: true, r: {} }; return vestir({ ...di(ok ? texto : `No pude abrir ${dondeEs(d)}.`), destino: d, ...x.r, html: `<p class="as-d">${h(ok ? texto : `No pude abrir ${dondeEs(d)}.`)}</p>${x.html || ''}`, hecho: true, accion: 'ir' }, a, { nota: x.nota || '' }); };
  if (solo) { const a = await area(solo.k, c), d = { sec: tableroDe(solo.k).seccion, tab: solo.k }; return hacer(d, `Abrí ${dondeEs(d)}.`, a, {}); }
  if (l && l.x.ir && l.hit === l.de && !l.resto.length) return hacer(completa(l.x.ir), `Abrí ${dondeEs(completa(l.x.ir))}: ${min(l.x.texto || l.x.nombres[0])}.`, l.a);
  if (seccion) { const d = { sec: seccion.clave, tab: seccion.tableros[0].clave }; return hacer(d, `Abrí ${dondeEs(d)}.`, await area(deTab(d.tab), c)); }
  if (mejor && mejor.tipo === 'especial' && mejor.p >= .85) { const r = await cerrar(mejor, Q, c, { dan: [mejor] }); if (r.destino && await irSiPuede(r, c)) r.fue = true; return r; }
  if (tabla && tabla.C.filtros.length && tabla.C.cubre >= .6 && !(l && l.p > tabla.p + .1 && l.hit === l.de)) {
    const C = tabla.C, a = tabla.a, r = contestar(C, Q), d = r.destino || destinoArea(a); r.hecho = true;
    return hacer(d, `Abrí ${dondeEs(d)}: ${cuantas(r.C ? filasDe(C).length : r.filas, C.X.T)}.`, a, { C, r: { valor: r.valor, filas: r.filas }, nota: notaDe(C) + (C.X.T.verEn ? '' : `<p class="as-ent">${ico('info')}<span>Esa pantalla no recibe filtros desde aquí: la lista está en esta respuesta.</span></p>`), html: C.X.T.verEn ? '' : r.html });
  }
  // Lo que se ve en la pantalla (o en la del tablero nombrado): pestaña, filtro, tarjeta.
  if (app) {
    const enA = nombrado && nombrado.k !== deTab(c.S.tab) ? nombrado.k : '', rs = Q.toks.filter(t => !t.vacia && !(nombrado && nombrado.toks.has(t))).map(t => t.tipo === 'cod' ? raices(t.cod) : [t.r]).flat();
    if (enA) await ejecutar({ sec: tableroDe(enA).seccion, tab: enA }, c);
    const e = ctxDe(c, c.S.tab), z = enPantalla(rs, e); if (z) { if (!enA) historial.push(foto(c.S)); z.hacer(); if (angosta()) cerrarPanel(c); return vestir({ ...di(`${z.que} «${z.texto}» en ${dondeEs(c.S)}.`), destino: { sec: c.S.sec, tab: c.S.tab }, accion: 'ir', hecho: true }); }
    if (enA) return vestir({ ...di(`Abrí ${dondeEs(c.S)}, pero no encontré ${rs.length ? `«${Q.toks.filter(t => !t.vacia && !nombrado.toks.has(t)).map(t => t.t).join(' ')}»` : 'ese lugar'} allí.`), destino: { sec: c.S.sec, tab: c.S.tab }, accion: 'ir', hecho: true });
  }
  if (l && l.x.ir && l.p >= .8) return hacer(completa(l.x.ir), `Abrí ${dondeEs(completa(l.x.ir))}: ${min(l.x.texto || l.x.nombres[0])}.`, l.a, { nota: l.resto.length ? `<p class="as-no">${ico('alerta')}<span>No entendí ${h(rayar(l.resto.map(t => `«${t.t}»`)))}.</span></p>` : '' });
  if (nombrado) { const a = await area(nombrado.k, c), d = destinoArea(a); return hacer(d, `Abrí ${dondeEs(d)}.`, a); }
  if (mejor && mejor.p >= .7) return cerrar(mejor, Q, c, { dan: [mejor], mueve: true });
  return noSe(Q, c, mejor ? [mejor] : []);
}

// --- Respaldo: el buscador de la portada, para lo que ya resuelve bien --------------------------------------
let cargaB = null, traza = [];
const trazar = dan => dan.slice(0, 5).map(x => `${x.a.clave}/${x.tipo === 'especial' ? x.e.id : x.tipo === 'cifra' ? 'cifra ' + x.x.id : x.C.X.T.id + ' ' + x.C.op + ' c' + x.C.cubre.toFixed(2)} ${x.p.toFixed(2)}`);
function buscador() {
  const B = typeof window !== 'undefined' && window.ATIP_ASK; if (!B) return null;
  if (cargaB) return cargaB;
  if (!SIN_BASE) return cargaB = B.load().then(() => B);
  // En modo de prueba (?sinbase=1, ?sim=1) no sale ninguna petición a la base: el buscador trabaja solo con el archivo publicado.
  const real = window.fetch; window.fetch = (u, o) => new URL(typeof u === 'string' ? u : u.url, location.href).origin === location.origin ? real(u, o) : Promise.reject(new Error('sin base'));
  return cargaB = B.load().then(() => B).finally(() => { window.fetch = real; });
}
const NO_SIRVE = /No entend[ií] la pregunta|No es una pregunta que reconozca|No encontr[eé]/;
async function respaldo(Q, c, dan, vuelta) {
  if (!Q.toks.some(t => !t.vacia && (t.tipo !== 'pal' || t.r.length > 3))) return null;
  let B; try { B = await buscador(); } catch (e) { return null; } if (!B) return null;
  let html = ''; try { html = B.responder(Q.crudo) || ''; } catch (e) { return null; }
  if (!html || NO_SIRVE.test(html)) return null;
  const m = html.match(/href="([^"#]+\.html)"/), t = m && TABLEROS.find(x => x.href && decodeURIComponent(x.href) === decodeURIComponent(m[1]));
  // Todas las palabras importantes deben aparecer en lo que respondió; si no, sería una respuesta a otra cosa.
  const plan = plano(quita(html)), falta = Q.toks.filter(x => !x.vacia && x.tipo === 'pal' && x.r.length > 3 && !(x.t in OPS) && !PISTA.has(x.r) && !plan.includes(x.r.slice(0, 5))); if (falta.length) return null;
  conv = { clave: t ? t.clave : '', q: Q.crudo, C: null, r: {} };
  return vestir({ html: html.replace(/[\u{1F300}-\u{1FAFF}]\s?/gu, '').replace(/<a href="[^"#]+\.html">[^<]*<\/a>/g, ''), destino: t ? { sec: t.seccion, tab: t.clave } : null, fuente: { tablero: '', corte: '' }, respaldo: true });
}
function noSe(Q, c, dan, x) {
  if (x) { const n = [...new Set(x.C.no.map(t => t.t))], T = x.C.X.T, ks = x.a.m.ejemplos || []; return vestir({ html: `<p class="as-d">No encontré ${h(rayar(n.map(y => `«${y}»`)))} en ${h(x.a.nombre)}.</p><p>Hay ${h(cuantas(x.C.X.filas.length, T))}. Pruebe con otro nombre, o con un código o un proveedor.</p>`, sinDatos: true, valor: 0, sugerencias: ks.slice(0, 3), destino: destinoArea(x.a) }, x.a); }
  const cerca = [...new Map(dan.filter(x => x.a.clave !== 'general').map(x => [x.a.clave, x])).values()].slice(0, 2), ex = cerca.flatMap(x => (x.a.m.ejemplos || []).slice(0, 2)), quedo = Q.toks.filter(t => !t.vacia && !t.niega).map(t => t.t);
  const ejemplos = ex.length ? ex : sugerencias(c).slice(0, 4);
  return vestir({ html: `<p class="as-d">No tengo ese dato${quedo.length ? `: no encontré ${h(rayar(quedo.slice(0, 5).map(x => `«${x}»`)))} en los tableros` : ''}.</p>${ejemplos.length ? '<p>Lo más cercano que puedo responder:</p>' : ''}`, sinDatos: true, sugerencias: ejemplos, fuente: { tablero: '', corte: '' } });
}

// =====================================================================================================
// 9. Sugerencias y botones
// =====================================================================================================
const BASE = ['¿Qué puede hacer?', '¿De cuándo son los datos?', 'Todo sobre CASE-0580', '¿Dónde están los taladros?'];
export function sugerencias(c = {}) {
  const k = deTab((c.S && c.S.tab) || c.clave || 'inicio'), a = A[k] && A[k].listo, ex = (a && a.m.ejemplos) || (EJ[k] || []);
  if (!a && !EJ[k]) moduloDe(k).then(m => { if (m) EJ[k] = m.ejemplos || []; });
  return ex.length ? [...ex.slice(0, 7), '¿Qué puedo preguntar aquí?'] : BASE;
}
const EJ = {};
// Precarga sin bloquear: los módulos de área y el tablero abierto, al abrir el panel.
export async function calentar(c) { oir(c); estilo(); await sinonimosDe(); for (const [k, m] of await Promise.all(CLAVES.map(async k => [k, await moduloDe(k)]))) if (m) EJ[k] = m.ejemplos || []; const k = deTab((c.S && c.S.tab) || 'inicio'); await Promise.all([area(k, c), area('general', c)]); }
function estilo() { if (typeof document === 'undefined' || document.getElementById('css-asis')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.id = 'css-asis'; l.href = new URL('./asis.css', import.meta.url).href; document.head.appendChild(l); }
let oye = false;
function oir(c) {
  estilo(); if (c && c.S) CTX = c;
  if (oye || typeof document === 'undefined') return; oye = true;
  const actua = async el => {
    const { as, n, q } = el.dataset;
    if (as === 'mas') { const r = el.closest('.as-r'); el.previousElementSibling.querySelectorAll('.as-mas-f').forEach(x => { x.hidden = false; }); el.remove(); return r; }
    if (as === 'q' && CTX && CTX.preguntar) return CTX.preguntar(q);
    if (as === 'ir' && REG[n] && CTX) { const ok = await intento(() => ejecutar(REG[n], CTX), false); if (!ok && CTX.aviso) CTX.aviso('No se pudo abrir ese lugar.', true); }
  };
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-as]'); if (el) { e.preventDefault(); actua(el); } });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('tr[data-as]')) { e.preventDefault(); actua(e.target); } });
}
// Pasa una pregunta por todas las reglas de todas las áreas y devuelve las que fallan.
async function reglas(q, c) { const Q = leer(q), mal = []; for (const k of CLAVES) { const a = await area(k, c); if (a) for (const ab of [k, 'general']) { const t = paraArea(a, Q, c, ab, ''); for (const e of a.m.especiales || []) { try { e.puntaje(Q.plana, t); if (typeof e.orden === 'function') e.orden(Q.plana, t); } catch (x) { mal.push(`${k}/${e.id}: ${x.message} · «${q}»`); } } } } return mal; }
export const _prueba = { reglas, leer, compilar, area, contestar, get conv() { return conv; }, get traza() { return traza; }, historial };
