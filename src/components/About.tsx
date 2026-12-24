import { version } from "../../package.json";
import { useLanguage } from "../i18n/LanguageContext";
import Panel from "./Panel";

const LINKS = [
  { labelKey: "lawsWebsite", text: "laws.sayed.app", href: "https://laws.sayed.app" },
  { labelKey: "sourceCode", text: "github.com/lawsofbangladesh/apps", href: "https://github.com/lawsofbangladesh/apps" },
  { labelKey: "privacyPolicy", text: "laws.sayed.app/privacy", href: "https://laws.sayed.app/privacy" },
];

const AUTHOR_LINKS = [
  { labelKey: "authorWebsite", text: "sayed.app", href: "https://sayed.app" },
  { labelKey: "help", text: "hello@sayed.app", href: "mailto:hello@sayed.app" },
];

export default function About() {
  const { t, n } = useLanguage();
  return (
    <div className="page">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{t("lawsOfBD")}</h1>
      <p className="mt-1 mb-6 text-[var(--text-secondary)]">{t("appVersion", { version: n(version) })}</p>

      <Panel title={t("aboutApp")} description={t("appSubtitle")}>
        <Links links={LINKS} />
        <p className="mt-5 text-sm text-[var(--text-tertiary)]">{t("disclaimer")}</p>
      </Panel>

      <Panel title="Abu Sayed" description={t("developerBio")}>
        <Links links={AUTHOR_LINKS} />
      </Panel>
    </div>
  );
}

function Links({ links }: { links: typeof LINKS }) {
  const { t } = useLanguage();
  return (
    <dl className="space-y-3">
      {links.map(({ labelKey, text, href }) => (
        <div key={href} className="sm:flex">
          <dt className="shrink-0 text-[var(--text-tertiary)] sm:w-48">{t(labelKey)}</dt>
          <dd className="break-all">
            <a href={href} target="_blank" rel="noopener noreferrer" className="link">
              {text}
            </a>
          </dd>
        </div>
      ))}
    </dl>
  );
}
