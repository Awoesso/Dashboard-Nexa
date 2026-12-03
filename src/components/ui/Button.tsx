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
      min-h-9
      cursor-pointer
      items-center
      justify-center
      gap-2
      rounded-full
      border
      border-blue-700
      bg-blue-600
      px-4
      py-2
      text-[12px]!
      font-semibold
      leading-none
      text-white
      shadow-sm
      transition-all
      duration-200
      ease-in-out
      hover:bg-blue-700
      hover:shadow
      active:scale-95
      focus:outline-none
      focus:ring-2
      focus:ring-blue-500/20
      focus:ring-offset-1
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
      sm:min-h-10
      sm:px-5
      sm:py-2.5
      sm:text-sm!
    `,
    primary: `
      inline-flex
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-1.5
      sm:gap-3
      lg:gap-4
      rounded-full
      bg-blue-600
      px-3.5
      text-[10px]!
      font-semibold
      leading-none
      text-white
      transition-all
      duration-150
      ease-in-out
      hover:bg-blue-700
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-blue-600
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
      sm:text-[11px]!
    `,
    secondary: `
      inline-flex
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-1.5
      sm:gap-3
      lg:gap-4
      rounded-full
      border
      border-gray-200
      bg-white
      px-3.5
      text-[10px]!
      font-semibold
      leading-none
      text-gray-700
      transition-all
      duration-150
      ease-in-out
      hover:border-gray-300
      hover:bg-gray-50
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-blue-600
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
      sm:text-[11px]!
    `,
    danger: `
      inline-flex
      h-9
      min-h-9
      cursor-pointer
      shrink-0
      items-center
      justify-center
      gap-1.5
      sm:gap-3
      lg:gap-4
      rounded-full
      bg-red-600
      px-3.5
      text-[10px]!
      font-semibold
      leading-none
      text-white
      transition-all
      duration-150
      ease-in-out
      hover:bg-red-700
      active:scale-[0.99]
      focus-visible:outline-none
      focus-visible:ring-2
      focus-visible:ring-red-600
      focus-visible:ring-offset-2
      disabled:pointer-events-none
      disabled:cursor-not-allowed
      disabled:opacity-50
      sm:text-[11px]!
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