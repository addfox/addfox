import React from "react";
import { useI18n } from "@rspress/core/runtime";

const RUNNER_OPTIONS = [
  { value: "npx", label: "npx", exec: "npx", install: "npm install", local: "npx" },
  { value: "pnpm", label: "pnpm", exec: "pnpm dlx", install: "pnpm install", local: "pnpm exec" },
  { value: "yarn", label: "yarn", exec: "yarn dlx", install: "yarn install", local: "yarn" },
  { value: "bun", label: "bun", exec: "bunx", install: "bun install", local: "bunx" },
] as const;

const FRAMEWORK_OPTIONS = [
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "preact", label: "Preact" },
  { value: "svelte", label: "Svelte" },
  { value: "solid", label: "Solid" },
  { value: "vanilla", label: "Vanilla" },
] as const;

const LANGUAGE_OPTIONS = [
  { value: "ts", label: "TypeScript" },
  { value: "js", label: "JavaScript" },
] as const;

const STYLE_OPTIONS = [
  { value: "none", label: "none" },
  { value: "tailwindcss", label: "Tailwind CSS" },
  { value: "unocss", label: "UnoCSS" },
  { value: "less", label: "Less" },
  { value: "sass", label: "Sass" },
] as const;

type RunnerValue = (typeof RUNNER_OPTIONS)[number]["value"];
type FrameworkValue = (typeof FRAMEWORK_OPTIONS)[number]["value"];
type LanguageValue = (typeof LANGUAGE_OPTIONS)[number]["value"];
type StyleValue = (typeof STYLE_OPTIONS)[number]["value"];

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--addfox-home-muted)]">
      <span>{label}</span>
      <span className="relative inline-flex">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          className="appearance-none cursor-pointer rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] pl-2.5 pr-6 py-1.5 text-xs font-medium text-[var(--addfox-home-text)] outline-none transition-colors hover:border-[rgba(200,90,30,0.3)] focus-visible:border-[var(--rp-c-brand)]"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[var(--addfox-home-muted)]"
          width="11"
          height="11"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}

/** Shared by the homepage and both getting-started guides. */
export function AgentInstallPrompt({ showHeader = true }: { showHeader?: boolean }) {
  const t = useI18n<typeof import("../i18n.json")>();
  const [projectName, setProjectName] = React.useState("my-extension");
  const [runner, setRunner] = React.useState<RunnerValue>("npx");
  const [framework, setFramework] = React.useState<FrameworkValue>("react");
  const [language, setLanguage] = React.useState<LanguageValue>("ts");
  const [styleEngine, setStyleEngine] = React.useState<StyleValue>("none");
  const [description, setDescription] = React.useState<string | null>(null);
  const featureId = React.useId();
  const example = t("homeAgentPromptExample");
  const feature = description ?? example;
  const name = projectName.trim() || "my-extension";
  const validName = /^[a-z0-9][a-z0-9_-]*$/i.test(name);
  const { exec, install, local } = RUNNER_OPTIONS.find(r => r.value === runner)!;
  const command = (args: string) => `\`${local} addfox ${args}\``;
  const values: Record<string, string> = {
    feature: feature.trim() || t("homeAgentPromptEmpty"),
    name: `\`${name}\``,
    create: `\`${exec} addfox@latest create ${name} --framework ${framework} --language ${language} --style ${styleEngine} --unit --skills\``,
    install: `\`${install}\``,
    dev: command("dev --mcp"),
    mcpInit: command("mcp init"),
    test: command("test"),
    build: command("build --no-open"),
    logs: command("logs --follow --all --json"),
  };
  // A single pass preserves dollar signs and template keys in user input.
  const promptText = validName
    ? t("homeAgentPromptText").replace(/\{(\w+)\}/g, (_, key: string) => values[key])
    : "";
  const [feedback, setFeedback] = React.useState<"idle" | "copied" | "manual">("idle");
  const copied = feedback === "copied";
  React.useEffect(() => setFeedback("idle"), [promptText]);
  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setFeedback("idle"), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(promptText);
      setFeedback("copied");
    } catch {
      setFeedback("manual");
    }
  }

  // The guides already include a plain-text copy for Markdown and llms-full.txt.
  if (!showHeader && process.env.__SSR_MD__) return null;

  return (
    <div className="addfox-agent-prompt addfox-feature-card p-5 sm:p-6 not-prose">
      {showHeader && (
        <div className="mb-4">
          <h2 className="text-[1rem] font-semibold tracking-[-0.01em] text-[var(--addfox-home-text)] m-0 mb-1">
            {t("homeAgentPromptTitle")}
          </h2>
          <p className="text-[0.84375rem] text-[var(--addfox-home-muted)] m-0 leading-relaxed">
            {t("homeAgentPromptSubtitle")}
          </p>
        </div>
      )}

      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label htmlFor={featureId} className="text-sm font-medium text-[var(--addfox-home-text)]">
            {t("homeAgentPromptFeature")}
          </label>
          <button
            type="button"
            onClick={() => setDescription(null)}
            disabled={feature === example}
            className="text-xs text-[var(--rp-c-brand)] cursor-pointer hover:underline disabled:no-underline disabled:cursor-default disabled:text-[var(--addfox-home-muted)]"
          >
            {t("homeAgentPromptReset")}
          </button>
        </div>
        <textarea
          id={featureId}
          value={feature}
          onChange={e => setDescription(e.target.value)}
          placeholder={t("homeAgentPromptHint")}
          rows={3}
          className="block w-full resize-y rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] px-3 py-2.5 text-sm leading-relaxed text-[var(--addfox-home-text)] outline-none focus:border-[var(--rp-c-brand)]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--addfox-home-muted)]">
            <span>{t("homeAgentPromptName")}</span>
            <input
              type="text"
              value={projectName}
              aria-invalid={!validName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="my-extension"
              spellCheck={false}
              className="w-32 sm:w-36 rounded-lg border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] px-2.5 py-1.5 text-xs font-mono text-[var(--addfox-home-text)] outline-none transition-colors hover:border-[rgba(200,90,30,0.3)] focus-visible:border-[var(--rp-c-brand)]"
            />
          </label>
          <SelectField
            label={t("homeAgentPromptRunner")}
            value={runner}
            options={RUNNER_OPTIONS}
            onChange={setRunner}
          />
          <SelectField
            label={t("homeAgentPromptFramework")}
            value={framework}
            options={FRAMEWORK_OPTIONS}
            onChange={setFramework}
          />
          <SelectField
            label={t("homeAgentPromptLanguage")}
            value={language}
            options={LANGUAGE_OPTIONS}
            onChange={setLanguage}
          />
          <SelectField
            label={t("homeAgentPromptStyle")}
            value={styleEngine}
            options={STYLE_OPTIONS}
            onChange={setStyleEngine}
          />
        </div>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!validName}
          aria-live="polite"
          className={`disabled:opacity-50 disabled:cursor-not-allowed shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200 cursor-pointer ${
            copied
              ? "bg-[var(--rp-c-brand)] text-white border-[var(--rp-c-brand)]"
              : "bg-[var(--addfox-home-block-bg)] text-[var(--addfox-home-text)] border-[var(--addfox-home-border)] hover:border-[rgba(200,90,30,0.3)] hover:text-[var(--rp-c-brand)]"
          }`}
        >
          {copied ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
          {copied ? t("homeAgentPromptCopied") : t("homeAgentPromptCopy")}
        </button>
      </div>

      {feedback === "manual" && <p role="status">{t("homeAgentPromptManual")}</p>}
      {!validName ? (
        <p role="alert" className="text-sm text-[var(--rp-c-danger-1)]">{t("homeAgentPromptInvalid")}</p>
      ) : (
        <div tabIndex={0} className="addfox-prompt-preview max-h-64 overflow-y-auto rounded-xl border border-[var(--addfox-home-border)] bg-[var(--addfox-term-bg)] px-4 py-3.5 font-mono text-[0.8125rem] leading-[1.65] text-[var(--addfox-home-text)] select-all whitespace-pre-wrap break-words">
          {promptText}
        </div>
      )}
    </div>
  );
}
