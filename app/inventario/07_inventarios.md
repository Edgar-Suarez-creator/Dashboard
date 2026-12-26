# Inventarios · Caño Sur Este

Archivo original: `Inventarios/Ejecutable/Dashboard_Inventarios.html` (título de la pestaña del navegador: «Inventarios CSE · v2»).
Todo lo que sigue sale del código JS/HTML del archivo. Entre paréntesis y en `código` va la función de donde sale cada regla. El archivo tiene dos bloques de script: el principal (filtros, cifras, gráficas, tabla, cambios) y uno aparte, autocontenido, para la evolución (sus funciones `draw`, `kpis`, `tabla`, `textos`, `render` son internas y se citan como «bloque EVOL»).

## Datos

### Constantes embebidas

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

### Fuente y corte que muestra
Corte: «20 de diciembre de 2026» (`PREV.corte_act`). La fuente (`PREV.fuente_act`: «Informe de inventario consolidado M3/M4/M5 del 20 de diciembre de 2026») se escribe en un elemento que está oculto: no se ve. Pie: «APPLUS+ Colombia · Dashboard de Inventarios CSE · datos generados {generated_at}».

### Datos de fuera
- No hay `fetch` ni APIs. No hay bibliotecas de gráficas: todo es SVG/HTML hecho a mano.
- Tipografías de Google Fonts (Inter y Space Grotesk).
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).

## Encabezado

- Título: «Inventarios · Caño Sur Este».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Línea secundaria: «Módulos M3 · M4 · M5 | **Corte: {PREV.corte_act}**».
- A la derecha, cifra grande: valor total del filtro abreviado (`S(v)`; al pasar el cursor, el valor completo `$…`) y rótulo «Valor en bodega (COP) · {n} ítems» (`render`).
- El orden de la página es: encabezado → evolución del inventario → barra de filtros (queda fija arriba al desplazarse) → resto.

## Filtros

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

## Pestañas y vistas

No tiene pestañas. Selectores:

| Selector | Opciones (inicial en negrita) | Qué cambia |
|---|---|---|
| Evolución del inventario por módulo (`#evo-tg`) | **Cierre mensual** · Cortes semanales (buzón) | Serie usada (`EVOL.mensual` / `EVOL.cortes`) en las cuatro cifras, la gráfica de líneas y la tabla de evolución; título («Valor en bodega al cierre de cada mes (COP)» / «Valor en bodega en cada corte semanal (COP)») y texto de ayuda. |
| ¿Dónde está el valor? (`#metric`) | **Valor (COP)** · N.º de ítems | Barras por clasificación 1, sistemas, tipos, clasificación 2, materiales y la dona por almacén: largo, valor mostrado, porcentaje y orden (y por tanto qué elementos entran en cada top). |
| Botón «📊 Ver estatus de cambios frente al corte anterior» | oculto / visible | Muestra u oculta la sección de cambios; al mostrarla cambia a «✕ Ocultar estatus de cambios» y desplaza la página hasta la sección (`toggleCC`). |

## Cifras

Formatos: `N` = entero con separador de miles es-CO; `$$` = «$» + `N`; `S` = abreviado («$1,23 mil M», «$12,3 M», «$45 K»); `P(a,b)` = porcentaje con un decimal y coma. En el bloque EVOL: `sh` = «$1,23 mil M» o «$123 M»; `fmt` = «$» + entero con miles.

### Encabezado (`render`)
- Valor total del filtro (`S(Σ valor)`) y «Valor en bodega (COP) · {n} ítems».

### Evolución — 4 cajas (bloque EVOL, `kpis`); no dependen de los filtros
Una por **Módulo 3**, **Módulo 4**, **Módulo 5** y **Total CSE** (suma de los tres). Cada una muestra:
- Valor del último punto de la serie (`sh`).
- Variación frente al punto anterior: «▲ +{sh} vs {etiqueta del punto anterior}» (o «▼ …»).
- Variación frente al primer punto: «… desde {etiqueta del primer punto}».
- La etiqueta es `lbl` («Nov-26») en vista mensual y `dl` («13/12/2026») en vista de cortes. Sin clic.

### Resumen — 4 tarjetas + 1 (`kpis`, `equiposGar`); muestran «Ver detalle ›» al pasar el cursor
1. **Valor en bodega** — `S(Σ valor de los ítems del filtro)`. Texto: «**${valor completo}** COP». Barra apilada con la parte de cada módulo en el valor y leyenda M3/M4/M5. Clic: abre la lista «Valor en bodega» / «Todos los ítems del filtro, por valor».
2. **Ítems de material** — número de ítems del filtro. Texto: «Valor promedio por ítem: **{S(valor/n)}**». Barra apilada por módulo (conteo) y leyenda. Clic: lista «Ítems de material» / «Todos los ítems del filtro».
3. **Cantidad en stock** — suma de `cantidad` de la unidad de medida (`umb`, en mayúsculas) con mayor cantidad total, seguida del nombre de la unidad. Texto: las tres unidades siguientes «**{cantidad}** {unidad} · …» o «—». Clic: lista «Cantidad en stock» / «Ítems ordenados por cantidad» (ordenada por cantidad).
4. **Sobrante de proyecto** — `S(Σ valor de los ítems cuyo denom_alm empieza por «SOBRANTE»)`. Texto: «**{n}** ítems · {P(valor sobrante, valor total del filtro)} del valor». Clic: filtro Almacén = «SOBRANTE PROYECT».
5. **Garantía y discrepancia** (solo si `DATA.equipos` tiene elementos; no cambia con los filtros) — `S(Σ valor de DATA.equipos)`. Texto: «**{n}** en garantía · **{n}** en discrepancia» (equipos cuyo `estado` en mayúsculas empieza por «GAR» / «DISC») y la nota «Equipos ya incluidos en el valor en bodega». `title`: «Ver el detalle de los equipos». Clic: ventana «Equipos en garantía y discrepancia».

### Tarjetas de módulo (`mods`) — Módulo 3, 4 y 5; con todos los filtros menos el de módulo
- Anillo con la parte del módulo en el valor (`valor del módulo / valor de los tres`, redondeado a entero).
- «Módulo N», `S(valor)`, «{n} ítems · {P} del valor».
- Clic: filtro Módulo (la tarjeta activa queda resaltada).

### Concentración del valor (`pareto`)
- Destacado: cifra `P(k80, n)`; texto «**{k80} de {n} ítems** concentran el **80% del valor** ({S(valor de esos ítems)}). Son los materiales a priorizar en control, preservación y entrega. Clic para ver la lista.» Clic: lista «Ítems que concentran el 80% del valor» (`openPareto`). Se oculta si no hay datos.

### Movimientos frente al corte anterior — 4 indicadores (`movsUI`); no dependen de los filtros
- **Materiales que entraron** (`movs.nuevo`), **Materiales que salieron** (`movs.salio`), **Subieron de valor** (`movs.sube`), **Bajaron de valor** (`movs.baja`): número `n` y «{rótulo} · {S(|v|)}». Clic: filtra la tabla de movimientos (ver Comparación).

## Gráficas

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

## Tablas

1. **Tabla de evolución** (bloque EVOL, `tabla`) — una fila por punto de la serie elegida, en orden cronológico. Columnas: Fecha corte, Mes (vista mensual: `lbl` + origen «J. Lozano»/«buzón») o Archivo (vista de cortes: nombre del archivo), Módulo 3, Módulo 4, Módulo 5, Total, Var. total (total − total del punto anterior, con signo; primera fila «–»). Sin orden manual, sin clic, sin totales.
2. **Detalle de ítems** (`table`).
   - Columnas: Mód., Material, Descripción (`texto_breve`; `title` con el texto extendido), ø (`diam`; «—» si vacío o «0»), Clasif. 1 (`clas1` original), Clasif. 2, Sistema, Almacén (nombre legible), Cantidad, UMB, Valor (COP), % del total (sobre el valor del filtro).
   - Orden fijo: por valor, de mayor a menor. No se puede reordenar.
   - Límite: 800 filas («se muestran los 800 de mayor valor (filtra para acotar)»).
   - Línea de información: «**{n}** ítems · valor **${total}**».
   - Pie: «Subtotal · {n} ítems (incluye los que no se muestran)» [paréntesis solo si hay más de 800]; cantidad total solo si todos los ítems tienen la misma UMB (si no, «—» y «varias», con `title` «Unidades distintas: la cantidad no se suma»); valor total del filtro; % del filtro sobre el valor de todo el inventario.
   - Clic en fila: ficha del ítem.
3. **Tabla comparativa de cortes** y 4. **Tabla de movimientos** (sección de cambios; ver «Comparación con el corte anterior»).

## Detalles y ventanas emergentes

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

## Comparación con el corte anterior

### Evolución (arriba de la página)
La gráfica, las cuatro cajas y la tabla de evolución comparan cada corte con el anterior y con el primero de la serie (ver Cifras, Gráficas y Tablas).

### Sección «Estatus de cambios frente al corte anterior»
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

## Exportar y otros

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

## Reglas de cálculo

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
