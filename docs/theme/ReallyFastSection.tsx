import React from "react";
import { useI18n } from "@rspress/core/runtime";

interface BenchmarkData {
  name: string;
  version: string;
  devTime: number; // Lower is better
  buildTime: number; // Lower is better
  size: number; // Lower is better (KB)
  buildTool: string; // Build tool name
}

const BENCHMARK_DATA: BenchmarkData[] = [
  { name: "addfox", version: "0.2.10", devTime: 1.89, buildTime: 1.11, size: 837, buildTool: "Rsbuild 2.3.8" },
  { name: "WXT", version: "0.21.5", devTime: 2.59, buildTime: 1.97, size: 810, buildTool: "Vite 8.1.2" },
  { name: "plasmo", version: "0.90.5", devTime: 3.6, buildTime: 3.55, size: 1365, buildTool: "Parcel 2.9.3" },
  { name: "extensionjs", version: "4.4.2", devTime: 3.96, buildTime: 2.84, size: 1057, buildTool: "Rspack 2.3.3" },
];

// Compute max values for percentage bars
const MAX_DEV_TIME = Math.max(...BENCHMARK_DATA.map(d => d.devTime));
const MAX_BUILD_TIME = Math.max(...BENCHMARK_DATA.map(d => d.buildTime));
const MAX_SIZE = Math.max(...BENCHMARK_DATA.map(d => d.size));

interface BarChartProps {
  data: BenchmarkData[];
  maxValue: number;
  unit?: string;
  valueKey: 'devTime' | 'buildTime' | 'size';
}

function formatSize(kb: number): string {
  if (kb >= 1000) {
    return `${(kb / 1000).toFixed(2)}MB`;
  }
  return `${kb.toFixed(0)}KB`;
}

function BenchmarkBarChart({
  data,
  maxValue,
  unit = "s",
  valueKey,
}: BarChartProps) {
  const sortedData = [...data].sort((a, b) => a[valueKey] - b[valueKey]);

  return (
    <div className="flex flex-col gap-3.5 w-full">
      {sortedData.map((item) => {
        const isFirst = item.name === "addfox";
        const value = item[valueKey];
        const percentage = Math.max(8, (value / maxValue) * 100);

        return (
          <div key={item.name} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0 flex items-baseline gap-1.5 truncate">
                <span
                  className={`text-[0.875rem] capitalize truncate ${
                    isFirst
                      ? "font-semibold text-[var(--addfox-home-text)]"
                      : "font-medium text-[var(--addfox-home-text)]/80"
                  }`}
                >
                  {item.name}
                </span>
                <span className="text-[11px] text-[var(--addfox-home-muted)] truncate">
                  {item.buildTool}
                </span>
              </div>
              <span
                className={`text-[0.8125rem] font-mono tabular-nums shrink-0 ${
                  isFirst
                    ? "text-[var(--rp-c-brand)] font-semibold"
                    : "text-[var(--addfox-home-muted)]"
                }`}
              >
                {valueKey === "size" ? formatSize(value) : `${value}${unit}`}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[var(--addfox-term-bg)] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${
                  isFirst
                    ? "bg-[var(--rp-c-brand)]"
                    : "bg-[#c8c5bc] dark:bg-[#43434a]"
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ReallyFastSection() {
  const t = useI18n();

  return (
    <section className="w-full my-4">
      <div className="mx-auto">
        <div className="text-center mb-9">
          <h2 className="addfox-section-title text-[clamp(1.5rem,3vw,2rem)] font-bold tracking-[-0.02em] text-[var(--addfox-home-text)] mb-5">
            {t("reallyFastTitle")}
          </h2>
          <p className="text-[var(--addfox-home-muted)] text-[0.96875rem] max-w-2xl mx-auto">
            {t("reallyFastSubtitle")}
          </p>
        </div>

        <div className="addfox-feature-card p-6 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8">
            <div className="flex flex-col">
              <h3 className="text-[0.8125rem] font-semibold text-[var(--addfox-home-text)] mb-4">
                {t("reallyFastDevTitle")}
              </h3>
              <BenchmarkBarChart
                data={BENCHMARK_DATA}
                maxValue={MAX_DEV_TIME + 0.4}
                valueKey="devTime"
              />
              <p className="text-xs text-[var(--addfox-home-muted)] mt-4 leading-relaxed">
                {t("reallyFastDevDesc")}
              </p>
            </div>

            <div className="flex flex-col lg:border-l lg:border-[var(--addfox-home-border)] lg:pl-7">
              <h3 className="text-[0.8125rem] font-semibold text-[var(--addfox-home-text)] mb-4">
                {t("reallyFastBuildTitle")}
              </h3>
              <BenchmarkBarChart
                data={BENCHMARK_DATA}
                maxValue={MAX_BUILD_TIME + 0.4}
                valueKey="buildTime"
              />
              <p className="text-xs text-[var(--addfox-home-muted)] mt-4 leading-relaxed">
                {t("reallyFastBuildDesc")}
              </p>
            </div>

            <div className="flex flex-col lg:border-l lg:border-[var(--addfox-home-border)] lg:pl-7">
              <h3 className="text-[0.8125rem] font-semibold text-[var(--addfox-home-text)] mb-4">
                {t("reallyFastSizeTitle")}
              </h3>
              <BenchmarkBarChart
                data={BENCHMARK_DATA}
                maxValue={MAX_SIZE + 180}
                unit="KB"
                valueKey="size"
              />
              <p className="text-xs text-[var(--addfox-home-muted)] mt-4 leading-relaxed">
                {t("reallyFastSizeDesc")}
              </p>
            </div>
          </div>

          <div className="mt-7 pt-5 border-t border-[var(--addfox-home-border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <p className="text-xs text-[var(--addfox-home-muted)] m-0">
              {t("reallyFastFootnote")}
            </p>
            <a
              href="https://github.com/addfox/benchmark"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--rp-c-brand)] hover:underline underline-offset-4 shrink-0"
            >
              Benchmark Repo
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
