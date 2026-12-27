// Schedule · archivos Excel. Portado de Schedule/Avisos/Schedule_ATIP_Publico.html (líneas 996-1037, 1107-1132 y 1178-1183).
// Son archivos de trabajo cuyo formato importa, así que usan la misma biblioteca que la página anterior
// (xlsx-js-style 1.2.0, desde jsDelivr), cargada solo al pulsar el botón. Es la única biblioteca externa del tablero.
// Los colores de los 16 códigos solo existen aquí: en pantalla el código se distingue por su grupo.
import { CODES, VHOJAS, VAREAS, parseIso, fmt, norm, rk, hoyIso } from './schedule_modelo.js';
import { VS, vDoc, vMail, R, vSave } from './schedule_base.js';

const HEX = { T: 'F4B083', E: 'FFC000', RUB: 'A5A5A5', D: '49F42C', R: '00B0F0', DS: 'FF0000', RS: 'FF0000', S: '3333CC', V: 'FFFF00', C: '548235', CD: '7030A0', L: 'C00000', I: 'C00000', M: 'C00000', NR: 'C00000', DF: 'DC18F2' };
const DARK = ['3333CC', 'C00000', '548235', '7030A0'];   // fondos que llevan texto blanco
const hexOf = k => (CODES[k] && HEX[k]) || null;

// (996) Carga la biblioteca una vez. Si la red bloquea el CDN, falla con un mensaje claro.
export function loadXS() {
  return new Promise((ok, ko) => {
    if (window.XLSX && window.XLSX.__xs) return ok();
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
    s.onload = () => { if (!window.XLSX) return ko(new Error('No se pudo cargar el generador de Excel.')); window.XLSX.__xs = 1; ok(); };
    s.onerror = () => { s.remove(); ko(new Error('No se pudo cargar el generador de Excel (requiere internet).')); };
    document.head.appendChild(s);
  });
}
const serial = f => { const [a, b, c] = f.split('-').map(Number); return (Date.UTC(a, b - 1, c) - Date.UTC(1899, 11, 30)) / 864e5; };
export const habActual = (m, p) => { const hb = m.habOf(p.nombre, hoyIso()); return hb || p.hab || ''; };   // (1000)

// (1001) «SCHEDULE ATIP 12x9 (con cambios) ‹fecha›.xlsx»: calendario con colores y hoteles, con todos los cambios y todas las personas.
export async function exportXlsx(m) {
  await loadXS();
  const DATA = m.DATA, X = window.XLSX, wb = X.utils.book_new(), hoy = hoyIso(), stamp = new Date().toLocaleString('es-CO');
  const lin = { style: 'thin', color: { rgb: 'BFBFBF' } }, B = { top: lin, bottom: lin, left: lin, right: lin };
  const red = { fill: { fgColor: { rgb: 'C00000' } }, font: { bold: true, color: { rgb: 'FFFFFF' }, name: 'Calibri', sz: 10 }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: B };
  const codeS = k => { const hx = hexOf(k); return { fill: hx ? { fgColor: { rgb: hx } } : undefined, font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: DARK.includes(hx) ? 'FFFFFF' : '000000' } }, alignment: { horizontal: 'center' }, border: B }; };
  /* hoja 1: schedule */
  m.applyNP();
  const ps = DATA.personas.slice(), F = DATA.fechas, hasCC = m.HASCC(), cols = ['#', 'FUNCIONARIO', 'HABITACION', ...(hasCC ? ['CC'] : []), 'RUTA', 'ESPEC', 'CARGO', 'TURNO', 'AREA'], nc = cols.length;
  const ws = {}, put = (r, c, cell) => { ws[X.utils.encode_cell({ r, c })] = cell; };
  put(0, 0, { v: `SCHEDULE ATIP 12x9 · Caño Sur Este · exportado ${stamp} · incluye los cambios hechos en la plataforma`, t: 's', s: { font: { bold: true, sz: 13, name: 'Calibri' } } });
  put(1, 0, { v: 'DATOS PERSONALES', t: 's', s: red }); for (let c = 1; c < nc; c++) put(1, c, { v: '', t: 's', s: red });
  cols.forEach((t, c) => put(2, c, { v: t, t: 's', s: red }));
  F.forEach((f, i) => {
    const d = parseIso(f), wk = d.getDay() === 0 || d.getDay() === 6;
    put(1, nc + i, { v: serial(f), t: 'n', z: 'd-mmm-yy', s: { font: { name: 'Calibri', sz: 9, bold: true, color: { rgb: wk ? 'FFFFFF' : '000000' } }, fill: { fgColor: { rgb: wk ? 'FF0000' : 'FFF2CC' } }, alignment: { textRotation: 90, horizontal: 'center', vertical: 'center' }, border: B } });
    put(2, nc + i, { v: serial(f), t: 'n', z: 'ddd', s: { font: { name: 'Calibri', sz: 9, color: { rgb: wk ? 'FFFFFF' : '000000' } }, fill: { fgColor: { rgb: wk ? 'FF0000' : 'FFF2CC' } }, alignment: { textRotation: 90, horizontal: 'center', vertical: 'center' }, border: B } });
  });
  ps.forEach((p, j) => {
    const r = 3 + j, base = [j + 1, p.nombre, habActual(m, p), ...(hasCC ? [p.cc ? +p.cc || p.cc : ''] : []), p.ruta, p.esp, p.cargo, p.turno ? +p.turno || p.turno : '', p.area];
    base.forEach((v, c) => put(r, c, { v: v ?? '', t: typeof v === 'number' ? 'n' : 's', s: { font: { name: 'Calibri', sz: 10 }, border: B, alignment: { vertical: 'center' } } }));
    F.forEach((f, i) => { const k = m.code(p, f); put(r, nc + i, { v: k, t: 's', s: codeS(k) }); });
  });
  ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 2 + ps.length, c: nc + F.length - 1 } });
  ws['!merges'] = [{ s: { r: 1, c: 0 }, e: { r: 1, c: nc - 1 } }];
  ws['!cols'] = [{ wch: 4 }, { wch: 36 }, { wch: 18 }, ...(hasCC ? [{ wch: 12 }] : []), { wch: 16 }, { wch: 9 }, { wch: 14 }, { wch: 7 }, { wch: 14 }, ...F.map(() => ({ wch: 3.6 }))];
  ws['!rows'] = [{ hpt: 20 }, { hpt: 62 }, { hpt: 40 }]; ws['!freeze'] = { xSplit: nc, ySplit: 3 }; ws['!views'] = [{ state: 'frozen', xSplit: nc, ySplit: 3 }];
  X.utils.book_append_sheet(wb, ws, 'CAÑO SUR ATIP 12x9 HAB');
  /* hoja 2: habitaciones (ubicación vigente a la fecha de exportación) */
  if (DATA.hab) {
    const H = DATA.hab, HF = H.fechas, wh = {}, ph = (r, c, cell) => { wh[X.utils.encode_cell({ r, c })] = cell; };
    const blue = { fill: { fgColor: { rgb: 'BDD6EE' } }, font: { bold: true, name: 'Calibri', sz: 10 }, alignment: { horizontal: 'center', vertical: 'center' }, border: B };
    const filas = H.filas.filter(o => o.nombre).concat(m.roomsAt(hoy).flatMap(r => r.occ.filter(o => !o.nombre))).map(o => { const k = o.nombre ? m.keyAt(o, hoy) : m.canon(rk(o)); const [hotel, hab] = (k || 'SIN HOTEL|').split('|'); return { o, hotel, hab, mov: k !== m.canon(rk(o)) }; })
      .sort((a, b) => a.hotel.localeCompare(b.hotel) || a.hab.localeCompare(b.hab, 'es', { numeric: true }) || String(a.o.terna).localeCompare(String(b.o.terna)));
    ph(0, 0, { v: `HABITACIONES CSE · ternas consolidadas · exportado ${stamp} · ubicación vigente al ${fmt(hoy)}`, t: 's', s: { font: { bold: true, sz: 13, name: 'Calibri' } } });
    ['HOTEL', 'NOMBRE', 'TURNO', 'HABITACION'].forEach((t, c) => { ph(1, c, { v: t, t: 's', s: blue }); ph(2, c, { v: '', t: 's', s: blue }); });
    HF.forEach((f, i) => { ph(1, 4 + i, { v: serial(f), t: 'n', z: 'dd/mmm', s: { ...blue, alignment: { textRotation: 90, horizontal: 'center' } } }); ph(2, 4 + i, { v: serial(f), t: 'n', z: 'ddd', s: { ...blue, alignment: { textRotation: 90, horizontal: 'center' } } }); });
    filas.forEach((x, j) => {
      const r = 3 + j;
      [x.hotel, x.o.nombre || 'CUPO DISPONIBLE', x.o.terna ? +x.o.terna || x.o.terna : '', x.hab].forEach((v, c) => ph(r, c, { v, t: typeof v === 'number' ? 'n' : 's', s: { font: { name: 'Calibri', sz: 10, bold: c === 3, color: { rgb: c === 3 ? 'FFFFFF' : '000000' } }, fill: c === 3 ? { fgColor: { rgb: '385623' } } : undefined, border: B } }));
      HF.forEach((f, i) => { const k = m.hcode(x.o, f) || ''; ph(r, 4 + i, { v: k, t: 's', s: codeS(k) }); });
    });
    wh['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 2 + filas.length, c: 3 + HF.length } });
    wh['!cols'] = [{ wch: 16 }, { wch: 36 }, { wch: 7 }, { wch: 12 }, ...HF.map(() => ({ wch: 3.6 }))]; wh['!rows'] = [{ hpt: 20 }, { hpt: 44 }, { hpt: 34 }]; wh['!views'] = [{ state: 'frozen', xSplit: 4, ySplit: 3 }];
    X.utils.book_append_sheet(wb, wh, 'HABITACIONES CSE');
  }
  X.writeFile(wb, `SCHEDULE ATIP 12x9 (con cambios) ${hoy}.xlsx`);
  return ps.length;
}

// (1107) «SOLICITUD DE VUELO - CAÑO SUR ‹desde› a ‹hasta›.xlsx»: una hoja por ruta (las 6 fijas siempre) y «Hoja1» con las áreas.
// `on` son los viajes marcados del rango: [{ p, f, t, h }]. Quien la llama ya comprobó los datos obligatorios.
export async function vExport(on, d1, d2) {
  await loadXS();
  /* mismo formato de la solicitud de vuelo de Caño Sur (archivo modelo del 13-dic-2026) */
  const X = window.XLSX, wb = X.utils.book_new(), C = VS().cfg, bd = { style: 'thin', color: { rgb: '000000' } }, B = { top: bd, bottom: bd, left: bd, right: bd };
  const AN = (sz, b) => ({ name: 'Arial Narrow', sz, bold: !!b, color: { rgb: '000000' } });
  const hs = rgb => ({ fill: { patternType: 'solid', fgColor: { rgb } }, font: AN(11, 1), alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: B });
  const FMT = { 'BOG-MOR': { doc: 'Doc Pasajero', w: [15.4, 13.7, 12.3, 20.6, 40.1, 33.7, 13, 13.6, 14.4] }, 'MOR-BOG': { w: [15.1, 14.1, 13.1, 18.6, 38.4, 39.6, 10.9, 14.9, 13.9] },
    'MOR-VLL': { w: [16, 14.1, 15, 19.9, 37.7, 30.6, 16.1, 17.9, 11.4], i: 'RUTA', h: 25.5 }, 'VLL-MOR': { w: [16.6, 14.1, 13.7, 18.6, 34.1, 28.7, 14.3, 17.9, 22.7], i: 'CAMPAMENTO CS/RB' },
    'PG-OAS': { w: [15.1, 14.1, 13.1, 18.6, 38.4, 39.6, 10.9, 14.9, 13.9] }, 'OAS-PG': { w: [15.1, 14.1, 13.1, 18.6, 38.4, 39.6, 10.9, 14.9, 13.9] } };
  const hojas = [...VHOJAS, ...[...new Set(on.map(x => x.h))].filter(hj => !VHOJAS.includes(hj))];
  hojas.forEach(hj => {
    const F = FMT[hj] || FMT['MOR-BOG'], L = on.filter(x => x.h === hj).sort((a, b) => a.f.localeCompare(b.f) || a.p.nombre.localeCompare(b.p.nombre)), ws = {}, put = (r, c, v) => { ws[X.utils.encode_cell({ r, c })] = v; };
    [['FECHA DE VUELO', '92D050'], [F.doc || 'DocPasajero', '92D050'], ['TipoPasajero', '92D050'], ['Area', '92D050'], ['NOMBRES Y APELLIDOS', 'FF0000'], ['CORREO DE NOTIFICACION', 'FF0000'], ['EMPRESA', 'FF0000'], ['N. CONTRATO', 'FF0000'], [F.i || 'CAMPAMENTO \nCS/RB', 'FFC000']]
      .forEach(([t, c], i) => put(0, i, { v: t, t: 's', s: hs(c) }));
    L.forEach((x, j) => {
      const d = String(vDoc(x.p)).replace(/[\s.,]/g, '');
      [{ v: serial(x.f), t: 'n', z: 'mm-dd-yy' }, /^\d+$/.test(d) ? { v: +d, t: 'n' } : { v: d, t: 's' }, { v: C.t, t: 's' }, { v: C.a, t: 's' }, { v: x.p.nombre.toUpperCase(), t: 's' }, { v: vMail(x.p), t: 's' }, { v: C.e, t: 's' }, { v: C.n, t: 's' }, { v: C.c, t: 's' }]
        .forEach((c, i) => put(j + 1, i, { ...c, s: { font: i === 5 ? { name: 'Calibri', sz: 11 } : AN(i < 5 ? 10 : 11), border: B, alignment: { horizontal: 'center', vertical: 'center' } } }));
    });
    const ref = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(1, L.length), c: 8 } }); ws['!ref'] = ref; ws['!autofilter'] = { ref }; ws['!cols'] = F.w.map(w => ({ wch: w })); ws['!rows'] = [{ hpt: F.h || 24.95 }];
    X.utils.book_append_sheet(wb, ws, hj.slice(0, 31));
  });
  const H1 = ['ECOPETROL/MANTENIMIENTO ', ...VAREAS.slice(1)], wa = {}; H1.forEach((a, i) => { wa[X.utils.encode_cell({ r: i, c: 0 })] = { v: a, t: 's' }; }); wa['!ref'] = 'A1:A' + H1.length; wa['!cols'] = [{ wch: 28.4 }]; X.utils.book_append_sheet(wb, wa, 'Hoja1');
  X.writeFile(wb, `SOLICITUD DE VUELO - CAÑO SUR ${d1} a ${d2}.xlsx`);
}

// (1178) Completa cédulas y correos desde una solicitud anterior. El archivo no se sube a ningún lado:
// los correos se guardan en este navegador y las cédulas quedan solo mientras la página esté abierta.
export async function leerSolicitud(file) {
  await loadXS();
  const X = window.XLSX, wb = X.read(await file.arrayBuffer(), { type: 'array' }), Mm = new Set(), Dd = new Set(), vs = VS();
  wb.SheetNames.forEach(sn => {
    const Rr = X.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null }); if (!Rr.length) return;
    const H = Rr[0].map(v => norm(v).replace(/\s/g, '')), iN = H.findIndex(v => v.startsWith('NOMBRESYAPELLIDOS')), iM = H.findIndex(v => v.startsWith('CORREO')), iD = H.findIndex(v => v.startsWith('DOCPASAJERO')); if (iN < 0) return;
    Rr.slice(1).forEach(r => { const n = norm(r[iN]); if (!n) return; if (iM >= 0 && r[iM] && String(r[iM]).includes('@')) { vs.mail[n] = String(r[iM]).trim(); Mm.add(n); } if (iD >= 0 && r[iD]) { R.VDOC[n] = String(r[iD]).trim(); Dd.add(n); } });
  });
  vSave();
  return { correos: Mm.size, cedulas: Dd.size };
}
