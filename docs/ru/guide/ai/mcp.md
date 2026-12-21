---
title: MCP-сервер
---

# Локальный MCP-сервер (`--mcp`)

:::warning Экспериментальные функции
В следующих версиях названия, значения по умолчанию и поведение параметров могут измениться. Параметры могут быть удалены. Перед обновлением проверьте журнал изменений. [experiments.mcp](/ru/config/experiments)
:::

Addfox включает встроенный **MCP-сервер Streamable HTTP** для `addfox dev`, позволяющий ИИ-агентам для программирования (Claude Code, Cursor, Windsurf, Antigravity и др.) проверять статус сборки в реальном времени, читать события выполнения между контекстами, просматривать итоговый manifest и точки входа, а также перезагружать расширение напрямую.

MCP-сервер и поиск официальной документации вынесены в отдельный пакет **`@addfox/mcp`** (интегрирован с `@addfox/cli` начиная с `addfox >= 0.2.10`). Это позволяет развивать MCP-инструменты в собственном цикле релизов, не связывая их с плагинами сборки Rsbuild.

## Когда использовать MCP

- **Используйте MCP**: интеграция или проверка API `chrome.*` / `browser.*` и разрешений manifest, отладка ошибок выполнения, пустых попапов или сбоев сети, проверка отсутствия ошибок после перезагрузки.
- **Пропустите MCP**: чистая стилизация CSS/UI, изменения только типов или комментариев, продакшн-сборка (`addfox build`), модульные тесты (`addfox test`), статический аудит безопасности. В Addfox `< 0.2.10` обновите Addfox или используйте `addfox dev --debug` вместе с `.addfox/error.md` и `.addfox/meta.md`.

## Запуск MCP-сервера

```bash
# Запустить dev-сервер + локальный MCP-сервер на http://127.0.0.1:23334/mcp (порт увеличивается при занятости)
addfox dev --mcp

# Headless-режим для CI / агентов с пользовательским портом MCP
addfox dev --mcp --headless --mcp-port 24000
```

- Привязывается строго к loopback (`127.0.0.1`).
- Обычный `addfox dev` уже записывает события выполнения в `.addfox/logs.ndjson` (ротация 5 МБ, буфер в памяти ограничен **500 событиями и 1 МБ**). `--mcp` запускает MCP-эндпоинт поверх той же шины событий и включает подробный вывод `debug`, если явно не задано `debug: false`.
- Открывает локальный CDP-эндпоинт (по умолчанию `19222`, отключается через `--no-cdp` или задается через `--cdp-port`).
- Порты dev-сервера (`3000`), WebSocket HMR (`23333`) и MCP (`23334`) автоматически увеличиваются при занятости, если явно не зафиксированы.
- Метаданные сессии записываются в `.addfox/session.json` (`sessionId`, `sessionToken`, `buildId`, `mcpUrl`, `cdpUrl`, `wsPort`, `pid`). Логи из терминала доступны через `addfox logs --json`.
- **Локальная аутентификация**: для рукопожатия управляющего WebSocket и приема событий требуется случайный `sessionToken` сессии; Origin веб-страниц (`http://` / `https://`) отклоняется.

## Подключение вашего ИИ-агента

### Claude Code

```bash
claude mcp add --transport http addfox http://127.0.0.1:23334/mcp
```

### Cursor / Общая конфигурация MCP (`mcp.json`)

Проекты, созданные через `addfox create`, уже содержат `.mcp.json`. В существующем проекте выполните `addfox mcp init`, чтобы создать или обновить `.mcp.json` с адресом локального MCP:

```json
{
  "mcpServers": {
    "addfox": {
      "url": "http://127.0.0.1:23334/mcp"
    }
  }
}
```

### Совместно с chrome-devtools-mcp / Playwright

Используйте `cdpUrl` из `.addfox/session.json` с `chrome-devtools-mcp --browserUrl <cdpUrl>` или `chromium.connectOverCDP(cdpUrl)` в Playwright для кликов с реальными жестами пользователя, скриншотов и трассировки производительности, пока Addfox MCP управляет состоянием сборки, событиями между контекстами и перезагрузкой с подтверждением (ACK).

## Доступные MCP-инструменты

| Инструмент | Описание |
| :--- | :--- |
| `get_session` | Рукопожатие, возвращающее версию Addfox, `sessionId`, `buildId`, статус/ошибки компиляции, `browserAttached`, `cdpUrl` и счетчики событий. |
| `query_events` | Единый запрос событий между контекстами: логи `console`, необработанные ошибки и неудачные сетевые запросы. Фильтры: `kind`, `level` (по умолчанию `["error", "warn"]`; для полной консоли передайте все уровни), `context`, `contains`, `since` (`current_build` / `previous_build` / числовой `seq`), `limit` (по умолчанию 20, макс. 100), `format` (`compact` / `full`), `clear`. |
| `inspect_extension` | Просмотр `manifest`, `storage` (`chrome.storage`) или `dom` (отрендеренный DOM страницы расширения или content script). |
| `control_extension` | Выполняет `reload`, `clear_events`, `open_surface` (popup/options/sidepanel) или `set_storage`, ожидая ACK от браузера. |
| `query_extension_docs` | Получает официальную документацию Chrome / MDN с `projectCheck`, `mv3Notes` и `firefoxCompatibility`. |

> Старые имена инструментов (`get_extension_status`, `get_runtime_errors`, `clear_runtime_errors`, `reload_extension`, `inspect_manifest_and_entries`) по-прежнему доступны как псевдонимы для обратной совместимости.
