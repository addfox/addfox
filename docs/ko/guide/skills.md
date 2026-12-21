---
name: addfox-skills
description: Addfox 공식 Skills 사용 안내. 설치 명령, 스킬 목록, 저장소 구조를 정리했습니다.
---

# Skills

Addfox로 브라우저 확장을 만들 때 쓸 수 있는 Skills 모음입니다. 마이그레이션, 모범 사례, 기능 구현, 디버깅, 테스트, 성능, 보안, 스토어 배포를 다룹니다.

## 설치

`addfox create`로 생성한 프로젝트에는 `AGENTS.md`와 `.mcp.json`이 이미 설정되어 있습니다. 기존 프로젝트에서는 프로젝트 루트에서 `addfox mcp init`을 실행해 로컬 MCP 서버의 `.mcp.json`을 생성하거나 갱신할 수 있습니다:

```bash
addfox mcp init
```

GitHub에서 전체 공식 스킬 라이브러리를 설치하려면:

```bash
# 모든 skills 설치
npx skills add addfox/skills

# 필요한 것만 설치
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# 먼저 목록 확인
npx skills add addfox/skills --list
```

GitHub URL을 그대로 써도 됩니다:

```bash
npx skills add https://github.com/addfox/skills
```

## 스킬 목록

| Skill | 용도 |
|-------|------|
| **migrate-to-addfox** | 기존 프로젝트를 WXT, Plasmo, Extension.js 또는 프레임워크 없는 구성에서 Addfox로 옮깁니다. |
| **addfox-best-practices** | Addfox 프로젝트를 작성하는 규칙: 엔트리, 설정, manifest, 권한, 크로스 브라우저, 프레임워크와 스타일, 메시지 통신. |
| **extension-functions-best-practices** | 확장 기능 구현 방법: 동영상, 오디오, 이미지, 다운로드, AI, 번역, 비밀번호 관리, Web3 등. |
| **convert-web-pages-to-browser-extensions** | 기존 웹 페이지를 확장 엔트리 페이지로 바꿉니다. popup, options, sidepanel, devtools, newtab, 사용자 정의 엔트리를 지원합니다. |
| **addfox-debugging** | 빌드와 런타임 문제를 조사합니다. 터미널 출력, `.addfox/error.md`, `.addfox/meta.md`로 원인을 좁혀 갑니다. |
| **addfox-testing** | 테스트 방법: 단위 테스트와 E2E 테스트를 어떻게 고르고 설정하는지. |
| **addfox-performance-and-bundle** | 빌드 속도, HMR 지연, 번들 크기, 런타임 비용을 최적화합니다(Rsbuild 2.3+, `newCache`, Rsdoctor). |
| **addfox-security-hardening** | 보안 강화: CSP, `web_accessible_resources`, content script 격리, postMessage 검증, 환경 변수 범위. |
| **addfox-store-publishing** | 스토어 심사 준비: Chrome Web Store, Edge Add-ons, Firefox AMO의 권한, 개인정보 고지, MV3 정책, 패키징. |

## 저장소 구조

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

## 참고

- `skills` CLI로 설치하면 Skills가 프로젝트 스킬 디렉터리(예: `.cursor/skills/`, `.agents/skills/`)로 복사됩니다.
- 전부 설치한 뒤 팀에서 쓰는 것만 남겨도 됩니다.
