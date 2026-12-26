# Panorama 3 meses · Caño Sur Este

Archivo: `Panorama_3_Meses/Ejecutable/Panorama_3_Meses.html` (un solo HTML; título de la pestaña del navegador: «Panorama 3 meses · CSE»).

El código no tiene funciones con nombre para casi nada: se ejecuta de corrido al cargar. Las únicas funciones con nombre son `panes(k)` (arma los 9 paneles de cada ficha), `aplicar()` (aplica los filtros a las fichas), `abrir(c, p)` (abre un panel en una ficha) y las utilidades `fd`, `pct`, `st`, `tbl`, `T`, `N`, `LL`, `grp`, `gE`, `dd`, `cop`, `qn`. Donde no hay función, se indica el bloque.

Orden real de la página: encabezado → 8 cifras → línea de tiempo «Próximas 13 semanas» → «Fichas por clúster» (barra de filtros fija + fichas) → «Asistencias técnicas cercanas» → «Equipos que faltan» (partes A y B) → pie con las reglas del color.

## Datos

### Constante de datos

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

### Fuente y fecha de corte que muestra

- Corte = `meta.hoy`; ventana hasta `meta.fin`; ambos en el subtítulo.
- Fuentes citadas en el subtítulo: archivo de fechas (`fuentes.ruta`), archivo de equipos (`fuentes.ruta_eq`), tracking, inventarios y asistencias, cada uno con su fecha.
- Pie: «Generado {meta.generado} a partir de los datos publicados de los dashboards (Timeline Taladro · RyC para fechas y ruta de construcción para equipos, Tracking, Inventarios y Control de asistencias técnicas)». Además: «Certificados, HC1 y AC1: control de dossiers · garantías: seguimiento de garantías · no conformidades: consolidado QA.»
- El corte de QA (`fuentes.qa`) aparece dentro del panel «No conformidades / QA».

### Datos que vienen de fuera

- No hay `fetch`, ni APIs, ni `localStorage` en este archivo. Todo está incrustado.
- Carga el script compartido `../../Tema/tema.js?v=2` (interruptor de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`).
- Carga tipografías de Google Fonts (Inter y Rajdhani).

**Importante:** las 8 cifras, el nivel de cada clúster (0/1/2), los motivos, los días (`dias`, `d`) y las listas ya vienen calculados en los datos. El HTML solo los muestra; la lógica que los produce no está en este archivo.

## Encabezado

- Título: «Panorama 3 meses · Caño Sur Este».
- Subtítulo: «Corte **{hoy}** · ventana hasta **{fin}** · fechas: {fuentes.ruta} · equipos: {fuentes.ruta_eq} · tracking {fecha} · inventarios {fecha} · asistencias {texto de fecha y hora}». El tramo «equipos:» solo aparece si existe `ruta_eq`.
- Enlace a la derecha: «← Índice de dashboards» → `../../index.html`.
- Botón de modo día/noche (lo añade `tema.js`, no este archivo).

## Filtros

Barra fija «pegada» arriba al desplazarse, encima de las fichas. **Solo afecta a las fichas por clúster**; no cambia las cifras, la línea de tiempo ni las tablas de abajo. Estado en el objeto `F2`; se aplica con `aplicar()`.

| # | Nombre visible | Tipo | Opciones | Valor inicial | Efecto |
|---|---|---|---|---|---|
| 1 | **Estado** | Botones de selección única | «Todos» (nº de clústeres), «En riesgo» (los de `nivel` 2), «Con pendientes» (`nivel` 1), «Listo» (`nivel` 0); cada botón lleva su conteo | «Todos» | Muestra solo las fichas de ese nivel |
| 2 | **Taladro** | Lista desplegable | «Todos» + los taladros distintos de `clusters` | «Todos» | Muestra solo las fichas de ese taladro |
| 3 | **Ver en todas las fichas** | Lista desplegable (no filtra: abre paneles) | «—», los 9 paneles (Equipos (ruta), Asistencias técnicas, Tracking, Inventario, Certificados pendientes, HC1, AC1, Garantías, No conformidades / QA) y «Todo» | «—» | Abre ese panel en **todas** las fichas a la vez (`abrir`); «Todo» abre los 9; «—» los cierra todos |

Los filtros 1 y 2 se combinan (condición «y»).

**Cómo se limpian:** botón «✕ Quitar filtros»: deja Estado en «Todos», Taladro en «Todos», «Ver en todas las fichas» en «—» y cierra todos los paneles de todas las fichas.

**Filtros por clic en gráfica o cifra:** No tiene.

## Pestañas y vistas

No tiene pestañas. Cada ficha de clúster tiene **10 botones** que despliegan paneles dentro de la propia ficha (manejador de clic global sobre `.card .btn`):

- Nueve botones, uno por panel, cada uno con un contador de color: «Equipos (ruta)», «Asistencias técnicas», «Tracking», «Inventario», «Certificados pendientes», «HC1», «AC1», «Garantías», «No conformidades / QA».
- Botón «Ver todo» (a la derecha).

Comportamiento:
- Clic en un botón de panel: abre ese panel y cierra cualquier otro de la misma ficha. Clic de nuevo en el mismo: lo cierra.
- Clic en «Ver todo»: abre los 9 paneles; otro clic los cierra todos. Con «Ver todo» activo, un clic en cualquier botón de panel los cierra todos.
- Una ficha con algún panel abierto pasa a ocupar todo el ancho.
- El selector «Ver en todas las fichas» hace lo mismo en todas las fichas a la vez.

## Cifras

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

## Gráficas

**1. «Próximas 13 semanas»** — línea de tiempo tipo Gantt (bloque que arma `tl`; posición con `pct`).
- Subtítulo: «entrada del taladro a cada clúster según el RyC · ▲ llegada de equipo mayor · ◆ parada».
- Eje horizontal: de `meta.hoy` (borde izquierdo) a `meta.fin` (borde derecho). Marcas verticales cada 7 días desde hoy, rotuladas «dd-mmm» en la fila superior; las que caerían más allá del 96 % del ancho no se dibujan. Línea «hoy» en el borde izquierdo.
- Filas: una fila de rótulos de semana; **una fila por taladro** (rótulo = nombre del taladro); y una fila final «Hitos».
- Barras: una por clúster en la fila de su taladro, desde `ini` hasta `fin` (lo que cae fuera de la ventana se recorta a los bordes), con ancho mínimo del 3 %. El texto de la barra es el nombre del clúster. Color según `nivel`: 2 rojo (en riesgo), 1 amarillo (con pendientes), 0 verde (listo).
- Hitos: un símbolo en su fecha; «◆» cian si el tipo es `parada`, «▲» magenta en los demás casos (llegada de equipo mayor).
- Interacciones: solo ayuda al pasar el cursor. En las barras: «{clúster} · {ini} → {fin}». En los hitos: «{fecha} · {texto}». Sin clic, zoom ni arrastre. No responde a los filtros.
- Leyenda debajo: «en riesgo», «con pendientes», «listo», «│ hoy».

No tiene más gráficas.

## Tablas

### De página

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

### Dentro de los paneles de cada ficha

Hay 9 tablas más, una por panel (Inventario tiene dos; «Equipos (ruta)» no tiene tabla). Se describen completas en la sección siguiente. Ninguna se puede ordenar ni tiene búsqueda, paginación, totales o clic. Cuando una tabla no tiene filas se muestra «Sin registros para esta locación.» (`tbl`).

## Detalles y ventanas emergentes

**No tiene ventanas emergentes.** El detalle se despliega dentro de cada ficha de clúster.

### Ficha de clúster (bloque que llena `#cards`)

Sección «Fichas por clúster» (subtítulo: «en el orden en que entra el taladro · toque un botón para ver el detalle»). Una ficha por cada elemento de `clusters`, en el orden de los datos. Cada ficha muestra:

- Borde superior de color según `nivel` (2 rojo, 1 amarillo, 0 verde).
- Título: «{locación} · {taladro}».
- Fechas: si `dentro`, «Taladro en sitio desde **{ini}** hasta **{fin}**»; si no, «Entra **{ini}** (en {dias} días) · sale {fin}».
- Renglón menor: «{nombre} · {nota}» (la nota solo si existe).
- Lista de motivos (`motivos`), si hay.
- Los 10 botones y, debajo, el panel abierto.

Leyenda bajo las fichas: «Equipos de la ruta: entregado · en bodega · con ODB sin llegar · pendiente comprar · sin estado».

### Los 9 paneles (función `panes`)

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

## Comparación con el corte anterior

No tiene.

## Exportar y otros

- Exportar (CSV, Excel, imprimir): No tiene.
- Enlaces: «← Índice de dashboards» → `../../index.html`.
- Atajos de teclado: No tiene.
- Guardado en el navegador: este archivo no guarda nada. `tema.js` guarda el modo día/noche (`cse.tema`).
- Los filtros y los paneles abiertos no se conservan al recargar.
- Texto del pie (completo, es la única explicación de las reglas del color): «Generado {fecha} a partir de los datos publicados de los dashboards (Timeline Taladro · RyC para fechas y ruta de construcción para equipos, Tracking, Inventarios y Control de asistencias técnicas). Reglas del color: **en riesgo** = equipo pendiente de comprar, sin estado o con ODB sin llegar cuando el taladro ya está o entra en ≤30 días, asistencia en ≤30 días sin ODS, AC1 vencido o garantía abierta de nivel ALTO; **con pendientes** = equipo en bodega por entregar, ODB sin llegar con más margen, ETA vencida en tracking, asistencia sin ODS, certificados o pendientes (punch) abiertos, HC1 próximo a vencer sin entregar, AC1 pendiente, garantía abierta o no conformidad abierta; **listo** = sin pendientes. Certificados, HC1 y AC1: control de dossiers · garantías: seguimiento de garantías · no conformidades: consolidado QA.»

## Reglas de cálculo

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
