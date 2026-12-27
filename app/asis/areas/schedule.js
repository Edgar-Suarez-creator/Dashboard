// Asistente · Schedule: dónde está cada persona, cuándo sube o baja, quién vuela, quién duerme dónde y qué cambió.
// Las cifras salen del MISMO modelo que pinta el tablero (schedule_modelo.js). Inventario: app/inventario/16_schedule.md
// Solo lee: no registra movimientos ni pide la clave. Lo que escribe se hace en el tablero, en modo edición.
// PRIVACIDAD: las cédulas y los correos que el tablero carga con la clave NO se leen aquí ni aparecen en ningún campo.
import { h, num } from '../../util.js';
import { fechaCorta, masDias, diasEntre, plural } from '../../comun.js';
import { CODES, ESTADOS, CAP, TERNA, norm, grp, enCampo, vHoja, vDir, vTierra, vId } from '../../s/schedule_modelo.js';
import { R, VS, times, avisosHoy, proximoAviso, sincronizar, enPantalla } from '../../s/schedule_base.js';
import { VACIAS, llano, propio, frase, lista, tapa, indice, nombra, corrige, distancia, fechasDe, fdia, fdiaL, diaSem, DISC, AREA, GENTE, AJENO, privado, respPrivado, kv, tbl, chip, arma, escoger, conHilo, enlaza, TOPE, MAXF, mas } from './organigrama.js';

// --- Datos derivados, una vez por versión del modelo y por día ---------------------------------------
const M = D => D.m;
let mem = { m: null };
function memoria(m, hoy) {
  if (mem.m !== m || mem.ver !== m.ver || mem.hoy !== hoy || mem.n !== m.DATA.personas.length) mem = { m, ver: m.ver, hoy, n: m.DATA.personas.length, idx: indice(m.DATA.personas, p => p.nombre), inf: new Map(), via: null, tab: {} };
  return mem;
}
const T0 = m => m.DATA.fechas[0], T1 = m => m.DATA.fechas[m.DATA.fechas.length - 1];
const nom = p => propio(p.nombre || p);
const areaT = s => s === 'IDA' ? s : frase(s);
const hotT = s => propio(s), habT = k => k ? propio(String(k).replace('|', ' · ').replace(/HAB\. /, 'Hab. ')) : '';
const etiq = c => c ? (CODES[c] ? CODES[c].l : `código ${c}`) : 'sin código';
const trabaja = c => enCampo(c) || grp(c) === 'remoto';
const generado = m => { const g = String(m.DATA.generado || '').match(/^(\d\d)-(\d\d)-(\d{4})\s*(.*)$/); return g ? { iso: `${g[3]}-${g[2]}-${g[1]}`, txt: `${fechaCorta(`${g[3]}-${g[2]}-${g[1]}`)}${g[4] ? ', ' + g[4] : ''}` } : { iso: '', txt: String(m.DATA.generado || '') }; };
const fuente = m => ({ tablero: 'Schedule', corte: generado(m).iso });
const enLinea = () => R.online && R.estado === 'enlinea';
// Los cambios en línea se leen al abrir el tablero y, mientras esté en pantalla, cada minuto. Si se pregunta desde otro tablero, se leen aquí
// antes de responder, a lo sumo una vez por minuto y sin esperar más de 6 s. Solo lee; con ?sinbase=1 o ?sim=1 no hace ninguna petición.
let leido = 0;
async function alDia() {
  if (R.sim || R.sinbase || !R.m || R.online && enPantalla() || Date.now() - leido < 60000) return; leido = Date.now();
  try { await Promise.race([sincronizar(false), new Promise(si => setTimeout(si, 6000))]); } catch (e) { /* queda la versión publicada, y la respuesta lo dice */ }
}
// De cuándo es lo que se responde. Sin conexión se dice siempre, para que nadie tome por vigente un turno que ya cambiaron.
const nota = m => enLinea() ? '' : `<p class="ask-mut">Sin conexión con la base: es el Schedule generado el <b>${h(generado(m).txt)}</b>. ${!m.ED.log.length ? 'No incluye cambios posteriores hechos en la plataforma.' : R.sim ? `Con ${plural(m.ED.log.length, 'cambio simulado', 'cambios simulados')} en esta pestaña.` : `Con ${plural(m.ED.log.length, 'cambio leído', 'cambios leídos')} antes de perder la conexión.`}</p>`;
const resp = (m, o) => arma({ ...o, cuerpo: (o.cuerpo || '') + nota(m), fuente: fuente(m) });

// Primer día posterior a f que cumple, dentro del schedule.
const busca = (m, p, f, test) => { for (let i = (m.idx[f] ?? -1) + 1; i > 0 && i < m.DATA.fechas.length; i++) { const d = m.DATA.fechas[i]; if (test(m.code(p, d), d)) return d; } return ''; };
// Situación de una persona en una fecha. Próxima salida: el primer día de salida (DS, RS, S) o, si no lo marcan, el primero sin trabajar.
function info(m, p, f) {
  const k = p.nombre + '|' + f, I = mem.inf; if (I.has(k)) return I.get(k);
  const cd = m.code(p, f), g = grp(cd), tr = trabaja(cd), i0 = m.idx[f];
  const s1 = busca(m, p, f, c => grp(c) === 'sale'), s2 = tr ? busca(m, p, f, c => !trabaja(c)) : '', sal = s1 && s2 ? (s1 < s2 ? s1 : s2) : s1 || s2;
  const ing = busca(m, p, f, (c, d) => enCampo(c) && (c === 'E' || !trabaja(m.code(p, masDias(d, -1)))));
  let a = i0, n = 0; const mismo = c => enCampo(cd) ? enCampo(c) : tr ? grp(c) === 'remoto' : !trabaja(c) && !!c === !!cd;
  if (i0 !== undefined) while (a >= 0 && mismo(m.code(p, m.DATA.fechas[a]))) { a--; n++; }
  const r = { cd, g, tr, sal, salMarcada: sal === s1, ing, racha: n, desde: i0 === undefined ? '' : m.DATA.fechas[a + 1], corta: a < 0 };
  I.set(k, r); return r;
}
// Tramos seguidos con el mismo grupo entre dos fechas.
function tramos(m, p, a, b) {
  const out = []; for (let f = a; f <= b; f = masDias(f, 1)) { if (m.idx[f] === undefined) continue; const c = m.code(p, f), g = enCampo(c) ? 'campo' : grp(c) === 'novedad' ? 'n' + c : grp(c), u = out[out.length - 1]; if (u && u.g === g) { u.b = f; u.n++; } else out.push({ g, c, a: f, b: f, n: 1 }); }
  return out;
}
const tramoT = t => t.g === 'campo' ? 'En campo' : t.g[0] === 'n' ? etiq(t.c) : t.g === 'sale' ? 'Sale' : ESTADOS[t.g] || 'Sin código';
const rang = (a, b) => a === b ? fdia(a) : `${fdia(a)} a ${fdia(b)}`;
// Días trabajados entre dos fechas.
function dias(m, p, a, b) { const o = { campo: 0, remoto: 0, descanso: 0, novedad: 0, primero: '' }; m.DATA.fechas.forEach(f => { if (f < a || f > b) return; const c = m.code(p, f); if (!c) return; if (!o.primero) o.primero = f; const g = grp(c); o[enCampo(c) ? 'campo' : g === 'remoto' ? 'remoto' : g === 'novedad' ? 'novedad' : 'descanso']++; }); return o; }

// Habitación de una persona en una fecha: la misma cuenta del tablero.
function cuarto(m, p, f) { const o = m.filaDe(p.nombre); if (!o) return null; const key = m.keyAt(o, f), r = m.roomsAt(f).find(x => x.key === key); return key ? { key, r, otros: r ? r.occ.filter(x => x.nombre && norm(x.nombre) !== norm(p.nombre)) : [], st: m.roomState(r, f), yo: m.enCama(o, f) } : null; }

// Viajes de un rango (la misma regla de la pestaña Vuelos): E = ingreso, DS o RS = salida, y lo editado manda.
function viajes(m) {
  if (mem.via) return mem.via; const VM = m.vuMap(), out = [];
  Object.values(VM).forEach(o => { const p = m.PN[norm(o.nombre)]; if (!p || o.off || !m.vuOK(o)) return; out.push({ p, f: o.f, t: vDir(o.h), h: o.h, ed: true, key: `${o.h}|${o.f}|${norm(p.nombre)}` }); });
  m.DATA.personas.forEach(p => m.DATA.fechas.forEach(f => { const t = m.vTipo(p, f); if (!t || VM[vId(p.nombre, t, f)]) return; const hj = vHoja(p.ruta, t); out.push({ p, f, t, h: hj || '', key: `${hj}|${f}|${norm(p.nombre)}` }); }));
  return mem.via = out.sort((a, b) => a.f.localeCompare(b.f) || a.h.localeCompare(b.h) || a.p.nombre.localeCompare(b.p.nombre));
}
const rutaT = hj => hj ? hj.replace('-', ' → ') + (vTierra(hj) ? ' (por tierra)' : '') : 'sin ruta de vuelo';

// --- Destinos -------------------------------------------------------------------------------------------
const LIMPIO = { fecha: '', q: '', pers: '', f_area: '', f_esp: '', f_cargo: '', f_turno: '', f_hotel: '', f_estado: '', hotel: '', hcal: false };
const ir = (tab, e = {}, extra = {}) => ({ sec: 'equipo', tab: 'schedule', e: { ...LIMPIO, tab, ...e }, ...extra });
const deFecha = (f, hoy) => f === hoy ? '' : f;
const fichaP = (p, f, hoy) => ({ sec: 'equipo', tab: 'schedule', e: { fecha: deFecha(f || hoy, hoy) }, ficha: { tipo: 'persona', id: p.nombre } });
const irVue = (a, b, e = {}) => ir('vue', { vd: a, vh: b, vq: '', vf: '', vnoin: false, vnoout: false, ...e });

// --- Lectura de la pregunta --------------------------------------------------------------------------------
const RE = {
  hab: /\b(habitacion(es)?|cuartos?|hotel(es)?|piezas?|duerm\w*|dorm(ir|ia|io|ira)|compart\w*|companer[oa]s? de (cuarto|habitacion|pieza|hotel)|hospeda\w*|aloja\w*|camas?|cupos?|ternas?|cruces?|roomie|se queda|quedan? (en el|hoy)|pernoct\w*)\b/,
  vue: /\b(vuel(a|an|o|os|en)|volar\w*|volaron|viaj(a|an|e|es|ar|aron|o|en|ando|ara|aran)|pasajer[oa]s?|avion(es)?|aereo|solicitud de vuelos?|por tierra|terrestre|ruta de vuelo|rutas de vuelo)\b/,
  ree: /\b(re+mpla\w*|relev\w*|cubre\w*|cubrir\w*|contraturno|back to back|suple|suplente|back up|backup)\b/,
  mov: /\b(movimientos?|cambios?|cambi(o|aron|ado|ados|adas)|modific\w*|traslad\w*|ediciones|editad[oa]s?|novedades del schedule)\b/,
  ing: /\b(ingres\w*|entra(n|r|ra|ran|ron|da|das)?|entro|sube(n)?|subid[ao]s?|subir\w*|subieron|subio|llega(n|r|ra|ran|ron)?|llego|regres\w*|vuelve(n)?|volver\w*|volvio|retorn\w*|inicia(n)? (el )?turno|empieza(n)? (el )?turno|entrada)\b/,
  sal: /\b(sale(n)?|salir\w*|salid[ao]s?|salio|salieron|salgan?|baja(n|r|ra|ran|ron)?|bajad[ao]s?|bajo a|bajo ayer|se van?|termina(n)? (el |su )?turno|hasta cuando|descanso del turno|desmoviliza\w*)\b/,
  des: /\b(descans\w*|dias libres|esta libre|estan libres|franco|libra)\b/,
  rem: /\b(remot[oa]s?|teletrabajo|home office|desde (la |su )?casa|en casa|trabajo en casa)\b/,
  cam: /\b(en campo|campo|en turno|de turno|trabajando|en sitio|en obra|activos hoy|disponibles? en)\b/,
  dias: /\b(cuantos dias|dias (lleva|trabaj\w*|en campo|seguidos)|cuanto (tiempo )?lleva\w*|lleva(n)? \w* ?dias|dias de (trabajo|campo|turno))\b/,
  cuenta: /\b(cuant[oa]s|numero de|total de|cantidad|que tanta)\b/,
  quien: /\b(quien|quienes|a quien|personas?|gente|personal|lista|listado|nombres?|muestreme|cuales)\b/,
};
const NOV = [['V', /\bvacacion\w*\b/, 'de vacaciones'], ['C', /\bcompensa\w*\b/, 'en compensatorio'], ['I', /\bincapaci\w*\b/, 'con incapacidad'], ['L', /\blicencias?\b/, 'con licencia'], ['CD', /\bcalamidad\w*\b/, 'con calamidad doméstica'], ['RUB', /\brubiales\b/, 'en Rubiales'], ['DF', /\bdia de la familia\b/, 'en día de la familia'], ['NR', /\bno report\w*\b/, 'que no reportan'], ['S', /\bcambio de turno\b/, 'en cambio de turno']];
const CIUDAD = [['BOG', /\b(bogota|bog)\b/, 'Bogotá'], ['VLL', /\b(villavicencio|villavo|vll)\b/, 'Villavicencio'], ['PG', /\b(puerto gaitan|gaitan|pg)\b/, 'Puerto Gaitán']];
const VOC = new Set(`capacidad habitacion habitaciones cuarto hotel duerme comparte campo descanso descansando vacaciones incapacidad incapacitados licencia compensatorio remoto remotos ingresa ingresan sale salen entran regresa vuelve vuela vuelan vuelos viaja viajan pasajeros schedule turno turnos manana semana viernes jueves miercoles martes lunes sabado domingo diciembre noviembre octubre septiembre enero febrero marzo abril reemplaza reemplazo relevo movimientos cambios traslados camas libres cruces cupos ternas ocupadas alojadas personas electricos electricistas mecanicos instrumentistas instrumentacion planeacion certificacion logistica perforacion estaciones exteriores transversal materiales rotativa estatica tecnicos ingenieros especialidad cuantos cuantas quienes quien donde cuando proximo proxima facilidades coinciden avisos calendario rubiales trabajando novedades`.split(/\s+/));

const hotelesDe = m => { const g = memoriaH.get(m); if (g && g.v === m.ver) return g.l; const l = m.hotelesAll().map(x => ({ x, toks: llano(x).split(' ').filter(w => !/^(hotel|el|la|del|de)$/.test(w)) })); memoriaH.set(m, { v: m.ver, l }); return l; };
const memoriaH = new WeakMap();
// Hotel nombrado y número de habitación. Quita del texto lo que usó, para que no se confunda con un nombre de persona.
function lugar(qn, m) {
  let hotel = '', resto = qn; const ctx = RE.hab.test(qn), ws = qn.split(' ');
  for (const { x, toks } of hotelesDe(m)) {
    const us = toks.map(t => ws.find(w => w === t || t.length > 4 && w.length > 3 && distancia(w, t, 1) <= 1)), junto = toks.length > 1 && ws.find(w => w === toks.join(''));
    if (!junto && us.some(u => !u)) continue; if (toks.length === 1 && toks[0].length < 5 && !ctx) continue;   // «Alan» es también un nombre
    hotel = x; resto = resto.split(' ').filter(w => w !== junto && !us.includes(w)).join(' '); break;
  }
  const a = resto.match(/\b(?:habitacion(?:es)?|hab|cuarto|pieza)\.? ?(?:numero |no |n |# ?)?0*(\d{1,3})[a-z]?\b/) || (hotel && !/\b(personas|dias|gente)\b/.test(resto) ? resto.match(/(?<!\b(?:el|del|al|dia|dias|en|turno) )\b0*(\d{1,3})\b(?! ?(?:de (?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)|dias|semanas|\/|-))/) : null);
  if (a) resto = resto.replace(a[0], ' habitacion ');
  return { hotel, num: a ? +a[1] : null, resto: resto.replace(/\s+/g, ' ').trim() };
}
let ult = { q: null };
function lee(q, t) {
  const m = M(t.D), X = memoria(m, t.hoy); q = conHilo(q, t, x => nombra(corrige(lugar(x, m).resto, VOC, X.idx.palabras), X.idx)); if (ult.q === q && ult.X === X) return ult.r;
  const qn = corrige(llano(q), VOC, X.idx.palabras), L = lugar(qn, m), n = nombra(L.resto, X.idx), F = [];
  let resto = ` ${L.resto} `; if (/\b(ida y vuelta|viaje de ida|vuelos? de ida)\b/.test(resto)) resto = resto.replace(/\bida\b/g, ' ');
  for (const [k, nombre, re, , sch] of DISC) { const x = resto.match(re); if (!x || !sch || k === 'ida') continue; if (k === 'log' && !/logistic/.test(x[0])) continue; if (k === 'per' && L.hotel || k === 'mec' && F.some(y => /^me[er]$/.test(y.d))) continue; F.push({ k: 'esp', d: k, txt: `de ${nombre}`, test: p => sch.test(p.esp) }); resto = resto.replace(re, ' '); }
  if (/\bespecialidad (de )?materiales\b/.test(resto)) { F.push({ k: 'esp', d: 'mat', txt: 'de la especialidad materiales', test: p => /^MAT/.test(p.esp) }); resto = resto.replace('materiales', ' '); }
  const areas = new Set(m.DATA.personas.map(p => p.area)); for (const [k, re] of AREA) if (areas.has(k) && re.test(resto)) F.push({ k: 'area', v: k, txt: `de ${areaT(k)}`, test: p => p.area === k });
  if (/\b(tecnic[oa]s?|t1a)\b/.test(resto)) F.push({ k: 'cargo', txt: 'con cargo técnico', test: p => /^TEC/.test(p.cargo) }); else if (/\bingenier[oa]s?\b/.test(resto) && !(n && n.usadas.length)) F.push({ k: 'cargo', v: 'INGENIERO', txt: 'con cargo de ingeniero', test: p => p.cargo === 'INGENIERO' });
  if (/\bcoordina(n|dor|dores|dora|doras)?\b/.test(resto)) F.push({ k: 'esp', d: 'coor', txt: 'de coordinación', test: p => /COOR/.test(p.esp) });
  const mt = resto.match(/\bturno (?:numero )?(\d|r)\b/); if (mt) F.push({ k: 'turno', v: mt[1].toUpperCase(), txt: `del turno ${mt[1].toUpperCase()}`, test: p => p.turno === mt[1].toUpperCase() });
  const ciudad = CIUDAD.find(([, re]) => re.test(resto)), f = fechasDe(qn, t.hoy), nov = NOV.find(([, re]) => re.test(qn));
  const grupo = nov ? null : RE.ing.test(qn) && !/\b(descanso|en campo)\b/.test(qn.replace(/entrada a/, '')) ? 'ingresa' : RE.sal.test(qn) ? 'sale' : /\bnovedad(es)?\b/.test(qn) ? 'novedad' : RE.rem.test(qn) ? 'remoto' : RE.des.test(qn) ? 'descanso' : RE.ing.test(qn) ? 'ingresa' : RE.cam.test(qn) ? 'encampo' : null;
  const exacta = !!n && !n.aprox, r = { q, qn, m, L, n, F, f, nov, grupo, ciudad, ps: n && n.grupos.length === 1 ? n.grupos[0] : [], exacta, gente: GENTE.test(qn), ajeno: AJENO.test(qn.replace(/\bcase\b(?! ?\d)/g, ' ')) && !/\bschedule\b/.test(qn), sch: /\b(schedule|calendario de turnos|programacion de(l)? (turnos|personal))\b/.test(qn) };
  ult = { q, X, r }; return r;
}
// Con qué seguridad la pregunta nombra a alguien.
const certeza = r => !r.n || r.n.grupos.length > 1 ? 0 : (r.exacta ? 1 : .8) * (r.n.n > 1 || r.n.cand.length - r.n.usadas.length < 1 ? 1 : .93) * (r.ajeno ? .8 : 1);
const pas = P => s => P.F.every(x => x.test(s));
const sub = p => [p.esp, areaT(p.area)].filter(Boolean).join(' · ');
// Filtros de la barra del Schedule. Una especialidad que abarca varios códigos se pone fijando a sus personas.
function eFil(m, F, ps) {
  const e = {}; let fijar = false; F.forEach(x => { if (x.k === 'area') e.f_area = x.v; else if (x.k === 'turno') e.f_turno = x.v; else if (x.k === 'cargo' && x.v) e.f_cargo = x.v; else if (x.k === 'hotel') e.f_hotel = x.v; else { const v = [...new Set(m.DATA.personas.filter(x.test).map(p => p.esp))]; if (x.k === 'esp' && v.length === 1) e.f_esp = v[0]; else fijar = true; } });
  if (fijar) { const L = ps || m.DATA.personas.filter(p => F.every(x => x.test(p))); if (L.length && L.length <= 25) e.pers = L.map(p => p.nombre).join('|'); }
  return e;
}
const fueraDe = (m, r) => { const f = r.f; if (!f || (f.b >= T0(m) && f.a <= T1(m))) return null; return resp(m, { titulo: 'Fuera del Schedule', lead: `El Schedule va del <b>${fdia(T0(m))}</b> al <b>${fdia(T1(m))}</b>: no tengo datos para ${h(f.txt)}.`, destino: ir('cal'), extra: { sinDatos: true } }); };
const CO = { encampo: ['campo', 'ingresa'], ingresa: ['ingresa'], sale: ['sale'], remoto: ['remoto'], descanso: ['descanso'], novedad: ['novedad'] };
const ROT = { encampo: 'En campo', ingresa: 'Ingresan', sale: 'Salen', remoto: 'En trabajo remoto', descanso: 'En descanso', novedad: 'Con novedad' };
const FR = { encampo: ['está en campo', 'están en campo'], ingresa: ['ingresa', 'ingresan'], sale: ['sale', 'salen'], remoto: ['en trabajo remoto', 'en trabajo remoto'], descanso: ['en descanso', 'en descanso'], novedad: ['con novedad', 'con novedad'] };
const FRP = { encampo: ['estuvo en campo', 'estuvieron en campo'], ingresa: ['ingresó', 'ingresaron'], sale: ['salió', 'salieron'] };   // fechas ya pasadas
const probar = (r, g) => r.nov ? c => c === r.nov[0] : c => CO[g].includes(grp(c));
const rotulo = (r, g) => r.nov ? frase(r.nov[2]) : ROT[g];

// === Una persona ==================================================================================================
function respPersona(q, t) {
  const r = lee(q, t), m = r.m, hoy = t.hoy;
  if (!r.n) return resp(m, { titulo: 'No encontré a esa persona', lead: 'Ese nombre no está en el Schedule.', destino: ir('cal'), extra: { sinDatos: true } });
  if (r.ps.length > 1 || r.n.sobra.length && !r.n.aprox) return { ...escoger(q, r.ps, nom, sub, fuente(m), r.n.usadas, r.n.sobra) };
  const fu = fueraDe(m, r); if (fu) return fu;
  const p = r.ps[0], f = r.f && r.f.dia ? r.f.a : hoy, esHoy = f === hoy, i = info(m, p, f), c = r.qn, cu = cuarto(m, p, f), AG = /\b(fechas?|turnos|calendario|programacion|rotacion|ciclos?|proximos turnos)\b/.test(c) && !/\bfechas? de (salida|ingreso|entrada|subida|bajada|vuelo)\b/.test(c), rg = r.f && !r.f.dia ? r.f : AG && !r.f && !RE.vue.test(c) ? { a: hoy, b: masDias(hoy, 62), txt: `próximas nueve semanas (${fdia(hoy)} a ${fdia(masDias(hoy, 62))})` } : null, L = [];
  const estado = i.cd ? etiq(i.cd) : 'sin código en el Schedule', dn = f2 => { const n = diasEntre(hoy, f2); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : n > 0 ? `en ${num(n)} días` : ''; }, cuando = esHoy ? 'Hoy' : `El ${fdia(f)}`;
  const sale = d => i.salMarcada ? `<b>Sale el ${fdia(d)}</b> (${h(etiq(m.code(p, d)))})` : `<b>Termina el turno el ${fdia(masDias(d, -1))}</b>; desde el ${fdia(d)} aparece en ${h(etiq(m.code(p, d)).toLowerCase())}`;
  let valor = i.cd, cuerpo = '', tipo = 'ficha', destino = fichaP(p, f, hoy);
  const noReg = m.retirado(p);
  if (noReg && !r.f) L.push(`<b>Ya salió</b>: no tiene turnos programados desde hoy.`);
  if (RE.dias.test(c) || /\bcuant[oa]s\b/.test(c) && /\b(dias|trabaj\w*|vacaciones|descansos?)\b/.test(c)) {
    tipo = 'dias'; const falta = /\bfalta(n)?\b/.test(c);
    if (falta) { const d = /\b(sub|ingres|entr|regres|volv|vuelv)/.test(c) ? i.ing : i.tr ? i.sal : i.ing; valor = d ? diasEntre(hoy, d) : null; L.push(d ? `Falta${valor === 1 ? '' : 'n'} <b>${plural(valor, 'día', 'días')}</b> para ${d === i.ing ? 'que ingrese' : 'que salga'}: ${fdiaL(d)}.` : 'No tiene esa fecha programada.'); }
    else if (rg || /\b(trabaj\w*|total|este ano|vacaciones|descansos?|remotos?|en total)\b/.test(c) && !/\blleva(n)?\b(?!.*trabaj)/.test(c) || i.cd === '' ) {
      const a = rg ? rg.a : T0(m), b = rg ? rg.b : hoy, o = dias(m, p, a, b), nv = r.nov ? m.DATA.fechas.filter(x => x >= a && x <= b && m.code(p, x) === r.nov[0]).length : null;
      if (nv !== null) { valor = nv; L.push(`<b>${plural(nv, 'día', 'días')}</b> ${h(r.nov[2])} ${rg ? `en ${h(rg.txt)}` : `hasta hoy, desde el ${fechaCorta(o.primero || a)}`}.`); }
      else { valor = o.campo + o.remoto; L.push(`<b>${plural(valor, 'día', 'días')} de trabajo</b> ${rg ? `en ${h(rg.txt)}` : `desde el ${fechaCorta(o.primero || a)} hasta hoy`}: ${num(o.campo)} en campo y ${num(o.remoto)} remotos.`, `Además, ${plural(o.descanso, 'día', 'días')} de descanso o salida${o.novedad ? ` y ${num(o.novedad)} de novedades` : ''}.`); if (!rg && o.primero === T0(m)) L.push(`El Schedule empieza el ${fechaCorta(T0(m))}: antes no hay registro.`); }
    } else { valor = i.racha; L.push(enCampo(i.cd) ? `Lleva <b>${plural(i.racha, 'día seguido', 'días seguidos')} en campo</b>, desde el ${fdia(i.desde)}.${i.sal ? ` Sale el ${fdia(i.sal)}.` : ''}` : i.tr ? `Lleva <b>${plural(i.racha, 'día seguido', 'días seguidos')} en remoto</b>, desde el ${fdia(i.desde)}.` : `No está en campo: lleva <b>${plural(i.racha, 'día', 'días')}</b> fuera de turno, desde el ${fdia(i.desde)}.${i.ing ? ` Regresa el ${fdia(i.ing)}.` : ''}`); }
  } else if (RE.ree.test(c)) return respReemplazo(r, t, p);
  else if (RE.vue.test(c)) return respVuelosPersona(r, t, p);
  else if (RE.mov.test(c) && !/\bcambio de turno\b/.test(c)) return respMovimientos(r, t, p);
  else if (RE.hab.test(c)) {
    tipo = 'cuarto'; valor = cu ? cu.key : null; destino = cu ? { sec: 'equipo', tab: 'schedule', e: { fecha: deFecha(f, hoy) }, ficha: { tipo: 'hab', id: cu.key } } : ir('hab', { fecha: deFecha(f, hoy) });
    if (!cu) L.push('<b>No tiene habitación asignada</b> en el Schedule.');
    else {
      const den = cu.otros.filter(o => m.enCama(o, f)); L.push(`${cu.yo ? `${esHoy ? 'Duerme' : 'Dormirá'} en` : 'Su habitación es'} <b>${h(habT(cu.key))}</b>${cu.yo ? '' : `, aunque ${esHoy ? 'hoy' : 'ese día'} no la ocupa (${h(estado.toLowerCase())})`}.`);
      L.push(cu.otros.length ? (den.length ? `${esHoy ? 'Esta noche' : 'Esa noche'} ${cu.yo ? 'la comparte con' : 'la ocupa'}${den.length > 1 && !cu.yo ? 'n' : ''} <b>${h(lista(den.map(nom)))}</b>.` : `${esHoy ? 'Esta noche' : 'Esa noche'} ${cu.yo ? 'duerme solo una persona' : 'no la ocupa nadie'}.`) + (den.length < cu.otros.length ? ` También asignad${cu.otros.length - den.length > 1 ? 'os' : 'o'}: ${h(lista(cu.otros.filter(o => !den.includes(o)).map(nom)))}.` : '') : 'No la comparte con nadie.');
      if (cu.st.cruce) L.push(`<b>Hay cruce</b>: ${num(cu.st.ins.length)} personas para ${CAP} camas.`);
      cuerpo = tbl(['Asignados', 'Terna', cuando], [p, ...cu.otros.map(o => m.persona(o.nombre) || o)].map(x => [chip(nom(x), `dónde está ${nom(x)}`), h((m.filaDe(x.nombre) || {}).terna || '—'), h(etiq(m.code(x, f)))]));
    }
  } else if (/\b(cargo|especialidad|puesto)\b/.test(c) || /\b(que|cual(es)?|de) (es )?(su |la |el )?(area|turno|ruta)\b/.test(c) || /\b(area|turno|ruta) (de|tiene)\b/.test(c) && !RE.sal.test(c) && !AG) {
    tipo = 'dato'; const k = /\bcargo|puesto\b/.test(c) ? ['Cargo', frase(p.cargo)] : /\bespecialidad\b/.test(c) ? ['Especialidad', p.esp] : /\bruta\b/.test(c) ? ['Ruta', p.ruta] : /\barea\b/.test(c) ? ['Área', areaT(p.area)] : ['Turno', p.turno]; valor = k[1]; L.push(`${k[0]}: <b>${h(k[1] || 'sin dato')}</b>.`);
  } else if (rg) {
    tipo = 'rango'; const T = tramos(m, p, rg.a, rg.b), o = dias(m, p, rg.a, rg.b); valor = o.campo; const lim = T.length === 1;
    L.push(lim ? `<b>${h(tramoT(T[0]))}</b> toda la fecha pedida: ${h(rg.txt)}.` : `${frase(rg.txt)}: <b>${plural(o.campo, 'día', 'días')} en campo</b>${o.remoto ? `, ${num(o.remoto)} en remoto` : ''} y ${num(o.descanso + o.novedad)} fuera de turno.`);
    if (!lim) cuerpo = tbl(['Fechas', 'Estado', 'Días'], T.slice(0, 12).map(x => [h(rang(x.a, x.b)), h(tramoT(x)), num(x.n)]));
  } else if (RE.sal.test(c) || /\bdescans\w*\b/.test(c) && /\bcuando\b/.test(c)) {
    tipo = 'sale'; if (r.f) L.push(`${cuando}: <b>${h(estado)}</b>.`);
    if (i.g === 'sale') { valor = f; L.push(`<b>Sale ${esHoy ? 'hoy' : 'ese día'}</b>, ${fdia(f)} (${h(estado)}).`); } else if (i.tr) { valor = i.sal; L.push(i.sal ? `${sale(i.sal)}${dn(i.sal) ? `, ${dn(i.sal)}` : ''}.` : '<b>No tiene salida programada</b> en el Schedule.'); }
    else { valor = i.sal; L.push(`${esHoy ? 'Ya está' : 'Ese día está'} fuera de campo (<b>${h(estado.toLowerCase())}</b>) desde el ${fdia(i.desde)}.${i.sal ? ` La siguiente salida es el ${fdia(i.sal)}.` : ''}`); }
    if (i.ing) L.push(`Vuelve a ingresar el ${fdia(i.ing)}.`);
  } else if (RE.ing.test(c)) {
    tipo = 'ingresa'; if (r.f) L.push(`${cuando}: <b>${h(estado)}</b>.`); valor = i.cd === 'E' ? f : i.ing; L.push(i.cd === 'E' ? `<b>Ingresa ${esHoy ? 'hoy' : 'ese día'}</b>, ${fdia(f)}.` : i.ing ? `<b>Ingresa el ${fdia(i.ing)}</b>${dn(i.ing) ? `, ${dn(i.ing)}` : ''}.` : '<b>No tiene un ingreso programado</b> en el Schedule.');
    if (i.tr && i.cd !== 'E') L.push(`${esHoy ? 'Ahora' : 'Ese día'} está ${enCampo(i.cd) ? 'en campo' : 'en remoto'}${i.sal ? ` y sale el ${fdia(i.sal)}` : ''}.`); else if (!i.tr) L.push(`${esHoy ? 'Hoy' : 'Ese día'}: ${h(estado.toLowerCase())}.`);
  } else {
    tipo = 'donde'; const donde = enCampo(i.cd) ? (i.cd === 'RUB' ? 'en Rubiales' : 'en campo') : i.g === 'remoto' ? 'en trabajo remoto' : i.g === 'descanso' ? 'en descanso' : i.g === 'sale' ? 'de salida' : i.g === 'novedad' ? `con novedad: ${etiq(i.cd).toLowerCase()}` : 'sin código';
    if (!noReg || r.f) { L.push(`${cuando} ${esHoy || f < hoy ? (f < hoy ? 'estuvo' : 'está') : 'estará'} <b>${h(donde)}</b>${i.cd === 'E' ? ', ingresando a turno' : ''}${i.racha > 1 && i.g !== 'sale' ? `, desde el ${fdia(i.desde)}` : ''}.`);
      if (i.tr && i.sal) L.push(`Sale el ${fdia(i.sal)}${esHoy && dn(i.sal) ? ` (${dn(i.sal)})` : ''}.`); else if (!i.tr && i.ing) L.push(`Regresa el ${fdia(i.ing)}${esHoy && dn(i.ing) ? ` (${dn(i.ing)})` : ''}.`);
      if (enCampo(i.cd) && cu) L.push(`Duerme en ${h(habT(cu.key))}.`); }
  }
  if (tipo !== 'cuarto' && tipo !== 'rango') cuerpo += kv([[esHoy ? 'Hoy' : fdia(f), h(estado)], ['Próxima salida', i.sal ? fdia(i.sal) : '—'], ['Próximo ingreso', i.ing ? fdia(i.ing) : '—'], ['Cargo', h([frase(p.cargo), p.esp].filter(Boolean).join(' · '))], ['Área y turno', h([areaT(p.area), p.turno && `turno ${p.turno}`].filter(Boolean).join(' · '))], ['Ruta', h(p.ruta)], ['Habitación', h(cu ? habT(cu.key) : 'Sin habitación')]]);
  const n = nom(p), S = { donde: [`Cuándo sale ${n}`, `Con quién comparte habitación ${n}`, `Cuántos días lleva ${n}`], sale: [`Quién reemplaza a ${n}`, `Cuándo vuela ${n}`], ingresa: [`Cuándo vuela ${n}`, `Dónde duerme ${n}`], cuarto: [`Dónde está ${n}`, `Camas libres en ${cu ? hotT(cu.key.split('|')[0]) : 'los hoteles'}`], dias: [`Cuándo sale ${n}`, 'Quién lleva más días en campo'] }[tipo] || [`Dónde está ${n}`, `Cuándo sale ${n}`];
  return resp(m, { titulo: n, lead: `${r.n.aprox ? `Tomé <b>${h(n)}</b> como el nombre más parecido. ` : ''}${L.join(' ')}`, cuerpo, valor, destino, sugerencias: S, extra: { persona: p.nombre, codigo: i.cd } });
}
function respReemplazo(r, t, p) {
  const m = r.m, hoy = t.hoy, n = nom(p), fin = masDias(hoy, 62), D = m.DATA.fechas.filter(f => f >= hoy && f <= fin), fuera = D.filter(f => !enCampo(m.code(p, f))), den = D.filter(f => enCampo(m.code(p, f)));
  const mismos = m.DATA.personas.filter(x => x !== p && p.esp && x.esp === p.esp && !m.retirado(x));
  if (!den.length) return resp(m, { titulo: `Relevo de ${n}`, lead: `${h(n)} <b>no tiene días de campo</b> en las próximas nueve semanas${D.some(f => grp(m.code(p, f)) === 'remoto') ? ' (trabaja en remoto)' : ''}: no hay relevo que calcular.`, valor: 0, destino: fichaP(p, hoy, hoy) });
  const dia = r.f && r.f.dia ? r.f.a : '';
  const C = mismos.map(x => ({ x, cubre: fuera.filter(f => enCampo(m.code(x, f))).length, junto: den.filter(f => enCampo(m.code(x, f))).length })).filter(x => dia ? enCampo(m.code(x.x, dia)) : x.cubre > 0).sort((a, b) => (b.x.area === p.area) - (a.x.area === p.area) || (b.cubre - b.junto) - (a.cubre - a.junto)), top = C.filter(x => dia || x.x.area === p.area && x.cubre / (fuera.length || 1) >= .4).slice(0, 4), L = top.length ? top : C.slice(0, 3), i = info(m, p, hoy);
  const lead = L.length ? `El Schedule no nombra un relevo. Por especialidad (${h(p.esp)}) y fechas, ${dia ? `el ${fdia(dia)} está${L.length > 1 ? 'n' : ''} en campo` : `quien más días cubre cuando ${h(n)} no está es`} <b>${h(dia ? lista(L.map(x => nom(x.x))) : nom(L[0].x))}</b>${dia ? '' : `: ${num(L[0].cubre)} de ${plural(fuera.length, 'día', 'días')} en las próximas nueve semanas`}.` : `<b>Nadie</b> de su especialidad (${h(p.esp || 'sin dato')}) está en campo ${dia ? `el ${fdia(dia)}` : 'cuando no está'}.`;
  return resp(m, { titulo: `Relevo de ${n}`, lead: `${lead}${i.tr && i.sal ? ` ${h(n)} sale el ${fdia(i.sal)}.` : i.ing ? ` ${h(n)} regresa el ${fdia(i.ing)}.` : ''}`, cuerpo: tbl(['Persona', 'Área', 'Cubre', 'Coinciden'], L.map(x => [chip(nom(x.x), `dónde está ${nom(x.x)}`), h(areaT(x.x.area)), `${num(x.cubre)} de ${num(fuera.length)}`, num(x.junto)])), valor: L.length ? L[0].x.nombre : null, filas: L.length, destino: ir('cal', { pers: [p, ...L.map(x => x.x)].map(x => x.nombre).join('|') }), sugerencias: [`Cuándo sale ${n}`, `Cuándo regresa ${n}`], extra: { persona: p.nombre } });
}
function respVuelosPersona(r, t, p) {
  const m = r.m, n = nom(p), a = r.f ? r.f.a : t.hoy, b = r.f ? r.f.b : masDias(t.hoy, 60), sen = r.grupo === 'ingresa' ? 'in' : r.grupo === 'sale' ? 'out' : '', V = viajes(m).filter(x => x.p === p && x.f >= a && x.f <= b && (!sen || x.t === sen)), sig = V[0], sin = V.length && V.every(x => !x.h);
  const lead = !V.length ? `<b>No tiene viajes</b> ${r.f ? `en ${h(r.f.txt)}` : 'en los próximos 60 días'}.${(() => { const s = viajes(m).find(x => x.p === p && x.f > t.hoy); return s ? ` El siguiente es el ${fdia(s.f)} (${s.t === 'in' ? 'ingreso' : 'salida'}).` : ''; })()}` : `${sin ? 'Su ruta no es de vuelo' : sig.h && vTierra(sig.h) ? 'Viaja por tierra' : 'Vuela'}${sin ? ` (${h(p.ruta || 'sin ruta')}); su siguiente ${sig.t === 'in' ? 'ingreso' : 'salida'} es` : ''} <b>el ${fdia(sig.f)}</b>: ${sig.t === 'in' ? 'ingreso a campo' : 'salida de campo'}${sig.h ? `, ${h(rutaT(sig.h))}` : ''}${sig.ed ? ' (viaje cambiado en el formulario)' : ''}.`;
  return resp(m, { titulo: `Viajes de ${n}`, lead, cuerpo: V.length > 1 ? tbl(['Fecha', 'Viaje', 'Ruta'], V.slice(0, MAXF).map(x => [fdia(x.f), x.t === 'in' ? 'Ingreso' : 'Salida', h(rutaT(x.h)) + (x.ed ? ' · editado' : '')])) + mas(V.length) : '', valor: sig ? sig.f : null, filas: V.length, destino: irVue(a, masDias(a, 119) < b ? masDias(a, 119) : b, { vq: p.nombre }), sugerencias: [`Dónde está ${n}`, `Cuándo sale ${n}`], extra: { persona: p.nombre } });
}
// Dos personas: cuándo coinciden en campo.
function respDos(q, t) {
  const r = lee(q, t), m = r.m, G = r.n.grupos.slice(0, 2), amb = G.find(g => g.length > 1); if (amb) return escoger(q, amb, nom, sub, fuente(m), r.n.usadas.filter(w => amb.every(p => llano(p.nombre).split(' ').some(x => x === w || x.startsWith(w)))), []);
  const [a, b] = G.map(g => g[0]), f0 = r.f ? r.f.a : t.hoy, f1 = r.f ? r.f.b : masDias(t.hoy, 59), D = m.DATA.fechas.filter(f => f >= f0 && f <= f1), J = D.filter(f => enCampo(m.code(a, f)) && enCampo(m.code(b, f))), T = []; J.forEach(f => { const u = T[T.length - 1]; if (u && masDias(u.b, 1) === f) { u.b = f; u.n++; } else T.push({ a: f, b: f, n: 1 }); });
  const cu = cuarto(m, a, t.hoy), cb = cuarto(m, b, t.hoy), i = [a, b].map(p => info(m, p, t.hoy)), dos = `${nom(a)} y ${nom(b)}`;
  return resp(m, { titulo: dos, lead: J.length ? `Coinciden en campo <b>${plural(J.length, 'día', 'días')}</b> ${r.f ? `en ${h(r.f.txt)}` : 'en los próximos 60 días'}: ${T.length > 1 ? 'primero ' : ''}${rang(T[0].a, T[0].b)}.` : `<b>No coinciden en campo</b> ${r.f ? `en ${h(r.f.txt)}` : 'en los próximos 60 días'}.${cu && cb && cu.key === cb.key ? ` Comparten la habitación ${h(habT(cu.key))}.` : ''}`,
    cuerpo: tbl(['', nom(a), nom(b)], [['Hoy', ...i.map(x => h(etiq(x.cd)))], ['Próxima salida', ...i.map(x => x.sal ? fdia(x.sal) : '—')], ['Próximo ingreso', ...i.map(x => x.ing ? fdia(x.ing) : '—')], ['Especialidad y área', h(sub(a)), h(sub(b))], ['Habitación', h(cu ? habT(cu.key) : '—'), h(cb ? habT(cb.key) : '—')]]) + (T.length > 1 ? `<div class="ask-h">Coinciden</div>` + tbl(['Fechas', 'Días'], T.slice(0, MAXF).map(x => [rang(x.a, x.b), num(x.n)])) : ''), valor: J.length, filas: T.length, destino: ir('cal', { pers: `${a.nombre}|${b.nombre}` }), sugerencias: [`Dónde está ${nom(a)}`, `Dónde está ${nom(b)}`] });
}

// === Listas por fecha y estado =======================================================================================
const POR = [['area', 'área', /\bpor areas?\b|\bcada area\b|\bque area\b/, p => areaT(p.area) || 'Sin área'], ['esp', 'especialidad', /\bpor (especialidad(es)?|disciplinas?)\b|\bcada especialidad\b|\bque especialidad\b/, p => p.esp || 'Sin especialidad'], ['cargo', 'cargo', /\bpor cargos?\b/, p => frase(p.cargo) || 'Sin cargo'], ['turno', 'turno', /\bpor turnos?\b|\bcada turno\b|\bque turno\b/, p => p.turno ? `Turno ${p.turno}` : 'Sin turno'], ['hotel', 'hotel', /\bpor hotel(es)?\b|\bcada hotel\b|\bque hotel\b/, (p, m, f) => { const x = m.hotelOf(p, f); return x === '(vacío)' ? 'Sin hotel' : hotT(x); }], ['ruta', 'ruta', /\bpor rutas?\b/, p => p.ruta || 'Sin ruta'], ['estado', 'estado', /\bpor estados?\b/, (p, m, f) => ESTADOS[grp(m.code(p, f))] || 'Novedad']];
const cuentaPor = (ps, de) => { const x = new Map(); ps.forEach(p => { const v = de(p); x.set(v, (x.get(v) || 0) + 1); }); return [...x].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es', { numeric: true })); };
function respLista(q, t) {
  const r = lee(q, t), m = r.m, hoy = t.hoy, fu = fueraDe(m, r); if (fu) return fu; const c = r.qn;
  const seguido = !!(r.f && r.f.dia && r.f.a > hoy && /\bhasta\b/.test(c) && (!r.grupo || r.grupo === 'encampo') && !r.nov);
  if (seguido) r.f = { a: hoy, b: r.f.a, txt: `de hoy al ${fdia(r.f.a)}, sin interrupción` };
  const F = [...r.F]; if (r.L.hotel) F.push({ k: 'hotel', v: r.L.hotel, txt: `del ${hotT(r.L.hotel).replace(/^(?!hotel)/i, 'hotel ')}`, test: p => m.hotelOf(p, f0) === r.L.hotel }); if (r.ciudad) F.push({ k: 'ciudad', txt: `con ruta por ${r.ciudad[2]}`, test: p => new RegExp(`\\b${r.ciudad[0]}\\b`, 'i').test(p.ruta) });
  const rf = r.f || { a: hoy, b: hoy, dia: true, txt: `hoy (${fdia(hoy)})` }, f0 = rf.a < T0(m) ? T0(m) : rf.a, f1 = rf.b > T1(m) ? T1(m) : rf.b, base = m.DATA.personas.filter(p => F.every(x => x.test(p))), txtF = F.map(x => x.txt).join(' ');
  const g = r.grupo || (r.nov ? 'novedad' : 'encampo'), test = probar(r, g), por = POR.find(([, , re]) => re.test(c)), rot = rotulo(r, g), sin = /\b(no estan|no esta|fuera de campo|que falta(n)?)\b/.test(c) && g === 'encampo' && !r.nov;
  const cum = sin ? cd => !!cd && !enCampo(cd) : test, titF = sin ? 'Fuera de campo' : rot, eF = eFil(m, F);
  // Dos o más valores del mismo filtro («Estaciones y Exteriores») son una comparación, no una intersección vacía.
  const dup = ['area', 'esp', 'turno'].map(k => F.filter(x => x.k === k)).find(x => x.length > 1);
  if (dup) {
    const otros = F.filter(x => !dup.includes(x)), D = m.DATA.fechas.filter(f => f >= f0 && f <= f1), filas = dup.map(x => { const ps = m.DATA.personas.filter(p => x.test(p) && otros.every(y => y.test(p))); return { x, tot: ps.length, n: ps.filter(p => D.some(f => cum(m.code(p, f)))).length }; }).sort((a, b) => b.n - a.n), n = filas.reduce((s, x) => s + x.n, 0);
    return resp(m, { titulo: `${titF} · comparación`, lead: `${frase(rf.txt)}: ${filas.map(x => `<b>${num(x.n)}</b> ${h(x.x.txt)}`).join(' · ')}.`, cuerpo: tbl(['', titF, 'Total en el Schedule'], filas.map(x => [h(frase(x.x.txt.replace(/^(de|del) /, ''))), num(x.n), num(x.tot)])), valor: n, filas: filas.length, destino: ir('hoy', { fecha: deFecha(f0, hoy) }) });
  }
  if (!base.length) return resp(m, { titulo: 'Ninguna persona', lead: `El Schedule no tiene personas ${h(txtF)}.`, valor: 0, filas: 0, destino: ir('cal') });
  const D = m.DATA.fechas.filter(f => f >= f0 && f <= f1);
  // Por día, o qué día hay más o menos.
  const ext = c.match(/\b(?:que|cual|cuando)\b.*\b(mas|menos|mayor|menor|maximo|minimo|pico)\b/), porDia = /\b(por dia|cada dia|dia a dia|diario)\b/.test(c);
  if (porDia || ext && (/\b(que|cual) (es el )?dias?\b|\bcuando (hay|habra|hubo|sale|salen|entra|entran|ingresan|suben|bajan)\b/.test(c))) {
    const R2 = r.f ? D : m.DATA.fechas.filter(f => f >= hoy && f <= masDias(hoy, 13)), S = R2.map(f => ({ f, n: base.filter(p => cum(m.code(p, f))).length })), men = ext && /menos|menor|minimo/.test(ext[1]), v = men ? Math.min(...S.map(x => x.n)) : Math.max(...S.map(x => x.n)), em = S.filter(x => x.n === v), txtR = r.f ? h(rf.txt) : 'los próximos 14 días';
    const ver = ext ? (S.length > TOPE ? [...S].sort((a, b) => men ? a.n - b.n || a.f.localeCompare(b.f) : b.n - a.n || a.f.localeCompare(b.f)) : S) : S;
    return resp(m, { titulo: `${titF} por día${txtF ? ' · ' + txtF : ''}`, lead: ext ? `<b>${frase(lista(em.slice(0, 5).map(x => fdia(x.f))))}</b>${em.length > 5 ? ` y ${num(em.length - 5)} días más` : ''}: ${plural(v, 'persona', 'personas')}, ${men ? 'el menor' : 'el mayor'} número de ${txtR}.` : `De ${num(Math.min(...S.map(x => x.n)))} a <b>${plural(Math.max(...S.map(x => x.n)), 'persona', 'personas')}</b> en ${txtR}.`, cuerpo: tbl(['Día', 'Personas'], ver.slice(0, MAXF).map(x => [fdia(x.f), num(x.n)])), valor: v, filas: S.length, destino: ir('prox', { fecha: deFecha(ext ? em[0].f : R2[0], hoy), ...eF }), extra: { dias: em.map(x => x.f) } });
  }
  const L = base.map(p => ({ p, ds: D.filter(f => cum(m.code(p, f))) })).filter(x => x.ds.length && (!seguido || x.ds.length === D.length));
  if (por) {
    const de = p => por[3](p, m, f0), G = cuentaPor(L.map(x => x.p), de), ext2 = c.match(/\bque .*\b(mas|menos)\b/), plu = { área: 'áreas', especialidad: 'especialidades', hotel: 'hoteles' }[por[1]] || por[1] + 's';
    return resp(m, { titulo: `${titF} por ${por[1]}`, lead: ext2 && G.length ? `<b>${h(G[ext2[1] === 'mas' ? 0 : G.length - 1][0])}</b>, con ${plural(G[ext2[1] === 'mas' ? 0 : G.length - 1][1], 'persona', 'personas')} de ${num(L.length)}, ${h(rf.txt)}.` : `${frase(rf.txt)}: <b>${plural(L.length, 'persona', 'personas')}</b>${txtF ? ` ${h(txtF)}` : ''} en ${plural(G.length, por[1], plu)}.`, cuerpo: tbl([frase(por[1]), 'Personas'], G.map(([a, n]) => [h(a), num(n)])), valor: L.length, filas: G.length, destino: rf.dia ? ir('hoy', { fecha: deFecha(f0, hoy), ...eF }, { ficha: sin || r.nov ? undefined : { tipo: 'grupo', id: g } }) : ir('prox', { fecha: deFecha(f0, hoy), ...eF }) });
  }
  if (/\b(porcentaje|proporcion|que parte)\b/.test(c)) return resp(m, { titulo: titF, lead: `<b>${num(100 * L.length / base.length, 1)} %</b> ${h(rf.txt)}: ${num(L.length)} de ${plural(base.length, 'persona', 'personas')}${txtF ? ` ${h(txtF)}` : ''}.`, valor: L.length, destino: ir('hoy', { fecha: deFecha(f0, hoy), ...eF }) });
  const orden = L.sort((x, y) => (rf.dia ? 0 : x.ds[0].localeCompare(y.ds[0])) || String(x.p.area).localeCompare(String(y.p.area)) || x.p.nombre.localeCompare(y.p.nombre)), ver = orden.slice(0, MAXF);
  const cGrupo = g === 'encampo' && !sin && !r.nov, det = p => cGrupo ? h(m.habOf(p.nombre, f0) ? habT(m.keyAt(m.filaDe(p.nombre), f0)) : '—') : sin || g === 'novedad' || r.nov || g === 'sale' ? h(etiq(m.code(p, f0))) : (() => { const i = info(m, p, f0); return g === 'ingresa' ? h(rutaT(vHoja(p.ruta, 'in'))) : g === 'descanso' ? (i.ing ? `regresa ${fdia(i.ing)}` : '—') : h(p.ruta || ''); })();
  const cab = rf.dia ? ['Persona', 'Especialidad y área', cGrupo ? 'Duerme en' : g === 'ingresa' ? 'Ruta' : g === 'descanso' ? 'Regreso' : 'Detalle'] : ['Persona', 'Especialidad y área', cGrupo || sin || g === 'descanso' || g === 'remoto' || r.nov || g === 'novedad' ? 'Días' : 'Fecha'];
  const filas = ver.map(x => [chip(nom(x.p), `dónde está ${nom(x.p)}${rf.dia && f0 !== hoy ? ` el ${f0}` : ''}`), h(sub(x.p)), rf.dia ? det(x.p) : cab[2] === 'Días' ? `${num(x.ds.length)} de ${num(D.length)}` : x.ds.slice(0, 3).map(fdia).join(', ')]);
  const extra = cGrupo && rf.dia ? (n => n ? ` De ${n === 1 ? 'ellas, una ingresa' : `ellas, ${num(n)} ingresan`} ${f0 === hoy ? 'hoy' : 'ese día'}.` : '')(L.filter(x => m.code(x.p, f0) === 'E').length) : '';
  const frP = r.nov ? [r.nov[2], r.nov[2]] : sin ? ['fuera de campo', 'fuera de campo'] : rf.b < hoy && FRP[g] || FR[g];
  return resp(m, { titulo: `${titF}${txtF ? ' · ' + txtF : ''}`, lead: `${frase(rf.txt)}: <b>${L.length ? plural(L.length, 'persona', 'personas') : 'nadie'}</b>${txtF ? ` ${h(txtF)}` : ''} ${L.length ? frP[L.length === 1 ? 0 : 1] : frP[0]}${!rf.dia && cGrupo && !seguido ? ' al menos un día' : ''}${F.length && L.length ? `, de ${num(base.length)} en el Schedule` : ''}.${extra}`,
    cuerpo: tbl(cab, filas) + mas(L.length), valor: L.length, filas: L.length, sugerencias: [cGrupo ? `Quiénes salen ${rf.dia && f0 === hoy ? 'esta semana' : 'el ' + fechaCorta(f1)} ${txtF}`.trim() : `Quién está en campo hoy ${txtF}`.trim(), g === 'ingresa' ? 'Quién vuela esta semana' : 'Cuántas personas hay en campo por área'],
    destino: rf.dia ? ir('hoy', { fecha: deFecha(f0, hoy), ...eF, ...(r.nov ? { f_estado: ESTADOS[grp(r.nov[0])] } : {}) }, sin || r.nov ? {} : { ficha: { tipo: 'grupo', id: g } }) : ir(cGrupo || g === 'remoto' ? 'cal' : 'prox', { fecha: deFecha(f0, hoy), ...eF }), extra: { personas: L.map(x => x.p.nombre) } });
}
// Los que ingresan y los que salen, juntos.
const AMBOS = c => RE.ing.test(c) && RE.sal.test(c) && /\b(ingres\w*|entra\w*|sube\w*|llega\w*)( \w+)? [yo] (los |las |quien |quienes |que |cuantos |se )*(sale\w*|salid\w*|baja\w*|van)\b|\b(sale\w*|salid\w*|baja\w*)( \w+)? [yo] (los |las |quien |quienes |que |cuantos )*(ingres\w*|entra\w*|sube\w*|llega\w*)\b/.test(c);
function respAmbos(q, t) {
  const r = lee(q, t), m = r.m, fu = fueraDe(m, r); if (fu) return fu; const rf = r.f || { a: t.hoy, b: t.hoy, dia: true, txt: `hoy (${fdia(t.hoy)})` }, base = m.DATA.personas.filter(pas(r)), X = [];
  m.DATA.fechas.forEach(f => { if (f >= rf.a && f <= rf.b) base.forEach(p => { const g = grp(m.code(p, f)); if (g === 'ingresa' || g === 'sale') X.push({ p, f, g }); }); });
  const n = g => X.filter(x => x.g === g).length, dias = [...new Set(X.map(x => x.f))], quien = (g, f) => { const L = X.filter(x => x.g === g && x.f === f); return L.length ? `${num(L.length)}: ${h(L.slice(0, 6).map(x => nom(x.p)).join(', '))}${L.length > 6 ? ` y ${num(L.length - 6)} más` : ''}` : '—'; };
  return resp(m, { titulo: 'Ingresos y salidas', lead: `${frase(rf.txt)}: <b>${num(n('ingresa'))} ingres${n('ingresa') === 1 ? 'a' : 'an'}</b> y <b>${num(n('sale'))} sale${n('sale') === 1 ? '' : 'n'}</b>${r.F.length ? ' ' + h(r.F.map(x => x.txt).join(' ')) : ''}.`, cuerpo: tbl(['Día', 'Ingresan', 'Salen'], dias.slice(0, MAXF).map(f => [fdia(f), quien('ingresa', f), quien('sale', f)])) + mas(dias.length), valor: X.length, filas: dias.length, destino: ir('prox', { fecha: deFecha(rf.a, t.hoy), ...eFil(m, r.F) }), sugerencias: ['Quién vuela esta semana'] });
}
// Dos fechas: hoy frente a mañana, un día frente a otro.
function dosFechas(qn, hoy) { if (/\b(entre|del|desde)\b.*\b(y|al|hasta)\b/.test(qn)) return null; const ps = qn.split(/ (?:y|o|con|contra|vs|frente a|que) /); if (ps.length < 2) return null; const f = ps.map(x => fechasDe(x, hoy)).filter(x => x && x.dia); return f.length > 1 && f[0].a !== f[1].a ? f.slice(0, 2) : null; }
function respDosFechas(q, t, D2) {
  const r = lee(q, t), m = r.m, base = m.DATA.personas.filter(pas(r)), G = D2.map(x => m.byGroup(x.a, base)), n = (g, k) => k === 'encampo' ? g.campo.length + g.ingresa.length : g[k].length, k0 = r.grupo || 'encampo', a = n(G[0], k0), b = n(G[1], k0), d = b - a;
  return resp(m, { titulo: `${fdia(D2[0].a)} y ${fdia(D2[1].a)}`, lead: `${ROT[k0]}${r.F.length ? ' ' + h(r.F.map(x => x.txt).join(' ')) : ''}: <b>${num(a)}</b> ${h(D2[0].txt)} y <b>${num(b)}</b> ${h(D2[1].txt)}${d ? `, ${num(Math.abs(d))} ${d > 0 ? 'más' : 'menos'} en la segunda fecha` : ', igual número'}.`, cuerpo: tbl(['Estado', fdia(D2[0].a), fdia(D2[1].a)], Object.keys(ROT).map(k => [ROT[k], num(n(G[0], k)), num(n(G[1], k))])), valor: Math.max(a, b), filas: 6, destino: ir('prox', { fecha: deFecha(D2[0].a < D2[1].a ? D2[0].a : D2[1].a, t.hoy), ...eFil(m, r.F) }) });
}
function respResumen(q, t) {
  const r = lee(q, t), m = r.m, fu = fueraDe(m, r); if (fu) return fu; const f = r.f ? r.f.a : t.hoy, base = m.DATA.personas.filter(pas(r)), g = m.byGroup(f, base), k = a => a.length ? h(lista(a.slice(0, 6).map(nom))) + (a.length > 6 ? ` y ${num(a.length - 6)} más` : '') : 'nadie', enC = g.campo.length + g.ingresa.length;
  return resp(m, { titulo: `Resumen · ${fdia(f)}`, lead: `<b>${plural(enC, 'persona', 'personas')} en campo</b>${r.F.length ? ' ' + h(r.F.map(x => x.txt).join(' ')) : ''} de ${num(base.length)}. Ingresan ${num(g.ingresa.length)} y salen ${num(g.sale.length)}.`, cuerpo: kv([['Remoto', num(g.remoto.length)], ['Descanso', num(g.descanso.length)], ['Novedades', num(g.novedad.length)]]) + tbl(['', ''], [['Ingresan', k(g.ingresa)], ['Salen', k(g.sale)], ['Novedades', k(g.novedad)]]), valor: enC, destino: ir('hoy', { fecha: deFecha(f, t.hoy), ...eFil(m, r.F) }), sugerencias: ['Resumen de mañana', 'Quién vuela esta semana', 'Camas libres por hotel'] });
}
// Extremos: quién lleva más días, quién sale primero.
function respTop(q, t) {
  const r = lee(q, t), m = r.m, hoy = t.hoy, c = r.qn, base = m.DATA.personas.filter(p => pas(r)(p) && !m.retirado(p)), nTop = +((c.match(/\b(?:los|las|top|primer[oa]s|ultim[oa]s) (\d{1,2})\b/) || [])[1] || 0) || 5, men = /\bmenos\b/.test(c); let L, un, tit, d;
  if (/\b(proxim[oa]s?|primer[oa]s?|siguientes?|antes|cuando)\b/.test(c) && r.grupo && /ingresa|sale|descanso/.test(r.grupo)) {
    const k = r.grupo === 'ingresa' ? 'ing' : 'sal'; L = base.map(p => ({ p, i: info(m, p, hoy) })).filter(x => x.i[k] && (k === 'ing' ? !x.i.tr : x.i.tr)).map(x => ({ p: x.p, v: x.i[k] })).sort((a, b) => a.v.localeCompare(b.v) || a.p.nombre.localeCompare(b.p.nombre)); tit = k === 'ing' ? 'Próximos en ingresar' : 'Próximos en salir'; const f = L.length ? L[0].v : '', em = L.filter(x => x.v === f);
    return resp(m, { titulo: tit, lead: L.length ? `El <b>${fdia(f)}</b> ${k === 'ing' ? 'ingresa' : 'sale'}${em.length > 1 ? 'n' : ''} ${em.length > 3 ? `<b>${plural(em.length, 'persona', 'personas')}</b>` : `<b>${h(lista(em.map(x => nom(x.p))))}</b>`}${r.F.length ? ' ' + h(r.F.map(x => x.txt).join(' ')) : ''}.` : 'Nadie tiene esa fecha programada.', cuerpo: tbl(['Persona', 'Especialidad y área', k === 'ing' ? 'Ingresa' : 'Sale'], L.slice(0, MAXF).map(x => [chip(nom(x.p), `dónde está ${nom(x.p)}`), h(sub(x.p)), fdia(x.v)])) + mas(L.length), valor: f, filas: em.length, destino: ir('prox', { fecha: deFecha(f || hoy, hoy), ...eFil(m, r.F) }) });
  }
  if (r.grupo === 'descanso' && !/\btrabaj/.test(c)) { L = base.map(p => ({ p, i: info(m, p, hoy) })).filter(x => x.i.g === 'descanso' || x.i.g === 'sale').map(x => ({ p: x.p, v: x.i.racha })); un = 'fuera de turno'; tit = 'Más días de descanso'; }
  else if (/\b(ha trabajado|han trabajado|trabajados|trabajo mas|trabajaron|acumulad\w*|en total|este ano)\b/.test(c) || r.f && !r.f.dia) { const a = r.f && !r.f.dia ? r.f.a : T0(m), b = r.f && !r.f.dia ? r.f.b : hoy; L = base.map(p => { const o = dias(m, p, a, b); return { p, v: /\bcampo\b/.test(c) ? o.campo : o.campo + o.remoto }; }); un = /\bcampo\b/.test(c) ? 'en campo' : 'de trabajo'; tit = `Días ${un} · ${r.f && !r.f.dia ? r.f.txt : `desde el ${fechaCorta(T0(m))}`}`; }
  else { L = base.map(p => ({ p, i: info(m, p, hoy) })).filter(x => enCampo(x.i.cd)).map(x => ({ p: x.p, v: x.i.racha, d: x.i.desde, s: x.i.sal })); un = 'seguidos en campo'; tit = `${men ? 'Menos' : 'Más'} días seguidos en campo`; d = true; }
  L.sort((a, b) => (men ? a.v - b.v : b.v - a.v) || a.p.nombre.localeCompare(b.p.nombre)); if (!L.length) return resp(m, { titulo: tit, lead: 'Nadie cumple hoy.', valor: 0, filas: 0, destino: ir('cal') });
  const v = L[0].v, em = L.filter(x => x.v === v), ver = L.slice(0, Math.max(nTop, Math.min(em.length, TOPE)));
  return resp(m, { titulo: tit, lead: `<b>${h(lista(em.slice(0, 5).map(x => nom(x.p))))}</b>${em.length > 5 ? ` y ${num(em.length - 5)} más` : ''}, con <b>${plural(v, 'día', 'días')}</b> ${un}${em.length > 1 ? ' cada quien' : ''}.`, cuerpo: tbl(['Persona', 'Especialidad y área', 'Días', ...(d ? ['Sale'] : [])], ver.map(x => [chip(nom(x.p), `dónde está ${nom(x.p)}`), h(sub(x.p)), num(x.v), ...(d ? [x.s ? fdia(x.s) : '—'] : [])])), valor: v, filas: ver.length, destino: ir('cal', { pers: ver.map(x => x.p.nombre).join('|') }), extra: { personas: em.map(x => x.p.nombre) } });
}

// === Habitaciones ======================================================================================================
function respHab(q, t) {
  const r = lee(q, t), m = r.m, hoy = t.hoy, c = r.qn; if (!m.DATA.hab) return resp(m, { titulo: 'Sin habitaciones', lead: 'El Schedule publicado no trae la hoja de habitaciones.', destino: ir('hab'), extra: { sinDatos: true } });
  const HF = m.DATA.hab.fechas, f = r.f ? r.f.a : hoy; if (r.f && (r.f.b < HF[0] || r.f.a > HF[HF.length - 1])) return resp(m, { titulo: 'Fuera de rango', lead: `La hoja de habitaciones va del <b>${fdia(HF[0])}</b> al <b>${fdia(HF[HF.length - 1])}</b>: no tengo ${h(r.f.txt)}.`, destino: ir('hab'), extra: { sinDatos: true } });
  const esHoy = f === hoy, cuando = r.f && !r.f.dia ? r.f.txt : esHoy ? 'esta noche' : `la noche del ${fdia(f)}`, hot = r.L.hotel, enH = x => !hot || x.hotel === hot, S = m.roomsAt(f).filter(enH).map(x => ({ x, ...m.roomState(x, f), libresC: 0 })); S.forEach(s => { s.libresC = Math.max(0, CAP - s.ins.length); });
  const hs = m.hotelesAll().filter(x => !hot || x === hot), eH = { fecha: deFecha(f, hoy), hotel: hot }, D = (k, e = {}) => ir('hab', { ...eH, ...e }, k ? { ficha: { tipo: 'hl', id: k } } : {}), enHot = hot ? ` en ${h(hotT(hot))}` : '', nomb = s => h(lista(s.ins.map(nom))), cn = s => habT(s.x.key);
  // Una habitación concreta.
  if (r.L.num !== null) {
    const R2 = S.filter(s => +(String(s.x.hab).match(/\d+/) || [NaN])[0] === r.L.num);
    if (!R2.length) return resp(m, { titulo: 'No existe esa habitación', lead: `No hay habitación ${num(r.L.num)}${enHot}. ${hot ? `Tiene: ${h(lista(S.map(s => propio(s.x.hab))))}.` : ''}`, valor: 0, destino: D(), extra: { sinDatos: true } });
    const una = R2.length === 1, s = R2[0], occ = s.x.occ;
    return resp(m, { titulo: una ? cn(s) : `Habitación ${r.L.num}`, lead: una ? `${frase(cuando)}: ${s.ins.length ? `<b>${nomb(s)}</b>, ${num(s.ins.length)} de ${CAP} camas` : '<b>libre</b>, nadie en campo'}.${s.cruce ? ' <b>Hay cruce.</b>' : ''}` : `Hay ${num(R2.length)} con ese número. ${R2.map(x => `<b>${h(cn(x))}</b>: ${x.ins.length ? nomb(x) : 'libre'}`).join(' · ')}.`,
      cuerpo: una ? tbl(['Asignados', 'Terna', esHoy ? 'Hoy' : fdia(f), 'Sale o regresa'], occ.map(o => { if (!o.nombre) return ['Cupo disponible', h(o.terna || '—'), '', '']; const p = m.persona(o.nombre) || o, i = info(m, p, f); return [chip(nom(p), `dónde está ${nom(p)}`), h(o.terna || '—'), h(etiq(i.cd)), i.tr ? (i.sal ? `sale ${fdia(i.sal)}` : '—') : i.ing ? `regresa ${fdia(i.ing)}` : '—']; })) : '', valor: R2.reduce((n, x) => n + x.ins.length, 0), filas: una ? occ.length : R2.length, destino: una ? { sec: 'equipo', tab: 'schedule', e: { fecha: deFecha(f, hoy) }, ficha: { tipo: 'hab', id: s.x.key } } : D(), sugerencias: una ? [`Camas libres en ${hotT(s.x.hotel)}`] : R2.slice(0, 3).map(x => `Quién duerme en la ${r.L.num} de ${hotT(x.x.hotel)}`), extra: { personas: R2.flatMap(x => x.ins.map(o => o.nombre)) } });
  }
  if (/\bcruces?\b|\bmas de (2|dos)\b|\bsobrecup\w*\b/.test(c)) {
    if (r.f && !r.f.dia) { const X = []; for (let d = r.f.a; d <= r.f.b; d = masDias(d, 1)) if (m.hIdx[d] !== undefined) m.roomsAt(d).filter(enH).forEach(x => { const s = m.roomState(x, d); if (s.cruce) X.push({ d, x, s }); }); return resp(m, { titulo: 'Cruces de habitación', lead: `${frase(r.f.txt)}: <b>${X.length ? plural(X.length, 'noche con cruce', 'noches con cruce') : 'ningún cruce'}</b>${enHot}.`, cuerpo: tbl(['Noche', 'Habitación', 'Personas'], X.slice(0, MAXF).map(y => [fdia(y.d), h(habT(y.x.key)), nomb(y.s)])) + mas(X.length), valor: X.length, filas: X.length, destino: D('', { fecha: deFecha(X.length ? X[0].d : r.f.a, hoy), hcal: true }) }); }
    const X = S.filter(s => s.cruce); return resp(m, { titulo: 'Cruces de habitación', lead: `${frase(cuando)}: <b>${X.length ? plural(X.length, 'habitación con cruce', 'habitaciones con cruce') : 'ningún cruce'}</b>${enHot}. Es cruce cuando hay más de ${CAP} personas en campo en una habitación.`, cuerpo: tbl(['Habitación', 'Personas'], X.map(s => [h(cn(s)), nomb(s)])), valor: X.length, filas: X.length, destino: D('hcru') });
  }
  if (/\btraslad\w*\b/.test(c)) return respTraslados(r, t);
  if (/\b(cupos?|ternas? incompletas?|terna)\b/.test(c)) { const X = S.map(s => ({ s, n: s.x.occ.filter(o => !o.nombre).length })).filter(x => x.n), tot = X.reduce((a, x) => a + x.n, 0); return resp(m, { titulo: 'Cupos disponibles', lead: `<b>${plural(tot, 'cupo', 'cupos')}</b> en ${plural(X.length, 'habitación', 'habitaciones')}${enHot}. Cada habitación se asigna a ${TERNA} personas que se turnan ${CAP} camas; un cupo es un puesto sin persona.`, cuerpo: tbl(['Habitación', 'Cupos', 'Asignados'], X.slice(0, MAXF).map(x => [h(cn(x.s)), num(x.n), h(x.s.x.occ.filter(o => o.nombre).map(nom).join(', ') || 'nadie')])) + mas(X.length), valor: tot, filas: X.length, destino: D('hall') }); }
  if (/\b(sin (habitacion|hotel|cuarto|cama)|no tiene(n)? (habitacion|hotel|cuarto))\b/.test(c)) { const X = m.DATA.personas.filter(p => pas(r)(p) && !m.retirado(p) && !m.habOf(p.nombre, f)), C = X.filter(p => enCampo(m.code(p, f))); return resp(m, { titulo: 'Personas sin habitación', lead: `<b>${plural(X.length, 'persona', 'personas')}</b> sin habitación asignada; ${C.length ? `<b>${num(C.length)}</b> en campo ${h(cuando)}` : `ninguna está en campo ${h(cuando)}`}.`, cuerpo: tbl(['Persona', 'Especialidad y área', esHoy ? 'Hoy' : fdia(f)], [...C, ...X.filter(p => !C.includes(p))].slice(0, MAXF).map(p => [chip(nom(p), `dónde está ${nom(p)}`), h(sub(p)), h(etiq(m.code(p, f)))])) + mas(X.length), valor: X.length, filas: X.length, destino: ir('cal', { fecha: deFecha(f, hoy), f_hotel: '(vacío)' }) }); }
  const camas = /\bcamas?\b|\bcaben?\b|\bespacio\b/.test(c), libre = camas && !/\bquien/.test(c) || /\b(libres?|disponib\w*|vaci[oa]s?|desocupad\w*|caben?|espacio|donde (puedo|se puede) (alojar|hospedar))\b/.test(c), porH = /\bhotel(es)?\b.*\b(mas|menos)\b|\bpor hotel|cada hotel|que hotel|cual hotel|hoteles\b/.test(c), quien = /\b(quien|quienes|personas?|gente|nombres|alojad\w*|hospedad\w*|duermen|companeros)\b/.test(c);
  const tab = hs.map(x => { const y = S.filter(s => s.x.hotel === x); return { x, n: y.length, occ: y.filter(s => !s.libre).length, per: y.reduce((a, s) => a + s.ins.length, 0), lib: y.reduce((a, s) => a + s.libresC, 0) }; });
  if (libre && (camas || !/\b(habitacion|habitaciones|cuartos?|piezas?)\b/.test(c))) {
    if (r.f && !r.f.dia) {
      const ds = HF.filter(d => d >= r.f.a && d <= r.f.b), X = hs.map(x => { const v = ds.map(d => m.roomsAt(d).filter(y => y.hotel === x).reduce((a, y) => a + Math.max(0, CAP - m.roomState(y, d).ins.length), 0)); return { x, min: Math.min(...v), max: Math.max(...v) }; }).sort((a, b) => b.min - a.min), tot = ds.map(d => m.roomsAt(d).filter(enH).reduce((a, y) => a + Math.max(0, CAP - m.roomState(y, d).ins.length), 0)), mn = Math.min(...tot);
      return resp(m, { titulo: `Camas libres${hot ? ' · ' + hotT(hot) : ''}`, lead: `${frase(r.f.txt)}: la noche más llena quedan <b>${plural(mn, 'cama libre', 'camas libres')}</b>${enHot} (${fdia(ds[tot.indexOf(mn)])}).`, cuerpo: tbl(['Hotel', 'Mínimo', 'Máximo'], X.map(x => [h(hotT(x.x)), num(x.min), num(x.max)])), valor: mn, filas: X.length, destino: D('', { hcal: true, fecha: deFecha(r.f.a, hoy) }) });
    }
    const tot = tab.reduce((a, x) => a + x.lib, 0), O = [...tab].sort((a, b) => b.lib - a.lib), det = hot || tab.length === 1;
    return resp(m, { titulo: `Camas libres${hot ? ' · ' + hotT(hot) : ''}`, lead: `${frase(cuando)}: <b>${plural(tot, 'cama libre', 'camas libres')}</b> de ${num(S.length * CAP)}${enHot}.`, cuerpo: det ? tbl(['Habitación', 'Libres', 'En campo'], S.map(s => [h(propio(s.x.hab)), num(s.libresC), nomb(s) || '—'])) : tbl(['Hotel', 'Camas libres', 'Habitaciones ocupadas'], O.map(x => [h(hotT(x.x)), num(x.lib), `${num(x.occ)} de ${num(x.n)}`])), valor: tot, filas: det ? S.length : O.length, destino: det ? D() : D('hlib'), sugerencias: ['Hay cruces de habitación', 'Cupos disponibles', 'Camas libres la próxima semana'] });
  }
  if (libre) { const X = S.filter(s => s.libre); return resp(m, { titulo: 'Habitaciones libres', lead: `${frase(cuando)}: <b>${plural(X.length, 'habitación libre', 'habitaciones libres')}</b> de ${num(S.length)}${enHot}.`, cuerpo: tbl(['Habitación', 'Asignados'], X.slice(0, MAXF).map(s => [h(cn(s)), h(s.x.occ.filter(o => o.nombre).map(nom).join(', ') || 'nadie')])) + mas(X.length), valor: X.length, filas: X.length, destino: D('hlib'), sugerencias: ['Camas libres por hotel'] }); }
  if (hot && !porH || quien && !porH) {
    const P = S.flatMap(s => s.ins.map(o => ({ o, s }))).filter(y => pas(r)(m.persona(y.o.nombre) || {})), occ = S.filter(s => !s.libre).length, T = r.F.map(x => x.txt).join(' ');
    return resp(m, { titulo: hot ? hotT(hot) : 'Personas alojadas', lead: `${frase(cuando)}: <b>${plural(P.length, 'persona alojada', 'personas alojadas')}</b>${T ? ` ${h(T)}` : ''}${enHot}, ${num(occ)} de ${plural(S.length, 'habitación ocupada', 'habitaciones ocupadas')}.`, cuerpo: tbl(['Persona', 'Habitación', 'Sale'], P.slice(0, MAXF).map(y => { const i = info(m, m.persona(y.o.nombre) || y.o, f); return [chip(nom(y.o), `dónde está ${nom(y.o)}`), h(hot ? propio(y.s.x.hab) : cn(y.s)), i.sal ? fdia(i.sal) : '—']; })) + mas(P.length), valor: P.length, filas: P.length, destino: D('hpers'), sugerencias: hot ? [`Camas libres en ${hotT(hot)}`] : ['Camas libres por hotel'], extra: { personas: P.map(y => y.o.nombre) } });
  }
  const asig = S.reduce((a, s) => a + s.x.occ.filter(o => o.nombre).length, 0), O = [...tab].sort((a, b) => b.per - a.per), occ = S.length - S.filter(s => s.libre).length, xm = c.match(/\bhotel(?:es)?\b.*\b(mas|menos)\b/), v = xm && (xm[1] === 'mas' ? O[0] : O[O.length - 1]);
  if (/\basignad\w*\b/.test(c)) return resp(m, { titulo: 'Personas asignadas', lead: `<b>${plural(asig, 'persona', 'personas')}</b> con habitación asignada en ${plural(S.length, 'habitación', 'habitaciones')}${enHot}.`, valor: asig, destino: D('hall') });
  return resp(m, { titulo: 'Hoteles y habitaciones', lead: `${v ? `<b>${h(hotT(v.x))}</b>, con ${plural(v.per, 'persona', 'personas')} ${h(cuando)}. ` : ''}${plural(hs.length, 'hotel', 'hoteles')} y ${plural(S.length, 'habitación', 'habitaciones')}: <b>${num(occ)} ocupadas</b> ${h(cuando)}, con ${plural(S.reduce((a, s) => a + s.ins.length, 0), 'persona', 'personas')}.`, cuerpo: tbl(['Hotel', 'Personas', 'Ocupadas', 'Camas libres'], O.map(x => [h(hotT(x.x)), num(x.per), `${num(x.occ)} de ${num(x.n)}`, num(x.lib)])), valor: /\bhotel(es)?\b/.test(c) && /\bcuantos hoteles\b/.test(c) ? hs.length : v ? v.per : quien ? S.reduce((a, s) => a + s.ins.length, 0) : /\bcuantas (habitaciones|cuartos|piezas)\b/.test(c) && !/\bocupad/.test(c) ? S.length : occ, filas: hs.length, destino: D(/\bocupad/.test(c) ? 'hocc' : ''), sugerencias: ['Camas libres por hotel', 'Hay cruces de habitación'] });
}
function respTraslados(r, t) {
  const m = r.m; let L = m.ED.mv.slice().sort((a, b) => String(b.desde).localeCompare(String(a.desde))); if (r.f) L = L.filter(x => x.desde >= r.f.a && x.desde <= r.f.b); if (r.ps.length === 1) L = L.filter(x => x.n === norm(r.ps[0].nombre));
  const sin = !enLinea() && !L.length;
  return resp(m, { titulo: 'Traslados de habitación', lead: sin ? '<b>No los puedo ver sin conexión</b>: los traslados se guardan en la base en línea.' : `<b>${L.length ? plural(L.length, 'traslado', 'traslados') : 'Ningún traslado'}</b>${r.f ? ` ${h(r.f.txt)}` : ''}.`, cuerpo: tbl(['Persona', 'De', 'A', 'Desde'], L.slice(0, MAXF).map(x => [chip(nom(x), `dónde duerme ${nom(x)}`), h(habT(x.de) || 'Sin hotel'), h(habT(x.a) || 'Sin hotel'), x.desde ? fdia(x.desde) : ''])) + mas(L.length), valor: sin ? null : L.length, filas: L.length, destino: ir('hab', {}, { ficha: { tipo: 'hl', id: 'hmov' } }), extra: sin ? { sinDatos: true } : {} });
}

// === Vuelos ===============================================================================================================
const NODO = { bog: 'BOG', bogota: 'BOG', vll: 'VLL', villavicencio: 'VLL', villavo: 'VLL', pg: 'PG', gaitan: 'PG', mor: 'MOR', oas: 'OAS' };
// Un tramo completo: «BOG-MOR», «de MOR a VLL».
const tramo = c => { const n = '(bogota|bog|villavicencio|villavo|vll|(?:puerto )?gaitan|pg|mor|oas)', x = c.match(new RegExp(`\\b${n} ?(?:-|/|a|hacia|hasta|para) ?${n}\\b`)); return x ? `${NODO[x[1].replace('puerto ', '')]}-${NODO[x[2].replace('puerto ', '')]}` : ''; };
function respVuelos(q, t) {
  const r = lee(q, t), m = r.m, hoy = t.hoy, c = r.qn, fu = fueraDe(m, r); if (fu) return fu; if (r.f && r.f.dia && r.f.a > hoy && RE.cuenta.test(c) && /\b(en|dentro de) \w+ (semanas?|dias)\b/.test(c)) r.f = { a: hoy, b: masDias(r.f.a, -1), txt: `próximos ${plural(diasEntre(hoy, r.f.a), 'día', 'días')} (${rang(hoy, masDias(r.f.a, -1))})` };
  const rf = r.f || { a: hoy, b: masDias(hoy, 13), txt: `los próximos 14 días (${rang(hoy, masDias(hoy, 13))})` }, d1 = rf.a, d2 = rf.b, F = r.F, txtF = F.map(x => x.txt).join(' ');
  if (/\b(editad[oa]s?|cambiad[oa]s?|modificad[oa]s?|formulario|movimientos? de viaje)\b/.test(c)) {
    const V = Object.values(m.vuMap()).sort((a, b) => String(a.f || (a.src && a.src.f)).localeCompare(String(b.f || (b.src && b.src.f)))); return resp(m, { titulo: 'Viajes editados', lead: `<b>${V.length ? plural(V.length, 'viaje', 'viajes') : 'Ningún viaje'}</b> cambiado${V.length === 1 ? '' : 's'} en el formulario.`, cuerpo: tbl(['Persona', 'Según el Schedule', 'Cómo viaja'], V.slice(0, MAXF).map(o => { const [a, b] = m.vuTxt(o); return [chip(nom(o), `cuándo vuela ${nom(o)}`), h(a), h(b) + (m.vuOK(o) ? '' : ' · sin efecto')]; })) + mas(V.length), valor: V.length, filas: V.length, destino: ir('avi') });
  }
  const tierra = /\b(por tierra|terrestre|en carro|en bus|en camioneta)\b/.test(c), aire = /\b(en avion|por avion|aereo)\b/.test(c), sen = /\b(ingres\w*|entra(n|da|das)?|suben?|llegan?|hacia campo|a campo|de ida)\b/.test(c) ? 'in' : /\b(salen?|salidas?|bajan?|desde campo|regresan a casa|de regreso)\b/.test(c) ? 'out' : '', sinR = /\b(sin|no tienen?) (ruta|vuelo)\b/.test(c), tr = tramo(c), ciu = tr ? null : r.ciudad;
  const desde = ciu && new RegExp(`\\b(de|desde) (la )?(ciudad de )?${ciu[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}`).test(c), hacia = ciu && new RegExp(`\\b(a|hacia|para) ${ciu[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()}`).test(c);
  const T = viajes(m).filter(x => x.f >= d1 && x.f <= d2 && F.every(y => y.test(x.p)) && (!sen || x.t === sen) && (sinR ? !x.h : !!x.h) && (!tierra || vTierra(x.h)) && (!aire || !vTierra(x.h)) && (!tr || x.h === tr) && (!ciu || (hacia ? x.h.endsWith('-' + ciu[0]) : desde ? x.h.startsWith(ciu[0] + '-') : x.h.split('-').includes(ciu[0]))));
  const off = VS().off || {}, V = sinR ? T : T.filter(x => !off[x.key]), qt = T.length - V.length, pax = new Set(V.map(x => x.p.nombre)).size, nIn = V.filter(x => x.t === 'in').length, mod = `${tierra ? ' por tierra' : aire ? ' en avión' : ''}${sen === 'in' ? ' de ingreso' : sen === 'out' ? ' de salida' : ''}${tr ? ` ${tr.replace('-', ' → ')}` : ''}${ciu ? ` ${hacia ? 'hacia' : desde ? 'desde' : 'por'} ${ciu[2]}` : ''}`;
  const e = { vf: sen, vnoin: false, vnoout: false }, dest = irVue(d1, diasEntre(d1, d2) > 119 ? masDias(d1, 119) : d2, e);
  if (/\bpor ruta|cada ruta|rutas\b/.test(c) || /\bpor dia|cada dia|que dia\b/.test(c)) {
    const pd = !/\brutas?\b/.test(c), G = cuentaPor(V, x => pd ? x.f : x.h), xm = /\b(mas|mayor)\b/.test(c); if (pd && !xm) G.sort((a, b) => a[0].localeCompare(b[0])); return resp(m, { titulo: `Viajes por ${pd ? 'día' : 'ruta'}`, lead: `${frase(rf.txt)}: <b>${plural(V.length, 'viaje', 'viajes')}</b>${h(mod)}${xm && G.length ? `; el mayor es ${pd ? fdia(G[0][0]) : h(rutaT(G[0][0]))}, con ${num(G[0][1])}` : ''}.`, cuerpo: tbl([pd ? 'Día' : 'Ruta', 'Pasajeros'], G.map(([a, n]) => [pd ? fdia(a) : h(rutaT(a)), num(n)])), valor: V.length, filas: G.length, destino: dest });
  }
  if (sinR) return resp(m, { titulo: 'Sin ruta de vuelo', lead: `${frase(rf.txt)}: <b>${plural(V.length, 'ingreso o salida', 'ingresos o salidas')}</b> de personas cuya ruta no es de vuelo. No entran en la solicitud.`, cuerpo: tbl(['Persona', 'Fecha', 'Ruta de su ficha'], V.slice(0, MAXF).map(x => [chip(nom(x.p), `dónde está ${nom(x.p)}`), `${fdia(x.f)} · ${x.t === 'in' ? 'ingreso' : 'salida'}`, h(x.p.ruta || 'Sin ruta')])) + mas(V.length), valor: V.length, filas: V.length, destino: dest });
  const sr = viajes(m).filter(x => !x.h && x.f >= d1 && x.f <= d2 && F.every(y => y.test(x.p)) && (!sen || x.t === sen)).length, prox = V.length ? null : viajes(m).find(x => x.h && x.f > d2 && F.every(y => y.test(x.p)) && (!sen || x.t === sen));
  return resp(m, { titulo: `Viajes${mod}${txtF ? ' · ' + txtF : ''}`, lead: V.length ? `${frase(rf.txt)}: <b>${plural(pax, 'pasajero', 'pasajeros')}</b> en ${plural(V.length, 'viaje', 'viajes')}${sen ? '' : ` (${num(nIn)} de ingreso y ${num(V.length - nIn)} de salida)`}.${qt ? ` ${plural(qt, 'desmarcado', 'desmarcados')} de la solicitud en este computador.` : ''}${sr ? ` Además, ${plural(sr, 'persona se mueve', 'personas se mueven')} sin ruta de vuelo.` : ''}` : `${frase(rf.txt)}: <b>nadie viaja</b>${h(mod)}${txtF ? ` ${h(txtF)}` : ''}.${prox ? ` El siguiente viaje es el ${fdia(prox.f)}.` : ''}`,
    cuerpo: tbl(['Pasajero', 'Fecha', 'Ruta'], V.slice(0, MAXF).map(x => [chip(nom(x.p), `cuándo vuela ${nom(x.p)}`), fdia(x.f), h(rutaT(x.h)) + (x.ed ? ' · editado' : '')])) + mas(V.length), valor: /\bviajes|vuelos\b/.test(c) && RE.cuenta.test(c) ? V.length : pax, filas: V.length, destino: dest, sugerencias: ['Pasajeros por ruta', 'Quién viaja por tierra', 'Quién no tiene ruta de vuelo'], extra: { personas: [...new Set(V.map(x => x.p.nombre))], viajes: V.length } });
}

// === Movimientos y avisos =================================================================================================
const hora = ts => { const d = new Date(ts); return isNaN(d) ? '' : `${d.getDate()} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const local = ts => { const d = new Date(ts); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function respMovimientos(r, t, p) {
  const m = r.m, c = r.qn; let L = m.ED.log; const tipo = /\b(habitacion(es)?|hotel(es)?|cuartos?|traslad\w*)\b/.test(c) ? ['de habitación', l => l.tipo === 'Habitación' || l.tipo === 'Hotel'] : /\b(vuelos?|viajes?)\b/.test(c) ? ['de viaje', l => l.tipo === 'Vuelo'] : /\bturnos?\b/.test(c) ? ['de turno', l => l.tipo === 'Turno'] : /\bpersonas? nuevas?|agregad\w*|ingresos nuevos\b/.test(c) ? ['de personas', l => l.tipo === 'Persona'] : null;
  if (tipo) L = L.filter(tipo[1]); if (p) L = L.filter(l => l.txt.includes(p.nombre)); if (r.f) L = L.filter(l => { const d = local(l.ts); return d >= r.f.a && d <= r.f.b; });
  if (!enLinea() && !m.ED.log.length) { const V = Object.keys(m.vuMap()).length; return resp(m, { titulo: 'Movimientos del Schedule', lead: `<b>No los puedo ver sin conexión</b>: los cambios se guardan en la base en línea. La versión publicada trae solo ${plural(V, 'viaje editado', 'viajes editados')}.`, valor: null, destino: ir('avi'), sugerencias: ['Viajes editados', 'De cuándo es el Schedule'], extra: { sinDatos: true } }); }
  const u = L[0], quien = /\bquien\b/.test(c) && !p;
  return resp(m, { titulo: `Movimientos${tipo ? ' ' + tipo[0] : ''}${p ? ' · ' + nom(p) : ''}`, lead: L.length ? `<b>${plural(L.length, 'movimiento', 'movimientos')}</b>${r.f ? ` ${h(r.f.txt)}` : ''}. El más reciente: ${hora(u.ts)}, por ${h(u.por || 'sin nombre')}.${quien ? ` Los hicieron: ${h(lista(cuentaPor(L, l => l.por || 'sin nombre').slice(0, 5).map(([a, n]) => `${a} (${n})`)))}.` : ''}` : `<b>Ningún movimiento</b>${r.f ? ` ${h(r.f.txt)}` : ''}${p ? ` de ${h(nom(p))}` : ''}.`, cuerpo: tbl(['Cuándo', 'Quién', 'Qué cambió'], L.slice(0, MAXF).map(l => [hora(l.ts), h(l.por), `${h(l.tipo)} · ${h(tapa(l.txt).slice(0, 180))}`])) + mas(L.length), valor: L.length, filas: L.length, destino: ir('avi') });
}

// === Qué significa, cómo se calcula, cómo se hace =============================================================================
const TERMINOS = [
  [/\b12 ?x ?9\b/, 'Turno 12x9', () => 'Ciclo de 21 días: el día 1 ingresa (E), del 2 al 12 trabaja en campo (T), el 13 sale (DS) y del 14 al 21 descansa (D).', 'cal'],
  [/\bternas?\b/, 'Terna', () => `Las ${TERNA} personas asignadas a una misma habitación, que se turnan sus ${CAP} camas. Si hay menos de ${TERNA}, aparece un cupo disponible.`, 'hab'],
  [/\bcruces?\b/, 'Cruce', () => `Más de ${CAP} personas en campo la misma noche en una habitación de ${CAP} camas.`, 'hab'],
  [/\bcupos?\b/, 'Cupo disponible', () => `${TERNA} menos las personas asignadas a la habitación (y las reservas de habitación alterna).`, 'hab'],
  [/\b(habitacion )?altern[oa]\b/, 'Habitación alterna', () => `Si la habitación de la persona ya tiene ${CAP} en cama esa noche y la alterna tiene menos de ${CAP}, duerme en la alterna. Un traslado hecho en la plataforma manda sobre esta regla.`, 'hab'],
  [/\bcapacidad\b/, 'Capacidad', () => `Cada habitación tiene ${CAP} camas y se asigna a ${TERNA} personas que se turnan.`, 'hab'],
  [/\b(ya salio|retirad[oa]s?)\b/, 'Ya salió', () => 'Persona sin ningún código desde hoy hasta el final del Schedule.', 'cal'],
  [/\b(en campo)\b/, 'En campo', () => 'Quienes tienen código T, RUB o E ese día. Incluye a los que ingresan.', 'hoy'],
  [/\bnovedad(es)?\b/, 'Novedades', () => 'Vacaciones (V), compensatorio (C), calamidad (CD), licencia (L), incapacidad (I), novedad (M), no reporta (NR), día de la familia (DF) y cualquier código que no esté en la lista.', 'hoy'],
  [/\b(ocupad[oa]s?|alojad[oa]s?)\b/, 'Ocupadas y alojadas', () => 'Una habitación está ocupada si al menos una persona asignada está en campo esa noche. Alojadas son todas esas personas. Manda el calendario de turnos, no la hoja de habitaciones.', 'hab'],
  [/\b(vuelos?|viajes?|ruta de vuelo|solicitud)\b/, 'Vuelos', () => 'Cada persona viaja el día de su E (ingreso) y el de su DS o RS (salida), por la ruta de su ficha: «A - Mor - C» entra A → MOR y sale MOR → C. Si el extremo es PG, va por tierra: PG → OAS y OAS → PG. Un viaje cambiado en el formulario reemplaza al del Schedule.', 'vue'],
  [/\b(oas|pg)\b/, 'PG y OAS', () => 'Son los extremos de la ruta por tierra: PG → OAS para ingresar y OAS → PG para salir.', 'vue'],
  [/\bcambio de turno\b/, 'Cambio de turno (S)', () => 'Día de cambio de turno. Cuenta entre los que salen, pero no genera viaje.', 'cal'],
];
const HACE = [
  [/\b(usuario|sesion)\b/, 'cambiar de usuario', 'En el encabezado del Schedule, el botón «Cambiar usuario» cierra la sesión en este computador.', 'cal', false],
  [/\bvist[oa]s?\b/, 'marcar los movimientos como vistos', 'En Avisos y movimientos, pulse «Marcar como vistos».', 'avi', false],
  [/\b(restaur|deshac|deshag|original)/, 'volver al turno original', 'Active «Modo edición», pulse la casilla en Calendario y elija «Restaurar el original».', 'cal'],
  [/\bmodo (de )?edicion\b/, 'editar', 'En el encabezado del Schedule, pulse «Modo edición». Necesita un usuario con ese permiso.', 'cal', false],
  [/\b(vuel|viaj)/, 'cambiar un viaje', 'En Vuelos, pulse «Movimiento de viaje» o la llave del pasajero. El calendario de turnos no cambia.', 'vue'],
  [/\b(habitacion|hotel|cuarto|cama|traslad|mude|mueva)/, 'cambiar una habitación', 'Active «Modo edición»: en Habitaciones, la flecha traslada a una persona, «+» asigna y los botones de la habitación la cambian o la quitan. «Nueva habitación u hotel» y «Renombrar hotel» están arriba.', 'hab'],
  [/\b(movimientos?|cambios)\b/, 'borrar movimientos', 'Solo el administrador, en «Modo edición», desde Avisos y movimientos.', 'avi'],
  [/\b(agreg|anad|nueva persona|cree|inclu)/, 'agregar una persona', 'Active «Modo edición» y pulse «Agregar persona» en Calendario. La programación 12x9 o remota se llena sola.', 'cal'],
  [/./, 'cambiar un turno', 'Active «Modo edición» y, en Calendario, pulse la casilla del día; arrastrando se cambian varios días o personas a la vez.', 'cal'],
];
const VERBO = /\b(cambie(n)?|cambiar(le|lo)?|cambiele|cambio (el|un|la)|traslade(n)?|trasladar(lo)?|mueva(n)?|muevalo|mover(lo)?|agregue(n)?|agregar(le)?|agrego|anada|anadir|asigne(n)?|asignar(le)?|asigno|borre(n)?|borrar|borro|elimine(n)?|eliminar|renombre|renombrar|registre|registrar|programe(n)?|programar|pongale|ponga a|pongalo|marque|edite|editar|edito|modifique|modificar|cancele|cancelar|saque|quite(n)?|quitar(le|lo)?|marcar|restaure|restaurar|deshaga|deshacer|como (lo |la |le )?(traslado|mudo|cambio|muevo|quito|saco|deshago|restauro|marco)|modo (de )?edicion)\b/;

// «Cuándo ingresa hitachi»: habla como de una persona, o de un grupo («la gente de hitachi»), pero ese nombre no es de nadie del Schedule.
// Entonces ninguna regla de personas puntúa y responde el tablero que sí lo conozca.
const HECHO = 'esta|anda|estara|estuvo|estaba|duerme|sale|salio|saldra|sube|subio|baja|bajo|vuela|viaja|regresa|vuelve|ingresa|ingreso|ingresara|entra|entro|llega|llego|llegara|descansa|comparte|lleva|trabaja|entrada|salida|llegada|subida|bajada|regreso|vuelo|viaje|turno';
const EMPRESA = /\b(s ?\.? ?a ?\.? ?s|s[ .]a|sas|ltda|cia|e\.?s\.?p|services?|energy|group)\b/;
const TRAS = new RegExp(`(?:\\b(?:${HECHO})n?|\\b(?:gente|personal|personas?|tecnicos?|ingenieros?) (?:de|del)|^(?:y )?(?:cuando|donde)|\\bquien (?:reemplaza|cubre|releva) a) (.+)$`);
const ajena = w => /^(ecopetrol|ecp)$/.test(w) || w.length > 1 && !/^\d+$/.test(w) && !VACIAS.has(w) && !VOC.has(w) && !DISC.some(x => x[2].test(w)) && !AREA.some(x => x[1].test(w)) && !CIUDAD.some(x => x[1].test(w)) && !NOV.some(x => x[1].test(w)) && !Object.values(RE).some(x => x.test(w)) && !GENTE.test(w) && !/^(t1a|sr|sra|ing|don|ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|lun|mie|jue|vie|sab|dom|navidad|nochebuena|ayer|antier|anteayer|ahorita|entrante|quincena|dl|cs|rb|mor|oas)$/.test(w);
const deOtro = r => {
  if (EMPRESA.test(r.qn) && !r.sch) return true; if (r.n || r.L.hotel || r.L.num !== null) return false;
  const x = r.L.resto.match(TRAS); return !!x && x[1].split(/ (?:para|en|hasta|desde|durante|por|segun|que|si|cuando) /)[0].split(/[\s/|.-]+/).some(ajena);
};
const DE_PERSONAS = new Set(['sch-lista', 'sch-hab', 'sch-vuelos', 'sch-top', 'sch-resumen', 'sch-persona', 'sch-dos']);

const especiales = [
  { id: 'sch-privado', puntaje: (qn, t) => { const q = t.q ?? qn, r = lee(q, t); return privado(llano(q), r.exacta) ? .99 : 0; },
    responde: (q, t) => { const r = lee(q, t), p = r.ps.length === 1 && r.exacta ? r.ps[0] : null, que = privado(llano(q), r.exacta) || 'datos personales'; return respPrivado(que, fuente(r.m), p ? fichaP(p, t.hoy, t.hoy) : RE.vue.test(r.qn) ? irVue(t.hoy, masDias(t.hoy, 13)) : ir('cal'), p ? [`Dónde está ${nom(p)}`, `Cuándo sale ${nom(p)}`] : ['Quién está en campo hoy', 'Quién vuela esta semana']); } },

  { id: 'sch-escribe', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); if (!VERBO.test(llano(t.q ?? qn)) || /\b(filtros?|modo (oscuro|claro)|tema)\b/.test(r.qn) || r.ajeno && !r.n) return 0; if (/\b(quien|cuando|cuantos|que) \w* ?cambi/.test(r.qn)) return 0; const tema = /\b(turnos?|personas?|habitacion|hotel|cuarto|viajes?|vuelos?|movimientos?|schedule|dias?|descanso|codigo|casilla|modo (de )?edicion)\b/.test(r.qn); return tema ? (r.n || r.sch || /\b(turnos?|habitacion|hotel|viaje|vuelo|traslad\w*|vistos|modo (de )?edicion)\b/.test(r.qn) ? .985 : .8) : r.exacta ? .7 : 0; },
    responde: (q, t) => { const r = lee(q, t), [, que, como, tab, reg] = HACE.find(([re]) => re.test(r.qn)), p = r.ps.length === 1 ? r.ps[0] : null, f = r.f ? r.f.a : t.hoy, m = r.m;
      return resp(m, { titulo: 'Eso se hace en el Schedule', lead: `No hago cambios desde aquí. Para <b>${que}</b>: ${como}${reg === false ? '' : ' Queda registrado con su nombre en Movimientos.'}`, destino: tab === 'vue' ? irVue(t.hoy, masDias(t.hoy, 13), p ? { vq: p.nombre } : {}) : ir(tab, { fecha: deFecha(f, t.hoy), ...(p && tab === 'cal' ? { pers: p.nombre } : {}) }), extra: { escribe: true } }); } },

  { id: 'sch-termino', puntaje: (qn, t) => { const q = t.q ?? qn, r = lee(q, t), c = r.qn; if (/\bcapacidad\b/.test(c) && /\b(habitacion(es)?|cuartos?|hoteles)\b/.test(c) && !r.L.hotel && r.L.num === null) return .98; if (/\bcodigos\b/.test(c) && /\b(turnos?|schedule|calendario)\b/.test(c) && !r.gente) return .97; if (!/\b(que (es|son|significa\w*|quiere decir)|significado|como (se )?(calcula\w*|sabe|funciona\w*|cuenta\w*|define)|por que|codigos?|leyenda|explique)\b/.test(c)) return 0; const cod = codigoDe(q, c); if (cod) return r.sch || /\b(turno|calendario|codigo)\b/.test(c) ? .97 : cod.length > 1 ? .9 : .8; if (/\b(que|cuales) (son los )?codigos\b|\bleyenda\b|\blos codigos\b/.test(c)) return .93; return /\b(quien|donde|cuando)\b/.test(c) ? 0 : TERMINOS.some(([re]) => re.test(c)) && !r.ajeno && !r.n ? (/\b(que (es|son|significa\w*|quiere decir)|como (se )?(calcula\w*|sabe|cuenta\w*|define))\b/.test(c) ? .98 : .9) : 0; },
    responde: (q, t) => { const r = lee(q, t), m = r.m, cod = codigoDe(q, r.qn), hoy = t.hoy;
      if (cod) { const n = m.DATA.personas.filter(p => m.code(p, hoy) === cod), g = CODES[cod].g; return resp(m, { titulo: `Código ${cod}`, lead: `<b>${h(CODES[cod].l)}</b>. Cuenta en «${h({ campo: 'En campo', ingresa: 'Ingresan', sale: 'Salen', remoto: 'Trabajo remoto', descanso: 'En descanso', novedad: 'Novedades' }[g])}». Hoy lo tiene${n.length === 1 ? '' : 'n'} ${plural(n.length, 'persona', 'personas')}.${/^(E|DS|RS)$/.test(cod) ? ' Genera un viaje ese día.' : ''}`, valor: n.length, destino: ir('cal'), sugerencias: ['Qué códigos tiene el Schedule'] }); }
      const x = TERMINOS.find(([re]) => re.test(r.qn)); if (x && !/\bcodigos\b|\bleyenda\b/.test(r.qn)) return resp(m, { titulo: x[1], lead: h(x[2]()), destino: x[3] === 'vue' ? irVue(hoy, masDias(hoy, 13)) : ir(x[3]) });
      return resp(m, { titulo: 'Códigos del Schedule', lead: `Son <b>${num(Object.keys(CODES).length)}</b>.`, cuerpo: tbl(['Código', 'Significa', 'Hoy'], Object.entries(CODES).map(([k, o]) => [`<b>${k}</b>`, h(o.l), num(m.DATA.personas.filter(p => m.code(p, hoy) === k).length)])), valor: Object.keys(CODES).length, filas: Object.keys(CODES).length, destino: ir('cal') }); } },

  // Con el Schedule abierto, el centro de costo se niega aquí mismo: el apellido «Acosta» se parece a «costo».
  { id: 'sch-costo', puntaje: (qn, t) => t.abierto === 'schedule' && /\bcentros? de costos?\b/.test(llano(t.q ?? qn)) ? .99 : 0,
    responde: (q, t) => { const m = M(t.D), G = cuentaPor(m.DATA.personas, p => areaT(p.area) || 'Sin área'); return resp(m, { titulo: 'No tengo el centro de costo', lead: 'Ni el Schedule ni el organigrama lo publican. Lo más cercano es el área.', cuerpo: tbl(['Área', 'Personas'], G.map(([a, n]) => [h(a), num(n)])), destino: ir('cal'), sugerencias: ['Cuántas personas hay en campo por área'], extra: { sinDatos: true } }); } },

  { id: 'sch-yasalio', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; return !r.exacta && !r.ajeno && !/\b(que (es|significa)|significa)\b/.test(c) && /\b(ya no (esta|estan|sigue|siguen|trabaja\w*)|ya (salio|salieron|se fue|se fueron)|retirad[oa]s?|se retir\w*|sin turnos)\b/.test(c) && /\b(proyecto|schedule|contrato|equipo|retir\w*|sin turnos)\b/.test(c) ? .985 : 0; },
    responde: (q, t) => { const r = lee(q, t), m = r.m, X = m.DATA.personas.filter(p => pas(r)(p) && m.retirado(p)).map(p => ({ p, u: [...m.DATA.fechas].reverse().find(f => m.code(p, f)) || '' })).sort((a, b) => b.u.localeCompare(a.u)); return resp(m, { titulo: 'Ya no tienen turnos', lead: `<b>${X.length ? plural(X.length, 'persona', 'personas') : 'Nadie'}</b> del Schedule ${X.length > 1 ? 'están' : 'está'} sin turnos desde hoy. El Schedule no dice el motivo.`, cuerpo: tbl(['Persona', 'Especialidad y área', 'Último día con turno'], X.slice(0, MAXF).map(x => [chip(nom(x.p), `dónde está ${nom(x.p)}`), h(sub(x.p)), x.u ? fdia(x.u) : '—'])) + mas(X.length), valor: X.length, filas: X.length, destino: ir('cal', X.length ? { pers: X.map(x => x.p.nombre).join('|') } : {}) }); } },

  { id: 'sch-corte', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (r.n && r.exacta) return 0; return r.sch && /\b(de cuando|fecha|corte|actualizad\w*|generado|vigente|hasta cuando|que periodo|va hasta|en linea|conexion|conectado|ultima version|desde cuando|al dia)\b/.test(c) && !RE.mov.test(c) ? .97 : r.sch && /\b(cuant[oa]s personas|que (es|tiene|muestra))\b/.test(c) && !r.grupo && !r.F.length && !r.f ? .92 : 0; },
    responde: (q, t) => { const m = M(t.D), g = generado(m), vivos = m.DATA.personas.filter(p => !m.retirado(p)).length; return resp(m, { titulo: 'Schedule', lead: `Generado el <b>${h(g.txt)}</b>${enLinea() ? `, con los cambios en línea al momento (${plural(m.ED.log.length, 'movimiento', 'movimientos')})` : ''}. Tiene <b>${plural(m.DATA.personas.length, 'persona', 'personas')}</b> (${num(vivos)} con turnos desde hoy) y va del ${fdia(T0(m))} al ${fdia(T1(m))}.${m.DATA.hab ? ` Habitaciones: del ${fdia(m.DATA.hab.fechas[0])} al ${fdia(m.DATA.hab.fechas[m.DATA.hab.fechas.length - 1])}.` : ''}`, valor: m.DATA.personas.length, destino: ir('cal') }); } },

  { id: 'sch-avisos', puntaje: (qn, t) => { const c = lee(t.q ?? qn, t).qn; return /\bavisos?\b/.test(c) && /\b(hora|proximo|programad\w*|schedule|sonido|suena\w*|hoy|cuando|cuales|horarios?|timbre)\b/.test(c) ? .93 : /\breporte diario\b/.test(c) ? .75 : 0; },
    responde: (q, t) => { const m = M(t.D), A = times(), x = proximoAviso(), av = avisosHoy(); return resp(m, { titulo: 'Avisos del Schedule', lead: `${x === 'apagado' ? 'Los avisos con sonido están <b>apagados</b> en este computador.' : `El próximo aviso es <b>${x === 'mañana' ? 'mañana' : 'a las ' + h(x)}</b>.`} ${av.length ? `Hoy se ha${av.length > 1 ? 'n' : ''} dado ${num(av.length)}.` : 'Hoy no se ha dado ninguno.'} Suenan con el tablero abierto.`, cuerpo: tbl(['Hora', 'Aviso', 'Estado'], A.map(a => [h(a.t), h(a.n), a.on ? 'Activo' : 'Inactivo'])), valor: A.filter(a => a.on).length, filas: A.length, destino: ir('avi') }); } },

  { id: 'sch-exporta', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; return /\b(exporte|exportar|descargue|descargar|baje|excel|csv|json|genere)\b/.test(c) && (r.sch || /\b(solicitud|vuelos?|turnos|hoteles|json)\b/.test(c)) && !r.ajeno ? .98 : 0; },
    responde: (q, t) => { const m = M(t.D), v = /\b(solicitud|vuelos?)\b/.test(llano(q)), j = /\b(json|cambios|movimientos)\b/.test(llano(q)); return resp(m, { titulo: v ? 'Excel de solicitud de vuelo' : j ? 'Copia de los cambios' : 'Exportar el Schedule', lead: v ? 'En Vuelos, elija las fechas y pulse <b>Excel de solicitud</b>. Pide su clave, porque lleva datos personales que aquí no se muestran.' : j ? 'En Avisos y movimientos, pulse <b>Descargar cambios (.json)</b>.' : 'Arriba a la derecha están <b>Excel</b> (calendario y hoteles) y <b>CSV</b> (calendario), con todos los cambios y todas las personas.', destino: v ? irVue(t.hoy, masDias(t.hoy, 13)) : ir(j ? 'avi' : 'cal') }); } },

  { id: 'sch-dos', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); return r.n && r.exacta && r.n.grupos.length > 1 && !r.ajeno && (r.f || r.grupo || /\b(coincid\w*|junt[oa]s|compar\w*|ambos|los dos|diferencia|vs|contra|cuando|se ven|estan|mismo)\b/.test(r.qn) || r.n.cand.length === r.n.usadas.length) ? .97 : 0; }, responde: respDos },

  // Una persona: dónde está, cuándo sale o ingresa, cuarto, días, viajes, relevo, movimientos.
  { id: 'sch-persona', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), k = certeza(r); if (!k) return 0; const c = r.qn, pide = r.grupo || r.nov || RE.hab.test(c) || RE.vue.test(c) || RE.ree.test(c) || RE.dias.test(c) || RE.mov.test(c) || /\b(donde|cuando|esta|estara|estuvo|estaba|anda|turnos?|schedule|calendario|programacion|rotacion|ciclos?|ruta|falta|localiza\w*|ubica\w*)\b/.test(c), quien = /\b(quien es|que hace|a que se dedica)\b/.test(c), dato = /\b(cargo|especialidad|area)\b/.test(c);
      if (RE.hab.test(c) && r.L.num !== null) return .5; return k * (quien ? .8 : pide || r.f ? .96 : dato ? .85 : r.n.cand.length === r.n.usadas.length ? .88 : .5); }, responde: respPersona },

  { id: 'sch-movs', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (!RE.mov.test(c) || r.ajeno || /\bcambio de turno\b/.test(c) && !/\bcambios\b/.test(c)) return 0; if (RE.vue.test(c) && /\b(editad|cambiad|modificad|movimientos? de viaje)/.test(c)) return .3; return r.sch || /\b(turnos?|habitacion(es)?|hotel(es)?|traslad\w*)\b/.test(c) ? .95 : /\bmovimientos?\b/.test(c) ? .7 : /\b(ultimos|recientes|que cambio)\b/.test(c) ? .5 : .2; },
    responde: (q, t) => { const r = lee(q, t); return /\btraslad\w*\b/.test(r.qn) ? respTraslados(r, t) : respMovimientos(r, t, null); } },

  { id: 'sch-vuelos', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (!RE.vue.test(c) || r.ajeno && !r.gente) return 0; return r.exacta && r.n.grupos.length === 1 ? .6 : r.gente || r.f || RE.cuenta.test(c) || /\b(vuelos?|vuelan?|pasajeros?|viajes|viajan)\b/.test(c) ? .97 : .7; }, responde: respVuelos },

  { id: 'sch-hab', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (r.ajeno && !r.L.hotel) return 0; if (/\bcupos?\b/.test(c) && !/\b(habitacion|hotel|terna|cuarto|hay|libres?|disponibles?)\b/.test(c)) return .4; const claro = /\b(habitacion(es)?|cuartos?|hotel(es)?|piezas?|camas?|duerm\w*|aloja\w*|hospeda\w*|ternas?|cupos?|cruces?)\b/.test(c); if (!RE.hab.test(c) && !r.L.hotel) return 0; if (r.exacta && r.L.num === null && certeza(r)) return .5; const est = r.L.hotel && r.grupo && r.grupo !== 'encampo' && !/\b(camas?|duerm\w*|libres?)\b/.test(c); return est ? .85 : claro || r.L.hotel ? .95 : .5; }, responde: (q, t) => { const x = respHab(q, t); if (/\bcalendario\b/.test(llano(q)) && x.destino && x.destino.e && x.destino.e.tab === 'hab') { x.destino.e.hcal = true; delete x.destino.ficha; } return x; } },

  { id: 'sch-top', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (r.ajeno || r.exacta && certeza(r)) return 0; if (/\b(quien|quienes|personas?|top|los|las)\b.*\b(mas|menos) (dias|tiempo)\b|\b(mas|menos) dias (lleva|seguidos|en campo|ha|han)\b/.test(c) && /\b(dias|tiempo)\b/.test(c) && (RE.cam.test(c) || RE.des.test(c) || /\b(lleva\w*|trabaj\w*|seguidos|turno|schedule)\b/.test(c))) return .97; return /\b(proxim[oa]s? en|primer[oa]s? en|siguientes? en|quien(es)? (es|son) (el|la|los) (proxim|primer|siguient)\w*|quien (sale|baja|entra|sube|ingresa|regresa) (primero|antes))\b/.test(c) && r.grupo ? .96 : 0; }, responde: respTop },

  { id: 'sch-resumen', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn; if (r.ajeno || r.exacta) return 0; return /\b(resumen|como (esta|estamos|va|estan|amanec\w*)|panorama|novedades y movimientos|estado)\b/.test(c) && (r.sch || /\b(personal|gente|equipo en campo|del dia|turnos?|campo)\b/.test(c)) ? .9 : /^(schedule|hoy en campo|resumen de (hoy|manana))$/.test(c) ? .85 : 0; }, responde: respResumen },

  { id: 'sch-lista', puntaje: (qn, t) => {
      const r = lee(t.q ?? qn, t), c = r.qn; if ((r.exacta || !r.gente) && certeza(r)) return .2; const est = r.grupo || r.nov, cu = RE.cuenta.test(c), por = POR.some(([, , re]) => re.test(c));
      if (r.ajeno && !(r.gente && est)) return 0; if (/\bentregas?|pedidos?|llegadas? de\b/.test(c)) return 0;
      const fuerte = r.nov || RE.cam.test(c) || RE.des.test(c) || RE.rem.test(c) || /\b(ingresan?|suben?|bajan?)\b/.test(c) || /\bnovedades\b/.test(c);
      if (r.gente && est) return .95; if (r.gente && r.f) return .9; if (cu && fuerte) return .94; if (fuerte && (r.f || r.F.length || por || r.sch)) return .92; if (est && (r.f || cu) && !r.ajeno) return /\blleg/.test(c) ? .4 : .8; if (r.sch && (r.F.length || por || cu)) return .85; if (r.gente && (r.F.length || por)) return .7; if (fuerte && c.split(' ').length <= 4) return .8; if (r.F.length && (/\bdonde estan\b/.test(c) || r.F.some(x => x.k === 'turno') && c.split(' ').length <= 3) && !r.ajeno) return .8; return r.gente && cu ? .6 : 0; },
    responde: (q, t) => { const D2 = dosFechas(llano(q), t.hoy); return D2 ? respDosFechas(q, t, D2) : AMBOS(llano(q)) ? respAmbos(q, t) : (r => /^(y )?cuando\b/.test(r.qn) && !r.f && !RE.cuenta.test(r.qn) && /^(ingresa|sale)$/.test(r.grupo || '') && !/\b(mas|menos|mayor|menor|maximo|minimo|pico)\b/.test(r.qn))(lee(q, t)) ? respTop(q, t) : respLista(q, t); } },
];
// Un código escrito en mayúsculas («qué es DS») o nombrado como código.
function codigoDe(q, qn) { const m = String(q).match(/\b(RUB|DS|RS|CD|NR|DF)\b/) || String(q).match(/(?:c[oó]digo|letra|sigla|una?|la|el|es|significa) ["«“']?([TERDSVCLIM])["»”']?(?=\s|$|[?.,])/); if (m && CODES[m[1]]) return m[1]; const x = qn.match(/\b(?:codigo|letra|sigla|significa) (?:la |el |un |una )?(rub|ds|rs|cd|nr|df|[terdsvclim])\b/) || qn.match(/^que es (rub|ds|rs|nr|df)$/); return x ? x[1].toUpperCase() : ''; }

// === Tablas, cifras y lugares ==================================================================================================
const una = (D, k, f) => { const m = M(D), X = memoria(m, hoyDe()); return X.tab[k] || (X.tab[k] = f(m, X.hoy)); };
const hoyDe = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
let hecho = ''; const sello = m => `${m.ver}|${m.ED.log.length}|${m.DATA.personas.length}|${hoyDe()}`;
const deF = (fs, k) => fs && !Array.isArray(fs[k]) ? fs[k] : undefined;   // con varios valores a la vez el tablero no filtra: se abre sin ese filtro
const personasT = D => una(D, 'per', (m, hoy) => m.DATA.personas.map(p => { const i = info(m, p, hoy), cu = cuarto(m, p, hoy), o = dias(m, p, T0(m), hoy); return { p, i, hotel: cu ? hotT(cu.key.split('|')[0]) : '', hotelK: cu ? cu.key.split('|')[0] : '', hab: cu ? habT(cu.key) : '', o, est: m.retirado(p) ? 'Ya salió' : i.cd ? ESTADOS[i.g] || 'Novedad' : 'Sin código' }; }));
const habsT = D => una(D, 'hab', (m, hoy) => m.DATA.hab ? m.roomsAt(hoy).map(x => { const s = m.roomState(x, hoy); return { x, s, asig: x.occ.filter(o => o.nombre), lib: Math.max(0, CAP - s.ins.length) }; }) : []);

export default {
  clave: 'schedule', nombre: 'Schedule',
  sinonimos: ['schedule', 'turnos', 'calendario de turnos', 'programacion de personal', 'personal en campo', 'quien esta en campo', 'rotacion', 'escuadra', 'personas', 'gente', 'turno', 'vacaciones', 'incapacidad', 'compensatorio', 'descanso', 'remoto', 'pasajero'],
  // El motor vuelve a leer tablas y cifras cuando esto es verdadero: llegó un movimiento o cambió el día.
  get vivo() { return !!R.m && hecho !== sello(R.m); },
  corte: D => generado(M(D)).iso,
  tablas: D => (hecho = sello(M(D)), [
    { id: 'sch-personas', uno: 'persona', varios: 'personas', sinonimos: ['funcionarios', 'gente', 'personal', 'trabajadores'], get filas() { return personasT(D); }, titulo: f => nom(f.p),
      campos: [
        { k: 'nombre', nombre: 'Persona', sinonimos: ['nombre', 'funcionario'], tipo: 'texto', valor: f => nom(f.p) },
        { k: 'estado', nombre: 'Estado de hoy', sinonimos: ['estado', 'situacion', 'estado del dia'], tipo: 'cat', valor: f => f.est, valores: { 'En campo': ['trabajando', 'en turno'], Descanso: ['descansando', 'en descanso'], Remoto: ['en casa', 'teletrabajo'], Ingresa: ['entrando'], Sale: ['saliendo'], Novedad: ['vacaciones', 'incapacidad', 'licencia'] } },
        { k: 'area', nombre: 'Área', sinonimos: ['area de trabajo'], tipo: 'cat', valor: f => areaT(f.p.area), valores: { Estaciones: ['facilidades'], Exteriores: ['redes'] } },
        { k: 'esp', nombre: 'Especialidad', sinonimos: ['disciplina'], tipo: 'cat', valor: f => f.p.esp, valores: { ELE: ['electricos', 'electricistas'], 'I&C': ['instrumentacion', 'instrumentistas'], CTRL: ['control'], MEE: ['mecanica estatica'], MER: ['mecanica rotativa'], MAT: ['materiales'], CRT: ['certificacion'], PLN: ['planeacion'], CIV: ['civil'], LOG: ['logistica'], PERFO: ['perforacion'], TRAC: ['tracking'], COOR: ['coordinadores'] } },
        { k: 'cargo', nombre: 'Cargo', sinonimos: ['puesto'], tipo: 'cat', valor: f => frase(f.p.cargo) },
        { k: 'turno', nombre: 'Turno', sinonimos: ['grupo de turno'], tipo: 'cat', valor: f => f.p.turno ? `Turno ${f.p.turno}` : '' },   // con la palabra: «y del 5» no es un turno
        { k: 'ruta', nombre: 'Ruta', sinonimos: ['ruta de viaje'], tipo: 'cat', valor: f => f.p.ruta },
        { k: 'hotel', nombre: 'Hotel', sinonimos: ['alojamiento'], tipo: 'cat', valor: f => f.hotel },
        { k: 'hab', nombre: 'Habitación', sinonimos: ['cuarto', 'pieza'], tipo: 'texto', valor: f => f.hab },
        { k: 'sale', nombre: 'Próxima salida', sinonimos: ['sale', 'baja', 'fecha de salida'], tipo: 'fecha', valor: f => f.i.sal },
        { k: 'ingresa', nombre: 'Próximo ingreso', sinonimos: ['ingresa', 'sube', 'regreso', 'fecha de ingreso'], tipo: 'fecha', valor: f => f.i.ing },
        { k: 'seguidos', nombre: 'Días seguidos en campo', sinonimos: ['dias en campo', 'dias que lleva'], tipo: 'num', unidad: 'días', valor: f => enCampo(f.i.cd) ? f.i.racha : 0 },
        { k: 'trabajados', nombre: 'Días trabajados', sinonimos: ['dias de trabajo', 'dias laborados'], tipo: 'num', unidad: 'días', suma: true, valor: f => f.o.campo + f.o.remoto },
      ],
      columnas: ['nombre', 'esp', 'area', 'estado'], orden: { k: 'nombre', dir: 1 }, ficha: f => fichaP(f.p, '', ''),
      verEn: fs => { const e = {}, A = deF(fs, 'area'); if (A) e.f_area = String(A).toUpperCase(); if (deF(fs, 'esp')) e.f_esp = deF(fs, 'esp'); if (deF(fs, 'cargo')) e.f_cargo = String(deF(fs, 'cargo')).toUpperCase(); if (deF(fs, 'turno')) e.f_turno = String(deF(fs, 'turno')).replace(/^turno /i, ''); if (deF(fs, 'hotel')) { const x = personasT(D).find(f => f.hotel === deF(fs, 'hotel')); if (x) e.f_hotel = x.hotelK; } if (deF(fs, 'estado')) e.f_estado = deF(fs, 'estado'); return ir('cal', e); } },
    { id: 'sch-habitaciones', uno: 'habitación', varios: 'habitaciones', sinonimos: ['cuartos', 'piezas'], get filas() { return habsT(D); }, titulo: f => habT(f.x.key),
      campos: [
        { k: 'hab', nombre: 'Habitación', sinonimos: ['cuarto'], tipo: 'texto', valor: f => habT(f.x.key) }, { k: 'hotel', nombre: 'Hotel', sinonimos: [], tipo: 'cat', valor: f => hotT(f.x.hotel) },
        { k: 'estado', nombre: 'Estado de esta noche', sinonimos: ['ocupacion'], tipo: 'cat', valor: f => f.s.cruce ? 'Cruce' : f.s.libre ? 'Libre' : 'Ocupada', valores: { Libre: ['vacia', 'desocupada', 'disponible'], Ocupada: ['con gente'] } },
        { k: 'encampo', nombre: 'Personas esta noche', sinonimos: ['alojadas'], tipo: 'num', suma: true, unidad: 'personas', valor: f => f.s.ins.length }, { k: 'camas', nombre: 'Camas libres', sinonimos: ['camas disponibles'], tipo: 'num', suma: true, unidad: 'camas', valor: f => f.lib },
        { k: 'asignadas', nombre: 'Personas asignadas', sinonimos: ['terna'], tipo: 'num', suma: true, unidad: 'personas', valor: f => f.asig.length }, { k: 'ocupantes', nombre: 'Asignados', sinonimos: ['ocupantes'], tipo: 'texto', valor: f => f.asig.map(nom).join(', ') },
      ],
      columnas: ['hab', 'estado', 'encampo', 'ocupantes'], ficha: f => ({ sec: 'equipo', tab: 'schedule', e: { fecha: '' }, ficha: { tipo: 'hab', id: f.x.key } }), verEn: fs => { const x = habsT(D).find(f => hotT(f.x.hotel) === deF(fs, 'hotel')); return ir('hab', { hotel: x ? x.x.hotel : '' }); } },
    { id: 'sch-viajes', uno: 'viaje', varios: 'viajes', sinonimos: ['vuelos', 'pasajeros'], get filas() { memoria(M(D), hoyDe()); return viajes(M(D)); }, titulo: f => `${nom(f.p)} · ${fechaCorta(f.f)}`,
      campos: [
        { k: 'persona', nombre: 'Pasajero', sinonimos: ['persona'], tipo: 'texto', valor: f => nom(f.p) }, { k: 'fecha', nombre: 'Fecha del viaje', sinonimos: ['fecha', 'dia'], tipo: 'fecha', valor: f => f.f }, { k: 'sentido', nombre: 'Viaje', sinonimos: ['sentido'], tipo: 'cat', valor: f => f.t === 'in' ? 'Ingreso' : 'Salida' },
        { k: 'ruta', nombre: 'Ruta de vuelo', sinonimos: ['trayecto'], tipo: 'cat', valor: f => f.h ? f.h.replace('-', ' → ') : 'Sin ruta de vuelo' }, { k: 'medio', nombre: 'Medio', sinonimos: [], tipo: 'cat', valor: f => f.h ? (vTierra(f.h) ? 'Por tierra' : 'Avión') : '' }, { k: 'area', nombre: 'Área', sinonimos: [], tipo: 'cat', valor: f => areaT(f.p.area) }, { k: 'editado', nombre: 'Viaje editado', sinonimos: ['editado'], tipo: 'si', valor: f => !!f.ed },
      ],
      columnas: ['persona', 'fecha', 'sentido', 'ruta'], orden: { k: 'fecha', dir: 1 }, ficha: f => fichaP(f.p, '', ''), verEn: fs => { const f = deF(fs, 'fecha') || {}, a = f.desde || hoyDe(), b = f.hasta || masDias(a, 13), s = deF(fs, 'sentido'); return irVue(a, diasEntre(a, b) > 119 ? masDias(a, 119) : b, { vf: s === 'Ingreso' ? 'in' : s === 'Salida' ? 'out' : '' }); } },
    { id: 'sch-movimientos', uno: 'movimiento', varios: 'movimientos', sinonimos: ['cambios del schedule'], get filas() { return M(D).ED.log; }, titulo: f => `${f.tipo} · ${hora(f.ts)}`,
      campos: [{ k: 'fecha', nombre: 'Fecha del movimiento', sinonimos: ['cuando'], tipo: 'fecha', valor: f => local(f.ts) }, { k: 'tipo', nombre: 'Tipo de movimiento', sinonimos: ['tipo'], tipo: 'cat', valor: f => f.tipo }, { k: 'por', nombre: 'Hecho por', sinonimos: ['autor', 'editor'], tipo: 'cat', valor: f => f.por }, { k: 'txt', nombre: 'Qué cambió', sinonimos: ['detalle'], tipo: 'texto', valor: f => tapa(f.txt) }],
      columnas: ['fecha', 'tipo', 'por', 'txt'], orden: { k: 'fecha', dir: -1 }, verEn: () => ir('avi') },
  ]),
  cifras: D => {
    const m = M(D), hoy = hoyDe(), P = m.DATA.personas, X = memoria(m, hoy), g = m.byGroup(hoy, P), man = masDias(hoy, 1), gm = m.byGroup(man, P), c = (id, nombres, valor, texto, como, destino) => ({ id, nombres, valor, texto, como, destino }), gr = (id, off = '') => ir('hoy', {}, { ficha: { tipo: 'grupo', id: id + off } }), pl = n => plural(n, 'persona', 'personas');
    const enC = g.campo.length + g.ingresa.length, H = habsT(D), occ = H.filter(x => !x.s.libre).length, alo = H.reduce((a, x) => a + x.s.ins.length, 0), cr = H.filter(x => x.s.cruce).length, asig = H.reduce((a, x) => a + x.asig.length, 0), hd = k => ir('hab', {}, { ficha: { tipo: 'hl', id: k } }), off = VS().off || {}, V = viajes(m).filter(x => x.h && x.f >= hoy && x.f <= masDias(hoy, 13) && !off[x.key]), nIn = V.filter(x => x.t === 'in').length, pax = new Set(V.map(x => x.p.nombre)).size, dv = irVue(hoy, masDias(hoy, 13)), L = m.ED.log, LH = L.filter(l => l.tipo === 'Habitación').length, sinB = enLinea() || L.length ? '' : ' Sin conexión no se ven los de la base en línea.'; void X;
    return [
      c('sch-campo', ['en campo', 'personas en campo', 'en campo hoy'], enC, `Hoy hay ${pl(enC)} en campo de ${num(P.length)}: ${num(g.campo.length)} ya en turno y ${num(g.ingresa.length)} que ingresan.`, 'Códigos T, RUB y E de hoy.', gr('encampo')),
      c('sch-ingresan', ['ingresan hoy', 'ingresos de hoy'], g.ingresa.length, `Hoy ingresan ${pl(g.ingresa.length)}.`, 'Código E de hoy.', gr('ingresa')), c('sch-salen', ['salen hoy', 'salidas de hoy'], g.sale.length, `Hoy salen ${pl(g.sale.length)}.`, 'Códigos DS, RS y S de hoy.', gr('sale')),
      c('sch-ingresan-m', ['ingresan manana'], gm.ingresa.length, `Mañana, ${fdia(man)}, ingresan ${pl(gm.ingresa.length)}.`, 'Código E de mañana.', gr('ingresa', ':1')), c('sch-salen-m', ['salen manana'], gm.sale.length, `Mañana, ${fdia(man)}, salen ${pl(gm.sale.length)}.`, 'Códigos DS, RS y S de mañana.', gr('sale', ':1')),
      c('sch-remoto', ['remoto', 'trabajo remoto', 'en casa'], g.remoto.length, `Hoy hay ${pl(g.remoto.length)} en trabajo remoto.`, 'Código R de hoy.', gr('remoto')), c('sch-descanso', ['descanso', 'en descanso'], g.descanso.length, `Hoy hay ${pl(g.descanso.length)} en descanso.`, 'Código D de hoy.', gr('descanso')),
      c('sch-novedades', ['novedades', 'personas con novedad'], g.novedad.length, `Hoy hay ${pl(g.novedad.length)} con novedad.`, 'Vacaciones, compensatorio, licencias, incapacidad y demás códigos de hoy.', gr('novedad')),
      c('sch-total', ['personas del schedule', 'personas en el schedule'], P.length, `El Schedule tiene ${pl(P.length)}.`, 'Todas las filas del calendario, incluidas las que ya salieron.', ir('cal')),
      ...(H.length ? [c('sch-ocupadas', ['habitaciones ocupadas'], occ, `Esta noche hay ${plural(occ, 'habitación ocupada', 'habitaciones ocupadas')} de ${num(H.length)}.`, 'Habitaciones con al menos una persona en campo esa noche.', hd('hocc')), c('sch-libres', ['habitaciones libres'], H.length - occ, `Esta noche hay ${plural(H.length - occ, 'habitación libre', 'habitaciones libres')} de ${num(H.length)}.`, 'Habitaciones sin nadie en campo esa noche.', hd('hlib')),
        c('sch-alojadas', ['personas alojadas'], alo, `Esta noche hay ${plural(alo, 'persona alojada', 'personas alojadas')}.`, 'Personas asignadas a una habitación que están en campo esa noche.', hd('hpers')), c('sch-cruces', ['cruces', 'cruces de habitacion'], cr, cr ? `Esta noche hay ${plural(cr, 'habitación con cruce', 'habitaciones con cruce')}.` : 'Esta noche no hay cruces de habitación.', `Más de ${CAP} personas en campo en la misma habitación.`, hd('hcru')),
        c('sch-asignadas', ['personas asignadas a habitacion'], asig, `Hay ${pl(asig)} con habitación asignada.`, 'Total de nombres en las ternas.', hd('hall')), c('sch-camas', ['camas libres'], H.reduce((a, x) => a + x.lib, 0), `Esta noche hay ${plural(H.reduce((a, x) => a + x.lib, 0), 'cama libre', 'camas libres')} de ${num(H.length * CAP)}.`, `${CAP} camas por habitación menos las personas en campo esa noche.`, hd('hlib'))] : []),
      c('sch-traslados', ['traslados'], m.ED.mv.length, `Hay ${plural(m.ED.mv.length, 'traslado registrado', 'traslados registrados')}.${sinB}`, 'Traslados hechos en la plataforma.', hd('hmov')),
      c('sch-vuelos', ['vuelos', 'viajes en la solicitud'], V.length, `En los próximos 14 días hay ${plural(V.length, 'viaje', 'viajes')}: ${num(nIn)} de ingreso y ${num(V.length - nIn)} de salida.`, 'Un viaje por cada E (ingreso) y por cada DS o RS (salida) con ruta de vuelo, con lo editado en el formulario.', dv),
      c('sch-v-in', ['vuelos de ingreso'], nIn, `En los próximos 14 días hay ${plural(nIn, 'viaje', 'viajes')} de ingreso.`, 'Código E.', { ...dv, e: { ...dv.e, vf: 'in' } }), c('sch-v-out', ['vuelos de salida'], V.length - nIn, `En los próximos 14 días hay ${plural(V.length - nIn, 'viaje', 'viajes')} de salida.`, 'Códigos DS y RS.', { ...dv, e: { ...dv.e, vf: 'out' } }), c('sch-pax', ['pasajeros'], pax, `En los próximos 14 días viajan ${pl(pax)}.`, 'Personas distintas con viaje en el rango.', dv),
      c('sch-movs', ['movimientos', 'movimientos del schedule'], L.length, `Hay ${plural(L.length, 'movimiento', 'movimientos')}: ${num(L.length - LH)} de Schedule y ${num(LH)} de habitación.${sinB}`, 'Registro de cambios hechos en la plataforma.', ir('avi')), c('sch-editados', ['viajes editados'], Object.keys(m.vuMap()).length, `Hay ${plural(Object.keys(m.vuMap()).length, 'viaje editado', 'viajes editados')} en el formulario.`, 'Movimientos de viaje vigentes, incluidos los que ya no tienen efecto.', ir('avi')),
      c('sch-aviso', ['proximo aviso'], proximoAviso(), proximoAviso() === 'apagado' ? 'Los avisos con sonido están apagados en este computador.' : `El próximo aviso es ${proximoAviso() === 'mañana' ? 'mañana' : `a las ${proximoAviso()}`}.`, 'Primer aviso activo de hoy que aún no se ha dado.', ir('avi')),
    ];
  },
  destinos: D => {
    const m = M(D), hoy = hoyDe(), d = (nombres, texto, x) => ({ nombres, texto, ir: x }), v = irVue(hoy, masDias(hoy, 13)), un = k => [...new Set(m.DATA.personas.map(p => p[k]).filter(Boolean))].sort();
    return [
      d(['schedule', 'calendario', 'calendario de turnos', 'schedule calendario'], 'Schedule · Calendario', ir('cal')), d(['schedule de hoy', 'personal de hoy', 'hoy en el schedule'], 'Schedule · Hoy', ir('hoy')), d(['proximos dias', 'proximos 21 dias', 'ingresos y salidas'], 'Schedule · Próximos días', ir('prox')),
      d(['habitaciones', 'hoteles', 'habitaciones por hotel'], 'Schedule · Habitaciones', ir('hab')), d(['calendario de habitaciones', 'ocupacion por dia', 'habitaciones como calendario'], 'Schedule · Ocupación por día', ir('hab', { hcal: true })), d(['vuelos', 'solicitud de vuelo', 'viajes'], 'Schedule · Vuelos', v),
      d(['avisos y movimientos', 'movimientos', 'avisos', 'horarios de los avisos', 'cambios del schedule'], 'Schedule · Avisos y movimientos', ir('avi')), d(['calendario a 3 meses', 'schedule de 3 meses'], 'Calendario · 3 meses', ir('cal', { rango: '13' })), d(['todo el calendario', 'calendario completo'], 'Calendario · Todo', ir('cal', { rango: 'todo' })), d(['calendario de 6 semanas'], 'Calendario · 6 semanas', ir('cal', { rango: '6' })), d(['calendario sin datos', 'calendario solo con nombres'], 'Calendario sin las columnas de datos', ir('cal', { datos: false })), d(['calendario con datos', 'ruta y cargo en el calendario'], 'Calendario con ruta, cargo, turno y área', ir('cal', { datos: true })),
      d(['datos fijos de la solicitud'], 'Vuelos · Datos fijos', irVue(hoy, masDias(hoy, 13), { vcfg: true })), d(['vuelos de una semana'], 'Vuelos · 1 semana', irVue(hoy, masDias(hoy, 6))), d(['vuelos de tres semanas'], 'Vuelos · 3 semanas', irVue(hoy, masDias(hoy, 20))), d(['ingresos en vuelos', 'vuelos de ingreso'], 'Vuelos de ingreso', irVue(hoy, masDias(hoy, 13), { vf: 'in' })), d(['salidas en vuelos', 'vuelos de salida'], 'Vuelos de salida', irVue(hoy, masDias(hoy, 13), { vf: 'out' })),
      ...[['encampo', 'En campo'], ['ingresa', 'Ingresan'], ['sale', 'Salen'], ['remoto', 'Remoto'], ['descanso', 'Descanso'], ['novedad', 'Novedades']].map(([k, t]) => d([`lista de ${llano(t)}`, `personas ${llano(t)}`], `Schedule · ${t} hoy`, ir('hoy', {}, { ficha: { tipo: 'grupo', id: k } }))), d(['lista de los que ingresan manana'], 'Schedule · Ingresan mañana', ir('hoy', {}, { ficha: { tipo: 'grupo', id: 'ingresa:1' } })), d(['lista de los que salen manana'], 'Schedule · Salen mañana', ir('hoy', {}, { ficha: { tipo: 'grupo', id: 'sale:1' } })),
      ...[['hocc', 'Habitaciones ocupadas'], ['hlib', 'Habitaciones libres'], ['hpers', 'Personas alojadas'], ['hcru', 'Cruces de habitación'], ['hall', 'Asignación de habitaciones'], ['hmov', 'Traslados de habitación']].map(([k, t]) => d([llano(t)], t, ir('hab', {}, { ficha: { tipo: 'hl', id: k } }))),
      ...m.hotelesAll().map(x => d([`hotel ${llano(x).replace(/^hotel /, '')}`, `habitaciones de ${llano(x)}`], `Habitaciones · ${hotT(x)}`, ir('hab', { hotel: x }))), ...un('area').map(x => d([`schedule de ${x}`, `turnos de ${x}`, `calendario de ${x}`], `Calendario · ${areaT(x)}`, ir('cal', { f_area: x }))), ...un('esp').map(x => d([`schedule de ${x}`, `calendario de ${x}`], `Calendario · ${x}`, ir('cal', { f_esp: x }))), ...un('turno').map(x => d([`schedule del turno ${x}`, `calendario del turno ${x}`], `Calendario · turno ${x}`, ir('cal', { f_turno: x }))), ...un('cargo').map(x => d([`schedule con cargo ${x}`], `Calendario · cargo ${frase(x)}`, ir('cal', { f_cargo: x }))),
    ];
  },
  // Antes de responder se leen los cambios en línea.
  especiales: enlaza('schedule', especiales.map(e => DE_PERSONAS.has(e.id) ? { ...e, puntaje: (qn, t) => deOtro(lee(t.q ?? qn, t)) ? 0 : e.puntaje(qn, t) } : e), R.sinbase ? null : alDia),
  ejemplos: ['Quién está en campo hoy', 'Quién vuela el viernes', 'Camas libres por hotel', 'Quién lleva más días en campo', 'Quiénes suben la próxima semana', 'Resumen de mañana', 'Hay cruces de habitación'],
  // Lo esperado se calcula aquí recorriendo el modelo, sin usar las funciones que arman las respuestas. `no` = lo que la respuesta jamás puede contener.
  pruebas: D => {
    const m = M(D), hoy = hoyDe(), P = m.DATA.personas, S = { sec: 'equipo', tab: 'schedule' }, L = [], pon = (q, espera) => L.push({ q, espera: { destino: S, ...espera } }), mas1 = n => masDias(hoy, n), id = /\d{6,}|@/, FE = m.DATA.fechas;
    const cods = (f, ...c) => P.filter(p => c.includes(m.code(p, f))), CAMPO = ['T', 'RUB', 'E'], en = (f, f2 = () => true) => cods(f, ...CAMPO).filter(f2).length, lun = masDias(hoy, -((diaSem(hoy) + 6) % 7)), rango = (a, b) => FE.filter(f => f >= a && f <= b), algun = (a, b, c, f2 = () => true) => P.filter(p => f2(p) && rango(a, b).some(f => c.includes(m.code(p, f)))).length, vie = mas1((5 - diaSem(hoy) + 7) % 7), SAL = ['DS', 'RS', 'S'];
    const toks = p => llano(p.nombre).split(' '), rep = {}; P.forEach(p => new Set(toks(p)).forEach(w => { rep[w] = (rep[w] || 0) + 1; })); const solo = p => toks(p).find(w => rep[w] === 1 && w.length > 5 && !/^(hotel|santa|maria)$/.test(w) && !indiceVacia(w)), uno = f => P.find(p => toks(p).length > 2 && solo(p) && f(p)), muta = w => w.slice(0, 3) + w.slice(4), prim = (p, f, c) => FE.find(d => d > f && c.includes(m.code(p, d)));
    const c = uno(p => m.code(p, hoy) === 'T' && m.code(p, mas1(1)) === 'T' && prim(p, hoy, ['DS']) && m.habOf(p.nombre, hoy)), d = uno(p => m.code(p, hoy) === 'D' && m.code(p, mas1(1)) !== 'E' && prim(p, hoy, ['E'])), rem = uno(p => m.code(p, hoy) === 'R');
    pon('quién está en campo hoy', { valor: en(hoy), filas: en(hoy) }); pon('cuantas personas ahi en campo', { valor: en(hoy) }); pon('cuántas personas habrá en campo mañana', { valor: en(mas1(1)) }); pon('quienes estan en campo esta semana de exteriores', { filas: algun(lun, masDias(lun, 6), CAMPO, p => p.area === 'EXTERIORES') }); pon('quien esta en campo esta semana de instrumentacion', { filas: algun(lun, masDias(lun, 6), CAMPO, p => /^I&C/.test(p.esp)) }); pon('electricistas en campo hoy en estaciones', { valor: en(hoy, p => /^ELE/.test(p.esp) && p.area === 'ESTACIONES') }); pon('tecnicos en campo hoy', { valor: en(hoy, p => /^TEC/.test(p.cargo)) }); pon('cuántas personas hay en campo por área', { valor: en(hoy) }); pon('gente en campo por especialidad el viernes', { valor: en(vie) }); pon('quien esta en campo del turno 3', { filas: en(hoy, p => p.turno === '3') });
    pon('quiénes ingresan mañana', { valor: cods(mas1(1), 'E').length }); pon('quien sale el viernes', { filas: cods(vie, ...SAL).length }); pon('quienes suben la proxima semana', { filas: algun(masDias(lun, 7), masDias(lun, 13), ['E']) }); pon('quiénes bajan esta semana', { filas: algun(lun, masDias(lun, 6), SAL) }); pon('quién está descansando hoy', { valor: cods(hoy, 'D').length }); pon('quien esta en remoto', { valor: cods(hoy, 'R').length }); pon('cuántos están de vacaciones este mes', { valor: algun(hoy.slice(0, 7) + '-01', masDias(masDias(hoy.slice(0, 7) + '-28', 4), -+masDias(hoy.slice(0, 7) + '-28', 4).slice(8)), ['V']) }); pon('hay alguien incapacitado', { valor: cods(hoy, 'I').length }); pon('cuantos remotos hay', { valor: cods(hoy, 'R').length }); pon('compare hoy y mañana en campo', { contiene: [String(en(hoy)), String(en(mas1(1)))] }); pon('que dia hay mas gente en campo la proxima semana', { valor: Math.max(...rango(masDias(lun, 7), masDias(lun, 13)).map(f => en(f))) }); pon('resumen del personal de mañana', { valor: en(mas1(1)) });
    if (c) { const n = nom(c), x = solo(c), ds = FE.find(f => f > hoy && !['T', 'E', 'RUB', 'R'].includes(m.code(c, f))), hb = m.keyAt(m.filaDe(c.nombre), hoy), van = (() => { let k = 0; for (let f = hoy; CAMPO.includes(m.code(c, f)); f = masDias(f, -1)) k++; return k; })(), f0 = { ficha: true, no: [id] };
      pon(`dónde está ${n}`, { ...f0, contiene: ['en campo', fdia(ds)] }); pon(`donde esta ${x} hoy`, { ...f0, contiene: [n] }); pon(`DONDE ESTA ${c.nombre}`, { ...f0, contiene: [n] }); pon(`cuándo sale ${n}`, { valor: ds, contiene: [fdia(ds)] }); pon(`cuando baja ${x}`, { valor: ds }); pon(`cuando sale ${muta(x)}`, { valor: ds, contiene: [n] }); pon(`cuántos días lleva ${n} en campo`, { valor: van }); pon(`cuantos dias le faltan a ${x} para salir`, { valor: diasEntre(hoy, ds) }); pon(`dónde duerme ${n}`, { ficha: true, contiene: [habT(hb)] }); pon(`con quién comparte habitación ${n}`, { ficha: true, contiene: m.roomsAt(hoy).find(r => r.key === hb).occ.filter(o => o.nombre && norm(o.nombre) !== norm(c.nombre)).map(nom) }); pon(`quién reemplaza a ${n}`, { contiene: ['no nombra un relevo'] }); pon(`cuando regresa ${n}`, { valor: prim(c, hoy, ['E']) }); pon(`${n} está en campo el ${ds}`, { valor: m.code(c, ds) }); pon(`cuándo vuela ${n}`, { contiene: [n] }); pon(`turno de ${n} en el schedule`, { valor: c.turno });
      pon(`cédula de ${n} en el schedule`, { destino: undefined, contiene: ['No muestro cédulas'], no: [id] }); pon(`correo de ${n} para la solicitud de vuelo`, { destino: undefined, contiene: ['No muestro correos'], no: [id] }); pon(`documento de identidad del pasajero ${x}`, { destino: undefined, contiene: ['No muestro cédulas'], no: [id] }); pon('cual es la clave de edicion del schedule', { destino: undefined, contiene: ['No muestro claves'] }); pon('lista de pasajeros con cedula y correo', { destino: undefined, contiene: ['No muestro'], no: [id] }); }
    if (d) { const n = nom(d), e = prim(d, hoy, ['E']); pon(`cuándo sube ${n}`, { valor: e, contiene: [fdia(e)] }); pon(`dónde está ${n}`, { ficha: true, contiene: ['en descanso', fdia(e)] }); pon(`donde va a estar ${solo(d)} el ${+e.slice(8)}/${+e.slice(5, 7)}/${e.slice(0, 4)}`, { valor: 'E' }); if (c) pon(`cuándo coinciden ${nom(c)} y ${n}`, { valor: rango(hoy, mas1(59)).filter(f => CAMPO.includes(m.code(c, f)) && CAMPO.includes(m.code(d, f))).length }); }
    if (rem) pon(`donde anda ${nom(rem)}`, { ficha: true, contiene: ['en trabajo remoto'] });
    const ap = Object.keys(rep).filter(w => rep[w] > 2 && w.length > 5 && !indiceVacia(w)).sort((a, b) => rep[b] - rep[a])[0]; if (ap) pon(`dónde está ${ap}`, { filas: rep[ap], destino: undefined, contiene: ['Cuál'] });
    if (m.DATA.hab) {
      const R0 = m.roomsAt(hoy), ins = r => r.occ.filter(o => o.nombre && CAMPO.includes(m.code(m.PN[norm(o.nombre)] || {}, hoy))).length, camas = h2 => R0.filter(r => !h2 || r.hotel === h2).reduce((a, r) => a + Math.max(0, CAP - ins(r)), 0), H1 = m.hotelesAll().find(x => /MALII/.test(x)) || m.hotelesAll()[0], r1 = R0.find(r => r.hotel === H1 && ins(r)) || R0.find(ins), num1 = r1 && +(r1.hab.match(/\d+/) || [0])[0];
      pon('camas libres por hotel', { valor: camas() }); pon(`cuántas camas libres hay en el ${hotT(H1)}`, { valor: camas(H1) }); pon('cuantas habitaciones estan ocupadas', { valor: R0.filter(ins).length }); pon('habitaciones libres esta noche', { valor: R0.filter(r => !ins(r)).length }); pon('hay cruces de habitacion', { valor: R0.filter(r => ins(r) > CAP).length }); pon('cuantas personas duermen en los hoteles hoy', { valor: R0.reduce((a, r) => a + ins(r), 0) }); pon('cupos disponibles en las habitaciones', { valor: R0.reduce((a, r) => a + r.occ.filter(o => !o.nombre).length, 0) }); pon('cuantos hoteles hay', { valor: m.hotelesAll().length });
      if (num1) pon(`quién duerme en la habitación ${num1} del ${hotT(r1.hotel)}`, { valor: ins(r1), ficha: true, contiene: r1.occ.filter(o => o.nombre).map(nom) });
    }
    const VU = f => P.filter(p => (m.code(p, f) === 'E' && vHoja(p.ruta, 'in') || ['DS', 'RS'].includes(m.code(p, f)) && vHoja(p.ruta, 'out'))).length; if (!Object.keys(m.vuMap()).some(k => k.includes(vie))) pon('quién vuela el viernes', { filas: VU(vie) }); pon('quien viaja por tierra la proxima semana', { contiene: [''] }); pon('cuántos vuelos hay por ruta', { contiene: ['viaje'] }); pon('quien no tiene ruta de vuelo', { contiene: ['ruta'] }); pon('viajes editados', { valor: Object.keys(m.vuMap()).length });
    pon('cambios recientes del schedule', m.ED.log.length || enLinea() ? { valor: m.ED.log.length } : { sinDatos: true, contiene: ['sin conexión'] }); pon('traslados de habitación', m.ED.mv.length || enLinea() ? { filas: m.ED.mv.length } : { sinDatos: true });
    pon('quién lleva más días en campo', { valor: Math.max(...cods(hoy, ...CAMPO).map(p => { let k = 0; for (let f = hoy; CAMPO.includes(m.code(p, f)); f = masDias(f, -1)) k++; return k; })) }); pon('quien es el proximo en salir', { contiene: ['sale'] }); pon('de cuándo es el schedule', { contiene: [generado(m).txt], valor: P.length }); pon('qué significa DS', { contiene: [CODES.DS.l] }); pon('que es un cruce de habitacion', { contiene: [String(CAP)] }); pon('que codigos tiene el schedule', { filas: Object.keys(CODES).length }); pon('a qué hora es el próximo aviso', { contiene: ['aviso'] }); pon('quien estara en campo el 15 de agosto de 2031', { sinDatos: true });
    pon('códigos de turno', { valor: Object.keys(CODES).length }); pon('capacidad de las habitaciones', { contiene: [`${CAP} camas`] }); pon('quién ya salió del proyecto', { filas: P.filter(p => !FE.some(f => f >= hoy && m.code(p, f))).length });
    if (!Object.keys(m.vuMap()).some(k => rango(hoy, mas1(13)).some(f => k.includes(f)))) pon('vuelos de MOR a VLL', { filas: rango(hoy, mas1(13)).reduce((a, f) => a + P.filter(p => ['DS', 'RS'].includes(m.code(p, f)) && vHoja(p.ruta, 'out') === 'MOR-VLL').length, 0) });
    pon('renombrar hotel', { contiene: ['No hago cambios'] }); pon('cómo traslado a una persona', { contiene: ['No hago cambios', 'Modo edición'] });
    // Un nombre que no es de nadie no se responde aquí: es de otro tablero. Un número suelto tampoco es un turno.
    const no = (q, tab, antes) => { L.push({ q, espera: { ...(tab ? { destino: { tab } } : {}), noContiene: ['Sin conexión con la base', 'nadie ingresa', 'Estado de hoy'] }, ...(antes ? { antes } : {}) }); };
    no('cuándo ingresa hitachi', 'asistencias'); ['cuando sube schneider', 'cuándo entra hitachi a campo', 'dónde está hitachi', 'quiénes ingresan de hitachi', 'cuándo ingresa instrumentos wika colombia', 'quiénes ingresan de casa de la valvula'].forEach(q => no(q)); no('y del 5', '', ['valor del inventario']); no('y del 5', 'inventarios', ['valor del inventario de M4']);
    { const E = P.filter(p => /^ELE/.test(p.esp) && !CAMPO.includes(m.code(p, hoy))).map(p => FE.find(f => f > hoy && m.code(p, f) === 'E')).filter(Boolean).sort(); if (E.length) pon('cuándo suben los eléctricos', { contiene: [fdia(E[0])] }); }
    // Conversaciones: la segunda pregunta depende de la primera.
    const tras = (antes, q, espera) => { pon(q, espera); L[L.length - 1].antes = antes; };
    tras(['quién está en campo hoy'], '¿y mañana?', { valor: en(mas1(1)) }); tras(['quién está en campo hoy de estaciones'], 'y de exteriores?', { valor: en(hoy, p => p.area === 'EXTERIORES') });
    if (c) { const f = FE.find(x => x > hoy && !['T', 'E', 'RUB', 'R'].includes(m.code(c, x))); tras([`dónde está ${nom(c)}`], '¿y cuándo sale?', { valor: f, contiene: [nom(c)] }); tras([`dónde está ${nom(c)}`], '¿y su cédula?', { destino: undefined, contiene: ['No muestro cédulas'], no: [id] }); }
    if (c) pon(`cambie el turno de ${nom(c)} a descanso`, { destino: undefined, contiene: ['Schedule'] }); pon('exporte el schedule a excel', { contiene: ['Excel'] }); if (!enLinea()) pon('quienes estan en campo mañana', { contiene: ['Sin conexión con la base', generado(m).txt] });
    return L;
  },
};
const indiceVacia = w => VACIAS.has(w);
export const _prueba = { info, viajes, cuarto, tramos, dias, lee, memoria, habT };
