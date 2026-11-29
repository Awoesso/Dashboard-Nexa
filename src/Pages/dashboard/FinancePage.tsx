import DahWallet from "@/Pages/dashboard/DahWallet";

const FinancePage = () => (
  <main className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
    <header>
      <h1 className="text-xl font-semibold text-gray-900">Finances</h1>
      <p className="mt-1 text-sm text-gray-600">
        Consultez les revenus encaissés et l’activité de vos commandes.
      </p>
    </header>
    <DahWallet />
  </main>
);

export default FinancePage;
