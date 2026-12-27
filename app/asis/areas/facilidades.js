// Dossieres · Facilidades: lo mismo que Exteriores (dossieres.js) con sus datos y sus diferencias, que se leen de los propios datos
// (sin estatus de dossier, con certificados pre/com de SmartCompletions y con la firma de operaciones en la comparativa).
import { area } from './dossieres.js';

export default area({
  clave: 'facilidades', T: 'fac', nombre: 'Dossieres · Facilidades', corto: 'facilidades', sinonimos: ['dossieres facilidades', 'dossiers facilidades', 'certificados facilidades', 'certificacion facilidades', 'hc1 facilidades', 'ac1 facilidades', 'dossieres de estaciones', 'certificados de estaciones', 'pre com', 'precomisionamiento', 'smartcompletions'],
  ejemplos: ['¿Cuántos HC1 faltan en Facilidades?', '¿Qué AC1 siguen abiertos en PAD 3?', 'Certificados pre/com cerrados', 'Certificados pendientes por disciplina en Facilidades', '¿Qué le falta al PAD Mito 2?', 'Compare Exteriores con Facilidades'],
});
