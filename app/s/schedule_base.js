// Schedule · conexión con la base en línea, sesión, preferencias de este navegador y avisos con sonido.
// Portado de Schedule/Avisos/Schedule_ATIP_Publico.html (el número entre paréntesis es la línea del original).
//
// SEGURIDAD
//  · La dirección y la clave publicable de la base NO están en este archivo: `cargar` las lee de la página publicada
//    y viven solo en memoria (R.base).
//  · La sesión es la de toda la app (../sesion.js): quien ya ingresó arriba no vuelve a escribir la clave, y al salir en
//    cualquiera de los dos lados se cierra la edición y se borran de la memoria las cédulas y los correos.
//  · Solo hay dos funciones que hablan con la base: `leer` (GET, solo lectura) y `rpc` (funciones del servidor).
//    Ninguna hace nada con `?sinbase=1` o `?sim=1` en la dirección.
//  · La ÚNICA escritura de datos es `enviar` → registrar_movimiento. `borrarMovimientos` → borrar_movimientos (solo administrador).
//    `cargarCC` → ver_directorio / ver_cedulas solo lee.
//  · Encargado y consulta no editan ni ven cédulas o correos: ni siquiera se le pregunta a la base.
//  · Con `?sim=1` ninguna de esas tres llama al servidor: el cambio se aplica en memoria con el mismo `datos`.
//  · El almacenamiento del navegador usa solo claves con prefijo `cse-sch.` (nunca las `schedATIP.*` de la página anterior).
//  · Cédulas y correos quedan en memoria; en el navegador solo se guardan los correos escritos a mano o leídos de una solicitud anterior.
import { usuario, puede, claveActual, ingresar, salir, revalidar, alCambiar, cabeceras as cabecerasBase, rolTexto } from '../sesion.js';
import { norm, vFind, hoyIso, addDays, pad, iso, VCFG0 } from './schedule_modelo.js';

// --- Preferencias de este navegador -------------------------------------------------
const P = 'cse-sch.';
export const lee = k => { try { return localStorage.getItem(P + k); } catch (e) { return null; } };
export const pone = (k, v) => { try { localStorage.setItem(P + k, v); } catch (e) { /* sin almacenamiento */ } };
export const quita = k => { try { localStorage.removeItem(P + k); } catch (e) { /* sin almacenamiento */ } };
export const leeJ = (k, def) => { try { const v = JSON.parse(localStorage.getItem(P + k) || 'null'); return v == null ? def : v; } catch (e) { return def; } };

const param = k => { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } };
const SIM = param('sim') === '1', SINBASE = SIM || param('sinbase') === '1';   // la simulación nunca toca la base

// Estado de la sesión de trabajo (solo en memoria).
export const R = {
  m: null,            // el modelo (schedule_modelo.js)
  base: null,         // { url, key, tbl }, leído de la página publicada
  c: null,            // el último contexto del armazón, para avisar y repintar desde los temporizadores
  sim: SIM, sinbase: SINBASE,
  online: false, estado: SIM ? 'sim' : SINBASE ? 'sinbase' : 'conectando', error: '',
  cid: Math.random().toString(36).slice(2),   // (427) identifica esta pestaña para no avisarse a sí misma
  ccOK: false,        // (463) cédulas y correos ya cargados con la clave
  editando: false,
  docMano: {},        // cédulas escritas a mano: solo mientras la página esté abierta
  VDOC: {},           // cédulas leídas de una solicitud anterior: solo mientras la página esté abierta
  VS: null,           // preferencias de vuelos guardadas en este navegador
  flash: null,        // aviso que espera «Entendido»
  ccPide: null,       // petición de cédulas y correos en curso
  arrastre: false,    // se está arrastrando una selección en el calendario: no se repinta en mitad
  nSim: 0,
};
export const enPantalla = () => !!R.c && !!R.c.S && R.c.S.tab === 'schedule';
export function repintar() { if (!enPantalla()) return; if (R.arrastre) { R.pendiente = true; return; } R.c.pintar(); }

// --- Sesión (724-731) -----------------------------------------------------------------
// En simulación, mientras nadie haya elegido un usuario ficticio, se edita como «Simulación».
const deSim = () => R.sim && !usuario();
export const sesion = () => { const u = usuario(); return u ? { nombre: u.nombre, admin: u.rol === 'administrador' } : deSim() ? { nombre: 'Simulación', admin: true } : { nombre: '', admin: false }; };
export const editor = () => sesion().nombre;
export const esAdmin = () => sesion().admin;
export const puedeEditar = () => deSim() || puede('schedule');
// Alguien ingresó, pero su rol no edita: el motivo, para mostrarlo. '' si no hay nada que explicar.
export const sinPermiso = () => usuario() && !puede('schedule') ? `Su rol (${rolTexto(usuario().rol).toLowerCase()}) no edita el Schedule ni ve cédulas o correos.` : '';
export const logout = salir;
// Entró, salió o cambió de rol alguien, aquí o en la barra de arriba.
alCambiar(u => {
  if (!u || !puedeEditar()) R.editando = false;
  if (!puede('schedule')) {   // las cédulas y correos cargados, escritos a mano o leídos de un Excel con esa clave salen de la memoria
    R.ccOK = false; R.ccPide = null; R.ccAsk = false; R.docMano = {}; R.VDOC = {};
    if (R.m) R.m.DATA.personas.forEach(p => { p.cc = ''; delete p.mail; });
  } else if (R.c) cargarCC(R.c, false);
});

// --- La base: lectura por REST y funciones del servidor ----------------------------------
const hayBase = () => !!R.base && !R.sim && !R.sinbase;
const cabeceras = extra => cabecerasBase(R.base, extra);
async function mensaje(r) { try { const j = await r.json(); return j.message || j.error || j.msg || `HTTP ${r.status}`; } catch (e) { return `HTTP ${r.status}`; } }
// Lectura de la tabla de movimientos. Solo GET: no escribe nada.
async function leer(consulta) {
  if (!hayBase()) throw new Error('sin base');
  const r = await fetch(`${R.base.url}/rest/v1/${R.base.tbl}?${consulta}`, { headers: cabeceras({ Accept: 'application/json' }), cache: 'no-store' });
  if (!r.ok) throw new Error(await mensaje(r));
  return r.json();
}
// La API entrega como mucho 1.000 filas por petición: se pide por tramos hasta agotar.
async function leerTodo(consulta) { const out = []; for (let n = 0; ; n += 1000) { const t = await leer(`${consulta}&limit=1000&offset=${n}`); out.push(...t); if (t.length < 1000) return out; } }
// Llamada a una función del servidor. Devuelve { data } o { error: { message } }, igual que la biblioteca que usaba el original.
async function rpc(nombre, args) {
  if (!hayBase()) return { error: { message: 'sin base' } };
  try {
    const r = await fetch(`${R.base.url}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: cabeceras({ 'Content-Type': 'application/json', Accept: 'application/json' }), body: JSON.stringify(args) });
    if (!r.ok) return { error: { message: await mensaje(r) } };
    const t = await r.text();
    return { data: t ? JSON.parse(t) : null };
  } catch (e) { return { error: { message: e.message || String(e) } }; }
}

// (450) Recarga todo: la base manda. Se descarta lo que había y se reconstruye con las filas de la tabla.
async function recargarTodo(avisar) {
  const rows = await leerTodo('select=*&order=id'), antes = R.m.ED.log.length;
  R.m.rebuild(rows); R.online = true; R.estado = 'enlinea'; R.error = '';
  if (avisar && rows.length < antes) flash('Movimientos borrados', `Se borraron ${antes - rows.length} movimiento(s); el schedule volvió a como estaba.`, false);
  else repintar();
}
// (446) Relectura: sin tiempo real, se comparan los id vigentes con los ya leídos y se traen los nuevos (id mayor que el último visto).
// Si falta alguno de los ya leídos (alguien borró) o llegan menos filas de las esperadas, se recarga todo.
async function releer(propia) {
  const m = R.m, ids = (await leerTodo('select=id&order=id')).map(r => r.id), vivos = new Set(ids);
  if (m.ED.log.some(l => l.id > 0 && !vivos.has(l.id))) return recargarTodo(true);
  const nuevas = ids.filter(id => id > m.lastId).length;
  if (!nuevas) { if (propia) return recargarTodo(false); return; }
  const filas = await leerTodo(`select=*&id=gt.${+m.lastId}&order=id`);
  if (filas.length < nuevas) return recargarTodo(false);
  const ajenos = [];
  filas.forEach(r => { if (m.onRow(r) && (!r.datos || r.datos.cid !== R.cid)) ajenos.push(`${r.por}: ${r.txt}`); });   // (445) los propios no avisan
  m.applyNP(); m.applyRM();
  if (ajenos.length) flash('Nuevo movimiento en el schedule', ajenos.join('\n'), true); else repintar();
}
// Cada 60 s y después de cada escritura propia. Si falla, intenta recargar todo; si tampoco, queda sin conexión (y sin edición).
export async function sincronizar(propia) {
  if (!hayBase()) return;
  try { if (R.online) await releer(propia); else await recargarTodo(false); }
  catch (e) {
    try { await recargarTodo(false); }
    catch (e2) { R.online = false; R.estado = 'sin'; R.error = e2.message || String(e2); R.editando = false; repintar(); }
  }
}
// (474) Primera lectura en línea. Solo en el navegador (la llama `despues`), una vez.
async function iniciarBase() {
  if (!hayBase()) { if (!R.sim && !R.sinbase) { R.estado = 'sin'; R.error = 'La página publicada no trae los datos de conexión'; repintar(); } return; }
  R.estado = 'conectando';
  try { await recargarTodo(false); cargarCC(R.c, false); }
  catch (e) { R.online = false; R.estado = 'sin'; R.error = e.message || String(e); repintar(); }
}

// (726) Comprueba que hay alguien con permiso de editar; si nadie ha ingresado, abre la ventana de ingreso de la app.
export async function login(c) {
  if (deSim()) return true;   // simulación: usuario ficticio, sin servidor
  if (!R.sim && !R.online) { c.aviso('Para editar se necesita conexión con la base en línea.', true); return false; }
  if (!usuario()) { if (!(await ingresar(c))) return false; }
  else if ((await revalidar()) === 'cerrada') { c.aviso('Su clave ya no sirve: ingrese otra vez.', true); return false; }
  if (!puede('schedule')) { c.aviso(sinPermiso() || 'Ingrese para editar.', true); return false; }
  return true;
}

// ============================================================================================
// (485, commit) ÚNICO PUNTO DE ESCRITURA COMPARTIDA. Todo cambio pasa por aquí y es la única función
// que llama a registrar_movimiento. `datos` es el objeto del cambio; se le añade `cid`.
// ============================================================================================
export async function enviar(c, tipo, txt, datos) {
  if (sinPermiso()) { c.aviso(sinPermiso(), true); return false; }
  datos.cid = R.cid;
  if (R.sim) {   // simulación: mismo `datos`, aplicado solo en memoria y marcado en el registro
    R.m.onRow({ id: -(++R.nSim), ts: new Date().toISOString(), por: editor(), tipo, txt, datos: JSON.parse(JSON.stringify(datos)), sim: true });
    R.m.applyNP(); R.m.applyRM();
    c.aviso(`Simulado · ${tipo}: ${String(txt).slice(0, 110)}`);
    return true;
  }
  if (!R.online) { c.aviso('Para editar se necesita conexión con la base en línea.', true); return false; }   // sin conexión no se edita
  if (!claveActual() && !(await login(c))) return false;
  const k = claveActual();
  const { error } = await rpc('registrar_movimiento', { p_clave: k, p_por: editor() || 'sin nombre', p_tipo: tipo, p_txt: txt, p_datos: datos });
  if (error) { if (/clave/i.test(error.message)) { logout(); R.editando = false; } c.aviso('No se guardó el cambio: ' + error.message, true); repintar(); return false; }
  await sincronizar(true); cargarCC(c, false); return true;
}

// (452) Borrado de movimientos: solo el administrador. Es la única función que llama a borrar_movimientos.
// Quien la llama ya pidió la confirmación.
export async function borrarMovimientos(c, ids) {
  if (R.sim && !esAdmin()) { c.aviso('Solo el administrador puede borrar movimientos.', true); return; }
  if (R.sim) {   // simulación: se quitan del registro en memoria y se reconstruye con los que quedan
    const quedan = R.m.ED.log.filter(l => l.sim && !ids.includes(l.id)).sort((a, b) => a.ts.localeCompare(b.ts));
    R.m.rebuild(quedan.map(l => ({ ...l })));
    c.aviso(`Simulado · ${ids.length} movimiento(s) borrados`); repintar(); return;
  }
  if (!R.online) { c.aviso('Para borrar movimientos se necesita conexión con la base en línea.', true); return; }
  if (!claveActual() && !(await login(c))) return;
  if (!esAdmin()) { c.aviso('Solo el administrador puede borrar movimientos.', true); return; }
  const k = claveActual();
  const { data, error } = await rpc('borrar_movimientos', { p_clave: k, p_ids: ids });
  if (error) {
    if (/Clave de edici/i.test(error.message)) logout();
    c.aviso(/function|schema cache|not find/i.test(error.message) ? 'Falta activar el borrado en Supabase (ejecutar el código SQL de borrado).' : 'No se borró: ' + error.message, true); repintar(); return;
  }
  try { await recargarTodo(false); } catch (e) { /* la relectura periódica lo reintenta */ }
  c.aviso(`${data ?? ids.length} movimiento(s) borrados. El schedule volvió a como estaba antes de esos cambios.`);
}

// (464) Cédulas y correos: guardados en la base, solo se leen con la clave y quedan en memoria.
export async function cargarCC(c, ask) {
  if (!hayBase() || !R.online || R.ccOK) return;
  if (!usuario() && (!ask || !(await ingresar(c)))) return;
  if (!puede('schedule')) { if (ask) c.aviso(sinPermiso(), true); return; }
  if (R.ccOK) return;
  if (!R.ccPide) { const p = R.ccPide = pedirCC(c, ask).finally(() => { if (R.ccPide === p) R.ccPide = null; }); }   // una sola petición a la vez
  return R.ccPide;
}
async function pedirCC(c, ask) {
  const m = R.m, k = claveActual();
  // directorio = cédula + correo; si esa función no existe, solo cédulas
  let { data, error } = await rpc('ver_directorio', { p_clave: k });
  if (error && /function|schema cache|not find/i.test(error.message)) ({ data, error } = await rpc('ver_cedulas', { p_clave: k }));
  if (k !== claveActual() || !puede('schedule')) return;   // salió mientras llegaban: no se ponen en memoria
  if (!error) (data || []).forEach(r => { const p = m.PN[norm(r.nombre)] || m.DATA.personas.find(x => vFind({ [norm(r.nombre)]: 1 }, x.nombre)); if (p && r.correo) p.mail = String(r.correo).trim(); });
  if (error) {
    if (/Clave de edici/i.test(error.message)) { logout(); if (ask) c.aviso('Clave incorrecta: no se cargaron las cédulas.', true); }
    else if (ask && /function|schema cache/i.test(error.message)) c.aviso('Las cédulas aún no están activadas en Supabase (falta correr el código SQL de cédulas).', true);
    return;
  }
  const mapa = {}; (data || []).forEach(r => { mapa[norm(r.nombre)] = r.cc; });
  m.DATA.personas.forEach(p => { const v = mapa[norm(p.nombre)]; if (v) p.cc = v; }); R.ccOK = true; repintar();
}

// --- Vuelos: lo que se guarda en este navegador (1043-1053) ----------------------------------
// cfg = datos fijos de la solicitud · off = pasajeros desmarcados · mail = correos escritos a mano o leídos de una solicitud anterior.
export function VS() { if (!R.VS) { const o = leeJ('vuelos', {}); R.VS = { cfg: Object.assign({}, VCFG0, o.cfg || {}), off: o.off || {}, mail: o.mail || {} }; } return R.VS; }
export const vSave = () => pone('vuelos', JSON.stringify(VS()));
const vP = p => (R.m && R.m.PN[norm(p.nombre)]) || p;
export const vDoc = p => vP(p).cc || vFind(R.docMano, p.nombre) || vFind(R.VDOC, p.nombre) || '';
export const vMail = p => vFind(VS().mail, p.nombre) || vP(p).mail || '';

// --- Avisos programados con sonido (816-845) ---------------------------------------------------
export const AV = [{ id: 'am', t: '06:00', n: 'Resumen del día' }, { id: 'rep', t: '16:30', n: 'Recordatorio del reporte diario (5 p. m.)' }, { id: 'pm', t: '18:00', n: 'Ingresos y salidas de mañana' }];
function textoAviso(a) {
  const m = R.m, hoy = hoyIso();
  if (a.id === 'am') return m.resumen(hoy, 'Hoy');
  if (a.id === 'pm') return m.resumen(addDays(hoy, 1), 'Mañana');
  const g = m.byGroup(hoy, m.DATA.personas), n = g.campo.length + g.ingresa.length + g.remoto.length;
  return ['Reporte diario antes de las 5 pm', `${n} personas en turno hoy (campo y remoto) deben enviar el reporte diario.`];
}
export const times = () => { const c = leeJ('cfg', {}); return AV.map(a => ({ ...a, t: (c[a.id] && c[a.id].t) || a.t, on: !(c[a.id] && c[a.id].on === false) })); };
export const soundOn = () => lee('sound') === '1';
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
// (839) Hora del próximo aviso activo de hoy que aún no se ha dado.
export function proximoAviso() {
  if (!soundOn()) return 'apagado';
  const now = new Date(), n = times().filter(a => a.on && a.t > hm(now) && lee('done.' + a.id) !== iso(now)).sort((a, b) => a.t.localeCompare(b.t))[0];
  return n ? n.t : 'mañana';
}
let actx = null;
// (827) Timbre: 6 notas (880, 1175 y 1568 Hz, dos veces).
export function chime() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    const comp = actx.createDynamicsCompressor(); comp.threshold.value = -6; comp.connect(actx.destination);
    [[880, 0], [1175, .22], [1568, .44], [880, .95], [1175, 1.17], [1568, 1.39]].forEach(([fq, t]) => {
      const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = fq;
      g.gain.setValueAtTime(0, actx.currentTime + t); g.gain.linearRampToValueAtTime(1, actx.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + t + .75);
      o.connect(g).connect(comp); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + .8);
    });
  } catch (e) { /* sin audio */ }
}
// (806) Aviso que queda a la vista hasta «Entendido». Con `ring`, suena y sale como notificación si el sonido está activo.
export function flash(t, b, ring) {
  if (ring && soundOn()) chime();
  R.flash = { t, b };
  if (enPantalla()) repintar(); else if (R.c) R.c.aviso(t);   // fuera del tablero solo se da el aviso
  if (ring && soundOn() && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification(t, { body: b }); } catch (e) { /* sin notificaciones */ } }
}
export const avisosHoy = () => leeJ('log.' + hoyIso(), []);
// (831)
export function fire(a, manual) {
  const [t, b] = textoAviso(a), k = 'log.' + hoyIso(), lg = leeJ(k, []);
  lg.unshift({ h: new Date().toTimeString().slice(0, 5), t, b, m: !!manual }); pone(k, JSON.stringify(lg.slice(0, 30)));
  if (!manual) pone('done.' + a.id, hoyIso());
  flash(t, b, true);
}
// (842) Un aviso se da si está activo, ya pasó su hora, no se ha dado hoy y no han pasado más de 90 minutos; si pasaron, se marca como dado sin sonar.
function tick() {
  if (!R.m) return;
  const now = new Date(); let cambio = false;
  times().forEach(a => {
    if (a.on && hm(now) >= a.t && lee('done.' + a.id) !== iso(now)) {
      const [hh, mm] = a.t.split(':').map(Number), diff = (now.getHours() * 60 + now.getMinutes()) - (hh * 60 + mm);
      if (diff <= 90) fire(a); else { pone('done.' + a.id, iso(now)); cambio = true; }
    }
  });
  if (cambio) repintar();
}

// --- Temporizadores: uno de cada, creados una sola vez ------------------------------------------
let tAvisos = null, tBase = null, ultDia = hoyIso();
// La llama `despues` en cada pintado: la primera vez arranca los avisos (cada 20 s), la relectura (cada 60 s) y la primera lectura en línea.
export function arrancar(c) {
  R.c = c;
  if (tAvisos) return;
  try { const hoy = 'log.' + hoyIso(); Object.keys(localStorage).filter(k => k.startsWith(P + 'log.') && k !== P + hoy).forEach(k => localStorage.removeItem(k)); } catch (e) { /* sin almacenamiento */ }   // avisos de días anteriores
  tAvisos = setInterval(() => {
    tick();   // el aviso se da aunque el tablero no esté en pantalla
    const t = hoyIso();
    if (t !== ultDia) { if (R.c && R.c.e.fecha === ultDia) R.c.e.fecha = ''; ultDia = t; repintar(); }   // (1193) pasa la medianoche con «hoy» elegido: avanza al nuevo día
  }, 20000);
  tBase = setInterval(() => { if (enPantalla()) sincronizar(false); }, 60000);
  tick();
  iniciarBase();
}
export const temporizadores = () => [tAvisos, tBase];
