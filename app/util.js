// Utilidades compartidas. Todo texto que llega del servidor pasa por h() antes de entrar al HTML.
export const $ = (s, r = document) => r.querySelector(s);
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Un formateador por número de decimales, creado una vez: toLocaleString en cada celda era lo más lento con muchas filas.
const NF = {};
export const num = (n, d = 0) => n == null ? '—' : (NF[d] || (NF[d] = new Intl.NumberFormat('de-DE', { maximumFractionDigits: d }))).format(Number(n));
export const usd = n => n == null ? '—' : 'USD ' + num(n);
export const pct = x => (Math.max(0, Math.min(1, x)) * 100).toFixed(2) + '%';
export const mayus = s => s ? s[0].toUpperCase() + s.slice(1) : '';
// Nombre de la compra, sacado de la solicitud: completo para la miga y solo el objeto para el título.
export const asunto = k => mayus(String(k.solicitud || '').replace(/^solicitud\s+de\s+/i, '').replace(/\.\s*$/, ''));
export const objeto = k => asunto(k).split(/\s+de\s+(?:al\s+menos|m[ií]nimo|hasta)\b/i)[0] || 'Compra';

// El nombre de la empresa y el del sistema: aquí y en ningún otro lugar de la interfaz.
export const EMPRESA = 'Applus+ · Caño Sur Este', SISTEMA = 'ATIP CSE';
export const marca = `<div class="logo"><b>${SISTEMA}</b><small>${EMPRESA}</small></div>`;

// Iconos de línea, dibujados aquí para no cargar nada de fuera.
const ICONOS = {
  resumen: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  barras: '<path d="M5 20V11M12 20V4M19 20v-7M2 20h20"/>',
  lista: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  escudo: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  bajar: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  subir: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  alerta: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  copia: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  no: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
  rayo: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ojo: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  moneda: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1 1.800 3 2 3 .8 3 2-1.300 2-3 2c-1.400 0-2.500-.5-3-1.500M12 6v2M12 16v2"/>',
  ahorro: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  euro: '<path d="M18 7a6 6 0 1 0 0 10M5 10h9M5 14h9"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500h.01"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  eslabon: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  tabla: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>',
  reinicio: '<path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/>',
  visto: '<circle cx="12" cy="12" r="9"/><path d="M8 12.500l3 3 5-6"/>',
  distinto: '<path d="M5 9h14M5 15h14M16 5L8 19"/>',
  abajo: '<path d="M6 9l6 6 6-6"/>',
  arriba: '<path d="M6 15l6-6 6 6"/>',
  filtro: '<path d="M4 5h16l-6.5 7.5V19l-3-1.5v-5z"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
  foco: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>',
  buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  atras: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  grafico: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
  ruta: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.500"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  caja: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  llave: '<path d="M14.500 6.500a4 4 0 0 0 5 5L11 20a2.100 2.100 0 0 1-3-3z"/><path d="M14.500 6.500L17 4l3 3-2.500 2.500"/>',
  equipo: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.500 2.300 3.500 5.200"/>',
};
export const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

// Estados de una oferta: siempre icono, palabra y forma; nunca solo color.
export const ETIQ = { ELEGIBLE: 'Cumple el requisito', NO_CUMPLE: 'No cumple el requisito', INDETERMINADA: 'No se sabe si cumple', DUPLICADA: 'Duplicada' };
export const ICO_E = { ELEGIBLE: 'ok', NO_CUMPLE: 'no', INDETERMINADA: 'alerta', DUPLICADA: 'copia' };
const clase = s => String(s || '').replace(/[^\w-]/g, '');
export const insignia = (estado, extra = '') => `<span class="ins e-${clase(estado)}">${ico(ICO_E[estado])}${ETIQ[estado] || h(estado)}${extra}</span>`;
export const letra = (id, estado = '', extra = '') => `<span class="letra e-${clase(estado)} ${extra}">${h(id)}</span>`;
export const CAMPOS = [['potencia', 'Potencia', 'rayo'], ['precio', 'Precio', 'moneda'], ['entrega', 'Entrega', 'reloj'], ['garantia', 'Garantía', 'escudo']];
export const CARGOS = { ingenieria: 'Ingeniería', gerencia: 'Gerencia' };
// Quien registra cotizaciones y respuestas es «Usuario»: no es un área. El administrador no interviene en la aprobación.
export const NOMBRE_CARGO = { usuario: 'Usuario', ...CARGOS, admin: 'Administrador' };
export const avatar = (rol, clase = '') => `<span class="avatar r-${NOMBRE_CARGO[rol] ? rol : 'sistema'} ${clase}">${h((NOMBRE_CARGO[rol] || 'Sistema').slice(0, 2).toUpperCase())}</span>`;

// Lo que el cargo no puede hacer se ve, deshabilitado y con su motivo.
export const bloq = (texto, motivo, tip = '', clase = '') => `<span class="btn bloq ${clase}" aria-disabled="true"${tip ? ` data-tip="${h(tip)}"` : ''}>${ico('candado')}${h(texto)} · ${h(motivo)}</span>`;
// Una cotización registrada a mano no tiene documento que abrir; las demás, sí.
export const aMano = q => 'doc' in q && !q.doc;
// Muestra de color con su nombre. El código es el mismo en toda la herramienta:
// 'on' negro = listo · 'acento' naranja = falta algo · 'pend' rayado naranja = por decidir · 'gris' = otra parte del total · 'resto' = lo demás.
export const mu = (clase, texto) => `<span class="mu"><i class="${clase}"></i>${h(texto)}</span>`;
// Atributos de un elemento que, al pulsarlo, filtra una tabla de la misma pantalla.
export const filtra = (tabla, k, valor) => `data-a="tfil" data-t="${h(tabla)}" data-k="${h(k)}" data-val="${h(valor)}"`;
// Un dato que abre su documento con el lugar resaltado; lleva a la vista la marca de fuente.
export function fuente(o, campo, html, clase = '') {
  const d = o.campos[campo];
  if (d.falta) return `<span class="dato falta ${clase}" data-tip="${h(mayus(d.falta))}">${ico('alerta')}No indicada</span>`;
  return `<button class="dato fte ${clase}" data-a="fuente" data-o="${h(o.id)}" data-c="${campo}" data-doc="${d.doc}" data-tip="«${h(d.cita)}» · ${h(d.archivo)}:${d.linea}${campo === 'precio' && d.unidad !== 'USD' ? ' · ' + h(o.nota_precio) : ''}">${html}${ico('doc')}</button>`;
}
// Potencia declarada en otra unidad u otro régimen que el requisito: no se compara ni se convierte.
export const distinta = (d, m) => !d.falta && !!d.unidad && (d.unidad !== m.unidad || d.regimen !== m.regimen);
