import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "@/Context/Authcontext";
import { isStrongPassword, passwordPolicyMessage } from "@/lib/passwordPolicy";
import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";

const ResetPassword = () => {
  const navigate = useNavigate();
  const { session, isLoading: authLoading, updatePassword } = UserAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!isStrongPassword(password)) {
      setError(passwordPolicyMessage);
      return;
    }
    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (!session) {
      setError("Le lien est invalide ou a expiré. Demande un nouveau lien de réinitialisation.");
      return;
    }

    setIsSubmitting(true);
    const result = await updatePassword(password);
    setIsSubmitting(false);
    if (!result.success) {
      setError(result.error ?? "La mise à jour a échoué.");
      return;
    }
    navigate("/dashboard", { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-8)]">
      <section className="w-full max-w-md">
        <h1 className="text-2xl font-semibold text-[color:var(--vs-color-text-primary)]">Créer un nouveau mot de passe</h1>
        <p className="mt-[var(--vs-space-2)] text-sm text-[color:var(--vs-color-neutral-600)]">{passwordPolicyMessage}</p>
        {error && <p role="alert" className="mt-[var(--vs-space-4)] rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-3)] text-sm text-[color:var(--vs-color-status-error-text)]">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-[var(--vs-space-6)] space-y-[var(--vs-space-4)]">
          <div>
            <label htmlFor="new-password" className="mb-[var(--vs-space-1-5)] block text-sm font-medium text-[color:var(--vs-color-neutral-800)]">Nouveau mot de passe</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={formControlClassName}
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-[var(--vs-space-1-5)] block text-sm font-medium text-[color:var(--vs-color-neutral-800)]">Confirmer le mot de passe</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className={formControlClassName}
            />
          </div>
          <Button variant="primary" type="submit" disabled={isSubmitting || authLoading} className="w-full!">
            {isSubmitting ? "Mise à jour..." : "Mettre à jour le mot de passe"}
          </Button>
        </form>
        {!session && !authLoading && <Link to="/forgot-password" className="mt-[var(--vs-space-5)] inline-block text-sm font-medium text-[color:var(--vs-color-action-link-text-hover)] underline">Demander un nouveau lien</Link>}
      </section>
    </main>
  );
};

export default ResetPassword;
