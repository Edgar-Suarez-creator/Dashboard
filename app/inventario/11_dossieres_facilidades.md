# Control de Dossieres AC1 / HC1 · Facilidades y Estaciones (Caño Sur Este)

Inventario de funciones sacado solo del código de `Control_Dossiers_AC1-HC1/Facilidades/Ejecutable/Dashboard_Control_Dossiers_Facilidades.html`. Es la misma plantilla que el tablero de Exteriores (`10_dossieres_exteriores.md`): este archivo es un inventario completo por sí solo y la última sección lista, una por una, todas las diferencias entre los dos archivos (comparación `diff` línea a línea). Entre paréntesis va la función JS de donde sale cada cosa. «HC1» = registro de `DATA.hc1`; «AC1» = registro de `DATA.ac1`.

## Datos

### Constantes de datos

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

### Fuente y corte que muestra

- «Corte `DATA.generated_at`» (píldora del encabezado).
- «Fuente: BD GENERAL · CSE · PAD2 y Facilidades» (texto fijo).

### Datos de fuera

- No hay `fetch`, ni APIs, ni `localStorage` propio.
- Recursos externos: Google Fonts (Rajdhani, Inter); librería ApexCharts 3.45.2 por CDN (todas las gráficas); script compartido `../../../Tema/tema.js?v=2` (botón de modo día/noche; guarda la elección en `localStorage` con la clave `cse.tema`, valores `dia` / `noche`, y la sincroniza entre pestañas del navegador).

## Encabezado

- Título de la pestaña del navegador: «Control de Dossieres AC1 / HC1 · Facilidades CSE».
- Título: «CONTROL DE DOSSIERES · FACILIDADES Y ESTACIONES».
- Enlace junto al título: «⌂ Volver al tablero principal» → `../../../index.html`.
- Subtítulo: «**HC1** por sistema · **AC1** por subsistema · **Certificados** y **pendientes** SmartCompletions · Estación Centauros EP1 · PAD MITO 2 · PAD 3 · PAD 2».
- A la derecha: píldora «Corte `generated_at`» con punto intermitente, y debajo «Fuente: BD GENERAL · CSE · PAD2 y Facilidades».
- Debajo del encabezado: 4 tarjetas de indicador global con medidor radial (ver «Cifras») y la barra de 6 pestañas.
- Botón de modo día/noche insertado por `tema.js` al inicio de la página.
- Botón flotante «⌂ Volver al tablero principal» (abajo a la derecha): aparece cuando el enlace del título deja de verse al desplazar la página (IntersectionObserver; respaldo: desplazamiento > 220 px).
- Pie de página: «Control de Dossieres AC1 / HC1 · Facilidades y Estaciones · Caño Sur Este · clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas».

## Filtros

Cada pestaña tiene su propia barra de filtros y su propio estado (objeto `S`); cambiar de pestaña no borra los filtros de las otras. Los filtros se combinan con «Y». Todo cambio vuelve a dibujar la pestaña activa (`render`, con 30 ms de espera) y reinicia el límite de filas de la tabla a 300. Las listas y la búsqueda reaccionan al evento `input` (la búsqueda filtra mientras se escribe). La barra de filtros queda fija arriba al desplazar.

### Pestaña «Estatus HC1» (`rowsHC1`)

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

### Pestaña «Estatus AC1» (`rowsAC1`)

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

### Pestaña «Estatus Dossieres» (`rowsDOS`; trabaja sobre HC1)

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

### Pestaña «Estatus Pendientes» y pestaña «Estatus Certificados» (`rowsPEN`, `rowsCER`; trabajan sobre HC1)

Cada una tiene, con estado independiente: Módulo, Subproyecto (dependiente), Etapa, Estado arranque (ARRANCADO / NO ARRANCADO), Buscar (marcador «ID HC1, sistema, subproyecto, responsable…»; busca en `id_hc1`, `sistema`, `subproyecto`, `rspa`, `etapa`, `responsable`) y botón Limpiar.

- La matriz de sumas de cada pestaña ignora el filtro Módulo (muestra todos los módulos); la gráfica lateral y la tabla sí lo respetan.
- Filtro por clic adicional: las fichas de resumen sobre la tabla (Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería en Pendientes; Eléctrica, Instrumentación, Tubería en Certificados). Clic en una deja en la tabla solo los HC1 con ese campo > 0; clic de nuevo lo quita (variables `PVK` / `CVK`). Este filtro NO se borra con «Limpiar» y también se aplica al CSV de esa tabla.

### Pestaña «Comparativa semanal»

| Nombre visible | Tipo | Opciones | Inicial |
|---|---|---|---|
| Módulo | Lista | Distintos de `mod` en HC1; «Todos» | Todos |
| Ventana | Lista | «7 días vs 7 días previos», «14 días vs 14 previos», «30 días vs 30 previos» | 7 |

No tiene botón Limpiar ni búsqueda. El módulo filtra tanto HC1 como AC1.

### Etiquetas de filtros activos (`chips`, `unset`)

Bajo la barra de filtros de las pestañas HC1, AC1, Dossieres, Pendientes y Certificados sale una etiqueta por cada filtro activo: «Módulo: …», «Subproyecto: …», «Etapa: …», «Arranque: …», «Dossier: …» (Estatus dossier en HC1), «Estatus: …» (Estatus AC1 / Estatus dossier en esas pestañas), «Responsable: …», «Búsqueda: …», y «Estatus: <nombre>» para el estatus fijado por clic en la matriz (nombres: Entregados, Arrancados sin HC1, No arrancados, Cerrados, Abiertos arrancados, Abiertos no arrancados, Aprobados CIT, En revisión, Devueltos con comentarios, Sin enviar arrancados, Sin enviar no arrancados). Clic en una etiqueta («✕») quita ese filtro.

Código sin uso desde la interfaz (no hay nada que lo active): el filtro libre `x` (`setX`), y las claves de estatus `noent`, `exc`, `pend` (HC1), `penno`, `pen`, `venc` (AC1), `pen`, `entall` (Dossieres); también la función `kpis(view, list)` de tarjetas (fue reemplazada por las matrices).

## Pestañas y vistas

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

## Cifras

### Indicadores globales del encabezado (`renderGauges`; no cambian con los filtros)

Cada tarjeta tiene un medidor radial con el porcentaje (1 decimal) dentro.

| Nombre visible | Porcentaje del medidor | Valor grande | Texto secundario | Clic |
|---|---|---|---|---|
| HC1 entregados | HC1 con `e_entrega = ENTREGADO` ÷ total HC1 | «entregados / total» | «N pendientes de entrega» (total − entregados) | Va a la pestaña Estatus HC1 |
| AC1 cerrados | AC1 con `estatus = CERRADO` ÷ total AC1 | «cerrados / total» | «N AC1 pendientes» | Va a Estatus AC1 |
| Certificados pre/com cerrados | `DATA.cert.ok` ÷ `DATA.cert.req` | «ok / req» | «N certificados abiertos en SmartCompletions» (N = `req − ok`) | Va a Estatus AC1 |
| Pendientes abiertos | HC1 con `total_pend_abiertos > 0` ÷ total HC1 | Suma de `total_pend_abiertos` | «en N HC1 · M certificados pendientes» (N = HC1 con pendientes; M = suma de `total_cert_pendientes`) | Va a Estatus HC1 (no a Pendientes) |

### Matrices de estatus por módulo (`stm`) — pestañas HC1, AC1 y Dossieres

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

### Matrices de sumas (`stmSum`) — pestañas Pendientes y Certificados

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

### Fichas de resumen sobre las tablas de Pendientes y Certificados (`renderPend`, `renderCert`)

Una ficha por campo cuya suma sea > 0 (sobre los HC1 del filtro con total > 0): número = suma del campo; etiqueta = Tipo A, Tipo B, Civil, Eléctrico, Instrumentación, Tubería (Pendientes) / Eléctrica, Instrumentación, Tubería (Certificados). Clic: filtra la tabla a los HC1 con ese campo > 0 (alterna).

### Tarjetas de la Comparativa (`renderCMP`)

Cinco tarjetas; el valor es el número de registros cuya fecha cae en la ventana actual; debajo «▲ +d vs p anterior (+x%)» (d = actual − anterior; el porcentaje solo si anterior > 0, redondeado a entero; verde si sube, rojo si baja, «=» si igual). Clic: abre la lista «<nombre> · ventana actual».

| Nombre visible | Registros | Fecha que se mira | Condición extra |
|---|---|---|---|
| HC1 cerrados en SC | HC1 | `firma_ops` | — |
| AC1 cerrados SC | AC1 | `fecha_cierre_sc` | — |
| Dossieres enviados CIT | HC1 | `fecha_envio_cit` | — |
| Dossieres aprobados CIT | HC1 | `fecha_aprob_cit` | — |
| Dossieres devueltos | HC1 | `fecha_envio_cit` | `estatus_entrega_dossier = DEVUELTO` |

Ventanas (w = 7, 14 o 30 días): actual = fechas > (hoy − w) y ≤ hoy; anterior = fechas > (hoy − 2w) y ≤ (hoy − w). Rótulo sobre la gráfica: «Actual: AAAA-MM-DD → AAAA-MM-DD · Anterior: AAAA-MM-DD → AAAA-MM-DD».

## Gráficas

Todas con ApexCharts. Comportamientos que da la librería por defecto y el código no desactiva: tooltip al pasar el cursor y leyenda en la que un clic oculta/muestra la serie. Toda gráfica se redibuja con los filtros de su pestaña.

### Pestaña Estatus HC1 (`renderHC1`)

1. **«HC1 por subproyecto»** — «Entregados vs por entregar · clic en una barra para filtrar el subproyecto» (`sideSub`). Barras horizontales apiladas, una por subproyecto del filtro, ordenadas por total descendente. Series: «Entregados» (`e_entrega = ENTREGADO`) y «Por entregar» (el resto). Etiqueta del eje: el subproyecto abreviado como «M3 · PAD 2» (`subLab`). Números dentro de las barras. Clic en una barra: alterna el filtro Subproyecto. Sin datos: «Sin registros».
2. **«Curva S · HC1 programado vs arrancado»** — «Acumulado por fecha. Arrastre para hacer zoom · la línea magenta marca hoy» (`sCurve`, `cum`). Área escalonada acumulada por fecha. Series: «Programado (F. prog. HC1)» (acumulado de `f_prog_hc1`) y «Arrancado (F. arranque)» (acumulado de `f_arranque`); solo fechas válidas. Eje X de fechas; línea vertical «HOY». Zoom arrastrando en X (el eje Y se reajusta); barra de herramientas con descargar, acercar, alejar, zoom por selección y restablecer. Tooltip con fecha «dd MMM yyyy».
3. **«Avance por módulo»** — «% de HC1 entregados · clic para filtrar» (`radialMods`). Anillos radiales, uno por módulo, con el % de entregados; etiqueta «M3 (N)»; al centro «Total» con el % global. Datos: TODOS los HC1 filtrados solo por Etapa. Clic en un anillo: alterna el filtro Módulo.
4. **«Programados vs arrancados por mes»** — «Últimos 18 meses y próximos 12 · clic en una barra para ver los registros» (`monthBars`). Columnas agrupadas por mes (desde 18 meses antes hasta 12 después del mes de hoy). Series: «Programados» (mes de `f_prog_hc1`) y «Arrancados» (mes de `f_arranque`). Etiquetas «ene-26»; marca «HOY» en el mes actual. Clic en una columna: abre la lista «<serie> · <mes>».
5. **«Etapas · arrancado vs no arrancado»** — «Top 15 etapas por cantidad de HC1 · clic para ver detalle». Barras horizontales apiladas de las 15 etapas con más HC1 (etapa vacía = «(sin etapa)»). Series: «Arrancado» (`e_arranque = ARRANCADO`) y «No arrancado» (cualquier otro valor). Clic: abre la lista «<etapa> · Arrancados» o «<etapa> · No arrancados».

### Pestaña Estatus AC1 (`renderAC1`)

1. **«AC1 por subproyecto»** — «Cerrados vs abiertos · clic en una barra para filtrar el subproyecto» (`sideSub` con `subpry`). Series «Cerrados» / «Abiertos». Clic: alterna Subproyecto.
2. **«Curva S · AC1 programado vs cerrado en SC»** — «Fecha programada vs fecha de cierre en SmartCompletions». Series «Programado» (`fecha_programada`) y «Cerrado en SC» (`fecha_cierre_sc`). Mismas interacciones que la curva S de HC1.
3. **«Avance por módulo»** — «% de AC1 cerrados · clic para filtrar». Anillos por módulo con % de `estatus = CERRADO`; datos: todos los AC1 filtrados solo por Etapa. Clic: alterna Módulo.
4. **«Vencimiento AC1»** — «Cerrados, a tiempo y vencidos». Dona por valor de `vencimiento_ac1` (vacío = «(sin dato)»), de mayor a menor; total al centro con rótulo «AC1». Color: contiene «VENC» rojo, «TIEMPO» cian, «CERR» verde, otro gris. Clic en un segmento: abre la lista «Vencimiento AC1 · <valor>».
5. **«Etapas con AC1 pendientes»** — «Top 12 · clic para ver detalle». Barras horizontales apiladas de las 12 etapas con más AC1 no cerrados. Series «Arrancado» / «No arrancado» (según `estado_arranque`). Clic: lista «AC1 pendientes · <etapa> · arrancado|no arrancado». Sin datos: «Sin AC1 pendientes».
6. **«AC1 pendientes vs fecha programada»** — «Días frente a la fecha programada (negativo = atrasado) · clic para abrir». Barras horizontales de los 14 AC1 no cerrados con `fecha_programada` válida más atrasados (valor = días que faltan para la fecha programada; negativo = atraso; orden ascendente). Color: < 0 rojo, 0–30 amarillo, > 30 cian. Etiqueta de barra «N d atraso» / «en N d»; tooltip «N días de atraso» / «faltan N días». Rótulo: «etapa · subsistema» (o ID certificado) recortado a 34 caracteres. Clic: abre la ficha del AC1. Sin datos: «Sin AC1 pendientes con fecha programada».
7. **«Cierres por mes»** — «Programados vs cerrados en SC» (`monthBars`, 18 meses atrás y 6 adelante). Series «Programados» (`fecha_programada`) y «Cerrados en SC» (`fecha_cierre_sc`). Clic: lista «<serie> · <mes>».
8. **«Matriz módulo × estado»** — «Arranque y estatus del AC1». Mapa de calor: filas = módulos; columnas = «Cerrado» (`estatus = CERRADO`), «Pend. arrancado» (no cerrado y ARRANCADO), «Pend. no arrancado» (no cerrado y NO ARRANCADO), «AC1 no existe» (`estado_arranque = 'AC1 NO EXISTE'`). Número en cada celda; color por rangos 0 / 1–20 / 21–100 / > 100. Clic en celda: lista «<módulo> · <columna>».

### Pestaña Estatus Dossieres (`renderDOS`)

1. **«Responsables × estatus»** — «Top 12 responsables · clic en una celda para ver los dossieres». Mapa de calor: filas = los 12 responsables con más HC1 en el filtro (vacío = «(sin responsable)»; nombre recortado a 24 caracteres); columnas «Aprobado», «Enviado», «Devuelto», «Pendiente». Rangos de color 0 / 1–5 / 6–20 / > 20. Clic: lista «<responsable> · <columna>».
2. **«Avance del dossier»** — «Cuántos de los HC1 del filtro llegaron a cada paso · % sobre el total · clic para ver la lista». Embudo en barras horizontales (escala 0–100 %, con pista de fondo), 4 pasos: «HC1 arrancados» (`e_arranque = ARRANCADO`), «HC1 entregados» (`e_entrega = ENTREGADO`), «Enviados a CIT» (`fecha_envio_cit` válida, o estatus ENVIADO, ENTREGADO o DEVUELTO), «Aprobados CIT» (estatus ENTREGADO). Valor = % sobre el total de HC1 del filtro; etiqueta «n de N · x%»; tooltip «n HC1 · x% del total». Clic: lista con el nombre del paso.
3. **«Estatus de entrega»** — «Clic en un segmento para filtrar». Dona con los segmentos que tengan valor: «Aprobado CIT» (ENTREGADO), «Enviado CIT» (ENVIADO), «Devuelto» (DEVUELTO), «Pendiente» (dossier pendiente según `dosPen`: PENDIENTE, EN PROCESO o vacío). Total al centro, rótulo «Dossieres». Clic: alterna el filtro Estatus dossier.
4. **«Antigüedad de pendientes»** — «Días desde el arranque sin dossier enviado». Columnas por rango de días desde `f_arranque` de los HC1 arrancados con dossier pendiente y fecha de arranque válida: «0-30 d», «31-90 d», «91-180 d», «181-365 d», «> 1 año» (≥ 366). Número sobre cada columna. Clic: lista «Pendientes de envío · <rango> desde el arranque», de más antiguo a más reciente.
5. **«Curva · enviados vs aprobados CIT»** — «Acumulado por fecha» (`sCurve`). Series «Enviados a CIT» (`fecha_envio_cit`) y «Aprobados CIT» (`fecha_aprob_cit`). Zoom y marca «HOY» como las otras curvas.
6. **«Enviados vs aprobados por mes»** — «Últimos 12 meses» (`monthBars`, 12 atrás y 0 adelante). Series «Enviados CIT» y «Aprobados CIT». Clic: lista «<serie> · <mes>».
7. **«Estatus por módulo»** — «Clic para filtrar por módulo». Barras horizontales apiladas al 100 %, una por módulo («M3 (N)»). Series «Aprobado», «Enviado», «Devuelto», «Pendiente» (este último con `dosPen`). Porcentaje dentro del tramo si es ≥ 6 %. Clic: alterna el filtro Módulo.

### Pestaña Estatus Pendientes

1. **«Pendientes por responsable de cierre»** — «Top 10 · tipo A y tipo B abiertos · clic para ver los HC1» (`sidePenResp`). Barras horizontales apiladas de los 10 responsables (posición 5 de cada elemento de `pl`; vacío = «(sin responsable)») con más pendientes en los HC1 del filtro. Series «Tipo A» y «Tipo B» (posición 2 de `pl`). Clic: lista «Pendientes de <responsable>» con los HC1 que tienen pendientes de ese responsable. Sin datos: «Sin pendientes abiertos en el filtro».

### Pestaña Estatus Certificados

1. **«Certificados pendientes por etapa»** — «Top 10 etapas · por disciplina · clic para ver los HC1» (`sideCerEtapa`). Barras horizontales apiladas de las 10 etapas con más certificados pendientes (solo HC1 con `total_cert_pendientes > 0`). Series «Eléctrica» (`cert_electrica`), «Instrumentación» (`cert_instr`), «Tubería» (`cert_tuberia`). Número dentro del tramo si es ≥ 8. Clic: lista «Certificados pendientes · <etapa>», de mayor a menor. Sin datos: «Sin certificados pendientes en el filtro».

### Pestaña Comparativa semanal (`renderCMP`)

1. **«Ventana actual vs anterior»** — rótulo con las fechas de ambas ventanas. Barras horizontales agrupadas, 5 categorías (las de las tarjetas), series «Anterior» y «Actual», con el número al final de la barra. Clic: lista «<categoría> · ventana anterior|actual».
2. **«Tendencia · últimas 10 ventanas»** — «Movimientos por ventana (la última es la actual)». Líneas con marcadores, una serie por categoría; 10 ventanas consecutivas del tamaño elegido que terminan en hoy, hoy − w, …; eje X = fin de ventana «mm-dd», título de eje «Fin de ventana (mm-dd)». Sin clic.

## Tablas

### Tablas principales con orden y «ver más» (`table`, `tableHTML`, `sorted`, `sortBy`)

Comunes a las tres: sin orden inicial (orden de los datos); clic en un encabezado ordena ascendente y otro clic invierte (flecha ▲/▼; números como número, textos alfabético); muestra 300 filas y un botón «Ver N más» que añade 500 cada vez; línea informativa «N registros · mostrando 300 · clic en un encabezado para ordenar · clic en una fila para ver el detalle»; celda vacía = «-»; valor completo al pasar el cursor; clic en fila abre la ficha; botón «⬇ Exportar CSV». Sin registros: «Sin registros». No tienen fila de totales.

| Tabla (título de sección) | Columnas |
|---|---|
| «Registros HC1» | Mód. · Subproyecto · Etapa · Sistema · ID HC1 · Arranque (etiqueta) · Entrega HC1 (etiqueta) · Cert. pend. (`total_cert_pendientes`) · Pdtes (`total_pend_abiertos`) · F. prog. HC1 (`f_prog_hc1`) · F. cierre SC (`firma_ops`) |
| «Registros AC1» | Mód. · Subproyecto (`subpry`) · Etapa · Subsistema · ID certificado · Arranque · Estatus · Vencimiento · REQ · CER · % cert (`cer×100÷req`, 1 decimal, si `req > 0`) · F. programada · F. cierre SC |
| «Dossieres» | Mód. · Subproyecto · Etapa · ID HC1 · Arranque · Estatus dossier · Estatus SDX (`estatus_gd_dossier`) · Envío (`pendiente_envio`) · F. envío CIT · F. aprob. CIT · Días sin enviar (días desde `f_arranque`, solo si arrancado y dossier pendiente) · Responsable |

### «Pendientes abiertos del filtro» (`renderPend`)

- Filas: HC1 del filtro con `total_pend_abiertos > 0` (más el filtro de ficha de resumen), de mayor a menor total. Sin límite de filas, sin ordenar por encabezado.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Tipo A · Tipo B · Civil · Eléc. · Inst. · Tub. · Total. Los ceros se muestran «·».
- Fila final fija «TOTAL · N sistemas» con la suma de cada columna numérica (`totRow`).
- Línea informativa: «N sistemas con pendientes abiertos en el filtro actual · T pendientes» (+ « · disciplina seleccionada (clic de nuevo para quitar)» si hay ficha activa).
- Clic en fila: ficha del HC1. Vacío: «Sin pendientes abiertos en el filtro actual». Botón «⬇ Exportar CSV».

### «Certificados pendientes del filtro» (`renderCert`)

- Filas: HC1 del filtro con `total_cert_pendientes > 0`, de mayor a menor.
- Columnas: Mód. · Sistema · ID HC1 · Etapa · Arranque · Entrega · Eléc. · Inst. · Tub. · Total. Fila «TOTAL · N sistemas» con sumas.
- Línea: «N sistemas con certificados pendientes en el filtro actual · T certificados».
- Clic en fila: ficha del HC1. Vacío: «Sin certificados pendientes en el filtro actual». Botón «⬇ Exportar CSV».

### Listas de movimientos de la Comparativa (`renderCMP`)

Dos bloques, «Movimientos de la ventana actual» y «Movimientos de la ventana anterior», cada uno con 5 cajas (una por categoría) con el nombre y el conteo. Cada caja lista hasta 40 registros, del más reciente al más antiguo: en negrita el ID HC1 (o sistema) / subsistema (o ID certificado para AC1) y debajo «fecha · módulo · etapa». Clic en un renglón: ficha. Vacío: «sin movimientos».

### Tabla de la ventana de lista y tabla de cambios

Ver «Detalles y ventanas emergentes» y «Comparación con el corte anterior».

## Detalles y ventanas emergentes

Hay dos ventanas; la de detalle se abre por encima de la de lista. Se cierran con «×», con clic en el fondo (cierra ambas) o con Esc (cierra primero el detalle, luego la lista).

### Ventana de lista (`openList`)

- La abren: clic en gráficas (columnas por mes, etapas, dona de vencimiento, mapas de calor, embudo, antigüedad, responsables, etapas de certificados, comparativa), celdas de las matrices de sumas, tarjetas de la Comparativa y fichas de movimientos de «Cambios frente al corte anterior».
- Muestra: título, «N registros · clic en una fila para ver el detalle» y una tabla con las mismas columnas de la tabla principal según el tipo (HC1, AC1 o Dossieres), hasta 1.000 filas, en el orden en que se le pasan.
- Clic en una fila: abre la ficha de detalle encima.
- Nota del código: los encabezados de esta tabla llaman al mismo ordenamiento de la tabla principal (`sortBy`), que reordena la tabla de la pestaña, no la lista abierta.

### Ficha de HC1 (`openDet('hc1')`)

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

### Ficha de AC1 (`openDet('ac1')`)

La abren: fila de «Registros AC1», barra de «AC1 pendientes vs fecha programada», filas de listas de AC1 y renglones de la Comparativa.

- Título «📋 AC1 · <ID certificado>» (o subsistema). Subtítulo «módulo · subproyecto · subsistema». Etiquetas: Arranque, Estatus, Vencimiento.
- **Avance de certificación**: «cer de req certificados», porcentaje (`cer×100÷req`, 1 decimal; «-» si `req` es 0) y barra de progreso.
- **Identificación**: Proyecto, Subproyecto, Etapa, Subsistema, RSPA, ID certificado.
- **Estado y avance**: Estado arranque*, Estatus AC1*, Estado AC1 en SC, Vencimiento AC1, Fecha programada, Fecha cierre en SC, Requeridos, Certificados, Avance semanal.
- **Observaciones**: Observaciones.

### Lista de registros que ya no están (`openMv`, tipos «HC1 que ya no están» / «AC1 que ya no están»)

Usa la ventana de lista con subtítulo «N registros del corte anterior que no aparecen en el actual (anulados, reemplazados o reasignados)». Columnas HC1: Mód., ID HC1, Sistema, Arranque, Entrega. Columnas AC1: Mód., ID certificado, Subsistema, Arranque, Estatus. Las filas no abren ficha.

## Comparación con el corte anterior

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

## Exportar y otros

- **CSV de las tablas principales** (`csv`): todas las filas del filtro (no solo las visibles), en el orden actual de la tabla; columnas y encabezados iguales a la tabla; separador «;», valores entre comillas, con BOM UTF-8. Nombre: `dossieres_hc1_AAAA-MM-DD.csv`, `dossieres_ac1_…`, `dossieres_dos_…` (fecha = `DATA.today`).
- **CSV de pendientes** (`csvPend`): `pendientes_abiertos_AAAA-MM-DD.csv`; encabezados con el nombre interno de los campos (`mod;sistema;id_hc1;etapa;e_arranque;e_entrega;pa;pb;pdts_civil;pdts_elect;pdts_instr;pdts_tuber;total_pend_abiertos`); respeta filtros y ficha de resumen activa.
- **CSV de certificados** (`csvCert`): `certificados_pendientes_AAAA-MM-DD.csv`; campos `mod;sistema;id_hc1;etapa;e_arranque;e_entrega;cert_electrica;cert_instr;cert_tuberia;total_cert_pendientes`.
- Descarga de imagen/datos de las curvas S desde su barra de herramientas (función de la librería).
- No hay exportación a Excel ni botón de imprimir.
- Enlaces a otros tableros: solo «Volver al tablero principal» (`../../../index.html`), en el título y como botón flotante.
- Teclado: Esc cierra la ventana de detalle y, si no está abierta, la de lista.
- Guardado en el navegador: nada propio; solo el modo día/noche de `tema.js` (`cse.tema`).
- Textos de ayuda: los subtítulos de cada gráfica citados arriba y el pie de página («clic en gráficos, indicadores y filas para ver detalle · Esc cierra las ventanas»).

## Reglas de cálculo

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

## Diferencias frente al tablero de Exteriores (10)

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
