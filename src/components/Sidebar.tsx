import flagLogo from "../assets/flag.png";
import { useLanguage } from "../i18n/LanguageContext";

const items = [
  { page: "home", icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
  { page: "settings", icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg> },
  { page: "about", icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg> },
] as const;

interface SidebarProps {
  activePage: "home" | "settings" | "about";
  onNavigate: (page: "home" | "settings" | "about") => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export default function Sidebar({ activePage, onNavigate, theme, onToggleTheme }: SidebarProps) {
  const { language, setLanguage, t } = useLanguage();
  const themeIcon =
    theme === "light" ? (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
    );
  const languageButton = (
    <NavButton
      name="language"
      label={language === "en" ? "বাংলা" : "English"}
      onClick={() => setLanguage(language === "en" ? "bn" : "en")}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
    </NavButton>
  );
  const themeButton = (
    <NavButton name="theme" label={theme === "light" ? t("darkTheme") : t("lightTheme")} onClick={onToggleTheme}>
      {themeIcon}
    </NavButton>
  );

  return (
    <>
      {/* Wide windows: a labelled rail */}
      <aside
        className="sticky top-0 z-20 flex h-screen shrink-0 flex-col gap-1 border-r border-[var(--border)] bg-[var(--bg-surface)] pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] max-sm:hidden"
        style={{ width: "calc(88px + env(safe-area-inset-left, 0px))" }}
      >
        <img src={flagLogo} alt="" className="mx-auto my-3 h-7 rounded" />
        {items.map(({ page, icon }) => (
          <NavButton key={page} name={page} label={t(page)} isActive={activePage === page} onClick={() => onNavigate(page)}>
            {icon}
          </NavButton>
        ))}
        <div className="mt-auto flex flex-col gap-1 border-t border-[var(--border)] py-1">
          {languageButton}
          {themeButton}
        </div>
      </aside>

      {/* Phones: the same buttons as a bottom bar, Home in the middle */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex bg-[var(--bg-surface)] px-1 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-2px_16px_rgb(0_0_0/0.07)] sm:hidden">
        {themeButton}
        {languageButton}
        {items.map(({ page, icon }) => (
          <NavButton key={page} name={page} label={t(page)} isActive={activePage === page} onClick={() => onNavigate(page)}>
            {icon}
          </NavButton>
        ))}
      </nav>
    </>
  );
}

interface NavButtonProps {
  name: string;
  label: string;
  isActive?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function NavButton({ name, label, isActive, onClick, children }: NavButtonProps) {
  return (
    <button
      data-test={`nav-${name}`}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`group flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-xs font-medium -outline-offset-2 transition-colors [-webkit-tap-highlight-color:transparent] max-sm:flex-1 ${
        isActive
          ? "text-[var(--brand-green)] sm:bg-[var(--brand-green-light)]"
          : "text-[var(--text-secondary)] hover:text-[var(--brand-green)]"
      }`}
    >
      {/* On phones a soft shape behind the icon marks the open page and answers a touch */}
      <span
        className={`flex items-center justify-center transition-colors max-sm:h-8 max-sm:w-14 max-sm:rounded-full ${
          isActive ? "max-sm:bg-[var(--brand-green-light)]" : "max-sm:group-active:bg-[var(--border)]"
        }`}
      >
        {children}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
