import { useState } from "react";
import { AlertTriangle, BadgePercent, PackageX, TrendingUp } from "lucide-react";

import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";
import {
  formatCompactAmount,
  formatPercentPlain,
} from "@/lib/financeFormat";
import { setProductCostPrice } from "@/services/finance.service";
import type { FinanceProducts as FinanceProductsData } from "@/types/finance";

interface FinanceProductsProps {
  products: FinanceProductsData;
  currency: string;
  onCostSaved: () => void;
}

const ProductRanking = ({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: { id: string; name: string; amount: string; meta: string }[];
}) => (
  <section className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
    <header>
      <h3 className="app-section-title">{title}</h3>
      <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
        {subtitle}
      </p>
    </header>

    {rows.length === 0 ? (
      <p className="mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-secondary)]">
        Aucune vente encaissée sur les 30 derniers jours.
      </p>
    ) : (
      <ol className="mt-[var(--vs-space-3)] divide-y divide-[color:var(--vs-color-border-subtle)]">
        {rows.map((row, index) => (
          <li
            key={row.id}
            className="flex min-w-0 items-center gap-[var(--vs-space-2)] py-[var(--vs-space-2)]"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-state-active-surface)] font-mono text-[length:var(--vs-font-size-10)] font-semibold text-[color:var(--vs-color-text-secondary)]">
              {index + 1}
            </span>
            <p className="min-w-0 flex-1 truncate text-[length:var(--vs-font-size-13)] font-medium text-[color:var(--vs-color-text-primary)]">
              {row.name}
            </p>
            <div className="shrink-0 text-right">
              <p className="font-mono text-[length:var(--vs-font-size-12)] font-semibold text-[color:var(--vs-color-text-primary)]">
                {row.amount}
              </p>
              <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
                {row.meta}
              </p>
            </div>
          </li>
        ))}
      </ol>
    )}
  </section>
);

const FinanceProducts = ({
  products,
  currency,
  onCostSaved,
}: FinanceProductsProps) => {
  const [costPanelOpen, setCostPanelOpen] = useState(false);
  const [costValues, setCostValues] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveCost = async (productId: string) => {
    const raw = costValues[productId]?.trim() ?? "";

    if (raw === "") {
      setError("Saisissez un coût d’achat supérieur ou égal à 0.");
      return;
    }

    const parsed = Number(raw.replace(",", "."));

    if (!Number.isFinite(parsed) || parsed < 0) {
      setError("Saisissez un coût d’achat supérieur ou égal à 0.");
      return;
    }

    setSavingId(productId);
    setError(null);

    try {
      await setProductCostPrice(productId, parsed);
      setCostValues((current) => {
        const next = { ...current };
        delete next[productId];
        return next;
      });
      onCostSaved();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Le coût d’achat n’a pas pu être enregistré.",
      );
    } finally {
      setSavingId(null);
    }
  };

  const revenueRows = products.by_revenue.map((product) => ({
    id: product.id,
    name: product.name,
    amount: formatCompactAmount(product.revenue, currency),
    meta: `${product.quantity} vendu${product.quantity > 1 ? "s" : ""}`,
  }));

  const marginRows = products.by_margin.map((product) => ({
    id: product.id,
    name: product.name,
    amount: formatCompactAmount(product.margin, currency),
    meta: `${formatPercentPlain((product.margin / Math.max(product.revenue, 1)) * 100)} de marge`,
  }));

  return (
    <section aria-labelledby="finance-products-title" className="min-w-0">
      <div className="flex min-w-0 items-end justify-between gap-[var(--vs-space-2)]">
        <div className="min-w-0">
          <h2 id="finance-products-title" className="app-section-title">
            Produits
          </h2>
          <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
            Ventes encaissées sur 30 jours, deux classements distincts.
          </p>
        </div>
      </div>

      <div className="mt-[var(--vs-space-3)] grid min-w-0 gap-[var(--vs-space-4)] lg:grid-cols-2">
        <ProductRanking
          title="Top 5 par revenu"
          subtitle="Ce qui rapporte le plus, hors commandes annulées."
          rows={revenueRows}
        />

        <div className="min-w-0 rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
          <header className="flex min-w-0 items-start justify-between gap-[var(--vs-space-2)]">
            <div className="min-w-0">
              <h3 className="app-section-title">Top 5 par marge</h3>
              <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
                Estimation : ventes − coût d’achat actuel.
              </p>
            </div>
            <BadgePercent
              aria-hidden="true"
              size={16}
              className="mt-0.5 shrink-0 text-[color:var(--vs-color-text-secondary)]"
            />
          </header>

          {marginRows.length === 0 ? (
            <div className="mt-[var(--vs-space-3)]">
              <p className="text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-secondary)]">
                Renseignez le coût d’achat de vos produits pour voir votre marge.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-[var(--vs-space-2)]"
                aria-expanded={costPanelOpen}
                onClick={() => setCostPanelOpen((open) => !open)}
              >
                Saisir mes coûts d’achat
              </Button>
            </div>
          ) : (
            <ol className="mt-[var(--vs-space-3)] divide-y divide-[color:var(--vs-color-border-subtle)]">
              {marginRows.map((row, index) => (
                <li
                  key={row.id}
                  className="flex min-w-0 items-center gap-[var(--vs-space-2)] py-[var(--vs-space-2)]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-state-active-surface)] font-mono text-[length:var(--vs-font-size-10)] font-semibold text-[color:var(--vs-color-text-secondary)]">
                    {index + 1}
                  </span>
                  <p className="min-w-0 flex-1 truncate text-[length:var(--vs-font-size-13)] font-medium text-[color:var(--vs-color-text-primary)]">
                    {row.name}
                  </p>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-[length:var(--vs-font-size-12)] font-semibold text-[color:var(--vs-color-text-primary)]">
                      {row.amount}
                    </p>
                    <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
                      {row.meta}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {products.missing_cost > 0 && (
            <div className="mt-[var(--vs-space-3)] border-t border-[color:var(--vs-color-border-subtle)] pt-[var(--vs-space-2)]">
              <div className="flex min-w-0 items-start gap-[var(--vs-space-1-5)]">
                <AlertTriangle
                  aria-hidden="true"
                  size={14}
                  className="mt-0.5 shrink-0 text-[color:var(--vs-color-status-warning-text)]"
                />
                <p className="min-w-0 text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
                  {products.missing_cost} produit
                  {products.missing_cost > 1 ? "s" : ""} vendu
                  {products.missing_cost > 1 ? "s" : ""} sans coût d’achat : marge non
                  calculée.
                </p>
              </div>

              {products.missing_cost_products.length > 0 && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="mt-[var(--vs-space-1)] px-0"
                  aria-expanded={costPanelOpen}
                  onClick={() => setCostPanelOpen((open) => !open)}
                >
                  {costPanelOpen ? "Masquer la saisie" : "Compléter les coûts"}
                </Button>
              )}
            </div>
          )}

          {costPanelOpen && products.missing_cost_products.length > 0 && (
            <div className="mt-[var(--vs-space-3)] space-y-[var(--vs-space-2)] rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)]">
              {products.missing_cost_products.map((product) => (
                <div key={product.id} className="min-w-0">
                  <label
                    htmlFor={`cost-${product.id}`}
                    className="block truncate text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-text-secondary)]"
                  >
                    {product.name} · {formatCompactAmount(product.revenue, currency)} vendus
                  </label>
                  <div className="mt-[var(--vs-space-1)] flex min-w-0 items-center gap-[var(--vs-space-2)]">
                    <input
                      id={`cost-${product.id}`}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      step="1"
                      placeholder="Coût unitaire"
                      value={costValues[product.id] ?? ""}
                      onChange={(event) =>
                        setCostValues((current) => ({
                          ...current,
                          [product.id]: event.target.value,
                        }))
                      }
                      className={formControlClassName}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingId === product.id}
                      onClick={() => void saveCost(product.id)}
                    >
                      {savingId === product.id ? "…" : "Valider"}
                    </Button>
                  </div>
                </div>
              ))}

              <p className="text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
                Le coût d’achat reste privé. Il sert uniquement au calcul de la marge.
              </p>

              {error && (
                <p
                  role="alert"
                  className="text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-status-error-text)]"
                >
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {products.dead_stock.length > 0 && (
        <section className="mt-[var(--vs-space-4)] rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
          <header className="flex items-center gap-[var(--vs-space-2)]">
            <PackageX
              aria-hidden="true"
              size={16}
              className="text-[color:var(--vs-color-status-warning-text)]"
            />
            <h3 className="app-section-title">Stock mort</h3>
            <span className="rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-status-warning-surface)] px-[var(--vs-space-1-5)] py-0.5 text-[length:var(--vs-font-size-10)] font-medium text-[color:var(--vs-color-status-warning-text)]">
              0 vente sur 30 jours
            </span>
          </header>

          <ul className="mt-[var(--vs-space-2)] flex min-w-0 flex-wrap gap-[var(--vs-space-1-5)]">
            {products.dead_stock.map((product) => (
              <li
                key={product.id}
                className="max-w-full truncate rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-2)] py-1 text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]"
              >
                {product.name}
                <span className="ml-1 font-mono text-[color:var(--vs-color-text-primary)]">
                  ×{product.stock}
                </span>
              </li>
            ))}
          </ul>

          {products.dead_stock_count > products.dead_stock.length && (
            <p className="mt-[var(--vs-space-2)] text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)]">
              + {products.dead_stock_count - products.dead_stock.length} autre
              {products.dead_stock_count - products.dead_stock.length > 1 ? "s" : ""} produit
              {products.dead_stock_count - products.dead_stock.length > 1 ? "s" : ""} sans vente.
            </p>
          )}
        </section>
      )}

      <p className="mt-[var(--vs-space-2)] flex items-center gap-[var(--vs-space-1)] text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)]">
        <TrendingUp aria-hidden="true" size={12} />
        Marge estimée au coût d’achat actuel, hors frais de livraison et taxes. Ce
        n’est pas un résultat comptable.
      </p>
    </section>
  );
};

export default FinanceProducts;
