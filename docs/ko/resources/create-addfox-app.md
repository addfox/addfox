---
title: create-addfox-app
---

# create-addfox-app

몇 가지 질문에 답하면 Addfox 기반 브라우저 확장 프로젝트를 만들어 주는 대화형 스캐폴드입니다.

## 사용법

`addfox`의 하위 명령으로 실행합니다:

```bash
addfox create [project-name]
# 또는
npx addfox@latest create [project-name]
```

기존 패키지 이름으로도 실행할 수 있습니다:

```bash
npx create-addfox-app [project-name]
# 또는
pnpm create addfox-app [project-name]
```

## 진행 순서

1. 프레임워크 선택: `vanilla`, `vue`, `react`, `preact`, `svelte`, `solid`
2. 언어 선택: **TypeScript** 또는 **JavaScript**
3. 패키지 매니저 선택: `pnpm`, `npm`, `yarn`, `bun`
4. 포함할 엔트리 선택(여러 개 선택 가능)
5. Addfox skills 설치 여부

프로젝트는 현재 디렉토리 또는 지정한 디렉토리에 생성됩니다.

## 출력물

생성된 프로젝트에는 다음이 들어 있습니다.

- 최소 구성의 manifest와 엔트리 자동 탐색이 설정된 `addfox.config.ts`(또는 `.js`)
- 선택한 프레임워크와 엔트리에 맞춘 스캐폴드
- 기본적으로 manifest에 엔트리 경로를 직접 적지 않음

## 템플릿

템플릿은 패키지 안 `templates/`에 함께 들어 있습니다(예: `template-vanilla-ts`, `template-react-ts`). 선택한 폴더는 원격에서 내려받지 않고 새 프로젝트로 그대로 복사됩니다. 템플릿의 `addfox.config`는 유지되며, CLI가 손대는 부분은 Less/Sass 같은 스타일 엔진을 골랐을 때의 Rsbuild 플러그인 병합뿐입니다.
