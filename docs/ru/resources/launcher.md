---
title: '@addfox/launcher'
---

# @addfox/launcher

Лаунчер браузеров для разработки расширений. Работает с семейством Chromium (Chrome, Edge, Brave и другие) и семейством Gecko (Firefox, Zen, LibreWolf и другие).

## Установка

```bash
npm install @addfox/launcher
```

## Использование CLI

```bash
npx addfox-launcher <browser> [url] [options]
```

### Поддерживаемые браузеры

- **Chromium**: `chrome`, `chromium`, `edge`, `brave`, `vivaldi`, `opera`, `santa`, `arc`, `yandex`, `browseros`, `custom`
- **Gecko**: `firefox`, `zen`, `librewolf`, `waterfox`, `floorp`

### Опции

| Опция | Описание |
|--------|-------------|
| `--binary <path>` | Путь к исполняемому файлу браузера |
| `--extension <path>` | Каталог расширения для загрузки (можно указывать несколько раз) |
| `--profile <path>` | Каталог профиля и данных пользователя |
| `--watch <path>` | Каталог, за которым следить, с перезапуском (можно несколько) |
| `--devtools` | Автоматически открывать DevTools |
| `--remote-debugging-port <port>` | Включить удалённую отладку |
| `--args "<flags>"` | Дополнительные аргументы браузера |
| `--verbose, -v` | Подробный лог |
| `--help, -h` | Показать справку |

### Примеры

```bash
# Запустить Chrome с расширением
npx addfox-launcher chrome --extension ./dist

# Запустить Firefox с расширением и слежением за файлами
npx addfox-launcher firefox --extension ./dist --watch ./src --verbose
```

## Использование из кода

```ts
import { launchBrowser } from "@addfox/launcher";

const browser = await launchBrowser({
  target: "chrome",
  extensionPaths: ["./dist"],
  devtools: true,
});

// Позже
await browser.exit();
```

### Экспорты по подпутям

```ts
// API для Chromium
import { launchChromium } from "@addfox/launcher/chromium";

// API для Gecko
import { launchGecko, createGeckoProfile, reinstallTemporaryAddonViaRDP } from "@addfox/launcher/gecko";
```
