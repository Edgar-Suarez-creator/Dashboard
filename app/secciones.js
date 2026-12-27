// El menú: ocho secciones. Las que reúnen varios tableros los muestran como pestañas al lado del título.
// Cada tablero es un módulo de `s/` (ver GUIA.md) y sabe de qué archivo publicado lee sus datos.
export const SECCIONES = [
  { clave: 'inicio', nombre: 'Inicio', icono: 'resumen', tableros: [{ clave: 'inicio', nombre: 'Inicio' }] },
  { clave: 'ruta', nombre: 'Ruta al arranque', corto: 'Ruta', icono: 'ruta', tableros: [{ clave: 'ruta', nombre: 'Ruta al arranque', href: 'Ruta_Arranque/Ejecutable/Dashboard_Ruta_Arranque.html' }] },
  { clave: 'planeacion', nombre: 'Planeación', icono: 'calendario', tableros: [
    { clave: 'taladro', nombre: 'Taladros', href: 'Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html' },
    { clave: 'panorama', nombre: 'Panorama 3 meses', href: 'Panorama_3_Meses/Ejecutable/Panorama_3_Meses.html' },
    { clave: 'estaciones', nombre: 'Estaciones', href: 'Timeline_Estaciones/Ejecutable/Timeline_Estaciones_Q3Q4_2026.html' }] },
  { clave: 'suministro', nombre: 'Suministro', icono: 'caja', tableros: [
    { clave: 'tracking', nombre: 'Tracking', href: 'Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html' },
    { clave: 'inventarios', nombre: 'Inventarios', href: 'Inventarios/Ejecutable/Dashboard_Inventarios.html' },
    { clave: 'preservacion', nombre: 'Preservación', href: 'Dashboard_Preservaci%C3%B3n/Ejecutable/Dashboard_Preservacion.html' }] },
  { clave: 'asistencias', nombre: 'Asistencias', icono: 'llave', tableros: [{ clave: 'asistencias', nombre: 'Asistencias técnicas', href: 'Asistencias_Tecnicas/Ejecutable/Dashboard_Asistencias_Tecnicas.html' }] },
  { clave: 'certificacion', nombre: 'Certificación', icono: 'visto', tableros: [
    { clave: 'dossieres', nombre: 'Dossieres · Exteriores', href: 'Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html' },
    { clave: 'facilidades', nombre: 'Dossieres · Facilidades', href: 'Control_Dossiers_AC1-HC1/Facilidades/Ejecutable/Dashboard_Control_Dossiers_Facilidades.html' },
    { clave: 'ida', nombre: 'IDA', href: 'IDA/Ejecutable/Informe_Ejecutivo_IDA_CSE.html' },
    { clave: 'qa', nombre: 'QA', href: 'Consolidado_QA/Ejecutable/Dashboard_QA_CSE.html' }] },
  { clave: 'garantias', nombre: 'Garantías', icono: 'escudo', tableros: [{ clave: 'garantias', nombre: 'Garantías', href: 'Garantias/Ejecutable/Dashboard_Garantias.html' }] },
  { clave: 'equipo', nombre: 'Equipo', icono: 'usuario', tableros: [
    { clave: 'organigrama', nombre: 'Organigrama', href: 'Organigrama/Ejecutable/Dashboard_Organigrama.html' },
    { clave: 'schedule', nombre: 'Schedule', href: 'Schedule/Avisos/Schedule_ATIP_Publico.html' }] },
];
export const TABLEROS = SECCIONES.flatMap(s => s.tableros.map(t => ({ ...t, seccion: s.clave })));
export const tableroDe = clave => TABLEROS.find(t => t.clave === clave);
export const porHref = href => TABLEROS.find(t => t.href && decodeURIComponent(t.href) === decodeURIComponent(href || ''));
