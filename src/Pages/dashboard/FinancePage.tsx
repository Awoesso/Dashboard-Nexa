import DahWallet from "@/Pages/dashboard/DahWallet";

const FinancePage = () => (
  <main className="mx-auto w-full max-w-5xl space-y-[var(--vs-space-5)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
    <header>
      <h1 className="text-xl font-semibold text-[color:var(--vs-color-text-primary)]">Finances</h1>
      <p className="mt-[var(--vs-space-1)] text-sm text-[color:var(--vs-color-neutral-600)]">
        Consultez les revenus encaissés et l’activité de vos commandes.
      </p>
    </header>
    <DahWallet />
  </main>
);

export default FinancePage;
