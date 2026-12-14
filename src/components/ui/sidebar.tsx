import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { ChevronDown } from "lucide-react";
import { NavLink } from "react-router-dom";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type SidebarContextValue = {
  open: boolean;
  state: "expanded" | "collapsed";
  setOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

type SidebarProviderProps = {
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpenMobile?: boolean;
  openMobile?: boolean;
  onOpenMobileChange?: (open: boolean) => void;
};

export const SidebarProvider = ({
  children,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  defaultOpenMobile = false,
  openMobile: controlledOpenMobile,
  onOpenMobileChange,
}: SidebarProviderProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [uncontrolledOpenMobile, setUncontrolledOpenMobile] =
    useState(defaultOpenMobile);
  const [isMobile, setIsMobile] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const open = controlledOpen ?? uncontrolledOpen;
  const openMobile = controlledOpenMobile ?? uncontrolledOpenMobile;
  const state = open ? "expanded" : "collapsed";

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
    },
    [controlledOpen, onOpenChange],
  );

  const setOpenMobile = useCallback(
    (nextOpen: boolean) => {
      if (controlledOpenMobile === undefined) {
        setUncontrolledOpenMobile(nextOpen);
      }
      onOpenMobileChange?.(nextOpen);
    },
    [controlledOpenMobile, onOpenMobileChange],
  );

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setOpenMobile(!openMobile);
    } else {
      setOpen(!open);
    }
  }, [isMobile, open, openMobile, setOpen, setOpenMobile]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateIsMobile = () => setIsMobile(mediaQuery.matches);

    updateIsMobile();
    mediaQuery.addEventListener("change", updateIsMobile);
    return () => mediaQuery.removeEventListener("change", updateIsMobile);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      const isEditingText =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.matches("input, textarea, select"));
      const modifierPressed = event.metaKey || event.ctrlKey;

      if (modifierPressed && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if (event.key === "/" && !modifierPressed && !event.altKey && !isEditingText) {
        event.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if (
        modifierPressed &&
        event.key.toLowerCase() === "b" &&
        !isEditingText
      ) {
        event.preventDefault();
        toggleSidebar();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar]);

  const contextValue = useMemo<SidebarContextValue>(
    () => ({
      open,
      state,
      setOpen,
      toggleSidebar,
      openMobile,
      setOpenMobile,
      isMobile,
      commandPaletteOpen,
      setCommandPaletteOpen,
      searchQuery,
      setSearchQuery,
    }),
    [
      commandPaletteOpen,
      isMobile,
      open,
      openMobile,
      searchQuery,
      setOpen,
      setOpenMobile,
      state,
      toggleSidebar,
    ],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      {children}
    </SidebarContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useSidebar = () => {
  const context = useContext(SidebarContext);

  if (!context) {
    throw new Error("useSidebar must be used within SidebarProvider");
  }

  return context;
};

type SidebarProps = HTMLAttributes<HTMLElement> & {
  mobile?: boolean;
};

export const Sidebar = ({
  children,
  className,
  mobile = false,
  onKeyDown,
  ...props
}: SidebarProps) => {
  const { open, state, openMobile, setOpenMobile } = useSidebar();
  const mobileSidebarRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobile || !openMobile) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => {
      mobileSidebarRef.current
        ?.querySelector<HTMLElement>(
          "[data-sidebar-autofocus], button:not([disabled]), a[href], input:not([disabled])",
        )
        ?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousBodyOverflow;
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [mobile, openMobile]);

  const handleMobileKeyDown = (
    event: React.KeyboardEvent<HTMLElement>,
  ) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) {
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpenMobile(false);
      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const focusableElements = Array.from(
      mobileSidebarRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    );
    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];

    if (!first || !last) {
      event.preventDefault();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (mobile) {
    if (!openMobile) {
      return null;
    }

    return (
      <div
        data-slot="sidebar-mobile-overlay"
        data-state="open"
        className="fixed! inset-0! z-[50]!"
      >
        <button
          type="button"
          aria-label="Fermer la navigation"
          tabIndex={-1}
          onClick={() => setOpenMobile(false)}
          className="absolute! inset-0! bg-[color:var(--vs-color-overlay-backdrop)]! backdrop-blur-[var(--vs-blur-subtle)]!"
        />
        <aside
          {...props}
          ref={mobileSidebarRef}
          data-slot="sidebar"
          data-mobile="true"
          data-state="expanded"
          role="dialog"
          aria-modal="true"
          aria-label={props["aria-label"] ?? "Navigation du tableau de bord"}
          onKeyDown={handleMobileKeyDown}
          className={cn(
            "absolute! inset-y-0! left-0! z-[60]! flex! h-dvh! w-[var(--vs-size-sidebar-width)]! max-w-[86vw]! flex-col! overflow-visible! bg-[color:var(--vs-color-surface-sidebar)]! text-[color:var(--vs-color-text-secondary)]! shadow-[var(--vs-shadow-utility-md)]! motion-safe:animate-in motion-safe:slide-in-from-left motion-safe:duration-200!",
            className,
          )}
        >
          {children}
        </aside>
      </div>
    );
  }

  return (
    <aside
      {...props}
      data-slot="sidebar"
      data-state={state}
      data-collapsible={open ? "none" : "icon"}
      className={cn(
        "group/sidebar relative! flex! h-screen! min-h-0! shrink-0! flex-col! overflow-visible! border-r! border-[color:var(--vs-color-border-subtle)]! bg-[color:var(--vs-color-surface-sidebar)]! text-[color:var(--vs-color-text-secondary)]! transition-[width]! duration-[var(--vs-transition-fast)]! ease-out! motion-reduce:transition-none!",
        open
          ? "w-[var(--vs-size-sidebar-width)]!"
          : "w-[var(--vs-size-sidebar-collapsed-width)]!",
        className,
      )}
    >
      {children}
    </aside>
  );
};

export const SidebarHeader = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    {...props}
    data-slot="sidebar-header"
    className={cn(
      "flex! h-[var(--vs-size-sidebar-header-height)]! shrink-0! items-center! justify-between! border-b! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-4)]!",
      className,
    )}
  >
    {children}
  </div>
);

export const SidebarContent = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    {...props}
    data-slot="sidebar-content"
    className={cn(
      "min-h-0! flex-1! overflow-y-auto! overscroll-contain! px-[var(--vs-space-2)]! py-[var(--vs-space-2)]!",
      className,
    )}
  >
    {children}
  </div>
);

export const SidebarFooter = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    {...props}
    data-slot="sidebar-footer"
    className={cn(
      "shrink-0! border-t! border-[color:var(--vs-color-border-subtle)]! px-[var(--vs-space-2)]! py-[var(--vs-space-2)]!",
      className,
    )}
  >
    {children}
  </div>
);

type SidebarGroupContextValue = {
  collapsible: boolean;
  open: boolean;
  toggle: () => void;
};

const SidebarGroupContext =
  createContext<SidebarGroupContextValue | null>(null);

type SidebarGroupProps = HTMLAttributes<HTMLDivElement> & {
  collapsible?: boolean;
  defaultOpen?: boolean;
  forceOpen?: boolean;
};

export const SidebarGroup = ({
  children,
  className,
  collapsible = false,
  defaultOpen = true,
  forceOpen,
  ...props
}: SidebarGroupProps) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = forceOpen ?? uncontrolledOpen;
  const toggle = useCallback(() => {
    if (collapsible && forceOpen === undefined) {
      setUncontrolledOpen((previous) => !previous);
    }
  }, [collapsible, forceOpen]);
  const contextValue = useMemo(
    () => ({ collapsible, open, toggle }),
    [collapsible, open, toggle],
  );

  return (
    <SidebarGroupContext.Provider value={contextValue}>
      <div
        {...props}
        data-slot="sidebar-group"
        data-state={open ? "open" : "closed"}
        className={cn("group/sidebar-group relative! min-w-0!", className)}
      >
        {children}
      </div>
    </SidebarGroupContext.Provider>
  );
};

type SidebarGroupLabelProps = {
  children?: ReactNode;
  className?: string;
  mobile?: boolean;
  "aria-label"?: string;
  id?: string;
  title?: string;
};

export const SidebarGroupLabel = ({
  children,
  className,
  mobile = false,
  ...props
}: SidebarGroupLabelProps) => {
  const { state } = useSidebar();
  const group = useContext(SidebarGroupContext);
  const labelClassName = cn(
    "mb-[var(--vs-space-1)]! flex! h-7! min-w-0! items-center! px-[var(--vs-space-2)]! app-caption text-[length:var(--vs-font-size-12)]! font-medium! uppercase! tracking-[var(--vs-letter-spacing-wide)]! text-[color:var(--vs-color-text-secondary)]!",
    state === "collapsed" && !mobile && "hidden!",
    className,
  );

  if (group?.collapsible) {
    return (
      <button
        {...props}
        type="button"
        data-slot="sidebar-group-label"
        aria-label={props["aria-label"] ?? (typeof children === "string" ? children : undefined)}
        aria-expanded={group.open}
        onClick={group.toggle}
        className={cn(labelClassName, "w-full! justify-between! text-left!")}
      >
        <span className="truncate!">{children}</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={cn(
            "shrink-0! transition-transform! motion-reduce:transition-none!",
            group.open && "rotate-180!",
          )}
        />
      </button>
    );
  }

  return (
    <div {...props} data-slot="sidebar-group-label" className={labelClassName}>
      {children}
    </div>
  );
};

export const SidebarGroupAction = ({
  className,
  mobile = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { mobile?: boolean }) => {
  const { state } = useSidebar();

  return (
    <button
      {...props}
      type={props.type ?? "button"}
      data-slot="sidebar-group-action"
      className={cn(
        "absolute! right-[var(--vs-space-2)]! top-1/2! flex! h-6! w-6! -translate-y-1/2! items-center! justify-center! rounded-[var(--vs-radius-md)]! text-[color:var(--vs-color-text-muted)]! transition-colors! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-[color:var(--vs-color-focus-ring)]!",
        state === "collapsed" && !mobile && "hidden!",
        className,
      )}
    />
  );
};

export const SidebarGroupContent = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => {
  const group = useContext(SidebarGroupContext);

  if (group && !group.open) {
    return null;
  }

  return (
    <div
      {...props}
      data-slot="sidebar-group-content"
      className={cn("min-w-0!", className)}
    >
      {children}
    </div>
  );
};

export const SidebarMenu = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLUListElement>) => (
  <ul
    {...props}
    data-slot="sidebar-menu"
    className={cn("space-y-[var(--vs-space-1)]!", className)}
  >
    {children}
  </ul>
);

export const SidebarMenuItem = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLLIElement>) => (
  <li
    {...props}
    data-slot="sidebar-menu-item"
    className={cn("group/sidebar-menu-item relative! min-w-0!", className)}
  >
    {children}
  </li>
);

type SidebarMenuButtonProps = Omit<
  React.ComponentProps<typeof NavLink>,
  "className" | "to" | "end"
> & {
  to: string;
  label: string;
  icon: LucideIcon;
  matchChildren?: boolean;
  mobile?: boolean;
  linkRef?: Ref<HTMLAnchorElement>;
  className?: string;
};

export const SidebarMenuButton = ({
  to,
  label,
  icon: Icon,
  matchChildren = false,
  mobile = false,
  linkRef,
  className,
  ...props
}: SidebarMenuButtonProps) => {
  const { state } = useSidebar();
  const tooltipId = useId();
  const collapsed = state === "collapsed" && !mobile;

  return (
    <NavLink
      {...props}
      ref={linkRef}
      to={to}
      end={!matchChildren}
      aria-label={label}
      aria-describedby={collapsed ? tooltipId : undefined}
      title={collapsed ? label : undefined}
      data-slot="sidebar-menu-button"
      className={({ isActive }) =>
        cn(
          "group/menu-button relative! flex! h-9! w-full! min-w-0! cursor-pointer! items-center! gap-[var(--vs-space-2)]! rounded-[var(--vs-radius-md)]! px-[var(--vs-space-2)]! text-left! app-button-text text-[color:var(--vs-color-text-secondary)]! transition-colors! duration-[var(--vs-transition-fast)]! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-[color:var(--vs-color-focus-ring)]! focus-visible:ring-offset-2! focus-visible:ring-offset-[color:var(--vs-color-surface-sidebar)]! motion-reduce:transition-none!",
          isActive
            ? "bg-[color:var(--vs-color-surface-nav-active)]! font-semibold! text-[color:var(--vs-color-text-primary)]!"
            : "hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]!",
          collapsed && "justify-center! px-0!",
          className,
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute! left-0! top-1/2! h-4! w-0.5! -translate-y-1/2! rounded-r-full! transition-opacity! motion-reduce:transition-none!",
              isActive
                ? "bg-[color:var(--vs-color-action-link-text)]! opacity-100!"
                : "opacity-0!",
            )}
          />
          <Icon
            size={17}
            strokeWidth={1.8}
            aria-hidden="true"
            className={cn(
              "shrink-0!",
              isActive
                ? "text-[color:var(--vs-color-action-link-text)]!"
                : "text-[color:var(--vs-color-text-secondary)]! group-hover/menu-button:text-[color:var(--vs-color-text-primary)]!",
            )}
          />
          {!collapsed && <span className="min-w-0! flex-1! truncate!">{label}</span>}
          {collapsed && (
            <span
              id={tooltipId}
              role="tooltip"
              className="
                pointer-events-none!
                absolute!
                left-full!
                top-1/2!
                z-[70]!
                ml-[var(--vs-space-2)]!
                -translate-y-1/2!
                whitespace-nowrap!
                rounded-[var(--vs-radius-md)]!
                border!
                border-[color:var(--vs-color-border-default)]!
                bg-[color:var(--vs-color-surface-card)]!
                px-[var(--vs-space-2)]!
                py-[var(--vs-space-1)]!
                app-caption
                text-[color:var(--vs-color-text-primary)]!
                opacity-0!
                shadow-[var(--vs-shadow-utility-sm)]!
                transition-opacity!
                group-hover/menu-button:opacity-100!
                group-focus-visible/menu-button:opacity-100!
              "
            >
              {label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};

export const SidebarMenuAction = ({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...props}
    type={props.type ?? "button"}
    data-slot="sidebar-menu-action"
    className={cn(
      "absolute! right-[var(--vs-space-1)]! top-1/2! z-10! flex! h-7! w-7! -translate-y-1/2! items-center! justify-center! rounded-[var(--vs-radius-md)]! text-[color:var(--vs-color-text-muted)]! transition-colors! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-[color:var(--vs-color-focus-ring)]!",
      className,
    )}
  />
);

export const SidebarMenuBadge = ({
  children,
  className,
  mobile = false,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { mobile?: boolean }) => {
  const { state } = useSidebar();
  const collapsed = state === "collapsed" && !mobile;

  return (
    <span
      {...props}
      data-slot="sidebar-menu-badge"
      className={cn(
        "ml-auto! app-caption text-[color:var(--vs-color-text-secondary)]!",
        collapsed &&
          "absolute! right-[var(--vs-space-1)]! top-[var(--vs-space-1)]! h-1.5! w-1.5! overflow-hidden! rounded-full! bg-[color:var(--vs-color-action-primary-background)]! text-transparent!",
        className,
      )}
    >
      {collapsed ? (
        <span className="sr-only!">{children}</span>
      ) : (
        children
      )}
    </span>
  );
};

export const SidebarMenuSub = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLUListElement>) => (
  <ul
    {...props}
    data-slot="sidebar-menu-sub"
    className={cn(
      "ml-[var(--vs-space-3)]! border-l! border-[color:var(--vs-color-border-subtle)]! pl-[var(--vs-space-2)]!",
      className,
    )}
  >
    {children}
  </ul>
);

export const SidebarMenuSubItem = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLLIElement>) => (
  <li
    {...props}
    data-slot="sidebar-menu-sub-item"
    className={cn("min-w-0!", className)}
  >
    {children}
  </li>
);

export const SidebarMenuSubButton = ({
  children,
  className,
  ...props
}: React.ComponentProps<typeof NavLink>) => (
  <NavLink
    {...props}
    data-slot="sidebar-menu-sub-button"
    className={(linkProps) =>
      cn(
        "flex! min-h-8! min-w-0! items-center! gap-[var(--vs-space-2)]! rounded-[var(--vs-radius-md)]! px-[var(--vs-space-2)]! app-button-text text-[color:var(--vs-color-text-secondary)]! transition-colors! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-[color:var(--vs-color-focus-ring)]! motion-reduce:transition-none!",
        linkProps.isActive &&
          "bg-[color:var(--vs-color-surface-nav-active)]! font-semibold! text-[color:var(--vs-color-text-primary)]!",
        typeof className === "function"
          ? className(linkProps)
          : className,
      )
    }
  >
    {children}
  </NavLink>
);

type SidebarTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  mobile?: boolean;
};

export const SidebarTrigger = ({
  children,
  className,
  mobile = false,
  onClick,
  type,
  ...props
}: SidebarTriggerProps) => {
  const { toggleSidebar, openMobile, setOpenMobile } = useSidebar();

  return (
    <button
      {...props}
      type={type ?? "button"}
      data-slot="sidebar-trigger"
      aria-expanded={mobile ? openMobile : undefined}
      onClick={(event) => {
        if (mobile) {
          setOpenMobile(!openMobile);
        } else {
          toggleSidebar();
        }
        onClick?.(event);
      }}
      className={cn(
        "inline-flex! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! text-[color:var(--vs-color-text-secondary)]! transition-colors! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-[color:var(--vs-color-focus-ring)]! motion-reduce:transition-none!",
        className,
      )}
    >
      {children}
    </button>
  );
};

export const SidebarRail = ({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => {
  const { open, setOpen } = useSidebar();

  return (
    <button
      {...props}
      type="button"
      data-slot="sidebar-rail"
      aria-label={open ? "Réduire la barre latérale" : "Développer la barre latérale"}
      title={open ? "Réduire la barre latérale" : "Développer la barre latérale"}
      onClick={() => setOpen(!open)}
      className={cn(
        "group/sidebar-rail absolute! inset-y-0! right-0! z-30! hidden! w-2! cursor-ew-resize! items-center! justify-center! lg:flex! focus-visible:outline-none! focus-visible:ring-2! focus-visible:ring-inset! focus-visible:ring-[color:var(--vs-color-focus-ring)]!",
        className,
      )}
    >
      <span className="h-full! w-px! bg-transparent! transition-colors! group-hover/sidebar-rail:bg-[color:var(--vs-color-border-strong)]! group-focus-visible/sidebar-rail:bg-[color:var(--vs-color-focus-ring)]! motion-reduce:transition-none!" />
    </button>
  );
};

export const SidebarInset = ({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    {...props}
    data-slot="sidebar-inset"
    className={cn("min-w-0! flex-1!", className)}
  >
    {children}
  </div>
);
