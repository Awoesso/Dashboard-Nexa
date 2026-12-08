import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import Button from "@/components/ui/Button";
const NotFound = () => {
  const navigate = useNavigate();
  return (
    <main className="min-h-screen bg-[color:var(--vs-color-surface-card)] flex items-center justify-center px-[var(--vs-space-5)] py-[var(--vs-space-10)]">
      {" "}
      <div className="w-full max-w-md text-center">
        {" "}
        {/* 404 */}{" "}
        <div className="mb-[var(--vs-space-8)]">
          {" "}
          <span className="text-8xl sm:text-9xl font-bold tracking-tighter text-[color:var(--vs-color-neutral-200)] select-none">
            {" "}
            404{" "}
          </span>{" "}
        </div>{" "}
        {/* Content */}{" "}
        <div className="space-y-[var(--vs-space-3)]">
          {" "}
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[color:var(--vs-color-text-primary)]">
            {" "}
            Page introuvable{" "}
          </h1>{" "}
          <p className="mx-auto max-w-sm text-sm sm:text-base leading-6 text-[color:var(--vs-color-text-secondary)]">
            {" "}
            Désolé, la page que vous recherchez n’existe pas ou n’est plus
            disponible.{" "}
          </p>{" "}
        </div>{" "}
        {/* Actions */}{" "}
        <div className="mt-[var(--vs-space-8)] flex flex-col sm:flex-row gap-[var(--vs-space-3)] justify-center">
          {" "}
          <Button
            variant="secondary"
            onClick={() => navigate(-1)}
          >
            {" "}
            <ArrowLeft size={16} strokeWidth={2} /> Retour{" "}
          </Button>{" "}
          <Link
            to="/dashboard"
            className=" inline-flex items-center justify-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-neutral-900)] px-[var(--vs-space-5)] py-[var(--vs-space-2-5)] text-sm  text-[color:var(--vs-color-neutral-0)]! transition hover:bg-[color:var(--vs-color-neutral-800)] active:scale-[0.98] "
          >
            {" "}
            <Home size={16} strokeWidth={2} /> Accueil{" "}
          </Link>{" "}
        </div>{" "}
        {/* Footer */}{" "}
        <div className="mt-[var(--vs-space-12)]">
          {" "}
          <p className="text-xs text-[color:var(--vs-color-text-secondary)]">
            {" "}
            VendorShell Digital Asset Platform{" "}
          </p>{" "}
        </div>{" "}
      </div>{" "}
    </main>
  );
};
export default NotFound;
