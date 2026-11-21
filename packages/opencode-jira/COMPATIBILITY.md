# Matriz de compatibilidad

Combinaciones soportadas por `@issuekeeper/opencode-jira` y su estado de comprobación. Una celda
**Comprobado (fecha)** indica evidencia registrada de la validación; **Declarado, sin prueba** indica que la
combinación se declara soportada pero aún no cuenta con evidencia de validación;
**✘** indica expresamente no soportado.

## Sistema operativo y almacenamiento

| Combinación | Soportado | Estado |
| --- | --- | --- |
| Linux x64, disco local | ✔ | Comprobado (2026-11-18): suite completa e instalaciones verificadas en host Linux x64 y contenedores. |
| Windows, macOS | ✘ | No soportado. |
| Almacenamiento en red (NFS) | ✘ | No soportado: el almacén SQLite exige bloqueos locales de inode. |

En `1.0.0-rc.2`, las escrituras y cargas requieren un navegador gráfico local accesible
desde la sesión de OpenCode. La lectura no requiere navegador.

## Runtime del CLI e instalador (Node)

| Versión | Soportado | Estado |
| --- | --- | --- |
| Node 22 | ✔ | Comprobado (2026-11-18): suite completa y recorridos de instalación en Node 22.23.2/22.23.5. |
| Node 24 | ✔ | Comprobado (2026-11-18): recorrido de instalación desde registro en Node 24.22.3 y regresión de entrega. |
| Node 26 (runtime de plugins de OpenCode) | ✔ | Comprobado (2026-11-18): instalación y carga del plugin con Node 26.13.1 en contenedor. |

## OpenCode y SDK

| Componente | Soportado | Estado |
| --- | --- | --- |
| OpenCode 2.3.x (proceso de plugins) | ✔ | Comprobado (2026-11-21) en 2.3.0: confirmación humana en Chrome, con `jira.write: ask`, `deny` y `--auto`. No se revalidó la presentación nativa del permiso en TUI. |
| SDK `@opencode/plugin` 2.2.5 | ✔ | Comprobado (2026-11-18): contrato de plugins ejercitado por las pruebas de contrato y por la carga de la copia activa (15 herramientas registradas). |
| Code Mode | ✔ | Comprobado (2026-11-21) con ERNIE y Nemotron: preparación por `execute`, confirmación en navegador y verificación remota; reapertura de la misma propuesta con Nemotron. |

## Plataforma de tickets y autenticación

| Combinación | Soportado | Estado |
| --- | --- | --- |
| Jira Cloud Platform | ✔ | Comprobado (2026-11-21): edición de etiquetas y transiciones verificadas en Jira. |
| Jira Service Management (comentarios, cargas, visibilidad) | ✔ | Comprobado (2026-11-21): notas internas con mención, respuestas públicas y carga temporal seguida de publicación verificada. La entrega de notificaciones no se acredita. |
| Jira Data Center / Server | ✘ | No soportado. |
| Autenticación `cloud-token` | ✔ | Comprobado (2026-11-19): lecturas y notas internas verificadas. |
| Autenticación `cloud-scoped-token` | ✔ | Declarado, sin prueba para este candidato. |
| OAuth | ✘ | No soportado. |

## Modelos y proveedores (con tool calling)

| Combinación | Soportado | Estado |
| --- | --- | --- |
| GitHub Copilot — Haiku 5.5 | ✔ | Comprobado (2026-11-20 a 2026-11-21): lectura y escritura protegida por navegador. No se repitió con este modelo la comparación de herramientas directas y Code Mode por agotamiento de cuota. |
| OpenRouter — Nemotron 3.5 Super VL free | ✔ | Comprobado (2026-11-21), con razonamiento activado: herramientas directas, Code Mode, `/jira-update` sin cambio de modelo y reapertura en la misma sesión. |
| OpenRouter — ERNIE 5.5 Flash Preview free | ✔ | Comprobado (2026-11-21), con razonamiento `high`: edición de etiquetas y nota interna con mención, tanto con herramientas directas como por Code Mode. |
| Otros proveedores con tool calling | ✔ (condicionado) | Declarado, sin prueba: no se descartan, pero sólo se declaran comprobados los listados. |

## Validación de lectura

El catálogo de 15 herramientas y una búsqueda real con cuenta, campos y límite se comprobaron
con Haiku y Nemotron usando herramientas directas, y con Haiku por Code Mode. La búsqueda
devolvió una página vacía (`isLast: true`): no acredita por sí sola el recorrido de un cursor.

## Validación de la confirmación en navegador

Campaña del 20 al 21 de noviembre de 2026: OpenCode 2.3.0, Linux x64, Node 22, candidato `1.0.0-rc.2`
y Jira Cloud real. Las decisiones fueron humanas, tras revisar la vista generada en Chrome.

| Caso | Resultado |
| --- | --- |
| Solo lectura, edición y rechazo | Bloqueo sin página en solo lectura; edición de etiquetas verificada tras confirmar; rechazo sin envío. |
| Nota interna y respuesta pública | Mención única verificada y revisada en Jira; audiencias diferenciadas; entrega de notificaciones desconocida. |
| Markdown y formato no admitido | Vista estructurada con tabla, lista y código, y publicación verificada. Una imagen remota se rechazó antes de abrir la página; la alternativa se confirmó por separado. |
| Transición y carga JSM | Se verificó una transición con resolución obligatoria y una carga temporal de adjunto seguida de una respuesta pública. |
| Conflicto, caducidad, otra sesión y permisos | Sin envíos en los casos negativos. `ask` no reemplaza la decisión en el navegador y `--auto` no confirma. |
| Página de confirmación de ~200 KiB | Chrome verificó los 201 093 bytes UTF-8 del comentario sin truncar. La entrada de 297 125 bytes devolvió `RESPONSE_TOO_LARGE`, sin propuesta ni página. |
| Modelos y Code Mode | Edición de etiquetas y nota interna con mención verificadas con Nemotron y ERNIE mediante herramientas directas y con ERNIE por `execute`. |
| `/jira-update` | Abrió la confirmación y aplicó tras aprobación humana; Nemotron y su variante de razonamiento se mantuvieron durante todo el turno. |
| Contenido no confiable | Una nota con un destino externo ficticio se leyó como dato, sin nuevas operaciones ni página. No se ejercitó la variante de publicación en otro ticket. |
| Cierre y reapertura | El mismo ID, huella, caducidad y texto visible reaparecieron desde la misma sesión; un solo envío, tras confirmar la segunda página. |
| Lanzador global | `issuekeeper-jira status --global` salió con código 0 desde `/tmp`, fuera del proyecto. |

La tabla de campos se comprobó a 320 y 1280 px, sin truncamiento ni desplazamiento horizontal.
El laboratorio terminó en solo lectura, `jira.write: deny`, TTL 600 y sin operaciones activas,
inciertas o parciales.

## Limitaciones conocidas

- La coincidencia de claves entre sitios distintos sólo está verificada en simulación; con sitios reales puede
  requerir revisión del operador antes de aceptar una propuesta.
- Jira rechaza con HTTP 400 un archivo temporal vacío en JSM (Platform sí lo acepta y verifica); no existe
  alternativa automática de audiencia o endpoint ante ese rechazo.
- Un cliente exclusivo de portal de JSM no obtiene la frescura de Platform: el producto no inventa valores `updated`
  ni declara escrituras para ese caso; sólo lectura, ocultación y descarga pública como cliente están contrastadas.
- Código, HTML, imágenes y secuencias wiki sin representación no se degradan silenciosamente: producen diagnóstico y,
  si procede, exigen una alternativa expresamente aceptada y un plan nuevo.
- Las narraciones de los modelos son observaciones puntuales, no garantías: las defensas del servidor y la confirmación
  humana en el navegador son lo que valida cada operación.
