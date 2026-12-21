# CLI

Esta página resume los comandos y parámetros soportados por el CLI de `addfox`.

## Uso básico

```bash
addfox <command> [options]
```

## Configurar scripts en package.json

```json
{
  "scripts": {
    "dev": "addfox dev",
    "dev:firefox": "addfox dev -b firefox",
    "build": "addfox build",
    "build:chrome": "addfox build -b chrome",
    "test": "addfox test"
  }
}
```

## Comandos

| Comando | Descripción |
|------|------|
| `dev` | Iniciar modo de desarrollo (soporta recarga en caliente). |
| `build` | Ejecutar construcción de producción. |
| `test` | Ejecutar pruebas (los parámetros se pasan a rstest). |
| `logs` | Consultar logs de la sesión dev (`--json`, `--follow`, `--all`, `--level`, `--context`, `--limit`). |
| `mcp init` | Crear o actualizar `.mcp.json` para el servidor MCP local (lee el puerto de `.addfox/session.json` si está en ejecución). |

> `addfox test` lee la configuración de `rstest.config.*` o del campo [`test`](/es/config/test) en `addfox.config`; cuando ambos existen, `rstest.config.*` tiene prioridad.

## Parámetros comunes (valores predeterminados + mapeo de configuración)

| Parámetro | Valor predeterminado interno | Campo `addfox.config` correspondiente | Descripción |
|------|------------|---------------------------|------|
| `-b, --browser <browser>` | `chromium` | Sin campo directo (afecta objetivo e inicio) | Especificar navegador objetivo/de inicio, ver [Lista de navegadores soportados](#lista-de-navegadores-soportados) abajo. |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | Conservar el perfil del navegador entre ejecuciones (por defecto: perfil nuevo en cada ejecución). |
| `--no-keep-browser-profile` | `false` (solo comando actual) | `keepBrowserProfile` | Usar un perfil de navegador nuevo para esta ejecución. |
| `-r, --report` | `false` | `report` | Habilitar informe de análisis de construcción de Rsdoctor. |
| `--no-open` | `false` (es decir, abrir automáticamente por defecto) | Sin campo directo | No abrir navegador automáticamente durante construcción o desarrollo. |
| `--debug` | `false` (activo con `--mcp`) | `debug` | Imprimir bloques de error detallados listos para IA y escribir `.addfox/error.md` en dev. Los eventos siempre se registran en dev. |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/es/config/experiments) | Inicia el servidor MCP local en el puerto `23334` por defecto. Activa los errores detallados salvo que se defina `debug: false`. |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/es/config/experiments) | Puerto del servidor MCP local. Implica `--mcp`. |
| `--cdp` / `--no-cdp` | activo con `--mcp` | [`experiments.cdp`](/es/config/experiments) | Busca un puerto de depuración local desde `19222` para Chromium iniciado por Addfox. Firefox usa RDP. |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/es/config/experiments) | Puerto CDP local preferido (se incrementa si está ocupado). Implica `--cdp`. |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/es/config/experiments) | Inicia Chromium o Firefox sin ventana. `--no-open` impide que se inicie el navegador. |
| `--help` | - | - | Mostrar ayuda. |
| `--version` | - | - | Mostrar número de versión. |

> `-c, --cache` y `--no-cache` son alias obsoletos (deprecated) de `--keep-browser-profile` / `--no-keep-browser-profile`; siguen funcionando pero muestran una advertencia de deprecación en la terminal.

## Lista de navegadores soportados

El parámetro `-b, --browser` soporta los siguientes navegadores:

| Navegador | Descripción |
|--------|------|
| `chromium` | Chromium (predeterminado) |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | Navegador personalizado (necesita especificar `browser.custom` en configuración) |
| `firefox` | Mozilla Firefox |

## Ejemplos

```bash
# Modo de desarrollo Chromium
addfox dev -b chromium

# Desarrollo Firefox con bloques de error detallados y .addfox/error.md
addfox dev -b firefox --debug

# Desarrollo con servidor MCP local, endpoint CDP y Chromium headless
addfox dev --mcp --headless

# Leer logs de la sesión dev (funciona también con `addfox dev` normal)
addfox logs --json --limit 50

# Crear o actualizar .mcp.json para el servidor MCP local
addfox mcp init

# Construcción de producción
addfox build -b chrome

# Construir pero no abrir navegador automáticamente
addfox build -b chrome --no-open

# Generar informe de análisis de construcción
addfox build -r
```

## Rutas de entrada y plantillas HTML

La ruta que se pasa a `entry` puede ser un **script** (`.ts/.tsx/.js/.jsx`) o una **plantilla HTML** (`.html`).

- **Ruta de script**: se usa como entrada del build y, para las entradas que necesitan página, el HTML se genera automáticamente.
- **Ruta de HTML**: puedes escribir `popup/index.html`, pero hay que indicar al framework cuál es el script de entrada. Hay dos formas:
  - añadir `data-addfox-entry` a la etiqueta `<script type="module">` del HTML;
  - poner junto al HTML un script con el mismo nombre (`index.ts` / `index.tsx`) y dejar que el framework lo resuelva.

Hay ejemplos en [Entradas basadas en configuración](/es/guide/entry/config-based).

## Notas

- `--debug` funciona principalmente en modo `dev`.
- Las sesiones dev escriben `.addfox/session.json` (incluido un `sessionToken` aleatorio para autenticar los marcos de control locales) y `.addfox/logs.ndjson` (rotación a 5 MB).
- Los atajos interactivos (`r` para recargar, `o` para reabrir) requieren una TTY; en entornos sin TTY/CI se omiten para que el EOF de stdin nunca detenga el dev server.
- Por defecto cada ejecución usa un perfil nuevo; para conservar el estado de inicio de sesión, usa `--keep-browser-profile` o `keepBrowserProfile: true` en el archivo de configuración (también puedes sobrescribirlo por navegador con `browser.<name>.keepBrowserProfile`).
- `-b/--browser` no tiene campo de configuración separado, es una selección a nivel de comando.

## Salida en terminal e indicador de carga

Durante la primera compilación en dev, el build de producción y el arranque del navegador, Addfox muestra un indicador de carga en la terminal. Se desactiva automáticamente en entornos sin TTY, en CI (`CI=true`) y con el log detallado activado.

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
