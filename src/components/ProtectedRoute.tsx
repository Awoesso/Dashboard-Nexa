import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { UserAuth } from "@/Context/Authcontext";
import { supabase } from "@/lib/supabase";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

type AccessState =
  | { userId: string; status: "allowed" }
  | { userId: string; status: "challenge"; factorId: string; challengeId: string }
  | { userId: string; status: "error"; message: string };

const LoadingState = () => (
  <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)]">
    <div className="h-8 w-8 animate-spin rounded-[var(--vs-radius-full)] border-4 border-[color:var(--vs-color-border-strong)] border-t-[color:var(--vs-color-primary-600)]" />
  </div>
);

export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { session, isLoading } = UserAuth();
  const [access, setAccess] = useState<AccessState | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (isLoading || !userId) return;
    let active = true;

    void (async () => {
      try {
        const { data: assurance, error: assuranceError } =
          await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (assuranceError) throw assuranceError;

        if (assurance.currentLevel === "aal2" || assurance.nextLevel !== "aal2") {
          if (active) setAccess({ userId, status: "allowed" });
          return;
        }

        const { data: factors, error: factorError } = await supabase.auth.mfa.listFactors();
        if (factorError) throw factorError;
        const factor = factors.totp.find((item) => item.status === "verified");
        if (!factor) throw new Error("Aucun facteur TOTP actif pour ce compte.");

        const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
          factorId: factor.id,
        });
        if (challengeError) throw challengeError;
        if (active) {
          setAccess({ userId, status: "challenge", factorId: factor.id, challengeId: challenge.id });
        }
      } catch (checkError) {
        if (active) {
          setAccess({
            userId,
            status: "error",
            message: checkError instanceof Error ? checkError.message : "Vérification MFA impossible.",
          });
        }
      }
    })();

    return () => { active = false; };
  }, [isLoading, userId]);

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!access || access.status !== "challenge") return;

    setIsVerifying(true);
    setError("");
    try {
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: access.factorId,
        challengeId: access.challengeId,
        code,
      });
      if (verifyError) {
        setError(verifyError.message);
        return;
      }

      const { data: assurance, error: assuranceError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (assuranceError || assurance.currentLevel !== "aal2") {
        setError(assuranceError?.message ?? "Le code n’a pas élevé le niveau de sécurité.");
        return;
      }

      setAccess({ userId: access.userId, status: "allowed" });
    } catch (verificationError) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : "Vérification MFA impossible.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  if (isLoading) return <LoadingState />;
  if (!session || !userId) return <Navigate to="/signin" replace />;
  if (!access || access.userId !== userId) return <LoadingState />;
  if (access.status === "allowed") return <>{children}</>;

  if (access.status === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)]">
        <section className="w-full max-w-sm rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
          <h1 className="text-lg font-semibold text-[color:var(--vs-color-text-primary)]">Vérification de sécurité requise</h1>
          <p role="alert" className="mt-[var(--vs-space-2)] text-sm text-[color:var(--vs-color-status-error-text)]">{access.message}</p>
          <button type="button" onClick={() => void supabase.auth.signOut()} className="mt-[var(--vs-space-4)] text-sm font-medium text-[color:var(--vs-color-action-link-text-hover)] underline">Se déconnecter</button>
        </section>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)]">
      <section className="w-full max-w-sm rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
        <h1 className="text-lg font-semibold text-[color:var(--vs-color-text-primary)]">Vérification en deux étapes</h1>
        <p className="mt-[var(--vs-space-2)] text-sm text-[color:var(--vs-color-neutral-600)]">Veuillez saisir le code affiché par votre application d’authentification.</p>
        {error && <p role="alert" className="mt-[var(--vs-space-3)] text-sm text-[color:var(--vs-color-status-error-text)]">{error}</p>}
        <form onSubmit={verifyCode} className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-3)]">
          <label htmlFor="protected-mfa-code" className="sr-only">Code TOTP</label>
          <input
            id="protected-mfa-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="h-11 w-full rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-3)] text-center text-lg tracking-[0.3em] outline-none focus:border-[color:var(--vs-color-primary-600)]"
          />
          <button type="submit" disabled={isVerifying || code.length !== 6} className="h-10 w-full rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-palette-blue-900)] px-[var(--vs-space-4)] text-sm font-semibold text-[color:var(--vs-color-neutral-0)] disabled:opacity-60">
            {isVerifying ? "Vérification..." : "Vérifier"}
          </button>
        </form>
      </section>
    </main>
  );
};

interface PublicRouteProps {
  children: React.ReactNode;
}

export const PublicRoute = ({ children }: PublicRouteProps) => {
  const { session } = UserAuth();
  if (session) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};
