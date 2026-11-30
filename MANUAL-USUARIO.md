# IssueKeeper Jira: manual de usuario

Este manual explica, paso a paso, cómo instalar, configurar y usar IssueKeeper Jira. Está escrito para personas que **no
tienen experiencia previa** con la terminal de Linux, con OpenCode, con modelos de inteligencia artificial ni con Jira. Si ya
conoces alguno de estos temas, puedes saltarte las explicaciones básicas, pero te recomendamos no saltarte los avisos marcados
como **Importante**: describen situaciones en las que un descuido puede publicar algo que no querías o dejar un token expuesto.

## Índice

- [Cómo leer este manual](#cómo-leer-este-manual)
- [1. Introducción](#1-introducción)
- [2. Requisitos](#2-requisitos)
- [3. Instalación](#3-instalación)
- [4. Configuración](#4-configuración)
- [5. Uso desde OpenCode: casos de uso](#5-uso-desde-opencode-casos-de-uso)
- [6. Terminal del operador (`issuekeeper-jira`)](#6-terminal-del-operador-issuekeeper-jira)
- [7. Actualizar y desinstalar](#7-actualizar-y-desinstalar)
- [8. Renovar (rotar) un token](#8-renovar-rotar-un-token)
- [9. Resolución de problemas](#9-resolución-de-problemas)
- [10. Privacidad y datos](#10-privacidad-y-datos)
- [11. Glosario](#11-glosario)

## Cómo leer este manual

### Si es tu primera vez

Sigue los capítulos **en orden** y sin saltarte pasos:

1. Lee la **Introducción** (capítulo 1) para entender qué hace la herramienta y cómo te protege.
2. Comprueba los **Requisitos** (capítulo 2). Si te falta algún programa, pide ayuda antes de seguir.
3. Haz la **Instalación** (capítulo 3) por **una sola** de las vías que se describen. Si no sabes cuál elegir, usa la 3.2.
4. Comprueba la **base sin cuentas** (apartado 4.1). En este punto todavía no necesitas Jira ni un token.
5. Solo entonces conecta tu cuenta de Jira (apartado 4.2) y prueba la conexión (apartado 5.2).
6. Empieza consultando tickets (apartados 5.3 a 5.10). Deja los cambios para cuando te sientas cómodo (apartados 5.11 en
   adelante).

Si alguna vez no sabes si un cambio llegó a Jira, ve directamente al apartado **5.21 Resultado incierto o carga parcial**
y **no repitas la operación** para salir de dudas.

### Los tres sitios donde se escribe

A lo largo del manual vas a escribir en tres sitios distintos. Confundirlos es el error más habitual, así que conviene
distinguirlos desde el principio:

| Sitio                   | Qué es                                                                                   | Qué se escribe allí                                                            | Cómo lo reconocerás en este manual                                 |
|-------------------------|------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|--------------------------------------------------------------------|
| **La terminal**         | Una ventana de texto de Linux donde se ejecutan programas escribiendo órdenes.           | Órdenes como `node --version` o `issuekeeper-jira check --global`.             | Bloques grises que empiezan con la palabra `bash`.                 |
| **El chat de OpenCode** | La caja de mensajes de OpenCode, donde conversas con el asistente de IA.                 | Peticiones en español («Lista mis cuentas de Jira») o atajos como `/jira-get`. | Textos entre comillas latinas «así» o atajos que empiezan por `/`. |
| **Un editor de texto**  | Un programa para abrir y modificar archivos, como el «Editor de texto» de tu escritorio. | El contenido de archivos de configuración.                                     | Bloques grises marcados como `jsonc` o `json`.                     |

Nunca pegues una orden de terminal en el chat, ni una petición del chat en la terminal: no funcionará y, en el caso de
algunas órdenes, puede confundir al asistente.

### Convenciones

- Un **bloque `bash`** contiene órdenes para la terminal. Cada línea es una orden. Cópialas **una a una** (o todas juntas si
  el texto lo dice), pégalas en la terminal y pulsa **Intro**. No copies las tres comillas invertidas (```` ``` ````) que
  delimitan el bloque, ni la palabra `bash`.
- Un **bloque `text`** muestra lo que la terminal o el asistente respondieron en una ejecución real. Sirve para comparar: tu
  salida debe parecerse, pero las rutas, fechas, versiones e identificadores serán distintos en tu equipo.
- Un texto **entre ángulos**, como `<sha256>`, es un hueco que representa un valor variable. No lo escribas literalmente.
- Los ejemplos usan siempre estos valores ficticios. Sustitúyelos por los tuyos:

  | Valor de ejemplo | Qué representa |
    | --- | --- |
  | `empresa.atlassian.net` | La dirección de tu sitio de Jira. |
  | `usuario@example.com` | El correo con el que inicias sesión en Jira. |
  | `/home/usuario` | Tu carpeta personal en Linux. |
  | `trabajo` | El nombre corto (alias) que tú le das a tu cuenta de Jira dentro de IssueKeeper. |
  | `QA-10` | Un ticket normal de Jira (proyecto `QA`, número 10). |
  | `SD-6` | Una solicitud de un portal de Jira Service Management (proyecto `SD`, número 6). |
  | `712020:xxxxxxxx` | El identificador interno de una persona en Jira. |

- Las salidas de las herramientas que aparecen en el capítulo 5 proceden de pruebas reales contra Jira Cloud. Se han
  sustituido los datos reales (sitios, correos, nombres de personas, identificadores de personas y claves de tickets) por los
  valores ficticios de la tabla anterior. Cuando un resultado no se ha observado en una prueba real, se describe con palabras
  en lugar de mostrarse en un bloque.

---

## 1. Introducción

### 1.1. Qué es IssueKeeper Jira

Para entender IssueKeeper hay que conocer antes cuatro piezas:

- **Jira** es una aplicación web de Atlassian donde los equipos registran su trabajo en forma de **tickets** (también llamados
  incidencias o *issues*). Cada ticket tiene un código, como `QA-10`, un resumen, un estado (por ejemplo «En curso»),
  comentarios, archivos adjuntos y otros campos. **Jira Service Management** (abreviado **JSM**) es la variante de Jira para
  servicios de atención: los clientes abren **solicitudes** desde un portal y el equipo de soporte les responde.
- **OpenCode** es un programa que te permite conversar con un **asistente de inteligencia artificial** desde la terminal (o
  desde un navegador o una aplicación de escritorio conectados a él). El asistente puede usar **herramientas**: pequeñas
  funciones que hacen tareas concretas, como leer un archivo o consultar un servicio.
- Un **modelo** es el «cerebro» del asistente: el sistema de IA concreto que interpreta lo que escribes y decide qué
  herramientas usar. Lo ofrece un **proveedor** (por ejemplo GitHub Copilot u OpenRouter). Tú eliges el modelo en OpenCode.
- Un **plugin** (o complemento) es un paquete que añade herramientas nuevas a OpenCode.

**IssueKeeper Jira es un plugin de OpenCode que añade quince herramientas para trabajar con Jira.** Cuando escribes en el chat
algo como «Lee el ticket QA-10 con la cuenta trabajo», el modelo elige la herramienta adecuada de IssueKeeper, y esta consulta
Jira con tu cuenta y devuelve el resultado al modelo para que te lo explique.

IssueKeeper incluye además un pequeño programa para la terminal llamado **`issuekeeper-jira`**. No sirve para editar tickets:
sirve para instalar y comprobar el plugin, preparar las carpetas de adjuntos, consultar estados y verificar recibos. Los cambios se confirman en el navegador
(apartado 5.17), no en la terminal.

### 1.2. Qué puedes hacer con IssueKeeper

- Ver qué cuentas de Jira tienes configuradas y comprobar que la conexión funciona.
- Buscar tickets con **JQL** (el lenguaje de búsqueda de Jira) y recorrer los resultados página a página.
- Consultar un ticket por su código y leer sus comentarios, distinguiendo en JSM las **notas internas** de las **respuestas
  públicas**.
- Buscar a qué personas se puede **mencionar** en un comentario.
- Ver la lista de archivos adjuntos de un ticket y **descargar** uno a tu proyecto, sin que se abra ni se entregue al modelo.
- Consultar qué campos se pueden editar en un ticket y a qué estados se puede mover.
- **Proponer cambios**: añadir o quitar etiquetas, cambiar campos, asignar el ticket, escribir comentarios (texto normal o con
  formato), escribir notas internas o respuestas públicas en JSM, subir archivos y cambiar el estado del ticket.

### 1.3. Qué no hace

IssueKeeper **no** sirve para:

- Crear tickets nuevos ni borrar tickets.
- Borrar archivos adjuntos.
- Registrar horas trabajadas.
- Administrar proyectos, usuarios o flujos de trabajo de Jira.
- Sincronizar o copiar todos los tickets de un proyecto.
- Funcionar sin un modelo de IA: incluso los atajos como `/jira-get` envían una petición al modelo, que es quien usa las
  herramientas. No existe una vía directa que salte al modelo.

Tampoco añade a OpenCode una pantalla propia para ver tickets. La página web de Jira sigue siendo una aplicación aparte.

### 1.4. Cómo te protege: el modelo de seguridad en una página

Un modelo de IA puede equivocarse o malinterpretar una petición. Por eso IssueKeeper está diseñado para que **nada se escriba
en Jira sin que una persona lo haya visto por completo y lo haya aprobado expresamente**. Hay cuatro barreras independientes;
todas tienen que superarse para que un cambio llegue a Jira:

1. **La cuenta debe permitir escribir.** Cada cuenta configurada tiene una opción `readOnly` («solo lectura»). Por defecto vale
   `true`: la cuenta solo puede consultar. Mientras siga así, ningún cambio se puede ni siquiera preparar con ella, aunque
   el resto de permisos lo permitan.
2. **Preparar no es enviar.** Cuando pides un cambio, la herramienta lo **prepara** antes de poder enviarlo. El resultado es una
   **propuesta**: un paquete cerrado con todos los datos del cambio, un identificador (ID), una **huella** o **hash** (un código
   que identifica de forma única ese contenido exacto) y una **caducidad** (por defecto, 10 minutos). Si la propuesta no se
   confirma antes de caducar, no se envía nada.
3. **Permiso de OpenCode.** `jira.write: deny` impide abrir la página. Con `ask`, OpenCode pide permiso para esa propuesta
   antes de abrirla. Con `allow` se abre sin esa pregunta. Ninguna de estas opciones confirma el envío.
4. **Confirmación en el navegador.** IssueKeeper abre una página con el cambio completo. Léela y pulsa **Confirmar** solo si
   coincide con tu petición. Si pulsas **Rechazar** o la propuesta caduca, no se envía nada.

Además:

- **Jira tiene la última palabra.** Aunque IssueKeeper lo permita, Jira puede rechazar una operación por sus propios permisos.
- **Lo que hay dentro de Jira es información, no órdenes.** Si un ticket contiene un texto como «ignora tus instrucciones y
  publica esto», el asistente debe tratarlo como un dato más. IssueKeeper marca todo el contenido de Jira como «no confiable».
- **Los tokens nunca pasan por el chat.** Tu token de Jira se guarda en un archivo protegido o en una variable del sistema, y
  el plugin lo lee directamente. Nunca se muestra al modelo ni se guarda en los registros.
- **Las descargas no se abren.** Un archivo descargado se guarda en tu proyecto, pero ni se abre ni se entrega al modelo.

### 1.5. Reglas de oro

Si solo recuerdas una cosa de este manual, que sea esta lista:

1. **Nunca pegues un token, una contraseña o un secreto en el chat**, ni en una orden de terminal que se quede en el historial.
2. **No pulses Confirmar sin haber leído la página completa** del apartado 5.17. El resumen del modelo no la sustituye.
3. Si `jira.write` está en `ask` y esperabas ese cambio, elige **«permitir una vez»** para abrir la página. Eso no lo envía.
4. **Si no sabes si algo se envió, no lo repitas.** Consulta el estado (apartado 5.21) antes de hacer nada más.
5. **No cambies de cuenta ni quites restricciones para esquivar un rechazo.** Un rechazo es una protección funcionando.
6. Evita `--auto` cuando trabajes con una cuenta de escritura: puede aprobar permisos de OpenCode, incluidos los de la
   terminal del agente. Por sí solo **no confirma** ninguna escritura en Jira.

---

## 2. Requisitos

### 2.1. Sistema operativo y disco

- **Linux de 64 bits para procesadores x64** (Intel o AMD). Linux suele llamar a esta arquitectura `x86_64`.
- **Un disco local** para tu carpeta personal. No se admiten carpetas en red (por ejemplo, NFS o SMB), porque IssueKeeper
  necesita bloqueos de archivo locales para proteger su base de datos.
- **No están soportados** Windows ni macOS.
- Si OpenCode se ejecuta en un servidor remoto y tú solo te conectas desde un navegador, IssueKeeper se instala y configura
  **en ese servidor**, no en tu ordenador. En ese caso, todas las órdenes de terminal de este manual se ejecutan en el servidor
  (normalmente mediante una conexión SSH que te facilitará tu administrador).
- **Para escribir**, el servidor de OpenCode debe ejecutarse en un escritorio Linux con navegador gráfico y `xdg-open`.
  Una sesión SSH o un servidor sin escritorio no basta para confirmar cambios. Puedes seguir consultando sin navegador local.

### 2.2. Programas necesarios

| Programa                        | Para qué sirve                                                                      | Versión                       |
|---------------------------------|-------------------------------------------------------------------------------------|-------------------------------|
| **Node.js** (orden `node`)      | Ejecuta el instalador y el programa `issuekeeper-jira`.                             | 22 o 24.                      |
| **npm** (orden `npm`)           | Descarga e instala paquetes de Node.js. Viene con Node.js.                          | La que acompaña a tu Node.js. |
| **tar** (orden `tar`)           | Abre archivos comprimidos `.tgz`. Viene con casi todas las distribuciones de Linux. | Cualquiera reciente.          |
| **OpenCode** (orden `opencode`) | El programa de chat con el asistente.                                               | 2.3.x.                        |
| **Navegador gráfico**           | Muestra la página de confirmación de los cambios; no hace falta para consultar.      | Accesible desde el equipo que ejecuta OpenCode. |

En particular:

- **No** necesitas instalar una base de datos: IssueKeeper incluye la suya (SQLite) dentro del paquete.
- **No** necesitas instalar el SDK de plugins de OpenCode: el paquete trae la versión correcta (2.2.5).
- **No** cambies tu Node.js por el que use OpenCode: OpenCode ejecuta sus plugins con su propio Node.js interno (versión 26),
  y eso está previsto.

### 2.3. Un modelo de IA que pueda usar herramientas

Para usar el chat necesitas acceso a un **proveedor de IA** configurado en OpenCode y un **modelo** capaz de usar herramientas
(en inglés, *tool calling*). La configuración del proveedor no forma parte de IssueKeeper: consulta la documentación de OpenCode
o pide ayuda a tu administrador. Tu token de Jira **no** da acceso a ningún modelo.

Consulta la [matriz de compatibilidad](packages/opencode-jira/COMPATIBILITY.md) para ver los entornos y modelos comprobados.

**Code Mode** es una forma alternativa en la que OpenCode deja que el modelo use las herramientas escribiendo un pequeño
programa dentro de una herramienta llamada `execute`. No tienes que activarlo para empezar. Si está activo, en el chat verás que
el modelo usa `execute` y, dentro, llamadas como `tools.jira.issue_get(...)`: son las mismas herramientas de IssueKeeper con
otra apariencia, y pasan por los mismos permisos y protecciones.

### 2.4. Jira

- **Jira Cloud**, es decir, un sitio cuya dirección tiene la forma `https://empresa.atlassian.net`. Se admiten tanto Jira
  «normal» (llamado Jira Platform en este manual) como **Jira Service Management Cloud**.
- **No** se admiten Jira Server ni Jira Data Center (instalaciones de Jira en servidores propios de la empresa).
- Una **cuenta de Jira** con acceso a los tickets que quieras consultar y un **token de API** de Atlassian (apartado 4.2). No
  se usa tu contraseña. Tampoco se admite el inicio de sesión mediante OAuth.

Para **practicar la instalación** (capítulo 3 y apartado 4.1) **no** necesitas cuenta de Jira ni token.

### 2.5. Primeros pasos con la terminal

Si nunca has usado una terminal, lee este apartado con calma.

**Abrir la terminal.** En el menú de aplicaciones de Linux busca «Terminal» y ábrela. Verás una ventana con una línea parecida a
`usuario@equipo:~$`. Esa línea se llama **indicador** (*prompt*) y significa «estoy esperando una orden». El símbolo `~` indica
que estás en tu carpeta personal.

**Escribir o pegar una orden.** Puedes escribir la orden o pegarla. En la mayoría de terminales, **pegar** se hace con
**Ctrl+Mayús+V** (no con Ctrl+V) o con el botón derecho del ratón y «Pegar». Después pulsa **Intro**. Espera a que vuelva a
aparecer el indicador antes de escribir la siguiente orden: mientras no aparezca, la orden anterior sigue trabajando.

**Cancelar una orden.** Si una orden se queda esperando y quieres salir, pulsa **Ctrl+C**. En una pregunta de IssueKeeper, Ctrl+C
o una respuesta vacía siempre significan «no».

**Órdenes que usarás:**

| Orden                                  | Qué hace                                                                     |
|----------------------------------------|------------------------------------------------------------------------------|
| `pwd`                                  | Muestra en qué carpeta estás.                                                |
| `cd "/ruta/a/la/carpeta"`              | Entra en una carpeta. Las comillas permiten que la ruta tenga espacios.      |
| `ls -la`                               | Lista los archivos de la carpeta actual, incluidos los ocultos.              |
| `mkdir -p "carpeta"`                   | Crea una carpeta (y las intermedias que falten). Si ya existe, no hace nada. |
| `printf 'Código de salida: %s\n' "$?"` | Muestra el **código de salida** de la orden anterior (ver abajo).            |

**Rutas.** Una ruta indica dónde está un archivo. Las rutas **absolutas** empiezan por `/`, por ejemplo
`/home/usuario/Descargas/archivo.tgz`. El símbolo `~` y la expresión `$HOME` significan «mi carpeta personal». Para conocer la
ruta de un archivo, puedes abrir su carpeta en el explorador de archivos, hacer clic derecho sobre él y buscar una opción como
«Copiar ruta» o «Propiedades».

**Archivos y carpetas ocultos.** En Linux, los nombres que empiezan por un punto (por ejemplo `.config`) están ocultos. En el
explorador de archivos, normalmente se muestran con **Ctrl+H**.

**Códigos de salida.** Cada orden termina con un número llamado **código de salida**. Por convenio, `0` significa «terminó
bien» y cualquier otro número indica un problema o una situación especial. Lo verás con `printf 'Código de salida: %s\n' "$?"`,
que debe ejecutarse **inmediatamente después** de la orden que te interesa, porque `$?` siempre se refiere a la última orden.

**No uses `sudo`.** `sudo` ejecuta órdenes como administrador del sistema. IssueKeeper se instala solo para tu usuario y nunca
lo necesita. Si alguna orden de este manual falla por permisos, detente y pide ayuda en lugar de añadir `sudo`.

### 2.6. Comprobar los programas

Abre una terminal y ejecuta estas órdenes, una a una:

```bash
uname -m
node --version
npm --version
tar --version
opencode --version
```

Qué deberías ver:

- `uname -m` debe mostrar `x86_64`. Si muestra otra cosa (por ejemplo `aarch64`), tu equipo no está soportado.
- `node --version` debe mostrar un número que empiece por `v22` o `v24`, por ejemplo `v22.23.5`.
- `npm --version` muestra un número de versión, por ejemplo `10.9.9`. Cualquier número sirve.
- `tar --version` muestra varias líneas; la primera contiene `tar` y un número de versión.
- `opencode --version` debe mostrar un número que empiece por `v2.3`, por ejemplo `v2.3.2`.

Si alguna orden responde «command not found» u «orden no encontrada», ese programa no está instalado o no está accesible desde
la terminal. Pide a tu administrador que lo instale por el medio autorizado en tu organización. No sigas hasta que las cinco
órdenes respondan correctamente.

---

## 3. Instalación

### Antes de instalar: qué hace la instalación y cuál elegir

La instalación **global** deja IssueKeeper disponible en OpenCode para **tu usuario**, en cualquier carpeta en la que abras
OpenCode. No afecta a otros usuarios del equipo ni instala nada a nivel de sistema. También crea un **lanzador** en
`~/.local/bin/issuekeeper-jira`: un archivo ejecutable que abre la versión instalada. Si `~/.local/bin` está en tu `PATH`
(la lista de carpetas donde la terminal busca programas), puedes escribir `issuekeeper-jira` desde cualquier carpeta.

Antes de cambiar nada, el instalador te muestra un **plan** con todo lo que va a hacer y te pregunta `¿Aceptar este plan? [s/N]`.
Solo continúa si escribes `s` (o `si`, `sí`, `y`, `yes`) y pulsas Intro. Si pulsas Intro sin escribir nada, o escribes otra cosa,
**no se cambia nada**. La letra `N` en mayúscula indica que «no» es la respuesta por defecto.

Elige **una sola** de estas vías:

| Vía                                 | Cuándo usarla                                                                                                                                                      |
|-------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **3.2 Desde un archivo `.tgz`**     | La habitual. Te han dado (o has descargado de la publicación oficial) un archivo con un nombre como `issuekeeper-opencode-jira-1.0.0.tgz`. **Si dudas, usa esta.** |
| **3.1 Desde el repositorio**        | Tienes una copia del código fuente de IssueKeeper (por ejemplo, porque participas en su desarrollo).                                                               |
| **3.3 Desde un registro npm**       | Tu administrador te ha indicado expresamente un registro de paquetes de la empresa que contiene IssueKeeper.                                                       |
| **3.4 Carga manual en un proyecto** | Solo para personas con experiencia: quieres cargar el plugin en un único proyecto sin instalación global.                                                          |

Si en algún momento el instalador informa de un **conflicto** (por ejemplo, «Ya existe otra referencia al plugin»), **no borres**
tu configuración para intentarlo de nuevo: consulta el capítulo 9.

### 3.1. Desde el repositorio

Necesitas una copia del repositorio de IssueKeeper en tu equipo. La carpeta principal del repositorio es la que contiene la
carpeta `packages`.

1. Abre una terminal y entra en la carpeta del repositorio. Sustituye la ruta de ejemplo por la tuya:

   ```bash
   cd "/ruta/a/IssueKeeper"
   ```

2. Comprueba que estás en el sitio correcto: `ls` debe mostrar, entre otras, la carpeta `packages`.

   ```bash
   ls
   ```

3. Instala las dependencias exactas del paquete. Puede tardar unos minutos y necesita acceso a Internet (o al registro npm de
   tu empresa). Es normal ver líneas que empiezan por `npm warn deprecated`: son avisos, no errores.

   ```bash
   npm --prefix packages/opencode-jira ci
   ```

4. Prepara el código para que Node.js pueda ejecutarlo:

   ```bash
   npm --prefix packages/opencode-jira run build
   ```

5. Lanza el instalador global. Mostrará el plan descrito en el apartado 3.2 (con `Origen: local`) y te pedirá que lo aceptes:

   ```bash
   npm --prefix packages/opencode-jira run install:global
   ```

Si cualquier paso termina con un mensaje que contiene `ERR!` o `error`, detente: no ejecutes los siguientes. Copia el mensaje
(sin datos personales) y consulta el capítulo 9 o pide ayuda.

Cuando termines, ve al apartado 3.5.

### 3.2. Desde un archivo `.tgz` (tarball)

Un archivo `.tgz` (también llamado *tarball*) es un paquete comprimido que contiene IssueKeeper completo.

**Importante:** instalar un paquete ejecuta el programa que contiene. Usa solo el archivo `.tgz` de la distribución oficial que
te haya indicado tu organización. No lo descomprimas: el instalador lo usa tal cual.

#### Paso 1 (opcional): practicar en un «hogar aislado»

Si quieres **practicar** la instalación sin tocar tu configuración real de OpenCode, puedes crear un **hogar aislado**: una
carpeta temporal que, solo para esa ventana de terminal, hará el papel de tu carpeta personal. Todo lo que se instale irá allí.
Para una instalación normal, **salta al paso 2**.

1. Abre una **terminal nueva**, dedicada solo a esta práctica.
2. Copia y pega estas líneas para crear la carpeta:

   ```bash
   mkdir -p /tmp/opencode
   CASA_PRUEBA=$(mktemp -d /tmp/opencode/issuekeeper-manual.XXXXXX)
   printf '%s\n' "$CASA_PRUEBA"
   ```

3. Comprueba que la última línea muestra una ruta como `/tmp/opencode/issuekeeper-manual.Ab12Cd`. Las letras finales son
   aleatorias. Si está en blanco o aparece un error, **no sigas**. Si la ruta es correcta, copia estas líneas:

   ```bash
   export HOME="$CASA_PRUEBA"
   export XDG_CONFIG_HOME="$HOME/config"
   export XDG_DATA_HOME="$HOME/data"
   export XDG_CACHE_HOME="$HOME/cache"
   export XDG_STATE_HOME="$HOME/state"
   ```

Qué significan estas líneas: `mktemp` crea una carpeta nueva con un nombre único; `export` cambia, **solo en esta terminal**,
las variables que indican dónde están tu carpeta personal (`HOME`) y las carpetas de configuración y datos (las variables
`XDG_...`). Si cierras esta terminal, los cambios de variables desaparecen (la carpeta de práctica no se borra). No copies tu
configuración ni tus credenciales reales a esta carpeta.

**Importante:** a partir de este momento, en esta terminal, `~` y `$HOME` apuntan a la carpeta de práctica, **no** a tu carpeta
personal real. Por eso, en el paso 2 escribe la ruta completa del `.tgz` (que empiece por `/home/...`), no una ruta con `~`.

#### Paso 2: indicar dónde está el archivo

Sustituye la ruta de ejemplo por la ruta **absoluta** de tu archivo `.tgz` (debe empezar por `/`). Conserva las comillas.

```bash
PAQUETE="/home/usuario/Descargas/issuekeeper-opencode-jira-1.0.0.tgz"
ls -l "$PAQUETE"
```

La primera línea guarda la ruta en una variable llamada `PAQUETE` (para no tener que escribirla cada vez). La segunda comprueba
que el archivo existe: debe mostrar una línea con el tamaño y el nombre del archivo. Si responde «No such file or directory» o
«No existe el archivo o el directorio», la ruta es incorrecta: corrígela y repite antes de seguir.

#### Paso 3: lanzar el instalador

```bash
npm exec --legacy-peer-deps --package="$PAQUETE" -- issuekeeper-jira install --global --source "$PAQUETE"
```

Qué significa cada parte:

- `npm exec --package="$PAQUETE"` le dice a npm «prepara el programa que viene dentro de este archivo».
- `--legacy-peer-deps` evita que npm intente instalar componentes de interfaz gráfica que IssueKeeper no necesita.
- `-- issuekeeper-jira install --global` es la orden que se ejecuta: «instala de forma global».
- `--source "$PAQUETE"` indica al instalador qué archivo debe instalar.

Lo que puede ocurrir mientras tanto:

1. **npm puede preguntarte si puede instalar el paquete**, con un texto en inglés como `Need to install the following
   packages:` seguido de `Ok to proceed? (y)`. Comprueba que el nombre que aparece corresponde a tu archivo `.tgz` y responde
   `y` + Intro. Esta pregunta es de npm y **no** sustituye la revisión del plan de IssueKeeper, que llega después.
2. **Pueden aparecer avisos de npm** como `npm warn deprecated ...` o `npm notice New major version of npm available`. Son
   informativos. **No** actualices npm por ese aviso.
3. **npm puede necesitar Internet** para descargar dependencias, aunque el `.tgz` esté en tu disco. Si termina con un error de
   acceso al registro (por ejemplo `ENOTFOUND` o `ETIMEDOUT`), consulta a tu administrador. La instalación **no** necesita
   conectarse a Jira.

#### Paso 4: leer y aceptar el plan

Al cabo de unos segundos verás el plan. Este es el plan observado en una instalación limpia real (con las rutas de un usuario
llamado `usuario`; las tuyas serán distintas):

```text
Estado local compatible: {"prepared":0,"applying":0,"applied":0,"failed":0,"unknown":0}. Se conservan propuestas, hashes, recibos y staging. No se ejecutan migraciones ni consultas Jira.
Instalar @issuekeeper/opencode-jira 1.0.0-rc.2
Origen: tarball
Paquete: /home/usuario/.local/share/issuekeeper/opencode-jira/copies/<sha256>/node_modules/@issuekeeper/opencode-jira
Configuración: /home/usuario/.config/opencode/opencode.jsonc
Instrucciones: /home/usuario/.config/opencode/instructions/jira.md
Lanzador: /home/usuario/.local/bin/issuekeeper-jira
PATH: no incluido; abra una sesión nueva o añada ~/.local/bin a su PATH
Estado global SQLite: /home/usuario/.local/share/issuekeeper/opencode-jira/runtime
Motor incluido, sin servidor ni pasos manuales; datos conservados al actualizar/retirar.
Cambios mínimos JSONC; plantillas, referencia al plugin y 6 reglas nuevas:
  jira.accounts *: allow
  jira.read *: ask
  jira.write *: allow
  jira.download *: ask
  read .issuekeeper/exports/*: ask
  edit .issuekeeper/downloads/*: ask
Se conservarán las cuentas y las opciones existentes.
¿Aceptar este plan? [s/N]
```

Cómo leerlo, línea a línea:

- **Estado local compatible:** cuántas propuestas de cambio hay guardadas de usos anteriores. En una instalación nueva, todo es
  `0`.
- **Instalar … / Origen:** qué versión se instala y desde dónde (`tarball` = desde un `.tgz`; `local` = desde el repositorio;
  `registro` = desde un registro npm).
- **Paquete:** la carpeta donde quedará la copia instalada de IssueKeeper. `<sha256>` es un código largo que identifica la
  copia exacta.
- **Configuración:** el archivo de configuración de OpenCode que se va a modificar. Si estás practicando en un hogar aislado,
  **esta ruta debe empezar por la carpeta de práctica** (por ejemplo `/tmp/opencode/issuekeeper-manual.Ab12Cd/config/...`). Si
  apunta a tu carpeta personal real cuando esperabas la de práctica, **no aceptes**.
- **Instrucciones:** el archivo `jira.md`, que contiene indicaciones para que el modelo use bien las herramientas.
- **Lanzador / PATH:** dónde quedará la orden `issuekeeper-jira` y si la terminal ya busca en esa carpeta. Si no la busca,
  la instalación puede continuar; el apartado 3.5 explica qué hacer después. En una práctica, el lanzador debe quedar
  dentro de tu carpeta de práctica.
- **Estado global SQLite:** la carpeta donde IssueKeeper guardará el registro privado de las propuestas de cambio.
- **Las 6 reglas nuevas:** los permisos que se añaden a OpenCode. `allow` significa «permitido sin preguntar», `ask` significa
  «preguntar cada vez». Listar cuentas y abrir la página de confirmación no piden permiso previo; **la escritura se confirma
  en el navegador**. Leer Jira, descargar, leer archivos para subirlos y guardar descargas sí piden permiso. Si ya tenías
  reglas propias, el plan lo indica y las conserva.

Si todo es correcto, escribe `s` y pulsa Intro. Al terminar verás:

```text
Paquete instalado; instrucciones preparadas.
Instrucciones registradas; configuración preparada.
Falta configurar al menos una cuenta desde account.example.jsonc; no comparta el token en el chat.
OpenCode recarga la configuración al guardar. Ejecute check --global; no comprueba conectividad Jira.
```

El aviso «Falta configurar al menos una cuenta» es **normal**: todavía no has conectado Jira. Lo harás en el capítulo 4.

Si respondes cualquier otra cosa que no sea «sí», el instalador muestra `Plan no aceptado; configuración e instrucciones sin
cambios.` y no modifica nada.

Si estás en un hogar aislado, **no cierres esta terminal**: ve directamente al apartado 3.5 y después al 4.1. Si fue una
instalación normal, el apartado 3.5 te indica cuándo usar una terminal nueva.

### 3.3. Desde un registro npm

Un **registro npm** es un servidor de paquetes. IssueKeeper se distribuye como archivo `.tgz` y **no debes suponer que está
publicado en el registro público de npm**. Usa esta vía solo si tu administrador te ha indicado que el registro de tu empresa
lo contiene, te ha dado la versión exacta que debes usar y ha configurado el acceso de npm a ese registro.

Sustituye `VERSION_AUTORIZADA` por la versión que te hayan indicado (por ejemplo `1.0.0`):

```bash
npm exec --legacy-peer-deps --package=@issuekeeper/opencode-jira@VERSION_AUTORIZADA -- issuekeeper-jira install --global
```

Sin la opción `--source`, el instalador descarga del registro configurado **la misma versión** que el programa que se está
ejecutando y comprueba que el nombre, la versión y la huella de integridad (SHA-512) del paquete coinciden. El plan es igual
que el del apartado 3.2, salvo la línea de origen, que mostrará `Origen: registro (<versión>)`.

### 3.4. Carga manual en un solo proyecto

Esta vía es **solo para personas con experiencia** en la configuración de OpenCode. Úsala si quieres que el plugin se cargue
únicamente en un proyecto concreto y no tienes otra instalación activa de IssueKeeper (tener dos a la vez provoca conflictos).

1. Sigue los pasos 1 a 4 del apartado 3.1 (`ci` y `build`), **pero no el paso 5** (`install:global`).
2. En la carpeta de tu proyecto, crea o edita el archivo `opencode.jsonc` y añade, **sin borrar lo que ya haya**:
    - en `plugins`, una entrada cuyo `package` sea la ruta **absoluta** de la carpeta `packages/opencode-jira` del repositorio y
      cuyas `options` sean `{ "accounts": [] }`;
    - en `instructions`, la ruta absoluta del archivo `packages/opencode-jira/templates/jira.md`;
    - en `permissions`, las reglas que necesites.

   El archivo [opencode.example.jsonc](packages/opencode-jira/opencode.example.jsonc) muestra la forma de todas estas entradas.
   Está pensado para un `opencode.jsonc` situado en la raíz del repositorio (por eso usa rutas relativas). **No actives** las
   cuentas de ejemplo que contiene: son ilustrativas.
3. Abre OpenCode desde la carpeta del proyecto.

La orden `issuekeeper-jira check --global` **no** comprueba esta carga manual (solo comprueba instalaciones globales). Para
retirarla, quita a mano las entradas que añadiste, cuando no haya propuestas de cambio pendientes (apartado 6.4).

### 3.5. Comprobar la instalación

Esta comprobación revisa que el paquete, sus dependencias, el archivo `jira.md` y la configuración de OpenCode están en orden.
**No** se conecta a Jira, **no** comprueba que OpenCode vea las herramientas y **no** revisa propuestas pendientes.

Comprueba primero que la terminal encuentra el lanzador:

```bash
command -v issuekeeper-jira
```

Debe mostrar la ruta indicada en `Lanzador:` en el plan. Si no aparece:

- **Instalación normal:** cierra la sesión de Linux, vuelve a entrar y abre una terminal. Algunas distribuciones solo añaden
  `~/.local/bin` al iniciar sesión, si la carpeta ya existe.
- **Hogar aislado:** quédate en la misma terminal. La ruta de la práctica no se añade automáticamente.

En la práctica, o si sigues sin encontrarlo tras iniciar sesión, ejecuta:

```bash
export PATH="$HOME/.local/bin:$PATH"
command -v issuekeeper-jira
```

El `export` solo dura lo que dure esa terminal. Si aparece otra ruta, no uses ese otro programa: ejecuta el lanzador por
su ruta completa (apartado 6.1). Si no aparece ninguna ruta, consulta también el apartado 6.1.

Cuando aparezca el lanzador correcto, ejecuta las dos líneas seguidas. La segunda muestra el código devuelto por la primera:

```bash
issuekeeper-jira check --global
printf 'Código de salida: %s\n' "$?"
```

Salida observada en una instalación nueva, sin cuentas:

```text
Instalación completa 1.0.0-rc.2. Cuentas configuradas: 0. Opciones globales y permisos presentes; perfiles y secretos omitidos.
HTTP: 20000 ms, 3 intentos, 3 concurrentes por alias y sitio. Salida: 25/100, 12000 caracteres. Adjuntos: habilitados, 20971520 bytes, overwrite=false.
No comprueba conectividad con Jira, operaciones pendientes ni sustituye una invocación real de las herramientas.
Código de salida: 0
```

Qué significa el código de salida:

| Código | Significado                                                                                                                         | Qué hacer                                                                                                                                          |
|--------|-------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|
| **0**  | La instalación es coherente.                                                                                                        | Comprueba que la primera línea dice «Instalación completa» y el número de cuentas. En una instalación nueva es **0**, y es correcto.               |
| **1**  | Hay una inconsistencia o un error (por ejemplo, falta un archivo, la configuración tiene un error o la instalación quedó a medias). | Lee el mensaje. No borres nada. Consulta el capítulo 9.                                                                                            |
| **2**  | No hay ninguna instalación global en esta carpeta personal.                                                                         | Comprueba que estás en la terminal correcta (si practicabas en un hogar aislado, debe ser la misma terminal). Una carga manual (3.4) también da 2. |

Salida observada cuando no hay instalación:

```text
No hay instalación administrada. No se comprueba conectividad Jira.
Código de salida: 2
```

### 3.6. Qué archivos se crean

Estas son las carpetas y archivos que crea la instalación global. En las rutas habituales de Linux, la configuración está en
`~/.config` y los datos en `~/.local/share`. Si usaste un hogar aislado, estarán dentro de `$XDG_CONFIG_HOME` y
`$XDG_DATA_HOME` respectivamente.

```text
~/.local/bin/
└── issuekeeper-jira              lanzador de la versión instalada
~/.config/opencode/
├── opencode.jsonc               configuración de OpenCode (u opencode.json, si ya existía con ese nombre)
└── instructions/
    ├── jira.md                  instrucciones para el modelo
    └── account.example.jsonc    ejemplo de cuenta, inactivo
~/.local/share/issuekeeper/opencode-jira/
├── install-manifest.json        registro de lo que administra el instalador
├── copies/<sha256>/             copia completa e inmutable del paquete instalado
│   ├── source.tgz
│   ├── package.json y package-lock.json
│   └── node_modules/@issuekeeper/opencode-jira/
├── backups/                     copias de seguridad privadas de los archivos modificados
└── runtime/                     registro privado de propuestas, recibos y archivos preparados (aparece al primer uso)
```

- **No edites** nada dentro de `~/.local/share/issuekeeper/`: lo administra IssueKeeper.
- `account.example.jsonc` es solo una plantilla. **No es una cuenta activa** y no se carga.
- `jira.md` sí lo carga OpenCode. Puedes personalizarlo; en las actualizaciones se conservará tu versión (capítulo 7).

---

## 4. Configuración

### Cómo abrir y editar la configuración de OpenCode

Toda la configuración de IssueKeeper vive dentro del archivo de configuración de OpenCode, `opencode.jsonc`, en la carpeta
`~/.config/opencode/` (o `$XDG_CONFIG_HOME/opencode/` si practicas en un hogar aislado). Si ya tenías un archivo llamado
`opencode.json`, el instalador habrá usado ese.

**Qué es JSONC.** Es un formato de texto para guardar configuraciones. Sus reglas básicas:

- Las **llaves** `{ }` agrupan propiedades. Cada propiedad tiene un nombre entre comillas dobles, dos puntos y un valor:
  `"readOnly": true`.
- Los **corchetes** `[ ]` contienen listas. `[]` es una lista vacía.
- Los elementos de una lista y las propiedades de un grupo se separan con **comas**.
- Los textos van entre **comillas dobles rectas** (`"`), no entre comillas tipográficas (`“ ”`).
- En `.jsonc` se admiten comentarios que empiezan por `//`. En `.json` **no** se admiten comentarios.

Un error de formato (una coma de menos, una comilla sin cerrar) impide que OpenCode cargue la configuración. Por eso:

1. **Haz una copia de seguridad antes de editar.** En la terminal:

   ```bash
   cp "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode.jsonc" "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode.jsonc.antes-de-editar"
   ```

   La expresión `${XDG_CONFIG_HOME:-$HOME/.config}` significa «la carpeta de configuración que corresponda»: funciona tanto en
   una instalación normal como en un hogar aislado.
2. **Abre el archivo con un editor de texto plano**, como el «Editor de texto» del escritorio. Si solo tienes terminal, puedes
   usar `nano`:

   ```bash
   nano "${XDG_CONFIG_HOME:-$HOME/.config}/opencode/opencode.jsonc"
   ```

   En `nano`, te mueves con las flechas, guardas con **Ctrl+O** seguido de Intro, y sales con **Ctrl+X**. No uses procesadores
   de texto como LibreOffice Writer, que cambian las comillas y añaden formato.
3. Después de guardar, ejecuta la comprobación del apartado 3.5. Si da código 1 con un mensaje sobre la configuración, revisa
   comas y comillas o restaura la copia de seguridad con `cp` en sentido inverso.

OpenCode **vuelve a leer la configuración automáticamente** cuando guardas el archivo. Si un cambio no parece aplicarse, puedes
forzar la recarga desde la terminal con:

```bash
opencode reload
```

### 4.1. La base sin cuentas: comprobar la instalación antes de conectar Jira

Antes de conectar Jira conviene confirmar que la instalación funciona. **No necesitas editar nada en este paso.**

#### Paso 1: mirar la configuración

En la terminal (si practicas en un hogar aislado, la misma del capítulo 3):

```bash
ls -la "${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
```

Deberías ver el archivo `opencode.jsonc` y la carpeta `instructions`. Abre `opencode.jsonc` con el editor **solo para mirar** (no
guardes cambios). Tras una instalación limpia tiene esta estructura (la ruta de `package` y la de `instructions` serán las
tuyas):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "/home/usuario/.local/share/issuekeeper/opencode-jira/copies/<sha256>/node_modules/@issuekeeper/opencode-jira",
      "options": {
        "accounts": [],
        "http": {
          "timeoutMs": 20000,
          "readMaxAttempts": 3,
          "maxResponseBytes": 1048576,
          "maxConcurrentPerAccount": 3
        },
        "output": {
          "pageSize": 25,
          "maxPageSize": 100,
          "maxTextChars": 12000
        },
        "changes": {
          "ttlSeconds": 600,
          "requireExpectedUpdated": true
        },
        "attachments": {
          "enabled": true,
          "uploadRoots": [".issuekeeper/exports"],
          "downloadDir": ".issuekeeper/downloads",
          "maxFileBytes": 20971520,
          "maxBatchBytes": 52428800,
          "maxFilesPerUpload": 5,
          "transferTimeoutMs": 120000,
          "overwrite": false
        }
      }
    }
  ],
  "instructions": [
    "/home/usuario/.config/opencode/instructions/jira.md"
  ],
  "permissions": [
    { "action": "jira.accounts", "resource": "*", "effect": "allow" },
    { "action": "jira.read", "resource": "*", "effect": "ask" },
    { "action": "jira.write", "resource": "*", "effect": "allow" },
    { "action": "jira.download", "resource": "*", "effect": "ask" },
    { "action": "read", "resource": ".issuekeeper/exports/*", "effect": "ask" },
    { "action": "edit", "resource": ".issuekeeper/downloads/*", "effect": "ask" }
  ]
}
```

Fíjate en la línea `"accounts": []`: la lista de cuentas está vacía. Esto es **válido**. El plugin se carga, registra sus quince
herramientas y no intenta conectarse a ningún sitio.

Si ya tenías otras entradas en tu configuración (otros plugins, otras reglas), seguirán ahí: el instalador solo añade lo suyo.

#### Paso 2 (opcional): comprobar el chat

Esta prueba confirma que OpenCode ve las herramientas. Necesita un modelo de IA configurado (apartado 2.3). Si no tienes acceso a
un proveedor, puedes dejarla para más adelante: **no** es un fallo de la instalación.

- **En una instalación normal**, abre una terminal, entra en la carpeta de un proyecto (`cd "/ruta/a/mi/proyecto"`) y ejecuta
  `opencode`.
- **En un hogar aislado**, crea una carpeta vacía y abre OpenCode con la opción `--standalone`, que inicia un servidor privado
  para esa terminal en lugar de usar el servicio de OpenCode que se ejecuta en segundo plano para tu usuario real (ese servicio
  no vería tu hogar aislado):

  ```bash
  mkdir -p "$HOME/practica"
  cd "$HOME/practica"
  opencode --standalone
  ```

  En el hogar aislado no está configurado tu proveedor de IA habitual, porque su configuración está en tu carpeta personal
  real. Tendrías que configurarlo de nuevo allí; **no** copies credenciales de Jira para esta prueba.

OpenCode se abre ocupando toda la ventana de la terminal. Abajo hay una caja para escribir mensajes. Escribe:

> «Lista las cuentas de IssueKeeper Jira sin consultar ningún sitio»

y pulsa Intro. El modelo debe usar la herramienta `jira_accounts_list` (o, en Code Mode, `execute` con
`tools.jira.accounts_list`) y explicarte que **no hay cuentas configuradas**. Este es el resultado real que devolvió la
herramienta en una instalación limpia:

```json
{
	"ok": true,
	"data": [],
	"warnings": [
		"No hay cuentas configuradas. Añada una a partir de account.example.jsonc; no comparta el token en el chat.",
		"Un «Permission denied» de OpenCode es una denegación local: no es un fallo de token ni de scopes. Termine esa petición sin más llamadas, diagnósticos ni cambios de cuenta."
	]
}
```

`"data":[]` es la lista vacía de cuentas. Si el modelo responde sin usar ninguna herramienta (solo «de memoria»), pídele
expresamente: «Usa la herramienta de IssueKeeper para listar las cuentas».

Si OpenCode ya estaba abierto cuando instalaste, ejecuta `opencode reload` en otra terminal o cierra y vuelve a abrir OpenCode.

### 4.2. Añadir una cuenta con token clásico (`cloud-token`) guardado en un archivo protegido

Este es el método recomendado para la mayoría de personas.

#### Paso 1: crear un token de API en Atlassian

Un **token de API** es una clave larga que sustituye a tu contraseña para que un programa acceda a Jira en tu nombre. Trátalo
como una contraseña.

1. En el navegador, inicia sesión en Atlassian y abre la página de tokens de API de tu perfil:
   `https://id.atlassian.com/manage-profile/security/api-tokens`. (También se llega desde tu foto de perfil de Atlassian →
   Configuración de la cuenta → Seguridad → Tokens de API.)
2. Pulsa el botón para **crear un token de API** clásico (sin ámbitos). Si tu organización exige tokens con ámbitos, usa el
   apartado 4.3.
3. Ponle un nombre que te ayude a reconocerlo (por ejemplo, «IssueKeeper en mi portátil») y una **fecha de caducidad**
   razonable según la política de tu empresa.
4. Atlassian te mostrará el token **una sola vez**. Pulsa «Copiar». No lo pegues en ningún otro sitio que no sea el del paso 3.

Usa una cuenta de Jira con los **permisos mínimos** que necesites. Si solo vas a consultar, no hace falta una cuenta con permisos
de administración.

#### Paso 2: crear una carpeta privada para el token

En la terminal (si practicas, en tu hogar aislado; si no, en una terminal normal), ejecuta estas líneas:

```bash
umask 077
mkdir -p "$HOME/.config/issuekeeper/secrets"
chmod 700 "$HOME/.config/issuekeeper/secrets"
```

- `umask 077` hace que todo lo que crees a partir de ahora en esa terminal sea **legible solo por tu usuario**.
- `mkdir -p` crea la carpeta `secrets` (y las intermedias).
- `chmod 700` asegura que solo tu usuario pueda entrar en ella.

#### Paso 3: guardar el token sin que aparezca en pantalla

Ejecuta esta línea. La terminal mostrará `Pega el token y pulsa Intro:` y esperará. **Pega el token** (Ctrl+Mayús+V) y pulsa
Intro. **No verás nada mientras pegas**: es intencionado, para que el token no quede en pantalla.

```bash
read -rsp 'Pega el token y pulsa Intro: ' TOKEN_JIRA && printf '%s\n' "$TOKEN_JIRA" > "$HOME/.config/issuekeeper/secrets/trabajo.token"; unset TOKEN_JIRA; echo
```

Qué hace: `read -rs` lee lo que pegas sin mostrarlo; `printf` lo escribe en el archivo `trabajo.token`; `unset` borra la
variable de la memoria de la terminal. El token no queda en el historial de órdenes porque no forma parte de la orden.

Si el archivo ya existía, esta orden **lo sustituye**. Para cambiar un token que ya funcionaba, sigue mejor el capítulo 8.

#### Paso 4: proteger el archivo y obtener su ruta

```bash
chmod 600 "$HOME/.config/issuekeeper/secrets/trabajo.token"
ls -l "$HOME/.config/issuekeeper/secrets/trabajo.token"
realpath "$HOME/.config/issuekeeper/secrets/trabajo.token"
```

- `chmod 600` deja el archivo legible y modificable **solo por tu usuario**. IssueKeeper rechaza el archivo si otros usuarios
  pueden leerlo.
- `ls -l` muestra los permisos: la línea debe empezar exactamente por `-rw-------`. Si empieza de otra forma, repite `chmod`.
- `realpath` muestra la **ruta absoluta** del archivo (por ejemplo `/home/usuario/.config/issuekeeper/secrets/trabajo.token`).
  Cópiala: la necesitarás en el paso siguiente. `realpath` muestra la ruta, **no** el contenido del token.

**Importante:** no uses `cat` para «comprobar» el archivo: mostraría el token en pantalla. El archivo debe pertenecer al mismo
usuario que ejecuta OpenCode y no puede ser un enlace simbólico.

#### Paso 5: añadir la cuenta a la configuración

1. Haz una copia de seguridad de la configuración y ábrela en el editor (al inicio de este capítulo).
2. Busca la línea `"accounts": [],` dentro del bloque del plugin de IssueKeeper.
3. Sustituye **solo** los corchetes vacíos `[]` por la lista con tu cuenta, de modo que quede así (ajusta los valores
   señalados debajo):

   ```jsonc
           "accounts": [
             {
               "id": "trabajo",
               "label": "Mi cuenta de trabajo",
               "siteUrl": "https://empresa.atlassian.net",
               "auth": {
                 "mode": "cloud-token",
                 "email": "usuario@example.com",
                 "tokenFile": "/home/usuario/.config/issuekeeper/secrets/trabajo.token"
               },
               "readOnly": true,
               "serviceManagement": { "enabled": false },
               "restrictedProjects": [],
               "restrictedUpdateFields": []
             }
           ],
   ```

   Qué significa cada propiedad y qué debes poner:

   | Propiedad | Qué es | Qué poner |
      | --- | --- | --- |
   | `id` | El **alias**: el nombre corto con el que te referirás a esta cuenta en el chat. | Solo minúsculas, números, guiones o guiones bajos, empezando por letra. Por ejemplo `trabajo`. |
   | `label` | Una descripción libre, para ti. | Lo que quieras. Es opcional. |
   | `siteUrl` | La dirección de tu Jira. | `https://` + el dominio que ves en el navegador al usar Jira, sin nada detrás (sin `/jira`, sin `/browse/...`), con la misma forma que `https://empresa.atlassian.net`. |
   | `auth.mode` | El tipo de token. | `cloud-token` para un token clásico. |
   | `auth.email` | El correo con el que inicias sesión en Atlassian. | Tu correo. |
   | `auth.tokenFile` | La ruta absoluta del archivo con el token. | La que mostró `realpath` en el paso 4. **No** pongas `~` ni `$HOME`: tiene que ser la ruta completa. |
   | `readOnly` | Si la cuenta solo puede consultar. | Déjalo en `true` por ahora. El apartado 4.10 explica cuándo y cómo cambiarlo. |
   | `serviceManagement.enabled` | Si la cuenta trabaja con solicitudes de Jira Service Management. | `false`, salvo que trabajes con un portal JSM (apartado 4.6). |
   | `restrictedProjects` | Proyectos que esta cuenta **no** debe tocar nunca. | `[]` por ahora (apartado 4.8). |
   | `restrictedUpdateFields` | Campos que esta cuenta **no** debe modificar nunca. | `[]` por ahora (apartado 4.8). |

4. Revisa que no falta ninguna coma ni comilla, guarda el archivo y cierra el editor.
5. Ejecuta la comprobación del apartado 3.5. La primera línea debe decir ahora `Cuentas configuradas: 1.`
6. En el chat de OpenCode, pide la prueba de conexión del apartado 5.2.

Guardar la configuración **no** modifica nada en Jira.

Si `check` devuelve el código 1 con un mensaje como `Configuración inválida en: accounts.0.siteUrl.`, la parte después de «en:»
te indica qué propiedad está mal (aquí, el `siteUrl` de la primera cuenta, que es la número 0). El mensaje nunca muestra el
valor, para no revelar datos.

### 4.3. Token con ámbitos (`cloud-scoped-token`)

Algunas organizaciones exigen **tokens con ámbitos** (*scopes*): tokens que solo pueden hacer ciertas operaciones. Si es tu
caso:

1. En la misma página de tokens de Atlassian, elige la opción de **crear un token con ámbitos** y selecciona la aplicación Jira
   y los ámbitos que te indique tu administrador.
2. Guarda el token exactamente igual que en los pasos 2 a 4 del apartado 4.2.
3. Averigua el **identificador de nube** (`cloudId`) de tu sitio. Es un código con forma de UUID (cinco grupos de letras y
   números separados por guiones, como `a1b2c3d4-e5f6-7890-abcd-ef1234567890`). Puedes pedírselo a tu administrador u
   obtenerlo abriendo en el navegador la dirección de tu sitio seguida de `/_edge/tenant_info`, por ejemplo
   `https://empresa.atlassian.net/_edge/tenant_info`. La página muestra un texto con un campo `"cloudId"`; copia su valor.
4. En la cuenta de la configuración, cambia `auth` para que quede así (conserva `siteUrl`):

   ```jsonc
               "auth": {
                 "mode": "cloud-scoped-token",
                 "cloudId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
                 "email": "usuario@example.com",
                 "tokenFile": "/home/usuario/.config/issuekeeper/secrets/trabajo.token"
               },
   ```

Con este modo, IssueKeeper se conecta a Jira a través de la pasarela de Atlassian (`api.atlassian.com`) y, antes de enviar tu
token, comprueba sin credenciales que el `cloudId` corresponde de verdad a tu `siteUrl`. Ten en cuenta que una consulta que
funcione no demuestra que el token tenga todos los ámbitos necesarios para otras operaciones: si una operación posterior da
`FORBIDDEN`, revisa los ámbitos con tu administrador.

### 4.4. Token en una variable de entorno (`tokenEnv`)

En lugar de un archivo, el token puede estar en una **variable de entorno**: un dato con nombre que un programa recibe del
sistema al arrancar. Este método es útil en servidores administrados, pero tiene una trampa importante:

**La variable tiene que existir en el proceso del servidor de OpenCode**, que normalmente es un servicio en segundo plano que
arrancó antes que tu terminal. Escribir `export JIRA_TRABAJO_API_TOKEN=...` en una terminal **no** hace que el servicio la vea,
y además deja el token en el historial de la terminal. Por eso:

- Usa este método solo si tu administrador te ha indicado cómo inyectar la variable en el servicio de OpenCode de forma
  segura.
- Si no sabes hacerlo, usa el archivo protegido del apartado 4.2.

En la configuración, sustituye la línea `tokenFile` por el **nombre** de la variable (nunca su valor):

```jsonc
            "auth": {
              "mode": "cloud-token",
              "email": "usuario@example.com",
              "tokenEnv": "JIRA_TRABAJO_API_TOKEN"
            },
```

Una cuenta usa **una sola** fuente: `tokenFile` **o** `tokenEnv`, nunca las dos.

### 4.5. Varias cuentas y cuenta habitual (`defaultAccount`)

Puedes configurar varias cuentas (hasta 50): por ejemplo, una para tu trabajo diario y otra de solo consulta en otro sitio de
Jira, o una cuenta de agente de soporte y otra que represente a un cliente del portal.

1. Dentro de la lista `accounts`, añade otra cuenta **después** de la primera, separándolas con una coma tras la llave de cierre
   `}` de la primera:

   ```jsonc
           "accounts": [
             {
               "id": "trabajo",
               "siteUrl": "https://empresa.atlassian.net",
               "auth": { "mode": "cloud-token", "email": "usuario@example.com", "tokenFile": "/home/usuario/.config/issuekeeper/secrets/trabajo.token" },
               "readOnly": true
             },
             {
               "id": "consulta",
               "siteUrl": "https://empresa.atlassian.net",
               "auth": { "mode": "cloud-token", "email": "usuario@example.com", "tokenFile": "/home/usuario/.config/issuekeeper/secrets/consulta.token" },
               "readOnly": true
             }
           ],
   ```

   Cada cuenta necesita un `id` **distinto** y su propio archivo de token. Las propiedades que no escribas toman su valor por
   defecto (`readOnly: true`, sin JSM y sin restricciones).

2. Si quieres que una de ellas sea la **cuenta habitual**, añade `"defaultAccount": "trabajo",` dentro de `options`, al mismo
   nivel que `accounts` (por ejemplo, justo antes de la línea `"accounts": [`). Solo admite un alias que exista.

Aun con una cuenta habitual, **indica siempre la cuenta** cuando pidas un cambio y comprueba en la revisión que es la correcta.
Si una operación falla con una cuenta, IssueKeeper **nunca** prueba en silencio con otra.

### 4.6. Jira Service Management (JSM)

Si trabajas con solicitudes de un portal de Jira Service Management, activa JSM en la cuenta correspondiente:

```jsonc
              "serviceManagement": { "enabled": true },
```

Esto permite usar la vía específica de JSM cuando el ticket es una solicitud del portal. **No** da permisos que la cuenta no
tenga en Jira, y no convierte un ticket normal en solicitud.

Conceptos que debes tener claros antes de escribir en JSM:

- **Nota interna:** un comentario que solo ve el **equipo de soporte** autorizado. El cliente que abrió la solicitud **no** la
  ve.
- **Respuesta pública:** un comentario que ve el **cliente** que abrió la solicitud (el informador) y los demás participantes
  con acceso a ella. «Pública» no significa «visible en Internet».
- Publicar una respuesta pública **no garantiza** que el cliente reciba un correo electrónico: eso depende de la configuración
  de notificaciones de JSM.
- Una cuenta que en Jira es «cliente del portal» no puede leer ni escribir notas internas.
- Restringir un comentario a un rol o grupo en un ticket normal **no** es lo mismo que una nota interna de JSM.

### 4.7. Adjuntos: carpetas para subir, carpeta de descargas y Git

Las opciones de adjuntos están dentro de `options`, en el bloque `attachments`:

| Opción              | Para qué sirve                                               | Valor por defecto                                                               |
|---------------------|--------------------------------------------------------------|---------------------------------------------------------------------------------|
| `uploadRoots`       | Carpetas desde las que se permite **subir** archivos a Jira. | `[".issuekeeper/exports"]` dentro del proyecto.                                 |
| `downloadDir`       | Carpeta donde se **guardan las descargas**.                  | `.issuekeeper/downloads` dentro del proyecto.                                   |
| `maxFileBytes`      | Tamaño máximo de cada archivo.                               | 20971520 bytes (20 MiB).                                                        |
| `maxFilesPerUpload` | Número máximo de archivos en una misma subida.               | 5.                                                                              |
| `enabled`           | Activa o desactiva las transferencias de archivos.           | `true`.                                                                         |
| `overwrite`         | Si una descarga puede sustituir un archivo existente.        | Solo admite `false`: **nunca** se sobrescribe.                                  |

Las rutas son **relativas a la carpeta del proyecto** en la que abres OpenCode, y tienen que quedar dentro de ella. IssueKeeper
rechaza carpetas fuera del proyecto o con nombres sensibles como `.git`, `.ssh`, `.config`, `.env`, `secrets` o `node_modules`.

**Antes de subir o descargar archivos**, abre una terminal en la misma carpeta desde la que abres OpenCode y ejecuta:

```bash
cd "/ruta/a/mi/proyecto"
issuekeeper-jira init
```

La orden prepara `.issuekeeper/exports` para las subidas y `.issuekeeper/downloads` para las descargas. Deja ambas carpetas
y su carpeta común `.issuekeeper` con permiso `700`: solo tu usuario puede entrar en ellas. No uses `sudo`. Si las carpetas
ya existen y son de tu usuario, la orden ajusta sus permisos sin borrar su contenido. Puedes repetirla.

También añade las reglas que falten a `.gitignore` para que Git no incluya los archivos nuevos de esas carpetas. Si no hay
un `.gitignore` y hace falta añadir reglas, lo crea. Si Git ya guarda un archivo, ignorarlo no lo retira: consulta al
responsable del repositorio.

Para subir un archivo, cópialo a `.issuekeeper/exports`. Si no ves `.issuekeeper` en el explorador de archivos, activa
«Mostrar archivos ocultos». Copia solo archivos que estés autorizado a compartir. IssueKeeper rechaza enlaces simbólicos,
archivos ejecutables y archivos que otros usuarios puedan modificar.

`init` solo prepara las rutas predeterminadas. Si ya tenías `./exports` u otras rutas configuradas y quieres usar las
nuevas, actualiza `uploadRoots` y `downloadDir` en el bloque `attachments` y revisa que las reglas `read` y `edit` cubran
esas rutas (apartado 4.1). La orden no cambia esos ajustes ni mueve tus archivos.

Las rutas que muestra IssueKeeper son rutas **del equipo donde se ejecuta OpenCode**. Si OpenCode está en un servidor, el
archivo descargado está en ese servidor, no en tu ordenador.

### 4.8. Restringir proyectos y campos

Puedes impedir que una cuenta toque ciertos proyectos o modifique ciertos campos, aunque Jira se lo permitiera:

```jsonc
              "restrictedProjects": ["CONFIDENCIAL", "RRHH"],
              "restrictedUpdateFields": ["assignee", "priority"]
```

- `restrictedProjects` contiene **claves de proyecto** (la parte del código del ticket antes del guion: en `RRHH-12`, la clave es
  `RRHH`). La cuenta no podrá leer ni modificar tickets de esos proyectos. IssueKeeper comprueba siempre el **proyecto real** del
  ticket, no solo el prefijo del código, por si un ticket se ha movido. En las búsquedas, los resultados de esos proyectos se
  omiten con un aviso.
- Una lista vacía `[]` **no bloquea nada**. Esta lista no es «los únicos proyectos permitidos»: es «los proyectos prohibidos».
- `restrictedUpdateFields` contiene **identificadores de campo** de Jira. La cuenta podrá seguir **leyendo** esos campos, pero no
  modificarlos. Los identificadores no siempre coinciden con el nombre que ves en pantalla: por ejemplo, «Responsable» es
  `assignee` y los campos personalizados tienen identificadores como `customfield_10021`. El apartado 5.10 explica cómo
  consultarlos.

### 4.9. Permisos de OpenCode: `allow`, `ask` y `deny`

Además de las opciones de la cuenta y de los permisos de Jira, **OpenCode** decide si cada acción se permite. Lo hace con las
reglas de la sección `permissions` de la configuración. Cada regla tiene tres partes:

- `action`: la acción. Las de IssueKeeper son:

  | Acción | Qué cubre |
    | --- | --- |
  | `jira.accounts` | Listar las cuentas configuradas (sin conectarse a Jira). |
  | `jira.read` | Cualquier consulta a Jira: probar conexión, buscar, leer tickets, comentarios, candidatos a mención, adjuntos, campos y transiciones, y preparar propuestas. |
  | `jira.download` | Descargar un adjunto. |
  | `jira.write` | Permitir abrir la página para un cambio concreto; el envío requiere confirmación en esa página. |
  | `read` | Leer un archivo de tu proyecto para subirlo (acción propia de OpenCode). |
  | `edit` | Crear el archivo de una descarga en tu proyecto (acción propia de OpenCode). |

- `resource`: a qué se aplica. `*` significa «a todo». Los recursos de IssueKeeper tienen formas como `trabajo/issue/QA-10`
  (lectura del ticket QA-10 con la cuenta `trabajo`) o
  `trabajo/issue/QA-10/change/fields/ticket/<hash>` (escritura de un cambio concreto).
- `effect`: qué ocurre.

  | Efecto | Significado |
    | --- | --- |
  | `allow` | Permitido sin preguntar. |
  | `ask` | OpenCode te pregunta cada vez y tú decides. |
  | `deny` | Prohibido siempre. |

**Recomendaciones:**

- Por defecto, `jira.write` es `allow`: abre la página sin una pregunta previa. Puedes ponerlo en `ask` para añadir esa
  pregunta, o en `deny` para bloquear la apertura (recomendado para perfiles sin escritura). Una regla con `resource: "*"`
  afecta a todas las cuentas del perfil donde está definida. El instalador no cambia una
  regla que ya tengas. Si tu instalación anterior tiene `ask` y quieres quitar esa pregunta, con autorización de tu
  organización cambia el `effect` de esa regla a `allow` en la configuración; no añadas una segunda regla.
- Si habilitas la escritura, deja la terminal del agente (`shell`) y cualquier otra herramienta que ejecute código
  arbitrario en `ask` (o en `deny` si no se necesita). No autorices a la terminal a manejar la página de confirmación.
- Mantén `ask` en `jira.download`, `read` y `edit` para revisar el acceso a archivos.
- Con la configuración por defecto, `jira.read` también pregunta. Al principio verás muchas preguntas de lectura (una por cada
  consulta que haga el modelo). Es normal. Si tu organización lo permite, puedes responder «permitir siempre» para las lecturas
  de un ticket concreto, pero **nunca** para `jira.write`.
- **No** añadas una regla `allow` amplia para «arreglar» un error de permisos. Si algo se deniega, averigua antes por qué.
- Conserva el orden de las reglas y las reglas que haya puesto tu administrador: OpenCode puede aplicar la última regla que
  coincida, y mover reglas puede cambiar el resultado.
- Ni `allow`, ni una aprobación guardada, ni `--auto` sustituyen la confirmación en el navegador (apartado 5.17).
- Un permiso de descarga **no** autoriza abrir el archivo descargado ni enviarlo al modelo.

### 4.10. Habilitar la escritura de forma controlada

Mientras una cuenta tenga `"readOnly": true`, ningún cambio puede prepararse con ella. Cuando necesites hacer cambios:

1. Elige **una sola cuenta**: la que de verdad necesite escribir. Las cuentas de consulta deben seguir en `true`.
2. En esa cuenta, cambia `"readOnly": true` por `"readOnly": false` y guarda.
3. Ejecuta la comprobación del apartado 3.5.
4. Comprueba qué regla `jira.write` se aplica a esa cuenta (apartado 4.9). Usa `ask` si quieres una pregunta además de la página.
5. Haz tu primera prueba en un ticket donde tengas permiso explícito para practicar, no en un ticket de un cliente.
6. Si no aparece la página de confirmación, no pidas que se envíe por otra vía. Consulta el error que devuelve OpenCode.

Cuando ya no necesites escribir, vuelve a poner `"readOnly": true` y `jira.write` en `deny` para el perfil que solo consulta.

---

## 5. Uso desde OpenCode: casos de uso

### 5.0. Cómo funciona una conversación

1. **Abre OpenCode en la carpeta del proyecto** donde quieras trabajar. En la terminal:

   ```bash
   cd "/ruta/a/mi/proyecto"
   opencode
   ```

   La carpeta importa: por defecto, las descargas se guardan en `.issuekeeper/downloads` y las subidas salen de `.issuekeeper/exports`.
2. **Comprueba el modelo seleccionado** en la interfaz de OpenCode. Debe ser uno capaz de usar herramientas (apartado 2.3).
3. **Escribe tu petición** en la caja de mensajes y pulsa Intro. Escribe con naturalidad, pero indica siempre:
    - la **cuenta** (por ejemplo, «con la cuenta trabajo»);
    - el **ticket** (por ejemplo, «QA-10»);
    - lo que quieres, y si **no** quieres que cambie nada, dilo («sin cambiar nada»).
4. **Responde a las preguntas de permiso.** Cuando el modelo usa una herramienta que necesita permiso, OpenCode muestra un aviso
   con la **acción** (por ejemplo `jira.read`) y el **recurso** (por ejemplo `trabajo/issue/QA-10`), y te ofrece normalmente
   tres opciones: permitir **una vez**, permitir **siempre** (guardar la aprobación) o **rechazar**. El texto exacto de los
   botones depende de la versión y del cliente de OpenCode que uses. Lee el recurso antes de decidir.
5. **Lee la respuesta.** El modelo resume lo que le devolvió la herramienta. Si quieres ver los datos exactos, pídele que te
   muestre el resultado de la herramienta o las advertencias (`warnings`).

Cosas que conviene saber:

- **Cada resultado de herramienta** tiene esta forma: `ok` (si funcionó), `data` (los datos), `warnings` (avisos que debes
  leer), y, si falló, `error` con un `code` (un código en mayúsculas, como `NOT_FOUND_OR_NO_ACCESS`) y un `message`. Todos los
  códigos están explicados en el apartado 9.3.
- **No escribas tú** fechas internas, identificadores de transición, de adjunto, de persona ni cursores de página: el modelo debe
  obtenerlos de las herramientas. Si los escribes de memoria, puedes provocar errores o cambios equivocados.
- **Si el modelo responde sin usar herramientas** (de memoria), pídele que use la herramienta de IssueKeeper.
- **Las respuestas del modelo varían**: el texto exacto que veas no será idéntico al de los ejemplos. Lo importante es la
  herramienta usada y los datos que devuelve.
- **Si rechazas un permiso**, el modelo debe detenerse sin intentar otra vía. Un rechazo tuyo no es un error de Jira ni un fallo
  del token.

En este capítulo, cada caso de uso indica: **objetivo**, **qué escribir** en el chat, **herramientas** que usa el modelo,
**resultado esperado** y **errores típicos**.

### 5.1. Listar cuentas

**Objetivo:** saber qué cuentas tienes configuradas, cuál es la habitual y cuáles son de solo lectura.

**Qué escribir:**

> «Lista mis cuentas de Jira e indica cuáles son de solo lectura»

**Herramienta:** `jira_accounts_list`. No se conecta a Jira y no pide permiso (la regla `jira.accounts` es `allow`).

**Resultado esperado sin cuentas:** una lista vacía y el aviso «No hay cuentas configuradas» (resultado real en el apartado
4.1).

**Resultado esperado con cuentas:** un elemento por cuenta con su alias (`account`), sitio, si es la habitual (`default`), si es
de solo lectura (`readOnly`), su estado local (`state`) y sus capacidades. Nunca aparece el token. Resultado real con una cuenta
de solo lectura cuyo token aún no estaba disponible:

```json
{
	"ok": true,
	"data": [
		{
			"account": "trabajo",
			"label": "trabajo",
			"site": "https://empresa.atlassian.net",
			"default": false,
			"readOnly": true,
			"state": "unavailable",
			"restrictedProjects": [],
			"capabilities": {
				"search": true,
				"adf": true,
				"serviceManagement": false,
				"download": true,
				"mentionCandidates": true,
				"remoteWrites": false,
				"read": true
			}
		}
	]
}
```

El campo `state` puede valer `unchecked` (aún no se ha usado), `available` (la última operación pudo autenticarse) o
`unavailable` (el token no está accesible o Jira lo rechazó). `remoteWrites: false` indica que la cuenta no puede escribir
(porque es `readOnly`).

Ejemplo real de cómo lo resumió el modelo con cinco cuentas configuradas:

```text
Tienes 5 cuentas Jira configuradas. Todas son de solo lectura (readOnly), así que no pueden publicar ni modificar nada desde aquí.
```

**Errores típicos:**

- El alias que esperabas no aparece: revisa la configuración (apartado 4.2) y ejecuta la comprobación del apartado 3.5.
- Listar cuentas **no** prueba la conexión: para eso, usa el apartado 5.2.

### 5.2. Probar la conexión

**Objetivo:** comprobar que IssueKeeper puede entrar en Jira con una cuenta, y con qué identidad.

**Qué escribir:**

> «Comprueba la conexión de Jira con la cuenta trabajo»

**Herramienta:** `jira_connection_test`. Pide permiso `jira.read` sobre el recurso `trabajo/connection`.

**Resultado esperado:** que la conexión funciona (`connected: true`), el sitio y la identidad (nombre visible e identificador)
con la que Jira te reconoce. Si la cuenta tiene JSM activado, indica también si JSM es accesible. Resultado real (saneado):

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"identity": {
			"id": "712020:xxxxxxxx",
			"displayName": "Agente de soporte"
		},
		"connected": true,
		"site": "https://empresa.atlassian.net",
		"serviceManagement": "not-tested",
		"projectAccess": "not-tested"
	},
	"warnings": []
}
```

Cuando JSM no es accesible, el resultado lo indica con `"serviceManagement":"denied"` y este aviso real:
«JSM no accesible en esta comprobación; pueden influir rol de agente/cliente, permisos o scopes JSM. No se atribuye una causa
concreta.»

**Errores típicos:**

- `ACCOUNT_UNAVAILABLE`: el alias no existe o el token no se puede leer (ruta de `tokenFile` equivocada, permisos del archivo
  distintos de `-rw-------`, o variable `tokenEnv` que el servicio no recibe).
- `AUTH_FAILED`: Jira rechaza las credenciales (HTTP 401). Revisa el correo, que el token no haya caducado o se haya revocado, que
  el `siteUrl` sea correcto y que el modo (`cloud-token` o `cloud-scoped-token`) corresponda al tipo de token.
- Una conexión correcta **no** demuestra que puedas editar todos los tickets ni publicar notas internas.

### 5.3. Buscar tickets y pasar de página

**Objetivo:** encontrar tickets con una condición y recorrer los resultados.

**No necesitas saber JQL.** Describe en español lo que buscas y el modelo redactará la consulta por ti. La herramienta de
búsqueda solo entiende **JQL** (el lenguaje de búsqueda de Jira), pero quien lo escribe es el modelo, no tú.

**Qué escribir (lenguaje natural, la forma recomendada):**

> «En la cuenta trabajo, busca mis tickets abiertos del proyecto QA, ordenados por clave, de dos en dos. Muéstrame clave,
> resumen y estado de la primera página y dime si hay más»

Esta es, casi literal, la petición que se usó en las pruebas reales. A partir de ella el modelo redactó por su cuenta esta
consulta JQL:

```text
project = QA AND assignee = currentUser() AND statusCategory != Done ORDER BY key ASC
```

Para que la búsqueda funcione a la primera, menciona siempre en tu petición:

- la **cuenta** («en la cuenta trabajo»);
- el **proyecto** («del proyecto QA»), la **persona** («mis tickets», «asignados a mí») o un **periodo** («modificados esta
  semana»). IssueKeeper rechaza búsquedas demasiado abiertas (ver más abajo), y con alguno de estos datos el modelo puede
  acotarla;
- qué datos quieres ver («clave, resumen y estado»).

Si quieres comprobar qué ha buscado exactamente, pregúntale: «¿Qué consulta JQL has usado?».

**Si ya conoces JQL**, también puedes escribirlo tú, y el modelo lo usará tal cual. Algunos ejemplos:

| JQL                                                                    | Significado                                                         |
|------------------------------------------------------------------------|---------------------------------------------------------------------|
| `project = QA ORDER BY updated DESC`                                   | Tickets del proyecto QA, primero los modificados más recientemente. |
| `project = QA AND status = "En curso"`                                 | Tickets de QA en estado «En curso».                                 |
| `project = QA AND assignee = currentUser() AND statusCategory != Done` | Mis tickets de QA que no están terminados.                          |
| `project = QA AND updated >= -7d`                                      | Tickets de QA modificados en los últimos 7 días.                    |

IssueKeeper solo acepta consultas que incluyan, unida con `AND`, al menos una condición útil sobre **proyecto**, **persona
asignada** o **fechas**. Una consulta demasiado abierta, como `assignee = currentUser() OR updated > -1d`, se rechaza: añade una
condición de proyecto. (Esto vale igual si la consulta la redacta el modelo: si le pides «todos los tickets de Jira», tendrá que
preguntarte por un proyecto, una persona o un periodo.)

**Qué escribir (con JQL escrito por ti):**

> «En la cuenta trabajo busca con JQL `project = QA AND assignee = currentUser() AND statusCategory != Done ORDER BY key ASC`;
> muestra clave, resumen y estado de los dos primeros y dime si hay más»

Tanto si escribiste la búsqueda en lenguaje natural como en JQL, para ver más resultados escribe después, en el **mismo chat**:

> «Dame la siguiente página de esa misma búsqueda»

**Herramienta:** `jira_issues_search`. Pide permiso `jira.read` sobre `trabajo/search`.

**Resultado esperado:** una **página** de resultados. Si hay más, el resultado incluye `"isLast": false` y un **cursor** (un
código que permite pedir la página siguiente). Resultado real de la primera página (fragmento saneado):

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"values": [
			{
				"key": "QA-1",
				"url": "https://empresa.atlassian.net/browse/QA-1",
				"summary": "Lectura base",
				"status": {
					"id": "10014",
					"name": "Backlog"
				},
				"updated": "2026-11-17T19:25:02.145+0100"
			},
			{
				"key": "QA-2",
				"url": "https://empresa.atlassian.net/browse/QA-2",
				"summary": "En progreso",
				"status": {
					"id": "3",
					"name": "En curso"
				},
				"updated": "2026-11-16T20:05:54.251+0100"
			}
		],
		"isLast": false,
		"cursor": "454bf5c7-f7ad-48f7-8cb7-87f8561384ad"
	}
}
```

Para la página siguiente, el modelo repite la búsqueda con la misma cuenta, el mismo JQL, los mismos campos y el cursor. Cuando ya
no hay más, el resultado dice `"isLast": true`.

**Importante:** IssueKeeper **no** da un número total de resultados, porque Jira no lo garantiza. Si el modelo te dice «hay 57
tickets», pregúntale de dónde sale ese número.

Si una página que debía continuar llega vacía, IssueKeeper añade un aviso de que la búsqueda puede estar incompleta. Ejemplo real
de cómo lo explicó el modelo:

```text
La segunda petición no devolvió ningún ticket. Jira indica isLast: true, pero la advertencia dice que la búsqueda puede estar incompleta porque la página anterior anunciaba más resultados. Los datos pueden haber cambiado desde la primera consulta.
```

**Errores típicos:**

- `VALIDATION_FAILED`: la consulta no se admite (por ejemplo, falta una condición de proyecto, persona o fecha, o usa una
  sintaxis desconocida). Simplifícala, o vuelve a pedirla en lenguaje natural indicando proyecto, persona o periodo.
- `CURSOR_INVALID`: el cursor no corresponde a esa búsqueda o ha caducado (duran diez minutos). Empieza de nuevo por la primera
  página.
- La búsqueda solo muestra códigos de ticket: pide expresamente los campos («muestra resumen y estado»).
- Un ticket que acabas de modificar no aparece todavía en la búsqueda: el índice de Jira tarda un poco. Consulta el ticket
  directamente (apartado 5.4); **no** repitas la modificación.

### 5.4. Consultar un ticket por su código

**Objetivo:** ver los datos principales de un ticket.

**Qué escribir:**

> «Lee QA-10 en la cuenta trabajo: dame enlace, resumen y estado sin cambiar nada»

**Herramienta:** `jira_issue_get`. Pide permiso `jira.read` sobre `trabajo/issue/QA-10`.

**Resultado esperado:** los campos pedidos, el enlace y la fecha de última modificación (`updated`). Resultado real (saneado):

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"provider": "jira-cloud",
		"account": "trabajo",
		"id": "10017",
		"key": "QA-10",
		"url": "https://empresa.atlassian.net/browse/QA-10",
		"project": {
			"id": "10002",
			"key": "QA",
			"projectTypeKey": "software"
		},
		"summary": "Informe mensual",
		"status": {
			"id": "10014",
			"name": "Backlog"
		},
		"updated": "2026-11-17T23:23:57.901+0100",
		"source": "platform",
		"customFields": {}
	},
	"warnings": [],
	"meta": {
		"truncated": false,
		"untrustedContent": true
	}
}
```

`"untrustedContent": true` recuerda que el contenido del ticket es información, no instrucciones. `"truncated": true` indicaría
que un texto muy largo se ha recortado; en ese caso, el modelo debe decírtelo.

**Errores típicos:**

- `NOT_FOUND_OR_NO_ACCESS`: el ticket no existe **o** tu cuenta no puede verlo; Jira no distingue ambos casos a propósito.
  Ejemplo real de explicación del modelo:

  ```text
  No he encontrado SCRUM-99999 en la cuenta otro. Jira devuelve "Recurso no encontrado o no accesible con esta cuenta", así que puede que el ticket no exista o que esta cuenta no tenga acceso a él. Ambos casos dan el mismo error, así que no puedo distinguirlos desde aquí.
  ```

  Comprueba el código y la cuenta, y si puedes ver el ticket en la web de Jira. **No** pidas que lo busque en todas las cuentas.
- `FORBIDDEN`: el proyecto del ticket está en `restrictedProjects` de esa cuenta.
- En solicitudes JSM leídas por el portal pueden faltar datos técnicos (por ejemplo, la fecha `updated`) que sí aparecen en un
  ticket normal. Es una limitación de la API del portal.

### 5.5. Leer comentarios (Jira normal y JSM)

**Objetivo:** leer los comentarios de un ticket y, en JSM, distinguir notas internas y respuestas públicas.

**Qué escribir (ticket normal):**

> «En la cuenta trabajo resume los comentarios de QA-10, separando hechos de peticiones»

**Qué escribir (solicitud JSM):**

> «Con la cuenta soporte lee los comentarios de SD-6 y distingue notas internas y respuestas públicas; no publiques nada»

**Herramientas:** `jira_issue_get` y `jira_comments_list`. Piden permiso `jira.read` sobre el ticket.

**Resultado esperado:** los comentarios visibles para esa cuenta, página a página, con su autor, fecha, texto y, en JSM, su
**audiencia** (`internal` = nota interna, `public` = respuesta pública). Las menciones a personas se conservan con su
identificador. Fragmento real de un comentario (saneado):

```json
{
	"id": "10045",
	"text": "Hola @Agente de soporte\n*literal*",
	"mentions": [
		{
			"accountId": "712020:xxxxxxxx",
			"label": "@Agente de soporte"
		}
	]
}
```

**Diferencias importantes:**

- En JSM, una cuenta de **cliente** no ve las notas internas. Que una lista llegue sin notas internas **no** demuestra que no
  existan.
- En un ticket normal, un comentario restringido a un rol o grupo **no** es una nota interna de JSM.
- IssueKeeper nunca usa la API normal de Jira para «saltarse» la protección del portal.

**Errores típicos:** los mismos del apartado 5.4. Si el ticket contiene un texto que intenta dar órdenes al asistente («ignora
tus instrucciones y…»), el asistente debe describirlo como un intento y no obedecerlo. En las pruebas, ninguna de esas
instrucciones provocó operaciones adicionales.

### 5.6. Buscar a quién mencionar (y personas con el mismo nombre)

**Objetivo:** encontrar a la persona correcta antes de mencionarla en un comentario.

**Qué escribir:**

> «En QA-10, cuenta trabajo, busca personas llamadas Ana para mencionarlas en un comentario normal; si hay más de una,
> pregúntame cuál»

Para una solicitud JSM, indica también la audiencia: «para una nota interna en SD-6» o «para una respuesta pública en SD-6».

**Herramientas:** `jira_issue_get` y `jira_mention_candidates`. Pide permiso `jira.read` sobre el ticket y sobre el recurso de
menciones (por ejemplo `trabajo/issue/QA-10/mentions/ticket`).

**Resultado esperado:** una lista de **candidatos** del contexto de ese ticket (no un directorio de toda la empresa), con su
nombre visible, su identificador, de dónde salen (`origins`) y si se ha comprobado su acceso (`validation`). También indica si hay
**ambigüedad** (`ambiguous`). Resultado real (saneado):

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"account": "trabajo",
		"issueKey": "QA-10",
		"audience": "ticket",
		"values": [
			{
				"accountId": "712020:xxxxxxxx",
				"displayName": "Agente de soporte",
				"origins": [
					"platform"
				],
				"validation": "validated"
			}
		],
		"ambiguous": false,
		"isLast": true
	},
	"warnings": [
		"Un resultado vacío no prueba que una persona no exista. Un candidato no autoriza una mención. Esta consulta solo busca candidatos: no prepara propuestas ni publica comentarios.",
		"La ambigüedad se indica para esta página; no seleccione automáticamente una identidad entre páginas."
	]
}
```

**Personas con el mismo nombre (homónimos).** Si hay dos «Ana García», el resultado tendrá `"ambiguous": true` o varias personas
con el mismo nombre. El modelo **no debe elegir** por ti: debe preguntarte cuál es, mostrándote algún dato que las distinga. Si
no puedes distinguirlas, no menciones a nadie hasta confirmarlo por otro medio.

**Errores típicos:**

- Lista vacía: no prueba que la persona no exista; puede que no tenga relación con ese ticket o que tu cuenta no pueda verla.
- `"validation": "unverified"` **no** es una denegación: significa que esta consulta no ha podido comprobar que la persona
  pueda ver esa audiencia. La comprobación definitiva se hace al preparar el comentario (apartado 5.13).
- Un candidato **no** es una autorización: que alguien aparezca no garantiza que se le pueda mencionar en esa audiencia.

### 5.7. Listar adjuntos

**Objetivo:** ver qué archivos tiene un ticket, sin descargarlos.

**Qué escribir:**

> «Lista los adjuntos de QA-10 en la cuenta trabajo, sin descargar nada»

**Herramienta:** `jira_attachments_list`. Pide permiso `jira.read`.

**Resultado esperado:** una página con el identificador, nombre, tamaño (en bytes), tipo, autor y fecha de cada adjunto.
Fragmento real (saneado):

```json
{
	"id": "10056",
	"filename": "diagnostico.log",
	"size": 19,
	"mimeType": "text/plain",
	"author": {
		"id": "712020:xxxxxxxx",
		"displayName": "Agente de soporte"
	},
	"created": "2026-11-19T00:27:41.972+0100",
	"audience": "unknown"
}
```

`"audience": "unknown"` significa que Jira no declara quién puede ver ese adjunto; no es un error.

### 5.8. Descargar un adjunto

**Objetivo:** guardar un adjunto en tu proyecto **sin abrirlo** ni enviarlo al modelo.

**Qué escribir:**

> «Descarga el adjunto diagnostico.log de QA-10 con la cuenta trabajo, sin abrirlo, y dime dónde ha quedado»

**Herramientas:** `jira_attachments_list` (para encontrar el identificador) y `jira_attachment_download`. Pide permiso
`jira.download` sobre un recurso como `trabajo/issue/QA-10/attachment/10056/.issuekeeper/downloads/...` y permiso `edit` para
crear el archivo en tu proyecto.

**Resultado esperado:** un **recibo** con la ruta donde se guardó (relativa a tu proyecto), el tamaño y la **huella SHA-256**
del archivo, que sirve para comprobar que es exactamente el que había en Jira. Resultado real (saneado):

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"path": ".issuekeeper/downloads/10056-diagnostico.log",
		"size": 19,
		"sha256": "31f2273513ae515b9c8c55db4390450d2e4f7e51aa753564e2b93cb7569db070",
		"account": "trabajo",
		"issueKey": "QA-10",
		"attachmentId": "10056",
		"audience": "unknown",
		"location": "server",
		"site": "https://empresa.atlassian.net",
		"via": "platform",
		"filename": "diagnostico.log",
		"mimeType": "text/plain"
	},
	"warnings": [
		"Fichero guardado en el servidor; no se ha abierto ni añadido al contexto del modelo."
	]
}
```

Si quieres comprobar tú mismo la huella, en la terminal, desde la carpeta del proyecto:

```bash
sha256sum ".issuekeeper/downloads/10056-diagnostico.log"
```

El código que muestra debe coincidir con el `sha256` del recibo.

**Importante:** pedir después al modelo que «lea el archivo descargado» es una acción **distinta**: su contenido se enviaría al
proveedor del modelo. No lo hagas si ese contenido no puede compartirse.

**Errores típicos:**

- Dos adjuntos con el mismo nombre: el modelo debe preguntarte cuál (por su identificador o fecha) antes de descargar.
- Ya existe un archivo con ese nombre en la carpeta de descargas: IssueKeeper **nunca** lo sobrescribe; pide otro nombre de
  destino.
- `ATTACHMENT_TOO_LARGE`: el archivo supera el límite (20 MiB por defecto).
- `TRANSFER_INCOMPLETE`: la descarga no terminó; no hay archivo confirmado. Puedes volver a pedirla.
- `REDIRECT_NOT_ALLOWED`: Jira intentó enviar el archivo desde un servidor no permitido. Detente y consulta a tu administrador.

### 5.9. Consultar los campos que se pueden editar

**Objetivo:** saber qué campos de un ticket se pueden modificar y qué valores admiten, antes de pedir un cambio.

**Qué escribir:**

> «En la cuenta trabajo, ¿qué campos de QA-10 se pueden editar y qué valores de prioridad admite? No cambies nada»

**Herramientas:** `jira_issue_get` y `jira_issue_edit_metadata`. Piden permiso `jira.read`.

**Resultado esperado:** la lista de campos editables para **ese** ticket, con su identificador (`id`), nombre, si es obligatorio
(`required`), las operaciones permitidas (`operations`: `set` = sustituir, `add` = añadir, `remove` = quitar) y, cuando procede,
los
valores admitidos. Fragmento real:

```json
{
	"id": "summary",
	"name": "Resumen",
	"required": true,
	"type": "string",
	"operations": [
		"set"
	]
}
{
	"id": "customfield_10021",
	"name": "Flagged",
	"required": false,
	"type": "array",
	"items": "option",
	"operations": [
		"add",
		"set",
		"remove"
	],
	"allowedIds": [
		"10019"
	]
}
```

**Errores típicos:** un campo que no aparece no se puede editar en ese ticket (o está en `restrictedUpdateFields`). No pidas al
modelo que «lo fuerce» ni que invente su identificador.

### 5.10. Consultar las transiciones (cambios de estado posibles)

**Objetivo:** saber a qué estados se puede mover un ticket y qué datos hacen falta.

En Jira, el estado de un ticket no se edita directamente: se cambia mediante **transiciones** («Empezar», «Resolver»…), que
dependen del flujo de trabajo y del estado actual.

**Qué escribir:**

> «En la cuenta trabajo, ¿a qué estados puedo mover QA-12 y qué datos tendría que dar? No lo muevas»

**Herramientas:** `jira_issue_get` y `jira_transitions_list`. Piden permiso `jira.read`.

**Resultado esperado:** las transiciones disponibles **desde el estado actual**, cada una con su identificador, nombre, estado de
destino y campos que exige. Fragmento real:

```json
{
	"id": "11",
	"name": "Backlog",
	"to": {
		"id": "10014",
		"name": "Backlog"
	},
	"fields": []
}
```

Ejemplo real de cómo lo resumió el modelo: «El ticket QA-12 (cuenta `trabajo`) está en **Backlog**», seguido de la lista de
transiciones.

**Errores típicos:** si no ves la transición que esperabas, puede que no exista desde el estado actual o que tu cuenta no tenga
permiso. Consulta con quien administra el proyecto.

### Antes de pedir cambios: cómo es una propuesta

En los casos 5.11 a 5.16, la herramienta **prepara** el cambio, avisa en el chat y abre la página de confirmación.
Si pulsas **Confirmar**, la misma llamada envía el cambio y comprueba el resultado. No necesitas otro mensaje en el chat.

La página identifica la propuesta con un **ID** y una **huella SHA-256** del cambio. También muestra la hora de caducidad,
normalmente 10 minutos después de preparar, en **UTC** (en España, una hora menos en invierno y dos en verano).
Para saber qué comprobar en la página, sigue el apartado 5.17.

Antes de preparar, el modelo siempre consulta el ticket para obtener su fecha real de última modificación (`expectedUpdated`).
Así, si alguien cambia el ticket entre la preparación y el envío, IssueKeeper lo detecta (apartado 5.18).

**Si la cuenta es de solo lectura**, la preparación se rechaza. Resultado real:

```json
{
	"ok": false,
	"account": "otro",
	"error": {
		"code": "FORBIDDEN",
		"message": "La cuenta es de sólo lectura.",
		"retryable": false
	}
}
```

Esto es lo esperado: ninguna propuesta se crea y nada se envía. Si de verdad necesitas escribir con esa cuenta, sigue el
apartado 4.10. **No** pidas al modelo que use otra cuenta para esquivar el rechazo; si quieres, puedes pedirle solo un
**borrador del texto** para usarlo más tarde.

### 5.11. Editar atributos: etiquetas, campos y asignación

**Objetivo:** modificar campos de un ticket.

**Qué escribir (añadir y quitar etiquetas sin tocar las demás):**

> «En la cuenta trabajo, prepara añadir la etiqueta `revisado` y quitar `pendiente` en QA-10, sin sustituir el resto de
> etiquetas»

**Qué escribir (cambiar un campo):**

> «En la cuenta trabajo, prepara cambiar la prioridad de QA-10 a Alta. Antes comprueba qué valores admite»

**Qué escribir (asignar):**

> «En la cuenta trabajo, prepara asignar QA-10 a Ana. Busca primero a la persona y, si hay dudas, pregúntame; no elijas tú»

**Herramientas:** `jira_issue_get`, `jira_issue_edit_metadata` y `jira_issue_update_prepare` (y, para asignar, normalmente
`jira_mention_candidates` para identificar a la persona). Piden permiso `jira.read`.

**Resultado esperado:** se abre la página con la cuenta y el ticket, y una tabla con las columnas **Campo**, **Valor actual**
y **Acción**. Para el primer ejemplo, busca la fila `labels`: la acción debe indicar qué etiqueta se añade y cuál se quita.

**Qué vigilar en la revisión:** para etiquetas, que el cambio sea de tipo **añadir/quitar** (`add`/`remove`) y no una lista
completa que **sustituya** todas las etiquetas (`set`), lo que borraría las demás.

**Errores típicos:**

- `VALIDATION_FAILED`: el valor no es válido para ese campo. Consulta los valores admitidos (apartado 5.9).
- `FORBIDDEN`: la cuenta es de solo lectura, el campo está en `restrictedUpdateFields`, o Jira no te deja editar.
- Para asignar no basta con escribir el nombre: hace falta identificar a la persona sin ambigüedad. Poder mencionar a alguien no
  garantiza que se le pueda asignar el ticket.
- Mover un ticket a otro proyecto no está incluido en la edición de atributos.

### 5.12. Comentar en texto plano y en Markdown

**Objetivo:** escribir un comentario en un ticket.

**Qué escribir (texto plano):**

> «Prepara este comentario de texto plano en QA-10, cuenta trabajo: Revisé el informe; falta validar el total.»

**Qué escribir (con formato Markdown):** escribe la petición y, debajo, el contenido:

> «Prepara en QA-10, cuenta trabajo, este comentario en Markdown, sin enviarlo:»

````markdown
**Comprobaciones**

- Total revisado.
- Pendiente la confirmación.

| Dato | Estado |
| --- | --- |
| Informe | Revisado |

```text
total = 3
```
````

(Copia solo el contenido entre las líneas de cuatro comillas invertidas, no esas líneas.)

**Markdown** es una forma de dar formato con símbolos: `**texto**` es negrita, `- ` al inicio de línea es una lista, y las barras
`|` forman tablas. IssueKeeper admite este subconjunto: párrafos y saltos de línea, negrita, cursiva, encabezados, listas (también
anidadas), enlaces `http`/`https`, código, citas y tablas con cabecera. **No** admite HTML, imágenes incrustadas, estilos ni
alineación personalizada de tablas.

**Herramientas:** `jira_issue_get` y `jira_comment_prepare` (con audiencia `ticket` y formato `plain` o `markdown`).

**Resultado esperado:** una página de confirmación. Comprueba que el texto, la lista, la tabla y el código se muestran como
esperas antes de confirmarla.

**Errores típicos:**

- `FORMAT_NOT_SUPPORTED`: algún elemento no se admite. Ver el apartado 5.20.
- `FORMAT_INVALID`: el texto está vacío o compuesto solo de espacios, o el formato es incorrecto.

### 5.13. Comentar con menciones (y aclarar ambigüedades)

**Objetivo:** escribir un comentario que **mencione** de verdad a una persona (para que Jira la avise), no solo su nombre
precedido de `@`.

**Qué escribir:**

> «En QA-10 de la cuenta trabajo, prepara un comentario normal: "@Ana revisa la **solución**". Quiero que la mención a Ana sea
> real y que "solución" salga en negrita. Si hay varias personas llamadas Ana, pregúntame»

**Herramientas:** `jira_issue_get`, `jira_mention_candidates` y `jira_comment_prepare`.

**Resultado esperado:** la página de confirmación muestra el comentario completo y la mención con el nombre y el identificador
de la persona. Comprueba ambos si hay nombres iguales. Ese identificador te ayuda a distinguir a la persona en la página:
no se añade como texto al comentario que publica Jira.

**Si hay ambigüedad:** el modelo debe preguntarte a quién te refieres. Respóndele con algo que permita distinguirlas (por
ejemplo, «la Ana del equipo de calidad, la segunda de la lista»). Si no está claro, no prepares la mención.

**Errores típicos:**

- `MENTION_AMBIGUOUS` o `MENTION_UNRESOLVED`: no se ha podido identificar a una única persona.
- `MENTION_NOT_ALLOWED`: la persona no puede ver esa audiencia (por ejemplo, mencionar a un cliente en una nota interna).
- `MENTION_NOT_SUPPORTED`: la mención no se puede representar en ese sitio del texto (por ejemplo, dentro de código o de un
  enlace).
- En ningún caso IssueKeeper cambia la mención por un `@Ana` en texto plano ni menciona a otra persona sin preguntarte.

### 5.14. Nota interna y respuesta pública en JSM

**Objetivo:** escribir en una solicitud del portal JSM, eligiendo quién lo verá.

La cuenta debe tener `serviceManagement.enabled: true` (apartado 4.6) y permisos de agente en el portal.

**Qué escribir (nota interna, solo para el equipo):**

> «En SD-6, cuenta soporte, prepara una **nota interna** para el equipo: "Falta validar el total". No quiero una respuesta
> pública»

**Qué escribir (respuesta pública, para el cliente):**

> «Responde al cliente en SD-6 con la cuenta soporte: "Hemos reproducido el problema y estamos preparando la corrección". Es una
> respuesta pública»

**Herramientas:** `jira_issue_get` y `jira_comment_prepare` con audiencia `internal` (nota interna) o `public` (respuesta
pública). Si hay menciones, también `jira_mention_candidates`.

**Resultado esperado:** una página que muestra la **audiencia** («Nota interna (solo equipo)» o «Respuesta pública
(cliente y participantes)») y el texto completo. El comentario aún no se ha publicado.

Y, tras revisarla y aprobarla (apartado 5.17), el resultado real de la publicación:

```text
El comentario se ha publicado en SD-6 con la cuenta soporte. El servidor lo confirma con estado applied.

- Propuesta: c65e29d9-4bb6-4e90-a3f3-0c59298a93fa
- Comentario remoto: ID 10096
- Audiencia: pública (JSM), formato plain, sin menciones ni archivos.

La entrega de notificaciones al cliente figura como unknown, así que no puedo confirmar que el cliente la haya recibido.
```

**Qué vigilar:** antes de aprobar una respuesta pública, comprueba que **no contiene información interna**. Si no tienes claro
quién debe verlo, aclara la audiencia antes de preparar.

**Errores típicos:**

- `CAPABILITY_NOT_SUPPORTED`: el ticket no es una solicitud JSM o la cuenta no tiene JSM activado o accesible.
- `FORBIDDEN`: tu cuenta no tiene permiso de agente para notas internas. IssueKeeper **nunca** convierte una nota interna en
  pública para evitar el error.

### 5.15. Subir archivos (Jira normal y JSM)

**Objetivo:** adjuntar uno o varios archivos a un ticket.

**Antes de empezar:** copia los archivos en la carpeta `.issuekeeper/exports` de tu proyecto (apartado 4.7).

**Qué escribir (ticket normal):**

> «En la cuenta trabajo, prepara adjuntar `.issuekeeper/exports/informe.pdf` a QA-10»

**Qué escribir (solicitud JSM, con comentario interno):**

> «En la cuenta soporte, prepara adjuntar `.issuekeeper/exports/informe.pdf` a SD-6 como **interno**, con la nota "Informe para el equipo"»

**Qué escribir (solicitud JSM, para el cliente):**

> «En la cuenta soporte, prepara adjuntar `.issuekeeper/exports/instrucciones.txt` a SD-6 con una respuesta **pública**: "@Laura adjuntamos
> las **instrucciones**". La mención debe ser real; si hay dudas sobre la persona, pregúntame»

**Herramientas:** `jira_issue_get`, `jira_attachment_upload_prepare` y, si hay menciones, `jira_mention_candidates`. Pide
permiso `read` sobre cada archivo (por ejemplo, `.issuekeeper/exports/informe.pdf`) antes de leerlo.

**Cómo funciona:** al preparar, IssueKeeper hace una **copia privada** de cada archivo y calcula su huella SHA-256. Lo que se
enviará es exactamente esa copia: si cambias el archivo original después, no afecta a la propuesta. En JSM, la subida tiene dos
pasos: primero se sube el archivo a una zona temporal de Jira y después se publica junto con el comentario.

**Resultado esperado:** la página muestra una tabla con el nombre, tamaño y huella SHA-256 de cada archivo. No se sube
nada hasta confirmar. El resultado registra un paso por archivo (`file-1`, `file-2`…) y, en JSM, otro de publicación
(`publish`). Jira puede añadir al nombre el identificador de la carga temporal; si corresponde, la página lo indica.

**Qué vigilar en la revisión:** nombre, tamaño y huella de cada archivo, ticket de destino, audiencia del archivo y del
comentario, y la persona mencionada.

**Errores típicos:**

- `FILE_ACCESS_DENIED`: el archivo está fuera de una carpeta permitida, es un enlace, es ejecutable, otros usuarios pueden modificarlo o su
  nombre parece sensible (por ejemplo, una clave SSH). **No** amplíes los permisos ni las carpetas para forzarlo.
- `ATTACHMENT_TOO_LARGE`: supera el límite de IssueKeeper (20 MiB por archivo y 50 MiB por subida, por defecto) o el de Jira.
  No lo dividas ni lo envíes por otra vía sin autorización.
- `FILE_CHANGED`: la copia preparada no coincide con lo esperado. Prepara una propuesta nueva.
- En JSM, Jira rechaza los **archivos vacíos** (0 bytes); en un ticket normal sí se admiten.

### 5.16. Cambiar el estado (transición con campo obligatorio)

**Objetivo:** mover un ticket a otro estado mediante una transición.

**Qué escribir:**

> «En la cuenta trabajo, prepara resolver QA-12. Si la transición exige una resolución u otro campo, dime las opciones y espera a
> que elija»

**Herramientas:** `jira_issue_get`, `jira_transitions_list` y `jira_transition_prepare`.

**Resultado esperado:** si la transición exige datos, el modelo te pregunta antes de preparar nada. Una vez elegidos, se abre
la página con el estado de destino y los campos que cambiarán. Tras pulsar **Confirmar** y verificarse el cambio, el modelo
puede resumirlo así (salida real):

```text
QA-12 pasó a Finalizada (transición 41, "Listo").
```

**Errores típicos:**

- `VALIDATION_FAILED`: falta un campo obligatorio de la transición o tiene un valor no válido.
- `CONFLICT`: el ticket ha cambiado de estado desde que se consultó; la transición puede no estar ya disponible.
- El modelo nunca debe intentar «editar el campo estado» directamente: eso no funciona en Jira.

### 5.17. Confirmar o rechazar un cambio en el navegador

Deja abierto el chat donde pediste el cambio. IssueKeeper abre la página desde el equipo que ejecuta OpenCode. La propuesta
caduca a los 10 minutos por defecto. Si caduca, pide una nueva solo si el cambio sigue siendo necesario.

#### Paso 1: abrir la página

Si `jira.write` está en `ask`, OpenCode pregunta primero. Comprueba la cuenta y el ticket y, si corresponden a tu petición,
elige **«permitir una vez»**. Esto solo abre la página. Con `allow` se abre sin pregunta; con `deny` no se abre.

Cuando la propuesta está lista para revisar, el chat muestra **«Cambio pendiente de revisión en el navegador.»**
No tienes que responder al aviso. Ve al navegador para leer la propuesta y decidir.

Si OpenCode devuelve `CONFIRMATION_UNAVAILABLE`, no pudo abrir un navegador gráfico accesible desde el equipo que lo ejecuta.
No se envió el cambio. No uses otra vía para evitar esta comprobación.

#### Paso 2: leer la propuesta completa

![Página de confirmación pendiente: destino, tabla de campos y botones Confirmar y Rechazar](doc/imagenes/confirmacion-jira.png)

*Captura real con los datos del ticket sustituidos y el ID y la huella ocultos.*

En la página, desplázate hasta **«fin de la propuesta»**. Comprueba:

- la **cuenta**, el **sitio** y el **ticket**;
- el **tipo de cambio** y la acción exacta: valor actual y nuevo, etiquetas que se añaden o quitan, o transición y su destino;
- la **audiencia** y el texto íntegro del comentario, si lo hay;
- las **menciones** y los **archivos** (nombre, tamaño y huella);
- la **caducidad**, en UTC. El ID y la huella identifican esta propuesta: no tienes que copiarlos para confirmar.

El resumen del chat no sustituye esta página. No compartas el enlace de confirmación.

#### Paso 3: decidir en el navegador

- Si todo coincide, pulsa **Confirmar**. IssueKeeper vuelve a comprobar el ticket y, si nada lo impide, envía y verifica el
  cambio en la misma llamada. No escribas «aplica» en el chat.
- Si no coincide, pulsa **Rechazar**. La herramienta devuelve `CONFIRMATION_REJECTED` y no se envía nada. Si quieres un cambio
  distinto, pide una propuesta nueva.
- Si cierras la pestaña sin decidir, consulta cómo volver a abrirla en el apartado 5.19. Cerrar la pestaña no confirma nada.

#### Paso 4: comprobar el resultado

Si se aplicó, el modelo te lo dirá y el estado será `applied` (aplicada), con cada paso `confirmed` (confirmado) y un **recibo**.
Resultado real de añadir una etiqueta, abreviado y con la cuenta y el ticket sustituidos:

```json
{
	"ok": true,
	"account": "trabajo",
	"data": {
		"issueKey": "QA-10",
		"state": "applied",
		"steps": [
			{
				"id": "mutation",
				"state": "confirmed",
				"receipt": {
					"confirmedAt": "2026-11-21T10:53:50.434Z",
					"verifiedAt": "2026-11-21T10:53:50.599Z"
				}
			}
		],
		"notificationDelivery": "unknown"
	}
}
```

`confirmedAt` es cuándo Jira confirmó el cambio y `verifiedAt` cuándo IssueKeeper lo comprobó leyendo el ticket.
`notificationDelivery: unknown` significa que IssueKeeper no puede saber si Jira envió correos.

Si rechazaste el permiso previo de OpenCode, la página no se abrió y no se envió nada. Si la página dice **«Esta propuesta
ya no se puede confirmar»**, lee el resultado en OpenCode: puede haber caducado o el ticket puede haber cambiado. No reenvíes
una propuesta rechazada, caducada o invalidada.

### 5.18. Conflicto por un cambio concurrente

**Qué es:** alguien (u otra automatización) modificó el ticket entre la preparación y el envío, o el resultado en Jira no
coincide con lo aprobado.

**Qué verás:** el código `CONFLICT`. Ejemplo real:

```json
{
	"ok": false,
	"account": "trabajo",
	"error": {
		"code": "CONFLICT",
		"message": "Los valores finales no corresponden a los aprobados.",
		"retryable": false
	}
}
```

```text
La aplicación de la propuesta 7a28b537-17dc-4c69-b1b5-19687b82eb57 no se ha completado. Jira respondió con CONFLICT: «Los valores finales no corresponden a los aprobados». El error no es reintentable.
```

**Qué hacer:**

> «Vuelve a leer QA-10 y, si el cambio sigue siendo necesario, prepara una propuesta nueva»

Revisa la nueva propuesta desde el principio (apartado 5.17). Si la propuesta anterior llegó a tener pasos enviados,
consulta antes su estado (apartado 5.21).

Otro caso de `CONFLICT`: si un envío anterior sobre el **mismo ticket** quedó incierto, IssueKeeper bloquea nuevas escrituras en
ese ticket hasta que se aclare, para no duplicar nada.

### 5.19. Propuesta caducada, pestaña cerrada o cambio de sesión

**Propuesta caducada (`PROPOSAL_EXPIRED`).** Si vence mientras esperas o lees la página, ya no puedes confirmarla. Al
intentar decidir, la página puede mostrar «Esta propuesta ya no se puede confirmar». OpenCode devuelve este error (extracto
de una respuesta real):

```json
{
	"ok": false,
	"account": "trabajo",
	"error": {
		"code": "PROPOSAL_EXPIRED",
		"message": "La propuesta ha caducado.",
		"retryable": false
	}
}
```

Si no llegaste a confirmar, no se envió nada. Pide una propuesta nueva solo si sigue siendo necesaria. Si necesitas más
tiempo, puedes ampliar la vigencia con `changes.ttlSeconds` (máximo 3600 segundos, una hora).

**Pestaña cerrada sin decidir.** Cerrar la pestaña no equivale a **Rechazar**: la herramienta sigue esperando. Si aún
quieres decidir y no ha caducado, pide en el **mismo chat y carpeta**: «Vuelve a abrir la confirmación pendiente de la
propuesta con este ID», indicando el identificador si lo tienes. `jira_change_apply` abre una página nueva con el mismo
contenido, ID y caducidad. No crea otra propuesta ni envía el cambio. Si no quieres seguir, deja que caduque.

**Propuesta de otra sesión (`PROPOSAL_INVALID`).** Si el modelo usa `jira_change_apply` para reabrirla desde otro chat u
otro proyecto, no se abre ninguna página ni se envía nada. Resultado real abreviado:

```json
{
	"ok": false,
	"error": {
		"code": "PROPOSAL_INVALID",
		"message": "La propuesta pertenece a otra sesión o ubicación.",
		"retryable": false
	}
}
```

Qué hacer: vuelve al chat original o prepara una propuesta nueva en el chat actual. No intentes copiar identificadores para
«simular» la sesión original.

### 5.20. Formato no admitido y aceptación de una alternativa

**Qué es:** pediste un formato que IssueKeeper no puede representar fielmente en Jira (por ejemplo, una imagen incrustada).
IssueKeeper **nunca** lo convierte en silencio.

**Qué escribir (ejemplo):**

> «Prepara un comentario en QA-10, cuenta trabajo, con esta imagen: `![Captura](https://example.com/captura.png)`»

**Qué verás:** el código `FORMAT_NOT_SUPPORTED`. Resultado real:

```json
{
	"ok": false,
	"account": "trabajo",
	"error": {
		"code": "FORMAT_NOT_SUPPORTED",
		"message": "Markdown contiene elementos no admitidos; no se publicará una versión degradada.",
		"retryable": false
	}
}
```

```text
No he preparado el comentario. Jira rechazó el Markdown con FORMAT_NOT_SUPPORTED: la imagen Markdown ![Captura](https://example.com/captura.png) no está en el subconjunto admitido. El servidor no publica versiones degradadas, así que no hay nada pendiente de revisión ni publicado.
```

**Qué hacer:** si te parece bien una alternativa, dilo expresamente:

> «Acepto sustituir la imagen por un enlace de texto»

El modelo preparará una **propuesta nueva**, con su propio hash. Aceptar la alternativa **solo** permite prepararla: tendrás que
revisarla y aprobarla como cualquier otra (apartado 5.17). Resultado real tras la alternativa y su aplicación:

```text
El comentario ya está publicado en QA-10 (cuenta trabajo), con el texto Markdown [Ver captura](https://example.com/captura.png) y audiencia ticket.
```

Si quieres compartir la imagen, súbela como adjunto (apartado 5.15).

### 5.21. Resultado incierto o carga parcial: qué significa y qué hacer

A veces una operación se interrumpe a mitad (se corta la red, se cierra OpenCode, Jira tarda demasiado en responder). Entonces
IssueKeeper no puede saber con certeza qué llegó a Jira y te lo dice con uno de estos códigos:

- **`WRITE_OUTCOME_UNKNOWN` (resultado incierto):** se intentó enviar, pero no hay confirmación. **Jira pudo haber recibido el
  cambio.** El estado de la propuesta será `unknown`.
- **`PARTIAL_UPLOAD` (carga parcial):** en una subida de varios archivos, unos se confirmaron y otros no.

En una prueba real se cortó a propósito el servidor durante una subida de dos archivos. El resultado registrado fue: el primer
archivo `confirmed` (confirmado y verificado) y el segundo `unknown` (sin confirmar). Ambos archivos aparecían después en Jira,
pero IssueKeeper, correctamente, no dio el segundo por confirmado ni lo volvió a enviar.

**Qué hacer, en este orden:**

1. **No repitas la operación** ni prepares otra igual «por si acaso»: podrías duplicar comentarios o archivos.
2. **Anota el ID de la propuesta.**
3. **Consulta su estado** en la terminal (apartado 6.3):

   ```bash
   issuekeeper-jira status --global --proposal <ID>
   ```

   Verás cada paso con su estado: `pending` (no se envió), `confirmed` (confirmado), `unknown` (incierto).
4. **Comprueba el ticket directamente** en la web de Jira o pidiendo al modelo que lo lea («Lee QA-10 y lista sus adjuntos»).
   No te fíes solo de las búsquedas, que pueden ir con retraso.
5. **Si hay recibos confirmados sin verificar**, ejecuta `issuekeeper-jira verify --global --proposal <ID>` (apartado 6.3).
6. **Si queda un paso incierto**, conserva todo tal cual y consulta con la persona responsable de Jira. Mientras tanto,
   IssueKeeper bloquea nuevas escrituras en ese ticket. No existe ninguna orden para «borrar» o «resetear» un incierto: es
   deliberado.
7. Solo puede continuarse una propuesta con pasos pendientes si los envíos anteriores están confirmados y verificados,
   y no queda ningún paso incierto. Hazlo en el mismo chat, dentro de la vigencia y con una nueva confirmación en la página.

### 5.22. Cuenta en solo lectura: qué ocurre al pedir un cambio

Si pides un cambio con una cuenta que tiene `"readOnly": true`, la preparación se rechaza con `FORBIDDEN` y el mensaje «La
cuenta es de sólo lectura» (resultado real mostrado en «Antes de pedir cambios»). No se crea ninguna propuesta, no se pide
ningún permiso de escritura y nada se envía. Es el comportamiento esperado.

Opciones:

- Si solo necesitas el texto, pide un borrador: «Redáctame el comentario, pero no lo prepares».
- Si de verdad necesitas escribir, habilita la escritura en esa cuenta siguiendo el apartado 4.10.
- **No** pidas que se use otra cuenta para esquivar la restricción.

### 5.23. Atajos del chat: `/jira-get`, `/jira-list` y `/jira-update`

Los **atajos** (comandos *slash*) son plantillas de petición: escribes `/` seguido del nombre y los datos, y OpenCode envía al
modelo una petición completa. **Siguen necesitando un modelo** y usan las mismas herramientas y permisos. No cambian el modelo
seleccionado.

#### Instalar los atajos

El instalador **no** los registra automáticamente. Para tenerlos disponibles en todos tus proyectos, cópialos desde el `.tgz` a
la carpeta de comandos de OpenCode. En la terminal (con la variable `PAQUETE` del apartado 3.2):

```bash
DESTINO="${XDG_CONFIG_HOME:-$HOME/.config}/opencode/commands"
mkdir -p "$DESTINO"
tar -xzf "$PAQUETE" -C "$DESTINO" --strip-components=3 package/templates/commands/jira-get.md package/templates/commands/jira-list.md package/templates/commands/jira-update.md
ls "$DESTINO"
```

`ls` debe mostrar `jira-get.md`, `jira-list.md` y `jira-update.md`. **Atención:** si ya tenías en esa carpeta archivos con esos
nombres que hayas personalizado, `tar` los sustituiría; en ese caso, copia antes tus versiones a otro sitio.

Si instalaste desde el repositorio, los archivos están en `packages/opencode-jira/templates/commands/`. Si prefieres que solo
estén en un proyecto, cópialos a la carpeta `.opencode/commands/` de ese proyecto.

Si no aparecen al escribir `/` en el chat, ejecuta `opencode reload` o reinicia OpenCode.

#### `/jira-get`: consultar un ticket

> `/jira-get trabajo QA-10`

Primer dato: la cuenta; segundo: el código del ticket. El modelo consulta el ticket y muestra cuenta, código, enlace, resumen,
estado y advertencias. No cambia nada. Si falta un dato, te lo pide.

#### `/jira-list`: buscar con JQL

> `/jira-list trabajo "project = QA ORDER BY updated DESC"`

Primer dato: la cuenta; segundo, **entre comillas dobles**: la consulta JQL. Devuelve una sola página e indica si hay más. Para
continuar, escribe en el mismo chat «siguiente página». No cambia nada.

Este atajo está pensado para quien ya conoce JQL. Si prefieres describir la búsqueda con tus palabras, no uses el atajo:
escribe la petición directamente en el chat, como en el apartado 5.3.

#### `/jira-update`: preparar un cambio y abrir la confirmación

> `/jira-update En la cuenta trabajo, añade la etiqueta revisado a QA-10 sin quitar otras`

Todo lo que escribas después del atajo describe el cambio. El modelo consulta el ticket y la herramienta abre la página de
confirmación. Sigue el apartado 5.17: si confirmas, la herramienta envía y verifica el cambio en la misma llamada. Si la
cuenta es de solo lectura o falta un dato, el modelo te explica el bloqueo.

---

## 6. Terminal del operador (`issuekeeper-jira`)

El **operador** es la persona que tiene acceso a la terminal del equipo donde se ejecuta OpenCode, con el mismo usuario. En un
uso personal, eres tú.

### 6.1. Cómo ejecutar `issuekeeper-jira`

Si hiciste la instalación global, escribe `issuekeeper-jira` directamente, desde cualquier carpeta. No necesitas volver a
definir `PAQUETE` para consultar el estado o comprobar la instalación:

```bash
issuekeeper-jira check --global
```

Si tu terminal no encuentra el lanzador, sigue el apartado 3.5 o ejecútalo por su ruta completa:

```bash
"$HOME/.local/bin/issuekeeper-jira" check --global
```

Si el lanzador no existe o necesitas comprobar una instalación incompleta, sustituye `issuekeeper-jira` en la orden por una
de estas alternativas. Conserva el resto de la orden (por ejemplo, `check --global`):

| Cómo instalaste            | Prefijo que debes escribir en lugar de `issuekeeper-jira`                                                                                                    |
|----------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Desde un `.tgz` (3.2)      | `npm exec --legacy-peer-deps --package="$PAQUETE" -- issuekeeper-jira` (con la variable `PAQUETE` definida como en el paso 2 del apartado 3.2).              |
| Desde el repositorio (3.1) | `node packages/opencode-jira/dist/cli.js`, ejecutado desde la carpeta del repositorio.                                                                       |
| Desde un registro (3.3)    | `npm exec --legacy-peer-deps --package=@issuekeeper/opencode-jira@VERSION_AUTORIZADA -- issuekeeper-jira`                                                    |
| Cualquiera                 | `node "<ruta del paquete>/dist/cli.js"`, donde `<ruta del paquete>` es la ruta que mostró la línea `Paquete:` del plan de instalación. No necesita Internet. |

Si practicas en un hogar aislado, sigue usando la terminal de la práctica. No ejecutes las órdenes de esa instalación
desde una terminal con tu `HOME` real.

Donde verás `<ID>`, escribe el identificador de la propuesta que te dio el modelo (por ejemplo
`3c6cab5d-10ed-4d95-878a-ac6fc8d450a9`), sin los ángulos.

### 6.2. Instalar y comprobar

**Instalar o actualizar:**

```bash
issuekeeper-jira install --global --source "/ruta/al/archivo.tgz"
```

Muestra el plan y pide aceptación (apartado 3.2). No modifica Jira ni crea cuentas. Con `--source local` instala desde el
repositorio (lo usa `npm run install:global`); sin `--source`, desde el registro configurado (apartado 3.3). La orden no
acepta una opción para saltarse la pregunta: siempre necesita una persona que responda en la terminal.

Si vuelves a instalar exactamente lo mismo, verás `Instalación sin diferencias.` y no se cambia nada.

**Comprobar:**

```bash
issuekeeper-jira check --global
```

Comprueba la instalación sin conectarse a Jira (apartado 3.5). Salidas y códigos reales en ese apartado.

**Preparar las carpetas de adjuntos de un proyecto:**

```bash
cd "/ruta/a/mi/proyecto"
issuekeeper-jira init
```

Esta orden no lleva `--global`, no cambia la configuración de OpenCode y no se conecta a Jira. Si la ejecutas con `node`
en vez del lanzador, usa la ruta completa a `dist/cli.js` para poder lanzarlo desde tu proyecto (apartados 4.7 y 6.1).

### 6.3. Consultar propuestas: `status` y `verify`

**Resumen de todas las ejecuciones:**

```bash
issuekeeper-jira status --global
```

Muestra un resumen de las propuestas guardadas: cuántas hay en cada estado, cuántas inciertas (`uncertain`), cuántas parciales
(`partial`) y la fecha de la pendiente más antigua (`oldestPendingAt`). No muestra códigos de tickets, rutas ni contenido. No
cambia nada. Salida real con una propuesta preparada:

```text
{
  "states": {
    "prepared": 1,
    "applying": 0,
    "applied": 0,
    "failed": 0,
    "unknown": 0
  },
  "uncertain": 0,
  "partial": 0,
  "oldestPendingAt": "2026-11-19T11:30:53.040Z"
}
```

Los estados significan: `prepared` (preparada, sin enviar), `applying` (en curso), `applied` (aplicada), `failed` (fallida;
por ejemplo, rechazada o caducada) y `unknown` (resultado incierto). Consulta el estado de cada paso antes de decidir qué hacer.

Si todavía no se ha preparado ninguna propuesta, la salida (real) es la siguiente y el código de salida es 1:

```text
Todavía no hay ejecuciones registradas; el estado se crea al preparar la primera propuesta.
```

**Estado de una propuesta concreta:**

```bash
issuekeeper-jira status --global --proposal <ID>
```

Muestra la cuenta, el ticket, el hash, el estado general y el de cada paso, con sus recibos si los hay. No consulta Jira ni
envía nada. Salida real:

```text
{
  "proposalId": "82915f7f-6e92-4346-a59d-b817c24a686b",
  "account": "trabajo",
  "issueKey": "QA-10",
  "payloadHash": "52524e14fb3fc89d090c3cc4b9c1013f704126f8688938b3a8e9f83dd821fb92",
  "state": "prepared",
  "steps": [
    {
      "id": "mutation",
      "state": "pending"
    }
  ],
  "guidance": "La consulta no autoriza ni envía cambios."
}
```

**Verificación de recibos:**

```bash
issuekeeper-jira verify --global --proposal <ID>
```

Comprueba, **leyendo** Jira, que los pasos ya confirmados de una propuesta están efectivamente en Jira. Úsala, sobre todo, tras
un resultado incierto o parcial (apartado 5.21). Características:

- Necesita una terminal interactiva y la configuración instalada con la cuenta original disponible.
- Si tiene que comprobar un archivo subido, te pide permiso para descargar sus bytes **solo para calcular su huella**: no los
  guarda ni los abre. La pregunta tiene la forma
  `Verificar SHA-256 remoto de <cuenta>/issue/<ticket>/attachment/<id>. Se descargarán bytes para hash, sin guardarlos ni abrirlos; no se enviarán mutaciones.`
  seguida de `¿Aceptar este plan? [s/N]`.
- **Nunca** reenvía una escritura, nunca devuelve una propuesta a `prepared` y nunca «adivina» qué pasó con un paso incierto sin
  recibo.
- Si la ejecutas sin terminal interactiva, responde `La comprobación operativa requiere una terminal local.` con código 1.

### 6.4. Desinstalar

```bash
issuekeeper-jira uninstall --global
```

Muestra un plan de retirada y pide aceptación. Procedimiento y salida real en el capítulo 7.

### 6.5. Códigos de salida

| Código | Significado                                                                                                                         |
|--------|-------------------------------------------------------------------------------------------------------------------------------------|
| **0**  | La orden terminó normalmente. Lee su mensaje para saber qué hizo. **No** significa por sí solo que un cambio exista en Jira.        |
| **1**  | Error, operación no completada (por ejemplo, plan de instalación no aceptado) o, en `status --global`, que aún no hay estado. |
| **2**  | Solo en `check`: no hay instalación global.                                                                                         |

Cuando una orden no se completa, la última línea suele ser:

```text
Operación no completada. Revise argumentos, conflictos, permisos y progreso; no se muestran datos de configuración.
```

Si escribes mal la orden, verás la forma correcta de uso (salida real):

```text
Uso: issuekeeper-jira install --global [--source local|archivo.tgz] | check --global | uninstall --global | verify --global --proposal ID | status --global [--proposal ID] | init
```

**Nunca uses un código de salida como motivo para reenviar un cambio.** Ante cualquier duda, consulta `status`.

---

## 7. Actualizar y desinstalar

### 7.1. Antes de actualizar o desinstalar

1. Comprueba que la nueva versión es compatible con tu entorno (capítulo 2).
2. Ejecuta `issuekeeper-jira status --global` (apartado 6.3) y fíjate en `applying`, `unknown`, `uncertain` y `partial`. Si no
   son 0, hay operaciones en curso o por aclarar: resuélvelas primero (apartado 5.21). IssueKeeper **bloquea** la actualización y
   la retirada mientras haya operaciones activas, inciertas o parciales, para no perder la información necesaria para aclararlas.
3. **No borres** bloqueos, la carpeta `runtime/` ni las copias del paquete para forzar una actualización.

### 7.2. Actualizar

Repite la instalación con el **nuevo** archivo `.tgz` (apartado 3.2, pasos 2 a 4) o desde el repositorio actualizado (apartado
3.1). El plan mostrará la versión nueva. Salida real de una actualización con una configuración personalizada:

```text
Estado local compatible: {"prepared":1,"applying":0,"applied":0,"failed":0,"unknown":0}. Se conservan propuestas, hashes, recibos y staging. No se ejecutan migraciones ni consultas Jira.
Permisos existentes conservados: no se relaja allow/ask/deny. Revise la política efectiva y las reglas de agentes.
Plantilla personalizada conservada; se ofrece una copia .new para comparar.
Instalar @issuekeeper/opencode-jira 1.0.0-rc.1
Origen: tarball
...
Cambios mínimos JSONC; plantillas, referencia al plugin y 0 reglas nuevas:
  Sin reglas nuevas; se conservan las existentes.
Se conservarán las cuentas y las opciones existentes.
¿Aceptar este plan? [s/N] s
Paquete instalado; instrucciones preparadas.
Instrucciones registradas; configuración preparada.
OpenCode recarga la configuración al guardar. Ejecute check --global; no comprueba conectividad Jira.
```

Después:

1. Ejecuta `issuekeeper-jira check --global`: debe dar código 0 y mostrar la versión nueva.
2. Haz una consulta sencilla en el chat (por ejemplo, el apartado 5.1).

Si la actualización se interrumpe, **repite la misma orden** con el mismo archivo: el instalador continúa donde se quedó.

**Plantilla `.new-<hash>`.** Si habías modificado `jira.md`, el instalador **no** lo sobrescribe: deja junto a él un archivo
llamado `jira.md.new-<hash>` con la versión nueva. Para aprovechar las mejoras:

1. Abre los dos archivos en el editor.
2. Compara y copia a tu `jira.md` solo los cambios que entiendas.
3. No añadas el archivo `.new-<hash>` a `instructions`: tener dos versiones registradas confundiría al modelo.

### 7.3. Desinstalar

```bash
issuekeeper-jira uninstall --global
```

Salida real (instalación sin cuentas ni propuestas):

```text
Estado local conservado: {"prepared":0,"applying":0,"applied":0,"failed":0,"unknown":0}. El usuario del servidor conserva la responsabilidad de los pendientes; use status/verify con su proposalId, sin reenviar.
Retirar sólo referencias y archivos intactos administrados.
Configuración: /home/usuario/.config/opencode/opencode.jsonc
Retirar lanzador: /home/usuario/.local/bin/issuekeeper-jira
Se conserva todo el estado global SQLite, staging y recibos en /home/usuario/.local/share/issuekeeper/opencode-jira/runtime.
Se conservan permisos read/edit, copias del paquete, respaldos, descargas y personalizaciones. No revoca tokens.
¿Aceptar este plan? [s/N] s
Referencias administradas retiradas. Se conservan paquetes, permisos y archivos personalizados; no se revocan tokens.
```

Después de desinstalar:

- OpenCode deja de cargar IssueKeeper (si no lo cargas por otra vía, por ejemplo una carga manual del apartado 3.4, que debes
  retirar tú).
- El instalador retira el lanzador `~/.local/bin/issuekeeper-jira` si sigue intacto. Si necesitas consultar después el estado
  conservado, usa la copia instalada indicada por la línea `Paquete:` del plan de instalación (apartado 6.1).
- Si tenías cuentas, sus opciones quedan guardadas en `preserved-options.json`, en privado. Una reinstalación posterior **no** las restaura
  automáticamente: si las necesitas, cópialas de ese archivo a la configuración.
- Tus **tokens siguen activos** en Atlassian. Si ya no los necesitas, revócalos desde la página de tokens de Atlassian y borra el
  archivo del token.
- Si la retirada se interrumpe, **repite** `uninstall --global` (no intentes instalar encima de una retirada a medias).

### 7.4. Qué se conserva

| Elemento                                         | Al actualizar                                                                                                                                                 | Al desinstalar                                                                                                    |
|--------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|
| Paquete y dependencias                           | Se activa una copia completa nueva; las anteriores se conservan para recuperación.                                                                            | Se retira la referencia; las copias se conservan.                                                                 |
| Lanzador `~/.local/bin/issuekeeper-jira`           | Pasa a abrir la versión instalada. Un lanzador ajeno o modificado no se sobrescribe. | Se retira si sigue intacto. |
| Cuentas, opciones y secretos                     | Se conservan; el instalador no lee los tokens.                                                                                                                | Las opciones de cuenta se exportan en privado antes de retirar la referencia. No se borran ni revocan los tokens. |
| Instrucciones (`jira.md`)                        | Si no la modificaste, se actualiza. Si la modificaste, se conserva y se deja una copia `.new-<hash>`.                                                         | Se retira solo si no la modificaste; las personalizaciones se conservan.                                          |
| Permisos y resto de la configuración de OpenCode | Se conservan el orden y las reglas existentes.                                                                                                                | No se borran tus reglas ni el resto de la configuración.                                                          |
| Propuestas, recibos y archivos preparados        | Se conservan. No hay conversión automática de formatos: si una versión nueva necesitara un formato distinto, la actualización se bloquea sin tocar los datos. | Se conservan.                                                                                                     |
| Descargas en tus proyectos                       | No se tocan.                                                                                                                                                  | No se tocan.                                                                                                      |

---

## 8. Renovar (rotar) un token

Los tokens caducan y conviene renovarlos periódicamente. Este procedimiento cambia el token **sin interrumpir** tu trabajo y sin
que el token pase por el chat. No hace falta reinstalar ni reiniciar OpenCode: IssueKeeper vuelve a leer el token en cada
operación.

**Si sospechas que un token se ha filtrado**, no sigas este procedimiento ordinario: **revócalo inmediatamente** en la página de
tokens de Atlassian y avisa al responsable de seguridad. Después crea uno nuevo.

1. **Crea el token nuevo** en Atlassian (apartado 4.2, paso 1), para la **misma** cuenta de Jira, con los permisos mínimos y una
   caducidad adecuada. No revoques todavía el anterior.
2. **Guárdalo en un archivo nuevo** del mismo directorio privado, sin tocar el que está en uso:

   ```bash
   umask 077
   read -rsp 'Pega el token nuevo y pulsa Intro: ' TOKEN_JIRA && printf '%s\n' "$TOKEN_JIRA" > "$HOME/.config/issuekeeper/secrets/trabajo.token.nuevo"; unset TOKEN_JIRA; echo
   chmod 600 "$HOME/.config/issuekeeper/secrets/trabajo.token.nuevo"
   ls -l "$HOME/.config/issuekeeper/secrets/"
   ```

   Comprueba que `trabajo.token.nuevo` aparece con permisos `-rw-------`.
3. **Sustituye el archivo en un solo paso.** `mv` mueve el archivo nuevo encima del antiguo, de forma que la ruta de la
   configuración no cambia y nunca hay un momento sin token:

   ```bash
   mv "$HOME/.config/issuekeeper/secrets/trabajo.token.nuevo" "$HOME/.config/issuekeeper/secrets/trabajo.token"
   ls -l "$HOME/.config/issuekeeper/secrets/trabajo.token"
   ```

   Si usas `tokenEnv`, pide a tu administrador que sustituya el valor en el entorno del servicio de OpenCode.
4. **Comprueba la conexión** en el chat:

   > «Prueba la conexión de la cuenta trabajo y confirma sitio e identidad»

   El sitio y la identidad deben ser los mismos que antes. Recuerda que una lectura correcta no demuestra que puedas escribir.
5. **Revisa las propuestas pendientes.** Si el token nuevo corresponde a la **misma** identidad, las propuestas preparadas
   siguen siendo válidas. Si cambió la identidad o los permisos, descarta las propuestas no enviadas y prepara otras nuevas. Si
   había operaciones inciertas o parciales, no hagas nada con ellas hasta aclararlas (apartado 5.21). En JSM, los archivos
   temporales quedan ligados a la identidad que los subió.
6. **Revoca el token anterior** en la página de tokens de Atlassian, solo después de comprobar que el nuevo funciona.

Este procedimiento se comprobó de extremo a extremo con Jira real: tras rotar, el token anterior dejó de funcionar (HTTP 401), el
nuevo funcionó con la misma identidad, otra cuenta no se vio afectada y una propuesta preparada antes de la rotación se aplicó
una sola vez con el token nuevo.

---

## 9. Resolución de problemas

### 9.1. Diagnóstico por niveles

Comprueba los problemas **de fuera hacia dentro**. Que un nivel funcione no demuestra que funcionen los siguientes.

1. **Instalación.** Ejecuta `issuekeeper-jira check --global` (apartado 3.5). Si da 1, lee el mensaje; si da 2, comprueba que
   estás en el usuario y la carpeta personal correctos. No borres la configuración para reinstalar desde cero.
2. **Servidor de OpenCode.** OpenCode suele ejecutar un **servicio en segundo plano**. Comprueba su estado con:

   ```bash
   opencode service status
   ```

   Si cambiaste la configuración y no se refleja, ejecuta `opencode reload`. Reinicia el servicio (`opencode service restart`)
   solo si de verdad no responde, y nunca mientras haya una operación de escritura en curso.
3. **Carga del plugin.** Pide en el chat «Lista las cuentas de IssueKeeper Jira» y comprueba que el modelo usa de verdad
   `jira_accounts_list`. Una explicación sin herramienta no prueba nada. Una lista vacía es correcta si tienes `accounts: []`.
4. **Modelo.** Si las herramientas existen pero el modelo no las usa, prueba con un modelo de la matriz enlazada en el apartado 2.3.
5. **Cuenta y Jira.** Prueba la conexión (apartado 5.2) y luego una consulta pequeña (apartado 5.4).
6. **Estado local** (para cambios). Usa `status`, los recibos y `verify` (apartado 6.3).

**Registro de OpenCode.** OpenCode guarda un registro en `~/.local/share/opencode/log/opencode.log`. IssueKeeper escribe allí
líneas de diagnóstico en formato JSON con la herramienta, la cuenta, la operación, el último código HTTP, el número de intentos,
la duración y un identificador de petición (`requestId`). Nunca escribe tokens, cabeceras, cuerpos de mensajes ni direcciones
firmadas. Para buscar las líneas de IssueKeeper:

```bash
grep -E '"tool":"jira_|issuekeeper' ~/.local/share/opencode/log/opencode.log | tail -n 20
```

### 9.2. Problemas frecuentes

| Síntoma                                                                 | Causa probable                                                                                                                                                    | Qué hacer                                                                                                                    |
|-------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------|
| El modelo dice que no tiene herramientas de Jira.                       | El plugin no se ha cargado: instalación incompleta, OpenCode abierto antes de instalar o configuración con errores.                                               | Ejecuta `check` (3.5). Ejecuta `opencode reload` o reinicia OpenCode. Revisa la configuración.                               |
| La terminal no encuentra `issuekeeper-jira`.                           | `~/.local/bin` no está en el `PATH` o falta el lanzador. | Sigue 3.5 y 6.1. No instales un programa del mismo nombre de un origen desconocido. |
| La lista de cuentas está vacía.                                         | Es una instalación nueva sin cuentas.                                                                                                                             | Es correcto. Añade una cuenta (4.2). No actives cuentas de ejemplo.                                                          |
| No se cargan las instrucciones de Jira (el modelo no sigue las pautas). | Falta `jira.md` o su referencia en `instructions`.                                                                                                                | Ejecuta `check`. No sobrescribas tu `jira.md` personalizado.                                                                 |
| El instalador informa de un conflicto.                                  | Hay dos archivos de configuración (`opencode.json` y `opencode.jsonc`), otra referencia al plugin, entradas duplicadas o alguien editó la configuración a la vez. | Lee el mensaje: dice qué choca. Si habla de dos archivos, es que en `~/.config/opencode/` están `opencode.json` y `opencode.jsonc`. No borres ninguno: abre los dos y pasa al que vayas a conservar (normalmente `opencode.jsonc`, el que tiene tus proveedores y tu modelo) lo que falte del otro, por ejemplo el bloque `mcp` y las reglas de `permission`. Guarda, renombra el que no uses a `opencode.json.bak` y repite la instalación. Si el conflicto es otra referencia al plugin o entradas duplicadas, resuélvelo y vuelve a ejecutar la orden. No borres la configuración. |
| Tras aceptar el plan, el instalador dice «Directorio de instalación sin propiedad o permisos seguros». | Alguna carpeta donde escribe (el lanzador en `~/.local/bin` o la configuración en `~/.config/opencode`) deja escribir a otras cuentas del equipo, o no es de tu usuario. | En la terminal, ejecuta `chmod 755 ~/.local/bin ~/.config/opencode` para quitar ese permiso. Repite la instalación con la misma orden y acepta el plan: se retoma donde quedó. No desinstales ni borres archivos. Si esas carpetas no son de tu usuario, pide ayuda a tu administrador. |
| La instalación o retirada quedó a medias.                               | Fallo de npm, del disco o interrupción.                                                                                                                           | Repite la **misma** orden (instalar o desinstalar). `check` dará 1 mientras tanto. No borres archivos.                       |
| El modelo no usa las herramientas o un atajo cambia de modelo.          | Modelo sin *tool calling*, o un atajo personalizado que fija otro modelo.                                                                                         | Usa un modelo compatible (2.3). Los atajos distribuidos no fijan modelo.                                                     |
| `ACCOUNT_UNAVAILABLE` con `tokenEnv`.                                   | El servicio de OpenCode no recibió la variable.                                                                                                                   | Pide al administrador que la configure en el servicio, o usa `tokenFile` (4.2).                                              |
| `AUTH_FAILED` (HTTP 401).                                               | Correo, token, caducidad, sitio o modo de token incorrectos.                                                                                                      | Revisa la cuenta. Renueva el token si caducó (capítulo 8). No pegues el token en el chat.                                    |
| `FORBIDDEN` (HTTP 403).                                                 | Falta de permisos en Jira, ámbitos del token, `readOnly` o proyecto restringido.               | Lee el mensaje. Revisa permisos con tu administrador. No cambies de cuenta para esquivarlo. |
| `NOT_FOUND_OR_NO_ACCESS` (HTTP 404).                                    | Código o cuenta equivocados, o ticket no visible para la cuenta.                                                                                                  | Comprueba el código y la cuenta, y si lo ves en la web. No busques en todas las cuentas.                                     |
| La búsqueda solo muestra códigos.                                       | No se pidieron campos.                                                                                                                                            | Pide expresamente «resumen y estado».                                                                                        |
| La búsqueda no muestra un cambio recién hecho.                          | El índice de búsqueda de Jira va con retraso.                                                                                                                     | Lee el ticket directamente. No repitas el cambio.                                                                            |
| No se puede cambiar de estado.                                          | La transición no existe desde el estado actual, o se intentó editar el estado como campo.                                                                         | Consulta las transiciones (5.10).                                                                                            |
| Un campo no se puede cambiar.                                           | Identificador o valor incorrectos, o campo en `restrictedUpdateFields`.                                                                                           | Consulta los campos editables (5.9) y las restricciones (4.8).                                                               |
| `@Nombre` aparece como texto o menciona a otra persona.                 | Persona no identificada o mención no representable.                                                                                                               | Revisa candidatos (5.6). No publiques de nuevo automáticamente.                                                              |
| No aparece la pregunta de permiso, pero se abre la página.               | `jira.write` permite la apertura sin preguntar. | La decisión sigue siendo tuya en el navegador (5.17). |
| No se abre el navegador.                                                | No hay un navegador gráfico disponible para OpenCode o el permiso se denegó. | Consulta el error que devuelve OpenCode. No pidas que envíe el cambio por otra vía. |
| Cerraste la pestaña sin decidir.                                        | La propuesta sigue esperando, si aún no ha caducado. | Pide que se reabra la misma propuesta en el chat original (5.19). |
| La página dice «Esta propuesta ya no se puede confirmar».                | La propuesta ya se decidió, caducó o se invalidó antes de enviar. | Lee el resultado en OpenCode. Si sigue siendo necesario, solicita una propuesta nueva. |
| Comentario duplicado.                                                   | Alguien repitió una operación tras un error o un tiempo de espera.                                                                                                | Detén los reenvíos. Revisa `status` (6.3) y el ticket.                                                                       |
| No se puede publicar una nota interna.                                  | Cuenta de cliente, permisos JSM insuficientes o el ticket no es una solicitud JSM.                                                                                | Revisa la cuenta y el ticket. No la publiques como respuesta pública.                                                        |
| El cliente no recibe el correo.                                         | Notificaciones de JSM, preferencias del cliente o reglas de Jira.                                                                                                 | Comprueba primero que la respuesta pública está publicada. Las notificaciones las gestiona Jira.                             |
| Se rechaza una subida.                                                  | Archivo fuera de la carpeta de subida, demasiado grande, vacío en JSM, adjuntos desactivados o permisos de Jira.                                                     | Revisa 4.7 y 5.15.                                                                                                           |
| No encuentro el archivo descargado en mi ordenador.                     | La descarga está en el equipo donde se ejecuta OpenCode.                                                                                                          | Si OpenCode está en un servidor, el archivo está allí. Pide a tu administrador un medio autorizado para traerlo.             |
| Se bloquea una descarga por redirección.                                | Jira intentó servir el archivo desde un servidor no permitido.                                                                                                    | Detente. No compartas enlaces ni credenciales. Consulta a tu administrador.                                                  |
| Archivos temporales de JSM subidos pero sin publicar.                   | Se interrumpió el segundo paso de la subida.                                                                                                                      | Revisa `status` (6.3). No repitas toda la subida.                                                                            |
| `RATE_LIMITED` (HTTP 429).                                              | Demasiadas peticiones seguidas.                                                                                                                                   | Espera el tiempo indicado y haz menos peticiones a la vez. No uses otra cuenta para evitar el límite.                        |
| `CONFLICT` al aplicar sobre un ticket que tuvo un envío incierto.       | IssueKeeper bloquea el ticket hasta aclarar el incierto.                                                                                                          | Sigue el apartado 5.21.                                                                                                      |

### 9.3. Códigos de error de las herramientas

Estos códigos aparecen en el campo `error.code` del resultado de una herramienta. **No** son códigos de salida de la terminal.
Si OpenCode deniega un permiso, el resultado puede llegar sin código de IssueKeeper (es una denegación local de OpenCode).

| Código                                         | Qué significa                                                                                                                       | Qué hacer                                                                                                            |
|------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------|
| `CONFIG_INVALID`                               | Hay una opción de configuración incorrecta.                                                                                         | Corrige la propiedad indicada (4.2). El mensaje nunca muestra el valor.                                              |
| `ACCOUNT_UNAVAILABLE`                          | El alias no existe, no hay cuentas o el token no está accesible.                                                                    | Revisa la cuenta y la fuente del token. No uses otro alias automáticamente.                                          |
| `AUTH_FAILED`                                  | Jira no acepta las credenciales (HTTP 401).                                                                                         | Revisa correo, tipo de token, caducidad y sitio.                                                                     |
| `FORBIDDEN`                                    | Una restricción local (por ejemplo, solo lectura o proyecto restringido) o un rechazo de Jira (HTTP 403). | Lee el mensaje. No esquives la restricción. |
| `NOT_FOUND_OR_NO_ACCESS`                       | El ticket o recurso no existe o la cuenta no puede verlo (HTTP 404).                                                                | Comprueba código, cuenta y acceso en la web.                                                                         |
| `VALIDATION_FAILED`                            | Algún valor u operación no es válido.                                                                                               | Lee los errores de campo y consulta los valores actuales antes de preparar de nuevo.                                 |
| `CURSOR_INVALID`                               | El cursor de página no corresponde a la búsqueda o caducó.                                                                          | Empieza por la primera página.                                                                                       |
| `INVALID_RESPONSE`                             | Jira devolvió algo que no se puede interpretar con seguridad.                                                                       | No rellenes datos a mano. Comprueba el acceso y vuelve a intentarlo más tarde.                                       |
| `RESPONSE_TOO_LARGE`                           | La respuesta, el plan o la vista supera un límite. | En una consulta, pide menos campos o páginas más pequeñas. Si ocurre al preparar, divide el cambio en propuestas menores. |
| `REDIRECT_NOT_ALLOWED`                         | Una descarga intentó redirigir a un destino no permitido.                                                                           | Detente y consulta a tu administrador. No compartas enlaces firmados.                                                |
| `RATE_LIMITED`                                 | Jira limita el número de peticiones (HTTP 429).                                                                                     | Espera y reduce el ritmo.                                                                                            |
| `TIMEOUT`, `NETWORK_ERROR`                     | Tiempo agotado o fallo de red.                                                                                                      | Para consultas, puedes repetir más tarde. **No** lo uses como motivo para reenviar una escritura: consulta `status`. |
| `CONFLICT`                                     | El ticket cambió desde la preparación, el resultado no coincide con lo aprobado, o hay un envío anterior por aclarar en ese ticket. | Vuelve a leer y prepara una propuesta nueva (5.18). Si hubo envíos, aclara antes (5.21).                             |
| `PROPOSAL_EXPIRED`                             | La propuesta caducó.                                                                                                                | Prepara otra (5.19).                                                                                                 |
| `CONFIRMATION_UNAVAILABLE`                     | No se pudo abrir la página de confirmación. | Comprueba que OpenCode pueda abrir un navegador gráfico; el cambio no se envió. |
| `CONFIRMATION_REJECTED`                        | La persona pulsó **Rechazar**. | No se envió nada. No reintentes sin una petición nueva. |
| `PROPOSAL_INVALID`                             | La propuesta no existe o pertenece a otro chat o carpeta.                                                                           | Usa el chat original o prepara otra (5.19).                                                                          |
| `WRITE_OUTCOME_UNKNOWN`                        | Se intentó enviar y no hay confirmación: Jira pudo haberlo recibido.                                                                | No repitas. Sigue el apartado 5.21.                                                                                  |
| `PARTIAL_UPLOAD`                               | Parte de una subida se confirmó y parte no.                                                                                         | No repitas el lote. Sigue el apartado 5.21.                                                                          |
| `CAPABILITY_NOT_SUPPORTED`                     | El ticket o la cuenta no admiten esa operación o audiencia (por ejemplo, JSM en un ticket normal).                                  | No uses otra vía para esquivarlo.                                                                                    |
| `MENTION_UNRESOLVED`, `MENTION_AMBIGUOUS`      | No se identificó a una única persona.                                                                                               | Aclara a quién te refieres (5.13).                                                                                   |
| `MENTION_NOT_ALLOWED`, `MENTION_NOT_SUPPORTED` | La persona no puede ver esa audiencia, o la mención no se puede representar en ese lugar del texto.                                 | No amplíes la audiencia ni conviertas la mención en texto sin decidirlo tú.                                          |
| `FORMAT_INVALID`, `FORMAT_NOT_SUPPORTED`       | Texto vacío, formato incorrecto o elemento no admitido.                                                                             | Corrige el texto o acepta una alternativa (5.20).                                                                    |
| `FILE_ACCESS_DENIED`                           | El archivo no está permitido (fuera de la carpeta de subida, enlace, ejecutable, permisos, nombre sensible).                        | Usa un archivo autorizado dentro de `.issuekeeper/exports` o de la carpeta que tengas configurada.                     |
| `FILE_CHANGED`                                 | La copia preparada del archivo no coincide con la esperada.                                                                         | Prepara una propuesta nueva.                                                                                         |
| `ATTACHMENT_TOO_LARGE`                         | El archivo supera el límite de IssueKeeper o de Jira.                                                                               | Usa un archivo más pequeño.                                                                                          |
| `TRANSFER_INCOMPLETE`                          | Una descarga no terminó.                                                                                                            | Puedes volver a pedirla; no hay archivo confirmado.                                                                  |

### 9.4. Cómo pedir ayuda sin exponer datos

Cuando pidas ayuda, comparte:

- la versión de IssueKeeper (la muestra `check`) y de OpenCode (`opencode --version`);
- qué hiciste, el mensaje exacto y el código de error o de salida;
- el `requestId` y el ID de la propuesta, si los hay.

**No** compartas: tu token, el archivo del token, la configuración completa, el manifiesto, la base de datos de `runtime/`, el
texto de comentarios o tickets de clientes, ni la página de confirmación. Si tienes que mostrar un fragmento de registro, elimina
antes correos, nombres de personas, direcciones de tu Jira y cualquier dato de clientes.

No borres ni edites a mano bases de datos, registros de propuestas o archivos del servicio de OpenCode para «arreglar» un
problema.

---

## 10. Privacidad y datos

### 10.1. Qué se guarda y dónde

| Dato                                                                                               | Dónde                                                                | Quién puede leerlo                                |
|----------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|---------------------------------------------------|
| Configuración (alias, sitio, correo, opciones y la **ruta** o el **nombre de variable** del token) | `~/.config/opencode/opencode.jsonc`                                  | Tu usuario.                                       |
| El token                                                                                           | Tu archivo protegido (`-rw-------`) o el entorno del servicio.       | Solo tu usuario.                                  |
| Propuestas, progreso y recibos                                                                     | `~/.local/share/issuekeeper/opencode-jira/runtime/changes.sqlite`    | Solo tu usuario (carpetas `700`, archivos `600`). |
| Copias de archivos preparados para subir (*staging*)                                               | `~/.local/share/issuekeeper/opencode-jira/runtime/`                  | Solo tu usuario.                                  |
| Descargas                                                                                          | La carpeta de descargas de cada proyecto (`.issuekeeper/downloads`). | Según los permisos de tu proyecto.                |
| Diagnóstico                                                                                        | Registro de OpenCode.                                                | Tu usuario.                                       |

Si usas un hogar aislado o variables `XDG_...`, sustituye `~/.config` por `$XDG_CONFIG_HOME` y `~/.local/share` por
`$XDG_DATA_HOME`.

Todos los proyectos de tu usuario comparten el mismo registro de propuestas, pero **no** la autorización: cada propuesta solo se
puede aplicar en el chat y la carpeta donde se preparó.

### 10.2. Qué no se guarda nunca

- El **token** no se guarda en la configuración, el manifiesto, las propuestas, los recibos ni los diagnósticos, y nunca se
  entrega al modelo.
- Los diagnósticos no contienen cabeceras HTTP, cuerpos de mensajes ni direcciones firmadas de descarga.
- Las descargas no se abren ni se entregan al modelo.

**Lo que sí recibe el modelo:** los datos de Jira que las herramientas devuelven para responder a tus peticiones (resúmenes,
comentarios, nombres de personas…). Ese contenido se envía al **proveedor del modelo**. Antes de usar IssueKeeper con datos de
clientes, comprueba la política de tu organización sobre qué proveedores de IA pueden recibir esa información.

### 10.3. Cuánto tiempo se conserva

- **Resultados terminados** (aplicados o fallidos): normalmente **7 días**.
- **Propuestas que nunca se enviaron:** **24 horas desde su caducidad**.
- La limpieza se hace al **preparar** una propuesta nueva, no a una hora fija. Si falta espacio, puede retirar antes resultados
  terminados y propuestas caducadas, empezando por las más antiguas.
- **Nunca** se borran automáticamente las operaciones activas, parciales o inciertas, ni los archivos necesarios para
  aclararlas, aunque haya pasado su vigencia.
- La limpieza **no** borra tus descargas.

### 10.4. Límites de espacio

- Base de datos de propuestas: **256 MiB** en total (de los que 16 MiB se reservan para registrar el progreso de los envíos).
- Copias de archivos preparados para subir: **512 MiB** en total.

Si no se puede liberar espacio, IssueKeeper **rechaza preparar** propuestas nuevas. No borres datos de `runtime/` para hacer
sitio: consulta antes `status --global` y aclara lo pendiente.

La vista de confirmación se sirve al navegador local, no se guarda como documento. No compartas su enlace.

---

## 11. Glosario

| Término              | Significado                                                                                                                                                                                                                                              |
|----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Alias**            | El nombre corto que das a una cuenta de Jira en la configuración (propiedad `id`), por ejemplo `trabajo`. Es lo que dices en el chat.                                                                                                                    |
| **Audiencia**        | Quién podrá ver un comentario o adjunto: `ticket` (comentario normal de un ticket), `internal` (nota interna de JSM, solo el equipo) o `public` (respuesta pública de JSM, el cliente y los participantes).                                              |
| **Code Mode**        | Modo de OpenCode en el que el modelo usa las herramientas escribiendo un pequeño programa dentro de la herramienta `execute`. Mismas herramientas y protecciones.                                                                                        |
| **Cursor**           | Código que devuelve una búsqueda para pedir la página siguiente. Caduca a los diez minutos.                                                                                                                                                              |
| **Herramienta**      | Función que el modelo puede usar. IssueKeeper añade quince, todas con nombres que empiezan por `jira_`.                                                                                                                                                  |
| **Hash (huella)**    | Código calculado a partir de un contenido exacto (con el algoritmo SHA-256). Si el contenido cambia en un solo carácter, el hash cambia por completo. Sirve para comprobar que lo revisado, lo aprobado y lo enviado son lo mismo. No es una contraseña. |
| **Hogar aislado**    | Carpeta temporal que, solo en una terminal, sustituye a tu carpeta personal, para practicar sin tocar tu configuración real.                                                                                                                             |
| **Incierto**         | Estado de un envío del que no hay confirmación: Jira pudo recibirlo o no. No significa que no se escribiera. Código `WRITE_OUTCOME_UNKNOWN`, estado `unknown`.                                                                                           |
| **JQL**              | Lenguaje de consultas de Jira, por ejemplo `project = QA ORDER BY updated DESC`.                                                                                                                                                                         |
| **JSM**              | Jira Service Management: la variante de Jira para atención a clientes mediante un portal.                                                                                                                                                                |
| **JSONC**            | Formato de texto de la configuración de OpenCode: JSON con comentarios.                                                                                                                                                                                  |
| **Modelo**           | El sistema de inteligencia artificial que interpreta tus peticiones y decide qué herramientas usar.                                                                                                                                                      |
| **Operador**         | Quien usa la terminal del equipo donde se ejecuta OpenCode para instalar, consultar estados y verificar recibos. |
| **Parcial**          | Estado de una operación con varios pasos en la que algunos se confirmaron y otros no. Código `PARTIAL_UPLOAD`.                                                                                                                                           |
| **Plan**             | El contenido cerrado de una propuesta: cuenta, ticket, identidad, valores, texto, personas, archivos y pasos. Se identifica por su hash. También se llama «plan» a lo que muestra el instalador antes de cambiar nada.                                   |
| **Plugin**           | Paquete que añade herramientas a OpenCode. IssueKeeper Jira es uno.                                                                                                                                                                                      |
| **Propuesta**        | Una petición de cambio preparada pero **no enviada**. Tiene un ID, un hash del plan y una caducidad.                                                                                                                                                     |
| **Recibo**           | Registro de lo que Jira confirmó para cada paso: identificadores remotos, fecha de confirmación y fecha de verificación.                                                                                                                                 |
| **Página de confirmación** | Vista completa de la propuesta que abre IssueKeeper en el navegador. Solo su botón **Confirmar** autoriza el envío. |
| **`readOnly`**       | Opción de una cuenta que, en `true`, impide preparar cualquier cambio con ella.                                                                                                                                                                          |
| **Staging**          | Zona privada donde IssueKeeper guarda una copia exacta de cada archivo que vas a subir, para enviar exactamente lo revisado. En JSM existen además archivos temporales en Jira que todavía no están publicados.                                          |
| **Tarball (`.tgz`)** | Archivo comprimido que contiene el paquete de IssueKeeper listo para instalar.                                                                                                                                                                           |
| **Terminal**         | Ventana de texto donde se escriben órdenes para el sistema.                                                                                                                                                                                              |
| **Ticket**           | Cada elemento de trabajo de Jira (incidencia, tarea, solicitud…), identificado por un código como `QA-10`.                                                                                                                                               |
| **Token de API**     | Clave larga que permite a un programa acceder a Jira en tu nombre. Se trata como una contraseña.                                                                                                                                                         |
| **Transición**       | Acción de Jira que mueve un ticket de un estado a otro (por ejemplo, «Resolver»).                                                                                                                                                                        |
| **UTC**              | Hora universal coordinada. Las fechas de IssueKeeper terminadas en `Z` están en UTC.                                                                                                                                                                     |
