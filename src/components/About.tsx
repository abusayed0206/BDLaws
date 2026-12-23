import avatar from "../assets/sayed.avif";
import { version } from "../../package.json";
import { useLanguage } from "../i18n/LanguageContext";

export default function About() {
  const { t } = useLanguage();
  return (
    <div className="min-h-full p-4 sm:p-6 lg:p-10 flex flex-col items-center">
      <div className="w-full max-w-2xl flex-1 flex flex-col">
        
        {/* App Info Section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm mb-auto">
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mb-2">{t("lawsOfBD")}</h1>
          <p className="text-[var(--text-secondary)] mb-4">
            v{version} — {t("appSubtitle")}
          </p>
          <p className="text-sm text-[var(--text-tertiary)]">
            {t("lawsSourcedFrom")}
            <a
              href="https://laws.sayed.app"
              className="font-medium text-[var(--brand-green)] transition-colors hover:text-[var(--text-on-green-light)] dark:hover:text-white hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              laws.sayed.app
            </a>
          </p>
        </div>

        {/* Developer Profile Section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm flex flex-col gap-6 items-center text-center my-auto">
          <img 
            src={avatar}
            alt="Abu Sayed" 
            className="w-32 h-32 rounded-lg object-cover shadow-sm ring-1 ring-[var(--border)] shrink-0"
          />
          <div className="space-y-3 flex flex-col items-center w-full">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Abu Sayed</h2>
              <p className="text-sm font-medium text-[var(--brand-green)] dark:text-emerald-400">{t("developerTitle")}</p>
            </div>
            
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-lg text-center">
              {t("developerBio")}
            </p>

            <div className="pt-4 flex flex-col items-center gap-3 w-full max-w-[200px] text-sm font-medium">
              <a 
                href="https://sayed.dev" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-2 px-4 rounded-md border border-[var(--border)] bg-[var(--bg-surface-hover)] hover:border-[var(--brand-green)] hover:text-[var(--brand-green)] transition-all"
              >
                Website
              </a>
              <a 
                href="https://github.com/abusayed0206" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-2 px-4 rounded-md border border-[var(--border)] bg-[var(--bg-surface-hover)] hover:border-[var(--brand-green)] hover:text-[var(--brand-green)] transition-all"
              >
                GitHub
              </a>
              <a 
                href="https://www.linkedin.com/in/abu-sayed-ce" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-2 px-4 rounded-md border border-[var(--border)] bg-[var(--bg-surface-hover)] hover:border-[var(--brand-green)] hover:text-[var(--brand-green)] transition-all"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
