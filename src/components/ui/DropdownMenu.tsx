import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

type DropDownItem = {
  label: string;
};

type DropdownMenuProps = {
  items: DropDownItem[];
  trigger: ReactNode;
};

const DropdownMenu = ({
  items,
  trigger,
}: DropdownMenuProps) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-block">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] text-[color:var(--vs-color-neutral-600)] shadow-[var(--vs-shadow-utility-sm)] transition-all duration-200 hover:border-[color:var(--vs-color-border-strong)] hover:bg-[color:var(--vs-color-surface-subtle)] hover:text-[color:var(--vs-color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[color:var(--vs-color-warning-500)]/20"
      >
        {trigger}

        <ChevronDown
          size={14}
          className={`absolute -right-1 -bottom-1 rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-surface-card)] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 z-50 mt-[var(--vs-space-2)] w-52 origin-top-right rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-1-5)] shadow-[var(--vs-shadow-utility-xl)] ring-1 ring-[color:var(--vs-color-palette-black)]/5">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className="flex w-full items-center rounded-[var(--vs-radius-xl)] px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] text-left text-sm font-medium text-[color:var(--vs-color-neutral-700)] transition-colors hover:bg-[color:var(--vs-color-neutral-100)] hover:text-[color:var(--vs-color-text-primary)]"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DropdownMenu;