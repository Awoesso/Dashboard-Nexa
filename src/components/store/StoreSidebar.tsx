import {
  Rocket,
  Settings2,
  Store,
} from "lucide-react";

export type StoreSection =
  | "overview"
  | "information"
  | "publication";

const sections: { id: StoreSection; label: string; icon: typeof Store }[] = [
  { id: "overview", label: "Vue d’ensemble", icon: Store },
  { id: "information", label: "Informations", icon: Settings2 },
  { id: "publication", label: "Publication", icon: Rocket },
];

type StoreSidebarProps = {
  activeSection: StoreSection;
  onSelect: (section: StoreSection) => void;
};

const StoreSidebar = ({ activeSection, onSelect }: StoreSidebarProps) => (
  <nav aria-label="Sections de la boutique" className="flex gap-[var(--vs-space-1)] overflow-x-auto border-b! border-[color:var(--vs-color-border-default)]! pb-[var(--vs-space-2)] lg:block lg:space-y-[var(--vs-space-1)] lg:border-0! lg:pb-0">
    {sections.map(({ id, label, icon: Icon }) => (
      <button
        key={id}
        type="button"
        onClick={() => onSelect(id)}
        aria-current={activeSection === id ? "page" : undefined}
        className={`inline-flex shrink-0 items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)]! px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] text-[length:var(--vs-font-size-11)]! font-medium! transition-colors! lg:flex lg:w-full ${activeSection === id ? "bg-[color:var(--vs-color-status-info-surface)]! text-[color:var(--vs-color-action-link-text-hover)]!" : "text-[color:var(--vs-color-neutral-600)]! hover:bg-[color:var(--vs-color-neutral-100)]! hover:text-[color:var(--vs-color-text-primary)]!"}`}
      >
        <Icon size={15} /> {label}
      </button>
    ))}
  </nav>
);

export default StoreSidebar;