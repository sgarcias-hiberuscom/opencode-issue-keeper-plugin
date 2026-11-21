# IssueKeeper Jira

Plugin de OpenCode para consultar Jira Cloud y hacer cambios en tickets de Jira y Jira Service Management con
confirmación humana en el navegador.

## Qué puedes hacer

- Buscar con JQL, recorrer resultados y consultar tickets, comentarios y adjuntos.
- Usar varias cuentas y distinguir notas internas de respuestas públicas en Jira Service Management.
- Preparar ediciones de campos, comentarios con menciones, transiciones y cargas de archivos. Antes de enviar,
  la página muestra el cambio completo.

## Requisitos

Linux x64 con disco local, Node.js 22 o 24, npm, `tar`, OpenCode 2.3.x y un modelo capaz de usar herramientas.
Para escribir, el equipo que ejecuta el servidor de OpenCode necesita un escritorio con navegador gráfico y `xdg-open`.
Consulta la [matriz de compatibilidad](packages/opencode-jira/COMPATIBILITY.md).

## Instalación rápida

**Desde el repositorio**, ejecuta desde la raíz:

```bash
npm --prefix packages/opencode-jira ci
npm --prefix packages/opencode-jira run install:global
issuekeeper-jira check --global
```

**Desde un archivo `.tgz` autorizado**, sustituye la ruta de ejemplo:

```bash
PAQUETE="/ruta/issuekeeper-opencode-jira-1.0.0-rc.2.tgz"
npm exec --legacy-peer-deps --package="$PAQUETE" -- \
  issuekeeper-jira install --global --source "$PAQUETE"
issuekeeper-jira check --global
```

Elige una sola vía. En ambas, lee y acepta el plan del instalador antes de ejecutar `check`. Si la terminal no encuentra
el lanzador, abre una sesión nueva o usa `"$HOME/.local/bin/issuekeeper-jira" check --global`. Es normal que `check`
indique cero cuentas tras instalar. Sigue el [manual de usuario](MANUAL-USUARIO.md) para añadir una cuenta.

## Uso rápido

En el chat de OpenCode, prueba con:

- «Lista las cuentas de IssueKeeper Jira sin consultar ningún sitio».
- «Lee QA-10 con la cuenta trabajo y dime su estado, sin cambiar nada».
- «Añade la etiqueta `revisado` a QA-10 con la cuenta trabajo sin quitar otras». Necesita una cuenta con escritura;
  decide en la página de confirmación.

Si ya instalaste los atajos como indica el manual, `/jira-get trabajo QA-10` consulta el ticket sin modificarlo.

## Seguridad

- Las cuentas son de solo lectura por defecto; habilita la escritura solo donde haga falta.
- `jira.write: deny` bloquea la apertura de la página, `ask` añade una pregunta y `allow` la abre sin esa pregunta.
- Ni el permiso de OpenCode ni `--auto` envían el cambio. Solo **Confirmar** en la página autoriza el envío.
- Guarda los tokens fuera del repositorio y no los pegues en el chat.
- Si un envío queda incierto, consulta `issuekeeper-jira status --global`; no repitas el cambio.

Consulta la [política de seguridad](packages/opencode-jira/SECURITY.md).

## Estructura del repositorio

```text
.
├── packages/opencode-jira/  Plugin, instalador, pruebas y documentación del paquete
├── .opencode/commands/     Atajos de OpenCode para el proyecto
├── .github/workflows/      Automatización de pruebas y empaquetado
└── doc/                    Especificación, escenarios e imágenes del manual
```

## Desarrollo

Desde la raíz del repositorio:

```bash
cd packages/opencode-jira
mkdir -p /tmp/opencode
npm ci
npm run typecheck
npm test
npm run build
npm run test:pack
npm run test:checkout
```

La batería normal no usa Jira real. Las pruebas de integración (`npm run test:live:read`) se activan con
`ISSUEKEEPER_LIVE_READS=1` y requieren configuración, inventario y credenciales autorizados fuera del repositorio.
Solo hacen lecturas y, si se habilitan expresamente, descargas. En CI se lanzan manualmente con la opción `live`.

## Documentación

- [Manual de usuario](MANUAL-USUARIO.md)
- [Especificación técnica](doc/plugin-jira-opencode.md)
- [Escenarios de uso y validación](doc/plugin-jira-opencode-escenarios.md)
- [Historial de cambios](packages/opencode-jira/CHANGELOG.md)

## Licencia y contribuciones

Licencia propietaria de Hiberus, para uso interno. Consulta [LICENSE](packages/opencode-jira/LICENSE): el texto
definitivo está pendiente de revisión legal. No se autoriza la distribución externa.

Para contribuir, abre una propuesta de cambio en el repositorio interno con una descripción y el resultado de las
pruebas. No adjuntes credenciales ni datos de Jira.
