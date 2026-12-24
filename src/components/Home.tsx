import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { HomeTab, PaginatedActs, SearchResult, Volume } from "../types";
import ActList from "./ActList";
import { cleanSnippet } from "./LinkifiedText";
import VolumeGrid from "./VolumeGrid";
import YearGrid from "./YearGrid";
import { useLanguage } from "../i18n/LanguageContext";

interface HomeProps {
  onSelectAct: (id: number, context?: { volumeTitle?: string; sectionId?: number }) => void;
  onOpenList: () => void;
  navAction?: { type: string; timestamp: number; payload?: any } | null;
}

const TABS: { key: HomeTab; labelKey: string }[] = [
  { key: "chronological", labelKey: "allActs" },
  { key: "volume", labelKey: "volumes" },
  { key: "year", labelKey: "years" },
];

export default function Home({ onSelectAct, onOpenList, navAction }: HomeProps) {
  const { t, n, translateTitle } = useLanguage();
  const [activeTab, setActiveTab] = useState<HomeTab>("chronological");
  const [subView, setSubView] = useState<"tabs" | "volume" | "year" | "search">("tabs");
  const [selectedVolume, setSelectedVolume] = useState<Volume | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [searchedFor, setSearchedFor] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (navAction?.type === "reset") {
      setSubView("tabs");
    } else if (navAction?.type === "goto_year") {
      setActiveTab("year");
      setSubView("year");
      setSelectedYear(navAction.payload);
    } else if (navAction?.type === "goto_volume") {
      setActiveTab("volume");
      setSubView("volume");
      setSelectedVolume(navAction.payload);
    }
  }, [navAction]);

  const allFetcher = useCallback(
    (page: number, perPage: number) => invoke<PaginatedActs>("list_all_acts", { page, perPage }),
    [],
  );
  const volumeFetcher = useCallback(
    (page: number, perPage: number) =>
      invoke<PaginatedActs>("list_acts_by_volume", { volumeId: selectedVolume!.id, page, perPage }),
    [selectedVolume],
  );
  const yearFetcher = useCallback(
    (page: number, perPage: number) => invoke<PaginatedActs>("list_acts_by_year", { year: selectedYear!, page, perPage }),
    [selectedYear],
  );

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    const text = query.trim();
    if (text.length < 2) {
      inputRef.current?.focus();
      return;
    }
    // The on-screen keyboard would cover the results
    if (matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();

    setSearchedFor(text);
    setSearchError(null);
    setResults(null);
    if (subView !== "search") onOpenList();
    setSubView("search");
    window.scrollTo(0, 0);
    try {
      setResults(await invoke<SearchResult[]>("search", { query: text }));
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : String(err));
    }
  }

  const heading =
    subView === "volume" && selectedVolume
      ? translateTitle(selectedVolume.title)
      : subView === "year" && selectedYear != null
        ? t("lawsFromYear", { year: selectedYear })
        : null;

  return (
    <div className="page">
      <h1 className="mb-4 text-2xl font-semibold text-[var(--text-primary)]">{t("lawsOfBD")}</h1>
      <form
        onSubmit={handleSearch}
        role="search"
        className="sticky top-[env(safe-area-inset-top,0px)] z-10 -mx-4 flex gap-2 bg-[var(--bg-page)] px-4 py-2 sm:-mx-8 sm:px-8"
      >
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          data-test="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={t("searchPlaceholder")}
          placeholder={t("searchPlaceholder")}
          className="field min-w-0 flex-1"
        />
        <button data-test="search-button" className="btn btn-primary shrink-0">
          {t("search")}
        </button>
      </form>

      {subView === "tabs" ? (
        <>
          <div role="tablist" className="mt-3 mb-5 flex gap-6 border-b border-[var(--border)]">
            {TABS.map(({ key, labelKey }) => (
              <button
                key={key}
                role="tab"
                data-test={`tab-${key}`}
                aria-selected={activeTab === key}
                onClick={() => setActiveTab(key)}
                className={`-mb-px min-h-11 border-b-2 font-medium ${
                  activeTab === key
                    ? "border-[var(--brand-green)] text-[var(--brand-green)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t(labelKey)}
              </button>
            ))}
          </div>
          {activeTab === "chronological" && <ActList fetcher={allFetcher} onActClick={(act) => onSelectAct(act.id)} />}
          {activeTab === "volume" && (
            <VolumeGrid
              onVolumeClick={(volume) => {
                setSelectedVolume(volume);
                setSubView("volume");
                onOpenList();
              }}
            />
          )}
          {activeTab === "year" && (
            <YearGrid
              onYearClick={(year) => {
                setSelectedYear(year);
                setSubView("year");
                onOpenList();
              }}
            />
          )}
        </>
      ) : (
        <>
          <button data-test="back" onClick={() => history.back()} className="mt-2 min-h-11 text-sm font-medium text-[var(--brand-green)] hover:underline">
            {t("back")}
          </button>
          {heading && <h2 className="mb-4 text-xl font-semibold text-[var(--text-primary)]">{heading}</h2>}
          {subView === "volume" && selectedVolume && (
            <ActList
              key={`volume-${selectedVolume.id}`}
              fetcher={volumeFetcher}
              onActClick={(act) => onSelectAct(act.id, { volumeTitle: selectedVolume.title })}
            />
          )}
          {subView === "year" && selectedYear != null && (
            <ActList key={`year-${selectedYear}`} fetcher={yearFetcher} showYears={false} onActClick={(act) => onSelectAct(act.id)} />
          )}
          {subView === "search" && (
            <SearchResults query={searchedFor} results={results} error={searchError} count={n(results?.length ?? 0)} onOpen={onSelectAct} />
          )}
        </>
      )}
    </div>
  );
}

interface SearchResultsProps {
  query: string;
  results: SearchResult[] | null;
  error: string | null;
  count: string;
  onOpen: HomeProps["onSelectAct"];
}

function SearchResults({ query, results, error, count, onOpen }: SearchResultsProps) {
  const { t } = useLanguage();
  if (error) return <p className="notice-error">{`${t("searchFailed")}: ${error}`}</p>;
  if (!results) return <p className="py-6 text-[var(--text-tertiary)]">{t("searching")}</p>;
  if (results.length === 0) {
    return (
      <div className="py-6">
        <p className="font-medium text-[var(--text-primary)]">{t("noResultsFor", { query })}</p>
        <p className="mt-1 text-[var(--text-secondary)]">{t("tryDifferentKeywords")}</p>
      </div>
    );
  }
  return (
    <>
      <p className="pb-3 text-sm text-[var(--text-secondary)]">
        {t("resultsCount", { count, s: results.length === 1 ? "" : "s", query })}
      </p>
      <ol>
        {results.map((result, index) => (
          <li key={index} className="border-t border-[var(--border)]">
            <button
              data-test="result"
              onClick={() => onOpen(result.act_id, { sectionId: result.section_id ?? undefined })}
              className="w-full py-4 text-left hover:bg-[var(--brand-green-light)]"
            >
              <span className="block font-medium text-[var(--text-primary)]">{result.section_heading || result.act_title}</span>
              {result.section_heading && <span className="mt-0.5 block text-sm text-[var(--brand-green)]">{result.act_title}</span>}
              <span
                className="mt-1.5 block text-sm leading-relaxed text-[var(--text-secondary)]"
                dangerouslySetInnerHTML={{ __html: cleanSnippet(result.snippet) }}
              />
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
