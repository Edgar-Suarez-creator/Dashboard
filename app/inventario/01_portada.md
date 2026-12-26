# Portada (index.html) — «APPLUS+ · Dashboards ATIP CSE»

Inventario hecho leyendo solo el código (`index.html` y, porque la portada lo carga, `Tema/tema.js`). El cuadro «Pregúntale al tablero» está en la portada, pero su motor se documenta en `17_buscador.md`.

## Datos

- **No tiene constantes de datos.** Todo el contenido (tarjetas, cifras, fechas de corte) es texto fijo escrito en el HTML.
- Único dato calculado: el número de tableros (ver Cifras).
- **Archivos externos que carga:**
  - `Tema/tema.js?v=2` (en el `<head>`): interruptor de modo día / noche (ver Pestañas y vistas).
  - `Buscador/buscador.js?v=<Date.now()>` (se inyecta con `defer` justo después del cuadro «Pregúntale al tablero»; el parámetro cambia en cada carga para evitar caché).
  - Fuentes de Google Fonts (Inter y Space Grotesk).
- **Navegador:** `localStorage["cse.tema"]` = `"dia"` o `"noche"` (lo escribe y lo lee `Tema/tema.js`).
- **Fecha que muestra:** «Publicado 25‑dic‑2026» (texto fijo). Cada tarjeta trae su propio corte / fecha de actualización como texto fijo.

## Encabezado

- Logo (SVG en línea, una línea quebrada con 4 puntos).
- Título: «APPLUS+ · Dashboards ATIP CSE».
- Subtítulo: «Aseguramiento técnico integral · Caño Sur Este · Módulos M3 · M4 · M5».
- Etiqueta «En línea» con punto que pulsa (fija, no comprueba nada).
- Etiqueta «Publicado 25‑dic‑2026» (fija).
- Interruptor ☀ / ☾ de modo día / noche: lo inserta `Tema/tema.js` (función `boton`) como primera fila dentro de `.wrap`, alineado a la derecha (o dentro de un elemento con atributo `data-cse-tema`, si existiera; en la portada no existe).
- Bloque principal (hero):
  - Antetítulo: «Centro de informes y dashboards».
  - Titular: «Todo el proyecto, en un solo tablero.»
  - Párrafo: «Reportes interactivos generados desde los archivos fuente de ATIP Caño Sur Este. Haz clic en una tarjeta para abrir el dashboard; todos están al corte más reciente y permiten filtrar haciendo clic sobre cualquier gráfica.»
  - Buscador de tarjetas (ver Filtros) con la ayuda «/ para buscar · Esc limpia».
- Pie de página: «APPLUS+ Colombia · Aseguramiento Técnico Integral · ATIP Caño Sur Este» y «Publicado vía GitHub Pages · repositorio en GitHub» (enlace al repositorio de GitHub del proyecto; abre en pestaña nueva, `target="_blank" rel="noopener"`).

## Filtros

1. **Buscador de tarjetas** (`#q`)
   - Tipo: campo de búsqueda de texto. Texto de ayuda: «Buscar un dashboard: preservación, garantías, taladro, QA…».
   - Opciones: no tiene; es texto libre.
   - Valor inicial: vacío.
   - Cómo filtra (función `apply`): pasa a minúsculas y quita tildes (`norm`) tanto lo escrito como **todo el texto visible de cada tarjeta** (título, subtítulo, descripción, etiquetas, insignia y «ABRIR →»); la tarjeta queda visible si su texto contiene lo escrito (coincidencia de subcadena). Se aplica en cada pulsación (`input`).
   - A qué afecta: solo a las tarjetas (`.card`); las oculta con la clase `hide`. **No oculta** las cabeceras de etapa ni los conectores entre tarjetas, aunque la etapa quede sin tarjetas visibles. No afecta a las cifras ni al cuadro «Pregúntale al tablero».
   - Si no queda ninguna tarjeta visible aparece el mensaje «No hay dashboards que coincidan con esa búsqueda.»
   - Cómo se limpia: tecla **Esc** (en cualquier parte de la página: vacía el campo, vuelve a mostrar todo y le quita el foco) o borrando el texto.

2. **Filtro por categoría: existe en el código pero está inactivo.** Cada tarjeta tiene `data-c` (`ruta`, `plan`, `sum`, `mont`, `cal`, `post`, `equipo`), hay estilos para botones de categoría (`.cats`, `.cat`) y `apply` contempla una variable `cat`, pero la lista de botones (`cats`) es un arreglo vacío y no hay botones en el HTML; `cat` siempre vale `''`. No se puede usar desde la interfaz.

## Pestañas y vistas

- **No tiene pestañas.**
- **Modo día / modo noche** (`Tema/tema.js`): interruptor (`role="switch"`, etiqueta accesible «Modo día», título «Cambiar a modo día» / «Cambiar a modo noche»).
  - Por defecto: noche (el diseño original). Si `localStorage["cse.tema"] === "dia"` arranca en día.
  - Al pulsar alterna y guarda `"dia"` / `"noche"` en `localStorage["cse.tema"]` (funciones `day`, `night`).
  - Si la clave cambia en otra pestaña del navegador, esta pestaña se sincroniza sola (evento `storage`).
  - El interruptor no se imprime (`@media print`).
  - Es común a todos los tableros del sitio (un solo archivo).
- **Organización de las tarjetas (diagrama de flujo):** una tarjeta superior a todo el ancho («Ruta al Arranque»), una flecha hacia abajo y luego 6 etapas en columnas, cada una con cabecera (número · nombre y una línea descriptiva) y sus tarjetas:
  1. «1 · Planeación» — «cuándo se necesita cada cosa · ruta del taladro · entrega de construcción»
  2. «2 · Suministro» — «que el equipo llegue y se conserve · tracking → inventarios → preservación»
  3. «3 · Montaje y puesta en marcha» — «asistencias técnicas de vendors»
  4. «4 · Certificación y calidad» — «AC1 / HC1 · dossieres · IDA · QA»
  5. «5 · Post-arranque» — «garantías de equipos entregados»
  6. «6 · Equipo de trabajo» — «organigrama ATIP · schedule de turnos»

## Cifras

Cuatro indicadores junto al titular. Ninguno responde al clic.

| Nombre visible | Cómo se calcula | Texto secundario |
|---|---|---|
| «Dashboards» | **Calculado** al cargar: número de elementos `.card` que no tienen la clase `placeholder` (script final, sobre `#st-n`). El HTML trae «11» como valor provisional; con las 15 tarjetas actuales muestra 15. No cambia al filtrar. | «publicados en GitHub Pages» |
| «Actualizados hoy» | Texto fijo: 4 | «Garantías · Preservación · Inventarios · Tracking de materiales y equipos» |
| «Equipos en preservación» | Texto fijo: 191 | «$63,1 mil M COP sin HC‑1» |
| «Ítems en inventario» | Texto fijo: 1.370 | «$47,9 mil M COP · M3 + M4 + M5» |

Las etiquetas de cada tarjeta (por ejemplo «139 alertas», «20 abiertas») también son cifras de texto fijo; están en la lista de tarjetas de la sección Exportar y otros.

## Gráficas

No tiene.

## Tablas

No tiene (las tablas que aparecen dentro de «Pregúntale al tablero» las genera `Buscador/buscador.js`; ver `17_buscador.md`).

## Detalles y ventanas emergentes

La portada no tiene ventanas propias. La ventana de detalle de «Pregúntale al tablero» (`#ask-modal`) la crea `Buscador/buscador.js`; la portada solo aporta sus estilos (comparte reglas `:is(#ask-out,#ask-modal)`).

## Formularios y escritura

- No escribe en ningún servidor.
- **Cuadro «✦ Pregúntale al tablero»** (el HTML está en la portada; el comportamiento, en `17_buscador.md`):
  - Línea de ayuda: «Personas, turnos, hoteles, locaciones, taladros, garantías, QA, vendors, ODB e inventario · escribe **ayuda** para ver ejemplos».
  - Campo `#ask-q` con el texto de ayuda «Ej.: ¿cuándo sale a descanso ‹nombre de persona›? · status completo del CASE-0580» (el texto real lleva el nombre de una persona).
  - Botón «Preguntar» (`#ask-go`).
  - Botón «✕ Borrar» (`#ask-clear`), título «Borrar la pregunta y la respuesta (Esc)».
  - 12 botones de ejemplo (`.ask-ex`); al pulsarlos se copia su texto al campo y se ejecuta la pregunta:
    1. «¿Cuándo sale a descanso ‹nombre de persona›?»
    2. «¿Cuántos días ha trabajado ‹nombre de persona›?»
    3. «Status completo del CASE-0580»
    4. «¿Quiénes ingresan mañana?»
    5. «¿Dónde están los taladros?»
    6. «Alertas críticas»
    7. «Garantías abiertas»
    8. «QA abiertos»
    9. «Asistencias Schneider»
    10. «Valor del inventario»
    11. «Inventario transformador»
    12. «Ayuda»
  - Zona de respuesta `#ask-out` (vacía al inicio).

## Exportar y otros

- **Exportar / imprimir:** no tiene.
- **Atajos de teclado** (script final, escucha en todo el documento):
  - `/` → lleva el foco al buscador de tarjetas, salvo que ya esté ahí. Ojo: también actúa si se está escribiendo en «Pregúntale al tablero» (la barra no se escribe y el foco salta al buscador de tarjetas).
  - `Esc` → vacía el buscador de tarjetas y le quita el foco. El buscador de preguntas tiene además su propio `Esc` (ver `17_buscador.md`).
- **Guardado en el navegador:** solo `cse.tema` (modo día / noche).
- **Enlaces a otros tableros: 15 tarjetas.** Cada tarjeta entera es un enlace (`<a>`) que abre el tablero en la misma pestaña. Estructura de una tarjeta: icono (emoji), título, subtítulo (corte / actualización), descripción con palabras en negrita, etiquetas (la de corte va resaltada en verde, clase `good`), texto «ABRIR →», color de acento propio, categoría `data-c` e insignia opcional. Dentro de las columnas de etapa el estilo oculta la insignia, muestra solo las **2 primeras etiquetas** y corta la descripción a 3 líneas; la tarjeta superior lo muestra todo.

| # | Etapa | Título | Subtítulo | Insignia | Destino | Etiquetas |
|---|---|---|---|---|---|---|
| 1 | (arriba) | Ruta al Arranque 🚦 | CSE · act. 25‑dic | – | `Ruta_Arranque/Ejecutable/Dashboard_Ruta_Arranque.html` | 23/35 locaciones entregadas · 19 clústeres en ruta · 139 alertas |
| 2 | 1 Planeación | Timeline Taladro 🛢️ | Q3‑Q4 2026 + Q1 2027 · corte 08‑dic · act. 09‑dic | – | `Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html` | 3 taladros · 316 eventos · 107 pozos · Corte RyC 08‑dic |
| 3 | 1 Planeación | Panorama 3 meses 🗓️ | CSE · act. 05‑dic | – | `Panorama_3_Meses/Ejecutable/Panorama_3_Meses.html` | 6 entradas de taladro · 2 clústeres en riesgo · 3 asistencias sin ODS |
| 4 | 1 Planeación | Timeline Estaciones ⚡ | Q3‑Q4 2026 + Q1 2027 · corte 03‑dic · act. 10‑dic | – | `Timeline_Estaciones/Ejecutable/Timeline_Estaciones_Q3Q4_2026.html` | 8 aliados · 801 act. · Ejec 86,5 % · Prog 86,3 % · 49 con atraso |
| 5 | 2 Suministro | Tracking de Materiales y Equipos 🚚 | M3 + M4 + M5 · corte 23‑dic · act. 25‑dic | NUEVO · V2 | `Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html` | 15.528 líneas · 1.187 equipos · 90,6 % comprado · 86,8 % recibido · 526 llegan en 90 días · 33 vencidas · 39 alertas abiertas · Act. 23‑dic |
| 6 | 2 Suministro | Dashboard de Inventarios 📦 | CSE · M3 + M4 + M5 · corte 20‑dic · act. 25‑dic | NUEVO · V2 | `Inventarios/Ejecutable/Dashboard_Inventarios.html` | 1.370 ítems · $47,9 mil M · Clúster $28,0 mil M · EP1 $11,5 mil M · Troncales y PAD's $8,4 mil M · Corte 20‑dic |
| 7 | 2 Suministro | Dashboard de Preservación 📋 | Control de equipos · corte 23‑dic · act. 25‑dic | NUEVO · V3 | `Dashboard_Preservaci%C3%B3n/Ejecutable/Dashboard_Preservacion.html` | 191 equipos · 145 sin HC‑1 · $63,1 mil M sin HC‑1 · 758 rutinas proyectadas · 1 vencidas · Corte 23‑dic |
| 8 | 3 Montaje | Asistencias Técnicas · Vendors 🛠️ | CSE · act. 15‑dic | NUEVO | `Asistencias_Tecnicas/Ejecutable/Dashboard_Asistencias_Tecnicas.html` | 55 asistencias · 27 ODS · $12,3 mil M · 22 en rojo |
| 9 | 4 Certificación | Control de Dossieres AC1 / HC1 📑 | PAD2 y Exteriores · corte 14‑dic · act. 14‑dic | NUEVO · V3 | `Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html` | HC1 75,5 % entregados · AC1 90 % cerrados · 567 aprobados CIT · Corte 14‑dic |
| 10 | 4 Certificación | Control de Dossieres · Facilidades 🏭 | Estaciones · corte 14‑dic · act. 14‑dic | NUEVO | `Control_Dossiers_AC1-HC1/Facilidades/Ejecutable/Dashboard_Control_Dossiers_Facilidades.html` | 105 / 119 HC1 entregados · 298 / 352 AC1 cerrados · Corte 14‑dic |
| 11 | 4 Certificación | Informe Ejecutivo IDA ⚙️ | Incorporación de activos · CSE | – | `IDA/Ejecutable/Informe_Ejecutivo_IDA_CSE.html` | 66 subproyectos · 4 disciplinas · Carga rápida |
| 12 | 4 Certificación | Dashboard Consolidado QA 🧪 | CSE · corte 13‑dic · act. 14‑dic | – | `Consolidado_QA/Ejecutable/Dashboard_QA_CSE.html` | 4 secciones · ~5.792 ítems · Corte 13‑dic |
| 13 | 5 Post-arranque | Dashboard de Garantías 🛡️ | Caño Sur Este · corte 23‑dic · act. 25‑dic | NUEVO · V2 | `Garantias/Ejecutable/Dashboard_Garantias.html` | 162 garantías · 20 abiertas · 87,7 % cerradas · Corte 23‑dic |
| 14 | 6 Equipo de trabajo | Organigrama ATIP 👥 | Caño Sur Este · corte 16‑oct | NUEVO · V2 | `Organigrama/Ejecutable/Dashboard_Organigrama.html` | 79 integrantes · 16 equipos · Corte 06‑oct |
| 15 | 6 Equipo de trabajo | Schedule de personal ATIP 📅 | Turnos 12x9 y habitaciones · act. 11‑dic | NUEVO · EN LÍNEA | `Schedule/Avisos/Schedule_ATIP_Publico.html` | 84 personas · 6 hoteles · Cambios en línea |

- **Descripciones de las tarjetas** (texto fijo; el buscador de tarjetas también busca dentro de ellas):
  1. Ruta al Arranque: «Control integrado por locación: **compra** → **en campo** → **preservación** → **entrega de construcción** → **ruta del taladro** → **AC1 / HC1** → **dossier** → **garantías** → **IDA** → **QA** → **alertas**. Ventana de preparación entre la entrega de construcción y el 1er completamiento del taladro.»
  2. Timeline Taladro: «Nueva versión fluorescente de la Ruta y Conexionado **Andina‑Oriente** (RyC 08‑dic): dónde está cada taladro hoy (PW147 · PW157 · IESCO T645), mapa de ruta de clústeres Q3→Q1, Gantt por pozo con clústeres plegables, ejecutado vs proyectado, desviación vs plan táctico, zoom y desplazamiento arrastrando.»
  3. Panorama 3 meses: «Qué viene en las próximas **13 semanas**: entrada del **taladro** a cada clúster según el RyC, **equipos** que requiere (entregados, en bodega, con ODB o por comprar), **inventario**, **tracking** y **asistencias técnicas** cercanas, con semáforo por clúster.»
  4. Timeline Estaciones: «Lookahead por **aliado/vendor** para las 8 estaciones: TECNITANQUES · DIATECO · PETROLABIN 007 · BIOCAMPAMENTOS · MTZ 08 · DISCON 17 · GTC 010 · PYC ANDINOS 08. Nueva versión fluorescente con el Resumen ODSs del **03‑dic**: Gantt por aliado con **actividades madre contraíbles** (niveles 1‑3), avance oficial PDT, marca de % programado, línea HOY, radar de vencimientos 30 días y mayor atraso, zoom y detalle con hijas.»
  5. Tracking: «Trazabilidad completa de **materiales y equipos** (como la lleva GyQ) con selector **Solo equipos** para el alcance ATIP. Une todos los archivos de tracking y sus hojas GENERAL, ESTADO ODB y ALERTAS. Llegadas por mes (real, proyectada y vencida), curva S de suministro, embudo de aprovisionamiento, matriz especialidad × etapa, una tarjeta por subproyecto, ODB en seguimiento con desviación vs. requerido, alertas abiertas y detalle con ficha y CSV.»
  6. Inventarios: «Inventario general M3 + M4 + M5 de Caño Sur Este. Clasificación por responsable: **Clúster**, **Estación Centauros EP1** y **Troncales y PAD's** (con detalle de troncales eléctricas, mecánicas y PAD's de inyección). Resumen de valor, ítems y sobrantes, reparto por módulo, valor por almacén, sistema, tipo y material, concentración del valor (80/20), detalle con fichas y cambios frente al corte anterior.»
  7. Preservación: «Preservación de los **191 equipos** de Caño Sur Este M3 + M4 + M5 (bombas, skids, transformadores, VFD, gabinetes, UPS, generadores). Proyección de rutinas por mes con filtro al hacer clic en cada barra, carga proyectada, cumplimiento programado vs. ejecutado, riesgo por tiempo sin rutina, cambios frente al corte anterior (22‑dic) y detalle de equipos y rutinas con totales y fichas. Opción para excluir los equipos entregados a operaciones (HC‑1).»
  8. Asistencias Técnicas: «Control de las asistencias técnicas de vendors en **Exteriores** y **Estaciones**: estatus por etapa y semáforo, checklist antes de ingresar (ODS, pólizas, KOM, RSPA, acta, equipo en sitio, HSE), calendario de días, contratos/ODS con vigencia y **valor en COP** (valor por año inicial vs ejecutado), días programados y ejecutados, y bitácora de gestión.»
  9. Dossieres AC1 / HC1: «Estatus de **938 HC1**, **1.095 AC1** y los dossieres CIT de M3, M4 y M5 desde la BD General oficial. Medidores globales, curvas S programado vs ejecutado, embudo del dossier (arranque → entrega → envío → aprobación CIT), antigüedad de pendientes, matriz responsable × estatus, AC1 vs fecha programada, comparativa semanal con tendencia y ventanas emergentes con detalle y listas al hacer clic en cualquier gráfico.»
  10. Dossieres · Facilidades: «Mismo tablero de Control de Dossieres, para **Facilidades y Estaciones**: Estación Centauros EP1 (M3 y M4), PAD MITO 2, PAD 3 y PAD 2. Estatus de **HC1** por sistema y **AC1** por subsistema, certificados pre/com y pendientes abiertos de SmartCompletions, curvas S, vencimientos, etapas, comparativa semanal y detalle con fichas.»
  11. IDA: «Avance de **Incorporación de Activos** (CAR · CAT · RBI · RCM) ponderado sobre **66 pozos y subproyectos** de CSE‑FAC + CSE‑POZOS. Trae KPIs por disciplina, comparativo por estación, ranking por proyecto/pozo, desglose de sub‑actividades y curvas semanales S00‑S21 (ejecutado vs programado).»
  12. QA: «Nueva versión fluorescente con 4 secciones: **Aspectos Relevantes (5.010)**, **NCR/OBS/PNC (171)**, **Dossieres (270)** y **Solicitudes Técnicas (341)**. Pulso global de cierre, medidores, barras apiladas abiertas/cerradas, antigüedad de abiertas, tiempo de ciclo, timeline 12/24 m, tablas con buscador y drill‑down.»
  13. Garantías: «Seguimiento a las **162 garantías** con proveedores de M3 + M4. Flujo mensual de aperturas y cierres con saldo abierto, mapa de puntos de las abiertas por días de espera, anillos por disciplina, top proveedores, matriz grupo × disciplina, tiempo de cierre, cambios frente al corte anterior (22‑dic) y detalle con la bitácora completa de cada garantía.»
  14. Organigrama: «Equipo de comisionamiento completo: **83 integrantes** (77 APPLUS+ + 6 Ecopetrol) organizados por jerarquía estilo Excel — coordinación · planeación · certificación · materiales · IDA · logística · HSE · civil · eléctrico · I&C · mecánica estática y rotativa · KPI. Dos vistas (jerárquica y por área), búsqueda en tiempo real, fotos individuales y ventana emergente con detalle por persona.»
  15. Schedule: «Quién está **en campo**, quién **ingresa** y quién **sale** cada día; calendario de turnos con filtros tipo Excel, suma de días al resaltar, **habitaciones** por hotel con cruces y traslados, y **movimientos en tiempo real** con timbre de aviso para el equipo.»

## Reglas de cálculo

- **Normalización de la búsqueda de tarjetas** (`norm`): minúsculas + descomposición NFD + eliminación de marcas diacríticas (rango U+0300–U+036F). Así «preservacion» encuentra «Preservación».
- **Coincidencia:** subcadena sobre todo el texto de la tarjeta; sin palabras clave, sin orden por relevancia.
- **Conteo de tableros:** tarjetas sin clase `placeholder` (hoy no hay ninguna tarjeta `placeholder`, aunque hay estilos para ellas: tarjeta rayada, sin enlace activo).
- **Mensaje de vacío:** se muestra cuando el número de tarjetas visibles no `placeholder` es 0.
- **Modo día:** `Tema/tema.js` no usa una hoja de estilos aparte: recalcula los colores de los estilos, de los estilos en línea y de los SVG (fondos oscuros → claros, textos neón → tonos legibles; paleta verde `#014F41`, limón `#CCD32A`, amarillo `#FFD400`) y vigila los cambios del documento (`MutationObserver`) para convertir lo que se pinte después. Al volver a noche restaura los valores originales.

### Observaciones de contenido (no son reglas; son textos fijos que no coinciden entre sí)

- La tarjeta del Organigrama dice «83 integrantes» en la descripción y «79 integrantes» en la etiqueta; «corte 16‑oct» en el subtítulo y «Corte 06‑oct» en la etiqueta.
- La cifra «Dashboards» trae «11» en el HTML y el script la reemplaza por el conteo real (15).
- La tarjeta del Schedule dice «84 personas · 6 hoteles» (texto fijo; el archivo del Schedule trae otros totales, ver `16_schedule.md`).
