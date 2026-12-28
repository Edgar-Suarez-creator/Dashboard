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
//   Órdenes y consultas: las dos llevan la pantalla al lugar (`acompanar`). Una consulta no abre la ficha: la ofrece. Una orden sí. Es orden:
//         a) toda frase que empieza con un verbo de movimiento (VERBO: «lléveme a…», «filtre por…», «ir a hoy»; IMPERA: «zoom por semana», «despliegue todo»);
//         b) lo que el área marque: `orden: true` en un especial, `orden: (qn, t) => boolean` si depende de la frase, o `mover: true` en la respuesta.
//         En los tres casos el motor ejecuta el `destino` de la respuesta (sección, pestaña, estado `e`, filtro, ficha o ancla). El área nunca toca la pantalla.
//   t.abierto llega vacío cuando la pregunta trae palabras que el tablero abierto no conoce: así la respuesta no depende de dónde esté parada la persona.
//   Otras ayudas de `t`: preguntar(clave, q) → la respuesta de otro tablero (sin tocar la conversación); leer(q) y leerFecha(texto); dichos (tableros nombrados);
//         buscar(clave, q), consultar(clave, q) → filas; boton(destino, texto); pregunta(q, texto).
//   Lo que puede declarar una respuesta: `sujeto` (de quién habló, para «¿y su correo?»), `partes` (cifras de una doble), `seguir: false` (no se continúa),
//         `usa: ['palabra']` o `usa: true` (palabras de la pregunta que sí tuvo en cuenta aunque no las repita; también vale en el especial).
//         Un especial con id `doble` o `partes` responde las preguntas de varias partes de su tablero; con id `escribe`, los pedidos de edición: dice dónde se hacen, nunca los hace.
//   Consulta general: si la pregunta usa solo lo declarado en una tabla (nombre, campos y valores) y el especial del área no trae ese resultado, contesta la tabla.
//         `manda: true` en el especial o en su respuesta lo evita: úselo cuando el especial cuenta con más alcance que la tabla.
//   Los diccionarios que se consultan con palabras de la persona no heredan de Object («constructora» daría con Object.constructor).
//   Una prueba puede traer `antes: ['pregunta previa', …]` para comprobar una conversación.
import { h, ico, num } from '../util.js';
import { SECCIONES, TABLEROS, tableroDe } from '../secciones.js';
import { estadoTabla, elegir } from '../tabla.js';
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
  preservacion: 'preservacion preservar rutina transformador', asistencias: 'asistencia vendor ods visita tecnica contrato', dossieres: 'arrancar arranque dossier ac1 hc1 certificado exterior sistema subsistema', facilidades: 'arrancar arranque dossier facilidades ac1 hc1 certificado precomisionamiento comisionamiento precom smartcompletions completions',
  ida: 'ida integridad rbi rcm caracterizacion catalogacion', qa: 'qa tq visita ncr hallazgo conformidad aspecto calidad solicitud', garantias: 'garantia reclamo reclamacion bitacora', organigrama: 'organigrama personal trabaja trabajan ingeniero cargo coordinador coordina lider jefe reporta especialidad integrante',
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
const OPS = Object.create(null);   // se consulta con palabras del usuario: «constructor» no puede dar con lo propio de los objetos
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
const EQUIV = { vale: ['valor'], valen: ['valor'], valia: ['valor'], diner: ['valor'], cuesta: ['valor'], cuestan: ['valor'], costaron: ['valor'], valorizad: ['valor'], montos: ['valor'], falt: ['pendient', 'sin'], gastad: ['ejecutad', 'valor'], gast: ['ejecutad', 'valor'], pendient: ['abiert', 'falt'], termin: ['ejecutad', 'finalizad', 'cerrad', 'complet'], list: ['aprobad', 'complet'], solucionad: ['cerrad'], resuelt: ['cerrad'], activ: ['abiert', 'vigent'], plat: ['valor'], cost: ['valor'], cuest: ['valor'], val: ['valor'], preci: ['valor'], atrasad: ['vencid'], vencid: ['atrasad'], retrasad: ['atrasad', 'vencid'], demorad: ['atrasad', 'vencid'], locacion: ['ubicacion'], ubicacion: ['locacion'], cluster: ['locacion', 'ubicacion'], empres: ['proveedor', 'aliad'], fabricant: ['proveedor'], contratist: ['aliad', 'proveedor'], elementc: ['equip'], disciplin: ['especialidad'], especialidad: ['disciplin'], statu: ['estad'], elev: ['alt'] };
const PLATA = /^(?:plata|dinero|dineros|vale|valen|valia|valian|cuesta|cuestan|costaron|costo|valorizado|valorizada|montos)$/;   // sobre la palabra escrita: «plata» y «PLATE» tienen la misma raíz
Object.setPrototypeOf(EQUIV, null);
const VENCE = /venc|l[ií]mite|plan|requer|program|proyect|eta|fin|cierre/i;
const VERBOF = [[/^cerr|^cierr/, /cierre|cerrad/], [/^ejecut|^realiz|^hici/, /ejecuc|ejecutad|real/], [/^entreg/, /entreg/], [/^lleg/, /llega|eta\b/], [/^venc/, /venc|limite/], [/^program/, /program/], [/^envi/, /envi/], [/^aprob|^avalad/, /aprob|aval/], [/^abri|^abiert|^cread|^registr|^radic/, /apertura|creaci|registro|solicitud|radic/], [/^inici|^arranc|^empiez|^empez/, /inicio|arranque/], [/^termin|^finaliz/, /\bfin|termin|cierre/]];
const LIGA = /^(?:por|segun|cada)$/, UNI_FECHA = { __proto__: null, mes: 'mes', semana: 'semana', ano: 'anio', dia: 'dia' };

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
  const elegir = (i, dan0) => {
    // «cerradas por módulo»: «cerradas por» (quién cerró) no se come el «por» de otro campo.
    const sig1 = dan0.filter(f => !(f.tipo === 'campo' && f.rs.length > 1 && LIGA.test(f.rs[f.rs.length - 1]) && U[i + f.rs.length] && (X.frases.get(U[i + f.rs.length].r) || []).some(z => z.tipo === 'campo' && z.rs.length === 1))), dan = sig1.length ? sig1 : dan0;
    const n = Math.max(...dan.map(f => f.rs.length)); let l = dan.filter(f => f.rs.length === n); const d = Math.min(...l.map(f => f.d)); l = l.filter(f => f.d === d);
    const p = antesDe(i), ligado = p && (LIGA.test(p.t) || (p.t in OPS && !(/^(?:porcentaje|promedio|sumar|max|min)$/.test(OPS[p.t]) && l.some(f => f.tipo === 'tabla')))), previo = campoPrevio(i), val = l.filter(f => f.tipo === 'valor');
    const inquiere = /^(?:que|cual|cuales|cuantos|cuantas)$/.test(U[i].antes || '') || !!p && /^faltan?$/.test(p.t), campo = ((inquiere || ligado) && l.find(f => f.tipo === 'campo' && esCat(X.K.get(f.k)))) || l.find(f => f.tipo === 'campo'), si = l.find(f => f.tipo === 'si'), tabla = l.find(f => f.tipo === 'tabla');
    if (ligado && campo) return [{ tipo: 'campo', k: campo.k, n, d }];
    // «el módulo con menos plata»: lo que va antes de «más» o «menos» es el campo por el que se compara, aunque también sea un valor.
    if (campo && !tabla && esCat(X.K.get(campo.k)) && (inquiere || (/^(?:mas|menos|mayor|menor)$/.test((U.slice(i + n).find(x => !x.vacia && !x.verbo || /^(?:mas|menos)$/.test(x.t)) || {}).t || '') && /^(?:el|la|los|las)$/.test(U[i].antes || '')))) return [{ tipo: 'campo', k: campo.k, n, d }];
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
    if (t.clase === 'modulo' && !g.size) { const re = new RegExp(`\\bm(?:od(?:ulo)?)?[\\s.-]*0*${t.r.slice(1)}\\b`), vis = new Map(); for (const [, k, v] of X.cods) { const kv = k + '|' + v; if (!vis.has(kv)) { vis.set(kv, 1); if (re.test(plano(v))) pon(k, v, 0); } } }   // «M5» como palabra: no dentro de «EP-1341 (Ítem 5)»
    else if (t.clase !== 'modulo') { const nums = t.clase === 'taladro' ? t.r.replace(/\D/g, '') : ''; for (const [cl, k, v] of X.cods) { if (claves.some(c => { const p = cl.indexOf(c); return p >= 0 && !/\d/.test(cl[p + c.length] || '') && (!/^\d/.test(c) || !/\d/.test(cl[p - 1] || '')); }) || (nums && cl.includes(nums) && /taladro|rig|equipo/i.test(X.K.get(k).nombre))) pon(k, v, 0); } }
    const previo = campoPrevio(i), orden = X.campos.map(c => c.k);
    return [...g.values()].sort((a, b) => (b.k === previo) - (a.k === previo) || (b.ex > 0) - (a.ex > 0) || (X.K.get(b.k).tipo === 'cat') - (X.K.get(a.k).tipo === 'cat') || orden.indexOf(a.k) - orden.indexOf(b.k)).map(o => ({ k: o.k, vs: [...o.vs] }));
  };
  let dudas = 0;
  const equivale = (t, i) => {
    dudas++;
    const eq = (EQUIV[t.r] || []).map(r => (X.frases.get(r) || []).filter(f => f.rs.length === 1 && (!/^gast/.test(t.r) && !PLATA.test(t.t) || (f.tipo === 'campo' && X.K.get(f.k).tipo === 'num')))).find(l => l.length);
    if (!eq) { const k = PLATA.test(t.t) && X.campos.find(c => c.tipo === 'num' && /valor|costo|precio|monto/.test(plano(c.nombre))); if (!k) return false; piezas.push({ tipo: 'campo', k: k.k, i, n: 1, d: 0 }); gasta(i, 1, .85); return true; }
    const p = elegir(i, eq.map(f => ({ ...f, d: 0 })))[0]; if (!p) return false;
    piezas.push({ ...p, i, neg: t.neg }); gasta(i, 1, .85); if (p.tipo === 'valor') corr.push([t.t, p.alts[0].si ? X.K.get(p.alts[0].k).nombre : p.alts[0].vs[0]]); return true;
  };
  const conFecha = Q.fechas.length > 0 || U.some((t, i) => UNI_FECHA[t.r]) || /\bcuando\b|\bque fecha\b/.test(Q.q);
  const deVerbo = (t, i) => {
    const tr = L.troncoDe(t.verbo.inf), de = s => raices(s).some(r => r.startsWith(tr)), fe = X.campos.find(c => c.tipo === 'fecha' && [c.nombre, ...(c.sinonimos || [])].some(de)) || (() => { const v = VERBOF.find(z => z[0].test(t.r)); return v && X.campos.find(c => c.tipo === 'fecha' && v[1].test(plano(c.nombre))); })();
    dudas++; if (conFecha) return fe ? { tipo: 'campo', k: fe.k } : null;
    const si = X.campos.find(c => c.tipo === 'si' && [c.nombre, ...(c.sinonimos || [])].some(s => raices(s)[0] && raices(s)[0].startsWith(tr))); if (si) return { tipo: 'valor', alts: [{ k: si.k, si: true }] };
    for (const c of X.campos) if (c.tipo === 'cat' && X.vals.get(c.k).size < 15) { const vs = [...X.vals.get(c.k).keys()].filter(v => { const r = raices(v); return r[0] && r[0].startsWith(tr) && /(?:ad|id|t|cion)$/.test(r[0]); }); if (vs.length) return { tipo: 'valor', alts: [{ k: c.k, vs }] }; }
    return null;
  };
  // Un valor escrito tal cual que se lee como otra cosa: «181-365 días», «semáforo esta semana», «día de la semana lunes».
  const alPie = i => {
    const previo = campoPrevio(i), raro = t => t.tipo === 'fecha' || t.tipo === 'comp' || t.tipo === 'num' || /\d-\d/.test(t.t); if (!raro(U[i])) return null;
    for (let n = Math.min(4, U.length - i); n > 0; n--) { const s = claveDe(Q.toks.slice(U[i].i, U[i + n - 1].i + 1).map(t => t.dicho || (t.ref && t.ref.dicho) || t.t).join('')), l = (X.claves.get(s) || []).filter(x => x.k === previo || (!previo && n > 1 && X.K.get(x.k).tipo === 'cat')); if (l.length && (previo || /\D/.test(s))) return { tipo: 'valor', alts: [{ k: l[0].k, vs: l.filter(x => x.k === l[0].k).map(x => x.v) }], n, d: 0 }; }
    return null;
  };
  for (let i = 0; i < U.length;) {
    const t = U[i];
    { const p = alPie(i); if (p) { piezas.push({ ...p, i, neg: t.neg }); gasta(i, p.n); i += p.n; continue; } }
    if (extra.propias && extra.propias.has(t) && !(/^(?:que|cual|cuales|cuantos|cuantas)$/.test(t.antes || '') && U.some(x => x.tipo === 'comp' || x.niega || /^(?:mas|menos|mayoria|minoria)$/.test(x.t)) && frasesEn(i).some(f => f.tipo === 'campo' && esCat(X.K.get(f.k)))) && !frasesEn(i).some(f => f.tipo === 'tabla' || f.rs.length > 1 || (f.tipo === 'campo' && antesDe(i) && LIGA.test(antesDe(i).t)))) { usado.set(t, 1); i++; continue; }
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
    if (t.tipo === 'num') { const a = antesDe(i), b = U[i + 1]; const lim = t.n > 0 && t.n <= 100 && Number.isInteger(t.n) && ((b && (/^(mas|menos)$/.test(b.t) || b.t in OPS)) || /^(los|las|top|estos|estas)$/.test(t.antes) || (b && t.n > 1 && /^(?:muestre\w*|deme|dame|liste\w*|ver|vea|quiero|necesito)$/.test(t.antes) && (X.frases.get(b.r) || []).some(f => f.tipo === 'tabla')) || (b && b.tipo === 'pal' && !/^(dia|mes|semana|ano|hora|metro|kva|hp|pulgada)$/.test(b.r) && t.antes !== 'los' && i < 2 && U.some(x => /^(mas|menos)$/.test(x.t) || /^(max|min|reciente|antiguo)$/.test(OPS[x.t]))) || (a && (a.t === 'top' || /^(primer|ultim|mayor|menor|peor|mejor)/.test(a.t))));
      if (lim) { piezas.push({ tipo: 'limite', n: 1, v: t.n, i }); usado.set(t, .5); i++; continue; } }
    // «plata», «vale», «cuesta»: el valor, nunca «PLATE» ni «PLATAFORMA».
    if (PLATA.test(t.t) && !frasesEn(i).some(f => f.rs.length > 1)) { const fc = frasesEn(i).find(f => f.tipo === 'campo' && X.K.get(f.k).tipo === 'num'); if (fc) { piezas.push({ tipo: 'campo', k: fc.k, i, n: 1, d: 0 }); gasta(i, 1); i++; continue; } if (equivale(t, i)) { i++; continue; } if (/^(?:plata|dinero|dineros|montos)$/.test(t.t)) { no.push(t); i++; continue; } }
    let dan = frasesEn(i), max = dan.length ? Math.max(...dan.map(f => f.rs.length)) : 0;
    const masAntes = antesDe(i) && /^(mas|menos)$/.test(antesDe(i).t) && ADJ.find(x => x[0].test(t.r));
    if (masAntes && t.t in OPS && max < 2) { piezas.push({ tipo: 'adj', j: masAntes, i, n: 1, inv: antesDe(i).t === 'menos' }); usado.set(t, .8); i++; continue; }
    // «con más diferencia», «menos de 9 de diferencia»: ahí es el campo que se llama así.
    if (t.t in OPS && max && dan.some(f => f.tipo === 'campo' && X.K.get(f.k).tipo === 'num') && antesDe(i) && (/^(?:mas|menos)$/.test(antesDe(i).t) || antesDe(i).tipo === 'comp' || /^(?:max|min|promedio|sumar)$/.test(OPS[antesDe(i).t]))) { const f = dan.find(f => f.tipo === 'campo' && X.K.get(f.k).tipo === 'num'); piezas.push({ tipo: 'campo', k: f.k, i, n: f.rs.length, d: 0 }); gasta(i, f.rs.length); i += f.rs.length; continue; }
    if (t.t in OPS && max < 2 && !(OPS[t.t] === 'reciente' && dan.some(f => f.tipo !== 'tabla'))) { piezas.push({ tipo: 'op', op: OPS[t.t], i, n: 1, neg: t.neg }); usado.set(t, .5); i++; continue; }
    if (t.t === 'top') { usado.set(t, .5); i++; continue; }
    // «a cuántas les falta la fecha de entrega»: lo que falta es el dato.
    if (/^faltan?$/.test(t.t) && U[i + 1] && frasesEn(i + 1).some(f => f.tipo === 'campo') && max < 2) { usado.set(t, 1); i++; continue; }
    if (/^(?:mayoria|minoria)$/.test(t.t)) { piezas.push({ tipo: 'op', op: t.t, i, n: 1 }); usado.set(t, .5); i++; continue; }
    if (dan.length && !(t.vacia && max < 2 && !dan.some(f => f.tipo === 'valor' || f.tipo === 'tabla' || f.tipo === 'campo'))) { const p = elegir(i, dan)[0]; if (p) { piezas.push({ ...p, i, neg: t.neg }); gasta(i, p.n); i += p.n; continue; } }
    if (t.vacia) { i++; continue; }
    if (UNI_FECHA[t.r] && (antesDe(i) && LIGA.test(antesDe(i).t) || /^(?:que|cual|cada)$/.test(t.antes) && !dan.length || dan.length === 0 && U[i + 1] && /^(?:mas|menos)$/.test(U[i + 1].t))) { piezas.push({ tipo: 'unidad', u: UNI_FECHA[t.r], i, n: 1 }); usado.set(t, 1); i++; continue; }
    if (antesDe(i) && /^(mas|menos)$/.test(antesDe(i).t)) { const j = ADJ.find(x => x[0].test(t.r)); if (j) { piezas.push({ tipo: 'adj', j, i, n: 1, inv: antesDe(i).t === 'menos' }); usado.set(t, .8); i++; continue; } }
    // Un verbo de estado («se cerraron», «aprobó», «vencieron»): la fecha con ese nombre si la pregunta trae una; si no, el valor o el sí/no que se dice igual.
    if (t.verbo && t.verbo.estado && !X.palabras.has(t.r)) { const p = deVerbo(t, i); if (p) { piezas.push({ ...p, i, n: 1, d: 0, neg: t.neg }); gasta(i, 1, .95); } else usado.set(t, .6); i++; continue; }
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
      const largo = Math.min(...alts[0].vs.slice(0, 20).map(v => raices(v).length)); piezas.push({ tipo: 'valor', alts, i, n, d: como ? 1 : 0, parcial: true, neg: t.neg }); gasta(i, n, (como ? .8 : .95) - (largo > 4 * n ? .3 : 0) - (t.neg && X.K.get(alts[0].k).tipo === 'texto' ? .3 : 0)); i += n; continue;
    }
    if (t.r === 'fech') { const k = T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { piezas.push({ tipo: 'campo', k, i, n: 1, d: 0 }); gasta(i, 1); i++; continue; } }
    if (X.unicas.get(t.r)) { dudas++; piezas.push({ tipo: X.K.get(X.unicas.get(t.r)).tipo === 'si' ? 'si' : 'campo', k: X.unicas.get(t.r), i, n: 1, d: 0, neg: t.neg }); gasta(i, 1, .9); i++; continue; }
    if (equivale(t, i)) { i++; continue; }
    if (/^vencid|^atrasad|^retrasad|^demorad/.test(t.r) && !Q.fechas.length) { const c = X.campos.find(x => x.tipo === 'fecha' && VENCE.test(x.nombre + ' ' + (x.sinonimos || []).join(' '))); if (c) { piezas.push({ tipo: 'fecha', ref: { desde: '', hasta: sumaDias(Q.hoy, -1), texto: 'antes de hoy' }, k: c.k, i, n: 1 }); usado.set(t, .7); i++; continue; } }
    no.push(t); i++;
  }
  // Lo que no es campo ni valor se busca en el texto completo de las filas (descripciones, notas).
  const libres = no.filter(t => t.tipo === 'pal' && t.r.length > 3 && !PLATA.test(t.t) && !(extra.area && extra.area.has(t)));
  if (libres.length && X.filas.length) for (const t of libres) if (X.filas.some(f => X.texto(f).includes(t.r))) { piezas.push({ tipo: 'libre', ps: [t.r], txt: t.t, i: U.indexOf(t), n: 1, neg: t.neg }); usado.set(t, .55); no.splice(no.indexOf(t), 1); }
  piezas.sort((a, b) => a.i - b.i);
  dudas += corr.length + piezas.filter(p => p.tipo === 'libre' || (p.tipo === 'valor' && !p.cod && p.alts.length > 1 && !(p.alts[0].k && piezas.some(z => z.tipo === 'campo' && z.k === p.alts[0].k)))).length;
  for (const p of piezas) if (p.i && /^faltan?$/.test(U[p.i - 1].t) && (p.tipo === 'si' || (p.tipo === 'valor' && p.alts[0].si))) p.neg = true;
  const C = armar(X, Q, U, piezas, no, corr, usado, extra); C.piezas = piezas; C.largo = Math.max(0, ...piezas.filter(p => p.tipo === 'tabla' || p.tipo === 'campo').map(p => p.n)); C.dudas = dudas + (C.supuse || 0) + (Q.fechas.some(f => /^(?:los )?(?:proxim|ultim|próxim|últim)/.test(f.texto || '')) ? 1 : 0) + (/\b(?:hace cuanto|cuanto (?:tiempo|hace)|a cargo|es[eao]s?)\b/.test(Q.q) ? 1 : 0); C.piezasAdj = piezas.some(p => p.tipo === 'adj'); C.deTabla = piezas.some(p => p.tipo === 'tabla'); C.completo = C.deTabla && piezas.some(p => p.tipo === 'tabla' && p.n > 1) && C.cubre >= .97 && !C.no.length; return C;
}

const esCat = c => c && (c.tipo === 'cat' || c.tipo === 'texto');
const dosPalabras = t => /^cuant/.test(t.t);
function armar(X, Q, U, piezas, no, corr, usado, extra) {
  const T = X.T, C = { X, filtros: [], pide: [], no, corr, op: '', campo: '', grupo: [], orden: null, limite: 0, notas: [] };
  const campos = piezas.filter(p => p.tipo === 'campo'), K = k => X.K.get(k), sig = p => piezas[piezas.indexOf(p) + 1], ant = p => piezas[piezas.indexOf(p) - 1];
  // «qué cantidad de garantías», «número de pozos», «total de notas»: es contar, aunque la tabla tenga un campo «cantidad».
  const iCant = U.findIndex((t, i) => /^(?:cantidad|numero|total)$/.test(t.t) && piezas.some(p => p.tipo === 'tabla' && p.i === i + 1) && !(i && LIGA.test(U[i - 1].t))); if (iCant >= 0 && !U.some(dosPalabras)) { piezas = piezas.filter(p => p.i !== iCant || p.n > 1); usado.set(U[iCant], 1); campos.splice(0, campos.length, ...piezas.filter(p => p.tipo === 'campo')); { const j = no.indexOf(U[iCant]); if (j >= 0) no.splice(j, 1); } }
  const previa = p => U[p.i - 1], cuant = U.find(dosPalabras) || (iCant >= 0 && piezas.every(p => p.i !== iCant) ? U[iCant] : undefined), cuanto = cuant && /^cuant[oa]$/.test(cuant.t);
  C.nombrada = piezas.some(p => p.tipo === 'tabla' && !(extra.propias && U.slice(p.i, p.i + p.n).every(t => extra.propias.has(t))));
  // «qué estado suma más garantías»: ahí «suma» es el verbo, no la operación.
  piezas = piezas.filter(p => !(p.tipo === 'op' && p.op === 'sumar' && U[p.i + 1] && /^(?:mas|menos)$/.test(U[p.i + 1].t) && /^sum/.test(U[p.i].t)));
  const ops = piezas.filter(p => p.tipo === 'op').map(p => p.op);
  const gastados = new Set();
  const cats = new Map(), varias = k => { if (!cats.has(k)) { const c = K(k), n = X.vals.has(k) ? X.vals.get(k).size : 0; cats.set(k, esCat(c) && n > 1 && n < Math.max(2, .85 * X.filas.length)); } return cats.get(k); };
  estructura(X, Q, U, piezas, C, { gastados, usado, no, varias });
  // --- Agrupación: «por proveedor», «qué proveedor tiene más…», «cuántos proveedores…»
  if (!C.forma && (!ops.includes('orden') || ops.includes('agrupar'))) for (const p of campos) { const a = previa(p), aa = a && a.t === 'y' && ant(p) && gastados.has(ant(p)); if ((a && (LIGA.test(a.t) || (a.t in OPS && /^(agrupar)$/.test(OPS[a.t])))) || aa) { if (K(p.k).tipo === 'fecha') { C.grupo.push(p.k); C.unidad = C.unidad || 'mes'; } else C.grupo.push(p.k); gastados.add(p); } }
  for (const p of piezas) if (p.tipo === 'tabla' && p.tambien && previa(p) && LIGA.test(previa(p).t)) { C.grupo.push(p.tambien); gastados.add(p); }
  const un = !C.forma && piezas.find(p => p.tipo === 'unidad');
  if (un) { const f = campos.find(p => K(p.k).tipo === 'fecha' && !gastados.has(p)), k = f ? f.k : T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { C.grupo.push(k); C.unidad = un.u; if (f) gastados.add(f); } else no.push(U[un.i]); }
  const lim = piezas.find(p => p.tipo === 'limite'); if (lim) C.limite = lim.v;
  const mas = U.findIndex(t => /^(mas|menos)$/.test(t.t) || (t.t in OPS && /^(max|min)$/.test(OPS[t.t])));
  if (!C.grupo.length && mas >= 0) {   // «qué proveedor tiene más garantías abiertas», «los 5 proveedores con más …»
    const tras = piezas.find(p => p.i > mas), q = campos.find(p => p.i < mas && esCat(K(p.k)) && !gastados.has(p)), tb = piezas.find(p => p.tipo === 'tabla' && p.i < mas && p.tambien && esCat(K(p.tambien)) && !(tras && tras.tipo === 'campo' && K(tras.k).tipo === 'num'));
    const menos = U[mas].t === 'menos' || OPS[U[mas].t] === 'min', qk = q ? q.k : tb && tb.tambien;
    // «qué disciplina va más atrasada», «cuál proveedor es el más demorado»: se agrupa y se mide el campo del adjetivo.
    const adj0 = qk && piezas.find(p => p.tipo === 'adj'), cAdj = adj0 && porAdj(X, adj0.j[1], U);
    if (cAdj && esCat(K(qk)) && (X.vals.get(qk) || new Map()).size < X.filas.length) { C.grupo = [qk]; if (q) gastados.add(q); C.extremo = adj0.inv ? -adj0.j[2] : adj0.j[2]; C.campo = cAdj.k; C.op = cAdj.suma ? 'sumar' : 'promedio'; gastados.add(adj0); }
    else if (qk && tras && (tras.tipo === 'tabla' || (tras.tipo === 'campo' && ['num'].includes(K(tras.k).tipo)) || tras.tipo === 'valor' || tras.op === 'porcentaje')) { C.grupo = [qk]; if (q) gastados.add(q); C.extremo = menos ? 1 : -1; if (tras.tipo === 'campo') { C.campo = tras.k; C.op = K(tras.k).suma ? 'sumar' : 'promedio'; gastados.add(tras); } }
  }
  if (ops.includes('agrupar') && !C.grupo.length) { const p = campos.find(p => esCat(K(p.k)) && !gastados.has(p)); if (p) { C.grupo.push(p.k); gastados.add(p); } else if (T.grupo) C.grupo.push(T.grupo); }
  // «cuántos proveedores…»: valores distintos de un campo
  if (cuant && !C.grupo.length && !C.distintos) { const i = U.indexOf(cuant), p = piezas.find(x => x.i === i + 1 || (x.i === i + 2 && U[i + 1].t in OPS)); if (p && p.tipo === 'campo' && esCat(K(p.k)) && !(sig(p) && sig(p).tipo === 'valor' && sig(p).i === p.i + p.n && sig(p).alts.some(a => a.k === p.k))) { C.distintos = p.k; gastados.add(p); } }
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
      if (p.neg && pegado && s.tipo === 'valor' && s.alts.some(x => x.k === p.k)) { s.neg = true; gastados.add(p); }
      else if (p.neg || (a && /^falta/.test(a.t))) { C.filtros.push({ k: p.k, op: 'vacio', i: p.i }); gastados.add(p); }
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
    const kg = C.grupo.find(k => K(k) && K(k).tipo === 'fecha' && !un);
    let k = p.k || (cs[0] && cs[0].k) || kg || kv || (T.fecha && X.K.has(T.fecha) ? T.fecha : ''); if (!p.k && !cs[0] && !kg) C.supuse = (C.supuse || 0) + 1;
    if (!k) { const dan = ks.find(x => X.filas.some(f => pasa(X, { k: x, op: 'rango', ...p.ref }, f))); k = dan || ks[0]; }
    if (!k) { no.push(U[p.i]); continue; }
    if (cs[0]) gastados.add(cs[0]);
    C.filtros.push({ k, op: 'rango', desde: p.ref.desde, hasta: p.ref.hasta, texto: p.ref.texto, i: p.i }); usado.set(U[p.i], 1);
  }
  for (const p of piezas.filter(x => x.tipo === 'comp' && !gastados.has(x))) {
    const c = p.ref, dias = { dias: 1, semanas: 7, meses: 30, anos: 365 }[c.unidad], ns = X.campos.filter(x => x.tipo === 'num'), nombre = libresDe('num').sort((a, b) => Math.abs(a.i - p.i) - Math.abs(b.i - p.i))[0];
    const esDia = x => /d[ií]a/i.test(x.unidad || '') || /\bd[ií]as\b|antig/i.test(x.nombre), esPlata = x => /\$|peso|cop/i.test(x.unidad || '') || /valor|costo/i.test(x.nombre), esPor = x => /%/.test(x.unidad || '') || /porcentaje|avance/i.test(x.nombre);
    const fecha = libresDe('fecha')[0];
    let campo = nombre ? K(nombre.k) : dias && fecha ? null : ns.find(dias ? esDia : c.unidad === 'pesos' ? esPlata : c.unidad === '%' ? esPor : x => x.unidad && c.unidad && plano(x.unidad).startsWith(c.unidad.slice(0, 4))) || (!c.unidad && ns.length ? (c.op === '=' && ns.find(esPor)) || ns.find(x => x.suma) || ns[0] : null);
    if (campo && !nombre) C.supuse = (C.supuse || 0) + 1;
    if (campo) { if (nombre) gastados.add(nombre); const k = dias && esDia(campo) ? dias : 1; C.filtros.push({ k: campo.k, op: 'num', c: c.op, a: c.a * k, b: c.b == null ? null : c.b * k, i: p.i }); usado.set(U[p.i], 1); continue; }
    const kf = fecha ? fecha.k : T.fecha || (X.campos.find(x => x.tipo === 'fecha') || {}).k;
    if (dias && kf) { if (fecha) gastados.add(fecha); const n = c.a * dias, m = /^</.test(c.op); C.filtros.push({ k: kf, op: 'rango', ...(m ? { desde: Q.hoy, hasta: sumaDias(Q.hoy, n) } : { desde: sumaDias(Q.hoy, n), hasta: '' }), texto: m ? `de hoy a ${num(n)} días` : `a más de ${num(n)} días`, i: p.i }); usado.set(U[p.i], 1); continue; }
    no.push(U[p.i]);
  }

  // --- Operación
  const ncampo = libresDe('num')[0], quedan = campos.filter(p => !gastados.has(p));
  const opn = ops.find(o => ['promedio', 'sumar', 'max', 'min', 'porcentaje', 'comparar'].includes(o)) || (!C.forma && ncampo && K(ncampo.k).suma && /^total$/.test(U[ncampo.i].antes === 'de' || U[ncampo.i].antes === 'del' ? ((Q.toks[U[ncampo.i].i - 2] || {}).t || '') : U[ncampo.i].antes || '') ? 'sumar' : undefined);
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
  const adj = piezas.find(p => p.tipo === 'adj' && !gastados.has(p));
  if (adj) { const [, re, dir, clase, dirF] = adj.j; const n = ncampo && re.test(K(ncampo.k).nombre) ? K(ncampo.k) : porAdj(X, re, U), f = clase && (K(T.fecha) || X.campos.find(c => c.tipo === 'fecha'));
    const k = n ? [n.k, dir] : f ? [f.k, dirF] : null; if (k) { C.orden = { k: k[0], dir: adj.inv ? -k[1] : k[1] }; C.op = C.op || 'extremo'; if (clase === 'futuro') C.filtros.push({ k: k[0], op: 'rango', desde: Q.hoy, hasta: '', texto: 'desde hoy' }); } else { no.push(U[adj.i]); usado.set(U[adj.i], 0); } }
  // «las 5 ODB más atrasadas»: el orden es por los días de atraso.
  if (mas >= 0 && !C.orden && !C.extremo && !C.op && !C.grupo.length && U[mas + 1] && /^(?:atras|retras|demor)/.test(U[mas + 1].r)) { const f = X.campos.find(c => c.tipo === 'num' && /atras|retras|demora/i.test(c.nombre)); if (f) { C.orden = { k: f.k, dir: U[mas].t === 'menos' ? 1 : -1 }; C.op = 'extremo'; } }
  const tiempo = ops.find(o => o === 'reciente' || o === 'antiguo');
  if (tiempo && !C.orden && !C.grupo.length) { const f = libresDe('fecha')[0], k = f ? f.k : T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; if (k) { C.orden = { k, dir: tiempo === 'reciente' ? -1 : 1 }; C.op = 'extremo'; if (f) gastados.add(f); } }
  if (mas >= 0 && !C.orden && !C.extremo && !C.op) { const p = piezas.find(x => x.i > mas && x.tipo === 'campo' && ['num', 'fecha'].includes(K(x.k).tipo)); if (p) { C.orden = { k: p.k, dir: U[mas].t === 'menos' ? 1 : -1 }; C.op = 'extremo'; gastados.add(p); } }
  if (ops.includes('orden')) { const p = campos.find(x => !gastados.has(x)) || campos[campos.length - 1]; if (p) { const desc = /\b(descendente|mayor a menor|mas reciente|desc|de mayor)\b/.test(Q.q) || (K(p.k).tipo === 'num' && !/\b(ascendente|menor a mayor|asc|de menor)\b/.test(Q.q)); C.orden = { k: p.k, dir: desc ? -1 : 1 }; C.ordenada = true; if (C.op === 'extremo') C.op = ''; gastados.add(p); } }
  // «¿hay más abiertas o cerradas?», «¿quién tiene más, A o B?»: dos valores del mismo campo son una comparación.
  const dos = C.filtros.find(x => x.op === 'en' && x.partes.length > 1);
  if (dos && !C.grupo.length && !C.distintos && C.op !== 'porcentaje' && (C.op === 'comparar' || (/ [ou] | contra | frente a /.test(` ${Q.q} `) && (mas >= 0 || adj || ops.includes('antiguo') || ops.includes('reciente'))))) {
    const kO = C.orden && K(C.orden.k), f = ncampo ? K(ncampo.k) : kO;
    if (kO && kO.tipo === 'fecha' && (tiempoDe(U) || (adj && !ncampo))) { C.op = 'extremo'; C.cadaUno = dos.k; }
    else { C.op = 'comparar'; C.grupo = [dos.k]; if (f && f.tipo === 'num') { C.campo = f.k; C.mide = f.suma ? 'sumar' : 'promedio'; if (ncampo) gastados.add(ncampo); } C.menor = (mas >= 0 && (U[mas].t === 'menos' || OPS[U[mas].t] === 'min')) || !!(C.orden && C.orden.dir > 0); C.orden = null; }
  }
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
  const ng = U.findIndex(t => t.niega && t.t !== 'ni'); if (ng >= 0 && !C.cero && !piezas.some(p => p.neg && p.tipo !== 'tabla' && p.tipo !== 'campo') && !C.filtros.some(x => x.op === 'vacio' || x.op === 'noen') && !piezas.some(p => p.i <= ng && p.i + p.n > ng)) { C.sinNo = true; C.no.push({ t: [U[ng], ...U.slice(ng + 1).filter(t => !t.vacia).slice(0, 1)].map(t => t.t).join(' '), tipo: 'niega', r: 'no' }); }
  C.cubre = tot ? cub / tot * (C.sinNo ? .8 : 1) : 0; C.hay = tot > 0; C.debiles = U.filter(t => t.tipo === 'pal' && !t.vacia && (usado.get(t) || 0) < 1);
  const suyo = raices(T.uno)[0], afin = !C.nombrada && C.filtros.some(x => x.k && x.op === 'en' && raices(K(x.k).nombre).includes(suyo));
  C.puntos = tot ? .2 + .65 * C.cubre + (C.nombrada ? .06 : afin ? .04 : 0) + (C.filtros.length ? .02 : 0) : (C.nombrada ? .3 : 0);
  return C;
}

// El campo del que habla un adjetivo («más rápido», «más caro»): primero el que lleva el nombre del verbo («cierra más rápido» → «Tiempo de cierre»), luego el que lo dice con todas las letras.
const porAdj = (X, re, U) => { const l = X.campos.filter(c => c.tipo === 'num' && re.test(c.nombre + ' ' + (c.unidad || '') + ' ' + (c.sinonimos || []).join(' '))), tr = U.filter(t => t.verbo && t.verbo.estado).map(t => L.troncoDe(t.verbo.inf).slice(0, 3)); return l.find(c => tr.some(z => raices(c.nombre).some(r => r.startsWith(z) || (z === 'cer' && r.startsWith('cier'))))) || l.find(c => re.test(c.nombre)) || l[0]; };
const tiempoDe = U => U.some(t => /^(?:reciente|antiguo)$/.test(OPS[t.t] || '') || /^(?:antes|despues|pronto|temprano|tarde)$/.test(t.t));
const GENTE = /proveedor|vendor|aliado|contratista|ejecutor|fabricante|empresa|responsable|persona|pasajero|l[ií]der|administrador/i;
// La forma de la pregunta, sin depender del orden de las palabras ni del verbo: de qué campo se habla («qué proveedor», «el módulo que», «en qué mes»,
// «quién»), si pide el mayor o el menor grupo, los grupos que pasan de una cantidad o los que no tienen ninguno. Marca lo que usa en `gastados`.
function estructura(X, Q, U, piezas, C, { gastados, usado, varias }) {
  const T = X.T, K = k => X.K.get(k), kDe = p => p.tipo === 'campo' ? p.k : p.tipo === 'tabla' ? p.tambien : '', es = p => { const k = kDe(p); return k && varias(k); };
  const iMas = U.findIndex((t, i) => /^(?:mas|menos)$/.test(t.t) && !(U[i + 1] && ADJ.some(x => x[0].test(U[i + 1].r)) && !piezas.some(p => p.i === i + 1 && p.tipo === 'campo')) || (t.t in OPS && /^(?:max|min)$/.test(OPS[t.t])) || /^(?:mayoria|minoria)$/.test(t.t)), mas = iMas >= 0 ? U[iMas] : null, mayoria = !!mas && /^(?:mayoria|minoria)$/.test(mas.t), dir = mas && (/^(?:menos|minoria)$/.test(mas.t) || OPS[mas.t] === 'min') ? 1 : -1;
  // El campo por el que se pregunta: tras «qué», «cuál», «cuáles», «cuántos», «cada», o como sujeto antes de «con más», «que más», «sin ninguna».
  const pre = p => { const j = U[p.i].i, a = []; for (let z = j - 1; z >= 0 && z >= j - 4; z--) { const w = Q.toks[z]; a.push(w.t); if (!(w.relleno && w.t !== 'que' || w.tipo === 'num')) break; } return a; }, pregunta = p => { const a = pre(p), u = a[a.length - 1]; return /^(?:que|cual|cuales|cuantos|cuantas)$/.test(u || '') && !(u === 'que' && a.length > 1 && /^(?:de|del|en|a|con|por)$/.test(a[0]) && a.length > 2); };
  const G0 = piezas.filter(es), interroga = G0.find(pregunta), comp = piezas.find(p => p.tipo === 'comp' && p.ref.op !== '='), tablaP = piezas.find(p => p.tipo === 'tabla' && !(interroga && p === interroga)), num = piezas.filter(p => p.tipo === 'campo' && K(p.k).tipo === 'num');
  const usa = p => { gastados.add(p); for (let j = p.i; j < p.i + p.n; j++) usado.set(U[j], 1); }, cuantos = U.some(t => /^cuant[oa]s$/.test(t.t)), pon = (g, forma, x = {}) => { C.grupo = [g.k]; if (g.unidad) C.unidad = g.unidad; if (g.p) usa(g.p); C.forma = forma; Object.assign(C, x); };
  const un = piezas.find(p => p.tipo === 'unidad'), kFecha = () => { const f = piezas.find(p => p.tipo === 'campo' && K(p.k).tipo === 'fecha'); if (f) usa(f); return f ? f.k : T.fecha || (X.campos.find(c => c.tipo === 'fecha') || {}).k; };
  const quien = () => { const k = /\bquien(?:es)?\b/.test(Q.q) && (X.campos.find(c => c.tipo === 'cat' && GENTE.test(c.nombre) && varias(c.k)) || X.campos.find(c => esCat(c) && GENTE.test(c.nombre + ' ' + (c.sinonimos || []).join(' ')) && varias(c.k))); return k ? { k: k.k } : null; };
  // 1. Grupos sin ninguno: «qué proveedores no tienen garantías abiertas», «módulos sin ninguna alerta».
  const negada = piezas.find(p => p.neg && (p.tipo === 'tabla' || p.tipo === 'valor' || p.tipo === 'si') && p !== interroga), nada = /\b(?:nada|ningun[oa]?|ni un[oa]?)\b/.test(Q.q);
  if (negada && (negada.tipo === 'tabla' || nada) && !comp) {
    const g = interroga || G0.find(p => p.i < negada.i && !p.neg && U[p.i].antes !== 'de' && U[p.i].antes !== 'del' && p.tipo === 'campo' && p.i < 3);
    if (g && g !== negada && g.i < negada.i) { for (const p of piezas) if (p.i >= negada.i) p.neg = false; pon({ k: kDe(g), p: g }, 'cero', { cero: true, cuantosGrupos: cuantos && !!interroga }); return; }
  }
  // 2. Grupos que pasan de una cantidad: «qué proveedores tienen más de 5 garantías», «cuántos clústeres superan 2 mil millones».
  if (comp && !/^(?:dias|semanas|meses|anos|%)$/.test(comp.ref.unidad || '')) {
    const tras = piezas.find(p => p.i > comp.i && (p.tipo === 'tabla' || (p.tipo === 'campo' && K(p.k).tipo === 'num'))), g = interroga || G0.find(p => p.i < comp.i && p.i < 2 && p.tipo === 'campo' && !(U[p.i].antes || '').match(/^(?:de|del|por)$/)), nombre = num.find(p => K(p.k).suma), plata = comp.ref.unidad === 'pesos' && X.campos.find(c => c.tipo === 'num' && c.suma && /valor|costo|monto/i.test(c.nombre));
    const cuentaV = tras && tras.tipo === 'tabla' || (!nombre && !plata && !comp.ref.unidad && tablaP && !num.length);
    if (g && g.i < comp.i && (cuentaV || nombre || plata)) { const m = cuentaV ? null : nombre ? K(nombre.k) : plata; if (nombre && !cuentaV) usa(nombre); usa(comp); pon({ k: kDe(g), p: g }, 'umbral', { tiene: { op: comp.ref.op, a: comp.ref.a, b: comp.ref.b }, campo: m ? m.k : '', op: m ? 'sumar' : 'agrupar', extremo: 0, cuantosGrupos: cuantos && !!interroga }); return; }
  }
  // 3. El mayor o el menor grupo: «qué», «quién», «en qué mes», «el … con más», «la mayoría».
  if (mas) {
    const antes = G0.filter(p => p.i < iMas && !(p.tipo === 'tabla' && !pregunta(p) && !/^(?:el|la|los|las)$/.test(U[p.i].antes || ''))), uni = un && (/^(?:que|cual)$/.test(U[un.i].antes || '') || un.i < iMas) && un;
    let g = uni ? { k: '', unidad: uni.u } : interroga && !(interroga.i > iMas && !mayoria && !/^(?:en|de|a|por|para|con)$/.test(Q.q.split(' ')[0])) ? { k: kDe(interroga), p: interroga } : null;
    if (!g && mayoria) { const l = piezas.filter(p => p.tipo === 'campo' && es(p)); g = quien() || (l.length ? { k: l[0].k, p: l[0] } : null) || (T.grupo && !piezas.some(p => p.tipo === 'valor') ? { k: T.grupo } : null); }
    if (!g && antes.length && (!piezas.some(p => p.tipo === 'valor' && p.i === antes[0].i + antes[0].n && p.alts.some(a => a.k === kDe(antes[0]))))) { const p = antes[antes.length - 1]; g = { k: kDe(p), p }; }
    // «el mejor proveedor en tiempos de garantía»: el campo va pegado a la palabra que compara.
    if (!g && /^(?:max|min)$/.test(OPS[mas.t] || '')) { const p = G0.find(p => p.tipo === 'campo' && p.i === iMas + 1); if (p && num.length) g = { k: p.k, p }; }
    if (!g && !antes.length) g = quien();
    if (g && uni) { g.k = kFecha(); if (!g.k) return; usado.set(U[uni.i], 1); }
    const m = g && num.find(p => !gastados.has(p) && !(piezas.indexOf(p) < piezas.length - 1 && piezas[piezas.indexOf(p) + 1].tipo === 'comp')), hayQue = tablaP || piezas.some(p => p !== g?.p && ['valor', 'si', 'libre', 'campo'].includes(p.tipo));
    if (g && g.p && g.p.tipo === 'tabla' && m && !mayoria) return;   // «qué ODS tiene más días»: la fila, no un grupo
    if (g && (hayQue || uni || mayoria)) {
      const por = piezas.some(p => p.op === 'porcentaje'), prom = piezas.some(p => p.op === 'promedio'), adj = piezas.find(p => p.tipo === 'adj'); if (adj && !m) return;
      if (m) usa(m); pon(g, 'extremo', { extremo: dir, campo: m ? m.k : '', op: por ? 'porcentaje' : m ? prom || !K(m.k).suma ? 'promedio' : 'sumar' : 'agrupar' }); return;
    }
  }
  // 4. «qué proveedores tienen garantías abiertas»: los distintos.
  if (interroga && tablaP && interroga.i < tablaP.i && !mas && !comp && !piezas.some(p => p.tipo === 'op' || p.tipo === 'adj') && interroga.tipo === 'campo') { C.distintos = kDe(interroga); usa(interroga); C.forma = 'distintos'; }
}

// --- Filtros -----------------------------------------------------------------------------------------------
function pasa(X, x, f) {
  if (x.op === 'libre') { const t = X.texto(f), si = x.cod ? claveDe(t).includes(x.ps[0]) : x.ps.every(p => t.includes(p)); return x.neg ? !si : si; }
  if (x.op === 'filas') return x.fs.has(f);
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
  if (x.op === 'filas') return x.txt;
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
  return { ...r, clave: a ? a.clave : '', html, texto: sinCorreo([r.texto || quita(cuerpo), quita(nota)].filter(Boolean).join('\n')), fuente: { tablero: tab, corte }, destino, sugerencias: sug.map(q => typeof q === 'string' ? q : q.q) };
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
function destinoDe(C) { const { X } = C; let d = null; if (X.T.verEn) d = seguro(() => X.T.verEn(...filtrosPara(C)), null);
  const z = completa(d, X.a); if (z && z.tabla && z.tabla.id) z.elige = () => { const o = sinMostrar(C); return o.length ? { filas: filasDe(C), texto: may(o.map(f => entiende(X, f)).join(' · ')) } : null; };   // lo que la barra no filtra
  return z; }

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
const notaDestino = (C, r) => { if (!r.destino || r.destino.ficha || r.sinDatos) return ''; const f = C.X.T.verEn ? sinMostrar(C) : C.filtros; return f.length ? `<p class="as-ent as-dif">${ico('info')}<span>El tablero no filtra por ${h(rayar(f.map(x => x.k ? min(C.X.K.get(x.k).nombre) : `«${x.txt}»`)))}: allá verá una cantidad distinta. La lista exacta es la de aquí.</span></p>` : ''; };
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
  if (!n && C.op !== 'porcentaje' && !C.cero && !C.tiene) {
    // Sin resultados: se dice cuál filtro los deja en cero.
    const sobra = C.filtros.length > 1 ? C.filtros.map(x => [x, X.filas.filter(f => C.filtros.every(y => y === x || pasa(X, y, f))).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1])[0] : null;
    return cierra(`No hay ${h(sinFiltro ? T.varios : que)}.`, sobra ? `<p>${sobra[0].op === 'libre' ? `Sin buscar «${h(sobra[0].txt)}»` : `Sin el filtro «${h(entiende(X, sobra[0]))}»`} quedan ${h(cuantas(sobra[1], T))}.</p>` : `<p>En total hay ${h(cuantas(X.filas.length, T))}.</p>`, { valor: 0, sinDatos: true });
  }
  const val = (rows, k) => rows.map(f => X.val(f, k)).filter(v => !vacio(v) && !Number.isNaN(+v)).map(Number);
  const agrega = (rows, op, k) => { if (!k) return rows.length; const v = val(rows, k); if (!v.length) return null; const s = v.reduce((a, b) => a + b, 0); return op === 'promedio' ? s / v.length : s; };

  // «porcentaje de garantías cerradas por módulo»: la proporción en cada grupo.
  if (C.agrupa && C.op === 'porcentaje' && C.filtros.some(x => x.k !== C.grupo[0])) {
    const k = C.grupo[0], numr = C.filtros.filter(x => x.k !== k).slice(-1), base = X.filas.filter(f => C.filtros.every(x => numr.includes(x) || pasa(X, x, f))), g = new Map(); for (const f of base) for (const v of [X.val(f, k)].flat()) { const z = vacio(v) ? 'Sin dato' : String(v), l = g.get(z) || [0, 0]; l[1]++; if (pasa(X, numr[0], f)) l[0]++; g.set(z, l); }
    const rows = [...g].map(([v, [a, b]]) => ({ v, n: Math.round(1000 * a / b) / 10, a, b })).sort((x, y) => (y.n - x.n) * (C.extremo === 1 ? -1 : 1) || y.b - x.b), si = base.filter(f => pasa(X, numr[0], f)).length, dice = entiende(X, numr[0]);
    r.grupo = { k, rows }; r.filas = rows.length; r.valor = C.extremo ? rows[0].n : Math.round(1000 * si / Math.max(1, base.length)) / 10;
    return cierra(`${C.extremo ? `<b>${h(rows[0].v)}</b>, con ${num(rows[0].n, 1)} %. ` : ''}<b>${num(100 * si / Math.max(1, base.length), 1)} %</b> en total (${num(si)} de ${h(cuantas(base.length, T))}) con «${h(dice)}». Por ${h(min(K(k).nombre))}:`, tablaHtml([K(k).nombre, '%', 'Cuántas'], rows.map(x => [h(x.v), `${num(x.n, 1)} %`, `${num(x.a)} de ${num(x.b)}`]), { nums: [0, 1, 1] }));
  }
  if (C.agrupa) {
    const k = C.grupo[0], c = K(k), k2 = C.grupo[1] && K(C.grupo[1]), g = new Map(), corta = v => C.unidad === 'mes' ? String(v).slice(0, 7) : C.unidad === 'anio' ? String(v).slice(0, 4) : C.unidad === 'semana' ? L.lunesDe(String(v).slice(0, 10)) : String(v).slice(0, 10);
    const pon = (v, f) => { const l = g.get(v); if (l) l.push(f); else g.set(v, [f]); };
    for (const f of fs) for (const v of [X.val(f, k)].flat()) { if (c.tipo === 'fecha') { if (/^\d{4}-\d\d/.test(v || '')) pon(corta(v), f); else pon('Sin fecha', f); } else pon(vacio(v) ? 'Sin dato' : c.tipo === 'si' ? (v ? 'Sí' : 'No') : String(v), f); if (k2) break; }
    const unicos = C.extremo && C.campo && [...g.values()].every(l => l.length === 1), nom = v => unicos && T.titulo && plano(T.titulo(g.get(v)[0])).includes(plano(v)) ? sinCorreo(T.titulo(g.get(v)[0])) : c.tipo === 'fecha' && v !== 'Sin fecha' ? C.unidad === 'mes' ? may(L.mesTexto(v)) : C.unidad === 'anio' ? v : C.unidad === 'semana' ? `Semana del ${fechaTexto(v)}` : fechaTexto(v) : v;
    let rows = [...g].map(([v, l]) => ({ v, l, n: C.campo ? agrega(l, C.mide || C.op, C.campo) : l.length }));
    // Los grupos que no tienen ninguno, o los que pasan de una cantidad.
    if (C.cero || C.tiene) {
      const todos = new Set(); for (const f of X.filas) for (const v of [X.val(f, k)].flat()) if (!vacio(v)) todos.add(String(v));
      const cm = C.campo && K(C.campo), di = v => cm ? fmt(cm, v) : num(v), lim = C.tiene, nomG = plural(min(c.nombre)), cumple = n => lim.op === '>' ? n > lim.a : lim.op === '<' ? n < lim.a : lim.op === '>=' ? n >= lim.a : lim.op === '<=' ? n <= lim.a : lim.op === 'entre' ? n >= Math.min(lim.a, lim.b) && n <= Math.max(lim.a, lim.b) : n === lim.a;
      const dan = C.cero ? [...todos].filter(v => !g.has(v)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).map(v => ({ v, n: 0 })) : rows.filter(x => x.v !== 'Sin dato' && cumple(x.n || 0)).sort((a, b) => b.n - a.n), t1 = C.cero ? `no ${dan.length === 1 ? 'tiene' : 'tienen'} ${que}` : `${dan.length === 1 ? 'tiene' : 'tienen'} ${{ '>': 'más de', '<': 'menos de', '>=': 'al menos', '<=': 'máximo', entre: 'entre' }[lim.op] || ''} ${di(lim.a)}${lim.op === 'entre' ? ` y ${di(lim.b)}` : ''} ${cm ? `de ${min(cm.nombre)}` : que}`;
      r.grupo = { k, rows: dan }; r.valor = dan.length; r.filas = dan.length; r.nombres = dan.map(x => x.v);
      return cierra(`<b>${num(dan.length)}</b> de ${num(todos.size)} ${h(nomG)} ${h(t1)}${dan.length && dan.length <= 6 ? `: ${h(sinCorreo(rayar(dan.map(x => C.cero ? x.v : `${x.v} (${di(x.n)})`))))}` : ''}.`, dan.length > 6 ? tablaHtml([c.nombre, may(cm ? cm.nombre : T.varios)], dan.map(x => [h(sinCorreo(x.v)), h(di(x.n))]), { nums: [0, 1] }) : '', dan.length ? {} : { sinDatos: false });
    }
    const f = C.filtros.find(x => x.k === k && x.op === 'en'); if (f) rows = rows.filter(x => f.vs.has(x.v));
    if (C.extremo) rows = rows.filter(x => x.v !== 'Sin fecha' && (rows.length < 2 || x.v !== 'Sin dato'));
    rows.sort(c.tipo === 'fecha' && !C.extremo ? (a, b) => (a.v === 'Sin fecha') - (b.v === 'Sin fecha') || a.v.localeCompare(b.v) : (a, b) => ((b.n ?? -1e18) - (a.n ?? -1e18)) * (C.extremo === 1 ? -1 : 1) || a.v.localeCompare(b.v, 'es', { numeric: true }));
    const cm = C.campo && K(C.campo), di = v => cm ? fmt(cm, cm.unidad === '%' || C.op === 'promedio' ? Math.round(v * 10) / 10 : v) : num(v), max = Math.max(...rows.map(x => x.n || 0), 1), tot = rows.reduce((a, x) => a + (x.n || 0), 0), mide = cm ? `${C.op === 'promedio' && !unicos ? 'promedio de ' : ''}${min(cm.nombre)}` : T.varios;
    r.grupo = { k, rows }; if (C.extremo && C.limite > 1) { rows = rows.slice(0, C.limite); r.muestra = rows.map(x => x.v); } r.filas = rows.length;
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
    // «qué porcentaje de X son Y», «de las X, qué porcentaje es Y»; una condición que cumplen todas las filas no puede ser la que se mide.
    const Uf = Q.toks.filter(t => !t.relleno && !t.mover), ip = Uf.findIndex(t => OPS[t.t] === 'porcentaje'), todas = x => X.filas.every(f => pasa(X, x, f)), sirven = vs.filter(x => !todas(x)), tras = sirven.filter(x => x.i > ip);
    let numr = sirven.length === 1 ? sirven : ip > 0 && tras.length && tras.length < sirven.length ? tras : vs.filter(x => iv >= 0 && x.i > iv); if (!numr.length || numr.length === vs.length && vs.length > 1 && iv < 0) numr = vs.slice(-1);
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
    // «a dónde llega primero, al 0008 o al 0391»: el primero, y también la fecha del otro.
    if (C.cadaUno) { const vis = new Map(); for (const f of con) { const g = String([X.val(f, C.cadaUno)].flat()[0]); if (!vis.has(g)) vis.set(g, f); } const l = [...vis]; return cierra(`<b>${h(l[0][0])}</b> primero: ${h(min(c.nombre))} ${h(fmt(c, X.val(l[0][1], c.k)))}${l.slice(1).map(([g, f]) => `; <b>${h(g)}</b>, ${h(fmt(c, X.val(f, c.k)))}`).join('')}.`.replace('primero', C.orden.dir > 0 ? 'primero' : 'de último'), listaDe(l.map(x => x[1]), [c.k])); }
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
  if (C.op === 'listar' && C.limite && C.limite < n) return cierra(`Los primeros <b>${num(C.limite)}</b> de ${h(cuantas(n, T))}:`.replace('Los primeros', G ? 'Las primeras' : 'Los primeros'), listaDe(fs.slice(0, C.limite), C.pide));
  const ver = C.op === 'listar' || n <= TOPE;
  // «en fabricación y en tránsito», «NCR, OBS y PNC»: la suma y también cuánto hay de cada uno.
  const varias = C.filtros.find(x => x.op === 'en' && x.partes.length > 1 && x.partes.length <= 6), cada = varias ? varias.partes.map(vs => [corto(vs), fs.filter(f => pasa(X, { ...varias, vs: new Set(vs) }, f)).length]) : [];
  if (cada.length) r.partes = cada;
  return cierra(`<b>${num(n)}</b> ${h(n === 1 ? T.uno : T.varios)}${sinFiltro ? ' en total' : ''}${cada.length ? `: ${rayar(cada.map(([v, k]) => `<b>${num(k)}</b> de «${h(v)}»`))}` : ''}.`, ver ? listaDe(fs, C.pide) : '', { sugerencias: ver ? (T.grupo && K(T.grupo) && !C.filtros.some(f => f.k === T.grupo) ? [`Por ${min(K(T.grupo).nombre)}`] : []) : ['¿Cuáles son?', ...(T.grupo && K(T.grupo) ? [`Por ${min(K(T.grupo).nombre)}`] : [])] });
}
const repite = c => !!c.unidad && raices(c.nombre).join() === raices(c.unidad).join();   // «255 días de días»
const plural = s => { const [a, ...b] = String(s).split(' '); return [/[aeiou]$/i.test(a) ? a + 's' : /z$/i.test(a) ? a.slice(0, -1) + 'ces' : /ón$/.test(a) ? a.replace(/ón$/, 'ones') : /s$/i.test(a) || a === a.toUpperCase() ? a : a + 'es', ...b].join(' '); };

// =====================================================================================================
// 5. Conversación
// =====================================================================================================
let conv = null, ULTIMO = null;   // conv: { clave, q, C, filas, fila, r, cifra }
export function olvidar() { conv = null; ULTIMO = null; RECIENTES = []; }
// De qué se venía hablando. app.js lo guarda antes de cada pregunta y lo devuelve al pulsar «Deshacer».
export const recuerdo = () => ({ conv, ULTIMO, RECIENTES: [...RECIENTES] });
export function recordarA(x) { if (x) ({ conv, ULTIMO, RECIENTES } = x); }
const ESE = /\b(?:es[eao]s?|est[eao]s?|dich[oa]s?|mism[oa]s?|aquell?[oa]s?|su)\s+([a-z]+)/;
const SIGUE = /^(?:deme|dame|digame|muestreme|y|e|pero|tambien|ahora|entonces|solo|solamente|unicamente|de esas|de esos|de ellas|de ellos|de las|de los|cuales son|cuales|cuantas son|cuantos son|cuantas|cuantos|quienes son|quienes|listelas|listelos|muestrelas|muestrelos|muestremelas|muestremelos|ordene\w*|ordena\w*|agrupe\w*|por|desglose\w*|esas|esos|las|los|la|el|en|con|sin|de|del)\b/;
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
// De qué se preguntó, sin la palabra que pregunta: «¿cuántas bombas hay?» → «bombas».
const temaDe = q => plano(q || '').replace(/[¿?]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:y|e) /, '').replace(/^(?:(?:en|de|a|con|para|por|desde|hasta) )?(?:que|cual|cuales|cuant[oa]s?|cuando|donde|quien|quienes|como) /, '').replace(/^(?:muestre\w*|liste\w*|deme|dame|digame|ver|hay|son|estan?|tenemos|tienen?|quedan|existen|cuestan?|valen?|va|van) /, '').replace(/ (?:hay|existen|tenemos|quedan)\b/g, '').replace(/ (?:son|estan)$/, '').trim();
const TAL = { __proto__: null, 147: 'pw147', 157: 'pw157', 645: 't645', 148: 'grs148' };
// La palabra que nombra al tablero de la conversación («… en estaciones») dice dónde, no de qué: un seguimiento no la reemplaza.
const esTablero = t => !!conv && conv.clave && conv.clave !== 'general' && t.i > 0 && (t.r === raiz(conv.clave) || raices(tituloTab(conv.clave)).includes(t.r));
function reescribir(Q) {
  const q0 = conv && conv.q; if (!q0) return '';
  const Q0 = leer(q0, Q.hoy); let q = Q0.q, hecho = false;
  for (const t of Q.toks) {
    if (t.tipo === 'fecha') { const v = Q0.fechas[0]; q = v ? q.replace(v.dicho, t.ref.dicho) : `${q} ${t.ref.dicho}`; hecho = true; }
    else if (t.tipo === 'cod') { const v = Q0.codigos.find(x => x.clase === t.clase) || Q0.codigos[0]; q = v ? q.replace(v.dicho, t.ref.dicho) : `${q} ${t.ref.dicho}`; hecho = true; }
  }
  // «¿y a la 384?»: un número suelto reemplaza al número o al código anterior.
  const nu = Q.toks.filter(t => t.tipo === 'num');
  // «¿y el 29?» después de «el 28 de diciembre»
  if (!hecho && nu.length === 1 && nu[0].n >= 1 && nu[0].n <= 31 && Q0.fechas[0] && /^(?:(?:el|del|al|para el|dia|el dia) )*\d{1,2}\b/.test(Q0.fechas[0].dicho) && /^(?:el|dia|del|al|e|y)$/.test(nu[0].antes || '')) return q.replace(Q0.fechas[0].dicho, Q0.fechas[0].dicho.replace(/\d{1,2}/, nu[0].t));
  if (!hecho && nu.length === 1) { const v = Q0.toks.find(t => t.tipo === 'num' && t.n >= 10 === nu[0].n >= 10), k = Q0.codigos[0]; if (v) { q = q.replace(new RegExp(`\\b${v.t}\\b`), nu[0].t); hecho = true; } else if (k && k.clase === 'taladro' && TAL[nu[0].t]) { q = q.replace(k.dicho, TAL[nu[0].t]); hecho = true; } else if (k && /\d/.test(k.dicho)) { q = q.replace(k.dicho, k.dicho.replace(/\d+/, nu[0].t)); hecho = true; } else if (nu[0].n >= 3 && nu[0].n <= 5) return `${q} del modulo ${nu[0].t}`; }
  if (hecho) return q;
  // «¿y de exteriores?»: reemplaza lo que iba tras la misma preposición
  const pr = Q.toks.findIndex(t => /^(?:de|del|en|con|para|a|al)$/.test(t.t)), dice = t => t.tipo === 'pal' && !t.vacia;
  if (pr >= 0 && Q.toks.slice(0, pr).every(t => /^(?:y|e|el|la|los|las|lo|ahora|tambien)$/.test(t.t))) { const w = Q.toks.slice(pr + 1).filter(dice), p0 = Q.toks[pr].t.slice(0, 2), T0 = Q0.toks; for (let i = T0.length - 1; i > 0; i--) if (dice(T0[i]) && /^(?:de|del|en|con|para|a|al|la|el|las|los)$/.test(T0[i - 1].t)) { let j = i - 1; while (j > 0 && /^(?:la|el|las|los)$/.test(T0[j].t)) j--; if (T0[j].t.slice(0, 2) === p0 && w.length) return T0.map((t, z) => z === i ? w.map(x => x.t).join(' ') : t.t).join(' '); } }
  const nuevas = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && !/^[yeoua]$/.test(t.t)).map(t => t.t); if (!nuevas.length) return '';
  // «¿y cuánto valen?», «¿y en qué estado están?»: es un dato de lo mismo, no reemplaza el tema.
  const Lt = A[conv.clave] && A[conv.clave].listo, dato = x => PLATA.test(x) || COMUN.test(raiz(x)) || VERBOF.some(v => v[0].test(raiz(x))) || !!(Lt && Lt.tablas.some(X => (X.frases.get(raiz(x)) || []).some(f => f.tipo === 'campo')));
  if (INTERROGA.test(Q.q) && nuevas.every(dato)) return `${Q.q.replace(/^(?:y|e) /, '')} ${temaDe(conv.q)}`;
  const conocida = t => t.vacia || PISTA.has(t.r) || t.t in OPS || t.tipo !== 'pal';
  if (nuevas.every(x => PISTA.has(raiz(x)))) return `${q} ${nuevas.join(' ')}`;
  const viejas = Q0.toks.filter(t => !conocida(t) && !esTablero(t)); if (!viejas.length) return `${q} ${nuevas.join(' ')}`;
  let i = 0; return Q0.toks.map(t => viejas.includes(t) ? (i++ ? '' : nuevas.join(' ')) : t.t).filter(Boolean).join(' ');
}

// =====================================================================================================
// 6. Movimiento por la plataforma
// =====================================================================================================
export const historial = [];
let CTX = null;
const copia = x => x == null ? x : JSON.parse(JSON.stringify(x));
const foto = S => ({ sec: S.sec, tab: S.tab, e: copia(S.ver.s[S.tab] || {}), t: copia(S.ver.t || {}) });
const angosta = () => typeof innerWidth !== 'undefined' && innerWidth <= 860;
function cerrarPanel(c) { if (!c.S || !c.S.panel) return; const b = document.querySelector('.asis [data-a=panel]'); if (b) b.click(); }
const ctxDe = (c, tab) => { const e = c.S.ver.s[tab] || (c.S.ver.s[tab] = {}); return { ...c, clave: tab, D: c.S.D[tab], v: c.S.ver, e }; };

// `ficha: false` no abre la ventana de detalle (taparía el panel); `cierra: false` deja el panel abierto en pantalla angosta; `limpia` quita los filtros que quedaban y que la respuesta no usó.
export async function ejecutar(destino, c, { recuerda = true, ficha = true, cierra = true, limpia = false } = {}) {
  if (!destino || !c || !c.S || !c.ir) return false;
  CTX = c;
  const d = completa(destino), S = c.S, dlg = document.getElementById('dlg');
  if (recuerda) { historial.push(foto(S)); if (historial.length > 30) historial.shift(); }
  if (dlg && dlg.open) dlg.close();
  const e = S.ver.s[d.tab] || (S.ver.s[d.tab] = {});
  if (d.e) Object.assign(e, d.e);
  if (d.tabla && d.tabla.id) { const { id, ...x } = d.tabla; S.ver = { ...S.ver, t: { ...S.ver.t, [id]: { ...estadoTabla(S.ver, id), q: '', f: {}, ...(x.col ? {} : { col: null, dir: 1 }), pag: 0, ...x } } }; }
  c.ir(d.sec, d.tab);
  if (cierra && angosta()) cerrarPanel(c);
  if (S.D[d.tab] == null || !S.M[d.tab]) { await hasta(() => (S.M[d.tab] && S.D[d.tab] != null) || S.error[d.tab]); if (S.tab !== d.tab) return false; c.pintar(); }
  if (S.error[d.tab]) return false;
  const M = S.M[d.tab];
  if (limpia) {
    const ids = [...new Set([...document.querySelectorAll('#vista .tf, #vista .tq, #vista .chip[data-t]')].map(x => x.dataset.t))].filter(id => id && id !== (d.tabla || {}).id), con = ids.filter(id => { const e = estadoTabla(S.ver, id); return e.q || Object.values(e.f).some(Boolean); });
    if (con.length) { S.ver = { ...S.ver, t: { ...S.ver.t, ...Object.fromEntries(con.map(id => [id, { ...estadoTabla(S.ver, id), q: '', f: {}, pag: 0 }])) } }; c.pintar(); }
  }
  const x0 = d.tabla || {}, elige = x0.q || x0.col || Object.values(x0.f || {}).some(Boolean);   // sin filtro ni orden, la cifra está arriba: no se baja a la tabla
  if (x0.id && (d.foco || elige)) { S.ver = { ...S.ver, foco: 't-' + d.tabla.id }; c.pintar(); S.ver = { ...S.ver, foco: null }; }
  const z = x0.id && d.elige ? seguro(d.elige, null) : null;
  if (z && z.filas.length) {
    const fs = new Set(z.filas.flatMap(f => [f, ...Object.values(f).filter(v => v && typeof v === 'object' && !Array.isArray(v))])), con = _sel => { const { _sel: _, ...f } = estadoTabla(S.ver, x0.id).f; S.ver = { ...S.ver, foco: 't-' + x0.id, t: { ...S.ver.t, [x0.id]: { ...estadoTabla(S.ver, x0.id), pag: 0, f: _sel ? { ...f, _sel } : f } } }; c.pintar(); S.ver = { ...S.ver, foco: null }; };
    con(elegir(fs, z.texto)); destino.exacto = ((S.ver.res || {})[x0.id] || []).length === z.filas.length; if (!destino.exacto) con('');
  }
  if (ficha && d.ficha && M.ficha) { const r = M.ficha(d.ficha, ctxDe(c, d.tab)); if (r) c.dialogo(r.html || r, r.clase); else return false; }
  if (d.ancla) { const x = document.getElementById(d.ancla); if (x) x.scrollIntoView({ block: 'start' }); }
  return true;
}
// En pantalla angosta el panel se cierra al moverse, y lo que pasó se dice en un aviso breve.
const avisar = (c, texto) => { if (angosta() && c.aviso && texto) c.aviso(String(texto).split('\n')[0].slice(0, 110)); };
async function volver(c) {
  // Una respuesta que deja la pantalla igual también guarda una foto: se saltan las que coinciden con lo que ya se ve.
  const cara = x => JSON.stringify([x.sec, x.tab, x.e, Object.entries(x.t || {}).map(([k, v]) => [k, v.q || '', Object.entries(v.f || {}).filter(y => y[1]).sort()]).filter(y => y[1] || y[2].length).sort()]);
  const ya = cara(foto(c.S)); let a = historial.pop(); while (a && cara(a) === ya) a = historial.pop();
  if (!a) return null;
  c.S.ver = { ...c.S.ver, t: a.t, s: { ...c.S.ver.s, [a.tab]: a.e } };
  const dlg = document.getElementById('dlg'); if (dlg && dlg.open) dlg.close();
  c.ir(a.sec, a.tab); if (angosta()) cerrarPanel(c);
  return a;
}
const VERBO = /^(?:saqueme|sacame|saquenos|dirijame|mandeme|llevar(?:me)?|ponga(?:me)?|vuelva|volver|vuelve|regrese|regresar|regreseme|devuelvame|lleve(?:me|nos)?|lleva(?:me|nos)?|vaya(?:mos|se)?|vamos|ir|ve|abra(?:me)?|abrir|abre(?:me)?|navegue|navegar|pase(?:me)?|pasar|muevase|entre|entrar|dirijase|cambie(?:me)?|filtre(?:me|las|los)?|filtrar|filtra|ubique(?:me)?|lleveme|llevame)$/;
const IMPERA = /^(?:por favor |ahora )?(?:zoom|acerque|aleje|amplie|despliegue|expanda|pliegue|contraiga|recoja|ir a hoy|vaya a hoy|ponga(?:lo|la)?|pongalo) ?/;
const MUESTRA = /^(?:muestre(?:me|nos)?|mostrar(?:me|nos)?|muestranos|visualizar|visualice|mirar|muestra(?:me)?|ver|ensene(?:me)?|veamos)$/;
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
  const es = q.match(/^(?:por favor |quiero |necesito |puede )?(borr(?:e|ar|eme)|elimin(?:e|ar)|aprueb\w+|aprobar|modifi\w+|edit(?:e|ar)|agreg(?:ue|ar)|cre(?:e|ar)|registr(?:e|ar)|asign(?:e|ar)|envi(?:e|ar|ele)|mand(?:e|ar|ele)|cancel(?:e|ar)|programe|reprogram\w+|marque|muev\w+|cambi(?:e|ar|eme)|cierre|cerrar) (?:un |una |el |la |los |las |mi |mis |su |a |al |de |como )/);
  if (es && (!/^(?:cambi|muev|cierr|cerr)/.test(es[1]) || /\b(?:turno|estado|fecha|cuarto|habitacion|responsable|cargo|garantia|odb|asistencia|ncr|hallazgo|valor|cantidad|rutina|vuelo|persona)\b/.test(q)) && !/\b(?:usuarios?|filtros?)\b/.test(q)) { const k = await areaNombrada(Q);
    if (k === 'schedule' || !k && /\b(?:turnos?|cuarto|habitacion|vuelos?|viajes?|descanso|vacaciones)\b/.test(q)) { const r = await enTablero('schedule', Q.crudo, c); if (r && r.escribe) return r; return di('No hago cambios: el asistente consulta, no edita. Abra Schedule e ingrese con su clave para hacerlo ahí.', { destino: { sec: 'equipo', tab: 'schedule' }, hecho: false, verTexto: 'Abrir Schedule', accion: 'nocambia', escribe: true }); }
    return di(`No hago cambios: solo consulto y lo llevo a la pantalla.${k === 'schedule' || /turno|cuarto|habitacion|vuelo/.test(q) ? ' Los cambios de turno los hace en Schedule quien ingrese con permiso de edición.' : ' Los datos se actualizan con el archivo de cada tablero, en «Subir datos».'}`, { destino: k ? { sec: tableroDe(k).seccion, tab: k } : null, hecho: false, verTexto: k ? `Abrir ${tituloTab(k)}` : '', accion: 'nocambia' }); }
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
async function rango(Q, c, sigue = true) {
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
  // Con HC1, AC1, dossier o certificados, «estaciones» también es ese tablero.
  const cert = U.some(t => /^(?:ac1|hc1|dossier|certific\w*|precom|disciplin)$/.test(t.r)), est = cert && U.find(t => /^estacion$/.test(t.r) && t.i > 0);
  if (est) { Object.assign(r.estaciones, { p: r.estaciones.p - 1.2, nombrada: 0, toks: new Set(), propias: new Set() }); }
  const fac = U.find(t => t.t === 'facilidades') || est; if (fac && !CLAVES.some(k => !(est && !PERSONA.test(Q.q) ? /general|dossieres|facilidades|schedule|organigrama/ : /general|dossieres|facilidades/).test(k) && r[k].nombrada)) { const f = r.facilidades; f.toks.add(fac); f.propias.add(fac); f.nombrada = Math.max(1, f.nombrada); f.p += .8; }
  for (const k of CLAVES) r[k].hayPropia = !r[k].propias.size && CLAVES.some(x => x !== k && x !== 'general' && r[x].propias.size);   // otro tablero, llamado por su propio nombre
  for (const k of CLAVES) r[k].hayOtra = CLAVES.some(x => x !== k && x !== 'general' && r[x].nombrada && !r[k].nombrada);
  // El tablero dicho con todas las letras («en el tracking», «del panorama») manda sobre el abierto y sobre los sinónimos sueltos.
  const dichas = CLAVES.filter(k => k !== 'general' && r[k].propias.size), pos = k => Math.min(...[...r[k].propias].map(t => t.i));
  for (const k of dichas) { const i = pos(k); if (dichas.length === 1 && /^(?:en|del|de|al|el|la|los|las)$/.test((Q.toks[i] || {}).antes || '')) { r[k].explicita = true; r[k].p += .3; for (const x of CLAVES) if (x !== k) r[x].hayExplicita = true; } }
  if (sigue && conv && conv.clave && conv.clave !== 'general' && r[conv.clave] && c && !dichas.length) { r[conv.clave].p += .3; r[conv.clave].previa = true; }
  if (abierto && r[abierto]) { r[abierto].p += .3; r[abierto].abierta = true; }
  return { r, abierto, lista: Object.values(r).sort((a, b) => b.p - a.p) };
}
async function areaNombrada(Q) { const { lista } = await rango(Q, null), x = lista[0]; return x && x.nombrada && x.k !== 'general' ? x.k : ''; }

const entidades = Q => { const o = { todas: Q.codigos.map(x => ({ ...x })) }; for (const x of Q.codigos) if (!(x.clase in o)) o[x.clase] = x.cod; return o; };
const boton = (d, texto) => irA(completa(d), texto, 'as-b chico');
function paraArea(a, Q, c, abierto, nombrado = '') {
  return { D: a.D, P: a.P, hoy: Q.hoy, fecha: Q.fechas[0] || null, fechas: Q.fechas, comps: Q.comps, entidades: entidades(Q), toks: Q.toks, q: Q.crudo, qn: Q.plana, ql: Q.q, abierto, c, conv: conv ? { clave: conv.clave, q: conv.q, filas: conv.filas, fila: conv.fila, filtros: conv.C ? filtrosPara(conv.C)[0] : {} } : null,
    nombrado, dichos: Q.dichos || [], desnuda: !!Q.desnuda, buscar: (k, q) => buscar(k, q, c), boton, pregunta, tabla: (cab, filas, nums) => tablaHtml(cab, filas, { nums, tope: 20 }),
    preguntar: (k, q) => enTablero(k, q, c), area: k => area(k, c), tablas: a.tablas, claves: CLAVES, consultar: (k, q) => soloTabla(k, q, c), glosa: k => sinonimosDe().then(s => s[k]), h, num, plano, raiz, raices, parecido, clave: claveDe, leer, leerFecha: s => L.leerFecha(s, Q.hoy), fechaTexto, rangoTexto, sumaDias, irA: d => completa(d), nombres: CLAVES.map(k => [k, k === 'general' ? 'Inicio' : tituloTab(k)]), pestana: tituloTab };
}
// ¿Leyó un nombre como otro parecido?
const aproximada = C => C.corr.some(([a, b]) => { const p = plano(b).split(' '); return a.length > 4 && !p.includes(plano(a)) && !p.some(w => raiz(w) === raiz(plano(a))); });
// En qué tablas de un tablero aparece un código o un nombre: [{ T, n, destino }], de más a menos.
// El dato de una sola fila, en una línea: sus dos o tres campos principales.
const resumen = (X, f) => (X.T.columnas || X.campos.slice(0, 4).map(c => c.k)).map(k => X.K.get(k)).filter(c => c && !vacio(X.val(f, c.k)) && c.tipo !== 'si').slice(0, 3).map(c => `${min(c.nombre)}: ${fmt(c, X.val(f, c.k)).slice(0, 70)}`).join(' · ');
async function buscar(k, q, c) {
  const a = await area(k, c); if (!a) return [];
  const Q = leer(q);
  return a.tablas.map(X => { const C = compilar(X, Q); if (C.no.length || !C.filtros.length || C.cubre < .5 || aproximada(C)) return null; const fs = filasDe(C), n = fs.length; return n ? { uno: X.T.uno, varios: X.T.varios, n, destino: destinoDe(C), detalle: n === 1 ? seguro(() => resumen(X, fs[0]), '') : '' } : null; }).filter(Boolean);
}
async function soloTabla(k, q, c) { const a = await area(k, c); if (!a) return null; const Q = leer(q), C = a.tablas.map(X => compilar(X, Q)).sort((x, y) => y.puntos - x.puntos)[0]; return C ? { C, filas: filasDe(C), puntos: C.puntos } : null; }

// Palabras de la pregunta que otro tablero conoce y este no: si la respuesta las pasa por alto, hay que decirlo.
const conoce = (a, t) => a.vocab.has(t.r) || (PISTA.get(t.r) || []).includes(a.clave) || ((SIN || {})[a.clave] || []).some(l => l.includes(t.r));
const deOtro = (a, Q) => a.clave === 'general' ? [] : Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && !t.niega && !(t.t in OPS) && PISTA.has(t.r) && !conoce(a, t) && !(t.t === 'cargo' && / a cargo\b/.test(Q.q)));
// Todo lo que un tablero puede responder a la pregunta, con sus puntos.
// ¿La pregunta se entiende con lo que sabe el tablero abierto? Si trae algo ajeno, estar en ese tablero no pesa.
// Quien vende, fabrica o ejecuta se llama distinto en cada tablero.
for (const [r, l] of Object.entries({ aliad: ['vendor', 'proveedor', 'ejecutor', 'contratist'], vendor: ['proveedor', 'aliad', 'ejecutor'], proveedor: ['vendor', 'ejecutor', 'aliad'], ejecutor: ['aliad', 'contratist', 'proveedor', 'vendor'], contratist: ['ejecutor', 'aliad', 'vendor', 'proveedor'], empres: ['vendor', 'ejecutor'] })) EQUIV[r] = [...new Set([...(EQUIV[r] || []), ...l])];
const COMUN = /^(?:(?:cort|dat|dia|mes|pas|tot|list|fech|numer|seman|valor|recib)$|cambi|ultim|nuev|falt|recibid|resum|estad|situac|diferenc|compar|evoluc|tendenc|urgent|atras|vencid|pendient|detall|promedi|grafic|histor|period|anterior|actual|mayor|menor|terminad?|complet|cantidad|trimestr|an[io]o?$)/;
const huerfana = (a, Q, o) => Q.toks.every(t => t.tipo !== 'pal' || /^[yeou]$/.test(t.t) || t.vacia || t.niega || t.t in OPS || o.toks.has(t) || a.sabe.has(t.r) || COMUN.test(t.r) || ADJ.some(x => x[0].test(t.r)));
const PERSONA = /\b(?:quien(?:es)?|personal|personas?|gente|trabajan?|trabajamos)\b|^(?:y )?cuantos (?:son|somos|hay) (?:de|del) (?:ecopetrol|applus)\b|\bdonde (?:esta|anda|se encuentra) (?!(?:el|la|los|las|un|una)\b)[a-z]{4,}/;
const puntos = (e, a, Q, t) => { try { return +e.puntaje(Q.plana, t) || 0; } catch (x) { console.warn(`Asistente: ${a.clave}, puntaje de ${e.id}: ${x.message}`); return 0; } };
// ¿Algún especial del tablero reconoce la palabra que se quitó en Q2?
const pesaEn = (a, Q, Q2, c) => (a.m.especiales || []).some(e => { const t = paraArea(a, Q, c, '', ''), p = puntos(e, a, Q, t); return p > .5 && puntos(e, a, Q2, { ...t, q: Q2.crudo, qn: Q2.plana, ql: Q2.q, toks: Q2.toks }) < p - .02; });
function candidatos(a, Q, o, c, abierto0) {
  const aqui = abierto0 === a.clave && a.clave !== 'general', mio = aqui && !o.hayOtra && !TODOS.test(Q.q) && huerfana(a, Q, o), abierto = aqui && !mio ? '' : abierto0;
  const dan = [], extra = { area: o.toks, propias: o.propias }, gente = PERSONA.test(Q.q) && !Q.codigos.length && !/organigrama|schedule/.test(a.clave) ? (/\bquienes (?:son|trabajan|estan|hay)\b/.test(Q.q) ? -.3 : -.12) : 0, plus = gente + (o.explicita ? .3 : o.propias.size ? .16 : o.nombrada ? .09 : o.hayOtra ? -.05 : 0) - (o.hayExplicita && !o.propias.size ? .06 : 0) + (o.previa && !aqui ? .05 : 0) + (aqui ? (mio ? .1 : .03) : 0), t = paraArea(a, Q, c, abierto, Q.nombrado);
  const cosa = /organigrama|schedule/.test(a.clave) && /\bequipos?\b/.test(Q.q) && !PERSONA.test(Q.q) && !/\b(?:equipo de trabajo|integrante|lider|coordinador|cargo|jefe|turno|organigrama|schedule)/.test(Q.q) ? .3 : 0;   // «equipo» casi siempre es una máquina, no la gente
  // «¿Qué ODB…?», «¿cuántas garantías…?»: lo que se pide es de otro tablero, aunque este lo mencione en un campo.
  const cab = (Q.q.match(/^(?:y )?quien(?:es)? (?:tienen?|llevan?|maneja\w*|responden?) (?:mas |menos |por )?([a-z0-9]+)/) || Q.q.match(/^(?:y )?(?:(?:en|de) )?(?:que|cual|donde)\b.*? (?:mas|menos) ([ah]c1)\b/) || Q.q.match(/^(?:y )?(?:que|cuant[oa]s|cual(?:es)?(?: son)?(?: l[oa]s| el| la)?) ([a-z0-9]+)/) || [])[1], rc = cab && raiz(cab), otroTema = rc && /^(?:odb|garanti|asistenci|rutin|hallazg|aspect|dossier|alert|pozo|person|ac1|hc1)$/.test(rc) && PISTA.has(rc) && !PISTA.get(rc).includes(a.clave) && o.nombrada < 1.5 && a.clave !== 'general' && !a.tablas.some(X => (X.frases.get(rc) || []).some(f => f.tipo === 'tabla')) ? .5 : 0;
  const ajeno = deOtro(a, Q).length * .3 + cosa + otroTema;
  // «¿qué cambió este mes?» con un tablero abierto: se entiende de ese tablero.
  const pal = Q.toks.filter(z => z.tipo === 'pal' && !z.vacia), generica = mio && pal.length > 0 && pal.every(z => COMUN.test(z.r));
  for (const e of a.m.especiales || []) { let p = puntos(e, a, Q, t) - ajeno, q; if (p <= .3 && generica) { q = `${Q.plana} en ${a.clave}`; p = puntos(e, a, { ...Q, plana: q }, t) * .98; }
    if (/^dobles?$/.test(e.id) && (o.hayExplicita || o.hayPropia) && !PERSONA.test(Q.q)) p = 0;   // «garantías eléctricas y mecánicas» nombra otro tablero
 if (p > .3) dan.push({ tipo: 'especial', mio, q, p: p + (p >= .8 ? (o.p >= .3 && !o.hayOtra ? .16 : .06) : 0) + (p > .5 ? plus * .8 : 0), a, e, t }); }
  for (const X of a.tablas) { const C = compilar(X, Q, extra); if (X.T.soloNombrada && !C.nombrada && !o.nombrada) continue; const ajena = C.debiles.some(t => PISTA.has(t.r) && !PISTA.get(t.r).includes(a.clave) && !o.toks.has(t)); if (C.hay || C.nombrada) dan.push({ tipo: 'tabla', mio, p: C.puntos + plus + (C.completo ? .14 : 0) - cosa - (ajena ? .14 : 0) - a.tablas.indexOf(X) * .002, a, C }); }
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
// ¿Dos palabras son la misma con otra terminación? («compra» y «comprar», «programado» y «programación»)
const afin = (a, b) => a === b || parecido(a, b) >= 0 || (a.length > 4 && b.length > 4 && Math.abs(a.length - b.length) <= 4 && a.slice(0, 5) === b.slice(0, 5) && (a.startsWith(b) || b.startsWith(a) || (/(?:ar|er|ir|ad|id|cion|ion)$/.test(a) && /(?:ar|er|ir|ad|id|cion|ion)$/.test(b))));
// Un lugar con nombre: pestañas, modos, gráficas y tablas que declara cada área.
function lugar(a, Q, o) {
  const U = Q.toks.filter(x => !x.relleno && !x.mover), nucleo = U.filter(x => !x.vacia && !x.niega && !/^[yo]$/.test(x.t) && !LIGA.test(x.t)); let mejor = null;
  for (const { x, rs } of a.destinos) for (const r of rs) {
    const van = new Set(), hit = r.filter(w => { const y = U.find(z => !van.has(z) && z.r === w) || U.find(z => !van.has(z) && !z.vacia && z.tipo === 'pal' && afin(z.r, w)); if (y) van.add(y); return !!y; }).length; if (!hit) continue;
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
  try { const q = String(pregunta ?? '').slice(0, 300), antes = conv, dt = await dobleTabla(q, c, antes); r = await resolver(q, c); if (dt && !r.privado && !r.manda && !dt.vals.every(v => dichoEn(plano([r.valor, ...[r.partes || []].flat(2)].filter(v => typeof v === 'number').map(v => num(v)).concat(r.texto || '').join(' · ')), v))) r = dt.da(); } catch (e) { console.error(e); r = vestir({ texto: `No pude responder (${e.message}). Pruebe con otras palabras.`, sinDatos: true }); }
  r.ms = Date.now() - t0;
  if (r.destino && !r.accion) ULTIMO = r.destino;
  await acompanar(r, c);
  if (c.S && r.fue && r.destino && r.destino.tabla) dejo = huellaTabla(c.S, r.destino.tabla.id);
  if (r.destino && r.destino.exacto && r.html) { r.html = r.html.replace(/<p class="as-ent as-dif">[\s\S]*?<\/p>/g, ''); r.texto = String(r.texto || '').replace(/\s*El tablero no filtra por [\s\S]*?La lista exacta es la de aquí\./, ''); }
  try { await recordar(r, c); } catch (e) { console.warn(`Asistente: ${e.message}`); }
  if (c.S && !c.S.panel && r.texto) avisar(c, r.fue && r.destino ? `Abrí ${dondeEs(r.destino)}.` : r.texto);
  oir(c);
  return r;
}
// Toda respuesta con lugar lleva la pantalla allá: tablero, pestaña y filtro. app.js la muestra paso a paso y ofrece «Deshacer».
async function acompanar(r, c) {
  if (!r.destino || r.fue || r.hecho || r.accion || r.privado || r.sinDatos || !c.S || !c.ir || typeof document === 'undefined') return;
  const d = completa(r.destino), d2 = d.ficha && !d.tabla && conv && conv.C && conv.C.filtros.length ? { ...d, ...(destinoDe(conv.C) || {}), ficha: null } : d;   // una sola fila: la tabla queda en ella y la ficha se ofrece
  if (!await intento(() => ejecutar(d2, c, { ficha: false, cierra: false, limpia: true }), false)) return;
  r.fue = true; if (d2.exacto) r.destino.exacto = true;
  const pie = [d.ficha ? irA(d, 'Abrir la ficha') : '', angosta() ? irA({ ...d, ficha: null }, 'Ver en el tablero') : ''].join('');
  r.html = r.html.replace(/(<div class="as-pie"><span>[^<]*<\/span>)<button[^>]*data-as="ir"[\s\S]*?<\/button>/, (_, x) => x + (pie && `<span class="as-pb">${pie}</span>`));
}
// Maneras de decir lo mismo que se cambian antes de buscar: «…, ábralo», «quién la fabrica», «qué me muestra el tablero X».
function llana(p) {
  let s = String(p).trim().replace(/^[¿¡\s]+|[?!.\s]+$/g, ''); const q = plano(s);
  s = s.replace(/[\s,;:]+(?:deme|d[ií]game|quiero)(?: las)? (?:dos|ambas) cifras$/i, '');
  const ab = s.match(/^(.{4,}?)\s*,\s*(?:[aá]bral[oa]s?|mu[eé]stremel[oa]s?|ll[eé]veme)$/i); if (ab) s = `abra ${ab[1]}`;
  s = s.replace(/\bqui[eé]n(es)? (la |lo |las |los )?(?:fabrican?|suministran?|proveen?|venden?)\b/i, (m, a, b) => `de qué proveedor es ${b ? 'esa' : ''}`.trim());
  if (/^(?:que|cual) (?:me |nos )?(?:muestra|trae|tiene|informacion (?:trae|tiene|muestra)) el tablero /.test(q)) s = s.replace(/^.*?el tablero /i, 'para qué sirve el tablero ');
  return s.replace(/\b(m[aá]s )fresc([oa]s?)\b/gi, '$1reciente');
}
// Un dato de la única cosa de la que se venía hablando: «¿quién la fabrica?», «¿en qué porcentaje va?» tras una orden.
async function deEso(Q, c) {
  if (!conv || !conv.clave || conv.clave === 'general' || Q.codigos.length || Q.fechas.length) return null;
  const el = (!conv.C || conv.clave === 'organigrama') && conv.q && Q.q.match(/^(?:y |e )?(?:cual|cuales|quien|quienes|cuant[oa]s) (?:de|entre) (?:ell[oa]s|es[oa]s) (?:es |son |estan? |hay )?(.+)$/);
  if (el) { const g = conv, u = ULTIMO, r = await enTablero(conv.clave, `${plano(conv.q).replace(/[¿?]/g, '')} ${el[1]}`, c); if (r && !r.incompleta && r.texto !== (g.r || {}).texto) return r; conv = g; ULTIMO = u;
    // Si la respuesta anterior fue una lista de nombres, se mira cada uno en su ficha.
    const tb = String((g.r || {}).html || '').match(/<tbody>([\s\S]*?)<\/tbody>/), ns = tb ? [...tb[1].matchAll(/<tr[^>]*>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => quita(x[1]).split(' · ')[0].trim()).filter(x => x.length > 4) : [], pal = raices(el[1].replace(/^(?:de|del|en) (?:el |la |los |las )?/, ''));
    if (g.clave === 'organigrama' && ns.length && ns.length <= 12 && pal.length) {
      const si = []; for (const x of ns) { const z = await enTablero('organigrama', `quien es ${x}`, c); if (z && !z.sinDatos && pal.every(w => raices(z.texto).includes(w))) si.push(x); } conv = g; ULTIMO = u;
      return vestir({ html: `<p class="as-d">${si.length ? `<b>${h(rayar(si))}</b>.` : `Ninguno: de ${ns.length === 1 ? `la persona de la lista, ${h(ns[0])},` : `las ${ns.length} personas de la lista`} no hay quien cumpla «${h(el[1])}».`}</p>`, valor: si.length, destino: (g.r || {}).destino }, A[g.clave] && A[g.clave].listo); } }
  const q = Q.q.replace(/^(?:y|e) /, ''), k = conv.q && leer(conv.q, Q.hoy).codigos, s = k && k.length === 1 && k[0].clase !== 'modulo' ? k[0].cod : '';
  if (!s || Q.toks.length > 7 || !/^(?:de que|en que|que|cual|cuando|cuanto|donde|quien|como) /.test(q) || /\b(?:mas|menos|mejor|peor|cual de|l[oa]s que)\b/.test(q) || nombra(Q)) return null;
  const pide = Q.toks.filter(t => !t.vacia && !t.relleno && !(t.t in OPS)); if (!pide.length && !/\b(?:proveedor|porcentaje)\b/.test(q)) return null;
  const de = k[0].clase === 'odb' ? `la ODB ${s}` : s, g = conv, u = ULTIMO, r = await enTablero(conv.clave, `${q.replace(/ (?:esa|ese|eso|la|lo)$/, '').replace(/ (?:va|esta|es|lleva)$/, '')} de ${de}`, c);
  if (r && !r.sinDatos && !r.incompleta && plano(r.texto).includes(plano(s)) && plano(r.lead || r.texto) !== plano((g.r || {}).lead || '')) return r;
  conv = g; ULTIMO = u; return null;
}
// Dos preguntas que comparten de qué se habla: «biocampamentos: cómo va en obra y cuántos dossieres críticos tiene», «el 566, cuándo llega y qué asistencias».
async function mismoSujeto(Q, c) {
  const s = Q.q.replace(/\s+/g, ' ').trim(), m = s.match(/^(.+?) y (?=(?:cuant[oa]s?|que|cual(?:es)?|quien(?:es)?|cuando|donde|como)\b)(.+)$/); if (!m) return null;
  const R = await Promise.all([m[1], m[2]].map(x => rango(leer(x), null))), k2 = (R[1].lista.find(x => x.nombrada && x.propias.size && x.k !== 'general') || {}).k || (/\bdossier/.test(leer(m[2]).q) ? 'dossieres' : ''); if (!k2) return null;
  const Q1 = leer(m[1]), Q2 = leer(m[2]); if (Q2.codigos.length) return null;
  const k = Q1.codigos.length === 1 ? Q1.codigos[0] : null, ini = !k && Q1.toks.find(t => !/^(?:para|de|del|en|el|la|los|las)$/.test(t.t)), num = !k && !ini ? null : s.match(/^(?:para |de |del |en )?(?:el |la )?(\d{3,4})\b/);
  const dos = [...new Set([k2, ...(/^(?:dossieres|facilidades)$/.test(k2) ? ['qa'] : [])])], a3 = (await Promise.all(dos.map(x => area(x, c)))).filter(Boolean);
  const de = k ? k.cod : num ? `CASE-${num[1].padStart(4, '0')}` : ini && ini.tipo === 'pal' && ini.t.length > 2 && !(ini.t in OPS) && !COMUN.test(ini.r) && a3.some(a => a.tablas.some(X => camposDe(X, ini.r).size)) ? ini.t : ''; if (!de) return null;
  if (R[0].lista.some(x => x.k === k2 && x.nombrada)) return null;
  const g = conv, u = ULTIMO, p1 = (num && !k ? m[1].replace(num[1], de) : m[1]).replace(/\b(?:digame|deme|quiero saber|necesito saber)\b/g, ' ').replace(/^(?:para )(?:el )?/, '').replace(/\s+/g, ' ').trim(), p2 = `${m[2].replace(/\b(?:le|les) (?=\w)/g, '').replace(/ (?:tiene|lleva) calidad$/, '').replace(/ (?:tiene|tienen|lleva|hay que tener listas?|hay que tener)$/, '')} de ${de}`;
  const p0 = p1.replace(/ (?:en|de) (?:la )?(?:obra|construccion)\b/, ''), r1 = await resolver(p0, c, 1), malo = r => !r || r.sinDatos || r.incompleta;
  let r2 = null; for (const x of k ? [k2] : [...dos].reverse()) { r2 = await enTablero(x, p2, c); if (!malo(r2)) break; } if (malo(r2) && !k) r2 = await resolver(p2, c, 1);
  if (malo(r1) || malo(r2) || r1.accion || r1.texto === r2.texto) { conv = g; ULTIMO = u; return null; }
  return juntas([r1, r2]);
}
// Comparar dos cortes («¿cuál se actualizó más reciente, calidad o taladros?») o dos llegadas del taladro («¿al 0008 o al 0391?»).
async function dosFechas(Q, c) {
  const q = Q.q, fin = async (cab, l, tarde, dice, destino, k) => { const o = [...l].sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0) * (tarde ? -1 : 1)), n = Math.abs(Math.round((Date.parse(o[0].f) - Date.parse(o[1].f)) / 864e5)); return vestir({ html: `<p class="as-d">${n ? dice(o, `${num(n)} ${n === 1 ? 'día' : 'días'}`) : `${h(o[0].n)} y ${h(o[1].n)} tienen la misma fecha.`}</p>${tablaHtml(cab, o.map(x => [h(x.n), h(L.fmtFecha ? L.fmtFecha(x.f) : fmt({ tipo: 'fecha' }, x.f))]))}`, valor: n, destino }, await area(k, c)); };
  const cl = q.match(/\b(?:taladro|rig|entra|llega)\b/) && /\b(?:primero|antes|despues|ultimo)\b/.test(q) && q.match(/(?:^|[ ,])(?:al?|el|en|la)? ?(?:case|cluster|locacion)?[ -]?(\d{3,4}) [ou] (?:al?|el|en|la)? ?(?:case|cluster|locacion)?[ -]?(\d{3,4})$/);
  if (cl) { const l = []; for (const x of [cl[1], cl[2]]) { const n = `CASE-${x.padStart(4, '0')}`, r = await enTablero('taladro', `cuando llega el taladro a ${n}`, c), m = r && !r.sinDatos && plano(r.texto).includes(plano(n)) && plano(r.texto).match(/\b\d{1,2} [a-z]{3} \d{4}\b/), f = m && L.leerFecha(m[0], Q.hoy); if (!f || !f.desde) return null; l.push({ n, f: f.desde, d: r.destino }); }
    const tarde = /\b(?:despues|ultimo)\b/.test(q); return fin(['Clúster', 'Llega el taladro'], l, tarde, (o, n) => `El taladro llega ${tarde ? 'después' : 'primero'} a <b>${h(o[0].n)}</b>, ${n} ${tarde ? 'después' : 'antes'} que a ${h(o[1].n)}.`, l[0].d, 'taladro'); }
  if (!/\b(?:corte|actualiz\w*)\b/.test(q) || !/\b(?:cuant[oa]s dias|diferencia|recient\w*|ultimo|primero|antes|viej\w*)\b/.test(q)) return null;
  const m = q.match(/\b(?:de|del?|entre|tablero|corte) (?:el |la |los |las )?((?:\w+ ?){1,4}?),? (?:o|u|y|al|contra|que) (?:el |la |los |las )?(?:de )?(?:el |la |los |las )?((?:\w+ ?){1,4})$/); if (!m) return null;
  const P = await portada(c), l = []; for (const x of [m[1], m[2]]) { const z = (await rango(leer(x), null)).lista.filter(y => y.k !== 'general' && y.nombrada).sort((a, b) => b.propias.size - a.propias.size || b.p - a.p)[0], a = z && await area(z.k, c), tb = a && (P.tableros || []).find(y => y.clave === z.k), f = tb && tb.corte || a && a.corte; if (!z || !/^\d{4}-\d\d-\d\d/.test(String(f))) return null; l.push({ n: tituloTab(z.k), f: String(f).slice(0, 10), k: z.k }); }
  if (l[0].k === l[1].k) return null;
  const viejo = /viej|primero|antes/.test(q); return fin(['Tablero', 'Corte'], l, !viejo, (o, n) => `El corte más ${viejo ? 'antiguo' : 'reciente'} es el de <b>${h(o[0].n)}</b>: ${n} ${viejo ? 'antes' : 'después'} que ${h(o[1].n)}.`, { sec: 'inicio', tab: 'inicio' }, 'general');
}
// «…según el organigrama y según el schedule»: la misma pregunta en cada tablero.
async function segunCada(Q, c) {
  const m = Q.q.match(/^(.+?) (?:segun|en|para) (?:el |la |los |las )?(\w+) y (?:segun|en|para) (?:el |la |los |las )?(\w+)$/); if (!m || !/\bcuant/.test(m[1])) return null;
  const ks = []; for (const x of [m[2], m[3]]) { const z = (await rango(leer(x), null)).lista.find(y => y.nombrada && y.propias.size && y.k !== 'general'); if (!z) return null; ks.push(z.k); } if (ks[0] === ks[1]) return null;
  const g = conv, q = m[1].replace(/^(?:la |el |los |las )?(gente|personas?|equipos?) (de(?:l)? .+?) cuant[oa]s (?:son|hay|estan)$/, (_, a, b) => `cuantas ${a === 'gente' ? 'personas' : a} hay ${b}`), rs = []; for (let i = 0; i < 2; i++) { const r = await enTablero(ks[i], `${q} en ${[m[2], m[3]][i]}`, c); if (!r || r.sinDatos || r.incompleta) { conv = g; return null; } rs.push(r); }
  return juntas(rs);
}
// «cuántas actividades atrasadas tiene biocampamentos y cuántas gtc»: la segunda parte solo cambia el valor.
async function otroValor(Q, c) {
  const m = Q.q.match(/^(cuant[oa]s (?:\w+ ){1,4}(?:tienen?|hay|son|llevan?|estan)(?: (?:en|de|del))? (?:el |la |los |las )?)(\w{3,}) y cuant[oa]s (?:tienen? |en |de |del |son de )?(?:el |la |los |las )?(\w{3,})$/); if (!m) return null;
  const [r1, r2] = [raiz(m[2]), raiz(m[3])], { lista } = await rango(Q, c), ab = lista.find(x => x.abierta && x.k !== 'general'), van = [...new Set([...(ab ? [ab.k] : []), ...lista.filter(x => x.k !== 'general' && (x.nombrada || x.abierta || x.p >= .4)).map(x => x.k)])].slice(0, 4);
  for (const k of van) { const a = await area(k, c); if (!a || !a.tablas.some(X => { const s2 = camposDe(X, r2); return [...camposDe(X, r1)].some(x => s2.has(x)); })) continue;
    const g = conv, rs = []; for (const v of [m[2], m[3]]) { const r = await enTablero(k, m[1] + v, c); if (r && !r.sinDatos && !r.incompleta) rs.push(r); } if (rs.length === 2 && rs[0].texto !== rs[1].texto) return juntas(rs); conv = g; }
  return null;
}
async function resolver(pregunta, c, vuelta = 0) {
  CTX = c; pregunta = L.sinSaludo(pregunta); if (!vuelta) pregunta = llana(pregunta);
  let Q = leer(pregunta); if (!Q.toks.length) return vestir(di('Escriba una pregunta.', { hecho: false }));
  // «¿Quién maneja garantías?» pregunta por la persona del equipo, no por los proveedores de ese tablero.
  if (!vuelta && /^quien(?:es)? (?:maneja\w*|lleva\w*|atiende\w*|gestiona\w*|se encargan? de|responden? por) (?:el |la |los |las )*(?:garantias?|inventarios?|preservacion|tracking|asistencias?|qa|calidad|logistica|materiales|planeacion|perforacion)$/.test(Q.q)) { const que = Q.q.match(/(\w+)$/)[1], r = await enTablero('organigrama', `quien lleva las ${que}`, c); if (r && !r.sinDatos && !r.incompleta) { if (que && !/^quien lleva las /.test(Q.q)) return resolver(`quien lleva las ${que}`, c); } }
  // «¿Qué tableros están más viejos?»: pregunta por los tableros mismos.
  if (!vuelta && /^(?:que|cual(?:es)?) (?:de los )?tableros? /.test(Q.q) && /\b(?:viej\w*|antigu\w*|recient\w*|actualiz\w*|desactualiz\w*|corte)\b/.test(Q.q)) { const g = conv, r = await enTablero('general', Q.crudo, c); if (r && !r.sinDatos && !r.incompleta) return r; conv = g; }
  if (!vuelta) { const d = await loQueHay(Q, c); if (d) return d; }
  if (!vuelta && !PRIVADO.test(Q.q)) { const d = await deEso(Q, c) || await dosFechas(Q, c) || await segunCada(Q, c) || await otroValor(Q, c) || await mismoSujeto(Q, c); if (d) return d; }
  if (!vuelta) { const d = await dobles(Q, c); if (d) return d; }
  // Un dato que ningún tablero trae («¿cuánto pesa…?»): se dice, en vez de contestar otra cosa.
  const falta1 = Q.q.match(/\bcuanto (pesan?|miden?|consumen?)\b|\b(?:que|cual es el|cual es la|el|la) (color|tamano|altura|ancho|clima|salario|sueldo|marca|temperatura)(?: (?:tiene|de|del|hace|gana)\b|$)/);
  const sinW = falta1 && leer(Q.q.replace(new RegExp(`\\b${falta1[1] || falta1[2]}\\b`), ' '), Q.hoy);
  if (falta1 && vuelta < 2) { const w = raiz(falta1[1] || falta1[2]), z = (await rango(Q, c)).lista.filter(x => x.k !== 'general' && (x.nombrada || x.abierta || x.p >= .45)), ks = z.some(x => x.nombrada) ? z.filter(x => x.nombrada) : z, hay = await Promise.all(ks.map(async ({ k }) => { const a = await area(k, c); return a && a.tablas.some(X => [...X.frases.values()].some(l => l.some(f => f.tipo === 'campo' && f.rs.includes(w)))) || !!a && pesaEn(a, Q, sinW, c); })); if (!hay.some(Boolean)) return vestir(di(`Ese dato no está: ningún tablero trae «${falta1[1] ? `cuánto ${falta1[1]}` : falta1[2]}».`, { sinDatos: true, hecho: false })); }
  // «¿Diferencia entre HC1 y AC1?»: las dos definiciones.
  const dif = !vuelta && Q.q.match(/^(?:cual es |que |explique )?(?:la |hay )?(?:de )?diferencias? (?:hay )?(?:entre|de) (?:un |una |el |la )?([a-z0-9]+(?: [a-z]+)?) y (?:un |una |el |la )?([a-z0-9]+(?: [a-z]+)?)$/);
  if (dif) { const g = conv, rs = []; for (const x of [dif[1], dif[2]]) { const r = await resolver(`que es ${x}`, c, 1); if (!r || r.sinDatos || r.incompleta || conv && conv.C) break; rs.push(r); } if (rs.length === 2 && rs[0].texto !== rs[1].texto) return juntas(rs); conv = g; }
  // Un nombre solo («Hitachi») desde el inicio: dónde aparece.
  if (!vuelta && !conv && (!c || !c.S || /^(?:inicio|)$/.test(c.S.tab || '')) && (!c || c.S || !c.clave || /^(?:inicio|general)$/.test(c.clave))) { const u = Q.toks.filter(t => !t.vacia && !t.relleno); if (Q.toks.length === 1 && u.length === 1 && u[0].tipo === 'pal' && u[0].t.length > 3 && !COMUN.test(u[0].r) && !(u[0].t in OPS)) { const en = (await Promise.all(CLAVES.filter(k => k !== 'general').map(async k => { const a = await area(k, c); return a && a.tablas.some(X => [...camposDe(X, u[0].r)].some(z => /vendor|proveedor|ejecutor|aliado|contratista|fabricante|responsable/i.test(X.K.get(z).nombre))); }))).filter(Boolean).length; if (en > 1) { const r = await resolver(`todo sobre ${u[0].t}`, c, 1); if (r && !r.sinDatos) return r; conv = null; } } }
  // Modo de escribir: «filtre por…», «lléveme a…», «muéstreme…»
  const vi = Q.toks.find(t => !t.relleno && !/^(quiero|necesito|por|favor|puede|podria|deseo|ahora|y|quisiera|me|puedo|gustaria|ya|bueno|listo|ok|hola)$/.test(t.t)), vf = Q.toks.length > 1 && Q.toks[Q.toks.length - 1];
  const v0 = vf && !(vi && (VERBO.test(vi.t) || MUESTRA.test(vi.t))) && /^(?:abrir|abra(?:lo|la|los|las)?|abre(?:lo|la)?|ir|mostrar|muestre(?:lo|la|los|las)?)$/.test(vf.t) && !/^(?:por|para|de|sin|a)$/.test(vf.antes) ? vf : vi;   // «garantías, abrir»
  const mueve = !!v0 && VERBO.test(v0.t) && !(v0.t === 'entre' && Q.toks.indexOf(v0) > 0), muestra = !!v0 && MUESTRA.test(v0.t);
  if (mueve || muestra) { v0.mover = true; v0.vacia = true; }
  const o = vuelta && vuelta < 3 ? null : await orden(Q, c); if (o) return vestir(o);
  const R = await rango(Q, c, vuelta !== 1), { r: puntos, lista, abierto } = R;

  // --- «Lléveme allá», «ábralo en el tablero»: al lugar de la última respuesta
  if (ULTIMO && /^(?:(?:quiero |quisiera |puedo )?(?:muestremel[oa]|muestramel[oa]|ensenemel[oa]|muestrel[oa]|verl[oa]|abramel[oa]|abrirl[oa])|lleveme)(?: por favor)?$|^(?:(?:lleve(?:me)?|lleva(?:me)?|vamos|vaya|ir|abra(?:lo|la|los|las)?|abrir(?:lo|la)?|muestre(?:me)?(?:lo|la|los|las)?|ver(?:lo|la|los|las)?|pase(?:me)?) )?(?:para |por |a |en |hasta )?(?:alla|alli|ahi|ese lugar|esa pantalla|ese tablero|el tablero|al tablero|la pantalla)$|^(?:abralo|abrala|abralos|abralas|vamos)$/.test(Q.q)) { const ok = !(c.S && c.ir) || await intento(() => ejecutar(ULTIMO, c), false); return vestir({ ...di(ok ? `Abrí ${dondeEs(completa(ULTIMO))}.` : `No pude abrir ${dondeEs(completa(ULTIMO))}.`), destino: ULTIMO, accion: 'ir' }); }
  // «Muéstremelas»: la lista de lo que se contó; si la respuesta no salió de una tabla, su lugar.
  if (ULTIMO && /^(?:quiero |quisiera |puedo )?(?:muestremel[oa]s|muestramel[oa]s|ensenemel[oa]s|muestrel[oa]s|verl[oa]s|abramel[oa]s)(?: por favor)?$/.test(Q.q)) { const X = conv && (conv.C || conv.C2); if (X) return cerrar({ tipo: 'tabla', a: X.X.a, C: { ...X, op: 'listar', agrupa: false, grupo: [], distintos: '', campo: '', extremo: 0 } }, Q, c, { muestra: true, mueve: true }); if (conv && conv.r && conv.r.html && !conv.r.sinDatos) { if (c.S && c.ir) await intento(() => ejecutar(ULTIMO, c), false); return { ...conv.r, fue: true }; } return resolver('lleveme alla', c, 2); }
  // --- Señalar una fila de la respuesta anterior: «abra la segunda», «el primero»
  const nth = conv && conv.filas && conv.filas.length && Q.q.match(/^(?:(?:abra|abrir|abre|muestre\w*|ver|detalle|la ficha|ficha)\b.*?)?(?:y |el |la |los |las )*\b(primer[oa]?|segund[oa]|tercer[oa]?|cuart[oa]|quint[oa]|ultim[oa]|numero \d+)$/);
  const laFicha = conv && Q.q.match(/^(?:abra\w*|abrir|abre|muestre\w*|ver|lleveme a) (?:la |su |esa |el )?(?:ficha|detalle)$|^(?:abra|abrala|abralo|abrala|mas detalle|detalle|detalles)$/);
  if (nth || (laFicha && conv.filas && conv.filas.length)) { const i = nth ? (/^numero/.test(nth[1]) ? +nth[1].slice(7) - 1 : { prim: 0, segu: 1, terc: 2, cuar: 3, quin: 4, ulti: conv.filas.length - 1 }[nth[1].slice(0, 4)]) : 0, f = conv.fila && !nth ? conv.fila : conv.filas[i], X = conv.C && conv.C.X; if (f && X) return cerrar({ tipo: 'tabla', a: X.a, C: { ...conv.C, filtros: [...conv.C.filtros, { op: 'libre', ps: [''], txt: '', solo: f }] } }, Q, c, { fila: f, mueve }); }

  // Un nombre suelto («emerson»): solo palabras que ningún tablero usa como tema.
  const sus = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia); Q.desnuda = sus.length > 0 && sus.length <= 3 && Q.toks.length <= 4 && Q.toks.every(t => t.tipo === 'pal') && !/^(?:que|cual|cuant|como|cuando|donde|quien)/.test(Q.q) && sus.every(t => t.t.length > 3 && !(t.t in OPS) && !PISTA.has(t.r) && !COMUN.test(t.r) && !ADJ.some(x => x[0].test(t.r)) && !Object.values(SIN || {}).some(l => l.some(w => w.includes(t.r))));
  Q.nombrado = (lista.find(x => x.nombrada && x.k !== 'general') || {}).k || ''; Q.dichos = lista.filter(x => x.propias.size).map(x => x.k);
  const nt = vuelta ? null : await sinTablero(Q, R, c, mueve || muestra); if (nt) return nt;
  // --- ¿Continúa la conversación?
  if (!vuelta) { const s = await enLaPantalla(Q, c, R, mueve, true); if (s) return s; }   // la persona cambió los filtros después de la última respuesta
  if (conv && (!vuelta || vuelta > 1) && !/^cuant[oa]s (?!de )\w+ .* y cuant[oa]s \w+/.test(Q.q)) {   // dos conteos completos no siguen a nada
    const s = await seguimiento(Q, c, R, mueve); if (s) return s;
  }
  if (!vuelta) { const s = await enLaPantalla(Q, c, R, mueve, false); if (s) return s; }
  // --- Tableros por mirar: los que la pregunta sugiere y el abierto; si no alcanza, todos.
  const clase = Q.codigos.length && !lista[0].nombrada, primera = lista.filter(x => x.p >= .5).slice(0, 4).map(x => x.k);
  if (abierto && !primera.includes(abierto)) primera.push(abierto);
  if (conv && !vuelta && A[conv.clave] && !primera.includes(conv.clave)) primera.push(conv.clave);
  if (!primera.includes('general')) primera.push('general');
  let dan = [], hechas = new Set(), lugares = [];
  const mira = async ks => { const as = await Promise.all(ks.filter(k => !hechas.has(k)).map(k => { hechas.add(k); return area(k, c); })); for (const a of as) if (a) { dan.push(...candidatos(a, Q, puntos[a.clave], c, abierto)); const l = lugar(a, Q, puntos[a.clave]); if (l) lugares.push({ ...l, p: l.p + (puntos[a.clave].nombrada ? .12 : 0) + (puntos[a.clave].abierta ? .06 : 0) + (puntos[a.clave].previa ? .08 : 0) }); } if (COMO.test(Q.q) || /^que (?:es|son)\b/.test(Q.q)) for (const x of dan) if (x.tipo === 'tabla' && (x.C.filtros.length && !COMO.test(Q.q))) continue; else if (x.tipo === 'tabla' && !x.bajo) { x.bajo = true; x.p -= .35; } else if (x.tipo === 'cifra' && x.x.como && !x.alto) { x.alto = true; x.p += .06; }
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
  { const f = dan[0] && inventado(dan[0].a, Q); if (f) return f; }
  if (l && l.x.ir && l.hit === l.de && l.resto.length && l.propio && muestra && dan[0] && dan[0].p < .85) return moverse(Q, c, { lugar: l, abierto });
  // Una pregunta («cuántos…», «cuál…») se contesta aunque un lugar se llame igual; solo se abre el lugar si no hay respuesta.
  const pide = /^(?:y )?(?:cuant|cual|quien|cuando|que |por que|como )/.test(Q.q);
  if (l && l.x.ir && l.hit === l.de && !l.resto.length && l.propio && !(pide && dan[0] && dan[0].p >= .5) && (muestra ? !(dan[0] && dan[0].p >= .97 && dan[0].tipo !== 'tabla') && !(dan[0] && dan[0].tipo === 'tabla' && dan[0].C.filtros.length && firme(dan[0])) : !firme(dan[0]))) return moverse(Q, c, { lugar: l, abierto });
  const mejor = dan[0];
  if (!mejor || (mejor.tipo === 'tabla' && mejor.C.cubre < .5) || mejor.p < .5) { const b = await respaldo(Q, c, dan, vuelta); if (b) return b; }
  if (!mejor) return noSe(Q, c, dan);
  const r = await cerrar(mejor, Q, c, { muestra, dan });
  // «Quiero ver…», «muéstreme…»: además de responder, se va a la pestaña o gráfica que nombró; si no nombró ninguna, al lugar de la respuesta.
  if (muestra && !r.fue && !r.accion && !r.privado && c.S && c.ir) {
    const full = l && l.x.ir && l.hit === l.de && l.propio && (l.de > 1 || l.a.clave === mejor.a.clave), d = full ? completa(l.x.ir) : !r.sinDatos && !angosta() ? r.destino : null;
    if (d && await intento(() => ejecutar(d, c), false)) { r.fue = true; r.destino = d; r.html = r.html.replace(/<\/div>$/, `<p class="as-ent">${ico('flecha')}<span>Abrí ${h(dondeEs(d))}${full ? `: ${h(min(l.x.texto || l.x.nombres[0]))}` : ''}.</span></p></div>`); }
  } else if (muestra && !(c.S && c.ir) && l && l.x.ir && l.hit === l.de && l.propio && (l.de > 1 || l.a.clave === mejor.a.clave)) r.destino = completa(l.x.ir);
  return r;
}

// =====================================================================================================
// 8b. Preguntas de varias partes, tableros que no existen y nombres inventados
// =====================================================================================================
const CABEZA = '(?:cuant[oa]s?|cual(?:es)?|quien(?:es)?|cuando|donde|como|que|(?:en|de|a|por|con|para|desde|hasta) (?:que|cual|quien|quienes|donde|cuando|cuant[oa]s?))\\b';
const leadDe = r => quita((String(r.html || '').match(/<p class="as-d">([\s\S]*?)<\/p>/) || ['', r.lead || String(r.texto || '').split('\n')[0]])[1]);
const JUNTA = new RegExp(`\\s*(?:,|\\?|;|\\by\\b|\\be\\b)(?:\\s*(?:y|tambien|ademas|luego|de es[oa]s|de ell[oa]s|de est[oa]s)\\b)*\\s*¿?\\s*(?=${CABEZA})`, 'g'), VB = /\b(?:hay|son|estan|esta|tiene|tienen|tenemos|quedan|siguen|van|existen|llevan|faltan)\b/;
// «¿cuántas hay y cuántas siguen abiertas?» → ['¿cuántas hay', 'cuántas siguen abiertas']
function partir(Q) {
  const s = plano(Q.crudo).replace(/[¿¡!"«»]/g, ' ').replace(/[?.\s]+$/, '').replace(/\s+/g, ' ').trim(), ps = []; let ini = 0;
  for (const m of s.matchAll(JUNTA)) { if (!m[0].trim() || m.index <= ini) continue; ps.push(s.slice(ini, m.index).trim()); ini = m.index + m[0].length; }
  ps.push(s.slice(ini).trim());
  if (ps.length < 2 || ps.length > 4) return null;
  const pide = new RegExp(`(?:^|\\s)${CABEZA}`);
  // «De la disciplina eléctrica, cuántos pendientes hay y cuántos están vencidos»: lo del comienzo vale para cada parte.
  if (!pide.test(ps[0]) && !VB.test(ps[0]) && !/^(?:hay|tenemos|diga|deme|muestre|ver|liste|y|e)\b/.test(ps[0]) && ps.length > 1) { const cab = ps.shift(), de = /^(?:de|del|en|con|sin|para|por|entre)\b/.test(cab) ? cab : `de ${cab}`; if (ps.length < 2) return null; ps.forEach((p, i) => { ps[i] = `${p} ${de}`; }); return ps; }
  if (ps.some(p => { const T = leer(p).toks; return T.length < 2 || !T.some(t => !t.vacia || /^(?:cuant\w+|mas|menos)$/.test(t.t)); })) return null;
  if (!pide.test(ps[0]) && !/^(?:hay|tenemos|diga|deme|muestre|ver|liste)/.test(ps[0]) && leer(ps[0]).toks.filter(t => !t.vacia).length < 1) return null;
  if (/^(?:y |e )?(?:compar|diferenc)/.test(ps[0]) || /\b(?:entre|segun|lo|la|los|las|el|sepa|se|diga|digame|saber|explique|explicar)$/.test(ps[0])) return null;
  // «cuántas abiertas y cuántas cerradas hay en M4»: lo que sigue al verbo vale para las dos.
  const u = ps[ps.length - 1].match(/\b(?:hay|tiene|tienen|tenemos|quedan|van|existen)\b ?(.*)$/); if (u) for (let i = 0; i < ps.length - 1; i++) if (!VB.test(ps[i])) ps[i] += ` ${u[0]}`;
  // «a cuántas les falta la RSPA y a cuántas el KOM»: el verbo de la primera vale para las que no traen uno.
  const vb = ps[0].match(/\bcuant[oa]s ((?:les |le |se |nos )?(?:faltan?|requieren?|necesitan?|tienen?|deben?|llevan?|queda[n]?))\b/); if (vb) for (let i = 1; i < ps.length; i++) ps[i] = ps[i].replace(/^((?:(?:a|en|de|con|para|por) )?cuant[oa]s) (?=(\S+)( \S+)?)/, (m, p, a, b) => /^(?:el|la|los|las|un|una)$/.test(a) || (/^(?:les |le |se |nos )/.test(vb[1]) && !/^(?:les|le|se|nos|no|ya|estan|son|hay|tienen|siguen|quedan)$/.test(a) && !VB.test(ps[i])) ? `${p} ${vb[1]} ` : m);
  return ps;
}
// «Del frente Exteriores: cuántas alertas hay y cuántas bloquean», «cuántas garantías son de M3 y cuántas de M4»: las dos partes sobre la misma tabla.
// Lo que se dijo en la primera vale para la segunda, salvo que la segunda diga otro valor del mismo campo.
async function dobleTabla(pregunta, c, antes) {
  const Q = leer(L.sinSaludo(pregunta)); if (PRIVADO.test(Q.q) || !/ (?:y|e) .*\bcuant/.test(Q.q) || /\bfaltan?\b/.test(Q.q)) return null;   // «les falta A y a cuántas B» son dos preguntas aparte: juntas, las dos faltas se encadenarían
  const ps = partir(Q); if (!ps || ps.some(p => !/\bcuant[oa]s\b/.test(p))) return null;
  const { lista, r } = await rango(Q, c, false), nom = lista.find(x => x.nombrada && x.k !== 'general'), ks = nom ? [nom.k] : lista.filter(x => x.p >= .45).slice(0, 5).map(x => x.k); let mejor = null;
  for (const k of ks) { const a = await area(k, c); if (!a) continue;
    for (const X of a.tablas) {
      const ex = { area: r[k].toks }, C0 = compilar(X, leer(ps[0]), ex); if (!C0.deTabla || C0.no.length || C0.cubre < .97 || C0.op !== 'contar' || C0.agrupa || C0.dudas) continue;
      const cs = [C0]; let ok = true; for (const p of ps.slice(1)) { const C1 = compilar(X, leer(p), {}); if (C1.no.length || C1.cubre < .97 || C1.op !== 'contar' || C1.agrupa || !C1.filtros.length || C1.dudas > 1 || C1.filtros.some(f => f.op === 'libre')) { ok = false; break; } const van = new Set(C1.filtros.map(f => f.k)); cs.push({ ...C1, filtros: [...C0.filtros.filter(f => !van.has(f.k)), ...C1.filtros] }); }
      if (ok && a.tablas.some(Y => Y !== X && ps.slice(1).some(p => leer(p).toks.some(t => !t.vacia && (Y.frases.get(t.r) || []).some(f => f.tipo === 'tabla' && f.rs.length === 1) && !(X.frases.get(t.r) || []).some(f => f.tipo === 'tabla'))))) ok = false;
      if (ok && (!mejor || C0.puntos + (C0.completo ? .2 : 0) > mejor.p)) mejor = { p: C0.puntos + (C0.completo ? .2 : 0), a, cs };
    } }
  if (!mejor) return null; const { a, cs } = mejor, vals = cs.map(C => filasDe(C).length);
  return { vals, da: () => { const T = cs[0].X.T, dice = C => C.filtros.length ? ` (${C.filtros.map(f => entiende(C.X, f)).join(' · ')})` : ' en total'; const r = vestir({ html: `<p class="as-d">${cs.map((C, i) => `<b>${num(vals[i])}</b> ${h(vals[i] === 1 ? T.uno : T.varios)}${h(dice(C))}`).join(' · ')}.</p>`, valor: vals[0], partes: vals, destino: destinoDe(cs[0]) }, a); conv = { clave: a.clave, q: pregunta, C: cs[cs.length - 1], r, filas: filasDe(cs[cs.length - 1]), fila: null }; return r; } };
}
const sinSug = html => html.replace(/<div class="as-sug">(?:(?!<\/div>)[\s\S])*<\/div>(?=<\/div>$)/, '');
function juntas(rs) {
  const u = rs[rs.length - 1], b = rs.find(r => !r.sinDatos) || rs[0];
  // Con listas de por medio, primero las cifras: la segunda no puede quedar al fondo.
  const ls = rs.map(r => leadDe(r).trim().replace(/\.$/, '')), larga = rs.slice(0, -1).some(r => /<table|<ul/.test(r.html || '')), cab = larga && ls.every(l => l && l.length < 170 && /\d/.test(l)) ? `<p class="as-d">${ls.map(h).join(' · ')}.</p>` : '';
  return { ...b, manda: false, html: cab + rs.map((r, i) => i < rs.length - 1 ? sinSug(r.html) : r.html).join(''), texto: (cab ? `${ls.join(' · ')}.\n` : '') + rs.map(r => r.texto).join('\n'), valor: b.valor, partes: rs.map(r => r.valor), sinDatos: rs.every(r => r.sinDatos), sugerencias: u.sugerencias };
}
// Campos de los que una palabra es valor: «schneider» → proveedor.
const camposDe = (X, r) => new Set((X.frases.get(r) || []).filter(f => f.tipo === 'valor' && f.rs[0] === r).map(f => f.k).concat(compilar(X, leer(r)).filtros.filter(f => f.op === 'en').map(f => f.k)));
const cuentasDe = r => new Set((plano(r.lead || '').match(/(?:^|[\s«(])\d[\d.,]*/g) || []).map(x => x.trim())).size;
async function dobles(Q, c) {
  if (PRIVADO.test(Q.q)) return null;
  const antes = conv, u0 = ULTIMO, deja = () => { conv = antes; ULTIMO = u0; return null; };
  let ps = partir(Q);
  // Cada parte nombra su tablero («cuántas asistencias hay y cuántas garantías abiertas»): se parte siempre.
  const nomP = ps ? await Promise.all(ps.map(async p => (await rango(leer(p), null)).lista.filter(x => x.nombrada && x.propias.size && x.k !== 'general').map(x => x.k))) : [], aparte = nomP.length > 1 && ps.every(p => /\bcuant/.test(p)) && nomP.every(n => n.length) && !nomP[0].some(k => nomP[1].includes(k));
  if (ps && !aparte) for (const x of (await rango(Q, c, false)).lista.filter(x => x.k !== 'general' && (x.nombrada || x.abierta || x.p >= .45)).slice(0, 4)) { const a = await area(x.k, c); if (!a) continue; const t = paraArea(a, Q, c, c && c.S ? deTab(c.S.tab) : '', x.nombrada ? x.k : ''); if (x.k === 'asistencias' && ps.every(p => /\b(?:rspa|kom|hse|polizas?|acta)\b/.test(p))) return null;   // su checklist responde varios documentos juntos
    const Q0 = leer(ps[0]), t0 = paraArea(a, Q0, c, c && c.S ? deTab(c.S.tab) : '', x.nombrada ? x.k : '');
    // Manda el especial que necesita las dos partes («compare…»); si ya contesta la primera sola, la pregunta se parte.
    if ((a.m.especiales || []).some(e => e.manda && seguro(() => e.puntaje(Q.plana, t), 0) >= .93 && (seguro(() => e.puntaje(Q0.plana, t0), 0) < .93 || !ps.every(p => /\bcuant/.test(p))))) return null; }
  // «cuántos son de estaciones y cuántos de exteriores», sin decir de qué: dos valores del mismo campo son una comparación dentro de esa tabla,
  // aunque también sean nombres de tablero. Manda el tablero abierto, luego el de la conversación; si se dijo «son», la gente.
  // Con el tablero dicho al final («… en el organigrama»), esa parte no es un valor: dice dónde.
  const finQ = x => new RegExp(` (?:en|segun|del?) (?:el |la |los |las )?${[...x.propias].map(t => t.t).join(' ')}$`), nomQ = ps && (await rango(Q, null)).lista.find(x => x.k !== 'general' && x.propias.size && finQ(x).test(ps[ps.length - 1]) && !new RegExp(`^(?:y )?cuant[oa]s (?:son )?(?:en|del?) (?:el |la |los |las )?${[...x.propias].map(t => t.t).join(' ')}$`).test(ps[ps.length - 1])), dondeQ = nomQ && finQ(nomQ), enQ = nomQ ? nomQ.k : '';
  const vals = ps && ps.map(p => enQ ? p.replace(dondeQ, '') : p).map(p => (p.match(/^(?:y )?cuant[oa]s (?:son |hay |estan |somos |tenemos )?(?:de |del |en |para )(?:el |la |los |las )?(.+)$/) || [])[1]);
  if (vals && vals.every(Boolean)) {
    const ab = c && c.S ? deTab(c.S.tab) : c ? deTab(c.clave || '') : '', orden = enQ ? [enQ] : [...new Set([ab, conv && conv.clave, ...(/ son /.test(` ${Q.q} `) || !ab || ab === 'general' ? ['organigrama', 'schedule'] : [])])].filter(k => k && k !== 'general'), vt = vals.map(v => leer(v).toks.filter(t => !t.vacia && !t.relleno && t.tipo === 'pal'));
    if (vt.every(v => v.length === 1)) for (const k of orden) {
      const a = await area(k, c), X = a && a.tablas.find(X => { const ks = vt.map(v => camposDe(X, v[0].r)); return [...ks[0]].some(x => ks.every(s => s.has(x))); });
      if (!X) continue;
      const que = /^(?:organigrama|schedule)$/.test(k) ? 'personas' : plano(X.T.varios), r = await enTablero(k, vals.map(v => `cuant${fem(X.T) ? 'a' : 'o'}s ${que} de ${v}`).join(' y '), c), dice = r && plano(r.lead);
      if (r && !r.sinDatos && !r.incompleta && vt.every(v => dice.includes(v[0].r.slice(0, 5))) && cuentasDe(r) >= vals.length) { conv = { clave: k, q: Q.crudo, C: null, r }; return r; }
      const rs = []; for (const v of vals) { const y = await enTablero(k, `cuantos ${que} de ${v}`, c); if (!y || y.sinDatos || y.incompleta) break; rs.push(y); } if (rs.length === vals.length) return juntas(rs);
    }
  }
  // De qué tableros habla cada parte: si son distintos, cada una va al suyo.
  const deCada = ps && await Promise.all(ps.map(async p => new Set((await rango(leer(p), null)).lista.filter(x => x.p >= .45 && x.k !== 'general').map(x => x.k)))), cabe = (i, k) => !deCada[i].size || deCada[i].has(k);
  // ¿El tablero responde todas las partes? Porque la pregunta las lleva a él, o porque las contesta sin dejar nada por fuera.
  const todas = async k => { for (let i = 0; i < ps.length; i++) if (!cabe(i, k)) { if (!cabe(i ? 0 : 1, k) || (await rango(leer(ps[i]), null)).lista.some(x => x.nombrada && x.k !== k && x.propias.size)) return false; const r = await enTablero(k, ps[i], c); if (!r || r.sinDatos || r.incompleta) return false; } return true; };
  if (ps) {   // si el tablero trae su propia respuesta para esa pregunta doble (`id: 'doble'`), contesta él
    const { lista } = await rango(Q, c);
    // Primero los tableros que la pregunta sugiere; si ninguno la trae, cualquiera que la reconozca con claridad.
    const van = lista.filter(x => x.p >= .5 && x.k !== 'general').slice(0, 3), otros = lista.filter(x => x.k !== 'general' && !van.includes(x) && !lista.some(z => z.nombrada && z.k !== 'general') && ps.some((p, i) => deCada[i].has(x.k)));
    for (const x of [...van, ...otros]) { const a = await area(x.k, c), e = a && (a.m.especiales || []).find(e => /^dobles?$|partes/.test(e.id)), otro = !!e && (!PERSONA.test(Q.q) && x.hayPropia || !await todas(x.k)); if (e && !otro && puntos(e, a, Q, paraArea(a, Q, c, x.abierta ? x.k : '', (lista.find(y => y.nombrada && y.k !== 'general') || {}).k || '')) > (van.includes(x) ? .5 : .9)) { ps = null; break; } }
  }
  if (ps) {
    const rs = [];
    for (let i = 0; i < ps.length; i++) {
      // «…y cuál tiene menos»: la primera pregunta con el otro extremo.
      const ex = i && ps[i].match(/^(?:cual|que|quien)(?: (?:es|tiene|va|esta|de ell[oa]s))? (?:el |la )?(mas|menos|mayor|menor|mejor|peor)$/), EX = /\b(?:mas|menos|mayor|menor|mejor|peor)\b/;
      let r = ex && EX.test(ps[0]) ? await resolver(ps[0].replace(EX, ex[1]), c, 1) : null;
      if (!r && i && rs[0].clave && !cabe(i, rs[0].clave)) { const g = conv, cosa = (ps[0].match(/\bcuant[oa]s (.+?) (?:hay|son|estan|esta|tienen?|tenemos|quedan|siguen|van|existen|llevan|faltan|se|en|de|del)\b/) || [])[1], sola = cosa && cosa.split(' ').length <= 3 && ps[i].match(/^(cuant[oa]s) ((?:hay |estan |son |tenemos |quedan )?(?:en|de|del|para) .+)$/);
        // «cuántas bombas en preservación y cuántas en inventario»: la parte sin sujeto usa el de la primera.
        if (sola) { r = await resolver(`${sola[1]} ${cosa} ${sola[2]}`, c, 1); if (r.sinDatos || r.incompleta || !deCada[i].has(r.clave)) { r = null; conv = g; } }
        if (!r) r = await resolver(ps[i], c, 1); if (r.sinDatos || r.incompleta || !deCada[i].has(r.clave)) { r = null; conv = g; } }
      if (!r) r = await resolver(i ? `y ${ps[i]}` : ps[0], c, i ? 2 : 3);
      if (i && (r.sinDatos || r.texto === rs[i - 1].texto)) { const g = conv, r2 = await resolver(ps[i], c, 1); if (!r2.sinDatos && !r2.incompleta && r2.texto !== rs[i - 1].texto && (r2.clave === rs[0].clave || r2.C && r2.C.nombrada)) r = r2; else conv = g; }
      if (i && (r.sinDatos || r.texto === rs[i - 1].texto || r.incompleta)) {   // el sujeto de la primera parte, dicho otra vez
        const s = ps[0].match(/\bcuant[oa]s? (.*?)(?: (?:hay|son|estan|esta|tienen?|tenemos|quedan|siguen|van|existen|llevan|faltan|se|en|de|del)\b|$)/), m = ps[i].match(/^cuant[oa]s? (.*)$/), s2 = s && m && s[1].split(' ').length <= 3 && !m[1].includes(s[1]) ? await resolver(`cuantos ${s[1]} ${m[1]}`, c, 1) : null;
        if (s2 && !s2.sinDatos && s2.texto !== rs[i - 1].texto) r = s2;
      }
      // Sin tablero propio, la segunda parte es del mismo tablero que la primera.
      if (i && cabe(i, rs[0].clave) && r.clave !== rs[0].clave && rs[0].clave && !rs[0].sinDatos) { const z = await rango(leer(ps[i]), null); if (!z.lista.some(x => x.nombrada && x.k === r.clave)) { const r2 = await enTablero(rs[0].clave, ps[i], c); if (r2 && !r2.sinDatos && !r2.incompleta) r = r2; else { const w = await enTablero(rs[0].clave, Q.crudo, c); if (w && !w.sinDatos && !w.incompleta && w.texto !== rs[0].texto) { conv = { clave: w.clave, q: Q.crudo, C: null, r: w }; return w; } } } }
      rs.push(r);
    }
    if (rs.every(r => r.sinDatos) || rs.some(r => r.accion === 'ir') || new Set(rs.map(r => r.texto)).size < rs.length) return deja();
    return juntas(rs);
  }
  // «¿Dónde hay más X, en A o en B?», con A y B de dos tableros: la cuenta en cada uno.
  const alt = Q.q.match(/^(?:en (?:que|cual) (?:tablero |parte |lado )?|donde |cual |que )(?:\w+ )?(?:hay |estan? |tiene |van? |son )?(?:mas |menos |mayor |peor(?:es)? |mejor(?:es)? )(.+?) (?:en|entre|de) (?:el |la |los |las )?(.+?) [ou] (?:en |de )?(?:el |la |los |las )?(.+)$/);
  if (alt && !PERSONA.test(Q.q)) {
    const quien = async s => { const z = await rango(leer(s), null), x = z.lista.find(x => x.nombrada && x.k !== 'general') || [...z.lista].sort((a, b) => b.p - a.p).find(x => x.k !== 'general' && x.p >= .45); return x && x.k; }, [k1, k2] = [await quien(alt[2]), await quien(alt[3])];
    if (k1 && k2 && k1 !== k2 && !PAR.test(`${k1}${k2}`) && !/^(?:dossieres|facilidades){2}$/.test(k1 + k2)) { const que = leer(alt[1]).toks.filter(t => !t.relleno).map(t => t.t).join(' '), rs = (await Promise.all([k1, k2].map(async k => [k, await enTablero(k, `cuantos ${que} hay`, c)]))), hay = rs.filter(x => x[1] && !x[1].sinDatos && !x[1].incompleta);
      if (hay.length) return vestir({ html: `<p class="as-d">Son dos controles distintos, cada uno con su cuenta:</p><ul class="as-l">${rs.map(([k, r]) => `<li><b>${h(tituloTab(k))}</b><small>${h(hay.some(x => x[0] === k) ? r.lead : `No lleva esa cuenta: ahí no existe «${que}».`)}</small>${irA(r && r.destino || completa({ tab: k }), 'Ver', 'as-b chico')}</li>`).join('')}</ul>`, valor: hay.length, destino: hay[0][1].destino, fuente: { tablero: '', corte: '' } }); }
  }
  // «garantías de Schneider y Galqui»: dos valores del mismo campo. Si la respuesta del tablero no los separa, va una por cada uno.
  const dv = Q.q.match(/^(.+? (?:de|del|para|en|con) (?:el |la )?)([a-z]{4,}) y (?:de |del |para |en |con )?(?:el |la )?([a-z]{4,})( .*)?$/);
  if (dv && !Q.codigos.length) {
    const { lista } = await rango(Q, c), k = (lista.find(x => x.nombrada && x.k !== 'general') || lista.find(x => x.abierta) || {}).k, a = k && k !== 'general' && await area(k, c), [r1, r2] = [raiz(dv[2]), raiz(dv[3])];
    if (a && a.tablas.some(X => { const s2 = camposDe(X, r2); return [...camposDe(X, r1)].some(x => s2.has(x)); })) {
      const e = await enTablero(k, Q.crudo, c), l = e ? plano(e.lead) : '';
      if (e && !e.sinDatos && !(l.includes(r1.slice(0, 4)) && l.includes(r2.slice(0, 4)))) { const rs = []; for (const v of [dv[2], dv[3]]) rs.push(await enTablero(k, `${dv[1]}${v}${dv[4] || ''}`, c)); if (rs.every(x => x && !x.sinDatos && !x.incompleta)) return juntas(rs); }
    }
  }
  // «asistencias y garantías de X», «qué significa HC1 y AC1»: la misma pregunta para cada cosa.
  if (!/ [yeo] /.test(Q.q) || /\b(?:compar\w*|diferenc\w*|contra|vale mas|valen mas|mas que|cual es mayor|entre)\b/.test(Q.q)) return null;
  const { r, lista } = await rango(Q, null), T = Q.toks, i = T.findIndex((t, j) => j > 0 && /^[yeo]$/.test(t.t) && T[j + 1]); if (i < 1) return null;
  let j = i + 1; while (T[j] && T[j].relleno) j++; const L = T[i - 1], D = T[j]; if (!D || L.tipo !== 'pal' || D.tipo !== 'pal') return null;
  const ks = CLAVES.filter(k => k !== 'general'), kL = ks.filter(k => r[k].toks.has(L)), kD = ks.filter(k => r[k].toks.has(D)); let a = i - 1, b = j, si = false;
  if (kL.length && kD.length && !kL.some(k => kD.includes(k))) { const A1 = r[kL[0]].toks, B1 = r[kD[0]].toks; while (T[a - 1] && A1.has(T[a - 1])) a--; while (T[b + 1] && B1.has(T[b + 1])) b++; si = true; }
  else for (const x of lista.filter(x => x.p >= .5 && x.k !== 'general').slice(0, 3)) { const z = await area(x.k, c); if (!z) continue; const de = t => z.tablas.filter(X => (X.frases.get(t.r) || []).some(f => f.tipo === 'tabla' && f.rs.length === 1)), p = de(L), q = de(D); if (p.length && q.length && !p.some(X => q.includes(X))) { si = true; break; } }
  // «rutinas vencidas y ODS vencidas»: dos temas completos, cada uno de su tablero.
  if (!si && !/^(?:cuant|que|cual|quien|como|cuando|donde|por)/.test(Q.q) && T.length - i > 2 && i > 1) {
    const mitad = x => x.map(t => t.t).join(' '), q1 = mitad(T.slice(0, i)), q2 = mitad(T.slice(i + 1)), de = async q => { const z = await rango(leer(q), null), x = z.lista.find(x => x.nombrada && x.k !== 'general'); return x && x.k; }, k1 = await de(q1), k2 = await de(q2);
    let entera = false; for (const k of [k1, k2]) { const z = k && await area(k, c); if (z && (z.m.especiales || []).some(e => puntos(e, z, Q, paraArea(z, Q, c, k, k)) >= .8)) entera = true; }
    if (k1 && k2 && k1 !== k2 && !entera && !PAR.test(k1 + '') && r[k1].toks.size && r[k2].toks.size) { const rs = [await resolver(q1, c, 1), await resolver(q2, c, 1)]; return rs.some(x => x.sinDatos || x.accion === 'ir') || rs[0].texto === rs[1].texto || rs[0].clave !== k1 || rs[1].clave !== k2 ? deja() : juntas(rs); }
  }
  if (!si || !T.some((t, z) => (z < a || z > b) && (!t.vacia || /^(?:cuant|como|que)/.test(t.t)))) return null;
  const arma = (x, y) => [...T.slice(0, a), ...T.slice(x, y), ...T.slice(b + 1)].map(t => t.t).join(' '), rs = [];
  for (const q of [arma(a, i), arma(i + 1, b + 1)]) rs.push(await resolver(q, c, 1));
  return rs.every(x => x.sinDatos) || rs[0].texto === rs[1].texto || rs.some(x => x.accion === 'ir') ? deja() : juntas(rs);
}
// «Abra el tablero de costos»: si no hay un tablero, una pestaña ni un tema con ese nombre, se dice; no se abre otro como si fuera ese.
async function sinTablero(Q, R, c, va) {
  const m = Q.q.match(/\b(?:tablero|dashboard|informe|reporte|pantalla|pestana|seccion|modulo)s? (?:de |del |sobre |para |con (?!(?:mas|menos|mayor|menor|mejor|peor)\b)|que (?:muestra|tiene(?! (?:mas|menos))|habla de) )(?:la |el |los |las )?(.+)$/); if (!m || (!va && !/\b(?:hay|existe|tienen?|donde|cual)\b/.test(Q.q))) return null;
  const w = leer(m[1], Q.hoy).toks.filter(t => !t.vacia && !t.niega && t.tipo === 'pal' && !LIGA.test(t.t) && !/^[yo]$/.test(t.t) && !(t.t in OPS) && !COMUN.test(t.r)); if (!w.length) return null;
  await sinonimosDe(); const nom = R.lista.filter(x => x.nombrada), en = (a, t) => R.r[a.clave].toks.size && [...R.r[a.clave].toks].some(z => z.r === t.r) || a.vocab.has(t.r) || a.destinos.some(d => d.rs.some(r => r.some(y => afin(t.r, y)))) || a.cifras.some(d => d.rs.some(r => r.includes(t.r)));
  for (const x of nom) { const a = await area(x.k, c); if (a && w.every(t => en(a, t))) return null; }
  if (SECCIONES.some(s => w.every(t => raices(s.nombre).some(y => afin(t.r, y))))) return null;
  if (!nom.length) for (const k of CLAVES) { const a = await area(k, c); if (a && a.destinos.some(d => d.rs.some(r => w.every(t => r.some(y => afin(t.r, y)))))) return null; }
  const k = nom.find(x => x.k !== 'general'), q = m[1].replace(/ (?:por favor|ya|ahora)$/, '');
  return vestir({ html: `<p class="as-d">No hay un tablero de <b>«${h(q)}»</b>.</p><p>Los tableros son: ${h(rayar(TABLEROS.filter(t => t.clave !== 'inicio').map(t => t.nombre)))}.</p>`, sinDatos: true, valor: 0, destino: k ? destinoArea({ clave: k.k, sec: tableroDe(k.k).seccion }) : { sec: 'inicio', tab: 'inicio' }, verTexto: k ? `Abrir ${tituloTab(k.k)}` : 'Ver los tableros', fuente: { tablero: '', corte: '' } });
}
// «¿Cómo va el aliado Montajes del Llano?»: el nombre que sigue a «aliado», «proveedor», «clúster»… no existe en los datos.
const ENTE = /^(?:aliad|proveedor|contratist|empres|fabricant|hotel|ejecutor|disciplin|especialidad|subproyect|coordinador)$/;
function inventado(a, Q) {
  if (!a || a.clave === 'general') return null;
  for (let i = 0; i < Q.toks.length - 1; i++) {
    const t = Q.toks[i]; if (t.tipo !== 'pal' || !ENTE.test(t.r)) continue;
    const run = []; for (let j = i + 1; j < Q.toks.length && run.length < 5; j++) { const x = Q.toks[j]; if (x.relleno && x.t !== 'que' && x.t !== 'con' && x.t !== 'en' && x.t !== 'a') continue; if (x.tipo !== 'pal' || x.vacia || x.relleno || x.niega || LIGA.test(x.t) || /^[yo]$/.test(x.t)) break; run.push(x); }
    if (!run.length || run.some(x => COMUN.test(x.r) || x.t in OPS || PISTA.has(x.r) || ADJ.some(y => y[0].test(x.r)) || VERBOF.some(y => y[0].test(x.r)) || /(?:ad|id|and|iend|ar|er|ir)$/.test(x.r))) continue;
    const cs = a.tablas.flatMap(X => [t.r, ...(EQUIV[t.r] || [])].flatMap(r => (X.frases.get(r) || []).filter(f => f.tipo === 'campo' && f.rs.length === 1 && X.vals.has(f.k)).map(f => [X, f.k]))); if (!cs.length) continue;
    const vs = [...new Set(cs.flatMap(([X, k]) => [...X.vals.get(k).keys()]))], de = vs.map(v => raices(v)), es = (l, x) => l.some(y => y === x.r || (x.r.length > 3 && y.startsWith(x.r)) || parecido(x.r, y) >= 0), igual = new Set(vs.flatMap(v => plano(v).split(/[^a-z0-9ñ]+/)));
    // Con un nombre de varias palabras, una sola que se parece («Andina» y «ANDINOS») no basta: tiene que estar escrita igual, o coincidir todas.
    const hay = run.some(x => igual.has(x.t)) || run.every(x => de.some(l => es(l, x))) || run.some(x => a.tablas.some(X => X.frases.has(x.r))), cerca = hay ? [] : vs.filter((v, z) => run.some(x => es(de[z], x))).slice(0, 3);
    if (hay) continue;
    const c0 = cs[0][0].K.get(cs[0][1]), dicho = run.map(x => x.t).join(' '), pocos = vs.length <= 14;
    conv = { clave: a.clave, q: Q.crudo, C: null, r: {} };
    return vestir({ html: `<p class="as-d">No encontré <b>«${h(dicho)}»</b> en ${h(a.nombre)}: no aparece como ${h(t.t)}.${cerca.length ? ` Lo más parecido: ${h(sinCorreo(rayar(cerca)))}.` : ''}</p>${pocos ? `<p>Los que hay: ${h(sinCorreo(rayar(vs.sort((x, y) => x.localeCompare(y, 'es')))))}.</p>` : `<p>Hay ${num(vs.length)}. Revise cómo está escrito.</p>`}`, sinDatos: true, valor: 0, destino: destinoArea(a), sugerencias: pocos ? [] : [`${plural(min(c0.nombre))} de ${a.nombre}`] }, a);
  }
  return null;
}
// La misma pregunta, contestada solo por un tablero y sin tocar la conversación. Sirve para cruzar tableros.
async function enTablero(k, q, c) {
  const a = await area(k, c); if (!a) return null;
  const Q = leer(q), R = await rango(Q, null), g = conv, u = ULTIMO; Q.nombrado = k; let r = null;
  try { const dan = candidatos(a, Q, { ...R.r[k], hayOtra: false, hayPropia: false, hayExplicita: false }, c, '').sort((x, y) => y.p - x.p); if (dan[0] && dan[0].p >= .5) r = await cerrar(dan[0], Q, c, { dan }); } finally { conv = g; ULTIMO = u; }
  return r ? { ...r, corte: a.corte, nombre: a.nombre, lead: quita((r.html.match(/<p class="as-d">([\s\S]*?)<\/p>/) || ['', String(r.texto || '').split('\n')[0]])[1]) } : null;
}

// Lo que está filtrado en la pantalla abierta, aunque lo haya puesto la persona a mano: «pero solo los de más de 100 millones» parte de ahí.
const AFINA = /^(?:y|e|pero|solo|solamente|unicamente|ahora|ademas|tambien|de es[ao]s|de ell[ao]s|de ahi|cuant[oa]s de es[ao]s|cuales de es[ao]s)\b/;
const huellaTabla = (S, id) => { const e = estadoTabla(S.ver, id); return JSON.stringify([S.tab, id, e.q, e.f]); };
let dejo = '';   // cómo dejó la tabla la última respuesta
async function enLaPantalla(Q, c, R, mueve, aMano) {
  const S = c && c.S; if (!S || !AFINA.test(Q.q) || typeof document === 'undefined' || R.lista.some(x => x.nombrada && x.k !== S.tab && x.k !== 'general')) return null;
  const a = await area(deTab(S.tab), c); if (!a) return null;
  const Q1 = leer(Q.q.replace(AFINA, ' ').trim(), Q.hoy); let mejor = null;
  for (const X of a.tablas) {
    const id = X.T.verEn && ((seguro(() => X.T.verEn({}, {}), null) || {}).tabla || {}).id; if (!id) continue;
    const e = estadoTabla(S.ver, id), ve = new Set((S.ver.res || {})[id] || []); if (!ve.size || !(e.q || Object.values(e.f).some(Boolean)) || (aMano && huellaTabla(S, id) === dejo)) continue;
    const fs = new Set(X.filas.filter(f => ve.has(f) || Object.values(f).some(v => v && typeof v === 'object' && ve.has(v)))); if (fs.size !== ve.size) continue;
    const C1 = compilar(X, Q1); if (C1.no.length || !C1.filtros.length || C1.cubre < .8 || C1.filtros.some(f => f.op === 'libre' && !f.cod)) continue;
    const txt = [...document.querySelectorAll(`#vista .tf.on[data-t="${id}"], #vista .chip[aria-pressed=true][data-t="${id}"], #vista .chip.puesto[data-t="${id}"], #q-${id}-c`)].map(x => x.dataset.rot || '').filter(x => x && !/: $/.test(x)).join(' · ') || 'lo filtrado en pantalla';
    const C = { ...C1, filtros: [{ op: 'filas', fs, txt, i: 0 }, ...C1.filtros] }; if (filasDe(C).length && (!mejor || C1.puntos > mejor.puntos)) mejor = C;
  }
  return mejor && cerrar({ tipo: 'tabla', a, C: mejor }, Q, c, { mueve });
}
// «¿Cuántas hay?», «¿cuáles son?» sin decir de qué: lo que muestra la lista de la pantalla abierta. Si la respuesta anterior ya dio una lista, y la persona no tocó los filtros, sigue siendo esa.
const CUANTAS = /^(?:y |entonces |pero |ahora )*(?:cuant[oa]s|cuales) (?:hay|son|quedan|tenemos|aparecen|salen|se ven|estan)(?: (?:ahi|aqui|alli|ahora|asi|en total|(?:en|con) (?:la |el |los |ese |este |esa |esos |estos )?(?:pantalla|lista|tabla|tablero|filtros?)))*$/;
async function loQueHay(Q, c) {
  const S = c && c.S; if (!S || !CUANTAS.test(Q.q) || typeof document === 'undefined') return null;
  const a = await area(deTab(S.tab), c); if (!a || a.clave === 'general') return null;
  const vistas = a.tablas.map(X => ({ X, id: X.T.verEn && ((seguro(() => X.T.verEn({}, {}), null) || {}).tabla || {}).id })).filter(x => x.id && (S.ver.res || {})[x.id] && document.querySelector(`#vista [data-t="${x.id}"], #t-${x.id}`))
    .map(x => { const e = estadoTabla(S.ver, x.id), ve = new Set(S.ver.res[x.id]), fs = new Set(x.X.filas.filter(f => ve.has(f) || Object.values(f).some(y => y && typeof y === 'object' && ve.has(y)))); return { ...x, ve, fs, con: !!(e.q || Object.values(e.f).some(Boolean)), va: fs.size === ve.size }; })   // dos tablas pueden compartir la lista: manda la que tiene esas filas
    .filter(x => x.va), v = vistas.find(x => x.con && x.ve.size) || vistas.find(x => x.con) || vistas[0] || { X: a.tablas[0], id: '', con: false }; if (!v.X) return null;
  if (conv && (conv.C || conv.q && !conv.nueva) && !(v.con && huellaTabla(S, v.id) !== dejo)) return null;
  const { X, ve, fs } = v;
  const txt = [...document.querySelectorAll(`#vista .tf.on[data-t="${v.id}"], #vista .chip[aria-pressed=true][data-t="${v.id}"], #vista .chip.puesto[data-t="${v.id}"], #q-${v.id}-c`)].map(x => x.dataset.rot || '').filter(x => x && !/: $/.test(x)).join(' · ') || 'lo filtrado en pantalla';
  if (v.con && !ve.size) return vestir({ ...di(`0 en la lista con ${txt}.`), valor: 0, filas: 0 }, a);
  const C = compilar(X, Q); return cerrar({ tipo: 'tabla', a, C: { ...C, no: [], filtros: v.con ? [{ op: 'filas', fs, txt, i: 0 }] : [] } }, Q, c, {});
}
async function seguimiento(Q, c, R, mueve) {
  const q = Q.q, U = Q.toks.filter(t => !t.relleno && !t.mover), nucleo = U.filter(t => !t.vacia && !t.niega && !/^[yoe]$/.test(t.t) && !LIGA.test(t.t)), propio = new Set([...R.r[conv.clave] ? R.r[conv.clave].toks : []]), sueltas = nucleo.filter(t => !propio.has(t)), nombrado = R.lista.find(x => x.nombrada && x.k !== 'general' && x.k !== conv.clave && !(x.k === 'facilidades' && x.toks.size === 1 && conv.clave !== 'dossieres') && (x.propias.size || /^(?:y |e )?en (?:el |la |los |las )?/.test(q) || sueltas.every(t => x.toks.has(t)) && !(A[conv.clave] && A[conv.clave].listo && sueltas.every(t => A[conv.clave].listo.vocab.has(t.r)))));
  const arranca = SIGUE.test(q), y = /^(?:y|e)\b/.test(q), corta = nucleo.length <= 4, ref = referido(Q);
  if (COMO.test(q) && nucleo.filter(t => !/^(calcul|significa|signific|formul|criteri|mid|obtien|sac|defin)/.test(t.r)).length === 0 && conv.cifra) { const x = conv.cifra; return vestir({ html: `<p class="as-d">${h(x.como || 'Ese indicador no trae escrita su regla de cálculo.')}</p>`, destino: x.destino }, A[conv.clave] && A[conv.clave].listo); }
  const qu = q.match(/^(?:y )?(?:quit\w*|sac\w*|elimin\w*|borr\w*)(?: el filtro)?(?: (?:lo|el|la|los|las))?(?: de(?:l| la| los| las)?)? (.+)$/);
  if (qu && conv.C) { const Y = conv.C.X, C1 = compilar(Y, leer(qu[1], Q.hoy)), ks = new Set([...C1.filtros.map(x => x.k), ...C1.pide]), fs = conv.C.filtros.filter(x => !ks.has(x.k)); if (fs.length < conv.C.filtros.length) return cerrar({ tipo: 'tabla', a: Y.a, C: { ...conv.C, filtros: fs, no: [], corr: [], notas: [] } }, Q, c, { mueve }); }
  const esos = await entreEsos(Q, c); if (esos) return esos;
  const hereda = await heredar(Q, c, nucleo, nombrado); if (hereda) return hereda;
  const suelto = await continua(Q, c, nucleo); if (suelto) return suelto;
  // «¿cuántos días llevan?», «¿cuál es la más vieja?»: un dato de lo que se acaba de listar.
  const A0 = A[conv.clave] && A[conv.clave].listo, atributo = !arranca && conv.C && !nombrado && corta && A0 && INTERROGA.test(q) && !Q.codigos.length && !A0.tablas.some(Y => nucleo.some(t => (Y.frases.get(t.r) || []).some(f => f.tipo === 'tabla'))) && nucleo.every(t => conv.C.X.unicas.has(t.r) || (conv.C.X.frases.get(t.r) || []).some(f => f.tipo === 'campo') || t.t in OPS || ADJ.some(x => x[0].test(t.r))) && conv.C.filtros.length > 0;
  if (!arranca && !ref && !mueve && !atributo) return null;
  const C0 = conv.C || (!Q.fechas.length && !Q.codigos.length && conv.C2) || null, X = C0 && C0.X;
  if (ref && X) {   // «las garantías de ese proveedor»
    const q2 = Q.q.replace(ref.dicho, ` ${plano(ref.v)} `), Q2 = leer(q2, Q.hoy), otra = nombrado || R.lista.find(x => x.p >= .5 && x.k !== conv.clave && x.k !== 'general');
    const a = await area(otra ? otra.k : conv.clave, c); if (!a) return null;
    const dan = a.tablas.map(Y => compilar(Y, Q2, { area: otra ? otra.toks : new Set() })).sort((p, s) => s.puntos - p.puntos); let C = dan[0];
    if (!otra) { const C1 = compilar(X, leer(Q.q.replace(ref.dicho, ' '), Q.hoy)); C = { ...C1, filtros: [...C1.filtros.filter(x => x.k !== ref.k), { k: ref.k, op: 'en', vs: new Set([ref.v]), partes: [[ref.v]], i: 0 }] }; C.op = C.op === 'extremo' ? C.op : C1.cuenta ? 'contar' : C.agrupa ? C.op : 'listar'; C.pide = []; }
    if (C) { C.notas = [`${may(ref.nombre)}: ${ref.v}, de la respuesta anterior.`]; return cerrar({ tipo: 'tabla', a, C }, Q, c, { mueve }); }
  }
  const c0 = conv.q && !Q.codigos.length && !Q.fechas.length && /\b(?:que|cuant\w+|cuando|quien|donde|como|cual)\b/.test(q) && nucleo.length && leer(conv.q, Q.hoy).codigos[0];
  // Un dato o una condición sobre lo mismo. Si la tabla anterior lo entiende por completo, sigue ella (más abajo).
  const elide = ELIDE.test(q) && !!C0 && C0.filtros.length > 0 && !nombrado && !(A0 && A0.tablas.some(Y => nucleo.some(t => (Y.frases.get(t.r) || []).some(f => f.tipo === 'tabla'))));
  if ((y || elide) && corta && !nombrado && !ref && conv.q && !conv.nueva && conv.clave !== 'general' && INTERROGA.test(q) && nucleo.length && !Q.codigos.length && !Q.fechas.length) {
    const C1 = conv.C && compilar(conv.C.X, Q); if (!C1 || C1.no.length || C1.filtros.some(f => f.op === 'libre')) { const r = await sobreLoMismo(Q, c, C0); if (r) return r; }
  }
  if (y && corta && c0 && !conv.nueva && (!conv.C || nombrado)) return resolver(`${q.replace(/^(?:y|e) /, '')} ${/falta/.test(q) ? 'a' : 'de'} ${c0.cod}`, c, 1);
  // «¿y en facilidades?» tras una pregunta de exteriores: la misma pregunta en el otro tablero de dossieres.
  if (y && corta && nombrado && conv.q && PAR.test(conv.clave) && PAR.test(nombrado.k)) {
    const Z = /\b(?:exteriores|facilidades|estaciones)\b/, z = nombrado.k === 'facilidades' ? 'facilidades' : 'exteriores', q0 = plano(conv.q), g = conv, r = await resolver(Z.test(q0) ? q0.replace(Z, z) : `${q0} en ${z}`, c, 1); if (!r.sinDatos) return r; conv = g;
  }
  if (nombrado) {   // «¿y en garantías?»: la misma condición en otro tablero
    if (!y || !X || !conv.C) return (X && conv.C) || !y ? null : resolver(reescribir(Q), c, 1);
    const resto = nucleo.filter(t => !nombrado.toks.has(t)); if (resto.length > 2) return null;
    const a = await area(nombrado.k, c); if (!a) return null;
    const vs = C0.filtros.filter(x => x.op === 'en' && x.vs.size <= 3).flatMap(x => [...x.vs]), q2 = `${vs.join(' y ')} ${resto.map(t => t.t).join(' ')}`.trim(); if (!vs.length) return null;
    const C = a.tablas.map(Y => { const C1 = compilar(Y, leer(q2, Q.hoy)); return C1; }).sort((p, s) => s.cubre - p.cubre)[0]; if (!C || C.cubre < .6) return null;
    C.op = C0.op === 'contar' ? 'contar' : C.op; return cerrar({ tipo: 'tabla', a, C }, Q, c, { mueve });
  }
  if (y && corta && conv.cifra && !nombrado) { const g = conv, q2 = reescribir(Q), r = q2 ? await resolver(q2, c, 1) : null; if (r && r.esCifra && r.clave === g.clave) return r; conv = g; }
  if (X && corta) {
    const C1 = compilar(X, Q), algo = C1.filtros.length || C1.agrupa || C1.ordenada || C1.distintos || C1.pide.length || C1.op !== 'listar' || C1.limite || /\b(cuales|quienes|liste\w*|muestre\w*|detalle)\b/.test(q);
    if (y && c0 && !conv.nueva && C1.no.length) return resolver(`${q.replace(/^(?:y|e) /, '')} ${/falta/.test(q) ? 'a' : 'de'} ${c0.cod}`, c, 1);
    const otraTabla = C1.nombrada ? null : (A[conv.clave].listo ? A[conv.clave].listo.tablas : []).filter(Y => Y !== X).map(Y => compilar(Y, Q)).find(z => z.nombrada && z.cubre >= .95 && z.puntos > C1.puntos);
    const completo = !y && C1.nombrada && !ESE.test(q) && !/\b(?:es[ao]s|ell[ao]s)\b/.test(q) && (C1.filtros.length || C1.op === 'extremo' || C1.limite > 0);   // «las garantías abiertas de M4» es una pregunta entera, no un seguimiento
    if (algo && (conv.C || !C1.filtros.length || elide) && C1.cubre >= .6 && !completo && !otraTabla && !(C1.no.length && !y)) return cerrar({ tipo: 'tabla', a: X.a, C: fusionar(C0, C1, Q) }, Q, c, { mueve });
    if (!nucleo.length && algo) return cerrar({ tipo: 'tabla', a: X.a, C: fusionar(C0, C1, Q) }, Q, c, { mueve });
  }
  if (y && corta && !conv.nueva) {
    const q2 = reescribir(Q), g = conv, plata = nucleo.length > 0 && nucleo.every(t => PLATA.test(t.t)) && g.clave !== 'general' && A0 && !(X && X.campos.some(k => k.tipo === 'num' && /valor|costo|precio|monto/.test(plano(k.nombre))));
    if (q2) { const r = await resolver(q2, c, 1); if (!plata || r.clave === g.clave) return r; conv = g; }
    // El dinero de algo que ese tablero no valora: se dice; no se contesta con el valor de otra cosa.
    if (plata) return vestir({ html: `<p class="as-d">${h(A0.nombre)} no trae el valor de eso.</p><p>El dinero está en Inventarios, Preservación y los contratos de Asistencias.</p>`, sinDatos: true, destino: destinoArea(A0), sugerencias: ['Cuánto vale el inventario', 'Cuánto valen los equipos en preservación'] }, A0);
  }
  return null;
}

// Lo que sigue vivo del paso anterior, en cualquier tablero: la fecha, el código o la persona, y la cifra o el grupo que se acaba de dar.
const PERIODO = /\b(?:(?:al|el|del|para el|en el|la|el mismo|un|una|de la|en la|para la) )?(?:(dia|semana|mes|ano) (siguiente|despues|anterior|antes)|(otro) (dia)|(siguiente|anterior) (dia|semana|mes|ano)|(vispera))\b/;
const SUMAN = /^(?:(?:cuanto|cuantas?|cuantos) (?:es|son|suman?|da|dan|hacen?|serian?|completan?)?(?: ?(?:en total|entre tod[oa]s|tod[oa]s|juntos?|juntas?|es[oa]s \w+|es[oa]s|ell[oa]s|eso|entre l[oa]s \w+))*|(?:el |cual es el |deme el )?total(?: de (?:es[oa]s|ell[oa]s|eso))?|(?:sum[ae](?:los|las)?|totalice(?:los|las)?)(?: es[oa]s| tod[oa]s| eso)?)$/;
const PARTE = /^(?:eso )?(?:(?:a )?(?:que|cual es el) porcentaje|en porcentaje|cuanto (?:es )?(?:en|por) porcentaje|cuanto representan?)(?: (?:es|son|representan?|da|equivalen?|seria|corresponde|a|de|del|en|total|eso|es[oa]s?|ell[oa]s|el|la|las|los|todo|todos|todas|[a-z]+))*$/;
async function heredar(Q, c, nucleo, nombrado) {
  const g = conv, u = ULTIMO, q = Q.q.replace(/^(?:y|e|pero|entonces) /, ''), q0 = plano(g.q || '').replace(/[¿?]/g, '').trim(), R0 = q0 ? leer(q0, Q.hoy) : null, a = g.clave && await area(g.clave, c), prueba = async q2 => { const r = await resolver(q2, c, 1); if (r && !r.sinDatos && !r.incompleta) return r; conv = g; ULTIMO = u; return null; };
  if (!a || !R0) return null;
  const dm = x => `${+x.slice(8)} de ${MESES[+x.slice(5, 7) - 1]} de ${x.slice(0, 4)}`, dicho = f => !f.desde || !f.hasta ? '' : f.desde === f.hasta ? `el ${dm(f.desde)}` : f.desde.slice(8) === '01' && sumaDias(f.hasta, 1).slice(8) === '01' && f.desde.slice(0, 7) === f.hasta.slice(0, 7) ? unidadDe('mes', f.desde, Q.hoy) : `del ${dm(f.desde)} al ${dm(f.hasta)}`;
  // «al día siguiente», «¿y el mes anterior?»: cuenta desde la fecha de la que se venía hablando, no desde hoy.
  const f0 = R0.fechas[0], pe = f0 && f0.desde && f0.hasta && q.match(PERIODO);
  if (pe) {
    const uni = pe[1] || pe[4] || pe[6] || 'dia', s = /antes|anterior/.test(pe[0]) || pe[7] ? -1 : 1, base = s > 0 ? f0.hasta : f0.desde; let d, h2;
    if (uni === 'dia') d = h2 = sumaDias(base, s); else if (uni === 'semana') { d = sumaDias(L.lunesDe(base), 7 * s); h2 = sumaDias(d, 6); } else if (uni === 'mes') { const m = L.sumaMeses(base.slice(0, 7), s); d = m + '-01'; h2 = sumaDias(L.sumaMeses(m, 1) + '-01', -1); } else { const y = +base.slice(0, 4) + s; d = `${y}-01-01`; h2 = `${y}-12-31`; }
    const f = dicho({ desde: d, hasta: h2 }), resto = q.replace(PERIODO, ' ').replace(/\s+/g, ' ').trim(), sinF = q0.replace(f0.dicho, ` ${f} `).replace(/\b(?:el|en|del?|la|para el) (?=(?:en|del?|la|esta|el) )/g, '').replace(/\s+/g, ' ').trim(), va = async x => { const r = await prueba(x); if (r && r.clave === g.clave) return r; conv = g; ULTIMO = u; return null; };
    const r = resto && leer(resto).toks.some(t => !t.relleno) ? await va(`${resto} ${f}`) || await va(`${temaCorto(g, resto)} ${resto} ${f}`) : await va(sinF); if (r) return r;
    if (!resto && g.C) return cerrar({ tipo: 'tabla', a: g.C.X.a, C: { ...g.C, no: [], corr: [], notas: [], filtros: g.C.filtros.map(x => x.op === 'rango' ? { ...x, desde: d, hasta: h2, texto: f } : x) } }, leer(sinF, Q.hoy), c);
  }
  // «¿cuánto suman?», «¿qué porcentaje es eso?»: sobre lo que se acaba de mostrar.
  if (g.C && g.r && !Q.codigos.length && !Q.fechas.length && (SUMAN.test(q) || PARTE.test(q)) && !(nombrado && nombrado.k !== g.clave) && !(PARTE.test(q) && compilar(g.C.X, Q).filtros.length)) { const r = sobreCifra(g, a, PARTE.test(q)); if (r) return r; }
  if (nombrado || Q.codigos.length || Q.toks.length > 9) return null;
  const Yq = leer(q, Q.hoy), t1 = paraArea(a, Yq, c, '', Q.nombrado), esTabla = t => a.tablas.some(X => (X.frases.get(t.r) || []).some(f => f.tipo === 'tabla' && f.rs.length === 1));
  // Lo que el área contesta mirando la conversación («¿dónde duermen?» tras una lista de personas), con o sin la «y».
  if (!(g.C && g.C.filtros.length && nucleo.length && nucleo.every(t => (g.C.X.frases.get(t.r) || []).length))) { const l = (a.m.especiales || []).map(e => [e, puntos(e, a, Yq, t1), puntos(e, a, Yq, { ...t1, conv: null })]).filter(x => x[1] >= .8 && x[1] > x[2] + .1).sort((x, y) => y[1] - x[1])[0]; if (l) { const r = await cerrar({ tipo: 'especial', a, e: l[0], t: t1, p: l[1] }, Yq, c, { dan: [] }); if (r && !r.sinDatos) return r; conv = g; ULTIMO = u; } }
  const cod = R0.codigos.filter(x => x.clase !== 'modulo')[0], de = cod ? cod.cod : g.sujeto || '', cola = /\b(?:tiene|tienen|lleva|llevan|necesita|requiere|debe|falta|faltan|hay|viene|vienen|queda|quedan|usa|trae|va|esta)$/.test(q), clitico = /\b(?:quien|que|cuando|donde|como|cual) (?:l[aoe]s?|se l[aoe]s?) [a-z]+$/.test(q);
  // «¿qué asistencias tiene?», «¿quién la fabrica?», «¿en qué fecha?»: falta decir de qué, y es de lo que se hablaba.
  if (de && INTERROGA.test(q) && !Q.fechas.length && (cola || clitico || /^(?:y |e )/.test(Q.q)) && nucleo.length <= 4 && !(g.C && g.C.filtros.length && !cod && !g.fila)) {
    const s = `${q.replace(/\b(quien|que|cuando|donde|como|cual) (?:se )?l[aoe]s? /, '$1 ')} ${/falta|quedan?$/.test(q) ? 'a' : 'de'} ${plano(de)}`, r = await prueba(s); if (r && r.texto !== (g.r || {}).texto && plano(quita(r.html) + r.texto).includes(plano(de).split(' ')[0])) return r; conv = g; ULTIMO = u;
  }
  // «¿quién sale mañana?» … «¿y quiénes entran?»: cambia el verbo y sigue la fecha (y el código, si había).
  if (f0 && !Q.fechas.length && nucleo.length && nucleo.length <= 3 && INTERROGA.test(q) && nucleo.some(t => t.verbo || !COMUN.test(t.r)) && nucleo.every(t => t.verbo || a.sabe.has(t.r) || esTabla(t) || COMUN.test(t.r))) {
    const r = await prueba(`${q} ${dicho(f0) || f0.dicho}${cod ? ` ${cod.cod}` : ''}`); if (r && r.clave === g.clave && r.texto !== (g.r || {}).texto) return r; conv = g; ULTIMO = u;
  }
  return null;
}
// De qué se hablaba, en pocas palabras, para completar una pregunta que no lo dice.
const temaCorto = (g, resto) => { const t = leer(resto).toks; return g.C && !t.some(z => (g.C.X.frases.get(z.r) || []).some(f => f.tipo === 'tabla')) ? plano(g.C.X.T.varios) : ''; };
function sobreCifra(g, a, parte) {
  const { C, r } = g, X = C.X, T = X.T, K = k => X.K.get(k), val = (fs, k) => fs.map(f => +X.val(f, k)).filter(v => !Number.isNaN(v)).reduce((x, y) => x + y, 0), cm = C.campo && K(C.campo), todas = X.filas, cumplen = () => todas.filter(f => C.filtros.every(x => pasa(X, x, f)));
  let v, tot, dice, uni = n => cm && cm.suma ? fmt(cm, n) : num(n), que = cm && cm.suma ? min(cm.nombre) : T.varios, C2 = C;
  if (r.muestra && r.grupo) { const s = new Set(r.muestra), l = r.grupo.rows.filter(x => s.has(x.v)); if (cm && !cm.suma) return null; v = l.reduce((x, y) => x + (y.n || 0), 0); const base = cumplen(); tot = cm ? val(base, C.campo) : base.length; dice = rayar(r.muestra.slice(0, 5)); C2 = { ...C, filtros: [...C.filtros, { k: r.grupo.k, op: 'en', vs: s, partes: [[...s]], i: 0 }], op: 'contar', agrupa: false, grupo: [], extremo: 0, limite: 0, forma: '' }; }
  else if (r.lista && C.orden && r.lista.length > 1) { const k = K(C.orden.k); if (k.tipo !== 'num' || !k.suma) return null; v = val(r.lista, k.k); tot = val(todas, k.k); uni = n => fmt(k, n); que = min(k.nombre); dice = `${num(r.lista.length)} ${T.varios}`; }
  else if (['extremo', 'promedio', 'porcentaje', 'distintos'].includes(C.op) || C.forma === 'cero' || C.forma === 'umbral') return null;
  else if (C.agrupa && C.extremo && r.nombre) { v = r.valor; const base = cumplen(); tot = cm ? val(base, C.campo) : base.length; dice = r.nombre; }
  else {
    if (!C.filtros.length && parte) return null; const fs = cumplen(), k = !parte && !cm && X.campos.find(x => x.tipo === 'num' && x.suma && /valor|costo|monto/i.test(x.nombre)); dice = C.filtros.map(x => entiende(X, x)).join(' · ');
    if (k) { v = val(fs, k.k); tot = val(todas, k.k); uni = n => fmt(k, n); que = min(k.nombre); } else { v = cm && cm.suma ? val(fs, C.campo) : fs.length; tot = cm && cm.suma ? val(todas, C.campo) : todas.length; }
  }
  if (parte && !tot) return null;
  const p = Math.round(1000 * v / (tot || 1)) / 10, plata = que !== T.varios, r2 = { valor: parte ? p : v, html: `<p class="as-d">${parte ? `<b>${num(p, 1)} %</b>: ${h(uni(v))} de ${h(uni(tot))}${plata ? ` de ${h(que)}` : ` ${h(que)}`}.` : `<b>${h(uni(v))}</b> ${h(plata ? `de ${que}` : que)}${dice ? ` entre ${h(dice)}` : ''}${tot && tot !== v ? `, el ${num(p, 1)} % de ${h(uni(tot))}` : ''}.`}</p>`, destino: destinoDe(C2) };
  conv = { ...g, C: C2, r: { ...r2, muestra: r.muestra, grupo: r.grupo, lista: r.lista } }; return vestir(r2, a);
}

// «¿y cuánto valen?», «¿y cuáles no tienen pólizas?»: primero lo que el tablero anterior sepa con la frase tal cual; si no, la misma tabla y los
// mismos filtros con otro dato o una condición más. Solo sirve la respuesta que conserva lo que se venía filtrando.
async function sobreLoMismo(Q, c, C0) {
  const g = conv, u = ULTIMO, a = await area(g.clave, c), tema = temaDe(g.q), q = Q.q.replace(/^(?:y|e) /, ''); if (!a || !tema) return null;
  const en = C0 ? C0.filtros.filter(f => f.op === 'en' && f.vs.size <= 6) : [], cods = leer(g.q, Q.hoy).codigos, sirve = r => { if (!r || r.sinDatos || r.incompleta || r.clave !== g.clave || r.texto === (g.r || {}).texto || (!en.length && !cods.length && String(r.texto || '').slice(0, 30) === String((g.r || {}).texto || quita((g.r || {}).html || '')).slice(0, 30))) return false; const p = plano(r.texto || ''); return en.every(f => [...f.vs].some(v => p.includes(plano(v).slice(0, 6)))) && cods.every(z => trae(p, z)); };
  const t = paraArea(a, Q, c, '', Q.nombrado), es = (a.m.especiales || []).map(e => ({ tipo: 'especial', a, e, t, p: puntos(e, a, Q, t) })).filter(x => x.p >= .8).sort((x, y) => y.p - x.p).slice(0, 2);
  // Sin un filtro ni un código que conservar, primero lo que se entiende por sí solo («¿y cuántas se compraron?»); luego lo que mira la conversación.
  if (!en.length && !cods.length) { const p0 = new Map((a.m.especiales || []).map(e => [e, puntos(e, a, Q, { ...t, conv: null })])), solos = [...p0].filter(x => x[1] >= .8).sort((x, y) => y[1] - x[1]).slice(0, 1).map(([e, p]) => ({ tipo: 'especial', a, e, t: { ...t, conv: null }, p })); es.unshift(...solos); }
  for (const x of es) { const r = await cerrar(x, Q, c, { dan: [x] }); if (sirve(r)) return r; conv = g; ULTIMO = u; }
  const cond = q.match(/^(?:cuales|cual|cuant[oa]s|quienes|que)(?: de (?:ellas|ellos|esas|esos))? ((?:no|ya|tienen?|estan?|siguen?|van?|son|faltan?|les|se)\b.*)$/), cab = (q.match(/^cuant[oa]s /) || [''])[0];
  for (const q2 of cond ? [`${cab}${tema} que ${cond[1]}`] : [`${q} ${tema}`]) { const r = await resolver(q2, c, 1); if (sirve(r)) return r; conv = g; ULTIMO = u; }
  return null;
}
// Lo que se ha nombrado en la conversación dentro de una misma tabla: «¿cuál va mejor de los dos?» se decide solo entre eso.
let RECIENTES = [];
const X0 = X => X.a.tablas.indexOf(X);
async function recordar(r, c) {
  if (!conv || !conv.q || !r || r.sinDatos || r.compara || !conv.clave || conv.clave === 'general') return;
  const a = await area(conv.clave, c), Q = a && leer(conv.q); if (!Q) return;
  if (RECIENTES[0] && RECIENTES[0].clave !== a.clave) RECIENTES = [];
  const o = (await rango(Q, null)).r[a.clave] || {};
  for (const X of a.tablas) { const C = conv.C && conv.C.X === X ? conv.C : compilar(X, Q, { area: o.toks, propias: o.propias }), f = C.filtros.find(f => f.op === 'en' && f.partes.length === 1 && !/estado|etapa|semaforo/i.test(plano(X.K.get(f.k).nombre))); if (!f) continue;
    const dicho = corto([...f.vs]), y = { clave: a.clave, X, k: f.k, vs: [...f.vs], dicho, q: conv.q, valor: r.valor, lead: leadDe(r), destino: r.destino };
    RECIENTES = [...RECIENTES.filter(z => !(z.X === X && z.k === f.k && z.dicho === dicho)), y].slice(-24); }
}
const puntoDe = x => `<li>${plano(x.lead).startsWith(plano(x.dicho)) ? '' : `<b>${h(x.dicho)}</b>`}<small>${h(x.lead)}</small></li>`;
const DE_ESOS = /\b(?:de|entre) (?:l[oa]s|es[oa]s|est[oa]s) (\d|dos|tres|cuatro|cinco)\b|\bentre (?:ell[oa]s|es[oa]s|est[oa]s|ambos|ambas)\b|\bde (?:ambos|ambas)\b|\b(?:ambos|ambas)$|\b(?:es[oa]s|est[oa]s|l[oa]s) (\d|dos|tres|cuatro|cinco)$/;
async function entreEsos(Q, c) {
  const m = Q.q.match(DE_ESOS); if (!m || !conv || !RECIENTES.length || RECIENTES[0].clave !== conv.clave) return null;
  // Los de una misma tabla y un mismo campo: el grupo más numeroso; a igual número, el que se nombró de último.
  const gs = new Map(); for (const z of RECIENTES) { const id = `${X0(z.X)}|${z.k}`; gs.set(id, [...(gs.get(id) || []), z]); } const G0 = [...gs.values()].reverse().sort((x, y) => y.length - x.length)[0]; if (G0.length < 2) return null;
  const cu = m[1] || m[2], n = cu ? +cu || { dos: 2, tres: 3, cuatro: 4, cinco: 5 }[cu] : G0.length; if (n < 2 || n > G0.length) return null;
  const L0 = G0.slice(-n), { X, k } = L0[0], a = X.a, g = conv, dicho = rayar(L0.map(x => x.dicho)), guarda = RECIENTES, resto = Q.q.replace(m[0], ' ').replace(/^(?:y|e) /, '').replace(/\s+/g, ' ').trim(), peor = /\b(?:peor|menos|menor|atrasad\w*|demorad\w*)\b/.test(resto), sup = /\b(?:mejor|peor|mas|menos|mayor|menor|primero|antes|ultimo|despues)\b/.test(resto), como = /\b(?:mejor|peor)\b|\b(?:va|van|adelantad\w*|atrasad\w*)\b/.test(resto);
  const fin = r => { conv = { clave: a.clave, q: g.q, C: null, filas: null, r }; RECIENTES = guarda; return r; };
  if (sup && !como) {   // «¿cuál tiene más abiertas de los dos?»: la tabla agrupada, solo con ellos
    const C = compilar(X, leer(resto.replace(/^(?:cual|quien)\b/, `que ${plano(X.K.get(k).nombre)}`), Q.hoy)); if (C.agrupa && C.grupo[0] === k && C.extremo && !C.no.length) { C.filtros.push({ k, op: 'en', vs: new Set(L0.flatMap(x => x.vs)), partes: L0.map(x => x.vs), i: 0 }); const r = await cerrar({ tipo: 'tabla', a, C }, Q, c); if (!r.sinDatos) return r; }
  }
  if (/\b(?:primero|antes|ultimo|despues)\b/.test(resto)) {   // «¿cuál de los dos acaba primero?»: la fecha de cada uno
    const w = leer(resto, Q.hoy).toks.map(t => t.r), fs = X.campos.filter(x => x.tipo === 'fecha'), nom = x => plano(`${x.nombre} ${(x.sinonimos || []).join(' ')}`), f = fs.find(x => /\b(?:acab|termin|finaliz|cierr|sal)/.test(resto) ? /\b(?:fin|salida|cierre|entrega)\b/.test(nom(x)) : /\b(?:empie|comien|inici|arranc|lleg|entr)/.test(resto) ? /\b(?:comienzo|inicio|entrada|llegada|arranque)\b/.test(nom(x)) : raices(x.nombre).some(z => w.includes(z)));
    if (f) for (const x of L0) {   // manda la fecha que da el resumen de cada uno; si no la trae, la última de sus filas
      const r = await enTablero(a.clave, `como va ${x.dicho}`, c), m = r && !r.sinDatos && plano(r.texto).match(new RegExp(`${plano(f.nombre)} (\\d{1,2} [a-z]{3} \\d{4})`)), l = m && L.leerFecha(m[1], Q.hoy); x.df = l && l.desde || ''; }
    const v = f && L0.map(x => { if (L0.every(z => z.df)) return { ...x, d: x.df }; const ds = X.T.filas.filter(y => x.vs.includes(String([X.val(y, k)].flat()[0]))).map(y => X.val(y, f.k)).filter(Boolean).sort(); return { ...x, d: ds[ds.length - 1] }; });
    if (v && v.every(x => x.d)) { const tarde = /\b(?:ultimo|despues)\b/.test(resto), o = [...v].sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0) * (tarde ? -1 : 1)); return fin(vestir({ html: `<p class="as-d">${o[0].d === o[1].d ? `${h(dicho)} tienen la misma fecha.` : `<b>${h(o[0].dicho)}</b>, el ${h(fmt(f, o[0].d))}.`}</p>${tablaHtml([X.K.get(k).nombre, f.nombre], o.map(x => [h(x.dicho), h(fmt(f, x.d))]))}`, valor: o[0].d, sujeto: o[0].dicho, destino: o[0].destino, compara: true }, a)); }
  }
  const de = []; for (const x of L0) { const r = como && !/\bcomo va|avance/.test(plano(x.q)) ? await enTablero(a.clave, `como va ${x.dicho}`, c) : { valor: x.valor, lead: x.lead, destino: x.destino }; if (!r || r.sinDatos || !r.lead) return null; de.push({ ...x, valor: r.valor, lead: r.lead, destino: r.destino }); }
  if (!sup || !de.every(x => typeof x.valor === 'number')) { return fin(vestir({ html: `<p class="as-d">De ${h(dicho)}:</p><ul class="as-l">${de.map(puntoDe).join('')}</ul>`, valor: de.length, destino: de[0].destino }, a)); }
  const o = [...de].sort((x, y) => peor ? x.valor - y.valor : y.valor - x.valor), igual = o[0].valor === o[1].valor;
  return fin(vestir({ html: `<p class="as-d">${igual ? `${h(dicho)} van iguales.` : `<b>${h(o[0].dicho)}</b>, entre ${h(dicho)}.`}</p><ul class="as-l">${o.map(puntoDe).join('')}</ul>`, valor: o[0].valor, sujeto: o[0].dicho, destino: o[0].destino }, a));
}

// «¿cuáles están vencidas?», «¿cuántas siguen abiertas?»: sin decir de qué, es de lo que se venía hablando.
const ELIDE = /^(?:y |e )?(?:cuales|cual|cuant[oa]s|quienes)(?: de (?:ell[oa]s|es[oa]s))? (?:no|ya|estan?|siguen?|van?|son|tienen?|faltan?|vencen?|llegan?|en|con|sin)\b/;
const PAR = /^(?:dossieres|facilidades)$/;
// «ese día», «perdón, era el 392», «¿en qué área está?» y «¿cuál va mejor de las cuatro?»: lo que falta está en el paso anterior.
const nombra = Q => Object.entries(SIN || {}).some(([k, l]) => k !== 'general' && k !== (conv || {}).clave && l.some(rs => rs.length === 1 && Q.toks.some(t => t.r === rs[0])));
const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const unidadDe = (uni, d, hoy) => {
  if (uni === 'mes') return `en ${MESES[+d.slice(5, 7) - 1]} de ${d.slice(0, 4)}`;
  const lun = x => sumaDias(x, -((new Date(`${x}T12:00:00Z`).getUTCDay() + 6) % 7)), a = lun(d), n = Math.round((new Date(a) - new Date(lun(hoy))) / 6048e5), dm = x => `${+x.slice(8)} de ${MESES[+x.slice(5, 7) - 1]} de ${x.slice(0, 4)}`;
  if (uni === 'semana' && Math.abs(n) < 2) return ['la semana pasada', 'esta semana', 'la proxima semana'][n + 1];
  const x = uni === 'semana' ? a : sumaDias(a, 5), z = sumaDias(a, 6); return `del ${+x.slice(8)}${x.slice(0, 7) === z.slice(0, 7) ? '' : ` de ${MESES[+x.slice(5, 7) - 1]}`} al ${dm(z)}`;
};
const ESE_DIA = /\b(?:(?:en|para|de|a|por) )?(?:ese|esa|esos|esas|dich[oa]|el mismo|la misma|aquel|aquella|tal) (?:dia|fecha|semana|mes|periodo|rango|fin de semana)\b/;
const INTERROGA = /^(?:y |e )?(?:(?:en|de|a|con|para|desde|hasta) )?(?:que|cual|cuales|cuando|donde|cuant[oa]s?|quien|quienes|su|deme su|digame su)\b/;
const CORRIJO = /^(?:(?:(?:yo )?me referia a(?:l)?|me refiero a(?:l)?|hablaba de(?:l)?|(?:yo )?preguntaba por|(?:lo )?decia por|ay|uy|ah|no|perdon|perdone|disculpe|disculpa|corrijo|correccion|digo|me equivoque|quise decir|quiero decir|quería decir|queria decir|mejor|sino|era|es|en realidad|mejor dicho|que diga)\b\s*)+/;
async function continua(Q, c, nucleo) {
  const q = Q.q, g = conv, u = ULTIMO, prueba = async q2 => { const r = await resolver(q2, c, 1); if (r && !r.sinDatos) return r; conv = g; ULTIMO = u; return null; };
  const q0 = plano(conv.q || '').replace(/[¿?]/g, '').trim(), R0 = q0 && leer(q0, Q.hoy);
  // «¿y el que menos?»: la misma pregunta con el otro extremo.
  const ex = q.match(/^(?:y |e )?(?:(?:el|la|los|las|cual|quien|de) )*(?:que )?(?:(?:es|va|esta|tiene|tienen|lleva|menos|mas) )?(?:el |la )?(mas|menos|mejor|peor|mayor|menor)$/), EX = /\b(?:mas|menos|mejor|peor|mayor|menor)\b/;
  if (ex && EX.test(q0) && q0.match(EX)[0] !== ex[1]) { const r = await prueba(q0.replace(EX, ex[1])); if (r && r.texto !== (g.r || {}).texto) return r; }
  // «¿y la siguiente?», «¿y el otro?» después de una semana, un mes o un día: el período que sigue.
  const sg = !Q.fechas.length && q.match(/^(?:y |e )?(?:(?:en|para|de) )?(?:(?:la|el|los|las) )?(?:(siguientes?|proxim[oa]s?|que sigue|que viene|otr[oa]|despues)|(anterior|pasad[oa]|antes))(?: (?:semana|mes|dia))?$/), f0 = sg && R0 && R0.fechas[0];
  if (f0 && f0.desde && f0.hasta) {
    const n = Math.round((new Date(f0.hasta) - new Date(f0.desde)) / 864e5) + 1, s = sg[1] ? 1 : -1, d = n >= 27 && n <= 31 ? (() => { const x = new Date(`${f0.desde.slice(0, 7)}-01T12:00:00Z`); x.setUTCMonth(x.getUTCMonth() + s); return x.toISOString().slice(0, 10); })() : sumaDias(f0.desde, s * n), dm = x => `${+x.slice(8)} de ${MESES[+x.slice(5, 7) - 1]} de ${x.slice(0, 4)}`;
    const r = await prueba(q0.replace(f0.dicho, ` ${n >= 27 && n <= 31 ? unidadDe('mes', d, Q.hoy) : n === 7 ? unidadDe('semana', d, Q.hoy) : n === 1 ? `el ${dm(d)}` : `del ${+d.slice(8)}${d.slice(0, 7) === sumaDias(d, n - 1).slice(0, 7) ? '' : ` de ${MESES[+d.slice(5, 7) - 1]}`} al ${dm(sumaDias(d, n - 1))}`} `).replace(/\b(?:el|en|del?|la) (?=(?:en|del?|la|esta|el) )/g, '').replace(/\s+/g, ' ')); if (r) return r;
  }
  // «¿cómo va RCM?» … «¿y RBI?»: la misma pregunta sobre lo otro.
  if (/^(?:y|e) /.test(q) && nucleo.length === 1 && nucleo[0].tipo === 'pal' && !(nucleo[0].t in OPS) && !Q.fechas.length && !Q.codigos.length && /\b(?:como (?:va|van|esta|estan)|en que va|avance|porcentaje|cuanto (?:va|van|lleva|falta)|que (?:le )?falta)\b/.test(q0) && !/ [ye] /.test(q0)) {
    const v = R0.toks.filter(t => t.tipo === 'pal' && !t.vacia && !COMUN.test(t.r) && !(t.t in OPS) && !esTablero(t)).pop(); if (v && v.t !== nucleo[0].t) { const r = await prueba(q0.replace(new RegExp(`\\b${v.t}\\b`), nucleo[0].t)); if (r && r.clave === g.clave && !r.incompleta && r.texto !== (g.r || {}).texto) return r; }
  }
  // «¿qué falta?», «¿quién responde?», «¿por qué?»: sobre lo que se viene hablando, en el mismo tablero.
  if (conv.clave && conv.clave !== 'general' && !nucleo.some(t => !COMUN.test(t.r)) && !nombra(Q)) {
    const u0 = R0 && [...R0.toks].reverse().find(t => (t.tipo === 'pal' && !t.vacia && !COMUN.test(t.r) && !(t.t in OPS)) || t.tipo === 'cod'), de = conv.sujeto || (u0 && (u0.cod || u0.t)) || '', va = async (...qs) => { for (const x of qs) { const r = await enTablero(conv.clave, x, c); if (r && !r.sinDatos && !r.incompleta && r.texto !== (conv.r || {}).texto) return r; } return null; };
    if (/^(?:y |e )?que (?:le |les |nos )?faltan?$/.test(q)) { const r = await va(`que le falta a ${de}`, `que falta en ${de}`, `cuantos ${de} faltan`, `como va ${de}`); if (r) return r; }
    if (/^(?:y |e )?quien(?:es)? (?:responden?|esta a cargo|se encarga|es el responsable|son los responsables)(?: (?:de|por) (?:eso|esas?|esos))?$/.test(q)) { const r = await va(`quien responde por ${de}`, `responsables de ${de}`); if (r) return r; }
    if (/^(?:y |e )?(?:(?:eso )?por que(?: razon)?|a que se debe|y eso)$/.test(q)) { const r = conv.cifra && conv.cifra.como ? null : await va(`por que ${q0}`); if (r) return r; if (!(conv.cifra && conv.cifra.como)) return vestir({ html: '<p class="as-d">El tablero no trae una causa aparte de lo que muestra la respuesta anterior.</p>', destino: (conv.r || {}).destino, verTexto: 'Ver en el tablero' }, A[conv.clave] && A[conv.clave].listo); }
  }
  if (ESE_DIA.test(q) && !Q.fechas.length) {
    const f = (conv.q && leer(conv.q, Q.hoy).fechas[0]) || (conv.r && conv.r.texto && L.leerFecha(plano(conv.r.texto), Q.hoy)); const uni = (q.match(ESE_DIA)[0].match(/fin de semana|semana|mes/) || [''])[0], solo = !q.replace(ESE_DIA, ' ').replace(/^\s*(?:y|e)\b/, '').trim() && f && f.dicho && plano(conv.q).includes(f.dicho), ancho = f && f.desde && f.hasta ? Math.round((new Date(f.hasta) - new Date(f.desde)) / 864e5) + 1 : 1;
    // La unidad pedida manda («esa semana», «ese mes»); la fecha anterior solo dice cuál.
    if (solo) { const r = await prueba(plano(conv.q).replace(f.dicho, ` ${unidadDe(uni || 'mes', f.desde, Q.hoy)} `).replace(/\b(?:el|en|del?) (?=(?:en|del?|la|esta) )/g, '').replace(/\s+/g, ' ')); if (r) return r; }
    if (f && f.desde && uni && ancho < (uni === 'mes' ? 27 : uni === 'semana' ? 7 : 2)) { const r = await prueba(q.replace(/^(?:y|e) /, '').replace(ESE_DIA, ` ${unidadDe(uni, f.desde, Q.hoy)} `).replace(/\s+/g, ' ')); if (r) return r; }
    if (f) { const r = await prueba(q.replace(/^(?:y|e) /, '').replace(ESE_DIA, ` ${/^(?:el|del|en|de|para|esta|este|la|hoy|manana|ayer)\b/.test(f.dicho) || !/^\d/.test(f.dicho) ? f.dicho : `el ${f.dicho}`} `).replace(/\s+/g, ' ')); if (r) return r; }
  }
  const cj = q.match(CORRIJO);
  if (cj && conv.q && /\b(?:referia|refiero|hablaba|preguntaba|decia|perdon|perdone|disculp|corrijo|correccion|digo|equivoque|quise|quiero decir|queria|era|realidad|mejor dicho|que diga)|^no\b/.test(cj[0])) {
    const resto = q.slice(cj[0].length).trim(), R1 = leer(resto, Q.hoy);
    // «me refería al porcentaje de preparación»: un dato de lo mismo.
    if (conv.sujeto && !R1.codigos.length && /referia|refiero|hablaba|preguntaba|decia/.test(cj[0])) { const r = await prueba(`${resto} de ${plano(conv.sujeto)}`); if (r && !r.incompleta && plano(r.texto).includes(plano(conv.sujeto).split(' ')[0])) return r; conv = g; } if (resto && R1.toks.length) { const larga = new RegExp(`^${CABEZA}`).test(resto) || R1.toks.filter(t => !t.vacia).length > 4, q2 = larga ? resto : reescribir(leer(`y ${resto}`, Q.hoy)); if (q2) return resolver(q2, c, 1); }
  }
  // «¿cuál va mejor de las cuatro?» entre indicadores del mismo tipo (CAR, CAT, RBI y RCM).
  if (conv.cifra && /\b(?:mejor|peor|mas|menos|mayor|menor)\b/.test(q) && nucleo.length <= 3 && !nombra(Q)) {
    const A1 = A[conv.clave] && A[conv.clave].listo, forma = x => new Set(plano(String(x.texto || '').split(':').slice(1).join(' ')).replace(/[\d.,]+/g, '#').split(' ')), F = forma(conv.cifra), her = A1 && typeof conv.cifra.valor === 'number' ? A1.cifras.map(x => x.x).filter(x => typeof x.valor === 'number' && F.size > 3 && [...forma(x)].filter(w => F.has(w)).length >= .7 * F.size) : [];
    if (her.length > 1 && her.length < 9) { const peor = /\b(?:peor|menos|menor|atras\w*|demor\w*|quedad\w*)\b/.test(q), o = [...her].sort((x, y) => peor ? x.valor - y.valor : y.valor - x.valor), nom = x => String(x.texto).split(':')[0], fila = x => String(x.texto).split(':').slice(1).join(':').trim().split(/\. /)[0]; return vestir({ html: `<p class="as-d"><b>${h(nom(o[0]))}</b> va ${peor ? 'peor' : 'mejor'}: ${h(fila(o[0]))}.</p>${tablaHtml(['Indicador', 'Valor'], o.map(x => [h(nom(x)), h(fila(x))]))}`, valor: o[0].valor, destino: o[0].destino }, A1); }
  }
  // «¿cuál va mejor de las cuatro?», «¿cuál de esas es la más cara?»: se decide dentro del mismo tablero.
  if (/\b(?:de|entre) (?:las|los|esas|esos|estas|estos|ellas|ellos)(?: (?:\d+|tod[oa]s|dos))?$/.test(q) && conv.clave && conv.clave !== 'general' && nucleo.every(t => t.tipo === 'num' || t.t in OPS || COMUN.test(t.r) || ADJ.some(x => x[0].test(t.r)))) {
    const r = await enTablero(conv.clave, q.replace(/^(?:y|e) /, '').replace(/ (?:de|entre) (?:las|los|esas|esos|estas|estos|ellas|ellos)(?: (?:\d+|tod[oa]s|dos))?$/, ''), c); if (r && !r.sinDatos) return r;
  }
  // «ese taladro», «esa orden»: el código por el que se preguntó.
  const es = q.match(/\b(?:ese|esa|este|esta|dicho|dicha|el mismo|la misma) (taladro|rig|cluster|clouster|locacion|case|odb|orden|compra|asistencia|equipo|tag|modulo)\b/), k0 = es && conv.q && !Q.codigos.length && leer(conv.q, Q.hoy).codigos.find(x => x.clase === { taladro: 'taladro', rig: 'taladro', cluster: 'loc', clouster: 'loc', locacion: 'loc', case: 'loc', odb: 'odb', orden: 'odb', compra: 'odb', asistencia: 'at', equipo: 'tag', tag: 'tag', modulo: 'modulo' }[es[1]]);
  if (k0) { const r = await prueba(q.replace(/^(?:y|e) /, '').replace(es[0], k0.cod.toLowerCase())); if (r) return r; }
  // Un dato de la persona, la orden o el clúster del que se venía hablando.
  const A0 = A[conv.clave] && A[conv.clave].listo;
  if (conv.sujeto && (!conv.C || (conv.filas && conv.filas.length === 1)) && A0 && !Q.codigos.length && nucleo.length <= 3 && INTERROGA.test(q) && !/\b(?:mas|menos|mejor|peor|mayor|menor)\b/.test(q) && !A0.tablas.some(X => nucleo.some(t => (X.frases.get(t.r) || []).some(f => f.tipo === 'tabla'))) && nucleo.every(t => A0.sabe.has(t.r) || t.vacia || COMUN.test(t.r) || VERBOF.some(x => x[0].test(t.r)) || PISTA.has(t.r))) {
    const r = await enTablero(conv.clave, `${q.replace(/^(?:y|e) /, '').replace(/\b(?:deme|digame) su\b|\bsu\b/, 'que')} de ${conv.sujeto}`, c); if (r && !r.sinDatos && !r.incompleta && plano(r.texto).includes(plano(conv.sujeto).split(' ')[0])) return r;
  }
  return null;
}
// De quién o de qué habló la respuesta: un código de la pregunta, la fila única o el nombre en negrita.
function sujetoDe(r, Q, a) {
  if (r.sujeto) return String(r.sujeto);
  if (r.fila && r.C) return String(seguro(() => r.C.X.T.titulo(r.fila), '')).split(' · ')[0];
  if (Q.codigos.length === 1) return Q.codigos[0].cod;
  const f1 = String(r.html || '').match(/<tbody>([\s\S]*?)<\/tbody>/), unica = f1 && (f1[1].match(/<tr/g) || []).length === 1 && quita((f1[1].match(/<td[^>]*>([\s\S]*?)<\/td>/) || [])[1] || ''); if (unica && unica.length < 70) return unica.split(' · ')[0];
  const b = String(r.html || '').match(/<p class="as-d">[\s\S]*?<b>([^<]{5,70})<\/b>/), t = b && quita(b[1]); if (!t || /\d/.test(t) || t.split(' ').length < 2) return '';
  return a.tablas.some(X => X.palabras.size && raices(t).slice(0, 3).every(w => X.palabras.has(w))) ? t : '';
}

// ¿La respuesta de un área menciona el código o la fecha por la que se preguntó?
const trae = (plan, z) => { const p = claveDe(plan), k = claveDe(z.cod); return p.includes(k) || p.includes(claveDe(z.dicho)) || (z.clase === 'modulo' && (p.includes('modulo' + k.slice(1)) || new RegExp(`\\bm${k.slice(1)}\\b`).test(plan))) || (z.clase === 'loc' && (/\d/.test(k) ? p.includes(k.replace(/^\D+/, '')) : /centauros|ep1/.test(p))) || (z.clase === 'taladro' && p.includes(k.replace(/\D/g, ''))); };
const traeFecha = (plan, f) => [f.texto, f.dicho].some(x => x && plan.includes(plano(x))) || /\b\d{1,2} (?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)|\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)|\b(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic) \d\d|proxim|ultim|\bhoy\b|\b20\d\d\b/.test(plan);
// ¿La respuesta del área usó esa palabra? Se le quita a la pregunta: si el área ya no la reconoce igual, o contesta otra cosa, la usó.
// El área también puede declararlo: `usa: ['palabra', …]` (o `usa: true`) en la respuesta o en el especial.
async function usada(w, x, r, a, Q, c) {
  const d = r.usa || x.e.usa; if (d === true || (Array.isArray(d) && d.some(z => raiz(plano(z)) === w.r))) return true;
  const crudo = String(x.q || Q.crudo).split(/\s+/).filter(z => plano(z).replace(/[^a-z0-9ñ]/g, '') !== w.t.replace(/[^a-z0-9ñ]/g, '')).join(' '); if (!leer(crudo).toks.length || crudo.length === String(x.q || Q.crudo).split(/\s+/).join(' ').length) return true;
  try {
    const Q2 = leer(crudo, Q.hoy), t2 = { ...paraArea(a, Q2, c, x.t.abierto, x.t.nombrado), conv: x.t.conv }, p = e => +x.e.puntaje(e.plana, e === Q ? x.t : t2) || 0;
    if (p(Q2) < p(Q) - .02) return true;
    let r2 = await x.e.responde(crudo, t2); if (!r2) return true; if (typeof r2 === 'string') r2 = { texto: r2 };
    const tx = z => plano(z.texto || quita(z.html || '')).replace(/\s+/g, ' '); return tx(r2) !== tx(r);
  } catch (e) { return false; }
}
// Una consulta que entendió toda la pregunta, y el resultado que da directamente sobre las filas.
// Con «dudas» (una palabra leída como otra, una fecha sin decir cuál, un valor que está en varios campos) no le quita la palabra al área.
const solida = C => !C.no.length && !(C.op === 'porcentaje' && !C.filtros.length) && C.cubre >= .97 && !C.dudas && C.deTabla && !C.piezasAdj && (!!C.forma || (C.op === 'contar' && C.completo) || C.agrupa || ['porcentaje', 'comparar', 'sumar', 'promedio', 'extremo', 'distintos'].includes(C.op) || ((C.nombrada || C.filtros.length > 1) && C.filtros.length > 0 && (C.op === 'contar' || C.pide.length > 0)));
const dichoEn = (t, v) => /^m\d$/i.test(v) ? new RegExp(`\\bm(?:odulo )?${String(v)[1]}\\b`).test(t) : typeof v === 'number' ? [num(v), num(v, 1), num(Math.round(v)), ...(Math.abs(v) >= 1e5 ? [`${num(v / 1e6, 1)} m`, `${num(v / 1e9, 1)} mil m`] : [])].some(s => new RegExp(`(^|[^\\d.,])${s.replace(/[.\-+]/g, '\\$&')}(?![\\d]|[.,]\\d)`).test(t)) || (v === 0 && /\b(?:no hay|ningun[oa]?|nadie)\b/.test(t)) : !v || t.includes(plano(v)) || claveDe(t).includes(claveDe(v));
// ¿La respuesta del área trae ese mismo resultado? Si no lo trae, contestó otra cosa parecida.
function apoya(r, C, Q, comp) {
  const rt = contestar(C, Q); if (rt.sinDatos) return true;
  const todo = plano(`${r.texto || ''} ${quita(r.html || '')}`), lead1 = plano(leadDe(r)), ini = `${lead1} ${plano(String(r.texto || quita(r.html || '')).slice(0, 320))}`, ns = [r.valor, ...[r.partes || []].flat(2)].filter(v => typeof v === 'number'), da = v => typeof v !== 'number' || ns.some(x => Math.abs(x - v) <= Math.max(.051, Math.abs(v) * 1e-4)) || dichoEn(Math.abs(v) < 20 ? lead1 : ini, v);
  if (rt.nombres) return C.cuantosGrupos ? da(rt.valor) : rt.nombres.slice(0, 4).every(v => dichoEn(todo, v)) && (rt.nombres.length > 0 || da(0));
  if (C.op === 'comparar' && rt.grupo && rt.grupo.rows.length > 1 && comp) return rt.grupo.rows.slice(0, 2).every(x => dichoEn(todo, x.v) || dichoEn(todo, plano(x.v).replace(/^m(\d)$/, 'modulo $1')));
  if (rt.nombre) return dichoEn(ini, rt.nombre) || (dichoEn(todo, rt.nombre) && da(rt.valor));
  if (C.agrupa) return rt.grupo.rows.slice(0, 2).every(x => dichoEn(todo, C.unidad && /^\d{4}/.test(x.v) ? (C.unidad === 'mes' ? MESES[+x.v.slice(5, 7) - 1].slice(0, 3) : '') : x.v) && dichoEn(todo, x.n));
  if (C.op === 'extremo') return !rt.lista || rt.lista.slice(0, C.limite || 1).some(f => dichoEn(todo, String(C.X.T.titulo ? C.X.T.titulo(f) : '').split(' · ')[0])) && (typeof rt.valor !== 'number' || dichoEn(todo, rt.valor));
  if (rt.filas === 1 && C.pide.length && rt.fila) return C.pide.every(k => dichoEn(todo, typeof C.X.val(rt.fila, k) === 'number' ? C.X.val(rt.fila, k) : plano(fmt(C.X.K.get(k), C.X.val(rt.fila, k))).slice(0, 40)));
  return da(rt.valor) && (!rt.partes || rt.partes.every(p => da(p[1])));
}
const sinUsar = async (ts, x, r, a, Q, c) => { const l = []; for (const t of ts) if (!await usada(t, x, r, a, Q, c)) l.push(t); return l; };
// ¿La mayor parte de lo que se preguntó no existe ni en el tablero ni en lo que respondió? Entonces respondió a otra cosa.
async function ajenas(a, Q, r, x, c) {
  if (a.clave === 'general' || Q.nombrado || Q.codigos.length) return false;
  const plan = plano(r.texto || quita(r.html || '')), n = Q.toks.filter(t => t.tipo === 'pal' && !t.vacia && t.r.length > 3 && !(t.t in OPS)), sin = SIN || {};
  const no = n.filter(t => !PISTA.has(t.r) && !plan.includes(t.r.slice(0, 5)) && !ADJ.some(x => x[0].test(t.r)) && !(sin[a.clave] || []).some(l => l.includes(t.r)) && !a.tablas.some(X => X.palabras.has(t.r) || X.unicas.has(t.r) || [...X.frases.values()].some(l => l.some(f => f.rs.some(w => w === t.r || parecido(t.r, w) > 0)))));
  const pasa = l => l.length >= 2 && l.length >= n.length / 2;
  return pasa(no) && pasa(await sinUsar(no, x, r, a, Q, c));
}
async function cerrar(x, Q, c, { muestra, mueve, dan = [], fila } = {}) {
  let r; const a = x.a, notas = [];
  if (x.tipo === 'especial') {
    try { r = await x.e.responde(x.q || Q.crudo, x.t); } catch (e) { console.warn(`Asistente: ${a.clave}, ${x.e.id}: ${e.message}`); r = null; }
    if (!r) { const sig = dan.filter(y => y !== x && y.e !== x.e); if (sig.length) return cerrar(sig[0], Q, c, { muestra, mueve, dan: sig }); return noSe(Q, c, dan); }
    if (typeof r === 'string') r = { texto: r };
    if (dan.length && !r.sinDatos && await ajenas(a, Q, r, x, c)) { const sig = dan.filter(y => y !== x && y.tipo !== 'especial'); return sig.length ? cerrar(sig[0], Q, c, { muestra, mueve, dan: sig }) : noSe(Q, c, dan); }
    const plan = plano(r.texto || quita(r.html || '')), sinCod = Q.codigos.filter(z => !trae(plan, z)), sinFec = r.sinDatos ? [] : Q.fechas.filter(f => !traeFecha(plan, f));
    if (sinCod.length || sinFec.length) { const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .9 && !y.C.no.length && y.C.filtros.length); if (T) return cerrar(T, Q, c, { muestra, mueve, dan }); }
    // La tabla entendió la pregunta completa y su resultado no está en lo que contestó el área: vale lo que dicen las filas.
    if (!r.privado && !r.escribe && !x.e.manda && !r.manda && !/^dobles?$|partes|escribe/.test(x.e.id) && !COMO.test(Q.q) && !/^que (?:es|son|significa)\b/.test(Q.q)) {
      // «CASE-0391: módulo»: un código y el dato que se pide de él.
      const ficha = y => Q.codigos.length === 1 && Q.codigos[0].clase !== 'modulo' && !y.C.dudas && y.C.pide.length === 1 && !y.C.no.length && y.C.cubre >= .97 && !y.C.piezasAdj && y.C.op === 'listar' && y.C.filtros.length === 1 && y.C.filtros[0].cod && filasDe(y.C).length === 1;
      const T = dan.find(y => y.tipo === 'tabla' && y.a === a && (solida(y.C) || ficha(y))) || (Q.nombrado !== a.clave && dan.find(y => y.tipo === 'tabla' && y.a !== a && y.p > x.p - (y.C.largo > 2 ? .6 : .15) && solida(y.C))); if (T && (x.p < 1.6 || T.C.forma || T.C.op === 'comparar' || T.C.filtros.length) && (/noexiste/.test(x.e.id) || !dan.some(y => y.a === a && (y.tipo === 'tabla' ? y.C.cubre >= .95 && !y.C.no.length && (y === T || y.C.nombrada) && apoya(r, y.C, Q, /compar/.test(x.e.id)) : y.tipo === 'cifra' && y.p >= .9 && typeof y.x.valor === 'number' && y.x.valor === r.valor)))) { ARB.push(`${a.clave}/${x.e.id} → ${T.C.X.T.id} ${T.C.forma || T.C.op}`); return cerrar(T, Q, c, { muestra, mueve, dan: [T, ...dan.filter(y => y !== T)] }); }
    }
    // «¿Qué proveedor tiene más ODS vencidas?»: si la respuesta del área no nombra a ninguno, contesta la tabla agrupada.
    if (!r.sinDatos && !r.privado && x.p < 1.6 && /^(?:y )?(?:que|cual|cuales|quien|quienes|de que|en que)\b.*\b(?:mas|menos|mayor|menor)\b/.test(Q.q)) {
      const T = dan.find(y => y.tipo === 'tabla' && y.a === a && !y.C.piezasAdj && y.C.agrupa && y.C.grupo.length === 1 && y.C.cubre >= .93 && !y.C.no.length), l1 = plano(quita((String(r.html || '').match(/<p class="as-d">([\s\S]*?)<\/p>/) || ['', String(r.texto || '').split('\n')[0]])[1]));
      if (T && !new Set(filasDe(T.C).map(f => plano(fmt(T.C.X.K.get(T.C.grupo[0]), T.C.X.val(f, T.C.grupo[0])))).filter(v => v.length > 1 && l1.includes(v.slice(0, 6)))).size) return cerrar(T, Q, c, { muestra, mueve, dan });
    }
    // «clústeres en riesgo y con pendientes»: si la respuesta deja por fuera uno de los valores pedidos, contesta la tabla, que los separa.
    if (!r.sinDatos && !r.privado && !/^dobles?$/.test(x.e.id) && / [yeo] /.test(Q.q)) {
      const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .75 && !y.C.no.length && y.C.filtros.some(f => f.op === 'en' && f.partes.length > 1 && f.partes.every(vs => vs.length < 4))), f = T && T.C.filtros.find(f => f.op === 'en' && f.partes.length > 1 && f.partes.every(vs => vs.length < 4)), dice = f && f.partes.map(vs => vs.some(v => plan.includes(plano(v).length > 7 && !plano(v).includes(' ') ? plano(v).slice(0, 6) : plano(v))));
      if (f && dice.includes(true) && dice.includes(false) && filasDe(T.C).length) return cerrar(T, Q, c, { muestra, mueve, dan });
    }
    // Un «no tiene…» del área solo cede ante una consulta que entendió todo y sí trae lo pedido.
    if (r.sinDatos && !r.privado && x.p < 1.3) { const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .97 && !y.C.no.length && y.C.filtros.length && Q.codigos.every(z => trae(plano(notaDe(y.C)), z)) && filasDe(y.C).some(f => y.C.pide.every(k => !vacio(y.C.X.val(f, k))))); if (T) return cerrar(T, Q, c, { muestra, mueve, dan }); }
    conv = { clave: a.clave, q: Q.crudo, C: null, filas: null, r };
    // La misma pregunta como consulta de tabla, para poder seguir con «¿y en M4?».
    const T = dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .97 && !y.C.no.length); if (T && r.seguir !== false) { const n = filasDe(T.C).length; if (n === r.valor || n === r.filas) { conv.C = T.C; conv.filas = filasDe(T.C); } else conv.C2 = T.C; }
    // Una condición que las tablas del área sí entienden («de Cumanday», «eléctricas») y que la respuesta no menciona: no se calla.
    const TT = r.sinDatos ? null : dan.find(y => y.tipo === 'tabla' && y.a === a && y.C.cubre >= .9 && !y.C.no.length), Ut = TT ? Q.toks.filter(t => !t.relleno) : [];
    const callados = TT ? TT.C.filtros.filter(f => f.op === 'en' && !f.cod && Ut[f.i] && Ut[f.i].tipo === 'pal' && decisiva(Ut[f.i]) && !((SIN || {})[a.clave] || []).some(l => l.includes(Ut[f.i].r)) && !(/^(?:dossieres|facilidades)$/.test(a.clave) && /^(?:exterior|estacion|facilidad)/.test(Ut[f.i].r)) && !plan.includes(Ut[f.i].r.slice(0, 4)) && ![...f.vs].some(v => plan.includes(plano(v).slice(0, 6)))).map(f => Ut[f.i]) : [];
    const om0 = [...new Set([...callados, ...deOtro(a, Q), ...Q.toks.filter(t => t.tipo === 'pal' && decisiva(t) && !a.sabe.has(t.r) && !((SIN || {})[a.clave] || []).some(l => l.includes(t.r)))])].filter(t => !plano(r.texto || quita(r.html || '')).includes(t.r.slice(0, 5)) && !(/\W/.test(t.t) && claveDe(r.texto || quita(r.html || '')).includes(claveDe(t.t)))), om = (await sinUsar(om0, x, r, a, Q, c)).map(t => `«${t.t === 'cuma' ? 'Cumanday' : t.t}»`).concat([...sinCod, ...sinFec].map(z => `«${z.dicho}»`)), nota = om.length ? `<p class="as-no">${ico('alerta')}<span>No tuve en cuenta ${h(rayar([...new Set(om)]))}.</span></p>` : '';
    const manda = r.mover || (typeof x.e.orden === 'function' ? seguro(() => x.e.orden(Q.plana, x.t), false) : x.e.orden) || IMPERA.test(Q.q);
    if (manda && r.destino && !mueve && await irSiPuede(r, c)) r.fue = true;
    conv.sujeto = sujetoDe(r, Q, a);
    return vestir({ sugerencias: otras(dan, x, Q), ...r, ...(x.e.manda ? { manda: true } : {}), ...(om.length ? { incompleta: true } : {}) }, a, { nota });
  }
  if (x.tipo === 'cifra') {
    const k = x.x, como = COMO.test(Q.q); r = { esCifra: true, ...(x.resto.length ? { incompleta: true } : {}), valor: k.valor, destino: k.destino, texto: undefined, html: `<p class="as-d">${como && k.como ? h(k.como) : h(k.texto || `${may(k.nombres[0])}: ${typeof k.valor === 'number' ? num(k.valor, 1) : k.valor}.`)}</p>${como && k.como && k.texto ? `<p>${h(k.texto)}</p>` : ''}` };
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
  conv.sujeto = sujetoDe(r, Q, a);
  const v = vestir({ ...r, ...(C2.no.length ? { incompleta: true } : {}), sugerencias: [...(r.sugerencias || []), ...otras(dan, x, Q)] }, a, { nota: notaDe(C2) + (fila ? '' : notaDestino(C2, r)) });
  if (mueve || IMPERA.test(Q.q) || (muestra && !angosta() && C.filtros.length && C.X.T.verEn)) { if (await irSiPuede(v, c)) v.fue = true; }
  return v;
}
// Una palabra que hacía de filtro («de hitachi», «en pintura») y no se pudo aplicar: cambia el resultado, así que no se da la cantidad como respuesta.
const PREP = /^(?:de|del|en|con|para|por|a|al|la|el|los|las|sin|y|o)$/;
const decisiva = t => !(t.t === 'cargo' && t.antes === 'a') && (t.tipo === 'pal' || t.tipo === 'cod') && !t.vacia && !t.niega && !(t.t in OPS) && t.t.length > 2 && !COMUN.test(t.r) && !ADJ.some(x => x[0].test(t.r)) && PREP.test(t.antes || '');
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
const ARB = [];   // veces que la tabla contestó en lugar del área; solo para las pruebas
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
export const _prueba = { enTablero, partir: q => partir(leer(q)), rango: q => rango(leer(q), null), reglas, leer, compilar, area, contestar, get conv() { return conv; }, get recientes() { return RECIENTES; }, get traza() { return traza; }, historial, arbitro: ARB };
