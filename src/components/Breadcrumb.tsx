export interface BreadcrumbItem {
  label: string;
  onClick: () => void;
}

export default function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center text-sm text-[var(--text-tertiary)]">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center">
            {index > 0 && <span aria-hidden="true" className="px-2">/</span>}
            <button onClick={item.onClick} className="min-h-9 hover:text-[var(--brand-green)] hover:underline">
              {item.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
