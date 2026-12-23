import { useEffect, useMemo, useRef } from "react";

interface LinkifiedTextProps {
  text: string;
  onActClick: (actId: number) => void;
}

const LINK_REGEX = /\[([^\]]+)\]\(\/laws\/act-(\d+)(?:\s+"[^"]*")?\)/g;
/** Characters that markdown escapes, such as 1\\. */
const ESCAPED_REGEX = /\\([\\`*_{}[\]()#+\-.!>~|])/g;
const BOLD_REGEX = /\*\*([^*]+)\*\*/g;

/** A search result shows a piece of the text, where links and headings are only noise. */
export function cleanSnippet(snippet: string) {
  return snippet
    .replace(/\]\(\/laws\/[^)]*\)/g, "]")
    .replace(/^#{1,6} +/gm, "")
    .replace(ESCAPED_REGEX, "$1");
}

export default function LinkifiedText({ text, onActClick }: LinkifiedTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const htmlContent = useMemo(() => {
    let processed = text.replace(LINK_REGEX, (_match, title, id) => {
      return `<a href="#" class="internal-act-link text-[var(--brand-green)] underline decoration-[var(--brand-green)]/30 hover:decoration-[var(--brand-green)] transition-colors cursor-pointer font-medium" data-act-id="${id}">${title}</a>`;
    });
    
    // Wrap footnote definitions so they can be individually highlighted
    const FOOTNOTE_DEF_REGEX = /(<a id="fn-\d+"><\/a>[\s\S]*?)(?=<a id="fn-\d+"><\/a>|<Note>|$)/g;
    processed = processed.replace(FOOTNOTE_DEF_REGEX, '<div class="footnote-definition transition-all duration-700 rounded-lg p-3 -mx-3 mb-2">$1</div>');
    
    // Support basic markdown bolding
    processed = processed.replace(BOLD_REGEX, '<strong>$1</strong>');

    // Chapter headings (## Chapter I) and escaped characters (1\\.) are also markdown
    processed = processed.replace(/^#{1,6} +(.+)$/gm, '<strong class="text-[var(--text-primary)]">$1</strong>');
    processed = processed.replace(ESCAPED_REGEX, "$1");
    
    return processed;
  }, [text]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // Handle internal act links
      const actLink = target.closest(".internal-act-link");
      if (actLink) {
        e.preventDefault();
        const actId = actLink.getAttribute("data-act-id");
        if (actId) onActClick(parseInt(actId, 10));
        return;
      }

      // Handle footnote links (e.g. href="#fn-1")
      const anchor = target.closest("a");
      if (anchor && anchor.hash && anchor.hash.startsWith("#fn")) {
        e.preventDefault();
        const fnId = anchor.hash.substring(1); // remove '#'
        const fnElement = document.getElementById(fnId);
        
        if (fnElement) {
          const footnoteWrapper = fnElement.closest('.footnote-definition') as HTMLElement;
          const targetElement = footnoteWrapper || fnElement.parentElement || fnElement;

          // Smooth scroll to the footnote definition
          targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
          
          // Apply a vivid, distinct highlight effect
          targetElement.style.transition = "all 0.3s ease";
          targetElement.style.backgroundColor = "var(--brand-green-light)";
          targetElement.style.boxShadow = "0 0 0 2px var(--brand-green), 0 4px 6px -1px rgba(0, 0, 0, 0.1)";
          
          setTimeout(() => {
            targetElement.style.transition = "all 2s ease";
            targetElement.style.backgroundColor = "transparent";
            targetElement.style.boxShadow = "none";
          }, 2500);
        }
      }
    };

    container.addEventListener("click", handleClick);
    return () => container.removeEventListener("click", handleClick);
  }, [onActClick]);

  return <div ref={containerRef} className="parsed-html-content" dangerouslySetInnerHTML={{ __html: htmlContent }} />;
}
