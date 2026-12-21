import React from "react";
import { useLang } from "@rspress/core/runtime";

type ScenarioKind = "popup" | "console";

interface PromptScenario {
  kind: ScenarioKind;
  prompt: { en: string; zh: string };
  skill: string;
}

const SCENARIOS: PromptScenario[] = [
  {
    kind: "popup",
    prompt: {
      en: "Build an Addfox extension with a React popup and Shadow DOM text translation.",
      zh: "用 Addfox 做一个带 React 弹窗和 Shadow DOM 划词翻译的扩展。",
    },
    skill: "@addfox-best-practices",
  },
  {
    kind: "console",
    prompt: {
      en: "The background script is throwing errors. Fix them and reload the extension.",
      zh: "扩展后台脚本报错了，帮我修复并重新加载扩展。",
    },
    skill: "@addfox-debugging",
  },
];

type Locale = "en" | "zh";

const SLIDE_HEIGHT = 252;
const SLIDE_GAP = 24;
const SLIDE_STEP = SLIDE_HEIGHT + SLIDE_GAP;

/** Default resting 3D tilt (left-leaning perspective, matching hover-left posture). */
const DEFAULT_TILT = { rx: 4, ry: -9 };

function FoxIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L8 8H5L7 13L12 20L17 13L19 8H16L12 3Z"
        fill="#D96B2B"
        stroke="#D96B2B"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 6L10 8H14L12 6Z" fill="#E8874B" />
      <circle cx="9.5" cy="11" r="1.2" fill="white" />
      <circle cx="14.5" cy="11" r="1.2" fill="white" />
      <circle cx="12" cy="14" r="0.8" fill="#6E2B0E" />
    </svg>
  );
}

function CursorArrow({
  style,
  pressing,
}: {
  style: React.CSSProperties;
  pressing?: boolean;
}) {
  return (
    <div
      className="absolute pointer-events-none z-50"
      style={{
        ...style,
        transform: `${style.transform ?? ""} ${pressing ? "scale(0.82)" : "scale(1)"}`.trim(),
      }}
    >
      <svg
        width="19"
        height="19"
        viewBox="0 0 24 24"
        fill="none"
        style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.3))" }}
        aria-hidden="true"
      >
        <path
          d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87a.5.5 0 0 0 .35-.85L6.35 2.85a.5.5 0 0 0-.85.35Z"
          fill="white"
          stroke="#141413"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function ChromeToolbar({ url, iconActive }: { url: string; iconActive?: boolean }) {
  return (
    <div className="flex items-center gap-2 py-2 px-3 bg-[var(--addfox-term-bar-bg)] border-b border-[var(--addfox-home-border)] shrink-0">
      <div className="flex gap-1.5 shrink-0">
        <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
      </div>
      <div className="flex-1 min-w-0 text-[0.68rem] text-[var(--addfox-term-prompt)] font-mono whitespace-nowrap overflow-hidden text-ellipsis px-2 py-0.5 rounded-md bg-[var(--addfox-home-block-bg)]/75 border border-[var(--addfox-home-border)]">
        {url}
      </div>
      <div
        className={`w-6 h-6 flex items-center justify-center rounded-md shrink-0 transition-colors duration-200 ${
          iconActive
            ? "bg-[var(--rp-c-brand-tint)] ring-1 ring-[var(--rp-c-brand)]/35"
            : "bg-[var(--addfox-home-block-bg)]/60"
        }`}
      >
        <FoxIcon size={17} />
      </div>
    </div>
  );
}

/** Scenario 1: webpage with selected text + Shadow DOM tooltip, and the React extension popup opening from the toolbar. */
function PopupScene({ locale }: { locale: Locale }) {
  const [popupOpen, setPopupOpen] = React.useState(false);
  const [cursorStep, setCursorStep] = React.useState(0);

  React.useEffect(() => {
    const timers = [
      window.setTimeout(() => setCursorStep(1), 420),
      window.setTimeout(() => setCursorStep(2), 980),
      window.setTimeout(() => setPopupOpen(true), 1120),
      window.setTimeout(() => setCursorStep(3), 1350),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="relative w-full sm:w-[468px] h-[252px] rounded-2xl overflow-hidden flex flex-col bg-[var(--addfox-term-bg)] border border-[var(--addfox-home-border)] shadow-[0_20px_50px_rgba(0,0,0,0.10)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
      <ChromeToolbar url="https://example.com/docs/getting-started" iconActive={popupOpen} />

      <div className="flex-1 min-h-0 relative px-4 py-3.5 bg-[var(--addfox-home-block-bg)]">
        <div className="w-[46%] space-y-2.5 pt-0.5">
          <div className="h-3 w-3/5 rounded-md bg-[var(--addfox-home-text)]/15 mb-3" />
          <div className="h-1.5 w-full rounded-full bg-[var(--addfox-home-border)]" />
          <div className="h-1.5 w-11/12 rounded-full bg-[var(--addfox-home-border)]" />
          <div className="h-4 w-[98%] rounded bg-[#cfe4fc]/70 dark:bg-[#1d3a5f]/70 flex items-center px-1">
            <div className="h-1.5 w-11/12 rounded-full bg-[#8ab4f8] dark:bg-[#5b8fd6]" />
          </div>
          <div className="h-1.5 w-4/5 rounded-full bg-[var(--addfox-home-border)]" />
          <div className="h-1.5 w-3/5 rounded-full bg-[var(--addfox-home-border)]" />
        </div>

        {/* Shadow DOM selection tooltip */}
        <div
          className={`absolute left-4 top-[108px] flex items-center gap-1.5 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg-glass)] backdrop-blur-md px-2 py-1 shadow-md transition-all duration-300 ${
            popupOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
          }`}
        >
          <FoxIcon size={12} />
          <span className="text-[9.5px] text-[var(--addfox-home-text)] whitespace-nowrap">
            {locale === "zh" ? "Shadow DOM 划词翻译" : "Shadow DOM translate"}
          </span>
        </div>

        {/* Extension React Popup (solid opaque surface anchored to toolbar icon) */}
        <div
          className={`absolute top-1 right-3 w-[214px] rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] shadow-[0_12px_32px_rgba(0,0,0,0.14)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] overflow-hidden origin-top-right transition-all duration-300 ease-out ${
            popupOpen
              ? "opacity-100 scale-100 translate-y-0"
              : "opacity-0 scale-95 -translate-y-2"
          }`}
        >
          <div className="px-3 py-2 border-b border-[var(--addfox-home-border)] flex items-center justify-between bg-[var(--addfox-home-block-bg)]">
            <div className="flex items-center gap-1.5">
              <FoxIcon size={13} />
              <span className="text-[11px] font-semibold text-[var(--addfox-home-text)]">
                {locale === "zh" ? "划词翻译" : "Translate"}
              </span>
            </div>
            <span className="flex items-center gap-1 text-[9px] text-[var(--addfox-term-done)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--addfox-term-done)]" />
              React
            </span>
          </div>
          <div className="px-3 py-2 space-y-2">
            <div className="flex items-center gap-1 text-[9px] font-mono text-[var(--addfox-home-muted)]">
              <span className="px-1.5 py-0.5 rounded bg-[var(--addfox-home-block-bg)] border border-[var(--addfox-home-border)]">Auto</span>
              <span>→</span>
              <span className="px-1.5 py-0.5 rounded bg-[var(--rp-c-brand-tint)] text-[var(--rp-c-brand)]">
                {locale === "zh" ? "中文" : "English"}
              </span>
            </div>
            <div className="text-[10.5px] leading-snug text-[var(--addfox-home-muted)] border-l-2 border-[var(--addfox-home-border)] pl-2">
              Fast &amp; Agent-Ready
            </div>
            <div className="text-[10.5px] leading-snug font-medium text-[var(--addfox-home-text)] border-l-2 border-[var(--rp-c-brand)] pl-2">
              {locale === "zh" ? "极速构建，Agent 友好" : "Fast & Agent-Ready"}
            </div>
          </div>
          <div className="px-3 py-1.5 border-t border-[var(--addfox-home-border)] text-[9px] text-[var(--addfox-home-muted)] flex items-center justify-between">
            <span>app/popup/index.tsx</span>
            <span>⌘K</span>
          </div>
        </div>
      </div>

      <CursorArrow
        pressing={cursorStep === 2}
        style={{
          right: cursorStep === 0 ? "96px" : "14px",
          top: cursorStep === 0 ? "130px" : "10px",
          opacity: cursorStep === 3 ? 0 : 1,
          transition: "all 0.55s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}

/** Scenario 2: Chrome DevTools Console for the MV3 background service worker; MCP reload clears errors. */
function ConsoleScene({ locale }: { locale: Locale }) {
  const [step, setStep] = React.useState<"errors" | "reloading" | "clean">("errors");

  React.useEffect(() => {
    const timers = [
      window.setTimeout(() => setStep("reloading"), 1350),
      window.setTimeout(() => setStep("clean"), 1950),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const hasErrors = step === "errors";

  return (
    <div className="relative w-full sm:w-[468px] h-[252px] rounded-2xl overflow-hidden flex flex-col bg-[var(--addfox-term-bg)] border border-[var(--addfox-home-border)] shadow-[0_20px_50px_rgba(0,0,0,0.10)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
      {/* DevTools tab strip (Chrome style) */}
      <div className="flex items-stretch justify-between px-2.5 bg-[#eceef1] dark:bg-[#202124] border-b border-[var(--addfox-home-border)] shrink-0 h-8">
        <div className="flex items-stretch gap-3.5 pl-1">
          {["Elements", "Console", "Sources", "Network"].map((tab) => {
            const active = tab === "Console";
            return (
              <div
                key={tab}
                className={`relative flex items-center text-[10px] font-sans select-none ${
                  active
                    ? "text-[#1a73e8] dark:text-[#8ab4f8] font-medium"
                    : "text-[#5f6368] dark:text-[#9aa0a6]"
                }`}
              >
                {tab}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-t bg-[#1a73e8] dark:bg-[#8ab4f8]" />
                )}
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-2 text-[#5f6368] dark:text-[#9aa0a6] pr-1">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
          </svg>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </div>
      </div>

      {/* DevTools console toolbar */}
      <div className="flex items-center gap-2 px-2.5 h-7 bg-[#f8f9fa] dark:bg-[#292a2d] border-b border-[var(--addfox-home-border)] shrink-0 text-[9.5px] text-[#5f6368] dark:text-[#9aa0a6]">
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={step === "reloading" ? "text-[#1a73e8] dark:text-[#8ab4f8] animate-spin" : ""}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="m9 9 6 6M15 9l-6 6" />
        </svg>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z" />
        </svg>
        <div className="px-1.5 py-px rounded border border-[#dadce0] dark:border-[#3c4043] bg-white dark:bg-[#202124] text-[#80868b]">
          Filter
        </div>
        <span>All levels ▾</span>
        <label className="flex items-center gap-1 cursor-default">
          <span className="w-2.5 h-2.5 rounded-[2px] border border-[#1a73e8] bg-[#1a73e8] inline-flex items-center justify-center text-white text-[7px]">✓</span>
          Preserve log
        </label>
        <div className="ml-auto flex items-center gap-1.5 font-mono">
          {hasErrors ? (
            <span className="inline-flex items-center gap-1 text-[#d93025] dark:text-[#f28b82]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d93025] dark:bg-[#f28b82]" />2
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#137333] dark:text-[#81c995]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#137333] dark:bg-[#81c995]" />0
            </span>
          )}
        </div>
      </div>

      {/* DevTools console output */}
      <div className="flex-1 min-h-0 bg-white dark:bg-[#1e1f20] font-mono text-[10px] leading-[1.65] overflow-hidden">
        {step === "errors" && (
          <>
            <div className="flex items-start gap-1.5 px-2.5 py-1 bg-[#fdf3f2] dark:bg-[#3b1d1d] border-b border-[#f6d7d4] dark:border-[#4d2626] text-[#a50e0e] dark:text-[#f28b82]">
              <svg width="11" height="11" viewBox="0 0 24 24" className="mt-[2px] shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59Z" />
              </svg>
              <span className="flex-1 min-w-0 break-all">
                Uncaught TypeError: Cannot read properties of undefined (reading &apos;onMessage&apos;)
              </span>
              <span className="ml-auto pl-2 shrink-0 text-[#8b2500] dark:text-[#e8a59f] underline decoration-dotted">background.js:14</span>
            </div>
            <div className="flex items-start gap-1.5 px-2.5 py-1 bg-[#fdf3f2] dark:bg-[#3b1d1d] border-b border-[#f6d7d4] dark:border-[#4d2626] text-[#a50e0e] dark:text-[#f28b82]">
              <svg width="11" height="11" viewBox="0 0 24 24" className="mt-[2px] shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59Z" />
              </svg>
              <span className="flex-1 min-w-0 break-all">
                Uncaught (in promise) Error: Could not establish connection. Receiving end does not exist.
              </span>
              <span className="ml-auto pl-2 shrink-0 text-[#8b2500] dark:text-[#e8a59f] underline decoration-dotted">background.js:32</span>
            </div>
            <div className="px-2.5 py-1 text-[#5f6368] dark:text-[#9aa0a6] truncate">
              {locale === "zh" ? "[addfox] query_events: 捕获 2 条错误 (seq 41, 42)" : "[addfox] query_events: 2 errors captured (seq 41, 42)"}
            </div>
          </>
        )}

        {step === "reloading" && (
          <>
            <div className="px-2.5 py-1 text-[var(--rp-c-brand)] truncate">
              › mcp: control_extension · reload-extension
            </div>
            <div className="px-2.5 py-0.5 text-[#5f6368] dark:text-[#9aa0a6] truncate">
              {locale === "zh" ? "重新编译 background，等待浏览器 ACK…" : "Recompiling background & waiting for browser ACK…"}
            </div>
          </>
        )}

        {step === "clean" && (
          <>
            <div className="px-2.5 py-1 italic text-[#80868b] dark:text-[#80868b]">
              Console was cleared
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 text-[#137333] dark:text-[#81c995]">
              <span>✓</span>
              <span>[addfox] ACK ok · query_events: 0 new errors</span>
              <span className="ml-auto text-[#80868b]">background.js:1</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function BrowserSlide({ scenario, locale }: { scenario: PromptScenario; locale: Locale }) {
  if (scenario.kind === "console") {
    return <ConsoleScene locale={locale} />;
  }
  return <PopupScene locale={locale} />;
}

/**
 * Vertical rolling carousel with top/bottom fade masks.
 * At rest only a single browser slide is mounted; during `rolling`, the outgoing
 * and incoming slides roll vertically through the fade masks.
 */
function BrowserCarousel({
  current,
  previous,
  rolling,
  tilt,
  locale,
}: {
  current: PromptScenario | null;
  previous: PromptScenario | null;
  rolling: boolean;
  tilt: { rx: number; ry: number; hovering: boolean };
  locale: Locale;
}) {
  const [rolled, setRolled] = React.useState(false);

  React.useEffect(() => {
    if (!rolling) {
      setRolled(false);
      return;
    }
    setRolled(false);
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setRolled(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [rolling, current, previous]);

  const trackTransform = rolling
    ? rolled
      ? previous
        ? `translateY(-${SLIDE_STEP}px)`
        : "translateY(0px)"
      : previous
        ? "translateY(0px)"
        : `translateY(${SLIDE_STEP}px)`
    : "translateY(0px)";

  const slides =
    rolling && previous
      ? [previous, current]
      : current
        ? [current]
        : [];

  return (
    <div
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.hovering
          ? "transform 0.14s ease-out"
          : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className="addfox-browser-carousel relative mt-1.5 sm:-ml-6 w-full sm:w-[468px] overflow-hidden will-change-transform"
    >
      <div
        style={{
          height: SLIDE_HEIGHT + SLIDE_GAP * 2,
          paddingTop: SLIDE_GAP,
          paddingBottom: SLIDE_GAP,
        }}
      >
        <div
          className="flex flex-col"
          style={{
            gap: SLIDE_GAP,
            transform: trackTransform,
            transition:
              rolling && rolled
                ? "transform 0.62s cubic-bezier(0.22, 1, 0.36, 1)"
                : "none",
          }}
        >
          {slides.map((slide, i) => (
            <div key={`${slide.kind}-${i}`} style={{ height: SLIDE_HEIGHT }} className="shrink-0">
              <BrowserSlide scenario={slide} locale={locale} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type DialogPhase = "typing" | "submitting" | "rolling" | "browser";

export function HeroAgentComposer() {
  const lang = useLang();
  const locale: Locale = lang === "zh" ? "zh" : "en";

  const [scenarioIdx, setScenarioIdx] = React.useState(0);
  const [displayedIdx, setDisplayedIdx] = React.useState<number | null>(null);
  const [typedLen, setTypedLen] = React.useState(0);
  const [phase, setPhase] = React.useState<DialogPhase>("typing");
  const [tilt, setTilt] = React.useState({ ...DEFAULT_TILT, hovering: false });

  const scenario = SCENARIOS[scenarioIdx] ?? SCENARIOS[0];
  const fullPrompt = scenario.prompt[locale];

  React.useEffect(() => {
    setScenarioIdx(0);
    setDisplayedIdx(null);
    setTypedLen(0);
    setPhase("typing");
  }, [locale]);

  React.useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (phase === "typing") {
      if (typedLen < fullPrompt.length) {
        timers.push(setTimeout(() => setTypedLen((n) => n + 1), 28));
      } else {
        timers.push(setTimeout(() => setPhase("submitting"), 300));
      }
    } else if (phase === "submitting") {
      timers.push(setTimeout(() => setPhase("rolling"), 260));
    } else if (phase === "rolling") {
      timers.push(
        setTimeout(() => {
          setDisplayedIdx(scenarioIdx);
          setPhase("browser");
        }, 660)
      );
    } else if (phase === "browser") {
      timers.push(
        setTimeout(() => {
          setScenarioIdx((i) => (i + 1) % SCENARIOS.length);
          setTypedLen(0);
          setPhase("typing");
        }, 2900)
      );
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, typedLen, fullPrompt.length, scenarioIdx]);

  const handleMouseMove = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: DEFAULT_TILT.rx - y * 8,
      ry: DEFAULT_TILT.ry + x * 12,
      hovering: true,
    });
  }, []);

  const handleMouseLeave = React.useCallback(() => {
    setTilt({ ...DEFAULT_TILT, hovering: false });
  }, []);

  const isReady = typedLen >= fullPrompt.length;
  const rolling = phase === "rolling";
  const carouselCurrent = rolling || phase === "browser"
    ? (SCENARIOS[scenarioIdx] ?? null)
    : displayedIdx !== null
      ? (SCENARIOS[displayedIdx] ?? null)
      : null;
  const carouselPrevious = rolling && displayedIdx !== null
    ? (SCENARIOS[displayedIdx] ?? null)
    : null;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-end w-full"
    >
      {/* Compact rounded frosted-glass Agent prompt dialog (default 3D left-leaning tilt) */}
      <div
        style={{
          transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: tilt.hovering
            ? "transform 0.14s ease-out, box-shadow 0.25s ease"
            : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease",
        }}
        className="w-full max-w-[400px] rounded-2xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg-glass)] backdrop-blur-xl px-4 py-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.07)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.45)] will-change-transform z-10"
      >
        <div className="min-h-[48px] text-[0.9rem] leading-[1.58] text-[var(--addfox-home-text)]">
          <span>{fullPrompt.slice(0, typedLen)}</span>
          {phase === "typing" && (
            <span
              className="inline-block w-[2px] h-[1.05em] ml-0.5 align-[-0.16em] bg-[var(--rp-c-brand)] animate-pulse"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="mt-2.5 pt-2 border-t border-[var(--addfox-home-border)] flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[11px] border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)]/60 text-[var(--addfox-home-muted)] truncate">
            {scenario.skill}
          </span>

          <div
            className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 ${
              phase === "submitting"
                ? "scale-90 bg-[var(--rp-c-brand)] text-white"
                : isReady
                  ? "bg-[var(--rp-c-brand)] text-white"
                  : "bg-[var(--addfox-home-block-bg)]/60 text-[var(--addfox-home-muted)] border border-[var(--addfox-home-border)]"
            }`}
            aria-hidden="true"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5" />
              <path d="m5 12 7-7 7 7" />
            </svg>
          </div>
        </div>
      </div>

      <BrowserCarousel
        current={carouselCurrent}
        previous={carouselPrevious}
        rolling={rolling}
        tilt={tilt}
        locale={locale}
      />
    </div>
  );
}

export const HeroTerminalWithAnimation = HeroAgentComposer;
