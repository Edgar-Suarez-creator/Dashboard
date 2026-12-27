// Control de Dossieres AC1 / HC1 · Exteriores. Lee DATA y PREV de la página publicada del tablero.
// La lógica está una sola vez, en `crear(cfg)`: facilidades.js la reutiliza con sus diferencias.
// Inventario de funciones que cumple: inventario/10_dossieres_exteriores.md y 11_dossieres_facilidades.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, anillos, dona, minicols } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { MESES, cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as ventana, descargarCSV, lineas, columnasPar, matriz, fechaCorta, mesCorto, diasEntre, masDias, plural, porc, suma, pon, abre, boton } from '../comun.js';

// --- Reglas de cálculo -------------------------------------------------------------
const esF = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const si = () => true;
const PROY = { M3: 'ECU17049', M4: 'ECU21212', M5: 'ECU24091' }, SUBMOD = { ECU17049: 'M3', ECU21212: 'M4', ECU24091: 'M5' };
const subLab = s => { const m = String(s || '').match(/^(ECU\d+)_\d+\s*-\s*(.*)$/); return m ? `${SUBMOD[m[1]] || m[1]} · ${m[2]}` : String(s || ''); };
// En una fila manda el módulo del registro: hay certificados del Módulo 4 cuyo subproyecto trae el código del 3 en la base.
const subDe = (s, mod) => { const t = subLab(s), m = t.match(/^M\d · (.*)$/); return m && mod ? `${mod} · ${m[1]}` : t; };
const modLargo = m => `Módulo ${String(m).replace(/^M/, '')}`;
const hcEnt = r => r.e_entrega === 'ENTREGADO', hcArr = r => r.e_arranque === 'ARRANCADO';
const acCer = r => r.estatus === 'CERRADO', acArr = r => r.estado_arranque === 'ARRANCADO';
// `dos` es el estatus del dossier ya normalizado: sin dato o «en proceso» cuentan como pendiente.
const dosAp = r => r.dos === 'ENTREGADO', dosEnv = r => r.dos === 'ENVIADO', dosDev = r => r.dos === 'DEVUELTO', dosPen = r => r.dos === 'PENDIENTE';
const DOSN = { ENTREGADO: 'Aprobado CIT', ENVIADO: 'Enviado CIT', DEVUELTO: 'Devuelto', PENDIENTE: 'Pendiente' };
// Estatus de las matrices: [clave, nombre del filtro, condición, grupo, columna, muestra de color]
const EST = {
  hc1: [['ent', 'Entregados', hcEnt, 'Entregados', 'Entregados', 'on'], ['arrsin', 'Arrancados sin HC1', r => hcArr(r) && !hcEnt(r), 'Por entregar', 'Arrancados', 'acento'],
    ['noarr', 'No arrancados', r => r.e_arranque === 'NO ARRANCADO', 'Por entregar', 'No arrancados', 'gris']],
  ac1: [['cer', 'Cerrados', acCer, 'Cerrados', 'Cerrados', 'on'], ['penarr', 'Abiertos arrancados', r => !acCer(r) && acArr(r), 'Abiertos', 'Arrancados', 'acento'],
    ['pennoall', 'Abiertos no arrancados', r => !acCer(r) && !acArr(r), 'Abiertos', 'No arrancados', 'gris']],
  dos: [['env', 'En revisión', dosEnv, 'Enviados a CIT', 'En revisión', 'pend'], ['ap', 'Aprobados CIT', dosAp, 'Enviados a CIT', 'Aprobados', 'on'], ['dev', 'Devueltos con comentarios', dosDev, 'Enviados a CIT', 'Devueltos', 'acento'],
    ['arrpen', 'Sin enviar arrancados', r => hcArr(r) && dosPen(r), 'Sin enviar', 'Arrancados', 'gris'], ['penno', 'Sin enviar no arrancados', r => !hcArr(r) && dosPen(r), 'Sin enviar', 'No arrancados', 'resto']],
};
const PCT = { hc1: ['% entregado', hcEnt, 'HC1'], ac1: ['% cerrado', acCer, 'AC1'], dos: ['% aprobado', dosAp, 'HC1'] };
// Sumas por módulo: [campo, columna, grupo, título de la lista]
const CAMPOS = {
  pen: [['pa', 'Tipo A', 'Por tipo', 'Pendientes tipo A'], ['pb', 'Tipo B', 'Por tipo', 'Pendientes tipo B'], ['pdts_civil', 'Civil', 'Por disciplina', 'Pendientes civil'], ['pdts_elect', 'Eléctrico', 'Por disciplina', 'Pendientes eléctrico'],
    ['pdts_instr', 'Instrumentación', 'Por disciplina', 'Pendientes instrumentación'], ['pdts_tuber', 'Tubería', 'Por disciplina', 'Pendientes tubería'], ['total_pend_abiertos', 'Total', 'Totales', 'Pendientes abiertos']],
  cer: [['cert_electrica', 'Eléctrica', 'Por disciplina', 'Certificados eléctrica'], ['cert_instr', 'Instrumentación', 'Por disciplina', 'Certificados instrumentación'], ['cert_tuberia', 'Tubería', 'Por disciplina', 'Certificados tubería'],
    ['total_cert_pendientes', 'Total', 'Totales', 'Certificados pendientes']],
};
const NUMS = [...CAMPOS.pen, ...CAMPOS.cer].map(x => x[0]);
// Series por mes de cada pestaña: programado (o en trámite) y ejecutado.
const MESV = {
  hc1: { t: 'HC1 por mes', s: [['Programados', 'f_prog_hc1'], ['Arrancados', 'f_arranque']], atras: 18, adelante: 12 },
  ac1: { t: 'AC1 por mes', s: [['Programados', 'fecha_programada'], ['Cerrados en SC', 'fecha_cierre_sc']], atras: 18, adelante: 6 },
  dos: { t: 'Dossieres por mes', s: [['Enviados a CIT', 'fecha_envio_cit'], ['Aprobados CIT', 'fecha_aprob_cit']], atras: 12, adelante: 0 },
};
const BINS = [['0 a 30 días', 0, 30], ['31 a 90 días', 31, 90], ['91 a 180 días', 91, 180], ['181 a 365 días', 181, 365], ['Más de un año', 366, Infinity]];
const EMB = [['HC1 arrancados', hcArr], ['HC1 entregados', hcEnt], ['Enviados a CIT', r => esF(r.fecha_envio_cit) || dosEnv(r) || dosAp(r) || dosDev(r)], ['Aprobados CIT', dosAp]];
const RESP_E = [['Aprobado', dosAp], ['Enviado', dosEnv], ['Devuelto', dosDev], ['Pendiente', dosPen]];
const MOD_E = [['Cerrado', acCer, 'Cerrado'], ['Pend. arrancado', r => !acCer(r) && acArr(r), 'Pendiente arrancado'], ['Pend. no arrancado', r => !acCer(r) && r.estado_arranque === 'NO ARRANCADO', 'Pendiente no arrancado'], ['AC1 no existe', r => r.estado_arranque === 'AC1 NO EXISTE', 'AC1 no existe']];
const DISC = { ELEC: 'Eléctrica', INST: 'Instrumentación', CIVIL: 'Civil', 'MECH-EST': 'Tubería', MECH: 'Mecánica' };
const mesMas = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const mesesDe = (a, b) => { const out = []; for (let m = a; m <= b; m = mesMas(m, 1)) out.push(m); return out; };
const natural = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
const enOrden = orden => (a, b) => (orden.indexOf(a) - orden.indexOf(b)) || natural(a, b);
const modulos = rs => [...new Set(rs.map(r => r.mod))].filter(Boolean).sort();
// El mismo orden de tabla.js: lo que no tiene dato va al final.
const ordenar = (fs, val, dir) => { const vacio = v => v == null || v === ''; return [...fs].sort((a, b) => { const x = val(a), y = val(b); if (vacio(x) || vacio(y)) return vacio(x) - vacio(y);
  return (typeof x === 'number' && typeof y === 'number' ? x - y : natural(x, y)) * dir; }); };

// Lo que cambió frente al corte anterior. Empareja por módulo + ID (CERT-número) y, lo que quede, por módulo + código del sistema.
function cambiosDe(D, P) {
  const H = D.hc1, A = D.ac1, PH = P.hc1 || [], PA = P.ac1 || [], okId = v => /^CERT-\d+/i.test(v || '');
  const cod = s => { const t = String(s || '').toUpperCase(), m = t.match(/[A-Z]{2,3}-\d{2}-\d{3}(?:-\d{2}-\d{2})?/); return m ? m[0] : t.replace(/\s+/g, ' ').trim(); };
  const pares = (ant, act, pid, pnm, nid, nnm) => {
    const usados = new Set(), M = new Map(), porId = {}, porCod = {}, mete = (o, k, p) => { (o[k] = o[k] || []).push(p); };
    ant.forEach(p => { if (okId(pid(p))) mete(porId, p.mod + '|' + pid(p), p); mete(porCod, p.mod + '|' + cod(pnm(p)), p); });
    const toma = (L, n) => { const x = (L || []).find(p => !usados.has(p)); if (x) { usados.add(x); M.set(n, x); } };
    act.forEach(n => { if (okId(nid(n))) toma(porId[n.mod + '|' + nid(n)], n); });
    act.forEach(n => { if (!M.has(n)) toma(porCod[n.mod + '|' + cod(nnm(n))], n); });
    return { M, idos: ant.filter(p => !usados.has(p)), nuevos: act.filter(n => !M.has(n)) };
  };
  const h1 = pares(PH, H, p => p.id, p => p.sis, n => n.id_hc1, n => n.sistema), a1 = pares(PA, A, p => p.id, p => p.sub, n => n.id_certificado, n => n.subsistema);
  const conDos = H.some(r => r.estatus_entrega_dossier) || PH.some(r => r.dos), n = (L, f) => L.filter(f).length, pc = (a, b) => b ? a * 100 / b : 0;
  const hc = f => H.filter(r => { const p = h1.M.get(r); return p && f(p, r); }), ac = f => A.filter(r => { const p = a1.M.get(r); return p && f(p, r); });
  // [indicador, antes, ahora, favorable si sube (1) o si baja (-1), principal, unidad]
  const filas = [
    ['HC1 registrados', PH.length, H.length, 1, 1], ['HC1 entregados', n(PH, r => r.ent === 'ENTREGADO'), n(H, hcEnt), 1], ['HC1 arrancados', n(PH, r => r.arr === 'ARRANCADO'), n(H, hcArr), 1],
    ['% HC1 entregados', pc(n(PH, r => r.ent === 'ENTREGADO'), PH.length), pc(n(H, hcEnt), H.length), 1, 0, '%'],
    ['AC1 registrados', PA.length, A.length, 1, 1], ['AC1 cerrados', n(PA, r => r.est === 'CERRADO'), n(A, acCer), 1], ['% AC1 cerrados', pc(n(PA, r => r.est === 'CERRADO'), PA.length), pc(n(A, acCer), A.length), 1, 0, '%'],
    ...(conDos ? [['Dossieres enviados a CIT', n(PH, r => r.env), n(H, r => r.fecha_envio_cit), 1, 1], ['Dossieres aprobados CIT', n(PH, r => r.dos === 'ENTREGADO'), n(H, dosAp), 1], ['Dossieres devueltos', n(PH, r => r.dos === 'DEVUELTO'), n(H, dosDev), -1]] : []),
    ['Pendientes abiertos', suma(PH, r => +r.pen), suma(H, r => r.total_pend_abiertos), -1, 1], ['Certificados pendientes (en HC1)', suma(PH, r => +r.cer), suma(H, r => r.total_cert_pendientes), -1],
    ...(P.cert && D.cert ? [['Certificados pre/com cerrados', P.cert.ok, D.cert.ok, 1, 1]] : []),
  ];
  // Movimientos: cada uno con una o dos listas [nombre, registros, tipo de lista]
  const mv = [
    { t: 'HC1 entregados', icono: 'visto', vars: [['HC1', hc((p, r) => p.ent !== 'ENTREGADO' && hcEnt(r)), 'hc1']] },
    { t: 'HC1 arrancados', icono: 'rayo', vars: [['HC1', hc((p, r) => p.arr !== 'ARRANCADO' && hcArr(r)), 'hc1']] },
    { t: 'AC1 cerrados', icono: 'visto', vars: [['AC1', ac((p, r) => p.est !== 'CERRADO' && acCer(r)), 'ac1']] },
    ...(conDos ? [{ t: 'Dossieres aprobados CIT', icono: 'ok', vars: [['HC1', hc((p, r) => !p.apr && r.fecha_aprob_cit), 'dos']] }, { t: 'Dossieres enviados a CIT', icono: 'subir', vars: [['HC1', hc((p, r) => !p.env && r.fecha_envio_cit), 'dos']] }] : []),
    { t: 'Volvieron a pendiente', icono: 'reinicio', tip: 'Estaban entregados o cerrados en el corte anterior y ahora no', vars: [['HC1', hc((p, r) => p.ent === 'ENTREGADO' && !hcEnt(r)), 'hc1'], ['AC1', ac((p, r) => p.est === 'CERRADO' && !acCer(r)), 'ac1']] },
    { t: 'Registros nuevos', icono: 'mas', tip: 'No tienen pareja en el corte anterior', vars: [['HC1', h1.nuevos, 'hc1'], ['AC1', a1.nuevos, 'ac1']] },
    { t: 'Ya no están', icono: 'no', tip: 'Estaban en el corte anterior y no aparecen en el actual: anulados, reemplazados o reasignados', vars: [['HC1', h1.idos, 'ph'], ['AC1', a1.idos, 'pa']] },
  ];
  return { fecha: P.fecha, filas, mv };
}

// --- Etiquetas de estado ----------------------------------------------------------
const ins = (t, clase = '', icono = '') => `<span class="ins ${clase}">${icono ? ico(icono) : ''}${h(t)}</span>`;
const hecho = t => ins(t, 'e-ELEGIBLE', 'ok');
const pArr = v => !v ? '—' : v === 'ARRANCADO' ? hecho('Arrancado') : ins(frase(v), v === 'NO ARRANCADO' ? '' : 'e-INDETERMINADA');
const pEnt = r => !r.e_entrega ? '—' : hcEnt(r) ? hecho('Entregado') : ins(frase(r.e_entrega), hcArr(r) ? 'e-INDETERMINADA' : '');
const pEst = r => !r.estatus ? '—' : acCer(r) ? hecho('Cerrado') : ins(frase(r.estatus), acArr(r) ? 'e-INDETERMINADA' : '');
const pDos = r => !r.estatus_entrega_dossier ? '—' : dosAp(r) ? hecho('Aprobado CIT') : dosEnv(r) ? ins('Enviado CIT', 'e-DUPLICADA', 'reloj') : dosDev(r) ? ins('Devuelto', 'e-INDETERMINADA', 'alerta') : ins(frase(r.estatus_entrega_dossier));
const pVen = v => !v ? '—' : /VENC/i.test(v) ? ins(frase(v), 'e-INDETERMINADA', 'alerta') : /TIEMPO/i.test(v) ? ins(frase(v), 'e-DUPLICADA', 'reloj') : /CERR/i.test(v) ? hecho(frase(v)) : ins(frase(v));
const pAnt = (v, ok) => !v ? '—' : v === ok ? hecho(frase(v)) : ins(frase(v));

// --- Columnas ---------------------------------------------------------------------
// `html(r, de)`: `de` es la lista desde la que se abre la ficha, para poder volver a ella.
const fec = v => esF(v) ? h(fechaCorta(v)) : '—', cero = n => n ? num(n) : '·', txt = v => h(v || '—');
const abreR = (r, tipo, de) => `${abre(r.i, tipo)}${de ? ` data-de="${h(de)}"` : ''}`;
const nCol = (k, t) => ({ k, t, n: 1, val: r => r[k], html: r => cero(r[k]) });
const fCol = (k, t) => ({ k, t, val: r => r[k], html: r => fec(r[k]) });
const K = {
  hc: { k: 'id', t: 'HC1', val: r => r.id_hc1, html: (r, de) => `<button class="enl-f" ${abreR(r, 'hc1', de)}>${txt(r.id_hc1 || r.rspa)}</button><small class="bl">${h(r.subc)}</small>` },
  ac: { k: 'id', t: 'AC1', val: r => r.id_certificado, html: (r, de) => `<button class="enl-f" ${abreR(r, 'ac1', de)}>${txt(r.id_certificado)}</button><small class="bl">${h(r.subc)}</small>` },
  sis: { k: 'sis', t: 'Sistema', clase: 'ancha', val: r => r.sistema, html: r => txt(r.sistema) },
  sisEta: { k: 'sis', t: 'Sistema', clase: 'ancha', val: r => r.sistema, html: r => `${txt(r.sistema)}<small class="bl">${h(r.etapa)}</small>` },
  subs: { k: 'sis', t: 'Subsistema', clase: 'ancha', val: r => r.subsistema, html: r => txt(r.subsistema) },
  eta: { k: 'eta', t: 'Etapa', val: r => r.etapa, html: r => txt(r.etapa) },
  arr: { k: 'arr', t: 'Arranque', val: r => r.e_arranque, html: r => pArr(r.e_arranque) },
  arrF: { k: 'arr', t: 'Arranque', val: r => r.f_arranque, html: r => `${pArr(r.e_arranque)}${esF(r.f_arranque) ? `<small class="bl">${fec(r.f_arranque)}</small>` : ''}` },
  arrA: { k: 'arr', t: 'Arranque', val: r => r.estado_arranque, html: r => pArr(r.estado_arranque) },
  ent: { k: 'ent', t: 'Entrega HC1', val: r => r.e_entrega, html: r => pEnt(r) },
  dosR: { k: 'dos', t: 'Dossier', val: r => DOSN[r.dos] || r.dos, html: r => `${pDos(r)}${r.responsable ? `<small class="bl">${h(r.responsable)}</small>` : ''}` },
  dosS: { k: 'dos', t: 'Dossier', val: r => DOSN[r.dos] || r.dos, html: r => `${pDos(r)}${r.estatus_gd_dossier ? `<small class="bl">SDX: ${h(r.estatus_gd_dossier)}</small>` : ''}` },
  env: { k: 'env', t: 'Envío a CIT', val: r => r.fecha_envio_cit, html: r => `${r.pendiente_envio ? h(frase(r.pendiente_envio)) : esF(r.fecha_envio_cit) ? 'Enviado' : '—'}${esF(r.fecha_envio_cit) ? `<small class="bl">${fec(r.fecha_envio_cit)}</small>` : ''}` },
  apr: fCol('fecha_aprob_cit', 'Aprobación CIT'),
  dsin: { k: 'dsin', t: 'Días sin enviar', n: 1, val: r => r.dsin, html: r => r.dsin == null ? '—' : `<b class="${r.dsin > 180 ? 'mal' : ''}" data-tip="Días desde el arranque sin enviar el dossier">${num(r.dsin)}</b>` },
  resp: { k: 'resp', t: 'Responsable', val: r => r.responsable, html: r => txt(r.responsable) },
  cert: nCol('total_cert_pendientes', 'Cert. pend.'), pdt: nCol('total_pend_abiertos', 'Pendientes'),
  prog: fCol('f_prog_hc1', 'Programado'), sc: fCol('firma_ops', 'Cierre SC'),
  est: { k: 'est', t: 'Estatus', val: r => r.estatus, html: r => pEst(r) },
  ven: { k: 'ven', t: 'Vencimiento', val: r => r.vencimiento_ac1, html: r => pVen(r.vencimiento_ac1) },
  progA: fCol('fecha_programada', 'Programada'), scA: fCol('fecha_cierre_sc', 'Cierre SC'),
  pc: { k: 'pc', t: 'Certificados', n: 1, val: r => r.pc, html: r => r.req > 0 ? `${num(r.cer)} de ${num(r.req)}<small class="bl">${num(r.pc, 1)} %</small>` : '—' },
};
const COLS = {
  ac1: [K.ac, K.subs, K.eta, K.arrA, K.est, K.ven, K.progA, K.scA, K.pc],
  dos: [K.hc, K.eta, K.arr, K.dosS, K.env, K.apr, K.dsin, K.resp],
  pen: [K.hc, K.sisEta, K.arr, K.ent, ...CAMPOS.pen.map(([k, t]) => nCol(k, t.replace('Eléctrico', 'Eléc.').replace('Instrumentación', 'Inst.').replace('Tubería', 'Tub.')))],
  cer: [K.hc, K.sisEta, K.arr, K.ent, ...CAMPOS.cer.map(([k, t]) => nCol(k, t.replace('Eléctrica', 'Eléc.').replace('Instrumentación', 'Inst.').replace('Tubería', 'Tub.')))],
  // Registros del corte anterior que ya no están: no tienen ficha.
  ph: [{ k: 'mod', t: 'Mód.', val: r => r.mod, html: r => txt(r.mod) }, { k: 'id', t: 'ID HC1', val: r => r.id, html: r => txt(r.id) }, { k: 'sis', t: 'Sistema', clase: 'ancha', val: r => r.sis, html: r => txt(r.sis) },
    { k: 'arr', t: 'Arranque', val: r => r.arr, html: r => pAnt(r.arr, 'ARRANCADO') }, { k: 'ent', t: 'Entrega', val: r => r.ent, html: r => pAnt(r.ent, 'ENTREGADO') }],
  pa: [{ k: 'mod', t: 'Mód.', val: r => r.mod, html: r => txt(r.mod) }, { k: 'id', t: 'ID certificado', val: r => r.id, html: r => txt(r.id) }, { k: 'sis', t: 'Subsistema', clase: 'ancha', val: r => r.sub, html: r => txt(r.sub) },
    { k: 'arr', t: 'Arranque', val: r => r.arr, html: r => pAnt(r.arr, 'ARRANCADO') }, { k: 'est', t: 'Estatus', val: r => r.est, html: r => pAnt(r.est, 'CERRADO') }],
};
// Columnas de los CSV: una por campo, como en la hoja de origen.
const CSV_H = [['Mód.', r => r.mod], ['Subproyecto', r => r.subproyecto], ['Etapa', r => r.etapa], ['Sistema', r => r.sistema], ['ID HC1', r => r.id_hc1], ['Arranque', r => r.e_arranque], ['Entrega HC1', r => r.e_entrega]];
const CSV = {
  ac1: [['Mód.', r => r.mod], ['Subproyecto', r => r.subpry], ['Etapa', r => r.etapa], ['Subsistema', r => r.subsistema], ['ID certificado', r => r.id_certificado], ['Arranque', r => r.estado_arranque], ['Estatus', r => r.estatus], ['Vencimiento', r => r.vencimiento_ac1],
    ['REQ', r => r.req], ['CER', r => r.cer], ['% cert', r => r.pc == null ? '' : +r.pc.toFixed(1)], ['F. programada', r => r.fecha_programada], ['F. cierre SC', r => r.fecha_cierre_sc]],
  dos: [['Mód.', r => r.mod], ['Subproyecto', r => r.subproyecto], ['Etapa', r => r.etapa], ['ID HC1', r => r.id_hc1], ['Arranque', r => r.e_arranque], ['Estatus dossier', r => r.estatus_entrega_dossier], ['Estatus SDX', r => r.estatus_gd_dossier], ['Envío', r => r.pendiente_envio],
    ['F. envío CIT', r => r.fecha_envio_cit], ['F. aprob. CIT', r => r.fecha_aprob_cit], ['Días sin enviar', r => r.dsin], ['Responsable', r => r.responsable]],
  pen: [['Mód.', r => r.mod], ['Sistema', r => r.sistema], ['ID HC1', r => r.id_hc1], ['Etapa', r => r.etapa], ['Arranque', r => r.e_arranque], ['Entrega', r => r.e_entrega], ...CAMPOS.pen.map(([k, t]) => [t, r => r[k]])],
  cer: [['Mód.', r => r.mod], ['Sistema', r => r.sistema], ['ID HC1', r => r.id_hc1], ['Etapa', r => r.etapa], ['Arranque', r => r.e_arranque], ['Entrega', r => r.e_entrega], ...CAMPOS.cer.map(([k, t]) => [t, r => r[k]])],
};
const ARCHIVO = { hc1: 'dossieres_hc1', ac1: 'dossieres_ac1', dos: 'dossieres_dos', pen: 'pendientes_abiertos', cer: 'certificados_pendientes' };

// --- Piezas -----------------------------------------------------------------------
const ley = (...xs) => xs.map(([c, t]) => mu(c, t)).join('');
const total = g => g.vals.reduce((a, b) => a + b, 0);
// Cuenta por grupo y por parte. `partes` son condiciones: cada fila cae en la primera que cumple.
function porGrupo(rows, de, partes, rot = x => x) {
  const m = new Map();
  rows.forEach(r => { const k = de(r); if (k == null || k === '') return; const g = m.get(k) || m.set(k, { k, etiqueta: rot(k), vals: partes.map(() => 0) }).get(k), i = partes.findIndex(p => p(r)); if (i >= 0) g.vals[i]++; });
  return [...m.values()].sort((a, b) => total(b) - total(a) || natural(a.k, b.k));
}
// Barras apiladas, una por grupo: {k, etiqueta, vals}. `tipos` y `nombres` van en el orden de `vals`.
function apiladas(grupos, tipos, nombres, { clic, sel, valor, cien, vacio } = {}) {
  if (!grupos.length) return nada(vacio);
  const max = cien ? 100 : Math.max(...grupos.map(total)) * 1.05 || 1;
  return `<div class="dz-densa">${barras(grupos.map(g => { const t = total(g) || 1; return { etiqueta: g.etiqueta, partes: g.vals.map((v, i) => ({ valor: cien ? 100 * v / t : v, tipo: tipos[i] })), valor: total(g),
    html: valor ? valor(g) : `<b>${num(total(g))}</b>`, tip: `${g.etiqueta} · ${g.vals.map((v, i) => `${nombres[i]} ${num(v)}`).join(' · ')}`, sel: sel != null && sel === g.k, attr: clic ? clic(g) : '' }; }), { max })}</div>`;
}
// Matriz por módulo con columnas agrupadas. cols: [{g, t, m (muestra), fijo (columna de total: sin fondo), celda: (filas, módulo) => {valor, html, sub, tip, attr, sel}}]
function porModulo(rows, cols, cosa) {
  if (!rows.length) return nada();
  const mods = modulos(rows), de = m => rows.filter(r => r.mod === m), vals = mods.map(m => cols.map(x => x.celda(de(m), m))), tot = cols.map(x => x.celda(rows, ''));
  const mayor = Math.max(1, ...vals.flatMap(v => v.filter((o, j) => !cols[j].fijo).map(o => o.valor || 0)));   // una sola escala: el fondo sube con la cantidad
  const td = (v, j, pie) => { const plano = cols[j].fijo || pie, p = (v.valor || 0) / mayor;
    return !v.valor && !cols[j].fijo ? '<td class="cero">—</td>' : `<td class="${plano ? 't' : p > .55 ? 'osc' : ''}${v.sel ? ' sel' : ''}"${plano ? '' : ` style="--p:${p.toFixed(3)}"`}${v.tip ? ` data-tip="${h(v.tip)}"` : ''}${v.attr ? ` ${v.attr} ${boton}` : ''}>${v.html || num(v.valor)}${v.sub ? `<small>${h(v.sub)}</small>` : ''}</td>`; };
  const grupos = cols.reduce((gs, x) => { const u = gs[gs.length - 1]; if (u && u[0] === x.g) u[1]++; else gs.push([x.g, 1]); return gs; }, []);
  return `<div class="rollo"><table class="gmx dz-mx"><thead><tr class="g"><th></th>${grupos.map(([g, n]) => `<th colspan="${n}">${h(g)}</th>`).join('')}</tr>
    <tr><th>Módulo</th>${cols.map(x => `<th>${x.m ? mu(x.m, x.t) : h(x.t)}</th>`).join('')}</tr></thead>
    <tbody>${mods.map((m, i) => `<tr><th><b>${h(m)}</b><small>${h(PROY[m] || '')} · ${num(de(m).length)}</small></th>${vals[i].map((v, j) => td(v, j)).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><th><b>Total</b><small>${num(rows.length)} ${h(cosa)}</small></th>${tot.map((v, j) => td(v, j, true)).join('')}</tr></tfoot></table></div>`;
}
// Curva acumulada por mes. series: [[nombre, tipo, fechas]]. La línea vertical marca el mes del corte.
function curva(c, series, hoy) {
  const ms = series.flatMap(s => s[2]).filter(esF).map(f => f.slice(0, 7)).sort(), hoyM = hoy.slice(0, 7), corto = (c.e.zoom || 'todo') !== 'todo';
  if (!ms.length) return nada();
  const desde = corto && mesMas(hoyM, -12) > ms[0] ? mesMas(hoyM, -12) : ms[0], fin = ms[ms.length - 1] > hoyM ? ms[ms.length - 1] : hoyM, hasta = corto && mesMas(hoyM, 12) < fin ? mesMas(hoyM, 12) : fin, meses = mesesDe(desde, hasta);
  if (!meses.length) return nada();
  // lineas() rotula un punto de cada tantos y además el último: se alarga el eje hasta que el último sea uno de ellos, para que no se monten.
  for (let i = 0; i < 12 && (meses.length - 1) % Math.ceil(meses.length / 12); i++) meses.push(mesMas(meses[meses.length - 1], 1));
  return lineas(series.map(([nombre, tipo, fechas]) => {
    const por = {}, vs = fechas.filter(esF); vs.forEach(f => { const m = f.slice(0, 7); por[m] = (por[m] || 0) + 1; });
    const ult = vs.reduce((a, f) => f.slice(0, 7) > a ? f.slice(0, 7) : a, hoyM);
    let ac = vs.filter(f => f.slice(0, 7) < desde).length;
    return { nombre, tipo, area: !tipo, puntos: meses.map(m => { ac += por[m] || 0; return vs.length && m <= ult ? ac : null; }) };
  }), { etiquetas: meses.map(mesCorto), marca: meses.indexOf(hoyM) });
}
const zoom = c => selector('zoom', c.e.zoom || 'todo', [['todo', 'Todo'], ['24', '24 meses']]);

export function crear(cfg) {
  const T = cfg.T;
  COLS[cfg.clave] = cfg.hc1.map(k => K[k]);   // la tabla de HC1 cambia de columnas entre las dos variantes
  const colsDe = tipo => COLS[tipo === 'hc1' ? cfg.clave : tipo];
  const csvDe = tab => tab === 'hc1' ? [...CSV_H, ...cfg.csv] : CSV[tab];

  // --- Datos ------------------------------------------------------------------------
  async function cargar({ texto: leer, constante, tablero }) {
    const html = await leer(tablero.href), D = constante(html, 'DATA'), P = constante(html, 'PREV'), hoy = D.today, H = D.hc1, A = D.ac1;
    H.forEach((r, i) => {
      const e = r.estatus_entrega_dossier;
      r.i = i; r.subc = subDe(r.subproyecto, r.mod); r.eta = r.etapa || '(sin etapa)'; r.resp = r.responsable || '(sin responsable)'; r.pl = r.pl || [];
      r.dos = !e || e === 'PENDIENTE' || e === 'EN PROCESO' ? 'PENDIENTE' : e;
      NUMS.forEach(k => { r[k] = +r[k] || 0; });
      r.dsin = hcArr(r) && dosPen(r) && esF(r.f_arranque) ? diasEntre(r.f_arranque, hoy) : null;   // días sin enviar el dossier desde el arranque
      r._q = [r.id_hc1, r.sistema, r.subproyecto, r.rspa, r.etapa, r.responsable].join(' ');
      r._qd = [r.id_hc1, r.sistema, r.subproyecto, r.responsable, r.ruta_ecosearch, r.rspa].join(' ');
    });
    A.forEach((r, i) => {
      r.i = i; r.subc = subDe(r.subpry, r.mod); r.eta = r.etapa || '(sin etapa)'; r.venc = r.vencimiento_ac1 || '(sin dato)'; r.req = +r.req || 0; r.cer = +r.cer || 0;
      r.pc = r.req > 0 ? r.cer * 100 / r.req : null;
      r.falta = esF(r.fecha_programada) ? diasEntre(hoy, r.fecha_programada) : null;   // días hasta la fecha programada; negativo = atraso
      r._q = [r.subsistema, r.id_certificado, r.rspa, r.etapa, r.subpry].join(' ');
    });
    const G = { he: H.filter(hcEnt).length, ac: A.filter(acCer).length, ar: H.filter(hcArr).length, ap: H.filter(dosAp).length, dev: H.filter(dosDev).length,
      pen: suma(H, r => r.total_pend_abiertos), cp: suma(H, r => r.total_cert_pendientes), hp: H.filter(r => r.total_pend_abiertos > 0).length };
    return { ...D, G, conPen: H.filter(r => r.total_pend_abiertos > 0), conCer: H.filter(r => r.total_cert_pendientes > 0), sinDos: !H.some(r => r.estatus_entrega_dossier || r.fecha_envio_cit), cmb: cambiosDe(D, P) };
  }

  const cabecera = c => {
    const [f, hora] = String(c.D.generated_at || c.D.today).split(' ');
    return `<span class="eti" data-tip="${h(`Fuente: ${cfg.fuente} · ${cfg.alcance}`)}">${ico('reloj')}Corte ${h(fechaCorta(f))}${hora ? ` · ${h(hora)}` : ''}</span>${csvDe(c.e.tab || 'hc1') ? `<button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>` : ''}`;
  };

  // --- Tablas y filtros: cada pestaña tiene los suyos -----------------------------------
  function def(c, tab) {
    if (!ARCHIVO[tab]) tab = 'hc1';
    const D = c.D, id = `${T}-${tab}`, hc = tab !== 'ac1';
    const fMod = { k: 'mod', t: 'Módulo', de: r => r.mod, rot: modLargo }, fSub = { k: 'sub', t: 'Subproyecto', de: r => hc ? r.subproyecto : r.subpry, rot: subLab }, fEta = { k: 'etapa', t: 'Etapa', de: r => r.etapa };
    const fArr = { k: 'arr', t: 'Arranque', de: r => hc ? r.e_arranque : r.estado_arranque, rot: frase }, fDos = { k: 'dos', t: 'Dossier', de: r => r.dos, orden: Object.keys(DOSN), rot: x => DOSN[x] || frase(x) };
    // Estos solo se ponen con un clic en la matriz o en una ficha de resumen; puestos, aparecen en la barra para poder quitarlos.
    const fK = { k: 'k', t: 'Estatus', oculto: true, fijo: (EST[tab] || []).map(e => [e[0], e[1]]), test: (r, x) => ((EST[tab] || []).find(e => e[0] === x) || [0, 0, si])[2](r) };
    const fCampo = { k: 'campo', t: tab === 'pen' ? 'Con pendientes' : 'Con certificados', oculto: true, fijo: (CAMPOS[tab] || []).slice(0, -1).map(x => [x[0], x[1]]), test: (r, x) => r[x] > 0 };
    const abreF = tipo => r => `class="clic" ${abre(r.i, tipo)}`;
    const d = {
      hc1: { cosa: 'HC1', titulo: 'Registros HC1', filas: D.hc1, cols: colsDe('hc1'), busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fSub, fEta, fArr, fDos, fK] },
      ac1: { cosa: 'AC1', titulo: 'Registros AC1', filas: D.ac1, cols: COLS.ac1, busca: r => r._q, fila: abreF('ac1'), filtros: [fMod, fSub, fEta, fArr, { k: 'est', t: 'Estatus AC1', de: r => r.estatus, rot: frase }, fK] },
      dos: { cosa: 'HC1', titulo: 'Dossieres', filas: D.hc1, cols: COLS.dos, busca: r => r._qd, fila: abreF('hc1'), filtros: [fMod, fSub, fEta, fArr, fDos, { k: 'resp', t: 'Responsable', de: r => r.responsable }, fK] },
      pen: { cosa: 'HC1 con pendientes', titulo: 'Pendientes abiertos', filas: D.conPen, cols: COLS.pen, busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fSub, fEta, fArr, fCampo], orden: ['total_pend_abiertos', -1], vacio: 'Sin pendientes abiertos con este filtro' },
      cer: { cosa: 'HC1 con certificados pendientes', titulo: 'Certificados pendientes', filas: D.conCer, cols: COLS.cer, busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fSub, fEta, fArr, fCampo], orden: ['total_cert_pendientes', -1], vacio: 'Sin certificados pendientes con este filtro' },
    }[tab];
    Object.assign(d, { id, icono: 'lista', por: 25, sinBarra: true });
    d.filtros.forEach(x => { if (x.de) x.test = (r, v) => x.de(r) === v; });
    // Cada lista ofrece solo los valores que quedan con los demás filtros puestos (así Subproyecto depende de Módulo).
    d.filtros.forEach(x => {
      if (x.fijo) { x.ops = x.fijo; x.nombre = v => (x.fijo.find(o => o[0] === v) || [v, v])[1]; return; }
      const vals = [...new Set(filtrar(c.v, d, [x.k]).map(x.de).filter(v => v != null && v !== ''))].sort(x.orden ? enOrden(x.orden) : natural);
      x.ops = vals.map(v => [v, x.rot ? x.rot(v) : v]); x.nombre = x.rot || (v => v); x.oculto = !vals.length;
    });
    return d;
  }
  // Lo que necesita una pestaña para calcular: su tabla, sus filtros puestos y `F(...salvo)`, las filas que deja el filtro.
  function ver(c, tab) { const d = def(c, tab), e = estadoTabla(c.v, d.id); return { c, D: c.D, tab, T: d.id, d, f: e.f, F: (...salvo) => filtrar(c.v, d, salvo) }; }
  function ordenadas(v, d) { const e = estadoTabla(v, d.id), [k, dir] = e.col ? [e.col, e.dir] : d.orden || [null, 1], col = d.cols.find(x => x.k === k && x.val), fs = filtrar(v, d); return col ? ordenar(fs, col.val, dir) : fs; }

  // --- Piezas que filtran -------------------------------------------------------------
  // Columnas de la matriz de estatus: un clic en una celda pone módulo y estatus; en la fila de total, solo el estatus.
  const colsEstatus = V => [...EST[V.tab].map(([k, nombre, test, g, t, m]) => ({ g, t, m, celda: (rs, mod) => { const n = rs.filter(test).length;
    return { valor: n, sub: n ? porc(n, rs.length, 1) : '', tip: `${nombre}${mod ? ` · ${mod}` : ''}: ${num(n)} de ${num(rs.length)}`, sel: V.f.k === k && (mod ? V.f.mod === mod : !V.f.mod), attr: n ? `data-a="mxk" data-t="${V.T}" data-m="${h(mod)}" data-k="${k}"` : '' }; } })),
  { g: 'Totales', t: 'Total', fijo: true, celda: rs => ({ valor: rs.length }) },
  { g: 'Totales', t: PCT[V.tab][0], fijo: true, celda: rs => { const a = rs.filter(PCT[V.tab][1]).length; return { valor: a, html: porc(a, rs.length), sub: `${num(a)} de ${num(rs.length)}` }; } }];
  // Columnas de la matriz de sumas: un clic abre los HC1 de esa celda.
  const colsSuma = V => CAMPOS[V.tab].map(([k, t, g, nombre]) => ({ g, t: t.replace('Instrumentación', 'Instrum.'), fijo: g === 'Totales', celda: (rs, mod) => { const v = suma(rs, r => r[k]), n = rs.filter(r => r[k] > 0).length;
    return { valor: v, sub: v ? `${num(n)} HC1` : '', tip: `${nombre}${mod ? ` · ${mod}` : ''}: ${num(v)} en ${num(n)} HC1`, attr: v ? abre(`sum|0|${V.tab}|${k}|${mod}`, 'l') : '' }; } }));
  // Anillos por módulo: no aplican el filtro de módulo, para ver el elegido al lado de los demás.
  function avance(V, ok, cosa) {
    const rows = V.F('mod');
    if (!rows.length) return nada();
    const uno = (t, rs, m) => { const a = rs.filter(ok).length, p = rs.length ? 100 * a / rs.length : 0;
      return { valor: p, html: `<b class="dato">${num(p, 1)}</b>`, unidad: '%', pie: `<span class="eti">${h(t)} · ${num(rs.length)}</span>`, tip: `${t}: ${num(a)} de ${num(rs.length)} ${cosa}`, ...(m ? { sel: V.f.mod === m, attr: filtra(V.T, 'mod', m) } : {}) }; };
    return anillos([uno('Total', rows), ...modulos(rows).map(m => uno(m, rows.filter(r => r.mod === m), m))], { max: 100 });
  }
  // Dos columnas por mes; la del mes del corte se rotula «hoy». Un clic abre los registros del mes.
  function mensual(V) {
    const { s: [[nA, fA], [nB, fB]], atras, adelante } = MESV[V.tab], hoyM = V.D.today.slice(0, 7), ms = mesesDe(mesMas(hoyM, -atras), mesMas(hoyM, adelante)), rows = V.F();
    const cuenta = f => { const o = {}; rows.forEach(r => { const k = String(r[f] || '').slice(0, 7); if (k) o[k] = (o[k] || 0) + 1; }); return o; }, a = cuenta(fA), b = cuenta(fB);
    if (!ms.some(m => a[m] || b[m])) return nada();
    const rot = m => m === hoyM ? 'hoy' : ms.length <= 14 ? MESES[+m.slice(5) - 1] : m.slice(5) === '01' ? m.slice(2, 4) : +m.slice(5) % 3 === 1 ? MESES[+m.slice(5) - 1] : '';
    return columnasPar(ms.map(m => ({ etiqueta: rot(m), a: a[m] || 0, b: b[m] || 0, tip: `${mesCorto(m)}${m === hoyM ? ' (mes del corte)' : ''} · ${nA} ${num(a[m] || 0)} · ${nB} ${num(b[m] || 0)}`,
      attr: a[m] || b[m] ? abre(`mes|${a[m] ? 0 : 1}|${V.tab}|${m}`, 'l') : '' })), { tipoA: 'pend', tipoB: '' });
  }
  const tarjetaCurva = (V, titulo, ancho = 'c7') => { const [[nA, fA], [nB, fB]] = MESV[V.tab].s, x = V.F();
    return tarjeta({ ancho, titulo, icono: 'grafico', extra: `${ley(['pend', nA], ['on', nB])}${zoom(V.c)}`, cuerpo: curva(V.c, [[nA, 'pend', x.map(r => r[fA])], [nB, '', x.map(r => r[fB])]], V.D.today) }); };
  const tarjetaMes = (V, titulo, ancho = 'c7') => { const [[nA], [nB]] = MESV[V.tab].s; return tarjeta({ ancho, titulo, icono: 'barras', extra: ley(['pend', nA], ['on', nB]), cuerpo: mensual(V) }); };
  const etaLista = (V, g) => abre(`eta|${g.vals[0] ? 0 : 1}|${V.tab}|${g.k}`, 'l');

  // --- Pestañas -----------------------------------------------------------------------
  function hc1(V) {
    const { f, T: t } = V, x = V.F(), ent = x.filter(hcEnt).length, partes = [hcEnt, hcArr, si];
    return `
      ${tarjeta({ ancho: 'c7', titulo: 'Estatus de HC1', icono: 'tabla', cuerpo: porModulo(V.F('k'), colsEstatus(V), 'HC1') })}
      ${tarjeta({ ancho: 'c5', titulo: 'Avance por módulo', icono: 'resumen', extra: '<span class="eti">HC1 entregados</span>', cuerpo: avance(V, hcEnt, 'HC1 entregados') })}
      ${tarjetaCurva(V, 'Curva S')}
      ${tarjeta({ ancho: 'c5', titulo: 'HC1 por subproyecto', icono: 'ruta', extra: ley(['on', 'Entregados'], ['acento', 'Arrancados sin HC1'], ['gris', 'No arrancados']),
        cuerpo: apiladas(porGrupo(V.F('sub'), r => r.subproyecto, partes, subLab), ['', 'acento', 'gris'], ['entregados', 'arrancados sin HC1', 'no arrancados'], { sel: f.sub, clic: g => filtra(t, 'sub', g.k),
          valor: g => `<b>${num(total(g))}</b><small>${porc(g.vals[0], total(g))} entregado</small>` }) })}
      ${tarjetaMes(V, 'Programados y arrancados por mes')}
      ${tarjeta({ ancho: 'c5', titulo: 'Etapas', icono: 'lista', extra: `<span class="eti">las 15 con más HC1</span>${ley(['on', 'Arrancados'], ['gris', 'No arrancados'])}`,
        cuerpo: apiladas(porGrupo(x, r => r.eta, [hcArr, si]).slice(0, 15), ['', 'gris'], ['arrancados', 'no arrancados'], { clic: g => etaLista(V, g) }) })}
      ${tarjetaTabla(V.c.v, { ...V.d, cabecera: `<span class="eti">${plural(ent, 'entregado', 'entregados')} · ${num(x.length - ent)} por entregar</span>` })}`;
  }

  function ac1(V) {
    const { f, T: t } = V, x = V.F(), cer = x.filter(acCer).length, ab = x.filter(r => !acCer(r));
    const ve = porGrupo(x, r => r.venc, [si]), color = k => /VENC/i.test(k) ? 1 : /CERR/i.test(k) ? 0 : /TIEMPO/i.test(k) ? 2 : 3;
    const lentos = ab.filter(r => r.falta != null).sort((a, b) => a.falta - b.falta).slice(0, 14), mods = modulos(x);
    return `
      ${tarjeta({ ancho: 'c7', titulo: 'Estatus de AC1', icono: 'tabla', cuerpo: porModulo(V.F('k'), colsEstatus(V), 'AC1') })}
      ${tarjeta({ ancho: 'c5', titulo: 'Avance por módulo', icono: 'resumen', extra: '<span class="eti">AC1 cerrados</span>', cuerpo: avance(V, acCer, 'AC1 cerrados') })}
      ${tarjetaCurva(V, 'Curva S')}
      ${tarjeta({ ancho: 'c5', titulo: 'Etapas con AC1 pendientes', icono: 'lista', extra: `<span class="eti">las 12 con más</span>${ley(['acento', 'Arrancados'], ['gris', 'No arrancados'])}`,
        cuerpo: apiladas(porGrupo(ab, r => r.eta, [acArr, si]).slice(0, 12), ['acento', 'gris'], ['arrancados', 'no arrancados'], { clic: g => etaLista(V, g), vacio: 'Sin AC1 pendientes' }) })}
      ${tarjetaMes(V, 'Programados y cerrados en SC por mes')}
      ${tarjeta({ ancho: 'c5', titulo: 'Pendientes y su fecha programada', icono: 'calendario', extra: `<span class="eti">los 14 más atrasados</span>${ley(['acento', 'Atrasado'], ['pend', 'Vence en 30 días'], ['gris', 'Más adelante'])}`,
        cuerpo: lentos.length ? `<div class="dz-densa">${barras(lentos.map(r => ({ pre: `<span class="dz-rot"><b>${h(r.etapa || '—')}</b><small>${h(r.subsistema || r.id_certificado || '')}</small></span>`, valor: Math.abs(r.falta), cero: true,
          tipo: r.falta < 0 ? 'acento' : r.falta <= 30 ? 'suave' : 'gris', html: `<b>${num(Math.abs(r.falta))} d</b><small>${r.falta < 0 ? 'de atraso' : 'faltan'}</small>`, tip: `${r.subsistema || r.id_certificado} · programado ${fechaCorta(r.fecha_programada)} · ${r.falta < 0 ? `${num(-r.falta)} días de atraso` : `faltan ${num(r.falta)} días`}`, attr: abre(r.i, 'ac1') })))}</div>`
          : nada('Sin AC1 pendientes con fecha programada') })}
      ${tarjeta({ ancho: 'c4', titulo: 'AC1 por subproyecto', icono: 'ruta', extra: ley(['on', 'Cerrados'], ['acento', 'Abiertos arrancados'], ['gris', 'Abiertos no arrancados']),
        cuerpo: apiladas(porGrupo(V.F('sub'), r => r.subpry, [acCer, acArr, si], subLab), ['', 'acento', 'gris'], ['cerrados', 'abiertos arrancados', 'abiertos no arrancados'], { sel: f.sub, clic: g => filtra(t, 'sub', g.k),
          valor: g => `<b>${num(total(g))}</b><small>${porc(g.vals[0], total(g))}</small>` }) })}
      ${tarjeta({ ancho: 'c4', titulo: 'Vencimiento AC1', icono: 'reloj', cuerpo: ve.length ? dona(ve.map(g => ({ etiqueta: frase(g.k), valor: total(g), texto: num(total(g)), c: color(g.k), tip: `${frase(g.k)}: ${num(total(g))} AC1`, attr: abre(`ven|0|${g.k}`, 'l') })), { centro: num(x.length), sub: 'AC1' }) : nada() })}
      ${tarjeta({ ancho: 'c4', titulo: 'Estado por módulo', icono: 'tabla', cuerpo: mods.length ? matriz(MOD_E.map(e => e[0]), mods, (e, m) => { const j = MOD_E.findIndex(o => o[0] === e), n = x.filter(r => r.mod === m && MOD_E[j][1](r)).length;
        return { valor: n, tip: `${m} · ${MOD_E[j][2]}: ${num(n)} AC1`, attr: abre(`mxa|0|${j}|${m}`, 'l') }; }, { total: false }) : nada() })}
      ${tarjetaTabla(V.c.v, { ...V.d, cabecera: `<span class="eti">${plural(cer, 'cerrado', 'cerrados')} · ${plural(x.length - cer, 'abierto', 'abiertos')}</span>` })}`;
  }

  function dos(V) {
    const { f, T: t, D } = V, x = V.F(), n = x.length, fd = V.F('dos'), fm = V.F('mod'), sin = x.filter(r => r.dsin != null);
    const don = Object.keys(DOSN).map((k, i) => ({ k, etiqueta: DOSN[k], valor: fd.filter(r => r.dos === k).length, c: [0, 2, 1, 3][i] })).filter(o => o.valor);
    const resp = porGrupo(x, r => r.resp, [si]).slice(0, 12).map(g => g.k);
    return `
      ${tarjeta({ ancho: 'c8', titulo: 'Estatus de dossieres', icono: 'tabla', extra: D.sinDos ? `<span class="ins e-INDETERMINADA" data-tip="Todos los dossieres se cuentan como sin enviar">${ico('alerta')}La BD aún no trae estatus de dossier</span>` : '', cuerpo: porModulo(V.F('k'), colsEstatus(V), 'HC1') })}
      ${tarjeta({ ancho: 'c4', titulo: 'Estatus de entrega', icono: 'resumen', cuerpo: don.length ? dona(don.map(o => ({ ...o, texto: num(o.valor), tip: `${o.etiqueta}: ${num(o.valor)} dossieres`, sel: f.dos === o.k, attr: filtra(t, 'dos', o.k) })), { centro: num(fd.length), sub: 'dossieres' }) : nada() })}
      ${tarjeta({ ancho: 'c6', titulo: 'Avance del dossier', icono: 'ruta', extra: `<span class="eti">de ${plural(n, 'HC1', 'HC1')}</span>`, cuerpo: n ? barras(EMB.map(([e, test], i) => { const k = x.filter(test).length;
        return { etiqueta: e, valor: 100 * k / n, cero: true, html: `<b>${num(k)}</b><small>${porc(k, n, 1)}</small>`, tip: `${e}: ${num(k)} de ${num(n)} HC1`, attr: abre(`emb|0|${i}`, 'l') }; }), { max: 100, ticks: [0, 25, 50, 75, 100], fmt: v => `${v} %` }) : nada() })}
      ${tarjeta({ ancho: 'c6', titulo: 'Arrancados sin dossier enviado', icono: 'reloj', extra: `<span class="eti">días desde el arranque</span>${ley(['gris', 'Hasta 180'], ['acento', 'Más de 180'])}`, cuerpo: sin.length ? barras(BINS.map(([e, a, b], i) => { const k = sin.filter(r => r.dsin >= a && r.dsin <= b).length;
        return { etiqueta: e, valor: k, cero: true, tipo: a > 180 ? 'acento' : 'gris', html: `<b>${num(k)}</b><small>${porc(k, sin.length)}</small>`, tip: `${e} desde el arranque: ${num(k)} de ${num(sin.length)} dossieres sin enviar`, attr: k ? abre(`ant|0|${i}`, 'l') : '' }; })) : nada('Ningún HC1 arrancado sin dossier enviado') })}
      ${tarjetaCurva(V, 'Enviados y aprobados, acumulado')}
      ${tarjeta({ ancho: 'c5', titulo: 'Estatus por módulo', icono: 'barras', extra: ley(['on', 'Aprobado'], ['pend', 'Enviado'], ['acento', 'Devuelto'], ['gris', 'Pendiente']),
        cuerpo: apiladas(porGrupo(fm, r => r.mod, [dosAp, dosEnv, dosDev, si]).sort((a, b) => natural(a.k, b.k)), ['', 'suave', 'acento', 'gris'], ['aprobados', 'enviados', 'devueltos', 'pendientes'], { cien: true, sel: f.mod, clic: g => filtra(t, 'mod', g.k),
          valor: g => `<b>${num(total(g))}</b><small>${porc(g.vals[0], total(g))} aprobado</small>` }) })}
      ${tarjeta({ ancho: 'c7', titulo: 'Responsables y estatus', icono: 'usuario', extra: '<span class="eti">los 12 con más HC1</span>', cuerpo: resp.length ? matriz(resp, RESP_E.map(e => e[0]), (p, e) => { const j = RESP_E.findIndex(o => o[0] === e), k = x.filter(r => r.resp === p && RESP_E[j][1](r)).length;
        return { valor: k, tip: `${p} · ${e}: ${num(k)} dossieres`, attr: abre(`resp|0|${j}|${p}`, 'l') }; }) : nada() })}
      ${tarjetaMes(V, 'Enviados y aprobados por mes', 'c5')}
      ${tarjetaTabla(V.c.v, { ...V.d, cabecera: `<span class="eti">${plural(x.filter(dosAp).length, 'aprobado', 'aprobados')} · ${plural(x.filter(dosDev).length, 'devuelto', 'devueltos')} · ${num(x.filter(dosPen).length)} sin enviar</span>` })}`;
  }

  // Pendientes abiertos y certificados pendientes: la misma pantalla con campos distintos.
  function sumas(V) {
    const { f, T: t, tab } = V, x = V.F(), base = V.F('campo'), pen = tab === 'pen', campos = CAMPOS[tab], tot = campos[campos.length - 1][0];
    const chips = campos.slice(0, -1).map(([k, nombre]) => { const s = suma(base, r => r[k]); return s ? `<button class="chip" aria-pressed="${f.campo === k}" ${filtra(t, 'campo', k)}>${h(nombre)} · ${num(s)}</button>` : ''; }).join('');
    let lado;
    if (pen) {   // por responsable de cierre, de la lista de pendientes de cada HC1
      const m = new Map();
      x.forEach(r => r.pl.forEach(p => { const k = p[4] || '(sin responsable)', g = m.get(k) || m.set(k, { k, etiqueta: k, vals: [0, 0] }).get(k); g.vals[p[1] === 'A' ? 0 : 1]++; }));
      lado = tarjeta({ ancho: 'c4', titulo: 'Por responsable de cierre', icono: 'usuario', extra: `<span class="eti">los 10 con más</span>${ley(['acento', 'Tipo A'], ['gris', 'Tipo B'])}`,
        cuerpo: apiladas([...m.values()].sort((a, b) => total(b) - total(a) || natural(a.k, b.k)).slice(0, 10), ['acento', 'gris'], ['tipo A', 'tipo B'], { clic: g => abre(`presp|0|${g.k}`, 'l'), vacio: 'Sin pendientes abiertos con este filtro' }) });
    } else {   // por etapa y disciplina
      const m = new Map();
      x.forEach(r => { const g = m.get(r.eta) || m.set(r.eta, { k: r.eta, etiqueta: r.eta, vals: [0, 0, 0] }).get(r.eta); campos.slice(0, 3).forEach(([k], i) => { g.vals[i] += r[k]; }); });
      lado = tarjeta({ ancho: 'c6', titulo: 'Certificados pendientes por etapa', icono: 'lista', extra: `<span class="eti">las 10 con más</span>${ley(['on', 'Eléctrica'], ['gris', 'Instrumentación'], ['resto', 'Tubería'])}`,
        cuerpo: apiladas([...m.values()].filter(total).sort((a, b) => total(b) - total(a) || natural(a.k, b.k)).slice(0, 10), ['', 'gris', 'resto'], ['eléctrica', 'instrumentación', 'tubería'], { clic: g => abre(`ceta|0|${g.k}`, 'l'), vacio: 'Sin certificados pendientes con este filtro' }) });
    }
    return `
      ${tarjeta({ ancho: pen ? 'c8' : 'c6', titulo: pen ? 'Pendientes abiertos por módulo' : 'Certificados pendientes por módulo', icono: 'tabla', cuerpo: porModulo(x, colsSuma(V), 'HC1') })}
      ${lado}
      ${tarjetaTabla(V.c.v, { ...V.d, cabecera: `<span class="fichas">${chips}</span><span class="eti">${plural(x.length, 'sistema', 'sistemas')} · ${num(suma(x, r => r[tot]))} ${pen ? 'pendientes' : 'certificados'}</span>` })}`;
  }

  // --- Comparativa por ventanas de 7, 14 o 30 días ----------------------------------------
  // Categorías: [nombre, registros, fecha que se mira, condición, tipo de lista, icono]
  function ventanas(c) {
    const D = c.D, hoy = D.today, m = c.e.cmod || '', w = [7, 14, 30].includes(+c.e.win) ? +c.e.win : 7, H = D.hc1.filter(r => !m || r.mod === m), A = D.ac1.filter(r => !m || r.mod === m);
    const cats = [[cfg.cmp[0], H, cfg.cmp[1], si, 'hc1', 'rayo'], ['AC1 cerrados en SC', A, 'fecha_cierre_sc', si, 'ac1', 'visto'], ['Dossieres enviados a CIT', H, 'fecha_envio_cit', si, 'dos', 'subir'],
      ['Dossieres aprobados CIT', H, 'fecha_aprob_cit', si, 'dos', 'ok'], ['Dossieres devueltos', H, 'fecha_envio_cit', dosDev, 'dos', 'alerta']];
    // Una fecha cae en la ventana si es posterior al inicio y no pasa del final.
    const en = ([, rs, k, cond], a, b) => rs.filter(r => cond(r) && esF(r[k]) && r[k] > a && r[k] <= b).sort((p, q) => q[k].localeCompare(p[k]));
    const mid = masDias(hoy, -w), ini = masDias(hoy, -2 * w);
    return { hoy, m, w, cats, en, mid, ini, act: cats.map(x => en(x, mid, hoy)), ant: cats.map(x => en(x, ini, mid)) };
  }
  function comparativa(c) {
    const W = ventanas(c), { hoy, m, w, cats, mid, ini } = W, cv = c.e.cv === '1' ? 1 : 0, mods = modulos(c.D.hc1), listas = cv ? W.ant : W.act;
    const ren = (r, [, , k, , tipo]) => `<li ${abre(r.i, tipo === 'ac1' ? 'ac1' : 'hc1')} ${boton}><b>${h(tipo === 'ac1' ? r.subsistema || r.id_certificado : r.id_hc1 || r.sistema)}</b><small>${h(fechaCorta(r[k]))} · ${h(r.mod)} · ${h(r.etapa)}</small></li>`;
    return `<section class="card barra-f" aria-label="Filtros"><div class="filtros">
        <select class="loc${m ? ' on' : ''}" data-k="cmod" aria-label="Módulo"><option value="">Módulo</option>${mods.map(x => `<option value="${h(x)}"${x === m ? ' selected' : ''}>${h(modLargo(x))}</option>`).join('')}</select>
        ${selector('win', String(w), [['7', '7 días'], ['14', '14 días'], ['30', '30 días']])}
        <span class="eti">${ico('calendario')}Actual: ${h(fechaCorta(masDias(mid, 1)))} a ${h(fechaCorta(hoy))} · anterior: ${h(fechaCorta(masDias(ini, 1)))} a ${h(fechaCorta(mid))}</span>${ley(['on', 'Ventana actual'], ['gris', 'Ventanas anteriores'])}</div></section>
      <div class="bento">
        <div class="c12 mosaico dz-cinco">${cats.map((x, i) => { const a = W.act[i].length, p = W.ant[i].length, d = a - p;
          const serie = Array.from({ length: 10 }, (_, j) => { const fin = masDias(hoy, -(9 - j) * w); return { fin, n: W.en(x, masDias(fin, -w), fin).length }; });
          return cifra({ titulo: x[0], icono: x[5], valor: num(a), sufijo: `en ${w} días`, attr: abre(`cmp|0|${i}`, 'l'), tip: `${x[0]} · ventana actual ${num(a)} · anterior ${num(p)}`,
            grafico: minicols(serie.map((s, j) => ({ valor: s.n, tipo: j === 9 ? '' : 'gris', tip: `${w} días hasta el ${fechaCorta(s.fin)}: ${num(s.n)}` }))),
            pie: `<span><b>${d > 0 ? '+' : d < 0 ? '−' : ''}${num(Math.abs(d))}</b> frente a ${num(p)}${p && d ? ` (${d > 0 ? '+' : '−'}${num(Math.abs(Math.round(100 * d / p)))} %)` : ''}</span>` }); }).join('')}</div>
        ${tarjeta({ ancho: 'c12', titulo: 'Movimientos', icono: 'lista', extra: selector('cv', String(cv), [['0', 'Ventana actual'], ['1', 'Ventana anterior']]),
          cuerpo: `<div class="dz-mov">${cats.map((x, i) => { const rs = listas[i]; return `<section><h3>${h(x[0])}<span class="cta">${num(rs.length)}</span></h3>${rs.length ? `<ul>${rs.slice(0, 40).map(r => ren(r, x)).join('')}</ul>${rs.length > 40 ? `<p class="pie-b"><button class="btn mini" ${abre(`cmp|${cv}|${i}`, 'l')}>${ico('lista')}Ver los ${num(rs.length)}</button></p>` : ''}` : '<p class="nada-g corta">Sin movimientos</p>'}</section>`; }).join('')}</div>` })}
      </div>`;
  }

  // --- Cambios frente al corte anterior: totales de todo el tablero, sin filtros ------------
  function cambios(c) {
    const D = c.D, K2 = D.cmb, fila = ([t, a, b, bueno, pri, uni]) => {
      const dif = b - a, cambia = Math.abs(dif) > 1e-9, val = n => uni ? `${num(n, 1)} %` : num(Math.round(n));
      return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${cambia ? `<span class="ins ${dif * bueno > 0 ? 'e-ELEGIBLE' : 'e-INDETERMINADA'}">${dif > 0 ? '+' : '−'}${uni ? `${num(Math.abs(dif), 1)} pp` : num(Math.abs(Math.round(dif)))}</span>` : '='}</td></tr>`; };
    return `<div class="bento">
      <div class="c12 mosaico${K2.mv.length > 6 ? ' cuatro' : ''}">${K2.mv.map((m, i) => { const n = m.vars.reduce((s, v) => s + v[1].length, 0), con = m.vars.findIndex(v => v[1].length);
        return cifra({ titulo: m.t, icono: m.icono, valor: num(n), sufijo: m.vars.length === 1 ? m.vars[0][0] : 'registros', tip: m.tip || '', attr: n ? abre(`mv|${con}|${i}`, 'l') : '',
          pie: m.vars.length > 1 ? m.vars.map(v => `<span><b>${num(v[1].length)}</b> ${h(v[0])}</span>`).join('') : '' }); }).join('')}</div>
      ${tarjeta({ ancho: 'c12', titulo: 'Totales de un corte al otro', icono: 'tabla', extra: '<span class="eti">de todo el tablero: no cambian con los filtros</span>',
        cuerpo: `<div class="rollo"><table class="tabla dz-comp"><thead><tr><th>Indicador</th><th class="n">${h(fechaCorta(K2.fecha))}</th><th class="n">${h(fechaCorta(D.today))}</th><th class="n">Variación</th></tr></thead><tbody>${K2.filas.map(fila).join('')}</tbody></table></div>` })}
    </div>`;
  }

  // --- Pantalla -------------------------------------------------------------------------
  // Indicadores de todo el tablero: no cambian con los filtros y llevan a su pestaña.
  function banda(c) {
    const D = c.D, G = D.G, nH = D.hc1.length, nA = D.ac1.length, k = D.cert;
    const items = [
      { tab: 'hc1', t: 'HC1 entregados', a: G.he, b: nH, pie: `${num(G.he)} de ${num(nH)} HC1 · ${num(nH - G.he)} por entregar` },
      { tab: 'ac1', t: 'AC1 cerrados', a: G.ac, b: nA, pie: `${num(G.ac)} de ${num(nA)} AC1 · ${num(nA - G.ac)} pendientes` },
      cfg.tercero === 'cert' && k ? { tab: 'ac1', t: 'Certificados pre/com cerrados', a: k.ok, b: k.req, pie: `${num(k.ok)} de ${num(k.req)} · ${num(k.req - k.ok)} abiertos en SmartCompletions` }
        : { tab: 'dos', t: 'Dossieres aprobados CIT', a: G.ap, b: G.ar, pie: `${num(G.ap)} de ${num(G.ar)} HC1 arrancados · ${num(G.dev)} devueltos` },
      { tab: 'pen', t: 'Pendientes abiertos', a: G.hp, b: nH, valor: num(G.pen), falta: true, pie: `en ${num(G.hp)} de ${num(nH)} HC1 · ${num(G.cp)} certificados pendientes` },
    ];
    return `<section class="hero c12 dz-banda">${items.map(i => `<div class="dz-g${i.falta ? ' falta' : ''}" ${pon('tab', i.tab)} ${boton}><span class="eti">${h(i.t)}</span><p><b>${i.valor || num(i.b ? 100 * i.a / i.b : 0, 1)}</b>${i.valor ? '' : '<small>%</small>'}</p>
      <div class="dz-p" data-tip="${h(`${porc(i.a, i.b, 1)}${i.falta ? ' de los HC1 tienen pendientes abiertos' : ''}`)}"><i style="width:${(i.b ? Math.min(100, 100 * i.a / i.b) : 0).toFixed(1)}%"></i></div><small>${h(i.pie)}</small></div>`).join('')}</section>`;
  }
  const CUERPO = { hc1, ac1, dos, pen: sumas, cer: sumas };
  function vista(c) {
    const D = c.D, G = D.G, tab = c.e.tab || 'hc1';
    const tabs = [['hc1', 'HC1', num(D.hc1.length)], ['ac1', 'AC1', num(D.ac1.length)], ['dos', 'Dossieres', num(G.ar)], ['pen', 'Pendientes', num(G.pen)], ['cer', 'Certificados', num(G.cp)], ['cmp', 'Comparativa'], ['cambios', 'Cambios del corte']];
    let cuerpo;
    if (tab === 'cmp') cuerpo = comparativa(c);
    else if (tab === 'cambios') cuerpo = cambios(c);
    else { const V = ver(c, CUERPO[tab] ? tab : 'hc1'); cuerpo = `${barraFiltros(c.v, V.d)}<div class="bento">${CUERPO[V.tab](V)}</div>`; }
    return `<div class="bento">${banda(c)}</div>${pestanas('tab', tab, tabs)}${cuerpo}`;
  }

  // --- Ventanas -------------------------------------------------------------------------
  // Listas que abre un clic en una gráfica o una cifra. El identificador es «tipo|variante|datos…» y la lista se calcula con los filtros puestos.
  const LISTAS = {
    mes: (c, [v, m]) => { const rs = ver(c, v).F(); return { titulo: `${MESV[v].t} · ${mesCorto(m)}`, vars: MESV[v].s.map(([n, k]) => [n, rs.filter(r => String(r[k] || '').startsWith(m)), v]) }; },
    eta: (c, [v, ...e]) => { const et = e.join('|'), arr = v === 'ac1' ? acArr : hcArr, rs = ver(c, v).F().filter(r => r.eta === et && (v !== 'ac1' || !acCer(r)));
      return { titulo: v === 'ac1' ? `AC1 pendientes · ${et}` : `HC1 · ${et}`, vars: [['Arrancados', rs.filter(arr), v], ['No arrancados', rs.filter(r => !arr(r)), v]] }; },
    ven: (c, e) => { const k = e.join('|'); return { titulo: `Vencimiento AC1 · ${frase(k)}`, vars: [['AC1', ver(c, 'ac1').F().filter(r => r.venc === k), 'ac1']] }; },
    mxa: (c, [j, m]) => MOD_E[+j] && { titulo: `${m} · ${MOD_E[+j][2]}`, vars: [['AC1', ver(c, 'ac1').F().filter(r => r.mod === m && MOD_E[+j][1](r)), 'ac1']] },
    emb: (c, [j]) => EMB[+j] && { titulo: EMB[+j][0], vars: [['HC1', ver(c, 'dos').F().filter(EMB[+j][1]), 'hc1']] },
    ant: (c, [j]) => BINS[+j] && { titulo: `Sin dossier enviado · ${BINS[+j][0]} desde el arranque`, vars: [['HC1', ver(c, 'dos').F().filter(r => r.dsin != null && r.dsin >= BINS[+j][1] && r.dsin <= BINS[+j][2]).sort((a, b) => b.dsin - a.dsin), 'dos']] },
    resp: (c, [j, ...p]) => RESP_E[+j] && { titulo: `${p.join('|')} · ${RESP_E[+j][0]}`, vars: [['HC1', ver(c, 'dos').F().filter(r => r.resp === p.join('|') && RESP_E[+j][1](r)), 'dos']] },
    sum: (c, [v, k, m]) => { const x = (CAMPOS[v] || []).find(o => o[0] === k), V = x && ver(c, v);
      return x && { titulo: `${x[3]} · ${m || (V.f.mod ? V.f.mod : 'Todos los módulos')}`, vars: [['HC1', V.F().filter(r => (!m || r.mod === m) && r[k] > 0).sort((a, b) => b[k] - a[k]), v]] }; },
    presp: (c, p) => { const k = p.join('|'); return { titulo: `Pendientes de ${k}`, vars: [['HC1', ver(c, 'pen').F().filter(r => r.pl.some(o => (o[4] || '(sin responsable)') === k)), 'pen']] }; },
    ceta: (c, e) => { const k = e.join('|'); return { titulo: `Certificados pendientes · ${k}`, vars: [['HC1', ver(c, 'cer').F().filter(r => r.eta === k).sort((a, b) => b.total_cert_pendientes - a.total_cert_pendientes), 'cer']] }; },
    cmp: (c, [i]) => { const W = ventanas(c), x = W.cats[+i]; return x && { titulo: `${x[0]} · ${W.w} días`, vars: [['Ventana actual', W.act[+i], x[4]], ['Ventana anterior', W.ant[+i], x[4]]] }; },
    mv: (c, [i]) => { const m = c.D.cmb.mv[+i]; return m && { titulo: `${m.t} desde el corte del ${fechaCorta(c.D.cmb.fecha)}`, sub: m.tip, vars: m.vars }; },
  };
  function lista(id, c) {
    const [tipoL, v, ...datosL] = String(id).split('|'), r = LISTAS[tipoL] && LISTAS[tipoL](c, datosL);
    if (!r) return '';
    const vi = Math.max(0, Math.min(+v || 0, r.vars.length - 1)), [, todas, tipo] = r.vars[vi], cols = colsDe(tipo), o = c.e.lo && c.e.lo.id === id ? c.e.lo : null, col = o && cols.find(x => x.k === o.col && x.val);
    const filas = (col ? ordenar(todas, col.val, o.dir) : todas).slice(0, 1000), abreT = tipo === 'ph' || tipo === 'pa' ? '' : tipo === 'ac1' ? 'ac1' : 'hc1';
    const cab = cols.map(x => { const on = !!col && x.k === o.col;
      return `<th class="${x.n ? 'n' : ''}"${on ? ` aria-sort="${o.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button class="ord${on ? ' on' : ''}${on && o.dir < 0 ? ' baja' : ''}" data-a="lord" data-id="${h(id)}" data-c="${h(x.k)}" data-d="${on ? -o.dir : 1}">${h(x.t)}${ico('abajo')}</button></th>`; }).join('');
    return { clase: 'ancha', html: ventana({ titulo: r.titulo, sub: `${plural(todas.length, 'registro', 'registros')}${todas.length > filas.length ? ` · se muestran los primeros ${num(filas.length)}` : ''}${r.sub ? ` · ${r.sub}` : ''}`,
      insignias: r.vars.length > 1 ? r.vars.map(([n, fs], i) => `<button class="chip" aria-pressed="${i === vi}" ${abre([tipoL, i, ...datosL].join('|'), 'l')}>${h(n)} · ${num(fs.length)}</button>`).join('') : '',
      cuerpo: filas.length ? `<div class="rollo"><table class="tabla tg"><thead><tr>${cab}</tr></thead><tbody>${filas.map(f => `<tr${abreT ? ` class="clic" ${abreR(f, abreT, id)}` : ''}>${cols.map(x => `<td class="${x.n ? 'n' : ''}${x.clase ? ` ${x.clase}` : ''}">${x.html(f, id)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        : '<p class="nada-g corta">Sin registros</p>' }) };
  }

  const v = x => x == null || x === '' || x === 0 ? '' : h(x), f = x => esF(x) ? h(fechaCorta(x)) : v(x), n = x => x ? num(x) : '';
  const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };
  const volver = de => de ? `<button class="btn mini" ${abre(de, 'l')}>${ico('atras')}Lista</button>` : '';
  function fichaHC1(r, de) {
    const pasos = [['Programado HC1', r.f_prog_hc1], ['Arranque', r.f_arranque], ['Firma OPS', r.firma_ops], ['Envío a CIT', r.fecha_envio_cit], ['Aprobación CIT', r.fecha_aprob_cit]];
    return ventana({ titulo: `HC1 · ${r.id_hc1 || r.rspa || '—'}`, sub: [r.mod, r.subproyecto, r.sistema].filter(Boolean).join(' · '), insignias: `${volver(de)}${pArr(r.e_arranque)}${pEnt(r)}${r.estatus_entrega_dossier ? pDos(r) : ''}`, cuerpo: `
      <ol class="dz-hitos">${pasos.map(([t, x]) => `<li class="${esF(x) ? 'on' : ''}"><i></i><b>${t}</b><small>${esF(x) ? h(fechaCorta(x)) : '—'}</small></li>`).join('')}</ol>
      ${grupo('Identificación', [['Proyecto', v(r.proyecto)], ['Subproyecto', v(r.subproyecto)], ['Etapa', v(r.etapa)], ['Sistema', v(r.sistema)], ['RSPA', v(r.rspa)], ['ID HC1', v(r.id_hc1)], ['SCADA pozos / eléctrico', v(frase(r.scada_pozos_electrico))]])}
      ${grupo('Estado', [['Arranque', v(frase(r.e_arranque))], ['Entrega HC1', v(frase(r.e_entrega))], ['SmartCompletions', v(frase(r.e_smart_c))], ['Vigencia HC1', v(frase(r.vigencia_hc1))], ['Estatus de entrega del dossier', v(frase(r.estatus_entrega_dossier))],
        ['Estatus del dossier en SDX', v(r.estatus_gd_dossier)], ['Pendiente de envío del dossier', v(frase(r.pendiente_envio))], ['Plan de entrega M4 / M5', v(frase(r.plan_entrega))], ['Responsable', v(r.responsable)]])}
      ${grupo('Certificados pendientes', [['Eléctrica', n(r.cert_electrica)], ['Instrumentación', n(r.cert_instr)], ['Tubería', n(r.cert_tuberia)], ['Total', n(r.total_cert_pendientes)]])}
      ${grupo('Pendientes abiertos', [['Tipo A', n(r.pa)], ['Tipo B', n(r.pb)], ['Civil', n(r.pdts_civil)], ['Eléctrico', n(r.pdts_elect)], ['Instrumentación', n(r.pdts_instr)], ['Tubería', n(r.pdts_tuber)], ['Total', n(r.total_pend_abiertos)]])}
      ${grupo('Exclusiones', [['Con exclusiones', v(frase(r.con_exclusiones))], ...[1, 2, 3, 4, 5].map(i => [`Exclusión ${i}`, v(r['excl' + i])]), ['Ruta EcoSearch / DataBook SDX', v(r.ruta_ecosearch)], ['Semanal HC1', v(r.semanal_hc1)]])}
      ${texto('Comentarios HC1', r.comentarios_hc1)}${texto('Observaciones CIT', r.observaciones)}${texto('Comentarios del dossier', r.comentarios_dosieres)}
      ${r.pl.length ? `<section class="fd-g"><h3>Pendientes abiertos, uno a uno <span class="ins">${num(r.pl.length)}</span><span class="ins">tipo A ${num(r.pa)}</span><span class="ins">tipo B ${num(r.pb)}</span></h3>
        <div class="rollo"><table class="tabla tg"><thead><tr><th>ID</th><th>Tipo</th><th>Disciplina</th><th>Descripción</th><th>Responsable</th><th>Programada</th></tr></thead><tbody>${r.pl.map(([id, tipo, d, ds, rs, fp, venc]) =>
          `<tr><td>${h(id)}</td><td>${ins(tipo, tipo === 'A' ? 'e-INDETERMINADA' : '')}</td><td>${h(DISC[d] || d)}</td><td class="ancha">${h(ds || '—')}</td><td>${h(rs || '—')}</td><td>${f(fp) || '—'}${venc ? ` ${ins('Vencido', 'e-INDETERMINADA', 'alerta')}` : ''}</td></tr>`).join('')}</tbody></table></div></section>` : ''}` });
  }
  function fichaAC1(r, de) {
    const p = r.req > 0 ? Math.min(100, r.pc) : 0;
    return ventana({ titulo: `AC1 · ${r.id_certificado || r.subsistema || '—'}`, sub: [r.mod, r.subpry, r.subsistema].filter(Boolean).join(' · '), insignias: `${volver(de)}${pArr(r.estado_arranque)}${pEst(r)}${pVen(r.vencimiento_ac1)}`, cuerpo: `
      <section class="fd-g"><h3>Avance de certificación</h3><p class="dz-av"><span>${num(r.cer)} de ${num(r.req)} certificados</span><b>${r.req > 0 ? `${num(r.pc, 1)} %` : '—'}</b></p><div class="pista"><i style="width:${p.toFixed(1)}%"></i></div></section>
      ${grupo('Identificación', [['Proyecto', v(r.proyecto)], ['Subproyecto', v(r.subpry)], ['Etapa', v(r.etapa)], ['Subsistema', v(r.subsistema)], ['RSPA', v(r.rspa)], ['ID certificado', v(r.id_certificado)]])}
      ${grupo('Estado y avance', [['Estado de arranque', v(frase(r.estado_arranque))], ['Estatus AC1', v(frase(r.estatus))], ['Estado AC1 en SC', v(frase(r.estado_ac1_sc))], ['Vencimiento AC1', v(frase(r.vencimiento_ac1))], ['Fecha programada', f(r.fecha_programada)],
        ['Fecha de cierre en SC', f(r.fecha_cierre_sc)], ['Requeridos', n(r.req)], ['Certificados', n(r.cer)], ['Avance semanal', v(r.av_sem)]])}
      ${texto('Observaciones', r.observaciones)}` });
  }
  function ficha(d, c) {
    if (d.tipo === 'l') return lista(d.id, c);
    const r = (d.tipo === 'ac1' ? c.D.ac1 : c.D.hc1)[+d.id];
    return r ? { html: d.tipo === 'ac1' ? fichaAC1(r, d.de) : fichaHC1(r, d.de) } : '';
  }

  // --- Acciones propias -----------------------------------------------------------------
  const acciones = {
    // Celda de la matriz de estatus: en un módulo pone módulo y estatus (otro clic los quita); en la fila de total, solo el estatus.
    mxk: (d, c) => c.tabla(d.t, e => { if (!d.m) return { f: { ...e.f, k: e.f.k === d.k ? '' : d.k } }; const puesto = e.f.mod === d.m && e.f.k === d.k; return { f: { ...e.f, mod: puesto ? '' : d.m, k: puesto ? '' : d.k } }; }),
    // Ordena la lista que está abierta en la ventana, no la tabla de la pestaña.
    lord: (d, c) => { c.e.lo = { id: d.id, col: d.c, dir: +d.d || 1 }; const r = lista(d.id, c); if (r) c.dialogo(r.html, r.clase); },
    csv: (d, c) => {
      const tab = c.e.tab || 'hc1', cols = csvDe(tab);
      if (!cols) return;
      const filas = ordenadas(c.v, def(c, tab));
      descargarCSV(`${ARCHIVO[tab]}${cfg.clave === 'facilidades' ? '_facilidades' : ''}_${c.D.today}`, cols, filas);
      c.aviso(`${plural(filas.length, 'fila exportada', 'filas exportadas')}`);
    },
  };
  return { cargar, vista, cabecera, ficha, acciones };
}

const M = crear({
  clave: 'dossieres', T: 'dos', tercero: 'dossier', fuente: 'BD General · CSE · PAD2 y Exteriores (oficial)', alcance: 'HC1 RSPA-Arranque · AC1 por subsistema · dossieres CIT · módulos 3, 4 y 5',
  hc1: ['hc', 'sis', 'eta', 'arrF', 'ent', 'dosR', 'pdt'], cmp: ['HC1 arrancados', 'f_arranque'],
  csv: [['Dossier', r => r.estatus_entrega_dossier], ['Pdtes', r => r.total_pend_abiertos], ['F. arranque', r => r.f_arranque], ['Responsable', r => r.responsable]],
});
export const estilos = true;
export const { cargar, vista, cabecera, ficha, acciones } = M;
