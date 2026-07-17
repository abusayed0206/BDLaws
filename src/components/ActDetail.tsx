import { useMemo, useState } from "react";
import type { ActDetail as ActDetailType } from "../types";
import Breadcrumb from "./Breadcrumb";
import LawAiChat from "./LawAiChat";
import LinkifiedText from "./LinkifiedText";

interface ActDetailProps {
  act: ActDetailType;
  volumeTitle?: string;
  onBack: () => void;
  onNavigateAct: (actId: number) => void;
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

export default function ActDetail({ act, volumeTitle, onBack, onNavigateAct }: ActDetailProps) {
  const [isAiOpen, setIsAiOpen] = useState(false);
  const languageLabel =
    act.language === "en"
      ? "English"
      : act.language === "bn"
        ? "Bengali"
        : act.language || null;

  const datePub = useMemo(() => extractDate(act), [act]);

  const actText = useMemo(() => {
    if (act.raw_text) return act.raw_text;
    return act.sections
      .map((s) => {
        const heading = [s.section_number, s.heading].filter(Boolean).join(" — ");
        return heading ? `${heading}\n${s.body}` : s.body;
      })
      .join("\n\n");
  }, [act]);

  const breadcrumbItems = [
    { label: "Home", onClick: onBack },
    ...(volumeTitle
      ? [{ label: volumeTitle, onClick: onBack }]
      : act.year != null
        ? [{ label: String(act.year), onClick: onBack }]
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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-green-light)] px-3 py-1 text-sm font-medium text-[var(--brand-green)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {act.year}
              </span>
            )}
            {datePub && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {datePub}
              </span>
            )}
            {languageLabel && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                {languageLabel}
              </span>
            )}
            {volumeTitle && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-secondary)]">
                {volumeTitle}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <button
            onClick={() => setIsAiOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-green)] px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all duration-150 hover:bg-[var(--brand-green-dark)] hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            Ask AI About This Law
          </button>
          <a
            href={originalSourceUrl(act)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition-all duration-150 hover:border-[var(--brand-green)]/40 hover:text-[var(--brand-green)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            View Original Source
          </a>
        </div>
      </div>

      <div className="space-y-8">
        {act.sections.map((section) => {
          const cleanBody = stripNote(section.body);
          if (!cleanBody) return null;
          return (
            <section key={section.id} className="scroll-mt-6">
              {(section.section_number || section.heading) && (
                <h2 className="mb-2 text-lg font-semibold text-[var(--text-primary)]">
                  {section.section_number && (
                    <span className="text-[var(--brand-green)]">{section.section_number}. </span>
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

      <LawAiChat
        actTitle={act.title}
        actText={actText}
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
      />
    </div>
  );
}
