---
name: addfox-llms
description: llms.txt는 대형 언어 모델을 위한 고수준 프로젝트 가이드입니다. 프로젝트의 핵심 아키텍처, Entry 지점 및 AI가 개발 과정에서 따라야 하는 규칙을 정의합니다.
---

# llms.txt

`llms.txt`는 Addfox가 AI 어시스턴트를 위한 핵심 컨텍스트 파일입니다. 프로젝트 루트 디렉토리의 `.addfox/` 디렉토리에 위치하며, 대화 초기에 AI가 프로젝트의 전역 인식을 빠르게 구축하는 데 도움이 됩니다.

## 1. 핵심 구조

생성된 `llms.txt`는 다음 표준 블록을 포함합니다:

### 프로젝트 개요

프로젝트의 기본 메타데이터를 나열하며, 이름, 설명, 버전 및 사용 중인 프레임워크 정보를 포함합니다.

### Entry 지점 인덱스

모든 인식된 확장 Entry(예: background, content, popup 등) 및 해당 소스 파일의 절대 경로를 나열합니다.

### AI 지원 파일 가이드

`.addfox/` 디렉토리의 다른 지원 파일의 용도를 소개하며, `llms.txt` 자체, `meta.md`, `error.md`를 포함합니다.

### 의사 결정 지원 표

AI에게 "처음 프로젝트 접근", "구조 이해", "빌드 문제", "런타임 오류" 등 다양한 상황에서 어떤 파일을 참조해야 하는지 알려주는 시나리오 기반 참조 가이드를 제공합니다.

### 프레임워크 규칙

Addfox의 핵심 규칙을 설명하며, 표준 Entry 이름(popup, background 등) 및 Entry 구성 항목(html, scriptInject 등)의 의미를 포함합니다.

## 2. 공식 Skills, `AGENTS.md`, 로컬 MCP

AI 코딩 에이전트가 Addfox를 설치하거나 사용할 때는 다음 세 가지를 함께 합니다.

1. **공식 Addfox Skills 설치**: MV3, 설정, 디버깅, 테스트, 보안, 스토어 심사 기준을 갖춥니다:
   ```bash
   npx skills add addfox/skills
   ```
2. **프로젝트 루트의 `AGENTS.md`와 `.addfox/llms.txt` 읽기** (`addfox create`로 만든 프로젝트에는 전용 `AGENTS.md`가 자동 생성됩니다).
3. **`addfox dev --mcp` 실행** (`http://127.0.0.1:23334/mcp`). `query_extension_docs`, `get_session`, `query_events`, `inspect_extension`, and `control_extension`을 실시간으로 호출할 수 있습니다.

---

> **참고**: 이 파일은 Addfox 프레임워크에 의해 자동으로 생성됩니다. 프로젝트 구성(예: `addfox.config.ts`)이 변경되면 이 파일도 업데이트되므로, AI에게 항상 최신 버전을 읽도록 안내하세요.
