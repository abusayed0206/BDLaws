import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { HomeTab, PaginatedActs, SearchResult, Volume } from "../types";
import ActList from "./ActList";
import { cleanSnippet } from "./LinkifiedText";
import VolumeGrid from "./VolumeGrid";
import YearGrid from "./YearGrid";
import { useLanguage } from "../i18n/LanguageContext";

interface HomeProps {
  onSelectAct: (id: number, context?: { volumeTitle?: string }) => void;
  onOpenList: () => void;
  navAction?: { type: string; timestamp: number; payload?: any } | null;
}

const TABS: { key: HomeTab; labelKey: string }[] = [
  { key: "chronological", labelKey: "allActs" },
  { key: "volume", labelKey: "browseByVolume" },
  { key: "year", labelKey: "browseByYear" },
];

export default function Home({ onSelectAct, onOpenList, navAction }: HomeProps) {
  const { t, n, translateTitle } = useLanguage();
  const [activeTab, setActiveTab] = useState<HomeTab>("chronological");
  const [subView, setSubView] = useState<"tabs" | "volume" | "year" | "search">(
    "tabs",
  );
  const [selectedVolume, setSelectedVolume] = useState<Volume | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[] | null>(
    null,
  );
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (navAction?.type === "reset") {
      setSubView("tabs");
      setSelectedVolume(null);
      setSelectedYear(null);
    } else if (navAction?.type === "goto_year") {
      setActiveTab("year");
      setSubView("year");
      setSelectedYear(navAction.payload);
    } else if (navAction?.type === "goto_volume") {
      setActiveTab("volume");
      setSubView("volume");
      setSelectedVolume(navAction.payload); // Needs { id, number: 0, title }
    }
  }, [navAction]);

  const chronologicalFetcher = useCallback(
    (page: number, perPage: number) =>
      invoke<PaginatedActs>("list_all_acts", {
        page,
        perPage,
      }),
    [],
  );

  const volumeFetcher = useCallback(
    (page: number, perPage: number) =>
      invoke<PaginatedActs>("list_acts_by_volume", {
        volumeId: selectedVolume!.id,
        page,
        perPage,
      }),
    [selectedVolume],
  );

  const yearFetcher = useCallback(
    (page: number, perPage: number) =>
      invoke<PaginatedActs>("list_acts_by_year", {
        year: selectedYear!,
        page,
        perPage,
      }),
    [selectedYear],
  );

  function handleTabChange(tab: HomeTab) {
    setActiveTab(tab);
    setSubView("tabs");
    setSelectedVolume(null);
    setSelectedYear(null);
  }

  function handleVolumeSelect(volume: Volume) {
    setSelectedVolume(volume);
    setSubView("volume");
    onOpenList();
  }

  function handleYearSelect(year: number) {
    setSelectedYear(year);
    setSubView("year");
    onOpenList();
  }

  function handleBackToTabs() {
    setSubView("tabs");
    setSelectedVolume(null);
    setSelectedYear(null);
    setSearchResults(null);
    setSearchError(null);
  }

  async function handleSearch() {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      inputRef.current?.focus();
      return;
    }

    // The on-screen keyboard would cover the results
    if (matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();

    setSearchLoading(true);
    setSearchError(null);
    setSearchResults(null);
    if (subView !== "search") onOpenList();
    setSubView("search");

    try {
      const res = await invoke<SearchResult[]>("search", { query: trimmed });
      setSearchResults(res);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearchLoading(false);
    }
  }

  return (
    <div className="min-h-full p-4 sm:p-6 lg:p-10">
      <div className="mx-auto max-w-4xl">
        {/* Hero */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            {t("searchTitle")}
          </h1>
          <p className="mt-2 text-[var(--text-secondary)]">
            {t("searchDesc")}
          </p>

          <div className="mx-auto mt-6 flex max-w-2xl items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-2 shadow-sm transition-shadow focus-within:shadow-md focus-within:ring-1 focus-within:ring-[var(--brand-green)]">
            <div className="pl-3 text-[var(--text-tertiary)]">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder={t("searchPlaceholder")}
              className="min-w-0 flex-1 bg-transparent px-2 py-3 text-lg text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
            />
            <button
              onClick={handleSearch}
              disabled={searchLoading}
              className="rounded-lg bg-[var(--brand-green)] px-4 py-3 text-sm font-medium text-white sm:px-6 transition-colors hover:bg-[var(--brand-green-dark)] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2"
            >
              {searchLoading ? t("searching") : t("search")}
            </button>
          </div>
        </div>

        {/* Search results */}
        {subView === "search" && (
          <div className="mb-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <button
              onClick={handleBackToTabs}
              className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-green)] transition-colors hover:text-[var(--brand-green-dark)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              {t("backToBrowse")}
            </button>
            <SearchResults
              query={query}
              results={searchResults}
              loading={searchLoading}
              error={searchError}
              onActClick={onSelectAct}
            />
          </div>
        )}

        {/* Tabs and content */}
        {subView !== "search" && (
          <div className="animate-in fade-in duration-200">
            <div className="mb-6 border-b border-[var(--border)]">
              <div className="flex justify-center gap-6">
                {TABS.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => handleTabChange(tab.key)}
                    className={`relative pb-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2 ${
                      activeTab === tab.key
                        ? "text-[var(--brand-green)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t(tab.labelKey)}
                    {activeTab === tab.key && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[var(--brand-green)]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {subView === "tabs" && activeTab === "chronological" && (
              <ActList
                fetcher={chronologicalFetcher}
                filterKey="all"
                onActClick={(act) => onSelectAct(act.id)}
              />
            )}

            {subView === "tabs" && activeTab === "volume" && (
              <VolumeGrid onVolumeClick={handleVolumeSelect} />
            )}

            {subView === "tabs" && activeTab === "year" && (
              <YearGrid onYearClick={handleYearSelect} />
            )}

            {subView === "volume" && selectedVolume && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <button
                      onClick={handleBackToTabs}
                      className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-green)] transition-colors hover:text-[var(--brand-green-dark)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                      {t("allVolumes")}
                    </button>
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                      {t("volumeTitle", { number: n(selectedVolume.number), title: translateTitle(selectedVolume.title) })}
                    </h2>
                  </div>
                </div>
                <ActList
                  fetcher={volumeFetcher}
                  filterKey={`volume-${selectedVolume.id}`}
                  onActClick={(act) =>
                    onSelectAct(act.id, { volumeTitle: selectedVolume.title })
                  }
                />
              </div>
            )}

            {subView === "year" && selectedYear != null && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <button
                      onClick={handleBackToTabs}
                      className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-green)] transition-colors hover:text-[var(--brand-green-dark)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
                    >
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 19l-7-7 7-7"
                        />
                      </svg>
                      {t("allYears")}
                    </button>
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                      {t("lawsFromYear", { year: selectedYear })}
                    </h2>
                  </div>
                </div>
                <ActList
                  fetcher={yearFetcher}
                  filterKey={`year-${selectedYear}`}
                  onActClick={(act) => onSelectAct(act.id)}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface SearchResultsProps {
  query: string;
  results: SearchResult[] | null;
  loading: boolean;
  error: string | null;
  onActClick: (id: number) => void;
}

function SearchResults({
  query,
  results,
  loading,
  error,
  onActClick,
}: SearchResultsProps) {
  const { t, n } = useLanguage();
  if (loading) {
    return <SearchSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-[var(--brand-red)]/20 bg-[var(--brand-red-light)] p-6 text-[var(--brand-red)]">
        <p className="font-medium">{t("searchFailed")}</p>
        <p className="mt-1 text-sm opacity-90">{error}</p>
      </div>
    );
  }

  if (!results || results.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-10 text-center">
        <p className="font-medium text-[var(--text-primary)]">
          {t("noResultsFor", { query })}
        </p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {t("tryDifferentKeywords")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--text-secondary)]">
        {t("resultsCount", { count: n(results.length), s: results.length !== 1 ? "s" : "", query })}
      </p>
      {results.map((result, index) => (
        <button
          key={`${result.act_id}-${result.section_id ?? 0}-${index}`}
          onClick={() => onActClick(result.act_id)}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left shadow-sm transition-all duration-150 hover:border-[var(--brand-green)]/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
        >
          <p className="font-semibold text-[var(--text-primary)]">
            {result.act_title}
          </p>
          {result.section_heading && (
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {result.section_heading}
            </p>
          )}
          <p
            className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]"
            dangerouslySetInnerHTML={{ __html: cleanSnippet(result.snippet) }}
          />
        </button>
      ))}
    </div>
  );
}

function SearchSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4"
        >
          <div className="h-5 w-2/3 rounded bg-[var(--border)]" />
          <div className="mt-2 h-4 w-1/3 rounded bg-[var(--border)]" />
          <div className="mt-3 h-3 w-full rounded bg-[var(--border)]" />
          <div className="mt-2 h-3 w-5/6 rounded bg-[var(--border)]" />
        </div>
      ))}
    </div>
  );
}
