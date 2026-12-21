# CLI

На этой странице собраны команды и параметры, поддерживаемые CLI `addfox`.

## Базовое использование

```bash
addfox <command> [options]
```

## Настройка scripts в package.json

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

## Команды

| Команда | Описание |
|------|------|
| `dev` | Запуск режима разработки (с поддержкой горячего обновления). |
| `build` | Выполнение продакшн сборки. |
| `test` | Запуск тестов (параметры передаются в rstest). |
| `logs` | Запрос логов сессии разработки (`--json`, `--follow`, `--all`, `--level`, `--context`, `--limit`). |
| `mcp init` | Создать или обновить `.mcp.json` для локального MCP-сервера (при запущенном dev-сервере читает порт из `.addfox/session.json`). |

> `addfox test` читает конфигурацию из `rstest.config.*` или поля [`test`](/ru/config/test) в `addfox.config`; когда присутствуют оба, приоритет имеет `rstest.config.*`.

## Часто используемые параметры (значения по умолчанию + сопоставление с конфигурацией)

| Параметр | Встроенное значение по умолчанию | Соответствующее поле `addfox.config` | Описание |
|------|------------|---------------------------|------|
| `-b, --browser <browser>` | `chromium` | Нет прямого поля (влияет на цель и запуск) | Указание целевого/запускаемого браузера, подробнее см. список поддерживаемых браузеров ниже. |
| `--keep-browser-profile` | `false` | `keepBrowserProfile` | Сохранять профиль браузера между запусками (по умолчанию каждый запуск использует новый профиль). |
| `--no-keep-browser-profile` | `false` (только для текущей команды) | `keepBrowserProfile` | Использовать новый профиль браузера для текущего запуска. |
| `-r, --report` | `false` | `report` | Включить отчет об анализе сборки Rsdoctor. |
| `--no-open` | `false` (т.е. по умолчанию автоматически открывать) | Нет прямого поля | Не открывать браузер автоматически при сборке или разработке. |
| `--debug` | `false` (вкл. с `--mcp`) | `debug` | Выводить подробные блоки ошибок для ИИ в dev и записывать `.addfox/error.md`. События выполнения всегда записываются в dev. |
| `--mcp` / `--no-mcp` | `false` | [`experiments.mcp`](/ru/config/experiments) | Запускает локальный MCP-сервер на порту `23334` по умолчанию. Включает подробные ошибки, если не задано `debug: false`. |
| `--mcp-port <port>` | `23334` | [`experiments.mcp.port`](/ru/config/experiments) | Порт локального MCP-сервера. Подразумевает `--mcp`. |
| `--cdp` / `--no-cdp` | вкл. с `--mcp` | [`experiments.cdp`](/ru/config/experiments) | Открывает локальный порт отладки Chromium, запущенного Addfox, начиная с `19222`. Firefox использует RDP. |
| `--cdp-port <port>` | `19222` | [`experiments.cdp.port`](/ru/config/experiments) | Предпочитаемый локальный CDP-порт (увеличивается при занятости). Подразумевает `--cdp`. |
| `--headless` / `--no-headless` | `false` | [`experiments.headless`](/ru/config/experiments) | Запускает Chromium или Firefox без окна. Флаг `--no-open` отменяет запуск браузера. |
| `--help` | - | - | Показать справку. |
| `--version` | - | - | Показать версию. |

> `-c, --cache` и `--no-cache` — устаревшие (deprecated) псевдонимы `--keep-browser-profile` / `--no-keep-browser-profile`; они по-прежнему работают, но выводят предупреждение об устаревании в терминале.

## Список поддерживаемых браузеров

Параметр `-b, --browser` поддерживает следующие браузеры:

| Браузер | Описание |
|--------|------|
| `chromium` | Chromium (по умолчанию) |
| `chrome` | Google Chrome |
| `edge` | Microsoft Edge |
| `brave` | Brave Browser |
| `vivaldi` | Vivaldi |
| `opera` | Opera |
| `santa` | Santa Browser |
| `arc` | Arc Browser |
| `yandex` | Yandex Browser |
| `browseros` | BrowserOS |
| `custom` | Пользовательский браузер (требуется настройка `browser.custom`) |
| `firefox` | Mozilla Firefox |

## Примеры

```bash
# Режим разработки Chromium
addfox dev -b chromium

# Разработка Firefox с подробными блоками ошибок и .addfox/error.md
addfox dev -b firefox --debug

# Разработка с локальным MCP-сервером, CDP-эндпоинтом и headless Chromium
addfox dev --mcp --headless

# Чтение логов сессии разработки (работает и с обычным `addfox dev`)
addfox logs --json --limit 50

# Создать или обновить .mcp.json для локального MCP-сервера
addfox mcp init

# Продакшн сборка
addfox build -b chrome

# Сборка без автоматического открытия браузера
addfox build -b chrome --no-open

# Генерация отчета об анализе сборки
addfox build -r
```

## Пути entry и HTML-шаблоны

Путь, который передаётся в `entry`, может указывать на **скрипт** (`.ts/.tsx/.js/.jsx`) или на **HTML-шаблон** (`.html`).

- **Путь к скрипту**: он становится точкой входа сборки, а для точек входа, которым нужна страница, HTML генерируется автоматически.
- **Путь к HTML**: можно написать `popup/index.html`, но фреймворку нужно указать реальный скрипт точки входа. Есть два способа:
  - добавить `data-addfox-entry` в тег `<script type="module">` внутри HTML;
  - положить рядом скрипт с тем же именем (`index.ts` / `index.tsx`), и фреймворк найдёт его сам.

Примеры есть в разделе [entry на основе конфигурации](/ru/guide/entry/config-based).

## Примечания

- `--debug` в основном действует в режиме `dev`.
- Сессии разработки записывают `.addfox/session.json` (включая случайный `sessionToken` для аутентификации локальных управляющих кадров) и `.addfox/logs.ndjson` (ротация 5 МБ).
- Интерактивные сочетания клавиш (`r` для перезагрузки, `o` для повторного открытия) требуют TTY; в средах без TTY/CI они пропускаются, чтобы EOF в stdin не завершал dev-сервер.
- По умолчанию каждый запуск использует новый профиль; чтобы сохранять состояние входа и другие данные профиля, используйте `--keep-browser-profile` или `keepBrowserProfile: true` в конфигурационном файле (также можно переопределить для отдельного браузера через `browser.<name>.keepBrowserProfile`).
- `-b/--browser` не имеет отдельного поля config, является выбором на уровне команды.

## Вывод в терминале и индикатор загрузки

Во время первой сборки в dev, production-сборки и запуска браузера Addfox показывает в терминале индикатор загрузки. В окружениях без TTY, в CI (`CI=true`) и при включённом подробном логе он отключается автоматически.

```bash
ADDFOX_VERBOSE=1 addfox dev
ADDFOX_VERBOSE=1 addfox build
```
