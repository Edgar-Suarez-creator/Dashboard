// Asistente · General: la portada, lo que cruza varios tableros (una locación, una ODB, una persona, un proveedor), las siglas, de cuándo es cada dato y la ayuda.
import { fechaCorta, plural } from '../../comun.js';
import { TABLEROS, SECCIONES, porHref } from '../../secciones.js';
import { h, num } from '../../util.js';

const ir = k => { const t = TABLEROS.find(x => x.clave === k); return { sec: t.seccion, tab: t.clave }; };
const nombre = k => (TABLEROS.find(x => x.clave === k) || {}).nombre || k;
const edad = (t, P) => t.corte && P.publicado ? Math.round((Date.parse(P.publicado) - Date.parse(t.corte)) / 864e5) : null;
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
    html: `<p class="as-d"><b>${h(titulo)}</b> aparece en ${plural(enc.length, 'tablero', 'tableros')}.</p>${lista(enc.map(({ k, xs }) => [nombre(k), xs.slice(0, 3).map(x => `${num(x.n)} ${x.n === 1 ? x.uno : x.varios}`).join(' · '), t.boton(xs[0].destino || ir(k), 'Ver')]))}`,
    valor: enc.length, filas: tot, destino: enc[0].xs[0].destino || ir(enc[0].k), verTexto: `Ver en ${nombre(enc[0].k)}`, encontrados: enc.map(x => x.k),
    sugerencias: enc.slice(0, 3).map(({ k, xs }) => ({ q: `${xs[0].varios} de ${titulo}`, t: `${xs[0].varios[0].toUpperCase()}${xs[0].varios.slice(1)} de ${titulo}` })),
  };
}
const TODO = /\b(todo (?:sobre|de|lo de|lo que (?:hay|tiene|sabe) (?:de|sobre|en))|que (?:hay|sabe|tiene|informacion hay|se sabe|me (?:puede|puedes) (?:decir|contar)) (?:de|sobre|en)l?|resumen de|informacion (?:de|sobre)|hableme de|cuenteme (?:de|sobre)|donde (?:aparece|sale|esta mencionad[oa])|busque(?:me)?|buscar|en que tableros? (?:esta|aparece|sale))\b/;
const CONCRETA = /\b(que (?:le )?pas[ao]|como (?:va|van|esta|estan)|en que va|donde (?:esta|estan|anda|queda)|cuando|cuant[oa]s?|quien(?:es)?|estado)\b/;
const TODO_Q = /^.*?\b(?:todo (?:sobre|de|lo de|lo que (?:hay|tiene|sabe) (?:de|sobre|en))|que (?:hay|sabe|tiene|informacion hay|se sabe|me (?:puede|puedes) (?:decir|contar)) (?:de|sobre|en)l?|resumen de|informacion (?:de|sobre)|hableme de|cuenteme (?:de|sobre)|donde (?:aparece|sale|esta mencionad[oa])|busque(?:me)?|buscar|en que tableros? (?:esta|aparece|sale))\b\s*(?:a |el |la |los |las |de |del |en |todo |toda )*/;
const limpia = s => s.replace(/[?.!,;:]+$/g, '').replace(/\s+(?:en (?:toda la plataforma|todos los tableros|la plataforma|todas partes)|por favor)$/, '').trim();

// --- De cuándo son los datos ---
const FRESCO = /\b(de cuando (?:son|es)|que tan (?:viej|actualiz|recient)\w*|(?:fecha|cual es el|cual es la fecha de|ultimo) (?:de )?(?:corte|actualizacion)|cuando (?:se )?(?:actualiz|publ)\w*|(?:estan?|esta) (?:actualizad|al dia)\w*|ultima actualizacion|desactualizad\w*|cortes? de (?:los |cada )?(?:tableros?|datos)|mas (?:viejo|antiguo|atrasado)s?)\b/;
function fresco(t, P, k) {
  const T = conClave(P), una = k && T.find(x => x.clave === k);
  if (una) { const e = edad(una, P); return { html: `<p class="as-d">${h(una.nombre)} tiene corte del <b>${h(fechaCorta(una.corte))}</b>${e ? `, ${h(plural(e, 'día', 'días'))} antes de la publicación` : ''}.</p><p>Se actualizó el ${h(fechaCorta(una.actualizado))}.</p>`, valor: una.corte, destino: ir(k), fuente: { tablero: 'Inicio', corte: P.publicado } }; }
  const o = T.filter(x => x.corte).sort((a, b) => a.corte.localeCompare(b.corte)), v = o[0], r = o[o.length - 1], mas = /viej|antigu|atras|desactual/.test(t.ql);
  return { html: `<p class="as-d">${mas ? `El más antiguo es <b>${h(v.nombre)}</b>, con corte del ${h(fechaCorta(v.corte))}.` : `La plataforma se publicó el <b>${h(fechaCorta(P.publicado))}</b>. Los cortes van del ${h(fechaCorta(v.corte))} al ${h(fechaCorta(r.corte))}.`}</p>
    ${t.tabla(['Tablero', 'Corte', 'Días'], o.map(x => [h(x.nombre), h(fechaCorta(x.corte)), num(edad(x, P))]), [0, 0, 1])}`, valor: mas ? v.corte : P.publicado, filas: o.length, destino: ir('inicio'), fuente: { tablero: 'Inicio', corte: P.publicado } };
}

const AYUDA = /\b(ayuda|ayudeme|que (?:puede|puedes|sabe|sabes) hacer|que (?:le |te )?puedo (?:preguntar|pedir|hacer)|como (?:funciona|lo uso|se usa|le pregunto)|para que sirve|ejemplos?|que preguntas|instrucciones|quien eres|quien es usted|que eres)\b/;
async function ayuda(t, P, k) {
  if (k && k !== 'general') {
    const a = await t.area(k), ej = a ? (a.m.ejemplos || []).slice(0, 8) : [], T = a ? a.tablas.map(x => x.T.varios) : [];
    return { html: `<p class="as-d">En <b>${h(nombre(k))}</b> puedo consultar ${h([...new Set(T)].slice(0, 6).join(', ') || 'sus datos')}: contar, sumar, filtrar, agrupar, ordenar y abrir fichas.</p><p>Por ejemplo:</p><div class="as-sug">${ej.map(q => t.pregunta(q)).join('')}</div>`, valor: ej.length, destino: ir(k) };
  }
  const G = [
    ['Consultar', ['¿Cuántas garantías abiertas hay en M4?', 'ODB atrasadas por proveedor']], ['Buscar en todo', ['Todo sobre CASE-0610', '¿De cuándo son los datos?']],
    ['Moverse', ['Lléveme a las rutinas vencidas', 'Quite los filtros', 'Vuelva']], ['Seguir la conversación', ['¿Y en M3?', 'Ordénelas por fecha']], ['Entender', ['¿Qué significa HC1?', '¿Cómo se calcula el cumplimiento de preservación?']],
  ];
  return { html: `<p class="as-d">Respondo con los datos de los ${TABLEROS.length - 1} tableros y lo llevo a cualquier pantalla.</p>${G.map(([n, qs]) => `<p class="as-g">${n}</p><div class="as-sug">${qs.map(q => t.pregunta(q)).join('')}</div>`).join('')}`, valor: TABLEROS.length - 1 };
}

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
    verEn: f => ({ ...ir('inicio'), tabla: { id: 'inicio', f: { ...(typeof f.fase === 'string' ? { fase: f.fase } : {}), ...(f.hoy ? { hoy: true } : {}) } }, foco: true }),
  }],
  cifras: (D, P) => [
    { id: 'tableros', nombres: ['cuantos tableros', 'numero de tableros', 'cuantos dashboards'], valor: conClave(P).length, texto: `Hay ${plural(conClave(P).length, 'tablero', 'tableros')} en ${SECCIONES.length - 1} secciones.`, destino: ir('inicio') },
    { id: 'publicado', nombres: ['fecha de publicacion', 'publicacion'], valor: P.publicado, texto: `Publicado el ${fechaCorta(P.publicado)}.`, destino: ir('inicio') },
  ],
  destinos: () => [
    { nombres: ['inicio', 'portada', 'pagina principal', 'pantalla principal', 'home'], texto: 'Todos los tableros', ir: ir('inicio') },
    { nombres: ['tableros actualizados hoy'], texto: 'Tableros actualizados hoy', ir: { ...ir('inicio'), tabla: { id: 'inicio', f: { hoy: true } }, foco: true } },
  ],
  especiales: [
    { id: 'ayuda', puntaje: (qn, t) => AYUDA.test(qn) && t.toks.filter(x => !x.vacia).length <= 5 ? .97 : 0, responde: (q, t) => ayuda(t, t.P, aqui(t) || t.nombrado) },
    { id: 'frescura', puntaje: (qn, t) => FRESCO.test(qn) && (/\b(dato|datos|tableros?|plataforma|informacion|corte|cortes|actualiz\w*|public\w*|desactualiz\w*)\b/.test(qn)) && !/anterior|cambio|cambiaron|desde el/.test(qn) && !t.entidades.todas.length ? (t.nombrado || aqui(t) ? /\b(?:de cuando|corte|actualiz\w*)\b/.test(qn) ? 1.1 : .86 : .95) : 0, responde: (q, t) => fresco(t, t.P, aqui(t) || t.nombrado) },
    { id: 'siglas', puntaje: (qn, t) => DEFINE.test(qn) && SIGLAS.some(x => x[0].test(t.plano(qn))) && t.toks.filter(x => !x.vacia).length <= 3 ? .84 : 0,
      responde: (q, t) => { const x = SIGLAS.filter(y => y[0].test(t.plano(q))); return { html: x.slice(0, 3).map(y => `<p class="as-d">${h(y[1])}</p>`).join(''), destino: ir(x[0][2]), valor: x.length, fuente: { tablero: '', corte: '' } }; } },
    // El índice de tableros es para «todo sobre…» y para una locación sola. Si se pide algo concreto («qué pasa con», «cómo va», «dónde está»), responde el área.
    { id: 'todo', puntaje: (qn, t) => { const pide = TODO.test(t.ql), c = t.entidades.todas.filter(x => ['loc', 'odb', 'tag', 'at', 'taladro', ...(pide ? ['modulo'] : [])].includes(x.clase)), n = t.toks.filter(x => !x.vacia && x.tipo !== 'cod').length; if (AYUDA.test(qn) || t.nombrado || CONCRETA.test(t.ql) || (/\bque hay en\b/.test(t.ql) && !c.length)) return 0; if (c.length === 1 && !n) return pide ? 1.12 : c[0].clase === 'loc' && t.toks.every(x => x.tipo === 'cod') ? 1.12 : .5; if (t.desnuda && !t.abierto.replace(/general|inicio/, '')) return .99; return pide && !c.length && !t.fechas.length && n && n <= 4 && !/\b(hoy|pendient|falt|urgent|nuev|cambi)/.test(t.ql) ? 1 : 0; },
      responde: (q, t) => { const c = t.entidades.todas[0]; if (c) return cruce(t, c.cod); const x = t.desnuda ? limpia(t.ql) : pedido(t); return x ? cruce(t, x, { claves: [...new Set([...GENTE, ...DONDE])], titulo: x.replace(/(^|\s)\S/g, s => s.toUpperCase()) }) : null; } },
    // «exteriores» o «facilidades» a secas son un grupo en varios tableros: se pregunta cuál.
    { id: 'zona', puntaje: (qn, t) => { const w = t.toks.filter(x => !x.vacia); return w.length === 1 && t.toks.length <= 2 && /^(exteriores|facilidades|estaciones)$/.test(w[0].t) && !(w[0].t === 'estaciones') ? 1.6 : 0; },
      responde: (q, t) => { const ex = /exterior/.test(t.ql), o = ex ? [['cómo va la certificación de exteriores', 'Certificación (HC1, AC1 y dossieres)'], ['personas de exteriores', 'Personal'], ['qué locaciones de exteriores bloquean el arranque', 'Ruta al arranque'], ['garantías de exteriores', 'Garantías']] : [['cuántos hc1 faltan en facilidades', 'Certificación (HC1, AC1 y dossieres)'], ['personas de estaciones', 'Personal'], ['cómo va la obra de estaciones', 'Obra de estaciones'], ['garantías de facilidades', 'Garantías']]; return { html: `<p class="as-d">¿Qué quiere saber de <b>${ex ? 'Exteriores' : 'Facilidades'}</b>?</p><p>Aparece en varios tableros.</p>`, sugerencias: o.map(([q, x]) => ({ q, t: x })), valor: o.length, seguir: false, fuente: { tablero: '', corte: '' } }; } },
    { id: 'panorama-general', puntaje: qn => /\b(resumen (?:general|de todo|ejecutivo|del proyecto)|como (?:va|vamos|esta) (?:todo|el proyecto|el contrato|en general)|estado general|como vamos|situacion general|que hay de nuevo)\b/.test(qn) || /^(?:como vamos|resumen|novedades)$/.test(qn) ? .92 : 0,
      responde: (q, t) => { const T = conClave(t.P).filter(x => x.indicadores.length); return { html: `<p class="as-d">Así va cada tablero, según la publicación del <b>${h(fechaCorta(t.P.publicado))}</b>:</p>${lista(T.map(x => [x.nombre, x.indicadores.slice(0, 3).join(' · '), t.boton(ir(x.clave), 'Ver')]))}`, valor: T.length, filas: T.length, destino: ir('inicio') }; } },
    { id: 'donde', puntaje: (qn, t) => /\b(en que (?:tablero|seccion|pantalla|pestana)|donde (?:veo|encuentro|consulto|busco|puedo (?:ver|consultar|encontrar)|estan? (?:el tablero|la seccion)))\b/.test(qn) && t.nombrado && !t.entidades.todas.length ? .87 : 0,
      responde: (q, t) => { const k = t.nombrado, x = TABLEROS.find(y => y.clave === k), s = SECCIONES.find(y => y.clave === x.seccion); return { html: `<p class="as-d">En <b>${h(s.nombre === x.nombre ? x.nombre : `${s.nombre} › ${x.nombre}`)}</b>.</p>`, valor: k, destino: ir(k), verTexto: 'Abrir', fuente: { tablero: '', corte: '' } }; } },
  ],
  ejemplos: ['¿De cuándo son los datos?', 'Todo sobre CASE-0610', '¿Cómo vamos?', '¿Cuántas garantías abiertas hay?', '¿Qué ODB están atrasadas?', 'Lléveme a Tracking', '¿Qué puede hacer?'],
  pruebas: (D, P) => {
    const T = conClave(P), o = T.filter(x => x.corte).sort((a, b) => a.corte.localeCompare(b.corte)), G = T.find(x => x.clave === 'garantias'), f = T.map(x => x.fase), g = f.filter(x => x === f[0]).length, ini = { destino: ir('inicio') };
    const q = (q, espera, antes) => ({ q, espera, ...(antes ? { antes } : {}) });
    return [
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
