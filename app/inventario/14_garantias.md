# Garantías · Caño Sur Este

Inventario de funciones sacado solo del código de `Garantias/Ejecutable/Dashboard_Garantias.html`. Entre paréntesis va la función JS de donde sale cada cosa. «Garantía» = un elemento de `DATA.items`. Es una sola página, sin pestañas; todo (salvo la sección de cambios) se recalcula con los filtros.

## Datos

### Constantes de datos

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

### Fuente y corte que muestra

- «Corte: 23 de diciembre de 2026» (`DATA.corte`) en el subtítulo.
- Nombres de los archivos fuente solo en la nota de la sección de cambios.

### Datos de fuera

- No hay `fetch`, ni APIs, ni `localStorage` propio.
- Recursos externos: Google Fonts (Inter, Space Grotesk) y el script compartido `../../Tema/tema.js?v=2` (botón de modo día/noche; guarda `cse.tema` = `dia` / `noche` en `localStorage`).
- No usa librería de gráficas: todas son SVG/HTML hechos a mano.

## Encabezado

- Título de la pestaña del navegador: «Garantías CSE · v2».
- Título: «Garantías · Caño Sur Este».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo: «Seguimiento a garantías con proveedores · Módulos M3 · M4 | **Corte: `DATA.corte`**».
- A la derecha: un número grande sin rótulo = garantías ABIERTAS del filtro actual (`render`, elemento `hero-val`).
- Botón de modo día/noche insertado por `tema.js`.
- Botón flotante «⌂ Volver al tablero principal» que aparece cuando el enlace del título deja de verse.
- El pie de página existe pero está vacío y oculto.

## Filtros

Estado único (`state`) con 14 claves; se combinan con «Y». Barra de filtros fija arriba al desplazar.

### Filtros visibles en la barra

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

### Etiquetas de filtros activos (`chips`)

Una etiqueta por filtro activo con «Rótulo: valor ×». Rótulos: «Cerradas en», «Año de apertura», «Abiertas críticas» (valor «Sí»), «Módulo», «Proveedor», «Disciplina», «Estado», «Grupo», «Nivel», «Antigüedad», «Mes», «Tiempo de cierre», «Vigencia», «Búsqueda». Sin filtros: «Sin filtros: estás viendo todas las garantías del corte».

### Filtros que solo se activan con clic (no tienen lista)

| Clave | Rótulo de la etiqueta | Qué lo activa | Regla |
|---|---|---|---|
| `anio` | Año de apertura | Clic en un año de «Garantías por año de apertura» | `anio` = año elegido (o «Sin fecha») |
| `durb` | Tiempo de cierre | Clic en un rango de «Distribución del tiempo de cierre» | `durb` = rango |
| `vig` | Vigencia | Clic en una barra de «Vigencia de la garantía» | `vig` = valor |
| `cyr` | Cerradas en | Clic en la tarjeta «Cerradas en AAAA» | `estado = CERRADA` y `fecha_cierre` empieza por ese año |
| `crit` | Abiertas críticas | Clic en la tarjeta «Abiertas críticas» | `estado = ABIERTA` y (`dias > 180` o `nivel` ∈ {ALTO, CRÍTICO}) |

### Otros clics que fijan filtros de la barra

- Tarjetas de resumen: «Garantías registradas» (quita Estado, Críticas y Cerradas-en), «Abiertas» (alterna Estado = ABIERTA), «Cerradas · % de cierre» (alterna Estado = CERRADA), «Tiempo medio de cierre» (fija Estado = CERRADA y pide ordenar por duración).
- Gráfica de flujo: clic en un mes alterna Mes; en la leyenda, «Aperturas» alterna Estado = ABIERTA y «Cierres» alterna Estado = CERRADA.
- Gráfica de años: cajas «Cerradas» / «Abiertas» alternan Estado; caja «Total» quita el filtro de año.
- Leyenda del gráfico de puntos y tarjetas de disciplina: alternan Disciplina.
- «Top 12 proveedores»: alterna Proveedor.
- Matriz grupo × disciplina: clic en una celda fija Grupo y Disciplina a la vez; clic en la misma celda quita ambos (`setGD`).
- «Nivel de compromiso»: alterna Nivel.
- «Top 10 tipos de material» y «Top 10 ubicaciones físicas»: escriben ese texto en Buscar (clic de nuevo lo borra).

## Pestañas y vistas

No tiene pestañas. Conmutadores:

| Conmutador | Opciones | Inicial | Qué cambia |
|---|---|---|---|
| Horizonte del flujo (junto al título «Flujo de garantías…») | «Últimos 12 meses» / «Todo el histórico» | Últimos 12 meses | Meses que muestra la gráfica de aperturas/cierres/saldo y los totales de su leyenda |
| Métrica de proveedores (junto a «Proveedores y grupos de trabajo») | «Todas» / «Solo abiertas» | Todas | «Top 12 proveedores» y la matriz grupo × disciplina cuentan todas las garantías o solo las abiertas |
| Botón «📊 Ver estatus de cambios frente al corte anterior» / «✕ Ocultar estatus de cambios» | — | Oculto | Muestra u oculta la sección de cambios y desplaza la página hasta ella |

Secciones de la página, en orden: «Resumen» («Todo cambia con los filtros. Haz clic en cualquier tarjeta, barra, mes o punto para profundizar.»), «Flujo de garantías: aperturas, cierres y saldo abierto», «Garantías abiertas: cuánto llevan esperando», «¿Cómo va cada disciplina?», «Proveedores y grupos de trabajo», «Caracterización» («Qué falla, dónde y con qué criticidad.»), «Tiempo de cierre», «Detalle de garantías», «Cambios frente al corte anterior».

## Cifras

### Número del encabezado

Garantías con `estado = ABIERTA` en el filtro actual (`render`). Sin rótulo ni clic.

### Tarjetas de «Resumen» (`kpis`; sobre las garantías del filtro)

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

### Cajas sobre la gráfica de años (`backlog`)

«Total», «Cerradas», «Abiertas»: conteos de las garantías del filtro (ignorando el filtro de año). Clic: «Total» quita el filtro de año; «Cerradas» y «Abiertas» alternan el filtro Estado.

### «Indicadores de cierre» (`dur`; «Sobre las garantías cerradas del filtro.»)

| Nombre | Cálculo |
|---|---|
| Media | Media de `duracion` de las cerradas con duración, «días» |
| Mediana | Elemento central de las duraciones ordenadas (posición `n ÷ 2` redondeada hacia abajo), «días» |
| Disciplina más rápida | Disciplina con menor duración media; «x días (n)» |
| Disciplina más lenta | Disciplina con mayor duración media; «x días (n)» |

Recuadro destacado debajo: «**P%** de las cerradas se resolvieron en 90 días o menos (q de N). Clic para ver las que tardaron más de un año.» (P = cerradas con `duracion ≤ 90` ÷ cerradas con duración). Clic: abre la ventana de lista «Cierres de más de un año» (cerradas con `duracion > 365`, ordenadas por duración descendente).

### Fichas de la sección de cambios

Ver «Comparación con el corte anterior».

## Gráficas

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

## Tablas

### «Detalle de garantías» (`table`, `row`, `foot`, `sortRows`, `setSort`)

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

### Tabla de la ventana de lista

Mismas columnas, filas y fila de totales que la tabla de detalle, sin ordenar por encabezado; orden fijo descendente por el campo que indica quien la abre (días o duración).

### Tabla de cambios

Ver «Comparación con el corte anterior».

## Detalles y ventanas emergentes

Hay una sola ventana que cambia de contenido (ficha o lista); abrir una ficha desde una lista reemplaza la lista. Se cierra con «×», con clic en el fondo o con Esc.

### Ficha de garantía (`ficha`)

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

### Lista de garantías (`openList`)

La abren: el recuadro «…se resolvieron en 90 días o menos» («Cierres de más de un año») y las cuatro fichas de la sección de cambios.

- Título y subtítulo según quien la abre.
- Franja: «Garantías **N**», «Abiertas **n**», «Cerradas **n**», «Proveedores **n**».
- Tabla con las columnas de detalle y fila de totales; clic en una fila abre la ficha. Sin elementos: «No hay garantías en esta condición.»

## Comparación con el corte anterior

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

## Exportar y otros

- **Exportar CSV** (`exportCSV`): todas las garantías del filtro en el orden actual de la tabla; separador «;», todo entre comillas, con BOM UTF-8; nombre `garantias_AAAA-MM-DD.csv` (fecha = `DATA.today`). Columnas: Fila MATRIZ, Estado, ODB, Reporte QA, Proveedor, Módulo, Disciplina, Grupo, Nivel, Vigencia, Tipo material, TAG, Código material, Ubicación, Sistema, Apertura, Cierre, Días, Última bitácora, Cerrado por, Descripción (valores tal como vienen en los datos; fechas en `AAAA-MM-DD`).
- No hay exportación a Excel ni botón de imprimir.
- Enlaces a otros tableros: solo «Volver al tablero principal» (`../../index.html`), en el título y como botón flotante.
- Teclado: Esc cierra la ventana.
- Guardado en el navegador: nada propio; solo el modo día/noche de `tema.js` (`cse.tema`).
- Textos de ayuda: los subtítulos de cada sección y gráfica citados arriba; etiqueta «Sin filtros: estás viendo todas las garantías del corte».
- Código presente sin uso desde la interfaz: la variante `openList(…, 'ab365')` (abiertas con más de 365 días).

## Reglas de cálculo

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
