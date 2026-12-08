import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary component to catch and display errors in React component tree
 * Prevents entire app from crashing due to component errors
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: object) {
    // Log only in development to avoid exposing errors in production
    if (import.meta.env.DEV) {
      console.error('Error caught by boundary:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)]">
          <div className="w-full max-w-md rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-status-error-border)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-6)] shadow-[var(--vs-shadow-utility-sm)]">
            <h1 className="text-lg font-semibold text-[color:var(--vs-color-palette-red-900)]">
              Une erreur est survenue
            </h1>
            <p className="mt-[var(--vs-space-2)] text-sm text-[color:var(--vs-color-status-error-text)]">
              Veuillez actualiser la page. Si le problème persiste, contactez notre équipe d’assistance.
            </p>
            {import.meta.env.DEV && this.state.error && (
              <details className="mt-[var(--vs-space-4)]">
                <summary className="cursor-pointer text-xs font-medium text-[color:var(--vs-color-danger-600)]">
                  Détails de l’erreur
                </summary>
                <pre className="mt-[var(--vs-space-2)] overflow-auto rounded-[var(--vs-radius-sm)] bg-[color:var(--vs-color-status-error-surface)] p-[var(--vs-space-2)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-palette-red-800)]">
                  {this.state.error.toString()}
                </pre>
              </details>
            )}
            <button
              onClick={() => window.location.reload()}
              className="mt-[var(--vs-space-4)] w-full rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-danger-600)] py-[var(--vs-space-2)] text-sm font-medium text-[color:var(--vs-color-neutral-0)] hover:bg-[color:var(--vs-color-action-danger-background)] transition"
            >
              Actualiser la page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
