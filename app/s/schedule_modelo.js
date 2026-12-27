// Schedule · modelo. Reglas de cálculo portadas, función por función y con sus mismos nombres, de
// Schedule/Avisos/Schedule_ATIP_Publico.html (el número entre paréntesis es la línea del original).
// Aquí no hay pantalla, ni almacenamiento, ni red: solo el schedule incluido (EMBED) y los cambios que se le aplican.

// (382) Los 16 códigos de turno: etiqueta y grupo. Sus colores solo se usan en el Excel exportado (schedule_excel.js).
export const CODES = {
  T: { l: 'Trabajo campo', g: 'campo' }, E: { l: 'Entrada a turno', g: 'ingresa' },
  RUB: { l: 'Rubiales', g: 'campo' }, D: { l: 'Descanso', g: 'descanso' },
  R: { l: 'Trabajo casa (remoto)', g: 'remoto' }, DS: { l: 'Descanso salida', g: 'sale' },
  RS: { l: 'Remoto salida', g: 'sale' }, S: { l: 'Cambio de turno', g: 'sale' },
  V: { l: 'Vacaciones', g: 'novedad' }, C: { l: 'Compensatorio', g: 'novedad' },
  CD: { l: 'Calamidad doméstica', g: 'novedad' }, L: { l: 'Licencia', g: 'novedad' },
  I: { l: 'Incapacidad / novedad (I)', g: 'novedad' }, M: { l: 'Novedad (M)', g: 'novedad' },
  NR: { l: 'No reporta (NR)', g: 'novedad' }, DF: { l: 'Día de la familia', g: 'novedad' },
};
// (393) Los seis grupos, en el orden de la pestaña Hoy.
export const GROUPS = [['ingresa', 'Ingresan'], ['campo', 'En campo'], ['remoto', 'Trabajo remoto'], ['novedad', 'Novedades'], ['descanso', 'En descanso'], ['sale', 'Salen']];
export const ESTADOS = { ingresa: 'Ingresa', campo: 'En campo', sale: 'Sale', remoto: 'Remoto', descanso: 'Descanso', novedad: 'Novedad', '': 'Sin código' };   // (509)
export const GNAME = { encampo: 'En campo', ingresa: 'Ingresan', sale: 'Salen', remoto: 'Trabajo remoto', descanso: 'En descanso', novedad: 'Novedades', campo: 'En campo' };   // (661)
export const VAC = '(vacío)';
export const CAP = 2, TERNA = 3;   // (588, 618) camas por habitación · personas por terna
// (907) Festivos para la programación remota.
export const FESTCO = new Set(['2026-12-25', '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-10', '2027-05-31', '2027-06-07']);
export const VHOJAS = ['BOG-MOR', 'MOR-BOG', 'MOR-VLL', 'VLL-MOR', 'PG-OAS', 'OAS-PG'];   // (1046)
export const VAREAS = ['ECOPETROL/MANTENIMIENTO', 'ECOPETROL/CAÑO SUR', 'ECOPETROL/CCY', 'ECOPETROL/CLO', 'ECOPETROL/CRU', 'ECOPETROL/CDM', 'ALIADOS/TALENTO HUMANO', 'ECOPETROL/VISITA', 'ECOPETROL/PROYECTOS', 'ECOPETROL/TI', 'ECOPETROL/HSE', 'ECOPETROL-SC', 'ECOPETROL-SF/ENTORNO', 'ECOPETROL/PERFORACION', 'ECOPETROL/GERENCIA', 'ALIADOS/PERFORACION', 'ALIADOS/SF-ENTORNO', 'ALIADOS/PROYECTOS', 'ALIADOS/SC', 'ALIADOS/HSE', 'ALIADOS/PRODUCCION', 'ALIADOS/MANTENIMIENTO', 'ALIADOS/NO EDP'];   // (1047)
export const VCFG0 = { t: 'CON', a: 'ALIADOS/PROYECTOS', e: 'APPLUS', n: 'CW331213', c: 'CS' };   // (1043)

// (395-402) Fechas locales AAAA-MM-DD y texto normalizado.
export const pad = n => String(n).padStart(2, '0');
export const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseIso = s => { const [a, b, c] = String(s).split('-').map(Number); return new Date(a, b - 1, c); };
export const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
// El formato de fecha del original: es el que va dentro del texto de cada movimiento que se guarda en la base.
export const fmt = s => { const d = parseIso(s); return DIA[d.getDay()] + ' ' + d.getDate() + '-' + MES[d.getMonth()]; };
export const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
export function addDays(s, n) { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); }
export const hoyIso = () => iso(new Date());

export const grp = c => c && CODES[c] ? CODES[c].g : (c ? 'novedad' : '');   // (505)
export const enCampo = c => ['campo', 'ingresa'].includes(grp(c));           // (590)
export const rk = o => o.hotel + '|' + o.hab;                                  // (593)
export const kL = k => String(k).replace('|', ' · ');                          // (759)
// (762) Nombre de habitación: «101» o «101A» → «HAB. 101»; «HAB 101» → «HAB. 101».
export const normHab = v => { v = String(v || '').trim().toUpperCase().replace(/\s+/g, ' '); return /^\d+[A-Z]?$/.test(v) ? 'HAB. ' + v : v.replace(/^HAB\.?\s*/, 'HAB. '); };
export const ccMatch = (p, t) => { const d = String(t || '').replace(/[\s.,]/g, ''); return /^\d{3,}$/.test(d) && String(p.cc || '').includes(d); };   // (513)

// --- Vuelos: reglas que no dependen de los datos (1048-1057) ---
export function vHoja(ruta, tipo) {
  const r = String(ruta || '').toUpperCase().split('-').map(s => s.trim()); if (r.length !== 3 || !r[0] || !r[2]) return null;
  return tipo === 'in' ? (r[0] === 'PG' ? 'PG-OAS' : r[0] + '-MOR') : (r[2] === 'PG' ? 'OAS-PG' : 'MOR-' + r[2]);
}
export function vFind(map, nombre) {
  const k = norm(nombre); if (map[k]) return map[k]; const t = k.split(' ');
  for (const kk in map) { const u = kk.split(' '), [a, b] = t.length <= u.length ? [t, u] : [u, t]; if (a.length >= 3 && a.every(w => b.includes(w))) return map[kk]; }
  return '';
}
export const vDir = h => /-(MOR|OAS)$/.test(h) ? 'in' : 'out', vTierra = h => /OAS/.test(h), vId = (n, t, f) => norm(n) + '|' + t + '|' + f;
export const vRt = h => h ? h.replace('-', ' → ') + (vTierra(h) ? ' (por tierra)' : '') : 'sin ruta';

const edVacio = () => ({ ov: Object.create(null), mv: [], log: [], np: [], rm: [], vu: Object.create(null) });   // sin prototipo: un nombre raro no pisa nada

// El schedule incluido en la página más los cambios hechos en la plataforma (ED). Un modelo por carga.
export function crearModelo(DATA) {
  let idx = {}, PN = {}, hIdx = {}, ED = edVacio(), lastId = 0, ver = 0;
  DATA.fechas.forEach((f, i) => { idx[f] = i; });
  DATA.personas.forEach(p => { PN[norm(p.nombre)] = p; });
  if (DATA.hab) DATA.hab.fechas.forEach((f, i) => { hIdx[f] = i; });
  const nf = o => o._n !== undefined ? o._n : (o._n = norm(o.nombre));   // nombre normalizado de una fila de habitaciones, calculado una vez

  // (502-504) Código vigente: el cambio hecho en la plataforma si existe; si no, el del archivo.
  const baseCode = (p, f) => { const i = idx[f]; if (i === undefined) return ''; return (p.c[i] || '').trim().toUpperCase(); };
  const isOv = (nombre, f) => !!(ED.ov[nombre] && ED.ov[nombre][f] !== undefined);
  const code = (p, f) => isOv(p.nombre, f) ? ED.ov[p.nombre][f] : baseCode(p, f);
  // (549)
  function byGroup(f, ps) { const o = {}; GROUPS.forEach(([g]) => { o[g] = []; }); ps.forEach(p => { const g = grp(code(p, f)); if (g) o[g].push(p); }); return o; }
  // (550) «Ya salió»: ningún código desde hoy hasta el final del schedule.
  const retirado = p => { if (p.nueva) return false; const i0 = idx[hoyIso()]; if (i0 === undefined) return false; for (let i = i0; i < DATA.fechas.length; i++) { if (code(p, DATA.fechas[i])) return false; } return true; };
  // (552) Activos primero, luego área y nombre; quien tiene «ubicar después de» va justo debajo de esa persona.
  const sortP = a => {
    const ret = new Map(a.map(p => [p, retirado(p)]));
    const s = a.slice().sort((x, y) => (ret.get(x) - ret.get(y)) || (x.area || '').localeCompare(y.area || '') || x.nombre.localeCompare(y.nombre));
    DATA.personas.filter(p => p.desp && s.includes(p)).forEach(p => { const r = s.find(x => x !== p && norm(x.nombre) === norm(p.desp)); if (!r) return; s.splice(s.indexOf(p), 1); s.splice(s.indexOf(r) + 1, 0, p); });
    return s;
  };

  // --- Cambios (429-449) ---
  function applyEvent(d) {
    if (!d) return;
    if (d.k === 'ov') (d.cambios || []).forEach(c => { if (c.code === null) { if (ED.ov[c.nombre]) delete ED.ov[c.nombre][c.fecha]; } else { ED.ov[c.nombre] = ED.ov[c.nombre] || Object.create(null); ED.ov[c.nombre][c.fecha] = c.code; } });
    else if (d.k === 'mv' && d.mv) ED.mv.push(d.mv);
    else if (d.k === 'vu' && d.id) { ED.vu[d.id] = d.v || null; }
    else if (d.k === 'np' && d.p) { if (!ED.np.some(x => norm(x.nombre) === norm(d.p.nombre))) ED.np.push(d.p); }
    else if (d.k === 'rm' && d.op) { ED.rm.push(d); RMV++; if (d.op === 'asg') applyRM(); }
    ver++;
  }
  // (436) Personas agregadas en la plataforma: se suman a la lista del schedule y, si traen hotel, a habitaciones.
  function applyNP() {
    (ED.np || []).forEach(np => {
      const k = norm(np.nombre);
      if (!PN[k]) {
        const p = { nombre: np.nombre, cc: '', hab: np.hotel ? np.hotel + ' · ' + np.hab : '', ruta: np.ruta || '', esp: np.esp || '', cargo: np.cargo || '', turno: np.turno || '', area: np.area || '', c: [], nueva: true, desp: np.desp || '' };
        const i = np.desp ? DATA.personas.findIndex(x => norm(x.nombre) === norm(np.desp)) : -1;
        if (i >= 0) DATA.personas.splice(i + 1, 0, p); else DATA.personas.push(p);
        PN[k] = p; ver++;
      }
      if (np.hotel && DATA.hab && !DATA.hab.filas.some(o => nf(o) === k)) { DATA.hab.filas.push({ hotel: np.hotel, hab: np.hab, terna: '', nombre: np.nombre, c: [], nueva: true }); ver++; }
    });
  }
  // (439, 443) Una fila de la tabla de movimientos: aplica su cambio y entra al registro.
  // En modo simulación la fila no viene de la base: se marca (`sim`) y conserva sus `datos` para poder revisarlos.
  const rowLog = r => { let ts; try { ts = new Date(r.ts).toISOString(); } catch (e) { ts = String(r.ts || ''); } const l = { id: r.id, ts, por: r.por, tipo: r.tipo, txt: String(r.txt ?? '') }; if (r.sim) { l.sim = true; l.datos = r.datos; } return l; };
  function onRow(r) {
    if (r.id <= lastId && ED.log.some(l => l.id === r.id)) return false;
    lastId = Math.max(lastId, r.id);
    applyEvent(r.datos); ED.log.unshift(rowLog(r)); ED.log.sort((a, b) => b.ts.localeCompare(a.ts));
    return true;
  }
  // (447) Con conexión, la base manda: se descarta lo que había y se reconstruye con las filas de la tabla.
  function rebuild(rows) {
    ED = edVacio(); lastId = 0; RMV++;
    DATA.personas = DATA.personas.filter(p => !p.nueva); if (DATA.hab) DATA.hab.filas = DATA.hab.filas.filter(o => !o.nueva);
    PN = {}; DATA.personas.forEach(p => { PN[norm(p.nombre)] = p; });
    (rows || []).forEach(r => onRow(r)); applyNP(); applyRM(); ver++;
  }

  // --- Habitaciones (588-624) ---
  // Para quien está en el schedule manda el calendario, no la hoja de habitaciones.
  const hcode = (o, f) => { const P = PN[nf(o)]; if (P) return code(P, f); const i = hIdx[f]; if (i === undefined) return null; if (o.c[i] === undefined && P) return code(P, f); return (o.c[i] || '').trim().toUpperCase(); };
  // Ocupa cama esa noche: en campo, salvo quien duerme en Rubiales los días RUB (o.rubFuera).
  const enCama = (o, f) => { const c = hcode(o, f); return enCampo(c) && !(o.rubFuera && c === 'RUB'); };
  let RMV = 0, _rmV = -1, RMS = null;
  function rmState() {
    if (_rmV === RMV && RMS) return RMS; _rmV = RMV; const S = { al: {}, hal: {}, add: [], del: new Set() };
    (ED.rm || []).forEach(d => {
      if (d.op === 'add') { S.add.push(d.key); S.del.delete(d.key); } else if (d.op === 'del') S.del.add(d.key);
      else if (d.op === 'ren') { S.al[d.de] = d.a; delete S.al[d.a]; S.del.delete(d.a); } else if (d.op === 'renh') { S.hal[d.de] = d.a; delete S.hal[d.a]; }
    });
    return RMS = S;
  }
  function canon(k) { if (!k) return k || ''; const S = rmState(); for (let i = 0; i < 8; i++) { let n = S.al[k] || k; const j = n.indexOf('|'), h = n.slice(0, j); if (S.hal[h]) n = S.hal[h] + n.slice(j); if (n === k) break; k = n; } return k; }
  function applyRM() {
    if (!DATA.hab) return;
    (ED.rm || []).forEach(d => {
      if (d.op === 'asg' && !DATA.hab.filas.some(o => nf(o) === norm(d.nombre))) { const j = d.key.indexOf('|'); DATA.hab.filas.push({ hotel: d.key.slice(0, j), hab: d.key.slice(j + 1), terna: d.t || '', nombre: d.nombre, c: [], nueva: true }); ver++; }
    });
  }
  // Dónde duerme una persona en una fecha: su habitación base, cambiada por sus traslados con «desde» ≤ fecha; después, los renombres.
  function keyAt(o, f) {
    let k = rk(o); const n = nf(o), mv = n ? ED.mv.filter(m => m.n === n && m.desde <= f) : [];
    mv.sort((a, b) => a.desde.localeCompare(b.desde) || String(a.ts || '').localeCompare(String(b.ts || ''))).forEach(m => { k = m.a; });
    if (o.alt && !mv.length) return altAt(o, f); return canon(k);
  }
  // Habitación alterna: si la suya ya tiene 2 en cama esa noche y la otra tiene cama, duerme en la otra. Un traslado hecho en la plataforma manda.
  function altAt(o, f) {
    const a = canon(rk(o)), b = canon(o.alt), P = PN[nf(o)]; if (!P || !enCama(o, f)) return a;
    const c = { [a]: 0, [b]: 0 }; DATA.hab.filas.forEach(x => { if (!x.nombre || x.alt || !enCama(x, f)) return; const k = keyAt(x, f); if (k in c) c[k]++; });
    return c[a] >= CAP && c[b] < CAP ? b : a;
  }
  // Lo que cambia con cada movimiento se calcula una vez por versión del modelo.
  const memo = { ver: -1, lista: null, en: new Map() };
  const fresco = () => { if (memo.ver !== ver) { memo.ver = ver; memo.lista = null; memo.en = new Map(); } return memo; };
  function roomList() {
    const mm = fresco(); if (mm.lista) return mm.lista;
    const S = rmState(), del = new Set([...S.del].map(canon)), m = new Map(), ho = [];
    const put = k => { k = canon(k); if (!k || del.has(k) || m.has(k)) return; const j = k.indexOf('|'), hotel = k.slice(0, j); if (!ho.includes(hotel)) ho.push(hotel); m.set(k, { key: k, hotel, hab: k.slice(j + 1) }); };
    (DATA.hab ? DATA.hab.filas : []).forEach(o => put(rk(o))); S.add.forEach(put);
    const num = s => { const x = String(s).match(/\d+/); return x ? +x[0] : 1e9; };
    return mm.lista = [...m.values()].sort((a, b) => ho.indexOf(a.hotel) - ho.indexOf(b.hotel) || num(a.hab) - num(b.hab) || a.hab.localeCompare(b.hab));
  }
  // Terna incompleta (menos de 3 asignados) = cupo disponible; el número de terna se muestra cuando no hay duda de cuál falta.
  function cupos(r) {
    const n = TERNA - r.occ.length - (r.res || 0); if (n <= 0) return; const L = ['1', '2', '3'].filter(x => !r.occ.some(o => String(o.terna) === x));
    for (let i = 0; i < n; i++) r.occ.push({ hotel: r.hotel, hab: r.hab, nombre: '', terna: L.length === n ? L[i] : '', c: [], cupo: i + 1 });
    r.occ.sort((a, b) => (+a.terna || 9) - (+b.terna || 9));
  }
  // Las habitaciones con sus ocupantes en una fecha. El resultado se comparte: quien lo recibe no lo modifica.
  function roomsAt(f) {
    const mm = fresco(); if (mm.en.has(f)) return mm.en.get(f);
    const m = new Map(roomList().map(r => [r.key, { ...r, occ: [] }]));
    if (DATA.hab) DATA.hab.filas.forEach(o => {
      const b = canon(rk(o)), k = o.nombre ? keyAt(o, f) : b; if (!o.nombre) return; if (m.has(k)) m.get(k).occ.push({ ...o, moved: k !== b });
      if (o.alt && k !== b && m.has(b) && k === canon(o.alt)) m.get(b).res = (m.get(b).res || 0) + 1;
    });
    m.forEach(cupos); const out = [...m.values()]; mm.en.set(f, out); return out;
  }
  function roomState(rm, f) { const ins = rm ? rm.occ.filter(o => o.nombre && enCama(o, f)) : []; return { ins, cruce: ins.length > CAP, libre: ins.length === 0 }; }
  function filaDe(nombre) { const H = DATA.hab; if (!H) return null; const n = norm(nombre); return H.filas.find(x => nf(x) === n) || null; }
  function habOf(nombre, f) { const o = filaDe(nombre); if (!o) return ''; const k = keyAt(o, f); return k.replace('|', ' · '); }
  const hotelOf = (p, f) => { const h = habOf(p.nombre, f); return h ? h.split(' · ')[0] : VAC; };   // (508)
  const hotelesAll = () => [...new Set(roomList().map(r => r.hotel))];   // (760)
  const roomExists = k => roomList().some(r => r.key === k);              // (761)
  // (780) Quiénes ocupan una habitación desde una fecha: en esa fecha, en cada fecha de traslado posterior y a 400 días.
  function occupantsFrom(key, f0) { const fs = [f0, ...ED.mv.map(m => m.desde).filter(d => d > f0), addDays(f0, 400)]; return [...new Set(DATA.hab.filas.filter(o => o.nombre && (fs.some(f => keyAt(o, f) === key) || o.alt && canon(o.alt) === key)).map(o => o.nombre))]; }

  // (908) Programación automática de una persona nueva, desde el primer día hasta el final del schedule.
  function progDias(tipo, desde) {
    if (!tipo || !desde) return [];
    return DATA.fechas.filter(f => f >= desde).map((f, i) => { const k = i % 21, w = parseIso(f).getDay(); return { fecha: f, code: tipo === '12x9' ? (k === 0 ? 'E' : k < 12 ? 'T' : k === 12 ? 'DS' : 'D') : (w === 0 || w === 6 || FESTCO.has(f) ? 'D' : 'R') }; });
  }

  // --- Vuelos (1055-1062) ---
  const vTipo = (p, f) => { const c = String(code(p, f) || '').toUpperCase(); return c === 'E' ? 'in' : (c === 'DS' || c === 'RS') ? 'out' : null; };
  function vuMap() { const m = Object.create(null); (DATA.vuelos || []).forEach(o => { m[o.id] = o; }); Object.assign(m, ED.vu || {}); for (const k in m) if (!m[k]) delete m[k]; return m; }
  const vuOK = o => { const p = PN[norm(o.nombre)]; return !!p && (!o.src || vTipo(p, o.src.f) === o.src.t); };
  const vuTxt = o => { const p = PN[norm(o.nombre)], a = o.src ? `${o.src.t === 'in' ? 'Ingreso' : 'Salida'} ${fmt(o.src.f)} · ${vRt(p && vHoja(p.ruta, o.src.t))}` : 'Viaje agregado'; return [a, o.off ? 'No viaja' : `${fmt(o.f)} · ${vRt(o.h)}`]; };

  // (821) Resumen de un día para los avisos: sobre todas las personas, sin filtros.
  function resumen(f, lbl) {
    const g = byGroup(f, DATA.personas); const L = a => a.length ? a.map(p => p.nombre.split(' ').slice(0, 2).join(' ') + (p.esp ? ' (' + p.esp + ')' : '')).join(', ') : 'nadie';
    return [`${lbl} ${fmt(f)}: ingresan ${g.ingresa.length}, salen ${g.sale.length}`, `Ingresan: ${L(g.ingresa)}.\nSalen: ${L(g.sale)}.\nEn campo: ${g.campo.length + g.ingresa.length} · Remoto: ${g.remoto.length}${g.novedad.length ? ' · Novedades: ' + L(g.novedad) : ''}.`];
  }

  return {
    DATA, get ED() { return ED; }, get lastId() { return lastId; }, get ver() { return ver; }, get PN() { return PN; }, idx, hIdx,
    persona: nombre => DATA.personas.find(x => x.nombre === nombre) || PN[norm(nombre)] || null,
    HASCC: () => DATA.personas.some(p => p.cc),
    toca: () => { ver++; },
    baseCode, isOv, code, byGroup, retirado, sortP, applyEvent, applyNP, applyRM, onRow, rebuild,
    hcode, enCama, canon, keyAt, altAt, roomList, roomsAt, roomState, filaDe, habOf, hotelOf, hotelesAll, roomExists, occupantsFrom,
    progDias, vTipo, vuMap, vuOK, vuTxt, resumen,
  };
}
