import { useState } from "react";
import { Link } from "react-router-dom";
import { UserAuth } from "@/Context/Authcontext";
import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";

const ForgotPassword = () => {
  const { requestPasswordReset } = UserAuth();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    try {
      const result = await requestPasswordReset(email);
      if (result.success) {
        setSubmitted(true);
      } else {
        setError("Nous ne pouvons pas envoyer les instructions pour le moment. Veuillez réessayer dans quelques instants.");
      }
    } catch {
      setError("Nous ne pouvons pas envoyer les instructions pour le moment. Veuillez réessayer dans quelques instants.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-8)]">
      <section className="w-full max-w-md">
        <h1 className="text-2xl font-semibold text-[color:var(--vs-color-text-primary)]">Mot de passe oublié</h1>
        <p className="mt-[var(--vs-space-2)] text-sm text-[color:var(--vs-color-neutral-600)]">Veuillez saisir votre adresse e-mail pour recevoir les instructions de réinitialisation.</p>
        {error && <p role="alert" className="mt-[var(--vs-space-4)] rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-3)] text-sm text-[color:var(--vs-color-status-error-text)]">{error}</p>}
        {submitted ? (
          <p role="status" className="mt-[var(--vs-space-6)] rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-status-success-border)] bg-[color:var(--vs-color-status-success-surface)] p-[var(--vs-space-4)] text-sm text-[color:var(--vs-color-palette-green-800)]">
            Si cette adresse e-mail est associée à un compte, un lien de réinitialisation a été envoyé.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-[var(--vs-space-6)] space-y-[var(--vs-space-4)]">
            <div>
              <label htmlFor="reset-email" className="mb-[var(--vs-space-1-5)] block text-sm font-medium text-[color:var(--vs-color-neutral-800)]">Adresse e-mail</label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={formControlClassName}
              />
            </div>
            <Button variant="primary" type="submit" disabled={isSubmitting} className="w-full!">
              {isSubmitting ? "Envoi..." : "Envoyer les instructions"}
            </Button>
          </form>
        )}
        <Link to="/signin" className="mt-[var(--vs-space-5)] inline-block text-sm font-medium text-[color:var(--vs-color-action-link-text-hover)] underline">Retour à la connexion</Link>
      </section>
    </main>
  );
};

export default ForgotPassword;
