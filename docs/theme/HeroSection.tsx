import React from "react";
import { useI18n } from "@rspress/core/runtime";
import { HeroAgentComposer } from "./HeroDemo";

function HeroActions({ getStartedLink, githubLink }: { getStartedLink: string; githubLink: string }) {
  const t = useI18n();
  const [copied, setCopied] = React.useState(false);

  const handleCopyCreateCommand = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText("npx addfox@latest create");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // No-op fallback: keep button behavior silent if clipboard is blocked.
    }
  }, []);

  return (
    <div className="flex flex-wrap gap-3">
      <a
        href={getStartedLink}
        className="addfox-btn-primary inline-flex items-center px-5 py-2.5 text-sm font-semibold rounded-md bg-[var(--rp-c-brand)] text-white border border-[var(--rp-c-brand)] no-underline hover:opacity-90"
      >
        {t("homeHeroGetStarted")}
      </a>
      <div className="inline-flex items-center rounded-md border border-[var(--addfox-home-border)] bg-[var(--addfox-home-block-bg)] text-[var(--addfox-home-text)]/85">
        <span className="px-3 py-2.5 text-sm font-mono tracking-tight select-text">npx addfox@latest create</span>
        <button
          type="button"
          onClick={handleCopyCreateCommand}
          className="inline-flex items-center justify-center w-10 h-10 border-l border-[var(--addfox-home-border)] text-[var(--addfox-home-muted)] transition-colors hover:bg-[var(--rp-c-brand-tint)] hover:text-[var(--rp-c-brand)]"
          aria-label="Copy npx addfox@latest create"
          title="npx addfox@latest create"
        >
          {copied ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>
      </div>
      <a
        href={githubLink}
        target="_blank"
        rel="noopener noreferrer"
        className="addfox-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md bg-transparent border border-[var(--addfox-home-border)] text-[var(--addfox-home-text)] no-underline hover:border-[var(--rp-c-brand)]/50 hover:text-[var(--rp-c-brand)]"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.604-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10Z"/>
        </svg>
        {t("homeHeroViewOnGithub")}
      </a>
    </div>
  );
}

function HeroContent({ getStartedLink, githubLink }: { getStartedLink: string; githubLink: string }) {
  const t = useI18n();
  return (
    <div className="min-w-0 relative z-10">
      <h1 className="text-[clamp(2.15rem,3.6vw,3.1rem)] font-bold tracking-[-0.025em] leading-[1.18] text-[var(--addfox-home-text)] mb-3">
        <span className="block lg:whitespace-nowrap">{t("homeHeroLine1")}</span>
        <span className="block mt-1 pb-[0.14em] leading-[1.2] addfox-gradient-text lg:whitespace-nowrap">
          {t("homeHeroLine2Purple")}
        </span>
      </h1>
      <p className="text-[1.03125rem] text-[var(--addfox-home-muted)] mb-7 max-w-[48ch] leading-relaxed">
        {t("homeHeroTagline")}
      </p>
      <HeroActions getStartedLink={getStartedLink} githubLink={githubLink} />
    </div>
  );
}

export function HeroSection({ getStartedLink, configLink, githubLink }: { getStartedLink: string; configLink: string; githubLink?: string }) {
  const repoUrl = githubLink ?? "https://github.com/addfox/addfox";
  return (
    <section className="w-full grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] gap-10 lg:gap-10 items-center mb-2 py-8 lg:py-12 max-md:gap-8 relative overflow-visible">
      <HeroContent getStartedLink={getStartedLink} githubLink={repoUrl} />
      <div className="min-w-0 w-full max-w-[500px] mx-auto lg:mx-0 lg:ml-auto relative z-10">
        <HeroAgentComposer />
      </div>
    </section>
  );
}
