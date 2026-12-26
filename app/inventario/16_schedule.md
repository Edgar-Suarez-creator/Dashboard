# Schedule de personal ATIP (Schedule/Avisos/Schedule_ATIP_Publico.html)

Título de la página: «Schedule ATIP · Caño Sur Este». Es la única pieza del sitio que **lee y escribe en línea** (Supabase), además de guardar cosas en el navegador. Todas las funciones citadas están en el único `<script>` del archivo.

## Datos

### Constantes de datos

- **`EMBED`** — el schedule incrustado en la página:
  - `fuente` (nombre del archivo Excel de origen), `hoja` («CAÑO SUR ATIP 12x9 HAB»), `generado` (texto «dd-mm-aaaa hh:mm»).
  - `fechas[]` — fechas ISO, una por columna (456 días: 2026‑04‑01 a 2027‑06‑30).
  - `personas[]` (87) — `{nombre, cc, hab, ruta, esp, cargo, turno, area, c[], desp?}`. `c[]` es el código de turno de cada fecha (misma longitud y orden que `fechas`). `cc` viene **vacía** en todos (las cédulas no se publican). `hab` es la habitación base en texto. `desp` (solo en algunas) es el nombre de la persona debajo de la cual debe aparecer.
  - `hab` — `{hoja: «HABITACIONES CSE», fechas[] (343 días: 2026‑07‑23 a 2027‑06‑30), filas[]}`; cada fila (75) es `{hotel, hab, terna, nombre, c[], alt?, rubFuera?}`: una persona asignada a una habitación (o un cupo sin nombre). `alt` = habitación alterna en formato `HOTEL|HAB`; `rubFuera` = 1 si los días RUB duerme fuera. En el archivo actual: 8 hoteles, 27 habitaciones.
  - `vuelos[]` — viajes ya editados que vienen incrustados: `{id, nombre, src:{f, t}, f, h, nota, por, off?}`.
- **`DATA`** (variable): es `EMBED`, salvo que exista `localStorage["schedATIP.data"]` (un Excel cargado en este navegador), que entonces lo sustituye (función `load`).
- **`CODES`** — los 16 códigos de turno con etiqueta, color y grupo (ver Reglas de cálculo). **`DARK`** — colores de fondo que llevan texto blanco. **`GROUPS`** — los 6 grupos y su orden en la pestaña HOY. **`ESTADOS`**, **`GNAME`** — nombres visibles de los grupos. **`MF`** — definición de los 7 filtros tipo Excel. **`AV`** — los 3 avisos programados. **`FESTCO`** — 10 festivos. **`VHOJAS`** — las 6 rutas de vuelo. **`VAREAS`** — 23 áreas para la solicitud de vuelo. **`VCFG0`** — datos fijos de la solicitud. **`CAP`** = 2 (camas por habitación). **`TERNA`** = 3.

### Fuente y fecha que muestra

- Subtítulo: «Campo Caño Sur Este · **‹fecha seleccionada›** (hoy) · ‹N› personas · generado ‹DATA.generado›».
- Existe un texto más largo (`#src`: «Incluido: ‹archivo› · hoja ‹hoja› · N personas · ‹primera fecha› a ‹última› · generado …», o «Cargado desde el navegador: …») pero está **oculto** siempre.

### Datos que vienen de fuera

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

## Encabezado

- Título «Schedule de personal · ATIP» + enlace «⌂ Volver al tablero principal» (`../../index.html`).
- Subtítulo (ver arriba).
- Botones:
  - «✎ Modo edición» → «✎ Modo edición · activo».
  - «⎋ Cambiar usuario» (oculto hasta que hay sesión; entonces «⎋ ‹primer nombre› · cambiar usuario»). Título: «Cerrar la sesión de este usuario en este computador».
  - «🔕 Avisos con sonido» → «🔔 Avisos con sonido · activos».
  - Interruptor ☀ / ☾ (propio de esta página, no el de `Tema/tema.js`).
- Barra de aviso en modo edición: «✎ Modo edición activo (**‹usuario› · administrador**): en **Calendario** haz clic en una casilla para cambiar un día, o **arrastra** el mouse sobre varias casillas (varios días y/o varias personas) para un cambio masivo · **Ctrl+clic** agrega o quita casillas · **Mayús+clic** selecciona hasta ahí; en **Habitaciones** usa **⇄** junto a una persona para trasladarla. Cada cambio queda registrado en Movimientos.»
- Caja inferior: estado de conexión (solo se ve si empieza por «Sin conexión…»), «⬇ Exportar Excel (calendario y hoteles)», «⬇ Exportar CSV (calendario)» y «Volver a la versión incluida» (solo visible si hay un Excel cargado en el navegador).

## Filtros

### Barra común (encima de las pestañas)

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

### Propios de cada pestaña

- **CALENDARIO:** casilla «Mostrar datos (ruta, especialidad, cargo, turno, área)» — marcada al inicio; muestra u oculta las columnas de datos.
- **HABITACIONES:** selector «Todos los hoteles» (opciones: hoteles existentes; afecta a tarjetas, cifras y ventanas de habitaciones) y casilla «Ver como calendario».
- **VUELOS:** «Desde» (hoy) y «Hasta» (hoy + 13 días); botones «1 semana», «2 semanas», «3 semanas» (ponen Hasta = Desde + 6 / 13 / 20 días); casillas «Ingresos (E)» y «Salidas (DS/RS)» (marcadas); «Buscar pasajero…» (nombre o dígitos de cédula); y las cifras «Ingresos» / «Salidas», que al tocarlas filtran las rutas.
- **Dentro de las ventanas con tabla** (`tableFilter`): buscador «Buscar en esta tabla…», contador «N de M», un «▾» por columna con lista de casillas (igual que los filtros tipo Excel) y «✕ Limpiar filtros». Solo en tablas con 2 filas o más.

## Pestañas y vistas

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

## Cifras

### Arriba (9), función `render`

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

### HABITACIONES (6), función `renderHab`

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

### VUELOS (4), función `renderVuelos`

Sobre los viajes del rango que están marcados para la solicitud.

| Nombre visible | Cálculo | Texto secundario | Clic |
|---|---|---|---|
| «Vuelos» | viajes marcados | «en la solicitud» | muestra todas las rutas |
| «Ingresos» | viajes de ingreso | «E · hacia campo» | deja solo las rutas de ingreso (otra vez = todas) |
| «Salidas» | viajes de salida | «DS / RS · desde campo» | deja solo las rutas de salida |
| «Pasajeros» | personas distintas | «personas distintas» | muestra todas las rutas |

Además: «● Cédulas: N disponibles» / «● Cédulas no cargadas [🔑 Ver con mi clave]» y «● Correos: N disponibles» / «● Correos no cargados».

### Barra de selección del calendario (`paintSel`)

Al seleccionar casillas aparece abajo: «N día(s) seleccionado(s) · M personas», el rango («del ‹fecha› al ‹fecha› (N fechas)»), y las sumas «En campo (T+E+RUB)», «Remoto», «Descanso», «Salida (DS/RS/S)», «Novedades» y «Sin código», más el conteo por código. Con varias personas, una tabla por persona (ver Tablas).

### AVISOS Y MOVIMIENTOS

Contadores: total de «Movimientos», de «📅 Cambios de schedule (turnos)», de «🏨 Cambios de hoteles (habitaciones)» y de «✈ Movimientos de viaje editados».

## Gráficas

No tiene. Lo visual son cuadrículas de casillas de colores (calendario, calendario de habitaciones, mini calendarios de las fichas); se describen en Tablas.

## Tablas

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

## Detalles y ventanas emergentes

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

## Formularios y escritura

### Reglas generales de escritura (`commit`, `login`)

- **Todo cambio compartido pasa por una sola puerta:** `registrar_movimiento(p_clave, p_por, p_tipo, p_txt, p_datos)`. Se envía la clave personal, el nombre del usuario, un tipo («Turno», «Habitación», «Hotel», «Persona», «Vuelo»), un texto legible y un objeto `datos` con el cambio (más `cid`, un identificador de esta pestaña para no avisarse a sí misma).
- **Clave personal:** se pide con «Tu clave personal de edición del schedule» y se valida con `quien_soy`. Mensajes: «Clave incorrecta.», «Los usuarios aún no están activados en Supabase (falta correr el código SQL de usuarios).», «Para editar se necesita conexión con la base en línea.» Si el servidor rechaza la clave al guardar, se cierra la sesión y avisa «No se guardó el cambio: ‹mensaje›».
- **Sin conexión:** el cambio se aplica y se anota solo en `localStorage["schedATIP.edits"]`.
- **Con conexión, la base manda:** al conectar, el estado local se descarta y se reconstruye con las filas de la tabla (`rebuild`). Cada fila aplica su `datos` (`applyEvent`) y se añade al registro de movimientos.
- «⎋ Cambiar usuario»: confirma y borra clave, usuario y permiso de este navegador; sale del modo edición.

### Qué se puede escribir en línea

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

### Qué se guarda solo en este navegador

- Casillas de pasajeros desmarcados en VUELOS (`schedATIP.vuelos.off`).
- Cédulas y correos escritos a mano en «Faltan datos obligatorios» (`.doc`, `.mail`). Validación: cédula de 5 a 11 dígitos; correo con formato `algo@algo.algo`.
- «⚙ Datos fijos» de la solicitud: TipoPasajero, Área (lista de 23), Empresa, N. contrato, Campamento.
- «⬆ Completar cédulas y correos desde una solicitud anterior (.xlsx)»: lee un Excel anterior (columnas que empiezan por NOMBRES Y APELLIDOS, CORREO, DOC PASAJERO); los correos se guardan en el navegador y las cédulas solo mientras la página esté abierta. El archivo no se sube.
- Horarios y activación de los avisos; sonido; «Marcar como vistos»; «🗑 Limpiar avisos de hoy».
- «⬆ Cargar cambios» (`mergeED`): mezcla un archivo `.json` exportado antes (cambios de turno, traslados y registro) en la copia local; no lo envía a la base.

### Cédulas y correos (`loadCC`)

Se piden con la clave («Clave de edición (para ver cédulas y correos)») al entrar a edición, al buscar por cédula, con «🔑 Ver con mi clave» o al generar la solicitud. Quedan en memoria: aparece la columna «CC» en el calendario, las ventanas y las exportaciones. Mensajes: «Clave incorrecta: no se cargaron las cédulas.», «Las cédulas aún no están activadas en Supabase…».

## Exportar y otros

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

## Reglas de cálculo

### Códigos de turno (`CODES`)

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

### Personas

- **«Ya salió»** (`retirado`): no tiene ningún código desde hoy hasta el final del schedule (no aplica a personas recién agregadas).
- **Próximo ingreso / salida** en la ficha: primer día con E / primer día del grupo sale, entre 1 y 119 días después de la fecha seleccionada.
- **Programación automática de una persona nueva** (`progDias`), desde el primer día hasta el final del schedule:
  - 12x9: ciclo de 21 días → día 1 E, días 2 a 12 T, día 13 DS, días 14 a 21 D.
  - Remoto: R de lunes a viernes; D sábados, domingos y festivos (`FESTCO`: 2026‑12‑25, 2027‑01‑01, 2027‑01‑11, 2027‑03‑22, 2027‑03‑25, 2027‑03‑26, 2027‑05‑01, 2027‑05‑10, 2027‑05‑31, 2027‑06‑07).

### Habitaciones

- Capacidad 2 camas (`CAP`); cada habitación se asigna a una terna de 3 (`TERNA`): cupos disponibles = 3 − asignados − reservas de habitación alterna (`cupos`).
- **Quién ocupa cama una noche** (`enCama`): quien está en campo según su código **del calendario** (`hcode`: para quien está en el schedule manda el calendario, no la hoja de habitaciones), salvo quien tiene `rubFuera` en un día RUB.
- **Cruce:** más de 2 en cama. **Libre:** nadie en cama (`roomState`).
- **Dónde duerme una persona en una fecha** (`keyAt`): su habitación base, cambiada por sus traslados con «desde» ≤ fecha (en orden de fecha y hora); después se aplican los renombres de habitación y de hotel (`canon`, hasta 8 saltos).
- **Habitación alterna** (`altAt`): si no tiene traslados y su habitación ya tiene 2 en cama esa noche mientras la alterna tiene menos de 2, duerme en la alterna. Un traslado hecho en la plataforma manda sobre esta regla.
- **Lista de habitaciones** (`roomList`): las de la hoja más las agregadas, menos las quitadas; ordenadas por hotel (orden de aparición) y número.
- **Nombre de habitación** (`normHab`): mayúsculas; «101» o «101A» → «HAB. 101»; «HAB 101» → «HAB. 101». Hoteles en mayúsculas.
- **Destinos de un traslado:** ordenados por el máximo de personas en cama en los próximos 14 días; verde si < 2, amarillo si = 2, rojo si > 2.
- **Quitar habitación:** solo si nadie está asignado desde la fecha seleccionada, en ninguna fecha de traslado posterior ni a 400 días (`occupantsFrom`).

### Vuelos

- **Qué genera un viaje** (`vTipo`): E → ingreso; DS o RS → salida. El código S no genera viaje.
- **Ruta** (`vHoja`), a partir de la ruta de la ficha «A - B - C» (deben ser 3 partes): ingreso → `A-MOR`, o `PG-OAS` si A es PG; salida → `MOR-C`, o `OAS-PG` si C es PG. Si no cumple (p. ej. «Remoto» o vacía) → «Sin ruta de vuelo».
- **Rutas fijas** (`VHOJAS`): BOG-MOR, MOR-BOG, MOR-VLL, VLL-MOR, PG-OAS, OAS-PG. Las que terminan en MOR u OAS son de ingreso (`vDir`); las que contienen OAS son **por tierra** (`vTierra`).
- **Obligatorios** (`vFaltan`): cédula siempre; correo solo si viaja en avión.
- **Origen de cédula y correo** (`vDoc`, `vMail`): cédula = la cargada con la clave, o la escrita a mano, o la del Excel anterior; correo = el escrito a mano o del Excel anterior, o el cargado con la clave. Los nombres se emparejan aunque no coincidan exacto si las palabras de uno (mínimo 3) están todas en el otro (`vFind`).
- **Viaje editado** (`vuMap`, `vuOK`): los incrustados (`DATA.vuelos`) más los de la plataforma; sustituye al viaje original del schedule. Deja de tener efecto si el código de esa persona en la fecha original ya no corresponde.
- **Rango:** máximo 120 días. **Datos fijos por defecto** (`VCFG0`): TipoPasajero «CON», Área «ALIADOS/PROYECTOS», Empresa «APPLUS», N. contrato «CW331213», Campamento «CS».

### Avisos y movimientos

- Un aviso se da si está activo, ya pasó su hora, no se ha dado hoy y **no han pasado más de 90 minutos**; si pasaron, se marca como dado sin sonar (`tick`).
- Timbre: 6 notas (880, 1175 y 1568 Hz, dos veces) (`chime`). La notificación de Windows solo sale si el sonido está activo y hay permiso.
- «Sin ver» = movimientos con fecha posterior a la última vez que se pulsó «Marcar como vistos».
- Un movimiento de otra persona muestra el aviso «Nuevo movimiento en el schedule»; los propios no (se distinguen por `cid`).
- Sesiones antiguas: si no existe `schedATIP.admin`, se cierra la sesión al cargar (obliga a entrar con la clave personal).

### Dudas

- **Carga de un Excel propio:** existen la función `upload` (lee la hoja «…12x9 HAB» y «HABITACIONES», y guarda el resultado en `schedATIP.data`) y el campo de archivo oculto `#file`, pero **ningún botón visible lo abre**. No se sabe si se retiró a propósito; «Volver a la versión incluida» solo tiene sentido si esa carga existe.
- La tarjeta de la portada dice «84 personas · 6 hoteles»; el archivo trae 87 personas y 8 hoteles.
- En los datos hay un código «0» que no está en `CODES` (cae en Novedades por la regla de código desconocido).
- No se puede ver desde el código qué validan las funciones del servidor (`registrar_movimiento`, `borrar_movimientos`, `quien_soy`, `ver_directorio`): solo sus nombres, parámetros y los mensajes de error que la página espera.
