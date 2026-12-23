import bdLogo from "../assets/bd.png";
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
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export default function Sidebar({ activePage, onNavigate, isCollapsed, onToggleCollapse, theme, onToggleTheme }: SidebarProps) {
  const { language, setLanguage, t } = useLanguage();
  const themeIcon =
    theme === "light" ? (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
    ) : (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
    );

  return (
    <>
    <aside
      className="max-sm:hidden pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] sticky top-0 left-0 z-20 flex h-screen shrink-0 flex-col border-r border-[var(--border)] bg-[var(--bg-surface)] transition-all duration-300 ease-in-out"
      style={{ width: `calc(${isCollapsed ? "72px" : "240px"} + env(safe-area-inset-left, 0px))` }}
    >
      {/* Logo */}
      <div className={`flex h-16 w-full items-center transition-all duration-300 ${isCollapsed ? "justify-center px-0" : "px-5"}`}>
        <button 
          onClick={() => onNavigate("home")}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] rounded-lg"
          title="Go to Home"
        >
          {!isCollapsed ? (
            <img src={bdLogo} alt="Laws of Bangladesh" className="h-8 w-auto object-contain rounded-lg" />
          ) : (
            <img src={flagLogo} alt="Laws of Bangladesh" className="h-8 w-auto object-contain rounded-lg" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className={`flex-1 space-y-2 py-4 ${isCollapsed ? "px-2" : "px-3"}`}>
        {items.map(({ page, icon }) => (
          <NavButton
            key={page}
            icon={icon}
            label={t(page)}
            isActive={activePage === page}
            onClick={() => onNavigate(page)}
            isCollapsed={isCollapsed}
          />
        ))}
      </nav>

      {/* Footer / Toggle */}
      <div className={`border-t border-[var(--border)] flex flex-col gap-2 ${isCollapsed ? "p-1.5" : "p-3"}`}>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            className={`flex h-10 w-full items-center justify-center rounded-lg bg-[var(--brand-surface)] text-[var(--text-secondary)] font-medium transition-colors hover:bg-[var(--border)] hover:text-[var(--brand-green)] ${isCollapsed ? "text-xs tracking-tighter" : "text-sm"}`}
            title={language === "en" ? "Switch to Bengali" : "Switch to English"}
          >
            {language === "en" ? "বাংলা" : "English"}
          </button>
          
          <button
            onClick={onToggleTheme}
            className={`flex h-10 w-full items-center justify-center rounded-lg bg-[var(--brand-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--border)] hover:text-[var(--brand-green)]`}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          >
            {themeIcon}
            {!isCollapsed && <span className="ml-2 text-sm">{theme === "light" ? t("darkTheme") : t("lightTheme")}</span>}
          </button>

          <button
            onClick={onToggleCollapse}
            className={`flex h-10 w-full items-center justify-center rounded-lg bg-[var(--brand-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--border)] hover:text-[var(--brand-green)]`}
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? "»" : (
              <span className="flex items-center gap-2 text-sm">
                <span className="text-lg">«</span>
                <span>{t("collapse")}</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </aside>

    {/* Phones: the same buttons as a bottom bar, Home in the middle */}
    <nav className="sm:hidden fixed inset-x-0 bottom-0 z-20 flex border-t border-[var(--border)] bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom,0px)]">
      <BarButton label={theme === "light" ? t("darkTheme") : t("lightTheme")} onClick={onToggleTheme}>
        {themeIcon}
      </BarButton>
      <BarButton
        label={language === "en" ? "বাংলা" : "English"}
        onClick={() => setLanguage(language === "en" ? "bn" : "en")}
      >
        <span className="text-base font-semibold leading-5">{language === "en" ? "অ" : "A"}</span>
      </BarButton>
      {items.map(({ page, icon }) => (
        <BarButton key={page} label={t(page)} isActive={activePage === page} onClick={() => onNavigate(page)}>
          {page === "home" ? (
            <span className="-mt-2.5 -mb-0.5 flex h-8 w-14 items-center justify-center rounded-full bg-[var(--brand-green)] text-white dark:text-[var(--bg-page)]">
              {icon}
            </span>
          ) : (
            icon
          )}
        </BarButton>
      ))}
    </nav>
    </>
  );
}

interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  isCollapsed: boolean;
}

function NavButton({ icon, label, isActive, onClick, isCollapsed }: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      title={isCollapsed ? label : undefined}
      className={`relative flex w-full items-center ${isCollapsed ? "justify-center" : "gap-3"} rounded-lg py-2.5 text-left text-sm font-medium transition-all duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-1 ${
        isCollapsed ? "px-0" : "px-3"
      } ${
        isActive
          ? "bg-[var(--brand-green-light)] text-[var(--text-on-green-light)] shadow-sm"
          : "text-[var(--text-secondary)] hover:bg-[var(--brand-surface)] hover:text-[var(--text-primary)]"
      }`}
    >
      {isActive && (
        <span
          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-[var(--brand-green)]"
          aria-hidden="true"
        />
      )}
      <span className="text-lg">{icon}</span>
      {!isCollapsed && <span className="truncate">{label}</span>}
    </button>
  );
}

interface BarButtonProps {
  label: string;
  isActive?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

function BarButton({ label, isActive, onClick, children }: BarButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-green)] ${
        isActive ? "font-medium text-[var(--brand-green)]" : "text-[var(--text-secondary)]"
      }`}
    >
      {children}
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
