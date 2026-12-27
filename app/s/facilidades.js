// Control de Dossieres · Facilidades y Estaciones. Es el mismo tablero de Exteriores (dossieres.js) con otros datos.
// Inventario de funciones que cumple: inventario/11_dossieres_facilidades.md (su última sección lista las diferencias).
import { crear } from './dossieres.js';

const M = crear({
  clave: 'facilidades', T: 'fac',
  // El tercer indicador global es el de certificados pre/com de SmartCompletions (DATA.cert) y lleva a AC1.
  tercero: 'cert', fuente: 'BD General · CSE · PAD2 y Facilidades', alcance: 'HC1 por sistema · AC1 por subsistema · certificados y pendientes de SmartCompletions · Estación Centauros EP1 · PAD Mito 2 · PAD 3 · PAD 2',
  // La tabla de HC1 cambia Dossier, fecha de arranque y responsable por certificados pendientes, fecha programada y cierre en SC.
  hc1: ['hc', 'sis', 'eta', 'arr', 'ent', 'cert', 'pdt', 'prog', 'sc'],
  csv: [['Cert. pend.', r => r.total_cert_pendientes], ['Pdtes', r => r.total_pend_abiertos], ['F. prog. HC1', r => r.f_prog_hc1], ['F. cierre SC', r => r.firma_ops]],
  // La primera categoría de la Comparativa mira la firma de OPS, no el arranque.
  cmp: ['HC1 cerrados en SC', 'firma_ops'],
});
export const estilos = true;
export const { cargar, vista, cabecera, ficha, acciones } = M;
