import React from "react";
import { useLocation, usePage, useLang } from "@rspress/core/runtime";
import {
  Layout as BaseLayout,
  DocLayout as BasicDocLayout,
  type DocLayoutProps,
} from "@rspress/core/theme-original";
import { getLocalePrefix } from "./utils";
import { HeroSection } from "./HeroSection";
import { AgentPromptSection } from "./AgentPromptSection";
import { ReallyFastSection } from "./ReallyFastSection";
import { FeaturesGrid } from "./FeaturesGrid";
import { FAQSection } from "./FAQSection";
import { HomeFooter } from "./HomeFooter";
import { BlogBackButton } from "./components/BlogBackButton";
import "./index.css";
import "../styles/theme.css";

function CustomHomeContent() {
  const { pathname } = useLocation();
  const base = getLocalePrefix(pathname);
  const getStartedLink = `${base}/guide/install`;
  const configLink = `${base}/config/manifest`;

  return (
    <>
      <div className="addfox-home min-h-screen bg-[var(--addfox-home-bg)] py-10 pb-24 box-border">
        <HeroSection
          getStartedLink={getStartedLink}
          configLink={configLink}
          githubLink="https://github.com/addfox/addfox"
        />
        <AgentPromptSection />
        <div className="addfox-section-divider" aria-hidden="true" />
        <ReallyFastSection />
        <div className="addfox-section-divider" aria-hidden="true" />
        <FeaturesGrid />
        <div className="addfox-section-divider" aria-hidden="true" />
        <FAQSection />
      </div>
      <HomeFooter />
    </>
  );
}

export function HomeLayout() {
  return <CustomHomeContent />;
}

const DocLayout = (props: DocLayoutProps) => {
  const { page } = usePage();
  const lang = useLang();

  return (
    <BasicDocLayout
      {...props}
      beforeDocContent={
        <>
          <BlogBackButton pathname={page.routePath} lang={lang} />
          {props.beforeDocContent}
        </>
      }
    />
  );
};

const Layout = () => {
  return (
    <BaseLayout />
  );
};

export { Layout, DocLayout };
export * from "@rspress/core/theme-original";
export { Tab, TabLabelPnpm, TabLabelNpm, TabLabelYarn, TabLabelBun } from "./PackageManagerTab";
export { BlogList } from "./components/BlogList";
export { BlogAuthors } from "./components/BlogAuthors";
export { Gallery } from "./components/Gallery";
export { AgentInstallPrompt } from "./AgentInstallPrompt";
