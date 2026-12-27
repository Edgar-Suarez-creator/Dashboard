// Lenguaje del asistente: convierte una pregunta en español en piezas que el motor puede comparar con los datos.
// No conoce ningún tablero. Todo trabaja sobre texto «plano»: minúsculas, sin tildes y con un solo espacio.
export const plano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ').trim();
// Clave de un código: sin signos ni ceros a la izquierda. «CASE-0580», «case 580» y «Case0580» dan «case580».
export const clave = s => plano(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(p => p.replace(/\d+/g, d => d.replace(/^0+(?=\d)/, ''))).join('');
const juntar = s => s.replace(/\b([ah]c)[\s-]1\b/g, '$11');   // «HC-1», «hc 1» → «hc1»

// --- Raíz de una palabra: iguala plural y género («vencidas», «vencido» → «vencid») -----------
const FIJAS = { dias: 'dia', mes: 'mes', meses: 'mes', tres: 'tres', gas: 'gas', bus: 'bus', mas: 'mas', menos: 'menos', atras: 'atras', lunes: 'lunes', martes: 'martes', miercoles: 'miercoles', jueves: 'jueves', viernes: 'viernes', dossieres: 'dossier', dossiers: 'dossier', dosier: 'dossier', dosieres: 'dossier', dosiers: 'dossier', dossierres: 'dossier', status: 'estad', estatus: 'estad', tags: 'tag', clusters: 'cluster', clousters: 'cluster', clouster: 'cluster', kits: 'kit', skids: 'skid', pads: 'pad', ncrs: 'ncr', odbs: 'odb', odss: 'ods' };
const memoR = new Map();
Object.setPrototypeOf(FIJAS, null);   // se consulta con palabras del usuario: «constructora» (raíz «constructor») no puede dar con lo propio de los objetos
export function raiz(p) {
  if (FIJAS[p]) return FIJAS[p];
  let r = memoR.get(p);
  if (r !== undefined) return r;
  r = p;
  if (!/\d/.test(r) && r.length > 3) {
    if (/ces$/.test(r)) r = r.slice(0, -3) + 'z';
    else if (/[^aeiou]es$/.test(r) && r.length > 4) r = r.slice(0, -2);
    else if (/[aeiou]s$/.test(r)) r = r.slice(0, -1);
    if (r.length > 4 && /[aoe]$/.test(r)) r = r.slice(0, -1);
  }
  if (memoR.size > 60000) memoR.clear();
  memoR.set(p, r);
  return r;
}

// --- Palabras sin contenido --------------------------------------------------------------------
// RELLENO: se quitan también de los nombres con los que se compara («fecha de entrega» = «fecha entrega»).
export const RELLENO = new Set('de del la el los las lo en a al un una unos unas se le les que con su sus me nos es son e'.split(' '));
// VACIAS: palabras de la pregunta que no cambian el resultado. Las que sí lo cambian (sin, no, por, y, o…) no están aquí.
export const VACIAS = new Set((`cual cuales cuando donde quien quienes como hay habra hubo haber ha han he esta estan estaba estaban estar este esto estos estas ese esa eso esos esas aquel aquella
 tiene tienen tengo tenemos tenia tenian tener lleva llevan llevamos queda quedan sigue siguen existe existen son es era eran sea sean ser fue fueron va van vamos voy ir puede pueden puedo podria quiero quisiera necesito deseo
 favor porfa porfavor gracias hola buenas buenos tardes noches oiga oye mire usted digame diga dime decir decirme dame deme deje me mi mis nos nuestra nuestro nuestros nuestras para pues responde responden ya aun todavia tambien ahora entonces actualmente actual actuales momento
 informacion info dato datos relacion respecto sobre acerca general exactamente ahi alli alla aca aqui asi si tal saber conocer sabe revisar consultar consulta indique indiqueme muestre muestreme mostrar muestra muestrame ver veamos vea lista liste listar listado listeme lista listame enumere
 registrado registrada registrados registradas total totales todo toda todos todas cada cuyo cuya cuyos cuyas cosa cosas parte tipo cuanto cuanta cuantos cuantas cantidad numero
 plataforma tablero tableros dashboard pantalla seccion pestana sistema actualidad encuentra encuentran hace hacer hizo haga tocan toca debe deben deberia mismo misma mismos mismas solo solamente unicamente esten sean nada algo alguien alguno alguna algunos algunas algun ningun ninguna ninguno
 tan sepa sepan sepamos sabemos haya hayan tenga tengan exista existan publicados publicadas publicado publicada
 aparece aparecen figura figuran corresponde corresponden pertenece pertenecen situacion quedo caso paso pasa pasan calcula calculan calculado significa mas menos asignado asignados asignada asignadas`).split(/\s+/));

// --- Verbos ----------------------------------------------------------------------------------------
// Un verbo conjugado nunca es un nombre propio. Los corrientes (acumular, tener, tocar…) no cambian el resultado; los de estado (cerrar, llegar,
// vencer…) pueden señalar un campo o un valor: «se cerraron en mayo» es la fecha de cierre. `verboDe(palabra)` → { inf, estado } o undefined.
const CORRIENTE = `acumular juntar concentrar reunir registrar presentar mostrar manejar tocar aportar quedar representar repartir agrupar cargar sacar llevar reportar encabezar liderar superar alcanzar necesitar usar ocupar sobrepasar rebasar gastar demorar tardar durar contar figurar pasar bajar apuntar arrojar dejar mirar andar montar tomar alojar hospedar sumar totalizar almacenar guardar destacar predominar abundar aglomerar cobijar agarrar completar
 coger deber suceder ocurrir corresponder exceder poseer responder vender sostener comprender recoger ver aparecer pertenecer requerir cubrir repetir existir vivir reunir recaer caer traer tener mantener contener obtener poner estar haber ser ir dar`.split(/\s+/);
const DE_ESTADO = `cerrar abrir llegar vencer aprobar enviar entregar ejecutar realizar comprar recibir terminar finalizar iniciar arrancar empezar comenzar programar levantar firmar salir entrar ingresar faltar aprobar avalar revisar crear radicar emitir solicitar pagar liberar instalar construir fabricar perforar devolver rechazar atrasar retrasar adelantar resolver solucionar atender hacer visitar inspeccionar registrar detectar encontrar reportar cancelar suspender subir viajar volar descansar dormir trabajar cumplir inspeccionar calibrar probar despachar movilizar completar`.split(/\s+/);
const IRREG = { acumular: '', tener: 'tiene tienen tuvo tuvieron tenia tenian tendra tendran tenga tengan', dar: 'da dan dio dieron daba daban dara daran', ir: 'va van iba iban fue fueron ira iran', estar: 'esta estan estuvo estuvieron estaba estaban estara estaran', ser: 'son era eran sera seran fueron sea sean', haber: 'hay habia hubo habra haya hayan hubieron', poner: 'pone ponen puso pusieron pondra', traer: 'trae traen trajo trajeron', caer: 'cae caen cayo cayeron caera caeran', recaer: 'recae recaen recayo', hacer: 'hace hacen hizo hicieron hacia hacian hara haran haga hagan', ver: 've ven vio vieron ves', salir: 'sale salen salio salieron salian saldra saldran salga salgan', mantener: 'mantiene mantienen mantuvo', contener: 'contiene contienen', obtener: 'obtiene obtienen obtuvo', sostener: 'sostiene sostienen', coger: 'coge cogen cogio cogieron coja', recoger: 'recoge recogen recogio', construir: 'construye construyen construyo construyeron', contar: 'cuenta cuentan conto contaron contamos', mostrar: 'muestra muestran mostro mostraron', cerrar: 'cierra cierran cerro cerraron cerraran cerrara cierren cierre cerraban cerramos cerrar', empezar: 'empieza empiezan empezo empezaron empezaran', comenzar: 'comienza comienzan comenzo comenzaron comenzaran', aprobar: 'aprueba aprueban aprobo aprobaron aprobara aprobaran aprueben', probar: 'prueban probo probaron', volar: 'vuela vuelan volo volaron volaran', atender: 'atiende atienden atendio atendieron', devolver: 'devuelve devuelven devolvio devolvieron', resolver: 'resuelve resuelven resolvio resolvieron', encontrar: 'encuentra encuentran encontro encontraron', dormir: 'duerme duermen durmio durmieron dormia', requerir: 'requiere requieren requirio requirieron', repetir: 'repite repiten repitio', cumplir: 'cumple cumplen cumplio cumplieron' };
const NOMBRES = /^(?:cargo|carga|cargas|gasto|gana|marca|marco|obra|cuenta|cuentas|entrega|entregas|compra|compras|firma|visita|visitas|salida|entrada|montos?|prueba|pruebas|usos?|saque|pago|pagos|cobijas?|tomas?|dejo|cierre|cierres|avance|inicio|termino|registro|registros|reporte|reportes|revision|ingreso|ingresos|programa|programas|crea|abre|envio|envios|falta|faltas|suma|sumas|suman|atraso|retraso|reunion|guarda|deja|pase|corte|baja|bajas|sube|completa|completas|completo|abra|registre|destaca|llegada|reserva|toque|vivo|vive|parte|levante|toca|tocas|usa)$/;
const VERBOS = Object.create(null);
{
  const pon = (w, inf, estado) => { if (w.length > 1 && !NOMBRES.test(w) && !VERBOS[w]) VERBOS[w] = { inf, estado }; };
  for (const [lista, estado] of [[DE_ESTADO, true], [CORRIENTE, false]]) for (const inf of lista) {
    if (IRREG[inf]) for (const w of IRREG[inf].split(' ')) pon(w, inf, estado);
    if (inf.length < 4) continue;
    const r = inf.slice(0, -2), ar = inf.endsWith('ar'), car = r.endsWith('c') ? r.slice(0, -1) + 'qu' : r.endsWith('g') ? r + 'u' : r.endsWith('z') ? r.slice(0, -1) + 'c' : r;
    for (const s of ar ? ['a', 'an', 'o', 'aron', 'aba', 'aban', 'ando', 'aran', 'ara', 'arian', 'amos', 'ar', 'arse'] : ['e', 'en', 'io', 'ieron', 'ia', 'ian', 'iendo', inf.slice(-2) + 'an', inf.slice(-2) + 'a', inf.slice(-2), inf.slice(-2) + 'se']) if (!(IRREG[inf] && /^(?:a|an|e|en|o|io)$/.test(s))) pon(r + s, inf, estado);
    if (ar) { pon(car + 'e', inf, estado); pon(car + 'en', inf, estado); }
  }
}
export const verboDe = w => VERBOS[w];
// La raíz con la que un verbo se parece a su participio o a su fecha: «cerraron» → «cerr», «vencieron» → «venc».
export const troncoDe = inf => ({ abrir: 'abier', hacer: 'ejecut', realizar: 'ejecut', empezar: 'inici', comenzar: 'inici', arrancar: 'arran', terminar: 'termin', finalizar: 'final', devolver: 'devuel', resolver: 'cerr', solucionar: 'cerr', comprar: 'compr', levantar: 'levant', cerrar: 'cerr' }[inf] || inf.slice(0, Math.max(4, inf.length - 2)));

// --- Errores de escritura ------------------------------------------------------------------------
// Distancia con cambio de letras vecinas («pvoreedor»). Corta apenas pasa del límite.
export function distancia(a, b, max = 2) {
  const n = a.length, m = b.length;
  if (Math.abs(n - m) > max) return max + 1;
  let p2 = null, p = Array.from({ length: m + 1 }, (_, i) => i);
  for (let i = 1; i <= n; i++) {
    const f = [i]; let min = i;
    for (let j = 1; j <= m; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, f[j - 1] + 1, p[j - 1] + c);
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      f[j] = v; if (v < min) min = v;
    }
    if (min > max) return max + 1;
    p2 = p; p = f;
  }
  return p[m];
}
const tope = n => n < 4 ? 0 : n < 8 ? 1 : 2;
// Palabras corrientes, bien escritas: nunca son el error de otra («plata» no es «plate», «desde» no es «sede»).
const CORRIENTES = new Set(`desde hasta antes despues luego nunca siempre jamas veces cada otro otra mejor peor tenido tenida hecho hecha bien mal mucho mucha poco poca varios varias plata dinero vale valen valor costo cuesta cuestan precio encima debajo arriba abajo dentro fuera cerca lejos entre durante mientras aunque porque
 gente persona personas nombre lugar lado manera forma vez dia dias semana mes meses ano anos fecha hora horas hoy ayer manana tarde noche ahora corte cortes anterior siguiente pasado pasada proximo proxima primero primera segundo segunda tercero ultimo ultima mitad doble
 llega llegan llego llegado llegaron sale salen salio entra entran entro viene vienen vino pone ponen puso queda quedan falta faltan falto sobra sobran abre abren abrio cierra cierran cerro cerraron empieza empiezan empezo termina terminan termino paga pagan pago compra compran compraron vende debe deben hacer haciendo hecho dice dicen dijo pide piden pidio mando mandan mandado manda aprobo aprobado envia envian envio subio bajo bajaron subieron cambio cambiaron cambia
 nuevo nueva nuevos nuevas viejo vieja grande grandes pequeno chico alto alta altos altas bajos bajas medio media ultimos claro rapido lento listo lista sigue siguen van vamos ninguno alguna alguno cualquier cualquiera quiero quisiera puedo podemos necesito ayuda gracias favor clima perdon digo mejor cuenta cuentan costos salario sueldo telefono`.split(/\s+/).map(raiz));
// ¿`a` (de la pregunta) quiso decir `b`? Nunca con números ni códigos. Devuelve 0 (igual), 1, 2 o -1.
export function parecido(a, b) {
  if (a === b) return 0;
  if (CORRIENTES.has(a)) return -1;
  const la = a.length, lb = b.length;
  if (la - lb > 2 || lb - la > 2) return -1;
  const t = Math.min(tope(la), tope(lb));
  if (!t || (a[0] !== b[0] && la < 6) || /\d/.test(a) || /\d/.test(b)) return -1;
  const d = distancia(a, b, t);
  return d <= t ? d : -1;
}

// --- Números -------------------------------------------------------------------------------------
const UNI = { cero: 0, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
for (const [w, v] of Object.entries(UNI)) if (/cientos$|quinientos$/.test(w)) UNI[w.replace(/os$/, 'as')] = v;
const UNO9 = { un: 1, uno: 1, una: 1, ...Object.fromEntries(Object.entries(UNI).filter(([, v]) => v > 0 && v < 10)) };
for (const d of [UNI, UNO9]) Object.setPrototypeOf(d, null);
// «treinta y cinco» → 35, «ciento veinte» → 120. «uno/una» sueltos no se tocan: casi siempre son artículos.
export function numerosEnPalabras(q0) {
  // Fracciones y cantidades redondas: «la mitad» solo es 50 % cuando se compara con ella («no llegan ni a la mitad», «más de la mitad»).
  const q = q0.replace(/\b((?:mas|menos|pasan?|superan?|encima|debajo|arriba|abajo|llegan?|alcanzan?|alcanzado|llegado|estan?|van?) (?:ni )?(?:siquiera )?(?:de |a |al |en |por )?(?:ni a |a )?)(la mitad|(?:un|el) tercio|la tercera parte|(?:un|el) cuarto|la cuarta parte|tres cuart[oa]s(?: partes)?|(?:las )?dos (?:tercios|terceras partes))\b/g, (m, a, f) => `${a}${/mitad/.test(f) ? 50 : /^tres/.test(f) ? 75 : /dos (?:tercios|terceras)/.test(f) ? 66.7 : /terc/.test(f) ? 33.3 : 25} %`)
    .replace(/\b(un|dos|tres|cuatro|cinco|\d+) mill(?:on|ones) y medio\b/g, (m, n) => `${n === 'un' ? 1 : UNI[n] || n}.5 millones`).replace(/\bcero(?:s)?\b/g, 'cero'), ps = q.split(' '), out = [];
  for (let i = 0; i < ps.length; i++) {
    if (UNI[ps[i]] === undefined || (ps[i] === 'ciento' && ps[i - 1] === 'por')) { out.push(ps[i]); continue; }
    let v = UNI[ps[i]];
    if (v >= 100 && UNI[ps[i + 1]] < 100) v += UNI[ps[++i]];
    if (v % 100 >= 30 && v % 10 === 0 && ps[i + 1] === 'y' && UNO9[ps[i + 2]]) { v += UNO9[ps[i + 2]]; i += 2; }
    out.push(String(v));
  }
  // «2 mil quinientos» → 2500 · «mil doscientos» → 1200 · «quinientos mil» → 500000
  return out.join(' ').replace(/(^|[^\d\s] )mil millones\b/g, '$11000 millones').replace(/\b(\d{1,3}) mil (\d{1,3})\b(?! *(?:mil|%))/g, (m, a, b) => String(+a * 1000 + +b)).replace(/(^|[a-z] )mil (\d{1,3})\b(?! *(?:mil|%))/g, (m, a, b) => `${a}${1000 + +b}`).replace(/\b(mas|menos|pasan?|superan?|llegan?|encima|debajo|arriba|alcanzan?|exceden?) (de |a |ni a )?mil\b(?! mil)/g, (m, a, b) => `${a} ${b || ''}1000`);
}
// «1.500» → 1500 · «1,5» → 1.5 · «2.5» → 2.5
export const aNumero = s => { s = String(s).replace(/\s/g, ''); return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? +s.replace(/\./g, '').replace(',', '.') : +s.replace(',', '.'); };

// --- Fechas ---------------------------------------------------------------------------------------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], M3 = MESES.map(m => m.slice(0, 3));
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const RML = '(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)';
const RM = RML.slice(0, -1) + '|ene|feb|mar|abr|may|jun|jul|ago|sept?|set|oct|nov|dic)';
const pad = n => String(n).padStart(2, '0');
export const isoDe = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hoyIso = () => isoDe(new Date());
export const sumaDias = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const sumaMeses = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const finMes = ym => sumaDias(sumaMeses(ym, 1) + '-01', -1);
const diaSem = iso => new Date(iso + 'T00:00:00Z').getUTCDay();
export const lunesDe = iso => sumaDias(iso, -((diaSem(iso) + 6) % 7));
const mesN = m => m.startsWith('set') ? 8 : M3.indexOf(m.slice(0, 3));
const anio4 = a => a.length === 2 ? '20' + a : a;
export const fechaTexto = iso => iso ? `${+iso.slice(8, 10)} ${M3[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}` : '—';
export const mesTexto = ym => `${MESES[+ym.slice(5, 7) - 1]} de ${ym.slice(0, 4)}`;
// Sin año, el mes más cercano a hoy: en diciembre, «enero» es el que viene y «noviembre», el que pasó.
function mesCercano(i, hoy) {
  const a = +hoy.slice(0, 4), ahora = a * 12 + +hoy.slice(5, 7) - 1;
  const mejor = [a - 1, a, a + 1].map(x => [x, Math.abs(x * 12 + i - ahora)]).sort((x, y) => x[1] - y[1] || y[0] - x[0])[0];
  return `${mejor[0]}-${pad(i + 1)}`;
}
const valida = iso => { const d = new Date(iso + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : ''; };
const dia = (f, texto) => ({ desde: f, hasta: f, texto });
const mes = ym => ({ desde: ym + '-01', hasta: finMes(ym), texto: mesTexto(ym) });
const anio = a => ({ desde: `${a}-01-01`, hasta: `${a}-12-31`, texto: String(a) });
const sem = (hoy, n, texto) => { const l = sumaDias(lunesDe(hoy), 7 * n); return { desde: l, hasta: sumaDias(l, 6), texto }; };
function diaEn(iso, n) { const ym = sumaMeses(iso.slice(0, 7), n), f = finMes(ym); return `${ym}-${iso.slice(8)}` > f ? f : `${ym}-${iso.slice(8)}`; }
// Un paso de n unidades desde una fecha: d(ía), s(emana), m(es), a(ño).
const paso = (iso, n, u) => u === 'd' ? sumaDias(iso, n) : u === 's' ? sumaDias(iso, 7 * n) : u === 't' ? diaEn(iso, 3 * n) : diaEn(iso, u === 'm' ? n : 12 * n);
const conAnio = u => u.replace(/^ano/, 'año');
const cuantos = n => /^una?$/.test(n) ? 1 : +n;
// Una fecha suelta: «3 de enero», «3/01/2027», «2027-01-03», «hoy», «enero», «el 10» (con el mes de la otra, si lo hay).
const UNA = `(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/\\-]\\d{1,2}(?:[/\\-]\\d{2,4})?|\\d{1,2}(?:\\s*(?:de\\s+|-)?(?:${RM.slice(1)}\\b(?:\\s*(?:del?\\s+|-)?(?:20\\d\\d|\\d{2}(?!\\d))\\b)?)?|pasado manana|manana|hoy|ayer|(?:${RM.slice(1)}\\b(?:\\s+(?:del?\\s+)?20\\d\\d)?)`;
const F1 = new RegExp(`^(\\d{1,2})\\s*(?:de\\s+|-)?${RM}(?:\\s*(?:del?\\s+|-)?(20\\d\\d|\\d{2}))?$`), F2 = new RegExp(`^${RM}(?:\\s+(?:del?\\s+)?(20\\d\\d))?$`);
function unaFecha(s, hoy, ym) {
  let m;
  s = s.trim();
  if ((m = s.match(/^(\d{4}-\d{2}-\d{2})$/))) return valida(m[1]) && [m[1], m[1]];
  const rel = { hoy: 0, ayer: -1, manana: 1, 'pasado manana': 2 }[s];
  if (rel !== undefined) { const f = sumaDias(hoy, rel); return [f, f]; }
  if ((m = s.match(/^(\d{1,2})[/\-](\d{1,2})(?:[/\-](\d{2,4}))?$/))) { if (+m[2] < 1 || +m[2] > 12) return null; const f = valida(`${m[3] ? anio4(m[3]) : mesCercano(+m[2] - 1, hoy).slice(0, 4)}-${pad(m[2])}-${pad(m[1])}`); return f && [f, f]; }
  if ((m = s.match(F1))) { const i = mesN(m[2]), f = valida(`${m[3] ? anio4(m[3]) : mesCercano(i, hoy).slice(0, 4)}-${pad(i + 1)}-${pad(m[1])}`); return f && [f, f]; }
  if ((m = s.match(F2))) { const i = mesN(m[1]), x = m[2] ? `${m[2]}-${pad(i + 1)}` : mesCercano(i, hoy); return [x + '-01', finMes(x)]; }
  if ((m = s.match(/^(\d{1,2})$/))) { const f = valida(`${ym || hoy.slice(0, 7)}-${pad(m[1])}`); return f && [f, f]; }
  return null;
}
const U = '(dias?|semanas?|mes(?:es)?|anos?)';
// Reglas en orden: gana la primera que coincide. Cada una devuelve { desde, hasta, texto } o null; '' = sin límite de ese lado.
const REGLAS = [
  [new RegExp(`\\b(entre|del?|desde)\\s+(el\\s+|la\\s+)?(${UNA})\\s+(?:y|al?|hasta)\\s+(el\\s+)?(${UNA})(?![\\w/])`), (m, hoy) => {
    const partes = m[0].match(/^(?:entre|del?|desde)\s+(?:el\s+|la\s+)?(.+?)\s+(?:y|al|a|hasta)\s+(?:el\s+)?(.+)$/);
    if (!partes) return null;
    const [, x, y] = partes;
    if (/^\d+$/.test(x) && /^\d+$/.test(y) && !/\bel\b|\bal\b/.test(m[0])) return null;   // «entre 3 y 10» son números; «entre el 3 y el 10», fechas
    const b = unaFecha(y, hoy), a = b && unaFecha(x, hoy, b[0].slice(0, 7));
    if (!a || !b) return null;
    if (a[0] > b[1] && !/20\d\d/.test(x)) { const f = valida(`${+a[0].slice(0, 4) - 1}${a[0].slice(4)}`); if (f) a[0] = f; }
    return a[0] <= b[1] ? { desde: a[0], hasta: b[1] } : { desde: b[0], hasta: a[1] };
  }],
  [new RegExp(`\\b(?:en |de |durante )?(?:los |las )?(?:proxim[oa]s|siguientes)\\s+(\\d+|un|una)?\\s*${U}\\b`), (m, hoy) => { const u = m[2][0], n = m[1] ? cuantos(m[1]) : u === 'd' ? 7 : u === 's' ? 2 : 3; return { desde: hoy, hasta: paso(hoy, n, u), texto: `los próximos ${n} ${conAnio(m[2])}` }; }],
  [new RegExp(`\\b(?:dentro de|en)\\s+(\\d+|un|una)\\s+${U}\\b`), (m, hoy) => { const n = cuantos(m[1]); return { desde: hoy, hasta: paso(hoy, n, m[2][0]), texto: `los próximos ${n} ${conAnio(m[2])}` }; }],
  [new RegExp(`\\b(?:en |de |durante )?(?:los |las |el |la )?ultim[oa]s?\\s+(\\d+)?\\s*(dias|semanas?|mes(?:es)?|anos?|trimestre)\\b`), (m, hoy) => { const u = m[2][0], n = m[1] ? +m[1] : u === 'd' ? 7 : /s$/.test(m[2]) && m[2] !== 'mes' ? 3 : 1; return { desde: paso(hoy, -n, u), hasta: hoy, texto: n > 1 ? `los últimos ${n} ${conAnio(m[2])}` : `último ${conAnio(m[2]).replace('semana', 'periodo de 7 días')}` }; }],
  [new RegExp(`\\bhace\\s+(mas\\s+de\\s+)?(\\d+|un|una)\\s+${U}\\b`), (m, hoy) => { const f = paso(hoy, -cuantos(m[2]), m[3][0]); return m[1] ? { desde: '', hasta: sumaDias(f, -1) } : m[3][0] === 'd' ? dia(f) : { desde: f, hasta: hoy }; }],
  [/\bpasado manana\b/, (m, hoy) => dia(sumaDias(hoy, 2), 'pasado mañana')],
  [/\b(?:para |de |desde |del |a )?manana\b/, (m, hoy, s) => /\b(?:en|por|de|a) la $/.test(s.slice(0, m.index + (m[0].length - 6))) ? null : dia(sumaDias(hoy, 1), 'mañana')],
  [/\b(?:antier|anteayer|antes de ayer)\b/, (m, hoy) => dia(sumaDias(hoy, -2), 'anteayer')],
  [/\b(?:de |desde )?ayer\b/, (m, hoy) => dia(sumaDias(hoy, -1), 'ayer')],
  [/\b(?:al dia de hoy|el dia de hoy|para hoy|a hoy|de hoy|hoy)\b/, (m, hoy) => dia(hoy, 'hoy')],
  [/\b(?:este |el )?fin de semana( pasado)?\b/, (m, hoy) => { const s = sumaDias(lunesDe(hoy), m[1] ? -2 : 5); return { desde: s, hasta: sumaDias(s, 1), texto: 'el fin de semana' + (m[1] || '') }; }],
  [/\b(?:de )?(?:la )?(?:semana pasada|pasada semana|anterior semana|semana anterior)\b/, (m, hoy) => sem(hoy, -1, 'la semana pasada')],
  [/\b(?:de )?(?:la )?(?:proxima semana|semana que viene|semana entrante|siguiente semana|otra semana|semana proxima|semana siguiente)\b/, (m, hoy) => sem(hoy, 1, 'la próxima semana')],
  [/\b(?:de )?(?:esta semana|en la semana|semana actual)\b/, (m, hoy) => sem(hoy, 0, 'esta semana')],
  [/\b(?:del? )?(?:el )?(?:mes pasado|pasado mes|mes anterior|anterior mes)\b/, (m, hoy) => mes(sumaMeses(hoy.slice(0, 7), -1))],
  [/\b(?:del? )?(?:el )?(?:proximo mes|mes que viene|mes entrante|siguiente mes|mes proximo|mes siguiente|otro mes)\b/, (m, hoy) => mes(sumaMeses(hoy.slice(0, 7), 1))],
  [/\b(?:de )?(?:este mes|mes actual|en el mes|mes en curso|lo que va del mes)\b/, (m, hoy) => mes(hoy.slice(0, 7))],
  [/\b(?:(?:para )?antes de(?: que acabe| terminar)? |hasta |para |a |de aqui a )?(?:el )?(?:fin(?:al|ales)? de(?:l)?(?: este)? ano|(?:que )?(?:acab|termin)(?:e|ar) el ano)\b/, (m, hoy) => ({ desde: hoy, hasta: `${hoy.slice(0, 4)}-12-31`, texto: 'lo que queda del año' })],
  [/\b(?:(?:para )?antes de |hasta |para |a |de aqui a )?(?:el )?(?:fin(?:al|ales)? de(?:l)?(?: este)? mes|cierre de mes)\b/, (m, hoy) => ({ desde: hoy, hasta: finMes(hoy.slice(0, 7)), texto: 'lo que queda del mes' })],
  [/\b(?:del? )?(?:el )?(?:ano pasado|pasado ano|ano anterior)\b/, (m, hoy) => anio(+hoy.slice(0, 4) - 1)],
  [/\b(?:del? )?(?:el )?(?:proximo ano|ano que viene|ano entrante|siguiente ano|otro ano)\b/, (m, hoy) => anio(+hoy.slice(0, 4) + 1)],
  [/\b(?:de )?(?:este ano|ano actual|ano en curso|en el ano|lo que va del ano)\b/, (m, hoy) => anio(+hoy.slice(0, 4))],
  [/\b(?:el |del )?(primer|segundo|tercer|cuarto|1er|2do|3er|4to|este|proximo)\s+trimestre(?:\s+del?\s+(20\d\d))?\b/, (m, hoy) => { const q = { primer: 0, '1er': 0, segundo: 1, '2do': 1, tercer: 2, '3er': 2, cuarto: 3, '4to': 3 }[m[1]] ?? Math.floor((+hoy.slice(5, 7) - 1) / 3) + (m[1] === 'proximo' ? 1 : 0), a = (m[2] ? +m[2] : +hoy.slice(0, 4)) + (q > 3 ? 1 : 0), i = `${a}-${pad(q % 4 * 3 + 1)}`; return { desde: i + '-01', hasta: finMes(sumaMeses(i, 2)), texto: `el trimestre ${q % 4 + 1} de ${a}` }; }],
  [new RegExp(`\\b(desde|a partir de|a partir|despues de|posterior(?:es)? a)(?:l)?\\s+(?:el\\s+)?(${UNA})(?![\\w/])`), (m, hoy) => { const f = !/^\d+$/.test(m[2]) && unaFecha(m[2], hoy); return f ? { desde: /despues|posterior/.test(m[1]) ? sumaDias(f[1], 1) : f[0], hasta: '' } : null; }],
  [new RegExp(`\\b(hasta|antes de|anterior(?:es)? a|a mas tardar|para antes de)(?:l)?\\s+(?:el\\s+)?(${UNA})(?![\\w/])`), (m, hoy) => { const f = !/^\d+$/.test(m[2]) && unaFecha(m[2], hoy); return f ? { desde: '', hasta: /antes|anterior/.test(m[1]) ? sumaDias(f[0], -1) : f[1] } : null; }],
  [/\b(?:el |del |para el |de )?(?:dia )?(proximo |pasado )?(lunes|martes|miercoles|jueves|viernes|sabado|domingo)( pasado| que viene| proximo)?\b/, (m, hoy) => { const i = DIAS.indexOf(m[2]), atras = /pasado/.test((m[1] || '') + (m[3] || '')); let d = (i - diaSem(hoy) + 7) % 7; if (!d && (m[1] || m[3])) d = 7; if (atras) d -= 7; return dia(sumaDias(hoy, d), `${m[2].replace('miercoles', 'miércoles').replace('sabado', 'sábado')} ${fechaTexto(sumaDias(hoy, d))}`); }],
  [/\b(?:el |del |al |para el )?(\d{4}-\d{2}-\d{2}|\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4}|\d{1,2}\/\d{1,2})(?![\w/-])/, (m, hoy) => { const f = unaFecha(m[1], hoy); return f && dia(f[0]); }],
  [new RegExp(`\\b(?:el |del |al |para el )?(?:dia )?(\\d{1,2})\\s*(?:de\\s+|-)?${RM}\\b(?:\\s*(?:del?\\s+|-)?(20\\d\\d|\\d{2}(?!\\d)))?`), (m, hoy) => { const f = unaFecha(`${m[1]} ${m[2]}${m[3] ? ' ' + m[3] : ''}`, hoy); return f && dia(f[0]); }],
  [new RegExp(`\\b(en |de |del |para |durante |a )?(?:el mes de |mes de )?(?:mediados de |finales de |comienzos de )?${RM}(?:\\s+(?:del?\\s+)?(20\\d\\d|\\d{2}(?!\\d)))?\\b`), (m, hoy) => { if (!new RegExp(`^${RML}$`).test(m[2]) && !m[3] && !m[1]) return null; const i = mesN(m[2]); return mes(m[3] ? `${anio4(m[3])}-${pad(i + 1)}` : mesCercano(i, hoy)); }],
  [/\b(?:en |de |del |para |durante )?(?:el )?(?:ano )?(20[1-4]\d)\b/, m => anio(+m[1])],
];
export const rangoTexto = r => r.desde && r.desde === r.hasta ? fechaTexto(r.desde) : !r.desde ? `hasta el ${fechaTexto(r.hasta)}` : !r.hasta ? `desde el ${fechaTexto(r.desde)}` : `${fechaTexto(r.desde)} a ${fechaTexto(r.hasta)}`;
// La primera expresión de fecha de un texto plano: { desde, hasta, texto, iso (si es un solo día), ini, fin (posición) } o null.
export function leerFecha(q, hoy = hoyIso()) {
  for (const [re, f] of REGLAS) {
    const m = q.match(re), r = m && f(m, hoy, q);
    if (!r) continue;
    return { desde: r.desde, hasta: r.hasta, texto: r.texto || rangoTexto(r), dicho: m[0].trim(), iso: r.desde === r.hasta ? r.desde : '', ini: m.index, fin: m.index + m[0].length };
  }
  return null;
}

// --- Códigos ----------------------------------------------------------------------------------------
// Cada uno: [tipo, expresión, m => código escrito como en los datos].
const CODIGOS = [
  ['loc', /\b(?:cluster |locacion |clouster )?(case|cuma(?=nday\b|[\s\-_]*\d)|embr|wdcs|cmo)(?:nday)?[\s\-_]*0*(\d{1,4})(?!\d|-?[a-z]{0,2}-?\d)/, m => `${m[1].toUpperCase()}-${String(+m[2]).padStart(m[1] === 'cmo' ? 2 : 4, '0')}`],
  ['loc', /\b(?:cluster|clouster|locacion)\s+(?:numero |no\.? ?|# ?)?0*(\d{1,4})\b(?![/.-]\d)/, m => `CASE-${String(+m[1]).padStart(4, '0')}`],
  ['loc', /\b(?:pad[\s\-]+)?mito[\s\-]*2\b/, () => 'PAD MITO 2'],
  ['loc', /\bmito[\s\-]*1\b/, () => 'MITO 1'],
  ['loc', /\bpad[\s\-]*0*(\d)\b/, m => `PAD ${m[1]}`],
  ['loc', /\b(?:estacion )?(?:de )?centauros\b(?: ?\(?ep1\)?)?|\bep-?1\b/, () => 'CENTAUROS'],
  ['at', /\bat[\s\-]?0*(\d{1,3})\b/, m => `AT-${String(+m[1]).padStart(3, '0')}`],
  ['taladro', /\b(?:pw|petroworks|petrowork|pretroworks)[\s\-]*(1[45]7)\b/, m => `PW${m[1]}`],
  ['taladro', /\b(?:iesco[\s\-]*)?t[\s\-]?645\b|\biesco(?:[\s\-]*645)?\b/, () => 'T645'],
  ['taladro', /\bgrs[\s\-]*(148)?\b/, () => 'GRS148'],
  ['modulo', /\bm(?:odulos?)?[\s\-]*([345])\b(?![\d/.])/, m => `M${m[1]}`],
  ['odb', /\b(?:odb |orden |compra )?(\d{7,11})\b/, m => m[1]],
  ['tag', /\b(?=[a-z0-9\-/.]*\d)(?=[a-z0-9\-/.]*[a-z])[a-z0-9]+(?:[-/.][a-z0-9]+)+\b/, m => m[0].toUpperCase()],
];

// --- Comparaciones con un número -----------------------------------------------------------------------
const NUM = '(\\d+(?:[.,]\\d+)*|un|una)', UNID = '(?:\\s*(mil millones|millones|millon|mil pesos|mil|mm|dias?|semanas?|mes(?:es)?|anos?|pesos|cop|metros|unidades|horas?|%|por ciento|puntos?)(?![a-z]))?(?:\\s+de\\s+pesos)?';
const COMPARA = [
  // Una cantidad exacta: «al 100 %», «en cero», «en el 80 %», «exactamente 3», «igual a 5».
  [`\\b(?:ya\\s+)?(?:(?:van?|estan?|siguen?|quedan?|llegaron|llegan|cerraron|terminaron)\\s+)?(?<!mas |menos |superior |inferior )(?:al|en|en el|con el)\\s+${NUM}\\s*(%|por ciento)(?!\\s+o\\b)`, m => ({ op: '=', a: m[1], u: '%' })],
  [`\\ben\\s+(0)\\b(?!\\s*[\\d/%-])()`, m => ({ op: '=', a: m[1], u: '' })],
  [`\\b(?:exactamente|igual(?:es)?\\s+a)\\s+${NUM}${UNID}`, m => ({ op: '=', a: m[1], u: m[2] })],
  [`\\bentre\\s+(?:los\\s+|las\\s+)?${NUM}\\s+y\\s+(?:los\\s+|las\\s+)?${NUM}${UNID}`, m => ({ op: 'entre', a: m[1], b: m[2], u: m[3] })],
  [`\\b(?:mas|mayor(?:es)?|superior(?:es)?|por encima|encima|arriba|por arriba)\\s+(?:de|a|que|del)\\s+(?:los |las |el )?${NUM}${UNID}`, m => ({ op: '>', a: m[1], u: m[2] })],
  [`\\b(?:no|sin)\\s+(?:se\\s+|le\\s+|les\\s+|han\\s+|ha\\s+)?(?:llega|llegan|llego|llegaron|llegado|llegar|lleguen|alcanza|alcanzan|alcanzado|alcanzar|alcancen|pasa|pasan|pasen|pasado|supera|superan|superen|superado|suben|sube|exceden)\\s+(?:ni\\s+)?(?:siquiera\\s+)?(?:de\\s+|del\\s+|a\\s+|al\\s+)?(?:ni\\s+a\\s+|ni\\s+)?(?:los |las |el )?${NUM}${UNID}`, m => ({ op: /llega|llegu|alcan/.test(m[0]) ? '<' : '<=', a: m[1], u: m[2] })],
  [`\\b(?:supera|superan|superen|superaron|pasa|pasan|pasen|pasaron|pasando|exceden|excede|excedan|sobrepasan?|sobrepasen|rebasan?|rebasen)\\s+(?:ya\\s+)?(?:de\\s+|del\\s+)?(?:los |las |el )?${NUM}${UNID}`, m => ({ op: '>', a: m[1], u: m[2] })],
  [`\\bno\\s+(?:tienen?|completan?|juntan?|llevan?)\\s+ni\\s+(?:siquiera\\s+)?(?:a\\s+)?${NUM}${UNID}`, m => ({ op: '<', a: m[1], u: m[2] })],
  [`\\b(?:llegan?|llegaron|alcanzan?|alcanzaron|suben?)\\s+(?:a|al)\\s+(?:los |las |el )?(\\d+(?:[.,]\\d+)*)\\s*(mil millones|millones|mil|dias?|semanas?|mes(?:es)?|pesos|%|por ciento|puntos?)(?![a-z])`, m => ({ op: '>=', a: m[1], u: m[2] })],
  [`\\b(?:sobre|encima)\\s+(?:el|del|los|las)\\s+${NUM}\\s*(%|por ciento|dias?|millones)`, m => ({ op: '>', a: m[1], u: m[2] })],
  [`\\bbajo\\s+(?:el|los|las)\\s+${NUM}\\s*(%|por ciento|dias?|millones)`, m => ({ op: '<', a: m[1], u: m[2] })],
  [`\\b(?:menos|menor(?:es)?|inferior(?:es)?|por debajo|debajo)\\s+(?:de|a|que|del)\\s+(?:los |las |el )?${NUM}${UNID}`, m => ({ op: '<', a: m[1], u: m[2] })],
  [`\\b(?:al menos|como minimo|minimo|desde|a partir de)\\s+${NUM}${UNID}`, m => ({ op: '>=', a: m[1], u: m[2] })],
  [`\\b(?:como maximo|maximo|a lo sumo|hasta)\\s+${NUM}${UNID}`, m => ({ op: '<=', a: m[1], u: m[2] })],
  [`\\b${NUM}${UNID}\\s+o\\s+mas\\b`, m => ({ op: '>=', a: m[1], u: m[2] })],
  [`\\b${NUM}${UNID}\\s+o\\s+menos\\b`, m => ({ op: '<=', a: m[1], u: m[2] })],
  [`(>=|<=|>|<)\\s*${NUM}${UNID}`, m => ({ op: m[1], a: m[2], u: m[3] })],
].map(([r, f]) => [new RegExp(r), f]);
function comparacion(x) {
  const u = x.u || '', k = /^mil millones/.test(u) ? 1e9 : /^(millon|mm)/.test(u) ? 1e6 : /^mil\b/.test(u) ? 1e3 : 1, n = v => (/^una?$/.test(v) ? 1 : aNumero(v)) * k;
  return { op: x.op, a: n(x.a), b: x.b != null ? n(x.b) : null, unidad: /^dia/.test(u) ? 'dias' : /^semana/.test(u) ? 'semanas' : /^mes/.test(u) ? 'meses' : /^ano/.test(u) ? 'anos' : /%|ciento|punto/.test(u) ? '%' : k >= 1e6 || /peso|cop/.test(u) ? 'pesos' : u === 'mil' ? '' : u };
}

// --- Análisis completo ------------------------------------------------------------------------------------
const NIEGA = /^(?:sin|no|ni|nunca|tampoco|excepto|salvo)$/;
const CORRIGE = { cuantoas: 'cuantas', cuatas: 'cuantas', cuantso: 'cuantos', cuanots: 'cuantos', cuantsa: 'cuantas', cuentos: 'cuantos', qe: 'que', q: 'que', k: 'que', xq: 'por que', porq: 'por que', pq: 'por que', porque: 'por que', d: 'de', x: 'por', vs: 'contra', versus: 'contra', '#': 'numero', prov: 'proveedor', vendor: 'proveedor', vendors: 'proveedores', eqpos: 'equipos', eqs: 'equipos', diferentes: 'distintos' };
Object.setPrototypeOf(CORRIGE, null);
/* leer(pregunta, hoy) → {
     q      texto plano,  crudo   la pregunta como llegó
     toks   [{ t palabra, r raíz, i posición, tipo: 'pal'|'num'|'cod'|'fecha'|'comp', cod, clase (loc, odb, at, tag, taladro, modulo), ref, neg (viene negada), antes (palabra anterior), relleno, vacia, n (número) }]
     fechas [{desde, hasta, texto, iso}]   comps [{op, a, b, unidad}]   codigos [{clase, cod}] } */
// Lo que se dice antes de preguntar («hola», «soy nuevo», «una pregunta», «necesito saber») no es parte de la pregunta.
const SALUDO = /^[\s¿¡]*(?:(?:hola|venga|vea|vea pues|oiga|oye|mire|a ver|epa|ey|bueno|listo|entonces|una cosita|una preguntica|h[aá]game (?:un|el) favor(?: y)?|(?:por favor|porfa(?:vor)?)?,? ?(?:me )?ay[uú]de(?:me)? con esto|por favor(?: d[ií]game| me dice)?|porfa(?:vor)?(?: d[ií]game| me dice)?|(?:quiero|necesito|quisiera) que me diga|(?:me )?(?:regala|colabora)(?: con)? el dato de|para una reuni[oó]n|r[aá]pido|es que|disculpe la molestia|qu[eé] pena|buen[oa]s?(?: d[ií]as| tardes| noches)?|disculpe|(?:tengo )?una (?:pregunta|duda|consulta)|(?:es que )?(?:yo )?soy nuev[oa](?: (?:aqu[ií]|por aqu[ií]|en (?:el|la|esto|este|esta)(?: (?:proyecto|equipo|[aá]rea|plataforma|tablero))?))?|estoy (?:empezando|comenzando|aprendiendo)|acabo de (?:entrar|llegar|ingresar)|no (?:s[eé]|entiendo|conozco) (?:mucho |nada )?(?:de |la |el )?(?:esto|plataforma|proyecto)|(?:necesito|quiero|quisiera|me gustar[ií]a) saber|(?:me )?(?:puede|podr[ií]a) (?:decirme|decir)|me ayuda con esto)(?=[\s,.:;¿?¡!])[\s,.:;¿?¡!]*(?:(?:y|pero|as[ií] que)\s+)?)+(?=\S)/i;
export const sinSaludo = s => String(s ?? '').replace(SALUDO, '');
export function leer(pregunta, hoy = hoyIso()) {   // `q` es la pregunta limpia; `crudo`, como se escribió
  let q = plano(sinSaludo(pregunta)).replace(/[¿?¡!"«»“”'´`()[\]{};|]/g, ' ').replace(/(\d)\s*%/g, '$1 %').replace(/[:,]+(?=\s|$)|[.…]+(?=\s|$)/g, ' ').replace(/\$/g, ' ').replace(/\s+/g, ' ').trim();
  q = juntar(numerosEnPalabras(q.split(' ').map(p => CORRIGE[p] || p).join(' '))).replace(/\bmodulos?\s*([345])\s+(y|o|contra)\s+(?:el\s+|del\s+)?([345])\b/g, 'm$1 $2 m$3');
  q = q.replace(/\b(?:aun |todavia )?no (?:se )?(?:ha|han|esta|estan|tienen? )\s*comprad[oa]s?\b/g, 'sin comprar');
  // «¿qué parte de las garantías…?» pide un porcentaje; «¿en qué parte está?», un lugar. «La mayor parte» es la mayoría.
  q = q.replace(/(?<!\b(?:en|a|por|de) )\b(?:que|cual) (?:parte|fraccion|tajada|tanto por ciento|proporcion) (?=(?:de|del)\b)/g, 'que porcentaje ').replace(/\bmayor parte\b|\bgrueso (?=de)/g, 'mayoria').replace(/\bmenor parte\b/g, 'minoria');
  // La moda: «el cargo más común», «la especialidad que más se repite» → de qué cargo son la mayoría.
  q = q.replace(/^(?:cual (?:es|son) |que |dime |digame |deme )?(?:(?:el|la|los|las) )?((?:(?!(?:mas|es|son|con|que)\b)[a-z]+ ){1,4}?)(?:es (?:el|la) |que )?mas (?:comun(?:es)?|frecuentes?|habitual(?:es)?|usual(?:es)?|repetid[oa]s?|se (?:repiten?|ven?|usan?|da|dan|presentan?)|abunda(?:n|ntes?)?)\b(?: (?:es|hay))?/, 'de que $1son la mayoria');
  if (/\b(?:clusters?|clusteres|cloust\w+|locacion(?:es)?|case|cuma)\b/.test(q)) q = q.replace(/\bproblemas\b/g, 'alertas').replace(/\bproblema\b/g, 'alerta');
  q = q.replace(/\b(?:la )?ficha (?:de |del )(?:la |el )?(?=\S*\d)/g, '').replace(/^(?:(?:quiero|necesito|deseo|puedo|como) )+(?=(?:descargar|exportar|bajar)\b)/, '');
  q = q.replace(/\b(?:mayor|mejor|peor) (?=(?:porcentaje|proporcion)\b)/g, 'mas ').replace(/\bmenor (?=(?:porcentaje|proporcion)\b)/g, 'menos ');
  q = q.replace(/\bcumanday\b(?!\s*-?\d)/g, 'cuma');   // Cumanday es el campo de las locaciones CUMA
  q = q.replace(/\bbajo (?=(?:preservacion|control|custodia|cargo|responsabilidad|mantenimiento|garantia|construccion)\b)/g, 'en ');   // «bajo preservación» no es el riesgo «bajo»
  q = q.replace(/\b(?:el |un )?(?:informe|reporte|listado|cuadro) (?:de |del |de las |de los )(?=(?:las |los |la |el )?(?:garantia|asistencia|rutina|odb|material|inventario|hallazgo|personal|pozo|equipo|hc1|ac1|dossier|alerta))/g, '');
  q = q.replace(/\by\s*\/\s*o\b/g, 'y').replace(/\b([a-z]{2,}|[ah]c1)\s*\/\s*(?=(?:[a-z]{2,}|[ah]c1)\b)/g, '$1 y ');   // «NCR/OBS/PNC», «ac1/hc1»
  const fechas = [], comps = [], codigos = [], marca = (k, i) => ` §${k}${i} `;
  let s = ` ${q} `;
  const saca = lista => { for (const [clase, re, f] of lista) for (let m, v = 0; v < 8 && (m = s.match(re)); v++) { codigos.push({ clase, cod: f(m), dicho: m[0].trim() }); s = s.slice(0, m.index) + marca('C', codigos.length - 1) + s.slice(m.index + m[0].length); } };
  // Los códigos con letras van primero, para que «CASE-0012» o «AT-031» no se lean como un día.
  saca(CODIGOS.filter(c => c[0] !== 'odb' && c[0] !== 'tag'));
  for (let i = 0; i < COMPARA.length; i++) {   // los números comparados, antes que las fechas: «más de 30 días» no es un rango
    const m = s.match(COMPARA[i][0]);
    if (!m) continue;
    const resto = s.slice(m.index + m[0].length), x = COMPARA[i][1](m);
    if (/\bhace\s*$/.test(s.slice(0, m.index)) || (/^\s*(?:desde|hasta|a partir de|entre)/.test(m[0]) && !x.u && new RegExp(`^\\s*(?:de\\s+|-|/)?(?:${RM}\\b|\\d)`).test(resto))) continue;   // «hasta 3 de enero»
    if (/^\s*(?:desde|hasta|a partir de)/.test(m[0]) && /^20\d\d$/.test(x.a)) continue;   // «desde 2025»
    const c = comparacion(x);
    if (Number.isNaN(c.a)) continue;
    comps.push({ ...c, dicho: m[0].trim() }); s = s.slice(0, m.index) + marca('N', comps.length - 1) + resto;
    if (comps.length < 3) i--;
  }
  for (let v = 0; v < 3; v++) { const f = leerFecha(s, hoy); if (!f) break; fechas.push(f); s = s.slice(0, f.ini) + marca('F', fechas.length - 1) + s.slice(f.fin); }
  saca(CODIGOS.filter(c => c[0] === 'odb' || c[0] === 'tag'));
  const toks = [];
  let neg = 0, antes = '';
  for (const p of s.replace(/([a-z]{2,})-(?=[a-z]{2,})/g, '$1 ').replace(/[,:]/g, ' ').trim().split(/\s+/).filter(Boolean)) {
    let t; const m = p.match(/^§([CFN])(\d+)$/);
    if (m) { const o = (m[1] === 'C' ? codigos : m[1] === 'F' ? fechas : comps)[+m[2]]; t = { t: o.dicho, r: m[1] === 'C' ? clave(o.cod) : p, tipo: { C: 'cod', F: 'fecha', N: 'comp' }[m[1]], cod: o.cod, clase: o.clase, ref: o }; }
    else {
      const w = p.replace(/^[-/.]+|[-/.]+$/g, '');
      if (!w) continue;
      t = /^\d+(?:[.,]\d+)*$/.test(w) ? { t: w, r: w, tipo: 'num', n: aNumero(w) } : { t: w, r: raiz(w.replace(/[^a-z0-9&%<>=]/g, '') || w), tipo: 'pal' };
    }
    t.i = toks.length; t.antes = antes; t.relleno = t.tipo === 'pal' && RELLENO.has(t.t); t.verbo = t.tipo === 'pal' ? VERBOS[t.t] : undefined; t.vacia = t.relleno || (t.tipo === 'pal' && (VACIAS.has(t.t) || (!!t.verbo && !t.verbo.estado)));
    if (NIEGA.test(t.t)) { neg = 5; t.niega = true; } else if (neg > 0) { t.neg = true; neg = t.vacia ? neg - 1 : 0; }
    toks.push(t); antes = t.t;
  }
  return { crudo: String(pregunta ?? '').trim(), plana: plano(pregunta).replace(/[¿?¡!"«»“”'´`]/g, ' ').replace(/\s+/g, ' ').trim(), q, toks, fechas, comps, codigos, hoy };
}
// Un nombre (de campo, valor, cifra o lugar) como lista de raíces, sin relleno.
export const raices = s => juntar(plano(s)).replace(/[^a-z0-9&%]+/g, ' ').trim().split(' ').filter(p => p && !RELLENO.has(p)).map(raiz);
