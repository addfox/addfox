---
title: create-addfox-app
---

# create-addfox-app

Scaffolding interactivo que crea un proyecto de extensión para navegador basado en Addfox a partir de unas pocas preguntas.

## Uso

Se ejecuta como subcomando de `addfox`:

```bash
addfox create [project-name]
# o
npx addfox@latest create [project-name]
```

También puedes usar el nombre de paquete anterior:

```bash
npx create-addfox-app [project-name]
# o
pnpm create addfox-app [project-name]
```

## Flujo

1. Elige el framework: `vanilla`, `vue`, `react`, `preact`, `svelte` o `solid`
2. Elige el lenguaje: **TypeScript** o **JavaScript**
3. Elige el gestor de paquetes: `pnpm`, `npm`, `yarn` o `bun`
4. Elige qué entradas incluir (selección múltiple)
5. Decide si instalar Addfox skills

El proyecto se crea en el directorio actual o en el que indiques.

## Qué genera

El proyecto generado incluye:

- `addfox.config.ts` (o `.js`) con un manifest mínimo y descubrimiento de entradas
- un scaffold acorde al framework y las entradas elegidas
- por defecto, ninguna ruta de entrada escrita a mano en el manifest

## Plantillas

Las plantillas viajan dentro del paquete, en `templates/` (por ejemplo `template-vanilla-ts`, `template-react-ts`). La carpeta elegida se copia al proyecto nuevo sin descargas remotas. El `addfox.config` de la plantilla se conserva; el CLI solo combina los plugins de Rsbuild de Less/Sass cuando eliges ese motor de estilos.
