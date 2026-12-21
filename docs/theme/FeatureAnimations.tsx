import React from "react";
import { TerminalChrome } from "./TerminalChrome";
import { termLine } from "./terminalStyles";

export function FeatureHmrFlow() {
  return (
    <svg viewBox="0 0 320 140" className="w-full h-full min-h-[120px]" fill="none" stroke="currentColor">
      <defs>
        <linearGradient id="addfox-flow-line-gradient" x1="0" y1="0.5" x2="1" y2="0.5" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="var(--addfox-home-muted)" />
          <stop offset="0.3" stopColor="var(--rp-c-brand, #f97316)" />
          <stop offset="0.7" stopColor="var(--rp-c-brand, #f97316)" />
          <stop offset="1" stopColor="var(--addfox-home-muted)" />
        </linearGradient>
        <linearGradient id="addfox-flow-line-gradient-vertical" x1="0.5" y1="1" x2="0.5" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="var(--addfox-home-muted)" />
          <stop offset="0.3" stopColor="var(--rp-c-brand, #f97316)" />
          <stop offset="0.7" stopColor="var(--rp-c-brand, #f97316)" />
          <stop offset="1" stopColor="var(--addfox-home-muted)" />
        </linearGradient>
      </defs>
      {/* Connection lines: Rsbuild -> Extension/Addfox, Addfox -> Reloader, Reloader -> Extension, with curved animated paths */}
      <g aria-hidden>
        <path d="M 160 98 Q 220 88 228 78" className="addfox-flow-gradient" />
        <path d="M 160 98 Q 155 68 150 50" className="addfox-flow-gradient" />
        <path d="M 228 60 Q 158 62 88 50" className="addfox-flow-gradient" />
        <path d="M 88 34 Q 103 28 118 34" className="addfox-flow-gradient" />
      </g>
      {/* Third layer: Reloader and Extension, above-left of Addfox */}
      <rect x="20" y="16" width="70" height="32" rx="7" fill="var(--addfox-home-block-bg)" stroke="var(--addfox-home-border)" strokeWidth="1" />
      <text x="55" y="36" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--addfox-home-text)" stroke="none" fontFamily="system-ui, sans-serif">Reloader</text>
      <rect x="116" y="16" width="70" height="32" rx="7" fill="var(--addfox-home-block-bg)" stroke="var(--addfox-home-border)" strokeWidth="1" />
      <text x="151" y="36" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--addfox-home-text)" stroke="none" fontFamily="system-ui, sans-serif">Extension</text>
      {/* Second layer: Addfox, upper right */}
      <rect x="224" y="42" width="76" height="36" rx="8" fill="var(--addfox-home-block-bg)" stroke="var(--rp-c-brand, #C85A1E)" strokeWidth="1.2" />
      <text x="262" y="64" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--addfox-home-text)" stroke="none" fontFamily="system-ui, sans-serif">Addfox</text>
      {/* First layer: Rsbuild, bottom center */}
      <rect x="122" y="96" width="76" height="34" rx="8" fill="var(--addfox-home-block-bg)" stroke="var(--addfox-home-border)" strokeWidth="1" />
      <text x="160" y="117" textAnchor="middle" fontSize="10" fontWeight="500" fill="var(--addfox-home-text)" stroke="none" fontFamily="system-ui, sans-serif">Rsbuild</text>
    </svg>
  );
}

/** Free hosted icons from @browser-logos (jsDelivr), simpleicons, and GitHub avatars. */
const BROWSER_ICONS: Record<string, string> = {
  Chrome: "https://cdn.jsdelivr.net/npm/@browser-logos/chrome/chrome.svg",
  Firefox: "https://cdn.jsdelivr.net/npm/@browser-logos/firefox/firefox.svg",
  Opera: "https://cdn.jsdelivr.net/npm/@browser-logos/opera/opera.svg",
  Brave: "https://cdn.jsdelivr.net/npm/@browser-logos/brave/brave.svg",
  Vivaldi: "https://cdn.jsdelivr.net/npm/@browser-logos/vivaldi/vivaldi.svg",
  Arc: "https://cdn.simpleicons.org/arc",
  Yandex: "https://cdn.jsdelivr.net/npm/@browser-logos/yandex/yandex_48x48.png",
  Chromium: "https://cdn.jsdelivr.net/npm/@browser-logos/chromium/chromium.svg",
};

const BROWSER_NAMES = ["Chrome", "Firefox", "Opera", "Brave", "Vivaldi", "Arc", "Yandex", "Chromium"];

const ROW1 = BROWSER_NAMES.slice(0, 4);
const ROW2 = BROWSER_NAMES.slice(4);

export function FeatureBrowsers() {
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-xl p-3">
      <div className="flex flex-col items-center gap-3.5">
        <div className="flex items-center justify-center gap-3 -translate-x-1.5">
          {ROW1.map((name, i) => (
            <span
              key={name}
              className="addfox-fall-icon w-12 h-12 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              style={{ animationDelay: `${i * 0.1}s` }}
              title={name}
            >
              <img
                src={BROWSER_ICONS[name]}
                alt={name}
                className="w-7 h-7 object-contain opacity-95"
              />
            </span>
          ))}
        </div>
        <div className="flex items-center justify-center gap-3 translate-x-1.5">
          {ROW2.map((name, i) => (
            <span
              key={name}
              className="addfox-fall-icon w-12 h-12 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              style={{ animationDelay: `${(i + ROW1.length) * 0.1}s` }}
              title={name}
            >
              <img
                src={BROWSER_ICONS[name]}
                alt={name}
                className="w-7 h-7 object-contain opacity-95"
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const FRAMEWORK_ICONS: Record<string, string> = {
  React: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg",
  Preact: "https://cdn.simpleicons.org/preact/673AB8",
  Vue: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vuejs/vuejs-original.svg",
  Svelte: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/svelte/svelte-original.svg",
  Solid:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1.08em' height='1em' viewBox='256 239 256 239'%3E%3Cdefs%3E%3ClinearGradient id='SVGWXvcOcqs' x1='27.5' x2='152' y1='3' y2='63.5' gradientTransform='translate(249.56 233.12)scale(1.61006)' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='.1' stop-color='%2376b3e1'/%3E%3Cstop offset='.3' stop-color='%23dcf2fd'/%3E%3Cstop offset='1' stop-color='%2376b3e1'/%3E%3C/linearGradient%3E%3ClinearGradient id='SVGtXBLjbrF' x1='95.8' x2='74' y1='32.6' y2='105.2' gradientTransform='translate(249.56 233.12)scale(1.61006)' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%2376b3e1'/%3E%3Cstop offset='.5' stop-color='%234377bb'/%3E%3Cstop offset='1' stop-color='%231f3b77'/%3E%3C/linearGradient%3E%3ClinearGradient id='SVG44i0wdWH' x1='18.4' x2='144.3' y1='64.2' y2='149.8' gradientTransform='translate(249.56 233.12)scale(1.61006)' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%23315aa9'/%3E%3Cstop offset='.5' stop-color='%23518ac8'/%3E%3Cstop offset='1' stop-color='%23315aa9'/%3E%3C/linearGradient%3E%3ClinearGradient id='SVGxEBrkbOG' x1='75.2' x2='24.4' y1='74.5' y2='260.8' gradientTransform='translate(249.56 233.12)scale(1.61006)' gradientUnits='userSpaceOnUse'%3E%3Cstop offset='0' stop-color='%234377bb'/%3E%3Cstop offset='.5' stop-color='%231a336b'/%3E%3Cstop offset='1' stop-color='%231a336b'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath fill='%2376b3e1' d='M512 289.472s-85.333-62.791-151.347-48.301l-4.829 1.61c-9.66 3.221-17.711 8.05-22.542 14.491l-3.219 4.829l-24.152 41.862l41.863 8.051c17.71 11.27 40.251 16.101 61.182 11.27l74.063 14.491z'/%3E%3Cpath fill='url(%23SVGWXvcOcqs)' d='M512 289.472s-85.333-62.791-151.347-48.301l-4.829 1.61c-9.66 3.221-17.711 8.05-22.542 14.491l-3.219 4.829l-24.152 41.862l41.863 8.051c17.71 11.27 40.251 16.101 61.182 11.27l74.063 14.491z' opacity='.3'/%3E%3Cpath fill='%23518ac8' d='m333.282 289.472l-6.439 1.611c-27.371 8.05-35.421 33.811-20.932 56.352c16.101 20.931 49.913 32.201 77.284 24.151l99.824-33.811s-85.334-62.792-149.737-48.303'/%3E%3Cpath fill='url(%23SVGtXBLjbrF)' d='m333.282 289.472l-6.439 1.611c-27.371 8.05-35.421 33.811-20.932 56.352c16.101 20.931 49.913 32.201 77.284 24.151l99.824-33.811s-85.334-62.792-149.737-48.303' opacity='.3'/%3E%3Cpath fill='url(%23SVG44i0wdWH)' d='M465.308 361.925c-18.439-23.036-49.008-32.588-77.283-24.15l-99.823 32.201L256 426.328l180.327 30.592l32.201-57.963c6.441-11.271 4.831-24.15-3.22-37.032'/%3E%3Cpath fill='url(%23SVGxEBrkbOG)' d='M433.106 418.277c-18.439-23.036-49.006-32.588-77.282-24.15L256 426.328s85.333 64.402 151.346 48.303l4.83-1.612c27.371-8.049 37.031-33.81 20.93-54.742'/%3E%3C/svg%3E",
};

const FRAMEWORK_NAMES = ["Vue", "React", "Preact", "Svelte", "Solid"];

const LANG_ICONS: Record<string, string> = {
  TypeScript: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg",
  JavaScript: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg",
};
const LANG_NAMES = ["TypeScript", "JavaScript"];

export function FeatureFrameworks() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-3">
      <div className="flex flex-row items-center justify-center gap-2.5">
        {FRAMEWORK_NAMES.map((name, i) => (
          <span
            key={name}
            title={name}
            className={`w-11 h-11 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${
              i % 2 === 0 ? "-translate-y-1.5" : "translate-y-1.5"
            }`}
          >
            <img
              src={FRAMEWORK_ICONS[name]}
              alt={name}
              className="w-6 h-6 object-contain opacity-95"
            />
          </span>
        ))}
      </div>
      <div className="flex flex-row items-center justify-center gap-2.5">
        {LANG_NAMES.map((name) => (
          <span
            key={name}
            title={name}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] text-[11px] font-medium text-[var(--addfox-home-text)]"
          >
            <img
              src={LANG_ICONS[name]}
              alt={name}
              className="w-4 h-4 object-contain rounded-[2px]"
            />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function FeatureContentUi() {
  return (
    <div className="w-full h-full flex flex-col rounded-md overflow-hidden border border-[var(--addfox-home-border)]">
      <div className="flex items-center gap-1 py-1 px-1.5 border-b border-[var(--addfox-home-border)] shrink-0">
        <span className="w-1 h-1 rounded-full bg-[#ff5f56]" />
        <span className="w-1 h-1 rounded-full bg-[#ffbd2e]" />
        <span className="w-1 h-1 rounded-full bg-[#27c93f]" />
        <span className="text-[0.55rem] text-[var(--addfox-home-muted)] font-mono ml-0.5 truncate flex-1">https://example.com/article</span>
      </div>
      <div className="relative flex-1 min-h-0 p-2 bg-[var(--addfox-home-bg, #fff)]">
        {/* Skeleton: shimmer lines and blocks */}
        <div className="space-y-2 min-h-[100px]" aria-hidden>
          <div className="addfox-skeleton-line addfox-skeleton-line--title rounded" />
          <div className="flex gap-2">
            <div className="addfox-skeleton-line h-8 w-16 rounded shrink-0" />
            <div className="space-y-1 flex-1 min-w-0">
              <div className="addfox-skeleton-line addfox-skeleton-line--short rounded" />
              <div className="addfox-skeleton-line h-2 w-[90%] rounded" />
            </div>
          </div>
          <div className="addfox-skeleton-line h-5 w-full rounded" />
          <div className="addfox-skeleton-line h-5 w-[70%] rounded" />
        </div>
        {/* Translation panel: frosted copper-tinted popover, crisp and legible */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[148px] rounded-lg border border-[var(--addfox-home-border)] shadow-lg backdrop-blur-md overflow-visible"
          style={{ background: "var(--addfox-orange-panel-gradient)" }}
        >
          {/* Pointer */}
          <div className="absolute -left-2.5 -top-2.5" style={{ transform: "rotate(-45deg)" }} aria-hidden>
            <svg width="11" height="13" viewBox="0 0 12 14" fill="none" stroke="var(--addfox-home-text)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
              <path fill="var(--addfox-home-text)" d="M6 0 L12 7 L6 6 L0 7 Z" />
              <line x1="6" y1="6" x2="6" y2="14" />
            </svg>
          </div>
          <div className="px-2 py-1 border-b border-[var(--addfox-home-border)] flex items-center justify-between text-[10px] font-semibold text-[var(--addfox-home-text)]">
            <span>Translate</span>
            <span className="text-[9px] font-mono text-[var(--addfox-home-muted)]">Shadow DOM</span>
          </div>
          <div className="px-2 py-1.5 space-y-1">
            <div className="text-[9px] text-[var(--addfox-home-muted)]">Selected text...</div>
            <div className="text-[10.5px] font-medium text-[var(--addfox-home-text)] leading-snug">Translated result</div>
          </div>
          <div className="px-2 py-1 flex items-center justify-between gap-1.5 border-t border-[var(--addfox-home-border)]">
            <span className="text-[9px] px-1.5 py-0.5 rounded border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)]/70 text-[var(--addfox-home-text)]">Copy</span>
            <span className="text-[9px] font-mono text-[var(--addfox-home-muted)]">EN → ZH</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Hero-style orange gradient for charts (works in light/dark) */
const CHART_GRADIENT_ID_BAR = "addfox-chart-orange-bar";
const CHART_GRADIENT_ID_PIE = "addfox-chart-orange-pie";

function BarChartMini() {
  const bars = [
    { w: 12, h: 28, y: 24 },
    { w: 12, h: 18, y: 34 },
    { w: 12, h: 32, y: 20 },
    { w: 12, h: 14, y: 38 },
    { w: 12, h: 22, y: 30 },
  ];
  return (
    <svg viewBox="0 0 80 56" className="w-full h-full" fill="none">
      <defs>
        <linearGradient id={CHART_GRADIENT_ID_BAR} x1="0" y1="1" x2="0" y2="0" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="var(--addfox-chart-gray-start)" />
          <stop offset="0.3" stopColor="var(--addfox-chart-gray-mid)" />
          <stop offset="0.6" stopColor="#e6762d" />
          <stop offset="1" stopColor="#e68637" />
        </linearGradient>
      </defs>
      {bars.map((b, i) => (
        <rect
          key={i}
          x={8 + i * 14}
          y={b.y}
          width={b.w}
          height={b.h}
          rx="3"
          ry="3"
          fill="none"
          stroke={`url(#${CHART_GRADIENT_ID_BAR})`}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

function PieChartMini() {
  const r = 20;
  const cx = 28;
  const cy = 28;
  const segments = [
    { pct: 0.35 },
    { pct: 0.25 },
    { pct: 0.2 },
    { pct: 0.12 },
    { pct: 0.08 },
  ];
  let start = 0;
  const paths = segments.map((s, i) => {
    const angle = s.pct * 360;
    const end = start + angle;
    const x1 = cx + r * Math.cos((start * Math.PI) / 180);
    const y1 = cy + r * Math.sin((start * Math.PI) / 180);
    const x2 = cx + r * Math.cos((end * Math.PI) / 180);
    const y2 = cy + r * Math.sin((end * Math.PI) / 180);
    const large = angle > 180 ? 1 : 0;
    const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
    start = end;
    return (
      <path
        key={i}
        d={d}
        fill="none"
        stroke={`url(#${CHART_GRADIENT_ID_PIE})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    );
  });
  return (
    <svg viewBox="0 0 56 56" className="w-full h-full" fill="none">
      <defs>
        <linearGradient id={CHART_GRADIENT_ID_PIE} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="var(--addfox-chart-gray-start)" />
          <stop offset="0.3" stopColor="var(--addfox-chart-gray-mid)" />
          <stop offset="0.6" stopColor="#e6762d" />
          <stop offset="1" stopColor="#e68637" />
        </linearGradient>
      </defs>
      {paths}
    </svg>
  );
}

export function FeatureBundleAnalysis() {
  return (
    <div className="w-full h-full flex items-stretch justify-center gap-2 p-2">
      <div className="flex-1 min-w-0 rounded border border-[var(--addfox-home-border)] p-1 flex items-center justify-center bg-transparent">
        <BarChartMini />
      </div>
      <div className="flex-1 min-w-0 rounded border border-[var(--addfox-home-border)] p-1 flex items-center justify-center bg-transparent">
        <PieChartMini />
      </div>
    </div>
  );
}

const ZIP_FILE_LABELS = [".json", ".js", ".css", ".html", ".png"];

const ZIP_RECT_W = 50;
const ZIP_RECT_H = 30;
const ZIP_RECT_GAP = 10;
const ZIP_VIEW_W = 320;
const ZIP_VIEW_H = 220;

function zipRectX(index: number) {
  const totalWidth = ZIP_FILE_LABELS.length * ZIP_RECT_W + (ZIP_FILE_LABELS.length - 1) * ZIP_RECT_GAP;
  const startX = (ZIP_VIEW_W - totalWidth) / 2;
  return startX + index * (ZIP_RECT_W + ZIP_RECT_GAP);
}

export function FeatureZip() {
  const rectY = 14;
  const rectCenterY = rectY + ZIP_RECT_H / 2;
  const rectBottomY = rectY + ZIP_RECT_H;
  const zipCenterX = ZIP_VIEW_W / 2;
  const zipTopY = 130;
  const zipIconW = 72;
  const zipIconH = 84;
  const zipLeft = zipCenterX - zipIconW / 2;
  const zipTop = zipTopY;

  const curveControlOffset = 28;

  return (
    <div className="w-full h-full flex items-center justify-center p-2">
      <svg
        viewBox={`0 0 ${ZIP_VIEW_W} ${ZIP_VIEW_H}`}
        className="w-full h-full max-h-full object-contain"
        fill="none"
        stroke="var(--addfox-home-border)"
        strokeWidth="1"
        aria-hidden
      >
        <defs>
          <linearGradient id="addfox-zip-line-gradient" x1="0" y1="1" x2="0" y2="0" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="var(--addfox-home-muted)" />
            <stop offset="0.3" stopColor="var(--rp-c-brand, #f97316)" />
            <stop offset="0.7" stopColor="var(--rp-c-brand, #f97316)" />
            <stop offset="1" stopColor="var(--addfox-home-muted)" />
          </linearGradient>
        </defs>
        {/* File type rectangles: fill only, no stroke */}
        {ZIP_FILE_LABELS.map((label, i) => (
          <g key={label}>
            <rect
              x={zipRectX(i)}
              y={rectY}
              width={ZIP_RECT_W}
              height={ZIP_RECT_H}
              rx="7"
              ry="7"
              fill="var(--addfox-home-block-bg)"
              stroke="var(--addfox-home-border)"
              strokeWidth="1"
            />
            <text
              x={zipRectX(i) + ZIP_RECT_W / 2}
              y={rectCenterY + 4}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="600"
              fill="var(--addfox-home-text)"
              stroke="none"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {label}
            </text>
          </g>
        ))}
        {/* Zip file icon (larger) */}
        <g transform={`translate(${zipLeft}, ${zipTop}) scale(${zipIconW / 48}, ${zipIconH / 56})`}>
          <path
            d="M8 4h20l12 12v36H8V4z"
            fill="none"
            stroke="var(--addfox-home-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M28 4v12h12"
            fill="none"
            stroke="var(--addfox-home-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 22h20M14 28h20M14 34h20M14 40h14"
            fill="none"
            stroke="var(--addfox-home-muted)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x={24}
            y={52}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill="var(--rp-c-brand, #f97316)"
            stroke="none"
            fontFamily="system-ui, sans-serif"
          >
            .zip
          </text>
        </g>
        {/* Curved connecting lines drawn on top so every line is visible (including center .css) */}
        {ZIP_FILE_LABELS.map((_, i) => {
          const cx = zipRectX(i) + ZIP_RECT_W / 2;
          const ctrlX = cx + (zipCenterX - cx) * 0.5;
          const ctrlY = rectBottomY + curveControlOffset;
          const d = `M ${cx} ${rectBottomY} Q ${ctrlX} ${ctrlY} ${zipCenterX} ${zipTopY}`;
          return <path key={i} d={d} className="addfox-zip-flow-gradient" />;
        })}
      </svg>
    </div>
  );
}

export function FeatureAiMetadataTerminal() {
  // File card dimensions - doubled width
  const FILE_CARD_WIDTH = 100;
  const FILE_CARD_HEIGHT = 44;
  const FILE_ICON_SIZE = 22;
  const FILE_ICON_X = 12;
  const FILE_ICON_Y = 11;
  const TEXT_X = 42;
  const TEXT_Y = 28;
  
  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <svg viewBox="0 0 340 240" className="w-full h-full" fill="none">
        <defs>
          {/* Gradient for connection lines */}
          <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--addfox-home-muted)" />
            <stop offset="50%" stopColor="var(--rp-c-brand, #f97316)" />
            <stop offset="100%" stopColor="var(--rp-c-brand, #f97316)" />
          </linearGradient>
          {/* Filter for glow effect */}
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Connection lines - Bezier curves from files to robot */}
        {/* Line from llms.txt (top left) to robot */}
        <path
          d={`M ${15 + FILE_CARD_WIDTH + 10} ${35 + FILE_CARD_HEIGHT/2} Q 160 57 220 85`}
          stroke="url(#line-gradient)"
          strokeWidth="2.5"
          fill="none"
          className="addfox-flow-line"
          style={{ animationDelay: "0s" }}
        />
        {/* Line from meta.md (middle left) to robot */}
        <path
          d={`M ${15 + FILE_CARD_WIDTH + 10} ${100 + FILE_CARD_HEIGHT/2} Q 150 122 220 105`}
          stroke="url(#line-gradient)"
          strokeWidth="2.5"
          fill="none"
          className="addfox-flow-line"
          style={{ animationDelay: "0.3s" }}
        />
        {/* Line from error.md (bottom left) to robot */}
        <path
          d={`M ${15 + FILE_CARD_WIDTH + 10} ${165 + FILE_CARD_HEIGHT/2} Q 160 187 220 125`}
          stroke="url(#line-gradient)"
          strokeWidth="2.5"
          fill="none"
          className="addfox-flow-line"
          style={{ animationDelay: "0.6s" }}
        />

        {/* File: llms.txt */}
        <g transform="translate(15, 33)">
          <rect
            x="0"
            y="0"
            width={FILE_CARD_WIDTH}
            height={FILE_CARD_HEIGHT}
            rx="10"
            fill="var(--addfox-home-block-bg, #ffffff)"
            stroke="var(--addfox-home-border, #e5e7eb)"
            strokeWidth="1.5"
          />
          {/* File icon */}
          <rect x={FILE_ICON_X} y={FILE_ICON_Y} width={FILE_ICON_SIZE} height={FILE_ICON_SIZE} rx="5" fill="var(--rp-c-brand, #C85A1E)" />
          <text x={FILE_ICON_X + 6} y={FILE_ICON_Y + 15} fontSize="10" fill="white" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif">AI</text>
          {/* Filename - using system font with better weight */}
          <text x={TEXT_X} y={TEXT_Y} fontSize="13" fill="var(--addfox-home-text, #1a1a1a)" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" fontWeight="500" letterSpacing="-0.3">
            llms.txt
          </text>
        </g>

        {/* File: meta.md */}
        <g transform="translate(15, 98)">
          <rect
            x="0"
            y="0"
            width={FILE_CARD_WIDTH}
            height={FILE_CARD_HEIGHT}
            rx="10"
            fill="var(--addfox-home-block-bg, #ffffff)"
            stroke="var(--addfox-home-border, #e5e7eb)"
            strokeWidth="1.5"
          />
          {/* File icon */}
          <rect x={FILE_ICON_X} y={FILE_ICON_Y} width={FILE_ICON_SIZE} height={FILE_ICON_SIZE} rx="4" fill="#3b82f6" />
          <text x={FILE_ICON_X + 7} y={FILE_ICON_Y + 16} fontSize="11" fill="white" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif">M</text>
          {/* Filename */}
          <text x={TEXT_X} y={TEXT_Y} fontSize="13" fill="var(--addfox-home-text, #1a1a1a)" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" fontWeight="500" letterSpacing="-0.3">
            meta.md
          </text>
        </g>

        {/* File: error.md */}
        <g transform="translate(15, 163)">
          <rect
            x="0"
            y="0"
            width={FILE_CARD_WIDTH}
            height={FILE_CARD_HEIGHT}
            rx="10"
            fill="var(--addfox-home-block-bg, #ffffff)"
            stroke="var(--addfox-home-border, #e5e7eb)"
            strokeWidth="1.5"
          />
          {/* File icon */}
          <rect x={FILE_ICON_X} y={FILE_ICON_Y} width={FILE_ICON_SIZE} height={FILE_ICON_SIZE} rx="4" fill="#dc2626" />
          <text x={FILE_ICON_X + 8} y={FILE_ICON_Y + 16} fontSize="12" fill="white" fontWeight="700" fontFamily="system-ui, -apple-system, sans-serif">!</text>
          {/* Filename */}
          <text x={TEXT_X} y={TEXT_Y} fontSize="13" fill="var(--addfox-home-text, #1a1a1a)" fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" fontWeight="500" letterSpacing="-0.3">
            error.md
          </text>
        </g>

        {/* AI Robot Head Only */}
        <g transform="translate(220, 70)">
          {/* Head shape - rounded square */}
          <rect
            x="0"
            y="10"
            width="70"
            height="60"
            rx="18"
            fill="var(--addfox-home-block-bg, #ffffff)"
            stroke="var(--rp-c-brand, #f97316)"
            strokeWidth="2.5"
            filter="url(#glow)"
          />
          {/* Face screen */}
          <rect
            x="8"
            y="20"
            width="54"
            height="40"
            rx="10"
            fill="#141413"
          />
          {/* Left eye */}
          <circle cx="24" cy="36" r="4.5" fill="var(--rp-c-brand-lighter, #EA9563)">
            <animate attributeName="opacity" values="1;0.55;1" dur="2.5s" repeatCount="indefinite" />
          </circle>
          {/* Right eye */}
          <circle cx="46" cy="36" r="4.5" fill="var(--rp-c-brand-lighter, #EA9563)">
            <animate attributeName="opacity" values="1;0.55;1" dur="2.5s" repeatCount="indefinite" />
          </circle>
          {/* Smile */}
          <path
            d="M 28 48 Q 35 51.5 42 48"
            stroke="var(--rp-c-brand-lighter, #EA9563)"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Antenna base */}
          <rect x="28" y="0" width="14" height="12" rx="3" fill="var(--rp-c-brand, #f97316)" />
          {/* Antenna stick */}
          <line x1="35" y1="0" x2="35" y2="-12" stroke="var(--rp-c-brand, #f97316)" strokeWidth="3" />
          {/* Antenna ball with pulse */}
          <circle cx="35" cy="-14" r="6" fill="var(--rp-c-brand, #f97316)">
            <animate attributeName="r" values="5;8;5" dur="1.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0.7;1" dur="1.5s" repeatCount="indefinite" />
          </circle>
          {/* Label */}
          <text x="35" y="90" fontSize="12" fill="var(--addfox-home-text, #1a1a1a)" textAnchor="middle" fontWeight="600">
            AI Agent
          </text>
        </g>
      </svg>
    </div>
  );
}

export function FeatureAiTerminal() {
  const errRed = "text-[#dc2626] dark:text-[#f87171]";
  const lines = [
    "--- BEGIN AI PROMPT ---",
    "You are a frontend and browser extension development expert, proficient with the Addfox framework.",
    "This is an Addfox-based browser extension runtime error (MV3).",
    "",
    "Before proposing fixes:",
    "1) Read `.addfox/llms.txt` first.",
    "2) Apply the `addfox-debugging` skills to analyze this report (and `.addfox/error.md` / `.addfox/meta.md` if available).",
    "--- END AI PROMPT ---",
    "--- Addfox extension error ---",
    "bundler: rsbuild",
    "front-end-framework: React",
    "entry: content",
    "type: error",
    "time: 2026/3/21 20:58:51",
    "message: fff is not defined",
    "location: chrome-extension://fbnnalickbkocmeokpogajmocmcejemg/content/index.js:2966:1",
    "stack:",
    "ReferenceError: fff is not defined",
    "    at ./app/content/index.ts (chrome-extension://fbnnalickbkocmeokpogajmocmcejemg/content/index.js:1635:45)",
    "    at __webpack_require__ (chrome-extension://fbnnalickbkocmeokpogajmocmcejemg/content/index.js:2962:29)",
    "    at chrome-extension://fbnnalickbkocmeokpogajmocmcejemg/content/index.js:4125:27",
    "    at chrome-extension://fbnnalickbkocmeokpogajmocmcejemg/content/index.js:4126:3",
    "---------------------------",
  ];
  return (
    <div className="addfox-term-glass w-full rounded-md overflow-hidden border border-[var(--addfox-term-border)] h-full min-h-0 flex flex-col">
      <TerminalChrome />
      <div className="p-2 pl-3 font-mono text-[0.65rem] leading-relaxed flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="shrink-0">
          <div className={termLine.prompt}>$ addfox dev --debug</div>
          <div className={`mt-1 ${errRed} flex items-center gap-1 flex-wrap`}>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#f47067] text-black font-semibold"> error </span>
          </div>
        </div>
        <div className="relative mt-1 flex-1 min-h-0 overflow-hidden isolate addfox-scroll-fade-y">
          <div className="addfox-ai-error-scroll">
            {[0, 1].map((copy) => (
              <div key={copy} className="addfox-ai-error-scroll-block">
                {lines.map((line, idx) => (
                  <div key={`${copy}-${idx}`} className={`${errRed} break-all whitespace-pre-wrap`}>
                    {line}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Local MCP Server live tool-call animation (Agent <-> Addfox MCP <-> Extension). */
export function FeatureMcpFlow() {
  const calls = [
    { tool: "get_session", res: "ready · 0.48s · build #12" },
    { tool: "query_events", res: "0 errors · seq > 42" },
    { tool: "inspect_extension", res: "MV3 · storage & DOM ok" },
    { tool: "control_extension", res: "ACK · reloaded" },
  ];
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const id = setInterval(() => setActive((i) => (i + 1) % calls.length), 2000);
    return () => clearInterval(id);
  }, []);

  const current = calls[active] ?? calls[0];

  return (
    <div className="w-full h-full flex flex-col justify-between p-4 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)]/80 font-mono text-xs">
      {/* Top visual topology */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="px-2.5 py-1.5 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] text-[11px] font-medium text-[var(--addfox-home-text)] shrink-0">
          AI Agent
        </div>
        <div className="flex-1 flex items-center justify-center relative">
          <div className="h-[1px] w-full bg-[var(--addfox-home-border)]" />
          <span className="absolute px-1.5 py-0.5 rounded bg-[var(--addfox-term-bg)] text-[10px] text-[var(--rp-c-brand)]">
            POST /mcp
          </span>
        </div>
        <div className="px-2.5 py-1.5 rounded-lg border border-[rgba(200,90,30,0.22)] dark:border-[rgba(217,107,43,0.26)] bg-[var(--rp-c-brand-tint)] text-[11px] font-medium text-[var(--addfox-home-text)] shrink-0 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Addfox MCP
        </div>
      </div>

      {/* Tool list with active highlight */}
      <div className="flex flex-col gap-1.5 my-2.5">
        {calls.map((c, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={c.tool}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border transition-all duration-300 ${
                isCurrent
                  ? "border-[rgba(200,90,30,0.22)] dark:border-[rgba(217,107,43,0.26)] bg-[var(--addfox-home-block-bg)] text-[var(--addfox-home-text)]"
                  : "border-transparent bg-transparent text-[var(--addfox-home-muted)]/75"
              }`}
            >
              <span className="truncate text-[11px]">{c.tool}()</span>
              <span
                className={`text-[10px] shrink-0 transition-opacity duration-300 ${
                  isCurrent ? "opacity-100 text-emerald-600 dark:text-emerald-400" : "opacity-0"
                }`}
              >
                200 OK
              </span>
            </div>
          );
        })}
      </div>

      {/* Live response strip */}
      <div className="px-2.5 py-1.5 rounded-md bg-[var(--addfox-home-block-bg)] border border-[var(--addfox-home-border)] flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[var(--addfox-home-muted)] shrink-0">127.0.0.1:23334</span>
        <span className="text-emerald-600 dark:text-emerald-400 truncate">{current.res}</span>
      </div>
    </div>
  );
}

/** Zero-boilerplate app/ entry discovery to output mapping animation. */
export function FeatureEntryDiscovery() {
  const rows = [
    { src: "app/popup/index.tsx", out: "popup.html" },
    { src: "app/background/index.ts", out: "background.js" },
    { src: "app/content/index.tsx", out: "content.js" },
  ];
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const id = setInterval(() => setActive((i) => (i + 1) % rows.length), 1700);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="w-full h-full flex flex-col justify-center gap-2 p-3 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)]/80 font-mono text-[10.5px]">
      {rows.map((r, i) => {
        const isCurrent = i === active;
        return (
          <div
            key={r.src}
            className={`grid grid-cols-[1fr_auto_auto] items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all duration-300 ${
              isCurrent
                ? "border-[rgba(200,90,30,0.2)] dark:border-[rgba(217,107,43,0.24)] bg-[var(--addfox-home-block-bg)]"
                : "border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)]/45 opacity-75"
            }`}
          >
            <span className="text-[var(--addfox-home-text)] truncate">{r.src}</span>
            <span className={`shrink-0 transition-colors ${isCurrent ? "text-[var(--rp-c-brand)]" : "text-[var(--addfox-home-muted)]"}`}>
              →
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 shrink-0">{r.out}</span>
          </div>
        );
      })}
      <div className="text-[10px] text-[var(--addfox-home-muted)] text-center pt-0.5 truncate">
        Auto-wired into manifest.json
      </div>
    </div>
  );
}

/** Persistent buildCache (Rspack 2.3 newCache) + isolated browser profile animation. */
export function FeatureCacheProfile() {
  const [warm, setWarm] = React.useState(false);

  React.useEffect(() => {
    const id = setInterval(() => setWarm((w) => !w), 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="w-full h-full flex flex-col justify-center gap-3 p-3.5 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)]/80 font-mono text-[11px]">
      {/* Build cache row */}
      <div className="p-2.5 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)]">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[var(--addfox-home-text)] font-medium">buildCache · newCache</span>
          <span className={`text-[10px] font-semibold transition-colors ${warm ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--rp-c-brand)]"}`}>
            {warm ? "warm hit · 0.08s" : "cold build · 0.48s"}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--addfox-term-bg)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              warm ? "w-[18%] bg-emerald-500" : "w-[82%] bg-[var(--rp-c-brand)]"
            }`}
          />
        </div>
      </div>

      {/* Browser profile row */}
      <div className="p-2.5 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[var(--addfox-home-text)] font-medium truncate">keepBrowserProfile</div>
          <div className="text-[10px] text-[var(--addfox-home-muted)] truncate">
            {warm ? "cookies & login preserved" : "clean profile on each run"}
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-md text-[10px] border transition-all duration-300 shrink-0 ${
            warm
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)] text-[var(--addfox-home-muted)]"
          }`}
        >
          {warm ? "true" : "false"}
        </span>
      </div>
    </div>
  );
}

/** Single addfox.config.ts unifying manifest, plugins, browser, cache, and test. */
export function FeatureSingleConfig() {
  const fields = [
    { key: "manifest", val: "{ chromium, firefox }", cmd: "addfox build" },
    { key: "plugins", val: "[pluginReact()]", cmd: "addfox dev" },
    { key: "browser", val: "{ chrome, firefox }", cmd: "addfox dev -b edge" },
    { key: "test", val: "{ testEnvironment }", cmd: "addfox test" },
  ];
  const [active, setActive] = React.useState(0);

  React.useEffect(() => {
    const id = setInterval(() => setActive((i) => (i + 1) % fields.length), 1700);
    return () => clearInterval(id);
  }, []);

  const current = fields[active] ?? fields[0];

  return (
    <div className="w-full h-full flex flex-col justify-between p-3 rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)]/80 font-mono text-[10.5px]">
      <div className="text-[10px] text-[var(--addfox-home-muted)]">addfox.config.ts</div>
      <div className="flex flex-col gap-0.5 flex-1 justify-center my-1">
        {fields.map((f, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={f.key}
              className={`flex items-center gap-1.5 px-2 py-1 rounded transition-all duration-300 ${
                isCurrent
                  ? "bg-[var(--addfox-home-block-bg)] border border-[rgba(200,90,30,0.2)] dark:border-[rgba(217,107,43,0.24)] text-[var(--addfox-home-text)]"
                  : "border border-transparent text-[var(--addfox-home-muted)]/80"
              }`}
            >
              <span className={`shrink-0 ${isCurrent ? "text-[var(--rp-c-brand)]" : ""}`}>{f.key}:</span>
              <span className="truncate">{f.val}</span>
            </div>
          );
        })}
      </div>
      <div className="pt-1.5 border-t border-[var(--addfox-home-border)] flex items-center justify-between gap-2 text-[10px]">
        <span className="text-[var(--addfox-home-muted)] shrink-0">CLI</span>
        <span className="text-emerald-600 dark:text-emerald-400 truncate">$ {current.cmd}</span>
      </div>
    </div>
  );
}
