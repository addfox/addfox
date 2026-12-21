import React from "react";
import { useI18n } from "@rspress/core/runtime";
import { AgentInstallPrompt } from "./AgentInstallPrompt";

export function AgentPromptSection() {
  const t = useI18n<typeof import("../i18n.json")>();
  return (
    <section className="w-full mt-2 mb-4" aria-label={t("homeAgentPromptTitle")}>
      <AgentInstallPrompt />
    </section>
  );
}
