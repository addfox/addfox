---
title: '@addfox/cli'
---

# @addfox/cli

`addfox` CLI 본체입니다. 인자를 해석하고 config → entry → Rsbuild 흐름을 실행하며, 터미널 출력을 정리하고 `dev` / `build`에서 Rsbuild를 구동합니다.

Addfox 위에 자체 도구를 만들 때는 프로그램에서 호출할 수도 있습니다.

## 설치

```bash
npm install @addfox/cli
```

## 하는 일

- `process.argv`에서 `addfox dev | build | test [options]`를 해석합니다
- `addfox.config.ts`를 읽어 해석합니다
- 확장 엔트리를 찾거나 검증합니다
- 최종 Rsbuild 설정을 조립합니다
- dev 서버를 띄우거나 프로덕션 빌드를 실행합니다
- 필요하면 브라우저를 띄워 확장을 로드합니다

## 명령

| 명령 | 설명 |
|---------|-------------|
| `dev` | 개발 모드를 시작합니다(핫 리로드 지원) |
| `build` | 프로덕션 빌드를 실행합니다 |
| `test` | 테스트를 실행합니다(인자는 rstest로 그대로 전달) |

> `addfox test`는 `rstest.config.*` 또는 `addfox.config`의 [`test`](/ko/config/test) 필드에서 설정을 읽습니다. 둘 다 있으면 `rstest.config.*`가 우선합니다.

## 주요 옵션

| 옵션 | 설명 |
|--------|-------------|
| `-b, --browser <browser>` | 대상 또는 실행할 브라우저 |
| `--port <port>` | Rsbuild dev 서버 포트(dev 전용, 기본값 `3000`) |
| `--no-open` | 브라우저를 자동으로 열지 않음 |
| `--keep-browser-profile` | 실행 사이에 브라우저 profile 유지 |
| `--no-keep-browser-profile` | 이번 실행에서는 새 profile 사용 |
| `-r, --report` | Rsdoctor 빌드 리포트 활성화 |
| `--debug` | 디버그 모드 활성화 |

> `-c, --cache`와 `--no-cache`는 `--keep-browser-profile` / `--no-keep-browser-profile`의 폐기 예정 별칭입니다. 동작은 하지만 경고가 출력됩니다.

## dev 서버와 HMR

`addfox dev`는 **Rsbuild dev 서버**를 `writeToDisk: true`로 실행해서 확장을 `.addfox/<outDir>`에서 로드할 수 있게 합니다. 빌드 출력이 바뀌면 `@addfox/rsbuild-plugin-extension-hmr`가 확장 전체를 다시 로드하므로, 디스크와 `chrome-extension://` 양쪽에서 동일하게 동작합니다.

## 프로그램에서 사용

보통은 CLI를 그대로 실행하면 됩니다. 다른 도구에 넣을 때는 `@addfox/cli`에서 가져와 CLI와 같은 파이프라인 함수를 호출하면 됩니다.
