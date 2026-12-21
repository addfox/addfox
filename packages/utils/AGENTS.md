# AI usage (@addfox/utils)

## Purpose

Provides **content UI** helpers for extension content scripts: `defineContentUI`, `defineShadowContentUI`, and `defineIframeContentUI`. Each returns a mount function `() => Element | ShadowRoot` that inserts a root element into the page (plain element, shadow DOM host, or iframe).

## When to use

- In **content scripts** that need to inject a UI root: `import { defineShadowContentUI } from "@addfox/utils"`, then call the returned mount function when the target exists.
- This package does **not** provide webextension-polyfill; users install it themselves if they need the `browser` API.

## Usage

```ts
import { defineShadowContentUI } from "@addfox/utils";
const mount = defineShadowContentUI({ name: "my-extension-ui", target: "body" });
const root = mount();
root.appendChild(document.createElement("span"));
```

## When changing this package

- Content UI options: `target`, `attr`, `injectMode`, plus `tag` (`defineContentUI`) or `name` (`defineShadowContentUI`). Keep the API stable.
