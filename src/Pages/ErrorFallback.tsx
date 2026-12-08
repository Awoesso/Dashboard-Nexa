import { useRouteError, isRouteErrorResponse, Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react';

/**
 * ErrorFallback component - Page d'erreur globale réactive et accessible
 */
export const ErrorFallback = () => {
  const error = useRouteError();
  const navigate = useNavigate();

  // Extraction propre des métadonnées d'erreur
  const isResponseError = isRouteErrorResponse(error);
  const statusCode = isResponseError ? error.status : 500;
  const statusText = isResponseError ? error.statusText : 'Erreur serveur';
  
  const errorMessage = isResponseError
    ? error.data?.message || 'Une erreur inattendue est survenue.'
    : error instanceof Error
      ? error.message
      : 'Une erreur inattendue est survenue.';

  return (
    <main className="min-h-screen w-full bg-[color:var(--vs-color-surface-subtle)] flex items-center justify-center p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)] lg:p-[var(--vs-space-8)]">
      {/* Halo lumineux d'arrière-plan */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
        <div className="w-125 h-125 bg-[color:var(--vs-color-danger-500)]/5 rounded-[var(--vs-radius-full)] blur-3xl" />
      </div>

      <div className="relative w-full max-w-lg bg-[color:var(--vs-color-surface-card)] rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-palette-slate-200)]/80 shadow-[var(--vs-shadow-utility-xl)] shadow-[color:var(--vs-color-palette-slate-200)]/50 p-[var(--vs-space-6)] sm:p-[var(--vs-space-8)] transition-all">
        {/* Header Icon & Status Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-[var(--vs-space-5)] flex h-16 w-16 items-center justify-center rounded-[var(--vs-radius-2xl)] bg-[color:var(--vs-color-status-error-surface)] border border-[color:var(--vs-color-danger-100)] text-[color:var(--vs-color-danger-600)] shadow-[var(--vs-shadow-utility-inner)]">
            <AlertTriangle size={32} strokeWidth={2} />
          </div>

          <div className="inline-flex items-center gap-[var(--vs-space-1-5)] px-[var(--vs-space-3)] py-[var(--vs-space-1)] rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-status-error-surface)] border border-[color:var(--vs-color-danger-100)] text-xs font-semibold text-[color:var(--vs-color-status-error-text)] mb-[var(--vs-space-2)]">
            <span>Code d'erreur : {statusCode}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[color:var(--vs-color-text-primary)]">
            {statusText}
          </h1>

          <p className="mt-[var(--vs-space-2)] text-sm sm:text-base text-[color:var(--vs-color-neutral-600)] leading-relaxed max-w-sm">
            {errorMessage}
          </p>
        </div>

    
        {/* Actions Réseau & Navigation */}
        <div className="mt-[var(--vs-space-8)] flex flex-col sm:flex-row items-center gap-[var(--vs-space-3)] w-full">
          {/* Action 1 : Retour en arrière */}
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-1/2 inline-flex items-center justify-center gap-[var(--vs-space-2)] px-[var(--vs-space-4)] py-[var(--vs-space-2-5)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] text-sm font-semibold text-[color:var(--vs-color-neutral-700)] hover:bg-[color:var(--vs-color-surface-subtle)] hover:text-[color:var(--vs-color-text-primary)] transition-all shadow-[var(--vs-shadow-utility-sm)] active:scale-[0.98]"
          >
            <ArrowLeft size={16} />
            <span>Retour</span>
          </button>

          {/* Action 2 : Recharger la page */}
          <button
            onClick={() => window.location.reload()}
            className="w-full sm:w-1/2 inline-flex items-center justify-center gap-[var(--vs-space-2)] px-[var(--vs-space-4)] py-[var(--vs-space-2-5)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] text-sm font-semibold text-[color:var(--vs-color-neutral-700)] hover:bg-[color:var(--vs-color-surface-subtle)] hover:text-[color:var(--vs-color-text-primary)] transition-all shadow-[var(--vs-shadow-utility-sm)] active:scale-[0.98]"
          >
            <RefreshCw size={16} />
            <span>Réessayer</span>
          </button>
        </div>

        {/* Action Principale : Dashboard (SPA Routing) */}
        <div className="mt-[var(--vs-space-3)]">
          <Link
            to="/dashboard"
            className="w-full inline-flex items-center justify-center gap-[var(--vs-space-2)] px-[var(--vs-space-4)] py-[var(--vs-space-2-5)] rounded-[var(--vs-radius-xl)] bg-[color:var(--vs-color-neutral-900)] text-sm font-semibold text-[color:var(--vs-color-neutral-0)] hover:bg-[color:var(--vs-color-neutral-800)] transition-all shadow-[var(--vs-shadow-utility-md)] shadow-[color:var(--vs-color-palette-slate-900)]/10 active:scale-[0.98]"
          >
            <Home size={16} />
            <span>Retour au tableau de bord</span>
          </Link>
        </div>
      </div>
    </main>
  );
};

export default ErrorFallback;