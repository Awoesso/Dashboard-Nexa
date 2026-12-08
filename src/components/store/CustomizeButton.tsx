import { Palette } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface CustomizeButtonProps {
  storeSlug: string | null | undefined;
}

export const CustomizeButton = ({ storeSlug }: CustomizeButtonProps) => {
  const navigate = useNavigate();
  const disabled = !storeSlug;

  const handleOpenEditor = () => {
    if (!storeSlug) return;
    navigate(`/editeur/${encodeURIComponent(storeSlug)}`);
  };

  return (
    <button
      type="button"
      onClick={handleOpenEditor}
      disabled={disabled}
      title={disabled ? "Enregistrez d’abord le nom et l’adresse de la boutique." : undefined}
      className="inline-flex items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-900)] px-[var(--vs-space-4)] py-[var(--vs-space-2-5)] text-xs font-bold text-[color:var(--vs-color-neutral-0)] shadow-[var(--vs-shadow-utility-sm)] transition-all hover:bg-[color:var(--vs-color-neutral-800)] hover:shadow-[var(--vs-shadow-utility-default)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Palette size={14} />
      <span>Personnaliser votre boutique</span>
    </button>
  );
};
