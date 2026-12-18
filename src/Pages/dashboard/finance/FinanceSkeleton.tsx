/**
 * Skeleton de la page Finances.
 *
 * Reprend exactement le langage du skeleton du tableau de bord :
 * même conteneur racine, mêmes cartes arrondies avec
 * `p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]`, mêmes barres `.skeleton`.
 */

import type { ReactNode } from "react";

const Card = ({ children }: { children: ReactNode }) => (
  <section className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
    {children}
  </section>
);

const CardTitle = ({ width = "w-32" }: { width?: string }) => (
  <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
    <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
      <div className="skeleton h-7 w-7 shrink-0 rounded-[var(--vs-radius-full)]" />
      <div className="min-w-0">
        <div className={`skeleton h-3.5 ${width} max-w-full rounded-[var(--vs-radius-md)]`} />
        <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-44 max-w-full rounded-[var(--vs-radius-md)]" />
      </div>
    </div>
    <div className="skeleton h-7 w-16 shrink-0 rounded-[var(--vs-radius-full)]" />
  </div>
);

const FinanceSkeleton = () => (
  <div
    className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-spacing-page-inline)] py-[var(--vs-spacing-page-block)]"
    role="status"
    aria-label="Chargement des finances"
  >
    <div className="space-y-[var(--vs-space-4)]">
      {/* En-tête */}
      <section>
        <div className="skeleton h-5 w-40 rounded-[var(--vs-radius-md)] sm:h-6 sm:w-48" />
        <div className="skeleton mt-[var(--vs-space-2)] h-3 w-64 max-w-full rounded-[var(--vs-radius-md)] sm:h-3.5 sm:w-80" />
      </section>

      {/* KPI */}
      <Card>
        <CardTitle />
        <div className="mt-[var(--vs-space-3)] grid min-w-0 grid-cols-2 gap-[var(--vs-space-3)] xl:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]"
            >
              <div className="flex items-center justify-between gap-[var(--vs-space-2)]">
                <div className="skeleton h-2.5 w-20 rounded-[var(--vs-radius-md)]" />
                <div className="skeleton h-4 w-10 rounded-[var(--vs-radius-full)]" />
              </div>
              <div className="skeleton mt-[var(--vs-space-2)] h-6 w-24 max-w-full rounded-[var(--vs-radius-md)]" />
              <div className="skeleton mt-[var(--vs-space-2)] h-7 w-full rounded-[var(--vs-radius-md)]" />
              <div className="skeleton mt-[var(--vs-space-2)] h-2 w-16 rounded-[var(--vs-radius-md)]" />
            </div>
          ))}
        </div>
      </Card>

      {/* Graphique */}
      <Card>
        <CardTitle width="w-36" />
        <div className="mt-[var(--vs-space-5)]">
          <div className="relative h-56 overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)]/40">
            <div className="absolute inset-x-3 bottom-3 top-3 flex flex-col justify-between">
              {[...Array(4)].map((_, index) => (
                <div key={index} className="skeleton h-px w-full" />
              ))}
            </div>
            <div className="absolute bottom-6 left-4 right-4 flex h-36 items-end gap-[var(--vs-space-2)]">
              {[45, 68, 38, 82, 56, 74, 50, 88, 62, 42, 70, 54].map((height, index) => (
                <div
                  key={index}
                  className="skeleton flex-1 rounded-t-md"
                  style={{ height: `${height}%` }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-[var(--vs-space-3)] flex items-center justify-between gap-[var(--vs-space-3)]">
          <div className="skeleton h-2.5 w-28 rounded-[var(--vs-radius-md)]" />
          <div className="skeleton h-2.5 w-32 rounded-[var(--vs-radius-md)]" />
        </div>
      </Card>

      {/* Produits : deux classements */}
      <div className="grid min-w-0 gap-[var(--vs-space-4)] lg:grid-cols-2">
        {[0, 1].map((index) => (
          <Card key={index}>
            <div>
              <div className="skeleton h-3.5 w-36 rounded-[var(--vs-radius-md)]" />
              <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-48 max-w-full rounded-[var(--vs-radius-md)]" />
            </div>
            <div className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-3)]">
              {[0, 1, 2, 3, 4].map((row) => (
                <div key={row} className="flex items-center gap-[var(--vs-space-2)]">
                  <div className="skeleton h-5 w-5 shrink-0 rounded-[var(--vs-radius-full)]" />
                  <div className="skeleton h-2.5 flex-1 rounded-[var(--vs-radius-md)]" />
                  <div className="skeleton h-2.5 w-16 shrink-0 rounded-[var(--vs-radius-md)]" />
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Canaux */}
      <Card>
        <CardTitle width="w-28" />
        <div className="mt-[var(--vs-space-3)] grid grid-cols-2 gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)] sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index}>
              <div className="skeleton h-2 w-16 rounded-[var(--vs-radius-md)]" />
              <div className="skeleton mt-[var(--vs-space-2)] h-3.5 w-20 rounded-[var(--vs-radius-md)]" />
            </div>
          ))}
        </div>
        <div className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-3)]">
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <div className="flex items-center justify-between gap-[var(--vs-space-2)]">
                <div className="skeleton h-2.5 w-28 rounded-[var(--vs-radius-md)]" />
                <div className="skeleton h-2.5 w-16 rounded-[var(--vs-radius-md)]" />
              </div>
              <div className="skeleton mt-[var(--vs-space-2)] h-1.5 w-full rounded-[var(--vs-radius-full)]" />
            </div>
          ))}
        </div>
      </Card>

      {/* Transactions */}
      <Card>
        <div className="flex flex-col gap-[var(--vs-space-2)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="skeleton h-3.5 w-40 rounded-[var(--vs-radius-md)]" />
            <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-32 rounded-[var(--vs-radius-md)]" />
          </div>
          <div className="flex gap-[var(--vs-space-2)]">
            <div className="skeleton h-9 w-32 rounded-[var(--vs-radius-form-control)]" />
            <div className="skeleton h-9 w-16 rounded-[var(--vs-radius-form-control)]" />
          </div>
        </div>
        <div className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-3)]">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex items-center gap-[var(--vs-space-3)]">
              <div className="skeleton h-8 w-8 shrink-0 rounded-[var(--vs-radius-full)]" />
              <div className="min-w-0 flex-1">
                <div className="skeleton h-2.5 w-24 rounded-[var(--vs-radius-md)]" />
                <div className="skeleton mt-[var(--vs-space-1-5)] h-2 w-32 rounded-[var(--vs-radius-md)]" />
              </div>
              <div className="skeleton h-2.5 w-10 rounded-[var(--vs-radius-md)]" />
            </div>
          ))}
        </div>
      </Card>

      {/* À surveiller */}
      <Card>
        <CardTitle width="w-24" />
        <div className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-2)]">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="flex gap-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-2-5)]"
            >
              <div className="skeleton h-4 w-4 shrink-0 rounded-[var(--vs-radius-full)]" />
              <div className="min-w-0 flex-1">
                <div className="skeleton h-2.5 w-3/4 rounded-[var(--vs-radius-md)]" />
                <div className="skeleton mt-[var(--vs-space-1-5)] h-2 w-1/2 rounded-[var(--vs-radius-md)]" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  </div>
);

export default FinanceSkeleton;
