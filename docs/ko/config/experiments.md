# experiments

:::warning 실험적 기능
향후 버전에서 옵션 이름, 기본값, 동작이 변경되거나 옵션이 삭제될 수 있습니다. 업그레이드 전에 변경 기록을 확인하세요.
:::

`addfox.config.ts` 최상위에 `experiments`를 설정하세요. `addfox dev`에만 적용됩니다. 다음 예제는 로컬 MCP 서버를 시작하고 브라우저 창을 표시하며 CDP를 끕니다.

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

| 옵션 | 기본값 | 동작 |
| --- | --- | --- |
| [`mcp`](/ko/guide/ai/mcp) | `false` | 로컬 MCP 서버를 시작합니다. 기본 포트는 `23334`입니다. `debug: false`를 지정하지 않으면 자세한 오류도 출력합니다. |
| `cdp` | `mcp`에 따름 | Addfox가 실행한 Chromium의 로컬 디버깅 포트를 `19222`부터 찾습니다. Firefox는 RDP를 사용합니다. |
| `headless` | `false` | Chromium 또는 Firefox를 창 없이 실행합니다. `--no-open`은 브라우저 실행을 건너뜁니다. |

`mcp`와 `cdp`는 불리언 또는 `{ port: 24000 }`을 받습니다. 1~65535 사이의 정수 포트를 지정하면 해당 기능이 켜집니다. `headless`는 불리언만 받습니다.

## CLI 옵션

CLI 옵션이 우선합니다. 다음 명령은 이번 실행에서만 MCP를 끄고 헤드리스 모드를 켭니다. 브라우저 실행 옵션을 변경하면 개발 프로세스를 다시 시작하세요.

```bash
addfox dev --no-mcp --headless
```

[`--mcp` · `--cdp` · `--headless`](/ko/guide/cli)
