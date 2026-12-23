import { version } from "../../package.json";
import { useLanguage } from "../i18n/LanguageContext";

const LINKS = [
  { labelKey: "lawsWebsite", text: "laws.sayed.app", href: "https://laws.sayed.app" },
  { labelKey: "sourceCode", text: "github.com/abusayed0206/BDLaws", href: "https://github.com/abusayed0206/BDLaws" },
];

export default function About() {
  const { t } = useLanguage();
  return (
    <div className="min-h-full p-4 sm:p-6 lg:p-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h1 className="mb-2 text-2xl font-bold tracking-tight text-[var(--text-primary)]">{t("lawsOfBD")}</h1>
          <p className="mb-4 text-[var(--text-secondary)]">
            v{version} — {t("appSubtitle")}
          </p>
          <dl className="space-y-3 text-sm">
            {LINKS.map(({ labelKey, text, href }) => (
              <div key={href}>
                <dt className="text-[var(--text-secondary)]">{t(labelKey)}</dt>
                <dd>
                  <ExternalLink href={href}>{text}</ExternalLink>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-[var(--text-tertiary)]">{t("disclaimer")}</p>
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Abu Sayed</h2>
          <p className="mb-3 text-sm text-[var(--text-secondary)]">{t("developerBio")}</p>
          <p className="text-sm">
            <ExternalLink href="https://sayed.app">sayed.app</ExternalLink>
          </p>
        </section>
      </div>
    </div>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-medium text-[var(--brand-green)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)]"
    >
      {children}
    </a>
  );
}
