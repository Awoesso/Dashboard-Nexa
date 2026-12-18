import { useMemo, useState } from "react";
import { Download } from "lucide-react";

import Button from "@/components/ui/Button";
import { formControlClassName } from "@/components/ui/formControlStyles";
import { downloadCsv } from "@/lib/csv";
import {
  formatAmount,
  formatDayAndMonth,
  paymentMethodLabel,
} from "@/lib/financeFormat";
import {
  ORDER_STATUS_FILTER_OPTIONS,
  orderStatusLabel,
  orderStatusStyle,
} from "@/lib/orderStatus";
import type { FinanceTransaction } from "@/types/finance";

interface FinanceTransactionsProps {
  transactions: FinanceTransaction[];
  currency: string;
}

const PAGE_SIZE = 10;

const StatusBadge = ({ status }: { status: string }) => (
  <span
    className={`inline-flex items-center whitespace-nowrap rounded-[var(--vs-radius-full)] px-[var(--vs-space-1-5)] py-0.5 text-[length:var(--vs-font-size-10)] font-medium ${orderStatusStyle(status)}`}
  >
    {orderStatusLabel(status)}
  </span>
);

const FinanceTransactions = ({
  transactions,
  currency,
}: FinanceTransactionsProps) => {
  const [filter, setFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? transactions
        : transactions.filter((transaction) => transaction.status === filter),
    [transactions, filter],
  );

  const visible = filtered.slice(0, visibleCount);

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      [
        "Date",
        "Commande",
        "Client",
        "Montant",
        "Devise",
        "Statut",
        "Moyen de paiement",
        "Statut du paiement",
      ],
      ...filtered.map((transaction) => [
        transaction.created_at.slice(0, 10),
        transaction.order_number,
        transaction.customer_label,
        transaction.amount,
        currency,
        orderStatusLabel(transaction.status),
        paymentMethodLabel(transaction.payment_method),
        transaction.payment_status,
      ]),
    ];

    downloadCsv(
      `transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      rows,
    );
  };

  return (
    <section
      aria-labelledby="finance-transactions-title"
      className="min-w-0 overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)]"
    >
      <header className="flex flex-col gap-[var(--vs-space-2)] border-b border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-4)] sm:flex-row sm:items-center sm:justify-between sm:p-[var(--vs-space-6)]">
        <div className="min-w-0">
          <h2 id="finance-transactions-title" className="app-section-title">
            Transactions récentes
          </h2>
          <p className="app-section-description mt-0.5 text-[color:var(--vs-color-text-secondary)]">
            {filtered.length} transaction{filtered.length > 1 ? "s" : ""} · client anonymisé
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
          <select
            aria-label="Filtrer les transactions par statut"
            className={`${formControlClassName} h-9! py-0! text-[length:var(--vs-font-size-12)]! sm:w-44`}
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            {ORDER_STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={filtered.length === 0}
            onClick={exportCsv}
          >
            <Download aria-hidden="true" size={14} />
            CSV
          </Button>
        </div>
      </header>

      {filtered.length === 0 ? (
        <p className="p-[var(--vs-space-6)] text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-secondary)]">
          Aucune transaction pour ce filtre.
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[72px_minmax(0,1fr)_104px_106px_126px] gap-[var(--vs-space-3)] border-b border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-subtle)] px-[var(--vs-space-4)] py-[var(--vs-space-2)] sm:px-[var(--vs-space-6)] text-[length:var(--vs-font-size-10)] font-medium uppercase tracking-wide text-[color:var(--vs-color-text-secondary)] sm:grid">
            <span>Date</span>
            <span>Client</span>
            <span className="text-right">Montant</span>
            <span>Statut</span>
            <span>Paiement</span>
          </div>

          <ul className="divide-y divide-[color:var(--vs-color-border-subtle)]">
            {visible.map((transaction) => (
              <li
                key={transaction.store_order_id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[var(--vs-space-3)] gap-y-[var(--vs-space-1)] px-[var(--vs-space-4)] py-[var(--vs-space-3)] sm:px-[var(--vs-space-6)] sm:grid-cols-[72px_minmax(0,1fr)_104px_106px_126px]"
              >
                <span className="hidden text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)] sm:col-start-1 sm:row-start-1 sm:block">
                  {formatDayAndMonth(transaction.created_at)}
                </span>

                <div className="min-w-0 sm:col-start-2 sm:row-start-1">
                  <p className="truncate text-[length:var(--vs-font-size-13)] font-medium text-[color:var(--vs-color-text-primary)]">
                    {transaction.customer_label}
                  </p>
                  <p className="truncate text-[length:var(--vs-font-size-10)] text-[color:var(--vs-color-text-secondary)] sm:hidden">
                    {transaction.order_number} · {formatDayAndMonth(transaction.created_at)}
                  </p>
                </div>

                <p className="justify-self-end whitespace-nowrap font-mono text-[length:var(--vs-font-size-12)] font-semibold text-[color:var(--vs-color-text-primary)] sm:col-start-3 sm:row-start-1 sm:justify-self-end">
                  {formatAmount(transaction.amount, currency)}
                </p>

                <div className="col-start-2 row-start-2 justify-self-end sm:col-start-4 sm:row-start-1 sm:justify-self-start">
                  <StatusBadge status={transaction.status} />
                </div>

                <span
                  className="hidden truncate text-[length:var(--vs-font-size-11)] text-[color:var(--vs-color-text-secondary)] sm:col-start-5 sm:row-start-1 sm:block"
                  title={paymentMethodLabel(transaction.payment_method)}
                >
                  {paymentMethodLabel(transaction.payment_method)}
                </span>
              </li>
            ))}
          </ul>

          {filtered.length > visible.length && (
            <div className="border-t border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-2-5)] text-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Voir {Math.min(PAGE_SIZE, filtered.length - visible.length)} de plus
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default FinanceTransactions;
