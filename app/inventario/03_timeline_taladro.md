# Timeline Taladro · Q3 2026 → Ago 2027

Archivo: `Timeline_Taladro/Ejecutable/Timeline_Taladro_Q3Q4_2026.html`. Título de pestaña del navegador: «Timeline Taladro · Q3 2026 → Ago 2027 · Caño Sur Este».
El tablero tiene **tres vistas** que comparten encabezado, tooltip y ventana emergente: **RyC**, **Ruta de construcción** y **Comparación**. Cada vista tiene sus propias cifras, filtros y gráficas; por eso cada sección de este inventario está dividida en A (RyC), B (Ruta de construcción) y C (Comparación).

## Datos

### Constante `DATA` (RyC — Planeación Andina-Oriente)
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

### Constante `RUTA` (Ruta de construcción — área de Construcción)
- `fuente` ('RUTA PERFORACION- CSE M3-M4-M5_V39.xlsx'), `version` ('V39'), `hoja` ('Ruta-CSE M3'), `rango` (['2021-12-21','2027-12-31']).
- `leyenda` (5 pares texto/color de la hoja de Excel): **no la usa el código** (los estados y colores salen de la constante `ST`).
- `taladros` (4: 'TALADRO 1 PW 147', 'TALADRO 2 H&P T645', 'TALADRO 3 PW-157', 'TALADRO 4' — este último sin datos), cada uno con:
  - `clusters[]`: `nombre` (p. ej. 'CASE-024 - CONSTRULLANOS'; lo que va antes de « - » es el clúster y lo demás el contratista/notas), `ini`, `fin`, `mod` ('M3'/'M4'/'M5'/''), `nota`. `color` no se usa.
  - `pozos[]`: `pozo`, `ini`, `fin`, `cluster` (nombre del clúster al que pertenece), `equipo` (p. ej. 'VFD 1750 HP', 'SKID 150 KVA'), `estado` ('entregado'/'bodega'/'odb'/'comprar'/'' → `st`, vacío = 'sd'), `prov` (ODB / proveedor).
  - `electricos[]`: `equipo` (p. ej. 'CCP(7-9 Circuitos)', 'SWG 4.16KV'), `ini`, `fin`, `estado`, `prov`, `cluster`.

### Constantes de configuración
- `TAL` (vista RyC): PW147 = «PETROWORKS 147», 1500 HP, color #ff8c42, coincide con el texto 'Petroworks 147'; PW157 = «PETROWORKS 157», 1000 HP, #f472b6, 'Petroworks 157'; IESCO = «IESCO T645», 1000 HP, #a6ff00, 'IESCO'. Un evento cuyo taladro no coincide queda con clave 'OTRO' y no aparece en tarjetas, carriles ni paneles (sí cuenta en las cifras globales).
- `EV` (tipos de evento): MOV «Movilización» 🚚 #b26bff; PERF «Perforación» ⚙ #00e5ff; COMP «Completamiento» ✓ #22ffb8; CONX «Conexionado» ⚡ #ffd23f; OTRO «Otro» ● #5f7194.
- `VEND` (entrada de vendors, días antes de la 1ra perforación del clúster): SDT «HITACHI · Transformador SDT» 14 d (#ff8c42); CCP «SCHNEIDER · Control CCP» 10 d (#00e5ff); SCC «SCHNEIDER · Control SCC» 7 d (#b26bff); SUT «SLACOL · Variador SUT/VDF» 4 d (#22ffb8).
- `ST` (vista Ruta, estado del equipo): entregado «Entregado al contratista» #00e5ff; bodega «En bodega Caño Sur» #22ffb8; odb «Con ODB sin llegar a campo» #ff5fa2; comprar «Pendiente comprar» #ff3b3b; sd «Sin estado» #5f7194.
- `MODC` (color del borde del clúster por módulo): M3 #8b9dff, M4 #9fbbd8, M5 #c04bff, sin módulo #5f7194.
- `TN` (vista Comparación): PW147 «PETROWORKS 147» #ff8c42; PW157 «PETROWORKS 157» #f472b6; T645 «IESCO T645 (H&P)» #a6ff00.
- `CS` (resultados de la comparación): ok «Coincide» #22ffb8; tarde «Construcción más tarde» #ff8c42; temprano «Construcción más temprano» #00e5ff; tal «Taladro distinto» #b26bff; soloR «Solo en RyC» #ff3b6b; soloC «Solo en Construcción» #ffd23f.

### Datos de fuera
- No hay `fetch` ni APIs: todos los datos están embebidos.
- Fecha de hoy: la del navegador (`TODAY` / `HOY` = `new Date()` a las 00:00). Posiciona la línea «HOY», la cifra «Perforan en 30 días» y toda la vista Ruta.
- `localStorage` (ver «Exportar y otros»).
- Parámetro de URL `?vista=ruta|cmp|ryc`.
- Recursos externos: Google Fonts (Inter, Orbitron, JetBrains Mono) y el script compartido `../../Tema/tema.js?v=2` (modo día/noche).

## Encabezado
- Título: «⚡ Timeline Taladro · Q3 2026 → Ago 2027».
- Enlace «⌂ Volver al tablero principal» → `../../index.html` (junto al título).
- Subtítulo: «Ruta y Conexionado · Caño Sur Este · **Corte RyC dd-mmm-aa · Actualizado <DATA.actualizado>**».
- Chips a la derecha: «📄 <DATA.fuente>» y «Live Feed» (texto fijo con punto que parpadea; no hace nada).
- Debajo: selector de vista con tres botones grandes (ver «Pestañas y vistas»).

## Filtros

### A. Vista RyC (barra fija al hacer scroll; estado en el objeto `S`; función de filtro `match`)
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

### B. Vista Ruta de construcción (estado en `RS`; funciones `okPozo`, `okCl`, `okEl`, `hayQ`)
1. **«Taladro»** — lista: «Todos» + nombre de cada taladro de `RUTA.taladros` (el nombre es lo que sigue a «TALADRO n»: «PW 147», «H&P T645», «PW-157»; el «TALADRO 4» queda con nombre vacío). Inicial: Todos (o lo guardado). **También se activa con clic en una tarjeta de taladro.**
2. **«Módulo»** — lista fija: «Todos», «M3», «M4», «M5». Compara con el `mod` del clúster (para pozos y eléctricos, el del clúster al que pertenecen).
3. **«Estado del equipo»** — lista fija: «Todos», «Entregado al contratista», «En bodega Caño Sur», «Con ODB sin llegar a campo», «Pendiente comprar», «Sin estado». Pozos y eléctricos: por su propio estado. Clústeres: se muestran si tienen algún pozo o eléctrico con ese estado.
4. **«Buscar pozo / clúster»** — texto (placeholder «ej: 0471H o CASE 384»), espera 200 ms. Compara sin espacios ni guiones y en minúsculas. Pozo: en `pozo + cluster`. Clúster: en su nombre o en el nombre de alguno de sus pozos. Eléctrico: en `equipo + cluster`, o si su clúster coincide por nombre. Además marca con contorno blanco los pozos cuyo nombre coincide y lleva el scroll al primero.
5. **«Desde»** — lista fija: «Hoy - 1 mes» (inicial; = día 1 del mes anterior a hoy), «Inicio 2026» (2026-01-01), «Toda la ruta (2022)» (= `RUTA.rango[0]`). Define desde qué fecha empieza el Gantt; solo se dibujan barras cuyo `fin` ≥ esa fecha. No afecta a las cifras.
- Los filtros 1–4 afectan a las 6 cifras y al Gantt. Las tarjetas «Dónde está cada taladro hoy · según Construcción» no se filtran.
- **Limpiar:** botón «↻ Limpiar» → Taladro, Módulo, Estado y búsqueda vacíos, Desde = «Hoy - 1 mes», zoom = Quincena.

### C. Vista Comparación (estado en `CST`)
1. **«Taladro»** — lista: «Todos», «PETROWORKS 147», «PETROWORKS 157», «IESCO T645 (H&P)». Afecta cifras, Gantt y las dos tablas.
2. **«Resultado»** — lista: «Todos» + los 6 resultados de `CS`. **Solo afecta a la tabla «Diferencias por pozo»** (no a las cifras, ni al Gantt, ni a la tabla por clúster).
3. **«Tolerancia»** — lista fija: «0 días», «± 2 días» (inicial), «± 5 días», «± 7 días». Cambia la clasificación de cada pozo y el color de los chips Δ; por tanto afecta todo (cifras, Gantt, tablas y el contador «N diferencias» del selector de vista).
4. **«Buscar pozo / clúster»** — texto (placeholder «ej: 0613H o CASE-0580»), espera 200 ms. Busca sin espacios ni guiones en `llave del pozo + pozo y clúster del RyC + pozo y clúster de Construcción`. Afecta al Gantt y a la tabla por pozo (no a las cifras ni a la tabla por clúster).
- **Limpiar:** botón «↻ Limpiar» → tolerancia ± 2, Taladro y Resultado en Todos, búsqueda vacía, zoom Quincena.

## Pestañas y vistas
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

## Cifras

### A. Vista RyC — 6 tarjetas (función `renderKPIs`; sobre todos los eventos, sin filtros; no tienen clic)
1. **«Taladros»** = cantidad de taladros de `TAL` con al menos un evento. Texto: «N eventos en la ventana» (total de `items`).
2. **«Pozos»** = cantidad de `pozo` distintos. Texto: «N clústeres por taladro» (cantidad de parejas taladro+clúster).
3. **«Pozos perforados»** = «ejecutados / total» de eventos de perforación (`ek = PERF`; ejecutados = `estado = 'ejecutado'`). Texto: «X% de la perforación de la ventana» (sin decimales).
4. **«Perforan en 30 días»** = pozos distintos con un evento de perforación no ejecutado cuyo `ini` − hoy ≤ 30 días (no hay límite inferior: incluye los que ya debieron iniciar). Texto: «pozos con perforación ≤ <hoy+30 días>».
5. **«En curso»** = eventos con `estado = 'curso'`. Texto: «eventos activos al corte <corte>».
6. **«Fin vs plan táctico»** = «tarde / total», donde total = eventos ejecutados con `desvPlan` no nulo y tarde = los de `desvPlan > 0`. Texto: «eventos ejecutados que terminaron después del plan».

Cifras secundarias de la vista RyC:
- **Cabecera de cada panel de taladro** (función `renderPanels`, sobre los eventos filtrados de ese taladro): línea «HP · N clústeres · N pozos · N eventos · N ejecutados» y cuatro mini-cifras: «Moviliz.» (eventos MOV), «Perforar» (PERF), «Completar» (COMP), «Ejecutado» (% = ejecutados / eventos, redondeado).
- **«Clústeres en la ventana»**: texto «N clústeres · clic para filtrar».

### B. Vista Ruta de construcción — 6 tarjetas (función `kpis`; responden a Taladro, Módulo, Estado del equipo y búsqueda; sin clic)
Se cuentan solo elementos con `fin` ≥ hoy.
1. **«Clústeres por perforar»** = clústeres que pasan el filtro. Texto: «desde hoy hasta <RUTA.rango[1]>».
2. **«Pozos por perforar»** = pozos que pasan el filtro. Texto: «según la ruta de Construcción».
3. **«Entregado al contratista»** = pozos + eléctricos con estado 'entregado'. Texto: «equipos de pozo + CCP / trafo».
4. **«En bodega Caño Sur»** = ídem con estado 'bodega'.
5. **«Con ODB sin llegar»** = ídem con estado 'odb'.
6. **«Pendiente comprar»** = ídem con estado 'comprar'.

### C. Vista Comparación — 6 tarjetas (función `renderCmp`; solo responden a Taladro y Tolerancia; sin clic)
1. **«Pozos en ambas rutas»** = pozos que están en RyC y en Construcción. Texto: «ventana RyC <W0> → <W1>».
2. **«Coinciden»** = resultado 'ok'. Texto: «inicio y fin dentro de ± N días».
3. **«Construcción más tarde»** = resultado 'tarde'. Texto: «mediana Δ fin: ±X d» (mediana de Δ fin de los pozos en ambas rutas; con cantidad par toma el elemento superior).
4. **«Construcción más temprano»** = resultado 'temprano'. Texto: «diferencias mayores a ± N días».
5. **«Solo en RyC»** = resultado 'soloR'. Texto: «pozos que Construcción no tiene».
6. **«Solo en Construcción»** = resultado 'soloC' **+** resultado 'tal'. Texto: «en la ventana · N con taladro distinto».

## Gráficas

### A1. «Dónde está cada taladro hoy» (vista RyC; tarjetas, función `renderNow`)
- Subtítulo: «Clic para ver solo ese taladro». Una tarjeta por taladro de `TAL`, sin filtros.
- Evento mostrado: el primero «en curso»; si no hay, el último ejecutado; si no, el primero de la lista (orden por `ini`).
- Contenido: «⛏ NOMBRE» y HP; icono del tipo de evento (animado si está en curso); rótulo «● En curso · », «Último ejecutado · » o «Próximo · » + nombre del evento; pozo corto + clúster; «ini → fin»; lista de hasta 3 eventos siguientes no ejecutados («SIGLA · pozo clúster» y fecha de inicio) o «Sin eventos posteriores en la ventana»; «Avance de la ruta en la ventana» = ejecutados / eventos del taladro, con barra.
- Interacción: clic = filtro Taladro (alternar). La tarjeta del taladro filtrado queda resaltada.

### A2. «Ruta de taladros · Q3 2026 → Ago 2027» (vista RyC; carriles por taladro, función `renderRoute`)
- Subtítulo: «Secuencia de clústeres por taladro · clic en un bloque para filtrar el clúster».
- Eje X: días de 2026-07-01 a 2027-08-31, ajustado al ancho disponible (se recalcula al cambiar el tamaño de la ventana). Cabecera con meses (con año si hay espacio) y trimestres «Q3 · 2026», «Q4 · 2026», «Q1 · 2027», «Q2 · 2027», «Q3 · 2027».
- Un carril por taladro: etiqueta «⛏ NOMBRE» + «N clústeres · N pozos».
- Un bloque por clúster, desde su primer hasta su último evento; color del taladro; atenuado si el clúster está terminado; contorno blanco si es el clúster filtrado. Texto dentro (si cabe): clúster abreviado (CASE-→C-, CUMA-→CU-) y «N pz · dd-mmm». En la base del bloque, una franja por cada evento con el color del tipo de evento (semitransparente si es proyectado).
- Líneas verticales: inicio de cada mes (más marcadas en oct, ene y abr), línea punteada «CORTE RyC» y línea «HOY».
- Datos: eventos filtrados por Módulo, Taladro, Evento, Estado y búsqueda (no por Clúster).
- Interacciones: tooltip nativo «clúster · N pozos · ini → fin»; clic = filtro Clúster (alternar) + despliega el clúster en el Gantt + baja a los paneles.

### A3. «Clústeres en la ventana» (vista RyC; tarjetas, función `renderCards`)
- Una tarjeta por pareja taladro+clúster, ordenadas por inicio. Mismos filtros que A2.
- Contenido: clúster; etiqueta de estado «Terminado» / «En ejecución» / «Próximo»; «taladro · módulos · N pozos»; barra apilada con la proporción de eventos MOV / PERF / COMP / CONX; «ini → fin»; % de avance.
- Interacción: clic = filtro Clúster (alternar) + despliega el clúster en el Gantt. La elegida queda resaltada y las demás atenuadas.

### A4. Gantt por taladro (vista RyC; un panel por taladro, función `renderPanels`)
- Columna fija a la izquierda «Clúster · pozo» / «Próximo»; línea de tiempo desplazable 2026-07-01 → 2027-08-31 a 5/9/16 px por día.
- Cabecera de tiempo: meses y número de día de cada lunes (todos los lunes con zoom Quincena o Semana; solo el primer lunes de cada mes con zoom Mes). Fondo con franjas semanales, líneas de mes, línea punteada del corte y línea «HOY».
- **Fila de clúster:** flecha de despliegue, nombre, «N pozos», etiqueta «TERMINADO» / «EN EJECUCIÓN» / «PRÓXIMO». Barra resumen del primer al último evento con relleno = % de avance y texto «ini → fin · X%». Con «Vendors» activo: 4 rombos (SDT, CCP, SCC, SUT) colocados 14 / 10 / 7 / 4 días antes de la primera perforación del clúster (o de su inicio si no tiene perforación), con tooltip nativo «<vendor> · N d antes de perforar».
- **Fila de pozo** (si el clúster está desplegado), ordenadas por su primer evento: nombre corto del pozo; a la derecha el próximo evento no ejecutado («SIGLA dd-mmm», color del evento) o «✔ listo» si todo está ejecutado. Una barra por evento, color según tipo: sólida = ejecutado, rayada = proyectado, con brillo intermitente = en curso; sigla del evento dentro si cabe (≥ 30 px).
- Sin resultados: «— Sin eventos con los filtros aplicados —».
- Pie del panel: «⇄ Arrastra para mover el timeline · Shift + rueda para desplazar horizontal» y «01-jul-26 → 31-ago-27».
- Interacciones: pasar el cursor por una barra de evento → tooltip; clic en una barra de evento o en el nombre del pozo → ventana emergente (el nombre abre el primer evento del pozo); clic en etiqueta o barra del clúster → desplegar/contraer; arrastrar con el ratón para desplazar en ambos sentidos (un arrastre no cuenta como clic); el scroll de cada panel se conserva al redibujar; posición inicial = corte − 40 días. Alto máximo del panel: 66 % de la ventana (tope 760 px) con scroll vertical.
- Leyenda (texto fijo): Movilización, Perforación, Completamiento, Conexionado, «Sólido = ejecutado», «Rayado = proyectado», «HOY», «Corte RyC», «⇄ Arrastra el timeline con el mouse o usa Shift + rueda».

### B1. «Dónde está cada taladro hoy · según Construcción» (vista Ruta; tarjetas, función `kpis`)
- Subtítulo: «Clic para ver solo ese taladro». Una tarjeta por taladro de `RUTA`, sin filtros.
- Contenido: nombre y «TALADRO n · <nombre> en RyC»; icono ⛏ si hay pozo en perforación hoy, ⌛ si no; clúster vigente hoy (o «Entre clústeres · terminó <último clúster>»); pozo vigente hoy (o «—»); «ini → fin · equipo» (o «s/equipo»); si hay clúster vigente: «Pozos del clúster terminados» = pozos con `fin` < hoy / pozos del clúster, con barra; lista de los 3 clústeres siguientes (nombre + fecha de inicio, punto del color del módulo) o «Sin clústeres siguientes en la ruta».
- Interacción: clic = filtro Taladro (alternar).

### B2. Gantt de la ruta de construcción (vista Ruta; función `renderRuta`)
- Eje X: de la fecha «Desde» a `RUTA.rango[1]`; cabecera de meses «mmm aa»; línea «HOY».
- Por cada taladro (según filtro), 4 filas con etiqueta fija a la izquierda:
  1. Encabezado: nombre + «TALADRO n · … en RyC · N pozos».
  2. «Clúster · contratista»: barra por clúster con su nombre completo; borde del color del módulo.
  3. «Pozos · equipo (skid / VFD)»: barra por pozo (nombre sin el prefijo CASE); color según estado del equipo; contorno blanco si coincide con la búsqueda.
  4. «CCP / Trafo / TBT»: barra punteada por equipo eléctrico; color según estado.
- Leyenda: los 5 estados, «Clúster M3», «Clúster M4», «Clúster M5», «Línea punteada = CCP / Trafo / TBT», «⇄ Arrastra con el mouse o usa Shift + rueda».
- Nota bajo la gráfica: «Fuente: **<archivo>** (Construcción) · hoja <hoja> · fechas tomadas de la celda combinada de cada bloque y estado según el color de la leyenda de la hoja.»
- Interacciones: tooltip al pasar el cursor (ver «Detalles y ventanas emergentes»); arrastre horizontal con el ratón; al redibujar se posiciona en hoy o en la primera coincidencia de búsqueda. **Las barras no tienen clic** (no abren ficha).

### C1. «Ruta por taladro · RyC vs Construcción» (vista Comparación; función `gantt`)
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

## Tablas

### C2. «Diferencias por clúster» (vista Comparación; función `tablaCl`)
- Subtítulo: «Inicio = 1ra perforación · fin = último completamiento · Δ = Construcción − RyC (días)».
- Columnas: «Taladro», «Clúster RyC», «Clúster Construcción» (uno o varios, separados por « · »), «RyC» (ini → fin), «Construcción» (ini → fin), «Δ inicio», «Δ fin», «Pozos RyC / Constr.» (en amarillo si los dos números difieren).
- Filas: una por taladro + clúster del RyC; los pozos que solo están en Construcción se suman al clúster que comparte nombre de clúster de Construcción, o forman una fila con «—» en «Clúster RyC».
- Orden fijo: por taladro y luego por fecha de inicio (RyC, o Construcción si no hay RyC). **No se puede ordenar** (los encabezados tienen cursor de mano pero no hay código de ordenamiento).
- Solo responde al filtro Taladro (y a la Tolerancia para el color de los chips). Sin búsqueda propia, sin paginación (contenedor con scroll, alto máx. 620 px, encabezado fijo), sin totales, sin clic en filas.

### C3. «Diferencias por pozo» (vista Comparación; función `tablaPz`)
- Subtítulo dinámico: «N pozos · ordenados por taladro y fecha del RyC».
- Columnas: «Taladro», «Pozo» (llave normalizada, p. ej. CASE-0623), «Clúster» (el del RyC; si no hay, el de Construcción), «RyC (perf → comp)», «Construcción», «Δ inicio», «Δ fin», «Resultado» (punto de color + nombre), «Equipo (Construcción)».
- Orden fijo: taladro y fecha de inicio. **No se puede ordenar.** Responde a Taladro, Resultado, Tolerancia y búsqueda. Sin paginación (scroll, alto máx. 620 px), sin totales, sin clic en filas.

Las vistas RyC y Ruta de construcción no tienen tablas.

## Detalles y ventanas emergentes

### Ventana emergente del evento (vista RyC; función `openModal`)
- La abre: clic en una barra de evento del Gantt; clic en el nombre de un pozo (abre su primer evento); clic en una línea de «Secuencia del pozo» dentro de la misma ventana.
- Cabecera: «<icono> <EVENTO> · EJECUTADO | EN CURSO | PROYECTADO»; título = nombre completo del pozo; subtítulo «clúster · taladro · códigoProyecta proyecto». Color de la ventana según el tipo de evento.
- Campos: «Clúster», «Módulo», «Taladro», «Clasificación», «Tipo pozo», «UWI».
- Dos recuadros: «Plan táctico» (planInicio → planFin) y «Real (RyC)» o «Proyectado (RyC)» (ini → fin).
- Si hay `desvPlan`: mensaje «⚠ Termina N días después del plan táctico» (rojo), «✔ Termina N días antes del plan táctico» (verde) o «✔ Termina en la fecha del plan táctico».
- Si hay `obs`: «Obs: …».
- «Secuencia del pozo»: todos los eventos del mismo pozo ordenados por inicio; cada línea: evento · estado (ejecutado / en curso / proyectado), «ini → fin» y «±N d» (desvPlan). Clic en una línea abre ese evento.
- Se cierra con «×», clic en el fondo o tecla Esc.

### Tooltip de evento (vista RyC; al pasar por una barra de evento)
- Título «<icono> EVENTO · pozo corto»; «Clúster»; «Real» / «Real / en curso» / «Proyectado» = ini → fin; «Plan táctico» = planInicio → planFin; «Fin vs plan» = ±N días (rojo si > 0, verde si no), solo si hay `desvPlan`.

### Tooltip de la ruta de construcción (vista Ruta; al pasar por cualquier barra)
- Clúster: nombre; taladro; «ini → fin · módulo» (o «sin módulo»); «N pozos: lista»; «Eléctrico: equipo (estado) · …» si hay; «Nota: …» si hay.
- Pozo: nombre; taladro; «ini → fin · N días»; «Clúster: …»; «Equipo: …»; «Estado: …»; «ODB / proveedor: …» si hay.
- Equipo eléctrico: igual que pozo pero sin la línea «Equipo».

### Tooltip de la comparación (vista Comparación; al pasar por cualquier barra)
- Pozo: llave; taladro; resultado; «RyC: ini → fin · clúster» (o «—»); «Construcción: ini → fin · clúster» (o «—»); «Δ inicio ±N d · Δ fin ±N d» si está en ambas; «Taladro en Construcción: …» si el resultado es «Taladro distinto».
- Clúster: nombre; taladro; «RyC: ini → fin» o «Construcción: ini → fin»; «N pozos».

## Comparación con el corte anterior
No tiene comparación contra un corte anterior. Lo que sí compara (vista «Comparación») es **dos fuentes del mismo momento**: el RyC de Planeación contra la Ruta de construcción.
- Nota fija: «Comparación entre el **RyC con corte dd-mmm-aa** (Planeación Andina-Oriente) y la **Ruta de construcción V39**. Para cada pozo, el RyC va desde el inicio de la perforación hasta el fin del completamiento; Construcción, la barra del pozo en su ruta. **Δ = Construcción − RyC**: positivo = Construcción lo programa más tarde.»
- Se muestra con: 6 cifras, Gantt de doble barra por taladro, tabla por clúster, tabla por pozo y chips Δ de color (ver reglas).
- Además, en la vista RyC, cada evento se compara contra el **plan táctico** (`desvPlan`: cifra «Fin vs plan táctico», tooltip y ventana emergente).

## Exportar y otros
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

## Reglas de cálculo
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

## Dudas / cosas que el código no deja claro
- El filtro de eventos «Conexionado» y su color existen, pero en los datos actuales no hay ningún evento de conexionado.
- En `gridHTML` hay una franja rayada «fuera de ventana» a partir de 2027-09-01 que con la ventana actual queda con ancho 0 (no se ve).
- En la tabla por clúster de Comparación, un pozo «Solo en Construcción» de un taladro que no sea 147 / 157 / 645 (p. ej. «TALADRO 4») haría fallar la función (`TN[x.tal]` no existe); hoy no ocurre porque «TALADRO 4» no tiene pozos.
- De `tema.js` solo se revisó el inicio y el final del archivo (interruptor y almacenamiento); su conversión de colores no forma parte de este inventario.
