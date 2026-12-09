import { AlertCircle, CheckCircle2, X } from "lucide-react";
import "./AuthFeedback.css";

type AuthFeedbackProps = {
  variant: "error" | "success";
  title: string;
  message: string;
  onDismiss?: () => void;
};

const AuthFeedback = ({
  variant,
  title,
  message,
  onDismiss,
}: AuthFeedbackProps) => {
  const isError = variant === "error";
  const Icon = isError ? AlertCircle : CheckCircle2;

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`auth-feedback ${
        isError ? "auth-feedback--error" : "auth-feedback--success"
      } mb-[var(--vs-space-5)] flex items-start gap-[var(--vs-space-3)] rounded-[var(--vs-radius-xl)] border px-[var(--vs-space-4)] py-[var(--vs-space-3)]`}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className="auth-feedback__icon mt-0.5 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p className="app-subsection-title text-[color:inherit]!">{title}</p>
        <p className="app-body-copy mt-0.5 text-[color:inherit]! opacity-90">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer le message"
          className="shrink-0 rounded-[var(--vs-radius-md)] p-[var(--vs-space-1)] opacity-70 transition hover:bg-[color:var(--vs-color-palette-black)]/5 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current/30"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default AuthFeedback;
