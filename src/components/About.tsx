import avatar from "../assets/sayed.avif";

export default function About() {
  return (
    <div className="min-h-full p-6 lg:p-10 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-8">
        
        {/* App Info Section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mb-2">BDLaws</h1>
          <p className="text-[var(--text-secondary)] mb-4">
            v0.1.0 — Offline-first Bangladeshi law reference app.
          </p>
          <p className="text-sm text-[var(--text-tertiary)]">
            Laws sourced from{" "}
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
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 shadow-sm flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
          <img 
            src={avatar}
            alt="Abu Sayed" 
            className="w-32 h-32 rounded-lg object-cover shadow-sm ring-1 ring-[var(--border)] shrink-0"
          />
          <div className="flex-1 space-y-3">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Abu Sayed</h2>
              <p className="text-sm font-medium text-[var(--brand-green)] dark:text-emerald-400">Civil Engineer & Developer</p>
            </div>
            
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Civil Engineering graduate from CUET with a specialization in Structural Engineering and a strong interest in seismic-related research. Combining engineering knowledge with programming skills to develop practical solutions and contribute to research-driven projects.
            </p>

            <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-4 text-sm font-medium">
              <a 
                href="https://sayed.page" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[var(--text-tertiary)] hover:text-[var(--brand-green)] transition-colors"
              >
                Website
              </a>
              <a 
                href="https://github.com/abusayed0206" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[var(--text-tertiary)] hover:text-[var(--brand-green)] transition-colors"
              >
                GitHub
              </a>
              <a 
                href="https://www.linkedin.com/in/abu-sayed-ce" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[var(--text-tertiary)] hover:text-[var(--brand-green)] transition-colors"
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
