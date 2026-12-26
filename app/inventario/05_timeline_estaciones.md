# Timeline Estaciones · Q3-Q4 2026 + Q1 2027

Archivo: `Timeline_Estaciones/Ejecutable/Timeline_Estaciones_Q3Q4_2026.html`. Título de pestaña del navegador: «Timeline Estaciones Q3-Q4 2026 + Q1 2027 - Cano Sur Este».
Es una sola vista: cifras, tarjetas por aliado, dos listas de «radar» y un Gantt jerárquico (3 niveles) por aliado.

## Datos

### Constante `DATA`
- `aliados` (8, en este orden): TECNITANQUES, DIATECO, PETROLABIN 007, BIOCAMPAMENTOS, MTZ 08, DISCON 17, GTC 010, PYC ANDINOS 08. Define el orden de tarjetas, paneles y opciones del filtro.
- `fuente` ('2026.12.03 Resumen ODSs Proyecto CSE Lookahead y Tendencia.xlsx').
- `corte` ('03-dic-2026', texto ya formateado) y `actualizado` ('10-dic-2026', texto ya formateado).
- `resumen` — avance oficial por aliado. Existe solo para 6 de los 8 (faltan PETROLABIN 007 y DISCON 17). Campos usados: `pctProg`, `pctEjec` (fracciones 0–1), `fin`. `pronostico` se lee pero no se muestra en ninguna parte. **No usados:** `descripcion`, `comienzo`.
- `todo` — por aliado, lista de actividades (801 en total en los datos actuales: 61 de nivel 1, 211 de nivel 2 y 529 de nivel 3; 37 de ruta crítica). Campos usados de cada actividad:
  - `id` (número, único dentro del aliado), `parent` (id de la actividad madre o nulo), `nivel` (1, 2 o 3)
  - `descripcion`
  - `comienzo`, `fin`, `pronostico` (fechas aaaa-mm-dd)
  - `duracion` (días; 0 = hito)
  - `pctProg`, `pctEjec` (fracciones 0–1)
  - `ruta` ('Sí' / 'No' — ruta crítica)
  - **No usado:** `hijos` (el código arma los hijos a partir de `parent`).
- Campos derivados al cargar (bloque «índice»): `_al` (aliado), `_kids` (hijas directas), `_di` / `_df` (día de inicio/fin contado desde 2026-07-01, función `dIdx`), `_legacy` (cerrada antes de la ventana: `fin` anterior al 01-jul-2026 y ejecutado ≥ 99,5 %).

### Constantes de configuración
- `COLORS` (color por aliado): TECNITANQUES #00e5ff; DIATECO #b26bff; PETROLABIN 007 #22ffb8; BIOCAMPAMENTOS #ffd23f; MTZ 08 #ff8c42; DISCON 17 #ff3d7f; GTC 010 #38bdf8; PYC ANDINOS 08 #a6ff00.
- Ventana de tiempo fija: `Q_START` = 2026-07-01, `Q_END` = 2027-03-31 (274 días).
- `SHUT` = ['2026-10-10','2026-10-10']: parada de planta (un día).
- `ECOL`: completa #22ffb8, con atraso #ff3d7f.

### Datos de fuera
- No hay `fetch` ni APIs: todo está embebido.
- Fecha de hoy: la del navegador (`TODAY`). Posiciona la línea «HOY» y define las cifras/listas de «vencen en 30 días».
- `localStorage` (ver «Exportar y otros»).
- Recursos externos: Google Fonts (Inter, Orbitron, JetBrains Mono) y el script compartido `../../Tema/tema.js?v=2` (modo día/noche).

## Encabezado
- Título: «⚡ Timeline Estaciones · Q3-Q4 2026 + Q1 2027».
- Enlace «⌂ Volver al tablero principal» → `../../index.html` (junto al título).
- Subtítulo: «Lookahead por aliado · Caño Sur Este · **Actualizado <actualizado> · corte fuente <corte>** · Niveles 1-3 con actividades madre contraíbles».
- Chips a la derecha: «📄 <fuente sin .xlsx>» y «Live Feed» (texto fijo con punto que parpadea; no hace nada).
- Pie de página: «Fuente: <fuente> · Corte fuente <corte> · Actualizado <actualizado> · APPLUS+ ATIP Caño Sur Este».

## Filtros
Barra fija al hacer scroll. Estado en el objeto `S`; funciones `matches` y `visibleRows`.

1. **«Aliado»** — lista. Opciones: «Todos» + los 8 aliados. Inicial: Todos. Afecta: resalta la tarjeta del aliado y atenúa las demás; las dos listas del radar muestran solo ese aliado; solo se dibuja el panel Gantt de ese aliado (y se muestra abierto aunque estuviera plegado). **También se activa/desactiva con clic en una tarjeta de aliado** (segundo clic lo quita); al activarlo así la página baja a los paneles.
2. **«Estado»** — lista fija: «Todos», «⚠ Con atraso (Ejec < Prog)», «En progreso», «Pendiente (0%)», «Completa (100%)». Inicial: Todos. Filtra por el estado calculado de cada actividad (función `estado`). Afecta solo a los paneles Gantt.
3. **«Buscar actividad»** — texto (placeholder «ej: tanque, bomba, montaje...»), espera 180 ms. Busca en minúsculas, por «contiene», en `descripcion`. Afecta solo a los paneles Gantt.
4. **«Solo RC»** — casilla (apagada al inicio). Tooltip: «Solo actividades en ruta crítica». Deja solo actividades con `ruta = 'Sí'`. Afecta solo a los paneles Gantt.
5. **«Ocultar cerradas < jul-26»** — casilla (**encendida** al inicio). Tooltip: «Oculta actividades 100% terminadas antes del 1-jul-2026». Oculta las actividades `_legacy`. Afecta solo a los paneles Gantt.

Comportamiento cuando hay filtro de Estado, búsqueda o Solo RC (`visibleRows`):
- Se muestran las actividades que cumplen **más todas sus actividades madre** (aunque la madre no cumpla), con todo desplegado a la fuerza.
- Las que cumplen quedan resaltadas (nombre en amarillo).
- Sin esos filtros, se muestra lo que el usuario tenga desplegado.

Lo que **no** responde a filtros: las 6 cifras superiores (nunca), las tarjetas de aliado (solo resaltado), las cifras de la cabecera de cada panel (siempre del aliado completo). El radar solo responde a «Aliado».

**Limpiar:** botón «↻ Limpiar» → Aliado, Estado y búsqueda vacíos; «Solo RC» apagado; «Ocultar cerradas» encendido. No cambia el zoom ni lo desplegado.

## Pestañas y vistas
No tiene pestañas. Controles de vista:
- **«Mostrar hasta»** — tres botones: «Madres» (solo nivel 1), «Nivel 2» (despliega las de nivel 1), «Todo» (despliega niveles 1 y 2). Aplica a todos los aliados a la vez: deja desplegadas las actividades con hijas cuyo nivel sea menor al elegido. Es una acción puntual: no queda ningún botón marcado como activo. Se guarda el resultado.
- **«Zoom»** — segmentado «Mes» (4 px/día), «Quincena» (7 px/día, inicial), «Semana» (13 px/día). Queda marcado el activo; se guarda; al cambiar lleva los paneles a hoy.
- **«◉ Ir a HOY»** — desplaza todos los paneles hasta dejar hoy 45 días a la derecha del borde (desplazamiento suave). Al cargar la página se hace lo mismo sin animación.
- **Plegar panel de aliado:** clic en la cabecera del panel lo pliega/despliega completo (se guarda).
- **Por panel:** botones «⊞ Expandir» (despliega todas las actividades con hijas de ese aliado y reabre el panel) y «⊟ Contraer» (deja solo las madres).
- **Por actividad:** clic en la flecha ▶ despliega/contrae sus hijas (se guarda).

## Cifras

### 6 tarjetas superiores (función `renderKPIs`; sobre todos los aliados, sin filtros; no tienen clic)
1. **«Aliados»** = cantidad de aliados (8). Texto: «N actividades N1-N3» (total de actividades de todos los aliados).
2. **«Avance ejecutado»** = promedio simple del % ejecutado de los aliados (`ST[al].ejec`), con 1 decimal. Texto: «promedio de los 8 aliados (avance oficial PDT)» (el «8» está escrito fijo).
3. **«Avance programado»** = promedio simple del % programado de los aliados, con 1 decimal. Texto: «Δ X pp vs ejecutado» (ejecutado − programado, 1 decimal).
4. **«Con atraso»** = actividades **hoja** (sin hijas) en estado «con atraso». Texto: «actividades hoja con Ejec < Prog - 5 pp».
5. **«Vencen en 30 días»** = actividades hoja con ejecutado < 99,5 %, `fin` ≥ hoy y `fin` − hoy ≤ 30 días. Texto: «hojas abiertas con fin ≤ <hoy+30 días>».
6. **«Ruta crítica abierta»** = actividades (de cualquier nivel) con `ruta = 'Sí'` y ejecutado < 99,5 %. Texto: «actividades RC con Ejec < 100%».

### % por aliado (función `stats`, usado en tarjetas, paneles y cifras 2–3)
- Si el aliado tiene `resumen`: ejecutado = `resumen.pctEjec`, programado = `resumen.pctProg`, fin = `resumen.fin`.
- Si no lo tiene (PETROLABIN 007, DISCON 17): promedio ponderado por `duracion` (función `wavg`) de sus actividades madre no cerradas-antes-de-la-ventana (si todas lo están, de todas sus actividades); si la suma de duraciones es 0, promedio simple. Fin = la mayor fecha `fin` de sus actividades.
- Conteos por aliado: `total` (actividades), `madres` (sin `parent`), `rc` (`ruta = 'Sí'`), completas / con atraso / en curso / pendientes (estado de **todas** sus actividades, de cualquier nivel).

### Tarjeta de aliado (función `renderCards`) — 8 tarjetas
- Nombre; «N madres · N actividades · fin <fecha>»; % ejecutado grande (sin decimales) y «PROG X%»; barra con relleno = % ejecutado y marca blanca = % programado.
- Etiquetas: «Δ ±X.X pp» (ejecutado − programado; roja si < −5, verde si no), «N compl.», «N en curso», «N atraso», «N RC» (solo si tiene actividades de ruta crítica).
- Clic: filtro Aliado (alternar) + baja a los paneles.

### Cabecera de cada panel de aliado (función `renderPanel`)
- Línea: «N actividades · N madres · N completas · N en curso · N pendientes · N con atraso».
- Cuatro mini-cifras: «Ejecutado» (%), «Programado» (%), «Δ pp» (ejecutado − programado, 1 decimal; rojo si < −5), «Fin plan» (fecha).

## Gráficas

### 1. Radar — dos listas (función `renderRadar`)
Base: actividades hoja del aliado filtrado (o de todos).
- **«⏱ Vencen en los próximos 30 días»** — contador «N actividades». Hojas con ejecutado < 99,5 % y `fin` entre hoy y hoy + 30 días; orden por `fin` ascendente; **máximo 40**. A la derecha el % ejecutado (rojo si está con atraso, cian si no). Vacío: «Sin vencimientos en 30 días».
- **«⚠ Mayor atraso (Prog - Ejec)»** — contador «N actividades». Hojas en estado «con atraso»; orden por (programado − ejecutado) descendente; **máximo 40**. A la derecha «-N pp». Vacío: «Sin atrasos».
- Cada renglón: punto del color del aliado, descripción, debajo «aliado · descripción de la actividad madre», fecha `fin`, valor de la derecha.
- Interacciones: pasar el cursor → tooltip de actividad; clic → ventana emergente de la actividad. Cada lista tiene scroll propio (alto máx. 260 px).

### 2. Gantt jerárquico por aliado (un panel por aliado; funciones `renderPanel`, `barHTML`, `headerHTML`, `gridHTML`)
- Columna fija a la izquierda «Actividad» / «% Ejec»; línea de tiempo desplazable 2026-07-01 → 2027-03-31 a 4 / 7 / 13 px por día. Alto máximo del panel: 72 % de la ventana, con scroll vertical.
- Cabecera de tiempo: meses (con año si el zoom es Quincena o Semana; los de 2027 en otro color) y número de día de cada lunes (todos con Quincena/Semana; solo el primer lunes del mes con zoom Mes).
- Fondo: franjas semanales, líneas de mes, banda rayada de la parada de planta (tooltip nativo «Parada de planta 10-oct-2026») y línea «HOY».
- **Fila por actividad**, con sangría por nivel (20 px por nivel) y estilo distinto para nivel 1, 2 y 3:
  - Flecha ▶ si tiene hijas (clic = desplegar/contraer) o punto si es hoja.
  - Descripción (cortada con «…»; tooltip nativo con el texto completo; clic = ventana emergente).
  - Número de hijas en un chip, solo cuando está contraída.
  - Insignia «RC» si es de ruta crítica.
  - % ejecutado a la derecha, coloreado: verde = completa, rojo = con atraso, gris = pendiente, color del aliado = en progreso.
- **Barra de la actividad:**
  - Va de `comienzo` a `fin` (recortada a la ventana). Fondo tenue = plan; relleno = % ejecutado; marca blanca vertical = % programado al corte (solo si está entre 1 y 99 %).
  - Color: verde si está completa, rojo si está con atraso, color del aliado en los demás casos.
  - Texto a la derecha de la barra: «X% · comienzo → fin» (con «◀» si empezó antes de la ventana).
  - **Hito** (duración 0 y mismo día de inicio y fin): rombo.
  - **Fuera de la ventana:** si terminó antes del 01-jul-2026 → chip «◀ fin <fecha> · X%» (más «· vencida» si está con atraso); si empieza después del 31-mar-2027 → chip «inicia <fecha> ▶».
- Sin resultados: «— Sin actividades con los filtros aplicados —».
- Interacciones: pasar el cursor por barra o chip → tooltip; clic en barra, chip o descripción → ventana emergente; el scroll de cada panel se conserva al redibujar. No hay arrastre con el ratón (solo scroll nativo).
- **Leyenda** (texto fijo): «Barra = plan · relleno = % ejecutado», «Marca blanca = % programado al corte», «Completada», «Atraso > 5 pp», «Hito», «HOY», «Parada de planta 10-oct».

## Tablas
No tiene tablas. (Las dos listas del radar y la lista de «actividades hijas» de la ventana emergente son listados sin encabezados, sin orden configurable ni paginación.)

## Detalles y ventanas emergentes

### Ventana emergente de la actividad (función `openModal`)
- La abre: clic en una barra o chip del Gantt, clic en la descripción de una fila, clic en un renglón del radar, clic en una actividad hija dentro de la misma ventana.
- Cabecera (color del aliado): «<ALIADO> · Nivel N»; ruta de madres «madre  ›  submadre» (o «Actividad madre» si no tiene); título = descripción.
- Campos: «Comienzo», «Fin plan», «Pronóstico», «Duración» («N días»), «Ruta crítica» (Sí / No), «Estado» («Completa», «Con atraso», «En progreso», «Pendiente»).
- Bloque de avance: barra «Programado» (%), barra «Ejecutado» (%), y «Δ Ejecutado - Programado» en pp con 1 decimal (rojo si < −5, verde si no).
- Si tiene hijas: «N actividades hijas» — una línea por hija directa con descripción, mini-barra de % ejecutado y el % (color según su estado). Clic en una hija abre su ventana.
- Se cierra con «×», clic en el fondo o tecla Esc.

### Tooltip de actividad (barras, chips fuera de ventana y renglones del radar)
- Descripción; «Plan» = comienzo → fin; «Pronóstico»; «Prog / Ejec» = X% / Y%; «Δ» = ±X.X pp (rojo si < −5); «Nivel · Ruta crítica» = «N<nivel> · Sí|No».

## Comparación con el corte anterior
No tiene. Lo único comparativo es programado vs ejecutado al corte (Δ en puntos porcentuales) por aliado y por actividad.

## Exportar y otros
- **Exportar / imprimir:** No tiene.
- **Enlaces:** «⌂ Volver al tablero principal» (`../../index.html`) en el título, y un botón flotante igual (abajo a la derecha) que aparece cuando el enlace del título sale de la pantalla.
- **Teclado:** Esc cierra la ventana emergente.
- **Se guarda en el navegador (`localStorage`):**
  - `tlv2.px` — zoom.
  - `tlv2.open` — por aliado, ids de actividades desplegadas.
  - `tlv2.pclosed` — aliados con el panel plegado.
  - `cse.tema` — modo día/noche (lo maneja `tema.js`).
  - Los filtros no se guardan.
- **Modo día / noche:** interruptor ☀/☾ que inserta el script externo `Tema/tema.js` (común a todos los tableros).
- **Textos de ayuda:** subtítulo del encabezado, tooltips de las casillas y leyenda, citados arriba.

## Reglas de cálculo
- **Estado de una actividad** (función `estado`, con e = `pctEjec`, p = `pctProg`, evaluado en este orden):
  1. e ≥ 0,995 → **Completa** (`comp`).
  2. e < p − 0,05 → **Con atraso** (`atr`) — más de 5 puntos porcentuales por debajo de lo programado.
  3. e > 0,005 → **En progreso** (`prog`).
  4. En otro caso → **Pendiente** (`pend`).
- **Color de barra** (`barColor`): completa → #22ffb8; con atraso → #ff3d7f; lo demás → color del aliado.
- **Umbral del Δ en rojo:** (ejecutado − programado) < −5 pp (tarjetas de aliado, cabecera de panel, tooltip y ventana).
- **«Abierta»:** ejecutado < 99,5 %.
- **«Vence en 30 días»:** `fin` ≥ hoy y `fin` − hoy ≤ 30 días.
- **«Cerrada antes de la ventana»** (`_legacy`): `fin` anterior al 01-jul-2026 y ejecutado ≥ 99,5 %.
- **«Hoja»:** actividad sin hijas.
- **Hito:** `duracion` = 0 y `comienzo` = `fin`.
- **Avance del aliado** (`stats` / `wavg`): el oficial de `resumen` si existe; si no, promedio ponderado por duración de las madres vigentes.
- **Avance global** (`renderKPIs`): promedio simple de los aliados (no ponderado).
- **Redondeo de %** (`pct`): entero más cercano. Formato de fecha (`fdate`): dd-mmm-aa.
- **Parada de planta:** 10-oct-2026 (fija en el código).
- **Escalas:** 4 / 7 / 13 px por día. Ventana fija 01-jul-2026 → 31-mar-2027.

## Dudas / cosas que el código no deja claro
- Los botones «Mostrar hasta» no dejan marcado cuál está activo (el código solo marca el zoom); no se puede saber si es intencional.
- Con filtro de Estado / búsqueda / Solo RC, las actividades madre se muestran aunque estén «cerradas antes de jul-26» y la casilla de ocultarlas esté encendida (solo se exige a la actividad que coincide).
- `resumen.pronostico` se calcula en `stats` (`pron`) pero no se muestra en ningún sitio; `resumen.descripcion` (alcance del contrato) tampoco.
- El texto «promedio de los 8 aliados» está fijo aunque el número de aliados sale de los datos.
- De `tema.js` solo se revisó el inicio y el final del archivo.
