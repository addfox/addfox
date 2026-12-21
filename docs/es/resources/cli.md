---
title: '@addfox/cli'
---

# @addfox/cli

El paquete principal del CLI `addfox`. Analiza los argumentos, ejecuta la cadena config → entry → Rsbuild, ordena la salida en terminal y lanza Rsbuild para `dev` / `build`.

También se puede llamar desde código para construir tus propias herramientas sobre Addfox.

## Instalación

```bash
npm install @addfox/cli
```

## Qué hace

- Analiza `addfox dev | build | test [options]` desde `process.argv`
- Carga y resuelve `addfox.config.ts`
- Descubre o valida las entradas de la extensión
- Construye la configuración final de Rsbuild
- Arranca el servidor de desarrollo o ejecuta el build de producción
- Si hace falta, abre el navegador con la extensión cargada

## Comandos

| Comando | Descripción |
|---------|-------------|
| `dev` | Inicia el modo desarrollo con recarga en caliente |
| `build` | Ejecuta el build de producción |
| `test` | Ejecuta las pruebas (los argumentos se pasan a rstest) |

> `addfox test` lee la configuración de `rstest.config.*` o del campo [`test`](/es/config/test) en `addfox.config`. Si existen ambos, gana `rstest.config.*`.

## Opciones habituales

| Opción | Descripción |
|--------|-------------|
| `-b, --browser <browser>` | Navegador objetivo y que se lanza |
| `--port <port>` | Puerto del servidor de desarrollo de Rsbuild (solo dev, por defecto `3000`) |
| `--no-open` | No abrir el navegador automáticamente |
| `--keep-browser-profile` | Conservar el perfil del navegador entre ejecuciones |
| `--no-keep-browser-profile` | Usar un perfil nuevo en esta ejecución |
| `-r, --report` | Activar el informe de build de Rsdoctor |
| `--debug` | Activar el modo de depuración |

> `-c, --cache` y `--no-cache` son alias obsoletos de `--keep-browser-profile` / `--no-keep-browser-profile`. Siguen funcionando, pero muestran un aviso.

## Servidor de desarrollo y HMR

`addfox dev` usa el **servidor de desarrollo de Rsbuild** con `writeToDisk: true`, así que la extensión se carga desde `.addfox/<outDir>`. Cuando cambia la salida del build, `@addfox/rsbuild-plugin-extension-hmr` recarga la extensión completa, de modo que funciona igual desde disco y desde `chrome-extension://`.

## Uso desde código

Lo normal es llamar al CLI directamente. Si necesitas integrarlo en otra herramienta, importa desde `@addfox/cli` y llama a las mismas funciones de pipeline que usa el binario.
