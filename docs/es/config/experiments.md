# experiments

:::warning Funciones experimentales
En versiones futuras las opciones pueden cambiar de nombre, de valor predeterminado o de comportamiento, o incluso desaparecer. Consulta el registro de cambios antes de actualizar.
:::

Define `experiments` en el nivel superior de `addfox.config.ts`. Solo afecta a `addfox dev`. Este ejemplo inicia el servidor MCP local, mantiene visible la ventana del navegador y desactiva CDP.

```ts title="addfox.config.ts"
import { defineConfig } from "addfox";

export default defineConfig({
  experiments: {
    mcp: true,
    cdp: false,
    headless: false,
  },
});
```

| Opción | Valor predeterminado | Efecto |
| --- | --- | --- |
| [`mcp`](/es/guide/ai/mcp) | `false` | Inicia el servidor MCP local en el puerto `23334` por defecto. Activa los errores detallados salvo que se defina `debug: false`. |
| `cdp` | Sigue a `mcp` | Busca un puerto de depuración local desde `19222` para Chromium iniciado por Addfox. Firefox usa RDP. |
| `headless` | `false` | Inicia Chromium o Firefox sin ventana. `--no-open` impide que se inicie el navegador. |

`mcp` y `cdp` aceptan un booleano o `{ port: 24000 }`. Indicar un puerto entero entre 1 y 65535 activa la función. `headless` solo acepta un booleano.

## Opciones de la CLI

Las opciones de la CLI tienen prioridad. Este comando desactiva MCP y activa el modo sin ventana solo para esta ejecución. Reinicia el proceso de desarrollo al cambiar las opciones de inicio del navegador.

```bash
addfox dev --no-mcp --headless
```

[`--mcp` · `--cdp` · `--headless`](/es/guide/cli)
