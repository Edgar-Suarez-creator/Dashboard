// Administración (solo administrador): usuarios, claves, perfiles y registro de actividad. También «Cambiar mi clave», que es de todos.
// La base revisa todo otra vez (usuarios_lista, usuario_guardar, actividad_ver, clave_cambiar). La clave escrita aquí no se muestra, no se guarda y no vuelve de la base.
import { h, ico } from './util.js';
import { usuario, puede, rpc, refrescar, simular, permite, faltaFuncion, claveActual, porEntrada, MATRIZ, ROLES, rolTexto, conFuentes, FUENTES, fuenteTexto, iniciales, modo, SIMU } from './sesion.js';

export const MINIMO = 10;   // caracteres de una clave
const DICE = { administrador: 'Acceso total: gestiona usuarios y claves, carga todas las fuentes, modifica el Schedule y elimina movimientos', editor: 'Consulta todo, modifica el Schedule y carga las fuentes asignadas; no elimina', encargado: 'Consulta todo y carga las fuentes asignadas; no modifica el Schedule', consulta: 'Solo consulta y descarga información', rutina: 'Solo para el computador que recoge los archivos' };
const misma = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const nombres = u => u.rol === 'administrador' ? 'Todas' : conFuentes(u.rol) ? u.fuentes.map(fuenteTexto).join(', ') || 'Ninguna' : 'No aplica';
const SQL = '<p>La administración de usuarios todavía no está activada en la base: falta correr una vez el código <b>app/servidor/usuarios_y_cargas.sql</b> en el editor SQL de Supabase.</p><p>Mientras tanto, quienes ya tenían clave siguen entrando como antes.</p>';

// ¿Con este cambio quedaría el sistema sin administrador activo?
export const ultimoAdmin = (lista, u) => !(u.rol === 'administrador' && u.activo) && !lista.some(x => !misma(x.usuario, u.usuario) && x.rol === 'administrador' && x.activo);

let LISTA = [];
const marco = (titulo, sub, extra, cuerpo) => `<header class="fd-c"><div><h2>${h(titulo)}</h2>${sub ? `<p>${h(sub)}</p>` : ''}</div>${extra}<button class="icb" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button></header><div class="fd-b" id="us">${cuerpo}</div>`;
const caja = () => document.getElementById('us');
const hora = x => { const d = new Date(x); return x && !isNaN(d) ? d.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/ de /g, ' ') : ''; };
const PESTANAS = [['usuarios', 'Usuarios'], ['perfiles', 'Perfiles'], ['actividad', 'Actividad']];
// El marco de las tres pestañas y sus clics.
function pagina(c, cual, extra, cuerpo) {
  c.dialogo(marco('Administración', 'Usuarios, claves y perfiles de la plataforma', extra, `<div class="tabs" role="tablist">${PESTANAS.map(([k, t]) => `<button role="tab" data-adm="${k}" aria-selected="${k === cual}">${t}</button>`).join('')}</div>${cuerpo}`), 'us-d');
  document.querySelectorAll('#dlg [data-adm]').forEach(b => b.addEventListener('click', () => ({ usuarios: () => abrirUsuarios(c), perfiles: () => verPerfiles(c), actividad: () => verActividad(c) })[b.dataset.adm]()));
  return caja();
}
function verPerfiles(c) {
  if (!puede('usuarios')) return;
  const n = r => LISTA.filter(u => u.rol === r && u.activo).length;
  pagina(c, 'perfiles', '', `<div class="rollo"><table class="us-m"><thead><tr><th>Función</th>${Object.keys(ROLES).map(r => `<th>${h(ROLES[r])}<small>${n(r)} ${n(r) === 1 ? 'usuario' : 'usuarios'}</small></th>`).join('')}</tr></thead>
    <tbody>${MATRIZ.map(([t, m]) => `<tr><th>${h(t)}</th>${Object.keys(ROLES).map(r => `<td class="${m[r] ? 'si' : 'no'}">${m[r] === true ? `${ico('ok')}<span class="sr">Sí</span>` : m[r] ? h(m[r]) : '<span aria-label="No">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="nota">La base de datos aplica estos permisos en cada operación. El perfil de cada persona se asigna en «Usuarios».</p>`);
}
async function verActividad(c) {
  if (!puede('actividad')) return;
  const mia = pagina(c, 'actividad', '', '<p class="cargando">Cargando…</p>'), { data, error } = await rpc('actividad_ver', { p_limite: 200 });
  if (caja() !== mia || !document.getElementById('dlg').open) return;
  const F = [].concat(data || []);
  mia.querySelector('.cargando').outerHTML = error ? (faltaFuncion(error) ? SQL : `<p>No se pudo leer el registro. ${h(error.message)}</p>`) : !F.length ? '<p>Sin actividad registrada.</p>'
    : `<ul class="us-r">${F.map(x => `<li><time>${h(hora(x.ts))}</time><div><b>${h(x.accion)}</b><small>${h(x.detalle || '')}</small></div><span>${h(x.por)}</span></li>`).join('')}</ul>`;
}
// Clave al azar, sin letras que se confundan (l, 1, o, 0): cuatro grupos de cuatro.
export function claveAzar() {
  const L = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
  while (s.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(24))) if (b < 248 && s.length < 16) s += L[b % L.length];
  return s.match(/.{4}/g).join('-');
}
// Después de cambiar la clave propia, la página de Cloudflare pide entrar otra vez con la nueva.
async function trasClave(c, k, texto) {
  if (!porEntrada()) { await refrescar(k); return false; }
  c.cerrar(); c.aviso(`${texto} Ingrese otra vez con la clave nueva.`); setTimeout(() => location.assign('/salir'), 1800); return true;
}
export function cambiarClave(c) {
  if (!usuario()) return;
  c.dialogo(marco('Cambiar mi clave', '', '', `<form id="mk-f" autocomplete="off">
      <div class="cam"><label for="mk-a">Clave actual</label><input id="mk-a" name="actual" type="password" autocomplete="current-password" maxlength="200" required></div>
      <div class="cam"><label for="mk-k">Clave nueva</label><input id="mk-k" name="clave" type="password" autocomplete="new-password" maxlength="72" required></div>
      <div class="cam"><label for="mk-k2">Repita la clave nueva</label><input id="mk-k2" name="clave2" type="password" autocomplete="new-password" maxlength="72" required></div>
      <p class="nota">Mínimo ${MINIMO} caracteres. Las sesiones abiertas con la clave anterior se cierran.</p><p class="err" role="alert"></p>
      <div class="acc"><button type="button" class="btn" data-a="cerrar">Cancelar</button><button class="btn pri" id="mk-ok">Cambiar clave</button></div></form>`), 'ses-d');
  const f = document.getElementById('mk-f'), E = f.elements, err = f.querySelector('.err'), ok = f.querySelector('#mk-ok');
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); if (ok.disabled) return;
    const k = E.clave.value.trim(), falla = (t, x) => { err.textContent = t; x.focus(); };
    if (modo === 'real' && E.actual.value.trim() !== claveActual()) return falla('La clave actual no es correcta.', E.actual);
    if (k.length < MINIMO) return falla(`La clave debe tener mínimo ${MINIMO} caracteres.`, E.clave);
    if (k !== E.clave2.value.trim()) return falla('Las dos claves no son iguales.', E.clave2);
    if (k === E.actual.value.trim()) return falla('La clave nueva debe ser distinta de la actual.', E.clave);
    ok.disabled = true; ok.textContent = 'Guardando…'; err.textContent = '';
    const { error } = await rpc('clave_cambiar', { p_clave_nueva: k });
    if (error) { ok.disabled = false; ok.textContent = 'Cambiar clave'; return falla(faltaFuncion(error) ? 'El cambio de clave todavía no está activado en la base. Pídalo al administrador.' : `No se cambió. ${error.message}`, E.clave); }
    if (await trasClave(c, k, 'Clave cambiada.')) return;
    if (f.isConnected) c.cerrar(); c.aviso('Clave cambiada.');
  });
  E.actual.focus();
}

export async function abrirUsuarios(c) {
  if (!puede('usuarios')) { c.aviso('Solo el administrador puede ver los usuarios.', true); return; }
  if (c.e) c.e.dlg = null;
  const mia = pagina(c, 'usuarios', '', '<p class="cargando">Cargando…</p>'), { data, error } = await rpc('usuarios_lista', {});
  if (caja() !== mia || !document.getElementById('dlg').open) return;   // cerró la ventana mientras llegaba la lista
  if (error) { mia.querySelector('.cargando').outerHTML = `${faltaFuncion(error) ? SQL : `<p>No se pudo leer la lista de usuarios. ${h(error.message)}</p>`}<div class="acc"><button class="btn" data-a="cerrar">Cerrar</button></div>`; return; }
  LISTA = [].concat(data || []).map(u => ({ usuario: String(u.usuario || ''), nombre: String(u.nombre || ''), rol: String(u.rol || ''), fuentes: Array.isArray(u.fuentes) ? u.fuentes.map(String) : [], activo: u.activo !== false, ultimo: u.ultimo_ingreso }));
  verLista(c);
}

function verLista(c, foco) {
  const n = LISTA.filter(u => u.activo).length, yo = usuario();
  pagina(c, 'usuarios', `<button class="btn pri" id="us-nuevo">${ico('mas')}Nuevo usuario</button>`, `<p class="nota us-n">${n} ${n === 1 ? 'activo' : 'activos'} de ${LISTA.length}</p><ul class="us-l">${[...LISTA].sort((a, b) => b.activo - a.activo || a.nombre.localeCompare(b.nombre, 'es')).map(u => `<li class="${u.activo ? '' : 'off'}">
      <span class="avatar ses-av">${h(iniciales(u.nombre))}</span>
      <div><b>${h(u.nombre)}</b><small>${h(u.usuario)}${yo && misma(yo.usuario, u.usuario) ? ' · usted' : ''}</small>${u.ultimo === undefined || u.rol === 'rutina' ? '' : `<small>${u.ultimo ? `Último ingreso: ${h(hora(u.ultimo))}` : 'Sin ingresos'}</small>`}</div>
      <div><b>${h(rolTexto(u.rol))}</b><small>${u.rol === 'administrador' || conFuentes(u.rol) ? `Fuentes: ${h(nombres(u))}` : h(DICE[u.rol] || 'Sin permisos')}</small></div>
      <span class="ins${u.activo ? '' : ' e-DUPLICADA'}">${u.activo ? `${ico('ok')}Activo` : 'Inactivo'}</span>
      <button class="btn mini" data-us="${h(u.usuario)}" aria-label="Editar a ${h(u.nombre)}">${ico('llave')}Editar</button></li>`).join('')}</ul>`);
  const d = document.getElementById('dlg');
  d.querySelector('#us-nuevo').addEventListener('click', () => verFicha(c, null));
  d.querySelectorAll('[data-us]').forEach(b => b.addEventListener('click', () => verFicha(c, LISTA.find(u => u.usuario === b.dataset.us))));
  const b = foco && [...d.querySelectorAll('[data-us]')].find(x => x.dataset.us === foco); if (b) b.focus();
}

function verFicha(c, u) {
  const nuevo = !u, x = u || { usuario: '', nombre: '', rol: 'encargado', fuentes: [], activo: true }, yo = usuario();
  // «Rutina» y un rol que la app no conozca solo se ofrecen si la persona ya lo tiene: elegir de la lista no lo cambia sin querer.
  const roles = [...Object.keys(ROLES), ...(Object.hasOwn(ROLES, x.rol) ? [] : [x.rol])];
  c.dialogo(marco(nuevo ? 'Nuevo usuario' : x.nombre, nuevo ? '' : `${x.usuario}${yo && misma(yo.usuario, x.usuario) ? ' · usted' : ''}`, '', `<form id="us-f" autocomplete="off"><div class="dos">
      <div class="cam"><label for="us-n">Nombre</label><input id="us-n" name="nombre" value="${h(x.nombre)}" maxlength="80" autocomplete="off" required></div>
      <div class="cam"><label for="us-u">Usuario</label><input id="us-u" name="usuario" value="${h(x.usuario)}" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="nombre.apellido"${nuevo ? ' required' : ' disabled'}></div>
      <div class="cam"><label for="us-r">Perfil</label><select id="us-r" name="rol">${roles.map(r => `<option value="${h(r)}"${r === x.rol ? ' selected' : ''}>${h(rolTexto(r))}</option>`).join('')}</select></div>
      <div class="cam us-act"><label class="check"><input type="checkbox" name="activo"${x.activo ? ' checked' : ''}>Activo: puede ingresar</label></div></div>
      <p class="nota" id="us-dice"></p>
      <fieldset class="us-fs" id="us-fs"><legend>Fuentes a las que sube</legend>${FUENTES.map(([k, t]) => `<label class="check"><input type="checkbox" name="fuente" value="${k}"${x.fuentes.includes(k) ? ' checked' : ''}>${h(t)}</label>`).join('')}</fieldset>
      <div class="dos"><div class="cam"><label for="us-k">${nuevo ? 'Clave' : 'Clave nueva · vacía conserva la actual'}</label><input id="us-k" name="clave" type="password" autocomplete="new-password" maxlength="72"${nuevo ? ' required' : ''}></div>
      <div class="cam"><label for="us-k2">Repita la clave</label><input id="us-k2" name="clave2" type="password" autocomplete="new-password" maxlength="72"${nuevo ? ' required' : ''}></div></div>
      <div class="us-g"><button type="button" class="btn mini" id="us-azar">${ico('llave')}Generar clave</button><span id="us-gk" hidden><code></code><button type="button" class="btn mini" id="us-copia">${ico('copia')}Copiar</button></span></div>
      <p class="nota">Mínimo ${MINIMO} caracteres. Cópiela antes de guardar y entréguela a la persona: después no se puede consultar, solo cambiar.</p>
      <p class="err" role="alert"></p>
      <div class="acc"><button type="button" class="btn" id="us-volver">Volver</button><button class="btn pri" id="us-ok">${nuevo ? 'Crear usuario' : 'Guardar'}</button></div></form>`), 'us-d');
  const f = document.getElementById('us-f'), E = f.elements, err = f.querySelector('.err'), ok = f.querySelector('#us-ok');
  const falla = (t, campo) => { err.textContent = t; if (campo) campo.focus(); err.scrollIntoView({ block: 'nearest' }); };
  const alRol = () => { f.querySelector('#us-fs').hidden = !conFuentes(E.rol.value); f.querySelector('#us-dice').textContent = DICE[E.rol.value] || 'La app no reconoce este rol: no tiene permisos.'; };
  E.rol.addEventListener('change', alRol); alRol();
  const gk = f.querySelector('#us-gk');
  f.querySelector('#us-azar').addEventListener('click', () => { const k = claveAzar(); E.clave.value = E.clave2.value = k; gk.hidden = false; gk.querySelector('code').textContent = k; err.textContent = ''; });
  E.clave.addEventListener('input', () => { gk.hidden = true; gk.querySelector('code').textContent = ''; });
  f.querySelector('#us-copia').addEventListener('click', () => navigator.clipboard.writeText(gk.querySelector('code').textContent).then(() => c.aviso('Clave copiada.'), () => c.aviso('No se pudo copiar: selecciónela a mano.', true)));
  f.querySelector('#us-volver').addEventListener('click', () => verLista(c, x.usuario));
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); if (ok.disabled) return;
    const rol = E.rol.value, k = E.clave.value.trim(), fuentes = conFuentes(rol) ? [...f.querySelectorAll('[name=fuente]:checked')].map(i => i.value).concat(x.fuentes.filter(v => !FUENTES.some(y => y[0] === v))) : [];
    const v = { usuario: nuevo ? E.usuario.value.trim().toLowerCase() : x.usuario, nombre: E.nombre.value.trim().replace(/\s+/g, ' '), rol, fuentes, activo: E.activo.checked }, propio = !!yo && misma(yo.usuario, v.usuario);
    if (!v.nombre) return falla('Escriba el nombre.', E.nombre);
    if (nuevo && !/^[a-z0-9][a-z0-9._-]{1,39}$/.test(v.usuario)) return falla('El usuario va sin espacios ni tildes: letras, números, punto o guion (mínimo 2).', E.usuario);
    if (nuevo && LISTA.some(y => misma(y.usuario, v.usuario))) return falla('Ya hay un usuario con ese nombre de usuario.', E.usuario);
    if (rol === 'encargado' && !fuentes.length) return falla('Elija al menos una fuente para el encargado.', f.querySelector('[name=fuente]'));
    if (nuevo && !k) return falla('Escriba la clave.', E.clave);
    if (k && k.length < MINIMO) return falla(`La clave debe tener mínimo ${MINIMO} caracteres.`, E.clave);
    if (k !== E.clave2.value.trim()) return falla('Las dos claves no son iguales.', E.clave2);
    if (ultimoAdmin(LISTA, v)) return falla(propio ? 'Usted es el único administrador activo: no puede quitarse ese acceso. Nombre antes a otro administrador.' : 'Debe quedar al menos un administrador activo.', E.rol);
    ok.disabled = true; ok.textContent = 'Guardando…'; err.textContent = '';
    const { error } = await rpc('usuario_guardar', { p_usuario: v.usuario, p_nombre: v.nombre, p_rol: v.rol, p_fuentes: v.fuentes, p_activo: v.activo, p_clave_nueva: k || null });
    E.clave.value = E.clave2.value = '';
    if (error) {
      if (!f.isConnected) { c.aviso(`No se guardó el usuario: ${error.message}`, true); return; }
      ok.disabled = false; ok.textContent = nuevo ? 'Crear usuario' : 'Guardar';
      if (faltaFuncion(error)) { caja().innerHTML = `${SQL}<div class="acc"><button class="btn" data-a="cerrar">Cerrar</button></div>`; return; }
      return falla(`No se guardó. ${error.message}${k ? ' Escriba la clave otra vez.' : ''}`);
    }
    c.aviso(`${nuevo ? 'Usuario creado' : 'Usuario guardado'} · ${v.nombre}`);
    if (propio && (k || v.rol !== x.rol) && porEntrada()) { await trasClave(c, k, 'Su acceso cambió.'); return; }
    if (propio) await refrescar(k);
    if (!f.isConnected || !document.getElementById('dlg').open) return;
    if (!puede('usuarios')) { c.cerrar(); return; }   // se quitó a sí mismo la administración
    await abrirUsuarios(c);
  });
  f.querySelector(nuevo ? '#us-n' : '#us-r').focus();
}

// --- Simulador (?sim=1): las mismas reglas de la base, solo en memoria. Las claves no se guardan: queda su huella en esta pestaña para probar que no se repitan. ---
if (modo === 'sim') {
  const usadas = new Map(), huella = s => { let n = 5381; for (const ch of s) n = (n * 33 ^ ch.charCodeAt(0)) >>> 0; return n; };
  const soloAdmin = u => { if (!permite(u, 'usuarios')) throw new Error('Solo el administrador puede hacer esto'); };
  const HECHOS = [['2026-12-27T14:10:00Z', 'Administrador de prueba', 'Ingreso', ''], ['2026-12-27T13:42:00Z', 'Encargado de prueba', 'Carga publicada', 'inventarios · Inventario de prueba.xlsx'], ['2026-12-26T21:05:00Z', 'Editor de prueba', 'Schedule · Turno', 'Cambio de turno de prueba']].map(([ts, por, accion, detalle]) => ({ ts, por, accion, detalle }));
  const anota = (u, accion, detalle = '') => HECHOS.unshift({ ts: new Date().toISOString(), por: u.nombre, accion, detalle });
  simular('actividad_ver', (a, u) => { soloAdmin(u); return HECHOS; });
  simular('clave_cambiar', (a, u) => {
    const k = a.p_clave_nueva; if (!k || k.length < MINIMO) throw new Error(`La clave debe tener mínimo ${MINIMO} caracteres`);
    if ([...usadas].some(([otro, n]) => otro !== u.usuario && n === huella(k))) throw new Error('Esa clave no se puede usar: elija otra');
    usadas.set(u.usuario, huella(k)); anota(u, 'Cambio de clave propia'); return true;
  });
  simular('usuarios_lista', (a, u) => { soloAdmin(u); return SIMU.map(x => ({ ...x, ultimo_ingreso: x.usuario === 'admin.prueba' ? '2026-12-27T14:10:00Z' : null })); });
  simular('usuario_guardar', (a, u) => {
    soloAdmin(u);
    const id = String(a.p_usuario || '').trim().toLowerCase(), ya = SIMU.find(x => misma(x.usuario, id)), k = a.p_clave_nueva, rol = a.p_rol;
    if (!id || !a.p_nombre) throw new Error('Falta el usuario o el nombre');
    if (!Object.hasOwn(ROLES, rol) && rol !== 'rutina') throw new Error('Rol no válido');
    if ((a.p_fuentes || []).some(x => !FUENTES.some(y => y[0] === x))) throw new Error('Fuente no válida');
    if (!ya && !k) throw new Error('Un usuario nuevo necesita clave');
    if (k && k.length < MINIMO) throw new Error(`La clave debe tener mínimo ${MINIMO} caracteres`);
    if (k && [...usadas].some(([otro, n]) => otro !== id && n === huella(k))) throw new Error('Esa clave ya la usa otra persona');
    const v = { usuario: id, nombre: a.p_nombre, rol, fuentes: conFuentes(rol) ? a.p_fuentes || [] : [], activo: a.p_activo !== false };
    if (ultimoAdmin(SIMU, v)) throw new Error('Debe quedar al menos un administrador activo');
    if (k) usadas.set(id, huella(k));
    if (ya) Object.assign(ya, v); else SIMU.push(v);
    anota(u, ya ? 'Usuario modificado' : 'Usuario creado', `${id} · ${rol}${ya && k ? ' · clave nueva' : ''}`);
    return null;
  });
}
