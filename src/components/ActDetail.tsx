import { useMemo } from "react";
import type { ActDetail as ActDetailType } from "../types";
import Breadcrumb from "./Breadcrumb";
import LinkifiedText from "./LinkifiedText";
import { useLanguage } from "../i18n/LanguageContext";

interface ActDetailProps {
  act: ActDetailType;
  volumeTitle?: string;
  onBack: (action?: "reset" | "stay") => void;
  onNavigateAct: (actId: number) => void;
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

export default function ActDetail({ act, volumeTitle: propsVolumeTitle, onBack, onNavigateAct, onNavigateEvent }: ActDetailProps) {
  const { t, n, translateTitle } = useLanguage();

  const languageLabel =
    act.language === "en"
      ? t("english")
      : act.language === "bn"
        ? t("bengali")
        : act.language || null;

  const datePub = useMemo(() => act.date_of_publication || extractDate(act), [act]);
  
  // Use DB field directly if available
  const actNo = act.act_number || null;
  // Use DB volume_title if available, fallback to props
  const volumeTitle = translateTitle(act.volume_title || propsVolumeTitle);

  const aiPrompt = encodeURIComponent(`Read from https://laws.sayed.app/laws/act-${act.id} so I can ask questions about it. If the content of this act refer other act browse them too for providing better answer.`);
  const chatGptUrl = `https://chatgpt.com/?q=${aiPrompt}`;
  const claudeUrl = `https://claude.ai/new?q=${aiPrompt}`;
  const perplexityUrl = `https://www.perplexity.ai/?q=${aiPrompt}`;

  const breadcrumbItems = [
    { label: t("home"), onClick: () => onBack("reset") },
    ...(volumeTitle
      ? [{ label: volumeTitle, onClick: () => onBack("stay") }]
      : act.year != null
        ? [{ label: n(act.year), onClick: () => onBack("stay") }]
        : []),
    { label: act.title },
  ];

  return (
    <div className="relative">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1">
          <Breadcrumb items={breadcrumbItems} />
          <h1 className="mt-4 text-2xl font-semibold leading-tight text-[var(--text-primary)] sm:text-3xl">
            {act.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {act.year != null && (
              <button 
                onClick={() => onNavigateEvent?.("goto_year", act.year)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--brand-green-light)] px-3 py-1 text-sm font-medium text-[var(--text-on-green-light)] hover:bg-[var(--brand-green)] hover:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--brand-green)]"
                title={t("lawsFromYear", { year: act.year })}
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {n(act.year)}
              </button>
            )}
            {act.status && (
              <span className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-sm font-medium ${
                act.status.toLowerCase().includes("repeal")
                  ? "bg-[var(--brand-red-light)] text-[var(--brand-red)]"
                  : "bg-[var(--brand-green-light)] text-[var(--text-on-green-light)]"
              }`}>
                {act.status}
              </span>
            )}
            {datePub && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {n(datePub)}
              </span>
            )}
            {actNo && (
              <span className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                {t("actNo")}: {n(actNo)}
              </span>
            )}
            {languageLabel && (
              <span className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                {languageLabel}
              </span>
            )}
            {volumeTitle && (
              <button 
                onClick={() => {
                  if (act.volume_id) {
                    onNavigateEvent?.("goto_volume", { id: act.volume_id, number: 0, title: volumeTitle });
                  } else {
                    onBack("stay");
                  }
                }}
                className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--brand-green)] hover:text-white hover:border-[var(--brand-green)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[var(--brand-green)]"
              >
                {volumeTitle}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:w-56 shrink-0">
          <div className="relative group w-full">
            <button
              className="inline-flex w-full justify-center items-center gap-2 rounded-lg bg-[var(--brand-green)] px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all duration-150 hover:bg-[var(--brand-green-dark)] hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2"
            >
              <span className="flex items-center gap-2">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                {t("askAI")}
              </span>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div className="absolute right-0 top-full mt-2 w-full opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-150 z-10 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-lg overflow-hidden flex flex-col">
              <a href={chatGptUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors">
                <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A6.0651 6.0651 0 0 0 19.0192 19.818a5.9847 5.9847 0 0 0 3.9977-2.9 6.0462 6.0462 0 0 0-.735-7.0969zm-9.2611 11.192a4.4332 4.4332 0 0 1-2.876-.8403l2.8718-1.6575a2.7663 2.7663 0 0 0 1.3853-2.392v-5.2289l2.8126 1.624v4.0624a4.4395 4.4395 0 0 1-4.1937 4.4323zm-7.6974-3.1555a4.4402 4.4402 0 0 1-1.258-2.7303l2.876 1.652a2.7663 2.7663 0 0 0 2.7663 0l4.5273-2.6146v3.2435l-4.5273 2.6146a4.4428 4.4428 0 0 1-4.3843-2.1652zm-1.8398-7.9863a4.4435 4.4435 0 0 1 1.6158-2.5484l.0044 3.322a2.7663 2.7663 0 0 0 1.3853 2.392l4.5229 2.6146-2.817 1.624-4.5273-2.6146a4.445 4.445 0 0 1-.1841-4.7896zm12.3859 1.1097-4.5229-2.6146 2.817-1.624 4.5273 2.6146a4.445 4.445 0 0 1 .1841 4.7896l-.0044-3.322a2.7663 2.7663 0 0 0-1.3853-2.392zm2.083-4.839a4.4402 4.4402 0 0 1 1.258 2.7303l-2.876-1.652a2.7663 2.7663 0 0 0-2.7663 0l-4.5273 2.6146V5.4191l4.5273-2.6146a4.4428 4.4428 0 0 1 4.3843 2.1652zm-6.1952-.8431a4.4332 4.4332 0 0 1 2.876.8403l-2.8718 1.6575a2.7663 2.7663 0 0 0-1.3853 2.392V5.4053L6.963 3.7813a4.4395 4.4395 0 0 1 4.1937-4.4323zm-1.921 5.9221-2.5976-1.503 2.5976-1.503 2.5976 1.503-2.5976 1.503z"/></svg>
                {t("openInChatGPT")}
              </a>
              <a href={claudeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors">
                <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M17.29 2.016h-3.303L8.136 21.984h3.313l1.248-3.411h5.807l1.258 3.411h3.352ZM13.626 15.65 15.65 10.13h.039l2.034 5.52Zm-9.155 6.334H1.148v-2.375h3.323ZM3.784 10.133h-2.18L.24 13.565h2.24l1.304-3.432Zm1.696-4.664H2.433L.416 9.87h2.895l2.17-4.4Z"/></svg>
                {t("openInClaude")}
              </a>
              <a href={perplexityUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors">
                <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M4.636 12l-2.73-2.73L4.637 6.54h3.818v1.09h-3.36l-1.96 1.957 1.636 1.635v5.03l1.967 1.96h2.253V6.304l2.18-2.18 5.61 5.61-4.8 4.79v-2.162h-1.091V19.46h2.008l4.426-4.427V8.583L11.758.98 5.093 7.647v3.26zm6.578 3.73v-5.4l2.18 2.181 2.375-2.377v-1.09h-2.834L9.805 12.18v2.66l2.176 2.176 5.894-5.892-2.182-2.18-2.484 2.485Z"/></svg>
                {t("openInPerplexity")}
              </a>
              <a href={`https://laws.sayed.app/laws/act-${act.id}.md`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors border-t border-[var(--border)]">
                <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.128 3H1.871c-1.033 0-1.871.838-1.871 1.872v14.256C0 20.162.838 21 1.871 21h20.257c1.034 0 1.872-.838 1.872-1.872V4.872C24 3.838 23.162 3 22.128 3zM10.887 16.5H8.343V10.74L6.42 13.5H5.438l-1.923-2.76v5.76H1.144V7.5h2.374l2.4 3.475 2.4-3.475h2.569v9zM22.856 16.5h-5.269V7.5h2.372v5.782h2.897L19.98 16.5z"/></svg>
                {t("viewMarkdown")}
              </a>
            </div>
          </div>
          <a
            href={originalSourceUrl(act)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-all duration-150 hover:border-[var(--brand-green)]/40 hover:text-[var(--brand-green)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            {t("viewOriginal")}
          </a>
        </div>
      </div>

      <div className="space-y-8">
        {act.sections.map((section) => {
          const cleanBody = cleanSectionBody(section.body, act, datePub, languageLabel, actNo);
          if (!cleanBody) return null;
          return (
            <section key={section.id} className="scroll-mt-6">
              {(section.section_number || section.heading) && (
                <h2 className="mb-2 text-lg font-semibold text-[var(--text-primary)]">
                  {section.section_number && (
                    <span className="text-[var(--brand-green)]">{n(section.section_number)}. </span>
                  )}
                  {section.heading}
                </h2>
              )}
              <div className="text-[17px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap">
                <LinkifiedText text={cleanBody} onActClick={onNavigateAct} />
              </div>
            </section>
          );
        })}
      </div>

    </div>
  );
}
