# Ruta al Arranque · Caño Sur Este

Archivo: `Ruta_Arranque/Ejecutable/Dashboard_Ruta_Arranque.html`. Título de pestaña del navegador: «Ruta al Arranque · CSE».
Cruza por **locación** el estado de 11 etapas (compra → campo → preservación → construcción → taladro → AC1 → HC1 → dossier → garantías → IDA → QA). Los semáforos, alertas y porcentajes **vienen ya calculados en los datos**; el tablero los muestra, filtra y detalla.

## Datos

### Constante `DATA`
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

### Constante `STG` — las 11 etapas (clave · número · nombre largo · nombre corto de columna · enlace)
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

### Datos de fuera
- No hay `fetch`, APIs ni `localStorage` propios.
- Librería de gráficas ApexCharts 3.45.2 desde CDN (cdnjs). Google Fonts (Rajdhani, Inter). Script compartido `../../Tema/tema.js?v=2` (modo día/noche).
- Lee `location.hash` (ver «Exportar y otros»).

## Encabezado
- Título: «RUTA AL ARRANQUE · CAÑO SUR ESTE».
- Enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo fijo: «Trazabilidad por locación: **compra** → **en campo** → **preservación** → **programación** (entrega de construcción + taladro) → **certificación AC1 / HC1** → **dossier** → **garantías** → **IDA** → **QA** → **alertas**».
- A la derecha: píldora «● Actualizado <meta.hoy en d-mmm-aa>» y una línea de fuentes: «**Tracking** <fecha> · **Inventarios** … · **Preservación** … · **Dossieres** … · **Dossieres Facilidades** … · **Garantías** … · **QA** … · **RyC taladro** … · **Estaciones** …» (cada valor recortado a 22 caracteres; nombres según `SRCN`; el orden es el de `meta.fuentes`).
- Pie de página: «Ruta al arranque · cruza Tracking, Inventarios, Preservación, Timeline Taladro y Estaciones, Control de Dossieres AC1/HC1, Garantías y Consolidado QA · ATIP Applus+ / Ecopetrol · Caño Sur Este».

## Filtros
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

## Pestañas y vistas
Cuatro pestañas (función `goTab`); la barra de etapas y los filtros quedan siempre arriba.
1. **«Matriz por locación»** (inicial) — con contador = número de locaciones filtradas.
2. **«Alertas cruzadas»** — con contador = suma de alertas de las locaciones filtradas.
3. **«Programación»** — sin contador.
4. **«Cómo usarlo»** — texto de ayuda fijo.

Se puede abrir directamente una pestaña con el `#` de la URL: `#mx`, `#al`, `#pg`, `#gd`.

## Cifras

### Barra de etapas — 10 tarjetas (función `pipe`; totales globales de `DATA.tot`, sin filtros)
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

### Contadores de pestaña
- «Matriz por locación»: locaciones filtradas (`mxView`).
- «Alertas cruzadas»: total de alertas en las locaciones filtradas (`render` / `alView`).

### Cifra por locación — «Preparación»
- `ready` (%), con barra y color (ver reglas). Aparece en la matriz, en las tarjetas de alertas, en la gráfica de preparación y en la ficha de la locación.

## Gráficas
Todas con ApexCharts, sin barra de herramientas (sin zoom, sin descarga).

### 1. «Alertas por etapa» (pestaña Alertas cruzadas; función `alView`)
- Descripción: «Cantidad de alertas cruzadas en las locaciones filtradas · clic para filtrar».
- Barras horizontales apiladas. Categorías fijas (9): Construcción, Preparación, Compras, Preservación, Certificación, HC1 / Dossier, Dossier, Garantías, QA.
- Series: «Bloquea el arranque» (alertas 'bad', rojo) y «Atención» (alertas 'warn', amarillo). Etiquetas con el número (vacías si es 0). Leyenda arriba.
- Datos: alertas de las locaciones filtradas que tienen alguna alerta.
- Interacciones: tooltip estándar; la leyenda puede ocultar series (comportamiento por defecto de la librería). **El texto dice «clic para filtrar», pero el código no tiene ningún evento de clic en esta gráfica.**

### 2. «Preparación de la ruta del taladro» (pestaña Alertas cruzadas; función `alView`)
- Descripción: «% de etapas listas por clúster, ordenado por llegada del taladro».
- Columnas verticales, una por locación con `ruta` verdadero e inicio de taladro, ordenadas por `S.prog.ini`. Valor = `ready` (0 si es nulo); eje Y hasta 100; etiqueta «N%». Color de cada columna según el % (verde / amarillo / rojo). Rótulo del eje X: nombre de la locación + fecha de llegada del taladro. Sin leyenda.
- Datos: todas las locaciones (no se filtra).
- Interacción: clic en una columna → ficha de la locación.

### 3. Lista de alertas por locación (pestaña Alertas cruzadas; tarjetas, función `alView`)
- Una tarjeta por locación filtrada con alertas; orden: más alertas rojas primero, luego más alertas en total. Borde rojo si tiene alguna alerta 'bad', amarillo si no.
- Contenido: nombre; «frente · taladro <fecha de llegada> · preparación N%»; lista de alertas «**Categoría** · texto» (categoría en rojo o amarillo).
- Clic → ficha de la locación. Vacío: «Sin alertas con los filtros actuales».

### 4. «Entrega de construcción y ruta del taladro» (pestaña Programación; función `pgView`)
- Descripción: «Por locación: construcción del aliado (hasta su pronóstico de entrega) y periodo del taladro · sin entrega de construcción no se llevan equipos».
- Gantt de barras de rango horizontales, una fila por locación; eje X de fechas que empieza 182 días antes de hoy (las barras se recortan a ese inicio); línea vertical «hoy». Alto = máx(280, filas × 40 + 90) px.
- Locaciones: las filtradas que están en la ruta con inicio de taladro, o que tienen construcción sin entregar; orden por llegada del taladro (o, si no hay, por pronóstico de entrega).
- Serie «Construcción (hasta entrega)»: desde el inicio más temprano de sus actividades de construcción (o el pronóstico si no hay inicio) hasta `S.cons.pron`. Color: verde translúcido si está entregada, rojo si la etapa está en 'bad', naranja en otro caso.
- Serie «Taladro en la locación» (cian): de `S.prog.ini` a `S.prog.fin`; solo si termina en el año de «hoy» o después.
- Leyenda arriba (puede ocultar series).
- Tooltip propio: nombre; «Construcción <aliados>: N% · entrega <fecha>»; «Taladro <nombres>: ini → fin · 1er completamiento <fecha>»; «Preparación N% · N alertas».
- Clic en una barra → ficha de la locación.

### 5. «Avance de construcción por aliado» (pestaña Programación; función `pgView`)
- Descripción: «Solo aliados que entregan locaciones con equipos: DIATECO, MTZ 08, DISCON 17, PYC ANDINOS 08 y GTC 010 · % programado vs % ejecutado».
- Barras horizontales agrupadas, una pareja por aliado: «% programado» (cian) y «% ejecutado» (verde), redondeados; eje hasta 100; etiquetas «N%». Rótulo de cada aliado en tres líneas: nombre, alcance, «fin <fecha> · pron. <fecha>».
- Datos: `tot.prog.aliados` (no se filtra). Sin clic.

### 6. Matriz por locación (pestaña inicial) — ver «Tablas».

## Tablas

### 1. Matriz por locación (función `mxView`)
- Leyenda sobre la tabla: «Listo / cerrado» (verde), «En curso / pendiente» (amarillo), «Bloquea el arranque» (rojo), «Informativo» (cian), «Sin datos para la locación» (gris), y «· clic en una celda para ver el detalle · clic en la locación para su ficha completa».
- Columnas: «Locación» (nombre + frente), «Fecha clave», «Preparación», las 11 etapas («Compra», «En campo», «Preservación», «Construcción», «Taladro», «AC1», «HC1», «Dossier», «Garantías», «IDA», «QA»; cada encabezado con el color de su etapa) y «Alertas».
- «Fecha clave»: si aplica construcción, «construcción **entregada**» o «construcción <pronóstico>»; debajo, si hay taladro, «<taladros> ini → fin»; si es cronograma de estaciones, «cronograma estaciones fin <fecha>»; si nada, «—».
- «Preparación»: barra + «N%» con color.
- Celda de etapa: texto resumido (ver reglas, función `cellTxt`) sobre fondo según `st`.
- «Alertas»: número en una píldora (roja si hay alguna 'bad', amarilla si no) o «0».
- Orden: el de los datos. **No se puede ordenar** (los encabezados tienen cursor de mano pero no hay código de ordenamiento). Sin paginación ni límite de filas, sin totales. Búsqueda: la del filtro «Buscar locación».
- Clics: nombre de la locación → ficha de la locación; celda con datos → detalle de esa etapa; píldora de alertas → ficha de la locación. Las celdas «—» (sin datos) no tienen clic.
- Vacío: «Sin locaciones con los filtros actuales».

### 2. «Ventana de preparación por locación» (pestaña Programación; función `vtView`)
- Descripción: «Desde que construcción entrega la locación (o hoy, si ya está entregada) hasta el 1er completamiento del taladro: en esa ventana se llevan los equipos, se preservan y se solicitan las asistencias técnicas».
- Columnas: «Locación» (nombre + frente), «Aliado», «Construcción» (barra + % ejecutado; verde si entregada, naranja si no; «sin cronograma» si no aplica), «Entrega (pronóstico)» («**entregada** <fecha>» o la fecha), «Taladro llega», «1er completamiento», «Días de ventana», «Equipos en campo» (`S.inv.n`, más «· N por llegar» si `S.trk.pend` > 0), «Estado» (etiqueta, ver reglas).
- Filas: locaciones filtradas con construcción aplicable, o en la ruta con inicio de taladro.
- Orden fijo: primero las ventanas que aún no han pasado, por fecha de fin de ventana ascendente (las que no tienen fecha, al final de ese grupo), luego las ya pasadas; desempate por pronóstico de construcción. No se puede ordenar. Contenedor con scroll (alto máx. 520 px), encabezado fijo. Sin totales.
- Clic en el nombre → ficha de la locación. Vacío: «Sin locaciones con los filtros actuales».

### 3. Tablas de detalle por etapa (dentro de la ventana; objeto `DET` + función `tbl`)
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

## Detalles y ventanas emergentes
Una sola ventana (la misma para los dos usos). Se cierra con «✕», clic en el fondo o tecla Esc.

### Ficha de la locación (función `openLoc`)
- La abre: clic en el nombre de la locación (matriz o tabla de ventana), en la píldora de alertas de la matriz, en una tarjeta de la lista de alertas, en una columna de «Preparación de la ruta del taladro» o en una barra de «Entrega de construcción y ruta del taladro».
- Título: nombre de la locación. Subtítulo: «frente · preparación N%» y, si tiene taladro, «· <taladros> del <ini> al <fin>».
- Píldoras: todas sus alertas «Categoría: texto» (rojas o amarillas).
- Cuerpo: una casilla por cada una de las 11 etapas con su nombre largo y el texto resumido de la celda; borde de color según el semáforo; resaltada si está en rojo. Clic en una casilla con datos → detalle de esa etapa.

### Detalle de etapa (función `openStage`)
- Lo abre: clic en una celda de la matriz o en una casilla de la ficha de la locación.
- Título: «<locación> · <nombre largo de la etapa>». Subtítulo: «frente · <texto resumido de la celda>».
- Enlace «Abrir dashboard de origen ↗» (pestaña nueva) si la etapa tiene enlace.
- Cuerpo: la tabla de detalle de esa etapa (ver Tablas, punto 3).
- No hay botón para volver a la ficha de la locación.

## Comparación con el corte anterior
No tiene.

## Exportar y otros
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

## Reglas de cálculo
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

## Dudas / cosas que el código no deja claro
- La gráfica «Alertas por etapa» anuncia «clic para filtrar» pero no tiene evento de clic.
- Las reglas exactas de los semáforos, de `ready` y de las alertas no están en este archivo (las calcula el generador de datos).
- La hoja de estilos trae clases que el HTML no usa (medidores `.gauges`, tarjetas `.kpis`, listas semanales `.wl`, línea de tiempo `.timeline`): no corresponden a ninguna función visible.
- De `tema.js` solo se revisó el inicio y el final del archivo.
