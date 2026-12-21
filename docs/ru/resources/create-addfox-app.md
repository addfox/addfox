---
title: create-addfox-app
---

# create-addfox-app

Скаффолдер, который по нескольким вопросам создаёт проект браузерного расширения на Addfox.

## Использование

Запускается как подкоманда `addfox`:

```bash
addfox create [project-name]
# или
npx addfox@latest create [project-name]
```

Можно и через прежнее имя пакета:

```bash
npx create-addfox-app [project-name]
# или
pnpm create addfox-app [project-name]
```

## Порядок вопросов

1. Фреймворк: `vanilla`, `vue`, `react`, `preact`, `svelte` или `solid`
2. Язык: **TypeScript** или **JavaScript**
3. Пакетный менеджер: `pnpm`, `npm`, `yarn` или `bun`
4. Какие точки входа включить (можно несколько)
5. Устанавливать ли Addfox skills

Проект создаётся в текущем каталоге или в указанном вами.

## Что получается

В созданном проекте есть:

- `addfox.config.ts` (или `.js`) с минимальным manifest и автопоиском точек входа
- скаффолд под выбранный фреймворк и точки входа
- по умолчанию в manifest нет жёстко прописанных путей точек входа

## Шаблоны

Шаблоны лежат внутри пакета в `templates/` (например, `template-vanilla-ts`, `template-react-ts`). Выбранная папка копируется в новый проект без скачивания из сети. `addfox.config` из шаблона сохраняется; CLI вмешивается только в слияние плагинов Rsbuild для Less/Sass, если выбран такой движок стилей.
