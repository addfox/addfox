---
name: addfox-skills
description: Skills instalables para desarrollar extensiones con Addfox: comandos de instalación, lista de skills y estructura del repositorio.
---

# Skills

Repositorio con un conjunto de skills instalables para crear extensiones con Addfox: migración, buenas prácticas, implementación de funciones, depuración, pruebas, rendimiento, seguridad y publicación en las tiendas.

## Instalación

Los proyectos creados con `addfox create` ya incluyen `AGENTS.md` y `.mcp.json` configurados. En un proyecto existente, ejecuta `addfox mcp init` en la raíz del proyecto para crear o actualizar `.mcp.json` para el servidor MCP local:

```bash
addfox mcp init
```

O instalar la biblioteca completa de skills oficiales desde GitHub:

```bash
# Instalar todos los skills
npx skills add addfox/skills

# O solo los que necesites
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# Ver antes qué hay disponible
npx skills add addfox/skills --list
```

También puedes usar la URL completa de GitHub:

```bash
npx skills add https://github.com/addfox/skills
```

## Lista de skills

| Skill | Para qué sirve |
|-------|----------------|
| **migrate-to-addfox** | Pasar un proyecto existente desde WXT, Plasmo, Extension.js o una configuración propia a Addfox. |
| **addfox-best-practices** | Cómo se escriben los proyectos de Addfox: entradas, configuración, manifest, permisos, compatibilidad entre navegadores, frameworks y estilos, mensajería. |
| **extension-functions-best-practices** | Cómo implementar funciones de la extensión: vídeo, audio, imágenes, descargas, IA, traducción, gestores de contraseñas, Web3. |
| **convert-web-pages-to-browser-extensions** | Convertir una página web existente en una página de la extensión: popup, options, sidepanel, devtools, newtab o una entrada propia. |
| **addfox-debugging** | Diagnóstico de problemas de build y de ejecución con la salida de terminal, `.addfox/error.md` y `.addfox/meta.md`. |
| **addfox-testing** | Cómo probar: cuándo usar tests unitarios o E2E y cómo configurarlos. |
| **addfox-performance-and-bundle** | Acelerar el build y el HMR y reducir el tamaño del bundle y el coste en ejecución (Rsbuild 2.3+, `newCache`, Rsdoctor). |
| **addfox-security-hardening** | Endurecimiento de seguridad: CSP, `web_accessible_resources`, aislamiento de content scripts, validación de postMessage y alcance de las variables de entorno. |
| **addfox-store-publishing** | Preparación para la revisión en Chrome Web Store, Edge Add-ons y Firefox AMO: permisos, declaración de privacidad, política de MV3 y empaquetado. |

## Estructura del repositorio

```tree
skills/
├── migrate-to-addfox/
│   ├── SKILL.md
│   └── references/
├── addfox-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── extension-functions-best-practices/
│   ├── SKILL.md
│   ├── reference.md
│   └── rules/
├── convert-web-pages-to-browser-extensions/
│   ├── SKILL.md
│   ├── reference.md
│   └── examples.md
├── addfox-debugging/
│   ├── SKILL.md
│   └── reference.md
├── addfox-testing/
│   ├── SKILL.md
│   └── reference.md
├── addfox-performance-and-bundle/
│   └── SKILL.md
├── addfox-security-hardening/
│   └── SKILL.md
└── addfox-store-publishing/
    └── SKILL.md
```

## Notas

- Tras instalarlos con `skills CLI`, los skills se copian al directorio de skills del proyecto, por ejemplo `.cursor/skills/` o `.agents/skills/`.
- Puedes instalarlos todos y luego borrar los que no uses.
