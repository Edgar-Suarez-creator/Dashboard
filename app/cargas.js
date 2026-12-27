// Subir datos: el botón de cada pestaña, la revisión del archivo en el navegador, el envío y el historial.
//
//  · La página nunca publica. Deja el archivo en un depósito privado; el computador que actualiza los tableros lo recoge,
//    lo revisa por dentro y lo publica en la actualización siguiente. En pantalla se dice así, sin prometer otra cosa.
//  · Quién puede subir lo decide la base (sesion.js y las funciones `carga_*`). Aquí solo se muestra lo que corresponde.
//  · Lo que se revisa aquí es lo que haría rechazar el archivo allá: nombre, tipo, hojas y fecha de corte (cargas_fuentes.js).
//  · Todo lo que viene del archivo o de la base pasa por h() antes de entrar al HTML.
import { h, ico, num } from './util.js';
import { datos, fechaCorta, ficha } from './comun.js';
import { constante, portada, texto } from './datos.js';
import { tableroDe } from './secciones.js';
import * as S from './sesion.js';
import { FUENTES, HORARIO, SIN_CARGA, TOPE, corteDe, ejemploDe, fechaTracking, fuentesDe, hoyLocal, malaTracking, parteTracking, reconocer, versionRuta } from './cargas_fuentes.js';

const hay = typeof document !== 'undefined';
const dlg = () => document.getElementById('dlg');
const $c = id => document.getElementById(id);
const peso = n => n >= 1048576 ? `${num(n / 1048576, 1)} MB` : `${num(Math.max(1, n / 1024))} KB`;
const fechaHora = t => { const d = new Date(t); return isNaN(d) ? '' : `${fechaCorta(hoyLocal(d))}, ${d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}`; };
const lista = xs => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;

// --- Botón de la cabecera -------------------------------------------------------------------
export function botonCarga(c) {
  if (SIN_CARGA[c.clave]) return `<button class="btn cg-b" data-a="cg-origen">${ico('info')}De dónde salen</button>`;
  const fs = fuentesDe(c.clave);
  if (!fs.length) return '';
  const u = S.usuario(), sube = !u || fs.some(f => S.puede('subir', f));
  return `<button class="btn cg-b" data-a="cg-abrir"${u ? '' : ' data-tip="Pide ingresar con su clave"'}>${ico(sube ? 'subir' : 'reloj')}${sube ? 'Subir datos' : 'Ver cargas'}</button>`;
}

// --- Libro de Excel: lo justo para saber que lo es y qué hojas trae -----------------------------
// Un xlsx, xlsm o xlsb es un ZIP. Se leen el índice del final y el archivo `xl/workbook`, no todo el libro.
class Mal extends Error {}
const bytes = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer());
async function partes(archivo) {
  if (!archivo.size) throw new Mal('El archivo está vacío. Si está en OneDrive, espere a que termine de sincronizar.');
  const cab = await bytes(archivo, 0, 8), firma = cab.byteLength >= 4 ? cab.getUint32(0) : 0;
  if (firma === 0xD0CF11E0) throw new Mal('El archivo tiene contraseña o es un Excel de formato antiguo (.xls). Quítele la contraseña y guárdelo con el tipo que se pide.');
  if (firma !== 0x504B0304) throw new Mal('Por dentro no es un libro de Excel, aunque el nombre lo diga. Ábralo en Excel y guárdelo de nuevo.');
  const ini = Math.max(0, archivo.size - 65557), cola = await bytes(archivo, ini);
  let i = cola.byteLength - 22;
  while (i >= 0 && cola.getUint32(i, true) !== 0x06054B50) i--;
  if (i < 0) throw new Mal('El archivo está incompleto o dañado. Ábralo en Excel, guárdelo de nuevo y espere a que termine de copiarse.');
  const largo = cola.getUint32(i + 12, true), donde = cola.getUint32(i + 16, true);
  if (donde + largo > archivo.size) throw new Mal('El archivo está incompleto o dañado. Ábralo en Excel y guárdelo de nuevo.');
  const dir = await bytes(archivo, donde, donde + largo), letras = new TextDecoder(), r = [];
  for (let p = 0; p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014B50;) {
    const n = dir.getUint16(p + 28, true), extra = dir.getUint16(p + 30, true), com = dir.getUint16(p + 32, true);
    r.push({ nombre: letras.decode(new Uint8Array(dir.buffer, p + 46, Math.min(n, dir.byteLength - p - 46))), metodo: dir.getUint16(p + 10, true), largo: dir.getUint32(p + 20, true), donde: dir.getUint32(p + 42, true) });
    p += 46 + n + extra + com;
  }
  return r;
}
// Descomprime una parte por trozos. `basta(acumulado)` corta antes del final: el índice de un libro puede pesar 18 MB por sus nombres definidos.
async function leerParte(archivo, x, basta) {
  const l = await bytes(archivo, x.donde, x.donde + 30), a = x.donde + 30 + l.getUint16(26, true) + l.getUint16(28, true), trozo = archivo.slice(a, a + x.largo);
  const lector = (x.metodo === 8 ? trozo.stream().pipeThrough(new DecompressionStream('deflate-raw')) : trozo.stream()).getReader(), xs = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    xs.push(value); n += value.length;
    if (n > 3e7 || (basta && basta(value))) { lector.cancel().catch(() => {}); break; }
  }
  const r = new Uint8Array(n); let p = 0;
  for (const t of xs) { r.set(t, p); p += t.length; }
  return r;
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const deXml = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (t, x, d, n) => x ? String.fromCodePoint(parseInt(x, 16)) : d ? String.fromCodePoint(+d) : ENT[n] || t);
function hojasXml(b) {
  const t = new TextDecoder().decode(b), fin = t.indexOf('</', t.search(/<(?:\w+:)?sheets[\s>]/));
  return [...t.slice(0, fin < 0 ? t.length : t.indexOf('sheets>', fin) + 7 || t.length).matchAll(/<(?:\w+:)?sheet\s[^>]*?\bname\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => deXml(m[1] ?? m[2]));
}
// workbook.bin (xlsb): registros con tipo y largo; el 156 (BrtBundleSh) es una hoja.
function hojasBin(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), r = [], utf = new TextDecoder('utf-16le');
  let i = 0;
  const entero = tope => { let n = 0; for (let k = 0; k < tope; k++) { const x = b[i++]; n |= (x & 127) << (7 * k); if (!(x & 128)) break; } return n; };
  while (i < b.length) {
    const tipo = entero(2), n = entero(4), fin = i + n;
    if (tipo === 156 && fin <= b.length) {
      let p = i + 8; const rel = v.getUint32(p, true);
      p += 4 + (rel === 0xFFFFFFFF ? 0 : 2 * rel);
      const l = v.getUint32(p, true);
      r.push(utf.decode(b.subarray(p + 4, p + 4 + 2 * l)));
    }
    i = fin;
  }
  return r;
}
// → { tipo: 'xml' | 'bin', hojas: [nombre] | null }  (null = este navegador no puede mirar por dentro)
export async function leerLibro(archivo) {
  const ps = await partes(archivo), x = ps.find(p => /^xl\/workbook\.(xml|bin)$/i.test(p.nombre));
  if (!x) throw new Mal('Es un archivo comprimido, pero no un libro de Excel. Suba el libro, no un ZIP.');
  const tipo = /bin$/i.test(x.nombre) ? 'bin' : 'xml';
  if (x.metodo && typeof DecompressionStream === 'undefined') return { tipo, hojas: null };
  let antes = '';
  const letras = new TextDecoder('latin1');
  try {
    const b = await leerParte(archivo, x, tipo === 'xml' ? t => { const s = antes + letras.decode(t); antes = s.slice(-12); return /<\/(?:\w+:)?sheets>/.test(s); } : null);
    return { tipo, hojas: tipo === 'xml' ? hojasXml(b) : hojasBin(b) };
  } catch (e) {
    if (e instanceof TypeError && /deflate-raw|format/i.test(e.message)) return { tipo, hojas: null };
    throw new Mal('El libro está dañado por dentro. Ábralo en Excel y guárdelo de nuevo.');
  }
}

// --- Revisión --------------------------------------------------------------------------------
// Cada punto: { e: 'ok' | 'aviso' | 'mal' | 'salto', t: qué se revisó, d: lo que se encontró o lo que hay que corregir }
const extDe = n => (n.match(/\.([^.]+)$/) || ['', ''])[1].toLowerCase();
const normal = s => s.normalize('NFC');
const suelta = s => normal(s).toUpperCase().replace(/[ \-_]/g, '');
function revisarHojas(F, hojas) {
  const esta = q => q.claves ? hojas.some(x => q.claves.some(k => suelta(x).includes(k))) : hojas.some(x => normal(x) === q.n);
  const falta = F.hojas.filter(q => !esta(q)), graves = falta.filter(q => !q.opcional), leves = falta.filter(q => q.opcional);
  if (F.ajenas && hojas.includes(F.ajenas[0])) return { e: 'mal', d: `Trae la hoja «${F.ajenas[0]}», que es del archivo de ${F.ajenas[1]}. Súbalo en esa pestaña.` };
  if (graves.length) {
    const casi = graves.map(q => hojas.find(x => suelta(x.trim()) === suelta(q.n))).filter(Boolean);
    return { e: 'mal', d: `Falta${graves.length > 1 ? 'n' : ''} ${graves.length > 1 ? 'las hojas' : 'la hoja'} ${lista(graves.map(q => `«${q.n}»`))}. ${casi.length ? `Hay una parecida, «${casi[0]}»: cámbiele el nombre para que quede igual.` : `El archivo trae: ${hojas.slice(0, 6).join(', ')}${hojas.length > 6 ? ` y ${hojas.length - 6} más` : ''}.`}` };
  }
  if (leves.length) return { e: 'aviso', d: `No trae ${leves.length > 1 ? 'las hojas' : 'la hoja'} ${lista(leves.map(q => `«${q.n}»`))}. Se puede enviar, pero revise que sea el archivo correcto.` };
  return { e: 'ok', d: F.hojas.length ? `Trae ${lista(F.hojas.map(q => `«${q.n}»`))}` : `${num(hojas.length)} ${hojas.length === 1 ? 'hoja' : 'hojas'}` };
}
// Compara la fecha del nombre con la publicada. → { punto, corte (para enviar y mostrar, o ''), pide, desde, filas: [[rótulo, texto]] }
// pide: 'fecha' = el nombre no la trae y la escribe la persona · 'confirma' = se leyó de un modo que la actualización no entiende y la persona la confirma ·
// '' = la actualización la lee del nombre. Con 'fecha' y 'confirma', la rutina que recoge respeta el corte declarado. desde: el corte publicado con que se compara.
export function revisarCorte(fuente, nombre, hoy, pub = {}) {
  const F = FUENTES[fuente], r = corteDe(fuente, nombre, hoy), P = pub.corte || '', f = fechaCorta, ej = ejemploDe(fuente, hoy, (pub.version || 0) + 1);
  const sale = (e, d, corte = '', filas, pide = '') => ({ punto: { e, t: 'Fecha de corte', d }, corte, pide, desde: P, filas: filas || [...(pide ? [] : [['Corte del archivo', corte ? f(corte) : 'El día en que se recoja']]), ['Corte publicado', P ? f(P) : 'Sin dato']] });
  if (fuente === 'taladro_ruta') {   // el nombre trae la versión, no la fecha
    const v = versionRuta(nombre), filas = [['Versión del archivo', v ? `V${v}` : 'Sin versión en el nombre'], ['Versión publicada', pub.version ? `V${pub.version}` : 'Sin dato']];
    const s = (e, d) => { const x = sale(e, d, '', filas, 'fecha'); x.desde = ''; x.punto.t = 'Versión'; return x; };
    if (!v) return s('aviso', `El nombre no trae la versión. Conviene agregarla: ${ej}`);
    if (pub.version && v < pub.version) return s('mal', `Es la V${v} y la publicada es la V${pub.version}. Suba la más reciente.`);
    if (pub.version && v === pub.version) return s('aviso', `Es la misma versión publicada, la V${v}. Los datos nuevos reemplazan a los actuales.`);
    return s('ok', pub.version ? `V${v}, posterior a la V${pub.version} publicada` : `V${v}`);
  }
  const mala = r.via === 'imposible' ? r.leida : r.mala || (fuente === 'tracking' && r.via !== 'nombre' ? malaTracking(nombre) : '');
  if (mala) return sale('mal', `La fecha del nombre (${mala}) no existe. Corríjala: ${ej}`);
  if (fuente === 'tracking') {
    const t = fechaTracking(nombre), parte = parteTracking(nombre), suya = pub.partes && parte ? pub.partes[parte] || '' : '', ref = suya || P;
    const filas = [['Parte', parte || 'No se reconoce'], ...(t || r.via === 'nombre' ? [['Corte del archivo', f(t || r.fecha)]] : []), [suya ? `Corte publicado del ${parte}` : 'Corte publicado', ref ? f(ref) : 'Sin dato']];
    const si = (e, d, pide = 'confirma') => ({ ...sale(e, d, t || '', filas, pide), desde: suya });
    if (!t && r.via === 'nombre') return sale(ref && r.fecha < ref ? 'mal' : 'aviso', ref && r.fecha < ref ? `El archivo es del ${f(r.fecha)} y el publicado, del ${f(ref)}. Suba el más reciente.` : `En Tracking el año va con dos cifras; con cuatro, el tablero muestra el día en que llegó. Mejor: ${ej}`, r.fecha, filas);
    if (!t) return si('aviso', `El nombre no trae una fecha que se pueda leer. Indíquela abajo o póngala en el nombre: ${ej}`, 'fecha');
    if (t > hoy) return si('mal', `La fecha del nombre (${f(t)}) aún no llega, y el tablero mostraría ese corte. Corríjala: ${ej}`);
    if (!parte) return si('aviso', `Se leyó ${f(t)}. El nombre no dice qué parte es (M3, M4 P, M4 E o M5): aquí no se puede comparar con lo publicado.`);
    if (suya && t < suya) return si('mal', `El ${parte} del archivo es del ${f(t)} y el publicado, del ${f(suya)}. Suba el más reciente.`);
    if (P && t < P) return si('aviso', `Es del ${f(t)}, anterior al corte general del tablero (${f(P)}): queda en la carpeta y se usa cuando llegue otra parte más reciente. Mientras tanto puede salir como no publicado.`);
    if (suya && t === suya) return si('aviso', `Es el mismo corte publicado del ${parte} (${f(t)}). Los datos nuevos reemplazan a los actuales.`);
    return si('ok', suya ? `${parte} del ${f(t)}, posterior al publicado (${f(suya)})` : `${parte} del ${f(t)}`);
  }
  if (r.via === 'sin') return sale('aviso', `El nombre no trae una fecha que se pueda leer. Indíquela abajo o póngala en el nombre: ${ej}`, '', null, 'fecha');
  if (r.via === 'futura') return sale('aviso', `La fecha del nombre (${f(r.leida)}) aún no llega: se usa el día en que se recoja. Si es un error, corríjala: ${ej}`);
  if (P && r.fecha < P) return sale(F.aMano ? 'aviso' : 'mal', `El archivo es del ${f(r.fecha)} y el publicado, del ${f(P)}. ${F.aMano ? 'Revise que sea el más reciente.' : 'Suba el más reciente o corrija la fecha del nombre.'}`, r.fecha);
  if (P && r.fecha === P) return sale('aviso', `Es el mismo corte publicado (${f(P)}). Los datos nuevos reemplazan a los actuales.`, r.fecha);
  if (r.fecha > hoy) return sale('aviso', `La fecha del nombre es la de mañana (${f(r.fecha)}). Revise que esté bien.`, r.fecha);
  return sale('ok', P ? `${f(r.fecha)}, posterior al publicado (${f(P)})` : f(r.fecha), r.fecha);
}
// Los mismos nombres que la base rechaza: signos que Windows no admite, letras invisibles, y un espacio o un punto antes de la extensión.
const RARO = /[\u0000-\u001f\u007f\\/:*?"<>|\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]|^[.~]|[. ]\.[A-Za-z]{4}$/;
// La fecha que escribe la persona. → texto de lo que hay que corregir, o ''.
export function malaFecha(fuente, f, desde, hoy = hoyLocal()) {
  if (!/^\d{4}-\d\d-\d\d$/.test(f)) return 'Indique la fecha de corte de los datos.';
  if (f > hoy) return 'Esa fecha aún no llega.';
  if (f < '2020-01-01') return 'Esa fecha es demasiado antigua.';
  if (desde && f < desde && !FUENTES[fuente].aMano) return `Es anterior al corte publicado (${fechaCorta(desde)}). Suba el archivo más reciente.`;
  return '';
}
// Revisa todo lo que se puede saber sin abrir los datos. → { puntos, corte, pide, desde, filas, sirve }
export async function revisar(fuente, archivo, pub, hoy = hoyLocal()) {
  const F = FUENTES[fuente], n = archivo.name, ext = extDe(n), ej = ejemploDe(fuente, hoy, (pub && pub.version || 0) + 1), puntos = [], pon = (e, t, d) => puntos.push({ e, t, d });
  const tipoOk = F.ext.includes(ext), pide = lista(F.ext.map(x => '.' + x)).replace(' y ', ' o ');
  pon(tipoOk ? 'ok' : 'mal', 'Tipo de archivo', tipoOk ? `.${ext}` : `Es ${ext ? '.' + ext : 'un archivo sin extensión'} y aquí va ${pide}. Guárdelo en Excel con ese tipo.`);
  if (archivo.size > TOPE) pon('mal', 'Tamaño', `Pesa ${peso(archivo.size)} y el tope es ${peso(TOPE)}. Quite hojas o imágenes que no se usen, o déjelo directamente en la carpeta «${F.carpeta}».`);
  else pon('ok', 'Tamaño', `${peso(archivo.size)} de ${peso(TOPE)}`);
  const ajeno = F.ajeno && F.ajeno[0].test(n);
  if (n.startsWith('~$')) pon('mal', 'Nombre', 'Es el archivo temporal que Excel crea mientras el libro está abierto. Suba el libro.');
  else if (n.length > 150) pon('mal', 'Nombre', `Tiene ${n.length} letras y el tope es 150. Acórtelo. Ejemplo: ${ej}`);
  else if (RARO.test(n)) pon('mal', 'Nombre', `Tiene caracteres que no se permiten, o un espacio o un punto antes de la extensión. Ejemplo: ${ej}`);
  else if (ajeno) pon('mal', 'Nombre', `Por el nombre es de ${F.ajeno[1]}. Súbalo en esa pestaña.`);
  else if (tipoOk && !F.patron.test(n)) pon('mal', 'Nombre', `El nombre ${F.empieza || 'no es el esperado'}. Ejemplo: ${ej}`);
  else if (tipoOk) pon('ok', 'Nombre', 'Es el esperado');
  if (tipoOk) {
    try {
      const L = await leerLibro(archivo), debe = ext === 'xlsb' ? 'bin' : 'xml';
      if (L.tipo !== debe) pon('mal', 'Libro de Excel', `Por dentro es de otro tipo (${L.tipo === 'bin' ? '.xlsb' : '.xlsx'}). Ábralo en Excel y use «Guardar como» con ${pide}.`);
      else {
        pon('ok', 'Libro de Excel', 'Se abre bien');
        if (L.hojas) puntos.push({ t: 'Hojas', ...revisarHojas(F, L.hojas) });
        else pon('salto', 'Hojas', 'Este navegador no puede mirar las hojas. Se revisan al recogerlo.');
      }
    } catch (e) { pon('mal', 'Libro de Excel', e instanceof Mal ? e.message : 'No se pudo leer. Si está abierto o en OneDrive, ciérrelo, espere a que sincronice y elíjalo de nuevo.'); }
  }
  let c = { corte: '', pide: '', desde: '', filas: [] };
  if (tipoOk && F.patron.test(n) && !ajeno) { c = revisarCorte(fuente, n, hoy, pub); puntos.push(c.punto); }
  return { puntos, corte: c.corte, pide: c.pide, desde: c.desde, filas: c.filas, sirve: !puntos.some(p => p.e === 'mal') };
}

// Lo publicado hoy de una fuente: el corte de su tarjeta en la portada; en la ruta, la versión; en Tracking, el corte de cada parte.
async function publicado(c, fuente) {
  const t = tableroDe(c.clave), igual = x => { try { return decodeURIComponent(x); } catch (e) { return x; } };
  if (fuente === 'taladro_ruta') return { corte: '', version: versionPub(c) };
  let P = (c.S && c.S.P) || c.P;
  if (!P) try { P = await portada(); } catch (e) { P = null; }
  const p = ((P && P.tableros) || []).find(x => igual(x.href) === igual(t.href)), r = { corte: p ? p.corte : '' };
  if (!r.corte && FUENTES[fuente].aMano) r.corte = String(datosDe(c).fecha || '').slice(0, 10);   // la tarjeta de IDA no trae corte: es el del tablero
  if (fuente === 'tracking') try {
    r.partes = {};
    for (const f of constante(await texto(t.href), 'DATA').fuentes || []) { const k = parteTracking(f.archivo); if (k && f.fecha > (r.partes[k] || '')) r.partes[k] = f.fecha; }
  } catch (e) { delete r.partes; }
  return r;
}

const datosDe = c => (c.S && c.S.D && c.S.D[c.clave]) || c.D || {};
const versionPub = c => { const R = c.clave === 'taladro' && datosDe(c).ruta; return R ? versionRuta('_' + R.version) || versionRuta(R.fuente) : 0; };

// --- Mensajes de la base -------------------------------------------------------------------------
const SIN_SQL = 'La base todavía no tiene lo necesario para recibir archivos. Falta que el administrador corra el código SQL (app/servidor/usuarios_y_cargas.sql). Mientras tanto, deje el archivo en la carpeta de siempre.';
function explicar(e) {
  const m = String((e && e.message) || e || 'Error sin descripción');
  if (/could not find the function|schema cache|PGRST202|function .*does not exist|no existe la funci[oó]n|bucket not found/i.test(m)) return { t: SIN_SQL, fijo: true };
  if (/clave.*incorrecta|ingrese con su clave/i.test(m)) return { t: 'La sesión ya no es válida. Ingrese de nuevo para continuar; el archivo sigue elegido.', clave: true };
  if (/row-level security|not authorized|unauthorized|HTTP 40[13]/i.test(m)) return { t: 'La base no dio permiso para guardar el archivo. El permiso dura 30 minutos: reintente.' };
  if (/maximum allowed size|payload too large|HTTP 413/i.test(m)) return { t: `La base no recibe archivos tan grandes. El tope es ${peso(TOPE)}.` };
  return { t: m };
}
const llamar = async (n, a) => { const r = await S.rpc(n, a); if (r.error) throw r.error; return r.data; };

// --- Ventana ------------------------------------------------------------------------------------
// W: la carga en curso, o null. paso: elegir · revisando · listo · enviando · fallo · hecho
let W = null;
const ocupada = () => !!W && W.paso === 'enviando';
const decir = t => { const v = $c('cg-vivo'); if (v) v.textContent = t; };

function abrir(c, w) {
  const fs = fuentesDe(c.clave), suben = fs.filter(f => S.puede('subir', f)), t = tableroDe(c.clave);
  W = w || { fuente: suben.length === 1 ? suben[0] : '', archivo: null, rev: null, paso: 'elegir', hist: null, verTodo: false, anular: '' };
  Object.assign(W, { c, fs, suben });
  c.dialogo(ficha({ titulo: suben.length ? 'Subir datos' : 'Cargas', sub: t.nombre, cuerpo: '<p class="cg-lec" id="cg-vivo" aria-live="polite"></p><div id="cg-c" class="cg"></div><section id="cg-h" class="cg" aria-label="Cargas anteriores"></section>' }), 'cg-d');
  vigilar();
  pintar(); pintarHist(); historial(W);
  if (suben.includes('tracking')) W.pub = publicado(c, 'tracking');   // se lee aparte y pesa: se va pidiendo mientras la persona busca el archivo
}

const ICO = { ok: ['ok', 'Bien'], aviso: ['alerta', 'Aviso'], mal: ['x', 'Corregir'], salto: ['info', 'Sin revisar'] };
const puntosHtml = ps => `<ul class="cg-r">${ps.map(p => `<li class="${p.e}">${ico(ICO[p.e][0])}<p><b>${h(p.t)}<span class="cg-lec">: ${ICO[p.e][1]}</span></b><span>${h(p.d)}</span></p></li>`).join('')}</ul>`;
const queBusca = (F, version, hoy) => datos([
  ['Archivo', h(F.nombre)],
  ['Tipo', `${h(lista(F.ext.map(x => '.' + x)).replace(' y ', ' o '))}, hasta ${peso(TOPE)}`],
  [F.hojas.length > 1 ? 'Hojas' : 'Hoja', h(F.hojasTexto || lista(F.hojas.map(q => q.n)))],
  ['Nombre de ejemplo', `<span class="cg-n">${h(ejemploDe(F.id, hoy, version))}</span>`],
]);
const pasos = F => `<ol class="cg-p"><li>El archivo queda guardado en privado.</li><li>El computador que actualiza los tableros lo recoge cuando está encendido.</li><li>${F.aMano ? 'Llega a la carpeta de IDA. Este tablero se arma a mano: el cambio se ve cuando alguien lo actualice.' : `Si pasa la revisión, se publica en la siguiente corrida: ${HORARIO} Si no pasa, el motivo queda aquí.`}</li></ol>`;

// Lo que la persona tiene que decir de la fecha antes de enviar, y qué falta para poder hacerlo.
const pideCorte = (w, hoy) => w.rev.pide === 'fecha' ? `<div class="cg-q"><label for="cg-corte">Fecha de corte de los datos</label><input type="date" id="cg-corte" min="2020-01-01" max="${hoy}" value="${h(w.mano || '')}" required aria-describedby="cg-ef"><p class="err" id="cg-ef" role="alert"></p>${w.fuente === 'taladro_ruta' ? '<p class="nota">El nombre de la ruta no trae la fecha. Si indica una anterior a la del último archivo publicado, no se publica.</p>' : ''}</div>`
  : w.rev.pide === 'confirma' ? `<div class="cg-q"><label class="check"><input type="checkbox" id="cg-conf"${w.conf ? ' checked' : ''} aria-describedby="cg-ef">Confirmo que los datos son al ${fechaCorta(w.rev.corte)}</label><p class="err" id="cg-ef" role="alert"></p></div>` : '';
const faltaCorte = w => w.rev.pide === 'fecha' ? malaFecha(w.fuente, w.mano || '', w.rev.desde) : w.rev.pide === 'confirma' && !w.conf ? 'Confirme la fecha de corte. Si no es esa, corríjala en el nombre del archivo.' : '';
function pintar(foco) {
  const el = $c('cg-c'), w = W;
  if (!el || !w) return;
  const F = w.fuente ? { ...FUENTES[w.fuente], id: w.fuente } : null, hoy = hoyLocal();
  let x = '';
  if (!w.suben.length) {
    const u = S.usuario(), rol = u && S.ROLES ? S.ROLES[u.rol] || '' : '';
    x = `<div class="cg-av">${ico('candado')}<p><b>Usted no sube datos en esta pestaña.</b><span>${rol ? `Su rol es ${h(rol.toLowerCase())}. ` : ''}Las pestañas en las que cada quien sube las asigna el administrador.</span></p></div>`;
  } else {
    if (w.fs.length > 1 && !['enviando', 'hecho'].includes(w.paso)) x += `<div class="cg-f" role="group" aria-label="Qué archivo va a subir">${w.fs.map(f => `<button class="chip" data-a="cg-fuente" data-f="${f}" aria-pressed="${f === w.fuente}"${w.suben.includes(f) ? '' : ' disabled data-tip="No la tiene asignada"'}>${h(FUENTES[f].nombre)}</button>`).join('')}</div>`;
    if (['elegir', 'revisando', 'listo'].includes(w.paso)) {
      const con = !!w.archivo;
      x += `<label class="cg-z${con ? ' con' : ''}" for="cg-archivo">${ico(con ? 'doc' : 'subir')}<span>${con ? `<b class="cg-n">${h(w.archivo.name)}</b><small>${peso(w.archivo.size)}</small>` : `<b>Arrastre el archivo aquí</b><small>o elíjalo en su computador</small>`}</span><span class="btn${con ? '' : ' pri'}">${con ? 'Cambiar' : 'Elegir archivo'}</span><input type="file" id="cg-archivo" accept="${(F ? F.ext : [...new Set(w.suben.flatMap(f => FUENTES[f].ext))]).map(e => '.' + e).join(',')}" aria-label="${con ? 'Cambiar el archivo' : 'Elegir el archivo'}"></label>`;
      if (w.error) x += `<p class="cg-e" role="alert">${ico('alerta')}<span>${h(w.error)}</span></p>`;
      if (!con && F) x += queBusca(F, versionPub(w.c) + 1, hoy) + (F.nota ? `<p class="nota">${h(F.nota)}</p>` : '') + (F.aMano ? '<p class="nota">El archivo llega a su carpeta, pero este tablero se arma a mano.</p>' : '');
      if (!con && !F) x += '<p class="nota">El archivo se reconoce por su nombre. También puede elegirlo arriba.</p>';
      if (w.paso === 'revisando') x += '<p class="nota">Revisando el archivo…</p>';
      if (w.paso === 'listo' && w.rev) {
        const R = w.rev, av = R.puntos.filter(p => p.e === 'aviso').length, ma = R.puntos.filter(p => p.e === 'mal').length;
        x += `<h3 id="cg-foco" tabindex="-1">${ma ? `Hay ${ma === 1 ? 'algo' : `${ma} cosas`} que corregir` : av ? `Se puede enviar, con ${av === 1 ? 'un aviso' : `${av} avisos`}` : 'Se puede enviar'}</h3>${puntosHtml(R.puntos)}`;
        if (R.sirve) x += `${datos(R.filas.map(([a, b]) => [a, h(b)]))}${pideCorte(w, hoy)}<h3>Qué pasa al enviarlo</h3>${pasos(F)}<div class="acc cg-a"><button class="btn" data-a="cerrar">Cancelar</button><button class="btn pri" data-a="cg-enviar">${ico('subir')}Enviar</button></div>`;
        else x += '<p class="nota">Corrija el archivo y elíjalo de nuevo.</p>';
      }
    }
    if (w.paso === 'enviando') x += `<div class="cg-s"><p class="cg-n"><b>${h(w.archivo.name)}</b> · ${peso(w.archivo.size)}</p><div class="cg-b2" role="progressbar" aria-label="Avance del envío" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="cg-barra"><i></i></div><p class="nota" id="cg-etapa"></p></div>
      ${w.preg ? `<div class="cg-av" role="alertdialog" aria-labelledby="cg-preg">${ico('alerta')}<p><b id="cg-preg">El envío está en curso. ¿Cerrar y cancelarlo?</b><span>El archivo no quedaría guardado.</span></p><div class="acc cg-a"><button class="btn" data-a="cg-cancelar">Cerrar y cancelar</button><button class="btn pri" data-a="cg-seguir" id="cg-foco">Seguir enviando</button></div></div>` : ''}`;
    if (w.paso === 'fallo') x += `<div class="cg-av mal" role="alert">${ico('alerta')}<p><b id="cg-foco" tabindex="-1">No se envió el archivo</b><span>${h(w.fallo.t)}</span></p></div><p class="nota"><span class="cg-n">${h(w.archivo.name)}</span> sigue elegido.</p><div class="acc cg-a"><button class="btn" data-a="cg-otro">Cambiar el archivo</button>${w.fallo.clave ? '<button class="btn pri" data-a="cg-reingresar">Ingresar de nuevo</button>' : `<button class="btn pri" data-a="cg-enviar">${ico('reinicio')}Reintentar</button>`}</div>`;
    if (w.paso === 'hecho') x += `<div class="cg-av">${ico('visto')}<p><b id="cg-foco" tabindex="-1">Archivo recibido. Todavía no está publicado.</b><span>${F.aMano ? 'Va a llegar a la carpeta de IDA. El tablero se arma a mano.' : `Se publica en la siguiente revisión, ${HORARIO.slice(0, -1)}., si el computador que actualiza los tableros está encendido y el archivo pasa la revisión.`} Aquí abajo se ve en qué va.</span></p></div><div class="acc cg-a"><button class="btn" data-a="cg-otro">Subir otro archivo</button><button class="btn pri" data-a="cerrar">Cerrar</button></div>`;
  }
  el.innerHTML = x;
  if (w.paso === 'enviando') avance(w, w.av || 0, w.etapa);
  const f = $c('cg-foco') || (foco && $c(foco));
  if (f) f.focus({ preventScroll: w.paso === 'elegir' }); else if (w.paso === 'elegir' && $c('cg-archivo')) $c('cg-archivo').focus({ preventScroll: true });
}
function avance(w, p, etapa) {
  if (W !== w) return;
  w.av = p; if (etapa) w.etapa = etapa;
  const b = $c('cg-barra'), n = Math.round(p * 100);
  if (b) { b.setAttribute('aria-valuenow', n); b.firstElementChild.style.width = n + '%'; }
  const t = $c('cg-etapa'); if (t) t.textContent = w.etapa === 'Enviando' ? `Enviando · ${n} %` : w.etapa + '…';
  const hito = `${w.etapa}${w.etapa === 'Enviando' ? ` ${Math.floor(n / 25) * 25} %` : ''}`;   // el lector de pantalla oye cuatro avances, no cien
  if (hito !== w.hito) { w.hito = hito; decir(hito); }
}

// --- Elegir y revisar ------------------------------------------------------------------------------
async function elegir(archivos) {
  const w = W;
  if (!w || !w.suben.length || !['elegir', 'revisando', 'listo'].includes(w.paso)) return;
  w.error = '';
  if (archivos.length !== 1) { w.error = archivos.length ? 'Suba un archivo a la vez.' : ''; pintar('cg-archivo'); if (w.error) decir(w.error); return; }
  const a = archivos[0];
  Object.assign(w, { archivo: a, rev: null, huella: '', paso: 'revisando', mano: '', conf: false });
  if (w.fs.length > 1) {   // Taladros: el nombre dice cuál de las dos fuentes es
    const f = reconocer(w.c.clave, a.name);
    if (f && !w.suben.includes(f)) { Object.assign(w, { archivo: null, paso: 'elegir', error: `«${a.name}» es de ${FUENTES[f].nombre}, que usted no tiene asignada.` }); pintar('cg-archivo'); return; }
    if (f) w.fuente = f;
    else if (!w.fuente) { Object.assign(w, { archivo: null, paso: 'elegir', error: `No se reconoce «${a.name}». Ejemplos de nombre: ${lista(w.suben.map(x => ejemploDe(x, undefined, versionPub(w.c) + 1)))}.` }); pintar('cg-archivo'); return; }
  }
  pintar(); decir('Revisando el archivo');
  const f = w.fuente, pub = await (w.pub || publicado(w.c, f));
  const rev = await revisar(f, a, pub);
  if (W !== w || w.archivo !== a || w.fuente !== f) return;   // mientras tanto cerró o cambió el archivo
  w.rev = rev; w.paso = 'listo'; pintar(); decir('');
}

// --- Enviar ------------------------------------------------------------------------------------------
async function huellaDe(a) {
  if (!(globalThis.crypto && crypto.subtle)) throw new Error('Este navegador no puede calcular la huella del archivo. Abra la página con https.');
  let b; try { b = await a.arrayBuffer(); } catch (e) { throw new Error('No se pudo leer el archivo: cambió, se movió o está abierto. Elíjalo de nuevo.'); }
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
}
// La carga que quedó abierta por un fallo o una cancelación se anula; si tampoco se puede, vence sola a los 30 minutos.
async function soltar(w) { const id = w.id; if (!id) return; w.id = ''; const r = await S.rpc('carga_anular', { p_id: id }); if (r.error) w.id = id; }
async function enviar() {
  const w = W;
  if (!w || !['listo', 'fallo'].includes(w.paso) || !w.rev || !w.rev.sirve) return;   // el paso cambia antes de cualquier espera: un segundo clic no hace nada
  const falta = faltaCorte(w);
  if (falta) { const e = $c('cg-ef'), q = $c('cg-corte') || $c('cg-conf'); if (e) e.textContent = falta; if (q) q.focus(); return; }
  Object.assign(w, { paso: 'enviando', av: 0, etapa: 'Preparando el archivo', hito: '', preg: false, fallo: null, corte: new AbortController() });
  pintar();
  const sigue = () => { if (w.cancelado) throw new Error('cancelado'); };
  try {
    await soltar(w); w.id = '';
    if (!w.huella) w.huella = await huellaDe(w.archivo);
    sigue(); avance(w, 0, 'Abriendo la carga');
    const r = [].concat(await llamar('carga_abrir', { p_fuente: w.fuente, p_nombre: w.archivo.name, p_tamano: w.archivo.size, p_corte: (w.rev.pide === 'fecha' ? w.mano : w.rev.corte) || null, p_huella: w.huella }) || [])[0];
    if (!r || !r.id || !r.ruta) throw new Error('La base no devolvió dónde guardar el archivo.');
    w.id = r.id; sigue(); avance(w, 0, 'Enviando');
    const s = await S.subirObjeto(r.ruta, w.archivo, p => avance(w, p), { signal: w.corte.signal });
    if (s && s.error) throw s.error;
    sigue(); avance(w, 1, 'Comprobando que llegó completo');
    await llamar('carga_cerrar', { p_id: r.id });
    sigue();
    Object.assign(w, { paso: 'hecho', id: '' });
    if (W === w) { pintar(); decir('Archivo recibido'); }
  } catch (e) {
    await soltar(w);
    if (w.cancelado) return;
    Object.assign(w, { paso: 'fallo', fallo: explicar(e) });
    if (W === w) pintar();
  }
  if (W === w) historial(w);
}
async function cancelar() {
  const w = W; if (!w) return;
  w.cancelado = true; W = null; w.corte.abort(); dlg().close();
  w.c.aviso('Envío cancelado');
  await soltar(w);
}

// --- Historial ----------------------------------------------------------------------------------------
const ESTADO = {
  abierta: ['Sin terminar', 'e-DUPLICADA', 'reloj'], recibida: ['Recibida, por recoger', '', 'reloj'], en_buzon: ['Recogida, por publicar', '', 'caja'],
  publicada: ['Publicada', 'e-ELEGIBLE', 'ok'], rechazada: ['No pasó la revisión', 'e-INDETERMINADA', 'alerta'], anulada: ['Anulada', 'e-DUPLICADA', 'x'],
};
async function historial(w) {
  if (!S.puede('historial')) { w.hist = 'no'; if (W === w) pintarHist(); return; }
  const rs = await Promise.all(w.fs.map(f => S.rpc('cargas_ver', { p_fuente: f, p_limite: 20 })));
  if (W !== w) return;
  const e = rs.find(r => r.error);
  w.hist = e ? { error: explicar(e.error) } : rs.flatMap(r => r.data || []).sort((a, b) => String(b.creada).localeCompare(String(a.creada)));
  pintarHist();
}
function pintarHist(foco) {
  const el = $c('cg-h'), w = W;
  if (!el || !w) return;
  if (w.hist === 'no') { el.innerHTML = ''; return; }
  const H = w.hist, adm = (S.usuario() || {}).rol === 'administrador';
  let x;
  if (!H) x = '<p class="nota">Leyendo…</p>';
  else if (H.error) x = `<p class="cg-e">${ico('alerta')}<span>${h(H.error.clave ? 'La sesión ya no es válida. Ingrese de nuevo.' : H.error.t)}</span></p>`;
  else if (!H.length) x = '<p class="nota">Nadie ha subido archivos aquí todavía.</p>';
  else x = `<ul class="cg-l">${(w.verTodo ? H : H.slice(0, 4)).map(r => {
    const [t, clase, i] = r.estado === 'en_buzon' && FUENTES[r.fuente] && FUENTES[r.fuente].aMano ? ['En su carpeta', '', 'caja'] : ESTADO[r.estado] || [r.estado, '', 'info'];
    const puede = (r.mia || adm) && ['abierta', 'recibida'].includes(r.estado) && String(r.id) !== String(w.id);
    return `<li><p class="cg-n"><b>${h(r.nombre)}</b></p><span class="ins ${clase}">${ico(i)}${h(t)}</span>
      <p class="cg-m">${[r.por, fechaHora(r.creada), r.corte ? `corte ${fechaCorta(String(r.corte).slice(0, 10))}` : 'sin fecha en el nombre', w.fs.length > 1 && FUENTES[r.fuente] ? FUENTES[r.fuente].nombre : '', r.tamano ? peso(+r.tamano) : ''].filter(Boolean).map(h).join(' · ')}</p>
      ${r.detalle ? `<p class="cg-t">${h(r.detalle)}</p>` : ''}
      ${puede ? (w.anular === String(r.id) ? `<div class="acc cg-a"><span>¿Anular esta carga?</span><button class="btn mini" data-a="cg-noanular" data-id="${h(r.id)}">No</button><button class="btn mini pri" data-a="cg-sianular" data-id="${h(r.id)}" id="cg-si">Sí, anular</button></div>` : `<button class="btn mini cg-x" data-a="cg-anular" data-id="${h(r.id)}" id="cg-an-${h(r.id)}" aria-label="Anular ${h(r.nombre)}">Anular</button>`) : ''}</li>`;
  }).join('')}</ul>${H.length > 4 && !w.verTodo ? `<button class="btn mini" data-a="cg-todo">Ver las ${num(H.length)}</button>` : ''}`;
  el.innerHTML = `<h3>Cargas de esta pestaña</h3>${x}`;
  if (foco && $c(foco)) $c(foco).focus({ preventScroll: true });
}
async function anular(id) {
  const w = W, r = await S.rpc('carga_anular', { p_id: (w.hist.find(x => String(x.id) === id) || {}).id });
  if (W !== w) return;
  w.anular = '';
  if (r.error) w.c.aviso(explicar(r.error).t, true); else { w.c.aviso('Carga anulada'); decir('Carga anulada'); }
  await historial(w);
}

// --- De dónde salen los datos de un tablero sin archivo propio -----------------------------------------
function origen(c) {
  const o = SIN_CARGA[c.clave];
  if (!o) return;
  c.dialogo(ficha({ titulo: 'De dónde salen los datos', sub: tableroDe(c.clave).nombre, cuerpo: `<div class="cg"><p>${h(o.de)}</p><h3>Para que cambien</h3><p>${h(o.cambia)}</p>
    ${o.tableros.length ? `<h3>Tableros que lo alimentan</h3><div class="cg-f">${o.tableros.map(t => `<button class="chip" data-a="cg-ir" data-t="${t}">${h(tableroDe(t).nombre)}</button>`).join('')}</div>` : ''}</div>` }), 'cg-d');
}

// --- Acciones --------------------------------------------------------------------------------------------
export const acciones = {
  'cg-abrir': async (d, c) => { if (!S.usuario() && !(await S.ingresar(c))) return; abrir(c); },
  'cg-origen': (d, c) => origen(c),
  'cg-ir': (d, c) => { const t = tableroDe(d.t); c.cerrar(); if (t) c.ir(t.seccion, t.clave); },
  'cg-fuente': d => {
    if (!W || !W.suben.includes(d.f)) return;
    const a = W.archivo; W.fuente = d.f; W.error = ''; W.rev = null; W.paso = 'elegir';
    if (a) { W.archivo = null; if (reconocer(W.c.clave, a.name) === d.f) { elegir([a]); return; } }
    pintar();
    const b = dlg().querySelector(`[data-a="cg-fuente"][data-f="${d.f}"]`); if (b) b.focus();
  },
  'cg-enviar': () => { enviar(); },
  'cg-otro': () => { if (!W || ocupada()) return; soltar(W); Object.assign(W, { archivo: null, rev: null, paso: 'elegir', error: '', fallo: null, huella: '', fuente: W.suben.length === 1 ? W.suben[0] : '' }); pintar(); },
  'cg-seguir': () => { if (W) { W.preg = false; pintar(); } },
  'cg-cancelar': () => cancelar(),
  'cg-reingresar': async (d, c) => { const w = W; W = null; if (S.usuario()) S.salir(); if (await S.ingresar(c)) abrir(c, S.puede('subir', w.fuente) ? Object.assign(w, { paso: 'listo', fallo: null, hist: null }) : undefined); },
  'cg-todo': () => { if (W) { W.verTodo = true; pintarHist(); } },
  'cg-anular': d => { if (W) { W.anular = d.id; pintarHist('cg-si'); } },
  'cg-noanular': d => { if (W) { W.anular = ''; pintarHist('cg-an-' + d.id); } },
  'cg-sianular': (d, c, el) => { if (W && !el.disabled) { el.disabled = true; anular(d.id); } },
};

// --- Eventos propios: elegir, arrastrar y no cerrar a mitad de un envío ------------------------------------
let vigilada = null;
function vigilar() {
  const d = dlg();
  if (vigilada === d) return;
  vigilada = d;
  const mia = () => W && d.open && $c('cg-c');
  const preguntar = () => { if (!W.preg) { W.preg = true; pintar(); } };
  d.addEventListener('change', e => { if (e.target.id === 'cg-archivo') { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) elegir(fs); }
    else if (W && e.target.id === 'cg-corte') { W.mano = e.target.value; $c('cg-ef').textContent = W.mano ? faltaCorte(W) : ''; }
    else if (W && e.target.id === 'cg-conf') { W.conf = e.target.checked; $c('cg-ef').textContent = ''; } });
  const zona = si => { const z = d.querySelector('.cg-z'); if (z) z.classList.toggle('sobre', si); };
  // Mientras la ventana está abierta, un archivo soltado fuera de la zona no debe abrirse en el navegador.
  document.addEventListener('dragover', e => { if (!mia()) return; e.preventDefault(); e.dataTransfer.dropEffect = W.suben.length && !ocupada() ? 'copy' : 'none'; zona(d.contains(e.target)); });
  document.addEventListener('dragleave', e => { if (mia() && !e.relatedTarget) zona(false); });
  document.addEventListener('drop', e => { if (!mia()) return; e.preventDefault(); zona(false); if (d.contains(e.target)) elegir([...e.dataTransfer.files]); });
  // El armazón cierra la ventana con la equis, con un clic fuera o con Escape: durante un envío, primero se pregunta.
  document.addEventListener('click', e => { if (ocupada() && (e.target === d || e.target.closest('[data-a="cerrar"]'))) { e.stopPropagation(); e.preventDefault(); preguntar(); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && ocupada()) { e.preventDefault(); e.stopPropagation(); preguntar(); } }, true);
  d.addEventListener('cancel', e => { if (ocupada()) { e.preventDefault(); preguntar(); } });
  d.addEventListener('close', () => { if (d.open || !W) return; if (ocupada()) { d.showModal(); preguntar(); return; } const w = W; W = null; soltar(w); });
  window.addEventListener('beforeunload', e => { if (ocupada()) { e.preventDefault(); e.returnValue = ''; } });
}

// --- Respuestas simuladas (?sim=1): solo en memoria, con personas ficticias ---------------------------------
if (hay && S.modo === 'sim') {
  const F = {}; let n = 0;
  const hace = (dias, hora) => { const d = new Date(Date.now() - dias * 864e5); d.setHours(hora, 12 + n % 40, 0, 0); return d.toISOString(); };
  const dia = k => hoyLocal(new Date(Date.now() - k * 864e5));
  const de = f => F[f] || (F[f] = [
    [1, 16, 'recibida', 'encargado.prueba', 'Encargado de prueba', ''], [4, 10, 'rechazada', 'encargado.prueba', 'Encargado de prueba', FUENTES[f].aMano ? 'El archivo llegó sin la hoja «IDA».' : 'La hoja principal no trae la columna «FECHA». Agréguela y suba el archivo de nuevo.'],
    [8, 9, 'publicada', 'admin.prueba', 'Administrador de prueba', ''], [15, 11, 'anulada', 'admin.prueba', 'Administrador de prueba', ''], [22, 8, 'publicada', 'encargado.prueba', 'Encargado de prueba', ''],
  ].map(([k, hora, estado, usuario, por, detalle]) => ({ id: `sim-${++n}`, fuente: f, nombre: ejemploDe(f, dia(k), 39 - Math.floor(k / 8)), tamano: 1200000 + n * 137000, corte: f === 'taladro_ruta' ? null : dia(k), usuario, por, creada: hace(k, hora), estado: FUENTES[f].aMano && estado === 'publicada' ? 'en_buzon' : estado, detalle })));
  const busca = (id, u) => { const x = Object.values(F).flat().find(r => r.id === id); if (!x) throw new Error('No existe esa carga.'); if (x.usuario !== u.usuario && u.rol !== 'administrador') throw new Error('Esa carga es de otra persona.'); return x; };
  S.simular('cargas_ver', (a, u) => (a.p_fuente ? [a.p_fuente] : Object.keys(FUENTES)).flatMap(de).sort((x, y) => y.creada.localeCompare(x.creada)).slice(0, a.p_limite || 20).map(({ usuario, huella, ...r }) => ({ ...r, mia: usuario === u.usuario })));
  S.simular('carga_abrir', (a, u) => {
    if (!S.puede('subir', a.p_fuente)) throw new Error('No tiene permiso para subir datos a esta fuente.');
    if (a.p_tamano > TOPE || !/^[0-9a-f]{64}$/.test(a.p_huella)) throw new Error('El archivo no es válido.');
    const todas = Object.values(F).flat();   // los mismos topes y textos de la base
    if (todas.some(r => r.fuente === a.p_fuente && r.huella === a.p_huella && r.estado === 'recibida')) throw new Error('Ese mismo archivo ya se recibió y está en espera');
    if (todas.filter(r => r.usuario === u.usuario && r.estado === 'abierta').length >= 10) throw new Error('Tiene varias cargas sin terminar: anúlelas o espere 30 minutos');
    const r = { id: `sim-${++n}`, fuente: a.p_fuente, nombre: a.p_nombre, tamano: a.p_tamano, corte: a.p_corte, huella: a.p_huella, usuario: u.usuario, por: u.nombre, creada: new Date().toISOString(), estado: 'abierta', detalle: '' };
    de(a.p_fuente).unshift(r); return { id: r.id, ruta: `${a.p_fuente}/${r.id}` };
  });
  S.simular('carga_cerrar', (a, u) => { const x = busca(a.p_id, u); if (x.estado !== 'abierta') throw new Error('Esa carga ya no está abierta.'); x.estado = 'recibida'; return { ok: true }; });
  S.simular('carga_anular', (a, u) => { const x = busca(a.p_id, u); if (!['abierta', 'recibida'].includes(x.estado)) throw new Error('Ya se recogió: no se puede anular.'); x.estado = 'anulada'; return { ok: true }; });
}
