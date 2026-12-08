import "./formControls.css";

const formControlBaseClassName = `
  w-full
  min-w-0
  rounded-[var(--vs-radius-form-control)]
  border
  border-[color:var(--vs-color-border-default)]
  bg-[color:var(--vs-color-surface-card)]
  font-medium
  text-[color:var(--vs-color-text-primary)]
  outline-none
  transition-colors
  duration-150
  placeholder:text-[color:var(--vs-color-text-muted)]
  hover:border-[color:var(--vs-color-border-strong)]
  focus:border-[color:var(--vs-color-primary-500)]
  focus:ring-2
  focus:ring-[color:var(--vs-color-primary-500)]/15
  aria-[invalid=true]:border-[color:var(--vs-color-danger-500)]
  aria-[invalid=true]:focus:ring-[color:var(--vs-color-danger-500)]/15
  disabled:cursor-not-allowed
  disabled:bg-[color:var(--vs-color-surface-subtle)]
  disabled:text-[color:var(--vs-color-text-secondary)]
  read-only:bg-[color:var(--vs-color-surface-subtle)]
  read-only:text-[color:var(--vs-color-neutral-600)]
`;

const formControlTypographyClassName = "text-base sm:text-sm";

export const formControlClassName = `${formControlBaseClassName} h-[var(--vs-control-height-large)] px-[var(--vs-space-3)] ${formControlTypographyClassName}`;

export const formTextareaClassName = `${formControlBaseClassName} min-h-32 px-[var(--vs-space-3)] py-[var(--vs-space-2-5)] leading-5 ${formControlTypographyClassName}`;

export const formCodeControlClassName = `${formControlBaseClassName} h-[var(--vs-control-height-xlarge)] px-[var(--vs-space-3)] text-center text-xl font-semibold tracking-[0.45em]`;

export const formSurfaceClassName = "app-form-squircle";
