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
                <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>
                {t("openInChatGPT")}
              </a>
              <a href={claudeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors">
                <svg role="img" viewBox="0 0 24 24" fill="#D97757" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>
                {t("openInClaude")}
              </a>
              <a href={perplexityUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-surface)] transition-colors">
                <svg role="img" viewBox="0 0 24 24" fill="#1FB8CD" className="h-4 w-4 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.3591v6.2005h1.1554v-6.0469l6.9318 6.1807v-6.4879h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z"/></svg>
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
