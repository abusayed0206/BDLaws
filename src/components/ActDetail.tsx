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
                <a href={chatGptUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"/></svg>
                  {t("openInChatGPT")}
                </a>
                <a href={claudeUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  <svg role="img" viewBox="0 0 24 24" fill="#D97757" className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>
                  {t("openInClaude")}
                </a>
                <a href={perplexityUrl} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)]">
                  <svg role="img" viewBox="0 0 24 24" fill="#1FB8CD" className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.3591v6.2005h1.1554v-6.0469l6.9318 6.1807v-6.4879h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z"/></svg>
                  {t("openInPerplexity")}
                </a>
                <a href={`https://laws.sayed.app/laws/act-${act.id}.md`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--brand-green-light)] border-t border-[var(--border)]">
                  <svg role="img" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg"><path d="M22.128 3H1.871c-1.033 0-1.871.838-1.871 1.872v14.256C0 20.162.838 21 1.871 21h20.257c1.034 0 1.872-.838 1.872-1.872V4.872C24 3.838 23.162 3 22.128 3zM10.887 16.5H8.343V10.74L6.42 13.5H5.438l-1.923-2.76v5.76H1.144V7.5h2.374l2.4 3.475 2.4-3.475h2.569v9zM22.856 16.5h-5.269V7.5h2.372v5.782h2.897L19.98 16.5z"/></svg>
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
