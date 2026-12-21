---
title: 런타임 모니터
---

# 런타임 모니터

개발 모드(`addfox dev`)에서 Addfox는 모든 확장 프로그램 Entry에 경량 런타임 이벤트 브리지를 자동으로 주입합니다. 콘솔 출력, 처리되지 않은 예외, 처리되지 않은 Promise 거부, 실패한 네트워크 요청을 캡처하여 터미널, 로컬 로그 파일 및 MCP 도구에서 사용할 수 있게 합니다.

## 캡처 항목

- **컨텍스트**: `background`, `content`, `popup`, `options`, `sidepanel` 등 모든 Entry
- **콘솔**: `debug`, `log`, `info`, `warn`, `error` 호출
- **오류**: 처리되지 않은 스크립트 오류 및 `unhandledrejection` 이벤트(동일 오류의 반복 보고는 100ms 이내 중복 제거)
- **네트워크**: 실패한 `fetch` / `XMLHttpRequest` 요청 및 HTTP 4xx/5xx 응답

## 데이터 저장 위치

1. **터미널**: 처리되지 않은 오류는 즉시 출력됩니다. `--debug`(또는 `debug: true`)를 전달하면 AI용 구조화된 오류 블록도 출력하고 `.addfox/error.md`에 기록합니다.
2. **NDJSON 로그 파일**: 모든 이벤트는 `.addfox/logs.ndjson`에 추가됩니다(5 MB에서 로테이션되며 백업 1개 유지). 메모리 내 버퍼는 **500개 이벤트 및 1 MB**로 제한됩니다.
3. **CLI 및 MCP**: `addfox logs`로 터미널에서 로그를 조회하거나, `addfox dev --mcp`로 MCP 서버를 시작하여 코딩 에이전트가 실시간 이벤트를 조회할 수 있습니다.

## 로그 조회

```bash
# 최근 로그 출력 (사람이 읽기 쉬운 형식)
addfox logs

# 스크립트 및 에이전트용 기계 판독 NDJSON (시작 배너 없음)
addfox logs --json

# 오류와 경고뿐 아니라 모든 레벨(debug/log/info/warn/error) 포함
addfox logs --all --limit 100
```

## 로컬 보안

개발 런타임 트래픽은 `127.0.0.1`에만 바인딩됩니다. Addfox는 세션마다 무작위 `sessionToken`을 생성하여 `.addfox/session.json`(POSIX에서 `0600` 권한)에 저장하고, 제어 WebSocket 핸드셰이크 및 이벤트 수집 시 요구합니다. 웹 페이지 Origin(`http://` / `https://`)은 항상 거부됩니다.

## Firefox 참고

Firefox 확장 프로그램 런타임/디버그 방식은 Chromium과 다륯으므로(특히 백그라운드 수명 주기 및 디버깅 채널) 브라우저 간 동작이 완전히 동일하지 않을 수 있습니다.

Firefox에서 동작이 다르다면 기본 디버깅 도구(`about:debugging`)와 함께 확인하세요.

## 참고 사항

- 개발 모드(`addfox dev`) 전용
- 프로덕션 빌드에서 제거됨
- 이벤트 데이터는 로컬에만 저장되며 절대 업로드되지 않음

## 관련 항목

- [`debug`](/ko/config/debug) — 상세 오류 블록 및 `.addfox/error.md`
- [MCP 서버](/ko/guide/ai/mcp) — AI 도구에서 실시간 이벤트 조회 및 확장 프로그램 제어
