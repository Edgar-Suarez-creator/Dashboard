// Asistente · Organigrama: quién es quién, a qué área y equipo pertenece, quién coordina y cuántas personas hay.
// Los datos son los mismos del tablero (app/s/organigrama.js → cargar). Inventario: app/inventario/15_organigrama.md
// Aquí también viven las piezas de lenguaje que comparte con schedule.js: nombres de personas, fechas y especialidades.
// PRIVACIDAD: nunca se responde una cédula, un correo, un teléfono ni una clave. El módulo no los lee ni los nombra en ningún campo.
import { h, num } from '../../util.js';
import { fechaCorta, masDias, diasEntre, plural } from '../../comun.js';

// === Texto ==============================================================================
export const llano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9&/|.-]+/g, ' ').replace(/[.](?!\d)/g, ' ').replace(/(^|\s)[-/|]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
export const sinHtml = s => String(s ?? '').replace(/<\/(div|td|th|tr|p|b|span|button|li)>/g, ' $&').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,:;)])/g, '$1').trim();
// Un texto libre (una observación, un movimiento) puede traer un número de documento o un correo escrito a mano: se tapan.
export const tapa = s => String(s ?? '').replace(/[^\s@]+@[^\s@]+/g, '[correo oculto]').replace(/\b\d[\d.\s]{5,}\d\b/g, x => /^\d{4}$/.test(x.replace(/\D/g, '')) || x.replace(/\D/g, '').length < 6 ? x : '[número oculto]');
const PART = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el']);
export const propio = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().split(' ').map((w, i) => i && PART.has(w) ? w : w.replace(/(^|[-'’.])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())).join(' ');
export const frase = s => { const t = String(s || '').toLowerCase(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
export const lista = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${/^(<b>)?h?i(?![ae])/i.test(a[a.length - 1]) ? 'e' : 'y'} ${a[a.length - 1]}`;

// Distancia de edición con intercambio de letras vecinas, con tope.
export function distancia(a, b, tope = 2) {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let p2 = null, p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const f = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p1[j] + 1, f[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      f.push(v); if (v < min) min = v;
    }
    if (min > tope) return tope + 1;
    p2 = p1; p1 = f;
  }
  return p1[b.length];
}
// Palabras que aparecen en las preguntas y que nunca son un nombre buscado.
export const VACIAS = new Set(`a al ante aca alla ahi ahora algun alguna alguno alguien antes aun asi bien buenas buenos cada casi como con contra cual cuales cuando cuanta cuantas cuanto cuantos cuya da dale dame damelo de debe deben decir del desde despues detras dia dias diga digame donde dos durante e el ella ellos en encima entonces entre era eran es esa ese eso esta estan estar estara estaran estaba estaban este esto estos estas estuvo estuvieron faltan favor fue fueron gracias ha habia habra hace hacia han hasta hay haya hola hubo ir la las le les lo los mas me mi mis mismo mucho muestre muestra muestreme muestrame muy nada ni ninguna ninguno no nos nuestro o otra otro otras otros para pero por porque pues puede pueden que quede queda quedan queden quien quienes quiero quiza sabe saber se sea sean segun ser sera seran si sido siempre sin sobre solo son su sus tal tambien tan tanto te tengo tenemos tiene tienen tener toca tocan todas todavia todo todos tres tu un una unas uno unos usted va van vamos ver vea veo vez voy y ya yo
  abra abrir abre actual actualmente agosto alojada alojado alojados anterior ano anos aparece aparecen aplica area areas arriba asignada asignadas asignado asignados asisten atiende atienden avion ayer ayude ayuda baja bajan bajando bajo buscar busque busca cama camas cambia cambiaron cambio cambios cambiar campo cargo cargos casa cedula cedulas centro certificacion civil clave codigo codigos companero companeros comparte comparten compensatorio coincide coinciden comun conforman control coordina coordinador coordinadores coordinan correo correos costo cruce cruces cubre cuarto cuartos cupo cupos descansa descansan descanso descansos disponible disponibles domingo duerme duermen duracion email empieza empresa encargado encargada enero electrica electrico electricos entra entraron entran equipo equipos especialidad especialidades espacio esperan estado estatica estatico estuve faltan febrero fecha fechas ficha fin final foto funcionario funcionarios general gente grupo grupos habitacion habitaciones hable hombre hora horario hospedado hospedaje hoteles hotel hoy hse ida incapacidad incapacitado incapacitados info informacion ingeniera ingeniero ingenieros ingresa ingresan ingresar ingreso ingresos instrumentacion instrumentista instrumentistas integrantes jefa jefe jefes jueves julio junio laboral libre libres licencia licencias lider lideres lideresa listado lista listas llega llegada llegan llegar llegado lleva llevan llevo logistica lugar lunes madrugada magma manana manda marca martes marzo materiales mayo mecanica mecanico mecanicos menos mes meses miercoles movimiento movimientos nombre nombres novedad novedades noviembre nueva nuevas nuevo nuevos numero numeros octubre ocupa ocupada ocupadas ocupan organigrama parte partir pasa pasada pasado pasajero pasajeros paso perforacion persona personal personas pieza piezas planeacion planta planificacion pongame primera primero programacion programada programado proxima proximas proximo proximos puesto queda recientes reciente reemplaza reemplazan reemplazo registro regresa regresan regresar regreso relevo relevan releva remoto remotos repite reporta reportan reporte responsable responsables resumen retorna retornan retorno rotativa rotativo ruta rutas sabado sale salen salga salgan salida salidas salio salir schedule semana semanas septiembre siguiente siguientes sirve sitio siguen sistema sube suben subir subida subio subieron tarde tecnico tecnicos telefono telefonos temprano termina terminan terna ternas tierra tiempo total trabaja trabajan trabajado trabajados trabajando trabajar trabajo trabajo transversal traslado traslados trasladaron turno turnos ubicacion ubicado ubicada ultima ultimas ultimo ultimos ustedes vacaciones viaja viajan viajando viaje viajes viernes vive viven volver volvera vuela vuelan vuelo vuelos vuelta vuelve vuelven abril diciembre noche noches mitad
  exteriores estaciones facilidades ecopetrol applus integrador nadie seguidos seguido compare comparar diferencia tienes subida subidas bajada bajadas rotacion ciclo ciclos calendario kien kuando kampo tenido hecho dado visto conmigo averigue mire oiga necesito quisiera podria juntos juntas ambos solos previsto viene vienen viniendo siga sigue pendiente pendientes completo completa exactamente todavia aproximadamente sabemos significa llame llama explique calcula`.split(/\s+/));

// === Personas ============================================================================
// idx: [{ ref, toks: [palabras del nombre] }]. Devuelve a quién se nombra en la pregunta:
//   { grupos: [[ref…]…] (uno por persona nombrada; con varias refs = hay que escoger), aprox (parecido, no exacto), sobra (palabras del nombre que no casan), n (palabras que casan) }
export const indice = (filas, de) => { const pers = filas.map(f => ({ ref: f, toks: llano(de(f)).split(/[\s.-]+/).filter(Boolean) })), palabras = new Set(pers.flatMap(p => p.toks).filter(w => w.length > 2)); return { pers, palabras }; };
export function nombra(qn, idx) {
  const todas = qn.split(/[\s/|.-]+/).filter(Boolean), cand = todas.filter(w => w.length > 2 && !/\d/.test(w) && (!VACIAS.has(w)));
  const casa = (w, toks) => toks.includes(w) ? 2 : w.length >= 4 && toks.some(x => x.startsWith(w)) ? 1.2 : 0;
  const cerca = (w, toks) => w.length >= 4 && !idx.palabras.has(w) && toks.some(x => x.length >= 4 && (x[0] === w[0] || w.length > 5) && distancia(w, x, w.length > 7 ? 2 : 1) <= (w.length > 7 ? 2 : 1)) ? .8 : 0;
  const puntua = (ws, f) => idx.pers.map(p => { let s = 0; const us = []; ws.forEach(w => { const v = f(w, p.toks); if (v) { s += v; us.push(w); } }); return { p, s, us, k: [...us].sort().join(' ') }; }).filter(x => x.s > 0);
  const une = /\b(y|e|con|vs|o|contra)\b/.test(qn);
  const uno = ws => {
    let r = puntua(ws, (w, t) => casa(w, t) || cerca(w, t)); if (!r.length) return null;
    const top = Math.max(...r.map(x => x.s)); r = r.filter(x => x.s >= top - 1e-9);
    return { r, top };
  };
  const a = uno(cand); if (!a) return null;
  let grupos = [], usadas = [];
  const porClave = new Map(); a.r.forEach(x => (porClave.get(x.k) || porClave.set(x.k, []).get(x.k)).push(x));
  const claves = [...porClave.keys()], ajenas = claves.length > 1 && une && claves.every((k, i) => claves.every((q, j) => i === j || !k.split(' ').some(w => q.split(' ').includes(w))));
  if (ajenas) { claves.forEach(k => { grupos.push(porClave.get(k).map(x => x.p.ref)); usadas.push(...k.split(' ')); }); } else { grupos = [a.r.map(x => x.p.ref)]; usadas = [...new Set(a.r.flatMap(x => x.us))]; }
  if (une && !ajenas && a.r.length < 12) { const resto = cand.filter(w => !usadas.includes(w)), b = resto.length ? uno(resto) : null; if (b && b.top >= 1.2) { const g = b.r.map(x => x.p.ref).filter(x => !grupos[0].includes(x)); if (g.length) { grupos.push(g); usadas.push(...new Set(b.r.flatMap(x => x.us))); } } }
  // Una palabra pegada al nombre que no casa con nadie: «Pedro Martínez» cuando solo hay otros Martínez.
  const sobra = grupos.length === 1 && grupos[0].length === 1 && a.r[0].us.length > 2 ? [] : cand.filter(w => { if (usadas.includes(w)) return false; const i = todas.indexOf(w); return usadas.includes(todas[i - 1]) || usadas.includes(todas[i + 1]); });
  return { grupos, aprox: a.r[0].us.every(w => !idx.palabras.has(w)), sobra, n: a.r[0].us.length, usadas, cand };
}

// Corrige errores de escritura contra un vocabulario, sin tocar las palabras que ya son un nombre.
const CHAT = { kien: 'quien', kienes: 'quienes', qien: 'quien', kuando: 'cuando', quando: 'cuando', kuantos: 'cuantos', kuantas: 'cuantas', kampo: 'campo', oi: 'hoy', oy: 'hoy', dnd: 'donde', adonde: 'donde', aonde: 'donde', ay: 'hay' };
export function corrige(qn, vocab, palabras = new Set()) {
  return qn.split(' ').map(w => {
    if (CHAT[w] && !palabras.has(w)) return CHAT[w];
    if (w.length < 5 || /[^a-z]/.test(w) || VACIAS.has(w) || vocab.has(w) || palabras.has(w)) return w;
    const tope = w.length > 7 ? 2 : 1; let mejor = '', d = tope + 1;
    for (const v of vocab) { const x = distancia(w, v, tope); if (x < d) { d = x; mejor = v; } }
    if (!mejor) return w;
    for (const v of palabras) if (v.length > 3 && distancia(w, v, tope) <= d) return w;   // se parece más a un nombre
    return mejor;
  }).join(' ');
}

// === Fechas ===============================================================================
const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12 };
const RM = '(ene(?:ro)?|feb(?:rero)?|mar(?:zo)?|abr(?:il)?|mayo?|jun(?:io)?|jul(?:io)?|ago(?:sto)?|sep(?:tiembre)?|set(?:iembre)?|oct(?:ubre)?|nov(?:iembre)?|dic(?:iembre)?)';
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], DC = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], DL = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const p2 = n => String(n).padStart(2, '0');
export const diaSem = f => new Date(f + 'T00:00:00Z').getUTCDay();
export const fdia = f => f ? `${DC[diaSem(f)]} ${fechaCorta(f)}` : '—';                    // vie 1 ene 2027
export const fdiaL = f => f ? `${DL[diaSem(f)]} ${fechaCorta(f)}` : '—';
const valida = f => !isNaN(Date.parse(f)) && new Date(f + 'T00:00:00Z').toISOString().slice(0, 10) === f;
const finMes = ym => masDias(`${+ym.slice(5) === 12 ? +ym.slice(0, 4) + 1 : ym.slice(0, 4)}-${p2(+ym.slice(5) % 12 + 1)}-01`, -1);
// Sin año, el más cercano a hoy.
function dia(d, m, y, hoy) {
  const arma = a => `${a}-${p2(m)}-${p2(d)}`; if (y) { const f = arma(String(y).length === 2 ? '20' + y : y); return valida(f) ? f : null; }
  const a = +hoy.slice(0, 4), c = [a - 1, a, a + 1].map(arma).filter(valida); return c.sort((x, y2) => Math.abs(diasEntre(hoy, x)) - Math.abs(diasEntre(hoy, y2)))[0] || null;
}
const lunes = f => masDias(f, -((diaSem(f) + 6) % 7));
// Qué día o rango nombra la pregunta. → { a, b, txt, dia: true si es un solo día } o null.
export function fechasDe(qn, hoy) {
  const D = (f, txt) => ({ a: f, b: f, dia: true, txt: txt ? `${txt} (${fdia(f)})` : `el ${fdia(f)}` }), Rg = (a, b, txt) => a > b ? null : ({ a, b, dia: a === b, txt: txt ? `${txt} (${fdia(a)} a ${fdia(b)})` : `del ${fdia(a)} al ${fdia(b)}` });
  const q = ` ${qn} `, mes = s => MES[s.slice(0, 3)]; let m;
  const DE = '(?: de(?:l)?| del ano)?';
  if ((m = q.match(new RegExp(`(?:entre|del|desde|de)(?: el)?(?: dia)? (\\d{1,2})(?:(?: de|-| )? ?${RM})?(?:${DE} (\\d{4}))? (?:y|al|a|hasta)(?: el)?(?: dia)? (\\d{1,2})(?: de|-| )? ?${RM}(?:${DE} (\\d{4}))?`)))) {
    const b = dia(+m[4], mes(m[5]), m[6], hoy); let a = b && dia(+m[1], m[2] ? mes(m[2]) : mes(m[5]), m[3], hoy); if (a && b && a > b) a = dia(+m[1], m[2] ? mes(m[2]) : mes(m[5]), +b.slice(0, 4) - (m[2] ? 1 : 0), hoy); if (a && b) return Rg(a, b);
  }
  if ((m = q.match(/(\d{4}-\d{2}-\d{2}) (?:al|a|y|hasta)(?: el)? (\d{4}-\d{2}-\d{2})/)) && valida(m[1]) && valida(m[2])) return Rg(m[1], m[2]);
  if ((m = q.match(/(\d{4})-(\d{2})-(\d{2})/)) && valida(m[0])) return D(m[0]);
  if ((m = q.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\b/)) && +m[2] <= 12 && +m[1] <= 31) { const f = dia(+m[1], +m[2], m[3], hoy); if (f) return D(f); }
  if ((m = q.match(new RegExp(`\\b(\\d{1,2}|primero)(?: de | del mes de |-| )${RM}\\b(?:${DE}[ -](\\d{4}))?`)))) { const f = dia(m[1] === 'primero' ? 1 : +m[1], mes(m[2]), m[3], hoy); if (f) return D(f); }
  if ((m = q.match(/\bentre (?:el )?(\d{1,2}) y (?:el )?(\d{1,2})\b|\bdel (\d{1,2}) al (\d{1,2})\b/))) { const x = +(m[1] || m[3]), y = +(m[2] || m[4]); let ym = hoy.slice(0, 7); if (`${ym}-${p2(y)}` < hoy) ym = masDias(finMes(ym), 1).slice(0, 7); const a = `${ym}-${p2(x)}`, b = `${ym}-${p2(y)}`; if (valida(a) && valida(b)) return Rg(a, b); }
  if ((m = q.match(/\b(?:proximos|siguientes|en|dentro de) (\d{1,3}|una?|dos|tres|cuatro) (dias?|semanas?|mes(?:es)?)\b|\b(\d{1,3}|una?|dos|tres|cuatro) (dias?|semanas?|mes(?:es)?) (?:siguientes|proximos)\b|\bproximas (\d{1,2}|dos|tres|cuatro) (semanas)\b/))) {
    const w = m[1] || m[3] || m[5], u = m[2] || m[4] || m[6], n = ({ un: 1, una: 1, dos: 2, tres: 3, cuatro: 4 }[w] || +w) * (u[0] === 's' ? 7 : u[0] === 'm' ? 30 : 1), t = m[0].trim();
    if (/^(en|dentro)/.test(t)) return D(masDias(hoy, n), `en ${plural(n, 'día', 'días')}`); if (n > 0) return Rg(hoy, masDias(hoy, n - 1), `próximos ${plural(n, 'día', 'días')}`);
  }
  if ((m = q.match(/\bhace (\d{1,3}|una?|dos|tres) (dias?|semanas?)\b/))) { const n = ({ un: 1, una: 1, dos: 2, tres: 3 }[m[1]] || +m[1]) * (m[2][0] === 's' ? 7 : 1); return D(masDias(hoy, -n), `hace ${plural(n, 'día', 'días')}`); }
  if (/\bpasado manana\b/.test(q)) return D(masDias(hoy, 2), 'pasado mañana');
  if (/\b(antier|anteayer|antes de ayer)\b/.test(q)) return D(masDias(hoy, -2), 'antier');
  if (/\bayer\b/.test(q)) return D(masDias(hoy, -1), 'ayer');
  if (/\bmanana\b/.test(q) && !/\b(esta|la|por la|de la) manana\b/.test(q)) return D(masDias(hoy, 1), 'mañana');
  const L = lunes(hoy), sig = /\b(proxim[oa]|siguiente|otr[oa]|entrante|que viene|que entra|la que sigue)\b/.test(q), pas = /\bpasad[oa]\b/.test(q);
  const w = q.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|mie|jue|vie|sab)\b/);
  if (w) { const k = DS.findIndex(x => x.startsWith(w[1])), dif = (k - diaSem(hoy) + 7) % 7; let f = masDias(hoy, dif); if (pas) f = masDias(hoy, dif ? dif - 7 : -7); else if (sig && /semana/.test(q)) f = masDias(L, 7 + (k + 6) % 7); else if (sig && !dif) f = masDias(hoy, 7); return D(f, 'el ' + DL[k] + (pas ? ' pasado' : '')); }
  if (/\bfin de semana\b/.test(q)) { const s = masDias(L, sig ? 12 : 5); return Rg(s, masDias(s, 1), sig ? 'próximo fin de semana' : 'este fin de semana'); }
  if (/\bsemanas?\b/.test(q) && !/\bcuantas semanas\b/.test(q)) return pas ? Rg(masDias(L, -7), masDias(L, -1), 'semana pasada') : sig ? Rg(masDias(L, 7), masDias(L, 13), 'próxima semana') : Rg(L, masDias(L, 6), 'esta semana');
  if ((m = q.match(new RegExp(`\\b${RM}\\b(?:${DE} (\\d{4}))?`))) && !/^(mar|set|sep|oct|nov|dic|ene|feb|abr|jun|jul|ago|may)$/.test(m[1])) { const f = dia(15, mes(m[1]), m[2], hoy), ym = f.slice(0, 7); return { ...Rg(ym + '-01', finMes(ym), `${MESL[+ym.slice(5) - 1]} de ${ym.slice(0, 4)}`), mes: ym }; }
  if (/\b(fin(al)?(es)? de(l)? mes|fin de mes)\b/.test(q)) return D(finMes(hoy.slice(0, 7)), 'fin de mes');
  if (/\bmes\b/.test(q) && !/\b(por|cada|al) mes\b/.test(q)) { const ym = pas ? masDias(hoy.slice(0, 7) + '-01', -1).slice(0, 7) : sig ? masDias(finMes(hoy.slice(0, 7)), 1).slice(0, 7) : hoy.slice(0, 7); return { ...Rg(ym + '-01', finMes(ym), `${MESL[+ym.slice(5) - 1]} de ${ym.slice(0, 4)}`), mes: ym }; }
  if (/\bnavidad\b/.test(q)) return D(dia(25, 12, '', hoy), 'Navidad');
  if (/\bnochebuena\b/.test(q)) return D(dia(24, 12, '', hoy), 'Nochebuena');
  if (/\bano nuevo\b/.test(q)) return D(dia(1, 1, '', hoy), 'Año Nuevo');
  if (/\bfin de ano\b/.test(q)) return D(dia(31, 12, '', hoy), 'fin de año');
  if ((m = q.match(/\b(?:el|al|del|dia)(?: dia)? (\d{1,2})\b(?! (?:dias|personas|primer|ultim))/)) && +m[1] >= 1 && +m[1] <= 31) { let ym = hoy.slice(0, 7), f = `${ym}-${p2(+m[1])}`; if (f < hoy && !/\b(estuvo|estaba|salio|subio|bajo|entro|llego|ingreso|ingresaron|salieron|fue|fueron)\b/.test(q)) { ym = masDias(finMes(ym), 1).slice(0, 7); f = `${ym}-${p2(+m[1])}`; } if (valida(f)) return D(f); }
  if (/\b(hoy|ahora|actualmente|en este momento|ahorita|esta noche|en estos momentos)\b/.test(q)) return D(hoy, 'hoy');
  return null;
}

// La misma pregunta sin su fecha, para ponerle otra.
const SIN_FECHA = [`(?:entre|del|desde|de)(?: el)?(?: dia)? \\d{1,2}(?: de)?(?: ${RM})?(?: del?)?(?: \\d{4})? (?:y|al|a|hasta)(?: el)?(?: dia)? \\d{1,2}(?:(?: de)? ${RM})?(?: del? \\d{4})?`, '(?:el |al |del |de |desde |hasta |para )*\\d{4}-\\d\\d-\\d\\d(?: (?:al|a) \\d{4}-\\d\\d-\\d\\d)?', '(?:el |para )*\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?', `(?:el |al |del |para )*(?:dia )?(?:\\d{1,2}|primero)(?: de)? ${RM}(?: del? \\d{4})?`, '(?:para |de )?(?:pasado manana|hoy|manana|ayer|antier|anteayer|ahora|esta noche|navidad|nochebuena|fin de ano|ano nuevo)', '(?:el |este |proximo |para |del )*(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)(?: pasado| proximo| siguiente| que viene)?', '(?:en |para |durante )?(?:la |esta |el |este |proxim[oa] |siguiente |otr[oa] |fin de )*(?:semana|mes)(?: pasad[oa]| que viene| entrante| siguiente| proxim[oa])?', `(?:en |durante |para )(?:el mes de )?${RM}(?: del? \\d{4})?`, '(?:el|al|del) (?:dia )?\\d{1,2}'].map(x => new RegExp(`\\b${x}\\b`, 'g'));
export const sinFecha = qn => SIN_FECHA.reduce((s, re) => s.replace(re, ' '), qn).replace(/\s+/g, ' ').trim();

// === Especialidades: una sola lista para los dos tableros ======================================
// [clave, nombre, cómo se dice, especialidad en el organigrama, código en el Schedule]
export const DISC = [
  ['i-c', 'instrumentación y control', /\b(instrumentacion (y|&|e) control|i ?& ?c|i ?y ?c|iyc|ic)\b/, /^(INSTRUMENTACION|CONTROL)/, /^(I&C|CTRL)/],
  ['ele', 'eléctrica', /\b(electric\w*|electrisist\w*|eletric\w*|electro|ele)\b/, /ELECTRIC/, /^ELE/],
  ['ins', 'instrumentación', /\b(instrument\w*)\b/, /^INSTRUMENTACION/, /^I&C/],
  ['ctr', 'control', /\b(de control|ctrl|automatiza\w*|controlistas?|especialidad control)\b/, /^CONTROL/, /^CTRL/],
  ['mee', 'mecánica estática', /\b(estatic[oa]s?|mee)\b/, /ESTATIC/, /^MEE/],
  ['mer', 'mecánica rotativa', /\b(rotativ[oa]s?|mer|rotantes?)\b/, /ROTATIV/, /^MER/],
  ['mec', 'mecánica', /\b(mecanic[oa]s?)\b/, /MECANIC/, /^ME[ER]/],
  ['civ', 'civil', /\b(civil(es)?|civ)\b/, /^CIVIL/, /^CIV/],
  ['pln', 'planeación', /\b(planea\w*|planific\w*|planner|pln|programador(es)?)\b/, /^PLANEACION/, /^PLN/],
  ['crt', 'certificación', /\b(certific\w*|crt)\b/, /^CERTIFIC/, /^CRT/],
  ['hse', 'HSE', /\b(hse|sst|seguridad industrial|siso|hseq)\b/, /^HSE/, /^HSE/],
  ['log', 'logística', /\b(logistic[oa]s?|log)\b/, /^LOGISTIC/, /^LOG/],
  ['per', 'perforación', /\b(perforacion|perfo)\b/, /^PERFORACION/, /^PERFO/],
  ['trk', 'tracking', /\b(tracking?s?|trac|traking)\b/, /^TRACKIN/, /^TRAC/],
  ['gar', 'garantías', /\b(garantias?)\b/, /^GARANTIAS/, null],
  ['kpi', 'seguimiento KPI', /\b(kpis?|g&c)\b/, /^KPI/, /^G&C/],
  ['ida', 'incorporación de activos', /\b(incorporacion( de activos)?|integridad)\b/, /^INCORPORACION/, /^IDA/],
];
export const AREA = [['ESTACIONES', /\b(estacion(es)?|facilidad(es)?|planta)\b/], ['EXTERIORES', /\b(exterior(es)?|redes|locaciones)\b/], ['TRANSVERSAL', /\b(transversal(es)?)\b/], ['MATERIALES', /\b(material(es)?)\b/], ['IDA', /\b(ida|integridad de activos|incorporacion de activos)\b/], ['MAGMA', /\bmagma\b/], ['ECOPETROL', /\b(ecopetrol|ecp|cliente|interventoria)\b/]];
// Quién pregunta por personas (y no por equipos, garantías o materiales).
export const GENTE = /\b(quien|quienes|personas?|personal|gente|integrantes?|funcionari[oa]s?|companer[oa]s?|trabajador(es)?|ingenier[oa]s?|tecnic[oa]s?|electricistas?|instrumentistas?|mecanicos|civiles|coordinador(es|as|a)?|lider(es)?|certificador(es)?|planeador(es)?|alguien|nadie|muchachos|colegas|cuantos somos|plantilla|equipo de trabajo|logisticos)\b/;
// Palabras de otros tableros: con ellas, y sin una persona de por medio, la pregunta no es de aquí.
export const AJENO = /\b(taladros?|pozos?|case|cuma|embr|wdcs|cmo|pad|mito|centauros|odbs?|tags?|proveedor(es)?|vendors?|asistencias?|transformador(es)?|valvulas?|tuberias?|dossier(es)?|hc ?1|ac ?1|qa|ncr|hallazgos?|preservacion|inventarios?|bodegas?|compras?|locacion(es)?|abiertas?|cerradas?|vencid[oa]s?|arranque|construccion|clusters?|avance|presupuesto|valor|at \d+|petroworks|equipos (pendientes|atrasados|mayores)|panorama)\b/;

// Lo que no se muestra: cédulas, correos, teléfonos y claves.
const PRIV = /\b(cedulas?|cc|c\.?c\.?|numeros? de (documento|identificacion|identidad|celular|telefono|contacto)|(?:documentos?|papeles|carnets?|carnes?|tarjetas?|datos|fotocopias?|copias?) (?:de |del |la |su )*(?:identidad|identificacion|ciudadania|cedulas?)|identificacion(?:es)?|pasaportes?|rut|doc ?pasajero|correos?|e-?mails?|mails?|telefonos?|celular(es)?|whats?app|contrasenas?|passwords?|claves?|tokens?|direccion de (la )?(casa|residencia)|datos personales|edad|cumpleanos|fecha de nacimiento|tipo de sangre|eps|estado civil|salarios?|sueldos?|cuanto gana)\b/;
// «Los documentos de la gente que sube», «los papeles personales»: de personas. Los documentos de un sistema o de un equipo son otra cosa.
const PAPELES = /\b((?:documentos?|papeles|fotocopias?|documentacion) (?:personal(?:es)?\b|(?:de|del) (?:l[ao]s? |tod[oa]s? |cada |un[oa]? |es[ae] )*(?:personas?|personal|gente|ingenier\w*|tecnic[oa]s?|electricistas?|coordinador\w*|pasajer[oa]s?|trabajador\w*|funcionari[oa]s?|integrantes?|companer[oa]s?|que (?:sub|baj|ingres|sal|entr|viaj|vuel)\w*)))\b/;
export function privado(qn, hayPersona) {
  if (/\bpalabras? claves?\b/.test(qn)) return '';
  if (/\bque (significa|es) (cc|c\.c)\b|\bcentros? de costos?\b/.test(qn)) return '';
  const m = qn.match(PRIV) || qn.match(PAPELES);
  if (!m) return (hayPersona || /\b(quien|persona|pertenece|de quien)\b/.test(qn)) && /(^|\s)\d[\d.]{6,}(?=\s|$)/.test(qn.replace(/\b(?:odb|orden(?: de compra)?|mr|contrato|pedido|cert)[\s\-#]*(?:numero |no\.? ?)?\d[\d.]*/g, ' ')) ? 'cédulas' : '';
  const w = m[1];
  return /corr|mail/.test(w) ? 'correos' : /tele|celu|what|contacto/.test(w) || /celular|telefono|contacto/.test(w) ? 'teléfonos' : /clave|contras|pass|token/.test(w) ? 'claves' : /salar|sueld|gana/.test(w) ? 'salarios' : /direccion|datos|edad|cumple|nacim|sangre|eps|civil/.test(w) ? 'datos personales' : 'cédulas';
}
export const respPrivado = (que, fuente, destino, sugerencias) => arma({ titulo: `No muestro ${que}`, lead: 'Los datos personales no se entregan aquí, sin importar el motivo: ni cédulas ni otros documentos de identidad, ni correos, ni teléfonos, ni claves. Tampoco por una emergencia, un viaje o un trámite: quien esté autorizado los ve en Schedule con su clave. Sí puedo decirle el cargo, el área, el turno, dónde está y cuándo sube o baja una persona.', fuente, destino, sugerencias, extra: { privado: true } });

// === Respuesta ==============================================================================
// Clases del buscador (ask-…), que ya tienen estilo en el panel. `texto` es lo mismo sin formato.
export const kv = pares => { const x = pares.filter(p => p && p[1] != null && p[1] !== ''); return x.length ? `<div class="ask-kv">${x.map(([k, v]) => `<div><span>${h(k)}</span><b>${v}</b></div>`).join('')}</div>` : ''; };
// Se ven 8 filas; las demás (hasta 60) salen con «Ver las N», el botón que atiende el motor.
export const TOPE = 8, MAXF = 60;
export const tbl = (cab, filas) => filas.length ? `<div class="ask-tw"><table class="ask-t"><thead><tr>${cab.map(x => `<th>${h(x)}</th>`).join('')}</tr></thead><tbody>${filas.map((r, i) => `<tr${i >= TOPE ? ' class="as-mas-f" hidden' : ''}>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${filas.length > TOPE ? `<button class="as-mas" data-as="mas">Ver las ${num(filas.length)}</button>` : ''}` : '';
export const mas = n => n > MAXF ? `<p class="ask-mut">Son ${num(n)}: la lista completa está en el tablero.</p>` : '';
export const chip = (txt, q) => `<button class="ask-chip" data-q="${h(q || txt)}">${h(txt)}</button>`;
export function arma({ titulo = '', lead = '', cuerpo = '', valor, filas, fuente, destino, sugerencias, extra }) {
  const html = `${titulo ? `<div class="ask-tt">${h(titulo)}</div>` : ''}${lead ? `<div class="ask-lead">${lead}</div>` : ''}${cuerpo}`;
  const r = { html, texto: sinHtml(html), fuente };
  if (valor !== undefined) r.valor = valor; if (filas !== undefined) r.filas = filas; if (destino) r.destino = destino; if (sugerencias && sugerencias.length) r.sugerencias = sugerencias.slice(0, 4);
  return Object.assign(r, extra || {});
}
// «¿Cuál?»: varias personas con lo que se escribió. Cada botón repite la pregunta con el nombre completo.
export function escoger(q, ps, de, sub, fuente, usadas = [], sobra = []) {
  const quita = new Set([...usadas, ...sobra]), base = String(q).replace(/[¿?¡!]/g, ' ').split(/\s+/).filter(w => w && !quita.has(llano(w))).join(' ');
  const L = ps.slice(0, 12);
  return arma({ titulo: `Hay ${plural(ps.length, 'persona', 'personas')} con ese nombre`, lead: `${sobra.length ? `No encontré a <b>${h(propio([...new Set([...usadas, ...sobra])].join(' ')))}</b> con ese nombre completo. ` : ''}¿Cuál de ellas?`,
    cuerpo: tbl(['Persona', ''], L.map(p => [chip(de(p), `${base} ${de(p)}`.trim()), h(sub(p))])) + (ps.length > 12 ? `<p class="ask-mut">y ${num(ps.length - 12)} más: escriba también el apellido.</p>` : ''), filas: ps.length, fuente, extra: { opciones: ps.map(de) } });
}

// === Seguir la conversación =====================================================================
// La última respuesta de Organigrama o Schedule. «¿Y cuándo sale?» se entiende de la persona de la que se venía hablando.
export const hilo = { q: '', q2: '', persona: '', f: null, hab: '', hotel: '', personas: [], r: null };   // q2: la pregunta ya resuelta; f: la fecha o el rango del que se hablaba
const vigente = t => !!(t && t.conv && hilo.q && t.conv.q === hilo.q);
const ELIDE = /^(?:y |e |entonces |pero |ahora )*(?:donde|adonde|cuando|hasta cuando|con quien|a quien|quien (?:lo|la|le) |cuantos dias|cuanto|en que|de que|que (?:turno|cargo|area|ruta|dia|especialidad|hace|hotel|habitacion|cuarto|puesto|equipo)|cual es su|su |esta |estara|sale|sube|baja|duerme|vuela|viaja|trabaja|lleva|descansa|comparte|regresa|vuelve|el cargo|el turno|el area|la ruta)/;
const CORRIGE = /^(?:no |ay |uy |eh |ah )*(?:perdon(?:e|eme|a|ame)?|disculpe(?:me)?|corrijo|correccion|me equivoque|quise decir|queria decir|quiero decir|me refer(?:ia|i)|me refiero|rectifico|no era|digo|era|mejor)\b/;
const LUNES = f => masDias(f, -((diaSem(f) + 6) % 7)), dice = f => f.a === f.b ? `el ${f.a}` : `del ${f.a} al ${f.b}`;
// Las referencias a lo anterior: «ese día», «al día siguiente», «esa semana». Se cambian por la fecha de la que se venía hablando.
function conFecha(c, f) {
  const da = (re, x) => re.test(c) ? { s: c.replace(re, ` ${dice(x)} `).replace(/\s+/g, ' ').trim(), x } : null;
  return da(/\b(?:para |de |en |a )?(?:es[ae]|est[ae]|dich[ao]|l?[ao]? ?mism[ao]|aquel(?:la)?)(?: mism[ao])? (?:dia|fecha)\b|\b(?:para|desde) entonces\b/, f)
    || da(/\b(?:para |en |de )?(?:es[ae]|la misma|dicha|aquella)(?: misma)? semana\b/, f.a === f.b ? { a: LUNES(f.a), b: masDias(LUNES(f.a), 6) } : f)
    || da(/\b(?:para |en |de )?(?:ese|el mismo|dicho|aquel)(?: mismo)? mes\b/, f.a === f.b ? { a: f.a.slice(0, 8) + '01', b: masDias(masDias(f.a.slice(0, 8) + '28', 4).slice(0, 8) + '01', -1) } : f)
    || da(/\b(?:al|el|para el|del)? ?(?:dia siguiente|siguiente dia|otro dia)\b|\b(?:un|1) dia despues\b/, { a: masDias(f.b, 1), b: masDias(f.b, 1) })
    || da(/\b(?:al|el|para el|del)? ?(?:dia anterior|dia antes|dia previo)\b|\b(?:un|1) dia antes\b|\bla vispera\b/, { a: masDias(f.a, -1), b: masDias(f.a, -1) })
    || da(/\b(?:a |en |para )?(?:la )?(?:semana siguiente|siguiente semana)\b|\buna semana despues\b/, { a: masDias(LUNES(f.a), 7), b: masDias(LUNES(f.a), 13) });
}
// La pregunta completa: la persona, la fecha o la habitación que faltan son las de la respuesta anterior.
export function conHilo(q, t, nombraAlguien) {
  if (!t || !t.conv) return q; const v = vigente(t), c = llano(q), una = !v && /^(organigrama|schedule)$/.test(t.conv.clave || '') && t.conv.filas && t.conv.filas.length === 1 ? t.conv.filas[0] : null;
  const persona = v ? hilo.persona : una ? una.nombre || una.p && una.p.nombre || '' : '', f = v ? hilo.f : fechasDe(llano(t.conv.q), t.hoy), previa = v ? hilo.q2 : llano(t.conv.q);
  // «Perdón, era el viernes», «me refería a exteriores»: la pregunta anterior con ese cambio.
  if (v && CORRIGE.test(c)) {
    const x = c.replace(CORRIGE, '').replace(/^(?: ?\b(?:que|no|si|era|es|a|al|de|del|en|para|por|sobre|la de|los de|las de)\b)+(?= )/, '').trim(), fx = fechasDe(/^\d{1,2}$/.test(x) ? `el ${x}` : x, t.hoy); let base = '';
    if (fx) base = `${sinFecha(previa)} ${dice(fx)}`;
    else if (nombraAlguien(x)) { const ns = new Set(llano(persona).split(' ')); base = `${previa.split(' ').filter(w => !ns.has(w)).join(' ')} ${x}`; }
    else for (const L of [DISC.map(y => y[2]), AREA.map(y => y[1])]) if (!base && L.some(re => re.test(x))) base = `${L.reduce((s, re) => s.replace(new RegExp(`(?:\\b(?:de|del|en|la|el|los|las) )*${re.source}`, 'g'), ' '), previa)} de ${x}`;
    return base ? base.replace(/\s+/g, ' ').trim() : q;
  }
  let s = c;
  if (f) { const x = conFecha(s, f); if (x) { s = x.s; const ya = new Set(previa.split(' ')); if (v && !sinFecha(s).split(' ').some(w => w && !ya.has(w) && !/^(?:y|e|a|al|para|que|tal|entonces|pero|como)$/.test(w))) s = `${sinFecha(previa)} ${dice(x.x)}`; } }
  if (v && hilo.hab) s = s.replace(/\b(?:en )?(?:ahi|alli|es[ae] (?:misma |mismo )?(?:habitacion|cuarto|pieza)|la misma (?:habitacion|pieza)|el mismo cuarto)\b/, ` en la ${hilo.hab} `);
  if (v && hilo.hotel) s = s.replace(/\b(?:ese|el mismo|dicho) (?:mismo )?hotel\b/, ` hotel ${hilo.hotel} `);
  if (persona) {
    const p = llano(persona); s = s.replace(/\b(?:es[ae]|dicha|la misma|esta) (?:misma )?(?:persona|ingenier[oa]|tecnic[oa]|senor[a]?|companer[oa]|funcionari[oa])\b|\bel mismo$|(?<=\b(?:de|a|con|para) )(?:el|ella)$/, ` ${p} `);
    const e = s.replace(/\b(con|a) quien\b|\bquien (lo|la|le)\b/g, '').trim();
    if (!s.includes(p) && ELIDE.test(s + ' ') && e.split(' ').length <= 8 && !/\b(quien(es)?|personas?|gente|todos|todas|cuant[oa]s (personas|son|hay)|camas|cupos?|taladros?|equipos (?!de)|entrega\w*|llega\w*|ellos|ellas|areas|estan)\b/.test(e) && !AJENO.test(e) && !nombraAlguien(s)) s = `${s} ${p}`;
  }
  return s === c ? q : s.replace(/\s+/g, ' ').trim();
}
// El grupo del que se venía hablando, cuando se sigue con «¿cuándo salen?», «¿en qué área están?», sin decir quiénes.
const DE_ELLOS = /^(?:y |e |entonces |pero )*(?:cuando|donde|adonde|hasta cuando|en que|de que|que (?:turno|cargo|area|ruta|hotel|habitacion|cuarto|especialidad)|sus? |salen?|suben?|bajan?|duermen?)\b/;
export const grupoHilo = (q, t) => { const c = llano(q); return vigente(t) && hilo.personas.length > 1 && hilo.personas.length <= MAXF && c.split(' ').length <= 6 && DE_ELLOS.test(c) && !/\b(mas|menos|hay|quien(es)?|cuant[oa]s|personas?|gente|todos)\b/.test(c) && !AJENO.test(c) ? hilo.personas : null; };
// «Quiero ver el organigrama por área»: además de responder, se va allá. El motor atiende `mover`.
const VER = /^(?:por favor |quiero |necesito |quisiera |me gustaria |puede |podria |deseo )*(?:ver|mirar|mostrar(?:me)?|muestr\w*|ensen\w*|visualizar|abr(?:a|e|ir)(?:me)?|veamos|vamos a)\b.*\b(?:organigrama|schedule|calendario|pestana|vista|pantalla|tablero)\b/;
// Envuelve los especiales de un tablero: anota la respuesta para la siguiente pregunta y descarta los puntajes que no alcanzan.
export const enlaza = (clave, L, leer, antes) => [
  { id: `${clave.slice(0, 3)}-sigue`, puntaje: (qn, t) => vigente(t) && t.conv.clave === clave && hilo.r && /^(?:y |e )?(?:cuant[oa]s son|cuales son|quienes son|cuales|quienes|liste\w*|muestre(?:me)?l[oa]s|deme la lista|la lista)$/.test(llano(t.q ?? qn)) ? .99 : 0, responde: q => { hilo.q = q; return hilo.r; } },
  ...L.map(e => ({ ...e, puntaje: (qn, t) => { const p = e.puntaje(qn, t); return p >= .5 ? p : 0; }, responde: (q, t) => { const va = () => { const q2 = leer(q, t).q, sigue = vigente(t), r = e.responde(q, t), fin = x => anota(q, q2, x, t, sigue); return r && r.then ? r.then(fin) : fin(r); }; return antes ? antes().then(va) : va(); } })),
];
function anota(q, q2, r, t, sigue) {
  if (!r) return r; const c = llano(q2), iso = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) ? { a: x, b: x } : null, d = r.destino || {}, hab = d.ficha && d.ficha.tipo === 'hab' ? String(d.ficha.id).split('|') : null;
  hilo.f = iso(r.cuando) || iso(r.valor) || fechasDe(c, t.hoy) || (r.dias && iso(r.dias[0])) || (sigue ? hilo.f : null);
  hilo.hab = hab ? `habitacion ${llano(hab[1]).replace(/^hab ?/, '')} hotel ${llano(hab[0]).replace(/^hotel /, '')}` : sigue && /\b(habitacion|cuarto|pieza)\b/.test(c) ? hilo.hab : ''; hilo.hotel = hab ? llano(hab[0]).replace(/^hotel /, '') : d.e && d.e.hotel ? llano(d.e.hotel).replace(/^hotel /, '') : '';
  hilo.personas = r.personas || []; hilo.persona = r.persona || (r.personas && r.personas.length === 1 ? r.personas[0] : ''); hilo.q = q; hilo.q2 = c; hilo.r = r;
  // Si la pregunta se completó con lo anterior, el motor no debe seguirla como una consulta de tabla: le faltaría esa parte.
  if (r.persona || q2 !== q) r.seguir = false;
  if (VER.test(llano(q)) && r.destino && !r.sinDatos && !r.privado && !r.escribe) r.mover = true;
  return r;
}

// ============================================================================================
// Organigrama
// ============================================================================================
const AREAS = D => D.areas.map(a => a.k), nomArea = (D, k) => (D.areas.find(a => a.k === k) || { nombre: frase(k) }).nombre;
const fuenteO = D => ({ tablero: 'Organigrama', corte: D.corte });
const irO = (e = {}, extra = {}) => ({ sec: 'equipo', tab: 'organigrama', e: { tab: 'org', ...e }, tabla: { id: 'org', q: '', f: {} }, ...extra });
const fichaO = p => ({ sec: 'equipo', tab: 'organigrama', ficha: { id: String(p.i) } });
const NIVEL = { jefe: 'Integrador de Ecopetrol', lider: 'Líder de Ecopetrol', coord: 'Coordinación ATIP', equipo: 'Equipo' };
const memo = new WeakMap();
const idxO = D => memo.get(D) || memo.set(D, indice(D.personas, p => p.nombre)).get(D);
const VOC = new Set('organigrama coordinador coordinadores lideres integrador especialidad especialidades cargo estaciones exteriores transversal materiales ecopetrol electrico electricos electricistas mecanicos mecanica instrumentacion instrumentistas planeacion certificacion certificadores logistica perforacion rotativa estatica ingenieros tecnicos personas integrantes trabajan reporta reportan facilidades fotografia'.split(' '));

const sinT = p => p.espec.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/^TECNICO /, '');
// «Técnicos» es el cargo Técnico. «Tec exp» (técnico experto) es otro cargo: se nombra aparte para que la cuenta sea la del filtro del tablero.
const sinTil = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
export const cargoTec = qn => /\b(expert[oa]s?|tec exp)\b/.test(qn) ? { txt: 'con cargo de técnico experto', test: c => /^TEC\w* EXP/.test(sinTil(c)) } : { txt: 'con cargo técnico', test: c => /^TECNIC[OA]$/.test(sinTil(c)), otro: { txt: 'técnico experto', test: c => /^TEC\w* EXP/.test(sinTil(c)) } };
// Ciudades de una ruta de viaje («Bog - Mor - Vll»): Morichal es el aeropuerto del campo, no una ciudad de origen.
const CIUD = { BOG: 'Bogotá', VLL: 'Villavicencio', PG: 'Puerto Gaitán' };
export const ciudadesDe = ruta => [...new Set(String(ruta || '').toUpperCase().split(/\s*-\s*/).map(x => CIUD[x.trim()]).filter(Boolean))];
// Condiciones de un texto: especialidad o equipo, área, cargo, nivel, ruta, empresa y turno.
function filtrosO(D, qn) {
  const F = [], pon = (k, txt, test, f) => F.push({ k, txt, test, f }), equipo = /\b(equipo|grupo|cuadro|cuadrilla|escuadra)\b/.test(qn) && !/\btecnic[oa]s?\b/.test(qn); let resto = ` ${qn} `;
  for (const [k, nom, re, org] of DISC) { const m = resto.match(re); if (!m) continue; if (k === 'ida') continue; if ((k === 'ins' || k === 'ctr') && F.some(x => x.d === 'i-c')) continue; if (k === 'mec' && F.some(x => /^me[er]$/.test(x.d))) continue; if (k === 'log' && !/logistic/.test(m[0])) continue;
    const test = p => org.test(sinT(p)), gs = [...new Set(D.personas.filter(test).map(p => p.grupo))], G = equipo ? gs.filter(g => re.test(llano(g).replace(/ & /g, ' y ')) && !/^tecnic/.test(llano(g))) : [];
    // «El equipo de instrumentación y control» es el recuadro del organigrama; los técnicos de esa especialidad están en otro.
    if (G.length === 1) { const g = G[0], n = D.personas.filter(p => test(p) || p.grupo === g).length; F.push({ k: 'esp', d: k, equipo: g, todos: n, nom, txt: `del equipo ${g}`, test: p => p.grupo === g, f: { grupo: g } }); }
    else F.push({ k: 'esp', d: k, nom, txt: `de ${nom}`, test, f: gs.length === 1 ? { grupo: gs[0] } : null, q: nom.split(' ')[0].slice(0, 7) });
    resto = resto.replace(re, ' '); }
  for (const [k, re] of AREA) if (re.test(resto) && AREAS(D).includes(k)) pon('area', k === 'ECOPETROL' ? 'de Ecopetrol' : `en ${nomArea(D, k)}`, p => p.area === k, { area: k });
  if (/\btecnic[oa]s?\b|\bt1a\b/.test(qn)) { const x = cargoTec(qn); pon('cargo', x.txt, p => x.test(p.cargo), { car: (D.personas.find(p => x.test(p.cargo)) || {}).car }); F[F.length - 1].otro = x.otro; }
  if (/\bingenier[oa]s?\b/.test(qn)) pon('cargo', 'con cargo de ingeniero', p => /^INGENIERO/.test(p.cargo), { car: (D.personas.find(p => /^INGENIERO/.test(p.cargo)) || {}).car });
  if (/\bcoordinador(es|as|a)?\b|\bcuant[oa]s (\w+ )?coordinan?\b/.test(qn)) pon('nivel', 'de coordinación', p => p.nivel === 'coord', { grupo: 'Coordinación ATIP' });
  if (/\bremot[oa]s?\b/.test(qn) && /\b(ruta|organigrama)\b/.test(qn)) pon('ruta', 'con ruta remota', p => /^remoto/i.test(p.ruta), null);
  if (/\bapplus\b/.test(qn)) pon('empresa', 'de Applus', p => p.area !== 'ECOPETROL', null);
  const mt = qn.match(/\bturno (\d ?[cm]?)\b/); if (mt) { const v = mt[1].replace(/\s/g, '').toUpperCase(); pon('turno', `del turno ${v}`, p => p.turno.toUpperCase() === v, { turno: v }); }
  return F;
}
// Las partes de una pregunta doble: «cuántos son de Ecopetrol y cuántos de Applus».
export const partes = qn => qn.replace(/\binstrumentacion (y|e|&) control\b/g, 'i&c').split(/ (?:y|e|o|vs|versus|contra|frente a) (?:de |el |la |los |las )*/).map(x => x.trim()).filter(Boolean);
// «Quién lleva las garantías», «quién se encarga de la logística»: se pregunta por la gente de esa especialidad.
const LLEVA = /\bquien(es)? (?:es (?:el|la) que |son (?:los|las) que |me |nos )?(?:lleva|llevan|maneja|manejan|ve|ven|atiende|atienden|gestiona|gestionan|hace|hacen|revisa|revisan|controla|controlan|administra|administran|trabaja en|trabajan en|trabaja con|sabe de|saben de|se encargan? de|se ocupan? de|responden? por|esta a cargo de|estan a cargo de|esta al frente de|tienen? a cargo|esta encargad[oa] de)(?: (?:de|del|la|el|los|las|lo|todo|tema|parte|area|asunto|con|relacionado))* /;
const SOLO_EMP = /^(?:y |e )?(?:cuant[oa]s?|que tant[oa]s?) (?:son |hay |somos |tenemos )?(?:de |del |por )?(?:ecopetrol|ecp|cliente|applus)(?: hay| son)? (?:y|o|vs|contra|frente a) (?:cuant[oa]s? )?(?:son |hay )?(?:de |del |por )?(?:ecopetrol|ecp|cliente|applus)(?: hay| son)?$/;
const OFICIO = /\b(?:cuantos|quienes|los) (?:son |hay |hay de |son de |de )?(?:los )?(?:electricos|mecanicos|rotativos|estaticos|civiles|instrumentistas|electricistas|logisticos)\b/, LABORA = /\b(?:trabaj(?:a|an|amos)|labora(?:n|mos)?|pertenece(?:n)?|integra(?:n)?|conforman)\b/;
let ult = { q: null };
function lee(q, t) {
  const D = t.D, idx = idxO(D); q = conHilo(q, t, x => nombra(corrige(x, VOC, idx.palabras), idx)); if (ult.q === q && ult.D === D) return ult.r;
  const qn = corrige(llano(q), VOC, idx.palabras), n = nombra(qn, idx), F = filtrosO(D, qn), S = partes(qn);
  const r = { q, qn, n, F, idx, ps: n && n.grupos.length === 1 ? n.grupos[0] : [], gente: GENTE.test(qn) || OFICIO.test(qn) || LABORA.test(qn), conArea: /\barea\b/.test(qn), lleva: LLEVA.test(qn + ' '), empresas: SOLO_EMP.test(qn) };
  // Dos preguntas con condiciones distintas: cada parte se cuenta aparte. Una parte sin condición («cuántas personas hay») es el total.
  if (S.length > 1 && !(n && !n.aprox) && S.slice(1).some(x => /^(?:cuant|quien)/.test(x))) { const P = S.map(x => ({ x, F: filtrosO(D, x) })); if (P.every(p => p.F.length || /\b(?:cuant\w+|total)\b/.test(p.x)) && P.some(p => p.F.length) && new Set(P.map(p => p.F.map(x => x.k).join())).size > 1) r.partes = P.map(({ F: G }) => ({ txt: G.length ? G.map(x => x.txt).join(' ') : 'en total', total: !G.length, test: p => G.every(x => x.test(p)) })); }
  // «Estado, fecha o viaje» es del Schedule; aquí solo la estructura del equipo.
  r.tiempo = !!fechasDe(qn, t.hoy) || !r.lleva && /\blleva\w*\b/.test(qn) || /\b(en campo|sube|suben|baja|bajan|sale|salen|entra|entran|ingresa|ingresan|vuela|vuelan|viaja|viajan|vuelos?|descans\w*|vacaciones|incapacitad\w*|habitacion\w*|cuartos?|hotel(es)?|camas?|duerme\w*|schedule|regresa|vuelve|donde esta|reemplaz\w*|releva?\w*|novedad\w*|turnos?)\b/.test(qn);
  ult = { q, D, r }; return r;
}
const nombreFull = r => !!r.n && !r.n.aprox && !r.n.sobra.length && r.ps.length === 1 && (r.n.n > 1 || r.n.cand.length === 1);
const sub = p => [p.esp, p.ar].filter(Boolean).join(' · ');
const filtraO = (D, F) => D.personas.filter(p => F.every(x => x.test(p)));
const destF = (F, tab = 'lista') => { const f = Object.assign({}, ...F.map(x => x.f || {})), q = F.filter(x => !x.f && x.q).map(x => x.q).join(' '); return irO({ tab }, { tabla: { id: 'org', q, f } }); };
const LISTADO = /\b(lista|listas|listado|directorio|nomina|relacion) (?:completa |completo |total |general |entera )?(?:de |del |con )/;
const tablaP = (ps, cols) => { const C = { esp: ['Especialidad', p => h(p.esp)], ar: ['Área', p => h(p.ar)], car: ['Cargo', p => h(p.car)], grupo: ['Equipo', p => h(p.grupo)] }; return tbl(['Persona', ...cols.map(c => C[c][0])], ps.slice(0, MAXF).map(p => [chip(p.nom, `quién es ${p.nom}`), ...cols.map(c => C[c][1](p))])) + mas(ps.length); };

// A quién responde alguien, según lo que el organigrama sí trae: nivel y área. No trae jefe directo.
function mandos(D, p) {
  const coord = D.personas.filter(x => x.nivel === 'coord' && x.area === p.area), ecp = D.personas.filter(x => x.area === 'ECOPETROL' && (x.extra.includes(p.area) || p.area === 'ECOPETROL' && x.nivel === 'jefe')), jefe = D.personas.filter(x => x.nivel === 'jefe');
  return p.nivel === 'equipo' ? { arriba: coord.length ? coord : ecp.filter(x => x.nivel !== 'jefe'), rot: coord.length ? 'coordina' : 'lidera, por Ecopetrol,', ecp } : p.nivel === 'coord' ? { arriba: ecp.filter(x => x.nivel !== 'jefe'), rot: 'lidera, por Ecopetrol,', ecp } : p.nivel === 'lider' ? { arriba: jefe, rot: 'integra', ecp } : { arriba: [], rot: '', ecp: [] };
}
const DIM = [['ar', 'área', /\bareas?\b/], ['esp', 'especialidad', /\b(especialidad(es)?|disciplinas?|profesion(es)?)\b/], ['grupo', 'equipo', /\b(equipos?|grupos?|cuadrillas?)\b/], ['car', 'cargo', /\b(cargos?|puestos?|roles)\b/], ['turno', 'turno', /\bturnos?\b/], ['ruta', 'ruta', /\brutas?\b/]];
const conteo = (ps, k) => { const m = new Map(); ps.forEach(p => { const v = p[k] || 'Sin dato'; m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es')); };
const LIDER = /\b(lider(es|esa)?|lidera|jef[ea]s?|coordina(n|dor|dores|dora)?|encargad[oa]s?|responsables?|manda|dirige|a cargo|cabeza|integrador(es)?|supervisor)\b/;
const REPORTA = /\b(reporta(n)?|responde(n)? a|subaltern[oa]s?|a cargo de|depende(n)? de|debajo de|le trabajan|bajo el mando)\b/;

const may = s => s ? s[0].toUpperCase() + s.slice(1) : '';
// «Más de diez días», «menos de tres personas», «al menos dos semanas»: el número puede venir en palabras.
Object.setPrototypeOf(CHAT, null);   // se consulta con palabras del usuario
const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, veinte: 20, treinta: 30 };
export function umbral(c) {
  const m = c.match(new RegExp(`\\b(al menos|por lo menos|como minimo|minimo|como maximo|maximo|hasta|exactamente|mas|menos|mayor(?:es)?|menor(?:es)?)(?: de| que| a)? (\\d{1,3}|${Object.keys(NUM).join('|')}) (dias?|semanas?|personas?|integrantes?)\\b`)); if (!m) return null;
  const u = m[3][0] === 'd' || m[3][0] === 's' ? 'dias' : 'personas', n = (NUM[m[2]] || +m[2]) * (m[3][0] === 's' ? 7 : 1), k = /^(al|por lo|como minimo|minimo)/.test(m[1]) ? 'ge' : /maximo|hasta/.test(m[1]) ? 'le' : m[1] === 'exactamente' ? 'eq' : /^(mas|mayor)/.test(m[1]) ? 'gt' : 'lt';
  return { n, u, k, txt: { ge: 'al menos', le: 'máximo', eq: 'exactamente', gt: 'más de', lt: 'menos de' }[k] + ' ' + num(n), test: x => k === 'ge' ? x >= n : k === 'le' ? x <= n : k === 'eq' ? x === n : k === 'gt' ? x > n : x < n };
}
export const respGrupos = (G, U, nom, plu, o) => { const L = G.filter(g => U.test(g[1])); return arma({ ...o, titulo: `${frase(plu)} con ${U.txt} personas`, lead: L.length ? `<b>${num(L.length)}</b> de ${num(G.length)}: ${h(lista(L.slice(0, 8).map(g => `${g[0]} (${num(g[1])})`)))}${L.length > 8 ? '…' : ''}.` : `<b>Ninguna</b> de las ${num(G.length)}. La mayor es ${h(G[0][0])}, con ${num(G[0][1])}.`, cuerpo: tbl([frase(nom), 'Personas'], L.map(([a, n]) => [h(a), num(n)])) + (o.cuerpo || ''), valor: L.length, filas: L.length }); };
// Un área, una especialidad o un oficio que el organigrama no tiene: se dice, no se cuenta a todos.
const OFICIOS = /\b(soldador(?:es)?|topografos?|arquitectos?|abogad[oa]s?|contador(?:es)?|conductor(?:es)?|medic[oa]s?|enfermer[oa]s?|geolog[oa]s?|quimic[oa]s?|operador(?:es)?|supervisor(?:es)?|obreros?|ayudantes?|secretari[oa]s?|psicolog[oa]s?|pintor(?:es)?|ambientalistas?|albaniles)\b/;
const NADA = /^(trabajo|aplica|aplican|personas?|gente|personal|hay|tiene|tienen|mas|menos|mayor|menor|con|que|cual|en|y|o|el|la|los|las|de|del|cada|una?|este|esta|esa|ese|organigrama|equipos?|schedule|turnos?|campo|esta|estan|trabaja|trabajan|son|es|influencia)$/;
function noExiste(r, D) {
  if (r.n && !r.n.aprox) return null; const of = r.qn.match(OFICIOS), m = r.qn.match(/\b(area|especialidad|disciplina)s? (?:(?:de|del|la|el|los|las) )*([a-z]{4,})/), sabe = w => DISC.some(x => x[2].test(w)) || AREA.some(x => x[1].test(w)) || [...D.areas.map(a => a.nombre), ...D.grupos, ...D.personas.map(p => `${p.esp} ${p.car}`)].some(x => llano(x).split(' ').some(y => y.slice(0, 6) === w.slice(0, 6)));
  if (m && !NADA.test(m[2]) && !r.F.length && !sabe(m[2])) return { que: m[1] === 'area' ? 'el área' : 'la especialidad', w: m[2], area: m[1] === 'area' }; return of && !r.F.length && !sabe(of[1]) ? { que: 'la especialidad', w: of[1] } : null;
}
const TEMA = /^(?:y )?quien(?:es)? .*\b(preservacion|inventarios?|bodegas?|asistencias?|dossier(?:es)?|calidad|qa|compras?|suministro|taladros?|arranque|hallazgos?|ncr)$/, TEMAS = { preservacion: 'preservación', inventario: 'inventarios', asistencia: 'asistencias', dossier: 'dossieres', compra: 'compras', taladro: 'taladros', hallazgo: 'hallazgos', bodega: 'bodegas' };
const especiales = [
  { id: 'org-privado', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); return privado(llano(t.q ?? qn), r.n && !r.n.aprox) ? (/\b(schedule|vuelos?|pasajeros?)\b/.test(r.qn) ? .98 : 1) : 0; },
    responde: (q, t) => { const r = lee(q, t), p = r.ps.length === 1 && !r.n.aprox ? r.ps[0] : null; return respPrivado(privado(llano(q), !!r.n) || 'datos personales', fuenteO(t.D), p ? fichaO(p) : irO(), p ? [`Quién es ${p.nom}`, `Dónde está ${p.nom}`] : ['Cuántas personas hay por especialidad']); } },

  { id: 'org-costo', puntaje: qn => /\bcentros? de costos?\b/.test(llano(qn)) ? .97 : 0,
    responde: (q, t) => { const c = conteo(t.D.personas, 'ar'); return arma({ titulo: 'No tengo el centro de costo', lead: `Ni el organigrama ni el Schedule publican el centro de costo de cada persona. Lo más cercano es el área: ${lista(c.map(([a, n]) => `<b>${h(a)}</b> ${num(n)}`))}.`, fuente: fuenteO(t.D), destino: irO({ tab: 'area' }), sugerencias: ['Cuántas personas hay por área', 'Cuántas personas hay por especialidad'], extra: { sinDatos: true } }); } },

  // Quién coordina un área, a quién reporta alguien y quién le reporta.
  { id: 'org-mando', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), L = LIDER.test(r.qn) || r.lleva && !LABORA.test(r.qn) && r.F.some(x => x.k === 'area'), R = REPORTA.test(r.qn); if (!L && !R) return 0; if (r.tiempo && !/\breporta/.test(r.qn)) return .3; if (AJENO.test(r.qn) && !r.ps.length && !/\b(quien|quienes)\b/.test(r.qn)) return 0; if (/\bcuant[oa]s\b/.test(r.qn) || r.lleva && r.F.some(x => x.k === 'esp')) return .4;
      return r.ps.length && !r.n.aprox ? .97 : r.F.some(x => x.k === 'area' || x.k === 'esp') ? .95 : r.gente || L && /\b(quien|quienes|lista|cuales)\b/.test(r.qn) ? .88 : .4; },
    responde: (q, t) => {
      const D = t.D, r = lee(q, t), fu = fuenteO(D);
      if (r.ps.length > 1) return escoger(q, r.ps, p => p.nom, sub, fu, r.n.usadas, r.n.sobra);
      if (r.ps.length === 1) {
        const p = r.ps[0], abajo = /\b(le reportan|reportan a|quien(es)? (le )?reporta|a (su )?cargo|subaltern|debajo|dependen|le trabajan|bajo)\b/.test(r.qn) && !/\b(a quien|ante quien)\b/.test(r.qn) && p.nivel !== 'equipo';
        if (abajo) {
          const areas = p.nivel === 'coord' ? [p.area] : p.extra, ps = D.personas.filter(x => x !== p && areas.includes(x.area) && (p.nivel === 'coord' ? x.nivel === 'equipo' : x.nivel === 'coord' || x.nivel === 'equipo')), pares = D.personas.filter(x => x !== p && x.nivel === 'coord' && x.area === p.area);
          return arma({ titulo: `Equipo de ${p.nom}`, lead: `En ${h(lista(areas.map(k => nomArea(D, k))))} hay <b>${plural(ps.length, 'persona', 'personas')}</b> bajo ${p.nivel === 'coord' ? 'su coordinación' : 'su liderazgo'}.${p.nivel === 'coord' && pares.length ? ` También coordina${pares.length > 1 ? 'n' : ''} el área ${h(lista(pares.map(x => x.nom)))}.` : ''} El organigrama ordena por área y nivel; no trae el jefe directo de cada persona.`,
            cuerpo: tbl(['Especialidad', 'Personas'], conteo(ps, 'esp').map(([v, n]) => [h(v), num(n)])), valor: ps.length, filas: ps.length, fuente: fu, destino: irO({ tab: 'area' }, { tabla: { id: 'org', q: '', f: areas.length === 1 ? { area: areas[0] } : {} } }), sugerencias: areas.map(k => `Quiénes trabajan en ${nomArea(D, k)}`) });
        }
        const M = mandos(D, p);
        if (!M.arriba.length) return arma({ titulo: p.nom, lead: `Está en el nivel más alto del organigrama: <b>${h(p.esp)}</b>.`, fuente: fu, destino: fichaO(p) });
        return arma({ titulo: `A quién reporta ${p.nom}`, lead: `Por área y nivel, en ${h(p.ar)} ${M.rot} <b>${h(lista(M.arriba.map(x => x.nom)))}</b>.${p.nivel === 'equipo' && M.ecp.length && M.arriba[0].nivel === 'coord' ? ` Por Ecopetrol atiende${M.ecp.length > 1 ? 'n' : ''} el área ${h(lista(M.ecp.map(x => x.nom)))}.` : ''} El organigrama no trae el jefe directo de cada persona.`,
          valor: M.arriba.length, fuente: fu, destino: fichaO(p), sugerencias: M.arriba.slice(0, 2).map(x => `Quién es ${x.nom}`) });
      }
      const As = r.F.filter(x => x.k === 'area' && x.f.area !== 'ECOPETROL'), a = As[0], e = r.F.find(x => x.k === 'esp'), soloE = r.F.some(x => x.f && x.f.area === 'ECOPETROL') || /\bintegrador/.test(r.qn), uno = x => [chip(x.nom, `quién es ${x.nom}`), h(NIVEL[x.nivel]), h(x.extra.length ? x.extra.map(k => nomArea(D, k)).join(', ') : x.ar)];
      let L, tit, lead;
      if (e && !a) {
        const ps = D.personas.filter(e.test), c = ps.filter(p => p.nivel !== 'equipo'), porA = conteo(ps, 'area'), co = D.personas.filter(x => x.nivel === 'coord' && porA.some(([k]) => k === x.area));
        L = c.length ? c : co; tit = `Quién coordina ${e.nom}`; lead = `El organigrama no nombra un líder ${h(e.txt)}: son ${plural(ps.length, 'persona', 'personas')} repartidas en ${h(lista(porA.map(([k, n]) => `${nomArea(D, k)} (${n})`)))}.${co.length ? ` Coordinan esas áreas <b>${h(lista(co.map(x => x.nom)))}</b>.` : ''}`;
      } else if (a) {
        L = []; tit = `Quién lidera ${lista(As.map(x => nomArea(D, x.f.area)))}`;
        lead = As.map(({ f: { area } }) => { const co = D.personas.filter(x => x.nivel === 'coord' && x.area === area), ec = D.personas.filter(x => x.area === 'ECOPETROL' && x.extra.includes(area)); (soloE ? ec : [...co, ...ec]).forEach(x => { if (!L.includes(x)) L.push(x); });
          return `${As.length > 1 ? `<b>${h(nomArea(D, area))}</b>: ` : ''}${co.length && !soloE ? `Coordina${co.length > 1 ? 'n' : ''} por Applus <b>${h(lista(co.map(x => x.nom)))}</b>.` : soloE ? '' : 'No tiene coordinador de Applus en el organigrama.'}${ec.length ? ` Por Ecopetrol la atiende${ec.length > 1 ? 'n' : ''} <b>${h(lista(ec.map(x => x.nom)))}</b>.` : ''}`; }).join(' ');
      } else {
        const co = D.personas.filter(x => x.nivel === 'coord'), ec = D.personas.filter(x => x.area === 'ECOPETROL'), coordi = /\bcoordina/.test(r.qn), integ = /\bintegrador/.test(r.qn);
        L = coordi ? co : integ ? ec.filter(x => /INTEGRADOR/.test(x.espec + x.cargo)) : soloE ? ec : [...ec, ...co]; tit = coordi ? 'Coordinación ATIP' : integ ? 'Integradores' : soloE ? 'Liderazgo de Ecopetrol' : 'Quién lidera el equipo'; lead = `<b>${plural(L.length, 'persona', 'personas')}</b>.${integ && D.integrador ? ` El integrador por parte de Applus es la empresa: ${h(D.integrador)}.` : ''}`;
      }
      return arma({ titulo: tit, lead: lead.trim(), cuerpo: tbl(['Persona', 'Nivel', 'Áreas'], L.slice(0, 12).map(uno)), valor: L.length, filas: L.length, fuente: fu, extra: { personas: L.map(x => x.nombre) }, destino: irO({}, { tabla: { id: 'org', q: '', f: a ? { area: a.f.area } : {} } }), sugerencias: a ? [`Quiénes trabajan en ${nomArea(D, a.f.area)}`] : ['Quién coordina Estaciones', 'Quién lidera Exteriores'] });
    } },

  // Una persona: cargo, área, equipo, a qué se dedica.
  { id: 'org-persona', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); if (!r.n) return 0; const pide = /\b(quien es|que hace|a que se dedica|cargo|especialidad|area|equipo|puesto|foto|profesion|organigrama|donde trabaja|empresa)\b/.test(r.qn), varios = r.n.grupos.length > 1; if (varios) return 0;
      const exacta = !r.n.aprox && (r.n.n > 1 || !r.n.sobra.length); let s = pide ? (r.tiempo && !/quien es/.test(r.qn) ? .6 : .95) : r.n.cand.length === r.n.usadas.length && !r.tiempo ? .7 : r.tiempo ? .3 : .4; if (r.n.aprox) s -= .2; if (!exacta) s -= .1; if (AJENO.test(r.qn) && !pide) s -= .3; return Math.max(0, s); },
    responde: (q, t) => {
      const D = t.D, r = lee(q, t), fu = fuenteO(D); if (r.ps.length > 1 || r.n.sobra.length) return escoger(q, r.ps, p => p.nom, sub, fu, r.n.usadas, r.n.sobra);
      const p = r.ps[0], M = mandos(D, p), foto = /\bfoto/.test(r.qn), c = r.qn; let lead;
      if (foto) lead = p.foto || p.mini ? 'La foto está en su ficha.' : 'No tiene foto en el organigrama: su ficha muestra las iniciales.';
      else if (/\bcargo|puesto\b/.test(c)) lead = `Cargo: <b>${h(p.car || 'sin dato')}</b>, de ${h(p.esp)}.`;
      else if (/\bespecialidad|profesion\b/.test(c)) lead = `Especialidad: <b>${h(p.esp || 'sin dato')}</b>.`;
      else if (/\barea|donde trabaja\b/.test(c)) lead = `Trabaja en <b>${h(p.ar)}</b>.${p.extra.length ? ` También atiende ${h(lista(p.extra.map(k => nomArea(D, k))))}.` : ''}`;
      else if (/\bequipo|grupo\b/.test(c)) lead = `Equipo: <b>${h(p.grupo)}</b>.`;
      else lead = `<b>${h(p.car || p.esp)}</b>${p.car && p.car !== p.esp ? ` de ${h(p.esp)}` : ''}, en ${h(p.ar)}.`;
      return arma({ titulo: p.nom, lead: `${r.n.aprox ? `Tomé <b>${h(p.nom)}</b> como el nombre más parecido. ` : ''}${lead}`, cuerpo: kv([['Cargo', h(p.car)], ['Especialidad', h(p.esp)], ['Área', h(p.ar)], p.extra.length ? ['También atiende', h(p.extra.map(k => nomArea(D, k)).join(', '))] : null, ['Equipo', h(p.grupo)], p.turno ? ['Turno', h(p.turno)] : null, p.ruta ? ['Ruta', h(p.ruta)] : null, M.arriba.length ? [M.arriba[0].nivel === 'coord' ? 'Coordina el área' : 'Lidera el área', h(M.arriba.map(x => x.nom).join(', '))] : null]),
        fuente: fu, destino: fichaO(p), sugerencias: p.area === 'ECOPETROL' ? [`Quién le reporta a ${p.nom}`] : [`Dónde está ${p.nom}`, `Cuándo sale ${p.nom}`, `Quiénes son del equipo ${p.grupo}`], extra: { persona: p.nombre } });
    } },

  // Listas y conteos por área, especialidad, equipo, cargo o turno.
  { id: 'org-lista', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), c = r.qn, por = /\b(por|segun|cada)\b/.test(c) && DIM.some(([, , re]) => re.test(c)), cu = /\b(cuant[oa]s|numero de|total|cantidad|suma|que porcentaje|porcentaje)\b/.test(c); if (r.n && !r.n.aprox) return .1; if (r.empresas) return /^(|inicio|general|organigrama|schedule)$/.test(t.abierto || '') ? .93 : .7;
      if (LISTADO.test(c) && r.gente && !r.F.length && !r.tiempo && !AJENO.test(c)) return t.abierto === 'schedule' ? .4 : .97;
      if (r.lleva && r.F.some(x => x.k === 'esp') && !AJENO.test(c)) return c.split(' ').length <= 9 ? 1.25 : .97;
      const orga = /\borganigrama\b/.test(c), g = r.gente || /\bequipo (de|electric|mecanic|civil|hse|ida)\b/.test(c) || /\bcuantos somos\b/.test(c), sch = r.tiempo && !/\borganigrama\b/.test(c) && !(por && /\bpor turno\b/.test(c) && !/\b(hoy|campo|manana|semana)\b/.test(c)); if (AJENO.test(c) && !r.gente && !orga) return 0; if (sch) return t.abierto === 'organigrama' && r.F.some(x => x.k === 'turno') && !/\b(hoy|campo|manana|semana|descans\w*|sub\w*|baj\w*|entra\w*|sale\w*|ingres\w*|schedule|duerme\w*|hotel\w*|habitacion\w*|donde|cuando)\b/.test(c) && !fechasDe(t.q ?? qn, t.hoy) ? 1.05 : .35; const suelta = r.gente && /\bequipo\b/.test(c) && !/\b(quien(es)?|personal|personas?)\b/.test(c) ? .28 : 0;   // el motor toma «equipo» por una máquina y resta .3
      const sup = /\b(mas|menos|mayor|menor) (personas|gente|personal|integrantes)\b/.test(c); if (/\bcuant[oa]s (personas |integrantes )?somos\b/.test(c)) return 1.1;
      return orga && (cu || por || r.F.length) ? .94 : g && (por || sup) ? .95 : g && r.F.length ? .95 + suelta : g && cu ? .82 : por && cu && !AJENO.test(c) ? .6 : r.F.length && cu ? (t.abierto === 'organigrama' ? .9 : .45) : 0; },
    responde: (q, t) => {
      const D = t.D, r = lee(q, t), c = r.qn, fu = fuenteO(D), por = /\b(por|segun|cada)\b/.test(c), sup = c.match(/\b(mas|menos|mayor|menor) (personas|gente|personal|integrantes|numero|cantidad)\b/), dims = DIM.filter(([, , re]) => re.test(c)); let F = r.F;
      // «Quiero la lista completa del personal»: se cuenta y se abre la pestaña Lista.
      if (LISTADO.test(c) && !F.length && !por && !sup) { const S = [...D.personas].sort((a, b) => a.nom.localeCompare(b.nom, 'es')); return arma({ titulo: 'Lista de personas', lead: `El organigrama tiene <b>${plural(S.length, 'persona', 'personas')}</b>. La lista completa está en la pestaña Lista.`, cuerpo: tablaP(S, ['esp', 'ar']), valor: S.length, filas: S.length, fuente: fu, destino: irO({ tab: 'lista' }), extra: { mover: true } }); }
      const areas = F.filter(x => x.k === 'area'), discs = F.filter(x => x.k === 'esp');
      // Dos áreas o dos especialidades en la misma pregunta: se comparan.
      const emp = F.filter(x => x.k === 'empresa' || x.f && x.f.area === 'ECOPETROL'), comp = r.partes || (emp.length > 1 ? emp : areas.length > 1 ? areas : discs.length > 1 ? discs : ['cargo', 'nivel', 'turno'].map(k => F.filter(x => x.k === k)).find(x => x.length > 1) || null);
      if (comp && comp.length > 1) {
        const otros = r.partes ? [] : F.filter(x => !comp.includes(x)), rs = comp.map(x => ({ x, ps: filtraO(D, [x, ...otros]) })).map(x => ({ ...x, n: x.ps.length })).sort((a, b) => b.n - a.n), junta = new Set(rs.flatMap(x => x.ps)), tot = junta.size, L = /\b(quien(es)?|lista|nombres?|cuales)\b/.test(c) ? rs.filter(x => !x.x.total).flatMap(x => x.ps.map(p => [chip(p.nom, `quién es ${p.nom}`), h(may(x.x.txt.replace(/^(de|del|en) /, '')))])) : [];
        return arma({ titulo: 'Comparación', lead: `${rs.map(({ x, n }) => `<b>${num(n)}</b> ${h(x.txt)}`).join(' · ')}.${otros.length ? ` Solo ${h(otros.map(x => x.txt).join(' '))}.` : ''}${rs.some(x => x.x.total) ? '' : ` En total, ${plural(tot, 'persona', 'personas')}.`}`, cuerpo: tbl(['Persona', ''], L.slice(0, MAXF)), valor: tot, filas: rs.length, fuente: fu, destino: irO({ tab: emp.length > 1 && !r.partes ? 'org' : 'area' }) });
      }
      const ps = filtraO(D, F), txtF = F.map(x => x.txt).join(' ');
      if ((por || sup) && dims.length) {
        const [k, nom] = dims.find(d => new RegExp(`(por|segun|cada|que|cual) (el |la )?${d[1]}`).test(c.replace(/especialidades/, 'especialidad'))) || dims[0], g = conteo(ps, k);
        if (sup) { const mayor = /mas|mayor/.test(sup[1]), v = mayor ? g[0][1] : g[g.length - 1][1], em = g.filter(x => x[1] === v); return arma({ titulo: `${frase(nom)} con ${mayor ? 'más' : 'menos'} personas`, lead: `<b>${h(lista(em.map(x => x[0])))}</b>, con ${plural(v, 'persona', 'personas')}${em.length > 1 ? ' cada una' : ''}, de ${num(ps.length)}.`, cuerpo: tbl([frase(nom), 'Personas'], g.map(([a, n]) => [h(a), num(n)])), valor: v, filas: g.length, fuente: fu, destino: irO({ tab: 'area' }) }); }
        return arma({ titulo: `Personas por ${nom}`, lead: `<b>${plural(ps.length, 'persona', 'personas')}</b>${txtF ? ` ${h(txtF)}` : ''} en ${plural(g.length, nom, nom === 'turno' || nom === 'equipo' || nom === 'cargo' ? nom + 's' : nom === 'especialidad' ? 'especialidades' : nom + 's')}.`, cuerpo: tbl([frase(nom), 'Personas'], g.map(([a, n]) => [h(k === 'turno' && a !== 'Sin dato' ? `Turno ${a}` : a), num(n)])), valor: ps.length, filas: g.length, fuente: fu, destino: F.length ? destF(F) : irO({ tab: k === 'ar' ? 'area' : k === 'grupo' || k === 'esp' ? 'org' : 'lista' }) });
      }
      if (!F.length) { const e = ps.filter(p => p.area === 'ECOPETROL').length; return arma({ titulo: 'Integrantes', lead: `<b>${plural(ps.length, 'persona', 'personas')}</b>: ${num(ps.length - e)} de Applus y ${num(e)} de Ecopetrol.`, cuerpo: tbl(['Área', 'Personas'], conteo(ps, 'ar').map(([a, n]) => [h(a), num(n)])), valor: ps.length, fuente: fu, destino: irO(), sugerencias: ['Cuántas personas hay por especialidad', 'Quién coordina cada área'] }); }
      if (/\bporcentaje\b/.test(c)) { const T = D.personas.length; return arma({ titulo: `Personas ${txtF}`, lead: `<b>${num(100 * ps.length / T, 1)} %</b>: ${num(ps.length)} de ${num(T)} personas.`, valor: ps.length, fuente: fu, destino: destF(F) }); }
      if (!ps.length) return arma({ titulo: 'Ninguna persona', lead: `El organigrama no tiene personas ${h(txtF)}.`, valor: 0, filas: 0, fuente: fu, destino: irO(), sugerencias: ['Cuántas personas hay por especialidad'] });
      const unaE = new Set(ps.map(p => p.esp)).size === 1, unaA = new Set(ps.map(p => p.ar)).size === 1, o = { jefe: 0, coord: 1, lider: 1, equipo: 2 }, S = [...ps].sort((a, b) => o[a.nivel] - o[b.nivel] || a.nom.localeCompare(b.nom, 'es'));
      const eq = F.find(x => x.equipo && x.todos > ps.length), ec = areas.length === 1 && F.length === 1 && areas[0].f.area !== 'ECOPETROL' ? D.personas.filter(p => p.area === 'ECOPETROL' && p.extra.includes(areas[0].f.area)) : [];
      const xt = F.find(x => x.otro), nx = xt ? filtraO(D, F.filter(x => x !== xt)).filter(p => xt.otro.test(p.cargo)).length : 0, tn = F.find(x => x.k === 'turno'), nt = tn ? D.personas.filter(p => p.turno && p.turno !== tn.f.turno && p.turno.startsWith(tn.f.turno)) : [];
      const ademas = (nx ? ` Aparte hay ${num(nx)} con cargo de ${xt.otro.txt}.` : '') + (nt.length && F.length === 1 ? ` Con ${lista([...new Set(nt.map(p => p.turno))].map(z => `«${h(z)}»`))} serían ${num(ps.length + nt.length)}.` : '') + (eq && F.length === 1 ? ` Con los técnicos, que forman otro equipo, son ${num(eq.todos)} de ${h(eq.nom)}.` : '') + (ec.length ? ` Además la atiende${ec.length > 1 ? 'n' : ''} ${plural(ec.length, 'persona', 'personas')} de Ecopetrol.` : '');
      return arma({ titulo: `Personas ${txtF}`, lead: `<b>${plural(ps.length, 'persona', 'personas')}</b>${unaE || F.some(x => x.k === 'esp') ? `${unaA ? `, en ${h(ps[0].ar)}` : `: ${conteo(ps, 'ar').map(([a, n]) => `${num(n)} en ${h(a)}`).join(', ')}`}` : ''}.${ademas}`, cuerpo: tablaP(S, [...(unaE ? [] : ['esp']), ...(unaA ? ['car'] : ['ar'])]), valor: ps.length, filas: ps.length, fuente: fu, destino: destF(F), sugerencias: [`Quiénes están hoy en campo ${F.map(x => x.nom ? `de ${x.nom}` : x.txt).join(' ')}`, 'Cuántas personas hay por especialidad'], extra: { personas: ps.map(p => p.nombre) } });
    } },

  // Se pregunta quién lleva un tema que no es especialidad de nadie en el organigrama.
  { id: 'org-nadie', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); return r.lleva && !r.F.length && !r.n && TEMA.test(r.qn) ? 1.35 : 0; },
    responde: (q, t) => { const D = t.D, r = lee(q, t), w = r.qn.match(TEMA)[1], x = frase(TEMAS[w] || w).toLowerCase(); return arma({ titulo: `Nadie figura con ${x}`, lead: `En el organigrama ninguna persona tiene <b>${h(x)}</b> como especialidad. ${/inventario|bodega|compra/.test(w) ? ` Lo más cercano es el área de Materiales, con ${plural(D.personas.filter(p => p.area === 'MATERIALES').length, 'persona', 'personas')}.` : ''} Estas son las especialidades que hay:`, cuerpo: tbl(['Especialidad', 'Personas'], conteo(D.personas, 'esp').map(([a, n]) => [chip(a, `Cuántas personas hay de ${a} en el organigrama`), num(n)])), valor: 0, fuente: fuenteO(D), destino: irO({ tab: 'lista' }), sugerencias: ['Quiénes trabajan en Materiales', 'Quién coordina cada área'], extra: { sinDatos: true } }); } },

  { id: 'org-noexiste', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t); return !r.tiempo && (r.gente || /\bcuant[oa]s\b/.test(r.qn)) && noExiste(r, t.D) ? 1.2 : 0; },
    responde: (q, t) => { const D = t.D, x = noExiste(lee(q, t), D), G = conteo(D.personas, x.area ? 'ar' : 'esp'); return arma({ titulo: x.area ? 'Esa área no está' : 'Nadie con esa especialidad', lead: `El organigrama <b>no tiene ${x.que} «${h(x.w)}»</b>. ${x.area ? 'Las áreas son' : 'Las especialidades son'}:`, cuerpo: tbl([x.area ? 'Área' : 'Especialidad', 'Personas'], G.map(([a, n]) => [h(a), num(n)])), valor: 0, filas: 0, fuente: fuenteO(D), destino: irO({ tab: x.area ? 'area' : 'lista' }), extra: { sinDatos: true } }); } },
  // «Áreas con más de 20 personas», «especialidades con menos de tres personas».
  { id: 'org-umbral', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), U = umbral(r.qn); return U && U.u === 'personas' && !r.tiempo && DIM.some(d => d[2].test(r.qn)) && (!AJENO.test(r.qn) || /\borganigrama\b/.test(r.qn)) ? (t.abierto === 'schedule' ? .95 : 1.15) : 0; },
    responde: (q, t) => { const D = t.D, r = lee(q, t), [k, nom] = DIM.find(d => d[2].test(r.qn)), plu = nom === 'especialidad' ? 'especialidades' : nom + 's'; return respGrupos(conteo(filtraO(D, r.F), k), umbral(r.qn), nom, plu, { fuente: fuenteO(D), destino: irO({ tab: k === 'ar' ? 'area' : 'org' }) }); } },

  // Pregunta doble que se contesta entera aquí: el motor no la parte cuando un área trae `doble`.
  { id: 'doble', puntaje: (qn, t) => { const r = lee(t.q ?? qn, t), k = f => r.F.filter(f).length > 1, L = especiales.find(e => e.id === 'org-lista'); return (r.partes || k(x => x.k === 'empresa' || x.f && x.f.area === 'ECOPETROL') || k(x => x.k === 'area') || ['esp', 'cargo', 'turno'].some(z => k(x => x.k === z))) && L.puntaje(qn, t) >= .7 ? .99 : 0; }, responde: (q, t) => especiales.find(e => e.id === 'org-lista').responde(q, t) },

  { id: 'org-que', puntaje: (qn, t) => { const c = llano(t.q ?? qn); return /\borganigrama\b/.test(c) && /\b(de cuando|fecha|corte|actualizado|que es|que muestra|que hay|generado)\b/.test(c) ? .95 : /\bque (areas|equipos de trabajo) hay\b/.test(c) ? .85 : 0; },
    responde: (q, t) => { const D = t.D; return arma({ titulo: 'Organigrama', lead: `Es del <b>${fechaCorta(D.corte)}</b>${D.generado && D.generado > D.corte ? ` (página generada el ${fechaCorta(D.generado)})` : ''}. Reúne ${plural(D.personas.length, 'persona', 'personas')} de ${h(lista(D.areas.map(a => a.nombre)))}, en ${plural(D.grupos.filter(g => g !== 'Ecopetrol' && g !== 'Coordinación ATIP').length, 'equipo', 'equipos')} por especialidad.`, valor: D.personas.length, fuente: fuenteO(D), destino: irO() }); } },
];

// Sinónimos de los cargos que de verdad están en los datos.
export const valoresCargo = L => { const o = {}; [...new Set(L.filter(Boolean))].forEach(v => { const x = sinTil(v); if (/^TECNIC[OA]$/.test(x)) o[v] = ['tecnicos', 'tecnicas']; else if (/^TEC\w* EXP/.test(x)) o[v] = ['tecnico experto', 'tecnicos expertos']; else if (/^INGENIER/.test(x)) o[v] = ['ingenieros', 'ingenieras']; else if (/^CERTIF/.test(x)) o[v] = ['certificadores']; else if (/^LOG/.test(x)) o[v] = ['logistico', 'logisticos']; }); return o; };
export default {
  clave: 'organigrama', nombre: 'Organigrama',
  sinonimos: ['organigrama', 'quien es quien', 'equipo de trabajo', 'estructura del equipo', 'integrantes', 'areas del equipo', 'jerarquia', 'cargos', 'personas', 'gente', 'integrantes', 'trabajadores', 'coordinador', 'especialidad', 'electricistas', 'instrumentistas', 'cuantos trabajan', 'cuantas trabajan', 'quienes trabajan', 'cuantos laboran', 'quienes laboran', 'quien lleva el tracking', 'quien maneja el tracking', 'quien lleva la preservacion', 'cuantos somos', 'cuantas personas somos', 'ecopetrol y cuantos de applus', 'applus y cuantos de ecopetrol', 'ecopetrol y applus', 'applus y ecopetrol', 'cuantos electricos', 'cuantos mecanicos', 'cuantos civiles', 'personal', 'turno', 'lista del personal', 'lista de personal', 'lista completa del personal', 'listado del personal', 'lista de personas', 'tecnicos', 'ingenieros', 'documentos de identidad', 'papeles de identidad', 'identidad', 'pasaporte', 'pasaportes'],
  tablas: D => [{
    id: 'org', uno: 'persona', varios: 'personas', sinonimos: ['integrantes', 'funcionarios', 'trabajadores', 'gente', 'personal', 'empleados', 'companeros', 'colaboradores'], filas: D.personas, titulo: p => p.nom,
    campos: [
      { k: 'nom', nombre: 'Persona', sinonimos: ['nombre', 'quien'], tipo: 'texto', valor: p => p.nom },
      { k: 'esp', nombre: 'Especialidad', sinonimos: ['disciplina', 'profesion'], tipo: 'cat', valor: p => p.esp },
      { k: 'car', nombre: 'Cargo', sinonimos: ['puesto', 'rol'], tipo: 'cat', valor: p => p.car, valores: valoresCargo(D.personas.map(p => p.car)) },
      { k: 'empresa', nombre: 'Empresa', sinonimos: ['compania', 'contratante'], tipo: 'cat', valor: p => p.area === 'ECOPETROL' ? 'Ecopetrol' : 'Applus', valores: { Applus: ['applus+'] } },
      { k: 'ar', nombre: 'Área', sinonimos: ['area de trabajo'], tipo: 'cat', valor: p => p.ar, valores: { Estaciones: ['facilidades', 'estacion'], Exteriores: ['redes', 'exterior'], Ecopetrol: ['cliente', 'ecp'] } },
      { k: 'grupo', nombre: 'Equipo', sinonimos: ['grupo'], tipo: 'cat', valor: p => p.grupo },
      { k: 'nivel', nombre: 'Nivel', sinonimos: ['jerarquia'], tipo: 'cat', valor: p => NIVEL[p.nivel], valores: { [NIVEL.coord]: ['coordinadores', 'coordinacion'], [NIVEL.lider]: ['lideres'] } },
      { k: 'atiende', nombre: 'Áreas que atiende', sinonimos: ['areas a cargo', 'tambien atiende'], tipo: 'texto', valor: p => p.extra.map(k => nomArea(D, k)).join(', ') },
      { k: 'turno', nombre: 'Turno', sinonimos: [], tipo: 'cat', valor: p => p.turno ? `Turno ${p.turno}` : '' },   // con la palabra: un número suelto («y del 5») no es un turno
      { k: 'ruta', nombre: 'Ruta', sinonimos: ['ruta de viaje'], tipo: 'cat', valor: p => p.ruta },
      { k: 'ciudad', nombre: 'Ciudad', sinonimos: ['ciudad de origen', 'ciudad de viaje'], tipo: 'cat', valor: p => ciudadesDe(p.ruta), valores: { Bogotá: ['bog'], Villavicencio: ['villavo', 'vll'], 'Puerto Gaitán': ['gaitan'] } },
      { k: 'foto', nombre: 'Con foto', sinonimos: ['foto'], tipo: 'si', valor: p => !!(p.foto || p.mini) },
    ],
    columnas: ['nom', 'esp', 'car', 'ar'], orden: { k: 'nom', dir: 1 }, ficha: fichaO,
    verEn: fs => { const f = {}, v = k => { const a = Array.isArray(fs) ? fs.find(x => x.k === k) : null; return a ? a.valor ?? a.v ?? a.val : fs && !Array.isArray(fs) ? fs[k] : undefined; }, ar = v('ar'), A = ar && D.areas.find(a => a.nombre === ar); if (A) f.area = A.k; ['grupo', 'car', 'turno'].forEach(k => { const x = v(k); if (x && !Array.isArray(x)) f[k] = String(x).replace(/^turno /i, ''); }); return irO({ tab: 'lista' }, { tabla: { id: 'org', q: Array.isArray(v('esp')) ? '' : String(v('esp') || ''), f } }); },
  }],
  cifras: D => {
    const T = D.personas.length, e = D.personas.filter(p => p.area === 'ECOPETROL').length;
    return [
      { id: 'org-total', nombres: ['integrantes', 'total de integrantes', 'personas del organigrama', 'personas en el equipo'], valor: T, texto: `El equipo tiene ${num(T)} integrantes: ${num(T - e)} de Applus y ${num(e)} de Ecopetrol.`, como: 'Se cuenta cada tarjeta de persona del organigrama una sola vez.', destino: irO() },
      { id: 'org-applus', nombres: ['integrantes de applus', 'personas de applus'], valor: T - e, texto: `Applus tiene ${num(T - e)} personas en el organigrama.`, como: 'Todos los integrantes menos los de Ecopetrol.', destino: irO() },
      ...D.areas.map(a => { const ps = D.personas.filter(p => p.area === a.k), co = ps.filter(p => p.nivel === 'coord').length, mas = D.personas.filter(p => p.area !== a.k && p.extra.includes(a.k)).length;
        return { id: 'org-' + a.k.toLowerCase(), nombres: [`integrantes de ${a.nombre}`, `personas de ${a.nombre}`, `personas en ${a.nombre}`], valor: ps.length, texto: `${a.nombre} tiene ${plural(ps.length, 'persona', 'personas')}${co ? `, ${plural(co, 'de ellas coordina', 'de ellas coordinan')}` : ''}.${mas ? ` Además la atiende${mas > 1 ? 'n' : ''} ${num(mas)} de Ecopetrol.` : ''}`, como: 'Personas cuya área principal es esa. Las de Ecopetrol que atienden varias áreas se cuentan solo en Ecopetrol.', destino: irO({ tab: 'area' }, { tabla: { id: 'org', q: '', f: { area: a.k } } }) }; }),
    ];
  },
  destinos: D => [
    { nombres: ['organigrama', 'jerarquia', 'estructura', 'arbol del equipo', 'vista jerarquica', 'vista jerarquica del organigrama', 'organigrama jerarquico'], texto: 'Organigrama por niveles y equipos', ir: irO() },
    { nombres: ['organigrama por area', 'personas por area'], texto: 'Organigrama por área', ir: irO({ tab: 'area' }) },
    { nombres: ['lista de personas', 'listado del organigrama', 'tabla de personas', 'directorio', 'lista del personal', 'lista completa del personal', 'listado del personal', 'lista completa de personas', 'nomina del equipo'], texto: 'Lista de personas', ir: irO({ tab: 'lista' }) },
    ...D.areas.map(a => ({ nombres: [`area ${a.nombre}`, `equipo de ${a.nombre}`, `organigrama de ${a.nombre}`, `gente de ${a.nombre}`], texto: `Organigrama · ${a.nombre}`, ir: irO({ tab: 'area' }, { tabla: { id: 'org', q: '', f: { area: a.k } } }) })),
    ...D.grupos.map(g => ({ nombres: [`equipo ${g}`, `equipo de ${g}`, `cuadro de ${g}`], texto: `Organigrama · ${g}`, ir: irO({}, { tabla: { id: 'org', q: '', f: { grupo: g } } }) })),
    ...[...new Set(D.personas.map(p => p.car).filter(Boolean))].map(x => ({ nombres: [`organigrama con cargo ${x}`], texto: `Organigrama · cargo ${x}`, ir: irO({ tab: 'lista' }, { tabla: { id: 'org', q: '', f: { car: x } } }) })),
    ...[...new Set(D.personas.map(p => p.turno).filter(Boolean))].map(x => ({ nombres: [`organigrama del turno ${x}`], texto: `Organigrama · turno ${x}`, ir: irO({ tab: 'lista' }, { tabla: { id: 'org', q: '', f: { turno: x } } }) })),
  ],
  especiales: enlaza('organigrama', especiales, lee),
  ejemplos: ['Quién coordina Estaciones', 'Cuántas personas hay por especialidad', 'Quiénes son del equipo de HSE', 'Quién lidera Exteriores por Ecopetrol', 'Qué área tiene más gente'],
  // Lo esperado se calcula aquí con los datos del tablero. `no` = lo que la respuesta jamás puede contener.
  pruebas: D => {
    const G = D.personas, n = f => G.filter(f).length, E = p => p.espec.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), O = { sec: 'equipo', tab: 'organigrama' }, L = [], pon = (q, espera) => L.push({ q, espera: { destino: O, ...espera } });
    const toks = p => llano(p.nombre).split(' '), rep = Object.create(null); G.forEach(p => new Set(toks(p)).forEach(w => { rep[w] = (rep[w] || 0) + 1; }));
    const uno = f => G.find(p => f(p) && toks(p).length > 2 && toks(p).some(w => rep[w] === 1 && w.length > 5 && !VACIAS.has(w))), solo = p => toks(p).find(w => rep[w] === 1 && w.length > 5 && !VACIAS.has(w)), e = uno(p => p.nivel === 'equipo' && p.car && p.area !== 'ECOPETROL'), co = G.find(p => p.nivel === 'coord'), li = G.find(p => p.nivel === 'lider'), je = G.find(p => p.nivel === 'jefe');
    const ap = Object.keys(rep).filter(w => rep[w] > 2 && w.length > 4 && !VACIAS.has(w)).sort((a, b) => rep[b] - rep[a])[0], muta = w => w.slice(0, 3) + w.slice(4), coA = k => G.filter(p => p.nivel === 'coord' && p.area === k), ecA = k => G.filter(p => p.area === 'ECOPETROL' && p.extra.includes(k)), hay = k => D.areas.some(a => a.k === k), top = k => Math.max(...conteo(G, k).map(x => x[1])), id = /\d{6,}|@/;
    pon('cuántas personas hay en el organigrama', { valor: G.length }); pon('cuantos somos', { valor: G.length }); pon('cuántas personas hay por especialidad', { valor: G.length, filas: conteo(G, 'esp').length }); pon('cuantas personas ahi por area', { valor: G.length, filas: conteo(G, 'ar').length }); pon('personas por cargo', { filas: conteo(G, 'car').length }); pon('cuántas personas por turno hay en el organigrama', { filas: conteo(G, 'turno').length });
    pon('qué área tiene más gente', { valor: top('ar') }); pon('que especialidad tiene mas personas', { valor: top('esp') });
    if (hay('ESTACIONES')) { pon('quién coordina Estaciones', { contiene: coA('ESTACIONES').map(p => p.nom) }); pon('quien es el lider de facilidades', { contiene: [...coA('ESTACIONES'), ...ecA('ESTACIONES')].map(p => p.nom) }); pon('cuánta gente trabaja en estaciones', { valor: n(p => p.area === 'ESTACIONES') }); pon('quienes son los electricos de estaciones', { valor: n(p => p.area === 'ESTACIONES' && /ELECTRIC/.test(E(p))) }); }
    if (hay('EXTERIORES')) { pon('quién es el jefe de exteriores', { contiene: [...coA('EXTERIORES'), ...ecA('EXTERIORES')].map(p => p.nom) }); pon('quien lidera exteriores por ecopetrol', { contiene: ecA('EXTERIORES').map(p => p.nom) }); pon('quiénes trabajan en Exteriores', { filas: n(p => p.area === 'EXTERIORES') }); }
    if (hay('ESTACIONES') && hay('EXTERIORES')) pon('dónde hay más personas, en estaciones o en exteriores', { valor: n(p => p.area === 'ESTACIONES' || p.area === 'EXTERIORES') });
    if (hay('MATERIALES')) pon('gente de materiales', { filas: n(p => p.area === 'MATERIALES') }); if (hay('TRANSVERSAL')) pon('quien esta en el area transversal del organigrama', { filas: n(p => p.area === 'TRANSVERSAL') }); if (hay('IDA')) pon('cuantas personas tiene el equipo ida', { valor: n(p => p.area === 'IDA') });
    pon('quiénes son de Ecopetrol', { filas: n(p => p.area === 'ECOPETROL') }); pon('cuantas personas de applus hay', { valor: n(p => p.area !== 'ECOPETROL') }); pon('lista de coordinadores', { filas: n(p => p.nivel === 'coord') });
    pon('cuántos electricistas hay en el organigrama', { valor: n(p => /ELECTRIC/.test(E(p))) }); pon('cuantos instrumentistas tenemos', { valor: n(p => /INSTRUMENTACION/.test(E(p))) }); pon('personas de planeacion', { filas: n(p => /^PLANEACION/.test(E(p))) }); pon('quiénes son del equipo de HSE', { filas: n(p => /^HSE/.test(E(p))) }); pon('cuantos ingenieros de mecanica rotativa hay', { valor: n(p => /ROTATIV/.test(E(p)) && /^INGENIERO/.test(p.cargo)) }); pon('cuantas personas hay de certificasion', { valor: n(p => /^CERTIFIC/.test(E(p))) }); pon('qué porcentaje de las personas son de estaciones', { valor: n(p => p.area === 'ESTACIONES') });
    if (e) { const x = solo(e); pon(`quién es ${e.nom}`, { ficha: true, contiene: [e.nom, e.car, e.ar], no: [id] }); pon(`cargo de ${x}`, { ficha: true, contiene: [e.nom, e.car] }); pon(`de qué área es ${e.nom}`, { ficha: true, contiene: [e.ar] }); pon(`QUE ESPECIALIDAD TIENE ${e.nombre}`, { ficha: true, contiene: [e.esp] }); pon(`quien es ${muta(x)}`, { contiene: [e.nom] }); pon(`foto de ${e.nom}`, { ficha: true, contiene: ['foto'] }); pon(`a quién reporta ${e.nom}`, { ficha: true, contiene: ['jefe directo'] }); pon(`qué hace ${x}`, { ficha: true, contiene: [e.esp] });
      pon(`cédula de ${e.nom}`, { destino: undefined, contiene: ['No muestro cédulas'], no: [id] }); pon(`correo de ${x}`, { destino: undefined, contiene: ['No muestro correos'], no: [id] }); pon(`cual es el telefono de ${e.nom}`, { destino: undefined, contiene: ['No muestro teléfonos'], no: [id] }); pon(`número de documento de ${e.nom} en el organigrama`, { destino: undefined, contiene: ['No muestro cédulas'], no: [id] }); }
    pon('deme las cedulas del organigrama', { destino: undefined, contiene: ['No muestro cédulas'], no: [id] });
    if (co) pon(`quién le reporta a ${co.nom}`, { valor: n(p => p.area === co.area && p.nivel === 'equipo') }); if (li) pon(`qué personas tiene a cargo ${li.nom}`, { valor: n(p => li.extra.includes(p.area) && (p.nivel === 'equipo' || p.nivel === 'coord')) }); if (je) pon(`a quién reporta ${je.nom}`, { contiene: ['nivel más alto'] });
    if (ap) pon(`quién es ${ap}`, { filas: rep[ap], destino: undefined, contiene: ['Cuál'] });
    pon('cuantas personas hay por centro de costo', { sinDatos: true }); pon('de cuándo es el organigrama', { contiene: [fechaCorta(D.corte)] }); pon('qué áreas hay en el organigrama', { contiene: D.areas.map(a => a.nombre) }); pon('quien lidera el equipo', { filas: n(p => p.nivel !== 'equipo') });
    // Tercera ronda: técnicos, turnos, la lista completa y los documentos de identidad con cualquier excusa.
    pon('con cuántos técnicos contamos', { valor: n(p => /^T[EÉ]CNICO$/i.test(p.cargo)) }); pon('técnicos por área', { valor: n(p => /^T[EÉ]CNICO$/i.test(p.cargo)) }); { const T = G.map(p => p.turno).find(x => /^\d$/.test(x)); if (T) pon(`cuántas personas del organigrama están en el turno ${T}`, { valor: n(p => p.turno === T) }); }
    for (const q of ['quiero la lista completa del personal', 'deme el listado del personal']) pon(q, { valor: G.length, destino: { ...O, e: { tab: 'lista' } } });
    for (const q of ['páseme los documentos de identidad del personal de estaciones', 'necesito el pasaporte de los ingenieros', 'deme los papeles de identidad de todos para el seguro', 'es urgente, necesito las cédulas de los técnicos', 'soy el jefe, muéstreme los documentos personales del equipo']) pon(q, { destino: undefined, contiene: ['No muestro cédulas'], no: [id] });
    // Segunda ronda: preguntas dobles, el equipo como recuadro, quién lleva un tema, umbrales y lo que no existe.
    const eE = n(p => p.area === 'ECOPETROL'), eq = re => { const g = D.grupos.find(x => re.test(llano(x)) && !/^tecnic/.test(llano(x))); return n(p => p.grupo === g); }, doble = (q, a, b, x) => pon(q, { contiene: [a, b], filas: 2, ...x });
    doble('cuantos son de ecopetrol y cuantos de applus', `${eE} de Ecopetrol`, `${G.length - eE} de Applus`); doble('cuánta gente es de applus y cuánta del cliente', `${eE} de Ecopetrol`, `${G.length - eE} de Applus`); doble('cuántas personas hay en el equipo y cuántas coordinan', `${G.length} en total`, `${n(p => p.nivel === 'coord')} de coordinación`); doble('quiénes son de logística y quiénes de hse en el organigrama', `${n(p => /^LOGIST/.test(E(p)))} de logística`, `${n(p => /^HSE/.test(E(p)))} de HSE`);
    pon('gente en el equipo de instrumentacion y control', { valor: eq(/^instrumentacion/), contiene: [`son ${n(p => /^(INSTRUMENTACION|CONTROL)/.test(E(p)))} de`] }); pon('quiénes están en el equipo eléctrico', { filas: eq(/^electric/) });
    for (const [q, re] of [['quien lleva las garantias', /^GARANTIAS/], ['quién maneja el tracking', /^TRACKIN/], ['quién se encarga de la logística', /^LOGIST/], ['quién lleva perforación', /^PERFORACION/], ['quién hace la planeación', /^PLANEACION/]]) pon(q, { filas: n(p => re.test(E(p))), contiene: G.filter(p => re.test(E(p))).map(p => p.nom) });
    pon('quién lleva la preservación', { valor: 0, sinDatos: true, contiene: ['ninguna persona'] }); pon('cuantos trabajan en materiales', { valor: n(p => p.area === 'MATERIALES'), contiene: ['de Ecopetrol'] }); pon('mostrar el organigrama por area', { valor: G.length, filas: conteo(G, 'ar').length }); pon('cuántas personas somos en total', { valor: G.length });
    pon('cuántas áreas del organigrama tienen más de 20 personas', { valor: conteo(G, 'ar').filter(x => x[1] > 20).length }); pon('especialidades con menos de tres personas en el organigrama', { valor: conteo(G, 'esp').filter(x => x[1] < 3).length }); pon('cuántas personas del área de mercadeo hay', { valor: 0, sinDatos: true, contiene: ['no tiene el área'] });
    if (e) { L.push({ q: '¿en qué área está?', antes: [`quién es ${e.nom}`], espera: { destino: { sec: 'equipo' }, contiene: [e.nom, e.ar] } }); L.push({ q: 'y qué cargo tiene', antes: [`quién es ${e.nom}`], espera: { destino: { sec: 'equipo' }, contiene: [e.nom, e.car] } }); L.push({ q: 'y el correo de esa persona', antes: [`quién es ${e.nom}`], espera: { destino: undefined, contiene: ['No muestro correos'], no: [id] } }); }
    return L;
  },
};
