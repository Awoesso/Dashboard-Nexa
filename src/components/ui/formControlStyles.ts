import "./formControls.css";

const formControlBaseClassName = `
  w-full
  min-w-0
  rounded-[10px]
  border
  border-gray-200
  bg-white
  font-medium
  text-gray-900
  outline-none
  transition-colors
  duration-150
  placeholder:text-gray-400
  hover:border-gray-300
  focus:border-blue-500
  focus:ring-2
  focus:ring-blue-500/15
  aria-[invalid=true]:border-red-500
  aria-[invalid=true]:focus:ring-red-500/15
  disabled:cursor-not-allowed
  disabled:bg-gray-50
  disabled:text-gray-500
  read-only:bg-gray-50
  read-only:text-gray-600
`;

const formControlTypographyClassName = "text-base sm:text-sm";

export const formControlClassName = `${formControlBaseClassName} h-11 px-3 ${formControlTypographyClassName}`;

export const formTextareaClassName = `${formControlBaseClassName} min-h-32 px-3 py-2.5 leading-5 ${formControlTypographyClassName}`;

export const formCodeControlClassName = `${formControlBaseClassName} h-12 px-3 text-center text-xl font-semibold tracking-[0.45em]`;

export const formSurfaceClassName = "app-form-squircle";
