import { useMemo } from "react";

interface LinkifiedTextProps {
  text: string;
  onActClick: (actId: number) => void;
}

interface TextSegment {
  type: "text" | "link";
  content: string;
  actId?: number;
}

const LINK_REGEX = /\[([^\]]+)\]\(\/laws\/act-(\d+)(?:\s+"[^"]*")?\)/g;

export default function LinkifiedText({ text, onActClick }: LinkifiedTextProps) {
  const segments = useMemo<TextSegment[]>(() => {
    const result: TextSegment[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    // Reset regex state
    LINK_REGEX.lastIndex = 0;

    while ((match = LINK_REGEX.exec(text)) !== null) {
      // Push text before this link
      if (match.index > lastIndex) {
        result.push({ type: "text", content: text.slice(lastIndex, match.index) });
      }
      // Push the link
      result.push({
        type: "link",
        content: match[1], // link text
        actId: parseInt(match[2], 10), // act number
      });
      lastIndex = LINK_REGEX.lastIndex;
    }

    // Push remaining text
    if (lastIndex < text.length) {
      result.push({ type: "text", content: text.slice(lastIndex) });
    }

    return result;
  }, [text]);

  if (segments.length === 0) {
    return <>{text}</>;
  }

  return (
    <>
      {segments.map((seg, i) =>
        seg.type === "link" ? (
          <button
            key={i}
            onClick={(e) => {
              e.preventDefault();
              if (seg.actId != null) onActClick(seg.actId);
            }}
            className="text-[var(--brand-green)] underline decoration-[var(--brand-green)]/30 hover:decoration-[var(--brand-green)] transition-colors cursor-pointer font-medium"
          >
            {seg.content}
          </button>
        ) : (
          <span key={i}>{seg.content}</span>
        ),
      )}
    </>
  );
}
