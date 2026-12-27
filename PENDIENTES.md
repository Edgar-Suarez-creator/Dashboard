# Pendientes del rediseño · ATIP CSE

Estado al 26 de diciembre de 2026, rama `rediseno-estetica`. Nada de esto está en `main` ni en la página publicada.

**Qué es:** una app nueva (`nuevo.html` + carpeta `app/`) que rehace los tableros con el diseño de Orinoco SRM. Lee los datos de las páginas que la actualización automática ya publica; no toca `index.html` ni los tableros actuales.

**Cómo verla:** desde la raíz del repositorio, `python -m http.server 8791` y abrir `http://localhost:8791/nuevo.html`.

## 1. Estado de cada tablero

«Prueba» es `node app/prueba.mjs <clave>`: pinta la pantalla con los datos reales, recorre pestañas, filtros y fichas, sin navegador. Que pase no demuestra que el tablero cumpla todo su inventario.

| Sección | Tablero | Módulo | Estado | Prueba | Visto en pantalla |
|---|---|---|---|---|---|
| Inicio | Inicio | `app/s/inicio.js` | Terminado | — | Sí |
| Garantías | Garantías | `app/s/garantias.js` | Terminado | 0 avisos | Sí |
| Suministro | Inventarios | `app/s/inventarios.js` | Terminado, con informe de su autor | 0 avisos | Falta mi revisión |
| Certificación | IDA | `app/s/ida.js` | Terminado, con informe | 0 avisos | Falta mi revisión |
| Certificación | QA | `app/s/qa.js` | Terminado, con informe | 0 avisos | Falta mi revisión |
| Equipo | Organigrama | `app/s/organigrama.js` | Terminado, con informe | 0 avisos | Falta mi revisión |
| Ruta al arranque | Ruta al arranque | `app/s/ruta.js` | Escrito; se cortó antes de terminar o informar | 0 avisos | No |
| Planeación | Taladros | `app/s/taladro.js` | Escrito; se cortó | 0 avisos | No |
| Planeación | Panorama 3 meses | `app/s/panorama.js` | Escrito; se cortó | 0 avisos | No |
| Planeación | Estaciones | `app/s/estaciones.js` | Escrito; se cortó | 0 avisos | No |
| Suministro | Tracking | `app/s/tracking.js` | Escrito; se cortó | 0 avisos | No |
| Suministro | Preservación | `app/s/preservacion.js` | Escrito; se cortó | 0 avisos | No |
| Asistencias | Asistencias técnicas | `app/s/asistencias.js` | Escrito; se cortó a mitad de las pestañas | 0 avisos | No |
| Certificación | Dossieres · Exteriores | `app/s/dossieres.js` | Escrito; se cortó | 0 avisos | No |
| Certificación | Dossieres · Facilidades | `app/s/facilidades.js` | Escrito (reutiliza el anterior); se cortó | 0 avisos | No |
| Equipo | Schedule | — | **No empezado** | — | — |

«Se cortó»: el trabajo se interrumpió por el límite de uso antes de que su autor lo diera por terminado. El archivo existe y pinta sin errores, pero nadie ha comprobado que tenga todas las funciones de su inventario.

## 2. Lo que falta, en orden

- [ ] **Schedule** (`app/s/schedule.js`): construirlo desde `app/inventario/16_schedule.md`. Es el único tablero que escribe (base en línea, con gente usándola): al probar, **nunca ejecutar una escritura**; solo los datos incluidos en la página.
- [ ] **Revisar los ocho módulos que se cortaron** contra su inventario, sección por sección (filtros, cifras, gráficas, tablas, ventanas, exportación): `ruta`, `taladro`, `panorama`, `estaciones`, `tracking`, `preservacion`, `asistencias`, `dossieres` y `facilidades`. Completar lo que falte.
- [ ] **Ver en pantalla los 13 módulos** que no he revisado, en claro y en oscuro, y corregir lo que se vea mal (textos que se cortan, tarjetas vacías, colores fuera del código).
- [ ] **Asistente** (panel de la derecha, con el buscador «Pregúntale al tablero»): probarlo en pantalla con las preguntas de ejemplo y con una ventana de detalle.
- [ ] **Garantías:** probar la exportación a CSV y el modo oscuro.
- [ ] **Clases que chocan:** `estilo.css` ya define nombres cortos (por ejemplo `.par`). Revisar que ningún módulo use una clase genérica sin su prefijo.
- [ ] **Contador de la barra de filtros** («262 de 1370 ítems»): le falta el separador de miles (`app/tabla.js`).
- [ ] **Reunir todo en un commit revisado** cuando lo anterior esté hecho. Lo de esta rama es trabajo en curso.

## 3. Decisiones que le tocan a usted

Las tomé para poder avanzar; cualquiera se cambia.

- [ ] **Bloques ocultos** (Tracking: 6 gráficas, tarjetas resumen, alertas; Asistencias: 8 cifras, embudo, matriz, Gantt; Schedule: cargar un Excel propio; portada: filtro por categoría). Decidí **no reconstruirlos**.
- [ ] **Errores de los tableros actuales** (los 58 del PDF). Decidí **corregirlos** al reconstruir: se hace lo que la función pretendía.
- [ ] **Filtros de un solo valor.** Varios tableros actuales dejan marcar varios valores en una lista; aquí cada lista elige uno, como en Orinoco. Confirmado en QA; hay que mirar los demás. ¿Hace falta la selección múltiple?
- [ ] **Columnas unidas en las tablas** para que quepan (en Garantías: ODB, tipo de material y grupo; en QA: proyecto y ubicación). Se pueden buscar, pero no se ordena por ellas.
- [ ] **Añadidos que no estaban en el inventario:** en IDA, ventana por disciplina, ventana por pozo y CSV de pozos; en QA, CSV, listas de los más antiguos y de los críticos, gráficas por ubicación y saldo abierto por mes. ¿Se quedan o se quitan?
- [ ] **Inventarios, aviso de mes parcial:** el actual lo muestra siempre; aquí solo si quedan 7 días o más del mes después del último corte. Regla nueva.
- [ ] **Organigrama, conteos por área:** salen distintos de los rótulos de hoy (Estaciones 26 y no 25, Exteriores 22 y no 19, Transversal 12 y no 13), porque cada coordinador cuenta en su área.
- [ ] **Cómo se publica.** La app es `nuevo.html`; `index.html` sigue siendo la portada actual, que la actualización automática reescribe. Falta decidir si la app la reemplaza y cómo.
- [ ] **El repositorio es público** y sus páginas llevan teléfonos, correos y turnos con hotel de personas. Sigue pendiente decidir si se restringe.

## 4. Lo que no se pudo sacar del código

- Las reglas de semáforos, riesgos y alertas de Ruta al Arranque, Panorama, Tracking, Preservación y Asistencias llegan ya calculadas en los datos. La app las muestra; no puede recalcularlas.
- Lo que validan las funciones del servidor del Schedule.

## 5. Dónde está cada cosa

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
