---
title: '@addfox/launcher'
---

# @addfox/launcher

Lanzador de navegadores para desarrollo de extensiones. Cubre la familia Chromium (Chrome, Edge, Brave, etc.) y la familia Gecko (Firefox, Zen, LibreWolf, etc.).

## Instalación

```bash
npm install @addfox/launcher
```

## Uso del CLI

```bash
npx addfox-launcher <browser> [url] [options]
```

### Navegadores compatibles

- **Chromium**: `chrome`, `chromium`, `edge`, `brave`, `vivaldi`, `opera`, `santa`, `arc`, `yandex`, `browseros`, `custom`
- **Gecko**: `firefox`, `zen`, `librewolf`, `waterfox`, `floorp`

### Opciones

| Opción | Descripción |
|--------|-------------|
| `--binary <path>` | Ruta del ejecutable del navegador |
| `--extension <path>` | Directorio de la extensión a cargar (se puede repetir) |
| `--profile <path>` | Directorio de perfil y datos de usuario |
| `--watch <path>` | Directorio a vigilar para reiniciar (se puede repetir) |
| `--devtools` | Abrir DevTools automáticamente |
| `--remote-debugging-port <port>` | Activar depuración remota |
| `--args "<flags>"` | Argumentos extra para el navegador |
| `--verbose, -v` | Log detallado |
| `--help, -h` | Mostrar ayuda |

### Ejemplos

```bash
# Lanzar Chrome con una extensión
npx addfox-launcher chrome --extension ./dist

# Lanzar Firefox con extensión y vigilancia de archivos
npx addfox-launcher firefox --extension ./dist --watch ./src --verbose
```

## Uso desde código

```ts
import { launchBrowser } from "@addfox/launcher";

const browser = await launchBrowser({
  target: "chrome",
  extensionPaths: ["./dist"],
  devtools: true,
});

// Más tarde
await browser.exit();
```

### Exportaciones por subruta

```ts
// API específica de Chromium
import { launchChromium } from "@addfox/launcher/chromium";

// API específica de Gecko
import { launchGecko, createGeckoProfile, reinstallTemporaryAddonViaRDP } from "@addfox/launcher/gecko";
```
