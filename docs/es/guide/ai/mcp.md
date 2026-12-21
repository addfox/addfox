
title: Servidor MCP
---

# Servidor MCP local (`--mcp`)

:::warning Funciones experimentales
En versiones futuras las opciones pueden cambiar de nombre, de valor predeterminado o de comportamiento, o incluso desaparecer. Consulta el registro de cambios antes de actualizar. [experiments.mcp](/es/config/experiments)
:::

Addfox incluye un **servidor MCP Streamable HTTP** integrado para `addfox dev`, que permite a los agentes de programación con IA (Claude Code, Cursor, Windsurf, Antigravity, etc.) inspeccionar el estado de compilación en vivo, leer eventos de ejecución entre contextos, revisar el manifest y las entradas resueltos, y recargar la extensión directamente.

El servidor MCP y la consulta de documentación oficial viven en el paquete independiente **`@addfox/mcp`** (integrado con `@addfox/cli` desde `addfox >= 0.2.10`). Mantenerlo separado permite que las herramientas MCP evolucionen a su propio ritmo sin acoplarse a los plugins de compilación de Rsbuild.

## Cuándo usar MCP

- **Usa MCP**: integrar o verificar APIs `chrome.*` / `browser.*` y permisos del manifest, depurar fallos en tiempo de ejecución / popups en blanco / fallos de red, y verificar que no haya errores tras recargar.
- **Omite MCP**: ajustes puramente visuales de CSS/UI, cambios solo de tipos o comentarios, builds de producción (`addfox build`), pruebas unitarias (`addfox test`) o auditorías estáticas de seguridad. En Addfox `< 0.2.10`, actualiza Addfox o usa `addfox dev --debug` junto con `.addfox/error.md` y `.addfox/meta.md`.

## Iniciar el servidor MCP

```bash
# Iniciar dev server + servidor MCP local en http://127.0.0.1:23334/mcp (incrementa si está ocupado)
addfox dev --mcp

# Modo headless para CI / agentes, con un puerto MCP personalizado
addfox dev --mcp --headless --mcp-port 24000
```

- Se vincula estrictamente a loopback (`127.0.0.1`).
- Un simple `addfox dev` ya registra los eventos de ejecución en `.addfox/logs.ndjson` (rotación a 5 MB, búfer en memoria limitado a **500 eventos y 1 MB**). `--mcp` inicia el endpoint MCP sobre el mismo bus de eventos y activa la salida `debug` detallada salvo que `debug: false` esté definido.
- Expone un endpoint CDP local (predeterminado `19222`, desactívalo con `--no-cdp` o cámbialo con `--cdp-port`).
- Los puertos del dev server (`3000`), WebSocket HMR (`23333`) y MCP (`23334`) se incrementan automáticamente si están ocupados.
- Los metadatos de sesión se escriben en `.addfox/session.json` (`sessionId`, `sessionToken`, `buildId`, `mcpUrl`, `cdpUrl`, `wsPort`, `pid`). Consulta los logs con `addfox logs --json`.
- **Autenticación local**: los handshakes del WebSocket de control y la ingesta de eventos requieren el `sessionToken` aleatorio de la sesión, y se rechazan orígenes de páginas web (`http://` / `https://`).

## Conectar tu agente de programación

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / Configuración MCP genérica (`mcp.json`)

Los proyectos creados con `addfox create` ya incluyen `.mcp.json`. En un proyecto existente, ejecuta `addfox mcp init` para crear o actualizar `.mcp.json` con el endpoint MCP local:

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### Combinar con chrome-devtools-mcp / Playwright

Usa `cdpUrl` de `.addfox/session.json` con `chrome-devtools-mcp --browserUrl <cdpUrl>` o `chromium.connectOverCDP(cdpUrl)` de Playwright para clics con gestos reales del usuario, capturas de pantalla y trazas de rendimiento, mientras Addfox MCP gestiona el estado de compilación, eventos entre contextos y recargas con ACK.

## Herramientas MCP disponibles

| Herramienta | Descripción |
| :--- | :--- |
| `get_session` | Handshake que devuelve la versión de Addfox, `sessionId`, `buildId`, estado/errores de compilación, `browserAttached`, `cdpUrl` y conteo de eventos. |
| `query_events` | Consulta unificada entre contextos de logs `console`, errores no capturados y peticiones de red fallidas. Filtros: `kind`, `level` (por defecto `["error", "warn"]`; pasa todos los niveles para ver toda la consola), `context`, `contains`, `since` (`current_build` / `previous_build` / `seq` numérico), `limit` (20 por defecto, máx. 100), `format` (`compact` / `full`), `clear`. |
| `inspect_extension` | Inspecciona `manifest`, `storage` (`chrome.storage`) o `dom` (DOM renderizado de una superficie de la extensión o content script). |
| `control_extension` | Ejecuta `reload`, `clear_events`, `open_surface` (popup/options/sidepanel) o `set_storage`, esperando el ACK del navegador. |
| `query_extension_docs` | Obtiene documentación oficial de Chrome / MDN enriquecida con `projectCheck`, `mv3Notes` y `firefoxCompatibility`. |

> Los nombres de herramientas antiguos (`get_extension_status`, `get_runtime_errors`, `clear_runtime_errors`, `reload_extension`, `inspect_manifest_and_entries`) siguen disponibles como alias de compatibilidad.
