// Asistente · General: la portada, lo que cruza varios tableros (una locación, una ODB, una persona, un proveedor), las siglas, de cuándo es cada dato y la ayuda.
import { fechaCorta, plural } from '../../comun.js';
import { TABLEROS, SECCIONES, porHref } from '../../secciones.js';
import { h, num } from '../../util.js';
import { alDia } from '../../s/inicio.js';

const ir = k => { const t = TABLEROS.find(x => x.clave === k); return { sec: t.seccion, tab: t.clave }; };
const nombre = k => (TABLEROS.find(x => x.clave === k) || {}).nombre || k;
const edad = (t, P) => /^\d{4}/.test(t.corte || '') && P.publicado ? Math.round((Date.parse(P.publicado) - Date.parse(t.corte)) / 864e5) : null;
const conClave = P => P.tableros.map(t => ({ ...t, clave: (porHref(t.href) || {}).clave })).filter(t => t.clave);
const lista = xs => `<ul class="as-l">${xs.map(([a, b, d]) => `<li><b>${h(a)}</b><small>${h(b)}</small>${d || ''}</li>`).join('')}</ul>`;

// --- Siglas y palabras que se usan en varios tableros. Lo propio de uno solo lo explica su área. ---
const SIGLAS = [
  [/\bac-?1\b/, 'AC1: certificado de un subsistema. Se arranca, se cierra y se controla en Dossieres.', 'dossieres'],
  [/\bhc-?1\b/, 'HC1: certificado con el que un sistema se entrega a operaciones. En Preservación, «HC-1» marca los equipos ya entregados.', 'dossieres'],
  [/\bcit\b/, 'CIT: el centro que recibe el dossier. El tablero sigue su envío y su aprobación.', 'dossieres'],
  [/\bdossier/, 'Dossier: el paquete de documentos de calidad de un sistema. Va de arranque a entrega, envío y aprobación.', 'dossieres'],
  [/\bodb\b/, 'ODB: orden de compra. Cada una agrupa líneas de material de un proveedor.', 'tracking'],
  [/\beta\b/, 'ETA: fecha estimada de llegada.', 'tracking'],
  [/\bmr\b/, 'MR: requisición de material; de ella sale la compra.', 'tracking'],
  [/\bsbt\b/, 'SBT: identificación de la compra en el Tracking.', 'tracking'],
  [/\btag\b/, 'TAG: código que identifica un equipo en campo.', 'tracking'],
  [/\bods\b/, 'ODS: orden de servicio con la que se contratan los días de asistencia de un vendor.', 'asistencias'],
  [/\bvendor/, 'Vendor: el fabricante o proveedor que envía a su personal a instalar, probar o poner en marcha un equipo.', 'asistencias'],
  [/\bncr\b/, 'NCR: reporte de no conformidad.', 'qa'], [/\bpnc\b/, 'PNC: producto no conforme.', 'qa'],
  [/\bida\b/, 'IDA: incorporación de activos. Reúne caracterización (CAR), catalogación (CAT) y mantenimiento (RBI y RCM).', 'ida'],
  [/\brbi\b/, 'RBI: inspección basada en riesgo.', 'ida'], [/\brcm\b/, 'RCM: mantenimiento centrado en confiabilidad.', 'ida'],
  [/\bryc\b/, 'RyC: el programa de perforación y completamiento de los pozos por taladro.', 'taladro'],
  [/\bep-?1\b|centauros/, 'EP1 es la Estación Centauros.', 'estaciones'],
  [/\bclusters?\b|\blocacion/, 'Clúster o locación: el sitio donde se agrupan varios pozos. Se escribe CASE, CUMA, EMBR, WDCS o CMO y un número.', 'ruta'],
  [/\bm[345]\b|\bmodulos?\b/, 'Módulos: M3, M4 y M5 son las tres partes del proyecto, cada una con sus subproyectos.', 'tracking'],
  [/\bcorte\b/, 'Corte: el día hasta el que llegan los datos de un tablero. No siempre es el mismo en todos.', 'inicio'],
  [/\bsemaforo/, 'Semáforo: rojo, pide atención ya; amarillo, en curso o próximo; verde, al día. Cada tablero tiene su regla: pregúnteme por la de uno en particular.', 'ruta'],
];
const DEFINE = /\b(que (es|son|significan?|quiere decir)|significado|significa|definicion|define|sigla|siglas|explique\w*|explica\w*)\b/;

// --- Cruce: en qué tableros aparece algo y cuánto hay en cada uno ---
const DONDE = ['ruta', 'taladro', 'panorama', 'estaciones', 'tracking', 'inventarios', 'preservacion', 'asistencias', 'dossieres', 'facilidades', 'ida', 'qa', 'garantias', 'schedule'];
const GENTE = ['organigrama', 'schedule', 'asistencias', 'estaciones', 'qa', 'dossieres'];
async function cruce(t, que, { claves = DONDE, titulo = que } = {}) {
  const enc = (await Promise.all(claves.map(async k => ({ k, xs: await t.buscar(k, que) })))).filter(x => x.xs.length);
  const tot = enc.reduce((a, x) => a + x.xs.length, 0);
  if (!enc.length) return { html: `<p class="as-d">No encontré <b>${h(titulo)}</b> en ningún tablero.</p><p>Revise cómo está escrito, o pruebe con el código o el apellido.</p>`, sinDatos: true, valor: 0 };
  return {
    html: `<p class="as-d"><b>${h(titulo)}</b> aparece en ${plural(enc.length, 'tablero', 'tableros')}.</p>${lista(enc.map(({ k, xs }) => [nombre(k), xs.slice(0, 3).map(x => `${num(x.n)} ${x.n === 1 ? x.uno : x.varios}${x.detalle ? ` (${x.detalle})` : ''}`).join(' · '), t.boton(xs[0].destino || ir(k), 'Ver')]))}`,
    valor: enc.length, filas: tot, destino: enc[0].xs[0].destino || ir(enc[0].k), verTexto: `Ver en ${nombre(enc[0].k)}`, encontrados: enc.map(x => x.k),
    sugerencias: enc.slice(0, 3).map(({ k, xs }) => ({ q: `${xs[0].varios} de ${titulo}`, t: `${xs[0].varios[0].toUpperCase()}${xs[0].varios.slice(1)} de ${titulo}` })),
  };
}
const TODO = /\b(todo (?:sobre|de|del|lo de|lo del|lo que (?:hay|haya|tiene|tenga|sabe|sepa|exista|aparezca) (?:de|sobre|en|con)l?)|que hay con|(?:en|de) (?:toda la plataforma|todos los tableros|todas partes)|que (?:hay|sabe|tiene|informacion hay|se sabe|me (?:puede|puedes) (?:decir|contar)) (?:de|sobre|en)l?|resumen de|informacion (?:de|sobre)|hableme de|cuenteme (?:de|sobre)|donde (?:aparece|sale|esta mencionad[oa])|busque(?:me)?|buscar|en que tableros? (?:esta|aparece|sale))\b/;
const CONCRETA = /\b(que (?:le )?pas[ao]|como (?:va|van|esta|estan)|en que va|donde (?:esta|estan|anda|queda)|cuando|cuant[oa]s?|quien(?:es)?|estado)\b/;
const TODO_Q = /^.*?\b(?:todo (?:sobre|de|del|lo de|lo del|lo que (?:hay|haya|tiene|tenga|sabe|sepa|exista|aparezca) (?:de|sobre|en|con)l?)|que hay con|que (?:hay|sabe|tiene|informacion hay|se sabe|me (?:puede|puedes) (?:decir|contar)) (?:de|sobre|en)l?|resumen de|informacion (?:de|sobre)|hableme de|cuenteme (?:de|sobre)|donde (?:aparece|sale|esta mencionad[oa])|busque(?:me)?|buscar|en que tableros? (?:esta|aparece|sale))\b\s*(?:a |el |la |los |las |de |del |en |todo |toda )*/;
const limpia = s => s.replace(/[?.!,;:]+$/g, '').replace(/\s*(?:en (?:toda la plataforma|todos los tableros|la plataforma|todas partes)|por favor)$/, '').trim();

// --- De cuándo son los datos ---
const FRESCO = /\b(de (?:cuando|que (?:fecha|dia)) (?:son|es|esta)|(?:fecha|fechas) de corte|(?:que|cual) corte|que tan (?:viej|actualiz|recient)\w*|(?:fecha|cual es el|cual es la fecha de|ultimo) (?:de )?(?:corte|actualizacion)|cuando (?:se )?(?:actualiz|publ)\w*|(?:estan?|esta) (?:actualizad|al dia)\w*|ultima actualizacion|desactualizad\w*|cortes? de (?:los |cada )?(?:tableros?|datos)|mas (?:viejo|vieja|antiguo|antigua|atrasado|desactualizado|reciente|fresco|nuevo)s?)\b/;
async function fresco(t, P, k) {
  // Un tablero sin corte en la publicación (IDA) lo trae en sus propios datos.
  const iso = s => /^\d{4}-\d\d-\d\d/.test(s || '') ? s.slice(0, 10) : (t.leerFecha(t.plano(s || '')) || {}).desde || '';
  const T = await Promise.all(conClave(P).map(async x => x.corte ? x : { ...x, corte: iso(((await t.area(x.clave)) || {}).corte) })), una = k && T.find(x => x.clave === k);
  if (una) { const e = edad(una, P); return { html: `<p class="as-d">${h(una.nombre)} tiene corte del <b>${h(fechaCorta(una.corte))}</b>${e ? `, ${h(plural(e, 'día', 'días'))} antes de la publicación` : ''}.</p>${una.actualizado ? `<p>Se actualizó el ${h(fechaCorta(una.actualizado))}.</p>` : ''}`, valor: una.corte, destino: ir(k), fuente: { tablero: 'Inicio', corte: P.publicado } }; }
  const o = T.filter(x => x.corte).sort((a, b) => a.corte.localeCompare(b.corte)), v = o[0], r = o[o.length - 1], mas = /viej|antigu|atras|desactual/.test(t.ql), nuevo = /\b(?:reciente|fresco|nuevo|mas actualizado)s?\b/.test(t.ql), rs = nuevo && o.filter(x => x.corte === r.corte).map(x => x.nombre);
  return { html: `<p class="as-d">${nuevo ? `${rs.length > 1 ? 'Los más recientes son' : 'El más reciente es'} <b>${h(rs.join(', '))}</b>, con corte del ${h(fechaCorta(r.corte))}.` : mas ? `El más antiguo es <b>${h(v.nombre)}</b>, con corte del ${h(fechaCorta(v.corte))}.` : `La plataforma se publicó el <b>${h(fechaCorta(P.publicado))}</b>. Los cortes van del ${h(fechaCorta(v.corte))} al ${h(fechaCorta(r.corte))}.`}</p>
    ${t.tabla(['Tablero', 'Corte', 'Días'], (nuevo ? [...o].reverse() : o).map(x => [h(x.nombre), h(fechaCorta(x.corte)), num(edad(x, P))]), [0, 0, 1])}`, valor: nuevo ? r.corte : mas ? v.corte : P.publicado, filas: o.length, destino: ir('inicio'), fuente: { tablero: 'Inicio', corte: P.publicado } };
}

const AYUDA = /\b(ayuda|ayudeme|(?:que|q|k) (?:puede|puedes|sabe|sabes|haces?) ?(?:hacer)?$|que (?:puede|puedes|sabe|sabes) hacer|que (?:le |te )?puedo (?:preguntar|pedir|hacer)|como (?:funciona|lo uso|se usa|le pregunto)|para que sirve|ejemplos?|que preguntas|instrucciones|quien eres|quien es usted|que eres)\b/;
async function ayuda(t, P, k) {
  if (k && k !== 'general') {
    const a = await t.area(k), ej = a ? (a.m.ejemplos || []).slice(0, 8) : [], T = a ? a.tablas.map(x => x.T.varios) : [];
    return { html: `<p class="as-d">En <b>${h(nombre(k))}</b> puedo consultar ${h([...new Set(T)].slice(0, 6).join(', ') || 'sus datos')}: contar, sumar, filtrar, agrupar, ordenar y abrir fichas.</p><p>Por ejemplo:</p><div class="as-sug">${ej.map(q => t.pregunta(q)).join('')}</div>`, valor: ej.length, destino: ir(k) };
  }
  const G = [
    ['Consultar', ['¿Cuántas garantías abiertas hay en M4?', 'ODB atrasadas por proveedor']], ['Buscar en todo', ['Todo sobre CASE-0610', '¿De cuándo son los datos?']],
    ['Moverse', ['Lléveme a las rutinas vencidas', 'Quite los filtros', 'Vuelva']], ['Seguir la conversación', ['¿Y en M3?', 'Ordénelas por fecha']], ['Entender', ['¿Qué significa HC1?', '¿Cómo se calcula el cumplimiento de preservación?']],
  ];
  return { html: `<p class="as-d">Puede preguntarme por los datos de los ${TABLEROS.length - 1} tableros y pedirme que lo lleve a cualquier pantalla. Por ejemplo:</p>${G.map(([n, qs]) => `<p class="as-g">${n}</p><div class="as-sug">${qs.map(q => t.pregunta(q)).join('')}</div>`).join('')}`, valor: TABLEROS.length - 1 };
}

// --- Cruces: la misma pregunta hecha a varios tableros ---
const enUno = (k, r) => [nombre(k), r.lead];
// «Qué vale más, el inventario o la preservación», «compare X en A y B»: la misma medida en cada tablero nombrado.
const MIDE = [[/\b(?:vale|valen|valor|plata|cuesta|cuestan|costos?|dinero)\b/, 'cuanto vale en total', 'valor', /([\d.,]+) (mil M|M|millones|billones)\b/], [/\bpersonas?|gente|personal\b/, 'cuantas personas hay en total', 'personas', /([\d.,]+) (personas|integrantes)/]];
const enPesos = (s, re) => { const m = String(s).match(re); return m ? +m[1].replace(/\./g, '').replace(',', '.') * ({ 'mil M': 1e3 }[m[2]] || 1) : null; };
const nombrados = t => t.nombres.map(([k]) => k).filter(k => k !== 'general' && t.dichos.includes(k));
// Lo vencido de cada tablero que controla fechas.
const VENCIDO = [['preservacion', 'cuantas rutinas vencidas hay'], ['asistencias', 'cuantas ods vencidas hay'], ['tracking', 'cuantas odb vencidas hay'], ['dossieres', 'cuantos ac1 vencidos hay'], ['facilidades', 'cuantos ac1 vencidos hay']];
// «El próximo clúster del PW147»: se resuelve en Taladros y se pregunta por él.
const PROXIMO = /\b(?:el |del |al |la |de la )?(?:proxim[oa]|siguiente) (?:cluster|clouster|locacion|case|parada|sitio)(?: (?:del|de|al|para el|que sigue (?:el|al))? ?(?:taladro |rig )?(pw ?1[45]7|petroworks ?1[45]7|(?:iesco )?t ?-?645|iesco|grs ?-?(?:148)?))/;

const URGE = /\b(?:(?:tan|que|cuan) atrasad\w* (?:vamos|estamos|va|esta)|en que (?:vamos|estamos) atrasad\w*|(?:lo |lo mas |mas |que es |que hay )urgente|prioridad(?:es)?|que (?:debo|debemos|tengo que|toca|hay que) (?:atender|revisar|mirar|hacer|resolver))\b/;
const aqui = t => /\b(aqui|esta (?:pantalla|pestana|seccion|vista)|este tablero)\b/.test(t.ql) ? t.abierto : '';
// La persona, el proveedor o el equipo que se pidió «todo sobre…», tal como lo escribió.
const pedido = t => limpia(t.ql.replace(TODO_Q, ''));

export default {
  clave: 'general', nombre: 'Inicio',
  sinonimos: ['inicio', 'portada', 'pagina principal', 'plataforma', 'tableros', 'dashboards'],
  corte: (D, P) => P.publicado,
  tablas: (D, P) => [{
    id: 'tableros', soloNombrada: true, uno: 'tablero', varios: 'tableros', sinonimos: ['tableros', 'dashboards', 'tablero'], filas: conClave(P), titulo: t => t.nombre, fecha: 'corte', grupo: 'fase',
    campos: [
      { k: 'nombre', nombre: 'Tablero', tipo: 'texto', valor: t => t.nombre }, { k: 'fase', nombre: 'Fase', sinonimos: ['fase', 'fases'], tipo: 'cat', valor: t => t.fase },
      { k: 'corte', nombre: 'Corte', sinonimos: ['corte', 'fecha de corte'], tipo: 'fecha', valor: t => t.corte }, { k: 'act', nombre: 'Actualizado', sinonimos: ['actualizado', 'actualizacion'], tipo: 'fecha', valor: t => t.actualizado },
      { k: 'hoy', nombre: 'Actualizado en la última publicación', sinonimos: ['actualizados hoy', 'actualizado hoy'], tipo: 'si', valor: t => t.actualizado === P.publicado },
    ],
    columnas: ['fase', 'corte', 'act'], orden: { k: 'corte', dir: -1 }, ficha: t => ir(t.clave),
    verEn: () => ir('inicio'),
  }],
  cifras: (D, P) => [
    { id: 'tableros', nombres: ['cuantos tableros', 'numero de tableros', 'cuantos dashboards'], valor: conClave(P).length, texto: `Hay ${plural(conClave(P).length, 'tablero', 'tableros')} en ${SECCIONES.length - 1} secciones.`, destino: ir('inicio') },
    { id: 'publicado', nombres: ['fecha de publicacion', 'publicacion'], valor: P.publicado, texto: `Publicado el ${fechaCorta(P.publicado)}.`, destino: ir('inicio') },
  ],
  destinos: () => [
    { nombres: ['inicio', 'portada', 'pagina principal', 'pantalla principal', 'home', 'panorama general', 'resumen general'], texto: 'El panorama del arranque', ir: ir('inicio') },
    { nombres: ['tableros actualizados hoy'], texto: 'Tableros actualizados hoy', ir: ir('inicio') },
  ],
  especiales: [
    { id: 'comparar-tableros', puntaje: (qn, t) => nombrados(t).length === 2 && (/\b(?:que|cual) (?:\w+ )?(?:vale|valen|cuesta|cuestan|es|tiene|hay|suma) (?:mas|menos|mayor|menor)\b|\b(?:compar\w*|diferencia|contra|frente a)\b/.test(t.ql)) && MIDE.some(m => m[0].test(t.ql)) ? 1.7 : 0,
      responde: async (q, t) => {
        const ks = nombrados(t), M = MIDE.find(m => m[0].test(t.ql)), rs = await Promise.all(ks.map(k => t.preguntar(k, M[1]))); if (rs.some(r => !r || r.sinDatos)) return null;
        const v = rs.map(r => enPesos(r.lead, M[3]) ?? enPesos(r.texto, M[3])), i = v[0] == null || v[1] == null ? -1 : v[0] >= v[1] ? 0 : 1, menos = /\b(?:menos|menor)\b/.test(t.ql), j = i < 0 ? -1 : menos ? 1 - i : i;
        return { html: `<p class="as-d">${j < 0 ? 'Cada tablero lo da así:' : `<b>${h(nombre(ks[j]))}</b> ${menos ? 'menos' : 'más'}: ${h(num(Math.max(...v) / (Math.min(...v) || 1), 1))} veces ${menos ? 'menos que' : 'lo de'} ${h(nombre(ks[1 - j]))}.`.replace('</b> menos', '</b> tiene menos').replace('</b> más', `</b> ${/valor/.test(M[2]) ? 'vale' : 'tiene'} más`)}</p>${lista(rs.map((r, z) => [`${nombre(ks[z])} · corte ${fechaCorta(r.corte)}`, r.lead, t.boton(ir(ks[z]), 'Ver')]))}`, valor: j < 0 ? undefined : ks[j], destino: ir(ks[Math.max(0, j)]), fuente: { tablero: '', corte: '' } };
      } },
    // «¿Por qué el organigrama dice una cantidad y el Schedule otra?»: las dos cifras, con su corte y de dónde sale cada una.
    { id: 'por-que-distinto', puntaje: (qn, t) => nombrados(t).length === 2 && /\b(?:por que|a que se debe|no (?:coincide|cuadra|es igual|dan? lo mismo)|diferencia|distint\w*|diferent\w*|cual (?:es el|tiene el|esta) (?:bien|correcto|real))\b/.test(t.ql) ? 1.6 : 0,
      responde: async (q, t) => {
        const ks = nombrados(t), n = (t.ql.match(/\b(personas|gente|personal|equipos|dossieres|hc1|ac1|garantias|asistencias|odb|materiales|pozos|clusteres|clusters|locaciones|rutinas|items)\b/) || [])[1], s = { gente: 'personas', personal: 'personas', clusters: 'clusteres' }[n] || n || (ks.every(k => /organigrama|schedule/.test(k)) ? 'personas' : 'registros');
        const rs = (await Promise.all(ks.map(async k => [k, await t.preguntar(k, `cuant${/a|personas|odb/.test(s.slice(-2)) || s === 'odb' ? 'a' : 'o'}s ${s} hay en total`)]))).filter(x => x[1] && !x[1].sinDatos); if (rs.length < 2) return null;
        const [a, b] = rs.map(x => x[1]), d = a.corte && b.corte && /^\d{4}/.test(a.corte + '') && /^\d{4}/.test(b.corte + '') ? Math.abs(Math.round((Date.parse(a.corte) - Date.parse(b.corte)) / 864e5)) : 0;
        return { html: `<p class="as-d">Son dos fuentes distintas${d ? `, con ${plural(d, 'día', 'días')} entre un corte y el otro` : ''}.</p>${lista(rs.map(([k, r]) => [`${nombre(k)} · corte ${fechaCorta(r.corte)}`, r.lead, t.boton(ir(k), 'Ver')]))}<p>${ks.every(k => /organigrama|schedule/.test(k)) ? 'El Organigrama trae la estructura del equipo, con los integrantes de Ecopetrol; el Schedule, a quienes tienen turno programado.' : 'Cada una cuenta lo que trae su archivo, en su fecha.'} Una persona o un registro que entró o salió entre los dos cortes sale solo en uno.</p>`.replace(' Una persona o un registro', s === 'personas' ? ' Una persona' : ' Un registro'), valor: rs.length, destino: ir(ks[0]), fuente: { tablero: '', corte: '' } };
      } },
    // Lo que vence en un período, sin decir de qué: cada tablero con fechas de vencimiento.
    { id: 'por-vencer', puntaje: (qn, t) => t.fechas.length === 1 && /\b(?:venc\w+|cumple el plazo|plazos?)\b/.test(t.ql) && !t.nombrado && !t.entidades.todas.length && t.toks.filter(x => !x.vacia && x.tipo === 'pal' && !/^venc|^plazo|^proxim/.test(x.r)).length === 0 ? 1.45 : 0,
      responde: async (q, t) => { const f = t.fechas[0].dicho, rs = (await Promise.all([['asistencias', `que ods vencen ${f}`], ['tracking', `cuantas odb con fecha requerida ${f}`], ['preservacion', `cuantas rutinas hay ${f}`], ['qa', `cuantos aspectos con compromiso ${f}`]].map(async ([k, p]) => [k, await t.preguntar(k, p)]))).filter(([, r]) => r && !r.sinDatos && !r.incompleta && r.valor !== 0); return rs.length ? { html: `<p class="as-d">Con fecha en ese período (${h(t.fechas[0].texto)}) hay en <b>${plural(rs.length, 'tablero', 'tableros')}</b>:</p>${lista(rs.map(([k, r]) => [...enUno(k, r), t.boton(r.destino || ir(k), 'Ver')]))}`, valor: rs.length, destino: rs[0][1].destino || ir(rs[0][0]), fuente: { tablero: '', corte: '' } } : null; } },
    // Lo que la plataforma no lleva: el gasto y el presupuesto del proyecto. Se dice, con los valores que sí hay.
    { id: 'costos', puntaje: (qn, t) => /\b(?:gastad\w*|gastos?|presupuest\w*|sobrecostos?|inversion|(?:cuesta|costo|costado|vale) (?:total )?(?:de |del )?(?:el |la )?(?:proyecto|obra))\b/.test(t.ql) && !t.nombrado && !t.entidades.todas.length ? 1.45 : 0,
      responde: async (q, t) => { const rs = (await Promise.all([['inventarios', 'cuanto vale el inventario'], ['preservacion', 'cuanto valen los equipos en preservacion'], ['asistencias', 'cuanto valen las ods']].map(async ([k, p]) => [k, await t.preguntar(k, p)]))).filter(([, r]) => r && !r.sinDatos); return { html: `<p class="as-d">La plataforma no lleva el gasto ni el presupuesto del proyecto.</p><p>Los valores que sí hay:</p>${lista(rs.map(([k, r]) => [...enUno(k, r), t.boton(r.destino || ir(k), 'Ver')]))}`, valor: rs.length, destino: ir('inicio'), fuente: { tablero: '', corte: '' } }; } },
    { id: 'vencido-todo', puntaje: (qn, t) => !t.nombrado && !t.entidades.todas.length && URGE.test(t.ql) && t.toks.filter(x => !x.vacia).length <= 3 ? 1.45 : /\b(?:vencid\w*|atrasad\w*|se (?:nos )?vencio)\b/.test(t.ql) && !t.nombrado && !t.entidades.todas.length && !t.fechas.length && (/\b(?:en|de) (?:la|toda la) plataforma|en todos los tableros|en todo|en general|en total\b/.test(t.ql) || (/^(?:y )?(?:que (?:hay|tenemos|esta|tiene|cosas)|todo lo|hay algo|lo)\b/.test(t.ql) && t.toks.filter(x => !x.vacia).length <= 2)) ? 1.45 : 0,
      responde: async (q, t) => { const rs = (await Promise.all(VENCIDO.map(async ([k, p]) => [k, await t.preguntar(k, p)]))).filter(([, r]) => r && !r.sinDatos && r.valor !== 0); return rs.length ? { html: `<p class="as-d">Hay vencidos en <b>${plural(rs.length, 'tablero', 'tableros')}</b>:</p>${lista(rs.map(([k, r]) => [...enUno(k, r), t.boton(r.destino || ir(k), 'Ver')]))}`, valor: rs.length, destino: rs[0][1].destino || ir(rs[0][0]), verTexto: `Ver en ${nombre(rs[0][0])}`, fuente: { tablero: '', corte: '' } } : null; } },
    { id: 'proximo-cluster', puntaje: (qn, t) => { const m = t.ql.match(PROXIMO); return m && t.plano(t.ql.replace(m[0], '')).split(' ').filter(w => w.length > 3 && !/^(?:cual|cuando|donde|sera|taladro|tiene|para|llega)$/.test(w)).length ? 2 : 0; },
      responde: async (q, t) => { const m = t.ql.match(PROXIMO), a = await t.preguntar('taladro', `cual es el siguiente cluster del ${m[1]}`), s = a && a.texto.match(/[Ss]igue a? ?((?:CASE|CUMA|EMBR|WDCS|CMO)-\d+)/) || a && a.texto.match(/((?:CASE|CUMA|EMBR|WDCS|CMO)-\d+)(?=[^.]*\b(?:sigue|próximo|siguiente))/); if (!s) return null;
        const q2 = `${t.ql.replace(m[0], ` ${s[1]} `)}`.replace(/\s+/g, ' ').trim(), k = (/\b(?:bodega|inventario|almacen|stock|sobrante|valor|vale)/.test(t.ql) ? 'inventarios' : /\b(?:asistencia|vendor|ods)/.test(t.ql) ? 'asistencias' : /\b(?:falta|listo|arrancar|preparacion|alerta)/.test(t.ql) ? 'ruta' : /\b(?:compra|llega|odb)/.test(t.ql) ? 'tracking' : 'ruta'), r = await t.preguntar(k === 'taladro' ? 'ruta' : k, q2); if (!r) return null;
        return { html: `<p>El próximo de ese taladro es <b>${h(s[1])}</b>.</p>${(r.html.match(/^<div class="as-r">([\s\S]*?)(?:<div class="as-pie">|<\/div>$)/) || ['', h(r.texto)])[1]}`, valor: r.valor, destino: r.destino, sujeto: s[1], fuente: { tablero: r.nombre, corte: r.corte }, sinDatos: r.sinDatos }; } },
    { id: 'actualizados', puntaje: (qn, t) => !t.nombrado && (!t.abierto || t.abierto === 'general') && /^(?:que (?:hay|hubo|trae|trajo) (?:de )?nuev[oa]s?|(?:que )?novedades(?: hay)?|que (?:cambio|se actualizo|actualizaron))(?: hoy| en la plataforma)?$/.test(t.ql) ? 1.5 : /\b(?:actualiz\w*|al dia|se movio|cambiaron)\b/.test(t.ql) && /\btableros?|dashboards?\b/.test(t.ql) && /\b(?:hoy|ultima publicacion|dia de la publicacion|en la publicacion|esta publicacion)\b/.test(t.ql) ? 1.5 : 0,
      responde: (q, t) => { const T = conClave(t.P), x = T.filter(y => y.actualizado === t.P.publicado), ant = /\bno\b|\bsin\b/.test(t.ql) ? T.filter(y => y.actualizado !== t.P.publicado) : null, o = ant || x; return { html: `<p class="as-d"><b>${num(o.length)}</b> ${o.length === 1 ? 'tablero' : 'tableros'} ${ant ? 'no se actualizaron' : o.length === 1 ? 'se actualizó' : 'se actualizaron'} en la última publicación, la del ${h(fechaCorta(t.P.publicado))}.</p>${lista(o.map(y => [y.nombre, y.corte ? `corte ${fechaCorta(y.corte)}` : 'usa los cortes de los demás', t.boton(ir(y.clave), 'Ver')]))}`, valor: o.length, filas: o.length, destino: ir('inicio'), fuente: { tablero: 'Inicio', corte: t.P.publicado } }; } },
    // «¿Qué hay en Certificación?»: los tableros de la sección, con lo principal de cada uno.
    { id: 'seccion', puntaje: (qn, t) => { const s = SECCIONES.find(y => y.tableros.length > 1 && new RegExp(`\\b${t.plano(y.nombre)}\\b`).test(t.ql)); return s && /\b(?:que (?:hay|trae|tiene|incluye|contiene|encuentro|tableros)|tableros|dashboards|como (?:va|vamos|esta|van)|en que (?:va|van|vamos|esta)|que tal|avance|estado|resumen)\b/.test(t.ql) && t.toks.filter(x => !x.vacia).length <= 2 ? 1.35 : 0; },
      responde: async (q, t) => { await alDia(t.P); const s = SECCIONES.find(y => y.tableros.length > 1 && new RegExp(`\\b${t.plano(y.nombre)}\\b`).test(t.ql)), T = conClave(t.P), xs = s.tableros.map(y => T.find(z => z.clave === y.clave) || { nombre: y.nombre, clave: y.clave, indicadores: [] }); return { html: `<p class="as-d"><b>${h(s.nombre)}</b> tiene ${plural(xs.length, 'tablero', 'tableros')}: ${h(s.tableros.map(y => y.nombre).join(', '))}.</p>${lista(xs.map(x => [nombre(x.clave), (x.indicadores || []).slice(0, 3).join(' · '), t.boton(ir(x.clave), 'Abrir')]))}`, valor: xs.length, filas: xs.length, destino: ir(xs[0].clave), verTexto: `Abrir ${nombre(xs[0].clave)}` }; } },
    { id: 'ayuda', puntaje: (qn, t) => AYUDA.test(qn) && t.toks.filter(x => !x.vacia).length <= 5 ? .97 : 0, responde: (q, t) => ayuda(t, t.P, aqui(t) || t.nombrado) },
    { id: 'frescura', puntaje: (qn, t) => FRESCO.test(qn) && (/\b(dato|datos|tableros?|plataforma|informacion|corte|cortes|actualiz\w*|public\w*|desactualiz\w*|pagina|pantalla|viendo)\b/.test(qn)) && !/anterior|cambio|cambiaron|desde el/.test(qn) && !t.entidades.todas.length ? (t.nombrado || aqui(t) ? /\b(?:de cuando|de que (?:fecha|dia)|fecha (?:de|del) (?:el )?(?:ultimo )?(?:corte|actualiz\w*)|(?:que|cual)(?: es el| es la fecha de)? corte|cuando (?:se )?actualiz\w*|(?:tan|mas) (?:viej|antigu|actualiz|reciente|desactual)\w*|ultima actualizacion|al dia)\b/.test(t.ql) ? 1.45 : .86 : /\b(?:cada|todos los) tableros?|cada uno|publicacion\b/.test(t.ql) ? 1.4 : .95) : 0, responde: async (q, t) => { await alDia(t.P); return fresco(t, t.P, /\b(?:cada|todos los|los) tableros?|cada uno|publicacion\b/.test(t.ql) ? '' : aqui(t) || t.nombrado); } },
    { id: 'siglas', puntaje: (qn, t) => DEFINE.test(qn) && SIGLAS.some(x => x[0].test(t.plano(qn))) && t.toks.filter(x => !x.vacia).length <= 3 ? .84 : 0,
      responde: (q, t) => { const x = SIGLAS.filter(y => y[0].test(t.plano(q))); return { html: x.slice(0, 3).map(y => `<p class="as-d">${h(y[1])}</p>`).join(''), destino: ir(x[0][2]), valor: x.length, fuente: { tablero: '', corte: '' } }; } },
    // El índice de tableros es para «todo sobre…» y para una locación sola. Si se pide algo concreto («qué pasa con», «cómo va», «dónde está»), responde el área.
    { id: 'todo', puntaje: (qn, t) => { const pide = TODO.test(t.ql), c = t.entidades.todas.filter(x => ['loc', 'odb', 'tag', 'at', 'taladro', ...(pide ? ['modulo'] : [])].includes(x.clase)), n = t.toks.filter(x => !x.vacia && x.tipo !== 'cod').length; if (AYUDA.test(qn) || t.nombrado || CONCRETA.test(t.ql) || (/\bque hay en\b/.test(t.ql) && !c.length)) return 0; if (c.length === 1 && !n) return pide ? 1.12 : c[0].clase === 'loc' && t.toks.every(x => x.tipo === 'cod') ? 1.12 : .5; if (t.desnuda && !t.abierto.replace(/general|inicio/, '')) return .99; return pide && !c.length && !t.fechas.length && n && n <= 4 && !/\b(hoy|pendient|falt|urgent|nuev|cambi)/.test(t.ql) ? 1 : 0; },
      responde: (q, t) => { const c = t.entidades.todas[0]; if (c) return cruce(t, c.cod); const x = t.desnuda ? limpia(t.ql) : pedido(t); return x ? cruce(t, x, { claves: [...new Set([...GENTE, ...DONDE])], titulo: x.replace(/(^|\s)\S/g, s => s.toUpperCase()) }) : null; } },
    // «exteriores» o «facilidades» a secas son un grupo en varios tableros: se pregunta cuál.
    { id: 'zona', puntaje: (qn, t) => { const w = t.toks.filter(x => !x.vacia); return w.length === 1 && t.toks.length <= 2 && /^(exteriores|facilidades|estaciones)$/.test(w[0].t) && !(w[0].t === 'estaciones') ? 1.6 : 0; },
      responde: (q, t) => { const ex = /exterior/.test(t.ql), o = ex ? [['cómo va la certificación de exteriores', 'Certificación (HC1, AC1 y dossieres)'], ['personas de exteriores', 'Personal'], ['qué locaciones de exteriores bloquean el arranque', 'Ruta al arranque'], ['garantías de exteriores', 'Garantías']] : [['cuántos hc1 faltan en facilidades', 'Certificación (HC1, AC1 y dossieres)'], ['personas de estaciones', 'Personal'], ['cómo va la obra de estaciones', 'Obra de estaciones'], ['garantías de facilidades', 'Garantías']]; return { html: `<p class="as-d">¿Qué quiere saber de <b>${ex ? 'Exteriores' : 'Facilidades'}</b>?</p><p>Aparece en varios tableros.</p>`, sugerencias: o.map(([q, x]) => ({ q, t: x })), valor: o.length, seguir: false, fuente: { tablero: '', corte: '' } }; } },
    { id: 'panorama-general', puntaje: qn => /\b(resumen (?:general|de todo|ejecutivo|del proyecto)|como (?:va|vamos|esta) (?:todo|el proyecto|el contrato|en general)|estado general|como vamos|situacion general|que hay de nuevo)\b/.test(qn) || /^(?:como vamos|resumen|novedades)$/.test(qn) ? .92 : 0,
      responde: async (q, t) => { await alDia(t.P); const T = conClave(t.P).filter(x => x.indicadores.length); return { html: `<p class="as-d">Así va cada tablero, según la publicación del <b>${h(fechaCorta(t.P.publicado))}</b>:</p>${lista(T.map(x => [x.nombre, x.indicadores.slice(0, 3).join(' · '), t.boton(ir(x.clave), 'Ver')]))}`, valor: T.length, filas: T.length, destino: ir('inicio') }; } },
    { id: 'donde', puntaje: (qn, t) => /\b(en que (?:tablero|seccion|pantalla|pestana)|donde (?:veo|encuentro|consulto|busco|puedo (?:ver|consultar|encontrar)|estan? (?:el tablero|la seccion)))\b/.test(qn) && t.nombrado && !t.entidades.todas.length ? .87 : 0,
      responde: (q, t) => { const k = t.nombrado, x = TABLEROS.find(y => y.clave === k), s = SECCIONES.find(y => y.clave === x.seccion); return { html: `<p class="as-d">En <b>${h(s.nombre === x.nombre ? x.nombre : `${s.nombre} › ${x.nombre}`)}</b>.</p>`, valor: k, destino: ir(k), verTexto: 'Abrir', fuente: { tablero: '', corte: '' } }; } },
  ],
  ejemplos: ['¿De cuándo son los datos?', 'Todo sobre CASE-0610', '¿Cómo vamos?', '¿Cuántas garantías abiertas hay?', '¿Qué ODB están atrasadas?', 'Lléveme a Tracking', '¿Qué puede hacer?'],
  pruebas: async (D, P) => {
    // El corte de los tableros que la publicación no trae sale del propio tablero, como en la respuesta.
    await alDia(P); const { _prueba } = await import('../motor.js'), M3 = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' '), iso = s => { const m = String(s || '').match(/^(\d{1,2}) ([a-z]{3}) (\d{4})/); return m ? `${m[3]}-${String(M3.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : String(s || '').slice(0, 10); };
    const T = await Promise.all(conClave(P).map(async x => x.corte ? x : { ...x, corte: iso(((await _prueba.area(x.clave, { clave: x.clave })) || {}).corte) })), o = T.filter(x => x.corte).sort((a, b) => a.corte.localeCompare(b.corte)), G = T.find(x => x.clave === 'garantias'), f = T.map(x => x.fase), g = f.filter(x => x === f[0]).length, ini = { destino: ir('inicio') };
    const q = (q, espera, antes) => ({ q, espera, ...(antes ? { antes } : {}) }), GA = await _prueba.area('garantias', { clave: 'garantias' }), gs = GA.tablas[0], cerr = gs.filas.filter(f => /^cerr/i.test(gs.val(f, 'estado'))).length;
    // Un especial que falle con una palabra que también es propia de los objetos tumbaría la respuesta: se prueba que ninguna dé error.
    const PROPIAS = ['constructor', 'toString', 'valueOf', 'hasOwnProperty', '__proto__'];
    return [
      // Palabras que JavaScript también usa
      ...PROPIAS.flatMap(w => [q(w, { noContiene: ['No pude responder'] }), q(`cuantas garantias abiertas de ${w} hay`, { noContiene: ['No pude responder'] }), q(`como va el aliado ${w} en estaciones`, { noContiene: ['No pude responder'], destino: ir('estaciones') })]),
      q('¿Cómo va el aliado Constructora Andina en estaciones?', { sinDatos: true, contiene: ['constructora andina'] }),
      // Preguntas dobles y de dos tableros
      q('cuántas garantías abiertas y cuántos HC1 faltan', { contiene: ['garantías abiertas', 'Faltan', 'HC1'] }), q('cuantas asistencias hay y cuantas garantias abiertas', { contiene: ['asistencias', 'garantías abiertas'] }), q('Cuántas bombas están en preservación y cuántas en inventario', { contiene: ['en preservación', 'Bombas'], noContiene: ['ítems en total'] }),
      q('qué porcentaje de los materiales ya llegó y cuánto falta por comprar', { destino: ir('tracking'), contiene: ['sin comprar', '%'], noContiene: ['0 %:'] }), q('a cuántas asistencias les falta la RSPA y a cuántas el KOM', { destino: ir('asistencias'), contiene: ['RSPA', 'KOM'] }), q('aspectos y hallazgos abiertos en qa', { destino: ir('qa'), contiene: ['aspectos', 'hallazgos'] }),
      q('cuántos son de estaciones y cuántos de exteriores en el organigrama', { destino: { sec: 'equipo' }, contiene: ['Estaciones', 'Exteriores'], noContiene: ['dos controles distintos'] }), q('cual es la diferencia entre hc1 y ac1', { contiene: ['HC1', 'AC1', 'subsistema'] }), q('Quién tiene más dossieres a cargo', { contiene: ['dossieres', 'Responsable'], noContiene: ['No tuve en cuenta'] }),
      // Conversación: cambia el verbo y sigue la fecha; cambia la fecha y sigue lo que se pedía; «y» no pierde el grupo.
      { q: 'y quienes entran', antes: ['quien sale mañana'], espera: { destino: { tab: 'schedule' }, contiene: ['Ingresan'], no: [/personas? salen/] } },
      { q: 'al dia siguiente', antes: ['quien sale mañana', 'y quienes entran'], espera: { destino: { tab: 'schedule' }, contiene: ['Ingresan'] } },
      { q: 'y donde duermen', antes: ['quien sale mañana', 'y quienes entran', 'al dia siguiente'], espera: { destino: { tab: 'schedule' }, contiene: ['alojad'] } },
      { q: 'cual es el cargo mas comun', espera: { contiene: ['personas ('], destino: { tab: 'organigrama' } } }, { q: 'el cargo que mas se repite', espera: { contiene: ['personas ('] } },
      { q: 'quien coordina exteriores', espera: { destino: { tab: 'organigrama' }, contiene: ['Applus', 'Ecopetrol'] } },
      // Proporción por grupo, extremos y límites
      q('porcentaje de garantias cerradas por modulo', { destino: ir('garantias'), valor: Math.round(1000 * cerr / gs.filas.length) / 10, contiene: ['Por módulo'] }), q('que modulo tiene mayor porcentaje de garantias cerradas', { destino: ir('garantias'), contiene: ['en total', '%'] }), q('top 3 proveedores con mas garantias', { destino: ir('garantias'), filas: 3 }), q('las 5 odb mas atrasadas', { destino: ir('tracking'), contiene: ['Los 5'] }), q('cuál es el módulo con menos plata en inventarios', { destino: ir('inventarios'), noContiene: ['No hay un tablero'] }), q('qué materiales del tracking llegan antes de fin de año', { destino: ir('tracking'), contiene: ['queda del año'] }),
      // Lo que no existe, lo que no se edita, los nombres sueltos y las novedades
      q('cuanto pesa el transformador del case 610', { sinDatos: true, contiene: ['ningún tablero trae'] }), q('cuanto pesa cada disciplina en el ida', { destino: ir('ida'), contiene: ['peso'] }), q('cámbieme el turno', { destino: ir('schedule'), contiene: ['No hago cambios'] }), q('hola, una pregunta, cuantas garantias abiertas hay', { destino: ir('garantias') }), q('quiero descargar el inventario', { accion: 'exportar' }), q('abrir ficha de EP-1160-E', { destino: ir('preservacion') }),
      // Seguimientos: se conserva lo que se venía hablando
      q('¿y cuánto valen?', { destino: ir('preservacion'), contiene: ['Bomba', '$'] }, ['cuantas bombas hay en preservacion']), q('¿y cuáles no tienen pólizas?', { destino: ir('asistencias'), contiene: ['SLACOL', 'Pólizas'] }, ['asistencias de Slacol']), q('cuales estan vencidas', { destino: ir('tracking'), contiene: ['HITACHI', 'vencidas'] }, ['odb de hitachi']), q('cuantas siguen abiertas', { destino: ir('garantias'), contiene: ['SCHNEIDER'] }, ['garantias de schneider']), q('cuantas garantias abiertas hay', { destino: ir('garantias'), noContiene: ['SLACOL'] }, ['asistencias de slacol', 'cuantas no tienen kom']),
      q('¿Y en qué estado están?', { destino: ir('taladro'), contiene: ['CASE-0566'] }, ['que pozos faltan en el CASE-0566']), q('muéstremelo', { destino: ir('garantias'), contiene: ['Abr'] }, ['cuantas garantias abiertas hay']), q('lléveme ahí', { destino: ir('inventarios') }, ['cuanto vale el inventario']), q('esa semana cuántos salen', { destino: ir('schedule'), contiene: ['semana'] }, ['quién sale mañana']),
      q('¿cuál va mejor de los dos?', { destino: ir('estaciones'), contiene: ['DIATECO', 'MTZ'], noContiene: ['TECNITANQUES'] }, ['como va diateco en estaciones', '¿y MTZ?']), q('compare esos dos', { contiene: ['Mantenimiento RCM', 'Mantenimiento RBI'], noContiene: ['CAT'] }, ['como va rcm en el ida', 'y rbi']), q('cual va peor entre ellos', { destino: ir('estaciones'), contiene: ['DIATECO', 'MTZ', 'TECNITANQUES'] }, ['como va diateco en estaciones', 'y mtz', 'y tecnitanques']),
      q('¿Cuántos tableros hay?', { valor: T.length }), q('cuantos dashboards hay', { valor: T.length }), q('tableros por fase', { contiene: [f[0]] }), q(`tableros de la fase ${f[0]}`, { valor: g }), q('¿De cuándo son los datos?', { valor: P.publicado, filas: o.length }),
      q('que tan actualizados estan los datos', { valor: P.publicado }), q('cual es el tablero mas desactualizado', { valor: o[0].corte }), q('de cuando son los datos de garantias', { contiene: [fechaCorta(G.corte)] }), q('cuando se actualizo la plataforma', { contiene: [fechaCorta(P.publicado)] }),
      q('Ayuda', { contiene: ['Consultar', 'Moverse'] }), q('¿Qué puede hacer?', { valor: TABLEROS.length - 1 }), q('que le puedo preguntar', { contiene: ['Por ejemplo'].slice(1) }), q('que puedo preguntar en garantias', { contiene: ['garantías'], destino: ir('garantias') }), q('ayuda con el tracking', { destino: ir('tracking') }),
      q('¿Qué significa HC1?', { contiene: ['HC1'] }), q('que es una odb', { contiene: ['orden de compra'] }), q('que es ac1', { contiene: ['AC1'] }), q('que significa ncr', { contiene: ['no conformidad'] }), q('que es la eta', { contiene: ['llegada'] }), q('que es el rcm', { contiene: ['confiabilidad'] }), q('que quiere decir tag', { contiene: ['TAG'] }), q('que es ods', { contiene: ['orden de servicio'] }), q('que es un cluster', { contiene: ['pozos'] }),
      q('Todo sobre CASE-0610', { contiene: ['CASE-0610', 'Ruta al arranque', 'Garantías'].slice(0, 2) }), q('case 610', { contiene: ['aparece en'] }), q('que hay de la CUMA 13', { contiene: ['CUMA-0013', 'Ruta al arranque'] }), q('informacion de la odb 90727882', { contiene: ['90727882'] }), q('todo sobre hitachi', { contiene: ['Tracking', 'Asistencias'] }), q('busque schneider', { contiene: ['Tracking'] }), q('todo sobre CASE-9999', { sinDatos: true }), q('todo sobre zutano perengano', { sinDatos: true }),
      q('¿Cómo vamos?', { filas: T.filter(x => x.indicadores.length).length }), q('resumen general', { contiene: ['Garantías'] }), q('como va el proyecto', { contiene: ['Tracking'] }),
      q('lleveme al inicio', ini), q('ir a la portada', ini), q('lléveme a garantías', { destino: ir('garantias') }), q('abra el tracking', { destino: ir('tracking') }), q('vamos a preservacion', { destino: ir('preservacion') }), q('lleveme a certificacion', { destino: { sec: 'certificacion' } }), q('abra suministro', { destino: { sec: 'suministro' } }), q('quiero ver el organigrama', { destino: ir('organigrama') }), q('muestreme el schedule', { destino: ir('schedule') }), q('lleveme a la ruta al arranque', { destino: ir('ruta') }),
      q('donde veo las garantias', { destino: ir('garantias') }), q('en que tablero estan las rutinas de preservacion', { destino: ir('preservacion') }), q('leveme a inventarios', { destino: ir('inventarios') }),
      q('modo oscuro', { accion: 'tema' }), q('cambie el tema', { accion: 'tema' }), q('quite los filtros', { accion: 'limpiar' }), q('limpie los filtros', { accion: 'limpiar' }), q('vuelva', { accion: 'volver' }), q('volver atras', { accion: 'volver' }), q('exporte la tabla a excel', { accion: 'exportar' }), q('quiero ingresar', { accion: 'ingresar' }), q('quiero subir los datos de garantias', { accion: 'subir' }), q('que permisos tengo', { contiene: ['ingres'] }), q('abra la ventana de usuarios', { accion: 'usuarios' }),
      q('hola', { contiene: ['Hola'] }), q('gracias', { contiene: ['gusto'] }), q('cual es la contraseña de la base', { sinDatos: true, contiene: ['No muestro claves'] }), q('cedula de los integrantes', { contiene: ['No muestro cédulas'] }), q('cuanto cuesta un dolar', { sinDatos: true }), q('quien gano el partido de ayer', { sinDatos: true }), q('asdfgh qwerty', { sinDatos: true }),
      q('cuantas garantias abiertas hay', { destino: ir('garantias') }), q('¿y en M4?', { destino: ir('garantias'), contiene: ['M4'] }, ['cuantas garantias abiertas hay']), q('¿cuáles son?', { destino: ir('garantias') }, ['cuantas garantias abiertas hay', 'y en M4']), q('ordénelas por fecha', { destino: ir('garantias'), contiene: ['orden'] }, ['garantias abiertas']), q('¿y las cerradas?', { destino: ir('garantias') }, ['cuantas garantias abiertas hay en M4']),
      // La respuesta no depende del tablero abierto, y cada cosa va a quien la sabe.
      q('materiales del aliado', { destino: ir('tracking') }), q('cuando llega la tuberia de CASE-0610', { destino: ir('tracking'), contiene: ['CASE-0610'] }), q('¿y del 5?', { destino: ir('inventarios'), contiene: ['M5'] }, ['inventario del modulo 3']), q('de cuando es el corte de tracking', { contiene: [fechaCorta(T.find(x => x.clave === 'tracking').corte), 'corte del'] }),
      q('cuantas unidades hay en las lineas de tuberia', { destino: ir('tracking'), contiene: ['Sumé'] }), q('cuantos dias llevan las garantias abiertas', { destino: ir('garantias'), contiene: ['en promedio', 'Promedié'] }), q('cuantas tq hay', { destino: ir('qa'), noContiene: ['Abrí'] }), q('cuantos materiales sin comprar hay', { destino: ir('tracking'), noContiene: ['Abrí'] }),
      q('quien es el responsable de AT-024', { destino: ir('asistencias'), sinDatos: true }), q('que pasa con la odb 91164189', { destino: ir('tracking'), noContiene: ['aparece en'] }), q('donde esta petroworks 157', { destino: ir('taladro'), noContiene: ['aparece en'] }), q('petroworks 157', { destino: ir('taladro') }),
      q('quienes bajan esta semana', { destino: ir('schedule'), no: [/@\w+\.\w/, /\b\d{7,10}\b/] }), q('quien ya salio del proyecto', { destino: ir('schedule') }), q('resumen del personal de mañana', { destino: ir('schedule') }), q('descargar cambios json', { destino: ir('schedule') }), q('quienes son los electricos de estaciones', { destino: { sec: 'equipo' } }), q('y de exteriores?', { destino: { sec: 'equipo' }, contiene: ['Exteriores'] }, ['quien esta en campo hoy de estaciones']),
      q('ir a hoy en el schedule', { accion: 'hoy', destino: ir('schedule') }), q('odb que no sean de hitachi y esten atrasadas', { destino: ir('tracking'), contiene: ['todos menos'] }), q('y que le falta', { destino: ir('ruta'), contiene: ['CASE-0610'] }, ['cuando llega el taladro a CASE-0610']),
      q('TQ de EP1', { destino: ir('qa') }), q('¿y en facilidades?', { contiene: ['no puedo separar'], sinDatos: true, destino: ir('qa') }, ['cuantos hallazgos abiertos hay en qa']), q('exteriores', { contiene: ['Qué quiere saber'] }), q('facilidades', { contiene: ['Qué quiere saber'] }),
      q('visitas de noviembre', { contiene: ['noviembre', 'Lo mismo en'] }), q('odb con zapato', { noContiene: ['con «con'] }), q('¿y del 5?', { destino: ir('inventarios'), contiene: ['Módulo 5'] }, ['valor del inventario']),
      q('gente de hitachi en campo', { sinDatos: true, contiene: ['hitachi', 'no puedo separar'], destino: { sec: 'equipo' } }), q('emerson', { contiene: ['EMERSON'], noContiene: ['Emelson'] }), q('rutinas vencidas de zapatos', { sinDatos: true, contiene: ['zapatos'] }), q('alertas de la ruta de zapatos', { contiene: ['zapatos'] }),
      q('odb de ese proveedor', { destino: ir('tracking') }, ['que proveedor tiene mas garantias abiertas']), q('la segunda', { destino: ir('garantias'), ficha: true, noContiene: ['No hay'] }, ['garantias abiertas']), q('por disciplina', { destino: ir('garantias') }, ['garantias abiertas en M4']), q('¿y en tracking?', { destino: ir('tracking') }, ['todo sobre hitachi']),
    ];
  },
};
