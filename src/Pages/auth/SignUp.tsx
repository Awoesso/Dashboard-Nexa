import { useState } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "@/Context/Authcontext";
import { isStrongPassword, passwordPolicyMessage } from "@/lib/passwordPolicy";
import Button from "@/components/ui/Button";
import {
  formCodeControlClassName,
  formControlClassName,
} from "@/components/ui/formControlStyles";
import AuthFeedback from "./AuthFeedback";

type SignUpField =
  | "firstName"
  | "lastName"
  | "email"
  | "password"
  | "confirmPassword";

const SignUp = () => {
  const {
    signUpNewUser,
    verifySignupOtp,
    resendSignupOtp,
    signInWithOAuth,
  } = UserAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState<{ title: string; message: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<SignUpField, string>>>({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = e.target;

    if (
      name === "firstName" ||
      name === "lastName" ||
      name === "email" ||
      name === "password" ||
      name === "confirmPassword"
    ) {
      setFieldErrors((current) => ({
        ...current,
        [name]: undefined,
        ...(name === "password" ? { confirmPassword: undefined } : {}),
      }));
    }
    setError(null);
    setNotice("");
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError(null);
    const nextErrors: Partial<Record<SignUpField, string>> = {};

    const {
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
    } = formData;

    // =========================
    // VÉRIFICATION DES CHAMPS
    // =========================

    if (!firstName.trim()) nextErrors.firstName = "Veuillez saisir votre prénom.";
    if (!lastName.trim()) nextErrors.lastName = "Veuillez saisir votre nom.";
    if (!email.trim()) {
      nextErrors.email = "Veuillez saisir une adresse e-mail pour recevoir votre code de confirmation.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Veuillez vérifier le format de votre adresse e-mail.";
    }
    if (!password) {
      nextErrors.password = "Veuillez choisir un mot de passe pour sécuriser votre compte.";
    } else if (!isStrongPassword(password)) {
      nextErrors.password = passwordPolicyMessage;
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Veuillez saisir à nouveau votre mot de passe.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Les deux mots de passe ne correspondent pas.";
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
      // INSCRIPTION SUPABASE
      // =========================

      const result = await signUpNewUser(
        email.trim(),
        password,
        firstName.trim(),
        lastName.trim()
      );

      // =========================
      // ERREUR
      // =========================

      if (!result?.success) {
        setError({
          title: "Création du compte impossible",
          message: "Nous ne pouvons pas créer ce compte. Vérifiez les informations saisies ou réessayez plus tard.",
        });
        return;
      }

      const responseData = result.data as { session?: unknown } | undefined;
      if (responseData?.session) {
        navigate("/dashboard");
        return;
      }

      // =========================
      // INSCRIPTION RÉUSSIE
      // =========================

      setVerificationEmail(email.trim());
      setSignupSuccess(true);

      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch (error) {
      setError({
        title: "Un problème est survenu",
        message: error instanceof Error
          ? error.message
          : "Votre compte n’a pas pu être créé. Veuillez réessayer dans quelques instants.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice("");
    setLoading(true);

    try {
      const result = await verifySignupOtp(verificationEmail, otp);
      if (result.success) {
        navigate("/dashboard");
      } else {
        setError({
          title: "Code non validé",
          message: result.error ?? "Veuillez vérifier les 6 chiffres saisis. Le code a peut-être expiré ; vous pouvez en demander un nouveau.",
        });
      }
    } catch (error) {
      setError({
        title: "Vérification indisponible",
        message: error instanceof Error
          ? error.message
          : "Nous ne pouvons pas vérifier le code pour le moment. Veuillez réessayer dans quelques instants.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError(null);
    setNotice("");
    setLoading(true);
    try {
      const result = await resendSignupOtp(verificationEmail);
      if (!result.success) {
        setError({
          title: "Envoi du code impossible",
          message: result.error ?? "Nous ne pouvons pas envoyer le code pour le moment. Veuillez réessayer dans quelques instants.",
        });
      } else {
        setNotice("Un nouveau code vient de vous être envoyé. Pensez également à vérifier votre dossier de courriers indésirables.");
      }
    } catch (error) {
      setError({
        title: "Envoi du code impossible",
        message: error instanceof Error
          ? error.message
          : "Nous ne pouvons pas envoyer le code pour le moment. Veuillez réessayer dans quelques instants.",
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
          title: "Inscription Google indisponible",
          message: "Veuillez réessayer dans quelques instants ou créer votre compte avec votre adresse e-mail.",
        });
      }
    } catch {
      setError({
        title: "Inscription Google indisponible",
        message: "Veuillez réessayer dans quelques instants ou créer votre compte avec votre adresse e-mail.",
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // PAGE DE VÉRIFICATION EMAIL
  // ==================================================

  if (signupSuccess) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-8)] sm:px-[var(--vs-space-6)] sm:py-[var(--vs-space-10)]">
        <div className="w-full max-w-105">

          {/* ================= LOGO ================= */}

          <div className="mb-[var(--vs-space-6)] flex justify-center sm:mb-7">
            <Link to="/" aria-label="VendorShell - accueil">
              <img src="/favicon.png" alt="VendorShell" width={48} height={48} className="h-12 w-12 object-contain" />
            </Link>
          </div>

          {/* ================= HEADER ================= */}

          <div className="mb-[var(--vs-space-6)] text-center sm:mb-7">
            <h1 className="text-[length:var(--vs-font-size-22)]! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-24)]!">
              Vérifiez votre adresse e-mail
            </h1>

            <p className="mx-auto mt-[var(--vs-space-2)] max-w-85 text-[length:var(--vs-font-size-12)]! leading-5 text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-13)]!">
              Veuillez saisir le code à 6 chiffres envoyé à votre adresse e-mail.
            </p>
          </div>

          {/* ================= CARD ================= */}

          <div className="app-form-squircle rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] shadow-[var(--vs-shadow-utility-sm)] sm:p-[var(--vs-space-6)]">

            {/* ================= ICON ================= */}

            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-info-100)]">
                <MailCheck
                  size={26}
                  strokeWidth={1.8}
                  className="text-[color:var(--vs-color-action-link-text)]"
                />
              </div>
              {fieldErrors.confirmPassword && <p id="confirmPassword-error" role="alert" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]">{fieldErrors.confirmPassword}</p>}
            </div>

            {/* ================= MESSAGE ================= */}

            <div className="mt-[var(--vs-space-5)] text-center">

              <h2 className="text-[length:var(--vs-font-size-15)]! font-semibold text-[color:var(--vs-color-text-primary)]">
                Confirmez votre adresse
              </h2>

              <p className="mx-auto mt-[var(--vs-space-2)] max-w-82.5 text-[length:var(--vs-font-size-11)]! leading-5 text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-12)]!">
                Code envoyé à
              </p>

              <p className="mt-[var(--vs-space-1)] break-all text-[length:var(--vs-font-size-11)]! font-semibold text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-12)]!">
                {verificationEmail}
              </p>

              <p className="mx-auto mt-[var(--vs-space-3)] max-w-82.5 text-[length:var(--vs-font-size-10)]! leading-5 text-[color:var(--vs-color-text-muted)] sm:text-[length:var(--vs-font-size-11)]!">
                Veuillez saisir le code reçu pour confirmer votre adresse et accéder à votre compte.
              </p>

            </div>

            {/* ================= DIVIDER ================= */}

            <div className="my-[var(--vs-space-5)] h-px bg-[color:var(--vs-color-neutral-100)] sm:my-[var(--vs-space-6)]" />

            {/* ================= SIGN IN ================= */}

            {error && (
              <AuthFeedback
                variant="error"
                title={error.title}
                message={error.message}
                onDismiss={() => setError(null)}
              />
            )}
            {notice && (
              <AuthFeedback
                variant="success"
                title="Code envoyé"
                message={notice}
              />
            )}
            <form onSubmit={handleVerifyOtp} className="space-y-[var(--vs-space-3)]">
              <label htmlFor="signup-otp" className="block text-sm font-medium text-[color:var(--vs-color-neutral-800)]">
                Code de vérification
              </label>
              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(event) => {
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setError(null);
                }}
                placeholder="123456"
                aria-label="Code de vérification à six chiffres"
                className={formCodeControlClassName}
              />
              {otp.length > 0 && otp.length < 6 && (
                <p className="text-xs text-[color:var(--vs-color-text-secondary)]" role="status">
                  Encore {6 - otp.length} chiffre{6 - otp.length > 1 ? "s" : ""} à saisir.
                </p>
              )}
              <Button variant="primary" type="submit" disabled={loading || otp.length !== 6} className="w-full!">
                {loading ? "Vérification..." : "Vérifier le code"}
              </Button>
            </form>
            <Button variant="secondary" type="button" onClick={handleResendOtp} disabled={loading} className="mt-[var(--vs-space-4)]! w-full!">
              {loading ? "Veuillez patienter…" : "Je n’ai pas reçu le code — le renvoyer"}
            </Button>

          </div>

          {/* ================= FOOTER ================= */}

          <p className="mx-auto mt-[var(--vs-space-4)] max-w-90 text-center text-[length:var(--vs-font-size-9)]! leading-4 text-[color:var(--vs-color-text-muted)] sm:mt-[var(--vs-space-5)] sm:text-[length:var(--vs-font-size-10)]!">
            Si vous ne trouvez pas l’e-mail, veuillez également vérifier
            votre dossier de courriers indésirables.
          </p>

        </div>
      </main>
    );
  }

  // ==================================================
  // PAGE SIGN UP
  // ==================================================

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
          <h1 className="text-[length:var(--vs-font-size-22)]! font-semibold tracking-tight text-[color:var(--vs-color-text-primary)] sm:text-[length:var(--vs-font-size-24)]!">
            Créez votre compte
          </h1>

          <p className="mx-auto mt-[var(--vs-space-2)] max-w-85 text-[length:var(--vs-font-size-12)]! leading-5 text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-13)]!">
            Créez un compte pour accéder à votre tableau de bord.
          </p>
        </div>

        {/* ================= CARD ================= */}

        <div className="app-form-squircle rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] shadow-[var(--vs-shadow-utility-sm)] sm:p-[var(--vs-space-6)]">

          {error && (
            <AuthFeedback
              variant="error"
              title={error.title}
              message={error.message}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="mb-[var(--vs-space-5)]">
            <Button variant="secondary" type="button" onClick={() => void handleGoogleOAuth()} disabled={loading} className="w-full!">
              {loading ? "Connexion à Google…" : "Continuer avec Google"}
            </Button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-[var(--vs-space-4)] sm:space-y-[var(--vs-space-5)]"
            noValidate
          >

            {/* ================= NAME ================= */}

            <div className="grid grid-cols-1 gap-[var(--vs-space-4)] sm:grid-cols-2">

              {/* FIRST NAME */}

              <div>
                <label
                  htmlFor="firstName"
                  className="mb-[var(--vs-space-1-5)] block text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
                >
                  Prénom
                </label>

                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Marie"
                  autoComplete="given-name"
                  required
                  aria-invalid={Boolean(fieldErrors.firstName)}
                  aria-describedby={fieldErrors.firstName ? "firstName-error" : undefined}
                  className={formControlClassName}
                />
                {fieldErrors.firstName && <p id="firstName-error" role="alert" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]">{fieldErrors.firstName}</p>}
              </div>

              {/* LAST NAME */}

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-[var(--vs-space-1-5)] block text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
                >
                  Nom de famille
                </label>

                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Dupont"
                  autoComplete="family-name"
                  required
                  aria-invalid={Boolean(fieldErrors.lastName)}
                  aria-describedby={fieldErrors.lastName ? "lastName-error" : undefined}
                  className={formControlClassName}
                />
                {fieldErrors.lastName && <p id="lastName-error" role="alert" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]">{fieldErrors.lastName}</p>}
              </div>

            </div>

            {/* ================= EMAIL ================= */}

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
                aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
                className={formControlClassName}
              />
              {fieldErrors.email && <p id="signup-email-error" role="alert" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]">{fieldErrors.email}</p>}
            </div>

            {/* ================= PASSWORD ================= */}

            <div>
              <label
                htmlFor="password"
                className="mb-[var(--vs-space-1-5)] block text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
              >
                Mot de passe
              </label>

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
                  autoComplete="new-password"
                  required
                  minLength={8}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "password-policy signup-password-error" : "password-policy"}
                  className={`${formControlClassName} pr-[var(--vs-space-10)]`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      (prev) => !prev
                    )
                  }
                  className="
                    absolute
                    right-2.5
                    top-1/2
                    -translate-y-1/2
                    rounded-[var(--vs-radius-md)]
                    p-[var(--vs-space-1)]
                    text-[color:var(--vs-color-text-muted)]
                    hover:bg-[color:var(--vs-color-surface-subtle)]
                    hover:text-[color:var(--vs-color-neutral-700)]
                  "
                >
                  {showPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>

              </div>

              <p id="password-policy" className="mt-[var(--vs-space-1-5)] text-[length:var(--vs-font-size-10)]! leading-4 text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-11)]!">
                8 caractères minimum, avec une majuscule et un chiffre.
              </p>
              {fieldErrors.password && <p id="signup-password-error" role="alert" className="mt-[var(--vs-space-1-5)] text-xs font-medium text-[color:var(--vs-color-status-error-text)]">{fieldErrors.password}</p>}
            </div>

            {/* ================= CONFIRM PASSWORD ================= */}

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-[var(--vs-space-1-5)] block text-[length:var(--vs-font-size-11)]! font-medium text-[color:var(--vs-color-neutral-800)] sm:text-[length:var(--vs-font-size-12)]!"
              >
                Confirmer le mot de passe
              </label>

              <div className="relative">

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? "confirmPassword-error" : undefined}
                  className={`${formControlClassName} pr-[var(--vs-space-10)]`}
                />
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (prev) => !prev
                    )
                  }
                  className="
                    absolute
                    right-2.5
                    top-1/2
                    -translate-y-1/2
                    rounded-[var(--vs-radius-md)]
                    p-[var(--vs-space-1)]
                    text-[color:var(--vs-color-text-muted)]
                    hover:bg-[color:var(--vs-color-surface-subtle)]
                    hover:text-[color:var(--vs-color-neutral-700)]
                  "
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>

              </div>
            </div>

            {/* ================= SUBMIT ================= */}

            <Button
              variant="primary"
              type="submit"
              disabled={loading}
              className="w-full!"
            >
              {loading
                ? "Création..."
                : "Créer un compte"}
            </Button>

          </form>

          {/* ================= DIVIDER ================= */}

          <div className="my-[var(--vs-space-5)] h-px bg-[color:var(--vs-color-neutral-100)] sm:my-[var(--vs-space-6)]" />

          {/* ================= SIGN IN ================= */}

          <p className="text-center text-[length:var(--vs-font-size-10)]! text-[color:var(--vs-color-text-secondary)] sm:text-[length:var(--vs-font-size-11)]!">
            Vous avez déjà un compte ?{" "}

            <Link
              to="/signin"
              className="font-medium text-[color:var(--vs-color-action-link-text)]! underline hover:text-[color:var(--vs-color-action-link-text-hover)]!"
            >
              Connexion
            </Link>
          </p>

        </div>

        {/* ================= FOOTER ================= */}

        <p className="mx-auto mt-[var(--vs-space-4)] max-w-90 text-center text-[length:var(--vs-font-size-9)]! leading-4 text-[color:var(--vs-color-text-muted)] sm:mt-[var(--vs-space-5)] sm:text-[length:var(--vs-font-size-10)]!">
          En créant un compte, vous acceptez nos conditions
          d'utilisation et notre politique de confidentialité.
        </p>

      </div>
    </main>
  );
};

export default SignUp;