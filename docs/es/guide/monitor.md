---
title: Monitor de ejecución
---

# Monitor de ejecución

En desarrollo (`addfox dev`), Addfox inyecta automáticamente un puente ligero de eventos de ejecución en cada entrada de la extensión. Captura salidas de consola, excepciones no capturadas, rechazos de promesas no manejados y peticiones de red fallidas, poniéndolos a disposición en la terminal, archivos de log locales y herramientas MCP.

## Qué captura

- **Contextos**: `background`, `content`, `popup`, `options`, `sidepanel` y otras entradas
- **Consola**: llamadas a `debug`, `log`, `info`, `warn` y `error`
- **Errores**: errores de script no capturados y eventos `unhandledrejection`, con deduplicación de 100 ms para reportes repetidos del mismo error
- **Red**: peticiones `fetch` / `XMLHttpRequest` fallidas y respuestas HTTP 4xx/5xx

## A dónde van los datos

1. **Terminal**: los errores no capturados se imprimen de inmediato. Pasar `--debug` (o definir `debug: true`) también imprime un bloque de error estructurado listo para IA y escribe `.addfox/error.md`.
2. **Archivo de log NDJSON**: todos los eventos se añaden a `.addfox/logs.ndjson` (rotación a 5 MB con una copia de respaldo). El búfer en memoria está limitado a **500 eventos y 1 MB**.
3. **CLI y MCP**: consulta logs desde la terminal con `addfox logs`, o inicia el servidor MCP con `addfox dev --mcp` para que los agentes consulten eventos en vivo.

## Consultar logs

```bash
# Imprimir logs recientes (formato legible)
addfox logs

# NDJSON legible por máquina para scripts y agentes (sin banner de inicio)
addfox logs --json

# Incluir todos los niveles (debug/log/info/warn/error), no solo errores y advertencias
addfox logs --all --limit 100
```

## Seguridad local

El tráfico de desarrollo se vincula estrictamente a `127.0.0.1`. Addfox genera un `sessionToken` aleatorio por sesión, lo guarda en `.addfox/session.json` (permisos `0600` en POSIX) y lo exige en los handshakes del WebSocket de control y en la ingesta de eventos. Los orígenes de páginas web (`http://` / `https://`) siempre se rechazan.

## Nota sobre Firefox

Las mecánicas de ejecución/depuración de extensiones en Firefox difieren de Chromium (especialmente el ciclo de vida en segundo plano y los canales de depuración), por lo que el comportamiento puede no ser idéntico entre navegadores.

Si el comportamiento difiere en Firefox, valida junto con las herramientas nativas (`about:debugging`).

## Notas

- Solo en desarrollo (`addfox dev`)
- Se elimina en las builds de producción
- Los datos de eventos permanecen en tu máquina local y nunca se suben

## Relacionado

- [`debug`](/es/config/debug) — bloques de error detallados y `.addfox/error.md`
- [Servidor MCP](/es/guide/ai/mcp) — consulta eventos en vivo y controla la extensión desde herramientas de IA
