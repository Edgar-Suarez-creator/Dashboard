# Tracking de Materiales y Equipos · Caño Sur Este

Archivo: `Tracking_Equipos/Ejecutable/Dashboard_Tracking_Equipos.html` (un solo HTML; título de la pestaña del navegador: «Tracking de Materiales y Equipos · CSE»).

> **Aviso importante sobre lo que está a la vista.** El archivo trae más código del que se ve. Varias secciones están en el HTML pero ocultas (`display:none`) y algunas de sus funciones ni siquiera se llaman desde `render()`. En todo el documento se marca cada cosa así:
> - **VISIBLE**: se ve y funciona hoy.
> - **OCULTO**: existe en el código, pero el bloque está oculto por estilo; el usuario no lo ve.
> - **OCULTO Y SIN EJECUTAR**: además de oculto, `render()` no llama a su función, así que nunca se dibuja.
>
> Orden real de la página (de arriba abajo): encabezado → barra de filtros → fichas de filtros activos → «Reporte de gestión de materiales» (selector de hojas, fila de indicadores, dona, matriz Material × etapa, tablas A, B y C) → «ODB en seguimiento» → «Detalle de líneas» → botón «Ver estatus de cambios frente al corte anterior» (sección plegada) → pie.

## Datos

### Constantes de datos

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

### Fuente y fecha de corte que muestra

- Encabezado: «corte de archivos **dd/mm/aaaa**» = `DATA.corte`.
- Bloque «Fecha corte» del reporte = `DATA.corte`.
- Pie: «datos generados» = `DATA.generado`; fuente: «archivos de tracking GyQ (Exteriores / Estaciones)».
- Hojas mencionadas como origen: GENERAL, ESTADO ODB y ALERTAS.

### Datos que vienen de fuera

- No hay `fetch`, ni APIs, ni `localStorage` en este archivo. Todos los datos están incrustados.
- Carga el script compartido `../../Tema/tema.js?v=2` (interruptor de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`).
- Carga tipografías de Google Fonts (Rajdhani e Inter).

## Encabezado

- Título: «TRACKING DE MATERIALES Y EQUIPOS · CAÑO SUR ESTE».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../index.html`.
- Subtítulo (se arma al final del script): «Módulos **M3 · M4 · M5** · corte de archivos **{DATA.corte}** · {ITEMS.length − NDUP} líneas vigentes de {DATA.fuentes.length} archivos · {NDUP} líneas duplicadas contadas una vez · hojas GENERAL + ESTADO ODB + ALERTAS». `NDUP` = número de líneas con `dup`; el tramo de duplicadas solo aparece si `NDUP > 0`.
- Botón de modo día/noche (lo añade `tema.js`, no este archivo).
- **OCULTO**: selector de alcance `#scope` con dos botones, «Equipos» (texto menor «Alcance ATIP · preservación y arranque») y «Materiales» («Tubería, accesorios, válvulas, cables e instrumentos»). Está con `display:none`. Ver «Pestañas y vistas».
- Enlace flotante (abajo a la derecha): repite «⌂ Volver al tablero principal»; aparece solo cuando el enlace del encabezado sale de la pantalla (IntersectionObserver).

## Filtros

Todos los filtros se combinan entre sí (condición «y»). La función que decide si una línea pasa es `pass(x, skip)`; el conjunto filtrado es `rows()`. El estado vive en el objeto `st`.

### Comportamiento común de los filtros con casillas (multi-selección)

Lo arman el bucle sobre `MSK` (al final del script) y `msFill(k)`:

- Botón desplegable. Texto del botón: sin selección, «Todos»/«Todas»; con una, el valor; con varias, «N seleccionados». Con selección el botón se resalta y su `title` lista los valores.
- Al abrir uno se cierran los demás; clic fuera cierra; si el panel se sale por la derecha, se alinea a la derecha; el cuadro de búsqueda recibe el foco.
- Dentro del panel: cuadro «Buscar…» (no lo tienen «Módulo» ni «Etapa»), enlaces «Marcar todos» (marca todas las opciones que estén visibles tras buscar) y «Limpiar» (vacía ese filtro), y la lista de casillas.
- Cada opción muestra a la derecha el **número de líneas** que tiene con los demás filtros aplicados (`pass(x, k)` omite el propio filtro): las opciones y sus conteos cambian según el resto de filtros. Solo aparecen opciones con conteo > 0, más las ya marcadas (se ponen primero aunque queden en 0). Sin opciones: «Sin opciones».
- Al marcar o desmarcar se vuelve a dibujar todo y la tabla de detalle regresa a 200 filas (`st.lim = 200`).
- Valor inicial de todos: vacío (= todos).

### Filtros, uno por uno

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

### Fichas de filtros activos (debajo de la barra) — función `filters()`

- Una ficha por cada valor marcado: «Módulo: **X** ✕», «Subproyecto: **X** ✕», «Especialidad: **X** ✕» («Equipo:» en el alcance oculto de equipos), «Etapa: **X** ✕», «Proveedor: **X** ✕», «ID: **X** ✕», «ODB: **X** ✕». Clic en la ficha quita ese valor.
- Si hay texto buscado: «Buscar: **texto** ✕» (clic lo borra).
- Si hay ODB marcadas en «Principales ODB»: ficha «💬 Ver comentarios de la ODB» o «💬 Ver comentarios de las N ODB» (abre la ventana de comentarios; no quita el filtro).
- Sin filtros: ficha informativa «Equipos y materiales · sin filtros» (en los alcances ocultos: «Equipos (alcance ATIP) · sin filtros» / «Materiales (sin equipos) · sin filtros»).

### Cómo se limpian

- Botón **«Limpiar filtros»** (al final de la barra): vacía Módulo, Subproyecto, Especialidad, Etapa, Proveedor, ID, Principales ODB, Buscar y el selector ODB de la tabla. No cambia el orden de la tabla ni el número de filas mostradas.
- Botón flotante **«✕ Limpiar filtros (n)»** (abajo a la derecha, ayuda «Quitar todos los filtros»): hace lo mismo. Solo aparece cuando la barra de filtros está fuera de la pantalla **y** hay al menos un filtro activo; `n` es cuántos de los 9 filtros están activos (`updClearFloat`).
- Enlace «Limpiar» dentro de cada desplegable; ✕ de cada ficha; ficha «Quitar filtros ✕» de la comparación pausada (esta no limpia el selector ODB de la tabla).

### Filtros por clic en gráficas o cifras

- **VISIBLE**: ninguno. En lo visible, los clics en cifras, dona, matriz y tablas **abren ventanas de detalle**, no filtran.
- **OCULTO Y SIN EJECUTAR** (existe el código): clic en una etapa del «Embudo» filtra por esa etapa (`set('et', …)`, y un segundo clic lo quita); clic en una celda de la matriz «Especialidad × etapa» filtra especialidad y etapa a la vez (clic en el total de fila filtra solo especialidad; en el total de columna, solo etapa); botón «Filtrar el tablero por este proveedor» dentro de la ventana de proveedor.
- **OCULTO**: clic en una tarjeta de subproyecto filtra por ese subproyecto y borra el filtro de módulo (`subs`).

### Reglas fijas sin control en pantalla

- **Líneas duplicadas**: `st.dup = 'una'` y no hay ningún control para cambiarlo. Con ese valor, las líneas marcadas `dup` se excluyen de **todo** (`oculta(x)`). El código contempla otros dos modos sin interfaz: `'mr'` (excluye además las `rep`) y `'todas'` (no excluye nada).
- **Alcance**: `st.scope = 'all'` (equipos y materiales). Los botones para cambiarlo están ocultos.

## Pestañas y vistas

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

## Cifras

`R` = líneas filtradas (`rows()`). `qs(L)` = suma de `q` de una lista. Formatos: `N` = entero con separador de miles (es-CO); `NR` = redondeado a entero; porcentajes con coma decimal.

### VISIBLE — fila de indicadores del «Reporte de gestión de materiales» (función `gyq`)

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

### OCULTO Y SIN EJECUTAR — tarjetas resumen `#kpis` (función `kpis`, nunca llamada)

| Nombre | Cálculo | Texto secundario | Clic (`kpiModal`) |
|---|---|---|---|
| MR emitidas | MR distintas (`m`+`mr`) | «{n} líneas · {las 2 unidades con más cantidad: cantidad y unidad}» | Lista de líneas con `R` |
| Cobertura de compra | % de líneas fuera de planeación (`100 · conOdb / n`, 1 decimal) + barra | «{conOdb} con ODB / traslado · {n − conOdb} sin comprar» | Lista «Cobertura de compra · líneas sin comprar» |
| Recibido en sitio | % de líneas con etapa Recibido + barra | «{rec} de {n} líneas» | Lista «Recibido en sitio» |
| ODB abiertas | ODB distintas (`m`+`odb`) con alguna línea no recibida | «con líneas pendientes por recibir» | Ventana de ODB abiertas |
| ETA vencida | Líneas con `ll = 'ETA vencida'` | «{líneas no recibidas con `dv < 0`} líneas llegan después de lo requerido» | Lista «ETA vencida» |
| Alertas abiertas | Alertas con `abierta`, del módulo y subproyecto filtrados (y con ODB si el alcance es equipos) | «de las hojas ALERTAS» | Ventana de alertas |

### OCULTO — notas de la curva S (`curve`), tarjetas de subproyecto (`subs`) y «Calidad del dato» (`quality`)

- Notas bajo la curva S: «Recibido a hoy» (% y «{rec} de {n} líneas»; cuenta las líneas en etapa Recibido); «Llegan en 90 días» (líneas compradas no recibidas con `eta` entre hoy y hoy + 90 días; «líneas con fecha proyectada»); «Atrasadas vs. requerido» (líneas no recibidas con `fre` y `dv < 0`; «de {N} pendientes con fecha requerida»); «Compradas sin fecha de llegada» (compradas, no recibidas y sin `eta`; «última llegada proyectada: {fecha}»).
- Tarjetas de subproyecto (una por módulo|subproyecto, ordenadas por módulo y luego por número de líneas; usan los filtros salvo el de subproyecto): nombre y módulo; «MR», «Líneas», «Sin compra», «Recibido» (%); barra apilada por etapa; «Cobertura de compra» (% de líneas fuera de planeación; verde ≥ 90, amarillo ≥ 60, rojo menos); avisos «N ODB abiertas», «N con ETA vencida», «N alertas», «N canceladas» (de `DATA.canceladas`), «Completo» (si no hay ODB abiertas, ni vencidas, ni alertas y todo está recibido). Clic: filtra por el subproyecto.
- «Calidad del dato» (sobre el filtro actual): líneas en fabricación o tránsito sin número de ODB; líneas con ODB sin fecha requerida; líneas con ODB sin fecha de llegada proyectada; líneas recibidas sin fecha de recibo en SAP; número de unidades distintas; líneas canceladas excluidas (suma de `DATA.canceladas` según módulo y subproyecto filtrados).

## Gráficas

### VISIBLE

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

### OCULTO — «Curva S de suministro» (`curve`; se calcula, pero su bloque está oculto por estilo)

- Subtítulo: «Acumulado de líneas por mes. Pasa el cursor para ver el detalle de cada mes.»
- Eje X: meses. Eje Y: acumulado de líneas, como % del total o como número de líneas.
- Cuatro series (`SER`): «Compromiso de entrega en la ODB» (`foc`, violeta), «Requerido por el proyecto» (`fre`, magenta), «Llegada a sitio · real + proyectada» (`eta` de líneas compradas, cian; sólida hasta hoy y punteada después), «Recibido real» (fecha `fsap` o `eta` de líneas en etapa Recibido, hasta hoy; verde; se corta en el mes actual).
- Además: barras de fondo con las líneas que llegan cada mes, línea «Total N líneas», marca «HOY», zona futura sombreada y rótulo «x,x% recibido».
- Rango: 24 meses atrás (o desde 2025, o todo) hasta al menos 3 meses después de hoy.
- Interacciones: línea vertical que sigue al cursor con cuadro flotante (mes, «· HOY» o «· proyección», y por serie «% · acumulado (+incremento del mes)»); la leyenda oculta o muestra cada serie con un clic (cada elemento lleva el total de la serie y una ayuda con su descripción); texto «N líneas · M meses».

### OCULTO Y SIN EJECUTAR

- **«Llegada de equipos por mes»** / «Llegada de equipos y materiales por mes» / «Llegada de materiales por mes» (`bars`, `barsData`) — barras apiladas por mes. Texto: «Lo que ya llegó, lo que se proyecta y lo que tiene la fecha de llegada vencida. Clic en una barra para ver qué llega ese mes.» Seis tramos (`BSEG`): Equipos recibidos, Materiales recibidos, Equipos con llegada vencida, Materiales con llegada vencida, Equipos proyectados, Materiales proyectados. Valor = suma de cantidades. Reglas: recibido usa `fsap || eta` (si no supera hoy); comprado no recibido con `eta` anterior a hoy = vencida; el resto = proyectada. Rango: 12 meses atrás (o desde 2025, o todo) hasta al menos 2 meses después de hoy. Marca «HOY» y «PROYECCIÓN →». Cuadro flotante con el mes, el valor de cada tramo y hasta 5 equipos del mes. Clic en una barra: ventana «Llegadas de {mes} {año}». Clic en la leyenda: ventana con las líneas de ese tramo. Texto: «N unidades proyectadas desde hoy». Solo se redibuja al cambiar el tamaño de la ventana.
- **«Embudo de aprovisionamiento»** (`funnel`) — barras horizontales, una por etapa, con el nombre, su descripción (`ET_D`), el número de líneas y «x,x% de las líneas». Clic filtra por etapa.
- **«Especialidad × etapa»** (`matrix`) — matriz coloreada por etapa, en líneas o en cantidad, con totales de fila y de columna. Clic en celda filtra.
- **«Proveedores»** (`provs`, `hbars`, `grpLL`) — barras horizontales apiladas por estado de llegada, los 14 proveedores con más líneas; al lado «N ODB · próx. {fecha} / N vencidas / recibido / sin fecha». Clic: ventana del proveedor.
- **«Equipos por llegar»** (`eqs`) — igual, por tipo de equipo, solo líneas de equipo no recibidas. Clic: ventana del tipo de equipo.

## Tablas

### VISIBLE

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

### OCULTO

- **«Alertas de suministro»** (`alerts`): tarjetas (no tabla) de las alertas abiertas, ordenadas por criticidad (MUY ALTA, ALTA, MEDIA, BAJA) y luego por fecha; cada una con equipo o categoría, nivel, «módulo · subproyecto · ODB · categoría · activa desde {fecha}» y la descripción. Subtítulo: «N alertas abiertas · a muy alta · b alta · c media · d baja». Solo respeta los filtros de módulo y subproyecto.
- **«Archivos unidos»** (`sources`): lista de `DATA.fuentes` con módulo, archivo, fecha y subproyectos. Texto: «Cada subproyecto se toma del archivo más reciente que lo contiene (hojas GENERAL, ESTADO ODB y ALERTAS).»

## Detalles y ventanas emergentes

Hay **una sola ventana** reutilizable (`open_` / `close_`): título, subtítulo y cuerpo. Se cierra con «×», con clic en el fondo oscuro o con la tecla Esc. Tiene una variante ancha. Abrir un detalle desde dentro de la ventana **reemplaza** el contenido (no hay «volver»).

### VISIBLE (se puede llegar a ellas)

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

### OCULTO Y SIN EJECUTAR (no se puede llegar a ellas hoy)

- **ODB abiertas** (`odbModal`, desde la tarjeta oculta «ODB abiertas»): «ODB abiertas · con líneas pendientes por recibir», misma tabla de `odbRows`.
- **Alertas abiertas** (`alertModal`, desde la tarjeta oculta): «{N} alertas · a muy alta · b alta · c media · d baja»; columnas Nivel · Equipo / categoría · Mód. · Subproyecto · ODB · Activa desde · Descripción.
- **Líneas de un tramo de la leyenda de barras** (`legModal`): «{unidades} unidades en {N} líneas · {N} ODB · fecha de recibo (más reciente primero) / fecha de llegada proyectada (más próxima primero) · rango de meses y filtros actuales · clic en una línea para ver su ficha»; columnas Recibido o Llegada · Equipo / material · Mód. · Subproyecto · Cant. · Proveedor · ODB · Estado; máximo 1.500, con aviso «Se muestran las primeras 1.500 de N líneas; usa los filtros de arriba para acotar.»
- **Llegadas de un mes** (clic en una barra de `bars`): «Llegadas de {mes} {año}», «{N} líneas · {N} de equipos»; columnas Equipo / material · Subproyecto · Cant. · Estado (Recibido / Llegada vencida / Proyectado) · Fecha · Proveedor · ODB.
- **Proveedor** (`provModal`): «Proveedor · {nombre}», «{N} líneas · {N} por llegar · {N} ODB · próxima llegada {fecha} · clic en una ODB para ver la ficha completa»; botón «Filtrar el tablero por este proveedor»; tabla de `odbRows`.
- **Equipos por llegar** (`eqModal`): «Equipos por llegar · {tipo}», «{N} líneas pendientes · {N} ODB · {N} líneas aún sin ODB · próxima llegada {fecha}»; tabla de `odbRows` y, si aplica, «Sin ODB (en planeación)» con Mód. · Subproyecto · Equipo · Cant. · Etapa · Requerida.
- **Cuadro flotante** `#tip`: solo lo usan la curva S y las barras por mes.

## Comparación con el corte anterior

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

## Exportar y otros

- **«Descargar CSV»** (en «Detalle de líneas»): descarga **todas** las líneas filtradas (no solo las mostradas), en el orden original de los datos. Archivo `tracking_{DATA.hoy}.csv`, separador «;», con marca BOM, valores entre comillas. Columnas: Módulo, Subproyecto, Especialidad, Tipo de equipo, MR, TAG, Tipo de material, Descripción, Cantidad, Unidad, Etapa, ODB, Proveedor, Entrega ODB, Requerida, Llegada real/proyectada, Recibido SAP, Estado llegada, Desviación días. Valores crudos (fechas `aaaa-mm-dd`, números sin formato).
- No tiene exportación a Excel ni botón de imprimir.
- **Enlaces**: «⌂ Volver al tablero principal» → `../../index.html` (en el encabezado y flotante).
- **Teclado**: Esc cierra la ventana.
- **Guardado en el navegador**: este archivo no guarda nada. `tema.js` guarda el modo día/noche (`cse.tema`).
- **Cambio de tamaño de ventana**: redibuja las gráficas ocultas (barras y curva S) tras 150 ms.
- **Pie**: «Tracking de materiales y equipos CSE · datos generados {DATA.generado} · fuente: archivos de tracking GyQ (Exteriores / Estaciones)».
- **Textos de ayuda relevantes**: los de cada tabla y gráfica citados arriba; la ayuda de «ID» y de «Principales ODB»; la de las etiquetas «duplicada» («Misma MR, versión, ítem, TAG, área, descripción, cantidad, No. Orden de Compra e ítem de la OC en el mismo archivo») y «MR en varias OC» («Mismo ítem de MR (MR, versión, ítem, TAG, área, descripción y cantidad) registrado con otra OC o ítem de OC en el mismo archivo»).

## Reglas de cálculo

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
