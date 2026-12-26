# Buscador «Pregúntale al tablero» (Buscador/buscador.js)

Motor de preguntas **sin IA**: reconoce patrones con expresiones regulares y responde con fichas, tablas y enlaces. Vive en la portada (el HTML del cuadro está en `index.html`, ver `01_portada.md`). Todo el código está dentro de una función anónima; solo expone `window.ATIP_ASK = { responder, load, popup }`.

## Datos

### 1. `Buscador/datos_buscador.json` (función `load`)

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

### 2. Consulta externa a Supabase (solo lectura, dentro de `load`)

- Qué pide: `GET <SB_URL>/rest/v1/schedule_movimientos?select=id,datos&order=id` con las cabeceras `apikey` y `Authorization: Bearer` usando la clave **publicable** del Schedule (constantes `SB_URL`, `SB_KEY`, `TBL` al inicio del archivo; no se copian aquí).
- Para qué: aplicar sobre los datos del Schedule los cambios hechos en línea por los editores, de modo que las respuestas de personas, turnos y habitaciones coincidan con el Schedule en vivo. Por cada fila mira `datos.k`:
  - `"ov"` — cambios de turno: por cada `{nombre, fecha, code}` de `datos.cambios`, si `code` es `null` quita el cambio; si no, guarda el código (en mayúsculas) en `OV[nombre][fecha]`.
  - `"np"` — persona nueva (`datos.p`): se añade a la lista de personas si no existe (con cargo, área, especialidad, turno, ruta y «hotel · habitación»; sin códigos base).
  - `"mv"` — traslado de habitación (`datos.mv`: `{n, a, desde, ts}`).
  - `"rm"` — operaciones de habitaciones (`datos.op`: `ren`, `renh`, `asg`; las demás se guardan pero no se usan).
  - `"vu"` (viajes) se ignora.
- Resultado visible: si la consulta responde bien, la fuente dice «con los cambios en línea del Schedule»; si falla la conexión, «sin los cambios en línea (no se pudo conectar)» y se responde solo con el JSON. Si responde con error HTTP no añade ningún texto.
- No escribe nada en Supabase.

### 3. Otros

- `HOY` = fecha local del navegador al cargar el script.
- No usa `localStorage`.

## Encabezado

No tiene encabezado propio (usa el cuadro de la portada). Cada respuesta es una tarjeta con: título, texto principal, cuerpo (ficha, tabla, filas, botones), y un pie con «Fuente: …» a la izquierda y enlaces «‹nombre› →» a la derecha (abren en la misma pestaña, rutas relativas a la portada).

## Filtros

No tiene filtros de interfaz. Los «filtros» son palabras dentro de la pregunta (estado, módulo, fecha, categoría…); están descritos en cada tipo de pregunta, más abajo.

## Pestañas y vistas

No tiene pestañas. Hay dos lugares donde se pinta una respuesta:

- **Zona de respuesta** (`#ask-out`, debajo del campo): la respuesta a lo que se escribe.
- **Ventana emergente** (`#ask-modal`): el detalle al hacer clic en una fila, alerta o botón dentro de una respuesta.

## Cifras

No tiene indicadores fijos. Las cifras salen dentro de cada respuesta (conteos y sumas); su cálculo está en cada tipo de pregunta.

## Gráficas

No tiene. La única representación visual es la tira «Próximos 21 días» de una persona (ver tipo 10) y las píldoras de estado.

## Tablas

Todas se generan con `tbl(cabeceras, filas, acciones)`: sin orden interactivo, sin buscador, sin paginación. Cuando una fila tiene acción, toda la fila es clicable (título «Clic para ver el detalle») y abre la ventana emergente. Las tablas de cada respuesta están en la sección siguiente.

## Detalles y ventanas emergentes

### A. Cómo se normaliza la pregunta

`norm`: quita tildes (NFD), comprime espacios y pasa a MAYÚSCULAS. Todos los patrones de abajo se evalúan sobre ese texto (por eso van sin tildes y en mayúsculas). Una pregunta vacía no responde nada.

### B. Tipos de pregunta, **en el orden en que los evalúa `responder`**

Gana el primero que coincide.

#### 1. Ayuda → `respAyuda`

- Dispara si la pregunta **entera** es: `AYUDA`, `AYUDAME`, `HELP`, `?`, `QUE PUEDO PREGUNTAR…`, `EJEMPLO(S)`, o empieza por `COMO PREGUNT…` / `COMO TE PREGUNT…`.
- Responde: título «Qué le puedes preguntar»; texto «Escribe con palabras clave: el nombre de la persona, la locación, el vendor, la ODB, el material o el tema (garantías, QA, dossier…). Si no reconoce la pregunta, busca esas palabras en todos los dashboards.»; 6 grupos de botones de ejemplo:
  - «Personas y turnos»: ¿Cuándo sale a descanso ‹persona›? · ¿Cuántos días ha trabajado ‹persona›? · ¿Con quién comparte habitación ‹persona›? · ¿Quiénes ingresan el 20-dic? · ¿Quién está en campo hoy? (los textos reales llevan nombres de personas)
  - «Locaciones y taladros»: Status completo del CASE-0580 · Estado de Centauros · ¿Dónde están los taladros? · ¿Dónde estará el Petroworks 157 en enero?
  - «Alertas»: Alertas · Alertas críticas · Alertas de compras · Alertas con taladro
  - «Pendientes por frente»: Garantías abiertas · Garantías críticas M4 · QA abiertos · Dossier pendientes · Preservación · HC1 pendientes · Construcción · Equipos sin compra
  - «Vendors y compras»: AT-031 · Asistencias Schneider · ODB 90070782
  - «Inventario»: Valor del inventario · Inventario noviembre · Inventario transformador
- Fuente: «buscador del tablero». Sin enlaces.

#### 2. Alertas → `respAlertas`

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

#### 3. Garantías → `respGar`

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

#### 4. Asistencia técnica por número → `respAT`

- Dispara con `AT` + número de 1 a 3 cifras (`AT-031`, `AT 31`, `AT031`). El identificador se normaliza a `AT-NNN`.
- Responde (ficha de una asistencia): título «‹ID› · ‹vendor›»; texto principal = motivo (`mot`); ficha con «Vendor», «Equipo», «Ubicación», «ODS», «Etapa», «Falta», «Días» («N contratados · N ejecutados · N pendientes»), «Programada» («‹primera› → ‹última› (N días)»), «Última nota». Enlace «Asistencias técnicas →». Fuente: «Control de asistencias técnicas».
- Si no existe: «No encontré la asistencia AT-NNN.»

#### 5. Compra por número de ODB → `respODB`

- Dispara con un número de 8 a 10 dígitos que exista en `D.odb`. Si no existe, la evaluación **sigue** con los tipos siguientes.
- Responde: título «ODB ‹número›»; tabla Módulo | Tipo | Proveedor | Estado | Avance | F. requerida | F. proyectada | F. entrega (una fila por línea de esa ODB). Enlace «Tracking →». Fuente: «Tracking ‹D.trk_corte›».

#### 6. Valor y evolución mensual del inventario → `esEvol` / `respEvol`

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

#### 7. Dónde están los taladros → `respTaladros`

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

#### 8. Status de una locación → `locKey` / `respLoc`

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

#### 9. Pendientes por frente en todas las locaciones → `FRENTES` / `respFrente`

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

#### 10. Una persona → `findPersonas` / `respPersona`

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

#### 11. Lista de personas en una fecha → `respLista`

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

#### 12. Asistencias de un vendor → `respAT`

- Dispara si alguna palabra de la pregunta (4 letras o más) es igual a una palabra del nombre de un vendor de `D.at`.
- Si resulta una sola asistencia: la ficha del tipo 4. Si son varias: título «Asistencias técnicas · ‹vendor de la primera›», texto «**N asistencia(s)**.», tabla ID | Vendor | Equipo | Ubicación | ODS | Etapa | Programada (primera fecha); clic en una fila → ventana con la ficha de esa asistencia. Enlace «Asistencias técnicas →». Fuente: «Control de asistencias técnicas».

#### 13. Inventario por material → `respInv`

- Se intenta con lo que quede: quita INVENTARIO, BODEGA, CUANTO/A/S, HAY, TENEMOS, QUE, EN, DE, LA, EL, LOS, LAS, DEL, MATERIAL/ES y toma las palabras de 3 letras o más.
- Cada palabra admite sinónimos en inglés (`SINON`, buscando también el singular sin «S»/«ES»): TRANSFORMADOR→TRANSFORMER; BOMBA→PUMP; VALVULA→VALVE; TUBERIA/TUBO→PIPE, TUBE; TABLERO→SWITCHBOARD, PANEL, BOARD; FILTRO→STRAINER, FILTER; VARIADOR→DRIVE, VFD; MEDIDOR→METER, TRANSMITTER; TRANSMISOR→TRANSMITTER; CABLE→CABLE; BRIDA→FLANGE; CODO→ELBOW; TANQUE→TANK; BATERIA→BATTERY; LUMINARIA→LUMINAIRE, LIGHT; EMPAQUE→GASKET; ESPARRAGO→STUD; TORNILLO→BOLT, SCREW.
- Coincide un ítem si **todas** las palabras (o alguno de sus sinónimos) aparecen en descripción + código + ubicación.
- Responde: título «Inventario · "‹palabras›"»; texto «**N ítem(s)** en bodega por **$X**.»; tabla Módulo | Material | Cantidad | UM | Valor, agrupada por módulo + material + unidad, las 15 de mayor valor. Enlace «Inventarios →». Fuente: «Inventario ‹D.inv_corte›».

#### 14. Búsqueda libre → `respLibre`

- Último recurso: palabras de 4 letras o más que no sean palabras vacías. Busca en 6 fuentes: «Personas» (nombre, cargo, área, especialidad), «Locaciones» (clave, nombre, frente), «Asistencias técnicas» (ID, vendor, equipo, ubicación, ODS, nota), «Garantías» (proveedor, equipo, TAG, reporte, ODB, descripción), «Compras (ODB)» (ODB, tipo, proveedor), «Inventario» (código, descripción, ubicación). Primero exige **todas** las palabras; si no hay nada, **alguna** («(coincidencias parciales)»).
- Responde: título «Resultados para "‹palabras›"»; texto «No es una pregunta que reconozca, así que busqué esas palabras en todos los dashboards. Toca un resultado para ver su ficha.»; por fuente, «‹Fuente› · N» y hasta 8 botones («… y N más»). Cada botón lanza una pregunta: el nombre de la persona; `status ‹clave›`; el ID de la asistencia; `garantia ‹reporte u ODB›`; `odb ‹número›`; `inventario ‹material›`. Fuente: «todos los dashboards».

#### 15. No entendida

«No entendí la pregunta. Escribe **ayuda** para ver ejemplos de todo lo que se puede preguntar, o prueba con una persona, una locación (CASE-0580, Centauros, PAD Mito 2), una asistencia (AT-031), un vendor (Schneider), una ODB o un material en bodega.»

### C. Ventana emergente (`popup`, `popHTML`, `bindPops`)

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

## Formularios y escritura

- Campo de pregunta (`#ask-q`): `Enter` ejecuta; `Esc` vacía el campo y la respuesta. La primera vez que recibe el foco empieza a cargar los datos.
- Botón «Preguntar»: ejecuta.
- Botón «✕ Borrar»: vacía el campo y la respuesta, cierra la ventana emergente y devuelve el foco al campo.
- Botones de ejemplo de la portada: copian su texto al campo y ejecutan.
- Mientras carga: «Buscando…». Si falla la carga del JSON: «No se pudieron cargar los datos del buscador (‹mensaje›).»
- No valida ni envía nada a ningún servidor (solo lee).

## Exportar y otros

- Exportar / imprimir: no tiene.
- Enlaces a otros tableros (constante `LNK` y dos escritos a mano): Schedule, Ruta al Arranque, Timeline Taladro, Asistencias técnicas, Tracking, Inventarios, Dashboard de Garantías. (`LNK.pano`, Panorama 3 meses, está definido pero ninguna respuesta lo usa.)
- Atajos: `Enter` y `Esc` en el campo; `Esc` cierra la ventana.
- Guardado en el navegador: nada.
- Uso desde fuera: `window.ATIP_ASK.responder(pregunta)` devuelve el HTML de la respuesta (o `null` si los datos no han cargado), `load()` carga los datos y `popup(acción)` abre la ventana.

## Reglas de cálculo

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

### Dudas (no se pueden resolver solo con el código)

- La tabla «Garantías» del status de una locación muestra como cabeceras los nombres internos de los campos (`t`, `prov`, `st`, `ap`, `dias`, `niv`); no se sabe si es intencional.
- La columna «Habitación» de las listas del tipo 11 usa la habitación base del archivo, no la calculada con traslados en línea (la ficha de persona sí usa la calculada).
- Los viajes editados en el Schedule (`k:"vu"`) no se leen; el buscador no responde sobre vuelos.
