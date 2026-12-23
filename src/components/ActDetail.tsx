import { useEffect, useMemo, useState } from "react";
import type { ActDetail as ActDetailType } from "../types";
import { isRepealed } from "./ActList";
import Breadcrumb from "./Breadcrumb";
import LinkifiedText from "./LinkifiedText";
import { useLanguage } from "../i18n/LanguageContext";

interface ActDetailProps {
  act: ActDetailType;
  volumeTitle?: string;
  /** Opened from a search result: start at this section. */
  sectionId?: number;
  onBack: (action?: "reset" | "stay") => void;
  onNavigateAct: (id: number) => void;
  onNavigateEvent?: (action: "goto_year" | "goto_volume", payload: any) => void;
}

/** Extract "Date of Publication" from raw_text or sections */
function extractDate(act: ActDetailType): string | null {
  const text = act.raw_text ?? act.sections.map((s) => s.body).join("\n");
  const m = text.match(/\*\*Date of Publication:\*\*\s*\[(.+?)\]/);
  return m ? m[1].trim() : null;
}

/** Build the original minlaw source URL from the act slug */
function originalSourceUrl(act: ActDetailType): string {
  const id = act.slug.replace("act-", "");
  return `http://bdlaws.minlaw.gov.bd/act-details-${id}.html`;
}

/** Strip <Note>...</Note> blocks from text */
const NOTE_REGEX = /<Note>[\s\S]*?<\/Note>/g;

function stripNote(text: string): string {
  return text.replace(NOTE_REGEX, "").trim();
}

function cleanSectionBody(body: string, act: ActDetailType, datePub: string | null, languageLabel: string | null, actNo: string | null): string {
  let cleaned = stripNote(body);
  
  // Remove explicit labeled metadata
  cleaned = cleaned.replace(/(?:\*\*|)Status:(?:\*\*|)\s*[^\n]+\n?/gi, '');
  cleaned = cleaned.replace(/(?:\*\*|)Date of Publication:(?:\*\*|)\s*[^\n]+\n?/gi, '');
  cleaned = cleaned.replace(/(?:\*\*|)Act No:(?:\*\*|)\s*[^\n]+\n?/gi, '');
  
  // Remove standalone values that appear at the beginning of the text
  const removeStandaloneLine = (val: string | number | null | undefined) => {
    if (!val) return;
    const str = String(val).trim();
    if (!str) return;
    // Escape regex
    const escaped = str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`^${escaped}\\s*\\n`, 'gim');
    cleaned = cleaned.replace(regex, '');
  };
  
  removeStandaloneLine(act.year);
  removeStandaloneLine(act.status);
  removeStandaloneLine(datePub);
  removeStandaloneLine(languageLabel);
  removeStandaloneLine(actNo);
  
  // Also strip any leading blank lines created by removal
  return cleaned.replace(/^\s+/, '');
}

function jumpTo(sectionId: number) {
  document.getElementById(`section-${sectionId}`)?.scrollIntoView();
}

export default function ActDetail({ act, volumeTitle: propsVolumeTitle, sectionId, onBack, onNavigateAct, onNavigateEvent }: ActDetailProps) {
  const { t, n, translateTitle } = useLanguage();
  const datePub = useMemo(() => act.date_of_publication || extractDate(act), [act]);
  const actNo = act.act_number || null;
  const volumeTitle = translateTitle(act.volume_title || propsVolumeTitle);

  const sections = useMemo(() => {
    const languageLabel = act.language === "en" ? "English" : act.language === "bn" ? "বাংলা" : act.language;
    return act.sections
      .map((section) => ({ ...section, body: cleanSectionBody(section.body, act, datePub, languageLabel, actNo) }))
      .filter((section) => section.body);
  }, [act, datePub, actNo]);
  const contents = sections.filter((section) => section.heading);

  useEffect(() => {
    if (sectionId == null) return;
    jumpTo(sectionId);
    // Sections above get their real height once they are drawn, which moves the target
    const again = setTimeout(() => jumpTo(sectionId), 150);
    return () => clearTimeout(again);
  }, [act, sectionId]);

  const aiPrompt = encodeURIComponent(`Read from https://laws.sayed.app/laws/act-${act.id} so I can ask questions about it. If this act refers to other acts, read them too for a better answer.`);
  const chatGptUrl = `https://chatgpt.com/?q=${aiPrompt}`;
  const claudeUrl = `https://claude.ai/new?q=${aiPrompt}`;
  const perplexityUrl = `https://www.perplexity.ai/?q=${aiPrompt}`;

  const breadcrumbs = [{ label: t("home"), onClick: () => onBack("reset") }];
  if (act.volume_id && volumeTitle) {
    breadcrumbs.push({
      label: volumeTitle,
      onClick: () => onNavigateEvent?.("goto_volume", { id: act.volume_id, number: 0, title: act.volume_title }),
    });
  }

  return (
    <article className="mx-auto max-w-6xl">
      <header className="border-b border-[var(--border)] pb-6">
        <Breadcrumb items={breadcrumbs} />
        <h1 className="mt-2 max-w-3xl text-2xl font-semibold leading-snug text-[var(--text-primary)] sm:text-3xl">{act.title}</h1>
        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {actNo && <Fact label={t("actNo")}>{n(actNo)}</Fact>}
          {datePub && <Fact label={t("dateOfPublication")}>{n(datePub)}</Fact>}
          {act.year != null && (
            <Fact label={t("year")}>
              <button onClick={() => onNavigateEvent?.("goto_year", act.year)} className="link">
                {n(act.year)}
              </button>
            </Fact>
          )}
        </dl>
        {isRepealed(act.status) && <p className="notice-error mt-5 font-medium">{t("repealedNotice")}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <div className="group relative max-sm:flex-1">
            <button data-test="ask-ai" className="btn btn-primary w-full">
              {t("askAI")}
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div className="invisible absolute left-0 top-full z-10 w-60 pt-1 opacity-0 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <div data-test="ai-menu" className="flex flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-md">
                <a href={chatGptUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  {t("openInChatGPT")}
                </a>
                <a href={claudeUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  {t("openInClaude")}
                </a>
                <a href={perplexityUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  {t("openInPerplexity")}
                </a>
                <a href={`https://laws.sayed.app/laws/act-${act.id}.md`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)] border-t border-[var(--border)]">
                  {t("viewMarkdown")}
                </a>
              </div>
            </div>
          </div>
          <a href={originalSourceUrl(act)} target="_blank" rel="noopener noreferrer" className="btn max-sm:flex-1">
            {t("viewOriginal")}
          </a>
        </div>
      </header>

      <div className="min-[60rem]:grid min-[60rem]:grid-cols-[15rem_minmax(0,1fr)] min-[60rem]:gap-10">
        {contents.length > 2 && <Contents sections={contents} />}
        <div data-test="law-text" className="max-w-[70ch] py-6 min-[60rem]:col-start-2">
          {sections.map((section) => (
            <section key={section.id} id={`section-${section.id}`} className="law-section pb-7">
              {section.heading && <h2 className="mb-1.5 text-lg font-semibold leading-snug text-[var(--text-primary)]">{section.heading}</h2>}
              <div className="whitespace-pre-wrap leading-[1.75] text-[var(--text-primary)]" style={{ fontSize: "var(--reading-size)" }}>
                <LinkifiedText text={section.body} onActClick={onNavigateAct} />
              </div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[var(--text-tertiary)]">{label}</dt>
      <dd className="font-medium text-[var(--text-primary)]">{children}</dd>
    </div>
  );
}

/** The table of contents: folded away on phones, beside the text on wide windows. */
function Contents({ sections }: { sections: { id: number; heading: string | null }[] }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(() => matchMedia("(min-width: 60rem)").matches);
  const [filter, setFilter] = useState("");
  const shown = sections.filter((section) => section.heading!.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <details
      data-test="contents"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="border-b border-[var(--border)] min-[60rem]:sticky min-[60rem]:top-0 min-[60rem]:max-h-screen min-[60rem]:self-start min-[60rem]:overflow-y-auto min-[60rem]:border-b-0 min-[60rem]:py-4"
    >
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-[var(--text-primary)]">
        {t("contents", { count: sections.length })}
      </summary>
      {sections.length > 15 && (
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label={t("filterContents")}
          placeholder={t("filterContents")}
          className="field mb-2"
        />
      )}
      <ol className="pb-3 max-[60rem]:max-h-[50vh] max-[60rem]:overflow-y-auto">
        {shown.map((section) => (
          <li key={section.id}>
            <button
              onClick={() => {
                if (!matchMedia("(min-width: 60rem)").matches) setOpen(false);
                setTimeout(() => jumpTo(section.id));
              }}
              className="min-h-10 w-full py-1.5 text-left text-sm leading-snug text-[var(--text-secondary)] hover:text-[var(--brand-green)]"
            >
              {section.heading}
            </button>
          </li>
        ))}
      </ol>
    </details>
  );
}
