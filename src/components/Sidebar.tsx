interface SidebarProps {
  activePage: "home" | "settings";
  onNavigate: (page: "home" | "settings") => void;
}

export default function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="fixed top-0 left-0 z-20 flex h-full w-[var(--sidebar-width)] flex-col border-r border-[var(--border)] bg-[var(--bg-surface)]">
      {/* Logo */}
      <div className="flex h-16 items-center px-5">
        <div className="relative">
          <span className="text-xl font-bold tracking-tight text-[var(--brand-green)]">
            BDLaws
          </span>
          <span
            className="absolute -right-2.5 -top-0.5 h-2 w-2 rounded-full bg-[var(--brand-red)]"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        <NavButton
          label="🏠 Home"
          isActive={activePage === "home"}
          onClick={() => onNavigate("home")}
        />
        <NavButton
          label="⚙️ Settings"
          isActive={activePage === "settings"}
          onClick={() => onNavigate("settings")}
        />
      </nav>

      {/* Footer */}
      <div className="border-t border-[var(--border)] p-4">
        <p className="text-xs leading-relaxed text-[var(--text-tertiary)]">
          Bangladesh law reference
          <br />
          Offline-first database
        </p>
      </div>
    </aside>
  );
}

interface NavButtonProps {
  label: string;
  isActive: boolean;
  onClick: () => void;
}

function NavButton({ label, isActive, onClick }: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-green)] focus-visible:ring-offset-1 ${
        isActive
          ? "bg-[var(--brand-green-light)] text-[var(--brand-green)]"
          : "text-[var(--text-secondary)] hover:bg-[var(--brand-surface)] hover:text-[var(--text-primary)]"
      }`}
    >
      {isActive && (
        <span
          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-[var(--brand-green)]"
          aria-hidden="true"
        />
      )}
      <span className="truncate">{label}</span>
    </button>
  );
}
