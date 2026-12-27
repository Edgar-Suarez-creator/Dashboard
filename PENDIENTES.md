# Pendientes del rediseño · ATIP CSE

Estado al 26 de diciembre de 2026, rama `rediseno-estetica`. Nada de esto está en `main` ni en la página publicada.

**Qué es:** una app nueva (`nuevo.html` + carpeta `app/`) que rehace los tableros con el diseño de Orinoco SRM. Lee los datos de las páginas que la actualización automática ya publica; no toca `index.html` ni los tableros actuales.

**Cómo verla:** desde la raíz del repositorio, `python -m http.server 8791` y abrir `http://localhost:8791/nuevo.html`.

## 1. Estado de cada tablero

«Prueba» es `node app/prueba.mjs <clave>`: pinta la pantalla con los datos reales y recorre pestañas, filtros y fichas, sin navegador. Las 15 claves que existen pasan con 0 avisos. Que pase no demuestra que el tablero cumpla todo su inventario ni que se vea bien.

| Sección | Tablero | Módulo (`app/s/`) | Estado |
|---|---|---|---|
| Inicio | Inicio | `inicio.js` | Terminado y visto en pantalla |
| Garantías | Garantías | `garantias.js` | Terminado y visto en pantalla |
| Suministro | Tracking | `tracking.js` | Terminado, con informe · **falta verlo en pantalla** |
| Suministro | Inventarios | `inventarios.js` | Terminado, con informe · falta verlo en pantalla |
| Suministro | Preservación | `preservacion.js` | Terminado, con informe · falta verlo dentro de la app |
| Planeación | Taladros | `taladro.js` | Terminado, con informe · falta verlo en pantalla |
| Asistencias | Asistencias técnicas | `asistencias.js` | Terminado, con informe · falta verlo en pantalla |
| Certificación | Dossieres · Exteriores | `dossieres.js` | Terminado, con informe · falta verlo en pantalla |
| Certificación | Dossieres · Facilidades | `facilidades.js` | Terminado, con informe · solo probado por script |
| Certificación | IDA | `ida.js` | Terminado, con informe · falta verlo en pantalla |
| Certificación | QA | `qa.js` | Terminado, con informe · falta verlo en pantalla |
| Equipo | Organigrama | `organigrama.js` | Terminado, con informe · falta verlo en pantalla |
| Ruta al arranque | Ruta al arranque | `ruta.js` | **A medias:** escrito, se detuvo mientras se repasaba contra su inventario |
| Planeación | Panorama 3 meses | `panorama.js` | **A medias:** escrito, se detuvo mientras se repasaba contra su inventario |
| Planeación | Estaciones | `estaciones.js` | **A medias:** escrito, se detuvo mientras se repasaba contra su inventario |
| Equipo | Schedule | — | **No empezado** |

«Con informe»: quien lo construyó lo comparó con su inventario y dejó dicho qué quedó y qué no (sección 4). «Falta verlo en pantalla»: no lo he abierto yo en la app para comprobar que se ve y funciona.

## 2. Lo que falta, en orden

- [ ] **Schedule** (`app/s/schedule.js`): construirlo desde `app/inventario/16_schedule.md`. Es el único tablero que escribe (base en línea, con gente usándola): al probar, **nunca ejecutar una escritura**; solo los datos incluidos en la página. No copiar al código la dirección ni la clave de la base: leerlas de la página publicada.
- [ ] **Ruta al arranque, Panorama y Estaciones:** terminar el repaso contra su inventario, sección por sección (`02_ruta_arranque.md`, `04_panorama.md`, `05_timeline_estaciones.md`), y completar lo que falte. No tienen informe.
- [ ] **Ver en pantalla los 13 módulos** que no he revisado, en claro y en oscuro, y corregir lo que se vea mal (textos que se cortan, tarjetas vacías, colores fuera del código).
- [ ] **Asistente** (panel de la derecha, con el buscador «Pregúntale al tablero»): probarlo en pantalla con las preguntas de ejemplo y con una ventana de detalle.
- [ ] **Exportaciones a CSV:** ninguna se ha descargado de verdad (Garantías, Tracking, Preservación, Dossieres, IDA, QA).
- [ ] **Línea de tiempo común** (`gantt` en `app/comun.js` y `.gg` en `app/estilo.css`): deja 8 px a la izquierda por donde asoman las barras al desplazar. Taladros lo anuló en su propio CSS; conviene corregirlo en el común.
- [ ] **Curvas** (`lineas` en `app/comun.js`): el eje deja la curva a media altura cuando el máximo queda lejos del tope redondo (tope 2.000 para 1.064). Preservación escribió su propia curva por eso.
- [ ] **Números** (`num` en `app/util.js`): `toLocaleString` es lo más lento con muchos datos; Tracking definió los suyos. Conviene llevar ese cambio al común.
- [ ] **Clases que chocan:** `estilo.css` ya define nombres cortos (por ejemplo `.par`). Revisar que ningún módulo use una clase genérica sin su prefijo.
- [ ] **Contador de la barra de filtros** («262 de 1370 ítems»): le falta el separador de miles (`app/tabla.js`).
- [ ] **Tabla HC1 de Facilidades:** desborda 7 px a 1.440 px de ancho.

## 3. Decisiones que le tocan a usted

Las tomé, o las tomó quien construyó cada tablero, para poder avanzar; cualquiera se cambia.

- [ ] **Bloques ocultos** (Tracking: 6 gráficas, tarjetas resumen, alertas; Asistencias: 8 cifras, embudo, matriz, Gantt; Schedule: cargar un Excel propio; portada: filtro por categoría). **No se reconstruyeron.**
- [ ] **Errores de los tableros actuales** (los 58 del PDF). Se **corrigen** al reconstruir: se hace lo que la función pretendía.
- [ ] **Filtros de un solo valor.** Los tableros actuales dejan marcar varios valores en una lista; aquí cada lista elige uno, como en Orinoco. Pasa en QA, Asistencias y Tracking (donde tampoco se pueden elegir varias ODB). Si hace falta la selección múltiple, se añade una vez en `app/tabla.js`.
- [ ] **Columnas unidas en las tablas** para que quepan sin desplazamiento lateral. Se buscan y se filtran, pero no se ordena por ellas: Garantías (ODB, tipo de material, grupo), QA (proyecto, ubicación), Asistencias (vendor, próximo día, semáforo), Tracking (especialidad, proveedor, módulo, subproyecto), Preservación (fabricante, área, especialidad, próxima rutina), Dossieres (subproyecto, fecha). La alternativa es la tabla ancha con desplazamiento.
- [ ] **Verde en las insignias.** «Cerrada», «Ejecutada» y «Hoy» salen en verde: es el verde que trae Orinoco para lo que cumple, y lo usan nueve módulos. Si debe quedar solo negro, naranja y gris, se cambia en un lugar (`.ins.e-ELEGIBLE` en `app/estilo.css`).
- [ ] **Añadidos que no estaban en el inventario** (ver sección 4): en IDA, QA, Tracking, Taladros y Asistencias. ¿Se quedan o se quitan?
- [ ] **Cómo se publica.** La app es `nuevo.html`; `index.html` sigue siendo la portada actual, que la actualización automática reescribe. Falta decidir si la app la reemplaza y cómo.
- [ ] **El repositorio es público** y sus páginas llevan teléfonos, correos y turnos con hotel de personas. Sigue pendiente decidir si se restringe.

## 4. Qué cambió en cada tablero frente al actual

Según el informe de quien lo construyó; nada de esto lo he comprobado en pantalla, salvo Garantías.

**Garantías** · pestañas Resumen, Proveedores y equipos, Tiempo de cierre, Cambios del corte.
- «Tiempo medio de cierre» muestra las cerradas de la más lenta a la más rápida (en el actual dañaba la tabla).

**Inventarios** · Resumen, Sistemas y materiales, Evolución, Cambios del corte.
- El aviso de mes parcial solo sale si quedan 7 días o más del mes después del último corte; el actual lo muestra siempre. Regla nueva.
- El grupo «(sin dato)» ya filtra esos registros; este corte no trae campos vacíos, así que no se probó con datos reales.
- «Troncal / PAD» no se borra solo al cambiar Clasificación 1 desde la lista.

**IDA** · Resumen, Curvas semanales, Subactividades, Pozos.
- El número de pozos se cuenta (66); «Fecha RSPA» no se muestra mientras todas valgan 1970-01-01.
- El rango de fechas del título dice «S00 a S21 · 22 semanas»: los datos solo traen semanas.
- Sin color por disciplina: negro 70 % o más, gris 40 a 70 %, naranja menos de 40 %.
- Añadidos: ventana por disciplina, ventana por pozo, «% del programado» y CSV de pozos.

**QA** · Resumen, Aspectos relevantes, NCR / OBS / PNC, Dossier, Solicitudes técnicas.
- Donas y medidores pasaron a cifras con barra o a barras.
- «Antigüedad de abiertas» usa la fecha de corte; Solicitudes tiene filtro de estado; Dossier, un solo filtro de ejecutor.
- En NCR, la columna de días muestra días entre hallazgo y cierre o días abierto al corte: el campo original viene en 0 en las 171 filas.
- Añadidos: CSV, listas de los más antiguos y de los críticos con más atraso, gráficas por ubicación, saldo abierto por mes.

**Organigrama** · Organigrama, Por área, Lista.
- Los totales se cuentan de las tarjetas: Estaciones 26 (no 25), Exteriores 22 (no 19), Transversal 12 (no 13), porque cada coordinador cuenta en su área. Suman 83.
- La cédula no se muestra (quité el campo de la ficha).
- Las fotos se pintan como miniaturas hechas una vez, para no mover 5,7 MB en cada repintado.
- Corte 16 oct 2026 y generado 19 jun 2026 se contradicen en el origen; se muestra el corte.

**Asistencias técnicas** · Resumen, Asistencias, Calendario, Contratos, Bitácora.
- Los contratos «Suspendida» son categoría propia; la etapa 3 cae en el mismo grupo en la tabla y en la gráfica por vendor.
- «Centauros» aparece como «Estaciones» en todo el tablero.
- Los contadores de las pestañas van siempre filtrados.
- Añadidos: el mes de «Días por mes» abre su ventana; las barras y filas de ODS abren la ventana de la ODS.

**Tracking** · Resumen, Sin comprar, ODB, Cambios del corte.
- Las tablas B y D del actual son una sola tabla de ODB con selector Abiertas / Con líneas pendientes / Todas.
- «ODB por estado» ya no es ventana: lleva a la pestaña ODB con ese estado puesto.
- Cifras, barras y matriz filtran la pantalla en vez de abrir una lista.
- La dona pasó a barras por etapa.
- La ficha de línea muestra «Planeación precontractual».
- Añadido: interruptor «Llegada vencida».

**Preservación** · Resumen, Programación, Equipos, Rutinas, Riesgo, Cambios del corte.
- El botón de horizonte dice «Desde abr 26»; «Bodega aliado construcción» cuenta en «En bodega»; `OTR` aparece como «Otra rutina».
- Los dos CSV están en la cabecera.
- La tabla de cambios cuenta todo el anexo, con entregados (28 en riesgo alto); el Resumen los excluye por defecto (11). Igual que en el actual; puede confundir.

**Taladros** · RyC, Ruta de construcción, Comparación.
- Las cifras de RyC responden a los filtros (en el actual son fijas).
- El tipo de evento se lee en el alto de la barra y en la etiqueta, no en el color.
- «Taladro 4», sin datos, queda solo en la nota de la fuente.
- No se rehicieron las franjas semanales de fondo ni los botones de plegar por taladro (hay uno general). El arrastre con el ratón no se probó.
- Añadidos: interruptores «Perforan en 30 días» y «Terminaron después del plan»; ventana del clúster de construcción.

**Dossieres (Exteriores y Facilidades)** · HC1, AC1, Dossieres, Pendientes, Certificados, Comparativa, Cambios del corte. Un solo código (`dossieres.js`); `facilidades.js` trae sus diferencias.
- «Quitar filtros» quita todos; las matrices y «Avance por módulo» respetan todos los filtros; «Pendientes abiertos» lleva a Pendientes.
- Las dos gráficas de Comparativa quedaron como mini columnas dentro de las cinco cifras.
- Se perdieron el zoom por arrastre de las curvas S (hay selector «Todo / 24 meses») y la descarga de la curva como imagen.
- El fondo de las matrices usa una sola escala para toda la matriz, no una por columna.
- El estatus de dossier vacío o «EN PROCESO» cuenta como Pendiente en los dos tableros.

## 5. Lo que no se pudo sacar del código

- Las reglas de semáforos, riesgos y alertas de Ruta al Arranque, Panorama, Tracking, Preservación y Asistencias llegan ya calculadas en los datos. La app las muestra; no puede recalcularlas.
- Lo que validan las funciones del servidor del Schedule.

## 6. Dónde está cada cosa

- `app/GUIA.md`: contrato de un módulo, piezas disponibles y reglas de diseño. Leerla antes de tocar un tablero.
- `app/inventario/INVENTARIO.md`: lista completa de funciones de las 17 piezas; hay también un archivo por pieza.
- `app/inventario/Errores_tableros_ATIP_CSE.pdf`: los 58 errores de los tableros actuales.
- `app/secciones.js`: el menú y a qué página publicada corresponde cada tablero.
- `app/estilo.css`, `app/tabla.js`, `app/graficos.js`, `app/util.js`: copiados de Orinoco SRM; `app/comun.js`: lo que se añadió.

Para seguir con un tablero:

```
node --check app/s/<clave>.js
node app/prueba.mjs <clave>
```
