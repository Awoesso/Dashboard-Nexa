import { lazy } from "react";

export const PublicHome = lazy(() => import("./Pages/home/PublicHome"));
export const LegalCenter = lazy(() => import("./Pages/legal/LegalCenter"));
export const DashboardPage = lazy(() => import("./Pages/dashboard/Dashboard"));
export const ProductsNew = lazy(() => import("./Pages/products/ProductsNew"));
export const MarketplaceProductDetails = lazy(
  () => import("@/Pages/marketplace/MarketplaceProductDetails")
);
export const OrderPage = lazy(() => import("@/Pages/leaderboard/OrderPage"));
export const Leaderboard = lazy(() => import("@/Pages/leaderboard/Leaderboard"));
export const Settings = lazy(() => import("@/Pages/settings/Settings"));
export const MyStore = lazy(() => import("@/Pages/store/MyStore"));
export const DskStoreEditorView = lazy(() => import("@/views/DskStoreEditorView"));
export const Marketplace = lazy(() => import("@/Pages/marketplace/Marketplace"));
export const FinancePage = lazy(() => import("@/Pages/dashboard/FinancePage"));
export const HelpPage = lazy(() => import("@/Pages/dashboard/HelpPage"));
export const NotificationsPage = lazy(() => import("@/Pages/dashboard/NotificationsPage"));
export const SignIn = lazy(() => import("./Pages/auth/SignIn"));
export const SignUp = lazy(() => import("./Pages/auth/SignUp"));
export const ForgotPassword = lazy(() => import("./Pages/auth/ForgotPassword"));
export const ResetPassword = lazy(() => import("./Pages/auth/ResetPassword"));

export const RouteLoading = () => (
  <div
    className="mx-auto! w-full! max-w-[var(--vs-size-settings-content-max-width)]! px-[var(--vs-spacing-page-inline)]! py-[var(--vs-spacing-page-block)]!"
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <span className="sr-only">Chargement de la page…</span>
    {/* Squelette discret : le contenu suivant apparaît sans faire clignoter la page. */}
    <div className="animate-pulse! space-y-[var(--vs-space-3)]!">
      <div className="h-7! w-48! rounded-[var(--vs-radius-lg)]! bg-[color:var(--vs-color-surface-subtle)]!" />
      <div className="h-4! w-72! max-w-full! rounded-[var(--vs-radius-md)]! bg-[color:var(--vs-color-surface-subtle)]!" />
      <div className="grid! gap-[var(--vs-space-3)]! pt-[var(--vs-space-3)]! sm:grid-cols-3!">
        <div className="h-24! rounded-[var(--vs-radius-2xl)]! bg-[color:var(--vs-color-surface-subtle)]!" />
        <div className="h-24! rounded-[var(--vs-radius-2xl)]! bg-[color:var(--vs-color-surface-subtle)]!" />
        <div className="h-24! rounded-[var(--vs-radius-2xl)]! bg-[color:var(--vs-color-surface-subtle)]!" />
      </div>
    </div>
  </div>
);
