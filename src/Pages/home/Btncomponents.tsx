import { Link } from "react-router-dom";

interface BtncomponentsProps {
  label: string;
  to: string;
}

const Btncomponents = ({ label, to }: BtncomponentsProps) => {
  return (
    <Link
      to={to}
      className="public-cta inline-flex h-11 w-fit shrink-0 cursor-pointer items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--public-ink)] px-[var(--vs-space-5)] text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[color:var(--public-ink-hover)]"
    >
      <span className="relative overflow-hidden">
        <span className="public-cta-label block">{label}</span>
        <span
          className="public-cta-label-hover absolute inset-0 block"
          aria-hidden="true"
        >
          {label}
        </span>
      </span>
    </Link>
  );
};

export default Btncomponents;
