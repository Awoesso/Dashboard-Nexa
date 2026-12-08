import { lazy } from "react";

export const PublicHome = lazy(() => import("./Pages/home/PublicHome"));
export const DashboardPage = lazy(() => import("./Pages/dashboard/Dashboard"));
export const ProductsNew = lazy(() => import("./Pages/products/ProductsNew"));
export const MarketplaceProductDetails = lazy(
  () => import("@/Pages/marketplace/MarketplaceProductDetails")
);
export const OrderPage = lazy(() => import("./Pages/leaderboard/OrderPage"));
export const Leaderboard = lazy(() => import("./Pages/leaderboard/Leaderboard"));
export const Settings = lazy(() => import("./Pages/settings/Settings"));
export const MyStore = lazy(() => import("./Pages/store/MyStore"));
export const DskStoreEditorView = lazy(() => import("./views/DskStoreEditorView"));
export const Marketplace = lazy(() => import("./Pages/marketplace/Marketplace"));
export const FinancePage = lazy(() => import("./Pages/dashboard/FinancePage"));
export const HelpPage = lazy(() => import("./Pages/dashboard/HelpPage"));
export const NotificationsPage = lazy(() => import("./Pages/dashboard/NotificationsPage"));
export const SignIn = lazy(() => import("./Pages/auth/SignIn"));
export const SignUp = lazy(() => import("./Pages/auth/SignUp"));
export const ForgotPassword = lazy(() => import("./Pages/auth/ForgotPassword"));
export const ResetPassword = lazy(() => import("./Pages/auth/ResetPassword"));

export const RouteLoading = () => (
  <div
    className="flex min-h-screen items-center justify-center gap-[var(--vs-space-3)] bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-4)] text-sm text-[color:var(--vs-color-text-secondary)]"
    role="status"
    aria-live="polite"
  >
    <span className="sr-only">Chargement de la page…</span>
  </div>
);
