# Inventario de funciones · Dashboards ATIP CSE

Qué hace hoy cada tablero, sacado de su código. Es el contrato del rediseño: lo que aparece aquí no se puede perder al reconstruirlo con el diseño de Orinoco SRM.

- **Cómo se hizo:** se leyó completo el código de cada página (sin los datos) y se anotó cada filtro, cifra, gráfica, tabla, ventana, exportación y regla de cálculo, con el nombre de la función de donde sale.
- **Cómo se comprobó:** de 815 títulos, rótulos, botones y columnas que hay en el código, 789 aparecen literalmente en las listas; los 26 restantes son fragmentos de código, ejemplos con nombres de personas (omitidos a propósito) o títulos de sección cuyo contenido sí está descrito. Además se verificaron a mano contra el código los hallazgos de la sección 3.
- **Qué no cubre:** las reglas que no están en las páginas porque llegan ya calculadas en los datos (ver 2.3), ni lo que validan las funciones del servidor del Schedule.

## 1. Resumen

| N.º | Pieza | Filtros | Cifras | Gráficas | Tablas | Ventanas | Exporta |
|---|---|---|---|---|---|---|---|
| 01 | Portada | 1 | 4 | — | — | — | — |
| 17 | Buscador «Pregúntale al tablero» | 13 tipos de pregunta y búsqueda libre | — | — | en las respuestas | 3 | — |
| 02 | Ruta al Arranque | 4 (+1 por clic) | 10 | 4 | 2 (+10 de detalle) | 2 | — |
| 03 | Timeline Taladro | 16 (+3 de zoom, +3 por clic) | 18 | 4 | 2 | 1 | — |
| 04 | Panorama 3 meses | 2 | 8 | 1 | 3 (+9 en paneles) | — | — |
| 05 | Timeline Estaciones | 5 (+2 controles, +1 por clic) | 6 (+8 tarjetas) | 1 (+2 listas) | — | 1 | — |
| 06 | Tracking (lo visible) | 10 | 7 | 3 | 6 | 6 | CSV |
| 07 | Inventarios | 8 | 18 | 9 | 4 | 3 | — |
| 08 | Preservación | 15 | 23 | 15 | 4 | 9 | 2 CSV |
| 09 | Asistencias Técnicas | 10 (+5 por clic) | 16 | 13 | 5 (+3 listas) | 1 con 4 contenidos | — |
| 10 | Dossieres AC1 / HC1 · Exteriores | 31 (+3 por clic) | 4 globales (+5 matrices) | 24 (+4 medidores) | 5 (+10 listas) | 2 | CSV |
| 11 | Dossieres · Facilidades | 31 (+3 por clic) | 4 globales (+5 matrices) | 24 (+4 medidores) | 5 (+10 listas) | 2 | CSV |
| 12 | Informe Ejecutivo IDA | — | 5 | 10 | 4 | — | — |
| 13 | Consolidado QA (4 secciones) | 20 (+9) | 32 | 25 | 4 (+5) | 2 | — |
| 14 | Garantías | 9 (+5 por clic) | 19 | 11 | 3 | 1 con 2 modos | CSV |
| 15 | Organigrama | 2 | 7 | — | — | 1 | — |
| 16 | Schedule | 9 comunes y los de cada pestaña | 19 | — | 8 | 12 (7 son formularios) | Excel, CSV y JSON |

Las cifras de la tabla son las que da cada lista; el detalle está en la sección 4.

## 2. Lo que condiciona la reconstrucción

### 2.1 Solo el Schedule escribe
Todos los tableros son de consulta, menos el Schedule: registra movimientos de turno, habitación y vuelos en una base en línea (Supabase), los recibe en tiempo real y tiene borrado solo para administrador. El buscador lee esa misma base, sin escribir.

### 2.2 Bloques que están en el código y hoy no se ven
- **Tracking:** selector Equipos/Materiales, 6 tarjetas resumen, 6 gráficas (curva S, llegadas por mes, embudo, matriz especialidad × etapa, proveedores, equipos por llegar), tarjetas de subproyecto, alertas y «Calidad del dato». Están ocultos y parte no se ejecuta.
- **Asistencias Técnicas:** 8 tarjetas de cifras, embudo de 7 etapas, matriz de checklist por frente y Gantt por vendor. El código existe, pero la página no tiene dónde pintarlos.
- **Schedule:** cargar un Excel propio; ningún botón lo abre.
- **Portada:** filtro por categoría; no tiene botones.

Falta decidir si se reconstruyen o se descartan.

### 2.3 Reglas que no están en las páginas
Llegan ya calculadas en los datos, desde la actualización automática. La app nueva puede mostrarlas, no recalcularlas:
- **Ruta al Arranque:** semáforos por etapa, % de preparación, alertas y totales.
- **Panorama:** las 8 cifras, el nivel de riesgo de cada clúster y sus motivos.
- **Tracking:** estado de llegada y desviación de cada línea.
- **Preservación:** el riesgo de cada equipo (los umbrales de 180 y 90 días solo aparecen como texto).
- **Asistencias:** etapa, semáforo, motivo y lo que falta de cada asistencia.

### 2.4 Tres formas de guardar los datos
- **Una línea de datos por página** (`const DATA = {…}`): 12 tableros. Es lo que la app nueva puede leer directamente.
- **Datos escritos a mano dentro del código:** IDA.
- **Datos dentro del propio HTML de cada tarjeta, con las fotos:** Organigrama.

## 3. Errores e inconsistencias de los tableros actuales

Anotados tal cual, sin corregir. Los seis primeros se comprobaron contra el código; ninguno se ejecutó.

- **Garantías:** la tarjeta «Tiempo medio de cierre» ordena por un campo (`duracion`) que no es columna de la tabla; la tabla de detalle dejaría de actualizarse hasta hacer clic en un encabezado.
- **Ruta al Arranque:** la gráfica «Alertas por etapa» dice «clic para filtrar» y no tiene ese evento.
- **IDA:** el texto dice «54 pozos» y los datos traen 66 filas; la «Fecha RSPA» es 1970-01-01 en todas.
- **Tracking:** la ficha de línea pide un campo (`epc`) que no viene en los datos, así que «Planeación precontractual» nunca aparece.
- **Asistencias:** los contratos «Suspendida» no entran en la dona ni en las columnas de vigencia.
- **Preservación e Inventarios:** el clic en una barra «(sin dato)» deja el tablero vacío.
- **Inventarios:** el aviso «Diciembre va parcial al…» tiene el mes fijo; «Garantía y discrepancia» trae el estado vacío.
- **Organigrama:** los totales fijos no cuadran con las tarjetas (las áreas suman 80 y no 83) y Ecopetrol no aparece en «Por área».
- **Portada:** la tarjeta del Organigrama da dos totales distintos (83 y 79) y la del Schedule dice 84 personas y 6 hoteles, frente a 87 y 8 en los datos.
- **Dossieres:** «Limpiar» no quita todos los filtros; las matrices ignoran el filtro Módulo; «Pendientes abiertos» lleva a la pestaña HC1.
- **QA:** «Antigüedad de abiertas» usa la fecha del navegador y no la de corte; en Dossier, «Aliado» y «Ejecutor» filtran el mismo campo.
- **Varios:** los encabezados de tabla muestran cursor de mano y no ordenan (Taladro, Estaciones, Ruta al Arranque).

## 4. Inventario por pieza


---

<!-- 01_portada.md -->
### Portada (index.html) — «APPLUS+ · Dashboards ATIP CSE»

Inventario hecho leyendo solo el código (`index.html` y, porque la portada lo carga, `Tema/tema.js`). El cuadro «Pregúntale al tablero» está en la portada, pero su motor se documenta en `17_buscador.md`.

#### Datos

- **No tiene constantes de datos.** Todo el contenido (tarjetas, cifras, fechas de corte) es texto fijo escrito en el HTML.
- Único dato calculado: el número de tableros (ver Cifras).
- **Archivos externos que carga:**
  - `Tema/tema.js?v=2` (en el `<head>`): interruptor de modo día / noche (ver Pestañas y vistas).
  - `Buscador/buscador.js?v=<Date.now()>` (se inyecta con `defer` justo después del cuadro «Pregúntale al tablero»; el parámetro cambia en cada carga para evitar caché).
  - Fuentes de Google Fonts (Inter y Space Grotesk).
- **Navegador:** `localStorage["cse.tema"]` = `"dia"` o `"noche"` (lo escribe y lo lee `Tema/tema.js`).
- **Fecha que muestra:** «Publicado 25‑dic‑2026» (texto fijo). Cada tarjeta trae su propio corte / fecha de actualización como texto fijo.

#### Encabezado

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

#### Filtros

1. **Buscador de tarjetas** (`#q`)
   - Tipo: campo de búsqueda de texto. Texto de ayuda: «Buscar un dashboard: preservación, garantías, taladro, QA…».
   - Opciones: no tiene; es texto libre.
   - Valor inicial: vacío.
   - Cómo filtra (función `apply`): pasa a minúsculas y quita tildes (`norm`) tanto lo escrito como **todo el texto visible de cada tarjeta** (título, subtítulo, descripción, etiquetas, insignia y «ABRIR →»); la tarjeta queda visible si su texto contiene lo escrito (coincidencia de subcadena). Se aplica en cada pulsación (`input`).
   - A qué afecta: solo a las tarjetas (`.card`); las oculta con la clase `hide`. **No oculta** las cabeceras de etapa ni los conectores entre tarjetas, aunque la etapa quede sin tarjetas visibles. No afecta a las cifras ni al cuadro «Pregúntale al tablero».
   - Si no queda ninguna tarjeta visible aparece el mensaje «No hay dashboards que coincidan con esa búsqueda.»
   - Cómo se limpia: tecla **Esc** (en cualquier parte de la página: vacía el campo, vuelve a mostrar todo y le quita el foco) o borrando el texto.

2. **Filtro por categoría: existe en el código pero está inactivo.** Cada tarjeta tiene `data-c` (`ruta`, `plan`, `sum`, `mont`, `cal`, `post`, `equipo`), hay estilos para botones de categoría (`.cats`, `.cat`) y `apply` contempla una variable `cat`, pero la lista de botones (`cats`) es un arreglo vacío y no hay botones en el HTML; `cat` siempre vale `''`. No se puede usar desde la interfaz.

#### Pestañas y vistas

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

#### Cifras

Cuatro indicadores junto al titular. Ninguno responde al clic.

| Nombre visible | Cómo se calcula | Texto secundario |
|---|---|---|
| «Dashboards» | **Calculado** al cargar: número de elementos `.card` que no tienen la clase `placeholder` (script final, sobre `#st-n`). El HTML trae «11» como valor provisional; con las 15 tarjetas actuales muestra 15. No cambia al filtrar. | «publicados en GitHub Pages» |
| «Actualizados hoy» | Texto fijo: 4 | «Garantías · Preservación · Inventarios · Tracking de materiales y equipos» |
| «Equipos en preservación» | Texto fijo: 191 | «$63,1 mil M COP sin HC‑1» |
| «Ítems en inventario» | Texto fijo: 1.370 | «$47,9 mil M COP · M3 + M4 + M5» |

Las etiquetas de cada tarjeta (por ejemplo «139 alertas», «20 abiertas») también son cifras de texto fijo; están en la lista de tarjetas de la sección Exportar y otros.

#### Gráficas

No tiene.

#### Tablas

No tiene (las tablas que aparecen dentro de «Pregúntale al tablero» las genera `Buscador/buscador.js`; ver `17_buscador.md`).

#### Detalles y ventanas emergentes

La portada no tiene ventanas propias. La ventana de detalle de «Pregúntale al tablero» (`#ask-modal`) la crea `Buscador/buscador.js`; la portada solo aporta sus estilos (comparte reglas `:is(#ask-out,#ask-modal)`).

#### Formularios y escritura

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

#### Exportar y otros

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

#### Reglas de cálculo

- **Normalización de la búsqueda de tarjetas** (`norm`): minúsculas + descomposición NFD + eliminación de marcas diacríticas (rango U+0300–U+036F). Así «preservacion» encuentra «Preservación».
- **Coincidencia:** subcadena sobre todo el texto de la tarjeta; sin palabras clave, sin orden por relevancia.
- **Conteo de tableros:** tarjetas sin clase `placeholder` (hoy no hay ninguna tarjeta `placeholder`, aunque hay estilos para ellas: tarjeta rayada, sin enlace activo).
- **Mensaje de vacío:** se muestra cuando el número de tarjetas visibles no `placeholder` es 0.
- **Modo día:** `Tema/tema.js` no usa una hoja de estilos aparte: recalcula los colores de los estilos, de los estilos en línea y de los SVG (fondos oscuros → claros, textos neón → tonos legibles; paleta verde `#014F41`, limón `#CCD32A`, amarillo `#FFD400`) y vigila los cambios del documento (`MutationObserver`) para convertir lo que se pinte después. Al volver a noche restaura los valores originales.

##### Observaciones de contenido (no son reglas; son textos fijos que no coinciden entre sí)

- La tarjeta del Organigrama dice «83 integrantes» en la descripción y «79 integrantes» en la etiqueta; «corte 16‑oct» en el subtítulo y «Corte 06‑oct» en la etiqueta.
- La cifra «Dashboards» trae «11» en el HTML y el script la reemplaza por el conteo real (15).
- La tarjeta del Schedule dice «84 personas · 6 hoteles» (texto fijo; el archivo del Schedule trae otros totales, ver `16_schedule.md`).


---

<!-- 17_buscador.md -->
### Buscador «Pregúntale al tablero» (Buscador/buscador.js)

Motor de preguntas **sin IA**: reconoce patrones con expresiones regulares y responde con fichas, tablas y enlaces. Vive en la portada (el HTML del cuadro está en `index.html`, ver `01_portada.md`). Todo el código está dentro de una función anónima; solo expone `window.ATIP_ASK = { responder, load, popup }`.

#### Datos

##### 1. `Buscador/datos_buscador.json` (función `load`)

Se pide con `fetch("Buscador/datos_buscador.json?v=<Date.now()>", {cache:"no-store"})` la primera vez que el campo de pregunta recibe el foco (precarga) o al hacer la primera pregunta; queda en memoria (`D`) mientras la página esté abierta. Según el comentario del código, lo genera `dashboard_pipeline\busq.py` con lo publicado en cada tablero.

Forma que el código usa (los campos no listados existen en el archivo pero el código no los lee):

- `D.sch` — Schedule:
  - `generado` (texto de fecha y hora; se muestra en la fuente).
  - `fechas[]` — fechas ISO en orden (en el archivo actual: 456 días, 2026‑04‑01 a 2027‑06‑30).
  - `personas[]` — `{n: nombre, cargo, area, esp, turno, hab (habitación base, texto), ruta, c}`; `c` es **una cadena con los códigos de turno separados por `|`**, uno por fecha. `load` añade a cada persona `cc` (arreglo de códigos, `c.split("|")`) y `k` (nombre normalizado).
  - `hab[]` — asignación de habitaciones `{h: hotel, r: habitación, t: terna, n: nombre, a?: habitación alterna "HOTEL|HAB", rf?: duerme fuera los días RUB}`.
- `D.locs` — objeto por clave de locación (`CASE-0580`, `CUMA-0007`, `EMBR-…`, `WDCS-…`, `CMO-..`, `PAD 2`, `PAD MITO 2`, `PAD 3 · INYECCIÓN`, `MITO 1 · CAMPAMENTO`, `ESTACIÓN CENTAUROS (EP1)`, `TRONCALES Y REDES`…). Cada locación:
  - `loc` (nombre visible), `fr` (frente: Exteriores / Estaciones).
  - `S` — resumen por frente, cada uno con `st` (`ok`, `warn`, `bad`, `info`, `na`):
    - `S.prog {tipo, taladro[], pozos, ini, comp1, fin, st, vent{dias, cons}}`
    - `S.cons {n, al[], ejec, prog, fin, pron, done, st}`
    - `S.trk {n, ok, pend, sc, late, st}`
    - `S.inv {n, bod, trk, st}`
    - `S.pre {n, pend, venc, hc1, st}`
    - `S.ac1 {n, ok, venc, st}`
    - `S.hc1 {n, ok, cert, st}`
    - `S.dos {n, ok, dev, crit, st}`
    - `S.gar {n, ab, st}`
    - `S.qa {n, ab, ncr, st}`
  - `al[]` — alertas, cada una `[estado, categoría, texto]`.
  - `tal[]` — eventos de taladro `{tal, pozo, ev, pi, pf, ri, rf}` (inicio/fin programado y real).
  - `trk[]` — equipos `{t, tag, lleg, prov, odb, eta}`.
  - `pre[]` — `{t, tag, ubic, venc, pend, ejec, ult, hc1}`.
  - `qa[]` — `{cod, sec, st, f, d}`.
  - `ac1[]` — `{id, ss, st, fp, arr}`.
  - `hc1[]` — `{id, s, ent, fp, cert, dos}`.
  - `cons[]` — `{al, d, ini, fin, pron, prog, ejec}` (prog y ejec en fracción 0–1).
  - `gar[]` — `{t, prov, st, ap, dias, niv}`.
- `D.at[]` — asistencias técnicas `{id, lk (clave de locación), ven, eq, ubic, ods, etapa, falta, prox, dias, dejec, dpend, mot, obs, prog[] (fechas programadas)}`.
- `D.odb[]` — compras `{odb, mod, tipo, prov, est, avance, f_req, f_proy, f_ent}`.
- `D.inv[]` — inventario, cada fila es un arreglo: `[0]` módulo, `[1]` código de material, `[2]` descripción, `[3]` cantidad, `[4]` unidad, `[5]` valor, `[6]` ubicación/locación (`[7]` existe y no se usa).
- `D.inv_evol` — `{mensual[]: {f, lbl, M3, M4, M5}, ultimo}` (cierres mensuales del valor del inventario; en el archivo actual 13 meses, Dic‑25 a Dic‑26).
- `D.gar[]` — garantías `{mod, prov, odb, tipo, tag, grupo, nivel, disc, rep, fa (apertura), fc (cierre), st ("ABIERTA"/"CERRADA"), dias, desc, ult}`.
- Fechas de corte que se muestran en la línea «Fuente:» de cada respuesta: `D.sch.generado`, `D.ruta_hoy`, `D.tal_corte`, `D.trk_corte`, `D.inv_corte`, `D.gar_corte`, `D.inv_evol.ultimo`.

##### 2. Consulta externa a Supabase (solo lectura, dentro de `load`)

- Qué pide: `GET <SB_URL>/rest/v1/schedule_movimientos?select=id,datos&order=id` con las cabeceras `apikey` y `Authorization: Bearer` usando la clave **publicable** del Schedule (constantes `SB_URL`, `SB_KEY`, `TBL` al inicio del archivo; no se copian aquí).
- Para qué: aplicar sobre los datos del Schedule los cambios hechos en línea por los editores, de modo que las respuestas de personas, turnos y habitaciones coincidan con el Schedule en vivo. Por cada fila mira `datos.k`:
  - `"ov"` — cambios de turno: por cada `{nombre, fecha, code}` de `datos.cambios`, si `code` es `null` quita el cambio; si no, guarda el código (en mayúsculas) en `OV[nombre][fecha]`.
  - `"np"` — persona nueva (`datos.p`): se añade a la lista de personas si no existe (con cargo, área, especialidad, turno, ruta y «hotel · habitación»; sin códigos base).
  - `"mv"` — traslado de habitación (`datos.mv`: `{n, a, desde, ts}`).
  - `"rm"` — operaciones de habitaciones (`datos.op`: `ren`, `renh`, `asg`; las demás se guardan pero no se usan).
  - `"vu"` (viajes) se ignora.
- Resultado visible: si la consulta responde bien, la fuente dice «con los cambios en línea del Schedule»; si falla la conexión, «sin los cambios en línea (no se pudo conectar)» y se responde solo con el JSON. Si responde con error HTTP no añade ningún texto.
- No escribe nada en Supabase.

##### 3. Otros

- `HOY` = fecha local del navegador al cargar el script.
- No usa `localStorage`.

#### Encabezado

No tiene encabezado propio (usa el cuadro de la portada). Cada respuesta es una tarjeta con: título, texto principal, cuerpo (ficha, tabla, filas, botones), y un pie con «Fuente: …» a la izquierda y enlaces «‹nombre› →» a la derecha (abren en la misma pestaña, rutas relativas a la portada).

#### Filtros

No tiene filtros de interfaz. Los «filtros» son palabras dentro de la pregunta (estado, módulo, fecha, categoría…); están descritos en cada tipo de pregunta, más abajo.

#### Pestañas y vistas

No tiene pestañas. Hay dos lugares donde se pinta una respuesta:

- **Zona de respuesta** (`#ask-out`, debajo del campo): la respuesta a lo que se escribe.
- **Ventana emergente** (`#ask-modal`): el detalle al hacer clic en una fila, alerta o botón dentro de una respuesta.

#### Cifras

No tiene indicadores fijos. Las cifras salen dentro de cada respuesta (conteos y sumas); su cálculo está en cada tipo de pregunta.

#### Gráficas

No tiene. La única representación visual es la tira «Próximos 21 días» de una persona (ver tipo 10) y las píldoras de estado.

#### Tablas

Todas se generan con `tbl(cabeceras, filas, acciones)`: sin orden interactivo, sin buscador, sin paginación. Cuando una fila tiene acción, toda la fila es clicable (título «Clic para ver el detalle») y abre la ventana emergente. Las tablas de cada respuesta están en la sección siguiente.

#### Detalles y ventanas emergentes

##### A. Cómo se normaliza la pregunta

`norm`: quita tildes (NFD), comprime espacios y pasa a MAYÚSCULAS. Todos los patrones de abajo se evalúan sobre ese texto (por eso van sin tildes y en mayúsculas). Una pregunta vacía no responde nada.

##### B. Tipos de pregunta, **en el orden en que los evalúa `responder`**

Gana el primero que coincide.

###### 1. Ayuda → `respAyuda`

- Dispara si la pregunta **entera** es: `AYUDA`, `AYUDAME`, `HELP`, `?`, `QUE PUEDO PREGUNTAR…`, `EJEMPLO(S)`, o empieza por `COMO PREGUNT…` / `COMO TE PREGUNT…`.
- Responde: título «Qué le puedes preguntar»; texto «Escribe con palabras clave: el nombre de la persona, la locación, el vendor, la ODB, el material o el tema (garantías, QA, dossier…). Si no reconoce la pregunta, busca esas palabras en todos los dashboards.»; 6 grupos de botones de ejemplo:
  - «Personas y turnos»: ¿Cuándo sale a descanso ‹persona›? · ¿Cuántos días ha trabajado ‹persona›? · ¿Con quién comparte habitación ‹persona›? · ¿Quiénes ingresan el 20-dic? · ¿Quién está en campo hoy? (los textos reales llevan nombres de personas)
  - «Locaciones y taladros»: Status completo del CASE-0580 · Estado de Centauros · ¿Dónde están los taladros? · ¿Dónde estará el Petroworks 157 en enero?
  - «Alertas»: Alertas · Alertas críticas · Alertas de compras · Alertas con taladro
  - «Pendientes por frente»: Garantías abiertas · Garantías críticas M4 · QA abiertos · Dossier pendientes · Preservación · HC1 pendientes · Construcción · Equipos sin compra
  - «Vendors y compras»: AT-031 · Asistencias Schneider · ODB 90070782
  - «Inventario»: Valor del inventario · Inventario noviembre · Inventario transformador
- Fuente: «buscador del tablero». Sin enlaces.

###### 2. Alertas → `respAlertas`

- Dispara con las palabras `ALERTA(S)`, `RIESGO(S)`, `PRIORIDADES`, `QUE HAY CRITICO`, `LO CRITICO`, `CRITICOS`, **siempre que la pregunta no nombre una locación** (`locKey` devuelve nada).
- Datos: todas las alertas `al[]` de todas las locaciones.
- Filtros por palabras:
  - `CRITIC`, `ROJ` o `GRAVE` → solo estado `bad` («críticas»).
  - Categoría (se busca tras quitar la palabra ALERTA/S; pueden ser varias): `COMPRA|SIN COMPRA|EQUIPO` → Compras; `GARANT` → Garantías; `DOSSIER` → Dossier (incluye también la categoría «HC1 / Dossier»); `HC 1|HC1` → HC1 / Dossier; `QA|HALLAZGO|NCR` → QA; `CONSTRUC|OBRA` → Construcción; `CERTIFIC|AC 1|AC1` → Certificación; `PREPARA|VENTANA` → Preparación; `PRESERV` → Preservación.
  - `TALADRO`, `PROXIM`, `URGENTE` o `PRIORIDAD` → solo locaciones con fecha de entrada de taladro (`S.prog.ini`) («con taladro programado»).
- Responde:
  - Título «Alertas» + « · ‹filtros›».
  - Texto: «**N alerta(s)** en **M locación(es)** · K críticas. Ordenadas por gravedad y por la fecha en que entra el taladro.»
  - Botones por categoría «‹Categoría› · n» (de mayor a menor); cada uno pregunta `alertas ‹categoría›`.
  - Una fila por locación (máximo 60; si hay más: «… y N locaciones más.»): píldora con el peor estado, nombre de la locación (clic → ventana con el status completo, acción `Q:status ‹clave›`), «taladro ‹fecha›» si tiene, y la lista de sus alertas «🔴/🟡 **Categoría:** texto». Cada alerta es clicable si su categoría tiene detalle: Compras → frente `trk`; Garantías → `gar`; Dossier y HC1 / Dossier → `hc1`; QA → `qa`; Construcción → `cons`; Certificación → `ac1`; Preservación → `pre` (Preparación no tiene detalle).
  - Nota final: «Clic en la locación para ver su status completo, o en una alerta para ver su detalle.»
  - Enlace «Ruta al Arranque →». Fuente: «Ruta al Arranque ‹D.ruta_hoy›».
- Orden: dentro de cada locación, por gravedad (`bad`, `warn`, resto); entre locaciones, por peor gravedad, luego por fecha de entrada del taladro (sin fecha al final), luego por número de alertas (más primero).
- Sin resultados: «No hay alertas ‹filtros›. En total hay N alertas en la Ruta al Arranque.»

###### 3. Garantías → `respGar`

- Dispara con `GARANTIA…` siempre que la pregunta **no** contenga `CASE`, `CUMA`, `EMBR`, `WDCS` o `CMO`.
- Filtros por palabras (se acumulan):
  - Estado: `CERRAD…` → CERRADA; `ABIERT…`, `PENDIENT…` o `ACTIV…` → ABIERTA.
  - Módulo: `MODULO 3/4/5` o `M3/M4/M5`.
  - Nivel: `CRITIC…` → nivel que contenga «CRIT»; si no, `ALTO/ALTA/ALTOS/ALTAS` → nivel que contenga «ALTO».
  - ODB: un número de 6 a 10 dígitos → `odb` igual.
  - Resto de palabras (de 3 letras o más, tras quitar: GARANTIA/S, ABIERTA/S, CERRADA/S, PENDIENTE/S, ACTIVA/S, CUANTAS, CUALES, QUE, HAY, DE, DEL, LA, LAS, LOS, EL, EN, CON, POR, ESTADO, STATUS, MODULO, M3–M5, CRITICA/S, ALTA/S, ODB, PROVEEDOR, LISTA, DAME, VER, TODA/S y números): todas deben aparecer en proveedor + equipo + TAG + reporte + grupo + disciplina. Solo se aplica si deja algún resultado.
- Orden: abiertas primero, luego por días (más días primero).
- Responde:
  - Título «Garantías» + « · ‹filtros›». Texto: «**N garantía(s)** · M abiertas (de T en total, A abiertas).» (omite «· M abiertas» si ya se filtró por estado).
  - Si queda **una sola**: ficha con «Estado» («ABIERTA · N días abierta» o «CERRADA · cerrada ‹fecha›»), «Proveedor», «Equipo», «Módulo · grupo» (módulo · grupo · disciplina), «ODB · reporte», «Nivel», «Apertura», «Último seguimiento», y el bloque «Descripción».
  - Si son varias: línea «Por proveedor: ‹6 proveedores con más garantías (n)›» y tabla (máximo 40; «… y N más.»): Estado | Proveedor | Equipo | Mód. | Nivel | Días (solo abiertas) | Reporte | Último seguimiento. Clic en una fila → ventana con la ficha de esa garantía (`G:‹índice›`).
  - Enlace «Dashboard de Garantías →» (`Garantias/Ejecutable/Dashboard_Garantias.html`). Fuente: «Seguimiento de garantías al ‹D.gar_corte›».
- Sin resultados: «No hay garantías ‹filtros›. En total hay T garantías, A abiertas.»

###### 4. Asistencia técnica por número → `respAT`

- Dispara con `AT` + número de 1 a 3 cifras (`AT-031`, `AT 31`, `AT031`). El identificador se normaliza a `AT-NNN`.
- Responde (ficha de una asistencia): título «‹ID› · ‹vendor›»; texto principal = motivo (`mot`); ficha con «Vendor», «Equipo», «Ubicación», «ODS», «Etapa», «Falta», «Días» («N contratados · N ejecutados · N pendientes»), «Programada» («‹primera› → ‹última› (N días)»), «Última nota». Enlace «Asistencias técnicas →». Fuente: «Control de asistencias técnicas».
- Si no existe: «No encontré la asistencia AT-NNN.»

###### 5. Compra por número de ODB → `respODB`

- Dispara con un número de 8 a 10 dígitos que exista en `D.odb`. Si no existe, la evaluación **sigue** con los tipos siguientes.
- Responde: título «ODB ‹número›»; tabla Módulo | Tipo | Proveedor | Estado | Avance | F. requerida | F. proyectada | F. entrega (una fila por línea de esa ODB). Enlace «Tracking →». Fuente: «Tracking ‹D.trk_corte›».

###### 6. Valor y evolución mensual del inventario → `esEvol` / `respEvol`

- Dispara si la pregunta contiene `INVENTARIO` o `BODEGA` y, quitando las palabras de valor/tiempo (VALOR, VALE, VALIA, EVOLUCION, COMO, VA, IBA, COMPORTAMIENTO, TENDENCIA, HISTORIC…, TOTAL/ES, MES/ES, MENSUAL, CIERRE, A, POR, MODULO/S, M3–M5, 3, 4, 5, INVENTARIO, BODEGA, CUANTO, CUAL, ES, ERA, FUE, EL, LA, DE, DEL, EN, QUE, Y, ACTUAL, HOY, DAME, VER, MUESTRAME, años 20xx, números de 2 cifras) y los nombres de mes, **no queda ninguna palabra** (es decir, no se nombra un material).
- Módulo: `MODULO 3/4/5` o `M3/M4/M5` → ese módulo; si no, los tres («M3 + M4 + M5»).
- **Con un mes** en la pregunta (`mesDe`: ENE…DIC o SET, con año opcional de 2 o 4 cifras): toma el último cierre de ese mes (y año, si se dio).
  - Título «Inventario ‹módulo(s)› · ‹etiqueta del mes›». Texto: «**$X** en bodega al corte del ‹fecha›» + « (mes en curso, parcial)» si es el último corte y cae en el mes actual.
  - Tabla: Módulo | Valor | Variación vs ‹mes anterior›; con fila «Total» si son los tres módulos.
  - Si no hay cierre: «No hay cierre de inventario para ‹mes› [de ‹año›]. Hay datos de ‹primer mes› a ‹último mes›.»
- **Sin mes**: evolución completa.
  - Título «Evolución del inventario · ‹módulo(s)›». Texto: «**$X** al ‹fecha› · ‹variación› frente a ‹mes anterior› · ‹variación› desde ‹primer mes›.»
  - Ficha por módulo (solo con los tres): «Módulo 3/4/5: $X · ‹variación›».
  - «Cierre de cada mes»: tabla Mes | Corte | Módulo 3 | Módulo 4 | Módulo 5 | Total | Variación (solo las columnas de los módulos pedidos; «Total» solo con los tres).
- Variación (`dv`): «▲ +$X (p %)» en naranja si sube, «▼ −$X (p %)» en verde si baja; porcentaje con 1 decimal sobre el valor anterior.
- Enlace «Ver gráfica en Inventarios →». Fuente: «Gráfica de evolución (dic-25 a sep-26 de la tabla de ‹persona›; desde oct-26, informes del buzón) · último corte ‹D.inv_evol.ultimo›» (el texto real nombra a una persona).

###### 7. Dónde están los taladros → `respTaladros`

- Dispara con `TALADRO(S)`, `RIG(S)`, `EQUIPO DE PERFORACION`, `IESCO`, `T645`, `PETROWORKS`, `PW 147`, `PW 157`, siempre que la pregunta no contenga `CASE`, `CUMA`, `EMBR`, `WDCS` o `CMO`.
- Fecha consultada: hoy; `MANANA` → mañana; `PASADO MANANA` → pasado mañana; una fecha escrita (`parseFecha`) → esa fecha; o un mes (`mesDe`) → día 15 de ese mes («a mediados de ‹mes› ‹año›»; sin año, si ese día 15 es anterior al primer día del mes actual, toma el año siguiente).
- Taladro: `IESCO`/`T645`, `147`, `157`, `PETROWORKS`; si no se nombra ninguno, todos.
- Datos (`eventosTal`): todos los eventos `tal[]` de todas las locaciones; inicio = real si existe, si no programado; fin = real, o programado, o el inicio.
- Responde: título «Dónde están los taladros · ‹hoy / mañana / el ‹fecha›…›». Por cada taladro, su nombre y una de estas situaciones:
  - «**‹Locación›** · pozo ‹pozo› · ‹evento› (‹inicio› → ‹fin›)»
  - «Entre locaciones: terminó en **A** el ‹fecha› y llega a **B** el ‹fecha›»
  - «Aún no ha iniciado: llega a **B** el ‹fecha›»
  - «Sin programación después del ‹fecha› (último: ‹locación›)» / «Sin programación»
  - Ficha: «Llegó a la locación», «Pozos en la locación» («N · M terminado(s)»), «Sale de la locación», «Siguiente locación» («‹locación› · desde ‹fecha›»).
  - «Próximos eventos»: tabla Locación | Pozo | Evento | Inicio | Fin (los 6 siguientes con fin ≥ fecha consultada). Clic en una fila → ventana con el status de esa locación (`Q:status ‹clave›`).
- Enlace «Timeline Taladro →». Fuente: «RyC del taladro ‹D.tal_corte› (fechas reales cuando existen; si no, programadas)».
- Si el taladro no existe: «No encontré ese taladro. Los taladros del RyC son: …».

###### 8. Status de una locación → `locKey` / `respLoc`

- Dispara (`locKey`) con:
  - `CASE`, `CUMA`, `EMBR`, `WDCS` o `CMO` + número (con o sin guion/espacio/ceros): se arma `PREFIJO-NNNN` (4 cifras; `CMO` con 2).
  - `CENTAUROS` o `EP1` → «ESTACIÓN CENTAUROS (EP1)»; `MITO 2` → «PAD MITO 2»; `MITO 1` o `CAMPAMENTO` → «MITO 1 · CAMPAMENTO»; `PAD 3` o `INYECCION` → «PAD 3 · INYECCIÓN»; `PAD 2` → «PAD 2»; `TRONCAL` o `REDES` → «TRONCALES Y REDES».
  - Un número de 2 a 4 cifras junto a `CLUSTER`, `LOCACION`, `POZO`, `STATUS` o `ESTADO` → `CASE-NNNN`, si existe.
- Responde: título «‹locación› · ‹frente›». Filas de estado (píldora + nombre + texto); solo aparecen las que tienen datos:
  - **Taladro** — con programación: «‹taladros› · N pozo(s) · entra ‹fecha› · 1.er completamiento ‹fecha› · sale ‹fecha› · ventana de preparación N días desde la entrega de construcción (‹fecha›)»; si no, con eventos: «‹taladro› · N pozo(s) · ‹inicio› → ‹fin›» (estado Info).
  - **Construcción** — «‹aliados› · ejecutado X % vs programado Y % · fin ‹fecha› (pronóstico ‹fecha›) · terminada».
  - **Equipos (tracking)** — «N equipo(s): X recibido(s), Y pendiente(s) (Z sin compra), W atrasado(s)».
  - **Inventario** — «N ítem(s): X en bodega, Y recibido(s) en sitio».
  - **Preservación** — «N equipo(s) · X actividad(es) pendiente(s) · Y vencida(s) · Z con HC1».
  - **AC1** — «X de N certificados · Y vencido(s)».
  - **HC1** — «X de N entregados · Y certificados pendientes».
  - **Dossier** — «X de N aprobados · Y devuelto(s) · Z crítico(s)».
  - **Garantías** — «N garantía(s), X abierta(s)».
  - **QA** — «N registro(s), X abierto(s) · Y NCR».
  - **Asistencias técnicas** — una línea por asistencia de esa locación: «‹ID› ‹vendor› · ‹equipo› · ‹etapa› · programada ‹fecha›».
  - Son clicables (abren el detalle del frente, `F:‹frente›:‹clave›`): Construcción, Equipos (tracking), Preservación, AC1, HC1, Dossier (abre el de HC1), Garantías y QA. No lo son: Taladro, Inventario, Asistencias técnicas.
- Debajo, cuando hay datos:
  - «Alertas»: lista «píldora **Categoría:** texto».
  - «Equipos principales»: tabla Equipo | TAG | Estado | Proveedor | ODB | ETA.
  - «Pozos (RyC ‹fecha›)»: tabla Pozo | Taladro | Inicio | Fin | Eventos (un renglón por pozo, ordenado por inicio).
  - «Garantías»: tabla cuyas cabeceras son los **nombres internos** de los campos del primer registro (`t`, `prov`, `st`, `ap`, `dias`, `niv`).
  - «QA abiertos»: tabla Código | Estado | Fecha | Detalle (excluye CERRADA/CERRADO; máximo 10).
- Enlaces: «Ruta al Arranque →», «Timeline Taladro →», «Asistencias técnicas →». Fuente: «Ruta al Arranque ‹D.ruta_hoy› · RyC ‹D.tal_corte›».
- Sin datos: «Sin información en los dashboards para esta locación.»; si la clave no existe: «No encontré información de ‹clave› en los dashboards.»

###### 9. Pendientes por frente en todas las locaciones → `FRENTES` / `respFrente`

- Dispara (si no hubo locación) con la primera coincidencia de esta lista:

| Palabras | Frente | Título | Pendiente = |
|---|---|---|---|
| `QA`, `NCR`, `NO CONFORMIDAD…`, `HALLAZGO(S)`, `SOLICITUDES TECNICAS` | `qa` | «QA abiertos» | abiertos |
| `DOSSIER…` | `dos` | «Dossier pendientes» | total − aprobados |
| `PRESERVACION` | `pre` | «Preservación» | vencidas × 1000 + pendientes |
| `AC1` / `AC 1` | `ac1` | «AC1 pendientes» | total − certificados |
| `HC1` / `HC 1` | `hc1` | «HC1 pendientes» | total − entregados |
| `CONSTRUCCION`, `OBRA(S)`, `CONSTRUCTOR…` | `cons` | «Construcción» | % programado − % ejecutado |
| `SIN COMPRA`, `EQUIPOS PENDIENTES`, `EQUIPOS ATRASADOS`, `TRACKING`, `POR LLEGAR` | `trk` | «Equipos pendientes» | pendientes |

- Lista las locaciones con datos de ese frente y pendiente > 0. `CRITIC` o `ROJ` → solo las de estado `bad`. Orden: `bad`, `warn`, resto; luego mayor pendiente.
- Responde: título «‹título› · por locación»; texto «**N locación(es)** con pendientes · M en crítico.»; una fila por locación (máximo 40): píldora + nombre + el mismo texto resumen del tipo 8. Clic en la fila → detalle del frente (`F:‹frente›:‹clave›`). Nota: «Haz clic en una locación para ver el detalle.»
- Enlace «Ruta al Arranque →». Fuente: «Ruta al Arranque ‹D.ruta_hoy› · pregunta por una locación para ver el detalle».
- Sin resultados: «No hay locaciones con pendientes de ‹título›.»

###### 10. Una persona → `findPersonas` / `respPersona`

- Búsqueda del nombre (`findPersonas`): parte la pregunta en palabras de 3 letras o más que no sean palabras vacías (lista `STOP`: CUANDO, CUANTO/S/AS, DIAS, DIA, SALE, SALIDA, DESCANSO, ENTRA, INGRESA, INGRESO, REGRESA, VUELVE, TRABAJADO, TRABAJA, TRABAJO, DESDE, QUE, QUIEN/ES, ESTA/N, DONDE, DAME, STATUS, ESTADO, COMPLETO/A, DEL, LOS, LAS, UNA, UNO, PARA, POR, CON, SOBRE, HOY, MANANA, PROXIMO/A, TURNO, HABITACION, HOTEL, CUARTO, FICHA, INFORMACION, INFO, SU, SUS, TIENE, HAY, EN, DE, EL, LA, Y, A, ME). Por persona: +2 por cada palabra igual a una palabra de su nombre; +1 si alguna palabra del nombre empieza por ella (mínimo 4 letras). Se quedan las de puntaje ≥ 2 y, de esas, las del puntaje más alto.
- **Varias personas empatadas:** «Encontré N personas. ¿Cuál?» con un botón por persona (máximo 12); cada botón repite la pregunta original añadiéndole el nombre completo.
- **Una persona:** la respuesta depende de la intención (se evalúan en este orden; gana la primera):
  1. `CUANTOS` o `TRABAJAD…` → «**N días de trabajo** desde el ‹primer registro›: X en campo y Y remotos.» · «Además: Z días de descanso y W de novedades (vacaciones, compensatorios, licencias…).» · y, si su primer registro es el primer día del Schedule: «El Schedule empieza el ‹fecha›; antes de esa fecha no hay registro.»
  2. `DESCANS…`, `SALE`, `SALIDA`, `BAJA`, `LIBRE` → si está trabajando: «**Sale a descanso el ‹fecha›** (‹código›), en N día(s).» (o «No tiene salida programada en el Schedule.») y «Regresa al turno el ‹fecha›.»; si no: «Hoy está en **‹estado›** (desde el ‹fecha›). Regresa el **‹fecha›**.»
  3. `INGRESA`, `ENTRA`, `REGRESA`, `VUELVE`, `SUBE`, `INGRESO` → «**Ingresa el ‹fecha›**, en N día(s).» (o «No tiene un ingreso programado en el Schedule.») y «Hoy: ‹estado›.»
  4. `DIAS` → igual que la 1.
  5. `HABITACION`, `HOTEL`, `CUARTO`, `DUERME`, `COMPA…` → «Habitación: **‹hotel · habitación›**. La comparte con **A** y **B**.» / «No la comparte con nadie.» / «No tiene habitación asignada en el Schedule.»
  6. Sin intención: solo la ficha.
- Siempre, debajo (título = nombre de la persona):
  - Ficha: «Hoy» (descripción del código o «sin registro para hoy»), «Próxima salida» (fecha, «–» o «en descanso desde ‹fecha›»), «Próximo ingreso», «Días trabajados» («N (X campo · Y remoto) desde ‹fecha›»), «Cargo · área» (cargo · especialidad · área), «Turno · ruta», «Habitación».
  - «Próximos 21 días»: una casilla por día desde hoy (se corta si se acaba el Schedule) con el número del día y el código; color según el código (T/E/RUB, D, R, DS/RS/S); al pasar el cursor: «‹fecha› · ‹descripción›».
  - «🏨 ‹hotel · habitación› · N asignado(s), M hoy en campo»: tabla Nombre | Terna | Hoy | Sale | Ingresa con todos los asignados a su habitación (la persona consultada en negrita; filas sin clic).
  - Enlace «Abrir Schedule →». Fuente: «Schedule ‹D.sch.generado› ‹con / sin los cambios en línea›».

###### 11. Lista de personas en una fecha → `respLista`

- Dispara con `QUIEN`, `QUIENES`, `PERSONAL` o `GENTE` (cuando no se reconoció una persona).
- Fecha: hoy; `MANANA` → +1; `PASADO MANANA` → +2; o fecha escrita (`parseFecha`: `d/m`, `d-m`, `d/m/aa(aa)`, o «d [de] mes [de aaaa]»; sin año usa el año actual).
- Tipo (gana el primero):

| Palabras | Título | Códigos |
|---|---|---|
| `INGRES`, `ENTRA`, `SUBE` | «Ingresan» | E |
| `SALE`, `SALEN`, `SALIDA`, `BAJA` | «Salen» | DS, RS, S |
| `REMOT`, `CASA` | «En trabajo remoto» | R, RS |
| `DESCANS` | «En descanso» | D, DS |
| `VACACION`, `NOVEDAD`, `INCAPACI`, `LICENCIA`, `COMPENSA` | «Con novedad» | V, C, CD, L, I, M, NR, DF |
| (ninguna) | «En campo» | T, E, RUB |

- Responde: título «‹tipo› · ‹fecha›»; texto «**N persona(s)**.»; tabla Nombre | Cargo | Área | Código (descripción) | Habitación (la habitación base del archivo), ordenada por área y nombre. Clic en una fila → ventana con la ficha de esa persona. Enlace «Abrir Schedule →». Fuente: igual que el tipo 10.

###### 12. Asistencias de un vendor → `respAT`

- Dispara si alguna palabra de la pregunta (4 letras o más) es igual a una palabra del nombre de un vendor de `D.at`.
- Si resulta una sola asistencia: la ficha del tipo 4. Si son varias: título «Asistencias técnicas · ‹vendor de la primera›», texto «**N asistencia(s)**.», tabla ID | Vendor | Equipo | Ubicación | ODS | Etapa | Programada (primera fecha); clic en una fila → ventana con la ficha de esa asistencia. Enlace «Asistencias técnicas →». Fuente: «Control de asistencias técnicas».

###### 13. Inventario por material → `respInv`

- Se intenta con lo que quede: quita INVENTARIO, BODEGA, CUANTO/A/S, HAY, TENEMOS, QUE, EN, DE, LA, EL, LOS, LAS, DEL, MATERIAL/ES y toma las palabras de 3 letras o más.
- Cada palabra admite sinónimos en inglés (`SINON`, buscando también el singular sin «S»/«ES»): TRANSFORMADOR→TRANSFORMER; BOMBA→PUMP; VALVULA→VALVE; TUBERIA/TUBO→PIPE, TUBE; TABLERO→SWITCHBOARD, PANEL, BOARD; FILTRO→STRAINER, FILTER; VARIADOR→DRIVE, VFD; MEDIDOR→METER, TRANSMITTER; TRANSMISOR→TRANSMITTER; CABLE→CABLE; BRIDA→FLANGE; CODO→ELBOW; TANQUE→TANK; BATERIA→BATTERY; LUMINARIA→LUMINAIRE, LIGHT; EMPAQUE→GASKET; ESPARRAGO→STUD; TORNILLO→BOLT, SCREW.
- Coincide un ítem si **todas** las palabras (o alguno de sus sinónimos) aparecen en descripción + código + ubicación.
- Responde: título «Inventario · "‹palabras›"»; texto «**N ítem(s)** en bodega por **$X**.»; tabla Módulo | Material | Cantidad | UM | Valor, agrupada por módulo + material + unidad, las 15 de mayor valor. Enlace «Inventarios →». Fuente: «Inventario ‹D.inv_corte›».

###### 14. Búsqueda libre → `respLibre`

- Último recurso: palabras de 4 letras o más que no sean palabras vacías. Busca en 6 fuentes: «Personas» (nombre, cargo, área, especialidad), «Locaciones» (clave, nombre, frente), «Asistencias técnicas» (ID, vendor, equipo, ubicación, ODS, nota), «Garantías» (proveedor, equipo, TAG, reporte, ODB, descripción), «Compras (ODB)» (ODB, tipo, proveedor), «Inventario» (código, descripción, ubicación). Primero exige **todas** las palabras; si no hay nada, **alguna** («(coincidencias parciales)»).
- Responde: título «Resultados para "‹palabras›"»; texto «No es una pregunta que reconozca, así que busqué esas palabras en todos los dashboards. Toca un resultado para ver su ficha.»; por fuente, «‹Fuente› · N» y hasta 8 botones («… y N más»). Cada botón lanza una pregunta: el nombre de la persona; `status ‹clave›`; el ID de la asistencia; `garantia ‹reporte u ODB›`; `odb ‹número›`; `inventario ‹material›`. Fuente: «todos los dashboards».

###### 15. No entendida

«No entendí la pregunta. Escribe **ayuda** para ver ejemplos de todo lo que se puede preguntar, o prueba con una persona, una locación (CASE-0580, Centauros, PAD Mito 2), una asistencia (AT-031), un vendor (Schneider), una ODB o un material en bodega.»

##### C. Ventana emergente (`popup`, `popHTML`, `bindPops`)

- Se crea la primera vez que hace falta (`#ask-modal`, con sus propios estilos): fondo oscuro, caja de hasta 1100 px con desplazamiento propio y botón «×» (título «Cerrar (Esc)»).
- Se cierra con «×», con clic fuera de la caja o con `Esc`. Al abrir, sube al inicio.
- Qué la abre y qué muestra, según la acción (`data-pop`):
  - `F:‹frente›:‹clave›` → **detalle de un frente en una locación** (`detFrente`). Título «‹locación› · ‹nombre del frente›» (Preservación, QA, AC1 pendientes, HC1 / dossier, Construcción, Equipos (tracking), Garantías, Dossier, Inventario), píldora de estado y una tabla:
    - `pre`: Equipo | TAG | Ubicación | Vencidas (en rojo si > 0) | Pendientes | Ejecutadas | Última | HC1 (Sí/No); orden: más vencidas, luego más pendientes.
    - `qa`: Código | Tipo | Estado | Fecha | Detalle.
    - `ac1`: Certificado | Subsistema | Estado | Fecha plan | Arranque.
    - `hc1` y `dos`: Certificado | Sistema | Entrega | Fecha plan | Cert. pend. | Dossier.
    - `cons`: Aliado | Frente | Inicio | Fin | Pronóstico | Programado % | Ejecutado %.
    - `trk`: Equipo | TAG | Estado | Proveedor | ODB | ETA; clic en una fila con ODB → la respuesta de esa ODB.
    - `gar`: busca en `D.gar` las garantías del mismo proveedor cuyo equipo coincide en los primeros 25 caracteres; si las hay: Estado | Proveedor | Equipo | Días | Último seguimiento (clic → ficha de la garantía); si no: Estado | Proveedor | Equipo | Apertura | Días.
    - Sin filas: «Sin detalle disponible para este frente en la Ruta al Arranque.»
    - Enlaces: «Ver status completo de la locación →» (abre el status en la misma ventana) y «Ruta al Arranque →». Fuente: «Ruta al Arranque ‹D.ruta_hoy›».
  - `G:‹índice›` → **ficha de una garantía** (`detGar`). Título «Garantía · ‹proveedor›», texto = equipo; ficha «Estado», «Módulo · grupo», «ODB · reporte», «TAG», «Nivel», «Apertura», «Último seguimiento» + «Descripción». Enlace «Dashboard de Garantías →». Fuente: «Seguimiento de garantías al ‹D.gar_corte›».
  - `Q:‹pregunta›` → **cualquier respuesta** de la sección B, dentro de la ventana (ficha de persona, status de locación, asistencia, ODB…).
- Dentro de la ventana, todo sigue siendo navegable: filas y alertas con acción, enlaces `#Q:…` y botones de pregunta abren su contenido **en la misma ventana**.
- Diferencia con la zona de respuesta: ahí los botones de pregunta (ejemplos de ayuda, categorías de alertas, resultados de búsqueda libre, «¿Cuál?») **copian la pregunta al campo y la ejecutan**; no abren ventana.

#### Formularios y escritura

- Campo de pregunta (`#ask-q`): `Enter` ejecuta; `Esc` vacía el campo y la respuesta. La primera vez que recibe el foco empieza a cargar los datos.
- Botón «Preguntar»: ejecuta.
- Botón «✕ Borrar»: vacía el campo y la respuesta, cierra la ventana emergente y devuelve el foco al campo.
- Botones de ejemplo de la portada: copian su texto al campo y ejecutan.
- Mientras carga: «Buscando…». Si falla la carga del JSON: «No se pudieron cargar los datos del buscador (‹mensaje›).»
- No valida ni envía nada a ningún servidor (solo lee).

#### Exportar y otros

- Exportar / imprimir: no tiene.
- Enlaces a otros tableros (constante `LNK` y dos escritos a mano): Schedule, Ruta al Arranque, Timeline Taladro, Asistencias técnicas, Tracking, Inventarios, Dashboard de Garantías. (`LNK.pano`, Panorama 3 meses, está definido pero ninguna respuesta lo usa.)
- Atajos: `Enter` y `Esc` en el campo; `Esc` cierra la ventana.
- Guardado en el navegador: nada.
- Uso desde fuera: `window.ATIP_ASK.responder(pregunta)` devuelve el HTML de la respuesta (o `null` si los datos no han cargado), `load()` carga los datos y `popup(acción)` abre la ventana.

#### Reglas de cálculo

- **Códigos de turno** (`COD`): T Trabajo en campo · E Entrada a turno · RUB Rubiales · D Descanso · R Trabajo remoto · DS Descanso · día de salida · RS Remoto · día de salida · S Cambio de turno · V Vacaciones · C Compensatorio · CD Calamidad doméstica · L Licencia · I Incapacidad / novedad · M Novedad (M) · NR No reporta · DF Día de la familia.
- **Grupos:** en campo (`CAMPO`) = T, E, RUB · salida (`SALE`) = DS, RS, S · fuera (`FUERA`) = D, DS, RS, S, V, C, CD, L, I, M, NR, DF y vacío. «Trabajando» = en campo o R.
- **Código de un día** (`code`): el cambio en línea (`OV`) si existe; si no, el del archivo; vacío si la fecha no está en el Schedule.
- **Situación de una persona** (`personaInfo`):
  - Próxima salida: primer día desde hoy con código de salida; si no hay y está trabajando, primer día con código «fuera» no vacío.
  - En descanso desde: inicio del bloque continuo (`bloque`) de días no trabajados que contiene hoy.
  - Próximo ingreso: si está trabajando y tiene salida, primer día desde la salida con E, o con un código de trabajo cuyo día anterior fue «fuera»; si no, primer día (desde hoy, o desde mañana si trabaja) con E o con código de campo cuyo día anterior no fue campo ni remoto.
  - Días trabajados: desde el primer día con código hasta hoy: campo (T, E, RUB) + remoto (R); aparte, descanso (D, DS, RS, S) y novedades (cualquier otro código).
- **Habitaciones** (misma lógica del Schedule: `filasHab`, `keyAt`, `altAt`, `canon`, `rmState`, `cuarto`):
  - Base: `D.sch.hab`, más las personas asignadas en línea (`rm` con `op:"asg"`) y las personas nuevas con hotel.
  - La habitación de una persona en una fecha es la base, cambiada por sus traslados (`mv`) con «desde» ≤ fecha, en orden de fecha y hora; luego se aplican los renombres de habitación (`ren`) y de hotel (`renh`), hasta 8 saltos.
  - Habitación alterna: si la persona tiene una y no hay traslados, duerme en la alterna cuando su habitación ya tiene 2 personas en campo esa noche y la alterna tiene menos de 2. Quien tiene `rf` no cuenta los días con código RUB.
  - «Hoy en campo» de una habitación: ocupantes con código de campo hoy (sin contar RUB de quien tiene `rf`).
- **Estados** (`ST`): `ok` «Al día» · `warn` «Atención» · `bad` «Crítico» · `info` «Info» · `na` «No aplica».
- **Estado de la fila «Asistencias técnicas» de una locación:** «Atención» si alguna tiene próxima fecha dentro de 45 días y su etapa no contiene «ODS creada», «Lista», «ejecuci», «Ejecutada» ni «Cerrada»; si no, «Info».
- **Formatos:** fechas «d-mes-aaaa» con meses en minúscula de 3 letras (`fd`); números con separador de miles es‑CO y sin decimales (`N`); dinero (`M`): ≥ 1.000 millones → «$X,XX mil M»; ≥ 1 millón → «$X,X M»; menor → «$N».
- **Límites:** 60 locaciones en alertas; 40 filas en garantías y en pendientes por frente; 15 materiales en inventario; 12 personas en «¿Cuál?»; 8 resultados por fuente en búsqueda libre; 10 en «QA abiertos»; 6 próximos eventos por taladro; 21 días en la tira de una persona.

##### Dudas (no se pueden resolver solo con el código)

- La tabla «Garantías» del status de una locación muestra como cabeceras los nombres internos de los campos (`t`, `prov`, `st`, `ap`, `dias`, `niv`); no se sabe si es intencional.
- La columna «Habitación» de las listas del tipo 11 usa la habitación base del archivo, no la calculada con traslados en línea (la ficha de persona sí usa la calculada).
- Los viajes editados en el Schedule (`k:"vu"`) no se leen; el buscador no responde sobre vuelos.


---

<!-- 02_ruta_arranque.md -->
### Ruta al Arranque · Caño Sur Este

Archivo: `Ruta_Arranque/Ejecutable/Dashboard_Ruta_Arranque.html`. Título de pestaña del navegador: «Ruta al Arranque · CSE».
Cruza por **locación** el estado de 11 etapas (compra → campo → preservación → construcción → taladro → AC1 → HC1 → dossier → garantías → IDA → QA). Los semáforos, alertas y porcentajes **vienen ya calculados en los datos**; el tablero los muestra, filtra y detalla.

#### Datos

##### Constante `DATA`
- `meta.hoy` ('2026-12-25'): fecha de generación. Es el «hoy» de todo el tablero (`HOY`); **no se usa la fecha del navegador**.
- `meta.fuentes`: fecha/corte de cada fuente, como texto: `tracking`, `inventarios`, `preservacion`, `dossier`, `facilidades`, `garantias`, `qa`, `taladro`, `estaciones`.
- `tot` — totales globales para las tarjetas de etapa:
  - `trk`: `n` (equipos), `rec` (recibidos), `pend` (pendientes), `late` (tarde o vencidos), `sc` (sin compra)
  - `inv`: `trk` (recibidos en sitio según tracking), `bod` (en bodega según inventario)
  - `pre`: `n` (equipos en preservación), `hc1` (ya entregados a operaciones), `venc` (rutinas vencidas), `pend` (rutinas pendientes)
  - `cons`: `n` (locaciones con construcción), `ok` (entregadas), `tarde` (taladro antes de la entrega)
  - `prog`: `cl` (clústeres en la ruta del taladro), `activos` (con taladro hoy), `aliados[]` (5: DIATECO, MTZ 08, DISCON 17, GTC 010, PYC ANDINOS 08) con `al`, `alcance`, `fin`, `pron`, `prog`, `ejec` (fracciones 0–1); `locs` no se usa.
  - `ac1`: `n`, `ok` (`fac` no se usa) · `hc1`: `n`, `ok` (`fac`, `dos_ok`, `dev` no se usan)
  - `dos`: `n`, `ok`, `dev` (devueltos), `crit` (QA críticos)
  - `gar`: `n`, `ab` (abiertas)
  - `qa`: `asp` (aspectos), `ncr`, `sol` (solicitudes técnicas) abiertos (`dcrit` no se usa)
- `locs` (149 locaciones: 144 de Exteriores y 5 de Estaciones). Cada una:
  - `loc` (nombre, p. ej. 'CASE-0044', 'Estación Centauros (EP1)', 'PAD 3 · Inyección'), `fr` (frente: 'Exteriores' / 'Estaciones')
  - `ruta` (verdadero si está en la ruta del taladro — 19 lo están)
  - `ready` (% de preparación 0–100, o nulo)
  - `al` — alertas: lista de `[severidad, categoría, texto]`; severidad 'bad' o 'warn'; categorías: 'Construcción', 'Preparación', 'Compras', 'Preservación', 'Certificación', 'HC1 / Dossier', 'Dossier', 'Garantías', 'QA'.
  - `S` — estado por etapa. Todas llevan `st` ('ok' / 'warn' / 'bad' / 'info' / 'na'). Campos usados:
    - `trk`: `n`, `ok`, `pend`, `late`, `sc`
    - `inv`: `n` (`trk`, `bod` no se usan); su `st` solo es 'info' o 'na'
    - `pre`: `n`, `venc`, `pend` (`hc1` no se usa)
    - `cons`: `al` (lista de aliados), `ejec` (% entero), `pron` (pronóstico de entrega), `done` (entregada) (`n`, `prog`, `fin`, `abiertas` no se usan)
    - `prog`: `tipo` ('taladro' / 'cronograma' / nulo); si taladro: `taladro` (lista de nombres), `ini`, `fin`, `comp1` (1er completamiento), `pozos`, `dias` (días hasta que llega el taladro); si cronograma: `fin`, `ejec`; siempre `vent` = {`fin`, `dias`} (ventana de preparación; `ini`, `cons`, `cons_ok` no se usan)
    - `ac1`: `n`, `ok`, `venc` · `hc1`: `n`, `ok`, `venc` (`pend`, `cert`, `pab` no se usan)
    - `dos`: `n`, `ok`, `dev`, `crit` · `gar`: `n`, `ab` · `qa`: `ab` · `ida`: solo `st` = 'na'
  - `det` — detalle por etapa (para las ventanas):
    - `trk[]`: `t` (equipo), `tag`, `prov`, `odb`, `eta`, `lleg` ('Recibido', 'Sin compra', 'ETA vencida', '≤30 días', '31–90 días', '>90 días'), `rec` (recibido sí/no), `al` (alertas del equipo)
    - `inv[]`: `src` ('Tracking · recibido en sitio' / 'Inventario · en bodega'), `t`, `tag`, `cant`, `prov`, `alm`, `f`
    - `pre[]`: `t`, `tag`, `ubic`, `venc`, `pend`, `ejec`, `ult`
    - `ac1[]`: `id`, `ss` (subsistema), `st` ('CERRADO' / 'PENDIENTE'), `fp` (fecha programada), `arr` (arranque)
    - `hc1[]`: `id`, `s` (sistema), `ent` ('ENTREGADO' / 'NO ENTREGADO'), `fp`, `cert`, `pend`, `dos` ('ENTREGADO', 'PENDIENTE', 'DEVUELTO', 'ENVIADO' o vacío)
    - `gar[]`: `t`, `prov`, `st` ('ABIERTA' / 'CERRADA'), `ap` (apertura), `dias`, `niv`
    - `qa[]`: `sec` ('aspectos' / 'ncr' / 'soltec' / 'dossier'), `cod`, `st`, `ab` (abierto sí/no), `f`, `d`
  - `cons[]` — actividades de construcción de la locación: `al`, `d`, `ini`, `fin`, `pron`, `prog`, `ejec`
  - `ep[]` — actividades del cronograma de estaciones: `al`, `d`, `fin`, `pron`, `prog`, `ejec`
- Campo derivado: `i` (índice de la locación).

##### Constante `STG` — las 11 etapas (clave · número · nombre largo · nombre corto de columna · enlace)
1. `trk` · 01 · «Compra y llegada» · «Compra» → Tracking_Equipos
2. `inv` · 02 · «En campo · equipos» · «En campo» → Inventarios
3. `pre` · 03 · «Preservación» → Dashboard_Preservación
4. `cons` · 04 · «Entrega de construcción» · «Construcción» → Timeline_Estaciones
5. `prog` · 05 · «Ruta del taladro» · «Taladro» → Timeline_Taladro
6. `ac1` · 06 · «Certificación AC1» · «AC1» → Control_Dossiers (Exteriores)
7. `hc1` · 07 · «Certificación HC1» · «HC1» → Control_Dossiers (Exteriores)
8. `dos` · 08 · «Elaboración de dossier» · «Dossier» → Control_Dossiers (Exteriores)
9. `gar` · 09 · «Garantías» → Garantias
10. `ida` · 10 · «IDA · RBI / RCM» · «IDA» · sin enlace, marcada como **no integrada** (`off`)
11. `qa` · 11 · «NCR y paquete QA» · «QA» → Consolidado_QA

##### Datos de fuera
- No hay `fetch`, APIs ni `localStorage` propios.
- Librería de gráficas ApexCharts 3.45.2 desde CDN (cdnjs). Google Fonts (Rajdhani, Inter). Script compartido `../../Tema/tema.js?v=2` (modo día/noche).
- Lee `location.hash` (ver «Exportar y otros»).

#### Encabezado
- Título: «RUTA AL ARRANQUE · CAÑO SUR ESTE».
- Enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo fijo: «Trazabilidad por locación: **compra** → **en campo** → **preservación** → **programación** (entrega de construcción + taladro) → **certificación AC1 / HC1** → **dossier** → **garantías** → **IDA** → **QA** → **alertas**».
- A la derecha: píldora «● Actualizado <meta.hoy en d-mmm-aa>» y una línea de fuentes: «**Tracking** <fecha> · **Inventarios** … · **Preservación** … · **Dossieres** … · **Dossieres Facilidades** … · **Garantías** … · **QA** … · **RyC taladro** … · **Estaciones** …» (cada valor recortado a 22 caracteres; nombres según `SRCN`; el orden es el de `meta.fuentes`).
- Pie de página: «Ruta al arranque · cruza Tracking, Inventarios, Preservación, Timeline Taladro y Estaciones, Control de Dossieres AC1/HC1, Garantías y Consolidado QA · ATIP Applus+ / Ecopetrol · Caño Sur Este».

#### Filtros
Barra fija al hacer scroll. Estado en el objeto `F`; función de filtro `rows`.

1. **«Frente»** — lista fija: «Todos», «Exteriores», «Estaciones». Inicial: Todos. Filtra por `fr`.
2. **«Locaciones»** — lista fija:
   - «Ruta del taladro + estaciones + en construcción» (**inicial**): locaciones con `ruta` verdadero, **o** del frente Estaciones, **o** con construcción aplicable y sin entregar (`S.cons.st ≠ 'na'` y no `done`).
   - «Todas».
   - «Solo con alertas»: locaciones con al menos una alerta.
3. **«Etapa con problema»** — lista: «Cualquiera» + una opción por cada etapa integrada (10, todas menos IDA) con el texto «<nombre largo> (en rojo)». Inicial: Cualquiera. Deja las locaciones cuya etapa elegida tiene `st = 'bad'`. **También se activa/desactiva con clic en una tarjeta de etapa** (ver Cifras); la tarjeta elegida queda resaltada. (La etapa HC1 solo se puede elegir desde la lista: no tiene tarjeta propia.)
4. **«Buscar locación»** — texto (placeholder «CASE-0610, CUMA, Centauros…»), espera 250 ms. Busca en minúsculas, por «contiene», en el nombre de la locación.

A qué afectan los 4 filtros (todos por igual):
- Pestaña «Matriz por locación»: filas y contador de la pestaña.
- Pestaña «Alertas cruzadas»: gráfica «Alertas por etapa», lista de tarjetas de alertas y contador de la pestaña.
- Pestaña «Programación»: gráfica «Entrega de construcción y ruta del taladro» y tabla «Ventana de preparación por locación».

Lo que **no** se filtra: las 10 tarjetas de etapa (totales globales), la gráfica «Preparación de la ruta del taladro» y la gráfica «Avance de construcción por aliado».

**Limpiar:** botón «Limpiar» (`resetF`) → Frente = Todos, Locaciones = «Ruta del taladro + estaciones + en construcción», Etapa = Cualquiera, búsqueda vacía.

#### Pestañas y vistas
Cuatro pestañas (función `goTab`); la barra de etapas y los filtros quedan siempre arriba.
1. **«Matriz por locación»** (inicial) — con contador = número de locaciones filtradas.
2. **«Alertas cruzadas»** — con contador = suma de alertas de las locaciones filtradas.
3. **«Programación»** — sin contador.
4. **«Cómo usarlo»** — texto de ayuda fijo.

Se puede abrir directamente una pestaña con el `#` de la URL: `#mx`, `#al`, `#pg`, `#gd`.

#### Cifras

##### Barra de etapas — 10 tarjetas (función `pipe`; totales globales de `DATA.tot`, sin filtros)
Cada tarjeta muestra «ETAPA 01…10» (numeración por posición), nombre, valor, texto, barra apilada de proporciones y el enlace «Abrir dashboard ↗» (abre el tablero de origen en pestaña nueva). **Clic en la tarjeta** = activa/desactiva el filtro «Etapa con problema» de esa etapa (`stgClick`). Entre tarjetas hay una flecha «➜».

1. **«Compra y llegada»** — valor «`trk.rec` / `trk.n`». Texto: «equipos recibidos · `late` tarde o vencidos · `sc` sin compra». Barra: recibidos (verde), pendientes con compra = `pend − sc` (amarillo), sin compra (violeta), sobre `n`.
2. **«En campo · equipos»** — valor `inv.trk + inv.bod`. Texto: «equipos en campo · N recibidos en sitio (tracking) · N en bodega (inventario)». Barra: en sitio (verde), en bodega (cian).
3. **«Preservación»** — valor `pre.n − pre.hc1`. Texto: «equipos en preservación · `venc` rutinas vencidas · `pend` pendientes». Barra: en preservación (verde), ya entregados HC1 (gris), sobre `pre.n`.
4. **«Entrega de construcción»** — valor «`cons.ok` / `cons.n`». Texto: «locaciones entregadas por construcción · `tarde` con el taladro antes de la entrega». Barra: entregadas (verde), en curso = `n − ok − tarde` (amarillo), taladro antes (rojo).
5. **«Ruta del taladro»** — valor `prog.cl`. Texto: «clústeres en la ruta del taladro · `activos` con taladro hoy». Sin barra.
6. **«Certificación AC1 · HC1»** (una sola tarjeta para las etapas 06 y 07) — valor «% AC1 · % HC1» = `ac1.ok/ac1.n` y `hc1.ok/hc1.n` redondeados. Texto: «AC1 cerrados · HC1 entregados · Exteriores + Facilidades». Barra: AC1 cerrados (verde) / no cerrados (amarillo). El clic filtra por la etapa AC1.
7. **«Elaboración de dossier»** — valor % = `dos.ok/dos.n`. Texto: «N de N dossieres entregados/avalados · `dev` devueltos · `crit` QA críticos». Barra: entregados (verde), pendientes = `n − ok − dev` (amarillo), devueltos (rojo).
8. **«Garantías»** — valor `gar.ab`. Texto: «garantías abiertas de `gar.n`». Barra: cerradas (verde), abiertas (rojo).
9. **«IDA · RBI / RCM»** — valor «—». Texto: «RBI / RCM: pendiente de integrar (falta listado por locación o TAG)». Atenuada, sin clic, sin enlace; en su lugar dice «por integrar».
10. **«NCR y paquete QA»** — valor `qa.asp + qa.ncr + qa.sol`. Texto: «abiertos: N NCR · N aspectos · N sol. técnicas». Sin barra.

##### Contadores de pestaña
- «Matriz por locación»: locaciones filtradas (`mxView`).
- «Alertas cruzadas»: total de alertas en las locaciones filtradas (`render` / `alView`).

##### Cifra por locación — «Preparación»
- `ready` (%), con barra y color (ver reglas). Aparece en la matriz, en las tarjetas de alertas, en la gráfica de preparación y en la ficha de la locación.

#### Gráficas
Todas con ApexCharts, sin barra de herramientas (sin zoom, sin descarga).

##### 1. «Alertas por etapa» (pestaña Alertas cruzadas; función `alView`)
- Descripción: «Cantidad de alertas cruzadas en las locaciones filtradas · clic para filtrar».
- Barras horizontales apiladas. Categorías fijas (9): Construcción, Preparación, Compras, Preservación, Certificación, HC1 / Dossier, Dossier, Garantías, QA.
- Series: «Bloquea el arranque» (alertas 'bad', rojo) y «Atención» (alertas 'warn', amarillo). Etiquetas con el número (vacías si es 0). Leyenda arriba.
- Datos: alertas de las locaciones filtradas que tienen alguna alerta.
- Interacciones: tooltip estándar; la leyenda puede ocultar series (comportamiento por defecto de la librería). **El texto dice «clic para filtrar», pero el código no tiene ningún evento de clic en esta gráfica.**

##### 2. «Preparación de la ruta del taladro» (pestaña Alertas cruzadas; función `alView`)
- Descripción: «% de etapas listas por clúster, ordenado por llegada del taladro».
- Columnas verticales, una por locación con `ruta` verdadero e inicio de taladro, ordenadas por `S.prog.ini`. Valor = `ready` (0 si es nulo); eje Y hasta 100; etiqueta «N%». Color de cada columna según el % (verde / amarillo / rojo). Rótulo del eje X: nombre de la locación + fecha de llegada del taladro. Sin leyenda.
- Datos: todas las locaciones (no se filtra).
- Interacción: clic en una columna → ficha de la locación.

##### 3. Lista de alertas por locación (pestaña Alertas cruzadas; tarjetas, función `alView`)
- Una tarjeta por locación filtrada con alertas; orden: más alertas rojas primero, luego más alertas en total. Borde rojo si tiene alguna alerta 'bad', amarillo si no.
- Contenido: nombre; «frente · taladro <fecha de llegada> · preparación N%»; lista de alertas «**Categoría** · texto» (categoría en rojo o amarillo).
- Clic → ficha de la locación. Vacío: «Sin alertas con los filtros actuales».

##### 4. «Entrega de construcción y ruta del taladro» (pestaña Programación; función `pgView`)
- Descripción: «Por locación: construcción del aliado (hasta su pronóstico de entrega) y periodo del taladro · sin entrega de construcción no se llevan equipos».
- Gantt de barras de rango horizontales, una fila por locación; eje X de fechas que empieza 182 días antes de hoy (las barras se recortan a ese inicio); línea vertical «hoy». Alto = máx(280, filas × 40 + 90) px.
- Locaciones: las filtradas que están en la ruta con inicio de taladro, o que tienen construcción sin entregar; orden por llegada del taladro (o, si no hay, por pronóstico de entrega).
- Serie «Construcción (hasta entrega)»: desde el inicio más temprano de sus actividades de construcción (o el pronóstico si no hay inicio) hasta `S.cons.pron`. Color: verde translúcido si está entregada, rojo si la etapa está en 'bad', naranja en otro caso.
- Serie «Taladro en la locación» (cian): de `S.prog.ini` a `S.prog.fin`; solo si termina en el año de «hoy» o después.
- Leyenda arriba (puede ocultar series).
- Tooltip propio: nombre; «Construcción <aliados>: N% · entrega <fecha>»; «Taladro <nombres>: ini → fin · 1er completamiento <fecha>»; «Preparación N% · N alertas».
- Clic en una barra → ficha de la locación.

##### 5. «Avance de construcción por aliado» (pestaña Programación; función `pgView`)
- Descripción: «Solo aliados que entregan locaciones con equipos: DIATECO, MTZ 08, DISCON 17, PYC ANDINOS 08 y GTC 010 · % programado vs % ejecutado».
- Barras horizontales agrupadas, una pareja por aliado: «% programado» (cian) y «% ejecutado» (verde), redondeados; eje hasta 100; etiquetas «N%». Rótulo de cada aliado en tres líneas: nombre, alcance, «fin <fecha> · pron. <fecha>».
- Datos: `tot.prog.aliados` (no se filtra). Sin clic.

##### 6. Matriz por locación (pestaña inicial) — ver «Tablas».

#### Tablas

##### 1. Matriz por locación (función `mxView`)
- Leyenda sobre la tabla: «Listo / cerrado» (verde), «En curso / pendiente» (amarillo), «Bloquea el arranque» (rojo), «Informativo» (cian), «Sin datos para la locación» (gris), y «· clic en una celda para ver el detalle · clic en la locación para su ficha completa».
- Columnas: «Locación» (nombre + frente), «Fecha clave», «Preparación», las 11 etapas («Compra», «En campo», «Preservación», «Construcción», «Taladro», «AC1», «HC1», «Dossier», «Garantías», «IDA», «QA»; cada encabezado con el color de su etapa) y «Alertas».
- «Fecha clave»: si aplica construcción, «construcción **entregada**» o «construcción <pronóstico>»; debajo, si hay taladro, «<taladros> ini → fin»; si es cronograma de estaciones, «cronograma estaciones fin <fecha>»; si nada, «—».
- «Preparación»: barra + «N%» con color.
- Celda de etapa: texto resumido (ver reglas, función `cellTxt`) sobre fondo según `st`.
- «Alertas»: número en una píldora (roja si hay alguna 'bad', amarilla si no) o «0».
- Orden: el de los datos. **No se puede ordenar** (los encabezados tienen cursor de mano pero no hay código de ordenamiento). Sin paginación ni límite de filas, sin totales. Búsqueda: la del filtro «Buscar locación».
- Clics: nombre de la locación → ficha de la locación; celda con datos → detalle de esa etapa; píldora de alertas → ficha de la locación. Las celdas «—» (sin datos) no tienen clic.
- Vacío: «Sin locaciones con los filtros actuales».

##### 2. «Ventana de preparación por locación» (pestaña Programación; función `vtView`)
- Descripción: «Desde que construcción entrega la locación (o hoy, si ya está entregada) hasta el 1er completamiento del taladro: en esa ventana se llevan los equipos, se preservan y se solicitan las asistencias técnicas».
- Columnas: «Locación» (nombre + frente), «Aliado», «Construcción» (barra + % ejecutado; verde si entregada, naranja si no; «sin cronograma» si no aplica), «Entrega (pronóstico)» («**entregada** <fecha>» o la fecha), «Taladro llega», «1er completamiento», «Días de ventana», «Equipos en campo» (`S.inv.n`, más «· N por llegar» si `S.trk.pend` > 0), «Estado» (etiqueta, ver reglas).
- Filas: locaciones filtradas con construcción aplicable, o en la ruta con inicio de taladro.
- Orden fijo: primero las ventanas que aún no han pasado, por fecha de fin de ventana ascendente (las que no tienen fecha, al final de ese grupo), luego las ya pasadas; desempate por pronóstico de construcción. No se puede ordenar. Contenedor con scroll (alto máx. 520 px), encabezado fijo. Sin totales.
- Clic en el nombre → ficha de la locación. Vacío: «Sin locaciones con los filtros actuales».

##### 3. Tablas de detalle por etapa (dentro de la ventana; objeto `DET` + función `tbl`)
Sin orden configurable, sin clic en filas, scroll con alto máx. 420 px; vacío: «Sin registros».
- **Compra y llegada:** «Llegada», «Equipo», «TAG», «Proveedor», «ODB», «Alertas». «Llegada» = píldora «Recibido» (verde) o la fecha ETA / el texto de llegada (roja si «ETA vencida», violeta si «Sin compra», amarilla en otro caso).
- **En campo · equipos:** «Origen» (píldora verde si viene de Tracking, cian si de Inventario), «Equipo», «TAG / material», «Cantidad», «Proveedor / almacén», «Fecha».
- **Preservación:** «Equipo», «TAG», «Ubicación», «Vencidas» (en rojo si > 0), «Pendientes», «Ejecutadas», «Última ejecución».
- **Entrega de construcción:** «Aliado», «Actividad», «Inicio», «Fin plan», «Pronóstico», «% prog.», «% ejec.» (verde si ≥ 99,9 %, naranja si no; el % ejecutado se trunca hacia abajo).
- **Ruta del taladro:** si es taladro, una fila: «Taladro», «Inicio», «Fin», «1er completamiento», «Pozos». Si es cronograma: «Aliado», «Actividad», «Fin», «Pronóstico», «% prog.», «% ejec.» (actividades `ep`).
- **Certificación AC1:** «Certificado», «Subsistema», «Estatus», «Fecha programada», «Arranque». Primero los no cerrados. Estatus: verde si CERRADO; rojo si no cerrado y la fecha programada ya pasó; amarillo en otro caso.
- **Certificación HC1:** «HC1», «Sistema», «Entrega», «Fecha prog.», «Cert. pend.», «Pend. abiertos», «Dossier». Primero los no entregados. Entrega: verde / rojo (fecha vencida) / amarillo. Dossier: verde ENTREGADO, rojo DEVUELTO, amarillo lo demás.
- **Elaboración de dossier:** «Origen», «Código / sistema», «Estatus dossier», «Fecha». Une los HC1 que tienen estatus de dossier (origen «HC1») con los registros QA de sección dossier (origen «Dossier QA»; rojo si CRITICO, amarillo si abierto, verde si no).
- **Garantías:** «Estado» (rojo ABIERTA, verde lo demás), «Equipo», «Proveedor», «Apertura», «Días», «Nivel». Primero las no cerradas.
- **NCR y paquete QA:** «Tipo» («Aspecto», «NCR», «Sol. técnica»), «Código», «Estado», «Fecha», «Descripción». Excluye la sección dossier; primero los abiertos. Estado: rojo si abierto y es NCR o CRITICO; amarillo si abierto; verde si cerrado.

#### Detalles y ventanas emergentes
Una sola ventana (la misma para los dos usos). Se cierra con «✕», clic en el fondo o tecla Esc.

##### Ficha de la locación (función `openLoc`)
- La abre: clic en el nombre de la locación (matriz o tabla de ventana), en la píldora de alertas de la matriz, en una tarjeta de la lista de alertas, en una columna de «Preparación de la ruta del taladro» o en una barra de «Entrega de construcción y ruta del taladro».
- Título: nombre de la locación. Subtítulo: «frente · preparación N%» y, si tiene taladro, «· <taladros> del <ini> al <fin>».
- Píldoras: todas sus alertas «Categoría: texto» (rojas o amarillas).
- Cuerpo: una casilla por cada una de las 11 etapas con su nombre largo y el texto resumido de la celda; borde de color según el semáforo; resaltada si está en rojo. Clic en una casilla con datos → detalle de esa etapa.

##### Detalle de etapa (función `openStage`)
- Lo abre: clic en una celda de la matriz o en una casilla de la ficha de la locación.
- Título: «<locación> · <nombre largo de la etapa>». Subtítulo: «frente · <texto resumido de la celda>».
- Enlace «Abrir dashboard de origen ↗» (pestaña nueva) si la etapa tiene enlace.
- Cuerpo: la tabla de detalle de esa etapa (ver Tablas, punto 3).
- No hay botón para volver a la ficha de la locación.

#### Comparación con el corte anterior
No tiene.

#### Exportar y otros
- **Exportar / imprimir:** No tiene.
- **Enlaces a otros tableros** (pestaña nueva): desde cada tarjeta de etapa («Abrir dashboard ↗») y desde el detalle de etapa («Abrir dashboard de origen ↗»): Tracking de Equipos, Inventarios, Preservación, Timeline Estaciones, Timeline Taladro, Control de Dossiers AC1-HC1 (Exteriores; el mismo para AC1, HC1 y Dossier), Garantías y Consolidado QA.
- **Volver:** «⌂ Volver al tablero principal» (`../../index.html`) en el título, y un botón flotante igual (abajo a la derecha) que aparece cuando el enlace del título sale de la pantalla.
- **Teclado:** Esc cierra la ventana.
- **URL:** `#mx` / `#al` / `#pg` / `#gd` abre esa pestaña. Si el `#` contiene «shot» (p. ej. `#al-shot`) se desactivan las animaciones de las gráficas (pensado para capturas).
- **Navegador:** el tablero no guarda nada propio (los filtros y la pestaña no se recuerdan). `tema.js` guarda `cse.tema` (modo día/noche).
- **Modo día / noche:** interruptor ☀/☾ que inserta el script externo `Tema/tema.js`.
- **Aviso de error:** si ocurre un error de JavaScript se muestra una franja roja arriba «JS ERROR: … @línea».
- **Pestaña «Cómo usarlo»** — 7 recuadros de texto fijo:
  - «1 · La locación es la llave»: cada fila es un clúster, centro de maniobra o sistema de estación; ahí se agrupa todo lo de los 11 dashboards.
  - «2 · Semáforo por etapa»: Compra roja si un equipo llega después del taladro o vencido; Construcción roja si el taladro llega antes de la entrega, amarilla mientras no esté al 100 %; Preservación roja si hay rutinas vencidas; AC1 / HC1 rojo si hay fechas programadas vencidas; Dossier rojo si hay devueltos o dossier QA crítico; Garantías rojo si hay abiertas; QA rojo si hay NCR abiertas.
  - «Regla de programación»: hasta que construcción entregue la locación (aliado al 100 %) no se llevan equipos; la ventana de preparación va de esa entrega al 1er completamiento del taladro.
  - «3 · Preparación (%)»: porcentaje de etapas en verde sobre las que aplican; lista para arrancar cuando todas están en verde.
  - «4 · Rutina semanal sugerida»: lunes actualizar fuentes y regenerar; en reunión revisar Alertas cruzadas de los clústeres que el taladro toca en ≤ 90 días; cada alerta con responsable y fecha.
  - «5 · Qué falta integrar»: IDA (RBI / RCM), reporte consolidado de estaciones, TAG único entre tracking, preservación y garantías.
  - «6 · Fuentes»: la misma línea de fuentes del encabezado.

#### Reglas de cálculo
Calculado **en el tablero**:
- **Filtro por defecto de locaciones** (`rows`): en ruta, o frente Estaciones, o construcción sin entregar.
- **Color de la preparación** (`rcol`): ≥ 80 → verde; ≥ 50 → amarillo; < 50 → rojo; nulo → gris.
- **Color de celda por semáforo** (`CLS`): ok → verde; warn → amarillo; bad → rojo; info → cian; na → gris sin clic.
- **Texto de cada celda** (`cellTxt`); si `st = 'na'` siempre «—»:
  - Compra: «ok/n», más « · N⚠» si hay tardíos y « · N s/c» si hay sin compra.
  - En campo: «N equipos».
  - Preservación: «N venc.» si hay vencidas; si no, «N pend.» si hay pendientes; si no, «N al día».
  - Construcción: «entregada <fecha>» si está entregada; si no, «N% · <pronóstico>».
  - Taladro: si es taladro → «taladro terminó» (fin anterior a hoy), «taladro en sitio» (`dias` ≤ 0) o «taladro en N d»; si es cronograma → «N% ejec.».
  - AC1 y HC1: «ok/n», más « · N venc.» si hay vencidos.
  - Dossier: «N devuelto(s)» si hay devueltos; si no, «N QA crítico» si hay críticos; si no, «ok/n».
  - Garantías: «N abiertas» o «N cerradas».
  - QA: «N abiertos» o «sin abiertos».
  - IDA: «—».
- **Estado de la ventana de preparación** (`vtView`, se evalúa en este orden y gana la primera):
  1. Tiene taladro y su fin ya pasó → «Taladro ya pasó» (gris).
  2. El fin de la ventana ya pasó → «1er completamiento ya pasó» (gris).
  3. Sin taladro y construcción entregada → «Entregada · sin taladro en la ventana» (cian).
  4. Construcción en rojo → «Taladro antes de la entrega» (rojo).
  5. Construcción aplicable y sin entregar → «Esperar entrega de construcción» (amarillo).
  6. Ventana con fecha y menos de 30 días → «Ventana corta (N d)» (rojo).
  7. Hay equipos sin llegar → «Llevar equipos · N sin llegar» (naranja).
  8. En otro caso → «Lista para preparar» (verde).
- **Color de «Días de ventana»:** < 30 rojo; < 90 amarillo; resto verde. Solo se muestra si la ventana tiene fecha y no ha pasado.
- **Porcentajes de etapa** (`pct`): redondeo de 100 × a / b (0 si b = 0). Números (`nf`): formato es-CO con 1 decimal máximo. Fechas (`fd`): d-mmm-aa; «—» si falta.
- **Gantt de programación:** inicio del eje = hoy − 182 días; taladro visible solo si termina desde el 1 de enero del año de «hoy».
- **Categoría de alerta → barra de la gráfica:** por coincidencia exacta del texto de la categoría con las 9 fijas.

Calculado **antes** (viene en los datos; el código solo lo muestra, no se puede reconstruir desde este archivo):
- El semáforo `st` de cada etapa por locación, el % `ready`, la lista de alertas con sus textos, `S.prog.dias`, la ventana `vent` y todos los totales de `tot`. Las reglas que el propio tablero declara para esos semáforos son las del recuadro «2 · Semáforo por etapa» y «3 · Preparación (%)» citadas arriba.

#### Dudas / cosas que el código no deja claro
- La gráfica «Alertas por etapa» anuncia «clic para filtrar» pero no tiene evento de clic.
- Las reglas exactas de los semáforos, de `ready` y de las alertas no están en este archivo (las calcula el generador de datos).
- La hoja de estilos trae clases que el HTML no usa (medidores `.gauges`, tarjetas `.kpis`, listas semanales `.wl`, línea de tiempo `.timeline`): no corresponden a ninguna función visible.
- De `tema.js` solo se revisó el inicio y el final del archivo.


---

<!-- 03_timeline_taladro.md -->
### Timeline Taladro · Q3 2026 → Ago 2027

Archivo: `Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html`. Título de pestaña del navegador: «Timeline Taladro · Q3 2026 → Ago 2027 · Caño Sur Este».
El tablero tiene **tres vistas** que comparten encabezado, tooltip y ventana emergente: **RyC**, **Ruta de construcción** y **Comparación**. Cada vista tiene sus propias cifras, filtros y gráficas; por eso cada sección de este inventario está dividida en A (RyC), B (Ruta de construcción) y C (Comparación).

#### Datos

##### Constante `DATA` (RyC — Planeación Andina-Oriente)
- `corte` ('2026-12-08'): fecha de corte del RyC. Se usa en el encabezado, en la línea «CORTE RyC» de las gráficas, en el texto del selector de vista y en la nota de Comparación.
- `fuente` ('RyC_ANDINA y ORIENTE_20261208.xlsm'): nombre del archivo fuente (chip del encabezado).
- `actualizado` ('09-dic-2026'): texto «Actualizado …» del encabezado. Si falta, se usa la fecha de hoy del navegador.
- `ventana` (['2026-07-01','2027-08-31']): ventana del RyC. El código la usa solo en la vista Comparación (`W0`, `W1`). La vista RyC usa constantes fijas equivalentes: `Q_START` = 2026-07-01, `Q_END` = `Q1_END` = 2027-08-31 (427 días).
- `items` (316 eventos). Campos que el código usa:
  - `taladro` (texto, p. ej. 'IESCO T645 - 1000 HP', 'Petroworks 147 - 1500 HP', 'Petroworks 157 - 1000 HP')
  - `codigoProyecta` (ECU17049 / ECU21212 / ECU24091 → módulo), `proyecto` (texto, solo en la ventana emergente)
  - `cluster` (p. ej. 'CASE-0019'), `pozo` (p. ej. 'CAÑO SUR ESTE 0623H'), `uwi` (vacío en todos los datos actuales; se usa en la búsqueda y en la ficha)
  - `tipoPozo`, `clasificacion` (solo en la ficha)
  - `evento` (valores reales: 'MOVILIZACIÓN', 'MOVILIZACIÓN INICIAL', 'PERFORACIÓN', 'COMPLETAMIENTO'; el código también reconoce 'CONEX…' pero no hay ninguno en los datos actuales)
  - `planInicio`, `planFin` (plan táctico), `ini`, `fin` (fechas que se dibujan: reales o proyectadas)
  - `estado` ('ejecutado' / 'curso' / 'proyectado')
  - `desvPlan` (días de desviación del fin frente al plan táctico; puede ser nulo — 240 de 316 lo son)
  - `obs` (observación, solo en la ficha)
  - **No usados por el código:** `intervencion`, `realInicio`, `realFin`.
- Campos derivados al cargar (bloque `ITEMS.forEach`): `id` (índice), `ek` (tipo de evento, función `evKey`), `_i` / `_f` (día de inicio/fin contado desde 2026-07-01, función `dIdx`), `mod` (módulo, función `modOf`), `tal` (clave de taladro según `TAL`), `sp` (nombre corto del pozo, función `shortPozo`).

##### Constante `RUTA` (Ruta de construcción — área de Construcción)
- `fuente` ('RUTA PERFORACION- CSE M3-M4-M5_V39.xlsx'), `version` ('V39'), `hoja` ('Ruta-CSE M3'), `rango` (['2021-12-21','2027-12-31']).
- `leyenda` (5 pares texto/color de la hoja de Excel): **no la usa el código** (los estados y colores salen de la constante `ST`).
- `taladros` (4: 'TALADRO 1 PW 147', 'TALADRO 2 H&P T645', 'TALADRO 3 PW-157', 'TALADRO 4' — este último sin datos), cada uno con:
  - `clusters[]`: `nombre` (p. ej. 'CASE-024 - CONSTRULLANOS'; lo que va antes de « - » es el clúster y lo demás el contratista/notas), `ini`, `fin`, `mod` ('M3'/'M4'/'M5'/''), `nota`. `color` no se usa.
  - `pozos[]`: `pozo`, `ini`, `fin`, `cluster` (nombre del clúster al que pertenece), `equipo` (p. ej. 'VFD 1750 HP', 'SKID 150 KVA'), `estado` ('entregado'/'bodega'/'odb'/'comprar'/'' → `st`, vacío = 'sd'), `prov` (ODB / proveedor).
  - `electricos[]`: `equipo` (p. ej. 'CCP(7-9 Circuitos)', 'SWG 4.16KV'), `ini`, `fin`, `estado`, `prov`, `cluster`.

##### Constantes de configuración
- `TAL` (vista RyC): PW147 = «PETROWORKS 147», 1500 HP, color #ff8c42, coincide con el texto 'Petroworks 147'; PW157 = «PETROWORKS 157», 1000 HP, #f472b6, 'Petroworks 157'; IESCO = «IESCO T645», 1000 HP, #a6ff00, 'IESCO'. Un evento cuyo taladro no coincide queda con clave 'OTRO' y no aparece en tarjetas, carriles ni paneles (sí cuenta en las cifras globales).
- `EV` (tipos de evento): MOV «Movilización» 🚚 #b26bff; PERF «Perforación» ⚙ #00e5ff; COMP «Completamiento» ✓ #22ffb8; CONX «Conexionado» ⚡ #ffd23f; OTRO «Otro» ● #5f7194.
- `VEND` (entrada de vendors, días antes de la 1ra perforación del clúster): SDT «HITACHI · Transformador SDT» 14 d (#ff8c42); CCP «SCHNEIDER · Control CCP» 10 d (#00e5ff); SCC «SCHNEIDER · Control SCC» 7 d (#b26bff); SUT «SLACOL · Variador SUT/VDF» 4 d (#22ffb8).
- `ST` (vista Ruta, estado del equipo): entregado «Entregado al contratista» #00e5ff; bodega «En bodega Caño Sur» #22ffb8; odb «Con ODB sin llegar a campo» #ff5fa2; comprar «Pendiente comprar» #ff3b3b; sd «Sin estado» #5f7194.
- `MODC` (color del borde del clúster por módulo): M3 #8b9dff, M4 #9fbbd8, M5 #c04bff, sin módulo #5f7194.
- `TN` (vista Comparación): PW147 «PETROWORKS 147» #ff8c42; PW157 «PETROWORKS 157» #f472b6; T645 «IESCO T645 (H&P)» #a6ff00.
- `CS` (resultados de la comparación): ok «Coincide» #22ffb8; tarde «Construcción más tarde» #ff8c42; temprano «Construcción más temprano» #00e5ff; tal «Taladro distinto» #b26bff; soloR «Solo en RyC» #ff3b6b; soloC «Solo en Construcción» #ffd23f.

##### Datos de fuera
- No hay `fetch` ni APIs: todos los datos están embebidos.
- Fecha de hoy: la del navegador (`TODAY` / `HOY` = `new Date()` a las 00:00). Posiciona la línea «HOY», la cifra «Perforan en 30 días» y toda la vista Ruta.
- `localStorage` (ver «Exportar y otros»).
- Parámetro de URL `?vista=ruta|cmp|ryc`.
- Recursos externos: Google Fonts (Inter, Orbitron, JetBrains Mono) y el script compartido `../../Tema/tema.js?v=2` (modo día/noche).

#### Encabezado
- Título: «⚡ Timeline Taladro · Q3 2026 → Ago 2027».
- Enlace «⌂ Volver al tablero principal» → `../../index.html` (junto al título).
- Subtítulo: «Ruta y Conexionado · Caño Sur Este · **Corte RyC dd-mmm-aa · Actualizado <DATA.actualizado>**».
- Chips a la derecha: «📄 <DATA.fuente>» y «Live Feed» (texto fijo con punto que parpadea; no hace nada).
- Debajo: selector de vista con tres botones grandes (ver «Pestañas y vistas»).

#### Filtros

##### A. Vista RyC (barra fija al hacer scroll; estado en el objeto `S`; función de filtro `match`)
1. **«Módulo»** — lista. Opciones fijas: «Todos», «M3 · ECU17049», «M4 · ECU21212», «M5 · ECU24091». Inicial: Todos. Filtra por `mod`. Afecta: carriles de «Ruta de taladros», tarjetas «Clústeres en la ventana» y paneles Gantt.
2. **«Taladro»** — lista. Opciones: «Todos» + los 3 de `TAL` como «NOMBRE · HP». Inicial: Todos. Afecta: carriles (solo deja el carril elegido), tarjetas de clúster, paneles Gantt (solo el panel elegido) y resalta la tarjeta del taladro en «Dónde está cada taladro hoy». **También se activa/desactiva con clic en una tarjeta de taladro** (segundo clic lo quita).
3. **«Clúster»** — lista. Opciones: «Todos» + todos los `cluster` distintos de `DATA.items`, ordenados alfabéticamente. Inicial: Todos. Afecta solo a los paneles Gantt; en los carriles y en las tarjetas de clúster no filtra (se ignora con `match(r,{cl:1})`): allí resalta el bloque/tarjeta elegido y atenúa las demás tarjetas. **También se activa con clic en un bloque de «Ruta de taladros» o en una tarjeta de «Clústeres en la ventana»** (segundo clic lo quita); al activarlo así, el clúster se despliega en el Gantt (`expandCluster`) y, si vino del bloque de ruta, la página baja a los paneles.
4. **«Evento»** — lista fija: «Todos», «Movilización», «Perforación», «Completamiento», «Conexionado». Inicial: Todos. Filtra por `ek`. Afecta carriles, tarjetas de clúster y paneles.
5. **«Estado»** — lista fija: «Todos», «Ejecutado», «En curso», «Proyectado». Inicial: Todos. Filtra por `estado`. Afecta carriles, tarjetas de clúster y paneles.
6. **«Buscar pozo»** — texto (placeholder «ej: 0612H»), con espera de 180 ms. Busca en minúsculas, por «contiene», dentro de `pozo + nombre corto + uwi`. Afecta carriles, tarjetas de clúster y paneles.
7. **«Vendors»** — casilla (apagada al inicio). Tooltip: «Proyección de entrada de vendors antes de la 1ra perforación del clúster». No filtra: muestra/oculta los rombos de vendors en las filas de clúster del Gantt. Solo redibuja los paneles.
- Cuando hay filtro de Clúster, Evento, Estado o búsqueda, todos los clústeres de los paneles se muestran desplegados a la fuerza.
- **Las 6 cifras superiores y las tarjetas «Dónde está cada taladro hoy» no responden a ningún filtro.**
- **Limpiar:** botón «↻ Limpiar» → vacía Módulo, Taladro, Clúster, Evento, Estado, búsqueda y apaga Vendors. No cambia el zoom ni qué clústeres están desplegados.

##### B. Vista Ruta de construcción (estado en `RS`; funciones `okPozo`, `okCl`, `okEl`, `hayQ`)
1. **«Taladro»** — lista: «Todos» + nombre de cada taladro de `RUTA.taladros` (el nombre es lo que sigue a «TALADRO n»: «PW 147», «H&P T645», «PW-157»; el «TALADRO 4» queda con nombre vacío). Inicial: Todos (o lo guardado). **También se activa con clic en una tarjeta de taladro.**
2. **«Módulo»** — lista fija: «Todos», «M3», «M4», «M5». Compara con el `mod` del clúster (para pozos y eléctricos, el del clúster al que pertenecen).
3. **«Estado del equipo»** — lista fija: «Todos», «Entregado al contratista», «En bodega Caño Sur», «Con ODB sin llegar a campo», «Pendiente comprar», «Sin estado». Pozos y eléctricos: por su propio estado. Clústeres: se muestran si tienen algún pozo o eléctrico con ese estado.
4. **«Buscar pozo / clúster»** — texto (placeholder «ej: 0471H o CASE 384»), espera 200 ms. Compara sin espacios ni guiones y en minúsculas. Pozo: en `pozo + cluster`. Clúster: en su nombre o en el nombre de alguno de sus pozos. Eléctrico: en `equipo + cluster`, o si su clúster coincide por nombre. Además marca con contorno blanco los pozos cuyo nombre coincide y lleva el scroll al primero.
5. **«Desde»** — lista fija: «Hoy - 1 mes» (inicial; = día 1 del mes anterior a hoy), «Inicio 2026» (2026-01-01), «Toda la ruta (2022)» (= `RUTA.rango[0]`). Define desde qué fecha empieza el Gantt; solo se dibujan barras cuyo `fin` ≥ esa fecha. No afecta a las cifras.
- Los filtros 1–4 afectan a las 6 cifras y al Gantt. Las tarjetas «Dónde está cada taladro hoy · según Construcción» no se filtran.
- **Limpiar:** botón «↻ Limpiar» → Taladro, Módulo, Estado y búsqueda vacíos, Desde = «Hoy - 1 mes», zoom = Quincena.

##### C. Vista Comparación (estado en `CST`)
1. **«Taladro»** — lista: «Todos», «PETROWORKS 147», «PETROWORKS 157», «IESCO T645 (H&P)». Afecta cifras, Gantt y las dos tablas.
2. **«Resultado»** — lista: «Todos» + los 6 resultados de `CS`. **Solo afecta a la tabla «Diferencias por pozo»** (no a las cifras, ni al Gantt, ni a la tabla por clúster).
3. **«Tolerancia»** — lista fija: «0 días», «± 2 días» (inicial), «± 5 días», «± 7 días». Cambia la clasificación de cada pozo y el color de los chips Δ; por tanto afecta todo (cifras, Gantt, tablas y el contador «N diferencias» del selector de vista).
4. **«Buscar pozo / clúster»** — texto (placeholder «ej: 0613H o CASE-0580»), espera 200 ms. Busca sin espacios ni guiones en `llave del pozo + pozo y clúster del RyC + pozo y clúster de Construcción`. Afecta al Gantt y a la tabla por pozo (no a las cifras ni a la tabla por clúster).
- **Limpiar:** botón «↻ Limpiar» → tolerancia ± 2, Taladro y Resultado en Todos, búsqueda vacía, zoom Quincena.

#### Pestañas y vistas
- **Selector de vista** (3 botones; función `vista`, expuesta como `window.vistaTT`):
  - «RyC · Ruta y Conexionado» — subtexto «Planeación Andina-Oriente · **Corte dd-mmm-aa**».
  - «Ruta de construcción» — subtexto «Construcción · **V39 · RUTA PERFORACION- CSE M3-M4-M5_V39**» (versión + nombre de archivo sin extensión).
  - «Comparación» — subtexto «RyC vs Ruta de Construcción · **N diferencias**» (N = pozos cruzados cuyo resultado no es «Coincide», con la tolerancia vigente y sin filtros).
  - Muestra una vista y oculta las otras dos; guarda la elegida. Vista inicial: `?vista=` de la URL, si no la guardada, si no RyC.
- **Zoom** (un control por vista; segmentado «Mes / Quincena / Semana»): cambia los píxeles por día del Gantt.
  - RyC: 5 / 9 / 16 px por día; inicial 9 (Quincena) o lo guardado. Al cambiar, redibuja los paneles y los lleva a hoy.
  - Ruta de construcción y Comparación: 3 / 6 / 12 px por día; inicial 6.
- **Botón «◉ HOY»** (uno por vista): desplaza el Gantt hasta la fecha de hoy. RyC: deja hoy 35 días a la derecha del borde, con desplazamiento suave (`goToday`). Ruta: deja hoy al 15 % del ancho; si hay búsqueda con coincidencia, va a la primera coincidencia (`irHoy`). Comparación: hoy al 35 % del ancho.
- **RyC — botones «⊞» y «⊟»** de la barra: «Expandir todos los clústeres» (además reabre los paneles plegados) y «Contraer todos los clústeres».
- **RyC — por panel de taladro:** clic en la cabecera pliega/despliega el panel completo (no se guarda); botones «⊞ Expandir» / «⊟ Contraer» despliegan/contraen los clústeres de ese taladro.
- **RyC — por clúster:** clic en la etiqueta del clúster o en su barra resumen despliega/contrae sus pozos (se guarda).
- **Estado inicial de despliegue (RyC):** la primera vez (sin nada guardado) se abren los clústeres que no están «TERMINADO»; después se respeta lo guardado.

#### Cifras

##### A. Vista RyC — 6 tarjetas (función `renderKPIs`; sobre todos los eventos, sin filtros; no tienen clic)
1. **«Taladros»** = cantidad de taladros de `TAL` con al menos un evento. Texto: «N eventos en la ventana» (total de `items`).
2. **«Pozos»** = cantidad de `pozo` distintos. Texto: «N clústeres por taladro» (cantidad de parejas taladro+clúster).
3. **«Pozos perforados»** = «ejecutados / total» de eventos de perforación (`ek = PERF`; ejecutados = `estado = 'ejecutado'`). Texto: «X% de la perforación de la ventana» (sin decimales).
4. **«Perforan en 30 días»** = pozos distintos con un evento de perforación no ejecutado cuyo `ini` − hoy ≤ 30 días (no hay límite inferior: incluye los que ya debieron iniciar). Texto: «pozos con perforación ≤ <hoy+30 días>».
5. **«En curso»** = eventos con `estado = 'curso'`. Texto: «eventos activos al corte <corte>».
6. **«Fin vs plan táctico»** = «tarde / total», donde total = eventos ejecutados con `desvPlan` no nulo y tarde = los de `desvPlan > 0`. Texto: «eventos ejecutados que terminaron después del plan».

Cifras secundarias de la vista RyC:
- **Cabecera de cada panel de taladro** (función `renderPanels`, sobre los eventos filtrados de ese taladro): línea «HP · N clústeres · N pozos · N eventos · N ejecutados» y cuatro mini-cifras: «Moviliz.» (eventos MOV), «Perforar» (PERF), «Completar» (COMP), «Ejecutado» (% = ejecutados / eventos, redondeado).
- **«Clústeres en la ventana»**: texto «N clústeres · clic para filtrar».

##### B. Vista Ruta de construcción — 6 tarjetas (función `kpis`; responden a Taladro, Módulo, Estado del equipo y búsqueda; sin clic)
Se cuentan solo elementos con `fin` ≥ hoy.
1. **«Clústeres por perforar»** = clústeres que pasan el filtro. Texto: «desde hoy hasta <RUTA.rango[1]>».
2. **«Pozos por perforar»** = pozos que pasan el filtro. Texto: «según la ruta de Construcción».
3. **«Entregado al contratista»** = pozos + eléctricos con estado 'entregado'. Texto: «equipos de pozo + CCP / trafo».
4. **«En bodega Caño Sur»** = ídem con estado 'bodega'.
5. **«Con ODB sin llegar»** = ídem con estado 'odb'.
6. **«Pendiente comprar»** = ídem con estado 'comprar'.

##### C. Vista Comparación — 6 tarjetas (función `renderCmp`; solo responden a Taladro y Tolerancia; sin clic)
1. **«Pozos en ambas rutas»** = pozos que están en RyC y en Construcción. Texto: «ventana RyC <W0> → <W1>».
2. **«Coinciden»** = resultado 'ok'. Texto: «inicio y fin dentro de ± N días».
3. **«Construcción más tarde»** = resultado 'tarde'. Texto: «mediana Δ fin: ±X d» (mediana de Δ fin de los pozos en ambas rutas; con cantidad par toma el elemento superior).
4. **«Construcción más temprano»** = resultado 'temprano'. Texto: «diferencias mayores a ± N días».
5. **«Solo en RyC»** = resultado 'soloR'. Texto: «pozos que Construcción no tiene».
6. **«Solo en Construcción»** = resultado 'soloC' **+** resultado 'tal'. Texto: «en la ventana · N con taladro distinto».

#### Gráficas

##### A1. «Dónde está cada taladro hoy» (vista RyC; tarjetas, función `renderNow`)
- Subtítulo: «Clic para ver solo ese taladro». Una tarjeta por taladro de `TAL`, sin filtros.
- Evento mostrado: el primero «en curso»; si no hay, el último ejecutado; si no, el primero de la lista (orden por `ini`).
- Contenido: «⛏ NOMBRE» y HP; icono del tipo de evento (animado si está en curso); rótulo «● En curso · », «Último ejecutado · » o «Próximo · » + nombre del evento; pozo corto + clúster; «ini → fin»; lista de hasta 3 eventos siguientes no ejecutados («SIGLA · pozo clúster» y fecha de inicio) o «Sin eventos posteriores en la ventana»; «Avance de la ruta en la ventana» = ejecutados / eventos del taladro, con barra.
- Interacción: clic = filtro Taladro (alternar). La tarjeta del taladro filtrado queda resaltada.

##### A2. «Ruta de taladros · Q3 2026 → Ago 2027» (vista RyC; carriles por taladro, función `renderRoute`)
- Subtítulo: «Secuencia de clústeres por taladro · clic en un bloque para filtrar el clúster».
- Eje X: días de 2026-07-01 a 2027-08-31, ajustado al ancho disponible (se recalcula al cambiar el tamaño de la ventana). Cabecera con meses (con año si hay espacio) y trimestres «Q3 · 2026», «Q4 · 2026», «Q1 · 2027», «Q2 · 2027», «Q3 · 2027».
- Un carril por taladro: etiqueta «⛏ NOMBRE» + «N clústeres · N pozos».
- Un bloque por clúster, desde su primer hasta su último evento; color del taladro; atenuado si el clúster está terminado; contorno blanco si es el clúster filtrado. Texto dentro (si cabe): clúster abreviado (CASE-→C-, CUMA-→CU-) y «N pz · dd-mmm». En la base del bloque, una franja por cada evento con el color del tipo de evento (semitransparente si es proyectado).
- Líneas verticales: inicio de cada mes (más marcadas en oct, ene y abr), línea punteada «CORTE RyC» y línea «HOY».
- Datos: eventos filtrados por Módulo, Taladro, Evento, Estado y búsqueda (no por Clúster).
- Interacciones: tooltip nativo «clúster · N pozos · ini → fin»; clic = filtro Clúster (alternar) + despliega el clúster en el Gantt + baja a los paneles.

##### A3. «Clústeres en la ventana» (vista RyC; tarjetas, función `renderCards`)
- Una tarjeta por pareja taladro+clúster, ordenadas por inicio. Mismos filtros que A2.
- Contenido: clúster; etiqueta de estado «Terminado» / «En ejecución» / «Próximo»; «taladro · módulos · N pozos»; barra apilada con la proporción de eventos MOV / PERF / COMP / CONX; «ini → fin»; % de avance.
- Interacción: clic = filtro Clúster (alternar) + despliega el clúster en el Gantt. La elegida queda resaltada y las demás atenuadas.

##### A4. Gantt por taladro (vista RyC; un panel por taladro, función `renderPanels`)
- Columna fija a la izquierda «Clúster · pozo» / «Próximo»; línea de tiempo desplazable 2026-07-01 → 2027-08-31 a 5/9/16 px por día.
- Cabecera de tiempo: meses y número de día de cada lunes (todos los lunes con zoom Quincena o Semana; solo el primer lunes de cada mes con zoom Mes). Fondo con franjas semanales, líneas de mes, línea punteada del corte y línea «HOY».
- **Fila de clúster:** flecha de despliegue, nombre, «N pozos», etiqueta «TERMINADO» / «EN EJECUCIÓN» / «PRÓXIMO». Barra resumen del primer al último evento con relleno = % de avance y texto «ini → fin · X%». Con «Vendors» activo: 4 rombos (SDT, CCP, SCC, SUT) colocados 14 / 10 / 7 / 4 días antes de la primera perforación del clúster (o de su inicio si no tiene perforación), con tooltip nativo «<vendor> · N d antes de perforar».
- **Fila de pozo** (si el clúster está desplegado), ordenadas por su primer evento: nombre corto del pozo; a la derecha el próximo evento no ejecutado («SIGLA dd-mmm», color del evento) o «✔ listo» si todo está ejecutado. Una barra por evento, color según tipo: sólida = ejecutado, rayada = proyectado, con brillo intermitente = en curso; sigla del evento dentro si cabe (≥ 30 px).
- Sin resultados: «— Sin eventos con los filtros aplicados —».
- Pie del panel: «⇄ Arrastra para mover el timeline · Shift + rueda para desplazar horizontal» y «01-jul-26 → 31-ago-27».
- Interacciones: pasar el cursor por una barra de evento → tooltip; clic en una barra de evento o en el nombre del pozo → ventana emergente (el nombre abre el primer evento del pozo); clic en etiqueta o barra del clúster → desplegar/contraer; arrastrar con el ratón para desplazar en ambos sentidos (un arrastre no cuenta como clic); el scroll de cada panel se conserva al redibujar; posición inicial = corte − 40 días. Alto máximo del panel: 66 % de la ventana (tope 760 px) con scroll vertical.
- Leyenda (texto fijo): Movilización, Perforación, Completamiento, Conexionado, «Sólido = ejecutado», «Rayado = proyectado», «HOY», «Corte RyC», «⇄ Arrastra el timeline con el mouse o usa Shift + rueda».

##### B1. «Dónde está cada taladro hoy · según Construcción» (vista Ruta; tarjetas, función `kpis`)
- Subtítulo: «Clic para ver solo ese taladro». Una tarjeta por taladro de `RUTA`, sin filtros.
- Contenido: nombre y «TALADRO n · <nombre> en RyC»; icono ⛏ si hay pozo en perforación hoy, ⌛ si no; clúster vigente hoy (o «Entre clústeres · terminó <último clúster>»); pozo vigente hoy (o «—»); «ini → fin · equipo» (o «s/equipo»); si hay clúster vigente: «Pozos del clúster terminados» = pozos con `fin` < hoy / pozos del clúster, con barra; lista de los 3 clústeres siguientes (nombre + fecha de inicio, punto del color del módulo) o «Sin clústeres siguientes en la ruta».
- Interacción: clic = filtro Taladro (alternar).

##### B2. Gantt de la ruta de construcción (vista Ruta; función `renderRuta`)
- Eje X: de la fecha «Desde» a `RUTA.rango[1]`; cabecera de meses «mmm aa»; línea «HOY».
- Por cada taladro (según filtro), 4 filas con etiqueta fija a la izquierda:
  1. Encabezado: nombre + «TALADRO n · … en RyC · N pozos».
  2. «Clúster · contratista»: barra por clúster con su nombre completo; borde del color del módulo.
  3. «Pozos · equipo (skid / VFD)»: barra por pozo (nombre sin el prefijo CASE); color según estado del equipo; contorno blanco si coincide con la búsqueda.
  4. «CCP / Trafo / TBT»: barra punteada por equipo eléctrico; color según estado.
- Leyenda: los 5 estados, «Clúster M3», «Clúster M4», «Clúster M5», «Línea punteada = CCP / Trafo / TBT», «⇄ Arrastra con el mouse o usa Shift + rueda».
- Nota bajo la gráfica: «Fuente: **<archivo>** (Construcción) · hoja <hoja> · fechas tomadas de la celda combinada de cada bloque y estado según el color de la leyenda de la hoja.»
- Interacciones: tooltip al pasar el cursor (ver «Detalles y ventanas emergentes»); arrastre horizontal con el ratón; al redibujar se posiciona en hoy o en la primera coincidencia de búsqueda. **Las barras no tienen clic** (no abren ficha).

##### C1. «Ruta por taladro · RyC vs Construcción» (vista Comparación; función `gantt`)
- Subtítulo: «Barra sólida = RyC · barra punteada = Construcción (color según la diferencia)».
- Eje X: desde el día 1 del mes de la fecha más temprana (o del inicio de la ventana RyC) hasta la más tardía (o el fin de la ventana); meses «mmm aa»; línea «HOY»; zonas fuera de la ventana del RyC sombreadas.
- Por cada taladro (PW147, PW157, T645), 5 filas:
  1. Encabezado: nombre + «N pozos».
  2. «Clúster · RyC»: barra sólida por clúster del RyC (mín. inicio → máx. fin de sus pozos), texto «clúster · N pz», color del taladro.
  3. «Clúster · Construcción»: barra punteada gris por clúster de Construcción (nombre antes de « - »), texto «clúster · N pz».
  4. «Pozos · RyC»: barra sólida por pozo (1ra perforación → último completamiento), color del taladro.
  5. «Pozos · Construcción»: barra punteada por pozo, color según el resultado de la comparación.
- Datos: todos los pozos cruzados, filtrados por Taladro y búsqueda (no por Resultado).
- Leyenda: los 6 resultados, «Fuera de la ventana del RyC», «⇄ Arrastra con el mouse o usa Shift + rueda».
- Interacciones: tooltip (ver más abajo); arrastre horizontal; al redibujar se centra en hoy (35 %). Sin clic.

#### Tablas

##### C2. «Diferencias por clúster» (vista Comparación; función `tablaCl`)
- Subtítulo: «Inicio = 1ra perforación · fin = último completamiento · Δ = Construcción − RyC (días)».
- Columnas: «Taladro», «Clúster RyC», «Clúster Construcción» (uno o varios, separados por « · »), «RyC» (ini → fin), «Construcción» (ini → fin), «Δ inicio», «Δ fin», «Pozos RyC / Constr.» (en amarillo si los dos números difieren).
- Filas: una por taladro + clúster del RyC; los pozos que solo están en Construcción se suman al clúster que comparte nombre de clúster de Construcción, o forman una fila con «—» en «Clúster RyC».
- Orden fijo: por taladro y luego por fecha de inicio (RyC, o Construcción si no hay RyC). **No se puede ordenar** (los encabezados tienen cursor de mano pero no hay código de ordenamiento).
- Solo responde al filtro Taladro (y a la Tolerancia para el color de los chips). Sin búsqueda propia, sin paginación (contenedor con scroll, alto máx. 620 px, encabezado fijo), sin totales, sin clic en filas.

##### C3. «Diferencias por pozo» (vista Comparación; función `tablaPz`)
- Subtítulo dinámico: «N pozos · ordenados por taladro y fecha del RyC».
- Columnas: «Taladro», «Pozo» (llave normalizada, p. ej. CASE-0623), «Clúster» (el del RyC; si no hay, el de Construcción), «RyC (perf → comp)», «Construcción», «Δ inicio», «Δ fin», «Resultado» (punto de color + nombre), «Equipo (Construcción)».
- Orden fijo: taladro y fecha de inicio. **No se puede ordenar.** Responde a Taladro, Resultado, Tolerancia y búsqueda. Sin paginación (scroll, alto máx. 620 px), sin totales, sin clic en filas.

Las vistas RyC y Ruta de construcción no tienen tablas.

#### Detalles y ventanas emergentes

##### Ventana emergente del evento (vista RyC; función `openModal`)
- La abre: clic en una barra de evento del Gantt; clic en el nombre de un pozo (abre su primer evento); clic en una línea de «Secuencia del pozo» dentro de la misma ventana.
- Cabecera: «<icono> <EVENTO> · EJECUTADO | EN CURSO | PROYECTADO»; título = nombre completo del pozo; subtítulo «clúster · taladro · códigoProyecta proyecto». Color de la ventana según el tipo de evento.
- Campos: «Clúster», «Módulo», «Taladro», «Clasificación», «Tipo pozo», «UWI».
- Dos recuadros: «Plan táctico» (planInicio → planFin) y «Real (RyC)» o «Proyectado (RyC)» (ini → fin).
- Si hay `desvPlan`: mensaje «⚠ Termina N días después del plan táctico» (rojo), «✔ Termina N días antes del plan táctico» (verde) o «✔ Termina en la fecha del plan táctico».
- Si hay `obs`: «Obs: …».
- «Secuencia del pozo»: todos los eventos del mismo pozo ordenados por inicio; cada línea: evento · estado (ejecutado / en curso / proyectado), «ini → fin» y «±N d» (desvPlan). Clic en una línea abre ese evento.
- Se cierra con «×», clic en el fondo o tecla Esc.

##### Tooltip de evento (vista RyC; al pasar por una barra de evento)
- Título «<icono> EVENTO · pozo corto»; «Clúster»; «Real» / «Real / en curso» / «Proyectado» = ini → fin; «Plan táctico» = planInicio → planFin; «Fin vs plan» = ±N días (rojo si > 0, verde si no), solo si hay `desvPlan`.

##### Tooltip de la ruta de construcción (vista Ruta; al pasar por cualquier barra)
- Clúster: nombre; taladro; «ini → fin · módulo» (o «sin módulo»); «N pozos: lista»; «Eléctrico: equipo (estado) · …» si hay; «Nota: …» si hay.
- Pozo: nombre; taladro; «ini → fin · N días»; «Clúster: …»; «Equipo: …»; «Estado: …»; «ODB / proveedor: …» si hay.
- Equipo eléctrico: igual que pozo pero sin la línea «Equipo».

##### Tooltip de la comparación (vista Comparación; al pasar por cualquier barra)
- Pozo: llave; taladro; resultado; «RyC: ini → fin · clúster» (o «—»); «Construcción: ini → fin · clúster» (o «—»); «Δ inicio ±N d · Δ fin ±N d» si está en ambas; «Taladro en Construcción: …» si el resultado es «Taladro distinto».
- Clúster: nombre; taladro; «RyC: ini → fin» o «Construcción: ini → fin»; «N pozos».

#### Comparación con el corte anterior
No tiene comparación contra un corte anterior. Lo que sí compara (vista «Comparación») es **dos fuentes del mismo momento**: el RyC de Planeación contra la Ruta de construcción.
- Nota fija: «Comparación entre el **RyC con corte dd-mmm-aa** (Planeación Andina-Oriente) y la **Ruta de construcción V39**. Para cada pozo, el RyC va desde el inicio de la perforación hasta el fin del completamiento; Construcción, la barra del pozo en su ruta. **Δ = Construcción − RyC**: positivo = Construcción lo programa más tarde.»
- Se muestra con: 6 cifras, Gantt de doble barra por taladro, tabla por clúster, tabla por pozo y chips Δ de color (ver reglas).
- Además, en la vista RyC, cada evento se compara contra el **plan táctico** (`desvPlan`: cifra «Fin vs plan táctico», tooltip y ventana emergente).

#### Exportar y otros
- **Exportar / imprimir:** No tiene (ni CSV, ni Excel, ni botón de imprimir).
- **Enlaces:** «⌂ Volver al tablero principal» (`../../index.html`) en el título, y un botón flotante igual (abajo a la derecha) que aparece cuando el enlace del título sale de la pantalla.
- **Teclado:** Esc cierra la ventana emergente. Desplazamiento horizontal con Shift + rueda (comportamiento nativo del navegador, anunciado en los textos).
- **Se guarda en el navegador (`localStorage`):**
  - `ttv2.px` — zoom de la vista RyC.
  - `ttv2.open` — lista de clústeres desplegados (llave «taladro|clúster»).
  - `ttv2.ruta` — filtros de la vista Ruta (taladro, módulo, estado, desde, zoom; la búsqueda no se restaura).
  - `ttv2.cmp` — filtros de la vista Comparación (tolerancia, taladro, resultado, zoom; la búsqueda no se restaura).
  - `ttv2.vista` — última vista abierta.
  - `cse.tema` — modo día/noche (lo maneja `tema.js`).
  - Los filtros de la vista RyC y los paneles plegados no se guardan.
- **URL:** `?vista=ruta` o `?vista=cmp` abre directamente esa vista.
- **Modo día / noche:** interruptor ☀/☾ que inserta el script externo `Tema/tema.js` (común a todos los tableros); se sincroniza entre pestañas y se oculta al imprimir.
- **Textos de ayuda:** subtítulos de sección, leyendas y pies citados arriba.

#### Reglas de cálculo
- **Tipo de evento** (`evKey`, por el inicio del texto en mayúsculas): MOVIL… → MOV; PERFOR… → PERF; COMPLET… → COMP; CONEX… → CONX; otro → OTRO.
- **Módulo** (`modOf`, por `codigoProyecta`): ECU17049 → M3; ECU21212 → M4; ECU24091 → M5; otro → vacío.
- **Taladro del evento** (bloque `ITEMS.forEach`): primer `TAL` cuyo texto `match` esté contenido en `taladro`; si ninguno, 'OTRO'.
- **Nombre corto del pozo** (`shortPozo`): quita «CAÑO SUR ESTE» / «CANO SUR ESTE» y «CUMANDAY» (con guion opcional) y los guiones/espacios de los extremos.
- **Formato de fecha** (`fd`): dd-mmm-aa en español.
- **Agrupación por clúster** (`groupClusters`): llave taladro+clúster; inicio = menor `ini`, fin = mayor `fin`; pozos y módulos distintos; **% de avance = (ejecutados + 0,5 × en curso) / eventos**; **estado**: «terminado» si todos los eventos están ejecutados; «en ejecución» si hay alguno ejecutado o en curso; «próximo» en otro caso. Orden por inicio.
- **Trimestres** (`renderRoute`): Q3·2026 = 01-jul a 30-sep-2026; Q4·2026 = 01-oct a 31-dic-2026; Q1·2027 = 01-ene a 31-mar-2027; Q2·2027 = 01-abr a 30-jun-2027; Q3·2027 = 01-jul a 31-ago-2027.
- **Desviación** (`desvPlan`): > 0 = terminó/termina después del plan (rojo); ≤ 0 = verde.
- **Vendors** (`VEND` en `renderPanels`): día = (primera perforación del clúster) − 14 / 10 / 7 / 4.
- **Vista Ruta — «hoy»:** un clúster/pozo está vigente si `ini` ≤ hoy ≤ `fin`; «por perforar» = `fin` ≥ hoy; pozo terminado = `fin` < hoy.
- **Vista Ruta — taladros** (`TALS`): color por texto: contiene 147 → #ff8c42; 157 → #f472b6; 645 / IESCO / H&P → #a6ff00; otro → #00e5ff. Equivalencia con RyC: 147 → «Petroworks 147», 157 → «Petroworks 157», 645 → «IESCO T645».
- **Comparación — llave de taladro** (`TK`): contiene 147 → PW147; 157 → PW157; 645 → T645.
- **Comparación — llave de pozo** (`PK`): prefijo CUMA / WDCS / CASE (según el texto) + el primer número de 2 a 4 dígitos, rellenado a 4 cifras (p. ej. «CAÑO SUR ESTE 0623H» → CASE-0623).
- **Comparación — pozo en RyC** (objeto `RY`): inicio = menor `ini` de sus perforaciones; fin = mayor `fin` de sus completamientos, o el fin de la perforación si no tiene completamiento. Pozos sin perforación se descartan.
- **Comparación — pozo en Construcción** (objeto `RU`): la primera aparición del pozo en `RUTA` (ini, fin, clúster, taladro, equipo).
- **Comparación — resultado por pozo** (`cruzar`):
  - No está en Construcción → «Solo en RyC».
  - Δ inicio = ini Construcción − ini RyC; Δ fin = fin Construcción − fin RyC (días).
  - Taladro distinto entre las dos fuentes → «Taladro distinto».
  - Si |Δ inicio| > tolerancia o |Δ fin| > tolerancia: se toma el Δ de mayor valor absoluto (el de inicio en caso de empate); positivo → «Construcción más tarde», negativo → «Construcción más temprano».
  - En otro caso → «Coincide».
  - Pozo de Construcción que no está en RyC y cuya barra toca la ventana del RyC (`ini` ≤ fin de ventana y `fin` ≥ inicio de ventana) → «Solo en Construcción». Fuera de la ventana no se lista.
  - Orden: taladro y fecha de inicio.
- **Chip Δ** (`chip`): |Δ| ≤ tolerancia → verde; Δ > 0 → naranja; Δ < 0 → cian; sin dato → «—».
- **Nombre corto de clúster de Construcción** (`shortC`): texto antes de « - ».
- **Escalas:** RyC 5 / 9 / 16 px por día; Ruta y Comparación 3 / 6 / 12 px por día.

#### Dudas / cosas que el código no deja claro
- El filtro de eventos «Conexionado» y su color existen, pero en los datos actuales no hay ningún evento de conexionado.
- En `gridHTML` hay una franja rayada «fuera de ventana» a partir de 2027-09-01 que con la ventana actual queda con ancho 0 (no se ve).
- En la tabla por clúster de Comparación, un pozo «Solo en Construcción» de un taladro que no sea 147 / 157 / 645 (p. ej. «TALADRO 4») haría fallar la función (`TN[x.tal]` no existe); hoy no ocurre porque «TALADRO 4» no tiene pozos.
- De `tema.js` solo se revisó el inicio y el final del archivo (interruptor y almacenamiento); su conversión de colores no forma parte de este inventario.


---

<!-- 04_panorama.md -->
### Panorama 3 meses · Caño Sur Este

Archivo: `Panorama_3_Meses/Ejecutable/Panorama_3_Meses.html` (un solo HTML; título de la pestaña del navegador: «Panorama 3 meses · CSE»).

El código no tiene funciones con nombre para casi nada: se ejecuta de corrido al cargar. Las únicas funciones con nombre son `panes(k)` (arma los 9 paneles de cada ficha), `aplicar()` (aplica los filtros a las fichas), `abrir(c, p)` (abre un panel en una ficha) y las utilidades `fd`, `pct`, `st`, `tbl`, `T`, `N`, `LL`, `grp`, `gE`, `dd`, `cop`, `qn`. Donde no hay función, se indica el bloque.

Orden real de la página: encabezado → 8 cifras → línea de tiempo «Próximas 13 semanas» → «Fichas por clúster» (barra de filtros fija + fichas) → «Asistencias técnicas cercanas» → «Equipos que faltan» (partes A y B) → pie con las reglas del color.

#### Datos

##### Constante de datos

Una sola constante, **`DATA`** (alias `D`), incrustada en el HTML:

| Clave | Qué contiene | Campos que el código usa |
|---|---|---|
| `meta` | Fechas y fuentes | `hoy` (corte, `2026-12-21`), `fin` (fin de la ventana, `2027-03-22`), `generado` (`2026-12-21 09:14`), `fuentes.ruta` (archivo RyC de fechas), `fuentes.ruta_eq` (archivo de la ruta de equipos), `fuentes.tracking`, `fuentes.inventarios`, `fuentes.asistencias`, `fuentes.qa` |
| `chkn` | Nombres de los 9 puntos del checklist de asistencias: Solicitud, ODS creada, Suscrita, Pólizas, KOM, RSPA, Acta inicio, Equipo sitio, HSE | Todos, en ese orden |
| `kpi` | Cifras ya calculadas | `entradas`, `rojo`, `ambar`, `at30`, `at_sin`, `bodega`, `llegan`, `vencidas`. (`faltan` viene pero no se usa) |
| `taladros` | Un registro por taladro (3) | `t` (nombre) y `bars[]` con `n` (clúster), `ini`, `fin`, `nivel` |
| `hitos` | Marcas de la línea de tiempo (11) | `f` (fecha), `t` (texto), `k` (tipo: `parada` u otro; en los datos actuales todos son `eq`) |
| `clusters` | Una ficha por clúster (7), ya en el orden de entrada del taladro | Ver tabla siguiente |
| `ats` | Asistencias técnicas próximas (10) | `id`, `ven`, `ubic`, `eq`, `ods`, `etapa`, `f` (fecha), `d` (días desde hoy), `sin_ods`. No usados: `n`, `loc`, `riesgo` |
| `faltan` | Equipos de la ruta no entregados (4) | `loc`, `taladro`, `ini`, `eq`, `pozo`, `est`, `prov`. No usado: `nombre` |
| `llegadas` | Equipos mayores con ODB abierta (12) | `odb`, `tipo`, `prov`, `mod`, `sp`, `eta`, `est`, `d` (días desde hoy) |
| `bodega` | Lista de equipos en bodega (28) | **No se usa** en ninguna parte del código (solo se muestra la cifra `kpi.bodega`) |

**Campos de cada clúster (`clusters[i]`)**:

| Campo | Contenido | Uso |
|---|---|---|
| `nombre`, `loc` | Nombre y locación del clúster | Título de la ficha (`loc`, o `nombre` si falta) y renglón bajo las fechas |
| `taladro` | Taladro que entra | Título y filtro Taladro |
| `ini`, `fin` | Entrada y salida del taladro | Renglón de fechas |
| `dentro` | Verdadero si el taladro ya está en sitio | Cambia el texto de fechas |
| `dias` | Días hasta la entrada | Texto «en N días» |
| `nota` | Nota libre | Junto al nombre |
| `nivel` | 0, 1 o 2 (listo / con pendientes / en riesgo), ya calculado | Color de la ficha y filtro Estado |
| `motivos[]` | Textos que explican el nivel, ya redactados | Lista bajo el nombre |
| `req[]` | Equipos de la ruta: `eq`, `est` (`entregado`, `bodega`, `odb`, `comprar` o vacío), `prov`, `pozo` | Panel «Equipos (ruta)» |
| `d_at[]` | Asistencias de la locación: `id`, `ven`, `ubic`, `eq`, `ods`, `vig`, `odb`, `esteq`, `chk[]` (9 respuestas), `dias`, `dejec`, `p`, `prox`, `etapa`, `falta`, `mot`, `resp`, `inff`, `acta`, `obs`. No usados: `marco`, `dpend`, `ult`, `e` | Panel «Asistencias técnicas» |
| `trk_n`, `trk_sin` | Ítems de tracking sin recibir y cuántos sin orden de compra | Panel «Tracking» |
| `trk_maj[]` | Equipos mayores: `ti`, `q`, `ll`, `eta`, `tag`, `odb`, `pv`, `et`. No usado: `mr` | Panel «Tracking» |
| `trk_men[]` | Materiales menores agrupados: `g` (grupo), `n`, `ll` | Panel «Tracking» |
| `inv_mat`, `inv_val` | Número de materiales en inventario y su valor | Panel «Inventario» |
| `inv_eq[]` | Equipos en inventario: `desc`, `det`, `odb`, `cant` (lista vacía en todos los clústeres de los datos actuales) | Panel «Inventario» |
| `inv_it[]` | Materiales en inventario: `mat`, `desc`, `det`, `ext`, `cant`, `u`, `val`, `alm`, `sis` | Panel «Inventario» |
| `d_hc1[]` | Sistemas del control HC1: `sis`, `id`, `fprog`, `arr`, `ent`, `firma`, `dos`, `obs`, `excl[]`, `com`, `resp`, `cert`, `ce`, `ci`, `ct`, `pend`, `pc`, `pe`, `pi`, `pt`, `pa`, `pb`. No usados: `vig`, `fr` | Paneles «Certificados pendientes» y «HC1» |
| `d_ac1[]` | Subsistemas AC1: `sub`, `id`, `est`, `venc`, `arr`, `cer`, `req`, `obs`, `fprog`, `fcie`. No usado: `fr` | Panel «AC1» |
| `d_gar[]` | Garantías: `prov`, `tipo`, `tag`, `odb`, `rep`, `fa`, `fc`, `est`, `nivel`, `desc`, `seg`. No usado: `dias` | Panel «Garantías» |
| `d_ncr[]` | No conformidades y QA: `cod`, `fh`, `fc`, `k` (`ncr`, `qa`, `tq`), `tipo`, `ejec`, `disc`, `est`, `desc` | Panel «No conformidades / QA» |
| `ats[]` | Lista por clúster | **No se usa** |

##### Fuente y fecha de corte que muestra

- Corte = `meta.hoy`; ventana hasta `meta.fin`; ambos en el subtítulo.
- Fuentes citadas en el subtítulo: archivo de fechas (`fuentes.ruta`), archivo de equipos (`fuentes.ruta_eq`), tracking, inventarios y asistencias, cada uno con su fecha.
- Pie: «Generado {meta.generado} a partir de los datos publicados de los dashboards (Timeline Taladro · RyC para fechas y ruta de construcción para equipos, Tracking, Inventarios y Control de asistencias técnicas)». Además: «Certificados, HC1 y AC1: control de dossiers · garantías: seguimiento de garantías · no conformidades: consolidado QA.»
- El corte de QA (`fuentes.qa`) aparece dentro del panel «No conformidades / QA».

##### Datos que vienen de fuera

- No hay `fetch`, ni APIs, ni `localStorage` en este archivo. Todo está incrustado.
- Carga el script compartido `../../Tema/tema.js?v=2` (interruptor de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`).
- Carga tipografías de Google Fonts (Inter y Rajdhani).

**Importante:** las 8 cifras, el nivel de cada clúster (0/1/2), los motivos, los días (`dias`, `d`) y las listas ya vienen calculados en los datos. El HTML solo los muestra; la lógica que los produce no está en este archivo.

#### Encabezado

- Título: «Panorama 3 meses · Caño Sur Este».
- Subtítulo: «Corte **{hoy}** · ventana hasta **{fin}** · fechas: {fuentes.ruta} · equipos: {fuentes.ruta_eq} · tracking {fecha} · inventarios {fecha} · asistencias {texto de fecha y hora}». El tramo «equipos:» solo aparece si existe `ruta_eq`.
- Enlace a la derecha: «← Índice de dashboards» → `../../index.html`.
- Botón de modo día/noche (lo añade `tema.js`, no este archivo).

#### Filtros

Barra fija «pegada» arriba al desplazarse, encima de las fichas. **Solo afecta a las fichas por clúster**; no cambia las cifras, la línea de tiempo ni las tablas de abajo. Estado en el objeto `F2`; se aplica con `aplicar()`.

| # | Nombre visible | Tipo | Opciones | Valor inicial | Efecto |
|---|---|---|---|---|---|
| 1 | **Estado** | Botones de selección única | «Todos» (nº de clústeres), «En riesgo» (los de `nivel` 2), «Con pendientes» (`nivel` 1), «Listo» (`nivel` 0); cada botón lleva su conteo | «Todos» | Muestra solo las fichas de ese nivel |
| 2 | **Taladro** | Lista desplegable | «Todos» + los taladros distintos de `clusters` | «Todos» | Muestra solo las fichas de ese taladro |
| 3 | **Ver en todas las fichas** | Lista desplegable (no filtra: abre paneles) | «—», los 9 paneles (Equipos (ruta), Asistencias técnicas, Tracking, Inventario, Certificados pendientes, HC1, AC1, Garantías, No conformidades / QA) y «Todo» | «—» | Abre ese panel en **todas** las fichas a la vez (`abrir`); «Todo» abre los 9; «—» los cierra todos |

Los filtros 1 y 2 se combinan (condición «y»).

**Cómo se limpian:** botón «✕ Quitar filtros»: deja Estado en «Todos», Taladro en «Todos», «Ver en todas las fichas» en «—» y cierra todos los paneles de todas las fichas.

**Filtros por clic en gráfica o cifra:** No tiene.

#### Pestañas y vistas

No tiene pestañas. Cada ficha de clúster tiene **10 botones** que despliegan paneles dentro de la propia ficha (manejador de clic global sobre `.card .btn`):

- Nueve botones, uno por panel, cada uno con un contador de color: «Equipos (ruta)», «Asistencias técnicas», «Tracking», «Inventario», «Certificados pendientes», «HC1», «AC1», «Garantías», «No conformidades / QA».
- Botón «Ver todo» (a la derecha).

Comportamiento:
- Clic en un botón de panel: abre ese panel y cierra cualquier otro de la misma ficha. Clic de nuevo en el mismo: lo cierra.
- Clic en «Ver todo»: abre los 9 paneles; otro clic los cierra todos. Con «Ver todo» activo, un clic en cualquier botón de panel los cierra todos.
- Una ficha con algún panel abierto pasa a ocupar todo el ancho.
- El selector «Ver en todas las fichas» hace lo mismo en todas las fichas a la vez.

#### Cifras

Fila de 8 tarjetas. Los valores salen directos de `DATA.kpi` (ya calculados; **su fórmula no está en este archivo**). No llevan texto secundario y no reaccionan al clic ni a los filtros.

| # | Nombre visible | Valor | Color |
|---|---|---|---|
| 1 | Entradas de taladro | `kpi.entradas` | cian |
| 2 | Clústeres en riesgo | `kpi.rojo` | rojo |
| 3 | Con pendientes | `kpi.ambar` | amarillo |
| 4 | Asistencias ≤30 días | `kpi.at30` | violeta |
| 5 | Asistencias sin ODS | `kpi.at_sin` | rojo |
| 6 | Equipos en bodega (ruta) | `kpi.bodega` | azul |
| 7 | Equipos mayores llegan | `kpi.llegan` | magenta |
| 8 | Equipos con ETA vencida | `kpi.vencidas` | naranja |

Otras cifras que sí calcula el HTML:
- Conteos de los botones de Estado: número de clústeres por `nivel`.
- Contadores de los 9 botones de cada ficha (ver «Detalles y ventanas emergentes»).
- En «Equipos que faltan»: «{N} equipo(s) en los clústeres de la ventana» (= `faltan.length`) y los conteos por grupo de la parte B.

#### Gráficas

**1. «Próximas 13 semanas»** — línea de tiempo tipo Gantt (bloque que arma `tl`; posición con `pct`).
- Subtítulo: «entrada del taladro a cada clúster según el RyC · ▲ llegada de equipo mayor · ◆ parada».
- Eje horizontal: de `meta.hoy` (borde izquierdo) a `meta.fin` (borde derecho). Marcas verticales cada 7 días desde hoy, rotuladas «dd-mmm» en la fila superior; las que caerían más allá del 96 % del ancho no se dibujan. Línea «hoy» en el borde izquierdo.
- Filas: una fila de rótulos de semana; **una fila por taladro** (rótulo = nombre del taladro); y una fila final «Hitos».
- Barras: una por clúster en la fila de su taladro, desde `ini` hasta `fin` (lo que cae fuera de la ventana se recorta a los bordes), con ancho mínimo del 3 %. El texto de la barra es el nombre del clúster. Color según `nivel`: 2 rojo (en riesgo), 1 amarillo (con pendientes), 0 verde (listo).
- Hitos: un símbolo en su fecha; «◆» cian si el tipo es `parada`, «▲» magenta en los demás casos (llegada de equipo mayor).
- Interacciones: solo ayuda al pasar el cursor. En las barras: «{clúster} · {ini} → {fin}». En los hitos: «{fecha} · {texto}». Sin clic, zoom ni arrastre. No responde a los filtros.
- Leyenda debajo: «en riesgo», «con pendientes», «listo», «│ hoy».

No tiene más gráficas.

#### Tablas

##### De página

**1. «Asistencias técnicas cercanas»** (subtítulo: «control de asistencias · próximos 90 días»; agrupa con `grp`)
- Origen: `DATA.ats`, en el orden en que viene.
- Columnas: **Fecha** (`f`) · **AT** (`id`) · **Vendor · equipo** (vendor y debajo «{equipo} · ODS {ods}») · **Ubicación** (`ubic`) · **Estado** (`etapa`; en rojo si `sin_ods`, en gris si no).
- Filas de grupo según los días `d`: «Próximos 30 días» (hasta 30), «31 a 60 días» (hasta 60), «61 a 90 días» (el resto). El encabezado de grupo se inserta cada vez que cambia el grupo al recorrer la lista.
- Sin ordenar, sin búsqueda, sin paginación, sin totales, sin clic.

**2. «Equipos que faltan» · parte A — «A · Equipos de la ruta que no están entregados»** (subtítulo de sección: «ruta de construcción y equipos mayores con ODB abierta (tracking)»)
- Al lado del título: «{N} equipo(s) en los clústeres de la ventana».
- Origen: `DATA.faltan`, agrupado por locación + taladro; la primera fila de cada grupo muestra el clúster y la entrada, las siguientes dejan esas dos celdas vacías.
- Columnas: **Clúster · taladro** (locación y debajo el taladro) · **Entrada del taladro** (fecha `ini` y debajo «taladro en sitio» si faltan 0 días o menos, o «en N días»; N lo calcula `dd` desde `meta.hoy`) · **Equipo** (`eq` y debajo el pozo) · **Estado** (etiqueta: «Pendiente comprar» en rojo, «Con ODB sin llegar» en amarillo, «Sin estado en la ruta» neutra) · **Proveedor / nota** (`prov` o «—»).
- Si no hay filas: «Todos los equipos de la ruta para los clústeres de la ventana están entregados o en bodega.»
- Sin ordenar, sin búsqueda, sin paginación, sin clic.

**3. «Equipos que faltan» · parte B — «B · Equipos mayores con ODB abierta»**
- Al lado del título, conteo por grupo: «ETA vencida: n · Llega en ≤30 días: n · Llega en 31 a 90 días: n · Sin fecha de llegada: n» (solo los grupos con datos).
- Origen: `DATA.llegadas`, agrupado con `gE` y en este orden fijo de grupos: «ETA vencida», «Llega en ≤30 días», «Llega en 31 a 90 días», «Sin fecha de llegada». Cada grupo lleva una fila de encabezado «{grupo} ({n})».
- Columnas: **ETA** (fecha en una etiqueta con el color del grupo, o «—»; debajo «hace N días» o «en N días») · **Equipo** (`tipo`) · **Proveedor · ODB** (proveedor y debajo «ODB {número}») · **Para** («{módulo} · {subproyecto}») · **Estado de la ODB** (`est`).
- Sin ordenar, sin búsqueda, sin paginación, sin clic.

##### Dentro de los paneles de cada ficha

Hay 9 tablas más, una por panel (Inventario tiene dos; «Equipos (ruta)» no tiene tabla). Se describen completas en la sección siguiente. Ninguna se puede ordenar ni tiene búsqueda, paginación, totales o clic. Cuando una tabla no tiene filas se muestra «Sin registros para esta locación.» (`tbl`).

#### Detalles y ventanas emergentes

**No tiene ventanas emergentes.** El detalle se despliega dentro de cada ficha de clúster.

##### Ficha de clúster (bloque que llena `#cards`)

Sección «Fichas por clúster» (subtítulo: «en el orden en que entra el taladro · toque un botón para ver el detalle»). Una ficha por cada elemento de `clusters`, en el orden de los datos. Cada ficha muestra:

- Borde superior de color según `nivel` (2 rojo, 1 amarillo, 0 verde).
- Título: «{locación} · {taladro}».
- Fechas: si `dentro`, «Taladro en sitio desde **{ini}** hasta **{fin}**»; si no, «Entra **{ini}** (en {dias} días) · sale {fin}».
- Renglón menor: «{nombre} · {nota}» (la nota solo si existe).
- Lista de motivos (`motivos`), si hay.
- Los 10 botones y, debajo, el panel abierto.

Leyenda bajo las fichas: «Equipos de la ruta: entregado · en bodega · con ODB sin llegar · pendiente comprar · sin estado».

##### Los 9 paneles (función `panes`)

Para cada panel: qué lo abre (su botón), el contador del botón y su color (r = rojo, y = amarillo, g = verde), y todo lo que muestra.

**1. «Equipos (ruta)»**
- Contador: número de equipos (`req.length`). Amarillo si alguno no está «entregado»; verde si todos lo están.
- Título: «Equipos que requiere · ruta de construcción». Nota: «Equipos eléctricos y de pozo definidos en la ruta para este clúster, con su estado.»
- Contenido: una etiqueta por equipo con «{equipo} · {pozo} · {proveedor}» (pozo y proveedor solo si existen), coloreada por estado: entregado, en bodega, con ODB sin llegar, pendiente comprar, sin estado. Ayuda al pasar el cursor: el proveedor. Sin equipos: «Sin equipos en la ruta».

**2. «Asistencias técnicas»**
- Contador: «{pendientes}/{total}» (0 si no hay), donde pendientes = asistencias cuya etapa **no** empieza por «6.» ni «7.». Rojo si alguna pendiente está en etapa «0.» o «1.»; amarillo si hay pendientes; verde si no.
- Título: «Asistencias técnicas · control de asistencias». Nota: «Todas las asistencias registradas para {locación} (abiertas y cerradas).»
- Tabla, columnas:
  - **AT · vendor**: número de AT, vendor y ubicación.
  - **Equipo / ODS**: equipo; «ODS {número o «por definir»} · vigencia {fecha}»; si hay ODB, «{ODB} · {estado del equipo}»; y el checklist: etiqueta «checklist {cumplidos}/{9}» (amarilla si falta alguno, verde si no) seguida de una etiqueta roja por cada punto que falta, con su nombre.
  - **Días**: «contratados {n}», «ejecutados {n}», «programados {n}» y, si existe, «**próximo {fecha}**».
  - **Etapa y lo que falta**: etiqueta con la etapa (verde si empieza por 6 o 7; roja si por 0 o 1; amarilla el resto); lo que falta (`falta`); el motivo en rojo si existe; y «Resp.: {responsable} · informe final {dato o —} · acta cierre {dato o —}».
  - **Última novedad**: `obs`.

**3. «Tracking»**
- Contador: `trk_n`. Rojo si algún equipo mayor tiene «ETA vencida»; amarillo si hay ítems; verde si no.
- Título: «Tracking de materiales y equipos». Nota: «{trk_n} ítems sin recibir para {locación}, de los cuales {trk_sin} están **sin orden de compra (en planeación)**: son líneas de las requisiciones de ingeniería sin pedido SAP ni ODB. Si la ruta cubre el pozo con otro equipo (por ejemplo, el WOS-T), validar con el responsable si siguen requiriéndose.»
- Tabla de equipos mayores (se juntan los que comparten tipo + estado de llegada + tag, sumando cantidades). Columnas: **Equipo mayor** («{tipo} ×{cantidad}») · **Tag** · **Estado** (etiqueta con el estado de llegada —«Sin compra» se escribe «Sin orden de compra (en planeación)»—: amarilla si es sin compra, roja si es ETA vencida, neutra el resto; debajo la etapa) · **ODB / proveedor** («ODB {número}» o «—»; debajo el proveedor) · **ETA** (fecha o «—»).
- Debajo, «Materiales menores»: una etiqueta por grupo, «{grupo} · {n} · {estado de llegada}».

**4. «Inventario»**
- Contador: `inv_mat` + número de equipos en inventario. Amarillo si es mayor que 0; sin color si es 0.
- Título: «Inventario en bodega». Nota: «{n} equipos y {inv_mat} materiales en inventario asignados a {locación} · valor de materiales {valor en pesos}. Están en bodega: falta entregarlos al contratista.»
- «Equipos» (si hay): tabla **Equipo** (`desc`) · **Detalle** (`det`) · **ODB** · **Cantidad** («{n} un»).
- «Materiales» (si hay): tabla **Material** (descripción y debajo «{código} · {detalle}») · **Descripción** (texto largo `ext`) · **Cantidad** («{n} {unidad}») · **Valor** (pesos) · **Almacén · sistema** (`alm` y debajo `sis`).

**5. «Certificados pendientes»**
- Contador: certificados pendientes + pendientes abiertos (suma de `cert` + suma de `pend` de todos los sistemas HC1). Rojo si es mayor que 0; verde si es 0.
- Título: «Certificados y pendientes abiertos». Nota: «{n} certificados pendientes y {n} pendientes (punch) abiertos, según el control de dossiers HC1.»
- Tabla solo con los sistemas que tienen algo pendiente (`cert + pend + pa + pb > 0`). Columnas: **Sistema** (nombre y debajo el identificador) · **Certificados pendientes** («**{cert}** · eléctrica {ce} · instrumentación {ci} · tubería {ct}», o «0») · **Pendientes abiertos** («**{pend}** · civil {pc} · eléctrica {pe} · instr. {pi} · tubería {pt}», o «0»; debajo «punch A {pa} · B {pb}» si alguno es mayor que 0) · **Responsable**.

**6. «HC1»**
- Contador: «{pendientes}/{total}» (0 si no hay), donde pendientes = sistemas con entrega distinta de «ENTREGADO» o dossier distinto de «ENTREGADO». Amarillo si hay pendientes; verde si no.
- Título: «HC1 · entrega a operaciones y dossier». Nota: «{n} de {total} sistemas con entrega o dossier pendiente.»
- Tabla con todos los sistemas. Columnas: **Sistema** (nombre y debajo «{identificador} · prog. {fecha}») · **Arranque / entrega** (etiquetas de arranque y de entrega; debajo «firma ops {fecha}» si existe) · **Dossier** (etiqueta del dossier y, si existe, la de observación) · **Exclusiones** (lista, o «—») · **Comentarios** (texto y «Resp.: {responsable}»).

**7. «AC1»**
- Contador: «{pendientes}/{total}» (0 si no hay), donde pendientes = subsistemas con estado distinto de «CERRADO». Rojo si algún pendiente está «VENCIDO»; amarillo si hay pendientes; verde si no.
- Título: «AC1 · certificados de completamiento mecánico». Nota: «{n} de {total} subsistemas pendientes.»
- Tabla con todos los subsistemas. Columnas: **Subsistema** (nombre y debajo el identificador) · **Estado** (tres etiquetas: estado, vencimiento y arranque) · **Certificados** («{cerrados}/{requeridos}» y debajo la observación) · **Fechas** («prog. {fecha o —}» y «cierre {fecha}» si existe).

**8. «Garantías»**
- Contador: «{abiertas}/{total}» (0 si no hay), donde abiertas = estado «ABIERTA». Rojo si hay abiertas; verde si no.
- Título: «Garantías · seguimiento de garantías». Nota: «{n} abiertas de {total} registradas.»
- Tabla con todas. Columnas: **Proveedor · equipo** (proveedor y debajo «{tipo} · {tag} · ODB {número}») · **Reporte** (número y debajo «abierta {fecha} · cerrada {fecha}») · **Estado** (etiqueta del estado y, si el nivel existe y no es «N/a», etiqueta «nivel {nivel}»: roja si es ALTO, amarilla si no) · **Descripción** (texto y «Seguimiento: {dato}» si existe).

**9. «No conformidades / QA»**
- Contador: «{abiertos}/{total}» (0 si no hay), donde abiertos = estado que empieza por «ABIERT». Rojo si hay abiertos; verde si no.
- Título: «No conformidades, aspectos de calidad y solicitudes técnicas». Nota: «{n} abiertos de {total} registrados (consolidado QA, corte {fuentes.qa}).»
- Tabla con todos. Columnas: **Código** (código y debajo «{fecha} → {fecha de cierre}») · **Tipo · ejecutor** («{clase} · {tipo}» y debajo «{ejecutor} · {disciplina}»; clase: `ncr` = «NCR / PNC / OBS», `qa` = «Aspecto QA», `tq` = «Solicitud técnica») · **Estado** (etiqueta) · **Descripción**.

#### Comparación con el corte anterior

No tiene.

#### Exportar y otros

- Exportar (CSV, Excel, imprimir): No tiene.
- Enlaces: «← Índice de dashboards» → `../../index.html`.
- Atajos de teclado: No tiene.
- Guardado en el navegador: este archivo no guarda nada. `tema.js` guarda el modo día/noche (`cse.tema`).
- Los filtros y los paneles abiertos no se conservan al recargar.
- Texto del pie (completo, es la única explicación de las reglas del color): «Generado {fecha} a partir de los datos publicados de los dashboards (Timeline Taladro · RyC para fechas y ruta de construcción para equipos, Tracking, Inventarios y Control de asistencias técnicas). Reglas del color: **en riesgo** = equipo pendiente de comprar, sin estado o con ODB sin llegar cuando el taladro ya está o entra en ≤30 días, asistencia en ≤30 días sin ODS, AC1 vencido o garantía abierta de nivel ALTO; **con pendientes** = equipo en bodega por entregar, ODB sin llegar con más margen, ETA vencida en tracking, asistencia sin ODS, certificados o pendientes (punch) abiertos, HC1 próximo a vencer sin entregar, AC1 pendiente, garantía abierta o no conformidad abierta; **listo** = sin pendientes. Certificados, HC1 y AC1: control de dossiers · garantías: seguimiento de garantías · no conformidades: consolidado QA.»

#### Reglas de cálculo

**Nivel del clúster** (`nivel`, viene calculado; el HTML solo lo pinta): 2 = en riesgo (rojo), 1 = con pendientes (amarillo), 0 = listo (verde). Las reglas que lo producen están solo descritas en el pie (texto citado arriba), no programadas en este archivo.

**Posición en la línea de tiempo** (`pct`): `(fecha − hoy) / (fin − hoy) · 100`, limitado entre 0 y 100. Ancho mínimo de barra: 3 %. Marcas semanales cada 7 días desde hoy; se omiten las que pasan del 96 %.

**Estado de un equipo de la ruta** (`CC`): `entregado` → entregado; `bodega` → en bodega; `odb` → con ODB sin llegar; `comprar` → pendiente comprar; vacío o desconocido → sin estado.

**Etapas de asistencia** (por el número con que empieza el texto de `etapa`): «6.» o «7.» = terminada (verde, no cuenta como pendiente); «0.» o «1.» = crítica (rojo); las demás = en curso (amarillo). Etapas en los datos actuales: «0. Sin solicitud», «1. Solicitud enviada», «2. ODS creada · en trámites», «6. Cerrada».

**Checklist de asistencia**: un punto cuenta como cumplido si su respuesta es «Sí»/«Si» o «N.A.»/«NA» (sin distinguir mayúsculas); cualquier otra cosa cuenta como faltante.

**Color de las etiquetas de estado** (`st`, sobre el texto en mayúsculas), en este orden de prioridad:
1. Verde si contiene CERRAD, ENTREGADO, APROBADO, ARRANCADO o AVALADO, o es exactamente SÍ/SI, **y** no contiene «NO ».
2. Rojo si contiene ABIERT, PENDIENTE, DEVUELTO, VENCID, NO ENTREGADO o NO ARRANCADO, o es exactamente NO.
3. Amarillo si contiene OBSERV, TIEMPO, PROXIMO o ENVIADO.
4. Neutro en los demás casos.

**Tracking en la ficha**: «Sin compra» se muestra como «Sin orden de compra (en planeación)» (`LL`). Etiqueta amarilla si es sin compra, roja si es «ETA vencida», neutra el resto. Los equipos mayores se agrupan por tipo + estado de llegada + tag, sumando la cantidad.

**Pendientes por panel**: HC1 pendiente = entrega o dossier distinto de «ENTREGADO». AC1 pendiente = estado distinto de «CERRADO»; vencido = `venc` igual a «VENCIDO». Garantía abierta = estado «ABIERTA»; nivel «ALTO» en rojo, otros niveles en amarillo, «N/a» no se muestra. No conformidad abierta = estado que empieza por «ABIERT».

**Grupos de «Asistencias técnicas cercanas»** (`grp`, por `d`): hasta 30 → «Próximos 30 días»; hasta 60 → «31 a 60 días»; más → «61 a 90 días».

**Estados de «Equipos que faltan» A** (`EC`): «Pendiente comprar» rojo; «Con ODB sin llegar» amarillo; «Sin estado en la ruta» neutro. Entrada del taladro: «taladro en sitio» si los días desde hoy son 0 o menos; si no, «en N días» (`dd`).

**Grupos de «Equipos que faltan» B** (`gE`): sin `eta` → «Sin fecha de llegada»; `d` menor que 0 → «ETA vencida»; `d` hasta 30 → «Llega en ≤30 días»; más → «Llega en 31 a 90 días». Orden fijo: vencida, ≤30, 31 a 90, sin fecha.

**Hitos**: tipo `parada` → «◆»; cualquier otro → «▲».

**Formatos**: fechas «dd-mmm-aa» con el mes abreviado en minúscula, p. ej. «21-dic-26» (`fd`); en los rótulos de semana solo «dd-mmm». Pesos: «$ » + entero con separador de miles es-CO (`cop`). Cantidades de inventario con hasta 2 decimales (`qn`).

**Fecha «hoy»**: `meta.hoy` (no la fecha del navegador).


---

<!-- 05_timeline_estaciones.md -->
### Timeline Estaciones · Q3-Q4 2026 + Q1 2027

Archivo: `Timeline_Estaciones/Ejecutable/Timeline_Estaciones_Q3Q4_2026.html`. Título de pestaña del navegador: «Timeline Estaciones Q3-Q4 2026 + Q1 2027 - Cano Sur Este».
Es una sola vista: cifras, tarjetas por aliado, dos listas de «radar» y un Gantt jerárquico (3 niveles) por aliado.

#### Datos

##### Constante `DATA`
- `aliados` (8, en este orden): TECNITANQUES, DIATECO, PETROLABIN 007, BIOCAMPAMENTOS, MTZ 08, DISCON 17, GTC 010, PYC ANDINOS 08. Define el orden de tarjetas, paneles y opciones del filtro.
- `fuente` ('2026.12.03 Resumen ODSs Proyecto CSE Lookahead y Tendencia.xlsx').
- `corte` ('03-dic-2026', texto ya formateado) y `actualizado` ('10-dic-2026', texto ya formateado).
- `resumen` — avance oficial por aliado. Existe solo para 6 de los 8 (faltan PETROLABIN 007 y DISCON 17). Campos usados: `pctProg`, `pctEjec` (fracciones 0–1), `fin`. `pronostico` se lee pero no se muestra en ninguna parte. **No usados:** `descripcion`, `comienzo`.
- `todo` — por aliado, lista de actividades (801 en total en los datos actuales: 61 de nivel 1, 211 de nivel 2 y 529 de nivel 3; 37 de ruta crítica). Campos usados de cada actividad:
  - `id` (número, único dentro del aliado), `parent` (id de la actividad madre o nulo), `nivel` (1, 2 o 3)
  - `descripcion`
  - `comienzo`, `fin`, `pronostico` (fechas aaaa-mm-dd)
  - `duracion` (días; 0 = hito)
  - `pctProg`, `pctEjec` (fracciones 0–1)
  - `ruta` ('Sí' / 'No' — ruta crítica)
  - **No usado:** `hijos` (el código arma los hijos a partir de `parent`).
- Campos derivados al cargar (bloque «índice»): `_al` (aliado), `_kids` (hijas directas), `_di` / `_df` (día de inicio/fin contado desde 2026-07-01, función `dIdx`), `_legacy` (cerrada antes de la ventana: `fin` anterior al 01-jul-2026 y ejecutado ≥ 99,5 %).

##### Constantes de configuración
- `COLORS` (color por aliado): TECNITANQUES #00e5ff; DIATECO #b26bff; PETROLABIN 007 #22ffb8; BIOCAMPAMENTOS #ffd23f; MTZ 08 #ff8c42; DISCON 17 #ff3d7f; GTC 010 #38bdf8; PYC ANDINOS 08 #a6ff00.
- Ventana de tiempo fija: `Q_START` = 2026-07-01, `Q_END` = 2027-03-31 (274 días).
- `SHUT` = ['2026-10-10','2026-10-10']: parada de planta (un día).
- `ECOL`: completa #22ffb8, con atraso #ff3d7f.

##### Datos de fuera
- No hay `fetch` ni APIs: todo está embebido.
- Fecha de hoy: la del navegador (`TODAY`). Posiciona la línea «HOY» y define las cifras/listas de «vencen en 30 días».
- `localStorage` (ver «Exportar y otros»).
- Recursos externos: Google Fonts (Inter, Orbitron, JetBrains Mono) y el script compartido `../../Tema/tema.js?v=2` (modo día/noche).

#### Encabezado
- Título: «⚡ Timeline Estaciones · Q3-Q4 2026 + Q1 2027».
- Enlace «⌂ Volver al tablero principal» → `../../index.html` (junto al título).
- Subtítulo: «Lookahead por aliado · Caño Sur Este · **Actualizado <actualizado> · corte fuente <corte>** · Niveles 1-3 con actividades madre contraíbles».
- Chips a la derecha: «📄 <fuente sin .xlsx>» y «Live Feed» (texto fijo con punto que parpadea; no hace nada).
- Pie de página: «Fuente: <fuente> · Corte fuente <corte> · Actualizado <actualizado> · APPLUS+ ATIP Caño Sur Este».

#### Filtros
Barra fija al hacer scroll. Estado en el objeto `S`; funciones `matches` y `visibleRows`.

1. **«Aliado»** — lista. Opciones: «Todos» + los 8 aliados. Inicial: Todos. Afecta: resalta la tarjeta del aliado y atenúa las demás; las dos listas del radar muestran solo ese aliado; solo se dibuja el panel Gantt de ese aliado (y se muestra abierto aunque estuviera plegado). **También se activa/desactiva con clic en una tarjeta de aliado** (segundo clic lo quita); al activarlo así la página baja a los paneles.
2. **«Estado»** — lista fija: «Todos», «⚠ Con atraso (Ejec < Prog)», «En progreso», «Pendiente (0%)», «Completa (100%)». Inicial: Todos. Filtra por el estado calculado de cada actividad (función `estado`). Afecta solo a los paneles Gantt.
3. **«Buscar actividad»** — texto (placeholder «ej: tanque, bomba, montaje...»), espera 180 ms. Busca en minúsculas, por «contiene», en `descripcion`. Afecta solo a los paneles Gantt.
4. **«Solo RC»** — casilla (apagada al inicio). Tooltip: «Solo actividades en ruta crítica». Deja solo actividades con `ruta = 'Sí'`. Afecta solo a los paneles Gantt.
5. **«Ocultar cerradas < jul-26»** — casilla (**encendida** al inicio). Tooltip: «Oculta actividades 100% terminadas antes del 1-jul-2026». Oculta las actividades `_legacy`. Afecta solo a los paneles Gantt.

Comportamiento cuando hay filtro de Estado, búsqueda o Solo RC (`visibleRows`):
- Se muestran las actividades que cumplen **más todas sus actividades madre** (aunque la madre no cumpla), con todo desplegado a la fuerza.
- Las que cumplen quedan resaltadas (nombre en amarillo).
- Sin esos filtros, se muestra lo que el usuario tenga desplegado.

Lo que **no** responde a filtros: las 6 cifras superiores (nunca), las tarjetas de aliado (solo resaltado), las cifras de la cabecera de cada panel (siempre del aliado completo). El radar solo responde a «Aliado».

**Limpiar:** botón «↻ Limpiar» → Aliado, Estado y búsqueda vacíos; «Solo RC» apagado; «Ocultar cerradas» encendido. No cambia el zoom ni lo desplegado.

#### Pestañas y vistas
No tiene pestañas. Controles de vista:
- **«Mostrar hasta»** — tres botones: «Madres» (solo nivel 1), «Nivel 2» (despliega las de nivel 1), «Todo» (despliega niveles 1 y 2). Aplica a todos los aliados a la vez: deja desplegadas las actividades con hijas cuyo nivel sea menor al elegido. Es una acción puntual: no queda ningún botón marcado como activo. Se guarda el resultado.
- **«Zoom»** — segmentado «Mes» (4 px/día), «Quincena» (7 px/día, inicial), «Semana» (13 px/día). Queda marcado el activo; se guarda; al cambiar lleva los paneles a hoy.
- **«◉ Ir a HOY»** — desplaza todos los paneles hasta dejar hoy 45 días a la derecha del borde (desplazamiento suave). Al cargar la página se hace lo mismo sin animación.
- **Plegar panel de aliado:** clic en la cabecera del panel lo pliega/despliega completo (se guarda).
- **Por panel:** botones «⊞ Expandir» (despliega todas las actividades con hijas de ese aliado y reabre el panel) y «⊟ Contraer» (deja solo las madres).
- **Por actividad:** clic en la flecha ▶ despliega/contrae sus hijas (se guarda).

#### Cifras

##### 6 tarjetas superiores (función `renderKPIs`; sobre todos los aliados, sin filtros; no tienen clic)
1. **«Aliados»** = cantidad de aliados (8). Texto: «N actividades N1-N3» (total de actividades de todos los aliados).
2. **«Avance ejecutado»** = promedio simple del % ejecutado de los aliados (`ST[al].ejec`), con 1 decimal. Texto: «promedio de los 8 aliados (avance oficial PDT)» (el «8» está escrito fijo).
3. **«Avance programado»** = promedio simple del % programado de los aliados, con 1 decimal. Texto: «Δ X pp vs ejecutado» (ejecutado − programado, 1 decimal).
4. **«Con atraso»** = actividades **hoja** (sin hijas) en estado «con atraso». Texto: «actividades hoja con Ejec < Prog - 5 pp».
5. **«Vencen en 30 días»** = actividades hoja con ejecutado < 99,5 %, `fin` ≥ hoy y `fin` − hoy ≤ 30 días. Texto: «hojas abiertas con fin ≤ <hoy+30 días>».
6. **«Ruta crítica abierta»** = actividades (de cualquier nivel) con `ruta = 'Sí'` y ejecutado < 99,5 %. Texto: «actividades RC con Ejec < 100%».

##### % por aliado (función `stats`, usado en tarjetas, paneles y cifras 2–3)
- Si el aliado tiene `resumen`: ejecutado = `resumen.pctEjec`, programado = `resumen.pctProg`, fin = `resumen.fin`.
- Si no lo tiene (PETROLABIN 007, DISCON 17): promedio ponderado por `duracion` (función `wavg`) de sus actividades madre no cerradas-antes-de-la-ventana (si todas lo están, de todas sus actividades); si la suma de duraciones es 0, promedio simple. Fin = la mayor fecha `fin` de sus actividades.
- Conteos por aliado: `total` (actividades), `madres` (sin `parent`), `rc` (`ruta = 'Sí'`), completas / con atraso / en curso / pendientes (estado de **todas** sus actividades, de cualquier nivel).

##### Tarjeta de aliado (función `renderCards`) — 8 tarjetas
- Nombre; «N madres · N actividades · fin <fecha>»; % ejecutado grande (sin decimales) y «PROG X%»; barra con relleno = % ejecutado y marca blanca = % programado.
- Etiquetas: «Δ ±X.X pp» (ejecutado − programado; roja si < −5, verde si no), «N compl.», «N en curso», «N atraso», «N RC» (solo si tiene actividades de ruta crítica).
- Clic: filtro Aliado (alternar) + baja a los paneles.

##### Cabecera de cada panel de aliado (función `renderPanel`)
- Línea: «N actividades · N madres · N completas · N en curso · N pendientes · N con atraso».
- Cuatro mini-cifras: «Ejecutado» (%), «Programado» (%), «Δ pp» (ejecutado − programado, 1 decimal; rojo si < −5), «Fin plan» (fecha).

#### Gráficas

##### 1. Radar — dos listas (función `renderRadar`)
Base: actividades hoja del aliado filtrado (o de todos).
- **«⏱ Vencen en los próximos 30 días»** — contador «N actividades». Hojas con ejecutado < 99,5 % y `fin` entre hoy y hoy + 30 días; orden por `fin` ascendente; **máximo 40**. A la derecha el % ejecutado (rojo si está con atraso, cian si no). Vacío: «Sin vencimientos en 30 días».
- **«⚠ Mayor atraso (Prog - Ejec)»** — contador «N actividades». Hojas en estado «con atraso»; orden por (programado − ejecutado) descendente; **máximo 40**. A la derecha «-N pp». Vacío: «Sin atrasos».
- Cada renglón: punto del color del aliado, descripción, debajo «aliado · descripción de la actividad madre», fecha `fin`, valor de la derecha.
- Interacciones: pasar el cursor → tooltip de actividad; clic → ventana emergente de la actividad. Cada lista tiene scroll propio (alto máx. 260 px).

##### 2. Gantt jerárquico por aliado (un panel por aliado; funciones `renderPanel`, `barHTML`, `headerHTML`, `gridHTML`)
- Columna fija a la izquierda «Actividad» / «% Ejec»; línea de tiempo desplazable 2026-07-01 → 2027-03-31 a 4 / 7 / 13 px por día. Alto máximo del panel: 72 % de la ventana, con scroll vertical.
- Cabecera de tiempo: meses (con año si el zoom es Quincena o Semana; los de 2027 en otro color) y número de día de cada lunes (todos con Quincena/Semana; solo el primer lunes del mes con zoom Mes).
- Fondo: franjas semanales, líneas de mes, banda rayada de la parada de planta (tooltip nativo «Parada de planta 10-oct-2026») y línea «HOY».
- **Fila por actividad**, con sangría por nivel (20 px por nivel) y estilo distinto para nivel 1, 2 y 3:
  - Flecha ▶ si tiene hijas (clic = desplegar/contraer) o punto si es hoja.
  - Descripción (cortada con «…»; tooltip nativo con el texto completo; clic = ventana emergente).
  - Número de hijas en un chip, solo cuando está contraída.
  - Insignia «RC» si es de ruta crítica.
  - % ejecutado a la derecha, coloreado: verde = completa, rojo = con atraso, gris = pendiente, color del aliado = en progreso.
- **Barra de la actividad:**
  - Va de `comienzo` a `fin` (recortada a la ventana). Fondo tenue = plan; relleno = % ejecutado; marca blanca vertical = % programado al corte (solo si está entre 1 y 99 %).
  - Color: verde si está completa, rojo si está con atraso, color del aliado en los demás casos.
  - Texto a la derecha de la barra: «X% · comienzo → fin» (con «◀» si empezó antes de la ventana).
  - **Hito** (duración 0 y mismo día de inicio y fin): rombo.
  - **Fuera de la ventana:** si terminó antes del 01-jul-2026 → chip «◀ fin <fecha> · X%» (más «· vencida» si está con atraso); si empieza después del 31-mar-2027 → chip «inicia <fecha> ▶».
- Sin resultados: «— Sin actividades con los filtros aplicados —».
- Interacciones: pasar el cursor por barra o chip → tooltip; clic en barra, chip o descripción → ventana emergente; el scroll de cada panel se conserva al redibujar. No hay arrastre con el ratón (solo scroll nativo).
- **Leyenda** (texto fijo): «Barra = plan · relleno = % ejecutado», «Marca blanca = % programado al corte», «Completada», «Atraso > 5 pp», «Hito», «HOY», «Parada de planta 10-oct».

#### Tablas
No tiene tablas. (Las dos listas del radar y la lista de «actividades hijas» de la ventana emergente son listados sin encabezados, sin orden configurable ni paginación.)

#### Detalles y ventanas emergentes

##### Ventana emergente de la actividad (función `openModal`)
- La abre: clic en una barra o chip del Gantt, clic en la descripción de una fila, clic en un renglón del radar, clic en una actividad hija dentro de la misma ventana.
- Cabecera (color del aliado): «<ALIADO> · Nivel N»; ruta de madres «madre  ›  submadre» (o «Actividad madre» si no tiene); título = descripción.
- Campos: «Comienzo», «Fin plan», «Pronóstico», «Duración» («N días»), «Ruta crítica» (Sí / No), «Estado» («Completa», «Con atraso», «En progreso», «Pendiente»).
- Bloque de avance: barra «Programado» (%), barra «Ejecutado» (%), y «Δ Ejecutado - Programado» en pp con 1 decimal (rojo si < −5, verde si no).
- Si tiene hijas: «N actividades hijas» — una línea por hija directa con descripción, mini-barra de % ejecutado y el % (color según su estado). Clic en una hija abre su ventana.
- Se cierra con «×», clic en el fondo o tecla Esc.

##### Tooltip de actividad (barras, chips fuera de ventana y renglones del radar)
- Descripción; «Plan» = comienzo → fin; «Pronóstico»; «Prog / Ejec» = X% / Y%; «Δ» = ±X.X pp (rojo si < −5); «Nivel · Ruta crítica» = «N<nivel> · Sí|No».

#### Comparación con el corte anterior
No tiene. Lo único comparativo es programado vs ejecutado al corte (Δ en puntos porcentuales) por aliado y por actividad.

#### Exportar y otros
- **Exportar / imprimir:** No tiene.
- **Enlaces:** «⌂ Volver al tablero principal» (`../../index.html`) en el título, y un botón flotante igual (abajo a la derecha) que aparece cuando el enlace del título sale de la pantalla.
- **Teclado:** Esc cierra la ventana emergente.
- **Se guarda en el navegador (`localStorage`):**
  - `tlv2.px` — zoom.
  - `tlv2.open` — por aliado, ids de actividades desplegadas.
  - `tlv2.pclosed` — aliados con el panel plegado.
  - `cse.tema` — modo día/noche (lo maneja `tema.js`).
  - Los filtros no se guardan.
- **Modo día / noche:** interruptor ☀/☾ que inserta el script externo `Tema/tema.js` (común a todos los tableros).
- **Textos de ayuda:** subtítulo del encabezado, tooltips de las casillas y leyenda, citados arriba.

#### Reglas de cálculo
- **Estado de una actividad** (función `estado`, con e = `pctEjec`, p = `pctProg`, evaluado en este orden):
  1. e ≥ 0,995 → **Completa** (`comp`).
  2. e < p − 0,05 → **Con atraso** (`atr`) — más de 5 puntos porcentuales por debajo de lo programado.
  3. e > 0,005 → **En progreso** (`prog`).
  4. En otro caso → **Pendiente** (`pend`).
- **Color de barra** (`barColor`): completa → #22ffb8; con atraso → #ff3d7f; lo demás → color del aliado.
- **Umbral del Δ en rojo:** (ejecutado − programado) < −5 pp (tarjetas de aliado, cabecera de panel, tooltip y ventana).
- **«Abierta»:** ejecutado < 99,5 %.
- **«Vence en 30 días»:** `fin` ≥ hoy y `fin` − hoy ≤ 30 días.
- **«Cerrada antes de la ventana»** (`_legacy`): `fin` anterior al 01-jul-2026 y ejecutado ≥ 99,5 %.
- **«Hoja»:** actividad sin hijas.
- **Hito:** `duracion` = 0 y `comienzo` = `fin`.
- **Avance del aliado** (`stats` / `wavg`): el oficial de `resumen` si existe; si no, promedio ponderado por duración de las madres vigentes.
- **Avance global** (`renderKPIs`): promedio simple de los aliados (no ponderado).
- **Redondeo de %** (`pct`): entero más cercano. Formato de fecha (`fdate`): dd-mmm-aa.
- **Parada de planta:** 10-oct-2026 (fija en el código).
- **Escalas:** 4 / 7 / 13 px por día. Ventana fija 01-jul-2026 → 31-mar-2027.

#### Dudas / cosas que el código no deja claro
- Los botones «Mostrar hasta» no dejan marcado cuál está activo (el código solo marca el zoom); no se puede saber si es intencional.
- Con filtro de Estado / búsqueda / Solo RC, las actividades madre se muestran aunque estén «cerradas antes de jul-26» y la casilla de ocultarlas esté encendida (solo se exige a la actividad que coincide).
- `resumen.pronostico` se calcula en `stats` (`pron`) pero no se muestra en ningún sitio; `resumen.descripcion` (alcance del contrato) tampoco.
- El texto «promedio de los 8 aliados» está fijo aunque el número de aliados sale de los datos.
- De `tema.js` solo se revisó el inicio y el final del archivo.


---

<!-- 06_tracking.md -->
### Tracking de Materiales y Equipos · Caño Sur Este

Archivo: `Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html` (un solo HTML; título de la pestaña del navegador: «Tracking de Materiales y Equipos · CSE»).

> **Aviso importante sobre lo que está a la vista.** El archivo trae más código del que se ve. Varias secciones están en el HTML pero ocultas (`display:none`) y algunas de sus funciones ni siquiera se llaman desde `render()`. En todo el documento se marca cada cosa así:
> - **VISIBLE**: se ve y funciona hoy.
> - **OCULTO**: existe en el código, pero el bloque está oculto por estilo; el usuario no lo ve.
> - **OCULTO Y SIN EJECUTAR**: además de oculto, `render()` no llama a su función, así que nunca se dibuja.
>
> Orden real de la página (de arriba abajo): encabezado → barra de filtros → fichas de filtros activos → «Reporte de gestión de materiales» (selector de hojas, fila de indicadores, dona, matriz Material × etapa, tablas A, B y C) → «ODB en seguimiento» → «Detalle de líneas» → botón «Ver estatus de cambios frente al corte anterior» (sección plegada) → pie.

#### Datos

##### Constantes de datos

**`DATA`** (objeto incrustado en el HTML):

| Clave | Qué contiene | Uso |
|---|---|---|
| `hoy` | Fecha «hoy» del cálculo (`2026-12-25`) | Constante `HOY`: base de «días restantes», vencido/proyectado, nombre del CSV |
| `corte` | Fecha de corte de los archivos (`2026-12-23`) | Se muestra como corte en el encabezado, en «Fecha corte» y en la comparación |
| `generado` | Fecha y hora de generación (`2026-12-25 10:06`) | Pie de página |
| `n` | Número de líneas (15.567) | Reconstrucción de `ITEMS` |
| `cols` | Líneas guardadas por columnas: `cols.v[campo][i]` es el valor (o el índice dentro del diccionario `cols.d[campo]`) | Se reconstruye en `ITEMS` (función anónima al inicio) |
| `odb` | Lista de 1.231 órdenes de compra (ODB) | Tablas B y «ODB en seguimiento», filtro «Principales ODB», fichas de ODB, comentarios |
| `alertas` | 163 alertas de las hojas ALERTAS | Solo en partes ocultas y en la fila «Alertas abiertas» de la comparación |
| `canceladas` | Diccionario `"Módulo|Subproyecto" → nº de líneas canceladas` (21 claves) | Solo en partes ocultas (tarjetas de subproyecto y «Calidad del dato») |
| `fuentes` | 7 archivos fuente: `{mod, archivo, fecha, subs[]}` | Encabezado (solo el número de archivos) y lista oculta «Archivos unidos» |

**`ITEMS`** (líneas reconstruidas desde `DATA.cols`; un objeto por línea; los campos vacíos no existen en el objeto). Campos que el código usa:

| Campo | Significado (según cómo lo rotula el código) |
|---|---|
| `m` | Módulo (`M3`, `M4`, `M5`) |
| `sp` | Subproyecto (27 valores) |
| `es` | Especialidad (12 valores: Cables, Consumibles, Eléctrica, Inst. y Control, Mec. Accesorios, Mec. Estática, Mec. Rotativa, Mec. Tubería, Mec. Válvulas, Repuestos, Seg. y SCI, Un. Paquete) |
| `tp` | Tipología (29 valores) |
| `ti` | Tipo de material |
| `eq` | Tipo de equipo (ATIP); solo existe si la línea es un equipo (7 valores: Bombas y rotativos, Otros eléctricos, Recipientes y estáticos, Skids VFD/SUT y E-House, Tableros y celdas, Transformadores, Variadores) |
| `mr` | Código de MR |
| `imr` | Ítem de la MR |
| `tag` | TAG |
| `de` | Descripción |
| `q` | Cantidad (número) |
| `u` | Unidad (BL, FTL, GB, JT, KIT, M, TF, UN, —) |
| `dia` | Diámetro |
| `loc` | Ubicación (locación) |
| `a1`, `a2` | Área 1 (respaldo de la ubicación) y «Área 2» |
| `et` | Etapa (`Planeación PY`, `Planeación PC`, `Planeación ABA`, `En fabricación`, `En tránsito`, `Recibido`) |
| `fs` | Fuente de suministro del aliado (`Suma global fija aliado construcción` o `Suministro aliado de construcción`); solo existe en líneas del aliado (en los datos actuales todas tienen `et = Recibido`) |
| `ll` | Estado de llegada, ya calculado en los datos (`ETA vencida`, `≤30 días`, `31–90 días`, `>90 días`, `Sin fecha`, `Sin compra`, `Recibido`) |
| `sol` | Solped |
| `exp` | «No. del Expediente, ID Compra SIMBOT y/o SBT» |
| `opc` | Texto de avance en abastecimiento / precontractual (se usa en la tabla A) |
| `adq` | Tipo de adquisición (`ABASTECIMIENTO`, `Abastecimiento`, `ODS`, `TRANSFERENCIA`) |
| `pv` | Proveedor |
| `odb` | Número de ODB |
| `ioc` | Ítem de la OC |
| `eo` | Estado de la ODB en la línea |
| `foc` | Fecha de entrega pactada en la ODB |
| `fre` | Fecha requerida por el proyecto (hoja ESTADO ODB) |
| `frp` | Fecha requerida alterna (respaldo de `fre`; en la tabla A tiene prioridad) |
| `eta` | Fecha de llegada real o proyectada |
| `fsap` | Fecha de recibido en SAP |
| `rec`, `pen` | Cantidad recibida y cantidad pendiente |
| `dv` | Desviación en días frente a lo requerido (ya calculada; negativa = llega después de lo requerido) |
| `ins` | Inspección (En programación, Liberado, No Aceptado, No requiere inspección, Parcial liberado) |
| `flib` | Fecha de liberación |
| `tal`, `tin` | Taladro del clúster y fecha en que llega el taladro |
| `ob` | Observaciones |
| `dup` | Marca de línea duplicada (misma MR, versión, ítem, TAG, área, descripción, cantidad, No. de OC e ítem de OC en el mismo archivo) |
| `rep` | Marca de «MR en varias OC» (mismo ítem de MR registrado con otra OC o ítem de OC) |
| `idc` | Calculado al cargar con `idDe(x)`: ID normalizado a partir de `exp` |

Campos que vienen en los datos pero el código **no** usa: `sap`. Campo que el código pide pero **no viene** en los datos: `epc` (ver «Detalles», ficha de línea).

**`DATA.odb`** (un registro por ODB). Campos usados: `mod` (módulo), `odb`, `tipo` (material/equipo), `prov`, `f_ent` (fecha de entrega de la ODB), `f_req` (requerida por el proyecto), `f_proy` (proyectada), `est` (`VIGENTE`, `VENCIDA`, `RECIBIDA PEND. CARGUE SAP`, `CERRADA`, `CANCELADA`), `avance` (texto completo de la columna AVANCE TRACKING, con saltos de línea), `insp`, `p_ing`, `p_mat`, `p_prod`, `p_ens` (avances; número o vacío), `f_lib`, `sp` (subproyecto), `n` (líneas de la ODB), `n_ab` (líneas pendientes), `eq` (verdadero si es de equipo), `dv` (días de desviación; puede ser vacío). No usados: `sub`, `eta`.

**`DATA.alertas`**. Campos usados: `mod`, `sub` (subproyecto), `odb`, `equipo`, `cat` (categoría), `nivel` (`MUY ALTA`, `ALTA`, `MEDIA`, `BAJA`, `CERRADA`), `abierta` (sí/no), `f_act` (activa desde), `desc`. No usados: `cod`, `prov`, `item`, `f_cie`.

**`PREV`** (corte anterior, para comparar): `corte` (`2026-12-15`), `n` (15.474), `cols` (mismas reglas que `DATA.cols`, con los campos `m, sp, mr, imr, de, q, u, et, ll, odb, eta, eq, ti, pv, dup, rep`) y `alertas` (`cod, mod, abierta`). Se reconstruye en `PITEMS`.

##### Fuente y fecha de corte que muestra

- Encabezado: «corte de archivos **dd/mm/aaaa**» = `DATA.corte`.
- Bloque «Fecha corte» del reporte = `DATA.corte`.
- Pie: «datos generados» = `DATA.generado`; fuente: «archivos de tracking GyQ (Exteriores / Estaciones)».
- Hojas mencionadas como origen: GENERAL, ESTADO ODB y ALERTAS.

##### Datos que vienen de fuera

- No hay `fetch`, ni APIs, ni `localStorage` en este archivo. Todos los datos están incrustados.
- Carga el script compartido `../../Tema/tema.js?v=2` (interruptor de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`).
- Carga tipografías de Google Fonts (Rajdhani e Inter).

#### Encabezado

- Título: «TRACKING DE MATERIALES Y EQUIPOS · CAÑO SUR ESTE».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo (se arma al final del script): «Módulos **M3 · M4 · M5** · corte de archivos **{DATA.corte}** · {ITEMS.length − NDUP} líneas vigentes de {DATA.fuentes.length} archivos · {NDUP} líneas duplicadas contadas una vez · hojas GENERAL + ESTADO ODB + ALERTAS». `NDUP` = número de líneas con `dup`; el tramo de duplicadas solo aparece si `NDUP > 0`.
- Botón de modo día/noche (lo añade `tema.js`, no este archivo).
- **OCULTO**: selector de alcance `#scope` con dos botones, «Equipos» (texto menor «Alcance ATIP · preservación y arranque») y «Materiales» («Tubería, accesorios, válvulas, cables e instrumentos»). Está con `display:none`. Ver «Pestañas y vistas».
- Enlace flotante (abajo a la derecha): repite «⌂ Volver al tablero principal»; aparece solo cuando el enlace del encabezado sale de la pantalla (IntersectionObserver).

#### Filtros

Todos los filtros se combinan entre sí (condición «y»). La función que decide si una línea pasa es `pass(x, skip)`; el conjunto filtrado es `rows()`. El estado vive en el objeto `st`.

##### Comportamiento común de los filtros con casillas (multi-selección)

Lo arman el bucle sobre `MSK` (al final del script) y `msFill(k)`:

- Botón desplegable. Texto del botón: sin selección, «Todos»/«Todas»; con una, el valor; con varias, «N seleccionados». Con selección el botón se resalta y su `title` lista los valores.
- Al abrir uno se cierran los demás; clic fuera cierra; si el panel se sale por la derecha, se alinea a la derecha; el cuadro de búsqueda recibe el foco.
- Dentro del panel: cuadro «Buscar…» (no lo tienen «Módulo» ni «Etapa»), enlaces «Marcar todos» (marca todas las opciones que estén visibles tras buscar) y «Limpiar» (vacía ese filtro), y la lista de casillas.
- Cada opción muestra a la derecha el **número de líneas** que tiene con los demás filtros aplicados (`pass(x, k)` omite el propio filtro): las opciones y sus conteos cambian según el resto de filtros. Solo aparecen opciones con conteo > 0, más las ya marcadas (se ponen primero aunque queden en 0). Sin opciones: «Sin opciones».
- Al marcar o desmarcar se vuelve a dibujar todo y la tabla de detalle regresa a 200 filas (`st.lim = 200`).
- Valor inicial de todos: vacío (= todos).

##### Filtros, uno por uno

| # | Nombre visible | Tipo | Opciones (origen y orden) | Afecta |
|---|---|---|---|---|
| 1 | **Módulo** | Multi-selección sin búsqueda | `x.m`; orden fijo M3, M4, M5 | Todo lo que usa `rows()` |
| 2 | **Subproyecto** | Multi-selección con búsqueda | `x.sp`; de mayor a menor número de líneas | Todo lo que usa `rows()` |
| 3 | **Especialidad** | Multi-selección con búsqueda | `x.es`; de mayor a menor número de líneas. (Si el alcance oculto fuera «Equipos», el rótulo cambia a «Tipo de equipo» y usa `x.eq`, función `grp`) | Todo lo que usa `rows()` |
| 4 | **Etapa** | Multi-selección sin búsqueda | `x.et`; orden fijo de `ETAPAS` | Todo lo que usa `rows()` |
| 5 | **Proveedor** | Multi-selección con búsqueda | `x.pv` (vacío = «—»); de mayor a menor número de líneas | Todo lo que usa `rows()` |
| 6 | **ID** (ayuda al pasar el cursor: «No. del Expediente, ID Compra SIMBOT y/o SBT (hoja GENERAL)») | Multi-selección con búsqueda | `x.idc` (ver regla `idDe`); orden: primero los «ID nnnn», luego el resto en orden alfanumérico, «Sin ID» al final | Todo lo que usa `rows()` |
| 7 | **Principales ODB** (ayuda: «ODB abiertas, de la más atrasada a la menos atrasada») | Multi-selección con búsqueda | Números de ODB de `PODB` (ODB abiertas, la más atrasada primero). Cada opción se muestra como «ODB · proveedor» y lleva un icono 💬 («Ver todos los comentarios») que abre la ventana de comentarios de esa ODB. El panel tiene además el enlace «💬 Ver comentarios» (de las ODB marcadas o, si no hay ninguna marcada, de todas las visibles en la lista) | Todo lo que usa `rows()`. Las líneas cuya ODB no está entre las principales quedan fuera al activar este filtro |
| 8 | **Buscar** | Cuadro de texto (ayuda dentro: «MR, ODB, TAG, descripción, proveedor…») | Texto libre; espera 250 ms tras teclear; sin distinguir mayúsculas. Busca como subcadena en la unión de `mr`, `odb`, `tag`, `de`, `ti`, `pv` y `loc` | Todo lo que usa `rows()` |
| 9 | **ODB** (dentro de la sección «ODB en seguimiento») | Multi-selección con búsqueda (`odbxFill`) | Números de ODB de la tabla ya filtrada, en orden alfabético; el número a la derecha es la suma de líneas (`o.n`) de esa ODB. Texto del botón: «Todas» / el valor / «N seleccionadas» | **Solo** la tabla «ODB en seguimiento» |
| 10 | Selector de hojas del reporte (botones «Todos los subproyectos», «Pad Tillavá», «Troncales Eléctricas», «Troncales Mecánicas») | Botones de selección única | Lista fija `HOJAS`, solo las que existan en los datos | Es un atajo del filtro Subproyecto: deja `st.sp` con ese único valor (o vacío con «Todos los subproyectos»). Se marca activo solo si el filtro Subproyecto tiene exactamente ese valor |

Qué dibuja con `rows()`: toda la sección «Reporte de gestión de materiales» (indicadores, dona, matriz, tablas A, B y C), «ODB en seguimiento», «Detalle de líneas» y el CSV. La comparación con el corte anterior **se pausa** cuando hay filtros (ver su sección).

##### Fichas de filtros activos (debajo de la barra) — función `filters()`

- Una ficha por cada valor marcado: «Módulo: **X** ✕», «Subproyecto: **X** ✕», «Especialidad: **X** ✕» («Equipo:» en el alcance oculto de equipos), «Etapa: **X** ✕», «Proveedor: **X** ✕», «ID: **X** ✕», «ODB: **X** ✕». Clic en la ficha quita ese valor.
- Si hay texto buscado: «Buscar: **texto** ✕» (clic lo borra).
- Si hay ODB marcadas en «Principales ODB»: ficha «💬 Ver comentarios de la ODB» o «💬 Ver comentarios de las N ODB» (abre la ventana de comentarios; no quita el filtro).
- Sin filtros: ficha informativa «Equipos y materiales · sin filtros» (en los alcances ocultos: «Equipos (alcance ATIP) · sin filtros» / «Materiales (sin equipos) · sin filtros»).

##### Cómo se limpian

- Botón **«Limpiar filtros»** (al final de la barra): vacía Módulo, Subproyecto, Especialidad, Etapa, Proveedor, ID, Principales ODB, Buscar y el selector ODB de la tabla. No cambia el orden de la tabla ni el número de filas mostradas.
- Botón flotante **«✕ Limpiar filtros (n)»** (abajo a la derecha, ayuda «Quitar todos los filtros»): hace lo mismo. Solo aparece cuando la barra de filtros está fuera de la pantalla **y** hay al menos un filtro activo; `n` es cuántos de los 9 filtros están activos (`updClearFloat`).
- Enlace «Limpiar» dentro de cada desplegable; ✕ de cada ficha; ficha «Quitar filtros ✕» de la comparación pausada (esta no limpia el selector ODB de la tabla).

##### Filtros por clic en gráficas o cifras

- **VISIBLE**: ninguno. En lo visible, los clics en cifras, dona, matriz y tablas **abren ventanas de detalle**, no filtran.
- **OCULTO Y SIN EJECUTAR** (existe el código): clic en una etapa del «Embudo» filtra por esa etapa (`set('et', …)`, y un segundo clic lo quita); clic en una celda de la matriz «Especialidad × etapa» filtra especialidad y etapa a la vez (clic en el total de fila filtra solo especialidad; en el total de columna, solo etapa); botón «Filtrar el tablero por este proveedor» dentro de la ventana de proveedor.
- **OCULTO**: clic en una tarjeta de subproyecto filtra por ese subproyecto y borra el filtro de módulo (`subs`).

##### Reglas fijas sin control en pantalla

- **Líneas duplicadas**: `st.dup = 'una'` y no hay ningún control para cambiarlo. Con ese valor, las líneas marcadas `dup` se excluyen de **todo** (`oculta(x)`). El código contempla otros dos modos sin interfaz: `'mr'` (excluye además las `rep`) y `'todas'` (no excluye nada).
- **Alcance**: `st.scope = 'all'` (equipos y materiales). Los botones para cambiarlo están ocultos.

#### Pestañas y vistas

No tiene pestañas. Interruptores y selectores de vista:

| Control | Estado | Qué cambia |
|---|---|---|
| Selector de hojas del reporte («Todos los subproyectos», «Pad Tillavá», «Troncales Eléctricas», «Troncales Mecánicas») | VISIBLE | Atajo del filtro Subproyecto (ver filtro 10) |
| Botón «📊 Ver estatus de cambios frente al corte anterior» ↔ «✕ Ocultar estatus de cambios» (`toggleCC`) | VISIBLE | Muestra u oculta la sección de comparación; al abrirla, la página se desplaza hasta ella. Empieza oculta |
| «Mostrar 200 más» (tabla de detalle) | VISIBLE | Añade 200 filas a la tabla |
| Alcance «Equipos» / «Materiales» (`#scope`) | OCULTO | `st.scope = 'eq'` deja solo líneas con `eq`; `'mt'` solo las que no lo tienen; al cambiar se borra el filtro de especialidad. Con «Equipos», el filtro Especialidad pasa a ser «Tipo de equipo» y agrupa por `x.eq`. No hay botón para volver a «todo» |
| Rango de la curva S: «24 meses + proyección» (inicial), «Desde 2025», «Todo el histórico» | OCULTO | Meses que abarca la curva S |
| Medida de la curva S: «% del total» (inicial) / «Líneas» | OCULTO | Eje vertical de la curva S |
| Rango de las barras: «12 meses + proyección» (inicial), «Desde 2025», «Todo el histórico» | OCULTO Y SIN EJECUTAR | Meses de la gráfica de llegadas por mes |
| Medida de la matriz: «Líneas» (inicial) / «Cantidad» | OCULTO Y SIN EJECUTAR | Valores de la matriz Especialidad × etapa |
| Proveedores: «Por llegar» (inicial) / «Todas» | OCULTO Y SIN EJECUTAR | Si la gráfica de proveedores incluye lo ya recibido |

#### Cifras

`R` = líneas filtradas (`rows()`). `qs(L)` = suma de `q` de una lista. Formatos: `N` = entero con separador de miles (es-CO); `NR` = redondeado a entero; porcentajes con coma decimal.

##### VISIBLE — fila de indicadores del «Reporte de gestión de materiales» (función `gyq`)

Subtítulo de la sección: «Como la presentación de GyQ, en cantidades · {un subproyecto / «N subproyectos» / «todos los subproyectos»} · {módulos filtrados} · sigue los filtros de arriba.» A la derecha, el bloque **«Fecha corte»** con `DATA.corte`.

Definiciones previas (en `gyq`):
- `ALI(x)` = la línea es del aliado: tiene `fs` (o su etapa es «Suministro aliado de construcción»).
- `sin` = líneas en planeación (`PLAN`) que no son del aliado.
- `con` = líneas fuera de planeación que no son del aliado.
- `ali` = líneas del aliado; `sgf` = las de «Suma global fija aliado construcción»; `sal` = las demás del aliado.
- `tot` = `qs(R)`.
- `O` = las ODB de `DATA.odb` cuyo par módulo|ODB aparece en alguna línea filtrada.

La fila se lee como una suma: **Total = Sin ODB + Con ODB/tránsito + Aliado** (con los signos «=» y «+» dibujados entre las tarjetas).

| # | Nombre visible | Cálculo | Texto secundario | Clic |
|---|---|---|---|---|
| 1 | **MR emitidas** | Número de MR distintas: pares `m|mr` distintos en `R` | «{R.length} líneas» | Abre lista de líneas «MR emitidas» con todas las de `R` |
| 2 | **Total cantidades en MR** | `tot` redondeado | «suma de cantidades» | Lista «Total cantidades en MR» con `R` |
| 3 | **Cantidades sin ODB** (etiqueta «ECOPETROL») | `qs(sin)` | «{100·qs(sin)/tot, 1 decimal}% · {sin.length} líneas en planeación» | Lista «Cantidades sin ODB» con `sin` |
| 4 | **Cantidades con ODB / tránsito** (etiqueta «ECOPETROL») | `qs(con)` | «{%} · {con.length} líneas» | Lista «Cantidades con ODB / tránsito» con `con` |
| 5 | **Materiales suministro aliado construcción** (etiqueta «ALIADO») | `qs(ali)` | «{%} · suma global fija {qs(sgf)} · suministro {qs(sal)}» | Lista «Materiales suministro aliado construcción» con `ali` |
| 6 | **ODB** | `O.length` y, al lado, «· {ab} abiertas», con `ab` = ODB de `O` cuyo estado no es CERRADA ni CANCELADA | Barra apilada por estado y su leyenda (ver «Gráficas»). Si no hay ODB: «Sin ODB asignadas» | La tarjeta no es clicable; sí lo son los tramos de la barra y la leyenda (abren la lista de ODB de ese estado) |
| 7 | **Cobertura materiales comprados** | `cov = 100 · (qs(con) + qs(ali)) / tot`, con 2 decimales. Color: verde si ≥ 90, amarillo si ≥ 60, rojo si menos | «cantidades con ODB / total» | Lista «Cobertura · materiales comprados» con `con` + `ali` |

Los porcentajes muestran «—» si `tot` es 0. Todas las tarjetas clicables llevan la ayuda «Clic para ver el detalle».

Otras cifras visibles en textos: «[Total abiertas N: vigentes a · vencidas b · pendiente cargue c]» junto al título de la tabla B; «N ODB con líneas pendientes» en «ODB en seguimiento»; «N líneas · mostrando M» en «Detalle de líneas»; las del centro de la dona (cobertura con 1 decimal + «comprado»).

##### OCULTO Y SIN EJECUTAR — tarjetas resumen `#kpis` (función `kpis`, nunca llamada)

| Nombre | Cálculo | Texto secundario | Clic (`kpiModal`) |
|---|---|---|---|
| MR emitidas | MR distintas (`m`+`mr`) | «{n} líneas · {las 2 unidades con más cantidad: cantidad y unidad}» | Lista de líneas con `R` |
| Cobertura de compra | % de líneas fuera de planeación (`100 · conOdb / n`, 1 decimal) + barra | «{conOdb} con ODB / traslado · {n − conOdb} sin comprar» | Lista «Cobertura de compra · líneas sin comprar» |
| Recibido en sitio | % de líneas con etapa Recibido + barra | «{rec} de {n} líneas» | Lista «Recibido en sitio» |
| ODB abiertas | ODB distintas (`m`+`odb`) con alguna línea no recibida | «con líneas pendientes por recibir» | Ventana de ODB abiertas |
| ETA vencida | Líneas con `ll = 'ETA vencida'` | «{líneas no recibidas con `dv < 0`} líneas llegan después de lo requerido» | Lista «ETA vencida» |
| Alertas abiertas | Alertas con `abierta`, del módulo y subproyecto filtrados (y con ODB si el alcance es equipos) | «de las hojas ALERTAS» | Ventana de alertas |

##### OCULTO — notas de la curva S (`curve`), tarjetas de subproyecto (`subs`) y «Calidad del dato» (`quality`)

- Notas bajo la curva S: «Recibido a hoy» (% y «{rec} de {n} líneas»; cuenta las líneas en etapa Recibido); «Llegan en 90 días» (líneas compradas no recibidas con `eta` entre hoy y hoy + 90 días; «líneas con fecha proyectada»); «Atrasadas vs. requerido» (líneas no recibidas con `fre` y `dv < 0`; «de {N} pendientes con fecha requerida»); «Compradas sin fecha de llegada» (compradas, no recibidas y sin `eta`; «última llegada proyectada: {fecha}»).
- Tarjetas de subproyecto (una por módulo|subproyecto, ordenadas por módulo y luego por número de líneas; usan los filtros salvo el de subproyecto): nombre y módulo; «MR», «Líneas», «Sin compra», «Recibido» (%); barra apilada por etapa; «Cobertura de compra» (% de líneas fuera de planeación; verde ≥ 90, amarillo ≥ 60, rojo menos); avisos «N ODB abiertas», «N con ETA vencida», «N alertas», «N canceladas» (de `DATA.canceladas`), «Completo» (si no hay ODB abiertas, ni vencidas, ni alertas y todo está recibido). Clic: filtra por el subproyecto.
- «Calidad del dato» (sobre el filtro actual): líneas en fabricación o tránsito sin número de ODB; líneas con ODB sin fecha requerida; líneas con ODB sin fecha de llegada proyectada; líneas recibidas sin fecha de recibo en SAP; número de unidades distintas; líneas canceladas excluidas (suma de `DATA.canceladas` según módulo y subproyecto filtrados).

#### Gráficas

##### VISIBLE

**1. «Estado del proceso de suministro según MRs generadas»** — dona (`donut`, datos en `gyq`).
- Ayuda bajo el título: «Cantidades por etapa · clic para ver las líneas».
- Un sector por etapa «como en la presentación»: `GS(x) = x.fs || x.et`, es decir, las 6 etapas más las dos del aliado («Suma global fija aliado construcción», «Suministro aliado de construcción»), que van aparte de «Recibido». Valor = suma de cantidades (`q`) de esa etapa. Colores: los de etapa (`ETG_C`).
- Empieza arriba y gira en el sentido del reloj. Centro: cobertura (`cov`, 1 decimal) y la palabra «comprado».
- Al pasar el cursor por un sector: «{etapa}: {cantidad} ({%})».
- Leyenda al lado (tarjetas): nombre de la etapa, cantidad y porcentaje. Se listan siempre las 6 etapas (aunque valgan 0) y las del aliado solo si tienen cantidad.
- Clic en un sector o en un elemento de la leyenda: abre la lista de líneas de esa etapa.

**2. «Material × etapa»** — matriz de calor (en `gyq`).
- Ayuda: «Cantidades por especialidad, como la tabla de la presentación · clic en una celda para ver las líneas · el color sube con la cantidad».
- Filas: especialidades (`x.es`, «—» si falta), en orden alfabético. Última fila: «TOTAL GENERAL».
- Columnas agrupadas con encabezado de grupo: «Ecopetrol · sin comprar» (Plan. PY, Plan. PC, Plan. ABA), «Ecopetrol · comprado» (En fabricación, En tránsito, Recibido), «Aliado construcción» (Suma global fija, Suministro aliado) y «Totales» (Total). Solo se dibujan las columnas que tienen alguna línea.
- Celda: cantidad redondeada y debajo su porcentaje sobre el total de la fila (1 decimal). En «TOTAL GENERAL», el porcentaje es sobre el total general. Ceros atenuados.
- Color: un solo tono (`#00b8ff`) con opacidad `0,14 + 0,80 · valor / máximo de su columna` (en la columna Total, sobre el mayor total de fila). La fila de totales no se colorea.
- Al pasar el cursor: «{especialidad} · {etapa}: {cantidad}».
- Clic en una celda con valor (incluidas las de «TOTAL GENERAL» por etapa): abre la lista de líneas «{especialidad} · {etapa}». La columna «Total» no es clicable.
- Sin datos: «Sin líneas con el filtro actual».

**3. Barra de estados de ODB** (dentro del indicador «ODB», en `gyq`) — barra apilada horizontal.
- Un tramo por estado, en este orden: Vigente, Vencida, Pendiente cargue, Cerrada, Cancelada (solo los que tengan ODB), con el número dentro; ancho proporcional al número, con un mínimo del 6 % del total. Leyenda debajo: «{estado} {n}».
- Al pasar el cursor: «{estado}: {n}». Clic en un tramo o en la leyenda: abre la ventana con las ODB de ese estado.

**4. Barras de avance** en la tabla «ODB en seguimiento» (columna «Producción»): barra de 0 a 100 con `p_prod`.

##### OCULTO — «Curva S de suministro» (`curve`; se calcula, pero su bloque está oculto por estilo)

- Subtítulo: «Acumulado de líneas por mes. Pasa el cursor para ver el detalle de cada mes.»
- Eje X: meses. Eje Y: acumulado de líneas, como % del total o como número de líneas.
- Cuatro series (`SER`): «Compromiso de entrega en la ODB» (`foc`, violeta), «Requerido por el proyecto» (`fre`, magenta), «Llegada a sitio · real + proyectada» (`eta` de líneas compradas, cian; sólida hasta hoy y punteada después), «Recibido real» (fecha `fsap` o `eta` de líneas en etapa Recibido, hasta hoy; verde; se corta en el mes actual).
- Además: barras de fondo con las líneas que llegan cada mes, línea «Total N líneas», marca «HOY», zona futura sombreada y rótulo «x,x% recibido».
- Rango: 24 meses atrás (o desde 2025, o todo) hasta al menos 3 meses después de hoy.
- Interacciones: línea vertical que sigue al cursor con cuadro flotante (mes, «· HOY» o «· proyección», y por serie «% · acumulado (+incremento del mes)»); la leyenda oculta o muestra cada serie con un clic (cada elemento lleva el total de la serie y una ayuda con su descripción); texto «N líneas · M meses».

##### OCULTO Y SIN EJECUTAR

- **«Llegada de equipos por mes»** / «Llegada de equipos y materiales por mes» / «Llegada de materiales por mes» (`bars`, `barsData`) — barras apiladas por mes. Texto: «Lo que ya llegó, lo que se proyecta y lo que tiene la fecha de llegada vencida. Clic en una barra para ver qué llega ese mes.» Seis tramos (`BSEG`): Equipos recibidos, Materiales recibidos, Equipos con llegada vencida, Materiales con llegada vencida, Equipos proyectados, Materiales proyectados. Valor = suma de cantidades. Reglas: recibido usa `fsap || eta` (si no supera hoy); comprado no recibido con `eta` anterior a hoy = vencida; el resto = proyectada. Rango: 12 meses atrás (o desde 2025, o todo) hasta al menos 2 meses después de hoy. Marca «HOY» y «PROYECCIÓN →». Cuadro flotante con el mes, el valor de cada tramo y hasta 5 equipos del mes. Clic en una barra: ventana «Llegadas de {mes} {año}». Clic en la leyenda: ventana con las líneas de ese tramo. Texto: «N unidades proyectadas desde hoy». Solo se redibuja al cambiar el tamaño de la ventana.
- **«Embudo de aprovisionamiento»** (`funnel`) — barras horizontales, una por etapa, con el nombre, su descripción (`ET_D`), el número de líneas y «x,x% de las líneas». Clic filtra por etapa.
- **«Especialidad × etapa»** (`matrix`) — matriz coloreada por etapa, en líneas o en cantidad, con totales de fila y de columna. Clic en celda filtra.
- **«Proveedores»** (`provs`, `hbars`, `grpLL`) — barras horizontales apiladas por estado de llegada, los 14 proveedores con más líneas; al lado «N ODB · próx. {fecha} / N vencidas / recibido / sin fecha». Clic: ventana del proveedor.
- **«Equipos por llegar»** (`eqs`) — igual, por tipo de equipo, solo líneas de equipo no recibidas. Clic: ventana del tipo de equipo.

#### Tablas

##### VISIBLE

**A. «! A. Materiales sin comprar»** (en `gyq`)
- Texto: «{N} materiales · {cantidad} unidades en planeación · días restantes frente a la fecha requerida por el proyecto · criticidad: alta (fecha vencida), media (≤ 90 días), baja (más de 90 días) · clic para ver las líneas». Sin datos: «No hay materiales sin comprar con el filtro actual».
- Filas: las líneas `sin` agrupadas por etapa + subproyecto + MR + material (`ti`, o `de` si falta). Por grupo: suma de cantidades, unidades, lista de `exp`, la fecha requerida más temprana (`frp`, o `fre`, o `eta`) y el primer texto `opc`.
- Columnas: **Etapa proceso** (celda combinada por etapa, con los nombres «Planeación proyecto», «Planeación precontractual», «Planeación de abastecimiento»); **Documento de ingeniería** (MR; debajo el subproyecto si hay más de uno en la lista); **Material sin fuente de suministro** (material y «(cantidad unidad)»); **STD** (valores de `exp`, o «—»); **Fecha requerida por el proyecto**; **Avance en abastecimiento** (`opc`, primeros 230 caracteres, a dos renglones); **Días restantes** (días de hoy a la fecha requerida; con el color de la criticidad); **Criticidad** (ALTA / MEDIA / BAJA / SIN FECHA).
- Orden fijo: por etapa (PY, PC, ABA), luego por días restantes de menor a mayor (sin fecha al final), luego por MR. No se puede reordenar.
- Límite: 500 filas. Sin búsqueda propia ni totales. Desplazamiento interno (alto máx. 440 px).
- Clic en una fila: lista de líneas «{MR} · {material}» del grupo.

**B. «! B. Principales ODB [Total abiertas N: vigentes a · vencidas b · pendiente cargue c]»** (en `gyq`)
- Texto: «Más atrasadas primero · días de desviación = fecha requerida − fecha proyectada (rojo: llega después de lo requerido) · clic para la ficha completa». Sin datos: «No hay ODB abiertas con el filtro actual».
- Filas: ODB de `O` con líneas pendientes (`n_ab > 0`) o con estado distinto de CERRADA y CANCELADA.
- Columnas: **Material** (`tipo`, con la etiqueta «equipo» si es de equipo); **Subproyecto**; **Proveedor**; **ODB**; **Fecha ODB** (`f_ent`); **F. requerida** (`f_req`); **F. proyectada** (`f_proy`); **Avance expediting** (último seguimiento —`ultimo(avance)`—, primeros 260 caracteres; botón «💬 Ver comentarios (n)» si hay texto; y etiquetas «Ingeniería x%», «Compras x%», «Fabricación x%», «Ensayos x%» con `p_ing`, `p_mat`, `p_prod`, `p_ens` cuando existen); **Días desviación** (`dv` en un recuadro: rojo si es negativo, verde si no, gris «—» si falta).
- Orden fijo: `dv` de menor a mayor (las más atrasadas primero; sin dato al final). No se puede reordenar.
- Límite: 300 filas. Alto máx. 520 px.
- Clic en una fila: ficha de la ODB. Clic en «💬 Ver comentarios»: ventana de comentarios de esa ODB.

**C. «! C. Transferencias activas de materiales SBT»** (en `gyq`)
- Texto: «{N} materiales en transferencia sin recibir · clic para ver las líneas». Sin datos: «No hay SBT en curso con el filtro actual».
- Filas: líneas con `adq = 'TRANSFERENCIA'` y etapa distinta de Recibido, agrupadas por subproyecto + MR + material.
- Columnas: **Subproyecto**; **Documento (MR)**; **Material**; **Cant.** (suma y unidades); **Estado** (etapa de la primera línea del grupo); **ODB / traslado** (ODB del grupo, o «—»); **Llegada** (la `eta` más temprana).
- Sin orden explícito (orden de aparición), sin límite. Alto máx. 360 px.
- Clic en una fila: lista de líneas del grupo.

**D. «ODB en seguimiento»** (`odbs`)
- Subtítulo: «Órdenes de compra con líneas pendientes: fecha requerida vs. proyectada, avance de fabricación y último seguimiento.»
- Filas: ODB que aparecen en las líneas filtradas y tienen `n_ab > 0`; luego se aplica el selector «ODB» de la propia sección.
- Texto: «{N} ODB con líneas pendientes» o «{N} ODB seleccionada(s)».
- Columnas: **ODB** (número, etiqueta «equipo» y debajo «{n_ab}/{n} líneas pend.»); **Mód.**; **Subproyecto**; **Material / equipo** (`tipo`); **Proveedor**; **Estado** (con color por estado); **Requerida** (`f_req`); **Proyectada** (`f_proy`); **Desviación** («+N d» en verde, «−N d» en rojo, «—» en gris); **Producción** (barra y `p_prod`%); **Último seguimiento** (texto de `avance` recortado a dos renglones).
- Orden fijo: `dv` de menor a mayor. No se puede reordenar.
- Límite: 400 filas. Alto máx. 480 px, encabezado fijo.
- Clic en una fila: ficha de la ODB.

**E. «Detalle de líneas»** (`table`)
- Subtítulo: «Todas las líneas que cumplen los filtros. Clic en una fila abre la ficha; clic en un encabezado ordena.»
- Columnas (`COLS`): **MR** (con la etiqueta «MR en varias OC» si la línea tiene `rep`; la etiqueta «duplicada» existe pero esas líneas están excluidas); **Mód.**; **Subproyecto**; **Especialidad** (muestra `eq` si es equipo; si no, `es`); **Descripción** (`de`, o `ti`; dos renglones); **Cant.** (cantidad y unidad); **Etapa** (etiqueta de color; si la línea es del aliado muestra «Suma global fija aliado» o «Suministro aliado», con la ayuda «… · no lleva ODB de Ecopetrol»); **ODB**; **Proveedor** (si falta y es del aliado: «Aliado construcción»); **Requerida** (`fre`, o `frp`); **Llegada (real/proy.)** (`eta`); **Estado llegada** (`ll`, con color).
- Orden por defecto: por `eta` ascendente (las que no tienen fecha, primero). Clic en un encabezado ordena por ese campo en ascendente; otro clic invierte; se marca con ▲/▼. Ordena por el valor crudo del campo (números como números, lo demás como texto).
- Paginación: muestra 200; el botón «Mostrar 200 más» añade 200 cada vez y desaparece al mostrarlas todas. Texto: «{N} líneas · mostrando {M}». Al cambiar un filtro de casillas vuelve a 200.
- Sin totales. Alto máx. 560 px, encabezado fijo.
- Clic en una fila: ficha de la línea.
- Botón «Descargar CSV» (ver «Exportar»).

**F. Tabla de la comparación** (dentro de la sección plegada): ver «Comparación con el corte anterior».

Las tablas dentro de ventanas se describen en «Detalles y ventanas emergentes».

##### OCULTO

- **«Alertas de suministro»** (`alerts`): tarjetas (no tabla) de las alertas abiertas, ordenadas por criticidad (MUY ALTA, ALTA, MEDIA, BAJA) y luego por fecha; cada una con equipo o categoría, nivel, «módulo · subproyecto · ODB · categoría · activa desde {fecha}» y la descripción. Subtítulo: «N alertas abiertas · a muy alta · b alta · c media · d baja». Solo respeta los filtros de módulo y subproyecto.
- **«Archivos unidos»** (`sources`): lista de `DATA.fuentes` con módulo, archivo, fecha y subproyectos. Texto: «Cada subproyecto se toma del archivo más reciente que lo contiene (hojas GENERAL, ESTADO ODB y ALERTAS).»

#### Detalles y ventanas emergentes

Hay **una sola ventana** reutilizable (`open_` / `close_`): título, subtítulo y cuerpo. Se cierra con «×», con clic en el fondo oscuro o con la tecla Esc. Tiene una variante ancha. Abrir un detalle desde dentro de la ventana **reemplaza** el contenido (no hay «volver»).

##### VISIBLE (se puede llegar a ellas)

**1. Lista de líneas** (`lineList`) — ancha.
- La abren: los indicadores 1, 2, 3, 4, 5 y 7; los sectores y la leyenda de la dona; las celdas de «Material × etapa»; las filas de las tablas A y C.
- Título: el del origen. Subtítulo: «{suma de cantidades, 1 decimal} unidades en {N} líneas · clic en una línea para ver su ficha».
- Columnas: MR · Equipo / material (`ti` o `de`, y debajo `de`) · Subproyecto · Especialidad · Cant. · Etapa · Fuente (`adq`) · ODB · Llegada (`eta`).
- Orden: por fecha requerida (o de llegada) ascendente. Muestra como máximo 1.500 líneas (sin avisar).
- Clic en una línea: ficha de la línea.

**2. Ficha de la línea** (`ficha`)
- La abren: una fila de «Detalle de líneas» o de una lista de líneas.
- Título: descripción (o tipo de material, o MR). Subtítulo: «{módulo} · {subproyecto} · {MR}».
- Campos (solo se muestran los que tienen valor): Módulo · Subproyecto · Especialidad · Tipología · Tipo de material · Tipo de equipo (ATIP) («No es equipo» si no lo es) · Código de MR · Ítem MR · TAG · Cantidad (con unidad) · Diámetro · Ubicación (`loc`, o `a1`) · Etapa · Fuente de suministro (con «(no lleva ODB de Ecopetrol)») · Solped · Expediente / SBT · Planeación precontractual · Tipo de adquisición · Proveedor · ODB · Ítem OC · Estado ODB · Entrega pactada ODB · Requerida por el proyecto (`fre`, o `frp`) · Llegada real / proyectada · Recibido en SAP · Cant. recibida · Cant. pendiente · Desviación vs requerido (en días) · Inspección · Liberación · Taladro (clúster) («{taladro} · llega {fecha}») · Área 2.
- Recuadro «Observaciones» (`ob`) si existe.
- Nota: «Planeación precontractual» lee el campo `epc`, que **no viene en los datos**; hoy nunca aparece. (El texto de avance precontractual que sí viene es `opc` y solo se usa en la tabla A.)

**3. Ficha de la ODB** (`fichaOdb`)
- La abren: una fila de la tabla B, de «ODB en seguimiento» o de cualquier lista de ODB dentro de una ventana; y el botón «Ver ficha» de la ventana de comentarios.
- Título: «ODB {número} · {proveedor}». Subtítulo: «{módulo} · {subproyecto} · {material/equipo}».
- Campos: Estado ODB · Fecha de entrega ODB · Fecha requerida proyecto · Fecha proyectada · Desviación («N días») · Inspección · Avance ingeniería · Avance materiales · Avance producción · Avance ensayos · Liberación · Líneas («{n} ({n_ab} pendientes)»).
- Recuadro resaltado «Último seguimiento» (`ultimo(avance)`) y recuadro «Avance tracking (historial)» (texto completo).
- Tabla de las líneas de la ODB (sin duplicadas): MR · Descripción · Cant. · Etapa · Llegada. Sus filas no abren nada.

**4. Comentarios de ODB** (`comentarios`, `notas`)
- La abren: el icono 💬 de cada opción de «Principales ODB»; el enlace «💬 Ver comentarios» de ese desplegable; la ficha «💬 Ver comentarios de la(s) ODB»; el botón «💬 Ver comentarios (n)» de la tabla B.
- Título: «Comentarios · ODB {número}» o «Comentarios · {N} ODB». Subtítulo: «{N} comentario(s) de la columna AVANCE TRACKING, completos y en el orden del archivo · resaltado el último».
- Por cada ODB: «ODB {número}», «{proveedor} · {material} · {módulo} {subproyecto}», estado, «Requerida {fecha} · Proyectada {fecha}», botón «Ver ficha»; y debajo cada anotación en su bloque, con la última resaltada. Sin anotaciones: «La celda no tiene comentarios.» Sin ODB: «Sin ODB para mostrar.»
- Solo considera ODB abiertas (`PODB`); si se abre por número, respeta el filtro de módulo. Al abrir, cierra los desplegables y sube al inicio.

**5. ODB por estado** (en `gyq`, con `odbRows`) — ancha.
- La abre: un tramo o la leyenda de la barra del indicador «ODB».
- Título: «ODB vigente» / «ODB vencida» / «ODB pendiente cargue» / «ODB cerrada» / «ODB cancelada». Subtítulo: «{N} ODB · clic en una ODB para ver la ficha completa».
- Columnas (`odbRows`): ODB (con «equipo» y «{n_ab}/{n} pend.») · Mód. · Subproyecto · Equipo / material · Estado · Requerida · Proyectada · Desv. · Producción (`p_prod`%) · Inspección · Último seguimiento (primeros 420 caracteres).
- Orden: `dv` de menor a mayor. Clic en una fila: ficha de la ODB.

**6. Movimientos frente al corte anterior** (`openMvT`)
- La abre: cada tarjeta de movimiento de la comparación (si su número no es 0).
- Título: el de la tarjeta. Subtítulo: «{N} líneas · se muestran 1.500 · corte {anterior} → {actual}» (el tramo de 1.500 solo si se supera).
- Columnas: Material / equipo (etiqueta «equipo», tipo o descripción, y debajo «{MR} · {descripción}») · Mód. · Subproyecto («anterior → nuevo» si cambió) · Etapa («anterior → nueva» si cambió) · Llegada («anterior → nueva» si cambió) · ODB. Máximo 1.500 filas; no abren nada.

##### OCULTO Y SIN EJECUTAR (no se puede llegar a ellas hoy)

- **ODB abiertas** (`odbModal`, desde la tarjeta oculta «ODB abiertas»): «ODB abiertas · con líneas pendientes por recibir», misma tabla de `odbRows`.
- **Alertas abiertas** (`alertModal`, desde la tarjeta oculta): «{N} alertas · a muy alta · b alta · c media · d baja»; columnas Nivel · Equipo / categoría · Mód. · Subproyecto · ODB · Activa desde · Descripción.
- **Líneas de un tramo de la leyenda de barras** (`legModal`): «{unidades} unidades en {N} líneas · {N} ODB · fecha de recibo (más reciente primero) / fecha de llegada proyectada (más próxima primero) · rango de meses y filtros actuales · clic en una línea para ver su ficha»; columnas Recibido o Llegada · Equipo / material · Mód. · Subproyecto · Cant. · Proveedor · ODB · Estado; máximo 1.500, con aviso «Se muestran las primeras 1.500 de N líneas; usa los filtros de arriba para acotar.»
- **Llegadas de un mes** (clic en una barra de `bars`): «Llegadas de {mes} {año}», «{N} líneas · {N} de equipos»; columnas Equipo / material · Subproyecto · Cant. · Estado (Recibido / Llegada vencida / Proyectado) · Fecha · Proveedor · ODB.
- **Proveedor** (`provModal`): «Proveedor · {nombre}», «{N} líneas · {N} por llegar · {N} ODB · próxima llegada {fecha} · clic en una ODB para ver la ficha completa»; botón «Filtrar el tablero por este proveedor»; tabla de `odbRows`.
- **Equipos por llegar** (`eqModal`): «Equipos por llegar · {tipo}», «{N} líneas pendientes · {N} ODB · {N} líneas aún sin ODB · próxima llegada {fecha}»; tabla de `odbRows` y, si aplica, «Sin ODB (en planeación)» con Mód. · Subproyecto · Equipo · Cant. · Etapa · Requerida.
- **Cuadro flotante** `#tip`: solo lo usan la curva S y las barras por mes.

#### Comparación con el corte anterior

Sección plegada tras el botón «📊 Ver estatus de cambios frente al corte anterior». Título: «Estatus de cambios frente al corte anterior». Funciones: `renderChanges`, `pairCuts`, `openMvT`, `toggleCC`.

**Qué compara:** el corte actual (`DATA`, `DATA.corte`) contra el anterior (`PREV`, `PREV.corte`), sobre los **totales generales** (sin filtros), excluyendo duplicadas en los dos cortes.

**Estados de la sección:**
- Sin corte anterior: «Sin corte anterior para comparar».
- Con algún filtro activo (Módulo, Subproyecto, Especialidad, Etapa, Proveedor, ID, Principales ODB o Buscar): rótulo «{anterior} → {actual} · oculto mientras haya filtros» y aviso «**Comparación pausada** · con filtros activos ({lista de filtros}) no se muestran los cambios frente al corte anterior.» con la ficha «Quitar filtros ✕».
- Sin filtros: rótulo «{anterior} → {actual} · equipos y materiales · totales generales (se ocultan al filtrar; cambian con el selector de arriba)», la tabla y las tarjetas.

**Tabla** (columnas: Indicador · fecha anterior · fecha actual · Variación):

| Indicador | Cálculo en cada corte | Sentido «bueno» |
|---|---|---|
| Líneas vigentes (fila resaltada) | Número de líneas | neutro |
| MR | MR distintas (`m`+`mr`) | neutro |
| % comprado (con ODB o traslado) (resaltada) | 100 · líneas fuera de planeación / líneas | subir |
| % recibido (resaltada) | 100 · líneas en etapa Recibido / líneas | subir |
| Sin compra (planeación PY, PC, ABA) | Líneas en planeación | bajar |
| En fabricación | Líneas en esa etapa | neutro |
| En tránsito | Líneas en esa etapa | neutro |
| Recibido | Líneas en esa etapa | subir |
| Llegada vencida (resaltada) | Líneas con `ll = 'ETA vencida'` | bajar |
| ODB abiertas | ODB distintas (`m`+`odb`) con alguna línea no recibida | neutro |
| Alertas abiertas | Alertas con `abierta` en cada corte (no se muestra en el alcance oculto de equipos) | bajar |

Variación: «=» en gris si no cambia; «▲ +N» o «▼ −N»; en los porcentajes, en puntos («x,x pp»). Verde si va en el sentido bueno, rojo si va en contra, sin color si es neutro.

**Emparejamiento de líneas entre cortes** (`pairCuts`): primero por `m|mr|imr` (si la línea tiene ítem de MR); las que queden, por `m|mr|primeros 90 caracteres de la descripción|cantidad`. Cada línea anterior se usa una sola vez. Las anteriores sin pareja son «las que ya no están».

**Tarjetas de movimientos** (número de líneas; clic abre la ventana 6):

| Tarjeta | Condición (línea actual `x`, su pareja anterior `p`) |
|---|---|
| Pasaron a recibido | `p` no estaba en Recibido y `x` sí |
| Se compraron (salieron de planeación) | `p` en planeación y `x` no |
| Avanzaron de etapa | la etapa de `x` va después que la de `p` en el orden de `ETAPAS` |
| Retrocedieron de etapa | la etapa de `x` va antes que la de `p` |
| Fecha de llegada se corrió más tarde | `x` no recibido, ambas con `eta`, y la de `x` es posterior |
| Fecha de llegada se adelantó | igual, y la de `x` es anterior |
| Cambiaron de subproyecto (renombre) | el subproyecto de `p` es distinto al de `x` |
| Líneas nuevas | `x` sin pareja |
| Líneas que ya no están | líneas anteriores sin pareja |

#### Exportar y otros

- **«Descargar CSV»** (en «Detalle de líneas»): descarga **todas** las líneas filtradas (no solo las mostradas), en el orden original de los datos. Archivo `tracking_{DATA.hoy}.csv`, separador «;», con marca BOM, valores entre comillas. Columnas: Módulo, Subproyecto, Especialidad, Tipo de equipo, MR, TAG, Tipo de material, Descripción, Cantidad, Unidad, Etapa, ODB, Proveedor, Entrega ODB, Requerida, Llegada real/proyectada, Recibido SAP, Estado llegada, Desviación días. Valores crudos (fechas `aaaa-mm-dd`, números sin formato).
- No tiene exportación a Excel ni botón de imprimir.
- **Enlaces**: «⌂ Volver al tablero principal» → `../../index.html` (en el encabezado y flotante).
- **Teclado**: Esc cierra la ventana.
- **Guardado en el navegador**: este archivo no guarda nada. `tema.js` guarda el modo día/noche (`cse.tema`).
- **Cambio de tamaño de ventana**: redibuja las gráficas ocultas (barras y curva S) tras 150 ms.
- **Pie**: «Tracking de materiales y equipos CSE · datos generados {DATA.generado} · fuente: archivos de tracking GyQ (Exteriores / Estaciones)».
- **Textos de ayuda relevantes**: los de cada tabla y gráfica citados arriba; la ayuda de «ID» y de «Principales ODB»; la de las etiquetas «duplicada» («Misma MR, versión, ítem, TAG, área, descripción, cantidad, No. Orden de Compra e ítem de la OC en el mismo archivo») y «MR en varias OC» («Mismo ítem de MR (MR, versión, ítem, TAG, área, descripción y cantidad) registrado con otra OC o ítem de OC en el mismo archivo»).

#### Reglas de cálculo

**Etapas** (`ETAPAS`, en este orden), color (`ET_C`) y descripción (`ET_D`):

| Etapa | Color | Descripción |
|---|---|---|
| Planeación PY | `#ff3d71` | Sin solped / sin compra |
| Planeación PC | `#ff9f1c` | En proceso de contratación |
| Planeación ABA | `#ffe14d` | En abastecimiento |
| En fabricación | `#b46bff` | ODB emitida |
| En tránsito | `#4d7cff` | Despachado |
| Recibido | `#39ff88` | En sitio / bodega |
| Suma global fija aliado construcción | `#2f6bff` | Aliado · ODS |
| Suministro aliado de construcción | `#ff2bd6` | Aliado · contratista |

- **En planeación / sin comprar** (`PLAN`): la etapa empieza por «Planeación». **Comprada**: lo contrario.
- **Etapa «como en la presentación»** (`GS`): `fs` si la línea lo tiene; si no, `et`. Así lo del aliado va aparte de «Recibido».
- **Del aliado** (`ALI`, en `gyq`): la línea tiene `fs`.
- **Nombres de etapa en la tabla A** (`ETN`): Planeación PY → «Planeación proyecto»; PC → «Planeación precontractual»; ABA → «Planeación de abastecimiento».
- **Grupos de columnas de la matriz** (`GR`): «Ecopetrol · sin comprar» = PY, PC, ABA; «Ecopetrol · comprado» = En fabricación, En tránsito, Recibido; «Aliado construcción» = las dos del aliado.

**Estado de llegada** (`ll`, viene calculado en los datos; orden `LL` y color `LL_C`): ETA vencida `#ff3d71` · ≤30 días `#ff9f1c` · 31–90 días `#ffe14d` · >90 días `#4d7cff` · Sin fecha `#b46bff` · Sin compra `#ff2bd6` · Recibido `#39ff88`. Los umbrales con que se calculó no están en este archivo.

**Estados de ODB** (`OBE`, `ODB_EC`): VIGENTE «Vigente» `#00e5ff` · VENCIDA «Vencida» `#ff3d71` · RECIBIDA PEND. CARGUE SAP «Pendiente cargue» `#ffe14d` · CERRADA «Cerrada» `#39ff88` · CANCELADA «Cancelada» `#6b7aa6`.

- **ODB abierta / principal** (`PODB`, tabla B): `n_ab > 0` **o** estado distinto de CERRADA y CANCELADA. Orden: `dv` ascendente (sin dato al final).
- **ODB «abiertas» del indicador ODB**: estado distinto de CERRADA y CANCELADA.
- **ODB en seguimiento**: `n_ab > 0`.
- **ODB abiertas en la comparación**: ODB con alguna línea cuya etapa no es Recibido.

**Desviación** (`dv`, viene calculada): «fecha requerida − fecha proyectada» en días; negativa = llega después de lo requerido (rojo); cero o positiva, verde; sin dato, gris.

**Criticidad de la tabla A** (`crit`, sobre los días de hoy a la fecha requerida, `dias`): sin fecha → «SIN FECHA» (gris `#6b7aa6`); menos de 0 → «ALTA» (rojo `#ff3d71`); de 0 a 90 → «MEDIA» (amarillo `#ffe14d`); más de 90 → «BAJA» (verde `#39ff88`). La fecha requerida del grupo es la más temprana de `frp`, o `fre`, o `eta`.

**Cobertura** (`gyq`): `100 · (cantidades con ODB + cantidades del aliado) / total de cantidades`. Semáforo: ≥ 90 verde `#39ff88`; ≥ 60 amarillo `#ffe14d`; menos, rojo `#ff3d71`. (La misma escala 90/60 se usa en las tarjetas ocultas de subproyecto, allí por líneas.)

**ID normalizado** (`idDe`, a partir de `exp`): vacío → «Sin ID»; «ID-1492», «ID1492» o «ID 1492» (de 3 a 5 dígitos) o un número suelto de 4 dígitos → «ID 1492»; cualquier otro texto se deja igual.

**Último seguimiento** (`ultimo`): del texto `avance`, toma desde la última fecha encontrada seguida de «:» o «.» (formatos tipo `dd/mm/aaaa`, `dd-mm-aa`, `dd/Mes aa`); si no hay ninguna así, desde la última fecha sin esa puntuación; si no hay fechas, el texto completo.

**Anotaciones** (`notas`): el texto `avance` se parte por renglones; un renglón que empieza por un número de 1–2 dígitos seguido de «/» o «-» inicia una anotación nueva; los demás se suman a la anterior.

**Duplicadas** (`oculta`): con el modo fijo `'una'`, las líneas `dup` no cuentan en ningún total ni tabla. Las `rep` sí cuentan y se señalan con «MR en varias OC».

**Niveles de alerta** (`NIV_C`, solo en partes ocultas): MUY ALTA `#ff3d71` · ALTA `#ff9f1c` · MEDIA `#ffe14d` · BAJA `#4d7cff`.

**Etiquetas del aliado en la tabla de detalle** (`FS_L`): «Suma global fija aliado construcción» → «Suma global fija aliado» (`#2f6bff`); «Suministro aliado de construcción» → «Suministro aliado» (`#ff2bd6`).

**Hojas del reporte** (`HOJAS`): Pad Tillavá, Troncales Eléctricas, Troncales Mecánicas.

**Límites de filas**: detalle 200 (+200 por clic); tabla A 500; tabla B 300; «ODB en seguimiento» 400; listas en ventana 1.500; proveedores (oculto) 14.

**Formatos**: fechas `dd/mm/aaaa` y «—» si falta (`fd`); enteros con separador de miles es-CO (`N`); cantidades con hasta 1 decimal (`N1`) o redondeadas (`NR`); porcentajes con coma; meses abreviados en minúscula (`MES`).

**Fecha «hoy»**: `HOY = DATA.hoy` (no la fecha del navegador). Todo lo que depende de «hoy» (días restantes, vencido/proyectado) usa esa fecha fija.


---

<!-- 07_inventarios.md -->
### Inventarios · Caño Sur Este

Archivo original: `Inventarios/Ejecutable/Dashboard_Inventarios.html` (título de la pestaña del navegador: «Inventarios CSE · v2»).
Todo lo que sigue sale del código JS/HTML del archivo. Entre paréntesis y en `código` va la función de donde sale cada regla. El archivo tiene dos bloques de script: el principal (filtros, cifras, gráficas, tabla, cambios) y uno aparte, autocontenido, para la evolución (sus funciones `draw`, `kpis`, `tabla`, `textos`, `render` son internas y se citan como «bloque EVOL»).

#### Datos

##### Constantes embebidas

**`DATA`**:

| Clave | Contenido | Uso |
|---|---|---|
| `generated_at` | «2026-12-25 10:03» | Pie de página. |
| `today` | «2026-12-20» | Solo como respaldo del corte si no existiera `PREV`. |
| `fuentes` | `{m3, m4, m5}` nombres de archivo | No se usa en la interfaz. |
| `items` | 1370 ítems de material | Base de todo el tablero. |
| `equipos` | 7 equipos «en garantía y discrepancia» | Tarjeta y ventana propias; no se filtran ni se suman. |
| `dims` | Listas de valores por dimensión | No se usa. |
| `totales` | `n, n_m3, n_m4, n_m5, valor_total, valor_m3, valor_m4, valor_m5, cant_total` del corte actual | Columna «corte actual» de la tabla comparativa. |

**Campos de cada ítem (`DATA.items[i]`) que el código usa:**
- Filtros, cifras, gráficas y tabla: `mod` (M3/M4/M5), `denom_alm`, `clas1`, `clas2`, `sistema`, `tipo`, `valor`, `cantidad`, `umb`, `material`, `texto_breve`, `texto_ext`, `diam`.
- Búsqueda: `material`, `texto_breve`, `texto_ext`, `pep`, `mascara`, `sistema`, `clas1`, `clas2`, `tag`.
- Solo en la ficha: `centro`, `nombre1`, `almacen`, `stock_esp`, `mascara`, `pep`, `proyecto`, `pct`, `validacion`, `oc`, `item_oc`, `denom_ic`, `nombre_bod`, `cant_comprada`, `delta_stock`, `centro_sum`, `sbt`, `item_sbt`, `fecha_llegada`, `dias_alm`, `rango_anios`, `disciplina`, `ubic_bodega`, `tag`, `preserv_basica`, `preserv_esp`.
- No se usan: `columna1`, `llave`, `validacion2`, `llave2`, `corte_hoy`, `anios`, `fecha_pres`, `col3`…`col7`, `cant_pres`, `aplica`, `periodo_aplic`.
- Campo que añade el código al cargar: `clas1g` (clasificación 1 agrupada; ver Reglas).
- Valores de `denom_alm` en los datos: «PROYECTOS», «SOBRANTE PROYECT», «Otros equi Activ». Valores de `clas1`: «CLUSTER», «ESTACION CENTAUROS - EP1», «PAD'S DE INYECCION», «TRONCALES MECANICAS», «TRONCALES ELECTRICAS».

**Campos de cada equipo en garantía/discrepancia (`DATA.equipos[i]`) que el código usa:** `estado`, `odb`, `pos`, `material`, `texto_breve`, `texto_ext`, `diam`, `clas2`, `pep`, `mod`, `cantidad`, `umb`, `valor`. (En este corte `estado` viene vacío en los 7.)

**`PREV`** (corte anterior y movimientos):
`corte_ant` («13 de diciembre de 2026»), `corte_act` («20 de diciembre de 2026»), `fuente_act`, `totales` (mismas claves que `DATA.totales`, del corte anterior), `dims_quitadas` (objeto dimensión → valores que ya no aparecen), `dims_nuevas` (dimensión → valores nuevos), `ajuste` (texto opcional; no viene en este corte), `movs`:
- `movs.nuevo`, `movs.salio`, `movs.sube`, `movs.baja`: cada uno `{n, v}` (cantidad de materiales y valor).
- `movs.top`: 45 materiales con mayor movimiento, cada uno `mod`, `alm`, `mat`, `tx`, `c2`, `q0`, `q1`, `v0`, `v1` (cantidad y valor antes/ahora). `pep` existe pero no se usa.

**`EVOL`** (evolución del valor por módulo):
- `mensual`: 13 puntos (cierres mensuales), `cortes`: 11 puntos (cortes semanales). Cada punto: `M3`, `M4`, `M5` (valor en pesos), `src` («J» = tabla J. Lozano, «B» = buzón), `lbl` («Dic-25»), `dl` («28/12/2025»), `arch` (nombre de archivo; solo se usa en la vista de cortes).
- No se usan: `f`, `M3s`, `ultimo`.

##### Fuente y corte que muestra
Corte: «20 de diciembre de 2026» (`PREV.corte_act`). La fuente (`PREV.fuente_act`: «Informe de inventario consolidado M3/M4/M5 del 20 de diciembre de 2026») se escribe en un elemento que está oculto: no se ve. Pie: «APPLUS+ Colombia · Dashboard de Inventarios CSE · datos generados {generated_at}».

##### Datos de fuera
- No hay `fetch` ni APIs. No hay bibliotecas de gráficas: todo es SVG/HTML hecho a mano.
- Tipografías de Google Fonts (Inter y Space Grotesk).
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).

#### Encabezado

- Título: «Inventarios · Caño Sur Este».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Línea secundaria: «Módulos M3 · M4 · M5 | **Corte: {PREV.corte_act}**».
- A la derecha, cifra grande: valor total del filtro abreviado (`S(v)`; al pasar el cursor, el valor completo `$…`) y rótulo «Valor en bodega (COP) · {n} ítems» (`render`).
- El orden de la página es: encabezado → evolución del inventario → barra de filtros (queda fija arriba al desplazarse) → resto.

#### Filtros

Estado (`state`): `mod, denom, clas1, clas1d, clas2, sistema, tipo, buscar`; todos empiezan vacíos. Correspondencia con el campo del ítem (`DIM`): `mod`→`mod`, `denom`→`denom_alm`, `clas1`→`clas1g`, `clas1d`→`clas1`, `clas2`→`clas2`, `sistema`→`sistema`, `tipo`→`tipo`.

Regla general (`setF`): fijar un filtro con el valor que ya tiene lo quita. Cada cambio vuelve a pintar todo (`render`).

| Nombre visible | Tipo | Opciones | Inicial | Clave |
|---|---|---|---|---|
| Módulo | Lista | Valores de `mod` | «Todos» | `mod` |
| Almacén | Lista | Valores de `denom_alm`, mostrados con nombre legible («Proyectos», «Sobrante proyecto», «Otros equipos / activos») | «Todos» | `denom` |
| Clasificación 1 | Lista | Valores de la clasificación 1 agrupada (`clas1g`): «CLUSTER», «ESTACION CENTAUROS - EP1», «TRONCALES Y PAD'S» | «Todas» | `clas1` |
| Clasificación 2 | Lista | Valores de `clas2` | «Todas» | `clas2` |
| Sistema | Lista | Valores de `sistema` | «Todos» | `sistema` |
| Tipo | Lista | Valores de `tipo` | «Todos» | `tipo` |
| Buscar | Texto (marcador: «Material, descripción, PEP, TAG…») | — | vacío | `buscar` |
| Limpiar filtros | Botón | — | — | — |

- **Opciones en cascada** (`fillSelects`): las opciones de cada lista son los valores distintos de los ítems que pasan todos los demás filtros (sin el propio), en orden alfabético.
- **Buscar** (`hay`, `pass`): se aplica 200 ms después de dejar de escribir, sin espacios al inicio/fin; subcadena en minúsculas (no quita tildes) sobre `material`, `texto_breve`, `texto_ext`, `pep`, `mascara`, `sistema`, `clas1`, `clas2`, `tag`.
- **Filtro sin control en la barra — «Troncal / PAD»** (`clas1d`): solo se activa haciendo clic en una barra de «Por clasificación 1» cuando la Clasificación 1 está en «TRONCALES Y PAD'S»; filtra por el valor original de `clas1` («PAD'S DE INYECCION», «TRONCALES MECANICAS», «TRONCALES ELECTRICAS»). Se borra solo cuando Clasificación 1 deja de ser «TRONCALES Y PAD'S» (`setF` y el cambio de la lista).
- **Filtros desde gráficas y cifras**: tarjetas de módulo → Módulo; dona «Por almacén» y tarjeta «Sobrante de proyecto» → Almacén; barras de clasificación 1 → Clasificación 1 o Troncal / PAD; barras de sistemas → Sistema; barras de tipos → Tipo; barras de clasificación 2 → Clasificación 2; barras de «Top 12 materiales (tipología)» → escribe ese texto breve en Buscar.
- **A qué afectan**: todo lo que está debajo de la barra de filtros (cifras, módulos, barras, dona, Pareto y tabla de ítems). No afectan a la evolución del inventario, a la tarjeta/ventana «Garantía y discrepancia» ni a la sección de cambios. Las tarjetas de módulo ignoran el filtro de módulo.
- **Etiquetas de filtros activos** (`chips`): «{Nombre}: {valor} ×» por cada filtro (nombres: Módulo, Almacén, Clasificación 1, Troncal / PAD, Clasificación 2, Sistema, Tipo, Búsqueda); la × lo quita. Sin filtros: «Sin filtros: estás viendo todo el inventario».
- **Limpiar filtros** (`clearAll`): vacía todos los filtros y la búsqueda y, además, restablece el filtro de movimientos de la sección de cambios (`resetMv`). No cambia el selector de métrica ni la vista de evolución.
- **Filtro propio de la sección de cambios** (movimientos): ver «Comparación con el corte anterior».

#### Pestañas y vistas

No tiene pestañas. Selectores:

| Selector | Opciones (inicial en negrita) | Qué cambia |
|---|---|---|
| Evolución del inventario por módulo (`#evo-tg`) | **Cierre mensual** · Cortes semanales (buzón) | Serie usada (`EVOL.mensual` / `EVOL.cortes`) en las cuatro cifras, la gráfica de líneas y la tabla de evolución; título («Valor en bodega al cierre de cada mes (COP)» / «Valor en bodega en cada corte semanal (COP)») y texto de ayuda. |
| ¿Dónde está el valor? (`#metric`) | **Valor (COP)** · N.º de ítems | Barras por clasificación 1, sistemas, tipos, clasificación 2, materiales y la dona por almacén: largo, valor mostrado, porcentaje y orden (y por tanto qué elementos entran en cada top). |
| Botón «📊 Ver estatus de cambios frente al corte anterior» | oculto / visible | Muestra u oculta la sección de cambios; al mostrarla cambia a «✕ Ocultar estatus de cambios» y desplaza la página hasta la sección (`toggleCC`). |

#### Cifras

Formatos: `N` = entero con separador de miles es-CO; `$$` = «$» + `N`; `S` = abreviado («$1,23 mil M», «$12,3 M», «$45 K»); `P(a,b)` = porcentaje con un decimal y coma. En el bloque EVOL: `sh` = «$1,23 mil M» o «$123 M»; `fmt` = «$» + entero con miles.

##### Encabezado (`render`)
- Valor total del filtro (`S(Σ valor)`) y «Valor en bodega (COP) · {n} ítems».

##### Evolución — 4 cajas (bloque EVOL, `kpis`); no dependen de los filtros
Una por **Módulo 3**, **Módulo 4**, **Módulo 5** y **Total CSE** (suma de los tres). Cada una muestra:
- Valor del último punto de la serie (`sh`).
- Variación frente al punto anterior: «▲ +{sh} vs {etiqueta del punto anterior}» (o «▼ …»).
- Variación frente al primer punto: «… desde {etiqueta del primer punto}».
- La etiqueta es `lbl` («Nov-26») en vista mensual y `dl` («13/12/2026») en vista de cortes. Sin clic.

##### Resumen — 4 tarjetas + 1 (`kpis`, `equiposGar`); muestran «Ver detalle ›» al pasar el cursor
1. **Valor en bodega** — `S(Σ valor de los ítems del filtro)`. Texto: «**${valor completo}** COP». Barra apilada con la parte de cada módulo en el valor y leyenda M3/M4/M5. Clic: abre la lista «Valor en bodega» / «Todos los ítems del filtro, por valor».
2. **Ítems de material** — número de ítems del filtro. Texto: «Valor promedio por ítem: **{S(valor/n)}**». Barra apilada por módulo (conteo) y leyenda. Clic: lista «Ítems de material» / «Todos los ítems del filtro».
3. **Cantidad en stock** — suma de `cantidad` de la unidad de medida (`umb`, en mayúsculas) con mayor cantidad total, seguida del nombre de la unidad. Texto: las tres unidades siguientes «**{cantidad}** {unidad} · …» o «—». Clic: lista «Cantidad en stock» / «Ítems ordenados por cantidad» (ordenada por cantidad).
4. **Sobrante de proyecto** — `S(Σ valor de los ítems cuyo denom_alm empieza por «SOBRANTE»)`. Texto: «**{n}** ítems · {P(valor sobrante, valor total del filtro)} del valor». Clic: filtro Almacén = «SOBRANTE PROYECT».
5. **Garantía y discrepancia** (solo si `DATA.equipos` tiene elementos; no cambia con los filtros) — `S(Σ valor de DATA.equipos)`. Texto: «**{n}** en garantía · **{n}** en discrepancia» (equipos cuyo `estado` en mayúsculas empieza por «GAR» / «DISC») y la nota «Equipos ya incluidos en el valor en bodega». `title`: «Ver el detalle de los equipos». Clic: ventana «Equipos en garantía y discrepancia».

##### Tarjetas de módulo (`mods`) — Módulo 3, 4 y 5; con todos los filtros menos el de módulo
- Anillo con la parte del módulo en el valor (`valor del módulo / valor de los tres`, redondeado a entero).
- «Módulo N», `S(valor)`, «{n} ítems · {P} del valor».
- Clic: filtro Módulo (la tarjeta activa queda resaltada).

##### Concentración del valor (`pareto`)
- Destacado: cifra `P(k80, n)`; texto «**{k80} de {n} ítems** concentran el **80% del valor** ({S(valor de esos ítems)}). Son los materiales a priorizar en control, preservación y entrega. Clic para ver la lista.» Clic: lista «Ítems que concentran el 80% del valor» (`openPareto`). Se oculta si no hay datos.

##### Movimientos frente al corte anterior — 4 indicadores (`movsUI`); no dependen de los filtros
- **Materiales que entraron** (`movs.nuevo`), **Materiales que salieron** (`movs.salio`), **Subieron de valor** (`movs.sube`), **Bajaron de valor** (`movs.baja`): número `n` y «{rótulo} · {S(|v|)}». Clic: filtra la tabla de movimientos (ver Comparación).

#### Gráficas

1. **Evolución del inventario por módulo** (bloque EVOL, `draw`) — líneas, una por módulo (Módulo 3 #00e5ff, Módulo 4 #ff2bd6, Módulo 5 #a6ff00), con un punto por corte.
   - Eje X: cortes (vista mensual: `lbl`; vista de cortes: día/mes de `dl`); si hay muchos puntos se rotula uno de cada `ceil(n/14)` y siempre el último. Eje Y: valor en pesos, desde 0 hasta el máximo × 1,08, con divisiones cada 5 mil M (si el máximo supera 20 mil M), cada mil M (si supera 5 mil M) o cada 200 M.
   - Línea vertical punteada con el rótulo «desde aquí: buzón» entre un punto de origen «J» y el siguiente de origen «B».
   - Rótulo directo al final de cada línea (nombre del módulo y valor del último punto), separados para no encimarse.
   - Leyenda fija: Módulo 3, Módulo 4, Módulo 5 (no oculta series).
   - Al pasar el cursor: línea vertical en el punto más cercano y cuadro con «{lbl · }corte {dl}», origen («tabla J. Lozano» / «buzón»), valor de cada módulo con su variación porcentual frente al punto anterior (▲/▼) y «Total».
   - Sin clic. Se redibuja al cambiar el tamaño de la ventana.
2. **Anillos por módulo** (`mods`, `ring`) — parte de cada módulo en el valor. Clic: filtro Módulo.
3. **Por clasificación 1** (`bars`) — barras horizontales. Normalmente agrupa por la clasificación 1 agrupada (`clas1g`) y el clic filtra Clasificación 1; cuando la Clasificación 1 filtrada es «TRONCALES Y PAD'S», agrupa por la `clas1` original y el clic filtra «Troncal / PAD».
4. **Por almacén** (`donut`) — dona por `denom_alm` con nombres legibles; centro con el total («COP» o «ítems»); `title` por sector «{almacén}: ${valor} · {n} ítems»; debajo una fila por almacén con valor y % del total. Clic en sector o fila: filtro Almacén.
5. **Top 10 sistemas** (`bars`) — por `sistema`. Clic: filtro Sistema.
6. **Top 10 tipos de material** (`bars`) — por `tipo`. Clic: filtro Tipo.
7. **Top 12 clasificación 2** (`bars`) — por `clas2`. Clic: filtro Clasificación 2.
8. **Top 12 materiales (tipología)** (`bars`) — por `texto_breve`. Clic: pone ese texto en Buscar (clic de nuevo lo quita).
   - En todas las barras (3, 5, 6, 7, 8): largo = valor de la métrica / máximo; a la derecha «{S(valor)}» o «{n} ítems» y el % sobre el total del filtro; `title` «{etiqueta} · ${valor} · {n} ítems»; orden de mayor a menor según la métrica (`group`); clave vacía → «(sin dato)»; la barra del valor filtrado va resaltada; sin datos: «Sin datos para este filtro».
9. **Concentración del valor (Pareto)** (`pareto`) — curva acumulada con relleno: eje X = ítems del filtro ordenados del más costoso al menos costoso; eje Y = % acumulado del valor (0, 25, 50, 75, 100 %). Marca punteada y punto en el ítem donde se alcanza el 80 %, con el rótulo «{k80} ítems = 80% del valor». Pie: «Ítems ordenados del más costoso al menos costoso ({n} en total)». Sin tooltip ni clic en la curva (el clic está en el destacado de debajo). Sin datos: «Sin datos».

También hay mini barras apiladas por módulo dentro de las tarjetas 1 y 2 del resumen.

#### Tablas

1. **Tabla de evolución** (bloque EVOL, `tabla`) — una fila por punto de la serie elegida, en orden cronológico. Columnas: Fecha corte, Mes (vista mensual: `lbl` + origen «J. Lozano»/«buzón») o Archivo (vista de cortes: nombre del archivo), Módulo 3, Módulo 4, Módulo 5, Total, Var. total (total − total del punto anterior, con signo; primera fila «–»). Sin orden manual, sin clic, sin totales.
2. **Detalle de ítems** (`table`).
   - Columnas: Mód., Material, Descripción (`texto_breve`; `title` con el texto extendido), ø (`diam`; «—» si vacío o «0»), Clasif. 1 (`clas1` original), Clasif. 2, Sistema, Almacén (nombre legible), Cantidad, UMB, Valor (COP), % del total (sobre el valor del filtro).
   - Orden fijo: por valor, de mayor a menor. No se puede reordenar.
   - Límite: 800 filas («se muestran los 800 de mayor valor (filtra para acotar)»).
   - Línea de información: «**{n}** ítems · valor **${total}**».
   - Pie: «Subtotal · {n} ítems (incluye los que no se muestran)» [paréntesis solo si hay más de 800]; cantidad total solo si todos los ítems tienen la misma UMB (si no, «—» y «varias», con `title` «Unidades distintas: la cantidad no se suma»); valor total del filtro; % del filtro sobre el valor de todo el inventario.
   - Clic en fila: ficha del ítem.
3. **Tabla comparativa de cortes** y 4. **Tabla de movimientos** (sección de cambios; ver «Comparación con el corte anterior»).

#### Detalles y ventanas emergentes

Hay una sola ventana modal reutilizada (título, subtítulo, franja de cifras y cuerpo). Se cierra con «×», con clic fuera o con Escape.

1. **Ficha del ítem** (`detail`). La abre: clic en fila de «Detalle de ítems» o de cualquier lista de ítems.
   - Título: distintivo de módulo, «{material} · {texto breve}». Subtítulo: «{clas1} · {clas2} · {almacén legible}».
   - Franja: Valor, Cantidad («{n} {umb}»), Sistema.
   - Campos por bloques (solo los que tienen valor distinto de vacío y de 0; `FIELDS`):
     - **Identificación**: Módulo, Centro, Nombre 1, Almacén, Denominación almacén, Material (código), Texto breve, Texto extendido, Diámetro.
     - **Stock y valor**: Stock especial, Libre utilización (`cantidad`), UMB, Valor libre utilización (COP), Máscara, Elemento PEP.
     - **Clasificación**: Clasificación 1, Clasificación 2, Sistema (Denom PEP), Tipo, Nombre del proyecto, %, Validación.
     - **Adquisición (M4/M5)**: OC, Ítem OC, Denominación IC/OC, Nombre, Cantidad comprada, Δ Stock vs OC, Centro suministrador, SBT, Ítem SBT.
     - **Almacenamiento y preservación (M4/M5)**: F. llegada bodega, Días almacenamiento, Rango años, Disciplina, Ubicación bodega, TAG, Preservación básica, Preservación especializada.
   - Resaltados: material, valor, cantidad, clasificación 2. El valor va con «$»; los demás números con separador de miles.
2. **Lista de ítems** (`openList`). La abren: tarjetas «Valor en bodega», «Ítems de material», «Cantidad en stock» y el destacado del Pareto. Franja: Ítems, Valor, M3, M4, M5. Tabla ordenada de mayor a menor por valor (o por cantidad): Mód., Material, Descripción, Clasif. 2, Sistema, Cantidad, UMB, Valor (COP). Límite 500 filas («Se muestran 500 de {n}»). Clic en fila: ficha del ítem.
3. **Equipos en garantía y discrepancia** (`openEqGar`). La abre la tarjeta «Garantía y discrepancia». Subtítulo: «Tabla aparte del informe (final de la hoja Inventario General). Estos equipos ya están en el inventario: no se suman al valor en bodega ni cambian con los filtros.» Franja: Equipos, Valor y, por cada estado, «{Estado}: {n} · {valor}». Tabla ordenada por estado (descendente) y luego valor (descendente): Estado (distintivo), ODB · Pos., Material, Descripción (+ `diam`), Clúster / caso (`clas2`), Elemento PEP, Mód., Cant. («{n} {umb}»), Valor (COP); pie «Total». `title` de la fila con el texto extendido. Las filas no abren nada.

#### Comparación con el corte anterior

##### Evolución (arriba de la página)
La gráfica, las cuatro cajas y la tabla de evolución comparan cada corte con el anterior y con el primero de la serie (ver Cifras, Gráficas y Tablas).

##### Sección «Estatus de cambios frente al corte anterior»
Oculta hasta pulsar el botón «📊 Ver estatus de cambios frente al corte anterior» (`toggleCC`). No cambia con los filtros.

- Subtítulo: «{corte anterior} → {corte actual} · totales generales (no cambian con los filtros)».
- **Tabla comparativa** (`cambios`): columnas Indicador | {corte anterior} | {corte actual} | Variación, comparando `PREV.totales` (anterior) con `DATA.totales` (actual). Filas: **Total ítems** (`n`), Módulo 3, Módulo 4, Módulo 5 (`n_m3…`), **Valor total (COP)** (`valor_total`), Valor M3, M4, M5, **Cantidad total** (`cant_total`). Variación = actual − anterior: si la diferencia absoluta es menor que 0,5, «— sin cambio»; si no, «▲ +{valor}» o «▼ −{valor}» y entre paréntesis el porcentaje sobre el valor anterior. Si no hay datos del corte anterior: «Sin datos del corte anterior».
- **Notas**: «**Ajuste** — {texto}» (si existe `PREV.ajuste`); por cada dimensión con valores retirados «**{dimensión}** — ya no aparecen: …»; por cada dimensión con valores nuevos «**{dimensión}** — nuevas: …». Nombres de dimensión: Clasificación 1, Clasificación 2, Sistema, Tipo, Almacén.
- **Movimientos de materiales** (`movsUI`, `mvTable`, `openMv`, `resetMv`):
  - Línea de estado: «Mostrando los mayores movimientos de valor · clic en un indicador para filtrar» y botón «Limpiar filtros».
  - Cuatro indicadores (ver Cifras). Clic en uno: lo resalta, la línea pasa a «Filtro: **{rótulo}**» y la tabla muestra solo los materiales de `movs.top` que cumplen: entraron = valor y cantidad anteriores 0; salieron = valor y cantidad actuales 0; subieron = valor actual > anterior y anterior > 0; bajaron = valor actual < anterior y actual > 0.
  - Tabla inicial: los 40 primeros de `movs.top`, con el título «Mayores movimientos de valor por material · clic en un indicador para ver el detalle ({n})». Con filtro, el título es el rótulo del indicador y el número de filas.
  - Columnas: Mód., Material, Descripción, Clasif. 2, Almacén, Cant. antes → ahora, Valor antes, Valor ahora, Variación (▲ +/▼ −). Pie: «Subtotal · {n} materiales», suma de valor antes, suma de valor ahora y diferencia. Las filas no abren nada.
  - «Limpiar filtros» (el de esta sección o el general) vuelve a la tabla inicial.
  - El número de cada indicador viene de `movs.{tipo}.n` (total), mientras que la tabla solo filtra la lista `movs.top` (45 materiales): pueden no coincidir.

#### Exportar y otros

- No tiene exportación (CSV/Excel) ni impresión.
- Enlaces a otros tableros: «Volver al tablero principal» (`../../index.html`) en el encabezado y como botón flotante abajo a la derecha cuando el del encabezado sale de la pantalla.
- Teclado: Escape cierra la ventana.
- Guardado en el navegador: el tablero no guarda nada propio. El script compartido `tema.js` añade arriba un interruptor día/noche (☀/☾) y guarda la elección en `localStorage` con la clave `cse.tema` («dia»/«noche»); se sincroniza entre pestañas y se oculta al imprimir.
- Pie de página: «APPLUS+ Colombia · Dashboard de Inventarios CSE · datos generados {generated_at}».
- Textos de ayuda:
  - Evolución, vista mensual: «Cierre = último corte del mes. Diciembre va parcial al {fecha del último corte}.» (el mes «Diciembre» está escrito fijo en el código). Vista de cortes: «Cada informe consolidado cargado en el buzón de Inventarios.»
  - Resumen: «Todo cambia con los filtros. Haz clic en cualquier tarjeta, barra o módulo para profundizar.»
  - Módulos: «Clic en un módulo para filtrar todo el tablero.»
  - Por clasificación 1: «Área del proyecto a la que pertenece el material.» · Por almacén: «Proyecto · sobrante · otros equipos/activos.» · Top 10 sistemas: «Sistema (denominación PEP).» · Top 10 tipos de material: «Tipo general del material.» · Top 12 clasificación 2: «Clúster, troncal o subsistema destino.» · Top 12 materiales: «Texto breve del material. Clic busca ese material.»
  - Concentración: «Pocos ítems explican la mayor parte del dinero en bodega.»
  - Detalle: «Ordenado por valor. Clic en una fila para ver la ficha completa.»

#### Reglas de cálculo

- **Clasificación 1 agrupada** (`clas1g`, al cargar): si `clas1` es «CLUSTER», «ESTACION CENTAUROS - EP1» o está vacía, se deja igual; cualquier otro valor se agrupa como «TRONCALES Y PAD'S» (`GRP1`). El desglose de ese grupo se ve al filtrarlo (barras por `clas1` original y filtro «Troncal / PAD»).
- **Nombres de almacén** (`ALM_NAME`, `almName`): «PROYECTOS» → «Proyectos»; «SOBRANTE PROYECT» → «Sobrante proyecto»; «Otros equi Activ» → «Otros equipos / activos»; vacío → «(sin dato)»; otro valor se muestra tal cual.
- **Sobrante**: `denom_alm` en mayúsculas empieza por «SOBRANTE» (`kpis`).
- **Unidades** (`UMB`, `umbName`): M → metros, UN → unidades, KIT → kits, TF → tramos, SK → skids, JT → juegos, SET → sets; otra unidad se muestra tal cual. La cantidad nunca se suma entre unidades distintas (tarjeta «Cantidad en stock» por unidad; subtotal de la tabla solo con unidad única).
- **Diámetro** (`dia`): vacío o «0» → «—».
- **Pareto** (`pareto`): ítems ordenados por valor descendente; `k80` = número de ítems necesarios para que el valor acumulado alcance o supere el 80 % del total del filtro.
- **Garantía / discrepancia** (`eqEst`): `estado` en mayúsculas que empieza por «GAR» → garantía; por «DISC» → discrepancia. Estos equipos no se suman al valor en bodega ni se filtran.
- **Movimientos** (`openMv`): definiciones de entraron/salieron/subieron/bajaron indicadas arriba.
- **Variación entre cortes**: umbral de «sin cambio» 0,5 (`cambios`).
- **Límites**: 800 filas en «Detalle de ítems»; 500 en las listas de la ventana; 40 en la tabla inicial de movimientos; top 10 (sistemas, tipos) y top 12 (clasificación 2, materiales).
- **Ficha**: no muestra campos vacíos ni con valor 0.
- **Colores de módulo**: M3 #00e5ff, M4 #ff2bd6, M5 #a6ff00.
- **Evolución**: origen del dato `src` «J» = «tabla J. Lozano», «B» = «buzón»; total CSE = M3 + M4 + M5; variación porcentual = (actual − anterior) / anterior.
- Observación del código: en las barras, un grupo sin valor aparece como «(sin dato)»; al hacer clic se fija el filtro con ese texto literal, que no coincide con ningún registro (el resultado queda vacío).


---

<!-- 08_preservacion.md -->
### Preservación · Caño Sur Este

Archivo original: `Dashboard_Preservación/Ejecutable/Dashboard_Preservacion.html` (título de la pestaña del navegador: «Preservación CSE · v3»).
Todo lo que sigue sale del código JS/HTML del archivo. Entre paréntesis y en `código` va la función de donde sale cada regla.

#### Datos

##### Constantes embebidas

**`DATA`** (objeto):

| Clave | Contenido | Uso |
|---|---|---|
| `generated_at` | «2026-12-25 10:03» | No se usa en la interfaz. |
| `today` | «2026-12-23» (fecha de corte ISO) | `TODAY`; `TM` = mes del corte (`today.slice(0,7)`). Base de «vencida/proyección», línea de corte, nombre de los CSV. |
| `corte` | «23 de diciembre de 2026» | Encabezado («Corte: …»). |
| `fuente` | «Anexo 2 Registro de actividades de preservacion_4Q_CSE 23-12-2026.xlsx» | Encabezado. |
| `equipos` | 191 equipos (constante `EQ`) | Ver campos abajo. |
| `actividades` | 1129 rutinas (constante `ACT`) | Ver campos abajo. |
| `tipos_act` | Catálogo de tipos de rutina: `TAB`, `ROT`, `MOT`, `IYC`, `ALM`, cada uno `{nombre, texto}` | `nombre` = nombre visible de la rutina; `texto` = protocolo que se muestra en la ficha de la rutina. En los datos existe además el código `OTR`, que no está en el catálogo: se muestra el propio código. |

**Campos de cada equipo (`DATA.equipos[i]`) que el código usa:**
`codigo`, `odb`, `item`, `sap`, `tag`, `subtag`, `tipo`, `fabricante`, `ubic`, `almacen`, `mod` (M3/M4/M5), `proyecto`, `cod_proy`, `pep`, `mascara`, `estado_eq`, `grupo`, `elem_pep`, `denominacion`, `destino`, `almacen2`, `ubic2`, `desc`, `desc_ext`, `cantidad`, `umb`, `valor_unit`, `valor`, `fecha_ingreso`, `dias_alm`, `rango`, `requiere`, `obs`, `area`, `info`, `n_act`, `n_ejec`, `n_venc`, `n_pend`, `ultima_ejec`, `proxima`, `dias_sin`, `sin_base` («rutina» | «ingreso»), `riesgo` («Alto» | «Medio» | «Bajo»), `nuevo` (bool), `recod_de`.
No se usa: `esps`.
Valores de `ubic` en los datos: «Bodega ECP», «Bodega aliado construcción», «Sitio · construcción», «Sitio · comisionamiento», «Entregado a operaciones (HC-1)». Valores de `almacen`: «Proyectos», «Sobrante proyecto», «Otros equipos / activos». Valores de `area`: «Exteriores», «Estación».
Campos que añade el código al cargar (bloque «enrich»): `i` (índice), `acts` (índices de sus rutinas: las que tienen `eq === i`), `pct_ejec` (= `n_ejec/n_act`; se calcula pero no se muestra).

**Campos de cada rutina (`DATA.actividades[i]`) que el código usa:**
`codigo`, `tipo_act`, `esp` («Electrica» | «Rotativa» | «Instrumentacion y Control»), `fecha_prog`, `fecha_ejec`, `mes` (AAAA-MM de la fecha programada), `estado` («ejecutada» | «pendiente» | «vencida»; ya viene calculado), `dias_falt`, `causa`, `coment`, `reporte`, `link` (URL de SharePoint), `proxima`, `eq` (índice del equipo o negativo), `eq_ref` (índice del equipo cuya ficha se muestra), `via` («ficha» | «odb» | «hermano»), `mod` (M3/M4/M5/«?»), `ubic` (igual que el equipo o «(sin ficha)»), `tipo`, `area`, `tag`, `nueva` (bool), `ejec_nueva` (bool), `reprog_de`.
Campos que añade el código al cargar: `i`; `eqo` = `EQ[eq_ref]` si `eq_ref>=0`; `riesgo` = el del equipo `EQ[eq]` o «Sin dato»; `tipo_nom` = `tipos_act[tipo_act].nombre` o el código; `ret_d` = días entre `fecha_ejec` y `fecha_prog` (solo si hay ejecución); `retraso` (clase de puntualidad, ver Reglas); `dias` = `ret_d` si está ejecutada, si no `dias_falt`; `causa` vacía → `''`.

`ALL_MONTHS` = lista ordenada de todos los valores distintos de `mes` (34 meses en los datos).

**`PREV`** (comparación con el corte anterior):
`corte_ant`, `corte_act` (textos), `ref_ant`, `ref_act` (fechas ISO), `archivo_ant`, `archivo_act`, `tot_ant` y `tot_act` (cada uno: `n`, `valor`, `n_M3`, `valor_M3`, `n_M4`, `valor_M4`, `n_M5`, `valor_M5`, `act`, `ejec`, `venc`, `pend`, `cumpl`, `riesgo_alto`, `bodega`, `sitio`, `ops`), `nuevos[]`, `retirados[]`, `cambios_ubic[]`, `cambios_valor[]`, `recodificados[]`, `reprogramadas[]`, `act_nuevas` (número), `act_retiradas` (número), `ejec_nuevas` (número), `act_retiradas_lista[]`, `ejec_nuevas_mes` (objeto mes → cantidad).
En este corte las listas `nuevos`, `retirados`, `cambios_ubic`, `cambios_valor`, `recodificados` y `reprogramadas` están vacías; los campos de sus elementos se deducen del código que los pinta:
- `nuevos[]`: `valor`, `ubic`.
- `retirados[]`: `mod`, `tag`, `codigo`, `tipo`, `ubic`, `valor`.
- `cambios_ubic[]`: `codigo`, `tag`, `tipo`, `de`, `a`.
- `cambios_valor[]`: `codigo`, `tag`, `tipo`, `de`, `a` (valores).
- `recodificados[]`: `de`, `a` (códigos únicos), `tag_de`, `tag_a`, `tipo`, `ubic`, `rutinas_coinciden`, `valor`.
- `reprogramadas[]`: `codigo`, `tag`, `esp`, `tipo_act`, `de`, `a` (fechas), `fecha_ejec`, `estado`.
- `act_retiradas_lista[]`: `codigo`, `tag`, `esp`, `fecha_prog`, `estado`.

##### Fuente y corte que muestra
Corte: «23 de diciembre de 2026». Fuente: «Anexo 2 Registro de actividades de preservacion_4Q_CSE 23-12-2026.xlsx».

##### Datos de fuera
- No hay `fetch` ni APIs. No hay bibliotecas de gráficas: todas las gráficas son SVG/HTML hechos a mano.
- Tipografías de Google Fonts (Inter y Space Grotesk).
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).
- Los enlaces de reporte (`link`) apuntan a SharePoint de Ecopetrol y se abren en otra pestaña.

#### Encabezado

- Título: «Preservación · Caño Sur Este».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Línea secundaria: «Módulos M3 · M4 · M5 | **Corte: {DATA.corte}** | {DATA.fuente}».
- A la derecha, cifra grande: número de equipos del filtro (`N(eqs.length)`; al pasar el cursor muestra el valor total en pesos `$…`) y rótulo «Equipos bajo control · {valor abreviado} · {n} rutinas» (`render`).
- Debajo, la barra de filtros queda fija arriba al desplazarse (sticky).

#### Filtros

Estado de filtros (`state`): `mod, ubic, tipo, area, riesgo, almacen, fab, esp, estado, mes, tipo_act, retraso, causa, buscar`. Todos empiezan vacíos. Además hay un interruptor aparte `inclOps` (empieza en falso).

Regla general (`setF`): fijar un filtro con el valor que ya tiene lo quita (clic de nuevo = desactivar). Cada cambio vuelve a pintar todo (`render`).

##### Con control visible en la barra

| Nombre visible | Tipo | Opciones | Inicial | Clave |
|---|---|---|---|---|
| Módulo | Lista | Valores de `mod` de los equipos; se muestran como «Módulo 3/4/5» | «Todos» | `mod` |
| Ubicación | Lista | Valores de `ubic` de los equipos | «Todas» | `ubic` |
| Tipo de equipo | Lista | Valores de `tipo` de los equipos | «Todos» | `tipo` |
| Área | Lista | Valores de `area` de los equipos | «Todas» | `area` |
| Riesgo | Lista | Valores de `riesgo`, en el orden Alto, Medio, Bajo, Sin dato | «Todos» | `riesgo` |
| Especialidad | Lista | Valores de `esp` de las rutinas; se muestran «Eléctrica», «Rotativa», «Instrumentación y control» | «Todas» | `esp` |
| Estado rutina | Lista | Valores de `estado`, en el orden ejecutada, vencida, pendiente; se muestran «Ejecutada», «Vencida», «Proyectada» | «Todos» | `estado` |
| Mes programado | Lista | Valores de `mes` de las rutinas, en orden cronológico; se muestran «Diciembre 2026» | «Todos» | `mes` |
| Buscar | Texto (marcador: «TAG, código, reporte, fabricante, comentario…») | — | vacío | `buscar` |
| Entregados a operaciones (HC‑1) | Interruptor de dos botones «Excluir» / «Incluir» | — | «Excluir» | `inclOps` |
| Limpiar filtros | Botón | — | — | — |

- **Opciones en cascada** (`fillSelects`): las opciones de cada lista se recalculan en cada pintado con los demás filtros aplicados (sin contar el propio). Para las listas de equipo (Módulo, Ubicación, Tipo de equipo, Área, Riesgo) se toman los equipos que pasan `eqPass` (interruptor de entregados + los otros filtros de equipo; no cuentan los filtros de rutina ni la búsqueda). Para las listas de rutina (Especialidad, Estado rutina, Mes programado) se toman las rutinas que pasan `actPass` (todos los demás filtros, incluida la búsqueda). Orden alfabético salvo Riesgo y Estado.
- **Buscar**: se aplica 200 ms después de dejar de escribir, sin espacios al inicio/fin; busca el texto en minúsculas como subcadena (no quita tildes).
  - En rutinas (`hayA`): `codigo`, `tag`, `reporte`, `coment`, `causa`, nombre de la rutina, especialidad (nombre visible) y todo el texto de búsqueda del equipo de referencia.
  - En equipos (`hayE`): `codigo`, `tag`, `subtag`, `tipo`, `desc`, `desc_ext`, `fabricante`, `ubic`, `destino`, `pep`, `elem_pep`, `obs`, `denominacion`, `mascara`, `proyecto`.
- **Entregados a operaciones (HC‑1)** (`setOps`, `isOps`): un equipo o rutina es «entregado» si su `ubic` empieza por «Entregado». En «Excluir» esos equipos y rutinas desaparecen de todo el tablero (cifras, gráficas, tablas, opciones de listas). Al volver a «Excluir», si el filtro Ubicación estaba en una ubicación «Entregado…», se quita. No afecta a la sección de cambios frente al corte anterior.
- **Limpiar filtros** (`clearAll`): vacía los 14 filtros de `state` y la caja de búsqueda. No toca el interruptor de entregados, ni los selectores de métrica/horizonte, ni el orden de las tablas.

##### Sin control en la barra (solo se activan con clic en una gráfica)

| Nombre en la etiqueta | Clave | Se activa desde |
|---|---|---|
| Almacén | `almacen` | Barras «Por almacén SAP» |
| Fabricante | `fab` (campo `fabricante`) | Barras «Top 10 fabricantes» |
| Tipo de rutina | `tipo_act` (código) | Barras «Por tipo de rutina» |
| Puntualidad | `retraso` | Barras «Puntualidad de ejecución» |
| Causa | `causa` | Barras «Causas de no ejecución / reprogramación» |

Además, las gráficas y cifras activan los filtros con lista: mes (barras de proyección, filas de «Carga proyectada», curva acumulada), estado (leyenda de la proyección, cifra «Rutinas proyectadas», caja roja de vencidas), módulo (tarjetas de módulo), ubicación, área, tipo de equipo, riesgo (barras y cifra «Equipos en riesgo alto»), especialidad (barras y leyenda de «Carga proyectada») y búsqueda (barras «Comentarios más frecuentes»).

##### A qué afecta cada filtro
- **Rutinas del filtro** (`actsNow`/`actPass`): una rutina pasa si no está excluida por «entregados» y cumple todos los filtros de equipo (usando los campos de la propia rutina `mod`, `ubic`, `tipo`, `area`, `riesgo`; para Fabricante y Almacén usa los del equipo de referencia `eqo`), todos los filtros de rutina (`esp`, `estado`, `mes`, `tipo_act`, `retraso`, `causa`) y la búsqueda.
- **Equipos del filtro** (`eqNow`): un equipo pasa si cumple `eqPass` (entregados + filtros de equipo) y además: si hay algún filtro de rutina activo, debe tener al menos una rutina del filtro; si no lo hay pero hay búsqueda, su propio texto contiene la búsqueda o tiene alguna rutina del filtro.
- La gráfica de proyección, «Carga proyectada», la curva acumulada y «Control mensual» ignoran el filtro de mes (usan `actsNow('mes')`). Las tarjetas de módulo ignoran el filtro de módulo.

##### Etiquetas de filtros activos (`chips`)
- Primera etiqueta, siempre presente: con entregados excluidos, «Excluidos {n} equipos entregados a operaciones (HC‑1) · {valor} · incluir» (el enlace «incluir» los incluye); con entregados incluidos, «Incluye {n} equipos entregados a operaciones (HC‑1) · {valor} ×» (la × los excluye). `n` y valor se calculan sobre todos los equipos entregados, sin filtros.
- Luego una etiqueta por filtro activo: «{Nombre}: {valor visible} ×»; la × quita ese filtro. Nombres: Módulo, Ubicación, Tipo de equipo, Área, Riesgo, Almacén, Fabricante, Especialidad, Estado rutina, Mes, Tipo de rutina, Puntualidad, Causa, Búsqueda.
- Sin filtros: «Sin filtros: estás viendo todos los equipos y rutinas del corte».

#### Pestañas y vistas

No tiene pestañas. Tiene estos selectores de dos o tres botones:

| Selector | Opciones (inicial en negrita) | Qué cambia |
|---|---|---|
| Métrica de la proyección (`pmetric`) | **Rutinas** · Equipos · Valor $ | Solo la gráfica de proyección mensual: título, alturas, eje, etiquetas, leyenda y nota al pie. |
| Horizonte (`phor`) | **12 meses** · Todo el histórico | Meses que muestran la gráfica de proyección y la curva acumulada, y meses que cuenta «Control mensual». «12 meses» = todos los meses con datos desde 8 meses antes del mes del corte en adelante (`ALL_MONTHS.filter(m >= addM(TM,-8))`, sin tope superior); «Todo el histórico» = todos los meses. |
| Métrica de «¿Dónde están los equipos y cuánto valen?» (`wmetric`) | **N.º de equipos** · Valor (COP) | Barras por ubicación, tipo de equipo, fabricantes, almacén SAP, nivel de riesgo y la dona por área: largo de barra, valor mostrado, porcentaje y orden (y por tanto qué fabricantes entran en el top 10). |
| Entregados a operaciones (HC‑1) | **Excluir** · Incluir | Ver Filtros. |
| Botón «📊 Ver estatus de cambios frente al corte anterior» | oculto / visible | Muestra u oculta la sección de cambios; al mostrarla cambia a «✕ Ocultar estatus de cambios» y desplaza la página hasta la sección (`toggleCC`). |

#### Cifras

Formatos: `N` = entero con separador de miles es-CO; `$$` = «$» + `N`; `S` = abreviado («$1,23 mil M», «$12,3 M», «$45 K»); `Sv` = abreviado corto («$1,2 mil M», «$12 M»); `P(a,b)` = porcentaje con un decimal y coma.

##### Encabezado (`render`)
- Cifra grande: número de equipos del filtro; rótulo «Equipos bajo control · {S(valor total)} · {n rutinas del filtro} rutinas».

##### Resumen — 5 tarjetas (`kpis`); todas muestran «Ver detalle ›» al pasar el cursor
1. **Valor bajo preservación** — `S(Σ valor de los equipos del filtro)`. Texto: «**${valor completo}** COP en {n} equipos». Barra apilada con la parte de cada módulo en el valor y leyenda «M3 {valor}», «M4 …», «M5 …». Clic: abre la lista de equipos «Valor bajo preservación» / «Equipos del filtro, por valor» (ordenada por valor).
2. **Equipos bajo control** — número de equipos del filtro. Texto: «En bodega **{ubic = 'Bodega ECP'}** · en sitio **{ubic empieza por 'Sitio'}**» y luego « · entregados **{n}**» si están incluidos o « · sin entregados a operaciones» si no. Barra apilada por módulo (conteo) con leyenda. Clic: lista de equipos «Equipos bajo control» / «Equipos del filtro».
3. **Cumplimiento a la fecha** — `P(ejecutadas, ejecutadas + vencidas)` sobre las rutinas del filtro. Texto: «**{ejecutadas}** ejecutadas de **{ejecutadas+vencidas}** con fecha hasta el corte». Barra apilada Ejecutadas/Vencidas con leyenda «Ejecutadas {n}», «Vencidas {n}». Clic: lista de rutinas «Rutinas vencidas» / «Programadas antes del corte y sin ejecutar».
4. **Rutinas proyectadas** — número de rutinas con `estado = 'pendiente'`. Texto: «Sin ejecutar desde el corte, en **{equipos distintos con pendientes}** equipos · próximos 30 días: **{pendientes con fecha_prog ≤ corte + 30 días}**». Clic: activa el filtro Estado rutina = Proyectada.
5. **Equipos en riesgo alto** — número de equipos del filtro con `riesgo = 'Alto'`, seguido de «de {total}». Texto: «Más de 180 días sin rutina · **{S(valor de esos equipos)}**». Clic: activa el filtro Riesgo = Alto.

##### Carga proyectada (`carga`) — sobre las rutinas del filtro ignorando el mes
- Caja principal: «**{n} rutinas** proyectadas desde el corte, en **{equipos distintos}** equipos distintos» y debajo el desglose por mes «dic 26 **n** + ene 27 **n** + …» (solo pendientes). Clic: lista de rutinas «Rutinas proyectadas desde el corte» / «Sin ejecutar, con fecha programada desde el {corte}».
- Caja roja (solo si hay vencidas): «**{n} rutinas** vencidas sin ejecutar · atender primero». Clic: filtro Estado rutina = Vencida.

##### Tarjetas de módulo (`mods`) — tres: Módulo 3, 4 y 5; se calculan con todos los filtros menos el de módulo
- Rótulo «Módulo N · cumplimiento»; anillo con `ejecutadas/(ejecutadas+vencidas)` de las rutinas del módulo (redondeado a entero).
- «{n} equipos · {S(valor)}».
- «{ejecutadas} ejecutadas · {vencidas} vencidas · {pendientes} proyectadas · riesgo alto **{equipos del módulo en riesgo Alto}**».
- Clic: filtro Módulo (la tarjeta activa queda resaltada).

##### Control mensual (`curve`) — sobre los meses cerrados del horizonte (meses del horizonte anteriores al mes del corte), ignorando el filtro de mes
1. **Promedio mensual programado** — promedio de rutinas con `mes` = cada mes cerrado; «rutinas / mes»; un decimal.
2. **Promedio mensual ejecutado** — promedio de rutinas cuya `fecha_ejec` cae en cada mes cerrado; «rutinas / mes».
3. **Mes de mayor cumplimiento** — entre los meses cerrados con 3 o más rutinas programadas, el de mayor `ejecutadas del mes / programadas del mes` (ejecutadas = rutinas con ese `mes` y estado ejecutada); en empate gana el más reciente. Muestra «mes» y «{%} ({e} de {p})». Sin datos: «—».
4. **Mes crítico** — el de menor razón (en empate, el más antiguo); solo si es menor que 100 %: «mes» y «{%} ({e} de {p})». Si no: «Ninguno» / «todos los meses cerrados al 100%».
- Destacado **Brecha al corte**: número = rutinas con `fecha_prog ≤ corte` − rutinas con `fecha_ejec`. Texto: «**Brecha al corte**: {a} rutinas con fecha hasta el {corte} vs {b} ejecutadas. {n} vencidas sin ejecutar · clic para verlas.» Clic: lista de rutinas «Rutinas vencidas» / «Programadas antes del corte y sin fecha de ejecución».

##### Riesgo (`risk`)
- Destacado: «**{n}** equipos sin ninguna rutina ejecutada registrada en el anexo. Su riesgo se cuenta desde el ingreso al sistema. Clic para verlos.» `n` = equipos del filtro con `sin_base = 'ingreso'`. Clic: lista de equipos «Equipos sin rutina ejecutada» / «Sin fecha de ejecución en ninguna rutina del anexo», ordenada por días sin rutina.

##### Cambios frente al corte anterior — 6 tarjetas (`cambios`); no dependen de los filtros
1. **Equipos nuevos en el anexo** — `PREV.nuevos.length`; texto «{S(valor)} · {n} en bodega · {n} en sitio» o «Ninguno». Clic: lista de equipos con `nuevo = true` («Equipos nuevos frente al corte anterior»).
2. **Equipos retirados del anexo** — `PREV.retirados.length`; texto «{tipos distintos} · {S(valor)}» o «Ninguno». Clic: ventana «Equipos retirados del anexo».
3. **Equipos recodificados (TAG nuevo)** — `PREV.recodificados.length`; texto «Mismo equipo con otro código único · {tipos}» o «Ninguno». Clic: ventana «Equipos recodificados».
4. **Rutinas ejecutadas desde el corte anterior** — `PREV.ejec_nuevas`; texto por mes «dic 26 **5**» (`PREV.ejec_nuevas_mes`) o «Ninguna». Clic: lista de rutinas con `ejec_nueva = true`.
5. **Rutinas reprogramadas** — `PREV.reprogramadas.length`; texto «**{a > de}** aplazadas · **{a < de}** adelantadas · {con fecha_ejec} ya ejecutadas» o «Ninguna». Clic: ventana «Rutinas reprogramadas».
6. **Rutinas nuevas programadas** — `PREV.act_nuevas`; texto «**{rutinas con nueva = true y estado pendiente}** proyectadas · {PREV.act_retiradas} rutinas del anexo anterior ya no aparecen». Clic: lista de rutinas con `nueva = true` («Rutinas nuevas en el anexo»).

#### Gráficas

Todas se recalculan con los filtros. El tooltip de las gráficas SVG es un cuadro flotante que sigue al cursor (`tipShow`, `tipMove`, `tipHide`); las barras HTML usan el `title` nativo.

1. **Proyección mensual** (sección «Proyección de equipos a preservar», `proj`) — barras apiladas por mes.
   - Título según métrica: «Rutinas programadas por mes» / «Equipos con rutina programada por mes» / «Valor de los equipos con rutina programada por mes (COP)».
   - Eje X: meses del horizonte («dic 26»); eje Y: la métrica, con hasta 5 divisiones «redondas» (`niceTop`).
   - Segmentos, de abajo arriba: Ejecutadas, Vencidas, Proyectadas (colores de estado `EST_C`).
   - Métrica Rutinas: rutinas del mes por estado. Equipos: equipos distintos con alguna rutina en el mes, contados una vez por mes con el estado que prima (vencida › proyectada › ejecutada). Valor $: suma del `valor` de esos equipos distintos por el estado que prima (las rutinas sin equipo cuentan como equipo pero con valor 0) (`aggMonths`).
   - Franja «PROYECCIÓN →» desde el mes del corte hacia la derecha; línea punteada vertical «corte dd-mmm-aaaa» situada dentro del mes del corte según el día; el mes del corte y el mes filtrado van resaltados; el mes filtrado lleva un marco.
   - Etiqueta de total sobre cada barra (en Valor $, girada dentro o sobre la barra).
   - Nota al pie según métrica (explica qué se cuenta y la regla «prima vencida › proyectada › ejecutada»).
   - Tooltip por mes: «{Mes Año} · proyección» (si el mes ≥ mes del corte), Equipos, Rutinas, Valor de los equipos, Ejecutadas/Vencidas/Proyectadas (en la métrica actual), desglose por especialidad y «Clic para filtrar este mes» / «quitar el filtro».
   - Clic en un mes: filtro Mes programado (clic de nuevo lo quita).
   - Leyenda (clicable, filtra por Estado rutina): «Ejecutadas · {total}», «Vencidas · …», «Proyectadas · …» con el total de los meses visibles y la nota «rutinas» / «suma de meses · {n} equipos distintos» / «suma de meses (COP)». A la derecha: «Mes seleccionado: {mes}» o «Clic en una barra para filtrar».
2. **Carga proyectada** (`carga`) — lista de barras horizontales, una por mes desde el mes del corte hasta el último mes con datos (no depende del horizonte). Cada fila: mes + «en curso» (mes del corte) o «proyección»; barra cuyo largo es proporcional a las rutinas pendientes del mes (mínimo 8 %) y apilada por especialidad (colores `ESP_C`); a la derecha «{n} rutinas / {n} equipos». `title` con el desglose por especialidad. Clic en la fila: filtro Mes. Leyenda de especialidades clicable: filtro Especialidad.
3. **Anillos por módulo** (`mods`, `ring`) — tres anillos de cumplimiento (ver Cifras). Clic: filtro Módulo.
4. **Por ubicación** (`barsE`) — barras horizontales por `ubic`. Clic: filtro Ubicación.
5. **Por área** (`donut`) — dona por `area`; centro con el total («equipos» o «COP»); `title` por sector «{área}: {n} equipos · ${valor}»; debajo, una fila por área con valor y % del total. Clic en sector o fila: filtro Área.
6. **Por tipo de equipo** (`barsE`) — por `tipo`. Clic: filtro Tipo de equipo.
7. **Top 10 fabricantes** (`barsE`) — los 10 primeros por `fabricante` según la métrica. Clic: filtro Fabricante.
8. **Por almacén SAP** (`barsE`) — por `almacen`. Clic: filtro Almacén.
   - En las barras de equipos (4, 6, 7, 8 y 15): largo = valor de la métrica / máximo; a la derecha «{n} eq.» o «{S(valor)}» y el % sobre el total de equipos del filtro; `title` «{etiqueta} · {n} equipos · ${valor}»; orden de mayor a menor según la métrica; clave vacía → «(sin dato)»; la barra del valor filtrado va resaltada; sin datos: «Sin datos para este filtro».
9. **Curva acumulada: programado vs. ejecutado** (`curve`) — líneas por mes del horizonte.
   - Programado acumulado = rutinas con `mes ≤ m` (acumula desde el inicio del registro, no desde el inicio del horizonte); línea continua hasta el mes del corte y punteada después (proyección).
   - Ejecutado acumulado = rutinas con mes de `fecha_ejec ≤ m`, solo hasta el mes del corte; línea con relleno degradado.
   - Línea vertical punteada en el mes del corte, puntos y rótulos «{n} programadas» y «{n} ejecutadas»; rótulo «Programado» al final. Etiquetas de mes (una sí y otra no si hay más de 14 meses).
   - Tooltip por mes: «{Mes Año} · proyección» (si es posterior al corte), «Programadas acumuladas», «Ejecutadas acumuladas» y «Brecha» (programadas − ejecutadas) cuando hay ejecutado.
   - Clic en un mes: filtro Mes.
   - Leyenda fija: «Programado acumulado», «Ejecutado acumulado», «┆ corte», «Pasa el cursor para ver valores · clic filtra el mes».
10. **Por especialidad** (`barsA`) — rutinas del filtro por `esp`, colores `ESP_C`. Clic: filtro Especialidad.
11. **Por tipo de rutina** (`barsA`) — por nombre de rutina (`tipo_nom`). Clic: filtro Tipo de rutina (se guarda el código; si el nombre no está en el catálogo se usa el propio nombre).
12. **Puntualidad de ejecución** (`barsA`) — solo rutinas ejecutadas, por clase de retraso en el orden «A tiempo», «1 a 7 días», «8 a 30 días», «Más de 30 días» (colores `RET_C`); % sobre las ejecutadas. Clic: filtro Puntualidad.
13. **Causas de no ejecución / reprogramación** (`barsA`) — rutinas con `causa`, por causa; % sobre todas las rutinas del filtro. Clic: filtro Causa.
14. **Comentarios más frecuentes** (`barsA`) — rutinas con `coment`, los 8 comentarios más repetidos; % sobre todas las rutinas del filtro. Clic: pone ese comentario en la búsqueda (clic de nuevo la quita).
    - En las barras de rutinas (10 a 14): largo = n / máximo; a la derecha «{n}» y «{%} · {equipos distintos} eq.»; `title` «{etiqueta} · {n} rutinas · {n} equipos»; orden de mayor a menor (salvo Puntualidad).
15. **Por nivel de riesgo** (`risk` → `barsE`) — equipos por `riesgo` en el orden Alto, Medio, Bajo, Sin dato (colores `RIESGO_C`). Clic: filtro Riesgo.

También hay mini barras apiladas dentro de las tarjetas 1, 2 y 3 del resumen (ver Cifras).

#### Tablas

1. **Equipos con más tiempo sin rutina** (`risk`) — los 12 equipos del filtro con más `dias_sin` (se excluyen los que no tienen el dato). Columnas: TAG (con distintivo «NUEVO» si `nuevo`), Tipo, Mód., Ubicación, Última rutina (fecha o «sin rutina · ingreso {fecha_ingreso}»), Próxima, Días sin rutina, Riesgo. Sin orden manual, sin totales. Clic en fila: ficha del equipo.
2. **Detalle de rutinas** (`tables`, `actRow`, `ACTCOLS`).
   - Columnas: Estado, Programada, Ejecutada, Equipo (TAG), Tipo equipo, Mód., Especialidad, Rutina, Días, Reporte.
   - Estado: distintivo «Ejecutada/Proyectada/Vencida» y, además, «NUEVA EJEC.» (si `ejec_nueva`), si no «NUEVA» (si `nueva`), si no «REPROG.» (si `reprog_de`; `title` «Antes programada para {fecha}»).
   - Equipo (TAG): TAG y un «*» si `via ≠ 'ficha'` (`title`: «Sin ficha propia en la base de datos; atributos tomados del equipo hermano»).
   - Días: si está ejecutada, días de retraso (`ret_d`); si no, días hasta la fecha programada (`dias_falt`, con «+» si es positivo). `title`: «Días de retraso frente a lo programado» / «Días hasta la fecha programada».
   - Reporte: enlace «{reporte} ↗» a `link` en pestaña nueva (no abre la ficha), o el texto, o «—».
   - Orden inicial: Programada, de más reciente a más antigua. Se ordena con clic en cualquier encabezado (`setSort`): otro clic invierte; al cambiar de columna empieza descendente en Días y ascendente en las demás; los vacíos siempre al final; el encabezado activo muestra ▲/▼.
   - Límite: se pintan 500 filas («se muestran 500 (filtra para acotar)»).
   - Línea de información: «**{n}** rutinas · {n} ejecutadas · {n} vencidas · {n} proyectadas».
   - Pie: «TOTAL · {n} rutinas», distintivos con el conteo por estado y «· {n} equipos distintos».
   - Clic en fila: ficha de la rutina. Botón «Exportar CSV».
3. **Detalle de equipos** (`tables`, `eqRow`, `EQCOLS`, `eqFoot`).
   - Columnas: Mód., TAG, Tipo, Ubicación, Área, Fabricante, Valor (COP), Rutinas ejec./total, Última rutina, Próxima, Días sin rutina, Riesgo.
   - TAG: TAG, subequipo (`subtag`) y distintivo «NUEVO» (si `nuevo`) o «RECOD.» (si `recod_de`; `title` «Antes: {código anterior}»). Tipo: `title` con la descripción corta. Rutinas: «{n_ejec} / {n_act}» más «({n_venc} venc.)» si hay vencidas, o «sin rutinas».
   - Orden inicial: Valor (COP), de mayor a menor. Se ordena con clic en encabezado (primer clic descendente en Valor, Días sin rutina y Rutinas; ascendente en las demás). «Rutinas ejec./total» ordena por ejecutadas.
   - Sin límite de filas.
   - Línea de información: «**{n}** equipos · valor **${total}** · ordenado por {columna} de mayor a menor / de menor a mayor».
   - Pie: «TOTAL · {n} equipos (según filtros)» [el paréntesis solo si hay algún filtro], suma de valor, «{Σ ejecutadas} / {Σ rutinas}» y distintivo «{n} alto».
   - Clic en fila: ficha del equipo. Botón «Exportar CSV».
4. **Tabla comparativa de cortes** (sección de cambios; ver «Comparación con el corte anterior»).

Las tablas que aparecen dentro de ventanas se describen en la sección siguiente.

#### Detalles y ventanas emergentes

Hay una sola ventana modal reutilizada (título, subtítulo, franja de cifras y cuerpo). Se cierra con el botón «×», con clic fuera de ella o con la tecla Escape. Al abrir, el cuerpo vuelve al inicio.

1. **Ficha del equipo** (`fichaEq`). La abre: clic en fila de «Detalle de equipos», de «Equipos con más tiempo sin rutina», de cualquier lista de equipos, de las ventanas de valor actualizado/recodificados/reprogramadas, el enlace «↗ ficha» de la ficha de rutina y los enlaces de «Cambios de ubicación».
   - Título: distintivo de módulo, TAG, « · subequipo», « · tipo» y «NUEVO EN ESTE CORTE» si `nuevo`. Subtítulo: «{desc} · {ubic} · {fabricante}».
   - Franja: Valor, Días almacenado, Rutinas («ejecutadas / total»), Días sin rutina, Riesgo.
   - Campos por bloques (solo se muestran los que tienen valor; `EQFIELDS`):
     - **Identificación**: Código único, ODB / ODS, Ítem, Código SAP, TAG principal / serial, TAG subequipo, Descripción corta, Descripción extendida, Fabricante / proveedor.
     - **Proyecto y ubicación**: Módulo, Nombre del proyecto, Código proyecto, Código PEP, Elemento PEP, Denominación, Destino, Ubicación, Área, Almacén, Almacén SAP, Ubicación SAP, Grupo ATIP, Estado equipo / material.
     - **Valor y almacenamiento**: Cantidad SAP, UMB, Valor unitario (COP), Valor total (COP), Fecha ingreso al sistema, Días de almacenamiento, Rango / tiempo, Requiere preservación.
     - **Preservación**: Rutinas registradas, Ejecutadas, Vencidas, Proyectadas, Última rutina ejecutada, Próxima programada, Días sin rutina, Riesgo, Observación, Información del equipo.
   - Formato: valores en pesos con «$»; fechas «dd-mmm-aaaa»; cualquier otro número con separador de miles (incluye ODB, ítem y código SAP). Resaltados: TAG, valor total, riesgo, próxima y días sin rutina.
   - Tabla «Rutinas de este equipo ({n})», de más reciente a más antigua por fecha programada: Estado, Programada, Ejecutada, Especialidad, Rutina, Días, Causa / comentario (causa, si no comentario; `title` con el comentario), Reporte (enlace). Clic en fila: ficha de la rutina. Sin rutinas: «Sin rutinas registradas en el anexo.»
2. **Ficha de la rutina** (`fichaAct`). La abre: clic en fila de «Detalle de rutinas», de cualquier lista de rutinas o de la tabla de rutinas de la ficha del equipo.
   - Título: distintivo de estado, nombre de la rutina y TAG. Subtítulo: «{especialidad} · programada {fecha} · ejecutada {fecha}».
   - Franja: Módulo, Ubicación, «Retraso» (si ejecutada) o «Días para la fecha» («{n} días»), Reporte (si hay).
   - Campos: Código único; Equipo (enlace «{TAG} · {tipo} ↗ ficha» que abre la ficha del equipo; con la nota «(ficha del equipo hermano; esta rutina no tiene ficha propia)» si `via ≠ 'ficha'`; o «Sin ficha en la base de datos»); Especialidad; Fecha programada; Fecha de ejecución; Estado; Causa de no ejecución; Comentarios; Próxima preservación; Reporte (enlace «{reporte} ↗ (SharePoint)»).
   - Bloque ancho «Protocolo de la rutina ({nombre})» con el texto del catálogo `tipos_act`.
3. **Lista de equipos** (`openEqList`). La abren: tarjetas «Valor bajo preservación» y «Equipos bajo control», el destacado de equipos sin rutina ejecutada y la tarjeta «Equipos nuevos en el anexo». Franja: Equipos, Valor, M3, M4, M5, Riesgo alto. Tabla con las mismas columnas, filas y pie que «Detalle de equipos», ordenada de mayor a menor por el campo indicado (valor o días sin rutina); encabezados sin clic. Clic en fila: ficha del equipo.
4. **Lista de rutinas** (`openActList`). La abren: tarjeta «Cumplimiento a la fecha», caja principal de «Carga proyectada», destacado «Brecha al corte» y las tarjetas «Rutinas ejecutadas desde el corte anterior» y «Rutinas nuevas programadas». Franja: Rutinas, Equipos (distintos), Eléctrica, Rotativa, Instrumentación y control. Tabla con las columnas y filas de «Detalle de rutinas», ordenada por fecha programada ascendente, sin límite de filas. Vacía: «No hay rutinas en esta condición.»
5. **Equipos retirados del anexo** (`openRetirados`). Subtítulo «Estaban en el corte del {corte anterior} y ya no aparecen». Franja: Equipos, Valor. Tabla: Mód., TAG, Código único, Tipo, Ubicación anterior, Valor (COP).
6. **Equipos con valor actualizado** (`openValor`). La abre el enlace «ver lista» de la nota «Valor actualizado». Subtítulo «Diferencia del valor total SAP entre cortes». Franja: Equipos, Variación neta. Tabla ordenada por variación absoluta: TAG, Tipo, Antes, Ahora, Variación. Clic en fila: ficha del equipo.
7. **Equipos recodificados** (`openRecod`). Subtítulo: «Mismo ODB, ítem, código SAP, tipo y valor; cambió el TAG y por tanto el código único. La correspondencia uno a uno se asigna por coincidencia de rutinas (fechas programadas y ejecutadas).» Franja: Equipos, Valor. Tabla: Código único anterior, TAG anterior, →, Código único actual, TAG actual, Tipo, Ubicación, Rutinas que coinciden, Valor (COP). Clic en fila: ficha del equipo actual.
8. **Rutinas reprogramadas** (`openReprog`). Subtítulo: «Misma rutina (equipo, tipo y especialidad) del corte anterior que ahora aparece con otra fecha programada». Franja: Rutinas, Aplazadas, Adelantadas, Ya ejecutadas. Tabla ordenada por fecha actual: TAG, Especialidad, Rutina, Fecha anterior, →, Fecha actual, Días (diferencia con signo), Ejecutada, Estado. Clic en fila: ficha del equipo. Vacía: «Ninguna.»
9. **Rutinas que ya no aparecen en el anexo** (`openRetiradas`). La abre el enlace «ver lista» de la nota correspondiente. Subtítulo «Registros del corte del {corte anterior} sin equivalente exacto en el corte actual». Franja: Rutinas y conteo por estado «(en ese corte)». Tabla de más reciente a más antigua: Código único, TAG, Especialidad, Fecha programada, Estado en corte anterior.

#### Comparación con el corte anterior

Sección «Cambios frente al corte anterior», oculta hasta pulsar el botón «📊 Ver estatus de cambios frente al corte anterior» (`toggleCC`, `cambios`). No cambia con los filtros.

- Subtítulo: «{corte anterior} → {corte actual} · totales generales del anexo (no cambian con los filtros)».
- Seis tarjetas (ver Cifras).
- Tabla con columnas Indicador | {corte anterior} | {corte actual} | Variación, comparando `PREV.tot_ant` con `PREV.tot_act`:
  - **Equipos bajo control** (`n`), con subfilas Módulo 3, Módulo 4, Módulo 5 (`n_M3…`), En bodega ECP (`bodega`), En sitio (construcción / comisionamiento) (`sitio`), Entregados a operaciones (HC-1) (`ops`).
  - **Valor bajo preservación (COP)** (`valor`), con subfilas Valor M3, M4, M5.
  - **Rutinas registradas (programadas)** (`act`), con subfilas Ejecutadas (`ejec`), Vencidas sin ejecutar (`venc`), Proyectadas (pendientes) (`pend`).
  - **Cumplimiento a la fecha del corte** (`cumpl`, porcentaje).
  - **Equipos en riesgo alto (>180 días sin rutina)** (`riesgo_alto`).
- Variación = actual − anterior. Si la diferencia absoluta es menor que 0,05: «— sin cambio». Si no: «▲ +{valor}» o «▼ −{valor}» y entre paréntesis el porcentaje sobre el valor anterior; para el cumplimiento se muestra en puntos («x,x pp») sin porcentaje. Se marca como favorable cuando sube, salvo en «Vencidas sin ejecutar» y «Equipos en riesgo alto», donde lo favorable es bajar.
- Notas bajo la tabla (solo las que aplican): «**Cambios de ubicación** — {TAG} ({tipo}): {de} → {a}» (cada TAG abre la ficha); «**Valor actualizado** en {n} equipos ({variación neta}) — ver lista»; «**Rutinas que ya no aparecen** — {n} registros del anexo anterior sin equivalente en el actual (ya descontadas las recodificaciones y reprogramaciones) — ver lista»; y siempre «Corte anterior: **{archivo}** (fecha de referencia …) · corte actual: **{archivo}** (referencia …)».
- En las tablas principales, los distintivos «NUEVO», «RECOD.», «NUEVA», «NUEVA EJEC.» y «REPROG.» marcan lo que cambió frente al corte anterior.

#### Exportar y otros

- **Exportar CSV** (`exportCSV`), un botón en «Detalle de rutinas» y otro en «Detalle de equipos». Exporta todas las filas del filtro actual en el orden actual de la tabla (sin el límite de 500), separadas por «;», con comillas y marca BOM.
  - Equipos → `preservacion_equipos_{DATA.today}.csv`. Columnas: Código único, TAG, Subequipo, Tipo, Descripción, Fabricante, Módulo, Ubicación, Área, Almacén, Valor COP, Fecha ingreso, Días almacenamiento, Rutinas, Ejecutadas, Vencidas, Proyectadas, Última rutina, Próxima, Días sin rutina, Riesgo, Observación.
  - Rutinas → `preservacion_rutinas_{DATA.today}.csv`. Columnas: Código único, TAG, Tipo equipo, Módulo, Ubicación, Especialidad, Rutina, Programada, Ejecutada, Estado, Días, Causa, Comentarios, Reporte, Link.
- No tiene impresión ni exportación a Excel.
- Enlaces a otros tableros: «Volver al tablero principal» (`../../index.html`) en el encabezado, y el mismo enlace como botón flotante abajo a la derecha que aparece cuando el del encabezado sale de la pantalla.
- Enlaces externos: reportes en SharePoint (pestaña nueva).
- Teclado: Escape cierra la ventana.
- Guardado en el navegador: el tablero no guarda nada propio. El script compartido `tema.js` añade arriba un interruptor día/noche (☀/☾) y guarda la elección en `localStorage` con la clave `cse.tema` («dia»/«noche»); se sincroniza entre pestañas y se oculta al imprimir.
- Textos de ayuda:
  - Resumen: «Todo cambia con los filtros. Haz clic en cualquier tarjeta, barra, mes o módulo para profundizar.»
  - Proyección: «Cada barra es un mes. Clic en una barra filtra todo el tablero a ese mes; los meses a la derecha del corte son la proyección.»
  - Carga proyectada: «Solo rutinas sin ejecutar desde el corte: es el segmento azul de cada barra. Los meses suman el total. Clic en un mes para verlo en detalle.»
  - Módulos: «Clic en un módulo para filtrar todo el tablero.»
  - Por ubicación: «Dónde está físicamente el equipo y quién responde por su preservación.» · Por área: «Exteriores (clústeres y pozos) o estación.» · Por tipo de equipo: «Exposición por familia de equipo.» · Top 10 fabricantes: «Proveedor del equipo. Clic busca ese fabricante.» · Por almacén SAP: «Proyecto · sobrante · otros equipos/activos.»
  - Curva: «Rutinas acumuladas desde el inicio del registro. La línea punteada es la proyección de lo programado.» · Control mensual: «Sobre los meses cerrados del horizonte (el mes del corte sigue en curso y no se cuenta).»
  - Rutinas: «Qué se hace, con qué especialidad y qué tan a tiempo.» · Por especialidad: «Disciplina que ejecuta la rutina.» · Por tipo de rutina: «Protocolo aplicado según el equipo.» · Puntualidad: «Días entre la fecha programada y la ejecución real.» · Causas: «Registradas en el anexo. Clic filtra por causa.» · Comentarios: «Texto libre del ejecutor. Clic busca ese comentario.»
  - Riesgo: «Alto: más de 180 días · Medio: 90 a 180 · Bajo: menos de 90. Se cuenta desde la última rutina ejecutada o, si no hay, desde el ingreso al sistema.» · «Los 12 más críticos del filtro actual. Clic abre la ficha.» · «Clic filtra por nivel.»
  - Tablas: «Clic en un encabezado ordena; clic en una fila abre el detalle y el reporte.» / «…abre la ficha completa con sus rutinas.»
- El pie de página existe pero está oculto y vacío.

#### Reglas de cálculo

- **Estado de la rutina**: viene calculado en los datos (`estado`). Nombres visibles (`EST_N`): ejecutada → «Ejecutada», pendiente → «Proyectada», vencida → «Vencida». Orden de presentación (`EST_ORD`): ejecutada, vencida, pendiente. Colores (`EST_C`): ejecutada #a6ff00, pendiente #00e5ff, vencida #ff3b6b.
- **Cumplimiento** = ejecutadas / (ejecutadas + vencidas); las pendientes no cuentan (`kpis`, `mods`).
- **Riesgo**: viene calculado en los datos (`riesgo`, `dias_sin`, `sin_base`). El código JS no aplica umbrales; solo los describe: Alto > 180 días, Medio 90 a 180, Bajo < 90, contados desde la última rutina ejecutada o, si no hay, desde el ingreso al sistema (`sin_base = 'ingreso'`). Orden (`RIESGO_ORD`): Alto, Medio, Bajo, Sin dato. Colores (`RIESGO_C`): Alto #ff3b6b, Medio #ff8a00, Bajo #a6ff00, Sin dato #7385ad. Las rutinas sin equipo toman riesgo «Sin dato».
- **Puntualidad** (bloque «enrich»): `ret_d` = días redondeados entre `fecha_ejec` y `fecha_prog`. `ret_d ≤ 0` → «A tiempo»; `≤ 7` → «1 a 7 días»; `≤ 30` → «8 a 30 días»; mayor → «Más de 30 días». Solo para rutinas ejecutadas. Colores (`RET_C`): #a6ff00, #ffe600, #ff8a00, #ff3b6b. En la tabla, los días de una rutina ejecutada se resaltan si el retraso supera 7; en una no ejecutada, si los días que faltan son negativos.
- **Próximos 30 días**: pendientes con `fecha_prog ≤ fecha de corte + 30 días` (`kpis`).
- **Entregado a operaciones**: `ubic` empieza por «Entregado» (`isOps`). **En bodega**: `ubic = 'Bodega ECP'`. **En sitio**: `ubic` empieza por «Sitio». («Bodega aliado construcción» no entra en ninguno de esos dos conteos de la tarjeta.)
- **Equipo por mes en la proyección**: un equipo cuenta una vez por mes con el estado de mayor prioridad entre sus rutinas del mes: vencida (3) › pendiente (2) › ejecutada (1) (`aggMonths`). Las rutinas sin equipo (`eq < 0`) se identifican por su código y aportan valor 0.
- **Equipos distintos de un conjunto de rutinas**: por índice de equipo si lo tiene, si no por código de la rutina.
- **Horizonte «12 meses»**: meses ≥ (mes del corte − 8). **Meses cerrados**: meses del horizonte anteriores al mes del corte. **Mes de mayor cumplimiento / crítico**: solo meses con al menos 3 rutinas programadas.
- **Mes de proyección**: en la gráfica de barras, mes ≥ mes del corte; en la curva, mes > mes del corte.
- **Eje Y** (`niceTop`): paso tomado de 1, 2, 5, 10, 20, 25, 50, 100, 200 (o potencias de 10 × 1, 2, 2,5, 5, 10) de modo que haya como máximo 5 divisiones.
- **Límites**: 500 filas en «Detalle de rutinas»; 12 en la tabla de riesgo; 10 fabricantes; 8 comentarios.
- **Nombres de especialidad** (`ESP_N`): Electrica → «Eléctrica», Rotativa → «Rotativa», Instrumentacion y Control → «Instrumentación y control»; vacío → «(sin dato)». Colores (`ESP_C`): #ffe600, #9d7bff, #ff8a00.
- **Colores de módulo** (`MOD_C`): M3 #00e5ff, M4 #ff2bd6, M5 #a6ff00, «?» #7385ad.
- **Fechas**: «dd-mmm-aaaa» (`fd`); mes corto «dic 26» (`ml`); mes largo «Diciembre 2026» (`mll`). Vacío → «—».
- **Variación entre cortes**: umbral de «sin cambio» 0,05 (`cambios`).
- Observación del código: en las barras, un grupo sin valor aparece como «(sin dato)»; al hacer clic se fija el filtro con ese texto literal, que no coincide con ningún registro (el resultado queda vacío).


---

<!-- 09_asistencias.md -->
### Asistencias Técnicas · Vendors CSE

Inventario hecho leyendo solo el código de `Asistencias_Tecnicas/Ejecutable/Dashboard_Asistencias_Tecnicas.html` (copia recortada `09_asistencias.html`). Entre paréntesis va la función JS de donde sale cada cosa.

> **Importante — código que existe pero no se ve.** El archivo trae funciones completas para cuatro bloques que **no tienen contenedor en la página** y por tanto hoy no aparecen: 8 tarjetas KPI (`kpis`), un embudo de 7 etapas (`pipe`), una matriz de checklist por frente (`matriz`, `mxF`) y un Gantt por vendor (`gantt` y auxiliares). `render()` no llama a `kpis`, `pipe` ni `gantt`, y `matriz` sale sin hacer nada porque no existe el elemento `#mx2`. Se documentan aparte, marcados como **INACTIVO**, al final de «Cifras» y «Gráficas».

---

#### Datos

##### Constante `DATA`
- `DATA.meta`
  - `hoy` (p. ej. `2026-12-15`): es el «hoy» de todo el tablero (`HOY`). **Viene de los datos, no del reloj del navegador.**
  - `fuente` (`Control_Asistencias_Tecnicas_CSE.xlsx`) y `generado` (`2026-12-15 20:55`): se muestran en el encabezado.
  - `chk`: nombres de los 9 ítems del checklist, en orden (`CK`): Solicitud, ODS creada, Suscrita, Pólizas, KOM, RSPA, Acta inicio, Equipo sitio, HSE.
  - `dias`: lista de 457 fechas (2026-06-01 a 2027-08-31). Solo la usa el Gantt inactivo.
- `DATA.ats` (55 asistencias, `A`). Campos, todos usados:
  `id` (AT-001…), `fr` (frente: `Exteriores` / `Centauros`), `mod` (M3/M4/M5), `ubic`, `eq` (equipo / alcance), `ven` (vendor), `ods`, `marco` (contrato marco), `vig` (vigencia ODS), `chk` (9 valores: `Sí` / `No` / `N.A.` / vacío), `dias` (días contratados), `freq` (fecha requerida por la ruta del taladro), `cons` (avance de construcción, fracción 0–1 o nulo), `odb`, `lleg` (llegada a sitio), `esteq` (estado del equipo), `dpend` (días programados pendientes), `dejec` (días ejecutados), `prox` (próximo día), `ult` (último día), `infp` (informes diarios pendientes), `pas` (días pasados sin registrar), `inff` (informe final), `acta` (acta de cierre), `etapa` (una de las 7 etapas), `falta` (texto «¿qué falta?»), `sem` (semáforo: 1, 2, 3, 4), `mot` (motivo del semáforo), `resp` (responsable), `obs` (observaciones, texto largo con saltos de línea). El código añade `i` (posición en la lista).
- `DATA.cal`: por cada asistencia con calendario (32 de 55), lista de `[fecha, código]`. Códigos: `P` programado, `E` ejecutado con informe, `X` ejecutado sin informe, `S` stand-by, `R` reprogramado, `C` cancelado.
- `DATA.contratos` (27 ODS / contratos). Campos usados: `ven`, `marco`, `ods`, `fr`, `adm` (administrador ECP), `obj` (objeto), `v0` (valor inicial), `v1` (valor actual), `ini`, `fin` (vigencia), `dc` (días contratados), `dant` (días ejecutados antes del control), `dej` (días ejecutados en el control), `dpro` (días programados), `saldo`, `est` (estado de vigencia), `nat` (número de asistencias), `notas`. No usado: `dvenc`.
  - Valores de `est` vistos: `Vigente`, `Vence en ≤30 días`, `Vencida`, `Sin vigencia registrada`, `Suspendida`.
- `DATA.hitos` (206 notas de bitácora): `at`, `ven`, `ubic`, `f` (fecha), `t` (texto). Vienen ordenadas de la más reciente a la más antigua.

`etapa`, `sem`, `mot`, `falta`, `prox`, `ult`, `dpend`, `dejec`, `pas`, `infp` y el `est` de los contratos **vienen ya calculados en los datos**; el tablero no los calcula.

##### Datos y recursos externos
- **ApexCharts 3.45.2** desde `cdnjs.cloudflare.com`.
- **Google Fonts**: Rajdhani, Inter.
- **`../../Tema/tema.js?v=2`**: script compartido del modo día / noche.
- No hay `fetch` ni APIs. Almacenamiento del navegador: solo el tema (`localStorage["cse.tema"]`). La URL admite un `#` para abrir en una pestaña (ver «Pestañas y vistas»).

---

#### Encabezado

- Título «ASISTENCIAS TÉCNICAS · VENDORS CSE» y, a su lado, el enlace-botón «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo fijo: «Control de asistencias técnicas de vendors · **Exteriores** y **Estación Centauros** · checklist antes de ingresar → calendario de días → cierre · ATIP Applus+ / Ecopetrol».
- A la derecha:
  - Cifra grande con el valor total de las ODS (ver «Cifras»; cambia con los filtros) y su rótulo.
  - Etiqueta «Actualizado {HOY}» en formato `d-mes-aa` (p. ej. «15-dic-26»).
  - «Fuente **{fuente}** · generado {generado}».
- Botón del modo día / noche insertado por `tema.js`.
- Botón flotante «⌂ Volver al tablero principal» abajo a la derecha cuando el enlace del encabezado sale de la pantalla.
- Pie: «Asistencias técnicas · Vendors CSE · fuente: Control_Asistencias_Tecnicas_CSE.xlsx (Control · Calendario · Contratos) · ATIP Applus+ / Ecopetrol · Caño Sur Este».
- Si ocurre un error de JavaScript, aparece arriba una franja roja «JS ERROR: {mensaje} @{línea}» (`window.onerror`).

---

#### Filtros

La barra de filtros es **única y global** (queda fija arriba al hacer scroll). Afecta a todo: cifra del encabezado, gráfica de valor por año, panel de días, tablas de estatus, las 5 pestañas y sus contadores (con las excepciones indicadas en cada bloque: «Lo que hemos hecho» no se filtra). Función central: `rows()` para asistencias y `conF()` para contratos.

##### Filtros de lista (8), todos de multi-selección con casillas (`opts`)
Comportamiento común:
- Botón con «Todos»/«Todas» si no hay nada marcado, el valor si hay uno, o «N seleccionados» si hay varios (al pasar el cursor lista los marcados).
- Panel con: caja «Buscar…» (no la tienen Frente, Etapa ni Semáforo), enlaces «Marcar todos» (marca las opciones visibles) y «Limpiar» (desmarca todo ese filtro), y la lista de casillas.
- **Opciones en cascada con conteo**: las opciones de cada filtro se calculan sobre las asistencias que pasan **los demás filtros**, y cada opción muestra a la derecha cuántas asistencias tiene. Los valores ya marcados se conservan en la lista aunque queden en 0.
- Solo un panel abierto a la vez; se cierra al hacer clic fuera; si no cabe a la derecha se alinea al otro lado.
- Dentro de un filtro: la asistencia pasa si su valor está entre los marcados. Entre filtros: debe pasar todos.
- Valor inicial: nada marcado.

| Nombre visible | Campo | Opciones | Notas |
|---|---|---|---|
| Frente | `fr` | valores presentes, orden alfabético | `Centauros` se muestra como «Estaciones» |
| Módulo | `mod` | valores presentes | |
| Ubicación / clúster | `ubic` | valores presentes | |
| Vendor | `ven` | valores presentes | |
| ODS | `ods` | valores presentes | |
| Contrato marco | `marco` | valores presentes (no vacíos) | |
| Etapa | `etapa` | las etapas presentes, en el orden 0 → 6 | |
| Semáforo | `sem` | fijas, en este orden: «🔴 Rojo» (2), «🟡 Amarillo» (3), «🟢 Verde» (4), «⚪ Cerrada» (1) | |

##### Buscar (texto libre global)
Campo «Buscar», guía «AT-008, CASE-0610, trafo, observaciones…». Se aplica 250 ms después de dejar de escribir. Busca el texto (sin distinguir mayúsculas) dentro de la unión de `id, ubic, eq, ven, ods, marco, falta, obs`.

##### Cómo se limpian
- Botón «Limpiar» de la barra: quita todos los filtros y el texto (`resetF`).
- **Fichas de filtros activos** bajo la barra (`chips`): una por cada valor marcado, «{Filtro}: {valor} ✕» (Frente, Módulo, Ubicación, Vendor, ODS, Contrato marco, Etapa, Semáforo, Buscar). Clic en una ficha quita solo ese valor (`rmF`). Al final, ficha «Quitar todos».

##### Cómo se filtran los contratos (`conF`)
A partir de las asistencias filtradas, un contrato se incluye si cumple a la vez:
1. Sin filtro de Frente, o su `fr` está entre los marcados.
2. Sin filtro de Contrato marco, o su `marco` está entre los marcados.
3. Sin filtro de ODS, o su `ods` está entre las marcadas.
4. Si no hay ningún filtro activo → todos. Si hay alguno: su `ods` es la de alguna asistencia filtrada, **o** (cuando no hay filtro de ODS) la primera palabra de su vendor (en mayúsculas, sin paréntesis) coincide con la primera palabra del vendor de alguna asistencia filtrada.

##### Filtros que se activan con un clic
- **Gráfica «Asistencias por etapa»**: clic en una barra → filtra esa Etapa y pasa a la pestaña «Asistencias» (`setF`).
- **Gráfica «Semáforo»**: clic en un sector → filtra ese Semáforo y pasa a «Asistencias».
- **Gráfica «Asistencias por vendor»**: clic en una barra → filtra ese Vendor y pasa a «Asistencias».
  - En los tres, `setF` deja el filtro con **solo** ese valor; si ya era el único marcado, lo quita.
- **Tabla «Estatus de asistencias técnicas»** (`goF`): clic en un número → fija Frente = el de la fila (ninguno en la fila TOTALES), Etapa = la de la columna (o ninguna) y Semáforo = el de la columna (o ninguno), **sustituyendo** lo que hubiera en esos tres filtros (los demás filtros se conservan), y pasa a «Asistencias». Ver detalle por columna en «Tablas».
- **Tabla «Días, contratos y valor»**: la celda «Contratados» hace lo mismo con solo el Frente.

##### Buscar en la bitácora
Campo «Buscar en la bitácora» (guía «Rockwell, CASE-0610, acta, pólizas…»), solo en la pestaña «Bitácora». Al instante. Busca en `at + ven + ubic + t` de cada nota. Se suma a los filtros globales. No lo borra el botón «Limpiar».

---

#### Pestañas y vistas

- **Bloques siempre visibles** (encima de las pestañas, en este orden): encabezado → barra de filtros y fichas → tarjeta «Valor de las ODS por año · inicial vs ejecutado» → panel de días (oculto al inicio) → «Estatus de asistencias técnicas» y «Días, contratos y valor».
- **Botón «📅 Ver días programados y ejecutados»** (`togDias`): muestra/oculta el panel «Días de asistencia programados y ejecutados» y desplaza la página hasta él. Con el panel abierto el botón dice «✕ Ocultar días programados y ejecutados». Inicial: oculto.
- **Selector «Por semana» / «Por mes»** dentro de ese panel: cambia la agrupación de la gráfica de días por periodo. Inicial «Por semana».
- **Pestañas** (`goTab`), con contador:
  1. «Resumen» (inicial; sin contador).
  2. «Asistencias» — contador = asistencias filtradas.
  3. «Calendario» — contador = asistencias filtradas con calendario cuando la pestaña está abierta; en las demás pestañas, el total de asistencias con calendario sin filtrar.
  4. «Contratos» — contador = contratos filtrados cuando está abierta; si no, el total de contratos.
  5. «Bitácora» — contador = notas filtradas cuando está abierta; si no, el total de notas.
- **Apertura por URL**: si la URL trae `#rs`, `#as`, `#ca`, `#co` o `#bi`, abre esa pestaña (también acepta `#gt`, del Gantt que ya no existe: deja todas las vistas ocultas). Si el `#` contiene «shot», las gráficas se dibujan sin animación (pensado para capturas). El tablero no escribe el `#` al cambiar de pestaña.

---

#### Cifras

##### Valor de las ODS (encabezado, `heroVal`)
- Número grande: suma del **valor actual** de los contratos filtrados. Valor actual de un contrato (`cval`) = `v1`; si no hay, `v0`; si no hay, 0. Formato abreviado `S2` («$1,23 mil M», «$12,3 M»); al pasar el cursor muestra el valor exacto en COP.
- Rótulo: «Valor de las ODS (COP) · {n} de {N} ODS con valor · ejecutado est. **{monto}**», donde n = contratos filtrados con valor > 0, N = contratos filtrados, y el ejecutado estimado = suma de `cejec`.
- **Ejecutado estimado de un contrato** (`cejec`) = valor actual × mín(1, (`dant` + `dej`) ÷ `dc`); 0 si no tiene valor o no tiene días contratados.
- Sin clic.

##### Resumen de «Valor de las ODS por año» (`valAnio`)
Línea bajo el título: «{N} ODS con valor · inicial **{Σ v0}** · actual con adiciones **{Σ valor actual}** · ejecutado estimado **{Σ cejec}** ({ejecutado ÷ actual} % del actual)», sobre los contratos filtrados que tienen `v0` o `v1`.

##### Resumen del panel de días (`diasPanel`)
Fichas «{categoría}: {n}» con el total de días de calendario de las asistencias filtradas por cada categoría que tenga días (Ejecutado con informe, Ejecutado sin informe, Programado ya pasado sin registrar, Programado, Stand-by, Reprogramado, Cancelado). Si no hay: «Sin días en el calendario para el filtro actual».

##### «Lo que hemos hecho» (pestaña Resumen, `resumen`) — 9 cifras, **sobre todos los datos, sin filtros**
| Cifra | Texto |
|---|---|
| número de asistencias | «asistencias registradas con su checklist de ingreso» |
| número de contratos | «ODS / contratos con vigencia y saldo de días» |
| suma de `dejec` | «días de asistencia ejecutados y registrados» |
| asistencias con ítem 2 del checklist (`ODS creada`) = Sí | «asistencias con ODS creada» |
| asistencias con ítem 7 (`Acta inicio`) = Sí | «asistencias con acta de inicio firmada» |
| notas de bitácora con fecha a 30 días o menos de `HOY` | «movimientos registrados en los últimos 30 días» |
| asistencias en etapa 4, 5 o 6 | «asistencias en ejecución, ejecutadas o cerradas» |
| asistencias con ítem 8 (`Equipo sitio`) = Sí | «asistencias con el equipo ya en sitio» |
| vendors distintos | «vendors en seguimiento» |

Sin clic.

##### Contadores de las pestañas
Ver «Pestañas y vistas».

##### INACTIVO — tarjetas KPI (`kpis`, sin contenedor `#kpis`)
Ocho tarjetas calculadas sobre todos los datos (sin filtros):
1. «Asistencias en control» = total; «{n} Exteriores · {m} Centauros»; sin acción.
2. «ODS / contratos» = total de contratos; «{n} vigentes · {m} vencidas · {resto} sin vigencia»; clic → pestaña Contratos.
3. «Días ejecutados» = Σ `dejec`; «de {Σ dias} días contratados»; barra = ejecutados ÷ contratados; clic → Calendario.
4. «Días programados» = Σ `dpend`; «pendientes por ejecutar en el calendario»; clic → Calendario.
5. «Ejecutadas / cerradas» = asistencias en etapa 5 o 6; «{n} cerradas · {m} falta cierre»; clic → filtra Etapa «6. Cerrada».
6. «🔴 Atender hoy» = `sem` 2; «semáforo rojo»; clic → filtra Semáforo rojo.
7. «🟡 Esta semana» = `sem` 3; «semáforo amarillo»; clic → filtra amarillo.
8. «🟢 Al día» = `sem` 4; «semáforo verde»; clic → filtra verde.

##### INACTIVO — embudo de etapas (`pipe`, sin contenedor `#pipe`)
Siete tarjetas «ETAPA 0…6» con el nombre de la etapa, el número de asistencias (sin filtros), «{n} Exteriores · {m} Centauros» y una barra con su % del total; clic → filtra esa Etapa.

---

#### Gráficas

Todas con ApexCharts salvo el calendario (tabla HTML). Sin barra de herramientas ni zoom. Tooltip en todas. Las leyendas no tienen comportamiento programado (queda el de ApexCharts por defecto: clic oculta/muestra la serie). Colores: cian, magenta, lima, amarillo, rojo, naranja, violeta, azul, gris.

##### Siempre visibles
1. **«Valor de las ODS por año · inicial vs ejecutado»** (`valAnio`) — columnas agrupadas, una pareja por año.
   - Año de un contrato (`yrOf`): los 4 primeros caracteres de `ini`; si no hay, el año que aparezca en el número de la ODS con forma `-20XX-`; si no, «Sin fecha» (va al final).
   - Series: «Valor inicial» (Σ `v0`, cian) y «Ejecutado (estimado)» (Σ `cejec`, lima). Valor abreviado encima de cada columna; eje Y en pesos abreviados.
   - Solo contratos filtrados con `v0` o `v1`.
   - Tooltip: «{año} · {n} ODS», «Valor inicial», «Valor actual (con adiciones)», «Ejecutado estimado · x% del actual», «clic para ver las ODS».
   - **Clic en una barra** → ventana con las ODS de ese año.
   - Texto de ayuda: «Año de inicio de la vigencia de la ODS (o el año del número de la ODS). Ejecutado estimado = valor actual × días ejecutados ÷ días contratados. Clic en una barra para ver las ODS de ese año.»
   - Vacío: «Sin ODS con valor para el filtro actual».

##### Panel «Días de asistencia programados y ejecutados» (se abre con el botón; `diasPanel`)
Categoría de cada día de calendario (`dcat`): el código del calendario, salvo que un `P` con fecha anterior a `HOY` pasa a «Programado ya pasado sin registrar» (`PV`). Categorías y colores: Ejecutado con informe (lima), Ejecutado sin informe (amarillo), Programado ya pasado sin registrar (rojo), Programado (cian), Stand-by (violeta), Reprogramado (naranja), Cancelado (gris).

2. **«Días de asistencia programados y ejecutados»** — «Desde la hoja Calendario · clic en una barra para ver qué asistencias y qué días». Columnas apiladas por periodo: semana (la semana empieza en lunes, etiqueta «d-mes» de ese lunes; `wk`) o mes (etiqueta «mes 'aa»), según el selector. Una serie por categoría. Eje Y «días». Línea vertical «HOY» en la semana o mes actual. Número dentro de cada tramo. **Clic en una barra** → ventana con los días de ese periodo.
3. **«Por asistencia»** — «Días del calendario de cada asistencia frente a los días contratados · clic para la ficha». Barras horizontales apiladas, una por asistencia filtrada con días o con saldo (etiqueta «{id} · {vendor} · {ubicación}» recortada). Series: las 7 categorías más «Contratados sin programar» = máx(0, `dias` − días usados), donde días usados = todos los días del calendario menos cancelados y reprogramados. Orden: más días ejecutados (E+X) primero; luego más programados (PV+P). Tooltip compartido «n día(s)». **Clic** → ficha de la asistencia. Vacío: «Sin días para el filtro actual».
4. **«Por ODS»** — «Días contratados: ejecutados antes del control, ejecutados en el control, programados y saldo · clic para ver sus asistencias». Barras horizontales apiladas por contrato filtrado que tenga `dc`, `dpro` o `dej` (etiqueta «{vendor} · {ods}»), de mayor a menor `dc`. Series: «Ejecutados antes del control» (`dant`), «Ejecutados en el control» (`dej`), «Programados pendientes» (`dpro`), «Saldo sin programar» = máx(0, `dc` − `dant` − `dej` − `dpro`). **Clic** → ventana con los días de esa ODS. Vacío: «Sin ODS con días para el filtro actual».

##### Pestaña «Resumen» (`resumen`) — sobre las asistencias filtradas
5. **«Asistencias por etapa»** — «Exteriores vs Estaciones · clic para filtrar». Barras horizontales apiladas, una por etapa (las 7, siempre), series «Exteriores» (cian) y «Estaciones» (magenta; todo lo que no es Exteriores). Número dentro. **Clic** → filtra la Etapa y va a «Asistencias».
6. **«Semáforo»** — «Rojo: atender hoy · amarillo: esta semana · verde: al día». Dona con 4 sectores en orden Rojo, Amarillo, Verde, Cerrada; centro «Asistencias» con el total filtrado; leyenda abajo. **Clic** → filtra el Semáforo y va a «Asistencias».
7. **«Avance del checklist»** — «% de asistencias abiertas con el ítem en Sí o N.A.». Barras horizontales, una por ítem del checklist (9), eje hasta 100. Valor = asistencias no cerradas (etapa < 6) con ese ítem en `Sí` o `N.A.` ÷ asistencias no cerradas × 100, redondeado. Color: ≥ 80 lima, ≥ 40 amarillo, < 40 rojo. Sin clic.
8. **«Asistencias por vendor»** — «Agrupadas por estado de la gestión · clic para filtrar». Barras horizontales apiladas por vendor (de más a menos asistencias; la altura crece con el número de vendors). Series: «Por gestionar» (etapas 0–1), «En trámite» (etapa 2), «Lista / en ejecución» (etapas 3–4), «Ejecutada / cerrada» (etapas 5–6). **Clic** → filtra el Vendor y va a «Asistencias».
9. **«Días de asistencia por mes»** — «Desde el calendario: ejecutados, programados, stand-by y cancelados». Columnas apiladas por mes del calendario de las asistencias filtradas. Series: «Ejecutados» (E + X), «Programados» (P, sin separar los ya pasados), «Stand-by», «Reprogramados», «Cancelados». Etiqueta «mes 'aa». Sin clic.

##### Pestaña «Calendario» (`heat`)
10. **«Calendario de días por asistencia»** — «Cada cuadro es un día marcado en la hoja Calendario · la columna rosada es hoy». Matriz: una fila por asistencia filtrada que tenga calendario, una columna por día, desde 3 días antes del primer día marcado (o de `HOY`) hasta 3 días después del último. Encabezado con mes y día; la columna de `HOY` va resaltada. Color de cada cuadro según el código (leyenda: Programado, Ejecutado con informe, Ejecutado sin informe, Stand-by, Reprogramado, Cancelado). Etiqueta fija de fila «{id} · {vendor} {ubicación}». Tooltip de cada cuadro «{id} · {fecha} · {código}». Al abrir, se desplaza solo hasta unos 20 días antes de hoy. **Clic en la etiqueta de la fila** → ficha. Vacío: «Sin días marcados» (en ese caso no se actualizan ni «Próximos ingresos» ni el contador de la pestaña).

##### Pestaña «Contratos» (`contratos`) — sobre los contratos filtrados
11. **«Días por ODS»** — «Ejecutados (antes y en el control), programados pendientes y saldo». Barras horizontales apiladas por contrato con `dc`, de mayor a menor (etiqueta «{ods} · {vendor}»). Series: «Ejecutados antes del control» (`dant`), «Ejecutados en el control» (`dej`), «Programados» (`dpro`), «Saldo» (`saldo`, mínimo 0). Sin clic.
12. **«Vigencia de los contratos»** — «Estado de la vigencia de cada ODS». Dona con 4 estados: Vigente (lima), Vence en ≤30 días (amarillo), Vencida (rojo), Sin vigencia registrada (gris); centro «ODS» con el total de contratos filtrados. Los contratos con otro estado (p. ej. «Suspendida») no tienen sector pero sí cuentan en el total del centro. Sin clic.
13. **«Valor por ODS»** — «Valor actual en COP · ejecutado estimado por días y saldo · las ODS sin valor registrado no aparecen». Barras horizontales apiladas por contrato con valor, de mayor a menor. Series: «Ejecutado (est.)» (`cejec`) y «Saldo (est.)» (valor actual − ejecutado). Al final de cada barra, el valor actual abreviado. Eje y tooltip en pesos abreviados. Sin clic.

##### INACTIVO — Matriz de checklist por frente (`matriz`, `mxF`; sin contenedores `#mx2` ni `#mx-tg`)
Cuadrícula frente (Exteriores / Estaciones) × 9 ítems del checklist, sobre asistencias aún por ingresar (etapa ≤ 3). Con un interruptor de modo: «pendiente» (ítem distinto de Sí/N.A.) o «listo» (Sí/N.A.). Cada celda: «{n} de {total}», con intensidad de color según n. Clic → filtra por ese frente y ese ítem del checklist (filtro `F.ck` / `F.ckm`, que solo se puede activar desde esta matriz) y va a «Asistencias»; aparecería una ficha «Checklist: {ítem} listo/pendiente ✕».

##### INACTIVO — Gantt por vendor (`gantt`, `segs`, `nextP`, `gTog`, `gAll`, `gToday`, `ghv`, `drag`; sin contenedor `#gantt`)
Un panel por frente (EXTERIORES, ESTACIONES) con cabecera de cifras (Ejecutados, Programados, En rojo, % Ejecutado, Valor ODS), vendors plegables con barra-resumen («inicio → fin · ejecutados/contratados días · %») y, por asistencia, barras de días consecutivos con el mismo código (EJEC, S/INF, PROG, STBY, REPR, CANC), línea «HOY», rombo de la fecha requerida (`freq`) y columna «PRÓXIMO». Preveía zoom por botones, arrastre horizontal, «Expandir / Contraer», casilla «solo con calendario» y clic en barra o fila → ficha.

---

#### Tablas

##### «Estatus de asistencias técnicas» (`estatus`, tabla 1) — siempre visible
«Por frente y etapa · clic en un número para ver esas asistencias». Sobre las asistencias filtradas.
- Filas: «Exteriores» (con «{n} vendors» distintos), «Estaciones» (`fr` = Centauros, con «{n} vendors»), «TOTALES».
- Columnas, en tres grupos más total y semáforo:
  - **POR GESTIONAR**: «Sin solicitud» (etapa 0) · «Solicitud enviada» (1) · «Total».
  - **EN TRÁMITE**: «ODS creada · trámites» (2) · «Lista para ingresar» (3) · «Total».
  - **EJECUCIÓN Y CIERRE**: «En ejecución» (4) · «Ejecutada · falta cierre» (5) · «Cerrada» (6) · «Total».
  - **TOTAL**: asistencias de la fila.
  - **SEMÁFORO**: «Rojo» (`sem` 2) · «Amarillo» (3) · «Verde» (4).
- Los ceros se ven atenuados.
- Clic: celda de etapa → filtra Frente + Etapa y abre «Asistencias»; celda TOTAL → filtra solo Frente; celda de semáforo → filtra Frente + Semáforo. En la fila TOTALES no se fija Frente. Los subtotales de grupo no hacen nada.

##### «Días, contratos y valor» (`estatus`, tablas 2 y 3) — siempre visible
«Días desde el calendario · vigencia y valor de las ODS (hoja Contratos) · ejecutado estimado en proporción a los días ejecutados». Mismas tres filas.
- **Tabla DÍAS / ODS**:
  - DÍAS: «Contratados» (Σ `dias`; clic → filtra Frente y abre «Asistencias») · «Ejecutados» (Σ `dejec`) · «Programados» (Σ `dpend`) · «Sin registrar» (Σ `pas`) — clic en estas tres → pestaña «Calendario» · «% ejecución» = ejecutados ÷ contratados, redondeado («—» si no hay contratados; sin clic).
  - ODS (contratos filtrados del frente; en TOTALES, todos): «Vigentes» · «Vencen ≤30d» · «Vencidas» · «Sin vigencia» = número de contratos con `est` igual a Vigente / Vence en ≤30 días / Vencida / Sin vigencia registrada. Clic → pestaña «Contratos».
- **Tabla VALOR DE LAS ODS (COP)**: «Valor inicial» (Σ `v0`) · «Adiciones» (Σ valor actual − Σ `v0`) · «Valor actual» (Σ `cval`) · «Ejecutado (est.)» (Σ `cejec`) · «Saldo (est.)» (valor actual − ejecutado) · «ODS con valor» («n de N»). Montos abreviados (`mm`). Clic en los montos → pestaña «Contratos».

##### Tabla de la pestaña «Asistencias» (`tabla`)
- Leyenda encima: «Sí», «No», «N.A.», «Vacío» y «· checklist: Solicitud · ODS creada · Suscrita · Pólizas · KOM · RSPA · Acta inicio · Equipo en sitio · HSE · clic en una fila para la ficha completa».
- Columnas: **ID** · **Frente** (Centauros → «Estaciones») · **Ubicación** · **Equipo / alcance** · **Vendor** · **ODS** · **Checklist** (9 cuadritos de color: Sí verde, No rojo, N.A. gris, vacío apagado; cada uno con tooltip «{ítem}: {valor}») · **Fecha req.** (`freq`) · **Constr.** (`cons` en %; verde si ≥ 99,9 %, naranja si menos; «—» si no hay) · **Próximo día** (`prox`) · **Etapa** (etiqueta con el color de la etapa) · *(sin título)* punto del semáforo con su nombre al pasar el cursor · **¿Qué falta?** (`falta` recortado a 95 caracteres, texto completo en tooltip; «✔» si está vacío).
- Orden: el de los datos. **No se puede ordenar** (los encabezados no tienen acción). Sin buscador propio (usa el global), sin paginación ni límite, sin totales.
- Clic en una fila → ficha de la asistencia.
- Vacío: «Sin asistencias con los filtros actuales».

##### Tabla de la pestaña «Contratos» (`contratos`)
- Columnas: **Vendor** · **ODS** · **Contrato marco** · **Frente** · **Administrador ECP** (`adm`) · **Vigencia fin** (`fin`) · **Estado** (etiqueta: Vigente verde, Vencida roja, «Vence…» amarilla, otro gris) · **Valor actual** (`cval`, «—» si 0) · **Ejecutado (est.)** (`cejec`, «—» si 0) · **Días** (`dc`) · **Uso de días** (barra: verde = (`dant` + `dej`) ÷ `dc`, cian = `dpro` ÷ `dc`; tooltip «{a} ejecutados · {p} programados · saldo {saldo}») · **Asist.** (`nat`) · **Notas** (110 caracteres, completo en tooltip).
- Orden de los datos; sin ordenar, sin límite, sin totales; las filas **no** son clicables.

##### Listas
- **«Últimos movimientos»** (Resumen): las 25 notas más recientes de las asistencias filtradas. Cada una: fecha, «**{AT}** · {vendor} · {ubicación}» y el texto. Clic → ficha de la asistencia. Vacío: «Sin movimientos».
- **«Próximos ingresos · 21 días»** (Calendario; «Días programados desde hoy»): días con código `P` entre `HOY` y `HOY` + 21, de las asistencias filtradas, agrupados por fecha en orden; por cada día, las asistencias «**{AT}** · {vendor} · {ubicación}» con su punto de semáforo. Clic en una asistencia → ficha. Vacío: «Sin días programados en los próximos 21 días».
- **«Bitácora de gestión»** (Bitácora; «Notas con fecha registradas en Observaciones, de la más reciente a la más antigua»): todas las notas de las asistencias filtradas que cumplan el buscador de la bitácora, en el orden de los datos (más reciente primero). Mismo formato; clic → ficha. Vacío: «Sin notas con ese filtro».

---

#### Detalles y ventanas emergentes

Hay **una sola ventana** que se reutiliza con cuatro contenidos. Se cierra con «✕», clic en el fondo o Esc (`closeM`).

##### 1. Ficha de la asistencia (`openAT`)
- La abre: fila de la tabla «Asistencias»; nota de «Últimos movimientos» o de la «Bitácora»; asistencia de «Próximos ingresos»; etiqueta de fila del calendario; barra de la gráfica «Por asistencia»; fila de las ventanas 3 y 4.
- Título: «{id} · {equipo}». Subtítulo: «{vendor} · {ubicación} · {frente} {módulo}».
- Etiquetas de cabecera: etapa (con su color), nombre del semáforo (Rojo / Amarillo / Verde / Cerrada) y, si existe, el motivo del semáforo (`mot`).
- Secciones y campos (vacío = «—»):
  - **Contrato**: ODS · Contrato marco · Vigencia ODS · Responsable.
  - **Checklist antes de ingresar**: línea de 9 pasos con el nombre del ítem y su valor; el paso se marca hecho si es `Sí` o `N.A.`.
  - **Días, fecha límite y construcción**: Días contratados · Fecha requerida (ruta taladro) · Avance construcción (%).
  - **Equipo**: ODB (tracking) · Llegada a sitio · Estado del equipo.
  - **Calendario**: Días ejecutados · Programados pendientes · Próximo día · Último día · Informes diarios pendientes · Días pasados sin registrar · Marcas en el calendario (una etiqueta por código con su cantidad, p. ej. «E: 12», «P: 4»).
  - **Cierre**: Informe final · Acta de cierre · ¿Qué falta? (si está vacío: «✔ Nada pendiente»).
  - **Observaciones / próximo paso**: texto completo de `obs`, respetando saltos de línea.
  - **Bitácora (n)** (solo si tiene notas): fecha y texto de cada nota de esa asistencia.
- Campos resaltados: ODS, Días contratados, Fecha requerida, Días ejecutados, ¿Qué falta?

##### 2. ODS de un año (`anioModal`)
- La abre: clic en una barra de «Valor de las ODS por año».
- Título: «ODS con vigencia que inicia en {año}». Subtítulo: «{n} ODS · inicial {…} · actual {…} · ejecutado estimado {…}».
- Tabla (de mayor a menor valor actual): Vendor · ODS (con el objeto del contrato debajo, 60 caracteres) · Vigencia («inicio → fin») · Estado · Valor inicial · Valor actual · Días ejec. / contr. ((`dant` + `dej`) / `dc`) · Ejecutado est. (monto y % del valor actual). Filas no clicables.

##### 3. Días de un periodo (`perModal`, `calRows`)
- La abre: clic en una barra de la gráfica de días por semana/mes.
- Título: «Días de asistencia · semana del {d-mes}» o «Días de asistencia · {mes 'aa}». Subtítulo: «{n} día(s) en el calendario · clic en una fila para la ficha de la asistencia».
- Tabla, una fila por asistencia y categoría (orden: asistencia y luego categoría): Asistencia · Vendor · Ubicación · Estado del día (etiqueta de la categoría) · Días (cantidad) · Fechas (lista). Clic en la fila → ficha.

##### 4. Días de una ODS (`odsModal`)
- La abre: clic en una barra de la gráfica «Por ODS» del panel de días.
- Título: «{vendor} · ODS {ods}». Subtítulo: «Contratados {dc} · ejecutados antes del control {dant} · en el control {dej} · programados {dpro} · {n} asistencia(s)».
- Misma tabla que la ventana 3, con los días de las asistencias filtradas de esa ODS. Si no hay días: «Esta ODS no tiene días marcados en el calendario.» y una lista de sus asistencias (ID · equipo · ubicación · etapa), clicables hacia la ficha.

---

#### Comparación con el corte anterior

No tiene.

---

#### Exportar y otros

- **Exportar**: No tiene (ni CSV, ni Excel, ni botón de imprimir).
- **Enlaces a otros tableros**: «Volver al tablero principal» (`../../index.html`), en el encabezado y como botón flotante.
- **Atajos de teclado**: Esc cierra la ventana.
- **Lo que se guarda en el navegador**: solo el modo día / noche (`tema.js`, `localStorage["cse.tema"]`, compartido con los demás tableros; botón sol/luna arriba). Filtros, pestaña y panel de días **no** se guardan.
- **Parámetros de URL**: `#rs | #as | #ca | #co | #bi` abre esa pestaña; `shot` en el `#` quita las animaciones.
- **Textos de ayuda relevantes**: los subtítulos de cada tarjeta citados arriba; la nota de la gráfica de valor por año sobre cómo se estima lo ejecutado; la leyenda del checklist y la del calendario.
- **Adaptación a pantalla**: rejillas a menos columnas en 1500, 1400, 1200 y 760 px.

---

#### Reglas de cálculo

- **Etapas** (`ETAPAS`, orden y color): 0. Sin solicitud (gris) · 1. Solicitud enviada (azul) · 2. ODS creada · en trámites (violeta) · 3. Lista para ingresar (cian) · 4. En ejecución (amarillo) · 5. Ejecutada · falta cierre (naranja) · 6. Cerrada (lima). La etapa de cada asistencia viene en los datos; una etapa desconocida se trata como la 0 (`ei`).
- **Semáforo** (`SEM`): 2 = Rojo, 3 = Amarillo, 4 = Verde, 1 = Cerrada (gris). Significado según el texto del tablero: rojo «atender hoy», amarillo «esta semana», verde «al día». El valor y su motivo (`mot`) vienen en los datos.
- **Checklist**: un ítem cuenta como cumplido si vale `Sí` o `N.A.`. «Asistencia abierta» para el avance del checklist = etapa < 6.
- **Umbrales del avance del checklist**: ≥ 80 % lima, ≥ 40 % amarillo, < 40 % rojo.
- **Avance de construcción** (`cons`): se muestra en % redondeado; verde si ≥ 0,999, naranja si no.
- **Grupos de etapas**
  - Tabla de estatus: POR GESTIONAR = 0–1; EN TRÁMITE = 2–3; EJECUCIÓN Y CIERRE = 4–6.
  - Gráfica por vendor: Por gestionar = 0–1; En trámite = 2; Lista / en ejecución = 3–4; Ejecutada / cerrada = 5–6. (Los dos agrupamientos **no coinciden**: la etapa 3 está en grupos distintos.)
- **Frentes**: `Exteriores` y `Centauros`; este último se rotula «Estaciones» en filtros, tablas de estatus, gráfica por etapa y tabla de asistencias (en la tabla de contratos y en el subtítulo de la ficha aparece tal cual, «Centauros»).
- **Valor actual de un contrato** (`cval`): `v1`, o `v0` si no hay `v1`, o 0.
- **Ejecutado estimado** (`cejec`): valor actual × mín(1, (`dant` + `dej`) ÷ `dc`); 0 sin valor o sin `dc`.
- **Adiciones**: Σ valor actual − Σ `v0`. **Saldo estimado**: valor actual − ejecutado estimado.
- **Año de la ODS** (`yrOf`): año de `ini`; si falta, el `20XX` del número de ODS; si no, «Sin fecha».
- **Categoría de un día de calendario** (`dcat`): `P` con fecha < `HOY` → «Programado ya pasado sin registrar»; el resto, su código. En «Días de asistencia por mes» (Resumen) `X` se suma a Ejecutados y los `P` no se separan.
- **Semana** (`wk`): empieza el lunes.
- **Días usados de una asistencia** (gráfica «Por asistencia»): días del calendario sin contar cancelados ni reprogramados. **Contratados sin programar** = máx(0, `dias` − usados).
- **Saldo sin programar de una ODS** = máx(0, `dc` − `dant` − `dej` − `dpro`). (En la pestaña Contratos se usa en cambio el campo `saldo` de los datos.)
- **Próximos ingresos**: días `P` desde `HOY` hasta `HOY` + 21 días, ambos incluidos.
- **Movimientos recientes**: notas con fecha a ≤ 30 días de `HOY`.
- **Estados de vigencia reconocidos**: Vigente, Vence en ≤30 días, Vencida, Sin vigencia registrada (cualquier otro, como «Suspendida», no entra en las columnas ni en la dona).
- **Formatos**: fechas `d-mes-aa` (`fd`); números con 1 decimal como máximo y formato `es-CO` (`nf`); dinero abreviado `mm` («$1,2 mil M», «$350 M», «$123.456») y `S2` («$1,23 mil M», «$12,3 M»); vacío = «—».
- **Recortes de texto** (`cut`): ¿Qué falta? 95; notas de contrato 110; objeto del contrato 60; vendor/ubicación en etiquetas de gráficas 14–16.

##### Lo que no se puede determinar del código
- Las reglas con que se asignan `etapa`, `sem`, `mot`, `falta` y el `est` de los contratos: llegan calculadas en `DATA`.
- Si los cuatro bloques inactivos (KPI, embudo, matriz de checklist, Gantt) se quitaron a propósito o deben volver: el código está, pero la página no tiene dónde mostrarlos.


---

<!-- 10_dossieres_exteriores.md -->
### Control de Dossieres AC1 / HC1 · Exteriores (Caño Sur Este)

Inventario de funciones sacado solo del código de `Control_Dossiers_AC1-HC1/Exteriores/Ejecutable/Dashboard_Control_Dossiers.html`. Entre paréntesis va la función JS de donde sale cada cosa. «HC1» = registro de `DATA.hc1`; «AC1» = registro de `DATA.ac1`.

#### Datos

##### Constantes de datos

**`DATA`** (objeto embebido en el HTML)

| Clave | Contenido | Uso |
|---|---|---|
| `generated_at` | `'2026-12-14 14:57'` (fecha y hora de generación) | Se muestra en el encabezado como «Corte …». |
| `today` | `'2026-12-14'` | Fecha de referencia de TODOS los cálculos de días, ventanas, meses y «HOY» (`TODAY`). También va en el nombre de los CSV. |
| `hc1` | 938 registros, 53 claves cada uno | Pestañas HC1, Dossieres, Pendientes, Certificados y Comparativa. Al cargar se les añade `_i` (índice). |
| `ac1` | 1.095 registros, 17 claves | Pestaña AC1 y Comparativa. Se les añade `_i`. |
| `cert` | No existe en este tablero | El código lo consulta (`DATA.cert`) solo en la tabla de cambios; al no existir, esa fila no sale. |

Campos de `hc1` que el código usa:

- Identificación: `proyecto`, `subproyecto`, `etapa`, `sistema`, `rspa`, `id_hc1`, `mod` (valores reales: M3, M4, M5), `scada_pozos_electrico`.
- Fechas (texto `AAAA-MM-DD` o vacío): `f_prog_hc1`, `f_arranque`, `firma_ops`, `fecha_envio_cit`, `fecha_aprob_cit`.
- Estados: `e_arranque` (ARRANCADO / NO ARRANCADO), `e_entrega` (ENTREGADO / NO ENTREGADO), `e_smart_c`, `vigencia_hc1`, `estatus_entrega_dossier` (ENTREGADO / ENVIADO / DEVUELTO / PENDIENTE), `estatus_gd_dossier`, `pendiente_envio`, `plan_entrega`, `responsable`.
- Certificados pendientes (números): `cert_electrica`, `cert_instr`, `cert_tuberia`, `total_cert_pendientes`.
- Pendientes abiertos (números): `pa` (tipo A), `pb` (tipo B), `pdts_civil`, `pdts_elect`, `pdts_instr`, `pdts_tuber`, `total_pend_abiertos`.
- Exclusiones y textos: `con_exclusiones`, `excl1`…`excl5`, `comentarios_hc1`, `observaciones`, `comentarios_dosieres`, `ruta_ecosearch`, `semanal_hc1`.
- `pl`: lista de pendientes abiertos del HC1. Cada elemento es un arreglo de 7 posiciones: `[id, tipo ('A'|'B'), disciplina (ELEC, INST, CIVIL, MECH-EST, MECH), descripción, responsable, fecha programada, vencido (0|1)]`.
- Claves que vienen en los datos y el código NO usa: `pa_civ`, `pa_ele`, `pa_ins`, `pa_mec`, `pb_civ`, `pb_ele`, `pb_ins`, `pb_mec`.

Campos de `ac1` (se usan todos): `proyecto`, `subpry`, `etapa`, `subsistema`, `rspa`, `id_certificado`, `estado_arranque` (ARRANCADO / NO ARRANCADO / vacío; el código también contempla el valor `AC1 NO EXISTE`), `fecha_programada`, `fecha_cierre_sc`, `estatus` (CERRADO / PENDIENTE), `estado_ac1_sc`, `vencimiento_ac1` (CERRADO / A TIEMPO / VENCIDO), `req`, `cer`, `av_sem`, `observaciones`, `mod`.

**`PREV`** (corte anterior, embebido)

| Clave | Contenido | Uso |
|---|---|---|
| `fecha` | `'2026-12-04'` | Fecha del corte anterior en la sección de cambios. |
| `hc1` | 937 × `{k, id, sis, mod, ent, arr, dos, env, apr, pen, cer}` | Comparación. `k` no se usa; el resto sí. |
| `ac1` | 1.093 × `{k, id, sub, mod, est, arr}` | Comparación. `k` no se usa. |
| `cert` | `null` en este tablero | Solo habilita la fila «Certificados pre/com cerrados» si existe junto con `DATA.cert`. |

##### Fuente y corte que muestra

- «Corte `DATA.generated_at`» (píldora del encabezado).
- «Fuente: BD GENERAL · CSE · PAD2 y Exteriores (oficial)» (texto fijo).

##### Datos de fuera

- No hay `fetch`, ni APIs, ni `localStorage` propio.
- Recursos externos: Google Fonts (Rajdhani, Inter); librería ApexCharts 3.45.2 por CDN (todas las gráficas); script compartido `../../../Tema/tema.js?v=2` (botón de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`, valores `dia` / `noche`, y la sincroniza entre pestañas del navegador).

#### Encabezado

- Título de la pestaña del navegador: «Control de Dossieres AC1 / HC1 · CSE».
- Título: «CONTROL DE DOSSIERES · CAÑO SUR ESTE».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../../index.html`.
- Subtítulo: «**HC1** RSPA-Arranque · **AC1** Subsistemas · **Dossieres** CIT · Módulos 3, 4 y 5».
- A la derecha: píldora «Corte `generated_at`» con punto intermitente, y debajo «Fuente: BD GENERAL · CSE · PAD2 y Exteriores (oficial)».
- Debajo del encabezado: 4 tarjetas de indicador global con medidor radial (ver «Cifras») y la barra de 6 pestañas.
- Botón de modo día/noche insertado por `tema.js` al inicio de la página.
- Botón flotante «⌂ Volver al tablero principal» (abajo a la derecha): aparece cuando el enlace del título deja de verse al desplazar la página (IntersectionObserver; respaldo: desplazamiento > 220 px).
- Pie de página: «Control de Dossieres AC1 / HC1 · Caño Sur Este · v3 · clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas».

#### Filtros

Cada pestaña tiene su propia barra de filtros y su propio estado (objeto `S`); cambiar de pestaña no borra los filtros de las otras. Los filtros se combinan con «Y». Todo cambio vuelve a dibujar la pestaña activa (`render`, con 30 ms de espera) y reinicia el límite de filas de la tabla a 300. Las listas y la búsqueda reaccionan al evento `input` (la búsqueda filtra mientras se escribe). La barra de filtros queda fija arriba al desplazar.

##### Pestaña «Estatus HC1» (`rowsHC1`)

| Nombre visible | Tipo | Opciones | Inicial | Campo que filtra |
|---|---|---|---|---|
| Módulo | Lista | Valores distintos de `mod` en HC1, ordenados; primera opción «Todos» | Todos | `mod` |
| Subproyecto | Lista dependiente | Valores distintos de `subproyecto` de los HC1 del módulo elegido (`fillSub`); «Todos». Si el subproyecto elegido deja de existir al cambiar de módulo, se borra | Todos | `subproyecto` |
| Etapa | Lista | Valores distintos de `etapa`; «Todas» | Todas | `etapa` |
| Estado arranque | Lista | Fijas: ARRANCADO, NO ARRANCADO; «Todos» | Todos | `e_arranque` |
| Estatus dossier | Lista | Fijas: ENTREGADO, ENVIADO, DEVUELTO, PENDIENTE; «Todos» | Todos | `estatus_entrega_dossier` (igualdad exacta) |
| Buscar | Texto (marcador «ID HC1, sistema, subproyecto, responsable…») | — | vacío | Contiene, sin distinguir mayúsculas, en `id_hc1`, `sistema`, `subproyecto`, `rspa`, `etapa`, `responsable` (`qmatch`) |
| Limpiar | Botón | — | — | Borra todos los filtros de la pestaña, incluido el de estatus por clic (`clearF`) |

Filtros que se activan con clic en esta pestaña:

- **Estatus (clave `k`) + Módulo**: clic en una celda de la matriz «Estatus de HC1» (`stmPick`). Fija a la vez el módulo de la fila y el estatus de la columna; clic en la misma celda lo quita. En la fila TOTALES fija solo el estatus (módulo «Todos»). Estatus posibles: `ent` (Entregados), `arrsin` (Arrancados sin HC1), `noarr` (No arrancados).
- **Subproyecto**: clic en una barra de «HC1 por subproyecto» (alterna).
- **Módulo**: clic en un anillo de «Avance por módulo» (alterna).

A qué afecta: matriz (salvo que la matriz ignora Módulo y Estatus para mostrar siempre todos los módulos, `stmBase`), todas las gráficas y la tabla. Excepción: «Avance por módulo» solo respeta el filtro Etapa.

##### Pestaña «Estatus AC1» (`rowsAC1`)

| Nombre visible | Tipo | Opciones | Campo |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en AC1; «Todos» | `mod` |
| Subproyecto | Lista dependiente del módulo | Distintos de `subpry`; «Todos» | `subpry` |
| Etapa | Lista | Distintos de `etapa` en AC1; «Todas» | `etapa` |
| Estado arranque | Lista | Distintos (no vacíos) de `estado_arranque`; «Todos» | `estado_arranque` |
| Estatus AC1 | Lista | Distintos de `estatus`; «Todos» | `estatus` |
| Buscar | Texto («Subsistema, ID certificado, RSPA…») | — | `subsistema`, `id_certificado`, `rspa`, `etapa`, `subpry` |
| Limpiar | Botón | — | Borra todo |

Por clic: celda de la matriz «Estatus de AC1» (módulo + estatus: `cer` Cerrados, `penarr` Abiertos arrancados, `pennoall` Abiertos no arrancados); barra de «AC1 por subproyecto» (Subproyecto); anillo de «Avance por módulo» (Módulo).

##### Pestaña «Estatus Dossieres» (`rowsDOS`; trabaja sobre HC1)

| Nombre visible | Tipo | Opciones | Campo |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en HC1; «Todos» | `mod` |
| Subproyecto | Lista dependiente del módulo | Distintos de `subproyecto`; «Todos» | `subproyecto` |
| Etapa | Lista | Distintos de `etapa`; «Todas» | `etapa` |
| Estado arranque | Lista | ARRANCADO, NO ARRANCADO; «Todos» | `e_arranque` |
| Estatus dossier | Lista | ENTREGADO, ENVIADO, DEVUELTO, PENDIENTE; «Todos» | `estatus_entrega_dossier` |
| Responsable | Lista | Distintos de `responsable`; «Todos» | `responsable` |
| Buscar | Texto («ID HC1, sistema, responsable, DataBook…») | — | `id_hc1`, `sistema`, `subproyecto`, `responsable`, `ruta_ecosearch`, `rspa` |
| Limpiar | Botón | — | Borra todo |

Por clic: celda de la matriz «Estatus de dossieres» (módulo + estatus: `env` En revisión, `ap` Aprobados CIT, `dev` Devueltos con comentarios, `arrpen` Sin enviar arrancados, `penno` Sin enviar no arrancados); segmento de la dona «Estatus de entrega» (alterna Estatus dossier y actualiza la lista); barra de «Estatus por módulo» (alterna Módulo).

##### Pestaña «Estatus Pendientes» y pestaña «Estatus Certificados» (`rowsPEN`, `rowsCER`; trabajan sobre HC1)

Cada una tiene, con estado independiente: Módulo, Subproyecto (dependiente), Etapa, Estado arranque (ARRANCADO / NO ARRANCADO), Buscar (marcador «ID HC1, sistema, subproyecto, responsable…»; busca en `id_hc1`, `sistema`, `subproyecto`, `rspa`, `etapa`, `responsable`) y botón Limpiar.

- La matriz de sumas de cada pestaña ignora el filtro Módulo (muestra todos los módulos); la gráfica lateral y la tabla sí lo respetan.
- Filtro por clic adicional: las fichas de resumen sobre la tabla (Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería en Pendientes; Eléctrica, Instrumentación, Tubería en Certificados). Clic en una deja en la tabla solo los HC1 con ese campo > 0; clic de nuevo lo quita (variables `PVK` / `CVK`). Este filtro NO se borra con «Limpiar» y también se aplica al CSV de esa tabla.

##### Pestaña «Comparativa semanal»

| Nombre visible | Tipo | Opciones | Inicial |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en HC1; «Todos» | Todos |
| Ventana | Lista | «7 días vs 7 días previos», «14 días vs 14 previos», «30 días vs 30 previos» | 7 |

No tiene botón Limpiar ni búsqueda. El módulo filtra tanto HC1 como AC1.

##### Etiquetas de filtros activos (`chips`, `unset`)

Bajo la barra de filtros de las pestañas HC1, AC1, Dossieres, Pendientes y Certificados sale una etiqueta por cada filtro activo: «Módulo: …», «Subproyecto: …», «Etapa: …», «Arranque: …», «Dossier: …» (Estatus dossier en HC1), «Estatus: …» (Estatus AC1 / Estatus dossier en esas pestañas), «Responsable: …», «Búsqueda: …», y «Estatus: <nombre>» para el estatus fijado por clic en la matriz (nombres: Entregados, Arrancados sin HC1, No arrancados, Cerrados, Abiertos arrancados, Abiertos no arrancados, Aprobados CIT, En revisión, Devueltos con comentarios, Sin enviar arrancados, Sin enviar no arrancados). Clic en una etiqueta («✕») quita ese filtro.

Código sin uso desde la interfaz (no hay nada que lo active): el filtro libre `x` (`setX`), y las claves de estatus `noent`, `exc`, `pend` (HC1), `penno`, `pen`, `venc` (AC1), `pen`, `entall` (Dossieres); también la función `kpis(view, list)` de tarjetas (fue reemplazada por las matrices).

#### Pestañas y vistas

Seis pestañas (`goTab`); al cambiar se dibuja solo la pestaña activa y la página sube al inicio. Pestaña inicial: «Estatus HC1».

| Pestaña | Contador que muestra | Contenido |
|---|---|---|
| 🏗️ Estatus HC1 | Total de HC1 (`H.length`) | Filtros, matriz de estatus, 5 gráficas, tabla «Registros HC1» |
| 📋 Estatus AC1 | Total de AC1 | Filtros, matriz, 8 gráficas, tabla «Registros AC1» |
| 📑 Estatus Dossieres | HC1 con `e_arranque = ARRANCADO` | Filtros, matriz, 7 gráficas, tabla «Dossieres» |
| 📌 Estatus Pendientes | Suma de `total_pend_abiertos` de todos los HC1 | Filtros, matriz de sumas, 1 gráfica, tabla «Pendientes abiertos del filtro» |
| 🧾 Estatus Certificados | Suma de `total_cert_pendientes` de todos los HC1 | Filtros, matriz de sumas, 1 gráfica, tabla «Certificados pendientes del filtro» |
| 📊 Comparativa semanal | (sin contador) | 2 filtros, 5 tarjetas, 2 gráficas, 10 listas de movimientos |

Los contadores de las pestañas son globales (no cambian con los filtros).

Debajo de todas las pestañas hay un botón que abre o cierra la sección «Cambios frente al corte anterior» (ver esa sección).

#### Cifras

##### Indicadores globales del encabezado (`renderGauges`; no cambian con los filtros)

Cada tarjeta tiene un medidor radial con el porcentaje (1 decimal) dentro.

| Nombre visible | Porcentaje del medidor | Valor grande | Texto secundario | Clic |
|---|---|---|---|---|
| HC1 entregados | HC1 con `e_entrega = ENTREGADO` ÷ total HC1 | «entregados / total» | «N pendientes de entrega» (total − entregados) | Va a la pestaña Estatus HC1 |
| AC1 cerrados | AC1 con `estatus = CERRADO` ÷ total AC1 | «cerrados / total» | «N AC1 pendientes» | Va a Estatus AC1 |
| Dossieres aprobados CIT | HC1 con `estatus_entrega_dossier = ENTREGADO` ÷ HC1 con `e_arranque = ARRANCADO` | «aprobados / arrancados» | «sobre HC1 arrancados · N devueltos» (N = `estatus_entrega_dossier = DEVUELTO`) | Va a Estatus Dossieres |
| Pendientes abiertos | HC1 con `total_pend_abiertos > 0` ÷ total HC1 | Suma de `total_pend_abiertos` | «en N HC1 · M certificados pendientes» (N = HC1 con pendientes; M = suma de `total_cert_pendientes`) | Va a Estatus HC1 (no a Pendientes) |

##### Matrices de estatus por módulo (`stm`) — pestañas HC1, AC1 y Dossieres

Estructura común: una fila por módulo presente (etiqueta «M3» y debajo «ECU17049 · N», con N = registros del módulo) y una fila final «TOTALES» («N registros»). Columnas agrupadas bajo encabezados de grupo. Cada celda muestra el conteo y, debajo, el porcentaje sobre el total de la fila (1 decimal). Celdas en cero: atenuadas y sin clic. El fondo de la celda sube de intensidad con la cantidad (relativa al máximo de la columna entre módulos); la fila de totales no lleva ese fondo. Al pasar el cursor: «columna · módulo: valor». Base de la matriz: registros de la pestaña con todos los filtros salvo Módulo y Estatus-por-clic (`stmBase`). Clic en celda: filtra módulo + estatus (ver Filtros); la celda activa queda resaltada.

Texto bajo el título (igual en las tres): «Por módulo · clic en una celda para filtrar el tablero (clic de nuevo para quitar) · el color sube con la cantidad».

**«Estatus de HC1»** (`renderHC1`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Entregados | Entregados | `e_entrega = ENTREGADO` | Filtra |
| Por entregar | Arrancados | `e_arranque = ARRANCADO` y `e_entrega ≠ ENTREGADO` | Filtra |
| Por entregar | No arrancados | `e_arranque = NO ARRANCADO` | Filtra |
| Totales | Total HC1 | Todos los de la fila (sin porcentaje) | No |
| Totales | % entregado | Entregados ÷ total de la fila, redondeado a entero, con «a de b» | No |

**«Estatus de AC1»** (`renderAC1`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Cerrados | Cerrados | `estatus = CERRADO` | Filtra |
| Abiertos | Arrancados | `estatus ≠ CERRADO` y `estado_arranque = ARRANCADO` | Filtra |
| Abiertos | No arrancados | `estatus ≠ CERRADO` y `estado_arranque ≠ ARRANCADO` | Filtra |
| Totales | Total AC1 | Todos | No |
| Totales | % cerrado | Cerrados ÷ total, entero, «a de b» | No |

**«Estatus de dossieres»** (`renderDOS`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Enviados a CIT | En revisión | `estatus_entrega_dossier = ENVIADO` | Filtra |
| Enviados a CIT | Aprobados | `estatus_entrega_dossier = ENTREGADO` | Filtra |
| Enviados a CIT | Dev. con coment. | `estatus_entrega_dossier = DEVUELTO` | Filtra |
| Sin enviar | Arrancados | `e_arranque = ARRANCADO` y dossier pendiente (`dosPen`) | Filtra |
| Sin enviar | No arrancados | `e_arranque ≠ ARRANCADO` y dossier pendiente | Filtra |
| Totales | Total | Todos | No |
| Totales | % cierre | Aprobados ÷ total, entero, «a de b» | No |

##### Matrices de sumas (`stmSum`) — pestañas Pendientes y Certificados

Misma forma (fila por módulo + «TOTALES · N HC1»), pero cada celda es la SUMA del campo en los HC1 de la fila y debajo dice «en N HC1» (N = HC1 con ese campo > 0). Base: filtros de la pestaña sin el de Módulo. Clic en una celda con valor abre la ventana de lista con los HC1 de ese módulo (o «Todos los módulos» en la fila de totales) que tienen el campo > 0, ordenados de mayor a menor por ese campo (`stmSumPick`).

**«Estatus de pendientes abiertos»** — «Pendientes tipo A y tipo B abiertos por módulo y disciplina (suma de los HC1 del filtro) · clic en una celda para ver los HC1»

| Grupo | Columna | Campo | Título de la lista al hacer clic |
|---|---|---|---|
| Por tipo | Tipo A | `pa` | «Pendientes tipo A · módulo» |
| Por tipo | Tipo B | `pb` | «Pendientes tipo B · módulo» |
| Por disciplina | Civil | `pdts_civil` | «Pendientes civil · módulo» |
| Por disciplina | Eléctrico | `pdts_elect` | «Pendientes eléctrico · módulo» |
| Por disciplina | Instrumentación | `pdts_instr` | «Pendientes instrumentación · módulo» |
| Por disciplina | Tubería | `pdts_tuber` | «Pendientes tubería · módulo» |
| Totales | Total | `total_pend_abiertos` | «Pendientes abiertos · módulo» |

**«Estatus de certificados pendientes»** — «Certificados pendientes por módulo y disciplina (suma de los HC1 del filtro) · clic en una celda para ver los HC1»

| Grupo | Columna | Campo | Título de la lista |
|---|---|---|---|
| Por disciplina | Eléctrica | `cert_electrica` | «Certificados eléctrica · módulo» |
| Por disciplina | Instrumentación | `cert_instr` | «Certificados instrumentación · módulo» |
| Por disciplina | Tubería | `cert_tuberia` | «Certificados tubería · módulo» |
| Totales | Total | `total_cert_pendientes` | «Certificados pendientes · módulo» |

##### Fichas de resumen sobre las tablas de Pendientes y Certificados (`renderPend`, `renderCert`)

Una ficha por campo cuya suma sea > 0 (sobre los HC1 del filtro con total > 0): número = suma del campo; etiqueta = Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería (Pendientes) / Eléctrica, Instrumentación, Tubería (Certificados). Clic: filtra la tabla a los HC1 con ese campo > 0 (alterna).

##### Tarjetas de la Comparativa (`renderCMP`)

Cinco tarjetas; el valor es el número de registros cuya fecha cae en la ventana actual; debajo «▲ +d vs p anterior (+x%)» (d = actual − anterior; el porcentaje solo si anterior > 0, redondeado a entero; verde si sube, rojo si baja, «=» si igual). Clic: abre la lista «<nombre> · ventana actual».

| Nombre visible | Registros | Fecha que se mira | Condición extra |
|---|---|---|---|
| HC1 arrancados | HC1 | `f_arranque` | — |
| AC1 cerrados SC | AC1 | `fecha_cierre_sc` | — |
| Dossieres enviados CIT | HC1 | `fecha_envio_cit` | — |
| Dossieres aprobados CIT | HC1 | `fecha_aprob_cit` | — |
| Dossieres devueltos | HC1 | `fecha_envio_cit` | `estatus_entrega_dossier = DEVUELTO` |

Ventanas (w = 7, 14 o 30 días): actual = fechas > (hoy − w) y ≤ hoy; anterior = fechas > (hoy − 2w) y ≤ (hoy − w). Rótulo sobre la gráfica: «Actual: AAAA-MM-DD → AAAA-MM-DD · Anterior: AAAA-MM-DD → AAAA-MM-DD».

#### Gráficas

Todas con ApexCharts. Comportamientos que da la librería por defecto y el código no desactiva: tooltip al pasar el cursor y leyenda en la que un clic oculta/muestra la serie. Toda gráfica se redibuja con los filtros de su pestaña.

##### Pestaña Estatus HC1 (`renderHC1`)

1. **«HC1 por subproyecto»** — «Entregados vs por entregar · clic en una barra para filtrar el subproyecto» (`sideSub`). Barras horizontales apiladas, una por subproyecto del filtro, ordenadas por total descendente. Series: «Entregados» (`e_entrega = ENTREGADO`) y «Por entregar» (el resto). Etiqueta del eje: el subproyecto abreviado como «M3 · PAD 2» (`subLab`). Números dentro de las barras. Clic en una barra: alterna el filtro Subproyecto. Sin datos: «Sin registros».
2. **«Curva S · HC1 programado vs arrancado»** — «Acumulado por fecha. Arrastre para hacer zoom · la línea magenta marca hoy» (`sCurve`, `cum`). Área escalonada acumulada por fecha. Series: «Programado (F. prog. HC1)» (acumulado de `f_prog_hc1`) y «Arrancado (F. arranque)» (acumulado de `f_arranque`); solo fechas válidas. Eje X de fechas; línea vertical «HOY». Zoom arrastrando en X (el eje Y se reajusta); barra de herramientas con descargar, acercar, alejar, zoom por selección y restablecer. Tooltip con fecha «dd MMM yyyy».
3. **«Avance por módulo»** — «% de HC1 entregados · clic para filtrar» (`radialMods`). Anillos radiales, uno por módulo, con el % de entregados; etiqueta «M3 (N)»; al centro «Total» con el % global. Datos: TODOS los HC1 filtrados solo por Etapa. Clic en un anillo: alterna el filtro Módulo.
4. **«Programados vs arrancados por mes»** — «Últimos 18 meses y próximos 12 · clic en una barra para ver los registros» (`monthBars`). Columnas agrupadas por mes (desde 18 meses antes hasta 12 después del mes de hoy). Series: «Programados» (mes de `f_prog_hc1`) y «Arrancados» (mes de `f_arranque`). Etiquetas «ene-26»; marca «HOY» en el mes actual. Clic en una columna: abre la lista «<serie> · <mes>».
5. **«Etapas · arrancado vs no arrancado»** — «Top 15 etapas por cantidad de HC1 · clic para ver detalle». Barras horizontales apiladas de las 15 etapas con más HC1 (etapa vacía = «(sin etapa)»). Series: «Arrancado» (`e_arranque = ARRANCADO`) y «No arrancado» (cualquier otro valor). Clic: abre la lista «<etapa> · Arrancados» o «<etapa> · No arrancados».

##### Pestaña Estatus AC1 (`renderAC1`)

1. **«AC1 por subproyecto»** — «Cerrados vs abiertos · clic en una barra para filtrar el subproyecto» (`sideSub` con `subpry`). Series «Cerrados» / «Abiertos». Clic: alterna Subproyecto.
2. **«Curva S · AC1 programado vs cerrado en SC»** — «Fecha programada vs fecha de cierre en SmartCompletions». Series «Programado» (`fecha_programada`) y «Cerrado en SC» (`fecha_cierre_sc`). Mismas interacciones que la curva S de HC1.
3. **«Avance por módulo»** — «% de AC1 cerrados · clic para filtrar». Anillos por módulo con % de `estatus = CERRADO`; datos: todos los AC1 filtrados solo por Etapa. Clic: alterna Módulo.
4. **«Vencimiento AC1»** — «Cerrados, a tiempo y vencidos». Dona por valor de `vencimiento_ac1` (vacío = «(sin dato)»), de mayor a menor; total al centro con rótulo «AC1». Color: contiene «VENC» rojo, «TIEMPO» cian, «CERR» verde, otro gris. Clic en un segmento: abre la lista «Vencimiento AC1 · <valor>».
5. **«Etapas con AC1 pendientes»** — «Top 12 · clic para ver detalle». Barras horizontales apiladas de las 12 etapas con más AC1 no cerrados. Series «Arrancado» / «No arrancado» (según `estado_arranque`). Clic: lista «AC1 pendientes · <etapa> · arrancado|no arrancado». Sin datos: «Sin AC1 pendientes».
6. **«AC1 pendientes vs fecha programada»** — «Días frente a la fecha programada (negativo = atrasado) · clic para abrir». Barras horizontales de los 14 AC1 no cerrados con `fecha_programada` válida más atrasados (valor = días que faltan para la fecha programada; negativo = atraso; orden ascendente). Color: < 0 rojo, 0–30 amarillo, > 30 cian. Etiqueta de barra «N d atraso» / «en N d»; tooltip «N días de atraso» / «faltan N días». Rótulo: «etapa · subsistema» (o ID certificado) recortado a 34 caracteres. Clic: abre la ficha del AC1. Sin datos: «Sin AC1 pendientes con fecha programada».
7. **«Cierres por mes»** — «Programados vs cerrados en SC» (`monthBars`, 18 meses atrás y 6 adelante). Series «Programados» (`fecha_programada`) y «Cerrados en SC» (`fecha_cierre_sc`). Clic: lista «<serie> · <mes>».
8. **«Matriz módulo × estado»** — «Arranque y estatus del AC1». Mapa de calor: filas = módulos; columnas = «Cerrado» (`estatus = CERRADO`), «Pend. arrancado» (no cerrado y ARRANCADO), «Pend. no arrancado» (no cerrado y NO ARRANCADO), «AC1 no existe» (`estado_arranque = 'AC1 NO EXISTE'`). Número en cada celda; color por rangos 0 / 1–20 / 21–100 / > 100. Clic en celda: lista «<módulo> · <columna>».

##### Pestaña Estatus Dossieres (`renderDOS`)

1. **«Responsables × estatus»** — «Top 12 responsables · clic en una celda para ver los dossieres». Mapa de calor: filas = los 12 responsables con más HC1 en el filtro (vacío = «(sin responsable)»; nombre recortado a 24 caracteres); columnas «Aprobado», «Enviado», «Devuelto», «Pendiente». Rangos de color 0 / 1–5 / 6–20 / > 20. Clic: lista «<responsable> · <columna>».
2. **«Avance del dossier»** — «Cuántos de los HC1 del filtro llegaron a cada paso · % sobre el total · clic para ver la lista». Embudo en barras horizontales (escala 0–100 %, con pista de fondo), 4 pasos: «HC1 arrancados» (`e_arranque = ARRANCADO`), «HC1 entregados» (`e_entrega = ENTREGADO`), «Enviados a CIT» (`fecha_envio_cit` válida, o estatus ENVIADO, ENTREGADO o DEVUELTO), «Aprobados CIT» (estatus ENTREGADO). Valor = % sobre el total de HC1 del filtro; etiqueta «n de N · x%»; tooltip «n HC1 · x% del total». Clic: lista con el nombre del paso.
3. **«Estatus de entrega»** — «Clic en un segmento para filtrar». Dona con los segmentos que tengan valor: «Aprobado CIT» (ENTREGADO), «Enviado CIT» (ENVIADO), «Devuelto» (DEVUELTO), «Pendiente» (`estatus_entrega_dossier` exactamente PENDIENTE). Total al centro, rótulo «Dossieres». Clic: alterna el filtro Estatus dossier.
4. **«Antigüedad de pendientes»** — «Días desde el arranque sin dossier enviado». Columnas por rango de días desde `f_arranque` de los HC1 arrancados con dossier pendiente y fecha de arranque válida: «0-30 d», «31-90 d», «91-180 d», «181-365 d», «> 1 año» (≥ 366). Número sobre cada columna. Clic: lista «Pendientes de envío · <rango> desde el arranque», de más antiguo a más reciente.
5. **«Curva · enviados vs aprobados CIT»** — «Acumulado por fecha» (`sCurve`). Series «Enviados a CIT» (`fecha_envio_cit`) y «Aprobados CIT» (`fecha_aprob_cit`). Zoom y marca «HOY» como las otras curvas.
6. **«Enviados vs aprobados por mes»** — «Últimos 12 meses» (`monthBars`, 12 atrás y 0 adelante). Series «Enviados CIT» y «Aprobados CIT». Clic: lista «<serie> · <mes>».
7. **«Estatus por módulo»** — «Clic para filtrar por módulo». Barras horizontales apiladas al 100 %, una por módulo («M3 (N)»). Series «Aprobado», «Enviado», «Devuelto», «Pendiente» (este último con `dosPen`). Porcentaje dentro del tramo si es ≥ 6 %. Clic: alterna el filtro Módulo.

##### Pestaña Estatus Pendientes

1. **«Pendientes por responsable de cierre»** — «Top 10 · tipo A y tipo B abiertos · clic para ver los HC1» (`sidePenResp`). Barras horizontales apiladas de los 10 responsables (posición 5 de cada elemento de `pl`; vacío = «(sin responsable)») con más pendientes en los HC1 del filtro. Series «Tipo A» y «Tipo B» (posición 2 de `pl`). Clic: lista «Pendientes de <responsable>» con los HC1 que tienen pendientes de ese responsable. Sin datos: «Sin pendientes abiertos en el filtro».

##### Pestaña Estatus Certificados

1. **«Certificados pendientes por etapa»** — «Top 10 etapas · por disciplina · clic para ver los HC1» (`sideCerEtapa`). Barras horizontales apiladas de las 10 etapas con más certificados pendientes (solo HC1 con `total_cert_pendientes > 0`). Series «Eléctrica» (`cert_electrica`), «Instrumentación» (`cert_instr`), «Tubería» (`cert_tuberia`). Número dentro del tramo si es ≥ 8. Clic: lista «Certificados pendientes · <etapa>», de mayor a menor. Sin datos: «Sin certificados pendientes en el filtro».

##### Pestaña Comparativa semanal (`renderCMP`)

1. **«Ventana actual vs anterior»** — rótulo con las fechas de ambas ventanas. Barras horizontales agrupadas, 5 categorías (las de las tarjetas), series «Anterior» y «Actual», con el número al final de la barra. Clic: lista «<categoría> · ventana anterior|actual».
2. **«Tendencia · últimas 10 ventanas»** — «Movimientos por ventana (la última es la actual)». Líneas con marcadores, una serie por categoría; 10 ventanas consecutivas del tamaño elegido que terminan en hoy, hoy − w, …; eje X = fin de ventana «mm-dd», título de eje «Fin de ventana (mm-dd)». Sin clic.

#### Tablas

##### Tablas principales con orden y «ver más» (`table`, `tableHTML`, `sorted`, `sortBy`)

Comunes a las tres: sin orden inicial (orden de los datos); clic en un encabezado ordena ascendente y otro clic invierte (flecha ▲/▼; números como número, textos alfabético); muestra 300 filas y un botón «Ver N más» que añade 500 cada vez; línea informativa «N registros · mostrando 300 · clic en un encabezado para ordenar · clic en una fila para ver el detalle»; celda vacía = «-»; valor completo al pasar el cursor; clic en fila abre la ficha; botón «⬇ Exportar CSV». Sin registros: «Sin registros». No tienen fila de totales.

| Tabla (título de sección) | Columnas |
|---|---|
| «Registros HC1» | Mód. · Subproyecto · Etapa · Sistema · ID HC1 · Arranque (etiqueta) · Entrega HC1 (etiqueta) · Dossier (etiqueta) · Pdtes (`total_pend_abiertos`) · F. arranque · Responsable |
| «Registros AC1» | Mód. · Subproyecto (`subpry`) · Etapa · Subsistema · ID certificado · Arranque · Estatus · Vencimiento · REQ · CER · % cert (`cer×100÷req`, 1 decimal, si `req > 0`) · F. programada · F. cierre SC |
| «Dossieres» | Mód. · Subproyecto · Etapa · ID HC1 · Arranque · Estatus dossier · Estatus SDX (`estatus_gd_dossier`) · Envío (`pendiente_envio`) · F. envío CIT · F. aprob. CIT · Días sin enviar (días desde `f_arranque`, solo si arrancado y dossier pendiente) · Responsable |

##### «Pendientes abiertos del filtro» (`renderPend`)

- Filas: HC1 del filtro con `total_pend_abiertos > 0` (más el filtro de ficha de resumen), de mayor a menor total. Sin límite de filas, sin ordenar por encabezado.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Tipo A · Tipo B · Civil · Eléc. · Inst. · Tub. · Total. Los ceros se muestran «·».
- Fila final fija «TOTAL · N sistemas» con la suma de cada columna numérica (`totRow`).
- Línea informativa: «N sistemas con pendientes abiertos en el filtro actual · T pendientes» (+ « · disciplina seleccionada (clic de nuevo para quitar)» si hay ficha activa).
- Clic en fila: ficha del HC1. Vacío: «Sin pendientes abiertos en el filtro actual». Botón «⬇ Exportar CSV».

##### «Certificados pendientes del filtro» (`renderCert`)

- Filas: HC1 del filtro con `total_cert_pendientes > 0`, de mayor a menor.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Eléc. · Inst. · Tub. · Total. Fila «TOTAL · N sistemas» con sumas.
- Línea: «N sistemas con certificados pendientes en el filtro actual · T certificados».
- Clic en fila: ficha del HC1. Vacío: «Sin certificados pendientes en el filtro actual». Botón «⬇ Exportar CSV».

##### Listas de movimientos de la Comparativa (`renderCMP`)

Dos bloques, «Movimientos de la ventana actual» y «Movimientos de la ventana anterior», cada uno con 5 cajas (una por categoría) con el nombre y el conteo. Cada caja lista hasta 40 registros, del más reciente al más antiguo: en negrita el ID HC1 (o sistema) / subsistema (o ID certificado para AC1) y debajo «fecha · módulo · etapa». Clic en un renglón: ficha. Vacío: «sin movimientos».

##### Tabla de la ventana de lista y tabla de cambios

Ver «Detalles y ventanas emergentes» y «Comparación con el corte anterior».

#### Detalles y ventanas emergentes

Hay dos ventanas; la de detalle se abre por encima de la de lista. Se cierran con «×», con clic en el fondo (cierra ambas) o con Esc (cierra primero el detalle, luego la lista).

##### Ventana de lista (`openList`)

- La abren: clic en gráficas (columnas por mes, etapas, dona de vencimiento, mapas de calor, embudo, antigüedad, responsables, etapas de certificados, comparativa), celdas de las matrices de sumas, tarjetas de la Comparativa y fichas de movimientos de «Cambios frente al corte anterior».
- Muestra: título, «N registros · clic en una fila para ver el detalle» y una tabla con las mismas columnas de la tabla principal según el tipo (HC1, AC1 o Dossieres), hasta 1.000 filas, en el orden en que se le pasan.
- Clic en una fila: abre la ficha de detalle encima.
- Nota del código: los encabezados de esta tabla llaman al mismo ordenamiento de la tabla principal (`sortBy`), que reordena la tabla de la pestaña, no la lista abierta.

##### Ficha de HC1 (`openDet('hc1')`)

La abren: fila de «Registros HC1», «Dossieres», «Pendientes abiertos del filtro», «Certificados pendientes del filtro», filas de la ventana de lista y renglones de la Comparativa.

- Título «🏗️ HC1 · <ID HC1>» (o RSPA si no hay ID). Subtítulo «módulo · subproyecto · sistema». Etiquetas: Arranque, Entrega HC1, Dossier.
- **Línea de tiempo** de 5 pasos con su fecha (paso marcado si hay fecha válida, «—» si no): Programado HC1 (`f_prog_hc1`), Arranque (`f_arranque`), Firma OPS (`firma_ops`), Envío a CIT (`fecha_envio_cit`), Aprobación CIT (`fecha_aprob_cit`).
- **Identificación**: Proyecto, Subproyecto, Etapa, Sistema, RSPA, ID HC1, SCADA pozos / eléctrico.
- **Estado**: Arranque*, Entrega HC1*, SmartCompletions (`e_smart_c`), Vigencia HC1, Estatus entrega dossier*, Estatus dossier en SDX, Pendiente envío dossier, Plan de entrega M4 / M5, Responsable.
- **Certificados pendientes**: Eléctrica, Instrumentación, Tubería, Total certificados*.
- **Pendientes abiertos**: Tipo A*, Tipo B*, Civil, Eléctrico, Instrumentación, Tubería, Total abiertos*.
- **Exclusiones y comentarios**: Con exclusiones, Exclusión 1 a 5, Comentarios HC1, Observaciones CIT, Comentarios dossier, Ruta EcoSearch / DataBook SDX, Semanal HC1.
- **Detalle de pendientes abiertos (N · tipo A x · tipo B y)** — solo si el HC1 trae `pl`: tabla con ID, Tipo (A / B), Disciplina (ELEC → Eléctrica, INST → Instrumentación, CIVIL → Civil, MECH-EST → Tubería, MECH → Mecánica), Descripción, Responsable, F. programada (con etiqueta «VENCIDO» si la marca de vencido es 1).
- (*) campos resaltados. Valores vacíos o 0 se muestran «—».

##### Ficha de AC1 (`openDet('ac1')`)

La abren: fila de «Registros AC1», barra de «AC1 pendientes vs fecha programada», filas de listas de AC1 y renglones de la Comparativa.

- Título «📋 AC1 · <ID certificado>» (o subsistema). Subtítulo «módulo · subproyecto · subsistema». Etiquetas: Arranque, Estatus, Vencimiento.
- **Avance de certificación**: «cer de req certificados», porcentaje (`cer×100÷req`, 1 decimal; «-» si `req` es 0) y barra de progreso.
- **Identificación**: Proyecto, Subproyecto, Etapa, Subsistema, RSPA, ID certificado.
- **Estado y avance**: Estado arranque*, Estatus AC1*, Estado AC1 en SC, Vencimiento AC1, Fecha programada, Fecha cierre en SC, Requeridos, Certificados, Avance semanal.
- **Observaciones**: Observaciones.

##### Lista de registros que ya no están (`openMv`, tipos «HC1 que ya no están» / «AC1 que ya no están»)

Usa la ventana de lista con subtítulo «N registros del corte anterior que no aparecen en el actual (anulados, reemplazados o reasignados)». Columnas HC1: Mód., ID HC1, Sistema, Arranque, Entrega. Columnas AC1: Mód., ID certificado, Subsistema, Arranque, Estatus. Las filas no abren ficha.

#### Comparación con el corte anterior

Sección global, oculta al cargar. Botón «📊 Ver cambios frente al corte anterior» / «✕ Ocultar cambios frente al corte anterior» (`toggleCC`); al abrir, la página se desplaza a la sección. Se calcula al cargar (`renderChanges`) con `PREV` contra `DATA`; no cambia con los filtros.

- Rótulo: «dd/mm/aaaa → dd/mm/aaaa · totales generales (no cambian con los filtros)» (fecha de `PREV.fecha` → `DATA.today`).

**Tabla** con columnas: Indicador · <fecha anterior> · <fecha actual> · Variación. La variación es «=» si no hay cambio, «▲ +n» o «▼ −n» (en puntos «pp» para los porcentajes); verde si el cambio es favorable y rojo si no.

| Indicador | Anterior | Actual | Favorable si |
|---|---|---|---|
| HC1 registrados (fila resaltada) | `PREV.hc1.length` | total HC1 | sube |
| HC1 entregados | `ent = ENTREGADO` | `e_entrega = ENTREGADO` | sube |
| HC1 arrancados | `arr = ARRANCADO` | `e_arranque = ARRANCADO` | sube |
| % HC1 entregados | entregados ÷ registrados | ídem | sube |
| AC1 registrados (resaltada) | `PREV.ac1.length` | total AC1 | sube |
| AC1 cerrados | `est = CERRADO` | `estatus = CERRADO` | sube |
| % AC1 cerrados | cerrados ÷ registrados | ídem | sube |
| Dossieres enviados a CIT (resaltada) † | con `env` | con `fecha_envio_cit` | sube |
| Dossieres aprobados CIT † | `dos = ENTREGADO` | estatus ENTREGADO | sube |
| Dossieres devueltos † | `dos = DEVUELTO` | estatus DEVUELTO | baja |
| Pendientes abiertos (resaltada) | suma de `pen` | suma de `total_pend_abiertos` | baja |
| Certificados pendientes (en HC1) | suma de `cer` | suma de `total_cert_pendientes` | baja |
| Certificados pre/com cerrados (resaltada) ‡ | `PREV.cert.ok` | `DATA.cert.ok` | sube |

† Solo si algún HC1 actual tiene `estatus_entrega_dossier` o algún HC1 anterior tiene `dos`. ‡ Solo si existen `PREV.cert` y `DATA.cert`; en este tablero no existen, así que no sale.

**Fichas de movimientos** (número + rótulo; clic abre la lista si hay registros; `openMv`):

| Rótulo | Qué cuenta |
|---|---|
| HC1 entregados en el periodo | HC1 emparejados que antes no estaban ENTREGADO y ahora sí |
| HC1 arrancados en el periodo | Antes no ARRANCADO, ahora ARRANCADO |
| AC1 cerrados en el periodo | AC1 emparejados antes no CERRADO, ahora CERRADO |
| Dossieres aprobados CIT en el periodo † | Antes sin `apr`, ahora con `fecha_aprob_cit` |
| Dossieres enviados a CIT en el periodo † | Antes sin `env`, ahora con `fecha_envio_cit` |
| Pasaron de cerrado / entregado a pendiente | HC1 antes ENTREGADO y ahora no + AC1 antes CERRADO y ahora no (la lista muestra los HC1 si hay alguno; si no, los AC1) |
| HC1 nuevos / AC1 nuevos | Registros actuales sin pareja en el corte anterior |
| HC1 que ya no están / AC1 que ya no están | Registros del corte anterior sin pareja en el actual (lista especial, ver arriba) |

**Emparejamiento entre cortes** (`pair`): primero por módulo + ID cuando el ID tiene forma `CERT-número`; los que queden, por módulo + código extraído del nombre del sistema/subsistema (patrón `XX-00-000` con sufijo opcional `-00-00`; si no hay patrón, el nombre en mayúsculas con espacios normalizados). Cada registro anterior se usa una sola vez.

#### Exportar y otros

- **CSV de las tablas principales** (`csv`): todas las filas del filtro (no solo las visibles), en el orden actual de la tabla; columnas y encabezados iguales a la tabla; separador «;», valores entre comillas, con BOM UTF-8. Nombre: `dossieres_hc1_AAAA-MM-DD.csv`, `dossieres_ac1_…`, `dossieres_dos_…` (fecha = `DATA.today`).
- **CSV de pendientes** (`csvPend`): `pendientes_abiertos_AAAA-MM-DD.csv`; encabezados con el nombre interno de los campos (`mod;sistema;id_hc1;etapa;e_arranque;e_entrega;pa;pb;pdts_civil;pdts_elect;pdts_instr;pdts_tuber;total_pend_abiertos`); respeta filtros y ficha de resumen activa.
- **CSV de certificados** (`csvCert`): `certificados_pendientes_AAAA-MM-DD.csv`; campos `mod;sistema;id_hc1;etapa;e_arranque;e_entrega;cert_electrica;cert_instr;cert_tuberia;total_cert_pendientes`.
- Descarga de imagen/datos de las curvas S desde su barra de herramientas (función de la librería).
- No hay exportación a Excel ni botón de imprimir.
- Enlaces a otros tableros: solo «Volver al tablero principal» (`../../../index.html`), en el título y como botón flotante.
- Teclado: Esc cierra la ventana de detalle y, si no está abierta, la de lista.
- Guardado en el navegador: nada propio; solo el modo día/noche de `tema.js` (`cse.tema`).
- Textos de ayuda: los subtítulos de cada gráfica citados arriba y el pie de página («clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas»).

#### Reglas de cálculo

- **Fecha de referencia**: `DATA.today` a medianoche local. Días transcurridos = redondeo de (hoy − fecha) en días (`dd`). Una fecha es válida solo con formato `AAAA-MM-DD` (`isD`).
- **HC1 entregado**: `e_entrega = 'ENTREGADO'` (`hcEnt`). **Arrancado sin HC1**: `e_arranque = 'ARRANCADO'` y no entregado (`hcArrSin`). **No arrancado**: `e_arranque = 'NO ARRANCADO'` (`hcNoArr`).
- **AC1 cerrado**: `estatus = 'CERRADO'` (`acCer`). **Pendiente arrancado**: no cerrado y `estado_arranque = 'ARRANCADO'` (`acPenArr`). **Pendiente no arrancado**: no cerrado y `estado_arranque = 'NO ARRANCADO'` (`acPenNo`); en la matriz se usa la variante «no cerrado y distinto de ARRANCADO».
- **Dossier**: aprobado = `estatus_entrega_dossier = 'ENTREGADO'` (`dosAp`); enviado/en revisión = `'ENVIADO'` (`dosEnv`); devuelto = `'DEVUELTO'` (`dosDev`); pendiente = `'PENDIENTE'`, `'EN PROCESO'` o vacío (`dosPen`).
- **Etiquetas de estado**: Arranque — ARRANCADO verde, NO ARRANCADO amarillo, otro valor rojo, vacío «-» (`bArr`). Estatus/Entrega — CERRADO o ENTREGADO verde, PENDIENTE o NO ENTREGADO amarillo, otro neutro (`bEst`). Dossier — ENTREGADO se muestra «APROBADO CIT» (verde), ENVIADO «ENVIADO CIT» (cian), DEVUELTO «DEVUELTO» (rojo), PENDIENTE «PENDIENTE» (amarillo), otro valor tal cual (violeta) (`bDos`). Vencimiento — contiene «VENC» rojo, contiene «TIEMPO» cian, otro verde (`bVen`).
- **Módulo → proyecto**: M3 = ECU17049, M4 = ECU21212, M5 = ECU24091 (`PROY`, `SUBMOD`). Subproyecto abreviado: «ECUxxxxx_nn - NOMBRE» → «Mx · NOMBRE» (`subLab`).
- **Disciplinas de pendientes** (`pl`): ELEC Eléctrica, INST Instrumentación, CIVIL Civil, MECH-EST Tubería, MECH Mecánica.
- **% cert AC1**: `cer × 100 ÷ req` con 1 decimal, solo si `req > 0` (`cellV`).
- **Días sin enviar**: días desde `f_arranque`, solo para HC1 arrancados con dossier pendiente (`cellV`).
- **Rangos de antigüedad de pendientes de envío**: 0–30, 31–90, 91–180, 181–365, ≥ 366 días.
- **AC1 pendientes vs fecha programada**: < 0 días rojo (atraso), 0 a 30 amarillo, > 30 cian; se muestran los 14 más atrasados.
- **Rangos de color de mapas de calor**: módulo × estado 0 / 1–20 / 21–100 / > 100; responsables × estatus 0 / 1–5 / 6–20 / > 20.
- **Topes**: 15 etapas (HC1), 12 etapas (AC1 pendientes), 12 responsables (dossieres), 10 responsables (pendientes), 10 etapas (certificados), 40 renglones por caja de movimientos, 1.000 filas en la ventana de lista, 300 + 500 en tablas principales.
- **Meses de las gráficas mensuales**: HC1 18 atrás / 12 adelante; AC1 18 / 6; Dossieres 12 / 0. El mes se toma de los primeros 7 caracteres de la fecha.
- **Ventanas de la Comparativa**: fecha > inicio y ≤ fin (`inWin`); tendencia con 10 ventanas.
- **Formato de números**: miles con formato `es-CO`; porcentajes con 1 decimal (`f1`), salvo «% entregado / % cerrado / % cierre» de las matrices, que van en entero.


---

<!-- 11_dossieres_facilidades.md -->
### Control de Dossieres AC1 / HC1 · Facilidades y Estaciones (Caño Sur Este)

Inventario de funciones sacado solo del código de `Control_Dossiers_AC1-HC1/Facilidades/Ejecutable/Dashboard_Control_Dossiers_Facilidades.html`. Es la misma plantilla que el tablero de Exteriores (`10_dossieres_exteriores.md`): este archivo es un inventario completo por sí solo y la última sección lista, una por una, todas las diferencias entre los dos archivos (comparación `diff` línea a línea). Entre paréntesis va la función JS de donde sale cada cosa. «HC1» = registro de `DATA.hc1`; «AC1» = registro de `DATA.ac1`.

#### Datos

##### Constantes de datos

**`DATA`** (objeto embebido en el HTML)

| Clave | Contenido | Uso |
|---|---|---|
| `generated_at` | `'2026-12-14 15:57'` (fecha y hora de generación) | Se muestra en el encabezado como «Corte …». |
| `today` | `'2026-12-14'` | Fecha de referencia de TODOS los cálculos de días, ventanas, meses y «HOY» (`TODAY`). También va en el nombre de los CSV. |
| `hc1` | 119 registros, 53 claves cada uno | Pestañas HC1, Dossieres, Pendientes, Certificados y Comparativa. Al cargar se les añade `_i` (índice). |
| `ac1` | 352 registros, 17 claves | Pestaña AC1 y Comparativa. Se les añade `_i`. |
| `cert` | `{req: 17412, ok: 17038}` (certificados pre/com requeridos y cerrados en SmartCompletions) | Tercer indicador global del encabezado («Certificados pre/com cerrados») y fila «Certificados pre/com cerrados» de la tabla de cambios. |

Campos de `hc1` que el código usa:

- Identificación: `proyecto`, `subproyecto`, `etapa`, `sistema`, `rspa`, `id_hc1`, `mod` (valores reales en este corte: M3, M4), `scada_pozos_electrico`.
- Fechas (texto `AAAA-MM-DD` o vacío): `f_prog_hc1`, `f_arranque`, `firma_ops`, `fecha_envio_cit`, `fecha_aprob_cit`.
- Estados: `e_arranque` (ARRANCADO / NO ARRANCADO), `e_entrega` (ENTREGADO / NO ENTREGADO), `e_smart_c`, `vigencia_hc1`, `estatus_entrega_dossier` (ENTREGADO / ENVIADO / DEVUELTO / PENDIENTE), `estatus_gd_dossier`, `pendiente_envio`, `plan_entrega`, `responsable`.
- Certificados pendientes (números): `cert_electrica`, `cert_instr`, `cert_tuberia`, `total_cert_pendientes`.
- Pendientes abiertos (números): `pa` (tipo A), `pb` (tipo B), `pdts_civil`, `pdts_elect`, `pdts_instr`, `pdts_tuber`, `total_pend_abiertos`.
- Exclusiones y textos: `con_exclusiones`, `excl1`…`excl5`, `comentarios_hc1`, `observaciones`, `comentarios_dosieres`, `ruta_ecosearch`, `semanal_hc1`.
- En el corte leído vienen vacíos en los 119 HC1: `estatus_entrega_dossier`, `estatus_gd_dossier`, `pendiente_envio`, `plan_entrega`, `con_exclusiones`, `scada_pozos_electrico` y `fecha_envio_cit`. El código los sigue usando igual; con ellos vacíos todos los dossieres cuentan como pendientes («sin enviar»).
- `pl`: lista de pendientes abiertos del HC1. Cada elemento es un arreglo de 7 posiciones: `[id, tipo ('A'|'B'), disciplina (ELEC, INST, CIVIL, MECH-EST, MECH), descripción, responsable, fecha programada, vencido (0|1)]`.
- Claves que vienen en los datos y el código NO usa: `pa_civ`, `pa_ele`, `pa_ins`, `pa_mec`, `pb_civ`, `pb_ele`, `pb_ins`, `pb_mec`.

Campos de `ac1` (se usan todos): `proyecto`, `subpry`, `etapa`, `subsistema`, `rspa`, `id_certificado`, `estado_arranque` (ARRANCADO / NO ARRANCADO; el código también contempla el valor `AC1 NO EXISTE`), `fecha_programada`, `fecha_cierre_sc`, `estatus` (CERRADO / PENDIENTE), `estado_ac1_sc`, `vencimiento_ac1` (en este corte: CERRADO / A TIEMPO / SIN FECHA; el código también contempla valores con «VENC»), `req`, `cer`, `av_sem`, `observaciones`, `mod`.

**`PREV`** (corte anterior, embebido)

| Clave | Contenido | Uso |
|---|---|---|
| `fecha` | `'2026-12-08'` | Fecha del corte anterior en la sección de cambios. |
| `hc1` | 120 × `{k, id, sis, mod, ent, arr, dos, env, apr, pen, cer}` | Comparación. `k` no se usa; el resto sí (`dos`, `env`, `apr` vienen vacíos en este corte). |
| `ac1` | 354 × `{k, id, sub, mod, est, arr}` | Comparación. `k` no se usa. |
| `cert` | `{req: 17417, ok: 17009}` | Valor anterior de la fila «Certificados pre/com cerrados» (solo se usa `ok`). |

##### Fuente y corte que muestra

- «Corte `DATA.generated_at`» (píldora del encabezado).
- «Fuente: BD GENERAL · CSE · PAD2 y Facilidades» (texto fijo).

##### Datos de fuera

- No hay `fetch`, ni APIs, ni `localStorage` propio.
- Recursos externos: Google Fonts (Rajdhani, Inter); librería ApexCharts 3.45.2 por CDN (todas las gráficas); script compartido `../../../Tema/tema.js?v=2` (botón de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`, valores `dia` / `noche`, y la sincroniza entre pestañas del navegador).

#### Encabezado

- Título de la pestaña del navegador: «Control de Dossieres AC1 / HC1 · Facilidades CSE».
- Título: «CONTROL DE DOSSIERES · FACILIDADES Y ESTACIONES».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../../index.html`.
- Subtítulo: «**HC1** por sistema · **AC1** por subsistema · **Certificados** y **pendientes** SmartCompletions · Estación Centauros EP1 · PAD MITO 2 · PAD 3 · PAD 2».
- A la derecha: píldora «Corte `generated_at`» con punto intermitente, y debajo «Fuente: BD GENERAL · CSE · PAD2 y Facilidades».
- Debajo del encabezado: 4 tarjetas de indicador global con medidor radial (ver «Cifras») y la barra de 6 pestañas.
- Botón de modo día/noche insertado por `tema.js` al inicio de la página.
- Botón flotante «⌂ Volver al tablero principal» (abajo a la derecha): aparece cuando el enlace del título deja de verse al desplazar la página (IntersectionObserver; respaldo: desplazamiento > 220 px).
- Pie de página: «Control de Dossieres AC1 / HC1 · Facilidades y Estaciones · Caño Sur Este · clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas».

#### Filtros

Cada pestaña tiene su propia barra de filtros y su propio estado (objeto `S`); cambiar de pestaña no borra los filtros de las otras. Los filtros se combinan con «Y». Todo cambio vuelve a dibujar la pestaña activa (`render`, con 30 ms de espera) y reinicia el límite de filas de la tabla a 300. Las listas y la búsqueda reaccionan al evento `input` (la búsqueda filtra mientras se escribe). La barra de filtros queda fija arriba al desplazar.

##### Pestaña «Estatus HC1» (`rowsHC1`)

| Nombre visible | Tipo | Opciones | Inicial | Campo que filtra |
|---|---|---|---|---|
| Módulo | Lista | Valores distintos de `mod` en HC1, ordenados; primera opción «Todos» | Todos | `mod` |
| Subproyecto | Lista dependiente | Valores distintos de `subproyecto` de los HC1 del módulo elegido (`fillSub`); «Todos». Si el subproyecto elegido deja de existir al cambiar de módulo, se borra | Todos | `subproyecto` |
| Etapa | Lista | Valores distintos de `etapa`; «Todas» | Todas | `etapa` |
| Estado arranque | Lista | Fijas: ARRANCADO, NO ARRANCADO; «Todos» | Todos | `e_arranque` |
| Estatus dossier | Lista | Fijas: ENTREGADO, ENVIADO, DEVUELTO, PENDIENTE; «Todos» | Todos | `estatus_entrega_dossier` (igualdad exacta) |
| Buscar | Texto (marcador «ID HC1, sistema, subproyecto, responsable…») | — | vacío | Contiene, sin distinguir mayúsculas, en `id_hc1`, `sistema`, `subproyecto`, `rspa`, `etapa`, `responsable` (`qmatch`) |
| Limpiar | Botón | — | — | Borra todos los filtros de la pestaña, incluido el de estatus por clic (`clearF`) |

Filtros que se activan con clic en esta pestaña:

- **Estatus (clave `k`) + Módulo**: clic en una celda de la matriz «Estatus de HC1» (`stmPick`). Fija a la vez el módulo de la fila y el estatus de la columna; clic en la misma celda lo quita. En la fila TOTALES fija solo el estatus (módulo «Todos»). Estatus posibles: `ent` (Entregados), `arrsin` (Arrancados sin HC1), `noarr` (No arrancados).
- **Subproyecto**: clic en una barra de «HC1 por subproyecto» (alterna).
- **Módulo**: clic en un anillo de «Avance por módulo» (alterna).

A qué afecta: matriz (salvo que la matriz ignora Módulo y Estatus para mostrar siempre todos los módulos, `stmBase`), todas las gráficas y la tabla. Excepción: «Avance por módulo» solo respeta el filtro Etapa.

##### Pestaña «Estatus AC1» (`rowsAC1`)

| Nombre visible | Tipo | Opciones | Campo |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en AC1; «Todos» | `mod` |
| Subproyecto | Lista dependiente del módulo | Distintos de `subpry`; «Todos» | `subpry` |
| Etapa | Lista | Distintos de `etapa` en AC1; «Todas» | `etapa` |
| Estado arranque | Lista | Distintos (no vacíos) de `estado_arranque`; «Todos» | `estado_arranque` |
| Estatus AC1 | Lista | Distintos de `estatus`; «Todos» | `estatus` |
| Buscar | Texto («Subsistema, ID certificado, RSPA…») | — | `subsistema`, `id_certificado`, `rspa`, `etapa`, `subpry` |
| Limpiar | Botón | — | Borra todo |

Por clic: celda de la matriz «Estatus de AC1» (módulo + estatus: `cer` Cerrados, `penarr` Abiertos arrancados, `pennoall` Abiertos no arrancados); barra de «AC1 por subproyecto» (Subproyecto); anillo de «Avance por módulo» (Módulo).

##### Pestaña «Estatus Dossieres» (`rowsDOS`; trabaja sobre HC1)

| Nombre visible | Tipo | Opciones | Campo |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en HC1; «Todos» | `mod` |
| Subproyecto | Lista dependiente del módulo | Distintos de `subproyecto`; «Todos» | `subproyecto` |
| Etapa | Lista | Distintos de `etapa`; «Todas» | `etapa` |
| Estado arranque | Lista | ARRANCADO, NO ARRANCADO; «Todos» | `e_arranque` |
| Estatus dossier | Lista | ENTREGADO, ENVIADO, DEVUELTO, PENDIENTE; «Todos» | `estatus_entrega_dossier` |
| Responsable | Lista | Distintos de `responsable`; «Todos» | `responsable` |
| Buscar | Texto («ID HC1, sistema, responsable, DataBook…») | — | `id_hc1`, `sistema`, `subproyecto`, `responsable`, `ruta_ecosearch`, `rspa` |
| Limpiar | Botón | — | Borra todo |

Por clic: celda de la matriz «Estatus de dossieres» (módulo + estatus: `env` En revisión, `ap` Aprobados CIT, `dev` Devueltos con comentarios, `arrpen` Sin enviar arrancados, `penno` Sin enviar no arrancados); segmento de la dona «Estatus de entrega» (alterna Estatus dossier y actualiza la lista); barra de «Estatus por módulo» (alterna Módulo).

##### Pestaña «Estatus Pendientes» y pestaña «Estatus Certificados» (`rowsPEN`, `rowsCER`; trabajan sobre HC1)

Cada una tiene, con estado independiente: Módulo, Subproyecto (dependiente), Etapa, Estado arranque (ARRANCADO / NO ARRANCADO), Buscar (marcador «ID HC1, sistema, subproyecto, responsable…»; busca en `id_hc1`, `sistema`, `subproyecto`, `rspa`, `etapa`, `responsable`) y botón Limpiar.

- La matriz de sumas de cada pestaña ignora el filtro Módulo (muestra todos los módulos); la gráfica lateral y la tabla sí lo respetan.
- Filtro por clic adicional: las fichas de resumen sobre la tabla (Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería en Pendientes; Eléctrica, Instrumentación, Tubería en Certificados). Clic en una deja en la tabla solo los HC1 con ese campo > 0; clic de nuevo lo quita (variables `PVK` / `CVK`). Este filtro NO se borra con «Limpiar» y también se aplica al CSV de esa tabla.

##### Pestaña «Comparativa semanal»

| Nombre visible | Tipo | Opciones | Inicial |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en HC1; «Todos» | Todos |
| Ventana | Lista | «7 días vs 7 días previos», «14 días vs 14 previos», «30 días vs 30 previos» | 7 |

No tiene botón Limpiar ni búsqueda. El módulo filtra tanto HC1 como AC1.

##### Etiquetas de filtros activos (`chips`, `unset`)

Bajo la barra de filtros de las pestañas HC1, AC1, Dossieres, Pendientes y Certificados sale una etiqueta por cada filtro activo: «Módulo: …», «Subproyecto: …», «Etapa: …», «Arranque: …», «Dossier: …» (Estatus dossier en HC1), «Estatus: …» (Estatus AC1 / Estatus dossier en esas pestañas), «Responsable: …», «Búsqueda: …», y «Estatus: <nombre>» para el estatus fijado por clic en la matriz (nombres: Entregados, Arrancados sin HC1, No arrancados, Cerrados, Abiertos arrancados, Abiertos no arrancados, Aprobados CIT, En revisión, Devueltos con comentarios, Sin enviar arrancados, Sin enviar no arrancados). Clic en una etiqueta («✕») quita ese filtro.

Código sin uso desde la interfaz (no hay nada que lo active): el filtro libre `x` (`setX`), y las claves de estatus `noent`, `exc`, `pend` (HC1), `penno`, `pen`, `venc` (AC1), `pen`, `entall` (Dossieres); también la función `kpis(view, list)` de tarjetas (fue reemplazada por las matrices).

#### Pestañas y vistas

Seis pestañas (`goTab`); al cambiar se dibuja solo la pestaña activa y la página sube al inicio. Pestaña inicial: «Estatus HC1».

| Pestaña | Contador que muestra | Contenido |
|---|---|---|
| 🏗️ Estatus HC1 | Total de HC1 (`H.length`) | Filtros, matriz de estatus, 5 gráficas, tabla «Registros HC1» |
| 📋 Estatus AC1 | Total de AC1 | Filtros, matriz, 8 gráficas, tabla «Registros AC1» |
| 📑 Estatus Dossieres | HC1 con `e_arranque = ARRANCADO` | Filtros, matriz, 7 gráficas, tabla «Dossieres» |
| 📌 Estatus Pendientes | Suma de `total_pend_abiertos` de todos los HC1 | Filtros, matriz de sumas, 1 gráfica, tabla «Pendientes abiertos del filtro» |
| 🧾 Estatus Certificados | Suma de `total_cert_pendientes` de todos los HC1 | Filtros, matriz de sumas, 1 gráfica, tabla «Certificados pendientes del filtro» |
| 📊 Comparativa semanal | (sin contador) | 2 filtros, 5 tarjetas, 2 gráficas, 10 listas de movimientos |

Los contadores de las pestañas son globales (no cambian con los filtros).

Debajo de todas las pestañas hay un botón que abre o cierra la sección «Cambios frente al corte anterior» (ver esa sección).

#### Cifras

##### Indicadores globales del encabezado (`renderGauges`; no cambian con los filtros)

Cada tarjeta tiene un medidor radial con el porcentaje (1 decimal) dentro.

| Nombre visible | Porcentaje del medidor | Valor grande | Texto secundario | Clic |
|---|---|---|---|---|
| HC1 entregados | HC1 con `e_entrega = ENTREGADO` ÷ total HC1 | «entregados / total» | «N pendientes de entrega» (total − entregados) | Va a la pestaña Estatus HC1 |
| AC1 cerrados | AC1 con `estatus = CERRADO` ÷ total AC1 | «cerrados / total» | «N AC1 pendientes» | Va a Estatus AC1 |
| Certificados pre/com cerrados | `DATA.cert.ok` ÷ `DATA.cert.req` | «ok / req» | «N certificados abiertos en SmartCompletions» (N = `req − ok`) | Va a Estatus AC1 |
| Pendientes abiertos | HC1 con `total_pend_abiertos > 0` ÷ total HC1 | Suma de `total_pend_abiertos` | «en N HC1 · M certificados pendientes» (N = HC1 con pendientes; M = suma de `total_cert_pendientes`) | Va a Estatus HC1 (no a Pendientes) |

##### Matrices de estatus por módulo (`stm`) — pestañas HC1, AC1 y Dossieres

Estructura común: una fila por módulo presente (etiqueta «M3» y debajo «ECU17049 · N», con N = registros del módulo) y una fila final «TOTALES» («N registros»). Columnas agrupadas bajo encabezados de grupo. Cada celda muestra el conteo y, debajo, el porcentaje sobre el total de la fila (1 decimal). Celdas en cero: atenuadas y sin clic. El fondo de la celda sube de intensidad con la cantidad (relativa al máximo de la columna entre módulos); la fila de totales no lleva ese fondo. Al pasar el cursor: «columna · módulo: valor». Base de la matriz: registros de la pestaña con todos los filtros salvo Módulo y Estatus-por-clic (`stmBase`). Clic en celda: filtra módulo + estatus (ver Filtros); la celda activa queda resaltada.

Texto bajo el título (igual en las tres): «Por módulo · clic en una celda para filtrar el tablero (clic de nuevo para quitar) · el color sube con la cantidad».

**«Estatus de HC1»** (`renderHC1`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Entregados | Entregados | `e_entrega = ENTREGADO` | Filtra |
| Por entregar | Arrancados | `e_arranque = ARRANCADO` y `e_entrega ≠ ENTREGADO` | Filtra |
| Por entregar | No arrancados | `e_arranque = NO ARRANCADO` | Filtra |
| Totales | Total HC1 | Todos los de la fila (sin porcentaje) | No |
| Totales | % entregado | Entregados ÷ total de la fila, redondeado a entero, con «a de b» | No |

**«Estatus de AC1»** (`renderAC1`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Cerrados | Cerrados | `estatus = CERRADO` | Filtra |
| Abiertos | Arrancados | `estatus ≠ CERRADO` y `estado_arranque = ARRANCADO` | Filtra |
| Abiertos | No arrancados | `estatus ≠ CERRADO` y `estado_arranque ≠ ARRANCADO` | Filtra |
| Totales | Total AC1 | Todos | No |
| Totales | % cerrado | Cerrados ÷ total, entero, «a de b» | No |

**«Estatus de dossieres»** (`renderDOS`)

| Grupo | Columna | Cálculo | Clic |
|---|---|---|---|
| Enviados a CIT | En revisión | `estatus_entrega_dossier = ENVIADO` | Filtra |
| Enviados a CIT | Aprobados | `estatus_entrega_dossier = ENTREGADO` | Filtra |
| Enviados a CIT | Dev. con coment. | `estatus_entrega_dossier = DEVUELTO` | Filtra |
| Sin enviar | Arrancados | `e_arranque = ARRANCADO` y dossier pendiente (`dosPen`) | Filtra |
| Sin enviar | No arrancados | `e_arranque ≠ ARRANCADO` y dossier pendiente | Filtra |
| Totales | Total | Todos | No |
| Totales | % cierre | Aprobados ÷ total, entero, «a de b» | No |

Aviso propio de este tablero: si ningún HC1 trae `estatus_entrega_dossier` ni `fecha_envio_cit`, al texto bajo el título de esta matriz se le añade, resaltado: « · la BD aún no trae estatus de dossier: todos se cuentan como sin enviar» (con los datos del corte leído, el aviso sale).

##### Matrices de sumas (`stmSum`) — pestañas Pendientes y Certificados

Misma forma (fila por módulo + «TOTALES · N HC1»), pero cada celda es la SUMA del campo en los HC1 de la fila y debajo dice «en N HC1» (N = HC1 con ese campo > 0). Base: filtros de la pestaña sin el de Módulo. Clic en una celda con valor abre la ventana de lista con los HC1 de ese módulo (o «Todos los módulos» en la fila de totales) que tienen el campo > 0, ordenados de mayor a menor por ese campo (`stmSumPick`).

**«Estatus de pendientes abiertos»** — «Pendientes tipo A y tipo B abiertos por módulo y disciplina (suma de los HC1 del filtro) · clic en una celda para ver los HC1»

| Grupo | Columna | Campo | Título de la lista al hacer clic |
|---|---|---|---|
| Por tipo | Tipo A | `pa` | «Pendientes tipo A · módulo» |
| Por tipo | Tipo B | `pb` | «Pendientes tipo B · módulo» |
| Por disciplina | Civil | `pdts_civil` | «Pendientes civil · módulo» |
| Por disciplina | Eléctrico | `pdts_elect` | «Pendientes eléctrico · módulo» |
| Por disciplina | Instrumentación | `pdts_instr` | «Pendientes instrumentación · módulo» |
| Por disciplina | Tubería | `pdts_tuber` | «Pendientes tubería · módulo» |
| Totales | Total | `total_pend_abiertos` | «Pendientes abiertos · módulo» |

**«Estatus de certificados pendientes»** — «Certificados pendientes por módulo y disciplina (suma de los HC1 del filtro) · clic en una celda para ver los HC1»

| Grupo | Columna | Campo | Título de la lista |
|---|---|---|---|
| Por disciplina | Eléctrica | `cert_electrica` | «Certificados eléctrica · módulo» |
| Por disciplina | Instrumentación | `cert_instr` | «Certificados instrumentación · módulo» |
| Por disciplina | Tubería | `cert_tuberia` | «Certificados tubería · módulo» |
| Totales | Total | `total_cert_pendientes` | «Certificados pendientes · módulo» |

##### Fichas de resumen sobre las tablas de Pendientes y Certificados (`renderPend`, `renderCert`)

Una ficha por campo cuya suma sea > 0 (sobre los HC1 del filtro con total > 0): número = suma del campo; etiqueta = Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería (Pendientes) / Eléctrica, Instrumentación, Tubería (Certificados). Clic: filtra la tabla a los HC1 con ese campo > 0 (alterna).

##### Tarjetas de la Comparativa (`renderCMP`)

Cinco tarjetas; el valor es el número de registros cuya fecha cae en la ventana actual; debajo «▲ +d vs p anterior (+x%)» (d = actual − anterior; el porcentaje solo si anterior > 0, redondeado a entero; verde si sube, rojo si baja, «=» si igual). Clic: abre la lista «<nombre> · ventana actual».

| Nombre visible | Registros | Fecha que se mira | Condición extra |
|---|---|---|---|
| HC1 cerrados en SC | HC1 | `firma_ops` | — |
| AC1 cerrados SC | AC1 | `fecha_cierre_sc` | — |
| Dossieres enviados CIT | HC1 | `fecha_envio_cit` | — |
| Dossieres aprobados CIT | HC1 | `fecha_aprob_cit` | — |
| Dossieres devueltos | HC1 | `fecha_envio_cit` | `estatus_entrega_dossier = DEVUELTO` |

Ventanas (w = 7, 14 o 30 días): actual = fechas > (hoy − w) y ≤ hoy; anterior = fechas > (hoy − 2w) y ≤ (hoy − w). Rótulo sobre la gráfica: «Actual: AAAA-MM-DD → AAAA-MM-DD · Anterior: AAAA-MM-DD → AAAA-MM-DD».

#### Gráficas

Todas con ApexCharts. Comportamientos que da la librería por defecto y el código no desactiva: tooltip al pasar el cursor y leyenda en la que un clic oculta/muestra la serie. Toda gráfica se redibuja con los filtros de su pestaña.

##### Pestaña Estatus HC1 (`renderHC1`)

1. **«HC1 por subproyecto»** — «Entregados vs por entregar · clic en una barra para filtrar el subproyecto» (`sideSub`). Barras horizontales apiladas, una por subproyecto del filtro, ordenadas por total descendente. Series: «Entregados» (`e_entrega = ENTREGADO`) y «Por entregar» (el resto). Etiqueta del eje: el subproyecto abreviado como «M3 · PAD 2» (`subLab`). Números dentro de las barras. Clic en una barra: alterna el filtro Subproyecto. Sin datos: «Sin registros».
2. **«Curva S · HC1 programado vs arrancado»** — «Acumulado por fecha. Arrastre para hacer zoom · la línea magenta marca hoy» (`sCurve`, `cum`). Área escalonada acumulada por fecha. Series: «Programado (F. prog. HC1)» (acumulado de `f_prog_hc1`) y «Arrancado (F. arranque)» (acumulado de `f_arranque`); solo fechas válidas. Eje X de fechas; línea vertical «HOY». Zoom arrastrando en X (el eje Y se reajusta); barra de herramientas con descargar, acercar, alejar, zoom por selección y restablecer. Tooltip con fecha «dd MMM yyyy».
3. **«Avance por módulo»** — «% de HC1 entregados · clic para filtrar» (`radialMods`). Anillos radiales, uno por módulo, con el % de entregados; etiqueta «M3 (N)»; al centro «Total» con el % global. Datos: TODOS los HC1 filtrados solo por Etapa. Clic en un anillo: alterna el filtro Módulo.
4. **«Programados vs arrancados por mes»** — «Últimos 18 meses y próximos 12 · clic en una barra para ver los registros» (`monthBars`). Columnas agrupadas por mes (desde 18 meses antes hasta 12 después del mes de hoy). Series: «Programados» (mes de `f_prog_hc1`) y «Arrancados» (mes de `f_arranque`). Etiquetas «ene-26»; marca «HOY» en el mes actual. Clic en una columna: abre la lista «<serie> · <mes>».
5. **«Etapas · arrancado vs no arrancado»** — «Top 15 etapas por cantidad de HC1 · clic para ver detalle». Barras horizontales apiladas de las 15 etapas con más HC1 (etapa vacía = «(sin etapa)»). Series: «Arrancado» (`e_arranque = ARRANCADO`) y «No arrancado» (cualquier otro valor). Clic: abre la lista «<etapa> · Arrancados» o «<etapa> · No arrancados».

##### Pestaña Estatus AC1 (`renderAC1`)

1. **«AC1 por subproyecto»** — «Cerrados vs abiertos · clic en una barra para filtrar el subproyecto» (`sideSub` con `subpry`). Series «Cerrados» / «Abiertos». Clic: alterna Subproyecto.
2. **«Curva S · AC1 programado vs cerrado en SC»** — «Fecha programada vs fecha de cierre en SmartCompletions». Series «Programado» (`fecha_programada`) y «Cerrado en SC» (`fecha_cierre_sc`). Mismas interacciones que la curva S de HC1.
3. **«Avance por módulo»** — «% de AC1 cerrados · clic para filtrar». Anillos por módulo con % de `estatus = CERRADO`; datos: todos los AC1 filtrados solo por Etapa. Clic: alterna Módulo.
4. **«Vencimiento AC1»** — «Cerrados, a tiempo y vencidos». Dona por valor de `vencimiento_ac1` (vacío = «(sin dato)»), de mayor a menor; total al centro con rótulo «AC1». Color: contiene «VENC» rojo, «TIEMPO» cian, «CERR» verde, otro gris. Clic en un segmento: abre la lista «Vencimiento AC1 · <valor>».
5. **«Etapas con AC1 pendientes»** — «Top 12 · clic para ver detalle». Barras horizontales apiladas de las 12 etapas con más AC1 no cerrados. Series «Arrancado» / «No arrancado» (según `estado_arranque`). Clic: lista «AC1 pendientes · <etapa> · arrancado|no arrancado». Sin datos: «Sin AC1 pendientes».
6. **«AC1 pendientes vs fecha programada»** — «Días frente a la fecha programada (negativo = atrasado) · clic para abrir». Barras horizontales de los 14 AC1 no cerrados con `fecha_programada` válida más atrasados (valor = días que faltan para la fecha programada; negativo = atraso; orden ascendente). Color: < 0 rojo, 0–30 amarillo, > 30 cian. Etiqueta de barra «N d atraso» / «en N d»; tooltip «N días de atraso» / «faltan N días». Rótulo: «etapa · subsistema» (o ID certificado) recortado a 34 caracteres. Clic: abre la ficha del AC1. Sin datos: «Sin AC1 pendientes con fecha programada».
7. **«Cierres por mes»** — «Programados vs cerrados en SC» (`monthBars`, 18 meses atrás y 6 adelante). Series «Programados» (`fecha_programada`) y «Cerrados en SC» (`fecha_cierre_sc`). Clic: lista «<serie> · <mes>».
8. **«Matriz módulo × estado»** — «Arranque y estatus del AC1». Mapa de calor: filas = módulos; columnas = «Cerrado» (`estatus = CERRADO`), «Pend. arrancado» (no cerrado y ARRANCADO), «Pend. no arrancado» (no cerrado y NO ARRANCADO), «AC1 no existe» (`estado_arranque = 'AC1 NO EXISTE'`). Número en cada celda; color por rangos 0 / 1–20 / 21–100 / > 100. Clic en celda: lista «<módulo> · <columna>».

##### Pestaña Estatus Dossieres (`renderDOS`)

1. **«Responsables × estatus»** — «Top 12 responsables · clic en una celda para ver los dossieres». Mapa de calor: filas = los 12 responsables con más HC1 en el filtro (vacío = «(sin responsable)»; nombre recortado a 24 caracteres); columnas «Aprobado», «Enviado», «Devuelto», «Pendiente». Rangos de color 0 / 1–5 / 6–20 / > 20. Clic: lista «<responsable> · <columna>».
2. **«Avance del dossier»** — «Cuántos de los HC1 del filtro llegaron a cada paso · % sobre el total · clic para ver la lista». Embudo en barras horizontales (escala 0–100 %, con pista de fondo), 4 pasos: «HC1 arrancados» (`e_arranque = ARRANCADO`), «HC1 entregados» (`e_entrega = ENTREGADO`), «Enviados a CIT» (`fecha_envio_cit` válida, o estatus ENVIADO, ENTREGADO o DEVUELTO), «Aprobados CIT» (estatus ENTREGADO). Valor = % sobre el total de HC1 del filtro; etiqueta «n de N · x%»; tooltip «n HC1 · x% del total». Clic: lista con el nombre del paso.
3. **«Estatus de entrega»** — «Clic en un segmento para filtrar». Dona con los segmentos que tengan valor: «Aprobado CIT» (ENTREGADO), «Enviado CIT» (ENVIADO), «Devuelto» (DEVUELTO), «Pendiente» (dossier pendiente según `dosPen`: PENDIENTE, EN PROCESO o vacío). Total al centro, rótulo «Dossieres». Clic: alterna el filtro Estatus dossier.
4. **«Antigüedad de pendientes»** — «Días desde el arranque sin dossier enviado». Columnas por rango de días desde `f_arranque` de los HC1 arrancados con dossier pendiente y fecha de arranque válida: «0-30 d», «31-90 d», «91-180 d», «181-365 d», «> 1 año» (≥ 366). Número sobre cada columna. Clic: lista «Pendientes de envío · <rango> desde el arranque», de más antiguo a más reciente.
5. **«Curva · enviados vs aprobados CIT»** — «Acumulado por fecha» (`sCurve`). Series «Enviados a CIT» (`fecha_envio_cit`) y «Aprobados CIT» (`fecha_aprob_cit`). Zoom y marca «HOY» como las otras curvas.
6. **«Enviados vs aprobados por mes»** — «Últimos 12 meses» (`monthBars`, 12 atrás y 0 adelante). Series «Enviados CIT» y «Aprobados CIT». Clic: lista «<serie> · <mes>».
7. **«Estatus por módulo»** — «Clic para filtrar por módulo». Barras horizontales apiladas al 100 %, una por módulo («M3 (N)»). Series «Aprobado», «Enviado», «Devuelto», «Pendiente» (este último con `dosPen`). Porcentaje dentro del tramo si es ≥ 6 %. Clic: alterna el filtro Módulo.

##### Pestaña Estatus Pendientes

1. **«Pendientes por responsable de cierre»** — «Top 10 · tipo A y tipo B abiertos · clic para ver los HC1» (`sidePenResp`). Barras horizontales apiladas de los 10 responsables (posición 5 de cada elemento de `pl`; vacío = «(sin responsable)») con más pendientes en los HC1 del filtro. Series «Tipo A» y «Tipo B» (posición 2 de `pl`). Clic: lista «Pendientes de <responsable>» con los HC1 que tienen pendientes de ese responsable. Sin datos: «Sin pendientes abiertos en el filtro».

##### Pestaña Estatus Certificados

1. **«Certificados pendientes por etapa»** — «Top 10 etapas · por disciplina · clic para ver los HC1» (`sideCerEtapa`). Barras horizontales apiladas de las 10 etapas con más certificados pendientes (solo HC1 con `total_cert_pendientes > 0`). Series «Eléctrica» (`cert_electrica`), «Instrumentación» (`cert_instr`), «Tubería» (`cert_tuberia`). Número dentro del tramo si es ≥ 8. Clic: lista «Certificados pendientes · <etapa>», de mayor a menor. Sin datos: «Sin certificados pendientes en el filtro».

##### Pestaña Comparativa semanal (`renderCMP`)

1. **«Ventana actual vs anterior»** — rótulo con las fechas de ambas ventanas. Barras horizontales agrupadas, 5 categorías (las de las tarjetas), series «Anterior» y «Actual», con el número al final de la barra. Clic: lista «<categoría> · ventana anterior|actual».
2. **«Tendencia · últimas 10 ventanas»** — «Movimientos por ventana (la última es la actual)». Líneas con marcadores, una serie por categoría; 10 ventanas consecutivas del tamaño elegido que terminan en hoy, hoy − w, …; eje X = fin de ventana «mm-dd», título de eje «Fin de ventana (mm-dd)». Sin clic.

#### Tablas

##### Tablas principales con orden y «ver más» (`table`, `tableHTML`, `sorted`, `sortBy`)

Comunes a las tres: sin orden inicial (orden de los datos); clic en un encabezado ordena ascendente y otro clic invierte (flecha ▲/▼; números como número, textos alfabético); muestra 300 filas y un botón «Ver N más» que añade 500 cada vez; línea informativa «N registros · mostrando 300 · clic en un encabezado para ordenar · clic en una fila para ver el detalle»; celda vacía = «-»; valor completo al pasar el cursor; clic en fila abre la ficha; botón «⬇ Exportar CSV». Sin registros: «Sin registros». No tienen fila de totales.

| Tabla (título de sección) | Columnas |
|---|---|
| «Registros HC1» | Mód. · Subproyecto · Etapa · Sistema · ID HC1 · Arranque (etiqueta) · Entrega HC1 (etiqueta) · Cert. pend. (`total_cert_pendientes`) · Pdtes (`total_pend_abiertos`) · F. prog. HC1 (`f_prog_hc1`) · F. cierre SC (`firma_ops`) |
| «Registros AC1» | Mód. · Subproyecto (`subpry`) · Etapa · Subsistema · ID certificado · Arranque · Estatus · Vencimiento · REQ · CER · % cert (`cer×100÷req`, 1 decimal, si `req > 0`) · F. programada · F. cierre SC |
| «Dossieres» | Mód. · Subproyecto · Etapa · ID HC1 · Arranque · Estatus dossier · Estatus SDX (`estatus_gd_dossier`) · Envío (`pendiente_envio`) · F. envío CIT · F. aprob. CIT · Días sin enviar (días desde `f_arranque`, solo si arrancado y dossier pendiente) · Responsable |

##### «Pendientes abiertos del filtro» (`renderPend`)

- Filas: HC1 del filtro con `total_pend_abiertos > 0` (más el filtro de ficha de resumen), de mayor a menor total. Sin límite de filas, sin ordenar por encabezado.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Tipo A · Tipo B · Civil · Eléc. · Inst. · Tub. · Total. Los ceros se muestran «·».
- Fila final fija «TOTAL · N sistemas» con la suma de cada columna numérica (`totRow`).
- Línea informativa: «N sistemas con pendientes abiertos en el filtro actual · T pendientes» (+ « · disciplina seleccionada (clic de nuevo para quitar)» si hay ficha activa).
- Clic en fila: ficha del HC1. Vacío: «Sin pendientes abiertos en el filtro actual». Botón «⬇ Exportar CSV».

##### «Certificados pendientes del filtro» (`renderCert`)

- Filas: HC1 del filtro con `total_cert_pendientes > 0`, de mayor a menor.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Eléc. · Inst. · Tub. · Total. Fila «TOTAL · N sistemas» con sumas.
- Línea: «N sistemas con certificados pendientes en el filtro actual · T certificados».
- Clic en fila: ficha del HC1. Vacío: «Sin certificados pendientes en el filtro actual». Botón «⬇ Exportar CSV».

##### Listas de movimientos de la Comparativa (`renderCMP`)

Dos bloques, «Movimientos de la ventana actual» y «Movimientos de la ventana anterior», cada uno con 5 cajas (una por categoría) con el nombre y el conteo. Cada caja lista hasta 40 registros, del más reciente al más antiguo: en negrita el ID HC1 (o sistema) / subsistema (o ID certificado para AC1) y debajo «fecha · módulo · etapa». Clic en un renglón: ficha. Vacío: «sin movimientos».

##### Tabla de la ventana de lista y tabla de cambios

Ver «Detalles y ventanas emergentes» y «Comparación con el corte anterior».

#### Detalles y ventanas emergentes

Hay dos ventanas; la de detalle se abre por encima de la de lista. Se cierran con «×», con clic en el fondo (cierra ambas) o con Esc (cierra primero el detalle, luego la lista).

##### Ventana de lista (`openList`)

- La abren: clic en gráficas (columnas por mes, etapas, dona de vencimiento, mapas de calor, embudo, antigüedad, responsables, etapas de certificados, comparativa), celdas de las matrices de sumas, tarjetas de la Comparativa y fichas de movimientos de «Cambios frente al corte anterior».
- Muestra: título, «N registros · clic en una fila para ver el detalle» y una tabla con las mismas columnas de la tabla principal según el tipo (HC1, AC1 o Dossieres), hasta 1.000 filas, en el orden en que se le pasan.
- Clic en una fila: abre la ficha de detalle encima.
- Nota del código: los encabezados de esta tabla llaman al mismo ordenamiento de la tabla principal (`sortBy`), que reordena la tabla de la pestaña, no la lista abierta.

##### Ficha de HC1 (`openDet('hc1')`)

La abren: fila de «Registros HC1», «Dossieres», «Pendientes abiertos del filtro», «Certificados pendientes del filtro», filas de la ventana de lista y renglones de la Comparativa.

- Título «🏗️ HC1 · <ID HC1>» (o RSPA si no hay ID). Subtítulo «módulo · subproyecto · sistema». Etiquetas: Arranque, Entrega HC1, Dossier.
- **Línea de tiempo** de 5 pasos con su fecha (paso marcado si hay fecha válida, «—» si no): Programado HC1 (`f_prog_hc1`), Arranque (`f_arranque`), Firma OPS (`firma_ops`), Envío a CIT (`fecha_envio_cit`), Aprobación CIT (`fecha_aprob_cit`).
- **Identificación**: Proyecto, Subproyecto, Etapa, Sistema, RSPA, ID HC1, SCADA pozos / eléctrico.
- **Estado**: Arranque*, Entrega HC1*, SmartCompletions (`e_smart_c`), Vigencia HC1, Estatus entrega dossier*, Estatus dossier en SDX, Pendiente envío dossier, Plan de entrega M4 / M5, Responsable.
- **Certificados pendientes**: Eléctrica, Instrumentación, Tubería, Total certificados*.
- **Pendientes abiertos**: Tipo A*, Tipo B*, Civil, Eléctrico, Instrumentación, Tubería, Total abiertos*.
- **Exclusiones y comentarios**: Con exclusiones, Exclusión 1 a 5, Comentarios HC1, Observaciones CIT, Comentarios dossier, Ruta EcoSearch / DataBook SDX, Semanal HC1.
- **Detalle de pendientes abiertos (N · tipo A x · tipo B y)** — solo si el HC1 trae `pl`: tabla con ID, Tipo (A / B), Disciplina (ELEC → Eléctrica, INST → Instrumentación, CIVIL → Civil, MECH-EST → Tubería, MECH → Mecánica), Descripción, Responsable, F. programada (con etiqueta «VENCIDO» si la marca de vencido es 1).
- (*) campos resaltados. Valores vacíos o 0 se muestran «—».

##### Ficha de AC1 (`openDet('ac1')`)

La abren: fila de «Registros AC1», barra de «AC1 pendientes vs fecha programada», filas de listas de AC1 y renglones de la Comparativa.

- Título «📋 AC1 · <ID certificado>» (o subsistema). Subtítulo «módulo · subproyecto · subsistema». Etiquetas: Arranque, Estatus, Vencimiento.
- **Avance de certificación**: «cer de req certificados», porcentaje (`cer×100÷req`, 1 decimal; «-» si `req` es 0) y barra de progreso.
- **Identificación**: Proyecto, Subproyecto, Etapa, Subsistema, RSPA, ID certificado.
- **Estado y avance**: Estado arranque*, Estatus AC1*, Estado AC1 en SC, Vencimiento AC1, Fecha programada, Fecha cierre en SC, Requeridos, Certificados, Avance semanal.
- **Observaciones**: Observaciones.

##### Lista de registros que ya no están (`openMv`, tipos «HC1 que ya no están» / «AC1 que ya no están»)

Usa la ventana de lista con subtítulo «N registros del corte anterior que no aparecen en el actual (anulados, reemplazados o reasignados)». Columnas HC1: Mód., ID HC1, Sistema, Arranque, Entrega. Columnas AC1: Mód., ID certificado, Subsistema, Arranque, Estatus. Las filas no abren ficha.

#### Comparación con el corte anterior

Sección global, oculta al cargar. Botón «📊 Ver cambios frente al corte anterior» / «✕ Ocultar cambios frente al corte anterior» (`toggleCC`); al abrir, la página se desplaza a la sección. Se calcula al cargar (`renderChanges`) con `PREV` contra `DATA`; no cambia con los filtros.

- Rótulo: «dd/mm/aaaa → dd/mm/aaaa · totales generales (no cambian con los filtros)» (fecha de `PREV.fecha` → `DATA.today`).

**Tabla** con columnas: Indicador · <fecha anterior> · <fecha actual> · Variación. La variación es «=» si no hay cambio, «▲ +n» o «▼ −n» (en puntos «pp» para los porcentajes); verde si el cambio es favorable y rojo si no.

| Indicador | Anterior | Actual | Favorable si |
|---|---|---|---|
| HC1 registrados (fila resaltada) | `PREV.hc1.length` | total HC1 | sube |
| HC1 entregados | `ent = ENTREGADO` | `e_entrega = ENTREGADO` | sube |
| HC1 arrancados | `arr = ARRANCADO` | `e_arranque = ARRANCADO` | sube |
| % HC1 entregados | entregados ÷ registrados | ídem | sube |
| AC1 registrados (resaltada) | `PREV.ac1.length` | total AC1 | sube |
| AC1 cerrados | `est = CERRADO` | `estatus = CERRADO` | sube |
| % AC1 cerrados | cerrados ÷ registrados | ídem | sube |
| Dossieres enviados a CIT (resaltada) † | con `env` | con `fecha_envio_cit` | sube |
| Dossieres aprobados CIT † | `dos = ENTREGADO` | estatus ENTREGADO | sube |
| Dossieres devueltos † | `dos = DEVUELTO` | estatus DEVUELTO | baja |
| Pendientes abiertos (resaltada) | suma de `pen` | suma de `total_pend_abiertos` | baja |
| Certificados pendientes (en HC1) | suma de `cer` | suma de `total_cert_pendientes` | baja |
| Certificados pre/com cerrados (resaltada) ‡ | `PREV.cert.ok` | `DATA.cert.ok` | sube |

† Solo si algún HC1 actual tiene `estatus_entrega_dossier` o algún HC1 anterior tiene `dos`; con los datos del corte leído ninguno lo tiene, así que estas filas y fichas no salen. ‡ Solo si existen `PREV.cert` y `DATA.cert`; en este tablero existen, así que la fila sí sale.

**Fichas de movimientos** (número + rótulo; clic abre la lista si hay registros; `openMv`):

| Rótulo | Qué cuenta |
|---|---|
| HC1 entregados en el periodo | HC1 emparejados que antes no estaban ENTREGADO y ahora sí |
| HC1 arrancados en el periodo | Antes no ARRANCADO, ahora ARRANCADO |
| AC1 cerrados en el periodo | AC1 emparejados antes no CERRADO, ahora CERRADO |
| Dossieres aprobados CIT en el periodo † | Antes sin `apr`, ahora con `fecha_aprob_cit` |
| Dossieres enviados a CIT en el periodo † | Antes sin `env`, ahora con `fecha_envio_cit` |
| Pasaron de cerrado / entregado a pendiente | HC1 antes ENTREGADO y ahora no + AC1 antes CERRADO y ahora no (la lista muestra los HC1 si hay alguno; si no, los AC1) |
| HC1 nuevos / AC1 nuevos | Registros actuales sin pareja en el corte anterior |
| HC1 que ya no están / AC1 que ya no están | Registros del corte anterior sin pareja en el actual (lista especial, ver arriba) |

**Emparejamiento entre cortes** (`pair`): primero por módulo + ID cuando el ID tiene forma `CERT-número`; los que queden, por módulo + código extraído del nombre del sistema/subsistema (patrón `XX-00-000` con sufijo opcional `-00-00`; si no hay patrón, el nombre en mayúsculas con espacios normalizados). Cada registro anterior se usa una sola vez.

#### Exportar y otros

- **CSV de las tablas principales** (`csv`): todas las filas del filtro (no solo las visibles), en el orden actual de la tabla; columnas y encabezados iguales a la tabla; separador «;», valores entre comillas, con BOM UTF-8. Nombre: `dossieres_hc1_AAAA-MM-DD.csv`, `dossieres_ac1_…`, `dossieres_dos_…` (fecha = `DATA.today`).
- **CSV de pendientes** (`csvPend`): `pendientes_abiertos_AAAA-MM-DD.csv`; encabezados con el nombre interno de los campos (`mod;sistema;id_hc1;etapa;e_arranque;e_entrega;pa;pb;pdts_civil;pdts_elect;pdts_instr;pdts_tuber;total_pend_abiertos`); respeta filtros y ficha de resumen activa.
- **CSV de certificados** (`csvCert`): `certificados_pendientes_AAAA-MM-DD.csv`; campos `mod;sistema;id_hc1;etapa;e_arranque;e_entrega;cert_electrica;cert_instr;cert_tuberia;total_cert_pendientes`.
- Descarga de imagen/datos de las curvas S desde su barra de herramientas (función de la librería).
- No hay exportación a Excel ni botón de imprimir.
- Enlaces a otros tableros: solo «Volver al tablero principal» (`../../../index.html`), en el título y como botón flotante.
- Teclado: Esc cierra la ventana de detalle y, si no está abierta, la de lista.
- Guardado en el navegador: nada propio; solo el modo día/noche de `tema.js` (`cse.tema`).
- Textos de ayuda: los subtítulos de cada gráfica citados arriba y el pie de página («clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas»).

#### Reglas de cálculo

- **Fecha de referencia**: `DATA.today` a medianoche local. Días transcurridos = redondeo de (hoy − fecha) en días (`dd`). Una fecha es válida solo con formato `AAAA-MM-DD` (`isD`).
- **HC1 entregado**: `e_entrega = 'ENTREGADO'` (`hcEnt`). **Arrancado sin HC1**: `e_arranque = 'ARRANCADO'` y no entregado (`hcArrSin`). **No arrancado**: `e_arranque = 'NO ARRANCADO'` (`hcNoArr`).
- **AC1 cerrado**: `estatus = 'CERRADO'` (`acCer`). **Pendiente arrancado**: no cerrado y `estado_arranque = 'ARRANCADO'` (`acPenArr`). **Pendiente no arrancado**: no cerrado y `estado_arranque = 'NO ARRANCADO'` (`acPenNo`); en la matriz se usa la variante «no cerrado y distinto de ARRANCADO».
- **Dossier**: aprobado = `estatus_entrega_dossier = 'ENTREGADO'` (`dosAp`); enviado/en revisión = `'ENVIADO'` (`dosEnv`); devuelto = `'DEVUELTO'` (`dosDev`); pendiente = `'PENDIENTE'`, `'EN PROCESO'` o vacío (`dosPen`).
- **Etiquetas de estado**: Arranque — ARRANCADO verde, NO ARRANCADO amarillo, otro valor rojo, vacío «-» (`bArr`). Estatus/Entrega — CERRADO o ENTREGADO verde, PENDIENTE o NO ENTREGADO amarillo, otro neutro (`bEst`). Dossier — ENTREGADO se muestra «APROBADO CIT» (verde), ENVIADO «ENVIADO CIT» (cian), DEVUELTO «DEVUELTO» (rojo), PENDIENTE «PENDIENTE» (amarillo), otro valor tal cual (violeta) (`bDos`). Vencimiento — contiene «VENC» rojo, contiene «TIEMPO» cian, otro verde (`bVen`).
- **Módulo → proyecto**: M3 = ECU17049, M4 = ECU21212, M5 = ECU24091 (`PROY`, `SUBMOD`; el mapa incluye M5 aunque este corte solo trae M3 y M4). Subproyecto abreviado: «ECUxxxxx_nn - NOMBRE» → «Mx · NOMBRE» (`subLab`).
- **Disciplinas de pendientes** (`pl`): ELEC Eléctrica, INST Instrumentación, CIVIL Civil, MECH-EST Tubería, MECH Mecánica.
- **% cert AC1**: `cer × 100 ÷ req` con 1 decimal, solo si `req > 0` (`cellV`).
- **Días sin enviar**: días desde `f_arranque`, solo para HC1 arrancados con dossier pendiente (`cellV`).
- **Rangos de antigüedad de pendientes de envío**: 0–30, 31–90, 91–180, 181–365, ≥ 366 días.
- **AC1 pendientes vs fecha programada**: < 0 días rojo (atraso), 0 a 30 amarillo, > 30 cian; se muestran los 14 más atrasados.
- **Rangos de color de mapas de calor**: módulo × estado 0 / 1–20 / 21–100 / > 100; responsables × estatus 0 / 1–5 / 6–20 / > 20.
- **Topes**: 15 etapas (HC1), 12 etapas (AC1 pendientes), 12 responsables (dossieres), 10 responsables (pendientes), 10 etapas (certificados), 40 renglones por caja de movimientos, 1.000 filas en la ventana de lista, 300 + 500 en tablas principales.
- **Meses de las gráficas mensuales**: HC1 18 atrás / 12 adelante; AC1 18 / 6; Dossieres 12 / 0. El mes se toma de los primeros 7 caracteres de la fecha.
- **Ventanas de la Comparativa**: fecha > inicio y ≤ fin (`inWin`); tendencia con 10 ventanas.
- **Formato de números**: miles con formato `es-CO`; porcentajes con 1 decimal (`f1`), salvo «% entregado / % cerrado / % cierre» de las matrices, que van en entero.

#### Diferencias frente al tablero de Exteriores (10)

Resultado de comparar los dos HTML línea a línea (`diff`): solo difieren 11 bloques. Todo lo demás (estilos, filtros, pestañas, matrices, gráficas, tablas, ventanas, comparación, CSV y reglas) es idéntico carácter a carácter.

| # | Dónde | Exteriores (10) | Facilidades (11) |
|---|---|---|---|
| 1 | Título de la pestaña del navegador | «Control de Dossieres AC1 / HC1 · CSE» | «Control de Dossieres AC1 / HC1 · Facilidades CSE» |
| 2 | Título de la página | «CONTROL DE DOSSIERES · CAÑO SUR ESTE» | «CONTROL DE DOSSIERES · FACILIDADES Y ESTACIONES» |
| 3 | Subtítulo | «HC1 RSPA-Arranque · AC1 Subsistemas · Dossieres CIT · Módulos 3, 4 y 5» | «HC1 por sistema · AC1 por subsistema · Certificados y pendientes SmartCompletions · Estación Centauros EP1 · PAD MITO 2 · PAD 3 · PAD 2» |
| 4 | Fuente | «Fuente: BD GENERAL · CSE · PAD2 y Exteriores (oficial)» | «Fuente: BD GENERAL · CSE · PAD2 y Facilidades» |
| 5 | Tercer indicador global (`renderGauges`) | «Dossieres aprobados CIT»: aprobados ÷ HC1 arrancados; «aprobados / arrancados»; «sobre HC1 arrancados · N devueltos»; clic va a Estatus Dossieres | «Certificados pre/com cerrados»: `DATA.cert.ok ÷ DATA.cert.req`; «ok / req»; «N certificados abiertos en SmartCompletions»; clic va a Estatus AC1 |
| 6 | Pie de página | «… · Caño Sur Este · v3 · clic en gráficos…» | «… · Facilidades y Estaciones · Caño Sur Este · clic en gráficos…» (sin «v3») |
| 7 | Datos embebidos (`DATA`, `PREV`) | 938 HC1, 1.095 AC1, sin `cert`; `PREV` del 2026-12-04 con `cert: null` | 119 HC1, 352 AC1, con `cert {req, ok}`; `PREV` del 2026-12-08 con `cert {req, ok}`; sin datos de estatus de dossier |
| 8 | Columnas de la tabla «Registros HC1» (`COLS.hc1`; también listas de HC1 en ventana y CSV de HC1) | … Entrega HC1 · **Dossier** · Pdtes · **F. arranque** · **Responsable** | … Entrega HC1 · **Cert. pend.** · Pdtes · **F. prog. HC1** · **F. cierre SC** (`firma_ops`) |
| 9 | Matriz «Estatus de dossieres» (`renderDOS`) | Sin aviso | Añade el aviso « · la BD aún no trae estatus de dossier: todos se cuentan como sin enviar» cuando ningún HC1 trae estatus ni fecha de envío |
| 10 | Dona «Estatus de entrega», segmento «Pendiente» | Cuenta solo `estatus_entrega_dossier = 'PENDIENTE'` | Cuenta con `dosPen` (PENDIENTE, EN PROCESO o vacío) |
| 11 | Primera categoría de la Comparativa (`renderCMP`: tarjeta, barras, tendencia y cajas de movimientos) | «HC1 arrancados», fecha `f_arranque` | «HC1 cerrados en SC», fecha `firma_ops` |

Consecuencias que no son cambios de código sino de datos:

- La fila «Certificados pre/com cerrados» de la tabla de cambios sale aquí (existen `PREV.cert` y `DATA.cert`) y no en Exteriores.
- Las filas y fichas de dossieres de «Cambios frente al corte anterior» no salen aquí mientras ningún HC1 (actual o anterior) traiga estatus de dossier.
- En la pestaña Estatus Dossieres, con los datos de este corte, todos los HC1 caen en «Sin enviar» y la dona muestra un único segmento «Pendiente».
- Solo hay módulos M3 y M4 (las matrices y los anillos muestran dos filas/anillos).


---

<!-- 12_ida.md -->
### Informe Ejecutivo · Incorporación de Activos (IDA)

Archivo original: `IDA/Ejecutable/Informe_Ejecutivo_IDA_CSE.html` (título de la pestaña del navegador: «Informe Ejecutivo IDA · Caño Sur Este (CSE)»). La copia recortada y el original son idénticos (este tablero no tiene constantes grandes).
Es un informe estático: se pinta una sola vez al cargar, sin filtros ni interacción propia. El código no tiene funciones salvo `timeChart` y `stepChart`; el resto es código suelto del script principal, que se cita por su comentario de bloque (`/* KPIs */`, `/* 1. Radial */`, etc.).

#### Datos

##### Constante embebida `DATA` (escrita a mano dentro del script, líneas 164–1635 del archivo)

| Clave | Líneas | Contenido | Campos usados |
|---|---|---|---|
| `meta` | 165–178 | Datos generales | `subtitulo`, `fuente`, `filtro`, `corte`, `filas`, `pesos` (`CAR`, `CAT`, `RBI`, `RCM`). `titulo` existe pero no se usa (el título está fijo en el HTML). |
| `global` | 179–203 | Avance global por disciplina | `CAR`, `CAT`, `RBI`, `RCM`: cada uno `total`, `avance`, `pct`; `IDA.pct`. |
| `porEstacion` | 204–225 | 2 estaciones | `estacion`, `equipos`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA` (porcentajes). `filas` no se usa. |
| `porProyecto` | 226–260 | 3 proyectos | `codigo`, `sistema`, `pozos`, `equipos`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA`. |
| `porPozo` | 261–1054 | 66 pozos/subproyectos | `pozo`, `estacion`, `codigo`, `equipos`, `fecha`, `CAR`, `CAT`, `RBI`, `RCM`, `IDA`. |
| `subactividades` | 1055–1184 | Pasos por disciplina: `CAR` (9 pasos, desde línea 1056), `CAT` (6, línea 1094), `RBI` (8, línea 1120), `RCM` (7, línea 1154) | `paso`, `pct`. |
| `timelines` | 1185–1634 | Series semanales por disciplina, 22 semanas (`S00`–`S21`) cada una: `CAR` (línea 1186), `RBI` (1298), `RCM` (1410), `CAT` (1522) | `semana`, `ejecutado`, `programado` (en `CAT` el programado es `null` en todas las semanas). |

Valores que trae hoy:

- `meta`: subtítulo «Caño Sur Este — CSE-POZOS + CSE-FAC»; fuente «Cuadro Control Avances IDA Andina Oriente 260507.xlsb (hoja DATABASE)»; filtro «Columna E (ESTACION / FACILIDADES) = CSE-POZOS, CSE-FAC»; corte «2026-06-05 13:43»; filas 66; pesos CAR 0,28 · CAT 0,16 · RBI 0,28 · RCM 0,28.
- `global`: CAR total 2657 / avance 732,6 / 27,57 %; CAT 8850,5 / 1268,5 / 14,33 %; RBI 398,5 / 15,1 / 3,8 %; RCM 2258,5 / 437,2 / 19,36 %; IDA 16,49 %.
- `porEstacion`: CSE-POZOS (1253 equipos; CAR 30,65; CAT 21,0; RBI 5,75; RCM 19,66; IDA 19,06) y CSE-FAC (1404 equipos; CAR 24,82; CAT 6,16; RBI 2,07; RCM 19,08; IDA 13,85).
- `porProyecto`: ECU21212 «ECU21212 CAÑO SUR ESTE M4» (61 pozos, 2463 equipos; CAR 26,89; CAT 14,04; RBI 3,9; RCM 18,26; IDA 15,98); ECU17049 «ECU17049 CAÑO SUR ESTE M3» (3 pozos, 184 equipos; CAR 33,51; CAT 0; RBI 0; RCM 29,67; IDA 17,7); ECU24091 «ECU24091 CAÑO SUR ESTE M5» (2 pozos, 10 equipos; CAR 87,5; CAT 100; RBI 50; RCM 100; IDA 83,57).
- `porPozo`: 66 filas (20 de CSE-POZOS y 46 de CSE-FAC; 61 de ECU21212, 3 de ECU17049, 2 de ECU24091), ya ordenadas en los datos de mayor a menor IDA. `fecha` vale «1970-01-01» en las 66.
- `subactividades` (paso → % avance):
  - CAR: Revisión de ingeniería / Matriz de certificación 41,3 · Presentación de propuesta de jerarquización 41,3 · Validación de jerarquía 35,4 · Plantilla de creación M1 (UT + EQUIPO + CLASES) 36,7 · Asignación de EID 30,8 · Levantamiento información 13,2 · Plantilla de creación M2 (Caracterización tecnica) 13,0 · Actualización atributos en SAP 10,8 · Cargue de información del entregable 7,5.
  - CAT: Busqueda, idfentificacion  y validación de listado de repuestos 14,5 · Búsqueda Referencias en la maestra de ECP ( SAP) 14,5 · Diligenciamiento plantilla FACI y cargue a CRM. 14,5 · Respuesta de Catalogación ECOPETROL 13,2 · Diligenciamiento plantilla asociación de repuesto BOM 13,1 · Seguimiento al cargue  de repuestos en  SAP y entregable 13,1.
  - RBI (los 8 pasos en 3,8): Revisión y análisis de información de ingeniería y construcción · Definición de lazos de corrosión o segmentación de equipos y tuberías · Analisis RBI Equipos y tuberías · Elaboración Plantilla RBI PRDs y listado de repuestos · Elaboración de Presentación de Resultados y Taller RBI · Consolidados de Plantillas de de riesgo, planes, informe y presentació · Plantilla de formato de planes, HR, TE · Aprobación y cargue de Entregables en Repositorios + Civil.
  - RCM: Análisis de Ingenieria y Contexto Operativo 24,0 · Análisis de criticidad y riesgos 24,0 · Elaboración de Listado Repuestos, Planes de Mtto, RAM 19,4 · Taller RCM Validación Planes de Mtto 17,3 · Taller RCM Validación plantillas  Repuestos 17,3 · Consolidación Plantillas Planes de Mantenimiento y RAM 17,3 · Validación de formatos de cargue en SAP (C&R, IPMP) 14,6.
- `timelines` (S00 → S21):
  - CAR ejecutado: 0, 114, 239, 339, 464, 611, 745, 879, 1013, 1193, 1193, 1193, 1193, 1193, 1193, 1193, 1338, 1493, 1613, 1763, 1924, 2174. Programado: 0, 138.5, 218, 250, 301, 365, 439, 522, 647, 794, 913, 1012, 1120, 1234, 1349, 1460, 1567, 1688, 1800, 1946, 2094, 2289.
  - RBI ejecutado: de 0 a 159,75. Programado: de 0 a 343,35. (Valores con decimales largos; tomarlos del archivo.)
  - RCM ejecutado: de 0 a 1584,9. Programado: de 0 a 1945,65. (Tomarlos del archivo.)
  - CAT ejecutado: 0, 170, 390, 711, 1284, 1989, 2290, 2672, 2767, 3054, 3392, 3811, 4358, 4904, 5248, 5606, 5606, 5606, 5606, 5606, 5606, 5606. Programado: sin dato.

##### Fuente y corte que muestra
Fuente: «Cuadro Control Avances IDA Andina Oriente 260507.xlsb (hoja DATABASE)». Corte: «2026-06-05 13:43».

##### Datos de fuera
- Biblioteca de gráficas **ApexCharts**, cargada desde `https://cdn.jsdelivr.net/npm/apexcharts` (sin versión fija). Sin conexión, las gráficas no se dibujan.
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).
- No hay `fetch`, APIs ni `localStorage` propio. No usa tipografías externas.

#### Encabezado

- Título fijo: «Informe Ejecutivo · Incorporación de Activos (IDA)».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo: «{meta.subtitulo} · {meta.fuente}».
- Recuadro de filtro (informativo, no es un control): «🔎 {meta.filtro} · {meta.filas} registros».
- «Corte: {meta.corte}».
- A la derecha, cifra grande «{global.IDA.pct con un decimal}%» y rótulo «Avance Final IDA».

#### Filtros

No tiene. (El recuadro «🔎 …» del encabezado solo describe el filtro con que se generaron los datos.)

#### Pestañas y vistas

No tiene. Es una sola página con seis secciones numeradas:
1. «📊 1 · Avance Global por Disciplina»
2. «🏭 2 · Avance por Estación (CSE-POZOS vs CSE-FAC)»
3. «🗂 3 · Avance por Proyecto (ECU)»
4. «📈 4 · Líneas de Tiempo · Ejecutado vs Programado (Caño Sur · ene–may 2026)» (texto fijo)
5. «🔍 5 · Detalle de Sub-actividades (identificación de cuellos de botella)»
6. «⛽ 6 · Avance por Pozo / Subproyecto»

#### Cifras

Ninguna tiene clic.

- **Avance Final IDA** (encabezado): `global.IDA.pct` con un decimal y «%».
- Cuatro tarjetas (bloque `/* KPIs */`), valor = `global.{disciplina}.pct` con dos decimales y «%»:
  1. **Caracterización** — texto «{global.CAR.total} equipos · peso {pesos.CAR}».
  2. **Catalogación** — texto «{global.CAT.total} repuestos · peso {pesos.CAT}».
  3. **Mantenimiento RBI** — texto «{global.RBI.total} equipos · peso {pesos.RBI}».
  4. **Mantenimiento RCM** — texto «{global.RCM.total} equipos · peso {pesos.RCM}».
  Los totales van como entero con separador de miles (`fmtN`); el peso tal cual (0.28, 0.16).

#### Gráficas

Todas con ApexCharts, con una configuración común (`APEX`): fondo transparente, barra de herramientas oculta, modo oscuro, tooltip oscuro. El código no desactiva ni personaliza las interacciones: tooltips, clic en la leyenda y demás comportamientos son los que la biblioteca trae por defecto (no se puede determinar más solo con el código del tablero). Ninguna gráfica filtra ni abre detalle.

1. **Nivel de Avance por Disciplina** (bloque `/* 1. Radial */`) — anillos radiales concéntricos, uno por disciplina: Caracterización, Catalogación, RBI, RCM, con `global.{disciplina}.pct`. Centro: rótulo «IDA» con `global.IDA.pct` (un decimal); valores con un decimal y «%». Leyenda abajo. Descripción: «Avance ponderado por cantidad de equipos / repuestos · filtro CSE-POZOS + CSE-FAC».
2. **Comparativo por Estación** (bloque `/* 2. Estación */`) — columnas agrupadas: eje X = estaciones (CSE-POZOS, CSE-FAC); cinco series por estación: Caracterización, Catalogación, RBI, RCM, IDA (valores redondeados a un decimal); eje Y de 0 a 100 con «%»; etiqueta de dato entera sobre cada columna; leyenda arriba a la derecha. Descripción: «% de avance de cada disciplina e IDA por estación».
3. **Caracterización (CAR)** — «Equipos acumulados» (`timeChart`, con programado).
4. **Catalogación (CAT)** — «Ítems/repuestos acumulados» (`timeChart`, sin programado).
5. **Mantenimiento · RBI** — «Equipos acumulados» (`timeChart`, con programado).
6. **Mantenimiento · RCM** — «Equipos acumulados» (`timeChart`, con programado).
   - Las cuatro son curvas de área suavizadas (curva S acumulada): eje X = semanas (`S00`…`S21`); serie «Ejecutado» (línea continua, con relleno degradado) y serie «Programado» (línea punteada) cuando aplica; sin etiquetas de dato ni marcadores; leyenda arriba a la derecha.
7. **Caracterización — Pasos**, 8. **Catalogación — Pasos**, 9. **RBI — Pasos**, 10. **RCM — Pasos** (`stepChart`) — barras horizontales: una barra por paso (en el orden de los datos) con su «% Avance» (un decimal); eje de 0 a 100 con «%»; etiqueta de dato entera con «%»; sin leyenda; alto de la gráfica = máximo entre 220 y 34 × número de pasos.

Colores por disciplina (`DISC_COLOR`, `C`): CAR #a78bfa, CAT #f7b955, RBI #ff6b6b, RCM #27d29c, IDA #46d3ff; en las curvas, Ejecutado #27d29c y Programado #6b779b.

#### Tablas

Ninguna se puede ordenar, buscar ni paginar, y las filas no tienen clic.

1. **Detalle y Contribución al IDA** (bloque `/* 1. Tabla disciplina */`) — «Contribución = Peso × % Avance de cada disciplina». Una fila por disciplina (Caracterización, Catalogación, RBI, RCM). Columnas: Disciplina, Total (`total`), Avance (`avance`), % Av (`pct`, dos decimales, con color de semáforo), Peso, Contrib. (`peso × pct`, dos decimales, «%»). Pie: «IDA FINAL», «—», «—», `global.IDA.pct` (dos decimales), «1.00», `global.IDA.pct`.
2. **Resumen por Estación** (bloque `/* 2. Estación */`) — una fila por estación. Columnas: Estación, Equipos, CAR, CAT, RBI, RCM (un decimal, «%»), IDA (un decimal, con color de semáforo). Sin totales.
3. **Detalle por Proyecto / Sistema** (bloque `/* 3. Proyecto */`) — «Módulos de Caño Sur Este incluidos en el filtro». Una fila por proyecto. Columnas: Código ECU, Sistema, Pozos, Equipos, CAR, CAT, RBI, RCM (un decimal), IDA (un decimal, con semáforo), Avance IDA (barra de progreso). Sin totales.
4. **Ranking de Pozos por Avance IDA** (bloque `/* 6. Pozos */`) — descripción fija «54 pozos · ordenados de mayor a menor avance IDA». Pinta todas las filas de `porPozo` (66) en el orden en que vienen; el código no ordena. Dentro de un recuadro con desplazamiento vertical (alto máximo 520 px). Columnas: Pozo, Estación, ECU, Equipos, Fecha RSPA (`fecha` o «—»), CAR, CAT, RBI, RCM (enteros, «%»), IDA (un decimal, con semáforo), Avance (barra de progreso). Sin totales.

#### Detalles y ventanas emergentes

No tiene.

#### Comparación con el corte anterior

No tiene. (Lo único comparativo son las curvas «Ejecutado vs Programado» de la sección 4.)

#### Exportar y otros

- No tiene exportación. Para imprimir hay una regla de estilo que conserva los colores de fondo (`@media print`); no hay botón de imprimir.
- Enlaces a otros tableros: «Volver al tablero principal» (`../../index.html`) en el encabezado y como botón flotante abajo a la derecha cuando el del encabezado sale de la pantalla.
- Atajos de teclado: no tiene.
- Guardado en el navegador: el tablero no guarda nada propio. El script compartido `tema.js` añade arriba un interruptor día/noche (☀/☾) y guarda la elección en `localStorage` con la clave `cse.tema` («dia»/«noche»); se sincroniza entre pestañas y se oculta al imprimir.
- Pie de página: «APPLUS+ Colombia · Aseguramiento Técnico Integral · Incorporación de Activos (IDA) · Fuente: {meta.fuente} · Corte {meta.corte}».

#### Reglas de cálculo

- **Semáforo de avance** (`cls`): porcentaje ≥ 70 → bueno (verde); ≥ 40 → advertencia (ámbar); menor → malo (rojo). Se aplica al «% Av» de la tabla de disciplinas y al IDA de las tablas de estación, proyecto y pozo, y al color de las barras de progreso.
- **Barra de progreso**: ancho = `min(IDA, 100)` %.
- **Pesos del IDA** (`meta.pesos`): CAR 0,28 · CAT 0,16 · RBI 0,28 · RCM 0,28.
- **Contribución** = peso × % de avance de la disciplina (se calcula en la tabla). El **IDA final** no se calcula en el código: se toma de `global.IDA.pct`.
- Todos los porcentajes por estación, proyecto, pozo y paso vienen calculados en los datos.
- **Formatos**: `fmtN` = entero con separador de miles es-CO («—» si falta); decimales con punto (`toFixed`), no con coma.
- **Nombres de disciplina** (`DISC_NAME`): CAR → «Caracterización», CAT → «Catalogación», RBI → «RBI», RCM → «RCM».
- Observaciones del código: el texto «54 pozos» está fijo y no coincide con las 66 filas de los datos; «Fecha RSPA» muestra «1970-01-01» en todas las filas porque así viene el dato; el rango «ene–may 2026» del título de la sección 4 también está fijo.


---

<!-- 13_qa.md -->
### Dashboard Consolidado QA · Caño Sur Este

Inventario hecho leyendo solo el código de `Consolidado_QA/Ejecutable/Dashboard_QA_CSE.html` (copia recortada `13_qa.html`). Entre paréntesis va la función JS de donde sale cada cosa. El tablero tiene un bloque común (encabezado, «pulso global», pestañas, comparación de cortes) y 4 secciones: **Aspectos Relevantes** (`as`), **NCR / OBS / PNC** (`nc`), **Dossier** (`do`) y **Solicitudes Técnicas** (`st`).

---

#### Datos

##### Constante `DATA`
- `DATA.meta`: `titulo` («Dashboard Consolidado QA · Caño Sur Este»), `subtitulo` («APPLUS+ Colombia · Aseguramiento Técnico Integral»), `fuente` (nombre del Excel, p. ej. `20261213__20261214_1056__Consolidado QA - CSE - 13-12-2026.xlsx`), `corte` (p. ej. `2026-12-14 10:56`). Los cuatro se muestran.
- `DATA.aspectos`, `DATA.ncr`, `DATA.dossier`, `DATA.soltec`. De cada uno el código **solo usa**:
  - `totales.filas` → número del chip de la pestaña.
  - `rows` → todos los cálculos (cifras, gráficas, tablas, ventanas) se rehacen en el navegador a partir de las filas.
  - `filterDims` → opciones de los filtros.
- Los agregados precalculados que también vienen en `DATA` (`porProyecto`, `porDisciplina`, `porUbicacion`, `porEjecutor`, `porEstado`, `porTipoVisita`, `porTipo`, `porLocacion`, `porEstatus`, `tipoXEstado`, `estatusXProy`, `timeline` y el resto de `totales`) **no se usan** en ninguna parte del código.

Campos de cada fila que el código usa:

| Sección | Filas (corte actual) | Campos usados | Campos presentes pero no usados |
|---|---|---|---|
| Aspectos (`DATA.aspectos.rows`) | 5.010 | `codigo, proy, tipo, disc, ejec, ubic, loc, subProy, detect, asign, lider, hall, estado, fvis, fcom, fcie, dias, dur, ods, aspecto` | `item, area, codProy` |
| NCR (`DATA.ncr.rows`) | 171 | `codigo, tipo, proy, disc, ejec, ubic, loc, detect, detectH, asign, lider, estado, fhall, fcom, fcie, dur, ods` | `area, codProy` |
| Dossier (`DATA.dossier.rows`) | 270 | `proy, ejec, ubic, loc, estatus, avance, atraso, pctObra, anio, req, fpdt, frev1, frevu, faval, termCtr, estOds, lider, ods, dur` | `area, codProy` |
| Sol. técnicas (`DATA.soltec.rows`) | 341 | `codigo, tipo, proy, disc, ejec, loc, estado, femit, fcie, dur, durAT, durResp, durAprob, ods, desc` | `area, codProy` |

Valores reales observados (para saber qué esperan las reglas): Aspectos `estado` = `CERRADA`/`ABIERTA`, `hall` = `SÍ`/`NO`, `tipo` = RF, VA, VNP, VT, IR, IT. NCR `estado` = `CERRADA`/`ABIERTO`, `tipo` = NCR, OBS, PNC. Dossier `estatus` = AVALADO, EN TIEMPO, CRITICO, MODERADO (el código también contempla FINALIZADO); `avance`, `atraso`, `pctObra` vienen como fracción (1.0 = 100 %). Sol. técnicas `estado` = `CERRADA`/`ABIERTA`, `tipo` = TQ, CR, DDR, MoC. Fechas en formato `AAAA-MM-DD`.

`filterDims` por sección: aspectos `{proyecto, disciplina, ejecutor, ubicacion}`; ncr `{proyecto, disciplina, tipo, ejecutor, ubicacion, estado}`; dossier `{proyecto, aliado, ejecutor, ubicacion, estatus}`; soltec `{proyecto, disciplina, tipo, ejecutor, localizacion, estado}`.

##### Constante `PREV` (corte anterior)
- `corte_ant` (p. ej. `01/12/2026`), `corte_act` (`13/12/2026`), `fuente_ant`, `fuente_act`.
- `secciones`: 4 objetos `{key, nombre, color, filas}`; cada fila es `[indicador, valor anterior, valor actual, inv]` (`inv` = 1 significa «que baje es bueno»).
- `cambios`: lista de `{sec, cambio, cod, antes, ahora, ejec, det}` (25 en el corte actual; tipos de cambio vistos: «Nuevo», «Cambio de estatus», «Cerrado»).

##### Fecha «hoy»
`TODAY` = fecha del reloj del navegador a medianoche (no la fecha de corte). Solo se usa para la gráfica «Antigüedad de abiertas».

##### Datos y recursos externos
- **ApexCharts** desde `https://cdn.jsdelivr.net/npm/apexcharts` (sin versión fija).
- **Google Fonts**: Inter, Orbitron, JetBrains Mono.
- **`../../Tema/tema.js?v=2`**: script compartido del modo día / noche (ver «Exportar y otros»).
- No hay `fetch`, ni APIs. El único uso de almacenamiento del navegador es el del tema (`localStorage["cse.tema"]`) y el `#hash` de la URL para recordar la pestaña.

---

#### Encabezado

- Título: `DATA.meta.titulo`.
- Enlace-botón «⌂ Volver al tablero principal» → `../../index.html` (junto al título).
- Subtítulo: `DATA.meta.subtitulo`.
- Tres etiquetas a la derecha: «📄 {fuente}», «⟳ Actualizado {corte}» y «Live Feed» (texto fijo, sin función).
- Botón del modo día / noche insertado por `tema.js` arriba del contenedor.
- Botón flotante «⌂ Volver al tablero principal» abajo a la derecha, que aparece solo cuando el enlace del encabezado sale de la pantalla (IntersectionObserver; si no existe, cuando el scroll pasa de 220 px).
- Pie de página: «APPLUS+ Colombia · Dashboard QA Consolidado · ATIP Caño Sur Este · Fuente: {fuente} · Actualizado {corte}».

---

#### Filtros

##### Cómo funciona cada filtro de lista (`makeMultiSelect`, `buildSelectOpts`)
Todos los filtros de las barras son de **multi-selección con casillas**:
- Botón que muestra «Todos» si no hay nada marcado, el valor si hay uno, o «N seleccionados» si hay varios (en ese caso el panel muestra además «N / total»).
- Al abrir: caja «Buscar...» que oculta las opciones que no contienen el texto, botones «Todos» (marca todas las opciones visibles) y «Ninguno» (desmarca todas), y la lista de casillas.
- Solo un panel abierto a la vez; se cierra al hacer clic fuera.
- Opciones: lista fija de `DATA.<sección>.filterDims[dimensión]` (no se recalculan según los otros filtros).
- Valor inicial: nada marcado (= todos).
- Lógica (`applyFilters`, `fmatch`): dentro de un filtro, la fila pasa si su valor está entre los marcados; entre filtros distintos se exige que pase todos (Y).
- Cada cambio vuelve a dibujar toda la sección (`renderSection`).
- Botón «↺ Limpiar» de cada barra: desmarca todos los filtros de lista de esa sección. **No** borra el texto del buscador de la tabla.
- Alcance: cada barra afecta solo a su sección — cifras (KPI), línea «Mostrando…», todas las gráficas, la tabla de detalle y las ventanas de detalle de las cifras. **No** afecta al pulso global, a los chips de las pestañas ni al bloque de comparación.

##### Sección Aspectos Relevantes (`FIELD_MAP_AS_PRE`)
| Nombre visible | Campo filtrado | Opciones |
|---|---|---|
| Proyecto | `proy` | `filterDims.proyecto` |
| Disciplina | `disc` | `filterDims.disciplina` |
| Ejecutor | `ejec` | `filterDims.ejecutor` |
| Ubicación | `ubic` | `filterDims.ubicacion` |

Línea de conteo: «Mostrando **N** aspectos · **N** abiertos · **N** cerrados · **N** con hallazgo».

##### Sección NCR / OBS / PNC (`FIELD_MAP_NC_PRE`)
| Nombre visible | Campo | Opciones |
|---|---|---|
| Proyecto | `proy` | `filterDims.proyecto` |
| Disciplina | `disc` | `filterDims.disciplina` |
| Tipo de hallazgo | `tipo` | `filterDims.tipo` |
| Ejecutor | `ejec` | `filterDims.ejecutor` |
| Ubicación | `ubic` | `filterDims.ubicacion` |
| Estado hallazgo | `estado` | `filterDims.estado` |

Línea de conteo: «Mostrando **N** hallazgos».

##### Sección Dossier (`FIELD_MAP_DO_PRE`)
| Nombre visible | Campo | Opciones |
|---|---|---|
| Proyecto | `proy` | `filterDims.proyecto` |
| Aliado | `ejec` | `filterDims.aliado` |
| Ejecutor | `ejec` | `filterDims.ejecutor` |
| Ubicación | `ubic` | `filterDims.ubicacion` |
| Estatus dossier | `estatus` | `filterDims.estatus` |

«Aliado» y «Ejecutor» filtran **el mismo campo** (`ejec`); si se marcan los dos, la fila debe cumplir ambos.
Línea de conteo: «Mostrando **N** dossieres · avance promedio **X**%» (promedio con 1 decimal).

##### Sección Solicitudes Técnicas (`FIELD_MAP_ST_PRE`)
| Nombre visible | Campo | Opciones |
|---|---|---|
| Proyecto | `proy` | `filterDims.proyecto` |
| Disciplina | `disc` | `filterDims.disciplina` |
| Tipo | `tipo` | `filterDims.tipo` |
| Ejecutor | `ejec` | `filterDims.ejecutor` |
| Localización | `loc` | `filterDims.localizacion` |

Los datos y el mapa de campos traen además `estado`, pero **no hay control visible** para filtrarlo en esta sección.
Línea de conteo: «Mostrando **N** solicitudes técnicas».

##### Buscador de cada tabla de detalle (`searchable`, `renderTable`)
Uno por sección, encima de la tabla. Texto libre, se aplica 160 ms después de dejar de escribir, sin distinguir mayúsculas. Busca el texto dentro de cualquiera de: `codigo, proy, ejec, ubic, loc, aspecto, desc, disc, tipo, estado, estatus`. Solo afecta a la tabla (no a cifras ni gráficas). Valor inicial vacío. Se limpia borrando el texto. Textos guía:
- Aspectos: «🔎 Buscar en código, ejecutor, ubicación o aspecto...»
- NCR: «🔎 Buscar en código, ejecutor, ubicación...»
- Dossier: «🔎 Buscar en proyecto, ejecutor, ubicación...»
- Sol. técnicas: «🔎 Buscar en código, ejecutor, descripción...»

##### Filtros del bloque «Cambios frente al corte anterior»
- Botones de sección: «Todos (n)» y uno por cada `PREV.secciones[].nombre` con su número de cambios. Selección única; inicial «Todos».
- Buscador «🔎 Buscar código, ejecutor, ubicación...»: busca el texto en todo el registro del cambio (todos sus campos), al instante.

##### Filtros activados por clic en gráficas o cifras
Ninguna gráfica filtra al hacer clic. Las cifras (KPI) no filtran: abren una ventana de detalle (ver «Detalles y ventanas emergentes»).

---

#### Pestañas y vistas

- **Pulso global**: 4 tarjetas siempre visibles arriba (una por sección). Clic en una → abre esa pestaña y desplaza la página hasta la barra de pestañas. La tarjeta de la pestaña activa queda resaltada.
- **Pestañas** (barra fija al hacer scroll), cada una con un chip con el total de filas (`DATA.<sección>.totales.filas`, sin filtros):
  1. «📋 Aspectos Relevantes»
  2. «⚠️ NCR / OBS / PNC»
  3. «📚 Dossier»
  4. «📨 Solicitudes Técnicas»
- Al cambiar de pestaña (`showTab`) se muestra solo esa sección, se guarda en la URL (`#aspectos`, `#ncr`, `#dossier`, `#soltec`) y se vuelve a dibujar la sección. Al cargar, si la URL trae uno de esos `#`, abre esa pestaña; si no, «Aspectos Relevantes».
- **Selector de rango de las líneas de tiempo** («12 m», «24 m», «Todo»): uno por cada gráfica de línea de tiempo (Aspectos, NCR, Sol. técnicas). Inicial «24 m». Muestra los últimos 12 o 24 meses, o todos. La elección se conserva aunque cambien los filtros (`TLR`, `renderTimeline`).
- El bloque «Cambios frente al corte anterior» y el pie están debajo de todas las pestañas y se ven siempre.

---

#### Cifras

##### Pulso global (4 tarjetas, `renderPulse`) — siempre sobre todas las filas, sin filtros
Cada tarjeta: anillo con un porcentaje, nombre, número grande y texto secundario. «Abierto» aquí = el estado contiene «ABIERT» (`isOpen`).

| Tarjeta | Anillo (%) | Número | Texto secundario |
|---|---|---|---|
| Aspectos | filas no abiertas ÷ total × 100 | total de filas | «**N** abiertos · M con hallazgo» (hallazgo = `hall` es SI o SÍ) |
| NCR / OBS / PNC | filas no abiertas ÷ total × 100 | total | «**N** abiertos · M NCR» (`tipo` = NCR) |
| Dossier | promedio de `avance` en % (`pct100`) | total | «**N** críticos · avance prom. X%» (`estatus` = CRITICO; X sin decimales) |
| Solicitudes técnicas | filas no abiertas ÷ total × 100 | total | «**N** abiertas · M TQ» (`tipo` = TQ) |

Clic: abre la pestaña correspondiente.

##### Chips de las pestañas (4)
Total de filas de cada sección (`totales.filas`), sin filtros.

##### KPI por sección (6 cada una, `kpiHTML`)
Todas se calculan **sobre las filas ya filtradas** de la sección (n = filas filtradas; «% del total» = valor ÷ n × 100 con 1 decimal). Las que llevan porcentaje muestran además una barrita con ese porcentaje. Todas son clicables (aparece «VER ›» al pasar el cursor) y abren la ventana de detalle de la cifra (`showKpiDrill`).

**Aspectos Relevantes (`renderAspectos`)**
| Nombre | Cálculo | Texto secundario | Detalle al hacer clic |
|---|---|---|---|
| Aspectos totales | n | «tras filtros» | todas las filas filtradas |
| Abiertas | `estado` en mayúsculas = `ABIERTA` | «X% del total» + barra | esas filas |
| Cerradas | `estado` = `CERRADA` | «X% del total» + barra | esas filas |
| Con hallazgo | `hall` en mayúsculas es `SÍ` o `SI` | «X% del total» + barra | esas filas |
| Disciplinas distintas | número de valores distintos no vacíos de `disc` | «clic para ver lista» | todas las filas filtradas |
| Ejecutores distintos | número de valores distintos no vacíos de `ejec` | «clic para ver lista» | todas las filas filtradas |

**NCR / OBS / PNC (`renderNcr`)**
| Nombre | Cálculo | Texto secundario |
|---|---|---|
| Hallazgos totales | n | «tras filtros» |
| NCR | `tipo` = `NCR` | «No conformidades» + barra (% de n) |
| OBS | `tipo` = `OBS` | «Observaciones» + barra |
| PNC | `tipo` = `PNC` | «Producto No Conforme» + barra |
| Abiertos | `estado` contiene `ABIERT` | «X% del total» + barra |
| Cerrados | `estado` contiene `CERRAD` | «X% del total» + barra |

**Dossier (`renderDossier`)**
| Nombre | Cálculo | Texto secundario |
|---|---|---|
| Dossieres totales | n | «tras filtros» |
| Avalados / Finaliz. | `estatus` = `AVALADO` o `FINALIZADO` | «X% del total» + barra |
| Críticos | `estatus` = `CRITICO` | «X% del total» + barra |
| En tiempo | `estatus` = `EN TIEMPO` | «X% del total» + barra |
| Moderados | `estatus` = `MODERADO` | «X% del total» + barra |
| Avance promedio | promedio de `pct100(avance)`, 1 decimal, con «%» | «a la fecha» + barra con ese % |

**Solicitudes Técnicas (`renderSoltec`)**
| Nombre | Cálculo | Texto secundario |
|---|---|---|
| Solicitudes totales | n | «tras filtros» |
| Abiertas | `estado` en mayúsculas = `ABIERTA` | «X% del total» + barra |
| Cerradas | `estado` = `CERRADA` | «X% del total» + barra |
| TQ · Consultas | `tipo` = `TQ` | «X% del total» + barra |
| DDR + CR | `tipo` = `DDR` más `tipo` = `CR` | «desviaciones / cambios» + barra |
| MoC | `tipo` = `MoC` | «gestión del cambio» + barra |

##### Otras cifras
- Líneas «Mostrando…» de cada barra de filtros (ver «Filtros»).
- Contador de cada tabla: «**N** registros» y, si pasan de 400, « · mostrando 400».
- Contador de cambios: «**N** de M cambios».

---

#### Gráficas

Todas con ApexCharts, sin barra de herramientas. **Ninguna tiene clic programado** (no filtran ni abren detalle). Todas tienen tooltip. Las leyendas no tienen comportamiento programado (queda el que trae ApexCharts por defecto: clic en la leyenda oculta/muestra la serie). Zoom desactivado en las líneas de tiempo. Si no hay datos con los filtros: «— Sin datos con los filtros aplicados —». Todas se calculan sobre las filas filtradas de su sección.

Tipos reutilizados:
- **Medidor** (`renderGauge`): arco radial de 0 a 100 % (valor recortado a ese rango, 1 decimal), con etiqueta debajo del número y una línea de texto bajo la gráfica.
- **Dona** (`renderDonut`): leyenda con «nombre **cantidad**», total en el centro («Total»), porcentaje sobre cada sector solo si es ≥ 4 %, tooltip «cantidad · x,x%». Nombres recortados a 34 caracteres. No se expande al hacer clic.
- **Barras horizontales apiladas** (`renderStackH`): una barra por categoría ordenadas de mayor a menor total, total al final de cada barra, tooltip compartido con el nombre completo, leyenda arriba a la derecha (oculta si hay una sola serie). Nombres de categoría recortados (30 caracteres salvo que se indique).
- **Línea de tiempo** (`renderTimeline`, `timelineBy`): por mes de la fecha indicada, columnas = registros creados ese mes; área/línea = cuántos de esos registros ya no están abiertos. Meses continuos (rellena con 0 los meses sin datos). Etiquetas «mes-aa» (p. ej. «dic-26»). Tooltip compartido. Con selector 12 m / 24 m / Todo.

##### Aspectos Relevantes (8)
1. **«Tasa de cierre»** — «Cerradas / total (filtrado)». Medidor: cerradas ÷ n × 100; etiqueta «Cerradas»; debajo «**N** cerradas · **M** abiertas».
2. **«Tipo de visita»** — «RF · VA · VNP · VT · IR · IT». Dona: conteo por `tipo` (`countBy`), leyenda a la derecha.
3. **«Antigüedad de abiertas»** — «Días desde la visita · aspectos aún abiertos». Columnas, 5 tramos: «0-30 d», «31-60 d», «61-90 d», «91-180 d», «> 180 d». Para cada fila abierta (`estado` = ABIERTA) con `fvis`: días = hoy (reloj del navegador) − `fvis` (`ageDays`). Un color por tramo (verde, amarillo, ámbar, naranja, rosa). Número encima de cada columna. Las filas sin `fvis` o con días negativos no entran en ningún tramo (`renderAge`).
4. **«Aspectos por disciplina»** — «Cerradas vs abiertas». Barras apiladas por `disc`, series = valores de `estado` (orden: CERRADA, CERRADO, ABIERTA, ABIERTO); color ámbar si contiene «ABIERT», verde si no. Todas las disciplinas.
5. **«Aspectos por ubicación»** — «Top 12 · cerradas vs abiertas». Igual por `ubic`, las 12 con más registros (nombres a 28 caracteres).
6. **«Línea de tiempo · visitas por mes»** — «Visitas creadas (columnas) y cuántas de ellas ya están cerradas (línea)». Fecha `fvis`; series «Visitas» y «Cerradas» (cerrada = `estado` ≠ ABIERTA).
7. **«Top 15 ejecutores»** — «Volumen de aspectos · cerradas vs abiertas». Barras apiladas por `ejec`, 15 con más registros, por estado.
8. **«Abiertas por ejecutor»** — «Dónde está el pendiente hoy». Barras horizontales, una serie «Abiertas»: conteo de filas abiertas por `ejec`, 15 mayores (nombres a 24 caracteres).

##### NCR / OBS / PNC (6)
1. **«Por tipo»** — «NCR · OBS · PNC». Dona por `tipo`; colores fijos por tipo (NCR rosa, OBS ámbar, PNC violeta).
2. **«Tasa de cierre»** — «Cerrados / total por tipo». Medidor: cerrados ÷ n × 100; etiqueta «Cerrados»; debajo, por cada tipo con registros: «NCR x% · OBS y% · PNC z%» = cerrados del tipo ÷ registros del tipo (sin decimales), cada uno en el color de su tipo.
3. **«Por proyecto»** — «Volumen por proyecto». Dona por `proy`, leyenda abajo.
4. **«Hallazgos por disciplina»** — «Apilado por tipo». Barras apiladas por `disc`, series NCR, OBS, PNC.
5. **«Top ejecutores con hallazgos»** — «Apilado por tipo». Por `ejec`, 15 mayores, series por tipo (nombres a 24).
6. **«Línea de tiempo · hallazgos por mes»** — «Hallazgos emitidos (columnas) y cuántos ya están cerrados (línea)». Fecha `fhall`; series «Hallazgos» y «Cerrados» (cerrado = `estado` ≠ ABIERTO).

##### Dossier (4)
1. **«Distribución por estatus»** — «Avalado · En tiempo · Moderado · Crítico». Dona por `estatus`; colores: AVALADO verde, FINALIZADO lima, EN TIEMPO cian, MODERADO ámbar, CRITICO rosa.
2. **«Avance promedio»** — «Dossieres filtrados». Medidor con el promedio de `pct100(avance)`; etiqueta «Avance prom.»; debajo «**N** críticos · **M** moderados». (El color se pide como `COLORS.violet`, que no existe en la paleta del código, así que queda el que ponga ApexCharts por defecto.)
3. **«Avance por proyecto»** — «Promedio % · verde ≥ 90 · ámbar ≥ 50 · rosa < 50». Barras horizontales (`renderBarH`): promedio de avance por `proy` (1 decimal), de mayor a menor, eje hasta 100 %, valor «x,x%» junto a la barra; color según el umbral.
4. **«Top 15 ejecutores / aliados»** — «Dossieres asignados apilados por estatus». Barras apiladas por `ejec`, 15 mayores, series en orden AVALADO, FINALIZADO, EN TIEMPO, MODERADO, CRITICO.

##### Solicitudes Técnicas (7)
1. **«Por tipo»** — «TQ · CR · DDR · MoC». Dona por `tipo`; colores: TQ cian, CR violeta, DDR ámbar, MoC rosa.
2. **«Tasa de cierre»** — «Cerradas / total». Medidor: cerradas ÷ n × 100; etiqueta «Cerradas»; debajo «**N** cerradas · **M** abiertas».
3. **«Por proyecto»** — «Distribución por subproyecto». Dona por `proy`, leyenda abajo.
4. **«Por disciplina»** — «Apilado por tipo». Barras apiladas por `disc`, series TQ, CR, DDR, MoC.
5. **«Top ejecutores»** — «Apilado por tipo». Por `ejec`, 15 mayores (nombres a 24).
6. **«Línea de tiempo · solicitudes por mes»** — «Emitidas (columnas) y cuántas ya están cerradas (línea)». Fecha `femit`; series «Emitidas» y «Cerradas» (cerrada = `estado` ≠ ABIERTA).
7. **«Tiempo de ciclo promedio»** — «Días promedio por etapa según tipo · Aut. técnica + Respuesta + Aprobación (excluye valores atípicos > 2 años)». Barras horizontales apiladas, una barra por tipo con registros (etiqueta «TQ (n)», orden TQ, CR, DDR, MoC), series «Aut. técnica» (`durAT`), «Respuesta» (`durResp`), «Aprobación» (`durAprob`): promedio de cada campo tomando solo valores numéricos entre 0 y 730 días, 1 decimal.

---

#### Tablas

##### Tablas de detalle (una por sección, `renderTable`)
Comunes a las cuatro:
- Filas = filas filtradas de la sección que además cumplen el buscador de la tabla.
- **Orden**: de la fecha más reciente a la más antigua en Aspectos (`fvis`), NCR (`fhall`) y Sol. técnicas (`femit`); en Dossier, el orden en que vienen los datos. **No se puede ordenar** haciendo clic en los encabezados.
- **Límite**: se muestran como máximo 400 filas; el contador indica «**N** registros · mostrando 400».
- Sin paginación ni fila de totales. Encabezado fijo al hacer scroll dentro de la tabla.
- Clic en una fila → ficha «Detalle» con el registro completo (`showRowDetail`).
- Sin resultados: «— Sin registros —».

**«Detalle de aspectos»** — columnas: Código · Proyecto · Disc. (etiqueta) · Ejecutor (30 caracteres) · Ubicación · Hallazgo (etiqueta rosa si SÍ/SI, gris si no) · Estado (verde si CERRADA, ámbar si no) · F. visita · Aspecto (primeros 140 caracteres).

**«Detalle de hallazgos»** — Código · Tipo (NCR rosa, OBS ámbar, otro violeta) · Proyecto · Disc. · Ejecutor (28) · Ubic. · Estado (verde si contiene CERRAD, ámbar si no) · F. hallazgo · F. cierre · Días (`dur`).

**«Detalle de dossieres»** — Proyecto · Ejecutor / Aliado (30) · Ubic. · Estatus (CRITICO rosa, EN TIEMPO cian, MODERADO ámbar, resto verde) · Avance % (barra + número sin decimales; barra verde ≥ 90, ámbar ≥ 50, rosa < 50) · Atraso % (sin decimales) · F. PDT · 1ra rev · Última rev · F. aval.

**«Detalle de solicitudes»** — Código · Tipo (TQ cian, DDR ámbar, CR violeta, otro rosa) · Proyecto · Disc. · Ejecutor (28) · Estado (verde si CERRADA, ámbar si no) · F. emisión · F. cierre · Duración (`dur`) · Descripción (110 caracteres).

##### Tabla «Cambios frente al corte anterior»
Columnas: Sección · Cambio (etiqueta) · Código · Antes · Ahora · Ejecutor · Ubicación / detalle. Orden de los datos, sin ordenar, sin límite, sin clic en fila. Filtrada por los botones de sección y el buscador. Sin resultados: «Sin cambios de registros entre los dos cortes».

##### Tablas pequeñas dentro de las ventanas (`miniHead`, `miniRow`)
- Aspectos: Código · Proyecto · Disc. · Ejecutor (24) · Ubic. · Estado.
- Dossier: Proyecto · Ejecutor (28) · Ubic. · Estatus · Avance (% sin decimales).
- NCR y Sol. técnicas: Código · Tipo · Proyecto · Disc. · Ejecutor (24) · Estado.
- Estado en etiqueta ámbar si contiene «ABIERT», verde si no. Límite 300 filas (ventana de cifra) o 200 (ventana de valor).

---

#### Detalles y ventanas emergentes

Hay dos ventanas: la principal y una segunda que se abre encima. Se cierran con «✕», clic en el fondo o tecla Esc (Esc cierra primero la segunda si está abierta).

##### 1. Detalle de una cifra (`showKpiDrill`) — ventana principal
- La abre: clic en cualquiera de los 24 KPI de sección.
- Título: «{nombre del detalle} — {sección}». Nombres del detalle:
  - Aspectos: Aspectos totales · Aspectos abiertos · Aspectos cerrados · Aspectos con hallazgo · Disciplinas distintas · Ejecutores distintos.
  - NCR: Hallazgos totales · NCR · No conformidades · OBS · Observaciones · PNC · Producto no conforme · Hallazgos abiertos · Hallazgos cerrados.
  - Dossier: Dossieres totales · Dossieres avalados o finalizados · Dossieres críticos · Dossieres en tiempo · Dossieres moderados · Todos los dossieres (avance promedio).
  - Sol. técnicas: Solicitudes totales · Solicitudes abiertas · Solicitudes cerradas · Consultas técnicas (TQ) · Desviaciones / Cambios (DDR+CR) · Cambios MoC.
- Subtítulo: «{N} ítems · respetando filtros actuales (proyecto, disciplina, etc.)».
- Número grande N y rótulo «{NOMBRE} · DEL TOTAL {filas filtradas} TRAS FILTROS».
- Desgloses en etiquetas «**valor** · cantidad» (de mayor a menor, máximo 15 y «… N más»), solo si hay más de un valor distinto (`BREAKS`):
  - Aspectos: Por disciplina · Por ubicación · Por estado · Top ejecutores.
  - NCR: Por tipo · Por estado · Por disciplina · Top ejecutores.
  - Dossier: Por estatus · Por proyecto · Top ejecutores / aliados · Por ubicación.
  - Sol. técnicas: Por tipo · Por estado · Por disciplina · Top ejecutores.
  - Cada etiqueta es clicable («· clic para ver detalle») → abre la ventana 2.
- «Listado detallado» (máx. 300 filas; si hay más: «(mostrando 300 de N)») con la tabla pequeña de la sección. Clic en una fila → ficha del registro (sustituye el contenido de esta ventana; no hay botón para volver).
- Sin filas: «No hay ítems que cumplan este criterio en el conjunto filtrado.»

##### 2. Detalle de un valor del desglose (`showPillDrill`) — segunda ventana, encima
- La abre: clic en una etiqueta de desglose de la ventana 1.
- Título: «{campo}: {valor}» (campo = Proyecto, Disciplina, Ejecutor, Ubicación, Tipo, Estado, Estatus…). Subtítulo: «{N} ítems · dentro del paquete actual ({sección})».
- Número grande y rótulo «{CAMPO} = {valor}».
- Los mismos desgloses de la sección (menos el del campo elegido), como etiquetas **no** clicables.
- «Listado · clic en una fila para ver detalle» (máx. 200; «(mostrando 200 de N)»). Clic en una fila → carga la ficha del registro en la ventana principal, que queda **debajo** de esta segunda ventana (hay que cerrar la segunda para verla).

##### 3. Ficha del registro (`showRowDetail`) — ventana principal
- La abre: clic en una fila de la tabla de detalle de la sección o de los listados de las ventanas 1 y 2.
- Título: «Detalle · {código | proyecto | ejecutor | (sin código)}». Subtítulo: nombre de la sección. Rótulo «{SECCIÓN} · REGISTRO COMPLETO».
- Lista de campos «etiqueta: valor»; los vacíos se muestran «—» (`SECTION_META.fields`):
  - **Aspectos**: Código · Proyecto · Tipo visita · Disciplina · Ejecutor · Ubicación · Locación / clúster · Subproyecto · Detectado por · Asignado a · Líder · Contiene hallazgo · Estado · F. visita · F. compromiso · F. cierre · Días a fecha · Duración gestión · ODS · Aspecto / descripción. («Días a fecha» se deja vacío si el valor es menor que −9000.)
  - **NCR**: Código · Tipo · Proyecto · Disciplina · Ejecutor · Ubicación · Locación/clúster · Detectado por · Detectado en · Asignado a · Líder · Estado · F. hallazgo · F. compromiso · F. cierre · Duración gestión · ODS.
  - **Dossier**: Proyecto · Ejecutor / aliado · Ubicación · Locación/clúster · Estatus dossier · Avance % · Atraso % · Avance obra % · Año · Requerido · F. PDT dossier · 1ra fecha revisión · Última fecha revisión · F. de aval · Terminación contractual · Estado ODS · Líder · ODS · Duración gestión. (Avance, Atraso y Avance obra se muestran en % con 1 decimal.)
  - **Sol. técnicas**: Código · Tipo · Proyecto · Disciplina · Ejecutor · Localización · Estado · F. emisión · F. cierre · Duración total · Días Aut. Técnica · Días Respuesta · Días Aprobación · ODS · Descripción.

---

#### Comparación con el corte anterior

Bloque «⇄ Cambios frente al corte anterior», siempre visible debajo de las pestañas (se oculta entero si `PREV` no trae `secciones`). No depende de los filtros de las secciones.

1. **Cabecera**: «Corte **{corte_act}** frente al corte **{corte_ant}**» · «Anterior: {fuente_ant}» · «Actual: {fuente_act}».
2. **Cuatro cuadros**, uno por sección (título con el color de la sección), cada uno con una tabla: Indicador · Ant. · Act. · Δ. Indicadores que trae `PREV` en el corte actual:
   - Aspectos Relevantes: Registros, Abiertos, Cerrados, Con hallazgo.
   - NCR / OBS / PNC: Registros, NCR, OBS, PNC, Abiertos, Cerrados.
   - Dossier: Dossieres, Avalados, Críticos, Moderados, En tiempo.
   - Solicitudes Técnicas: Solicitudes, Abiertas, Cerradas.
   - Δ = actual − anterior: «=» en gris si no cambió; si cambió, con signo (+/−) en verde cuando el cambio es favorable y en rojo cuando no. Favorable = sube, salvo en los indicadores marcados `inv` = 1 (Abiertos/Abiertas, Con hallazgo, NCR, OBS, PNC, Críticos, Moderados), donde favorable = baja.
3. **Botones de sección** con el número de cambios: «Todos (n)», «Aspectos Relevantes (n)», «NCR / OBS / PNC (n)», «Dossier (n)», «Solicitudes Técnicas (n)».
4. **Buscador** y contador «**N** de M cambios».
5. **Tabla de cambios** registro a registro (columnas en «Tablas»). Color de la etiqueta «Cambio»: Nuevo = cian, Cerrado = verde, Reabierto = rosa, Retirado = gris, cualquier otro (p. ej. «Cambio de estatus») = ámbar.

---

#### Exportar y otros

- **Exportar**: No tiene (ni CSV, ni Excel, ni botón de imprimir).
- **Enlaces a otros tableros**: «Volver al tablero principal» (`../../index.html`), en el encabezado y como botón flotante.
- **Atajos de teclado**: Esc cierra la ventana abierta (primero la segunda).
- **Lo que se guarda en el navegador**:
  - La pestaña activa, en el `#` de la URL (`history.replaceState`); sirve para recargar o compartir el enlace en esa pestaña.
  - Modo día / noche (`tema.js`): botón-interruptor sol/luna arriba de la página («Cambiar a modo día» / «Cambiar a modo noche»); guarda la elección en `localStorage["cse.tema"]` (`dia` / `noche`), la comparte con los demás tableros y la sincroniza entre pestañas abiertas; el botón no sale al imprimir.
  - Los filtros, buscadores y el rango de las líneas de tiempo **no** se guardan.
- **Textos de ayuda**: bajo cada tabla «Clic en una fila para ver el registro completo»; en los KPI de conteo distinto «clic para ver lista»; en las ventanas «respetando filtros actuales (proyecto, disciplina, etc.)».
- **Adaptación a pantalla**: las rejillas pasan a menos columnas en pantallas estrechas (1300, 1100, 700, 600, 560 px).

---

#### Reglas de cálculo

- **Abierto / cerrado**
  - Pulso global y etiquetas de las tablas pequeñas: abierto si `estado` contiene «ABIERT» (sin distinguir mayúsculas) (`isOpen`).
  - Aspectos y Sol. técnicas (KPI, tabla): abierta = `estado` en mayúsculas exactamente `ABIERTA`; cerrada = exactamente `CERRADA`.
  - NCR (KPI, tabla): abierto = `estado` contiene `ABIERT`; cerrado = contiene `CERRAD`.
  - Líneas de tiempo: «cerrado» = `estado` en mayúsculas distinto de `ABIERTA` (Aspectos, Sol. técnicas) o de `ABIERTO` (NCR).
- **Con hallazgo** (Aspectos): `hall` en mayúsculas es `SÍ` o `SI`.
- **Porcentajes de dossier** (`pct100`): si el valor absoluto es ≤ 1,5 se multiplica por 100 (viene como fracción); si no, se deja igual. Se aplica a `avance`, `atraso`, `pctObra`.
- **Avance promedio** (Dossier): media aritmética simple de `pct100(avance)` de las filas (0 si no hay filas).
- **Semáforo de avance** (barra de la tabla y «Avance por proyecto»): ≥ 90 verde, ≥ 50 ámbar, < 50 rosa.
- **Avalados**: `estatus` = `AVALADO` o `FINALIZADO`.
- **Tramos de antigüedad** (Aspectos abiertos): 0–30, 31–60, 61–90, 91–180, > 180 días desde `fvis` hasta la fecha del navegador (`ageDays`, redondeado).
- **Tiempo de ciclo** (Sol. técnicas): promedio por tipo de `durAT`, `durResp`, `durAprob`, descartando valores no numéricos, negativos o mayores de 730 días.
- **Top N**: ubicación top 12; ejecutores top 15; desgloses de las ventanas top 15.
- **Agrupaciones** (`countBy`, `stackBy`): los valores vacíos se agrupan como «—»; orden de mayor a menor.
- **Meses de las líneas de tiempo**: primeros 7 caracteres de la fecha (`AAAA-MM`); las filas sin fecha no cuentan; se rellenan los meses intermedios sin datos.
- **Colores por tipo** (`TIPO_C`): NCR rosa, OBS ámbar, PNC violeta, TQ cian, CR violeta, DDR ámbar, MoC rosa. **Colores por estatus** (`EST_C`): AVALADO verde, FINALIZADO lima, EN TIEMPO cian, MODERADO ámbar, CRITICO rosa. **Estado**: abierto ámbar, cerrado verde.
- **Límites de filas**: tabla de detalle 400; listado de la ventana de cifra 300; listado de la ventana de valor 200.
- **Formato de números**: miles con formato `es-CO` (`fmtN`); porcentajes con 1 decimal (`fmtPct`); vacío = «—».
- **«Días a fecha»** de Aspectos: valores menores que −9000 se consideran inválidos y se muestran vacíos.

##### Lo que no se puede determinar del código
- Cómo se generan `DATA` y `PREV` (lectura del Excel, reglas para clasificar un cambio como Nuevo / Cerrado / Cambio de estatus / Reabierto / Retirado, y el estatus de dossier CRITICO / MODERADO / EN TIEMPO): vienen ya calculados.
- Por qué el Dossier tiene dos filtros («Aliado» y «Ejecutor») sobre el mismo campo `ejec`: en el corte actual las dos listas de opciones son idénticas (31 valores), así que hoy hacen lo mismo.


---

<!-- 14_garantias.md -->
### Garantías · Caño Sur Este

Inventario de funciones sacado solo del código de `Garantias/Ejecutable/Dashboard_Garantias.html`. Entre paréntesis va la función JS de donde sale cada cosa. «Garantía» = un elemento de `DATA.items`. Es una sola página, sin pestañas; todo (salvo la sección de cambios) se recalcula con los filtros.

#### Datos

##### Constantes de datos

**`DATA`** (objeto embebido en el HTML)

| Clave | Contenido | Uso |
|---|---|---|
| `generated_at` | `'2026-12-25 10:03'` | No se usa en la página. |
| `today` | `'2026-12-23'` | Fecha de referencia (`TODAY`): mes actual de las gráficas, año de «Cerradas en AAAA», texto del eje del gráfico de puntos, nombre del CSV. |
| `corte` | `'23 de diciembre de 2026'` | Se muestra en el encabezado como «Corte: …». |
| `fuente` | `'SEGUIMIENTO_GARANTIAS_CANO_SUR_23-12-2026.xlsx'` | No se usa en la página (el nombre del archivo se muestra desde `PREV.archivo_act`). |
| `items` | 162 garantías, 49 claves cada una | Todo el tablero. |

Campos de cada garantía que el código usa:

- Identificación: `fila` (fila en la hoja MATRIZ), `linea`, `mod` (M3 / M4), `proyecto`, `proveedor`, `contacto`, `odb`, `item_odb`, `fecha_odb`, `cod_material`, `tag`, `tipo` (tipo de material; valor `(sin dato)` cuando falta), `cant`, `umb`.
- Clasificación: `grupo` (grupo de trabajo), `disc` (Eléctrica / I&C / Mecánica / Civil), `nivel` (nivel de compromiso), `sistema`, `subsistema`, `ubic` (ubicación física).
- Garantía: `reporte` (reporte QA / VA; puede traer varias líneas, se muestra la primera), `fecha_apertura`, `fecha_cierre`, `estado` (ABIERTA / CERRADA / SIN CLASIFICAR), `cerrado_por`, `fecha_entrega`, `aceptacion_hc1`, `notif_txt`, `vigencia` (VIGENTE / EXPIRADA / otros / nulo), `atraso`, `seguimiento`, `obs`, `descripcion`, `bitacora` (texto con entradas fechadas `d/m/aaaa`), `ult_bitacora` (fecha de la última entrada).
- Ya calculados en los datos: `mes_apertura` y `mes_cierre` (`AAAA-MM`), `duracion` (días entre apertura y cierre; nulo si está abierta), `dias` (abierta: días abierta hasta el corte; cerrada: días entre apertura y cierre), `aging` (solo abiertas: `0–90 días`, `91–180 días`, `181–365 días`, `Más de 365 días`).
- Marcas frente al corte anterior, ya calculadas en los datos: `nueva`, `cerrada_desde_corte`, `reabierta`, `bitacora_nueva` (booleanos) y `estado_ant` (estado en el corte anterior).
- Claves que vienen y el código NO usa: `fecha_notif`, `vip`, `key`, `nivel_ant`.

Campos que el código añade al cargar: `i` (índice), `durb` (rango de duración, ver Reglas), `vig` (`vigencia` o «Sin registro»), `anio` (año de `fecha_apertura` o «Sin fecha»), y `_h` (texto de búsqueda en caché).

**`PREV`** (comparación con el corte anterior, embebida)

| Clave | Contenido | Uso |
|---|---|---|
| `corte_ant`, `corte_act` | `'22 de diciembre de 2026'`, `'23 de diciembre de 2026'` | Rótulo y encabezados de la tabla de cambios. |
| `ref_ant`, `ref_act` | `'2026-12-22'`, `'2026-12-23'` | Nota al pie de la tabla de cambios. |
| `archivo_ant`, `archivo_act` | Nombres de los Excel de cada corte | Nota al pie. |
| `tot_ant`, `tot_act` | Totales de cada corte: `n`, `abiertas`, `cerradas`, `sin`, `pct_cierre`, `dur_media`, `dur_mediana`, `aging_medio`, `ab_180`, `ab_365`, `prov_abiertas`, `n_M3`, `n_M4`, `ab_M4`, `n_Eléctrica`, `ab_Eléctrica`, `n_I&C`, `ab_I&C`, `n_Mecánica`, `ab_Mecánica`, `alto` (usados) y `proveedores`, `ab_M3`, `n_Civil`, `ab_Civil` (no usados) | Tabla de cambios. |
| `retiradas` | Lista de `{reporte, proveedor, fila}` (vacía en este corte) | Nota «Retiradas de la matriz». |
| `otros_estado` | Lista de `{odb, de, a}` (vacía en este corte) | Nota «Otros cambios de estado». |
| `n_nuevas`, `n_cerradas`, `n_reabiertas`, `n_bitacora`, `n_nivel` | Conteos | No se usan (las fichas se calculan desde las marcas de `items`). |

##### Fuente y corte que muestra

- «Corte: 23 de diciembre de 2026» (`DATA.corte`) en el subtítulo.
- Nombres de los archivos fuente solo en la nota de la sección de cambios.

##### Datos de fuera

- No hay `fetch`, ni APIs, ni `localStorage` propio.
- Recursos externos: Google Fonts (Inter, Space Grotesk) y el script compartido `../../Tema/tema.js?v=2` (botón de modo día/noche; guarda `cse.tema` = `dia` / `noche` en `localStorage`).
- No usa librería de gráficas: todas son SVG/HTML hechos a mano.

#### Encabezado

- Título de la pestaña del navegador: «Garantías CSE · v2».
- Título: «Garantías · Caño Sur Este».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo: «Seguimiento a garantías con proveedores · Módulos M3 · M4 | **Corte: `DATA.corte`**».
- A la derecha: un número grande sin rótulo = garantías ABIERTAS del filtro actual (`render`, elemento `hero-val`).
- Botón de modo día/noche insertado por `tema.js`.
- Botón flotante «⌂ Volver al tablero principal» que aparece cuando el enlace del título deja de verse.
- El pie de página existe pero está vacío y oculto.

#### Filtros

Estado único (`state`) con 14 claves; se combinan con «Y». Barra de filtros fija arriba al desplazar.

##### Filtros visibles en la barra

| Nombre visible | Tipo | Campo | Primera opción | Orden de opciones |
|---|---|---|---|---|
| Módulo | Lista | `mod` | Todos | Alfabético; se muestra «Módulo 3», «Módulo 4» |
| Proveedor | Lista | `proveedor` | Todos | Alfabético |
| Disciplina | Lista | `disc` | Todas | Alfabético |
| Estado | Lista | `estado` | Todos | ABIERTA, CERRADA, SIN CLASIFICAR; se muestra «Abierta», «Cerrada», «Sin clasificar» |
| Grupo de trabajo | Lista | `grupo` | Todos | Alfabético |
| Nivel de compromiso | Lista | `nivel` | Todos | CRÍTICO, ALTO, NORMAL, BAJO, Pendiente, Por confirmar, No disponible, Sin definir (los valores fuera de esa lista quedan primero) |
| Antigüedad (abiertas) | Lista | `aging` | Todos | 0–90 días, 91–180 días, 181–365 días, Más de 365 días |
| Mes (apertura o cierre) | Lista | `mes_apertura` o `mes_cierre` | Todos | Del más reciente al más antiguo; se muestra «Diciembre 2026» |
| Buscar | Búsqueda (marcador «ODB, VA, proveedor, TAG, material, ubicación, bitácora…») | ver abajo | vacío | — |
| Limpiar filtros | Botón | — | — | — |

- **Opciones en cascada** (`fillSelects`): las opciones de cada lista son los valores distintos de ese campo entre las garantías que pasan TODOS LOS DEMÁS filtros (cada lista se recalcula en cada cambio).
- **Regla de cada lista** (`pass`): igualdad exacta con el campo; el de Mes deja pasar la garantía si se abrió O se cerró en ese mes.
- **Buscar**: espera 200 ms tras escribir; busca el texto (sin distinguir mayúsculas) dentro de `odb`, `reporte`, `proveedor`, `tag`, `tipo`, `ubic`, `sistema`, `subsistema`, `cod_material`, `descripcion`, `bitacora`, `obs`, `contacto`, `cerrado_por` (`hay`).
- **Valor inicial**: todo vacío.
- **A qué afectan**: a todo el tablero menos la sección «Cambios frente al corte anterior». Excepciones de alcance: la gráfica de flujo ignora el filtro Mes; la de años ignora el filtro Año; las tarjetas de disciplina ignoran el filtro Disciplina (para poder seguir eligiendo).
- **Cómo se limpian**: «Limpiar filtros» borra las 14 claves y la caja de búsqueda (`clearAll`; no cambia el orden de la tabla ni los conmutadores); cada etiqueta activa tiene una «×» que quita ese filtro; casi todos los clics que filtran son alternantes (clic de nuevo en el mismo valor lo quita, `setF`).

##### Etiquetas de filtros activos (`chips`)

Una etiqueta por filtro activo con «Rótulo: valor ×». Rótulos: «Cerradas en», «Año de apertura», «Abiertas críticas» (valor «Sí»), «Módulo», «Proveedor», «Disciplina», «Estado», «Grupo», «Nivel», «Antigüedad», «Mes», «Tiempo de cierre», «Vigencia», «Búsqueda». Sin filtros: «Sin filtros: estás viendo todas las garantías del corte».

##### Filtros que solo se activan con clic (no tienen lista)

| Clave | Rótulo de la etiqueta | Qué lo activa | Regla |
|---|---|---|---|
| `anio` | Año de apertura | Clic en un año de «Garantías por año de apertura» | `anio` = año elegido (o «Sin fecha») |
| `durb` | Tiempo de cierre | Clic en un rango de «Distribución del tiempo de cierre» | `durb` = rango |
| `vig` | Vigencia | Clic en una barra de «Vigencia de la garantía» | `vig` = valor |
| `cyr` | Cerradas en | Clic en la tarjeta «Cerradas en AAAA» | `estado = CERRADA` y `fecha_cierre` empieza por ese año |
| `crit` | Abiertas críticas | Clic en la tarjeta «Abiertas críticas» | `estado = ABIERTA` y (`dias > 180` o `nivel` ∈ {ALTO, CRÍTICO}) |

##### Otros clics que fijan filtros de la barra

- Tarjetas de resumen: «Garantías registradas» (quita Estado, Críticas y Cerradas-en), «Abiertas» (alterna Estado = ABIERTA), «Cerradas · % de cierre» (alterna Estado = CERRADA), «Tiempo medio de cierre» (fija Estado = CERRADA y pide ordenar por duración).
- Gráfica de flujo: clic en un mes alterna Mes; en la leyenda, «Aperturas» alterna Estado = ABIERTA y «Cierres» alterna Estado = CERRADA.
- Gráfica de años: cajas «Cerradas» / «Abiertas» alternan Estado; caja «Total» quita el filtro de año.
- Leyenda del gráfico de puntos y tarjetas de disciplina: alternan Disciplina.
- «Top 12 proveedores»: alterna Proveedor.
- Matriz grupo × disciplina: clic en una celda fija Grupo y Disciplina a la vez; clic en la misma celda quita ambos (`setGD`).
- «Nivel de compromiso»: alterna Nivel.
- «Top 10 tipos de material» y «Top 10 ubicaciones físicas»: escriben ese texto en Buscar (clic de nuevo lo borra).

#### Pestañas y vistas

No tiene pestañas. Conmutadores:

| Conmutador | Opciones | Inicial | Qué cambia |
|---|---|---|---|
| Horizonte del flujo (junto al título «Flujo de garantías…») | «Últimos 12 meses» / «Todo el histórico» | Últimos 12 meses | Meses que muestra la gráfica de aperturas/cierres/saldo y los totales de su leyenda |
| Métrica de proveedores (junto a «Proveedores y grupos de trabajo») | «Todas» / «Solo abiertas» | Todas | «Top 12 proveedores» y la matriz grupo × disciplina cuentan todas las garantías o solo las abiertas |
| Botón «📊 Ver estatus de cambios frente al corte anterior» / «✕ Ocultar estatus de cambios» | — | Oculto | Muestra u oculta la sección de cambios y desplaza la página hasta ella |

Secciones de la página, en orden: «Resumen» («Todo cambia con los filtros. Haz clic en cualquier tarjeta, barra, mes o punto para profundizar.»), «Flujo de garantías: aperturas, cierres y saldo abierto», «Garantías abiertas: cuánto llevan esperando», «¿Cómo va cada disciplina?», «Proveedores y grupos de trabajo», «Caracterización» («Qué falla, dónde y con qué criticidad.»), «Tiempo de cierre», «Detalle de garantías», «Cambios frente al corte anterior».

#### Cifras

##### Número del encabezado

Garantías con `estado = ABIERTA` en el filtro actual (`render`). Sin rótulo ni clic.

##### Tarjetas de «Resumen» (`kpis`; sobre las garantías del filtro)

Todas dicen «Clic para filtrar el tablero» al pasar el cursor y muestran «Ver detalle ›» al pasar por encima. Las tarjetas 2, 3, 4 y 6 quedan resaltadas cuando su filtro está activo.

| # | Nombre visible | Valor | Texto secundario | Extra | Clic |
|---|---|---|---|---|---|
| 1 | Garantías registradas | Número de garantías | «**N** proveedores · M3 **n** · M4 **n**» (proveedores distintos; conteo por `mod`) | Barra apilada por estado + leyenda «Abierta n», «Cerrada n», «Sin clasificar n» | Quita los filtros Estado, Abiertas críticas y Cerradas-en |
| 2 | Abiertas | `estado = ABIERTA` | «Antigüedad media **x** días · **N** proveedores» (media de `dias` de las abiertas; proveedores distintos con abiertas) | Barra apilada por antigüedad (`aging`) + leyenda «0–90 n», «91–180 n», «181–365 n», «Más de 365 n» | Quita Críticas y alterna Estado = ABIERTA |
| 3 | Cerradas · % de cierre | Cerradas ÷ total, 1 decimal con coma | «**n** cerradas de **N**» | — | Quita Críticas y alterna Estado = CERRADA |
| 4 | Cerradas en AAAA (año de `today`) | Cerradas con `fecha_cierre` en ese año | «Estado CERRADA y fecha de cierre en AAAA» + « · **n** cerradas sin fecha de cierre no se cuentan» si las hay | Minigráfica de 12 barras (cierres por mes del año; meses futuros atenuados; al pasar el cursor «Ene AAAA: n») con letras E F M A M J J A S O N D | Quita Críticas y Estado y alterna «Cerradas en AAAA» |
| 5 | Tiempo medio de cierre | Media de `duracion` de las cerradas, en «días» | «Mediana **x** · más rápida **mín** · más lenta **máx**» | — | Quita Críticas, fija Estado = CERRADA y pone el orden de la tabla en `duracion` descendente (ver nota) |
| 6 | Abiertas críticas | Abiertas con `dias > 180` o `nivel` ALTO/CRÍTICO, seguido de «de N» (N = abiertas) | «Más de 180 días abiertas o nivel alto/crítico · **n** superan un año» (abiertas con `dias > 365`) | — | Quita Estado y alterna el filtro Abiertas críticas |

Nota sobre la tarjeta 5: el código pide ordenar por la clave `duracion`, que no es una columna de la tabla; al redibujar, `table()` busca el rótulo de esa columna y falla (error de JavaScript), por lo que la tabla de detalle deja de actualizarse hasta que se hace clic en un encabezado de columna. La intención legible es: filtrar cerradas y ordenar por días de mayor a menor (en las cerradas `dias` = `duracion`).

##### Cajas sobre la gráfica de años (`backlog`)

«Total», «Cerradas», «Abiertas»: conteos de las garantías del filtro (ignorando el filtro de año). Clic: «Total» quita el filtro de año; «Cerradas» y «Abiertas» alternan el filtro Estado.

##### «Indicadores de cierre» (`dur`; «Sobre las garantías cerradas del filtro.»)

| Nombre | Cálculo |
|---|---|
| Media | Media de `duracion` de las cerradas con duración, «días» |
| Mediana | Elemento central de las duraciones ordenadas (posición `n ÷ 2` redondeada hacia abajo), «días» |
| Disciplina más rápida | Disciplina con menor duración media; «x días (n)» |
| Disciplina más lenta | Disciplina con mayor duración media; «x días (n)» |

Recuadro destacado debajo: «**P%** de las cerradas se resolvieron en 90 días o menos (q de N). Clic para ver las que tardaron más de un año.» (P = cerradas con `duracion ≤ 90` ÷ cerradas con duración). Clic: abre la ventana de lista «Cierres de más de un año» (cerradas con `duracion > 365`, ordenadas por duración descendente).

##### Fichas de la sección de cambios

Ver «Comparación con el corte anterior».

#### Gráficas

Todas se dibujan a mano (SVG o barras HTML) y se recalculan con los filtros.

1. **«Aperturas y cierres por mes · línea de saldo abierto al cierre de cada mes»** (`flow`) — texto: «Barras: garantías abiertas (fecha de apertura) y cerradas (fecha de cierre) en el mes. Línea: cuántas quedaban abiertas al final del mes. **Clic en un mes** filtra el tablero a lo abierto o cerrado en ese mes.»
   - Tipo: columnas agrupadas + línea con puntos. Eje X: meses («dic 26»), continuos desde el primer mes con datos hasta el mes de `today`; con «Últimos 12 meses» solo los 12 últimos. Eje Y: cantidad, con escala «redonda» (`niceTop`).
   - Series: aperturas (`mes_apertura` = mes), cierres (`mes_cierre` = mes), con el número sobre cada barra; línea de saldo = garantías con apertura en ese mes o antes, sin cierre en ese mes o antes, excluyendo las CERRADAS sin fecha de cierre. Rótulo al final de la línea: «N abiertas» (+ « + n sin fecha de apertura» si hay abiertas sin fecha).
   - Datos: garantías del filtro ignorando el filtro Mes.
   - Interacciones: tooltip por mes (mes largo, «Abiertas en el mes», «Cerradas en el mes», «Saldo abierto al cierre del mes», «Clic para filtrar este mes / quitar el filtro»); clic en el mes alterna el filtro Mes; el mes actual y el seleccionado se resaltan.
   - Leyenda: «Aperturas · N [en los últimos 12 meses] (de N registradas[; n sin fecha de apertura])» — clic alterna Estado = ABIERTA; «Cierres · N […] (de N cerradas[; n sin fecha de cierre])» — clic alterna Estado = CERRADA; «Saldo abierto al fin de mes»; a la derecha «Mes seleccionado: X» o «Clic en un mes para filtrar».
2. **«Garantías por año de apertura»** (`backlog`) — «Cerradas y abiertas según el año en que se abrió la garantía. Clic en un año filtra el tablero.»
   - Tipo: columnas apiladas por año de apertura (`anio`; «Sin fecha» al final). Tramos: cerradas, abiertas y, si existen, sin clasificar; número dentro del tramo si cabe, total encima, y debajo el año y «x% cerrado» (entero).
   - Datos: filtro actual ignorando el filtro de año.
   - Interacciones: tooltip nativo «año: n garantías · c cerradas · a abiertas»; clic alterna el filtro Año de apertura (los demás años se atenúan). Leyenda: Cerradas, Abiertas, [Sin clasificar], «Número encima = total del año».
3. **Gráfico de puntos «Garantías abiertas: cuánto llevan esperando»** (`strip`) — «Cada punto es una garantía abierta. Pasa el cursor para ver el detalle y haz clic para abrir la ficha.»
   - Tipo: puntos sobre un eje de días (0 hasta el múltiplo de 100 que cubra el máximo, mínimo 400; marcas cada 100). Un punto por garantía ABIERTA con `dias`; los que caen juntos se apilan arriba y abajo. Color = disciplina; punto más grande y con anillo si `nivel` es ALTO o CRÍTICO. Franjas de fondo: 0–90, 91–180, 181–365, > 365 días. Título del eje: «Días desde la fecha de apertura hasta el corte (dd-mmm-aaaa)».
   - Interacciones: tooltip («reporte · proveedor», Días abierta, Apertura, Disciplina, Nivel, ODB, tipo de material, «Clic para abrir la ficha»); clic abre la ficha.
   - Leyenda: disciplinas con su conteo de abiertas (clic alterna Disciplina), «Anillo = nivel alto o crítico», «N abiertas · la más antigua lleva **x** días». Sin abiertas: «No hay garantías abiertas en este filtro.»
4. **Tarjetas «¿Cómo va cada disciplina?»** (`discs`, `ring`) — «Anillo = % de garantías cerradas. Clic filtra por disciplina.»
   - Una tarjeta por disciplina presente (Eléctrica, I&C, Mecánica, Civil): anillo con % cerradas (entero), nombre, «N garantías», «a abiertas · c cerradas» y, si aplica, « · **n** con más de 180 días» (abiertas con `dias > 180`).
   - Datos: filtro actual ignorando el filtro Disciplina. Clic alterna Disciplina; la elegida queda resaltada.
5. **«Top 12 proveedores»** (`prov`) — «Barra apilada: abiertas y cerradas. Clic filtra por proveedor.»
   - Barras horizontales de los 12 proveedores con más garantías (todas o solo abiertas, según el conmutador): tramo de abiertas + tramo de cerradas; a la derecha total, % sobre el total y «abiertas / cerradas». Tooltip «proveedor · a abiertas · c cerradas». Clic alterna Proveedor. Sin datos: «Sin datos».
6. **«Matriz grupo de trabajo × disciplina»** (`heat`) — «Número de garantías; el color sube con la cantidad. Clic en una celda filtra ambas dimensiones.»
   - Filas = grupos de trabajo; columnas = disciplinas presentes. Celda: número (vacía si es 0) y «n abiertas» si las hay; intensidad según cantidad. Respeta el conmutador «Todas / Solo abiertas». Clic fija/quita Grupo + Disciplina; la celda activa queda marcada.
7. **«Nivel de compromiso»** — «Criticidad asignada a la garantía.» (`bars` con `group(…,'nivel')`). Barras por nivel en el orden CRÍTICO, ALTO, NORMAL, BAJO, Pendiente, Por confirmar, No disponible, Sin definir; a la derecha número, % y «n ab.». Clic alterna Nivel.
8. **«Vigencia de la garantía»** — «Según notificación a tiempo al proveedor.» Barras por `vig` en el orden Vigente, Expirada, Sin registro. Clic alterna el filtro Vigencia.
9. **«Top 10 tipos de material»** — «Texto del campo "Tipo de material". Clic busca.» Barras de los 10 `tipo` más frecuentes (excluye `(sin dato)`); % sobre el total del filtro. Clic pone ese texto en Buscar.
10. **«Top 10 ubicaciones físicas»** — «Clic busca esa ubicación.» Barras de las 10 `ubic` más frecuentes (solo garantías con ubicación). Clic pone ese texto en Buscar.
11. **«Distribución del tiempo de cierre»** (`dur`) — «Clic en un rango filtra las cerradas.» Barras por rango de duración de las cerradas con `duracion`: 0–30 días, 31–90 días, 91–180 días, 181–365 días, Más de 365 días; % sobre las cerradas. Clic alterna el filtro Tiempo de cierre.

En todas las barras HTML (7 a 11): tooltip «valor · N garantías · a abiertas»; la barra activa queda resaltada; sin datos: «Sin datos para este filtro».

#### Tablas

##### «Detalle de garantías» (`table`, `row`, `foot`, `sortRows`, `setSort`)

- Texto: «Clic en un encabezado ordena; clic en una fila abre la ficha con la bitácora completa.»
- Columnas: Estado (etiqueta Abierta/Cerrada/Sin clasificar + una marca, en este orden de prioridad: «NUEVA», «CERRADA DESDE EL CORTE», «REABIERTA», «BITÁCORA») · ODB · Reporte QA / VA (primera línea) · Proveedor · Mód. (etiqueta M3/M4) · Disciplina · Grupo · Tipo de material · TAG · Nivel · Apertura · Cierre · Días · Última bitácora.
- Fechas con formato «dd-mmm-aaaa»; vacío = «—».
- Columna Días: abiertas en rojo si > 180, naranja si > 90, rosa en otro caso; cerradas en gris. Al pasar el cursor: «Días abierta hasta el corte» / «Días entre apertura y cierre».
- Orden inicial: Días, de mayor a menor. Clic en un encabezado ordena por esa columna (primera vez descendente en Días, Apertura, Cierre y Última bitácora; ascendente en las demás) y otro clic invierte; flecha ▲/▼ en la columna activa. Los vacíos van siempre al final.
- Sin paginación ni límite: muestra todas las garantías del filtro.
- Línea informativa: «**N** garantías · ordenado por <columna> de mayor a menor / de menor a mayor».
- Fila de totales fija al pie: «TOTAL · N garantías (según filtros)» · «n abiertas» · «n cerradas» · «n proveedores» · «antigüedad media abiertas x d · cierre medio y d» · suma de la columna Días.
- Clic en una fila: abre la ficha.
- Botón «Exportar CSV».

##### Tabla de la ventana de lista

Mismas columnas, filas y fila de totales que la tabla de detalle, sin ordenar por encabezado; orden fijo descendente por el campo que indica quien la abre (días o duración).

##### Tabla de cambios

Ver «Comparación con el corte anterior».

#### Detalles y ventanas emergentes

Hay una sola ventana que cambia de contenido (ficha o lista); abrir una ficha desde una lista reemplaza la lista. Se cierra con «×», con clic en el fondo o con Esc.

##### Ficha de garantía (`ficha`)

La abren: clic en una fila de la tabla de detalle o de una lista, y clic en un punto del gráfico de puntos.

- Título: etiqueta de estado + primera línea del reporte (o «Sin VA») + « · proveedor», con marcas «NUEVA EN ESTE CORTE» y/o «CERRADA DESDE EL CORTE ANTERIOR».
- Subtítulo: «ODB n · tipo de material · disciplina · grupo».
- Franja de datos: «Apertura» (fecha); «Días abierta: N días» si está abierta, o «Cierre: fecha · N días» si no; «Nivel»; «Última bitácora»; y «Estado en corte anterior» si era distinto al actual.
- Campos (solo se muestran los que tienen valor):
  - **Identificación**: Fila en hoja MATRIZ, Línea, Módulo, Proyecto, Proveedor*, Contacto, Número ODB, Ítem ODB, Fecha creación ODB, Código material, TAG, Tipo de material, Cantidad, UMB.
  - **Clasificación**: Grupo de trabajo, Disciplina, Nivel de compromiso, Sistema, Subsistema, Ubicación física.
  - **Garantía**: Reporte QA / email*, Fecha de apertura, Fecha de cierre, Días*, Estado*, Cerrado por, Fecha entrega material, Aceptación HC-1 / arranque, Notificación al proveedor, Vigencia (notificación a tiempo), Gestión de cierre (días de atraso), Último seguimiento, Observaciones.
  - (*) resaltados. Las fechas ISO se muestran «dd-mmm-aaaa»; los números con separador de miles.
- **Descripción (acciones correctivas)**: texto completo de `descripcion` («—» si no hay).
- **Bitácora** (con marca «ACTUALIZADA DESDE EL CORTE ANTERIOR» si aplica): el texto se parte en entradas, una por cada línea que empieza con fecha `d/m/aaaa`; cada entrada muestra la fecha y su texto (la primera entrada resaltada). Sin texto: «Sin bitácora.» (`bitHtml`).

##### Lista de garantías (`openList`)

La abren: el recuadro «…se resolvieron en 90 días o menos» («Cierres de más de un año») y las cuatro fichas de la sección de cambios.

- Título y subtítulo según quien la abre.
- Franja: «Garantías **N**», «Abiertas **n**», «Cerradas **n**», «Proveedores **n**».
- Tabla con las columnas de detalle y fila de totales; clic en una fila abre la ficha. Sin elementos: «No hay garantías en esta condición.»

#### Comparación con el corte anterior

Sección oculta al cargar; se abre con el botón «📊 Ver estatus de cambios frente al corte anterior» (`toggleCC`). Se calcula una vez al cargar (`cambios`) y NO cambia con los filtros.

- Rótulo: «`corte_ant` → `corte_act` · totales generales de la hoja MATRIZ (no cambian con los filtros)».

**Cuatro fichas** (número, detalle y clic que abre lista):

| Nombre visible | Valor | Texto secundario | Lista que abre |
|---|---|---|---|
| Garantías nuevas en la matriz | Garantías con `nueva` | Una línea por cada una: «**reporte** · dos primeras palabras del proveedor»; «Ninguna» si no hay | «Garantías nuevas» — «No estaban en la matriz del corte anterior» |
| Cerradas desde el corte anterior | Con `cerrada_desde_corte` | «**reporte** · fecha de cierre» por cada una | «Cerradas desde el corte anterior» — «Estaban abiertas en el corte anterior y ahora figuran cerradas» (orden por duración) |
| Reabiertas | Con `reabierta` | Reportes separados por coma | «Reabiertas» — «Cerradas en el corte anterior y abiertas ahora» |
| Abiertas con bitácora actualizada | Con `bitacora_nueva`, seguido de «de N» (N = `tot_act.abiertas`) | «Garantías abiertas cuya bitácora cambió entre cortes · **n** sin movimiento» (abiertas sin `bitacora_nueva` ni `nueva`) | «Abiertas con bitácora actualizada» — «La bitácora tiene entradas nuevas frente al corte anterior» |

**Tabla** con columnas: Indicador · <corte anterior> · <corte actual> · Variación. Valores de `PREV.tot_ant` y `PREV.tot_act`.

| Indicador | Clave | Formato | Fila | Favorable si |
|---|---|---|---|---|
| Garantías registradas | `n` | número | principal | sube |
| Módulo 3 | `n_M3` | número | secundaria | sube |
| Módulo 4 | `n_M4` | número | secundaria | sube |
| Eléctrica | `n_Eléctrica` | número | secundaria | sube |
| I&C | `n_I&C` | número | secundaria | sube |
| Mecánica | `n_Mecánica` | número | secundaria | sube |
| Abiertas | `abiertas` | número | principal | baja |
| Abiertas M4 | `ab_M4` | número | secundaria | baja |
| Abiertas eléctrica | `ab_Eléctrica` | número | secundaria | baja |
| Abiertas I&C | `ab_I&C` | número | secundaria | baja |
| Abiertas mecánica | `ab_Mecánica` | número | secundaria | baja |
| Abiertas con más de 180 días | `ab_180` | número | secundaria | baja |
| Abiertas con más de un año | `ab_365` | número | secundaria | baja |
| Abiertas nivel alto / crítico | `alto` | número | secundaria | baja |
| Proveedores con garantías abiertas | `prov_abiertas` | número | secundaria | baja |
| Cerradas | `cerradas` | número | principal | sube |
| % de cierre | `pct_cierre` | porcentaje | principal | sube |
| Sin clasificar (sin estado) | `sin` | número | normal | baja |
| Antigüedad media de abiertas (días) | `aging_medio` | días | principal | baja |
| Tiempo medio de cierre (días) | `dur_media` | días | secundaria | baja |
| Mediana de cierre (días) | `dur_mediana` | días | secundaria | baja |

Variación: «— sin cambio» si la diferencia es menor de 0,05; si no, «▲ +x» o «▼ −x» en verde (favorable) o rojo; en números añade «(±%)» sobre el valor anterior; en porcentajes se expresa en «pp»; en días, «x días».

**Notas bajo la tabla**: «Retiradas de la matriz — reporte (proveedor, fila n) · …» si `PREV.retiradas` trae elementos; «Otros cambios de estado — ODB n: de → a · …» si `PREV.otros_estado` trae elementos; y siempre: «Las garantías se emparejan entre cortes por número ODB + reporte QA (VA). Corte anterior: **archivo_ant** (referencia fecha) · corte actual: **archivo_act** (referencia fecha).»

En el resto del tablero la comparación se ve como marcas en la columna Estado de la tabla y en la ficha (NUEVA, CERRADA DESDE EL CORTE, REABIERTA, BITÁCORA).

#### Exportar y otros

- **Exportar CSV** (`exportCSV`): todas las garantías del filtro en el orden actual de la tabla; separador «;», todo entre comillas, con BOM UTF-8; nombre `garantias_AAAA-MM-DD.csv` (fecha = `DATA.today`). Columnas: Fila MATRIZ, Estado, ODB, Reporte QA, Proveedor, Módulo, Disciplina, Grupo, Nivel, Vigencia, Tipo material, TAG, Código material, Ubicación, Sistema, Apertura, Cierre, Días, Última bitácora, Cerrado por, Descripción (valores tal como vienen en los datos; fechas en `AAAA-MM-DD`).
- No hay exportación a Excel ni botón de imprimir.
- Enlaces a otros tableros: solo «Volver al tablero principal» (`../../index.html`), en el título y como botón flotante.
- Teclado: Esc cierra la ventana.
- Guardado en el navegador: nada propio; solo el modo día/noche de `tema.js` (`cse.tema`).
- Textos de ayuda: los subtítulos de cada sección y gráfica citados arriba; etiqueta «Sin filtros: estás viendo todas las garantías del corte».
- Código presente sin uso desde la interfaz: la variante `openList(…, 'ab365')` (abiertas con más de 365 días).

#### Reglas de cálculo

- **Estados**: ABIERTA, CERRADA, SIN CLASIFICAR (`EST_ORD`); se muestran «Abierta», «Cerrada», «Sin clasificar» (`lblV`).
- **Abierta crítica**: `estado = ABIERTA` y (`dias > 180` o `nivel` ∈ {ALTO, CRÍTICO}) (`pass`, `kpis`).
- **Supera un año**: abierta con `dias > 365`. **Vieja en tarjeta de disciplina**: abierta con `dias > 180`.
- **Rangos de antigüedad (abiertas)**, vienen en `aging`: 0–90 días, 91–180 días, 181–365 días, Más de 365 días (`AG_ORD`). Las franjas del gráfico de puntos usan los cortes 90, 180 y 365.
- **Rangos de tiempo de cierre** (`durb`, calculado al cargar desde `duracion`): ≤ 30 → «0–30 días»; ≤ 90 → «31–90 días»; ≤ 180 → «91–180 días»; ≤ 365 → «181–365 días»; mayor → «Más de 365 días»; sin duración → vacío.
- **Color de la columna Días** (abiertas): > 180 rojo, > 90 naranja, resto rosa.
- **Niveles** (orden y color): CRÍTICO, ALTO, NORMAL, BAJO, Pendiente, Por confirmar, No disponible, Sin definir (`NIV_ORD`); los valores que no estén en esa lista se ordenan antes y van en gris.
- **Vigencia**: `vigencia` o «Sin registro» si viene vacía; orden VIGENTE, EXPIRADA, Sin registro; cualquier otro valor (en este corte hay «N/A») se ordena antes y va en gris. Se muestra con la primera letra en mayúscula y el resto en minúscula.
- **Disciplinas** (orden): Eléctrica, I&C, Mecánica, Civil, (sin dato).
- **Año de apertura**: primeros 4 caracteres de `fecha_apertura`; sin fecha → «Sin fecha».
- **Saldo abierto de un mes**: apertura en ese mes o antes, sin cierre en ese mes o antes, y sin contar las CERRADAS que no tienen fecha de cierre (`flow`).
- **Cerradas en el año**: `estado = CERRADA` y `fecha_cierre` del año de `today`; las cerradas sin fecha de cierre no cuentan.
- **Mediana**: valor en la posición `n ÷ 2` (hacia abajo) de la lista ordenada (sin promediar los dos centrales).
- **Resueltas pronto**: cerradas con `duracion ≤ 90`; **cierres de más de un año**: `duracion > 365`.
- **Topes**: 12 proveedores, 10 tipos de material, 10 ubicaciones.
- **Agrupaciones**: un valor vacío se agrupa como «(sin dato)» (`group`); cada grupo lleva total, abiertas y cerradas.
- **Formato**: números con miles `es-CO` sin decimales (`N`); porcentajes con 1 decimal y coma (`P`); fechas «dd-mmm-aaaa» (`fd`); meses «dic 26» (`ml`) y «Diciembre 2026» (`mll`).


---

<!-- 15_organigrama.md -->
### Organigrama ATIP (Organigrama/Ejecutable/Dashboard_Organigrama.html)

Título de la página: «Organigrama ATIP · Caño Sur Este · 2026». Es una página estática: las personas están escritas como tarjetas en el HTML y el script solo filtra, cambia de vista y abre la ficha.

#### Datos

- **No tiene constantes de datos en JavaScript.** Cada persona es un elemento HTML con atributos `data-*`; el script lee esos atributos.
- **Atributos de una tarjeta de persona** (los mismos en las tarjetas grandes `.card` y en las mini `.mcard`):

| Atributo | Contenido | ¿Lo usa el script? |
|---|---|---|
| `data-nombre` | Nombre completo en mayúsculas | Sí: búsqueda y ficha (nombre y texto alternativo de la foto) |
| `data-espec` | Especialidad (24 valores, p. ej. PLANEACION, CERTIFICACION, ELECTRICISTA, CONTROL, INSTRUMENTACION Y CONTROL, MECANICO ESTATICO, MECANICA ROTATIVA, MATERIALES, TRACKIN, PERFORACION, GARANTIAS, INCORPORACION DE ACTIVOS, LOGISTICO, HSE, CIVIL, KPI, COORDINADOR, los técnicos «… - T1A», y en Ecopetrol INTEGRADOR ATIP, LIDER ATIP, INTEGRADOR MATERIALES) | Sí: búsqueda y ficha |
| `data-cargo` | Cargo (INGENIERO, TECNICO, CERTIFICADOR, HSE, LOG, TEC EXP, y los cargos de Ecopetrol) | Sí: búsqueda y ficha |
| `data-area` | Área: ECOPETROL, ESTACIONES, EXTERIORES, MATERIALES, TRANSVERSAL o IDA | Sí: filtro por área, búsqueda, ficha y color |
| `data-extra-areas` | Lista separada por comas de otras áreas en las que también debe aparecer al filtrar (solo la tienen las 6 tarjetas de Ecopetrol) | Sí: filtro por área |
| `data-foto` | Imagen en línea (`data:`): foto JPEG en base64 o, si no hay foto, un SVG con las iniciales sobre un degradado del color del área | Sí: foto grande de la ficha |
| `data-cc` | Cédula (en Ecopetrol, el texto «ECP»; a veces «-») | **No** (solo se muestra en la tarjeta grande) |
| `data-ruta` | Ruta de viaje (p. ej. «Bog - Mor - Bog», «PG - Mor - Vll», «Remoto», «Ecopetrol», «-») | **No** (solo se muestra en la tarjeta grande) |
| `data-turno` | Turno: 1, 2, 3, 4, 1C, 2C, 1M, 2M, 3M o «-» | **No** (solo se muestra en la tarjeta grande) |

- Cada tarjeta lleva además `tabindex="0"`, `onclick="abrirModal(this)"` y `onkeydown` (Enter o barra espaciadora abren la ficha).
- **Volumen:** 160 tarjetas en total = 83 en la vista «Organigrama» (6 Ecopetrol + 4 coordinadores + 73 mini tarjetas) y 77 en la vista «Por área» (4 coordinadores + 73). Cada persona de APPLUS+ está escrita dos veces (una por vista).
- **Fuente y corte:** texto fijo. Encabezado: «corte 16 de octubre de 2026». Pie: «Generado 19-06-2026».
- **De fuera:** carga `../../Tema/tema.js?v=2` (modo día / noche, guarda `localStorage["cse.tema"]`) y la fuente Inter de Google Fonts. No hace `fetch` ni lee APIs.

#### Encabezado

- Título «Organigrama ATIP · Caño Sur Este» y, a su lado, el enlace «⌂ Volver al tablero principal» (`../../index.html`).
- Subtítulo: «Equipo de comisionamiento ECP-CSE M4 · 77 APPLUS+ · 6 Ecopetrol · corte 16 de octubre de 2026».
- A la derecha: «83» con la etiqueta «Total integrantes» (texto fijo).
- Interruptor ☀ / ☾ de modo día / noche (lo inserta `Tema/tema.js`).
- Pie: «APPLUS+ · Apoyo Técnico Integral a Proyectos (ATIP) · Caño Sur Este · Generado 19-06-2026».

#### Filtros

Los dos filtros se combinan (deben cumplirse ambos) y actúan sobre **las dos vistas a la vez** (función `aplicar`).

1. **Buscador** (`#search`)
   - Tipo: campo de texto. Texto de ayuda: «🔍 Buscar por nombre, cargo o especialidad...».
   - Valor inicial: vacío.
   - Cómo filtra: pasa a minúsculas lo escrito y busca la subcadena en `nombre + especialidad + cargo + área` de cada tarjeta. **No quita tildes** (hay que escribir igual que en el dato; los datos están casi todos sin tilde).
   - Se aplica en cada pulsación.
   - Cómo se limpia: borrando el texto (no hay botón ni tecla para limpiar).

2. **Área** (fichas en la barra)
   - Tipo: selección única entre 7 fichas: «Todos · 83», «Ecopetrol», «Estaciones», «Exteriores», «Materiales», «Transversal», «IDA» (función `filtrarArea`).
   - Opciones: fijas en el HTML (`data-a` = ALL, ECOPETROL, ESTACIONES, EXTERIORES, MATERIALES, TRANSVERSAL, IDA).
   - Valor inicial: «Todos · 83».
   - Cómo filtra: una tarjeta pasa si el área elegida es ALL, o es su `data-area`, o está en su `data-extra-areas`.
   - Cómo se limpia: pulsando «Todos · 83».

**A qué afectan:**
- Ocultan o muestran cada tarjeta (grandes y mini) de ambas vistas.
- En «Por área», una sección de área se oculta si no le queda ninguna tarjeta visible.
- En «Organigrama», un cuadro de equipo se oculta si no le queda ninguna mini tarjeta visible.
- **No cambian** las cifras, ni los contadores de cada cuadro o sección, ni el texto «Todos · 83». No hay mensaje de «sin resultados» (existe un estilo `.empty` que no se usa).
- Los títulos fijos («Cliente · Ecopetrol S.A.», «Equipo de liderazgo Ecopetrol», «Equipo Coordinación ATIP», «Equipos por especialidad», «Coordinación APPLUS+») y la caja del integrador APPLUS+ no se ocultan nunca.

#### Pestañas y vistas

Selector de dos botones (función `setView`); al cambiar vuelve a aplicar los filtros:

##### «Organigrama» (vista jerárquica, la inicial)

De arriba abajo:

1. **«Cliente · Ecopetrol S.A.»**
   - Una tarjeta grande centrada con la marca «INTEGRADOR ATIP» (jefe).
   - Rótulo «Equipo de liderazgo Ecopetrol» y una fila de tarjetas grandes con la marca «ECOPETROL» (3 líderes ATIP en una fila y, debajo, 1 líder ATIP y 1 integrador de materiales): 6 personas en total.
   - Estas tarjetas muestran: foto, nombre, especialidad · área, «CC ECP», abreviatura del cargo (JEFE, LÍDE, INT), «T -» y la ruta «Ecopetrol».
2. **Caja del integrador APPLUS+** (solo texto, sin persona): «APPLUS+ · ATIP CAÑO SUR ESTE» / «INTEGRADOR ATIP · EQUIPO DE PROFESIONALES INTEGRALES».
3. **«Equipo Coordinación ATIP»:** 4 tarjetas de coordinador que solo muestran foto, nombre y «COORDINADOR · ‹área›» (sin cédula, cargo, turno ni ruta, y sin marca adicional).
4. **«Equipos por especialidad»:** 16 cuadros de equipo en 5 filas. Cada cuadro tiene nombre, un contador (texto fijo) y una lista de mini tarjetas (foto pequeña, nombre con mayúscula inicial, especialidad).

| Fila | Cuadro (nombre visible) | Contador | Especialidades que agrupa |
|---|---|---|---|
| 1 | EQUIPO PLANEACIÓN | 3 | PLANEACION |
| 1 | EQUIPO CERTIFICACIÓN | 5 | CERTIFICACION |
| 2 | EQUIPO MATERIALES | 10 | MATERIALES, PERFORACION, TRACKIN, GARANTIAS |
| 2 | EQUIPO INCORPORACIÓN DE ACTIVOS | 7 | INCORPORACION DE ACTIVOS |
| 3 | EQUIPO LOGÍSTICA | 2 | LOGISTICO |
| 3 | EQUIPO HSE | 2 | HSE |
| 4 | EQUIPO CIVIL | 2 | CIVIL |
| 4 | EQUIPO ELÉCTRICO | 9 | ELECTRICISTA |
| 4 | EQUIPO INSTRUMENTACIÓN Y CONTROL | 12 | CONTROL, INSTRUMENTACION Y CONTROL |
| 4 | EQUIPO MEC. ESTÁTICA | 5 | MECANICO ESTATICO |
| 4 | EQUIPO MEC. ROTATIVA | 3 | MECANICA ROTATIVA |
| 5 | EQUIPO SEGUIMIENTO KPI | 1 | KPI |
| 5 | TÉCNICOS ELÉCTRICOS | 4 | TECNICO ELECTRICISTA - T1A |
| 5 | TÉCNICOS INSTRUMENTACIÓN & CONTROL | 4 | INSTRUMENTACION Y CONTROL - T1A |
| 5 | TÉCNICOS ESTÁTICOS | 2 | TECNICO MECANICA ESTATICA - T1A |
| 5 | TÉCNICOS ROTATIVOS | 3 | TECNICO MECANICA ROTATIVA - T1A |

Las filas 1 a 3 tienen 2 cuadros; las filas 4 y 5 tienen 5. Un cuadro mezcla personas de varias áreas (cada mini tarjeta conserva su `data-area`, que es lo que usa el filtro por área).

##### «Por área» (vista plana)

1. **«Coordinación APPLUS+»:** las 4 tarjetas grandes de coordinador, con la marca «COORDINADOR».
2. **Cinco secciones**, cada una con su nombre y un contador (texto fijo): «ESTACIONES · 25 personas», «EXTERIORES · 19 personas», «MATERIALES · 10 personas», «TRANSVERSAL · 13 personas», «IDA · 7 personas». Dentro, una rejilla de tarjetas grandes.
3. **Ecopetrol no aparece en esta vista** (no hay sección ni tarjetas de Ecopetrol; con la ficha «Ecopetrol» elegida la vista queda sin tarjetas).

**Tarjeta grande** (vista «Por área» y bloque Ecopetrol): foto circular; nombre; especialidad · área; tres etiquetas: «CC ‹cédula›», abreviatura del cargo (ING, TÉC, CERT, HSE, LOG, INT, JEFE, LÍDE) y «T ‹turno›» (con color según el turno); y la ruta en cursiva.

##### Modo día / noche

Interruptor común del sitio (`Tema/tema.js`), ver `01_portada.md`.

#### Cifras

Todas son **texto fijo** del HTML (no se calculan ni cambian con los filtros) y ninguna responde al clic.

| Nombre visible | Valor | Texto secundario |
|---|---|---|
| «Total integrantes» | 83 | – |
| «Ecopetrol» | 6 | «cliente / interventoría» |
| «Estaciones» | 25 | «facilidades / planta» |
| «Exteriores» | 19 | «redes / locaciones» |
| «Materiales» | 10 | «control de materiales» |
| «Transversal» | 13 | «planeación / HSE / KPI» |
| «IDA» | 7 | «integridad de activos» |

También son texto fijo: «Todos · 83» (ficha de área), el contador de cada cuadro de equipo, «N personas» de cada sección y «77 APPLUS+ · 6 Ecopetrol» del subtítulo.

#### Gráficas

No tiene (el organigrama es una composición de tarjetas con líneas decorativas, no una gráfica calculada).

#### Tablas

No tiene.

#### Detalles y ventanas emergentes

**Ficha de persona** (`abrirModal`):

- La abre: clic en cualquier tarjeta de persona (grande o mini, en las dos vistas), o Enter / barra espaciadora con la tarjeta enfocada.
- Muestra:
  - Franja superior con el color del área y botón «×».
  - Foto grande circular (la misma imagen de `data-foto`).
  - Nombre.
  - Línea «‹especialidad› · ‹cargo›».
  - Etiqueta con el área.
  - Tres campos: «Cargo», «Especialidad» y «Área de trabajo» (muestran «—» si el dato está vacío).
  - Ayuda: «Pulsa ESC, haz clic fuera del recuadro o en × para cerrar.»
- **No muestra** cédula, turno ni ruta, aunque la tarjeta los tiene (hay estilos preparados para un campo de turno que no se usa).
- Se cierra (`cerrarModal`) con «×», con clic en el fondo o con `Esc`. Mientras está abierta se bloquea el desplazamiento de la página.

#### Formularios y escritura

No tiene (solo el buscador, que no envía nada).

#### Exportar y otros

- Exportar / imprimir: no tiene.
- Enlaces: «Volver al tablero principal» junto al título y un botón flotante «⌂ Volver al tablero principal» abajo a la derecha, que aparece cuando el enlace del título deja de verse al desplazarse (con `IntersectionObserver`; si el navegador no lo tiene, aparece al bajar más de 220 px). Ambos van a `../../index.html`.
- Teclado: `Esc` cierra la ficha; Enter y barra espaciadora abren la ficha de la tarjeta enfocada (todas las tarjetas son enfocables con Tab).
- Guardado en el navegador: solo `cse.tema` (modo día / noche).

#### Reglas de cálculo

- **Filtro combinado** (`aplicar`): visible = (área elegida es ALL **o** igual a `data-area` **o** incluida en `data-extra-areas`) **y** (búsqueda vacía **o** contenida en «nombre especialidad cargo área» en minúsculas).
- **Áreas adicionales de las tarjetas de Ecopetrol** (hacen que aparezcan al filtrar por esas áreas en la vista «Organigrama»): el integrador ATIP en ESTACIONES, MATERIALES, TRANSVERSAL, IDA y EXTERIORES; dos líderes en ESTACIONES, TRANSVERSAL, IDA; otros dos líderes en EXTERIORES, TRANSVERSAL, IDA; el integrador de materiales en MATERIALES. (Son las 6 tarjetas de Ecopetrol.)
- **Visibilidad de contenedores:** sección de área visible si tiene alguna `.card` visible; cuadro de equipo visible si tiene alguna `.mcard` visible.
- **Color por área** (tarjeta, foto, ficha): ESTACIONES azul claro, EXTERIORES violeta, MATERIALES naranja, TRANSVERSAL verde, IDA ámbar, ECOPETROL dorado.
- **Color de la etiqueta de turno:** clases `t-1`, `t-2`, `t-3`, `t-4`, `t-1C`, `t-2C`, `t-1M`, `t-2M`, `t-3M`; «T -» (clase `t-x`) sin color propio.
- **Foto de reserva:** quien no tiene foto lleva un SVG con sus iniciales sobre el degradado de su área (15 de las 160 tarjetas del archivo original).

##### Dudas (los números fijos no coinciden con las tarjetas que hay)

- Las cifras por área suman 80 (6 + 25 + 19 + 10 + 13 + 7), no 83; la diferencia parece ser que los 4 coordinadores no se cuentan igual en todas las áreas.
- La sección «TRANSVERSAL» dice «13 personas» y contiene 12 tarjetas.
- El cuadro «EQUIPO INSTRUMENTACIÓN Y CONTROL» dice 12 y contiene 11 mini tarjetas (los 16 contadores suman 74 y hay 73 mini tarjetas).
- El encabezado dice «corte 16 de octubre de 2026» y el pie «Generado 19-06-2026».
- No se puede saber por el código si la ausencia de Ecopetrol en la vista «Por área» es intencional.


---

<!-- 16_schedule.md -->
### Schedule de personal ATIP (Schedule/Avisos/Schedule_ATIP_Publico.html)

Título de la página: «Schedule ATIP · Caño Sur Este». Es la única pieza del sitio que **lee y escribe en línea** (Supabase), además de guardar cosas en el navegador. Todas las funciones citadas están en el único `<script>` del archivo.

#### Datos

##### Constantes de datos

- **`EMBED`** — el schedule incrustado en la página:
  - `fuente` (nombre del archivo Excel de origen), `hoja` («CAÑO SUR ATIP 12x9 HAB»), `generado` (texto «dd-mm-aaaa hh:mm»).
  - `fechas[]` — fechas ISO, una por columna (456 días: 2026‑04‑01 a 2027‑06‑30).
  - `personas[]` (87) — `{nombre, cc, hab, ruta, esp, cargo, turno, area, c[], desp?}`. `c[]` es el código de turno de cada fecha (misma longitud y orden que `fechas`). `cc` viene **vacía** en todos (las cédulas no se publican). `hab` es la habitación base en texto. `desp` (solo en algunas) es el nombre de la persona debajo de la cual debe aparecer.
  - `hab` — `{hoja: «HABITACIONES CSE», fechas[] (343 días: 2026‑07‑23 a 2027‑06‑30), filas[]}`; cada fila (75) es `{hotel, hab, terna, nombre, c[], alt?, rubFuera?}`: una persona asignada a una habitación (o un cupo sin nombre). `alt` = habitación alterna en formato `HOTEL|HAB`; `rubFuera` = 1 si los días RUB duerme fuera. En el archivo actual: 8 hoteles, 27 habitaciones.
  - `vuelos[]` — viajes ya editados que vienen incrustados: `{id, nombre, src:{f, t}, f, h, nota, por, off?}`.
- **`DATA`** (variable): es `EMBED`, salvo que exista `localStorage["schedATIP.data"]` (un Excel cargado en este navegador), que entonces lo sustituye (función `load`).
- **`CODES`** — los 16 códigos de turno con etiqueta, color y grupo (ver Reglas de cálculo). **`DARK`** — colores de fondo que llevan texto blanco. **`GROUPS`** — los 6 grupos y su orden en la pestaña HOY. **`ESTADOS`**, **`GNAME`** — nombres visibles de los grupos. **`MF`** — definición de los 7 filtros tipo Excel. **`AV`** — los 3 avisos programados. **`FESTCO`** — 10 festivos. **`VHOJAS`** — las 6 rutas de vuelo. **`VAREAS`** — 23 áreas para la solicitud de vuelo. **`VCFG0`** — datos fijos de la solicitud. **`CAP`** = 2 (camas por habitación). **`TERNA`** = 3.

##### Fuente y fecha que muestra

- Subtítulo: «Campo Caño Sur Este · **‹fecha seleccionada›** (hoy) · ‹N› personas · generado ‹DATA.generado›».
- Existe un texto más largo (`#src`: «Incluido: ‹archivo› · hoja ‹hoja› · N personas · ‹primera fecha› a ‹última› · generado …», o «Cargado desde el navegador: …») pero está **oculto** siempre.

##### Datos que vienen de fuera

**Supabase** (constantes `SB_URL`, `SB_KEY` —clave publicable— y `TBL`; no se copian aquí). La librería `@supabase/supabase-js@2` se carga desde jsDelivr al iniciar (`loadSB`, `initSync`).

| Qué | Cómo | Para qué |
|---|---|---|
| Tabla `schedule_movimientos` (columnas usadas: `id`, `ts`, `por`, `tipo`, `txt`, `datos`) | `select *` ordenado por `id` al iniciar (`initSync`) | Reconstruir todos los cambios hechos en la plataforma (`rebuild`) |
| La misma tabla, filas con `id` mayor que el último visto | cada 60 s (`pull`) y después de cada escritura | No perder cambios si falla el tiempo real |
| Tiempo real, canal `schedule-mov` | suscripción a `INSERT` y `DELETE` de la tabla | Aplicar al instante lo que hacen otros (`onRow`); ante un borrado, recargar todo 0,8 s después (`fullReload`) |
| RPC `quien_soy(p_clave)` → `[{nombre, admin}]` | al entrar a edición (`login`) | Validar la clave personal y saber quién es y si es administrador |
| RPC `registrar_movimiento(p_clave, p_por, p_tipo, p_txt, p_datos)` | en cada cambio (`commit`) | **Única escritura de datos**: inserta un movimiento |
| RPC `borrar_movimientos(p_clave, p_ids)` | al borrar movimientos (`borrarMov`) | Borrar movimientos (solo administrador) |
| RPC `ver_directorio(p_clave)` → `[{nombre, cc, correo}]`; si no existe, `ver_cedulas(p_clave)` → `[{nombre, cc}]` | con la clave (`loadCC`) | Cargar cédulas y correos **solo en memoria** |

**Otras librerías bajo demanda:** `xlsx@0.18.5` (leer Excel, `loadXLSX`) y `xlsx-js-style@1.2.0` (generar Excel con formato, `loadXS`), ambas desde jsDelivr.

**`localStorage`:**

| Clave | Contenido |
|---|---|
| `schedATIP.edits` | Copia local de los cambios: `{ov, mv, log, np, rm, vu}` (variable `ED`) |
| `schedATIP.data` | Schedule cargado desde un Excel en este navegador |
| `schedATIP.clave` | Clave personal de edición |
| `schedATIP.editor` | Nombre del usuario que devolvió `quien_soy` |
| `schedATIP.admin` | `"1"` / `"0"` |
| `schedATIP.seen` | Fecha y hora en que se marcaron los movimientos como vistos |
| `schedATIP.cfg` | Hora y activo/inactivo de cada aviso |
| `schedATIP.sound` | `"1"` si los avisos con sonido están activos |
| `schedATIP.log.‹aaaa-mm-dd›` | Avisos dados ese día (máximo 30) |
| `schedATIP.done.‹id›` | Fecha del último día en que se dio cada aviso |
| `schedATIP.vuelos` | `{cfg (datos fijos), off (viajes desmarcados), mail (correos escritos a mano), doc (cédulas escritas a mano)}` |
| `cse.tema` | Modo día / noche (compartido con el resto del sitio) |

**APIs del navegador:** Web Audio (timbre), `Notification` (avisos de Windows), evento `storage` (sincronizar pestañas cuando no hay conexión).

#### Encabezado

- Título «Schedule de personal · ATIP» + enlace «⌂ Volver al tablero principal» (`../../index.html`).
- Subtítulo (ver arriba).
- Botones:
  - «✎ Modo edición» → «✎ Modo edición · activo».
  - «⎋ Cambiar usuario» (oculto hasta que hay sesión; entonces «⎋ ‹primer nombre› · cambiar usuario»). Título: «Cerrar la sesión de este usuario en este computador».
  - «🔕 Avisos con sonido» → «🔔 Avisos con sonido · activos».
  - Interruptor ☀ / ☾ (propio de esta página, no el de `Tema/tema.js`).
- Barra de aviso en modo edición: «✎ Modo edición activo (**‹usuario› · administrador**): en **Calendario** haz clic en una casilla para cambiar un día, o **arrastra** el mouse sobre varias casillas (varios días y/o varias personas) para un cambio masivo · **Ctrl+clic** agrega o quita casillas · **Mayús+clic** selecciona hasta ahí; en **Habitaciones** usa **⇄** junto a una persona para trasladarla. Cada cambio queda registrado en Movimientos.»
- Caja inferior: estado de conexión (solo se ve si empieza por «Sin conexión…»), «⬇ Exportar Excel (calendario y hoteles)», «⬇ Exportar CSV (calendario)» y «Volver a la versión incluida» (solo visible si hay un Excel cargado en el navegador).

#### Filtros

##### Barra común (encima de las pestañas)

1. **Fecha** (`#fDate`) — selector de fecha con «◀», «Hoy» y «▶». Valor inicial: hoy. Es la «fecha seleccionada» de todo el tablero: cifras, HOY, PRÓXIMOS DÍAS (21 días desde ella), columna resaltada del calendario, estado de las habitaciones, fichas. No la toca «Limpiar filtros». Si la página pasa de medianoche con «hoy» seleccionado, avanza sola al nuevo día.
2. a 8. **Siete filtros tipo Excel** (`MF`, `drawMF`, `openMF`): botón «‹nombre› ▾» que abre una lista de casillas.

| Nombre visible | Valor de cada persona |
|---|---|
| «Personas» | nombre |
| «Área» | área o «(vacío)» |
| «Especialidad» | especialidad o «(vacío)» |
| «Cargo» | cargo o «(vacío)» |
| «Turno» | turno o «(vacío)» |
| «Hotel» | hotel donde duerme en la fecha seleccionada, o «(vacío)» |
| «Estado del día» | según el código de la fecha seleccionada: Ingresa, En campo, Sale, Remoto, Descanso, Novedad, Sin código |

   - Opciones: los valores presentes entre las personas que pasan **los demás** filtros, en orden alfabético, cada uno con su conteo.
   - Dentro de la lista: buscador («Buscar en ‹nombre›…»), «(Seleccionar todo)» con contador «N de M», casillas, y botones «Quitar filtro», «Cancelar», «Aceptar». `Enter` con texto en el buscador marca todo lo visible y vacía el buscador; `Enter` con el buscador vacío equivale a «Aceptar». Clic fuera cierra sin aplicar.
   - Valor inicial: sin filtro (todo marcado). En «Personas» es al revés: arranca sin nada marcado, con la ayuda «Escribe parte del nombre y presiona **Enter** (o marca la casilla): queda fijado y puedes buscar el siguiente.», y muestra las personas fijadas como fichas con «✕» («Ninguna persona fijada todavía»).
   - Queda sin filtro si no se marca nada o si se marca todo (salvo en «Personas»).
   - Con filtro activo el botón muestra «(N)» y debajo de la barra aparece un resumen «‹nombre›: v1, v2, v3, v4 +N».
9. **«Buscar persona o cédula…»** (`#fTxt`) — texto contenido en el nombre (sin tildes ni mayúsculas) o, si son 3 dígitos o más, contenido en la cédula. Si se escriben 4 dígitos o más y las cédulas no están cargadas, pide la clave una sola vez.
10. **«✕ Limpiar filtros»** — quita los 7 filtros, el texto y el hotel de la pestaña Habitaciones.

**A qué afectan:** cifras de arriba, HOY, PRÓXIMOS DÍAS, CALENDARIO y las ventanas de grupo. **No afectan** a HABITACIONES (solo su propio selector de hotel), VUELOS (tiene sus filtros), AVISOS Y MOVIMIENTOS ni a las exportaciones (siempre salen todas las personas).

##### Propios de cada pestaña

- **CALENDARIO:** casilla «Mostrar datos (ruta, especialidad, cargo, turno, área)» — marcada al inicio; muestra u oculta las columnas de datos.
- **HABITACIONES:** selector «Todos los hoteles» (opciones: hoteles existentes; afecta a tarjetas, cifras y ventanas de habitaciones) y casilla «Ver como calendario».
- **VUELOS:** «Desde» (hoy) y «Hasta» (hoy + 13 días); botones «1 semana», «2 semanas», «3 semanas» (ponen Hasta = Desde + 6 / 13 / 20 días); casillas «Ingresos (E)» y «Salidas (DS/RS)» (marcadas); «Buscar pasajero…» (nombre o dígitos de cédula); y las cifras «Ingresos» / «Salidas», que al tocarlas filtran las rutas.
- **Dentro de las ventanas con tabla** (`tableFilter`): buscador «Buscar en esta tabla…», contador «N de M», un «▾» por columna con lista de casillas (igual que los filtros tipo Excel) y «✕ Limpiar filtros». Solo en tablas con 2 filas o más.

#### Pestañas y vistas

Seis pestañas (al abrir está activa **CALENDARIO**):

1. **HOY** — 6 paneles con las personas de la fecha seleccionada por grupo.
2. **PRÓXIMOS DÍAS** — tabla de 21 días. Nota: «Ingresos y salidas de los próximos 21 días desde la fecha elegida (respeta los filtros). Toca un nombre para ver su schedule.»
3. **CALENDARIO** — cuadrícula persona × día, con leyenda de códigos.
4. **HABITACIONES** — cifras, tarjetas por hotel y habitación (o cuadrícula con «Ver como calendario»). Si los datos no traen hoja de habitaciones: «El archivo no trae la hoja HABITACIONES CSE.» Leyenda: «Negrita = en campo esa noche · rojo = cruce (más de 2 en campo en una habitación de 2 camas) · rosado = trasladado a mano.»
5. **✈ VUELOS** — solicitud de vuelo calculada desde el schedule.
6. **AVISOS Y MOVIMIENTOS** — con un globo que cuenta los movimientos sin ver.

Modos:

- **Modo edición** (`btnEdit`): pide la clave personal si no hay sesión. Activo: aparece la barra de aviso, «＋ Agregar persona», «＋ Nueva habitación / hotel», «✎ Renombrar hotel», los botones de cada habitación, el «⇄» de cada persona, los botones de cambio en la barra de selección y las casillas para borrar movimientos; el clic en una casilla del calendario abre el editor. Al entrar intenta cargar cédulas y correos.
- **Avisos con sonido** (`btnSound`): activa o desactiva el timbre (al activarlo suena una vez).
- **Día / noche** (`btnTema`): guarda `cse.tema`.
- **Con conexión / sin conexión:** si no logra conectar con Supabase, los cambios quedan solo en este navegador y se muestra «Sin conexión a la base en línea: los cambios quedan solo en este navegador (‹error›).»

#### Cifras

##### Arriba (9), función `render`

Se calculan sobre las personas **filtradas** y la fecha seleccionada. Al hacer clic en las 8 primeras se abre la ventana con la lista (ver Detalles).

| Nombre visible | Cálculo | Texto secundario |
|---|---|---|
| «En campo» | grupo campo + grupo ingresa (códigos T, RUB, E); «–» si la fecha no está en el schedule | «incluye los que ingresan» |
| «Ingresan» | grupo ingresa (E) | «entrada a turno» |
| «Salen» | grupo sale (DS, RS, S) | «DS / RS / cambio» |
| «Ingresan mañana» | grupo ingresa del día siguiente | la fecha del día siguiente |
| «Salen mañana» | grupo sale del día siguiente | «DS / RS / cambio» |
| «Remoto» | grupo remoto (R) | «trabajo en casa» |
| «Descanso» | grupo descanso (D) | «fuera de turno» |
| «Novedades» | grupo novedad (V, C, CD, L, I, M, NR, DF y cualquier código desconocido) | «vacaciones, licencias…» |
| «Próximo aviso» | con sonido activo: hora del próximo aviso activo de hoy que aún no se ha dado, o «mañana»; con sonido apagado: «apagado» (`nextAviso`) | «N movimiento(s) sin ver» / «N movimiento(s)» / «sin movimientos» (`renderMov`). Sin clic. |

##### HABITACIONES (6), función `renderHab`

Sobre las habitaciones del hotel elegido y la fecha seleccionada. Clic → ventana con el detalle.

| Nombre visible | Cálculo | Texto secundario |
|---|---|---|
| «Ocupadas» | «N / total»: habitaciones con al menos una persona en cama esa noche | «con alguien en campo esa noche» |
| «Libres» | total − ocupadas | «nadie en campo» |
| «Personas alojadas» | suma de personas en cama esa noche | «en campo esa noche» |
| «Cruces» | habitaciones con más de 2 personas en cama (resaltada si > 0) | «más de 2 en campo» |
| «Asignadas» | personas con nombre asignadas a esas habitaciones | «total en ternas» |
| «Traslados» | número total de traslados registrados (no depende del hotel) | «hechos en la plataforma» |

Si la fecha seleccionada está fuera de la hoja de habitaciones aparece antes la tarjeta «Fuera de rango» («la hoja va de ‹fecha› a ‹fecha›»).

##### VUELOS (4), función `renderVuelos`

Sobre los viajes del rango que están marcados para la solicitud.

| Nombre visible | Cálculo | Texto secundario | Clic |
|---|---|---|---|
| «Vuelos» | viajes marcados | «en la solicitud» | muestra todas las rutas |
| «Ingresos» | viajes de ingreso | «E · hacia campo» | deja solo las rutas de ingreso (otra vez = todas) |
| «Salidas» | viajes de salida | «DS / RS · desde campo» | deja solo las rutas de salida |
| «Pasajeros» | personas distintas | «personas distintas» | muestra todas las rutas |

Además: «● Cédulas: N disponibles» / «● Cédulas no cargadas [🔑 Ver con mi clave]» y «● Correos: N disponibles» / «● Correos no cargados».

##### Barra de selección del calendario (`paintSel`)

Al seleccionar casillas aparece abajo: «N día(s) seleccionado(s) · M personas», el rango («del ‹fecha› al ‹fecha› (N fechas)»), y las sumas «En campo (T+E+RUB)», «Remoto», «Descanso», «Salida (DS/RS/S)», «Novedades» y «Sin código», más el conteo por código. Con varias personas, una tabla por persona (ver Tablas).

##### AVISOS Y MOVIMIENTOS

Contadores: total de «Movimientos», de «📅 Cambios de schedule (turnos)», de «🏨 Cambios de hoteles (habitaciones)» y de «✈ Movimientos de viaje editados».

#### Gráficas

No tiene. Lo visual son cuadrículas de casillas de colores (calendario, calendario de habitaciones, mini calendarios de las fichas); se describen en Tablas.

#### Tablas

1. **HOY — 6 paneles** (`render`), en este orden: «Ingresan (entrada a turno)», «En campo», «Trabajo remoto», «Novedades», «En descanso», «Salen (DS / RS / cambio de turno)», cada uno con su conteo. Cada persona es una ficha: nombre (clic → ficha de la persona), en Novedades y Salen además «· ‹descripción del código›», y debajo «especialidad · área · habitación». Vacío: «Nadie». Clic en el título del panel → ventana del grupo. Si la fecha no está en el schedule aparece antes el panel «Fuera del schedule» («La fecha no está en el schedule cargado.»).
2. **PRÓXIMOS DÍAS** (`#tProx`): columnas Día | En campo (número) | Ingresan | Salen | Novedades (listas de nombres con la especialidad entre paréntesis; clic en un nombre → ficha). Una fila por día, 21 días desde la fecha seleccionada (se saltan los que no están en el schedule); la fila de hoy va resaltada. Sin orden, búsqueda ni paginación.
3. **CALENDARIO** (`renderCal`, `calHead`): 
   - Cabecera de 3 filas como el Excel: mes («ENERO 2027»; solo 3 letras si el tramo tiene 2 días o menos), número del día y día de la semana (fines de semana marcados).
   - Columnas fijas a la izquierda: «Funcionario» y, si «Mostrar datos» está marcado, «CC» (solo si hay cédulas cargadas), «Ruta», «Espec.», «Cargo», «Turno», «Área».
   - Una columna por cada fecha del schedule (las 456; sin paginación). La columna de la fecha seleccionada va resaltada y, al cambiar de fecha, el desplazamiento horizontal salta a ella dejando 7 días antes (`irAlDia`).
   - Una fila por persona filtrada, ordenada con `sortP`. Quien ya no tiene turnos desde hoy sale atenuado, con «· ya salió».
   - Cada casilla: el código con su color; borde especial si fue «cambiado en la plataforma»; al pasar el cursor «‹nombre› · ‹fecha› · ‹descripción›».
   - Leyenda con los 16 códigos y «cambiado en la plataforma».
   - Clic en el nombre → ficha de la persona. Clic en una casilla: fuera de edición la selecciona (barra de sumas); en edición abre el editor. Arrastrar selecciona un rectángulo; Ctrl/Cmd+clic agrega o quita; Mayús+clic extiende desde la última casilla.
4. **Barra de selección — tabla por persona:** Persona | Campo | Remoto | Descanso | Salida | Novedad | Sin código (si hay) | Total.
5. **HABITACIONES — tarjetas** (`renderHab`): un bloque por hotel («‹hotel› N/M ocupadas») y una tarjeta por habitación: número, estado («CRUCE», «libre» o «n/2 camas») y sus ocupantes «T‹terna› · ‹nombre›» con el código del día; en negrita si está en cama esa noche, «⇄» y color rosado si fue trasladado; los huecos de la terna salen como «cupo disponible». Clic en la tarjeta → ventana de la habitación; clic en un nombre → ficha de la persona.
6. **HABITACIONES — «Ver como calendario»** (`#hCal`): por habitación, una fila resumen (número de personas en cama cada día; «!» y rojo si hay cruce; verde si libre) y una fila por ocupante con su código los días que duerme ahí («·» los demás). Columnas: todas las fechas de la hoja de habitaciones.
7. **VUELOS — rutas** (`renderVuelos`): un bloque por ruta, primero las 6 fijas en su orden y luego otras: «ORIGEN ✈ DESTINO» (🚐 si es por tierra), «Ingreso a campo» / «Salida de campo», «N pasajero(s)». Dentro, una columna por día («‹fecha› N pax») con los pasajeros en orden alfabético: casilla para incluirlo en la solicitud, nombre (clic → ficha), aviso «●CC» si falta la cédula y «●@» si falta el correo (no se pide por tierra), el área o «editado», y «✎» para cambiar ese viaje. Vacío: «No hay ingresos ni salidas en ese rango.»
   - Panel «Faltan datos obligatorios N»: una fila por pasajero con casillas para escribir la cédula y el correo que falten. Sin la clave cargada muestra en su lugar «🔒 Las cédulas y correos están protegidos. Entra con tu clave para cargarlos y poder descargar la solicitud.» y «🔑 Cargar con mi clave».
   - Panel «Sin ruta de vuelo N»: personas con ingreso o salida en el rango cuya ruta no es de vuelo, con «✎» para asignarles una.
8. **AVISOS Y MOVIMIENTOS:**
   - «✈ Movimientos de viaje editados N» (`renderVEd`, solo si hay): Persona | Según el schedule | Cómo viaja | Observación | «✎ Editar». Si el schedule de la persona cambió: «Sin efecto: el schedule de esa persona cambió».
   - «Movimientos N» en dos columnas (`renderMov`): «📅 Cambios de schedule (turnos)» (todo lo que no es de tipo «Habitación»: Turno, Persona, Hotel, Vuelo) y «🏨 Cambios de hoteles (habitaciones)» (tipo «Habitación»). Cada entrada: fecha y hora, tipo, autor y texto; las posteriores a «visto» van marcadas; máximo 300 por columna, de la más reciente a la más antigua. En edición, cada una lleva casilla para borrar.
   - «Horarios de los avisos»: por aviso, casilla «activo», hora y nombre.
   - «Avisos de hoy»: hora, título y texto de cada aviso dado hoy («Sin avisos todavía.»).

**Orden de personas** (`sortP`): primero quienes siguen activos, luego por área y por nombre; las personas agregadas con «Ubicar después de» van justo debajo de esa persona.

#### Detalles y ventanas emergentes

Hay una sola ventana (`#modal`) que cambia de contenido. Se cierra con «✕», con clic fuera o con `Esc`.

1. **Grupo** (`openGroup`) — la abren las cifras de arriba y los títulos de los paneles de HOY. Título «‹grupo› · ‹fecha› · N»; subtítulo con el conteo por área + «· toca un nombre para ver su schedule». Tabla con filtros: # | Funcionario | CC (si hay) | Espec. | Cargo | Área | Turno | Ruta | Habitación | Código.
2. **Persona** (`openPerson`) — la abre cualquier nombre. Título = nombre; subtítulo «especialidad · cargo · área · turno N». Muestra:
   - Tabla: CC (si hay) | Ruta | Habitación (‹fecha›) | Hoy (código y descripción) | Próximo ingreso | Próxima salida.
   - Mini calendario de 35 días (desde 3 días antes de la fecha seleccionada hasta 31 después), con los cambios marcados.
   - «Movimientos de esta persona»: hasta 8 entradas del registro que la nombran.
   - Si no está en el schedule: «No aparece en la hoja del schedule» / «Esta persona está en la hoja de habitaciones pero no en el schedule 12x9.»
3. **Habitaciones por cifra** (`openHab`) — «Habitaciones ocupadas», «Habitaciones libres», «Personas alojadas», «Cruces de habitación», «Asignación de habitaciones» + « · ‹fecha›», «N habitaciones». Tabla con filtros: Hotel | Habitación | En campo esa noche | Terna asignada (código del día).
4. **Traslados** (`openHab("hmov")`) — «Traslados de habitación», «N registrados». Tabla: Persona | De | A | Desde | Por. Vacío: «Ninguno. Activa el modo edición y usa ⇄ en Habitaciones.»
5. **Habitación** (`openRoom`) — «‹hotel› · ‹habitación›», «Ocupación de la habitación · toca un nombre para ver su schedule». Cuadrícula de 31 días (3 antes, 27 después): una fila por ocupante con su código los días que está ahí, y la fila «En campo» con el número por día (rojo si hay cruce).
6. **Editor de casilla**, **Trasladar**, **Nueva habitación / Cambiar habitación**, **Renombrar hotel**, **Asignar persona**, **Agregar persona**, **Movimiento de viaje** — son formularios; ver la sección siguiente.
7. **Aviso emergente** (`#toast`, `flash`): título, texto y botón «Entendido». Lo usan los avisos programados, los movimientos nuevos de otras personas («Nuevo movimiento en el schedule», con timbre si el sonido está activo) y las confirmaciones de cada cambio propio.
8. **Barra de selección** (`#bulk`): fija abajo mientras haya casillas seleccionadas; «✕ Quitar selección».

#### Formularios y escritura

##### Reglas generales de escritura (`commit`, `login`)

- **Todo cambio compartido pasa por una sola puerta:** `registrar_movimiento(p_clave, p_por, p_tipo, p_txt, p_datos)`. Se envía la clave personal, el nombre del usuario, un tipo («Turno», «Habitación», «Hotel», «Persona», «Vuelo»), un texto legible y un objeto `datos` con el cambio (más `cid`, un identificador de esta pestaña para no avisarse a sí misma).
- **Clave personal:** se pide con «Tu clave personal de edición del schedule» y se valida con `quien_soy`. Mensajes: «Clave incorrecta.», «Los usuarios aún no están activados en Supabase (falta correr el código SQL de usuarios).», «Para editar se necesita conexión con la base en línea.» Si el servidor rechaza la clave al guardar, se cierra la sesión y avisa «No se guardó el cambio: ‹mensaje›».
- **Sin conexión:** el cambio se aplica y se anota solo en `localStorage["schedATIP.edits"]`.
- **Con conexión, la base manda:** al conectar, el estado local se descarta y se reconstruye con las filas de la tabla (`rebuild`). Cada fila aplica su `datos` (`applyEvent`) y se añade al registro de movimientos.
- «⎋ Cambiar usuario»: confirma y borra clave, usuario y permiso de este navegador; sale del modo edición.

##### Qué se puede escribir en línea

| Acción | Dónde | Validaciones | Qué envía (`tipo` · `datos`) |
|---|---|---|---|
| **Cambiar el código de un día** (`openCell`, `setCell`) | Clic en una casilla del calendario, en edición. Muestra «Código actual» y, si ya fue cambiado, el original; 16 botones de código, «Dejar vacío», «Restaurar el original» y «Aplicar también a los siguientes [0–30] días». | Solo fechas dentro del schedule; se ignoran los días que ya tienen ese código. | Turno · `{k:"ov", cambios:[{nombre, fecha, code}]}` (`code: null` = volver al original). Texto: «‹nombre› · ‹fecha›: A → B · …» |
| **Cambio masivo** (`setBulk`) | Botones de la barra de selección: los 16 códigos, «Restaurar original», «Dejar vacío». | «Las casillas ya tenían ese código.» si no cambia nada; confirma «¿Cambiar N casilla(s) de M persona(s) a: ‹destino›?» | Turno · `{k:"ov", cambios:[…]}`. Texto: «‹nombre› · ‹f1› a ‹f2› (N días) \| … → ‹destino›» |
| **Trasladar de habitación** (`openMove`, `doMove`) | «⇄» junto a una persona en Habitaciones. Fecha «Desde» (por defecto la seleccionada) y tabla Hotel \| Habitación \| En campo hoy \| Máx. próximos 14 días \| «Trasladar aquí», ordenada con las de más cupo primero. «🚪 Quitar del hotel» la deja sin habitación. | No hace nada si el destino es el mismo. | Habitación · `{k:"mv", mv:{n, nombre, de, a, desde, por, ts}}` (`a:""` = sin hotel) |
| **Nueva habitación / hotel** (`newRoom`, `roomForm`) | «＋ Nueva habitación / hotel». Campos «Hotel» (lista de existentes o uno nuevo) y «Habitación». | «Escribe el hotel y la habitación.»; «‹x› ya existe.» | Hotel · `{k:"rm", op:"add", key}` |
| **Cambiar número u hotel de una habitación** (`editRoom`) | «✎» en la tarjeta. | «‹x› ya existe. Para juntar personas usa el traslado (⇄).» | Hotel · `{k:"rm", op:"ren", de, a}` |
| **Renombrar hotel** (`renHotel`) | «✎ Renombrar hotel»: selector y «Nuevo nombre». | No hace nada si está vacío o es igual; «Ya existe un hotel con ese nombre.» | Hotel · `{k:"rm", op:"renh", de, a}` |
| **Quitar habitación** (`delRoom`) | «🗑» en la tarjeta. | Debe estar vacía desde la fecha seleccionada en adelante: «No se puede quitar …: tiene asignado(s) a …». Confirma. | Hotel · `{k:"rm", op:"del", key}` |
| **Asignar persona a una habitación** (`asgRoom`, `doAsg`) | «＋ persona» en la tarjeta: lista de personas sin habitación (Persona \| Turno \| Ruta \| «Asignar aquí»), con «Desde» y «Terna». | Solo personas sin habitación ese día («Todas las personas tienen habitación.»). | Si la persona ya tenía fila: Habitación · `{k:"mv", mv:{de:"", a:key, …}}`; si no: Hotel · `{k:"rm", op:"asg", nombre, key, t, desde}` |
| **Agregar persona** (botón «＋ Agregar persona») | Campos: «Nombre completo *», «Especialidad», «Cargo», «Área», «Turno», «Ruta» (con sugerencias de los valores existentes), «Ubicar después de», «Programación» (Turno 12x9 / Remoto / oficina / Sin programar), «Primer día *», «Hotel (opcional)», «Habitación». Vista previa de la programación. | Nombre de 5 letras o más; no repetido («Esa persona ya está en el schedule.»); con hotel hay que elegir habitación; con programación hay que elegir primer día; «Ubicar después de» debe ser un nombre de la lista. La cédula no se pide. | Persona · `{k:"np", p:{nombre, desp, esp, cargo, area, turno, ruta, hotel, hab}}` y, si hay programación, un segundo movimiento Turno · `{k:"ov", cambios:[…]}` con todos los días. Al terminar filtra por ese nombre y abre CALENDARIO. |
| **Movimiento de viaje** (`vFormOpen`) | «✎ Formulario de movimientos» o «✎» de un viaje (no exige estar en modo edición, pero pide la clave al guardar). Campos: «Persona», «Viaje» (sus ingresos y salidas de unos 75 días, o «＋ Agregar un viaje nuevo»), «¿Qué cambia?» (Fecha o ruta / No viaja), «Fecha del viaje», «Ruta», «Observación» (máx. 120; «es visible para todos, no escribas cédulas»). Botones «Guardar», «Cancelar» y «↩ Volver al schedule» / «🗑 Quitar este viaje». | «Elige una persona de la lista.»; «Falta la fecha o la ruta del viaje.»; avisa si la ruta va en sentido contrario al viaje; «Esa persona ya tiene ese mismo viaje ese día.» | Vuelo · `{k:"vu", id, v}` con `v = {id, nombre, src, nota, por, f, h}` o `{…, off:1}`; `v: null` deshace la edición. **No cambia el calendario de turnos.** |
| **Borrar movimientos** (`borrarMov`) | «🗑 Borrar seleccionados», «🗑 Borrar todos los de schedule», «🗑 Borrar todos los de hoteles» (solo visibles para el administrador, en edición). | Necesita conexión; confirma («Se deshacen los cambios que hicieron… No se puede recuperar.»); «Solo el administrador puede borrar movimientos.» | RPC `borrar_movimientos(p_clave, p_ids)`. Luego recarga todo. |

##### Qué se guarda solo en este navegador

- Casillas de pasajeros desmarcados en VUELOS (`schedATIP.vuelos.off`).
- Cédulas y correos escritos a mano en «Faltan datos obligatorios» (`.doc`, `.mail`). Validación: cédula de 5 a 11 dígitos; correo con formato `algo@algo.algo`.
- «⚙ Datos fijos» de la solicitud: TipoPasajero, Área (lista de 23), Empresa, N. contrato, Campamento.
- «⬆ Completar cédulas y correos desde una solicitud anterior (.xlsx)»: lee un Excel anterior (columnas que empiezan por NOMBRES Y APELLIDOS, CORREO, DOC PASAJERO); los correos se guardan en el navegador y las cédulas solo mientras la página esté abierta. El archivo no se sube.
- Horarios y activación de los avisos; sonido; «Marcar como vistos»; «🗑 Limpiar avisos de hoy».
- «⬆ Cargar cambios» (`mergeED`): mezcla un archivo `.json` exportado antes (cambios de turno, traslados y registro) en la copia local; no lo envía a la base.

##### Cédulas y correos (`loadCC`)

Se piden con la clave («Clave de edición (para ver cédulas y correos)») al entrar a edición, al buscar por cédula, con «🔑 Ver con mi clave» o al generar la solicitud. Quedan en memoria: aparece la columna «CC» en el calendario, las ventanas y las exportaciones. Mensajes: «Clave incorrecta: no se cargaron las cédulas.», «Las cédulas aún no están activadas en Supabase…».

#### Exportar y otros

- **«⬇ Exportar Excel (calendario y hoteles)»** (`exportXlsx`) → `SCHEDULE ATIP 12x9 (con cambios) ‹fecha›.xlsx`, con todos los cambios aplicados y todas las personas:
  - Hoja «CAÑO SUR ATIP 12x9 HAB»: título, franja «DATOS PERSONALES», columnas # | FUNCIONARIO | HABITACION | CC (si hay) | RUTA | ESPEC | CARGO | TURNO | AREA y una columna por fecha (fecha vertical y día de la semana; fines de semana en rojo); cada casilla con el color de su código; paneles inmovilizados.
  - Hoja «HABITACIONES CSE»: HOTEL | NOMBRE | TURNO | HABITACION y una columna por fecha; ubicación vigente a hoy; los huecos salen como «CUPO DISPONIBLE».
- **«⬇ Exportar CSV (calendario)»** (`exportCsv`) → mismo nombre con `.csv`; separador `;`, con BOM; mismas columnas y las fechas como «d-mes-aa».
- **«⬇ Generar Excel de solicitud»** (`vExport`) → `SOLICITUD DE VUELO - CAÑO SUR ‹desde› a ‹hasta›.xlsx`. Una hoja por ruta (las 6 fijas siempre, más las que aparezcan) con: FECHA DE VUELO | DocPasajero | TipoPasajero | Area | NOMBRES Y APELLIDOS | CORREO DE NOTIFICACION | EMPRESA | N. CONTRATO | CAMPAMENTO CS/RB (en MOR-VLL la última se llama «RUTA»; en BOG-MOR la segunda es «Doc Pasajero»), con autofiltro, y una hoja «Hoja1» con la lista de áreas. No descarga si falta la cédula de alguien o el correo de alguien que va en avión.
- **«⬇ Descargar cambios (.json)»** → `schedule_cambios_‹fecha›.json` con `{app, exportado, por, edits}`.
- **«Volver a la versión incluida»**: borra el Excel cargado en el navegador (con confirmación).
- **Avisos programados** (`AV`, `tick` cada 20 s; suenan con la página abierta, una vez al día cada uno):
  - 06:00 «Resumen del día» — «Hoy ‹fecha›: ingresan N, salen M» + nombres de quienes ingresan y salen, en campo, remoto y novedades.
  - 16:30 «Recordatorio reporte diario (5 pm)» — «N personas en turno hoy (campo y remoto) deben enviar el reporte diario.»
  - 18:00 «Ingresos y salidas de mañana» — el mismo resumen para mañana.
  - Botones: «Probar sonido», «Permitir notificaciones de Windows», «Dar el resumen ahora».
- **Atajos:** `Esc` cierra la ventana; `Enter` en los buscadores de los filtros; Ctrl/Cmd+clic, Mayús+clic y arrastre en el calendario.
- **Enlaces:** solo «Volver al tablero principal».
- **Textos de ayuda relevantes:** la nota de VUELOS («Cada persona vuela el día de su **E** (ingreso a turno) y el de su **DS / RS** (salida), en la ruta de su ficha (ej. *Bog - Mor - Vll*: entra BOG→MOR y sale MOR→VLL). Toma los cambios hechos en la plataforma. Desmarca a quien no deba ir en la solicitud; queda guardado en este computador…») y la de Movimientos («Cambios hechos en la plataforma (turnos y traslados de habitación), con quién y cuándo. Cuando llega un movimiento nuevo suena el timbre si los avisos con sonido están activos.»).

#### Reglas de cálculo

##### Códigos de turno (`CODES`)

| Código | Etiqueta | Color | Grupo |
|---|---|---|---|
| T | Trabajo campo | `#F4B083` | campo |
| E | Entrada a turno | `#FFC000` | ingresa |
| RUB | Rubiales | `#A5A5A5` | campo |
| D | Descanso | `#49F42C` | descanso |
| R | Trabajo casa (remoto) | `#00B0F0` | remoto |
| DS | Descanso salida | `#FF0000` | sale |
| RS | Remoto salida | `#FF0000` | sale |
| S | Cambio de turno | `#3333CC` | sale |
| V | Vacaciones | `#FFFF00` | novedad |
| C | Compensatorio | `#548235` | novedad |
| CD | Calamidad doméstica | `#7030A0` | novedad |
| L | Licencia | `#C00000` | novedad |
| I | Incapacidad / novedad (I) | `#C00000` | novedad |
| M | Novedad (M) | `#C00000` | novedad |
| NR | No reporta (NR) | `#C00000` | novedad |
| DF | Día de la familia | `#DC18F2` | novedad |

- Texto blanco sobre `#3333CC`, `#C00000`, `#548235`, `#7030A0` (`DARK`).
- Código desconocido no vacío → grupo novedad; vacío → sin grupo (`grp`). Los códigos del archivo se leen sin espacios y en mayúsculas (`baseCode`).
- **Código vigente** (`code`): el cambio hecho en la plataforma si existe (`ED.ov[nombre][fecha]`); si no, el del archivo.
- «En campo» = grupos campo + ingresa (`enCampo`).

##### Personas

- **«Ya salió»** (`retirado`): no tiene ningún código desde hoy hasta el final del schedule (no aplica a personas recién agregadas).
- **Próximo ingreso / salida** en la ficha: primer día con E / primer día del grupo sale, entre 1 y 119 días después de la fecha seleccionada.
- **Programación automática de una persona nueva** (`progDias`), desde el primer día hasta el final del schedule:
  - 12x9: ciclo de 21 días → día 1 E, días 2 a 12 T, día 13 DS, días 14 a 21 D.
  - Remoto: R de lunes a viernes; D sábados, domingos y festivos (`FESTCO`: 2026‑12‑25, 2027‑01‑01, 2027‑01‑11, 2027‑03‑22, 2027‑03‑25, 2027‑03‑26, 2027‑05‑01, 2027‑05‑10, 2027‑05‑31, 2027‑06‑07).

##### Habitaciones

- Capacidad 2 camas (`CAP`); cada habitación se asigna a una terna de 3 (`TERNA`): cupos disponibles = 3 − asignados − reservas de habitación alterna (`cupos`).
- **Quién ocupa cama una noche** (`enCama`): quien está en campo según su código **del calendario** (`hcode`: para quien está en el schedule manda el calendario, no la hoja de habitaciones), salvo quien tiene `rubFuera` en un día RUB.
- **Cruce:** más de 2 en cama. **Libre:** nadie en cama (`roomState`).
- **Dónde duerme una persona en una fecha** (`keyAt`): su habitación base, cambiada por sus traslados con «desde» ≤ fecha (en orden de fecha y hora); después se aplican los renombres de habitación y de hotel (`canon`, hasta 8 saltos).
- **Habitación alterna** (`altAt`): si no tiene traslados y su habitación ya tiene 2 en cama esa noche mientras la alterna tiene menos de 2, duerme en la alterna. Un traslado hecho en la plataforma manda sobre esta regla.
- **Lista de habitaciones** (`roomList`): las de la hoja más las agregadas, menos las quitadas; ordenadas por hotel (orden de aparición) y número.
- **Nombre de habitación** (`normHab`): mayúsculas; «101» o «101A» → «HAB. 101»; «HAB 101» → «HAB. 101». Hoteles en mayúsculas.
- **Destinos de un traslado:** ordenados por el máximo de personas en cama en los próximos 14 días; verde si < 2, amarillo si = 2, rojo si > 2.
- **Quitar habitación:** solo si nadie está asignado desde la fecha seleccionada, en ninguna fecha de traslado posterior ni a 400 días (`occupantsFrom`).

##### Vuelos

- **Qué genera un viaje** (`vTipo`): E → ingreso; DS o RS → salida. El código S no genera viaje.
- **Ruta** (`vHoja`), a partir de la ruta de la ficha «A - B - C» (deben ser 3 partes): ingreso → `A-MOR`, o `PG-OAS` si A es PG; salida → `MOR-C`, o `OAS-PG` si C es PG. Si no cumple (p. ej. «Remoto» o vacía) → «Sin ruta de vuelo».
- **Rutas fijas** (`VHOJAS`): BOG-MOR, MOR-BOG, MOR-VLL, VLL-MOR, PG-OAS, OAS-PG. Las que terminan en MOR u OAS son de ingreso (`vDir`); las que contienen OAS son **por tierra** (`vTierra`).
- **Obligatorios** (`vFaltan`): cédula siempre; correo solo si viaja en avión.
- **Origen de cédula y correo** (`vDoc`, `vMail`): cédula = la cargada con la clave, o la escrita a mano, o la del Excel anterior; correo = el escrito a mano o del Excel anterior, o el cargado con la clave. Los nombres se emparejan aunque no coincidan exacto si las palabras de uno (mínimo 3) están todas en el otro (`vFind`).
- **Viaje editado** (`vuMap`, `vuOK`): los incrustados (`DATA.vuelos`) más los de la plataforma; sustituye al viaje original del schedule. Deja de tener efecto si el código de esa persona en la fecha original ya no corresponde.
- **Rango:** máximo 120 días. **Datos fijos por defecto** (`VCFG0`): TipoPasajero «CON», Área «ALIADOS/PROYECTOS», Empresa «APPLUS», N. contrato «CW331213», Campamento «CS».

##### Avisos y movimientos

- Un aviso se da si está activo, ya pasó su hora, no se ha dado hoy y **no han pasado más de 90 minutos**; si pasaron, se marca como dado sin sonar (`tick`).
- Timbre: 6 notas (880, 1175 y 1568 Hz, dos veces) (`chime`). La notificación de Windows solo sale si el sonido está activo y hay permiso.
- «Sin ver» = movimientos con fecha posterior a la última vez que se pulsó «Marcar como vistos».
- Un movimiento de otra persona muestra el aviso «Nuevo movimiento en el schedule»; los propios no (se distinguen por `cid`).
- Sesiones antiguas: si no existe `schedATIP.admin`, se cierra la sesión al cargar (obliga a entrar con la clave personal).

##### Dudas

- **Carga de un Excel propio:** existen la función `upload` (lee la hoja «…12x9 HAB» y «HABITACIONES», y guarda el resultado en `schedATIP.data`) y el campo de archivo oculto `#file`, pero **ningún botón visible lo abre**. No se sabe si se retiró a propósito; «Volver a la versión incluida» solo tiene sentido si esa carga existe.
- La tarjeta de la portada dice «84 personas · 6 hoteles»; el archivo trae 87 personas y 8 hoteles.
- En los datos hay un código «0» que no está en `CODES` (cae en Novedades por la regla de código desconocido).
- No se puede ver desde el código qué validan las funciones del servidor (`registrar_movimiento`, `borrar_movimientos`, `quien_soy`, `ver_directorio`): solo sus nombres, parámetros y los mensajes de error que la página espera.
