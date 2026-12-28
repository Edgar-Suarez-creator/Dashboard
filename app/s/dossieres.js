// Control de Dossieres AC1 / HC1 · Exteriores. Lee DATA y PREV de la página publicada del tablero.
// La lógica está una sola vez, en `crear(cfg)`: facilidades.js la reutiliza con sus diferencias.
// Inventario de funciones que cumple: inventario/10_dossieres_exteriores.md y 11_dossieres_facilidades.md
import { h, ico, num, mu, filtra } from '../util.js';
import { barras, series } from '../graficos.js';
import { tarjetaTabla, barraFiltros, filtrar, estadoTabla } from '../tabla.js';
import { cifra, tarjeta, nada, pestanas, selector, datos, texto, ficha as dialogo, descargarCSV, lineas, fechaCorta, mesCorto, diasEntre, masDias, plural, porc, suma, abre } from '../comun.js';

// --- Reglas de cálculo -------------------------------------------------------------
const esF = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const frase = s => s ? String(s)[0].toUpperCase() + String(s).slice(1).toLowerCase() : '';
const si = () => true, SINR = '(sin responsable)';
const PROY = { M3: 'ECU17049', M4: 'ECU21212', M5: 'ECU24091' }, SUBMOD = { ECU17049: 'M3', ECU21212: 'M4', ECU24091: 'M5' };
const subLab = s => { const m = String(s || '').match(/^(ECU\d+)_\d+\s*-\s*(.*)$/); return m ? `${SUBMOD[m[1]] || m[1]} · ${/^PAD/.test(m[2]) ? m[2].replace('MITO', 'Mito ') : conMayus(suave(m[2])).replace(/^Estación de producción.*EP1$/, 'Estación EP1')}` : String(s || ''); };
// En una fila manda el módulo del registro: hay certificados del Módulo 4 cuyo subproyecto trae el código del 3 en la base.
const subDe = (s, mod) => { const t = subLab(s), m = t.match(/^M\d · (.*)$/); return m && mod ? `${mod} · ${m[1]}` : t; };
const modLargo = m => `Módulo ${String(m).replace(/^M/, '')}`;
const hcEnt = r => r.e_entrega === 'ENTREGADO', hcArr = r => r.e_arranque === 'ARRANCADO';
const acCer = r => r.estatus === 'CERRADO', acArr = r => r.estado_arranque === 'ARRANCADO';
// `dos` es el estatus del dossier ya normalizado: sin dato o «en proceso» cuentan como pendiente.
const dosAp = r => r.dos === 'ENTREGADO', dosEnv = r => r.dos === 'ENVIADO', dosDev = r => r.dos === 'DEVUELTO', dosPen = r => r.dos === 'PENDIENTE';
const DOSN = { ENTREGADO: 'Aprobado CIT', ENVIADO: 'Enviado CIT', DEVUELTO: 'Devuelto', PENDIENTE: 'Pendiente' };
// Estados de cada pestaña, que son las opciones de su filtro: [clave, nombre, condición]
const EST = {
  hc1: [['falta', 'Sin entregar', r => !hcEnt(r)], ['arrsin', 'Arrancados sin HC1', r => hcArr(r) && !hcEnt(r)], ['noarr', 'No arrancados', r => r.e_arranque === 'NO ARRANCADO'], ['ent', 'Entregados', hcEnt]],
  ac1: [['falta', 'Abiertos', r => !acCer(r)], ['penarr', 'Abiertos, ya arrancados', r => !acCer(r) && acArr(r)], ['pennoall', 'Abiertos, sin arrancar', r => !acCer(r) && !acArr(r)], ['cer', 'Cerrados', acCer]],
  dos: [['dev', 'Devueltos', dosDev], ['env', 'En revisión', dosEnv], ['arrpen', 'Arrancó y no se envió', r => hcArr(r) && dosPen(r)], ['penno', 'Sin arrancar', r => !hcArr(r) && dosPen(r)], ['ap', 'Aprobados CIT', dosAp]],
};
// Cuánto falta para la fecha programada de lo que sigue abierto.
const PLAZOS = [['venc', 'Vencido'], ['p30', '0 a 30 días'], ['p60', '31 a 60 días'], ['p90', '61 a 90 días'], ['p180', '91 a 180 días'], ['mas', 'Más de 180 días'], ['sin', 'Sin fecha']];
const plazoDe = (d, vencido) => vencido || (d != null && d < 0) ? 'venc' : d == null ? 'sin' : d <= 30 ? 'p30' : d <= 60 ? 'p60' : d <= 90 ? 'p90' : d <= 180 ? 'p180' : 'mas';
// Días que lleva un dossier en su paso: [clave, nombre, desde, hasta]
const ESPERA = [['e30', '0 a 30 días', 0, 30], ['e60', '31 a 60 días', 31, 60], ['e90', '61 a 90 días', 61, 90], ['e180', '91 a 180 días', 91, 180], ['emas', 'Más de 180 días', 181, Infinity]];
// Sumas por módulo: [campo, columna, grupo, título de la lista]
const CAMPOS = {
  pen: [['pa', 'Tipo A', 'Por tipo', 'Pendientes tipo A'], ['pb', 'Tipo B', 'Por tipo', 'Pendientes tipo B'], ['pdts_civil', 'Civil', 'Por disciplina', 'Pendientes civil'], ['pdts_elect', 'Eléctrico', 'Por disciplina', 'Pendientes eléctrico'],
    ['pdts_instr', 'Instrumentación', 'Por disciplina', 'Pendientes instrumentación'], ['pdts_tuber', 'Tubería', 'Por disciplina', 'Pendientes tubería'], ['total_pend_abiertos', 'Total', 'Totales', 'Pendientes abiertos']],
  cer: [['cert_electrica', 'Eléctrica', 'Por disciplina', 'Certificados eléctrica'], ['cert_instr', 'Instrumentación', 'Por disciplina', 'Certificados instrumentación'], ['cert_tuberia', 'Tubería', 'Por disciplina', 'Certificados tubería'],
    ['total_cert_pendientes', 'Total', 'Totales', 'Certificados pendientes']],
};
const NUMS = [...CAMPOS.pen, ...CAMPOS.cer].map(x => x[0]);
const NOMN = Object.fromEntries([...CAMPOS.pen, ...CAMPOS.cer].map(x => [x[0], x[3].replace('Pendientes ', 'Pend. ').replace('Certificados ', 'Cert. ')]));
// Qué pendiente cuenta en cada campo, mirando la lista uno a uno.
const ITEM = { pa: p => p[1] === 'A', pb: p => p[1] !== 'A', pdts_civil: p => p[2] === 'CIVIL', pdts_elect: p => p[2] === 'ELEC', pdts_instr: p => p[2] === 'INST', pdts_tuber: p => /^MECH/.test(p[2]) };
// Fechas de la curva de cada pestaña: la referencia y lo hecho.
const MESV = {
  hc1: { t: 'HC1 por mes', s: [['Programados', 'f_prog_hc1'], ['Arrancados', 'f_arranque']] },
  ac1: { t: 'AC1 por mes', s: [['Programados', 'fecha_programada'], ['Cerrados en SC', 'fecha_cierre_sc']] },
  dos: { t: 'Dossieres por mes', s: [['Enviados a CIT', 'fecha_envio_cit'], ['Aprobados CIT', 'fecha_aprob_cit']] },
};
const DISC = { ELEC: 'Eléctrica', INST: 'Instrumentación', CIVIL: 'Civil', 'MECH-EST': 'Tubería', MECH: 'Mecánica' };
const mesMas = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5, 7) - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
const mesesDe = (a, b) => { const out = []; for (let m = a; m <= b; m = mesMas(m, 1)) out.push(m); return out; };
const natural = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
const enOrden = orden => (a, b) => (orden.indexOf(a) - orden.indexOf(b)) || natural(a, b);
const modulos = rs => [...new Set(rs.map(r => r.mod))].filter(Boolean).sort();
// El mismo orden de tabla.js: lo que no tiene dato va al final.
const ordenar = (fs, val, dir) => { const vacio = v => v == null || v === ''; return [...fs].sort((a, b) => { const x = val(a), y = val(b); if (vacio(x) || vacio(y)) return vacio(x) - vacio(y);
  return (typeof x === 'number' && typeof y === 'number' ? x - y : natural(x, y)) * dir; }); };

// Nombres como los dice la gente: sin el código del sistema delante ni el clúster repetido al final, y sin mayúsculas sostenidas.
const TILDE = { centauros: 'Centauros', mito: 'Mito', mago: 'Mago', embrujo: 'Embrujo', manacacias: 'Manacacias', cluster: 'clúster', modulo: 'módulo', electrica: 'eléctrica', electrico: 'eléctrico', electricas: 'eléctricas', electricos: 'eléctricos', mecanica: 'mecánica', mecanico: 'mecánico', mecanicas: 'mecánicas', quimicos: 'químicos', energia: 'energía', linea: 'línea', lineas: 'líneas', area: 'área', logica: 'lógica', portico: 'pórtico', trafico: 'tráfico', kv: 'kV' };
const CHICA = new Set('a al con de del el en la las los no o para por sin un una y gas red eje via'.split(' ')), SIGLA = /^(cumas?|cqto|wdcs|bpcs|hvac|fwko|case|scada|ccps?|cits?)$/;
const suave = s => String(s).toLowerCase().replace(/[a-zñáéíóú&\d][a-zñáéíóú&\d.,/-]*/gi, w => TILDE[w] || (/\d/.test(w) || SIGLA.test(w) ? w.toUpperCase() : /[cs]ion$/.test(w) ? w.slice(0, -2) + 'ón' : CHICA.has(w) || w.length > 3 ? w : w.toUpperCase()));
const conMayus = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const nombreDe = s => { const t = String(s || '').replace(/^\S*[A-Z]{2}-\d{2}-\d{2,3}(?:\s?-\d{2}\s?-\d{2})?\s*-\s*/, '').replace(/\s*\((?:ECU\d+_\d+|(?:CASE|CUMA)\s?\d+)\)\s*$/, '').trim(); return conMayus(suave(t.replace(/\b(CASE|CUMA)\s(\d)/g, '$1$2'))) || '(sin nombre)'; };
const persona = p => p === SINR ? 'Sin responsable' : String(p || '').toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());
const rotEta = e => e === '(sin etapa)' ? 'Sin etapa' : conMayus(suave(e || '').replace(/\b(CASE|CUMA)(\d+)/g, '$1-$2')).replace(/\s*\(AMP\)/, ' · ampl.').replace(/\s*\(2DA AMP\)/, ' · 2.ª ampl.');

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
  const totales = (PH, H, PA, A, todo) => [
    ['HC1 registrados', PH.length, H.length, 1, 1], ['HC1 entregados', n(PH, r => r.ent === 'ENTREGADO'), n(H, hcEnt), 1], ['HC1 arrancados', n(PH, r => r.arr === 'ARRANCADO'), n(H, hcArr), 1],
    ['% HC1 entregados', pc(n(PH, r => r.ent === 'ENTREGADO'), PH.length), pc(n(H, hcEnt), H.length), 1, 0, '%'],
    ['AC1 registrados', PA.length, A.length, 1, 1], ['AC1 cerrados', n(PA, r => r.est === 'CERRADO'), n(A, acCer), 1], ['% AC1 cerrados', pc(n(PA, r => r.est === 'CERRADO'), PA.length), pc(n(A, acCer), A.length), 1, 0, '%'],
    ...(conDos ? [['Dossieres enviados a CIT', n(PH, r => r.env), n(H, r => r.fecha_envio_cit), 1, 1], ['Dossieres aprobados CIT', n(PH, r => r.dos === 'ENTREGADO'), n(H, dosAp), 1], ['Dossieres devueltos', n(PH, r => r.dos === 'DEVUELTO'), n(H, dosDev), -1]] : []),
    ['Pendientes abiertos', suma(PH, r => +r.pen), suma(H, r => r.total_pend_abiertos), -1, 1], ['Certificados pendientes (en HC1)', suma(PH, r => +r.cer), suma(H, r => r.total_cert_pendientes), -1],
    ...(todo && P.cert && D.cert ? [['Certificados pre/com cerrados', P.cert.ok, D.cert.ok, 1, 1]] : []),
  ];
  const filasDe = mod => { const m = L => mod ? L.filter(r => r.mod === mod) : L; return totales(m(PH), m(H), m(PA), m(A), !mod); };   // de todo el tablero o de un módulo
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
  return { fecha: P.fecha, filas: filasDe(''), filasDe, mv };
}
// Un movimiento como fila de la tabla. `campo` es la fecha en que ocurrió, si la base la trae.
const FMOV = { 'HC1 entregados': 'firma_ops', 'HC1 arrancados': 'f_arranque', 'AC1 cerrados': 'fecha_cierre_sc', 'Dossieres aprobados CIT': 'fecha_aprob_cit', 'Dossieres enviados a CIT': 'fecha_envio_cit' };
const filaMov = (r, tipo, mov, campo) => { const viejo = tipo === 'ph' || tipo === 'pa', nombre = r.sistema || r.subsistema || r.sis || r.sub || '';
  return { r, mov, tipo: viejo ? '' : tipo === 'ac1' ? 'ac1' : 'hc1', id: r.id_hc1 || r.id_certificado || r.id || '', nom: nombreDe(nombre), mod: r.mod, sub: viejo ? '' : r.subproyecto || r.subpry || '', etapa: r.etapa || '', fecha: campo && esF(r[campo]) ? r[campo] : '', _q: [r.id_hc1, r.id_certificado, r.id, nombre, r.etapa].join(' ') }; };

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
// Columnas de las tablas de cada pestaña: primero el nombre que se entiende y el código en pequeño debajo.
const cod = v => h(/NO EXISTE|SIN CERT/.test(v || '') ? frase(v).replace(/hc1/i, 'HC1').replace(/ac1/i, 'AC1') : v || '');
const cuanto = r => r.falta == null ? '' : r.falta < 0 ? `hace ${plural(-r.falta, 'día', 'días')}` : r.falta ? `en ${plural(r.falta, 'día', 'días')}` : 'hoy';
const prog = (k, ok) => ({ k, t: 'Programado', val: r => r[k], html: r => !esF(r[k]) ? '—' : `<span class="dz-nw${!ok(r) && r.falta < 0 ? ' dz-mal' : ''}">${fec(r[k])}</span>${ok(r) ? '' : `<small class="bl">${h(cuanto(r))}</small>`}` });
const nomC = (t, tipo, cual) => ({ k: 'sis', t, clase: 'ancha', val: r => r.nom, html: r => `<button class="enl-f" ${abre(r.i, tipo)}>${h(r.nom)}</button><small class="bl">${cod(cual(r))}</small>` });
const N = {
  sis: nomC('Sistema', 'hc1', r => r.id_hc1 || r.rspa), sub: nomC('Subsistema', 'ac1', r => r.id_certificado),
  sisM: { k: 'sis', t: 'Sistema', clase: 'ancha', val: r => r.nom, html: r => `${r.tipo ? `<button class="enl-f" ${abre(r.r.i, r.tipo)}>${h(r.nom)}</button>` : `<b>${h(r.nom)}</b>`}<small class="bl">${cod(r.id)}</small>` },
  eta: { k: 'eta', t: 'Clúster', val: r => r.etapa, html: r => `<span class="dz-nw">${h(rotEta(r.etapa) || '—')}</span><small class="bl">${h(modLargo(r.mod))}</small>` },
  prog: prog('f_prog_hc1', hcEnt), progA: prog('fecha_programada', acCer),
  estH: { k: 'ent', t: 'Estado', val: r => hcEnt(r) ? 1 : hcArr(r) ? 3 : 2, html: r => `${hcEnt(r) ? hecho('Entregado') : hcArr(r) ? ins('Arrancado sin HC1', 'e-INDETERMINADA', 'alerta') : ins('Sin arrancar')}${esF(r.f_arranque) ? `<small class="bl">Arrancó ${fec(r.f_arranque)}</small>` : ''}` },
  estA: { k: 'est', t: 'Estado', val: r => acCer(r) ? 1 : acArr(r) ? 3 : 2, html: r => acCer(r) ? `${hecho('Cerrado')}${esF(r.fecha_cierre_sc) ? `<small class="bl">Cerró ${fec(r.fecha_cierre_sc)}</small>` : ''}` : r.falta != null && r.falta < 0 ? ins('Vencido', 'e-INDETERMINADA', 'alerta') : acArr(r) ? ins('Abierto, ya arrancó', 'e-INDETERMINADA') : ins('Abierto') },
  dos: { k: 'dos', t: 'Dossier', val: r => DOSN[r.dos] || r.dos, html: r => dosPen(r) ? 'Sin enviar' : pDos(r) },
  paso: { k: 'dos', t: 'Paso', val: r => DOSN[r.dos] || r.dos, html: r => `${dosPen(r) ? ins(hcArr(r) ? 'Arrancó y no se envió' : 'Sin arrancar') : pDos(r)}${r.estatus_gd_dossier ? `<small class="bl">SDX: ${h(r.estatus_gd_dossier)}</small>` : ''}` },
  resp: { ...K.resp, html: r => h(persona(r.resp)) },
  dias: { k: 'dias', t: 'Lleva', val: r => r.denv ?? r.dsin, html: r => r.denv != null ? `<b class="dz-nw">${plural(r.denv, 'día', 'días')}</b><small class="bl">Enviado ${fec(r.fecha_envio_cit)}</small>` : r.dsin != null ? `<b class="dz-nw">${plural(r.dsin, 'día', 'días')}</b><small class="bl">Arrancó ${fec(r.f_arranque)}</small>` : esF(r.fecha_aprob_cit) ? `—<small class="bl">Aprobado ${fec(r.fecha_aprob_cit)}</small>` : '—' },
  pre: { k: 'pre', t: 'Pre/com abiertos', n: 1, val: r => r.preq - r.pok, html: r => r.preq ? `<b>${num(r.preq - r.pok)}</b><small class="bl">de ${num(r.preq)}</small>` : '—' },
  mov: { k: 'mov', t: 'Qué pasó', val: r => r.mov, html: r => ins(MOV1[r.mov] || r.mov, /devuel|volvi/i.test(r.mov) ? 'e-INDETERMINADA' : '') },
  fecM: { k: 'fecha', t: 'Fecha', val: r => r.fecha, html: r => fec(r.fecha) },
};
K.certT = { ...K.cert, t: 'Total', html: r => `<b>${num(r.total_cert_pendientes)}</b>` };
const MOV1 = { 'HC1 entregados': 'HC1 entregado', 'HC1 arrancados': 'HC1 arrancado', 'HC1 cerrados en SC': 'HC1 cerrado en SC', 'AC1 cerrados': 'AC1 cerrado', 'Dossieres aprobados CIT': 'Dossier aprobado', 'Dossieres enviados a CIT': 'Dossier enviado', 'Dossieres devueltos': 'Dossier devuelto', 'Volvieron a pendiente': 'Volvió a pendiente', 'Registros nuevos': 'Registro nuevo', 'Ya no están': 'Ya no está' };
// Columnas de las listas que se abren en una ventana.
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
  cambios: [['Qué pasó', r => MOV1[r.mov] || r.mov], ['Fecha', r => r.fecha], ['Mód.', r => r.mod], ['Subproyecto', r => r.sub], ['Etapa', r => r.etapa], ['Sistema', r => r.r.sistema || r.r.subsistema || r.r.sis || r.r.sub], ['ID', r => r.id]],
  cer: [['Mód.', r => r.mod], ['Sistema', r => r.sistema], ['ID HC1', r => r.id_hc1], ['Etapa', r => r.etapa], ['Arranque', r => r.e_arranque], ['Entrega', r => r.e_entrega], ...CAMPOS.cer.map(([k, t]) => [t, r => r[k]])],
};
const ARCHIVO = { hc1: 'dossieres_hc1', ac1: 'dossieres_ac1', dos: 'dossieres_dos', pen: 'pendientes_abiertos', cer: 'certificados_pendientes', cambios: 'dossieres_cambios' };

// --- Piezas -----------------------------------------------------------------------
const ley = (...xs) => `<span class="dz-ley">${xs.map(([c, t]) => mu(c, t)).join('')}</span>`;
const total = g => g.vals.reduce((a, b) => a + b, 0);
// Suma por grupo y por parte. `partes` son condiciones: cada fila cae en la primera que cumple. `peso` es cuánto cuenta cada fila.
function porGrupo(rows, de, partes, rot = x => x, peso = () => 1) {
  const m = new Map();
  rows.forEach(r => { const k = de(r); if (k == null || k === '') return; const g = m.get(k) || m.set(k, { k, etiqueta: rot(k), vals: partes.map(() => 0) }).get(k), i = partes.findIndex(p => p(r)); if (i >= 0) g.vals[i] += peso(r); });
  return [...m.values()].filter(total).sort((a, b) => total(b) - total(a) || natural(a.k, b.k));
}
// Barras partidas, una por grupo y de mayor a menor. `tipos` y `nombres` van en el orden de `vals`; lo que no cabe se cuenta en la nota.
function partidas(grupos, tipos, nombres, { clic, n = 10, otros = 'frentes', vacio } = {}) {
  if (!grupos.length) return nada(vacio);
  if (grupos.length === n + 1) n++;   // una sola de más se muestra, no se cuenta aparte
  const resto = grupos.slice(n);
  return barras(grupos.slice(0, n).map(g => ({ etiqueta: g.etiqueta, valor: total(g), texto: num(total(g)), partes: g.vals.map((v, i) => ({ valor: v, tipo: tipos[i] })), tip: `${g.etiqueta}: ${g.vals.map((v, i) => `${num(v)} ${nombres[i]}`).filter((t, i) => g.vals[i]).join(' · ')}`, ...clic(g.k) })))
    + (resto.length ? `<p class="nota">Y ${num(suma(resto, total))} más en otros ${num(resto.length)} ${otros}.</p>` : '');
}
// Avance por grupo: lo hecho sobre el total, con lo que falta al lado.
function avance(rows, de, ok, rot, clic) {
  const gs = porGrupo(rows, de, [ok, si], rot).sort((a, b) => b.vals[0] / total(b) - a.vals[0] / total(a) || total(b) - total(a));
  if (!gs.length) return nada();
  return barras(gs.map(g => { const p = 100 * g.vals[0] / total(g); return { etiqueta: g.etiqueta, valor: p, html: `<b>${porc(g.vals[0], total(g), g.vals[1] && p > 99 ? 1 : 0)}</b><small>${g.vals[1] ? `faltan ${num(g.vals[1])}` : 'completo'}</small>`, tip: `${g.etiqueta}: ${num(g.vals[0])} de ${num(total(g))}`, ...clic(g.k) }; }), { max: 100, ticks: [0, 50, 100], fmt: v => `${v} %` });
}
// Lo que falta, según los días que quedan hasta su fecha programada. `cosas`: [días que faltan, vencido, cuánto cuenta]
function vencimientos(cosas, clic, uno, vacio) {
  const x = PLAZOS.map(([k, t]) => [k, t, suma(cosas.filter(o => plazoDe(o[0], o[1]) === k), o => o[2])]);
  if (!x.some(o => o[2])) return nada(vacio);
  return barras(x.filter(([k, , n]) => n || !['venc', 'sin'].includes(k)).map(([k, t, n]) => ({ etiqueta: t, valor: n, texto: num(n), tipo: k === 'venc' ? 'acento' : k === 'sin' ? 'gris' : '', tip: `${t}: ${num(n)} ${uno}`, ...(n ? clic(k) : {}) })));
}
// Curva acumulada por mes. series: [[nombre, tipo, fechas]]. La línea vertical marca el mes del corte; un clic abre los registros del mes.
function curva(c, series, hoy, tab) {
  const ms = series.flatMap(s => s[2]).filter(esF).map(f => f.slice(0, 7)).sort(), hoyM = hoy.slice(0, 7), corto = (c.e.zoom || '24') !== 'todo';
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
  }), { etiquetas: meses.map(mesCorto), marca: meses.indexOf(hoyM), attr: i => abre(`mes|0|${tab}|${meses[i]}`, 'l') });
}
const zoom = c => selector('zoom', c.e.zoom || '24', [['24', '24 meses'], ['todo', 'Todo']]);

export function crear(cfg) {
  const T = cfg.T, deFac = cfg.tercero === 'cert', LUGAR = deFac ? 'Etapa' : 'Clúster';   // en las estaciones la obra va por etapas e hitos
  COLS[cfg.clave] = cfg.hc1.map(k => K[k]);   // la lista de HC1 cambia de columnas entre las dos variantes
  const colsDe = tipo => COLS[tipo === 'hc1' ? cfg.clave : tipo];
  const csvDe = tab => tab === 'hc1' ? [...CSV_H, ...cfg.csv] : CSV[tab];

  // --- Datos ------------------------------------------------------------------------
  async function cargar({ texto: leer, constante, tablero }) {
    const html = await leer(tablero.href), D = constante(html, 'DATA'), P = constante(html, 'PREV'), hoy = D.today, H = D.hc1, A = D.ac1;
    H.forEach((r, i) => {
      const e = r.estatus_entrega_dossier;
      r.i = i; r.subc = subDe(r.subproyecto, r.mod); r.eta = r.etapa || '(sin etapa)'; r.resp = r.responsable || SINR; r.pl = r.pl || []; r.nom = nombreDe(r.sistema);
      r.dos = !e || e === 'PENDIENTE' || e === 'EN PROCESO' ? 'PENDIENTE' : e;
      NUMS.forEach(k => { r[k] = +r[k] || 0; });
      r.dsin = hcArr(r) && dosPen(r) && esF(r.f_arranque) ? diasEntre(r.f_arranque, hoy) : null;   // días sin enviar el dossier desde el arranque
      r.denv = (dosDev(r) || dosEnv(r)) && esF(r.fecha_envio_cit) ? diasEntre(r.fecha_envio_cit, hoy) : null;   // días desde que se envió a CIT y sigue sin aprobar
      r.falta = esF(r.f_prog_hc1) ? diasEntre(hoy, r.f_prog_hc1) : null; r.nven = r.pl.filter(p => p[6]).length;
      r._q = [r.id_hc1, r.sistema, r.subproyecto, r.rspa, r.etapa, r.responsable].join(' ');
      r._qd = [r.id_hc1, r.sistema, r.subproyecto, r.responsable, r.ruta_ecosearch, r.rspa].join(' ');
    });
    A.forEach((r, i) => {
      r.i = i; r.subc = subDe(r.subpry, r.mod); r.eta = r.etapa || '(sin etapa)'; r.venc = r.vencimiento_ac1 || '(sin dato)'; r.req = +r.req || 0; r.cer = +r.cer || 0; r.nom = nombreDe(r.subsistema);
      r.pc = r.req > 0 ? r.cer * 100 / r.req : null;
      r.falta = esF(r.fecha_programada) ? diasEntre(hoy, r.fecha_programada) : null;   // días hasta la fecha programada; negativo = atraso
      const m = String(r.observaciones || '').match(/pre\/com: (\d+)\/(\d+)/); r.pok = m ? +m[1] : 0; r.preq = m ? +m[2] : 0;   // certificados pre/com de SmartCompletions
      r._q = [r.subsistema, r.id_certificado, r.rspa, r.etapa, r.subpry].join(' ');
    });
    const G = { he: H.filter(hcEnt).length, ac: A.filter(acCer).length, ar: H.filter(hcArr).length, ap: H.filter(dosAp).length, dev: H.filter(dosDev).length,
      pen: suma(H, r => r.total_pend_abiertos), cp: suma(H, r => r.total_cert_pendientes), hp: H.filter(r => r.total_pend_abiertos > 0).length };
    // Cada tabla abre por lo más urgente: lo que falta, primero lo de fecha más próxima; en dossieres, los devueltos que más llevan.
    const lejos = r => r.falta == null ? 1e6 : r.falta, por = (...fs) => (a, b) => fs.reduce((o, f) => o || f(a) - f(b), 0), PASO = { DEVUELTO: 0, PENDIENTE: 1, ENVIADO: 2, ENTREGADO: 4 };
    const urg = { hc1: [...H].sort(por(r => +hcEnt(r), lejos, r => +!hcArr(r))), ac1: [...A].sort(por(r => +acCer(r), lejos, r => +!acArr(r))), dos: [...H].sort(por(r => dosPen(r) && !hcArr(r) ? 3 : PASO[r.dos] ?? 3, r => -(r.denv ?? r.dsin ?? -1), lejos)) };
    const conPen = H.filter(r => r.total_pend_abiertos > 0).sort(por(r => -r.nven, r => -r.total_pend_abiertos)), conCer = H.filter(r => r.total_cert_pendientes > 0).sort(por(r => -r.total_cert_pendientes, lejos));
    const cmb = cambiosDe(D, P), mov = cmb.mv.flatMap(m => m.vars.flatMap(([, rs, tipo]) => rs.map(r => filaMov(r, tipo, m.t, FMOV[m.t]))));
    return { ...D, G, urg, conPen, conCer, mov, sinDos: !H.some(r => r.estatus_entrega_dossier || r.fecha_envio_cit), cmb };
  }

  // Pestaña en pantalla. La comparativa por días y los cambios del corte son una sola, con el período como filtro; si la base no trae estatus de dossier, esa pestaña no existe.
  const tabDe = c => { const t = c.e.tab || 'hc1'; return t === 'cmp' ? 'cambios' : ARCHIVO[t] && !(t === 'dos' && c.D.sinDos) ? t : 'hc1'; };
  const cabecera = c => {
    const [f, hora] = String(c.D.generated_at || c.D.today).split(' ');
    return `<span class="eti" data-tip="${h(`Fuente: ${cfg.fuente} · ${cfg.alcance}`)}">${ico('reloj')}Corte ${h(fechaCorta(f))}${hora ? ` · ${h(hora)}` : ''}</span><button class="btn" data-a="csv">${ico('bajar')}Exportar CSV</button>`;
  };

  // --- Qué se movió ----------------------------------------------------------------------
  // Movimientos por fecha: [nombre, registros, fecha que se mira, condición, tipo de ficha]
  const cats = D => [[cfg.cmp[0], D.hc1, cfg.cmp[1], si, 'hc1'], ['AC1 cerrados', D.ac1, 'fecha_cierre_sc', si, 'ac1'],
    ...(D.sinDos ? [] : [['Dossieres enviados a CIT', D.hc1, 'fecha_envio_cit', si, 'dos'], ['Dossieres aprobados CIT', D.hc1, 'fecha_aprob_cit', si, 'dos'], ['Dossieres devueltos', D.hc1, 'fecha_envio_cit', dosDev, 'dos']])];
  // Una fecha cae en la ventana si es posterior al inicio y no pasa del final.
  const entre = (D, a, b) => cats(D).flatMap(([t, rs, k, cond, tipo]) => rs.filter(r => cond(r) && esF(r[k]) && r[k] > a && r[k] <= b).map(r => filaMov(r, tipo, t, k)));
  const diasV = c => c.e.tab === 'cmp' ? [7, 14, 30].includes(+c.e.win) ? +c.e.win : 7 : 0;   // días de la ventana; 0 = desde el corte anterior
  const periodo = c => { const w = diasV(c), hoy = c.D.today; return `<span class="sel-c" role="group" aria-label="Período">${[[0, `Desde el ${fechaCorta(c.D.cmb.fecha)}`], [7, '7 días'], [14, '14 días'], [30, '30 días']].map(([n, t]) =>
    `<button class="chip" aria-pressed="${n === w}" data-a="per" data-w="${n}"${n ? ` data-tip="${h(`${fechaCorta(masDias(hoy, 1 - n))} a ${fechaCorta(hoy)}`)}"` : ''}>${h(t)}</button>`).join('')}</span>`; };

  // --- Tablas y filtros: cada pestaña tiene los suyos -----------------------------------
  // En Pendientes, estos filtros miran cada pendiente de la lista y no el HC1.
  const DE_ITEM = ['emp', 'campo', 'plazo'], plazoI = (p, hoy) => plazoDe(esF(p[5]) ? diasEntre(hoy, p[5]) : null, p[6]);
  const itemsDe = (r, f, hoy, salvo = []) => { const v = k => f[k] && !salvo.includes(k); return r.pl.filter(p => (!v('emp') || (p[4] || SINR) === f.emp) && (!v('campo') || (ITEM[f.campo] || si)(p)) && (!v('plazo') || plazoI(p, hoy) === f.plazo)); };
  function def(c, tab) {
    const D = c.D, hoy = D.today, id = `${T}-${tab === 'cambios' ? 'cmp' : tab}`, hc = tab !== 'ac1', f = estadoTabla(c.v, id).f, mv = tab === 'cambios', listo = hc ? hcEnt : acCer, its = r => itemsDe(r, f, hoy);
    // `oc`: el filtro no sale en la barra hasta que una barra del gráfico o el asistente lo ponen.
    const fMod = { k: 'mod', t: 'Módulo', de: r => r.mod, rot: modLargo }, fSub = { k: 'sub', t: 'Subproyecto', de: r => mv ? r.sub : hc ? r.subproyecto : r.subpry, rot: subLab }, fEta = { k: 'etapa', t: LUGAR, de: r => mv ? r.etapa : r.eta, rot: rotEta };
    const fArr = { k: 'arr', t: 'Arranque', oc: tab !== 'cer', de: r => hc ? r.e_arranque : r.estado_arranque, rot: frase }, fDos = { k: 'dos', t: 'Dossier', oc: true, de: r => r.dos, orden: Object.keys(DOSN), rot: x => DOSN[x] || frase(x) };
    const fK = { k: 'k', t: tab === 'dos' ? 'Paso' : 'Estado', fijo: EST[tab], test: (r, x) => ((EST[tab] || []).find(e => e[0] === x) || [0, 0, si])[2](r) };
    const fPla = { k: 'plazo', t: 'Vence', fijo: PLAZOS, test: (r, x) => !listo(r) && plazoDe(r.falta) === x };
    const fCampo = { k: 'campo', t: tab === 'pen' ? 'Tipo' : 'Disciplina', fijo: (CAMPOS[tab] || []).slice(0, -1), test: (r, x) => r[x] > 0 };
    const fDias = (k, t, de) => ({ k, t, oc: true, fijo: ESPERA, test: (r, x) => { const b = ESPERA.find(o => o[0] === x); return !!b && de(r) != null && de(r) >= b[2] && de(r) <= b[3]; } });
    const deI = x => ({ ...x, test: r => its(r).length > 0 });   // la fila queda si algún pendiente suyo cumple todos los filtros a la vez
    const abreF = tipo => r => `class="clic" ${abre(r.i, tipo)}`, quien = r => [...new Set(its(r).map(p => p[4] || SINR))].join(', '), w = mv ? diasV(c) : 0;
    const d = {
      hc1: () => ({ cosa: 'HC1', titulo: 'Qué HC1 entregar primero', filas: D.urg.hc1, cols: [N.sis, N.eta, N.prog, N.estH, deFac ? K.cert : N.dos, K.pdt], busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fSub, fEta, fK, fPla, fArr, fDos] }),
      ac1: () => ({ cosa: 'AC1', titulo: 'Qué AC1 cerrar primero', filas: D.urg.ac1, cols: [N.sub, N.eta, N.progA, N.estA, ...(deFac ? [N.pre] : [])], busca: r => r._q, fila: abreF('ac1'), filtros: [fMod, fSub, fEta, fK, fPla, fArr, { k: 'est', t: 'Estatus AC1', oc: true, de: r => r.estatus, rot: frase }] }),
      dos: () => ({ cosa: 'dossieres', titulo: 'Qué dossieres mover primero', filas: D.urg.dos, cols: [N.sis, N.eta, N.paso, N.dias, N.resp], busca: r => r._qd, fila: abreF('hc1'),
        filtros: [fMod, fSub, fEta, fK, { k: 'resp', t: 'Responsable', de: r => r.resp, rot: persona }, fArr, fDos, fDias('espera', 'Desde el envío', r => r.denv), fDias('sinenv', 'Arrancado sin enviar', r => r.dsin)] }),
      pen: () => ({ cosa: 'HC1 con pendientes', titulo: 'Qué HC1 tienen pendientes', filas: D.conPen, busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fEta, deI({ k: 'emp', t: 'Quién lo cierra', items: true }), deI(fCampo), deI(fPla), { ...fSub, oc: true }, fArr], vacio: 'Sin pendientes abiertos con este filtro',
        cols: [N.sis, N.eta, { k: 'emp', t: 'Quién lo cierra', val: quien, html: r => h(quien(r)) || '—' }, { k: 'pa', t: 'Tipo A', n: 1, val: r => its(r).filter(ITEM.pa).length, html: r => cero(its(r).filter(ITEM.pa).length) },
          { k: 'nven', t: 'Vencidos', n: 1, val: r => its(r).filter(p => p[6]).length, html: r => { const n = its(r).filter(p => p[6]).length; return n ? `<b class="mal">${num(n)}</b>` : '·'; } }, { k: 'total_pend_abiertos', t: 'Pendientes', n: 1, val: r => its(r).length, html: r => `<b>${num(its(r).length)}</b>` }] }),
      cer: () => ({ cosa: 'HC1 con certificados pendientes', titulo: 'Qué HC1 esperan certificados', filas: D.conCer, cols: [N.sis, N.eta, N.prog, nCol('cert_electrica', 'Eléctrica'), nCol('cert_instr', 'Instrum.'), K.certT], busca: r => r._q, fila: abreF('hc1'), filtros: [fMod, fEta, fArr, fCampo, fPla, { ...fSub, oc: true }], vacio: 'Sin certificados pendientes con este filtro' }),
      cambios: () => ({ cosa: 'movimientos', titulo: 'Qué se movió, uno a uno', filas: w ? entre(D, masDias(hoy, -w), hoy) : D.mov, cols: [N.sisM, N.eta, N.mov, N.fecM], busca: r => r._q, fila: r => r.tipo ? `class="clic" ${abre(r.r.i, r.tipo)}` : '', antes: periodo(c), mini: periodo(c),
        filtros: [fMod, fEta, { k: 'mov', t: 'Movimiento', fijo: (w ? cats(D).map(x => x[0]) : D.cmb.mv.map(m => m.t)).map(t => [t, t]), test: (r, x) => r.mov === x }, { ...fSub, oc: true }], orden: ['fecha', -1], vacio: 'Nada se movió con este filtro' }),
    }[tab]();
    Object.assign(d, { id, icono: 'lista', por: 8, sinBarra: true }); d.cols = d.cols.map(x => x === N.eta ? { ...x, t: LUGAR } : x);
    d.filtros.forEach(x => { if (x.de) x.test = (r, v) => x.de(r) === v; });
    // Cada lista ofrece solo los valores que quedan con los demás filtros puestos (así Subproyecto depende de Módulo).
    d.filtros.forEach(x => {
      if (x.fijo) { x.ops = x.fijo.map(o => [o[0], o[1]]); x.nombre = v => (x.fijo.find(o => o[0] === v) || [v, v])[1]; x.oculto = !!x.oc; return; }
      const vals = [...new Set(x.items ? filtrar(c.v, d, DE_ITEM).flatMap(r => itemsDe(r, f, hoy, [x.k]).map(p => p[4] || SINR)) : filtrar(c.v, d, [x.k]).map(x.de).filter(v => v != null && v !== ''))].sort(x.orden ? enOrden(x.orden) : natural);
      x.ops = vals.map(v => [v, x.rot ? x.rot(v) : v]); x.nombre = x.rot || (v => v); x.oculto = !!x.oc || !vals.length;
    });
    // Si el orden lo pide una columna que la tabla no muestra (lo hace el asistente), esa columna se agrega al final.
    const e = estadoTabla(c.v, id);
    if (e.col && !mv && !d.cols.some(x => x.k === e.col)) { const x = [...(colsDe(tab) || []), ...(hc ? COLS.dos : []), K.prog, K.sc, ...NUMS.map(k => nCol(k, NOMN[k]))].find(o => o.k === e.col); if (x) d.cols = [...d.cols, x]; }
    return d;
  }
  // Lo que necesita una pestaña para calcular: su tabla, sus filtros puestos, `F(...salvo)`, las filas que deja el filtro, y `clic(clave)`, el filtro que pone cada barra.
  function ver(c, tab) { const d = def(c, tab), f = estadoTabla(c.v, d.id).f; return { c, D: c.D, hoy: c.D.today, tab, T: d.id, d, f, F: (...salvo) => filtrar(c.v, d, salvo), clic: k => v => ({ sel: String(f[k] ?? '') === String(v), attr: filtra(d.id, k, v) }) }; }
  function ordenadas(v, d) { const e = estadoTabla(v, d.id), [k, dir] = e.col ? [e.col, e.dir] : d.orden || [null, 1], col = d.cols.find(x => x.k === k && x.val), fs = filtrar(v, d); return col ? ordenar(fs, col.val, dir) : fs; }
  // Cifra que pone un filtro al pulsarla; se calcula sin ese filtro, para que siga diciendo lo mismo cuando está puesto.
  const kpi = (V, titulo, icono, [k, v], de, filas = V.F(k)) => { const [n, sufijo, pie] = de(filas); return cifra({ titulo, icono, valor: num(n), sufijo, pie: `<span>${h(pie)}</span>`, ...V.clic(k)(v) }); };
  const tarjetaCurva = (V, titulo, ancho = 'c7') => { const [[nA, fA], [nB, fB]] = MESV[V.tab].s, x = V.F();
    return tarjeta({ ancho, titulo, icono: 'grafico', extra: `${ley(['gris', nA], ['on', nB])}${zoom(V.c)}`, cuerpo: curva(V.c, [[nA, 'gris', x.map(r => r[fA])], [nB, '', x.map(r => r[fB])]], V.D.today, V.tab) }); };

  // --- Pestañas -----------------------------------------------------------------------
  // HC1 y AC1 responden lo mismo: qué falta, dónde, para cuándo y si se va al ritmo.
  function certificados(V) {
    const ac = V.tab === 'ac1', N1 = ac ? 'AC1' : 'HC1', ok = ac ? acCer : hcEnt, arr = ac ? acArr : hcArr, abre1 = ac ? 'abiertos' : 'por entregar', no = r => !ok(r), en = p => r => no(r) && plazoDe(r.falta) === p, n = (rs, t) => rs.filter(t).length;
    const x = V.F(), pre = V.F('etapa').filter(r => r.preq > r.pok), pok = suma(x, r => r.pok), preq = suma(x, r => r.preq);
    const cuarta = !ac ? cifra({ titulo: 'Entregados en este corte', icono: 'visto', valor: num(V.D.mov.filter(m => m.mov === 'HC1 entregados' && x.includes(m.r)).length), pie: `<span>Desde el ${h(fechaCorta(V.D.cmb.fecha))}</span>` })
      : deFac ? cifra({ titulo: 'Certificados pre/com abiertos', icono: 'lista', valor: num(preq - pok), sufijo: `de ${num(preq)}`, pie: `<span>${porc(pok, preq, 1)} cerrado en SmartCompletions</span>` })
        : cifra({ titulo: 'Cerrados en este corte', icono: 'visto', valor: num(V.D.mov.filter(m => m.mov === 'AC1 cerrados' && x.includes(m.r)).length), pie: `<span>Desde el ${h(fechaCorta(V.D.cmb.fecha))}</span>` });
    return `<div class="c12 mosaico cuatro">
        ${kpi(V, `${N1} ${abre1}`, 'doc', ['k', 'falta'], rs => [n(rs, no), `de ${num(rs.length)}`, `${porc(n(rs, ok), rs.length)} ${ac ? 'cerrado' : 'entregado'}`])}
        ${ac ? kpi(V, 'AC1 vencidos', 'alerta', ['plazo', 'venc'], rs => [n(rs, en('venc')), '', `${num(n(rs, r => no(r) && arr(r)))} abiertos en equipos ya arrancados`]) : kpi(V, 'Arrancados sin HC1', 'alerta', ['k', 'arrsin'], rs => [n(rs, r => no(r) && arr(r)), '', 'Ya operan y falta el certificado'])}
        ${kpi(V, 'Vencen en 30 días', 'calendario', ['plazo', 'p30'], rs => [n(rs, en('p30')), '', n(rs, en('sin')) ? `${num(n(rs, en('sin')))} no tienen fecha` : !n(rs, en('venc')) ? 'Ninguno está vencido' : `${num(n(rs, en('venc')))} ya se pasaron de fecha`])}
        ${cuarta}
      </div>
      ${tarjeta({ ancho: 'c7', titulo: `Dónde faltan ${N1}`, icono: 'ruta', extra: ley(['acento', 'Ya arrancó'], ['on', 'Sin arrancar']), cuerpo: partidas(porGrupo(V.F('etapa').filter(no), r => r.eta, [arr, si], rotEta), ['acento', ''], ['ya arrancados', 'sin arrancar'], { clic: V.clic('etapa'), vacio: 'Nada pendiente con este filtro' }) })}
      ${tarjeta({ ancho: 'c5', titulo: 'Avance por subproyecto', icono: 'barras', cuerpo: avance(V.F('sub'), r => ac ? r.subpry : r.subproyecto, ok, subLab, V.clic('sub')) })}
      ${tarjeta({ ancho: 'c5', titulo: 'Cuándo vence lo que falta', icono: 'calendario', cuerpo: vencimientos(V.F('plazo').filter(no).map(r => [r.falta, false, 1]), V.clic('plazo'), `${N1} ${abre1}`, 'Nada pendiente con este filtro') })}
      ${tarjetaCurva(V, ac ? 'Programado contra cerrado' : 'Programado contra arrancado')}
      ${ac && deFac ? tarjeta({ titulo: 'Certificados pre/com por cerrar', icono: 'lista', cuerpo: partidas(porGrupo(pre, r => r.eta, [si], rotEta, r => r.preq - r.pok), [''], ['por cerrar'], { clic: V.clic('etapa'), n: 6, vacio: 'Sin certificados pre/com abiertos' }) }) : ''}`;
  }

  function dos(V) {
    const sinE = r => hcArr(r) && dosPen(r), abiertos = r => dosDev(r) || dosEnv(r) || sinE(r), viejo = (rs, k, t, no) => { const m = rs.map(r => r[k]).filter(v => v != null); return m.length ? `Hasta ${plural(Math.max(...m), 'día', 'días')} ${t}` : no; };
    const tres = [dosDev, dosEnv, sinE], tp = ['acento', '', 'gris'], nm = ['devueltos', 'en revisión', 'sin enviar'], L3 = ley(['acento', 'Devuelto'], ['on', 'En revisión'], ['gris', 'Arrancó y no se envió']), pasos = V.F('k', 'dos');
    const PASOS = [['penno', 'Sin arrancar', 'gris'], ['arrpen', 'Arrancó y no se envió', 'gris'], ['env', 'En revisión en CIT', ''], ['dev', 'Devuelto', 'acento'], ['ap', 'Aprobado', '']];
    const dias = (k, de, partes, tipos, noms) => { const rs = V.F(k); return partidas(ESPERA.map(([v, t, a, b]) => { const x = rs.filter(r => de(r) != null && de(r) >= a && de(r) <= b); return { k: v, etiqueta: t, vals: partes.map(p => x.filter(p).length) }; }).filter(total), tipos, noms, { clic: V.clic(k), vacio: 'Ninguno con este filtro' }); };
    return `<div class="c12 mosaico cuatro">
        ${kpi(V, 'Dossieres devueltos', 'alerta', ['k', 'dev'], rs => { const x = rs.filter(dosDev); return [x.length, '', viejo(x, 'denv', 'desde el envío', 'Ninguno por corregir')]; })}
        ${kpi(V, 'En revisión en CIT', 'reloj', ['k', 'env'], rs => { const x = rs.filter(dosEnv); return [x.length, '', viejo(x, 'denv', 'en espera', 'Ninguno en espera')]; })}
        ${kpi(V, 'Arrancados sin enviar', 'subir', ['k', 'arrpen'], rs => { const x = rs.filter(sinE); return [x.length, '', viejo(x, 'dsin', 'desde el arranque', 'Todos enviados')]; })}
        ${kpi(V, 'Aprobados', 'visto', ['k', 'ap'], rs => { const a = rs.filter(dosAp).length, ar = rs.filter(hcArr).length; return [a, `de ${num(ar)}`, `${porc(a, ar)} de los HC1 arrancados`]; })}
      </div>
      ${tarjeta({ ancho: 'c5', titulo: 'En qué paso se quedan', icono: 'ruta', cuerpo: pasos.length ? barras(PASOS.map(([k, t, tipo]) => { const m = pasos.filter(EST.dos.find(e => e[0] === k)[2]).length; return { etiqueta: t, valor: m, tipo, texto: num(m), tip: `${t}: ${num(m)} de ${num(pasos.length)} HC1`, ...V.clic('k')(k) }; })) : nada() })}
      ${tarjeta({ ancho: 'c7', titulo: 'Quién los tiene', icono: 'usuario', extra: L3, cuerpo: partidas(porGrupo(V.F('resp').filter(abiertos), r => r.resp, tres, persona), tp, nm, { clic: V.clic('resp'), n: 6, otros: 'responsables', vacio: 'Nada abierto con este filtro' }) })}
      ${tarjeta({ ancho: 'c7', titulo: 'Qué clúster tiene más por resolver', icono: 'lista', extra: L3, cuerpo: partidas(porGrupo(V.F('etapa').filter(abiertos), r => r.eta, tres, rotEta), tp, nm, { clic: V.clic('etapa'), n: 12, vacio: 'Nada abierto con este filtro' }) })}
      <div class="c5 dz-col">${tarjeta({ ancho: '', titulo: 'Días desde el envío a CIT', icono: 'reloj', extra: ley(['acento', 'Devuelto'], ['on', 'En revisión']), cuerpo: dias('espera', r => r.denv, [dosDev, dosEnv], ['acento', ''], ['devueltos', 'en revisión']) })}
      ${tarjeta({ ancho: '', titulo: 'Días arrancado sin enviar', icono: 'subir', cuerpo: dias('sinenv', r => r.dsin, [si], ['gris'], ['sin enviar']) })}</div>
      ${tarjetaCurva(V, 'Enviado contra aprobado', 'c12')}`;
  }

  function pen(V) {
    const its = (...s) => V.F(...DE_ITEM, ...s).flatMap(r => itemsDe(r, V.f, V.hoy, s).map(p => ({ r, p }))), A = o => ITEM.pa(o.p), tp = ['acento', ''], nm = ['tipo A', 'tipo B'], L2 = ley(['acento', 'Tipo A'], ['on', 'Tipo B']), vacio = 'Sin pendientes con este filtro';
    const x = its(), n = (xs, t) => xs.filter(t).length, en = p => o => plazoI(o.p, V.hoy) === p, disc = its('campo'), DI = CAMPOS.pen.slice(2, 6).map(([k, t]) => { const y = disc.filter(o => ITEM[k](o.p)); return { k, etiqueta: t, vals: [n(y, A), n(y, o => !A(o))] }; }).filter(total).sort((a, b) => total(b) - total(a));
    return `<div class="c12 mosaico cuatro">
        ${cifra({ titulo: 'Pendientes abiertos', icono: 'lista', valor: num(x.length), pie: `<span>En ${num(new Set(x.map(o => o.r)).size)} HC1</span>` })}
        ${kpi(V, 'Vencidos', 'alerta', ['plazo', 'venc'], xs => [n(xs, en('venc')), '', 'Pasados de su fecha de cierre'], its('plazo'))}
        ${kpi(V, 'Vencen en 30 días', 'calendario', ['plazo', 'p30'], xs => [n(xs, en('p30')), '', n(xs, en('sin')) ? `${num(n(xs, en('sin')))} no tienen fecha` : 'Todos tienen fecha'], its('plazo'))}
        ${kpi(V, 'Tipo A', 'candado', ['campo', 'pa'], xs => [n(xs, A), `de ${num(xs.length)}`, 'Los demás son tipo B'], disc)}
      </div>
      ${tarjeta({ ancho: 'c7', titulo: 'Dónde están', icono: 'ruta', extra: L2, cuerpo: partidas(porGrupo(its('etapa'), o => o.r.eta, [A, si], rotEta), tp, nm, { clic: V.clic('etapa'), n: 7, vacio }) })}
      ${tarjeta({ ancho: 'c5', titulo: 'Quién los cierra', icono: 'usuario', extra: L2, cuerpo: partidas(porGrupo(its('emp'), o => o.p[4] || SINR, [A, si]), tp, nm, { clic: V.clic('emp'), n: 7, otros: 'responsables', vacio }) })}
      ${tarjeta({ ancho: 'c7', titulo: 'Cuándo vencen', icono: 'calendario', cuerpo: vencimientos(its('plazo').map(o => [esF(o.p[5]) ? diasEntre(V.hoy, o.p[5]) : null, o.p[6], 1]), V.clic('plazo'), 'pendientes', vacio) })}
      ${tarjeta({ ancho: 'c5', titulo: 'De qué disciplina son', icono: 'llave', extra: L2, cuerpo: partidas(DI, tp, nm, { clic: V.clic('campo'), vacio }) })}`;
  }

  function cer(V) {
    const { f } = V, q = r => f.campo ? r[f.campo] : r.total_cert_pendientes, x = V.F(), s = rs => suma(rs, q), base = V.F('campo'), vacio = 'Sin certificados pendientes con este filtro', mas = [...x].sort((a, b) => q(b) - q(a))[0], listo = r => !hcEnt(r) && plazoDe(r.falta) === 'p30';
    const DI = CAMPOS.cer.slice(0, 3).map(([k, t]) => ({ k, etiqueta: t, vals: [suma(base, r => r[k])] })).filter(total).sort((a, b) => total(b) - total(a));
    return `<div class="c12 mosaico cuatro">
        ${cifra({ titulo: 'Certificados pendientes', icono: 'doc', valor: num(s(x)), pie: `<span>En ${num(x.length)} HC1</span>` })}
        ${kpi(V, 'En HC1 ya arrancados', 'alerta', ['arr', 'ARRANCADO'], rs => { const y = rs.filter(hcArr); return [s(y), '', `En ${num(y.length)} HC1`]; })}
        ${kpi(V, 'En HC1 que vencen en 30 días', 'calendario', ['plazo', 'p30'], rs => { const y = rs.filter(listo); return [s(y), '', `En ${num(y.length)} HC1 sin entregar`]; })}
        ${cifra({ titulo: 'El HC1 con más pendientes', icono: 'ruta', valor: mas ? num(q(mas)) : '—', pie: mas ? `<span>En ${h(rotEta(mas.eta))} · ${h(modLargo(mas.mod))}</span>` : '', attr: mas ? abre(mas.i, 'hc1') : '' })}
      </div>
      ${tarjeta({ ancho: 'c7', titulo: 'Dónde faltan certificados', icono: 'ruta', extra: ley(['acento', 'HC1 ya arrancado'], ['on', 'HC1 sin arrancar']), cuerpo: partidas(porGrupo(V.F('etapa'), r => r.eta, [hcArr, si], rotEta, q), ['acento', ''], ['en HC1 ya arrancados', 'en HC1 sin arrancar'], { clic: V.clic('etapa'), n: 12, vacio }) })}
      <div class="c5 dz-col">${tarjeta({ ancho: '', titulo: 'De qué disciplina son', icono: 'llave', cuerpo: partidas(DI, [''], ['certificados'], { clic: V.clic('campo'), vacio }) })}
      ${tarjeta({ ancho: '', titulo: 'Cuándo vence el HC1 que los espera', icono: 'calendario', cuerpo: vencimientos(V.F('plazo').filter(r => !hcEnt(r)).map(r => [r.falta, false, q(r)]), V.clic('plazo'), 'certificados', 'Ninguno en HC1 sin entregar') })}</div>`;
  }

  // Qué cambió: desde el corte anterior o en los últimos 7, 14 o 30 días.
  function cambios(V) {
    const { c, D, d, f, hoy } = V, w = diasV(c), x = V.F('mov'), todos = d.filtros.find(o => o.k === 'mov').ops.map(o => o[0]), cuenta = (rs, t) => rs.filter(r => r.mov === t).length, malo = t => /devuel|volvi/i.test(t), corto = t => t.replace(/ a CIT$| CIT$/, ''), vacio = 'Nada se movió con este filtro';
    const atras = z => filtrar(c.v, { ...d, filas: entre(D, masDias(hoy, -w * (z + 1)), masDias(hoy, -w * z)) }, ['mov']), prev = w ? atras(1) : [];
    const quiere = w ? [cfg.cmp[0], 'AC1 cerrados', 'Dossieres enviados a CIT', 'Dossieres devueltos'] : ['HC1 entregados', 'AC1 cerrados', D.sinDos ? 'HC1 arrancados' : 'Dossieres enviados a CIT', 'Volvieron a pendiente'];
    const PIE = { 'HC1 entregados': 'Pasaron a entregado', 'AC1 cerrados': 'Pasaron a cerrado', 'HC1 arrancados': 'Pasaron a arrancado', 'Dossieres enviados a CIT': 'Quedaron en manos de CIT', 'Volvieron a pendiente': 'Estaban listos y ya no' };
    const ord = [...todos].sort((a, b) => cuenta(x, b) - cuenta(x, a) || cuenta(prev, b) - cuenta(prev, a)), tope1 = Math.max(1, ...todos.flatMap(t => [cuenta(x, t), cuenta(prev, t)])) * 1.1;
    const mueve = x.length || prev.length ? barras(ord.map(t => { const n = cuenta(x, t), p = cuenta(prev, t); return { etiqueta: corto(t), valor: n, ...(w ? { antes: p } : {}), texto: num(n), tipo: malo(t) ? 'acento' : '', tip: `${t}: ${num(n)}${w ? ` · ${num(p)} en los ${w} días anteriores` : ''}`, ...(n || p ? V.clic('mov')(t) : {}) }; }), { max: tope1 }) : nada(vacio);
    // Las últimas diez ventanas del mismo largo; la de ahora va en negro.
    const ritmo = () => { const vs = Array.from({ length: 10 }, (_, j) => ({ fin: masDias(hoy, -w * (9 - j)), n: atras(9 - j).filter(r => !f.mov || r.mov === f.mov).length })), t = Math.max(...vs.map(v => v.n)), paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(p => t / p <= 5) || 1000, tope = Math.max(paso, Math.ceil(t / paso) * paso);
      return t ? series(vs.map((v, j) => ({ etiqueta: fechaCorta(v.fin).replace(/ \d{4}$/, ''), valor: v.n, tipo: j === 9 ? '' : 'gris', tip: `${fechaCorta(masDias(v.fin, 1 - w))} a ${fechaCorta(v.fin)}: ${num(v.n)}` })), { tope, ticks: Array.from({ length: tope / paso + 1 }, (_, i) => i * paso) }) : nada(vacio); };
    const fila = ([t, a, b, bueno, pri, uni]) => { const dif = b - a, cambia = Math.abs(dif) > 1e-9, val = n => uni ? `${num(n, 1)} %` : num(Math.round(n));
      return `<tr class="${pri ? 'pri' : ''}"><th>${h(t)}</th><td class="n">${val(a)}</td><td class="n">${val(b)}</td><td class="n">${cambia ? `<b class="${dif * bueno > 0 ? '' : 'dz-mal'}">${dif > 0 ? '+' : '−'}${uni ? num(Math.abs(dif), 1) : num(Math.abs(Math.round(dif)))}</b>` : '='}</td></tr>`; };
    const que = ancho => tarjeta({ ancho, titulo: 'Qué se movió', icono: 'reinicio', extra: w ? ley(['on', `Últimos ${w} días`], ['gris', 'Los anteriores']) : '', cuerpo: mueve });
    const donde = (ancho, n) => tarjeta({ ancho, titulo: 'Dónde se movió', icono: 'ruta', cuerpo: partidas(porGrupo(V.F('etapa').filter(r => r.etapa), r => r.etapa, [r => malo(r.mov), si], rotEta), ['acento', ''], ['para atender', 'de avance'], { clic: V.clic('etapa'), n, vacio }) });
    return `<div class="c12 mosaico cuatro">${quiere.filter(t => todos.includes(t)).map(t => kpi(V, corto(t), malo(t) ? 'alerta' : t.includes('envi') ? 'subir' : 'visto', ['mov', t], rs => [cuenta(rs, t), '', w ? `${num(cuenta(prev, t))} en los ${w} días anteriores` : PIE[t] || ''])).join('')}</div>
      ${w ? `${que('c6')}${donde('c6', 5)}${tarjeta({ titulo: 'Cómo viene el ritmo', icono: 'barras', extra: `<span class="eti">${h(f.mov ? corto(f.mov) : 'Todos los movimientos')} cada ${w} días</span>`, cuerpo: ritmo() })}`
    : `<div class="c6 dz-col">${que('')}${donde('', 4)}</div>${tarjeta({ ancho: 'c6', titulo: 'Totales de un corte al otro', icono: 'tabla', extra: `<span class="eti">${f.mod ? h(modLargo(f.mod)) : 'Todo el tablero'}</span>`,
      cuerpo: `<div class="rollo"><table class="tabla dz-comp"><thead><tr><th></th><th class="n">${h(fechaCorta(D.cmb.fecha))}</th><th class="n">${h(fechaCorta(hoy))}</th><th class="n">Cambio</th></tr></thead><tbody>${(f.mod ? D.cmb.filasDe(f.mod) : D.cmb.filas).map(fila).join('')}</tbody></table></div>` })}`}`;
  }

  // --- Pantalla -------------------------------------------------------------------------
  const CUERPO = { hc1: certificados, ac1: certificados, dos, pen, cer, cambios };
  function vista(c) {
    const D = c.D, G = D.G, tab = tabDe(c), V = ver(c, tab);
    const tabs = [['hc1', 'HC1', num(D.hc1.length)], ['ac1', 'AC1', num(D.ac1.length)], ...(D.sinDos ? [] : [['dos', 'Dossieres', num(G.ar)]]), ['pen', 'Pendientes', num(G.pen)], ['cer', 'Certificados', num(G.cp)], ['cambios', 'Qué cambió']];
    return `${pestanas('tab', tab, tabs)}${barraFiltros(c.v, V.d)}<div class="bento">${CUERPO[tab](V)}${tarjetaTabla(c.v, V.d)}</div>`;
  }

  // --- Ventanas -------------------------------------------------------------------------
  // Listas que abre un clic en la curva o una respuesta del asistente. El identificador es «tipo|variante|datos…» y la lista se calcula con los filtros puestos.
  const LISTAS = {
    mes: (c, [v, m]) => { if (!MESV[v]) return null; const rs = ver(c, v).F(); return { titulo: `${MESV[v].t} · ${mesCorto(m)}`, vars: MESV[v].s.map(([n, k]) => [n, rs.filter(r => String(r[k] || '').startsWith(m)), v]) }; },
    ven: (c, e) => { const k = e.join('|'); return { titulo: `Vencimiento AC1 · ${frase(k)}`, vars: [['AC1', ver(c, 'ac1').F().filter(r => r.venc === k), 'ac1']] }; },
    presp: (c, p) => { const k = p.join('|'); return { titulo: `Pendientes de ${k}`, vars: [['HC1', ver(c, 'pen').F().filter(r => r.pl.some(o => (o[4] || SINR) === k)), 'pen']] }; },
    mv: (c, [i]) => { const m = c.D.cmb.mv[+i]; return m && { titulo: `${m.t} desde el corte del ${fechaCorta(c.D.cmb.fecha)}`, sub: m.tip, vars: m.vars }; },
  };
  function lista(id, c) {
    const [tipoL, v, ...datosL] = String(id).split('|'), r = LISTAS[tipoL] && LISTAS[tipoL](c, datosL);
    if (!r) return '';
    const vi = Math.max(0, Math.min(+v || 0, r.vars.length - 1)), [, todas, tipo] = r.vars[vi], cols = colsDe(tipo), o = c.e.lo && c.e.lo.id === id ? c.e.lo : null, col = o && cols.find(x => x.k === o.col && x.val);
    const filas = (col ? ordenar(todas, col.val, o.dir) : todas).slice(0, 1000), abreT = tipo === 'ph' || tipo === 'pa' ? '' : tipo === 'ac1' ? 'ac1' : 'hc1';
    const cab = cols.map(x => { const on = !!col && x.k === o.col;
      return `<th class="${x.n ? 'n' : ''}"${on ? ` aria-sort="${o.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button class="ord${on ? ' on' : ''}${on && o.dir < 0 ? ' baja' : ''}" data-a="lord" data-id="${h(id)}" data-c="${h(x.k)}" data-d="${on ? -o.dir : 1}">${h(x.t)}${ico('abajo')}</button></th>`; }).join('');
    return { clase: 'ancha', html: dialogo({ titulo: r.titulo, sub: `${plural(todas.length, 'registro', 'registros')}${todas.length > filas.length ? ` · se muestran los primeros ${num(filas.length)}` : ''}${r.sub ? ` · ${r.sub}` : ''}`,
      insignias: r.vars.length > 1 ? r.vars.map(([n, fs], i) => `<button class="chip" aria-pressed="${i === vi}" ${abre([tipoL, i, ...datosL].join('|'), 'l')}>${h(n)} · ${num(fs.length)}</button>`).join('') : '',
      cuerpo: filas.length ? `<div class="rollo"><table class="tabla tg"><thead><tr>${cab}</tr></thead><tbody>${filas.map(f => `<tr${abreT ? ` class="clic" ${abreR(f, abreT, id)}` : ''}>${cols.map(x => `<td class="${x.n ? 'n' : ''}${x.clase ? ` ${x.clase}` : ''}">${x.html(f, id)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        : '<p class="nada-g corta">Sin registros</p>' }) };
  }

  const v = x => x == null || x === '' || x === 0 ? '' : h(x), f = x => esF(x) ? h(fechaCorta(x)) : v(x), n = x => x ? num(x) : '';
  const grupo = (t, pares) => { const cuerpo = datos(pares); return cuerpo.includes('<dt>') ? `<section class="fd-g"><h3>${t}</h3>${cuerpo}</section>` : ''; };
  const volver = de => de ? `<button class="btn mini" ${abre(de, 'l')}>${ico('atras')}Lista</button>` : '';
  function fichaHC1(r, de) {
    const pasos = [['Programado HC1', r.f_prog_hc1], ['Arranque', r.f_arranque], ['Firma OPS', r.firma_ops], ['Envío a CIT', r.fecha_envio_cit], ['Aprobación CIT', r.fecha_aprob_cit]];
    return dialogo({ titulo: `HC1 · ${r.id_hc1 || r.rspa || '—'}`, sub: [r.mod, r.subproyecto, r.sistema].filter(Boolean).join(' · '), insignias: `${volver(de)}${pArr(r.e_arranque)}${pEnt(r)}${r.estatus_entrega_dossier ? pDos(r) : ''}`, cuerpo: `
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
    return dialogo({ titulo: `AC1 · ${r.id_certificado || r.subsistema || '—'}`, sub: [r.mod, r.subpry, r.subsistema].filter(Boolean).join(' · '), insignias: `${volver(de)}${pArr(r.estado_arranque)}${pEst(r)}${pVen(r.vencimiento_ac1)}`, cuerpo: `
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
    // Período de «Qué cambió»: desde el corte anterior o los últimos días.
    per: (d, c) => { c.e.tab = +d.w ? 'cmp' : 'cambios'; if (+d.w) c.e.win = d.w; c.pintar(); },
    // Ordena la lista que está abierta en la ventana, no la tabla de la pestaña.
    lord: (d, c) => { c.e.lo = { id: d.id, col: d.c, dir: +d.d || 1 }; const r = lista(d.id, c); if (r) c.dialogo(r.html, r.clase); },
    csv: (d, c) => {
      const tab = tabDe(c), cols = csvDe(tab);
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
