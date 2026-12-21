---
title: '@addfox/launcher'
---

# @addfox/launcher

확장 개발용 브라우저 런처입니다. Chromium 계열(Chrome, Edge, Brave 등)과 Gecko 계열(Firefox, Zen, LibreWolf 등)을 모두 다룹니다.

## 설치

```bash
npm install @addfox/launcher
```

## CLI 사용법

```bash
npx addfox-launcher <browser> [url] [options]
```

### 지원 브라우저

- **Chromium 계열**: `chrome`, `chromium`, `edge`, `brave`, `vivaldi`, `opera`, `santa`, `arc`, `yandex`, `browseros`, `custom`
- **Gecko 계열**: `firefox`, `zen`, `librewolf`, `waterfox`, `floorp`

### 옵션

| 옵션 | 설명 |
|--------|-------------|
| `--binary <path>` | 브라우저 실행 파일 경로 |
| `--extension <path>` | 로드할 확장 디렉토리(여러 번 지정 가능) |
| `--profile <path>` | 사용자 profile / 데이터 디렉토리 |
| `--watch <path>` | 변경을 감시하고 재시작할 디렉토리(여러 번 지정 가능) |
| `--devtools` | DevTools 자동 열기 |
| `--remote-debugging-port <port>` | 원격 디버깅 활성화 |
| `--args "<flags>"` | 추가 브라우저 인자 |
| `--verbose, -v` | 상세 로그 출력 |
| `--help, -h` | 도움말 표시 |

### 예시

```bash
# 확장과 함께 Chrome 실행
npx addfox-launcher chrome --extension ./dist

# 파일 감시와 함께 Firefox 실행
npx addfox-launcher firefox --extension ./dist --watch ./src --verbose
```

## 프로그램에서 사용

```ts
import { launchBrowser } from "@addfox/launcher";

const browser = await launchBrowser({
  target: "chrome",
  extensionPaths: ["./dist"],
  devtools: true,
});

// 나중에 종료
await browser.exit();
```

### 하위 경로 내보내기

```ts
// Chromium 전용 API
import { launchChromium } from "@addfox/launcher/chromium";

// Gecko 전용 API
import { launchGecko, createGeckoProfile, reinstallTemporaryAddonViaRDP } from "@addfox/launcher/gecko";
```
