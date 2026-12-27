// Los archivos que alimentan cada tablero: cómo se llaman, qué hojas traen y de dónde sale su fecha de corte.
// Copia fiel de las reglas de la actualización automática (carpetas y patrones de config.json; fechas de `cut_of` en sus módulos).
// Si allá cambia una regla, se cambia aquí. El 27-dic-2026 las dos dieron la misma fecha con todos los nombres del buzón.
// No importa nada ni toca la pantalla: se puede probar solo.

export const TOPE = 50 * 1024 * 1024;   // el del depósito
// Cuándo corre la actualización automática, tal como se dice en pantalla. Solo corre con el computador encendido.
export const HORARIO = 'cada hora entre las 6:00\u00a0a.\u00a0m. y las 8:00\u00a0p.\u00a0m.';

// --- Fechas ------------------------------------------------------------------------------
const MES3 = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const dos = n => String(n).padStart(2, '0');
// AAAA-MM-DD si la fecha existe; null si no (31 de febrero, mes 13).
export function iso(a, m, d) {
  a = +a; m = +m; d = +d;
  if (!(a >= 1 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000, m, 0)).getUTCDate())) return null;
  if (m === 2 && d === 29 && !(a % 4 === 0 && (a % 100 !== 0 || a % 400 === 0))) return null;
  return `${String(a).padStart(4, '0')}-${dos(m)}-${dos(d)}`;
}
export const hoyLocal = (f = new Date()) => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
const manana = f => new Date(Date.parse(f + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
const sinExt = n => n.replace(/(?<=[^.])\.[^.]*$/, '');

// date_from_name: 20-10-2026, 18 -OCTUBRE-2026, 20 oct… El año tiene que ir con cuatro cifras; si falta, es el de `anio`.
export function fechaDeNombre(nombre, anio) {
  const n = sinExt(nombre);
  let m = n.match(/(?<!\d)(\d{1,2})[-_ ./]+(\d{1,2})[-_ ./]+(\d{4})(?!\d)/);
  if (m) { const f = iso(m[3], m[2], m[1]); if (f) return f; }
  m = n.match(/(?<!\d)(\d{1,2})\s*[-_ ]*\s*(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)[a-záéíóú]*\.?(?:\s*[-_ ]*\s*(\d{4}))?/i);
  if (m) { const f = iso(m[3] || anio, MES3[m[2].toLowerCase()], m[1]); if (f) return f; }
  return null;
}
// Los tres tableros que escriben el año primero. Aquí una fecha imposible no se pasa por alto: detiene la actualización de todos.
const AL_REVES = {
  estaciones: /^(\d{4})\.(\d{2})\.(\d{2})/,
  consolidado_qa: /(\d{4})[-_.](\d{2})[-_.](\d{2})/,
  taladro: /_(20\d{2})(\d{2})(\d{2})\.xls/,
};
// `cut_of` de cada módulo. `guardado` (AAAA-MM-DD) es el día en que el archivo quedó en la carpeta.
// → { fecha, via, leida, mala }  mala: el nombre trae DD-MM-AAAA con una fecha que no existe (la actualización la pasa por alto y usa el día).
// via: 'nombre' · 'futura' (la del nombre es posterior y no se usa) · 'sin' (el nombre no la trae) · 'dia' (esa fuente siempre usa el día) · 'imposible'
export function corteDe(fuente, nombre, guardado) {
  if (fuente === 'taladro_ruta') return { fecha: guardado, via: 'dia', leida: null };
  const tope = manana(guardado), re = AL_REVES[fuente], m = re && nombre.match(re);
  let futura = null;
  if (m) {
    const f = iso(m[1], m[2], m[3]);
    if (!f) return { fecha: null, via: 'imposible', leida: `${m[1]}-${m[2]}-${m[3]}` };
    if (f <= tope) return { fecha: f, via: 'nombre', leida: f };
    futura = f;
  }
  const f = fechaDeNombre(nombre, guardado.slice(0, 4));
  if (f && f <= tope) return { fecha: f, via: 'nombre', leida: f };
  const x = f || futura ? null : sinExt(nombre).match(/(?<!\d)\d{1,2}[-_ ./]+\d{1,2}[-_ ./]+\d{4}(?!\d)/);
  return { fecha: guardado, via: f || futura ? 'futura' : 'sin', leida: f || futura, mala: x ? x[0] : '' };
}

// Tracking tiene dos lecturas. La de arriba decide si hay archivo nuevo; esta (`fecha_archivo`) es la que muestra el tablero y
// la que decide qué archivo vale para cada módulo. Lee el año con dos cifras: 23-12-26 o 231226.
export function fechaTracking(nombre) {
  const m = nombre.replaceAll('.xlsx', '').match(/(\d{2})[-_]?(\d{2})[-_]?(\d{2})(?!\d)/);
  return m ? iso(2000 + +m[3], m[2], m[1]) : null;
}
// Una fecha escrita con el año de dos cifras que no existe: 31-02-26.
export const malaTracking = nombre => { const m = nombre.match(/(?<!\d)(\d{2})([-_])(\d{2})\2(\d{2})(?!\d)/) || nombre.match(/(?<!\d)(\d{2})()(\d{2})(\d{2})(?!\d)/); return m && !iso(2000 + +m[4], m[3], m[1]) ? m[0] : ''; };
// Qué parte del tracking trae el archivo, según su nombre. El M4 viene en dos: P (pads y troncales) y E (estaciones).
export function parteTracking(nombre) {
  const m = nombre.match(/ECU(17049|21212|24091)/i);
  if (!m) return null;
  if (m[1] === '17049') return 'M3';
  if (m[1] === '24091') return 'M5';
  const p = nombre.match(/MODULO[ _]*4[ _-]*([PE])(?![A-Z])/i);
  return p ? `M4 ${p[1].toUpperCase()}` : null;
}
export const versionRuta = nombre => { const m = String(nombre).match(/_V(\d+)/i); return m ? +m[1] : 0; };

// --- Fuentes -----------------------------------------------------------------------------
// hojas: [{ n: nombre, exacta (por defecto) | claves: [trozos, sin espacios ni guiones], opcional }]. ajenas: hojas que delatan otro archivo.
const hj = (...n) => n.map(x => typeof x === 'string' ? { n: x } : x);
export const FUENTES = {
  taladro: {
    nombre: 'RyC de Planeación', tablero: 'taladro', carpeta: 'Timeline Taladro', ext: ['xlsm'], patron: /^ryc.*\.xlsm$/i,
    forma: 'RyC_ANDINA y ORIENTE_AAAAMMDD.xlsm', ejemplo: (a, m, d) => `RyC_ANDINA y ORIENTE_${a}${m}${d}.xlsm`,
    empieza: 'debe empezar por «RyC»', hojas: hj('CAÑO SUR'),
  },
  taladro_ruta: {
    nombre: 'Ruta de construcción', tablero: 'taladro', carpeta: 'Timeline Taladro', ext: ['xlsx'], patron: /^ruta\s*perforaci.*\.xlsx$/i,
    forma: 'RUTA PERFORACION- CSE M3-M4-M5_Vnn.xlsx', ejemplo: (a, m, d, v) => `RUTA PERFORACION- CSE M3-M4-M5_V${v || 40}.xlsx`,
    empieza: 'debe empezar por «RUTA PERFORACION» y terminar en la versión', hojas: [], hojasTexto: 'La ruta, en la primera hoja',
  },
  estaciones: {
    nombre: 'Lookahead de estaciones', tablero: 'estaciones', carpeta: 'Timeline Estaciones', ext: ['xlsx'], patron: /lookahead.*\.xlsx$/i,
    forma: 'AAAA.MM.DD Resumen ODSs Proyecto CSE Lookahead y Tendencia.xlsx', ejemplo: (a, m, d) => `${a}.${m}.${d} Resumen ODSs Proyecto CSE Lookahead y Tendencia.xlsx`,
    empieza: 'debe empezar por la fecha y llevar la palabra «Lookahead»', hojas: hj('TECNITANQUES', 'DIATECO', 'PETROLABIN 007', 'BIOCAMPAMENTOS', 'MTZ 08', 'DISCON 17', 'GTC 010', 'PYC ANDINOS 08'),
  },
  tracking: {
    nombre: 'Tracking de materiales y equipos', tablero: 'tracking', carpeta: 'Tracking_Equipos', ext: ['xlsx'], patron: /^ECU.*\.xlsx$/i,
    forma: 'ECU… MODULO 4_P DD-MM-AA.xlsx', ejemplo: (a, m, d) => `ECU21212 CAÑO_ SUR_ ESTE MODULO 4_P ${d}-${m}-${a.slice(2)}.xlsx`,
    empieza: 'debe empezar por el código del proyecto (ECU17049, ECU21212 o ECU24091)', hojas: hj('GENERAL', { n: 'ESTADO ODB', opcional: true }, { n: 'ALERTAS', opcional: true }),
    nota: 'Un archivo por parte: M3, M4 P, M4 E o M5. Solo cambia la parte que suba.',
  },
  inventarios: {
    nombre: 'Informe de inventario', tablero: 'inventarios', carpeta: 'Inventarios', ext: ['xlsx', 'xlsm'], patron: /./,
    forma: 'Informe Inventario DD -MES-AAAA - CONSOLIDADO.xlsx', ejemplo: (a, m, d) => `Informe Inventario ${d} -${MESES[m - 1]}-${a} - CONSOLIDADO.xlsx`,
    hojas: hj('Inventario General'),
  },
  preservacion: {
    nombre: 'Registro de preservación', tablero: 'preservacion', carpeta: 'Preservacion', ext: ['xlsx', 'xlsm'], patron: /./,
    forma: 'Anexo 2 Registro de actividades de preservacion_nQ_CSE DD-MM-AAAA.xlsx', ejemplo: (a, m, d) => `Anexo 2 Registro de actividades de preservacion_${Math.ceil(m / 3)}Q_CSE ${d}-${m}-${a}.xlsx`,
    hojas: hj('Base de datos', 'Actividades'),
  },
  dossieres_ext: {
    nombre: 'BD general de Exteriores', tablero: 'dossieres', carpeta: 'Dossieres_Exteriores', ext: ['xlsb'], patron: /\.xlsb$/i,
    forma: 'BD GENERAL - CSE - PAD2 Y EXTERIORES DD-MM-AAAA.xlsb', ejemplo: (a, m, d) => `BD GENERAL - CSE - PAD2 Y EXTERIORES ${d}-${m}-${a}.xlsb`,
    ajeno: [/facilidades/i, 'Dossieres · Facilidades'], hojas: hj('RSPA-ARRANQUE', 'SUBSISTEMAS'),
  },
  dossieres_fac: {
    nombre: 'BD general de Facilidades', tablero: 'facilidades', carpeta: 'Dossieres_Facilidades', ext: ['xlsb'], patron: /\.xlsb$/i,
    forma: 'BD GENERAL - CSE - PAD2 Y FACILIDADES DD-MM-AAAA.xlsb', ejemplo: (a, m, d) => `BD GENERAL - CSE - PAD2 Y FACILIDADES ${d}-${m}-${a}.xlsb`,
    ajeno: [/exteriores/i, 'Dossieres · Exteriores'], hojas: hj('HOME', 'LISTA SISTEMAS Y SUBSISTEMAS', 'TASK_IMPORT'), ajenas: ['RSPA-ARRANQUE', 'Dossieres · Exteriores'],
  },
  consolidado_qa: {
    nombre: 'Consolidado QA', tablero: 'qa', carpeta: 'Consolidado QA', ext: ['xlsx'], patron: /consolidado qa.*\.xlsx$/i,
    forma: 'Consolidado QA - CSE - DD-MM-AAAA.xlsx', ejemplo: (a, m, d) => `Consolidado QA - CSE - ${d}-${m}-${a}.xlsx`,
    empieza: 'debe llevar «Consolidado QA»',
    hojas: hj({ n: 'ASPEC RELEV', claves: ['ASPECRELEV', 'VARF'] }, { n: 'NCRs-OBS-PNC', claves: ['NCROBSPNC', 'NCRSOBSPNC', 'ESTADONCR'] }, { n: 'DOSSIERES', claves: ['DOSSIER'] }, { n: 'SOL_TEC', claves: ['SOLTEC', 'TQSCRS'] }),
  },
  garantias: {
    nombre: 'Seguimiento de garantías', tablero: 'garantias', carpeta: 'Garantias', ext: ['xlsx', 'xlsm'], patron: /./,
    forma: 'SEGUIMIENTO_GARANTIAS_CANO_SUR_DD-MM-AAAA.xlsx', ejemplo: (a, m, d) => `SEGUIMIENTO_GARANTIAS_CANO_SUR_${d}-${m}-${a}.xlsx`,
    hojas: hj('MATRIZ'),
  },
  ida: {
    nombre: 'Cuadro de control de avances IDA', tablero: 'ida', carpeta: 'Incorporación de Activos (IDA)', ext: ['xlsx', 'xlsm', 'xlsb'], patron: /./,
    forma: 'Cuadro Control Avances IDA Andina Oriente DD-MM-AAAA.xlsb', ejemplo: (a, m, d) => `Cuadro Control Avances IDA Andina Oriente ${d}-${m}-${a}.xlsb`,
    hojas: hj({ n: 'IDA', opcional: true }), aMano: true,
  },
};
export const fuentesDe = tablero => Object.keys(FUENTES).filter(k => FUENTES[k].tablero === tablero);
export const ejemploDe = (fuente, hoy = hoyLocal(), version) => FUENTES[fuente].ejemplo(...hoy.split('-'), version);
// La fuente de un tablero que corresponde a un nombre de archivo, si solo una lo reconoce.
export const reconocer = (tablero, nombre) => { const k = fuentesDe(tablero).filter(f => FUENTES[f].patron.test(nombre)); return k.length === 1 ? k[0] : null; };

// --- Tableros sin archivo propio -----------------------------------------------------------
// de: de dónde salen · cambia: qué hay que hacer para que cambien · tableros: los que lo alimentan
export const SIN_CARGA = {
  ruta: { de: 'Se calcula con lo ya publicado en los otros tableros. No tiene archivo propio.', cambia: 'Suba el archivo del tablero que cambió. La ruta se vuelve a calcular en la misma actualización.', tableros: ['taladro', 'estaciones', 'tracking', 'inventarios', 'preservacion', 'dossieres', 'facilidades', 'qa', 'garantias'] },
  panorama: { de: 'Se calcula con lo ya publicado en los otros tableros. No tiene archivo propio.', cambia: 'Suba el archivo del tablero que cambió. El panorama se vuelve a calcular los lunes a las 6:30 a. m.', tableros: ['taladro', 'tracking', 'inventarios', 'asistencias', 'dossieres', 'facilidades', 'qa', 'garantias'] },
  asistencias: { de: 'Sale del archivo de control de asistencias técnicas, que el equipo comparte en OneDrive.', cambia: 'Edite y guarde ese archivo, y ciérrelo. La actualización automática nota el cambio y lo publica; aquí no se sube nada.', tableros: [] },
  organigrama: { de: 'Se arma a mano.', cambia: 'Pida el cambio a quien administra los tableros: ingreso, retiro, cargo o foto.', tableros: [] },
  schedule: { de: 'Se edita en línea, en esta misma pantalla.', cambia: 'Ingrese con su clave y mueva los turnos. El cambio lo ven todos al momento; no hay archivo que subir.', tableros: [] },
};
