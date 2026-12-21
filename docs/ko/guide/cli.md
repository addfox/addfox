# CLI

이 페이지는 `addfox` CLI가 지원하는 명령과 파라미터를 요약합니다.

## 기본 사용법

```bash
addfox <command> [options]
```

## package.json에서 scripts 구성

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

## 명령

| 명령 | 설명 |
|------|------|
| `dev` | 개발 모드 시작 (핫 업데이트 지원). |
| `build` | 프로덕션 빌드 실행. |
| `test` | 테스트 실행 (파라미터는 rstest에 전달됨). |
| `logs` | dev 세션 로그 조회 (`--json`, `--follow`, `--all`, `--level`, `--context`, `--limit`). |
| `mcp init` | 로컬 MCP 서버의 `.mcp.json` 생성 또는 갱신(실행 중인 경우 `.addfox/session.json`에서 포트 읽기). |

> `addfox test`는 `rstest.config.*` 또는 `addfox.config`의 [`test`](/ko/config/test) 필드에서 설정을 읽습니다. 둘 다 존재하면 `rstest.config.*`가 우선합니다.

## 일반 파라미터 (기본값 + 구성 매핑)

| 파라미터 | 내장 기본값 | 대응 `addfox.config` 필드 | 설명 |
|------|------------|---------------------------|------|
| `-b, --browser <browser>` | `chromium` | 직접 필드 없음 (대상 및 시작에 영향) | 대상/시작 브라우저 지정, 아래 [지원 브라우저 목록](#지원-브라우저-목록) 참조. |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | 실행 사이에 브라우저 profile 유지 (기본값: 매 실행마다 새 profile 사용). |
| `--no-keep-browser-profile` | `false` (현재 명령 전용) | `keepBrowserProfile` | 이번 실행에는 새 브라우저 profile 사용. |
| `-r, --report` | `false` | `report` | Rsdoctor 빌드 분석 보고서 활성화. |
| `--no-open` | `false` (즉 기본 자동 열기) | 직접 필드 없음 | 빌드 또는 개발 시 브라우저를 자동으로 열지 않음. |
| `--debug` | `false` (`--mcp`와 함께 활성화) | `debug` | dev에서 AI용 상세 오류 블록을 출력하고 `.addfox/error.md` 작성 (dev에서는 항상 런타임 이벤트 기록). |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/ko/config/experiments) | 로컬 MCP 서버를 시작합니다. 기본 포트는 `23334`입니다. `debug: false`를 지정하지 않으면 자세한 오류도 출력합니다. |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/ko/config/experiments) | 로컬 MCP 서버 포트. `--mcp`를 의미함. |
| `--cdp` / `--no-cdp` | `--mcp`와 함께 활성화 | [`experiments.cdp`](/ko/config/experiments) | Addfox가 실행한 Chromium의 로컬 디버깅 포트를 `19222`부터 찾습니다. Firefox는 RDP를 사용합니다. |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/ko/config/experiments) | 선호 로컬 CDP 포트 (사용 중이면 자동 증가). `--cdp`를 의미함. |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/ko/config/experiments) | Chromium 또는 Firefox를 창 없이 실행합니다. `--no-open`은 브라우저 실행을 건너뜁니다. |
| `--help` | - | - | 도움말 표시. |
| `--version` | - | - | 버전 번호 표시. |

> `-c, --cache`와 `--no-cache`는 `--keep-browser-profile` / `--no-keep-browser-profile`의 deprecated 별칭이며, 여전히 동작하지만 터미널에 deprecated 경고를 출력합니다.

## 지원 브라우저 목록

`-b, --browser` 파라미터는 다음 브라우저를 지원합니다:

| 브라우저 | 설명 |
|--------|------|
| `chromium` | Chromium (기본값) |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | 사용자 지정 브라우저 (구성에서 `browser.custom` 지정 필요) |
| `firefox` | Mozilla Firefox |

## 예시

```bash
# Chromium 개발 모드
addfox dev -b chromium

# Firefox 개발 + 상세 오류 블록 및 .addfox/error.md
addfox dev -b firefox --debug

# 로컬 MCP 서버, CDP 엔드포인트, 헤드리스 Chromium으로 개발
addfox dev --mcp --headless

# dev 세션 로그 읽기 (일반 `addfox dev`에서도 동작)
addfox logs --json --limit 50

# 로컬 MCP 서버의 .mcp.json 생성 또는 갱신
addfox mcp init

# 프로덕션 빌드
addfox build -b chrome

# 빌드하지만 브라우저를 자동으로 열지 않음
addfox build -b chrome --no-open

# 빌드 분석 보고서 생성
addfox build -r
```

## Entry 경로와 HTML 템플릿

`entry`에 넘기는 경로는 **스크립트**(`.ts/.tsx/.js/.jsx`)여도 되고 **HTML 템플릿**(`.html`)이어도 됩니다.

- **스크립트 경로**: 그 스크립트를 빌드 엔트리로 쓰고, HTML이 필요한 엔트리는 페이지를 자동 생성합니다.
- **HTML 경로**: `popup/index.html`처럼 쓸 수 있지만, 실제 엔트리 스크립트를 프레임워크에 알려야 합니다. 방법은 두 가지입니다.
  - HTML의 `<script type="module">` 태그에 `data-addfox-entry` 추가
  - HTML 옆에 같은 이름의 스크립트(`index.ts` / `index.tsx`)를 두고 프레임워크가 해석하게 하기

예시는 [구성 기반 Entry](/ko/guide/entry/config-based)에 있습니다.

## 설명

- `--debug`는 주로 `dev` 모드에 작용합니다.
- dev 세션은 `.addfox/session.json`(로컬 제어 프레임 인증용 무작위 `sessionToken` 포함)과 `.addfox/logs.ndjson`(5 MB 로테이션)을 기록합니다.
- 대화형 단축키(`r` 리로드, `o` 다시 열기)는 TTY에서만 활성화됩니다. TTY가 아닌 CI 환경에서는 생략하여 stdin EOF가 dev 서버를 종료시키지 않습니다.
- 기본적으로 매 실행마다 새 profile을 사용합니다. 로그인 상태 등을 유지하려면 `--keep-browser-profile`을 사용하거나 구성 파일에 `keepBrowserProfile: true`를 설정하세요(브라우저별로 `browser.<name>.keepBrowserProfile`로 재정의할 수도 있습니다).
- `-b/--browser`에는 별도의 config 필드가 없으며, 명령 수준 선택에 속합니다.

## 터미널 출력과 로딩 표시

dev 첫 컴파일, 프로덕션 빌드, 브라우저 실행 중에 Addfox는 터미널에 로딩 표시를 보여 줍니다. TTY가 아닌 환경, CI 환경(`CI=true`), 상세 로그가 켜진 경우에는 자동으로 꺼집니다.

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
