---
title: MCP 서버
---

# 로컬 MCP 서버 (`--mcp`)

:::warning 실험적 기능
향후 버전에서 옵션 이름, 기본값, 동작이 변경되거나 옵션이 삭제될 수 있습니다. 업그레이드 전에 변경 기록을 확인하세요. [experiments.mcp](/ko/config/experiments)
:::

Addfox에는 `addfox dev`용 **Streamable HTTP MCP 서버**가 내장되어 있어, AI 코딩 에이전트(Claude Code, Cursor, Windsurf, Antigravity 등)가 실시간 빌드 상태 확인, 컨텍스트 간 런타임 이벤트 읽기, 해석된 manifest/Entry 검사, 확장 프로그램 리로드를 직접 수행할 수 있습니다.

MCP 서버와 공식 문서 조회는 독립 패키지 **`@addfox/mcp`**로 제공됩니다(`addfox >= 0.2.10`부터 `@addfox/cli`에 통합). 분리하여 MCP 도구가 Rsbuild 빌드 플러그인과 무관하게 독자적인 릴리스 주기로 발전할 수 있습니다.

## MCP 사용 시점

- **MCP 사용**: `chrome.*` / `browser.*` API 및 manifest 권한 통합/검증, 런타임 오류/빈 팝업/네트워크 실패 디버깅, 수정 후 리로드 및 오류 없음 검증.
- **MCP 생략**: 순수 CSS/UI 스타일 조정, 타입/주석만 변경, 프로덕션 빌드(`addfox build`), 단위 테스트(`addfox test`), 정적 보안 검토. Addfox `< 0.2.10`에서는 Addfox를 업그레이드하거나 `addfox dev --debug`와 `.addfox/error.md` / `.addfox/meta.md`를 사용하세요.

## MCP 서버 시작

```bash
# dev 서버 + 로컬 MCP 서버를 http://127.0.0.1:23334/mcp에서 시작 (사용 중이면 자동 증가)
addfox dev --mcp

# CI / 에이전트용 헤드리스 모드, 사용자 지정 MCP 포트
addfox dev --mcp --headless --mcp-port 24000
```

- 루프백(`127.0.0.1`)에만 바인딩됩니다.
- 일반 `addfox dev`에서도 런타임 이벤트는 `.addfox/logs.ndjson`(5 MB 로테이션, 메모리 버퍼는 **500개 이벤트 및 1 MB**로 제한)에 기록됩니다. `--mcp`는 동일한 이벤트 버스 위에 MCP 엔드포인트를 시작하고 `debug: false`가 명시되지 않는 한 `debug` 상세 출력을 켭니다.
- 루프백 CDP 엔드포인트(기본값 `19222`, `--no-cdp`로 비활성화, `--cdp-port`로 지정)를 노출합니다.
- Dev 서버(`3000`), HMR WebSocket(`23333`), MCP(`23334`) 포트는 명시적으로 고정하지 않는 한 사용 중일 때 자동으로 증가합니다.
- 세션 메타데이터는 `.addfox/session.json`(`sessionId`, `sessionToken`, `buildId`, `mcpUrl`, `cdpUrl`, `wsPort`, `pid`)에 기록됩니다. 터미널에서는 `addfox logs --json`으로 로그를 조회할 수 있습니다.
- **로컬 인증**: 제어 WebSocket 핸드셰이크와 이벤트 수집에는 세션의 무작위 `sessionToken`이 필요하며, 웹 페이지 Origin(`http://` / `https://`)은 거부됩니다.

## 코딩 에이전트 연결

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / 범용 MCP 설정 (`mcp.json`)

`addfox create`로 생성한 프로젝트에는 `.mcp.json`이 자동 생성됩니다. 기존 프로젝트에서는 `addfox mcp init`을 실행해 로컬 MCP 엔드포인트 설정을 생성하거나 갱신하세요:

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### chrome-devtools-mcp / Playwright와 함께 사용

`.addfox/session.json`의 `cdpUrl`을 `chrome-devtools-mcp --browserUrl <cdpUrl>` 또는 Playwright의 `chromium.connectOverCDP(cdpUrl)`에 연결하여 실제 사용자 제스처 클릭, 스크린샷, 성능 트레이스를 수행하면서, Addfox MCP로 빌드 상태, 컨텍스트 간 이벤트, ACK가 포함된 리로드를 관리할 수 있습니다.

## 사용 가능한 MCP 도구

| 도구 | 설명 |
| :--- | :--- |
| `get_session` | Addfox 버전, `sessionId`, `buildId`, 컴파일 상태/오류, `browserAttached`, `cdpUrl`, 이벤트 수를 반환하는 핸드셰이크. |
| `query_events` | `console` 로그, 처리되지 않은 오류, 실패한 네트워크 요청을 컨텍스트 간 통합 조회. 필터: `kind`, `level`(기본값 `["error", "warn"]`; 전체 콘솔 출력은 모든 레벨 전달), `context`, `contains`, `since`(`current_build` / `previous_build` / 숫자 `seq`), `limit`(기본 20, 최대 100), `format`(`compact` / `full`), `clear`. |
| `inspect_extension` | `manifest`, `storage`(`chrome.storage`), `dom`(확장 프로그램 화면 또는 content script의 렌더링된 DOM) 검사. |
| `control_extension` | `reload`, `clear_events`, `open_surface`(popup/options/sidepanel), `set_storage`를 실행하고 브라우저 ACK 대기. |
| `query_extension_docs` | 공식 Chrome / MDN 문서를 `projectCheck`, `mv3Notes`, `firefoxCompatibility` 정보와 함께 가져옴. |

> 이전 도구 이름(`get_extension_status`, `get_runtime_errors`, `clear_runtime_errors`, `reload_extension`, `inspect_manifest_and_entries`)도 하위 호환성을 위해 계속 사용할 수 있습니다.
