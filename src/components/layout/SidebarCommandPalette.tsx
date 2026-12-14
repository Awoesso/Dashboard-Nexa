import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { filterSidebarNavigation } from "./sidebarNavigation";
import { useSidebar } from "@/components/ui/sidebar";

const SidebarCommandPalette = () => {
  const navigate = useNavigate();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    searchQuery,
    setSearchQuery,
  } = useSidebar();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [selection, setSelection] = useState({
    query: "",
    isOpen: false,
    index: 0,
  });

  const filteredGroups = useMemo(
    () => filterSidebarNavigation(searchQuery),
    [searchQuery],
  );
  const results = useMemo(
    () => filteredGroups.flatMap((group) => group.items),
    [filteredGroups],
  );
  const resultIndexByPath = useMemo(
    () => new Map(results.map((item, index) => [item.path, index])),
    [results],
  );
  const activeIndex =
    selection.query === searchQuery &&
    selection.isOpen === commandPaletteOpen
      ? selection.index
      : 0;
  const activeResultId =
    results.length > 0
      ? `sidebar-command-result-${activeIndex}`
      : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (commandPaletteOpen && !dialog.open) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      dialog.showModal();
      searchInputRef.current?.focus();
    } else if (!commandPaletteOpen && dialog.open) {
      dialog.close();
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    }
  }, [commandPaletteOpen]);

  const selectResult = (index: number) => {
    const item = results[index];
    if (!item) return;

    setCommandPaletteOpen(false);
    setSearchQuery("");
    navigate(item.path);
  };

  const handleSearchKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setSelection((previous) => {
        const index =
          previous.query === searchQuery &&
          previous.isOpen === commandPaletteOpen
            ? previous.index
            : 0;
        return {
          query: searchQuery,
          isOpen: commandPaletteOpen,
          index: (index + 1) % results.length,
        };
      });
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setSelection((previous) => {
        const index =
          previous.query === searchQuery &&
          previous.isOpen === commandPaletteOpen
            ? previous.index
            : 0;
        return {
          query: searchQuery,
          isOpen: commandPaletteOpen,
          index: (index - 1 + results.length) % results.length,
        };
      });
    } else if (event.key === "Enter" && results.length > 0) {
      event.preventDefault();
      selectResult(activeIndex);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sidebar-command-title"
      aria-describedby="sidebar-command-description"
      onCancel={(event) => {
        event.preventDefault();
        setCommandPaletteOpen(false);
      }}
      onClose={() => setCommandPaletteOpen(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          setCommandPaletteOpen(false);
        }
      }}
      className="
        fixed!
        left-1/2!
        top-[10vh]!
        m-0!
        max-h-[82vh]!
        w-[min(94vw,42rem)]!
        -translate-x-1/2!
        overflow-hidden!
        rounded-[var(--vs-radius-2xl)]!
        border!
        border-[color:var(--vs-color-border-default)]!
        bg-[color:var(--vs-color-surface-card)]!
        p-0!
        text-[color:var(--vs-color-text-primary)]!
        shadow-[var(--vs-shadow-utility-lg)]!
        backdrop:bg-[color:var(--vs-color-overlay-backdrop)]!
        backdrop:backdrop-blur-[var(--vs-blur-subtle)]!
      "
    >
      <h2 id="sidebar-command-title" className="sr-only!">
        Navigation rapide
      </h2>
      <p id="sidebar-command-description" className="sr-only!">
        Recherchez une page et utilisez les flèches pour sélectionner une
        destination.
      </p>

      <div className="flex! h-12! items-center! gap-[var(--vs-space-3)]! border-b! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]!">
        <Search
          size={17}
          aria-hidden="true"
          className="shrink-0! text-[color:var(--vs-color-text-muted)]!"
        />
        <input
          ref={searchInputRef}
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={commandPaletteOpen}
          aria-controls="sidebar-command-results"
          aria-activedescendant={activeResultId}
          placeholder="Rechercher une page…"
          className="
            h-full!
            min-w-0!
            flex-1!
            bg-transparent!
            app-body-copy
            text-[color:var(--vs-color-text-primary)]!
            outline-none!
            placeholder:text-[color:var(--vs-color-text-muted)]!
          "
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={() => {
              setSearchQuery("");
              searchInputRef.current?.focus();
            }}
            className="
              flex!
              h-8!
              w-8!
              shrink-0!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-md)]!
              text-[color:var(--vs-color-text-muted)]!
              transition-colors!
              hover:bg-[color:var(--vs-color-state-hover-surface)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              focus-visible:outline-none!
              focus-visible:ring-2!
              focus-visible:ring-[color:var(--vs-color-focus-ring)]!
            "
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
        <kbd className="rounded-[var(--vs-radius-sm)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-subtle)]! px-[var(--vs-space-2)]! py-[var(--vs-space-1)]! app-caption">
          Esc
        </kbd>
      </div>

      <div
        id="sidebar-command-results"
        role="listbox"
        aria-label="Pages correspondantes"
        className="max-h-[min(60vh,28rem)]! overflow-y-auto! p-[var(--vs-space-2)]!"
      >
        {results.length === 0 ? (
          <p
            role="status"
            className="px-[var(--vs-space-3)]! py-[var(--vs-space-6)]! text-center! app-body-copy text-[color:var(--vs-color-text-secondary)]!"
          >
            Aucune page ne correspond à cette recherche.
          </p>
        ) : (
          filteredGroups.map((group) => (
            <div
              key={group.id}
              role="group"
              aria-label={group.label}
              className="mb-[var(--vs-space-2)]! last:mb-0!"
            >
              <p className="px-[var(--vs-space-3)]! py-[var(--vs-space-2)]! app-caption text-[length:var(--vs-font-size-11)]! font-semibold! uppercase! tracking-[var(--vs-letter-spacing-wide)]!">
                {group.label}
              </p>
              {group.items.map((item) => {
                const index = resultIndexByPath.get(item.path) ?? 0;
                const Icon = item.icon;
                const active = activeIndex === index;

                return (
                  <button
                    key={item.path}
                    id={`sidebar-command-result-${index}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() =>
                      setSelection({
                        query: searchQuery,
                        isOpen: commandPaletteOpen,
                        index,
                      })
                    }
                    onClick={() => selectResult(index)}
                    className={`
                      flex!
                      min-h-10!
                      w-full!
                      items-center!
                      gap-[var(--vs-space-3)]!
                      rounded-[var(--vs-radius-lg)]!
                      px-[var(--vs-space-3)]!
                      py-[var(--vs-space-2)]!
                      text-left!
                      app-body-copy
                      transition-colors!
                      motion-reduce:transition-none!
                      ${
                        active
                          ? "bg-[color:var(--vs-color-surface-subtle)]! text-[color:var(--vs-color-text-primary)]!"
                          : "text-[color:var(--vs-color-text-secondary)]! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]!"
                      }
                    `}
                  >
                    <Icon
                      size={17}
                      aria-hidden="true"
                      className={
                        active
                          ? "text-[color:var(--vs-color-action-link-text)]!"
                          : "text-[color:var(--vs-color-text-muted)]!"
                      }
                    />
                    <span className="min-w-0! flex-1! truncate!">
                      {item.label}
                    </span>
                    {active && (
                      <span className="app-caption shrink-0!">
                        Entrée
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="flex! items-center! justify-between! border-t! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]! py-[var(--vs-space-2)]! app-caption">
        <span>Navigation des pages</span>
        <span className="flex! items-center! gap-[var(--vs-space-2)]!">
          <kbd className="rounded-[var(--vs-radius-sm)]! border! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-1-5)]! py-0.5!">
            ↑
          </kbd>
          <kbd className="rounded-[var(--vs-radius-sm)]! border! border-[color:var(--vs-color-border-default)]! px-[var(--vs-space-1-5)]! py-0.5!">
            ↓
          </kbd>
          <span>Choisir</span>
        </span>
      </div>
    </dialog>
  );
};

export default SidebarCommandPalette;
