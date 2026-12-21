---
name: addfox-skills
description: Набор устанавливаемых skills для разработки расширений на Addfox: команды установки, список навыков и структура репозитория.
---

# Skills

Репозиторий с набором устанавливаемых skills для разработки расширений на Addfox: миграция, лучшие практики, реализация функций, отладка, тестирование, производительность, безопасность и публикация в сторах.

## Установка

Проекты, созданные через `addfox create`, уже содержат настроенные `AGENTS.md` и `.mcp.json`. В существующем проекте выполните `addfox mcp init` в корне проекта, чтобы создать или обновить `.mcp.json` для локального MCP-сервера:

```bash
addfox mcp init
```

Установить полную официальную библиотеку skills с GitHub:

```bash
# Установить все skills
npx skills add addfox/skills

# Или только нужные
npx skills add addfox/skills --skill migrate-to-addfox
npx skills add addfox/skills --skill addfox-debugging

# Сначала посмотреть список
npx skills add addfox/skills --list
```

Можно указать и полный адрес на GitHub:

```bash
npx skills add https://github.com/addfox/skills
```

## Список навыков

| Skill | Для чего нужен |
|-------|----------------|
| **migrate-to-addfox** | Перенос существующего проекта с WXT, Plasmo, Extension.js или самописной сборки на Addfox. |
| **addfox-best-practices** | Как устроены проекты на Addfox: entry points, конфигурация, manifest, разрешения, кроссбраузерность, фреймворки и стили, обмен сообщениями. |
| **extension-functions-best-practices** | Реализация возможностей расширения: видео, аудио, изображения, загрузки, AI, перевод, менеджеры паролей, Web3. |
| **convert-web-pages-to-browser-extensions** | Превращение существующей веб-страницы в страницу расширения: popup, options, sidepanel, devtools, newtab или своя точка входа. |
| **addfox-debugging** | Разбор проблем сборки и выполнения по выводу в терминале, `.addfox/error.md` и `.addfox/meta.md`. |
| **addfox-testing** | Как тестировать: чем отличаются unit- и E2E-тесты и как их настроить. |
| **addfox-performance-and-bundle** | Ускорение сборки и HMR, уменьшение размера бандла и накладных расходов (Rsbuild 2.3+, `newCache`, Rsdoctor). |
| **addfox-security-hardening** | Усиление безопасности: CSP, `web_accessible_resources`, изоляция content script, проверка postMessage, область видимости переменных окружения. |
| **addfox-store-publishing** | Подготовка к проверке в Chrome Web Store, Edge Add-ons и Firefox AMO: разрешения, раскрытие данных, политика MV3, упаковка. |

## Структура репозитория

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

## Примечания

- После установки через `skills CLI` навыки копируются в каталог skills проекта, например `.cursor/skills/` или `.agents/skills/`.
- Можно поставить всё сразу, а потом удалить ненужное.
