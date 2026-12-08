import React from "react";

interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: "default" | "primary" | "secondary" | "danger";
}

const Button = ({
  children,
  className = "",
  variant = "default",
  ...props
}: ButtonProps) => {
  const variantClassName = {
    default: `
      inline-flex
      app-button-text
      min-h-9
      cursor-pointer
      items-center
      justify-center
      gap-[var(--vs-space-2)]
      rounded-[var(--vs-radius-full)]
      border
      border-[color:var(--vs-color-primary-700)]
      bg-[color:var(--vs-color-action-primary-background)]
      px-[var(--vs-space-4)]
      py-[var(--vs-space-2)]
      text-[color:var(--vs-color-action-primary-text)]
      shadow-[var(--vs-shadow-utility-sm)]
      transition-all
      duration-200
      ease-in-out
      hover:bg-[color:var(--vs-color-action-primary-background-hover)]
      hover:shadow-[var(--vs-shadow-utility-default)]
      active:scale-95
      focus:outline-none
      focus:ring-2
      focus:ring-[color:var(--vs-color-primary-500)]/20
      focus:ring-offset-1
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
      sm:min-h-10
      sm:px-[var(--vs-space-5)]
      sm:py-[var(--vs-space-2-5)]
    `,
    primary: `
      inline-flex
      app-button-text
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-[var(--vs-space-1-5)]
      sm:gap-[var(--vs-space-3)]
      lg:gap-[var(--vs-space-4)]
      rounded-[var(--vs-radius-full)]
      bg-[color:var(--vs-color-action-primary-background)]
      px-[var(--vs-space-3-5)]
      text-[color:var(--vs-color-action-primary-text)]
      transition-all
      duration-150
      ease-in-out
      hover:bg-[color:var(--vs-color-action-primary-background-hover)]
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-[color:var(--vs-color-focus-ring)]
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
    `,
    secondary: `
      inline-flex
      app-button-text
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-[var(--vs-space-1-5)]
      sm:gap-[var(--vs-space-3)]
      lg:gap-[var(--vs-space-4)]
      rounded-[var(--vs-radius-full)]
      border
      border-[color:var(--vs-color-border-default)]
      bg-[color:var(--vs-color-surface-card)]
      px-[var(--vs-space-3-5)]
      text-[color:var(--vs-color-action-secondary-text)]
      transition-all
      duration-150
      ease-in-out
      hover:border-[color:var(--vs-color-border-strong)]
      hover:bg-[color:var(--vs-color-surface-subtle)]
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-[color:var(--vs-color-focus-ring)]
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
    `,
    danger: `
      inline-flex
      app-button-text
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-[var(--vs-space-1-5)]
      sm:gap-[var(--vs-space-3)]
      lg:gap-[var(--vs-space-4)]
      rounded-[var(--vs-radius-full)]
      bg-[color:var(--vs-color-action-danger-background)]
      px-[var(--vs-space-3-5)]
      text-[color:var(--vs-color-action-danger-text)]
      transition-all
      duration-150
      ease-in-out
      hover:bg-[color:var(--vs-color-action-danger-background)]
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-[color:var(--vs-color-action-danger-background)]
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
    `,
  }[variant];

  return (
    <button
      type="button"
      className={`${variantClassName} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;