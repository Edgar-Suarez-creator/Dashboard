# Preservación · Caño Sur Este

Archivo original: `Dashboard_Preservación/Ejecutable/Dashboard_Preservacion.html` (título de la pestaña del navegador: «Preservación CSE · v3»).
Todo lo que sigue sale del código JS/HTML del archivo. Entre paréntesis y en `código` va la función de donde sale cada regla.

## Datos

### Constantes embebidas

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

### Fuente y corte que muestra
Corte: «23 de diciembre de 2026». Fuente: «Anexo 2 Registro de actividades de preservacion_4Q_CSE 23-12-2026.xlsx».

### Datos de fuera
- No hay `fetch` ni APIs. No hay bibliotecas de gráficas: todas las gráficas son SVG/HTML hechos a mano.
- Tipografías de Google Fonts (Inter y Space Grotesk).
- Script compartido `../../Tema/tema.js?v=2` (modo día/noche; guarda `cse.tema` en `localStorage`; ver «Exportar y otros»).
- Los enlaces de reporte (`link`) apuntan a SharePoint de Ecopetrol y se abren en otra pestaña.

## Encabezado

- Título: «Preservación · Caño Sur Este».
- Botón-enlace «⌂ Volver al tablero principal» → `../../index.html`.
- Línea secundaria: «Módulos M3 · M4 · M5 | **Corte: {DATA.corte}** | {DATA.fuente}».
- A la derecha, cifra grande: número de equipos del filtro (`N(eqs.length)`; al pasar el cursor muestra el valor total en pesos `$…`) y rótulo «Equipos bajo control · {valor abreviado} · {n} rutinas» (`render`).
- Debajo, la barra de filtros queda fija arriba al desplazarse (sticky).

## Filtros

Estado de filtros (`state`): `mod, ubic, tipo, area, riesgo, almacen, fab, esp, estado, mes, tipo_act, retraso, causa, buscar`. Todos empiezan vacíos. Además hay un interruptor aparte `inclOps` (empieza en falso).

Regla general (`setF`): fijar un filtro con el valor que ya tiene lo quita (clic de nuevo = desactivar). Cada cambio vuelve a pintar todo (`render`).

### Con control visible en la barra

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

### Sin control en la barra (solo se activan con clic en una gráfica)

| Nombre en la etiqueta | Clave | Se activa desde |
|---|---|---|
| Almacén | `almacen` | Barras «Por almacén SAP» |
| Fabricante | `fab` (campo `fabricante`) | Barras «Top 10 fabricantes» |
| Tipo de rutina | `tipo_act` (código) | Barras «Por tipo de rutina» |
| Puntualidad | `retraso` | Barras «Puntualidad de ejecución» |
| Causa | `causa` | Barras «Causas de no ejecución / reprogramación» |

Además, las gráficas y cifras activan los filtros con lista: mes (barras de proyección, filas de «Carga proyectada», curva acumulada), estado (leyenda de la proyección, cifra «Rutinas proyectadas», caja roja de vencidas), módulo (tarjetas de módulo), ubicación, área, tipo de equipo, riesgo (barras y cifra «Equipos en riesgo alto»), especialidad (barras y leyenda de «Carga proyectada») y búsqueda (barras «Comentarios más frecuentes»).

### A qué afecta cada filtro
- **Rutinas del filtro** (`actsNow`/`actPass`): una rutina pasa si no está excluida por «entregados» y cumple todos los filtros de equipo (usando los campos de la propia rutina `mod`, `ubic`, `tipo`, `area`, `riesgo`; para Fabricante y Almacén usa los del equipo de referencia `eqo`), todos los filtros de rutina (`esp`, `estado`, `mes`, `tipo_act`, `retraso`, `causa`) y la búsqueda.
- **Equipos del filtro** (`eqNow`): un equipo pasa si cumple `eqPass` (entregados + filtros de equipo) y además: si hay algún filtro de rutina activo, debe tener al menos una rutina del filtro; si no lo hay pero hay búsqueda, su propio texto contiene la búsqueda o tiene alguna rutina del filtro.
- La gráfica de proyección, «Carga proyectada», la curva acumulada y «Control mensual» ignoran el filtro de mes (usan `actsNow('mes')`). Las tarjetas de módulo ignoran el filtro de módulo.

### Etiquetas de filtros activos (`chips`)
- Primera etiqueta, siempre presente: con entregados excluidos, «Excluidos {n} equipos entregados a operaciones (HC‑1) · {valor} · incluir» (el enlace «incluir» los incluye); con entregados incluidos, «Incluye {n} equipos entregados a operaciones (HC‑1) · {valor} ×» (la × los excluye). `n` y valor se calculan sobre todos los equipos entregados, sin filtros.
- Luego una etiqueta por filtro activo: «{Nombre}: {valor visible} ×»; la × quita ese filtro. Nombres: Módulo, Ubicación, Tipo de equipo, Área, Riesgo, Almacén, Fabricante, Especialidad, Estado rutina, Mes, Tipo de rutina, Puntualidad, Causa, Búsqueda.
- Sin filtros: «Sin filtros: estás viendo todos los equipos y rutinas del corte».

## Pestañas y vistas

No tiene pestañas. Tiene estos selectores de dos o tres botones:

| Selector | Opciones (inicial en negrita) | Qué cambia |
|---|---|---|
| Métrica de la proyección (`pmetric`) | **Rutinas** · Equipos · Valor $ | Solo la gráfica de proyección mensual: título, alturas, eje, etiquetas, leyenda y nota al pie. |
| Horizonte (`phor`) | **12 meses** · Todo el histórico | Meses que muestran la gráfica de proyección y la curva acumulada, y meses que cuenta «Control mensual». «12 meses» = todos los meses con datos desde 8 meses antes del mes del corte en adelante (`ALL_MONTHS.filter(m >= addM(TM,-8))`, sin tope superior); «Todo el histórico» = todos los meses. |
| Métrica de «¿Dónde están los equipos y cuánto valen?» (`wmetric`) | **N.º de equipos** · Valor (COP) | Barras por ubicación, tipo de equipo, fabricantes, almacén SAP, nivel de riesgo y la dona por área: largo de barra, valor mostrado, porcentaje y orden (y por tanto qué fabricantes entran en el top 10). |
| Entregados a operaciones (HC‑1) | **Excluir** · Incluir | Ver Filtros. |
| Botón «📊 Ver estatus de cambios frente al corte anterior» | oculto / visible | Muestra u oculta la sección de cambios; al mostrarla cambia a «✕ Ocultar estatus de cambios» y desplaza la página hasta la sección (`toggleCC`). |

## Cifras

Formatos: `N` = entero con separador de miles es-CO; `$$` = «$» + `N`; `S` = abreviado («$1,23 mil M», «$12,3 M», «$45 K»); `Sv` = abreviado corto («$1,2 mil M», «$12 M»); `P(a,b)` = porcentaje con un decimal y coma.

### Encabezado (`render`)
- Cifra grande: número de equipos del filtro; rótulo «Equipos bajo control · {S(valor total)} · {n rutinas del filtro} rutinas».

### Resumen — 5 tarjetas (`kpis`); todas muestran «Ver detalle ›» al pasar el cursor
1. **Valor bajo preservación** — `S(Σ valor de los equipos del filtro)`. Texto: «**${valor completo}** COP en {n} equipos». Barra apilada con la parte de cada módulo en el valor y leyenda «M3 {valor}», «M4 …», «M5 …». Clic: abre la lista de equipos «Valor bajo preservación» / «Equipos del filtro, por valor» (ordenada por valor).
2. **Equipos bajo control** — número de equipos del filtro. Texto: «En bodega **{ubic = 'Bodega ECP'}** · en sitio **{ubic empieza por 'Sitio'}**» y luego « · entregados **{n}**» si están incluidos o « · sin entregados a operaciones» si no. Barra apilada por módulo (conteo) con leyenda. Clic: lista de equipos «Equipos bajo control» / «Equipos del filtro».
3. **Cumplimiento a la fecha** — `P(ejecutadas, ejecutadas + vencidas)` sobre las rutinas del filtro. Texto: «**{ejecutadas}** ejecutadas de **{ejecutadas+vencidas}** con fecha hasta el corte». Barra apilada Ejecutadas/Vencidas con leyenda «Ejecutadas {n}», «Vencidas {n}». Clic: lista de rutinas «Rutinas vencidas» / «Programadas antes del corte y sin ejecutar».
4. **Rutinas proyectadas** — número de rutinas con `estado = 'pendiente'`. Texto: «Sin ejecutar desde el corte, en **{equipos distintos con pendientes}** equipos · próximos 30 días: **{pendientes con fecha_prog ≤ corte + 30 días}**». Clic: activa el filtro Estado rutina = Proyectada.
5. **Equipos en riesgo alto** — número de equipos del filtro con `riesgo = 'Alto'`, seguido de «de {total}». Texto: «Más de 180 días sin rutina · **{S(valor de esos equipos)}**». Clic: activa el filtro Riesgo = Alto.

### Carga proyectada (`carga`) — sobre las rutinas del filtro ignorando el mes
- Caja principal: «**{n} rutinas** proyectadas desde el corte, en **{equipos distintos}** equipos distintos» y debajo el desglose por mes «dic 26 **n** + ene 27 **n** + …» (solo pendientes). Clic: lista de rutinas «Rutinas proyectadas desde el corte» / «Sin ejecutar, con fecha programada desde el {corte}».
- Caja roja (solo si hay vencidas): «**{n} rutinas** vencidas sin ejecutar · atender primero». Clic: filtro Estado rutina = Vencida.

### Tarjetas de módulo (`mods`) — tres: Módulo 3, 4 y 5; se calculan con todos los filtros menos el de módulo
- Rótulo «Módulo N · cumplimiento»; anillo con `ejecutadas/(ejecutadas+vencidas)` de las rutinas del módulo (redondeado a entero).
- «{n} equipos · {S(valor)}».
- «{ejecutadas} ejecutadas · {vencidas} vencidas · {pendientes} proyectadas · riesgo alto **{equipos del módulo en riesgo Alto}**».
- Clic: filtro Módulo (la tarjeta activa queda resaltada).

### Control mensual (`curve`) — sobre los meses cerrados del horizonte (meses del horizonte anteriores al mes del corte), ignorando el filtro de mes
1. **Promedio mensual programado** — promedio de rutinas con `mes` = cada mes cerrado; «rutinas / mes»; un decimal.
2. **Promedio mensual ejecutado** — promedio de rutinas cuya `fecha_ejec` cae en cada mes cerrado; «rutinas / mes».
3. **Mes de mayor cumplimiento** — entre los meses cerrados con 3 o más rutinas programadas, el de mayor `ejecutadas del mes / programadas del mes` (ejecutadas = rutinas con ese `mes` y estado ejecutada); en empate gana el más reciente. Muestra «mes» y «{%} ({e} de {p})». Sin datos: «—».
4. **Mes crítico** — el de menor razón (en empate, el más antiguo); solo si es menor que 100 %: «mes» y «{%} ({e} de {p})». Si no: «Ninguno» / «todos los meses cerrados al 100%».
- Destacado **Brecha al corte**: número = rutinas con `fecha_prog ≤ corte` − rutinas con `fecha_ejec`. Texto: «**Brecha al corte**: {a} rutinas con fecha hasta el {corte} vs {b} ejecutadas. {n} vencidas sin ejecutar · clic para verlas.» Clic: lista de rutinas «Rutinas vencidas» / «Programadas antes del corte y sin fecha de ejecución».

### Riesgo (`risk`)
- Destacado: «**{n}** equipos sin ninguna rutina ejecutada registrada en el anexo. Su riesgo se cuenta desde el ingreso al sistema. Clic para verlos.» `n` = equipos del filtro con `sin_base = 'ingreso'`. Clic: lista de equipos «Equipos sin rutina ejecutada» / «Sin fecha de ejecución en ninguna rutina del anexo», ordenada por días sin rutina.

### Cambios frente al corte anterior — 6 tarjetas (`cambios`); no dependen de los filtros
1. **Equipos nuevos en el anexo** — `PREV.nuevos.length`; texto «{S(valor)} · {n} en bodega · {n} en sitio» o «Ninguno». Clic: lista de equipos con `nuevo = true` («Equipos nuevos frente al corte anterior»).
2. **Equipos retirados del anexo** — `PREV.retirados.length`; texto «{tipos distintos} · {S(valor)}» o «Ninguno». Clic: ventana «Equipos retirados del anexo».
3. **Equipos recodificados (TAG nuevo)** — `PREV.recodificados.length`; texto «Mismo equipo con otro código único · {tipos}» o «Ninguno». Clic: ventana «Equipos recodificados».
4. **Rutinas ejecutadas desde el corte anterior** — `PREV.ejec_nuevas`; texto por mes «dic 26 **5**» (`PREV.ejec_nuevas_mes`) o «Ninguna». Clic: lista de rutinas con `ejec_nueva = true`.
5. **Rutinas reprogramadas** — `PREV.reprogramadas.length`; texto «**{a > de}** aplazadas · **{a < de}** adelantadas · {con fecha_ejec} ya ejecutadas» o «Ninguna». Clic: ventana «Rutinas reprogramadas».
6. **Rutinas nuevas programadas** — `PREV.act_nuevas`; texto «**{rutinas con nueva = true y estado pendiente}** proyectadas · {PREV.act_retiradas} rutinas del anexo anterior ya no aparecen». Clic: lista de rutinas con `nueva = true` («Rutinas nuevas en el anexo»).

## Gráficas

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

## Tablas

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

## Detalles y ventanas emergentes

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

## Comparación con el corte anterior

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

## Exportar y otros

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

## Reglas de cálculo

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
