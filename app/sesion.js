// Sesión única de la app: quién entró, qué puede hacer y las llamadas a la base en línea.
//
// SEGURIDAD
//  · Los permisos los impone la base. Aquí solo se decide qué botones se muestran.
//  · La dirección y la clave pública de la base NO están en este archivo: se leen de la página publicada de Schedule,
//    solo cuando alguien va a ingresar o ya tiene una sesión guardada, y quedan en memoria.
//  · Con `?sim=1` o `?sinbase=1` no sale ninguna petición: `llamar` y `subirObjeto` se detienen antes.
//  · En este navegador se guarda la sesión con el prefijo `cse-sch.` (el mismo que ya usaba Schedule). En `?sim=1`, nada.
import { h, ico } from './util.js';
import { texto } from './datos.js';
import { tableroDe } from './secciones.js';

const param = k => { try { return new URLSearchParams(location.search).get(k); } catch (e) { return null; } };
export const modo = param('sim') === '1' ? 'sim' : param('sinbase') === '1' ? 'sinbase' : 'real';

// --- Roles, fuentes y permisos --------------------------------------------------------
export const ROLES = { administrador: 'Administrador', editor: 'Editor', encargado: 'Encargado', consulta: 'Consulta' };   // los que ingresan por pantalla
export const rolTexto = rol => Object.hasOwn(ROLES, rol) ? ROLES[rol] : rol === 'rutina' ? 'Rutina' : 'Rol no reconocido';
export const conFuentes = rol => rol === 'encargado' || rol === 'editor';   // el administrador sube a todas; consulta, a ninguna
export const FUENTES = [['taladro', 'Taladros · RyC'], ['taladro_ruta', 'Taladros · ruta de construcción'], ['estaciones', 'Estaciones'], ['tracking', 'Tracking'], ['inventarios', 'Inventarios'], ['preservacion', 'Preservación'],
  ['dossieres_ext', 'Dossieres · Exteriores'], ['dossieres_fac', 'Dossieres · Facilidades'], ['consolidado_qa', 'QA'], ['garantias', 'Garantías'], ['ida', 'IDA']];
export const fuenteTexto = f => (FUENTES.find(x => x[0] === f) || [f, f])[1];
// Regla única de permisos. Un rol desconocido (o `rutina`) no puede nada.
export function permite(u, accion, fuente) {
  if (!u || !Object.hasOwn(ROLES, u.rol)) return false;
  const adm = u.rol === 'administrador';
  if (accion === 'subir') return !!fuente && (adm || (conFuentes(u.rol) && u.fuentes.includes(fuente)));
  if (accion === 'historial') return true;
  if (accion === 'schedule') return adm || u.rol === 'editor';
  if (accion === 'usuarios' || accion === 'actividad' || accion === 'borrar') return adm;   // borrar: movimientos del Schedule
  return false;
}
// Los permisos en palabras: [[puede, texto]]
export function permisos(u) {
  const adm = permite(u, 'usuarios'), sch = permite(u, 'schedule'), fs = u && conFuentes(u.rol) ? u.fuentes : [];
  return [
    [adm || !!fs.length, adm ? 'Sube datos a todas las fuentes' : fs.length ? `Sube datos: ${fs.map(fuenteTexto).join(', ')}` : 'No sube datos'],
    [permite(u, 'historial'), permite(u, 'historial') ? 'Ve el historial de cargas' : 'No ve el historial de cargas'],
    [sch, adm ? 'Edita el Schedule y borra movimientos' : sch ? 'Edita el Schedule' : 'No edita el Schedule'],
    [adm, adm ? 'Administra los usuarios' : 'No administra usuarios'],
  ];
}
// Lo que puede cada perfil, para la pestaña «Perfiles». Sale de `permite`: [función, { perfil: true, false o el alcance }].
const segun = fn => Object.fromEntries(Object.keys(ROLES).map(rol => [rol, fn({ rol, fuentes: ['x'] }, rol === 'administrador')]));
export const MATRIZ = [
  ['Consultar los tableros y el asistente', segun(() => true)],
  ['Descargar información', segun(() => true)],
  ['Consultar el historial de cargas', segun(u => permite(u, 'historial'))],
  ['Cargar datos', segun((u, adm) => permite(u, 'subir', 'x') && (adm ? 'Todas las fuentes' : 'Fuentes asignadas'))],
  ['Anular cargas en espera', segun((u, adm) => permite(u, 'subir', 'x') && (adm ? 'Todas' : 'Solo las propias'))],
  ['Modificar el Schedule', segun(u => permite(u, 'schedule'))],
  ['Consultar cédulas y correos', segun(u => permite(u, 'schedule'))],
  ['Eliminar movimientos del Schedule', segun(u => permite(u, 'borrar'))],
  ['Gestionar usuarios, perfiles y claves', segun(u => permite(u, 'usuarios'))],
  ['Consultar el registro de actividad', segun(u => permite(u, 'actividad'))],
];
export const iniciales = nombre => String(nombre || '').split(/\s+/).filter(w => w.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

// --- Lo guardado en este navegador ------------------------------------------------------
const P = 'cse-sch.', CLAVES = ['clave', 'editor', 'admin', 'usuario', 'rol', 'fuentes'];
const lee = k => { try { return localStorage.getItem(P + k); } catch (e) { return null; } };
const pone = (k, v) => { try { localStorage.setItem(P + k, v); } catch (e) { /* sin almacenamiento */ } };
const borra = () => CLAVES.forEach(k => { try { localStorage.removeItem(P + k); } catch (e) { /* sin almacenamiento */ } });

// Lo que llega de la base (o del navegador) se deja siempre con la misma forma.
function limpio(x) {
  if (!x || !(x.nombre || x.usuario)) return null;
  let f = x.fuentes; if (typeof f === 'string') { try { f = JSON.parse(f); } catch (e) { f = []; } }
  return Object.freeze({ usuario: String(x.usuario || x.nombre), nombre: String(x.nombre || x.usuario), rol: String(x.rol || ''), fuentes: Object.freeze(Array.isArray(f) ? f.map(String) : []) });
}
let actual = null, clave = '';
function deGuardado() {
  actual = null; clave = '';
  if (modo !== 'real') return;
  const k = lee('clave'); if (!k) return;
  // Una sesión guardada antes de los roles solo dice si era administrador; sin eso no sirve y se vuelve a pedir la clave.
  const adm = lee('admin'), rol = lee('rol') || (adm === '1' ? 'administrador' : adm === '0' ? 'editor' : '');
  const u = limpio({ usuario: lee('usuario'), nombre: lee('editor'), rol, fuentes: lee('fuentes') || '[]' });
  if (!u || !rol) { borra(); return; }
  actual = u; clave = k;
}
deGuardado();
// Publicada en Cloudflare, cada persona entra con su usuario y su clave en la primera pantalla (functions/_middleware.js).
// `cse-base` dice con qué usuario entró; no da acceso a nada. Vacía si se entró con la cuenta de la página o la página no tiene esa entrada.
export const porEntrada = () => { try { return decodeURIComponent((/(?:^|; )cse-base=([^;]*)/.exec(document.cookie) || [])[1] || ''); } catch (e) { return ''; } };
// La clave escrita en la entrada pasa una sola vez, por la memoria de esta pestaña, para no pedirla dos veces.
let recien = '';
if (modo === 'real' && typeof window !== 'undefined') {
  try { recien = String((JSON.parse(sessionStorage.getItem('cse-entrada')) || {}).c || ''); sessionStorage.removeItem('cse-entrada'); } catch (e) { recien = ''; }
  const quien = porEntrada().toLowerCase();
  if (!quien) recien = '';
  else if (recien || (actual && actual.usuario.toLowerCase() !== quien)) { actual = null; clave = ''; borra(); }   // la sesión guardada era de otra persona o de una clave anterior
}

const oyentes = new Set();
export const alCambiar = fn => { oyentes.add(fn); return () => oyentes.delete(fn); };
const avisar = () => oyentes.forEach(fn => { try { fn(actual); } catch (e) { console.error(e); } });
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function entra(u, k) {
  const cambio = !igual(u, actual);
  actual = u; clave = k;
  if (modo === 'real') { pone('editor', u.nombre); pone('admin', u.rol === 'administrador' ? '1' : '0'); pone('usuario', u.usuario); pone('rol', u.rol); pone('fuentes', JSON.stringify(u.fuentes)); pone('clave', k); }
  if (cambio) avisar();
}
export const usuario = () => actual;
export const puede = (accion, fuente) => permite(actual, accion, fuente);
export const claveActual = () => clave;   // para las funciones del Schedule, que ya la enviaban
export function salir() {
  const habia = !!actual;
  actual = null; clave = '';
  if (modo === 'real') borra();
  if (habia) avisar();
}
// Entrar o salir en otra pestaña vale también en esta.
if (modo === 'real' && typeof window !== 'undefined') {
  let t = 0;
  window.addEventListener('storage', e => { if (e.key !== null && !CLAVES.includes(e.key.slice(P.length))) return; clearTimeout(t); t = setTimeout(() => { const antes = actual; deGuardado(); if (!igual(antes, actual)) avisar(); }, 60); });
}

// --- Conexión ---------------------------------------------------------------------------
let base = null, leyendo = null;
// Dirección, clave pública y tabla, tal como están en la página publicada de Schedule. 127.0.0.1 solo sirve para la prueba con un servidor falso.
export function baseDe(html) {
  const dato = k => (html.match(new RegExp('\\b' + k + '\\s*=\\s*"([^"]+)"')) || [])[1] || '';
  const url = dato('SB_URL'), key = dato('SB_KEY'), tbl = dato('TBL');
  return /^(https:\/\/[\w.-]+|http:\/\/127\.0\.0\.1:\d+)$/.test(url) && key && /^\w+$/.test(tbl) ? { url, key, tbl } : null;
}
export const usarBase = b => { if (b && modo === 'real') base = b; };   // Schedule ya leyó la página: no se pide dos veces
async function conexion() {
  if (base) return base;
  if (!leyendo) leyendo = texto(tableroDe('schedule').href).then(baseDe).finally(() => { leyendo = null; });
  base = await leyendo;
  if (!base) throw new Error('la página de Schedule no trae los datos de conexión');
  return base;
}
// `Authorization` solo si la clave pública es un JWT; las que empiezan por sb_publishable_ van únicamente en `apikey`.
export const cabeceras = (b, extra) => ({ apikey: b.key, ...(b.key.startsWith('eyJ') ? { Authorization: 'Bearer ' + b.key } : {}), ...extra });
const SINBASE = 'Sin conexión con la base: esta página se abrió en modo de prueba (?sinbase=1).';
// Una función del servidor. Devuelve { data } o { error: { message, red } }; `red` = no se llegó a la base o esta no pudo responder.
async function llamar(nombre, args) {
  if (modo !== 'real') return { error: { message: SINBASE, red: true } };
  try {
    const b = await conexion(), corte = new AbortController(), t = setTimeout(() => corte.abort(), 30000);
    try {
      const r = await fetch(`${b.url}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: cabeceras(b, { 'Content-Type': 'application/json', Accept: 'application/json' }), body: JSON.stringify(args), cache: 'no-store', signal: corte.signal });
      const t2 = await r.text(); let j = null;
      try { j = t2 ? JSON.parse(t2) : null; } catch (e) { if (r.ok) throw new Error('la base respondió algo que no se entiende'); }
      if (!r.ok) return { error: { message: (j && (j.message || j.error || j.msg)) || `HTTP ${r.status}`, red: r.status >= 500 || r.status === 429 } };
      return { data: j };
    } finally { clearTimeout(t); }
  } catch (e) { return { error: { message: e.name === 'AbortError' ? 'La base no respondió a tiempo.' : `No hay conexión con la base (${e.message || e}).`, red: true } }; }
}
export const faltaFuncion = error => !!error && !error.red && /function|schema cache|not find/i.test(error.message || '');   // el código SQL aún no se ha corrido
const claveMala = error => !!error && !error.red && /clave/i.test(error.message || '');

// Quién es el dueño de una clave → { u } · { mala: true } · { error: texto }
async function validar(k) {
  let r = await llamar('mi_usuario', { p_clave: k });
  if (faltaFuncion(r.error)) {   // la base aún no tiene roles: solo distingue administrador y editor
    r = await llamar('quien_soy', { p_clave: k });
    if (faltaFuncion(r.error)) return { error: 'Los usuarios aún no están activados en la base: falta correr el código SQL.' };
    if (!r.error) r = { data: [].concat(r.data || []).map(x => ({ usuario: x.usuario, nombre: x.nombre, rol: x.admin ? 'administrador' : 'editor', fuentes: [] })) };
  }
  if (claveMala(r.error)) return { mala: true };
  if (r.error) return { error: r.error.message };
  const u = limpio([].concat(r.data || [])[0]);
  return u ? { u } : { mala: true };
}
// Vuelve a comprobar la sesión guardada. Solo se cierra si la base dice que la clave no sirve; un fallo de red la deja como está.
// Devuelve 'ok', 'cerrada', 'red' o 'sin' (nadie ha ingresado).
export async function revalidar() {
  if (recien) { const k = recien, r = await validar(k); recien = ''; if (r.u && r.u.rol !== 'rutina') { entra(r.u, k); return 'ok'; } }
  if (!actual) return 'sin';
  if (modo === 'sim') {
    const u = SIMU.find(x => x.usuario === actual.usuario);
    if (!u || !u.activo) { salir(); return 'cerrada'; }
    entra(limpio(u), ''); return 'ok';
  }
  const k = clave, r = await validar(k);
  if (k !== clave) return actual ? 'ok' : 'sin';   // mientras tanto alguien salió o entró otro
  if (r.mala || (r.u && r.u.rol === 'rutina')) { salir(); return 'cerrada'; }
  if (!r.u) return 'red';
  entra(r.u, k); return 'ok';
}
// Después de que el administrador cambia su propia ficha: si puso clave nueva, la sesión sigue con ella.
export function refrescar(claveNueva) { if (actual && claveNueva && modo === 'real') { clave = claveNueva; pone('clave', claveNueva); } return revalidar(); }

// Llamada con la clave de quien entró. `args` no lleva p_clave.
export async function rpc(nombre, args = {}) {
  if (modo === 'sim') {
    await new Promise(r => setTimeout(r, 40));
    const f = SIMS.get(nombre);
    if (!f) return { error: { message: `El simulador no tiene respuesta para ${nombre}.` } };
    try { if (!actual) throw new Error('Clave incorrecta'); const d = await f(copia(args), actual); return { data: d === undefined ? null : copia(d) }; } catch (e) { return { error: { message: e.message || String(e) } }; }
  }
  if (modo === 'sinbase') return { error: { message: SINBASE, red: true } };
  if (!clave) return { error: { message: 'Ingrese con su clave para continuar.' } };
  const r = await llamar(nombre, { ...args, p_clave: clave });
  if (r.error && !r.error.red && /clave.*incorrecta/i.test(r.error.message)) revalidar();   // cambió la clave o desactivaron al usuario: si es así, se cierra la sesión
  return r;
}
// Envía el archivo al depósito privado, a la ruta que dio `carga_abrir`. alAvanzar recibe de 0 a 1. `signal` (AbortController) lo cancela.
export async function subirObjeto(ruta, archivo, alAvanzar = () => {}, { signal } = {}) {
  const cancelado = { error: { message: 'Se canceló el envío.' } };
  if (modo === 'sim') { for (let i = 1; i <= 8; i++) { await new Promise(r => setTimeout(r, 70)); if (signal && signal.aborted) return cancelado; alAvanzar(i / 8); } return { ok: true }; }
  if (modo === 'sinbase') return { error: { message: SINBASE } };
  let b; try { b = await conexion(); } catch (e) { return { error: { message: `No hay conexión con la base (${e.message || e}).` } }; }
  if (signal && signal.aborted) return cancelado;
  return new Promise(fin => {
    const x = new XMLHttpRequest(), cab = cabeceras(b, { 'x-upsert': 'false', 'Content-Type': archivo.type || 'application/octet-stream' });
    x.open('POST', `${b.url}/storage/v1/object/cargas/${String(ruta).split('/').map(encodeURIComponent).join('/')}`);
    Object.entries(cab).forEach(([k, v]) => x.setRequestHeader(k, v));
    x.upload.onprogress = e => { if (e.lengthComputable && e.total) alAvanzar(Math.min(1, e.loaded / e.total)); };
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) { alAvanzar(1); fin({ ok: true }); return; }
      let m = ''; try { const j = JSON.parse(x.responseText); m = j.message || j.error || ''; } catch (e) { /* respuesta sin texto útil */ }
      fin({ error: { message: m || `HTTP ${x.status}` } });
    };
    x.onerror = () => fin({ error: { message: 'Se cortó la conexión mientras se enviaba el archivo.' } });
    x.onabort = () => fin(cancelado);
    if (signal) signal.addEventListener('abort', () => x.abort(), { once: true });
    x.send(archivo);
  });
}

// --- Simulador (?sim=1) -------------------------------------------------------------------
const copia = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const SIMS = new Map();
export const simular = (nombre, fn) => { SIMS.set(nombre, fn); };
// Usuarios ficticios. `usuarios.js` los lista y los cambia, solo en memoria.
export const SIMU = modo !== 'sim' ? [] : [
  { usuario: 'admin.prueba', nombre: 'Administrador de prueba', rol: 'administrador', fuentes: [], activo: true },
  { usuario: 'editor.prueba', nombre: 'Editor de prueba', rol: 'editor', fuentes: ['estaciones'], activo: true },
  { usuario: 'encargado.prueba', nombre: 'Encargado de prueba', rol: 'encargado', fuentes: ['inventarios', 'preservacion'], activo: true },
  { usuario: 'consulta.prueba', nombre: 'Consulta de prueba', rol: 'consulta', fuentes: [], activo: true },
  { usuario: 'rutina.prueba', nombre: 'Rutina de prueba', rol: 'rutina', fuentes: [], activo: true },
];
simular('mi_usuario', (a, u) => [u]);
simular('quien_soy', (a, u) => { if (!permite(u, 'schedule')) throw new Error('Clave de edición incorrecta'); return [{ nombre: u.nombre, admin: u.rol === 'administrador' }]; });

// --- Ventana de ingreso ---------------------------------------------------------------------
let espera = null;   // { fin } de la ventana abierta
const cierra = r => { const e = espera; espera = null; if (e) e.fin(r); };
const ventana = (titulo, cuerpo, fija) => fija ? `<h1>${h(titulo)}</h1>${cuerpo}` : `<header class="fd-c"><div><h2>${h(titulo)}</h2></div><button class="icb" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button></header><div class="fd-b">${cuerpo}</div>`;
// Con `c.host` (la pantalla de entrada) el formulario va dentro de ese elemento y no se puede cerrar: hay que entrar.
// Abre la ventana y promete true cuando la persona entra; false si la cierra. Quien ya entró no vuelve a escribir la clave.
export function ingresar(c) {
  if (actual) return Promise.resolve(true);
  cierra(false);
  if (c.e) c.e.dlg = null;   // si Schedule tenía una ventana de consulta abierta, ya no se refresca encima de esta
  if (modo === 'sinbase') {
    c.dialogo(ventana('Sin conexión', `<p>Esta página se abrió sin conexión con la base en línea (<b>?sinbase=1</b>). Los tableros se ven igual, pero no se puede ingresar, subir datos ni editar.</p><div class="acc"><button class="btn pri" data-a="cerrar">Entendido</button></div>`), 'ses-d');
    return Promise.resolve(false);
  }
  return new Promise(fin => {
    const mia = { fin }; espera = mia;
    c.dialogo(modo === 'sim' ? ventana('Ingresar · simulación', `<p>Usuarios ficticios. Nada sale de esta pestaña.</p><ul class="ses-l">${SIMU.filter(u => u.activo && u.rol !== 'rutina').map(u => `<li><button data-u="${h(u.usuario)}"><span class="avatar ses-av">${h(iniciales(u.nombre))}</span><span><b>${h(u.nombre)}</b><small>${h(rolTexto(u.rol))}${conFuentes(u.rol) && u.fuentes.length ? ` · ${h(u.fuentes.map(fuenteTexto).join(', '))}` : ''}</small></span>${ico('flecha')}</button></li>`).join('')}</ul>`, c.host)
      : ventana('Ingresar', `<form id="ses-f"><div class="cam"><label for="ses-clave">Clave personal</label><span class="clave"><input id="ses-clave" type="password" autocomplete="off" maxlength="200" required><button type="button" class="icb mini" id="ses-ver" aria-label="Ver la clave" aria-pressed="false">${ico('ojo')}</button></span></div>
        <p class="err" role="alert"></p><p class="nota">${c.host ? '' : 'Se necesita para subir datos y editar el Schedule. '}La sesión queda abierta en este navegador hasta que pulse «Salir».</p>
        <div class="acc">${c.host ? '' : '<button type="button" class="btn" data-a="cerrar">Cancelar</button>'}<button class="btn pri" id="ses-ok">Ingresar</button></div></form>`, c.host), 'ses-d');
    const d = c.host || document.getElementById('dlg');
    // El aviso de cierre llega tarde: puede ser el de una ventana anterior. Por eso se mira si esta sigue abierta.
    const alCerrar = () => { if (d.open) return; d.removeEventListener('close', alCerrar); if (espera === mia) cierra(false); };
    if (!c.host) d.addEventListener('close', alCerrar);
    const listo = (u, k) => { entra(u, k); espera = null; c.cerrar(); fin(true); };
    d.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => listo(limpio(SIMU.find(u => u.usuario === b.dataset.u)), '')));
    const f = d.querySelector('#ses-f'); if (!f) return;
    const campo = f.querySelector('#ses-clave'), ok = f.querySelector('#ses-ok'), err = f.querySelector('.err'), ver = f.querySelector('#ses-ver');
    ver.addEventListener('click', () => { const v = campo.type === 'password'; campo.type = v ? 'text' : 'password'; ver.setAttribute('aria-pressed', v); ver.setAttribute('aria-label', v ? 'Ocultar la clave' : 'Ver la clave'); campo.focus(); });
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const k = campo.value.trim(); if (!k || ok.disabled) return;
      ok.disabled = true; ok.textContent = 'Revisando…'; err.textContent = '';
      const r = await validar(k);
      if (espera !== mia) return;   // cerró la ventana mientras se revisaba: no entra
      if (r.u && r.u.rol !== 'rutina') { listo(r.u, k); return; }
      ok.disabled = false; ok.textContent = 'Ingresar';
      err.textContent = r.u ? 'Esa clave es del computador que recoge los archivos: no ingresa por pantalla.' : r.mala ? 'Clave incorrecta.' : r.error;
      campo.select();
    });
    campo.focus();
  });
}
