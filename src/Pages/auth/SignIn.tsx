import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "../../Context/Authcontext";
import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";
import AuthFeedback from "./AuthFeedback";

type SignInField = "email" | "password";

const SignIn = () => {
  const navigate = useNavigate();

  const { signInUser, signInWithOAuth } = UserAuth();

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SignInField, string>>>({});
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    if (name === "email" || name === "password") {
      setFieldErrors((current) => ({ ...current, [name]: undefined }));
    }
    setError(null);
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setError(null);
    const nextErrors: Partial<Record<SignInField, string>> = {};

    const { email, password } = formData;

    if (!email.trim()) {
      nextErrors.email = "Veuillez saisir l’adresse e-mail associée à votre compte.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Veuillez vérifier le format de votre adresse e-mail.";
    }
    if (!password) {
      nextErrors.password = "Veuillez saisir votre mot de passe pour continuer.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalidField = Object.keys(nextErrors)[0];
      document.getElementById(firstInvalidField)?.focus();
      return;
    }

    // =========================
    // LOADING
    // =========================

    setLoading(true);

    try {
      // =========================
      // CONNEXION SUPABASE
      // =========================

      const result = await signInUser(
        email.trim(),
        password
      );

      // =========================
      // ERREUR
      // =========================

      if (!result?.success) {
        setError({
          title: "Connexion impossible",
          message:
            "Veuillez vérifier votre adresse e-mail et votre mot de passe. Si vous venez de créer votre compte, confirmez d’abord votre adresse e-mail.",
        });
        return;
      }

      // =========================
      // CONNEXION RÉUSSIE
      // =========================

      navigate("/dashboard");

    } catch (error) {
      // Log only in development to prevent exposing errors in production
      if (import.meta.env.DEV) {
        console.error('Sign in error:', error);
      }

      setError({
        title: "Un problème est survenu !",
        message: "Nous ne pouvons pas vous connecter pour le moment. Veuillez réessayer dans quelques instants.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithOAuth("google");
      if (!result.success) {
        setError({
          title: "Connexion Google indisponible",
          message: "Veuillez réessayer dans quelques instants ou vous connecter avec votre adresse e-mail.",
        });
      }
    } catch {
      setError({
        title: "Connexion Google indisponible",
        message: "Veuillez réessayer dans quelques instants ou vous connecter avec votre adresse e-mail.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-8)] sm:px-[var(--vs-space-6)] sm:py-[var(--vs-space-10)]">

      <div className="w-full max-w-125">

        {/* ================= LOGO ================= */}

        <div className="mb-[var(--vs-space-6)] flex justify-center sm:mb-7">
          <Link to="/" aria-label="VendorShell - accueil">
            <img src="/favicon.png" alt="VendorShell" width={48} height={48} className="h-12 w-12 object-contain" />
          </Link>
        </div>

        {/* ================= HEADER ================= */}

        <div className="mb-[var(--vs-space-6)] text-center sm:mb-7">

          <h1 className="text-2xl! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-4xl! whitespace-nowrap">
          Heureux de vous retrouver
          </h1>

          <p className="mx-auto mt-[var(--vs-space-2)] max-w-85 text-[length:var(--vs-font-size-12)]! leading-5 text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-13)]!">
            Connectez-vous pour accéder à votre espace et retrouver votre activité.
          </p>

        </div>

        {/* ================= CARD ================= */}

        <div className="app-form-squircle rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] shadow-[var(--vs-shadow-utility-sm)] sm:p-[var(--vs-space-6)]">

          <form
            onSubmit={handleSubmit}
            className="space-y-[var(--vs-space-4)] sm:space-y-[var(--vs-space-5)]"
            noValidate
          >
            {error && (
              <AuthFeedback
                variant="error"
                title={error.title}
                message={error.message}
                onDismiss={() => setError(null)}
              />
            )}


            {/* EMAIL */}

            <div>

              <label
                htmlFor="email"
                className="mb-[var(--vs-space-1-5)] block text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
              >
                Adresse e-mail
              </label>

              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="vous@exemple.com"
                autoComplete="email"
                required
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                className={formControlClassName}
              />
              {fieldErrors.email && (
                <p id="email-error" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]" role="alert">
                  {fieldErrors.email}
                </p>
              )}

            </div>

            {/* PASSWORD */}

            <div>

              <div className="mb-[var(--vs-space-1-5)] flex items-center justify-between gap-[var(--vs-space-2)]">

                <label
                  htmlFor="password"
                  className="text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
                >
                  Mot de passe
                </label>

                <Link
                  to="/forgot-password"
                  className="
                    text-[length:var(--vs-font-size-10)]!
                    font-medium
                    text-[color:var(--vs-color-action-link-text)]
                    transition
                    hover:text-[color:var(--vs-color-action-link-text-hover)]
                    sm:text-[length:var(--vs-font-size-11)]!
                  "
                >
                  Mot de passe oublié ?
                </Link>

              </div>

              <div className="relative">

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                  className={`${formControlClassName} pr-[var(--vs-space-10)]`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      (prev) => !prev
                    )
                  }
                  aria-label={
                    showPassword
                      ? "Masquer le mot de passe"
                      : "Afficher le mot de passe"
                  }
                  className="
                    absolute
                    right-2.5
                    top-1/2
                    -translate-y-1/2
                    rounded-[var(--vs-radius-md)]
                    p-[var(--vs-space-1)]
                    text-[color:var(--vs-color-text-muted)]
                    transition
                    hover:bg-[color:var(--vs-color-surface-subtle)]
                    hover:text-[color:var(--vs-color-neutral-700)]
                  "
                >
                  {showPassword ? (
                    <EyeOff
                      size={16}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Eye
                      size={16}
                      strokeWidth={1.8}
                    />
                  )}
                </button>

              </div>
              {fieldErrors.password && (
                <p id="password-error" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]" role="alert">
                  {fieldErrors.password}
                </p>
              )}

            </div>

            {/* REMEMBER */}

            <div className="flex items-center gap-[var(--vs-space-2)]">

              <input
                id="remember"
                type="checkbox"
                className="
                  h-3.5!
                  w-3.5!
                  shrink-0
                  rounded-[var(--vs-radius-sm)]
                  border-[color:var(--vs-color-border-strong)]
                  text-[color:var(--vs-color-action-link-text)]
                  focus:ring-[color:var(--vs-color-primary-500)]/20
                "
              />

              <label
                htmlFor="remember"
                className="cursor-pointer text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-11)]!"
              >
                Se souvenir de moi
              </label>

            </div>

            {/* BUTTON */}

            <Button
              variant="primary"
              type="submit"
              disabled={loading}
              className="w-full!"
            >
              {loading ? "Connexion..." : "Se connecter"}
            </Button>

          </form>

          {/* ================= DIVIDER ================= */}

          <div className="my-[var(--vs-space-5)] flex items-center gap-[var(--vs-space-3)] sm:my-[var(--vs-space-6)]">

            <div className="h-px flex-1 bg-[color:var(--vs-color-neutral-100)]" />

            <span className="text-[length:var(--vs-font-size-9)]! text-[color:var(--vs-color-text-muted)] sm:text-[length:var(--vs-font-size-10)]!">
              OU
            </span>

            <div className="h-px flex-1 bg-[color:var(--vs-color-neutral-100)]" />

          </div>

          <div className="mb-[var(--vs-space-5)]">
            <Button variant="secondary" type="button" onClick={() => void handleGoogleOAuth()} disabled={loading} className="w-full!">
              {loading ? "Connexion à Google…" : "Continuer avec Google"}
            </Button>
          </div>

          {/* ================= SIGN UP ================= */}

          <p className="text-center text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-11)]!">

            Vous n'avez pas encore de compte ?{" "}

            <Link
              to="/signup"
              className="font-medium text-[color:var(--vs-color-action-link-text)]! underline hover:text-[color:var(--vs-color-action-link-text-hover)]!"
            >
              Créer un compte
            </Link>

          </p>

        </div>

        {/* ================= FOOTER ================= */}

        <p className="mx-auto mt-[var(--vs-space-4)] max-w-90 text-center text-[length:var(--vs-font-size-9)]! leading-4 text-[color:var(--vs-color-text-muted)] sm:mt-[var(--vs-space-5)] sm:text-[length:var(--vs-font-size-10)]!">
          En vous connectant, vous acceptez nos conditions
          d'utilisation et notre politique de confidentialité.
        </p>

      </div>

    </main>
  );
};

export default SignIn;