import { lazy, Suspense, useEffect, useState } from "react";
import { useDashboard } from "@/hooks/useDashboard";
import GlobalStatCard from "./GlobalStatCard";
import DocPerformance from "./DOCPERFORMANCE";
import DashWallet from "./DahWallet";
import RecentActivities from "./RecentActivities";
import { useProfile } from "@/Context/useProfile";
import Button from "@/components/ui/Button";
import { t } from "@/lib/locale.fr-TG";

const DashChart = lazy(() => import("./DashChart"));

// ================= WELCOME MESSAGES =================

interface WelcomeMessage {
  title: string;
}

const WELCOME_MESSAGES: WelcomeMessage[] = [
  {
    title: "Ravi de vous retrouver",
  },
  {
    title: "Et si vous faisiez grandir votre activité ?",
  },
  {
    title: "Bienvenue dans votre espace",
  },
];

const WELCOME_MESSAGE_INTERVAL = 20 * 60 * 60 * 1000;

// ================= DASHBOARD =================

const Dashboard = () => {
  const [messageIndex, setMessageIndex] = useState(() =>
    Math.floor(Math.random() * WELCOME_MESSAGES.length),
  );
  const currentMessage = WELCOME_MESSAGES[messageIndex];

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setMessageIndex((index) => (index + 1) % WELCOME_MESSAGES.length);
    }, WELCOME_MESSAGE_INTERVAL);

    return () => window.clearInterval(intervalId);
  }, []);

  const {
    profile,
    isLoading: profileLoading,
    error: profileError,
    refreshProfile,
  } = useProfile();
  const {
    data: dashboardData,
    analytics,
    stats,
    topProducts,
    activities,
    refreshKey,
    periodOptions,
    storeId,
    loading: dashboardLoading,
    error: dashboardError,
    refresh: refreshDashboard,
  } = useDashboard();

  // ================= LOADING SKELETON =================

  if (profileLoading || dashboardLoading) {
    return (
      <div
        className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-spacing-page-inline)] py-[var(--vs-spacing-page-block)]"
        role="status"
        aria-label={t("dashboard.loading")}
      >
        <div>
          {/* Header Skeleton */}
          <section>
            <div className="skeleton h-5 w-48 rounded-[var(--vs-radius-md)] sm:h-6 sm:w-56" />
            <div className="skeleton mt-[var(--vs-space-2)] h-3 w-64 max-w-full rounded-[var(--vs-radius-md)] sm:h-3.5 sm:w-80" />
          </section>

          {/* Grid Skeleton */}
          <div className="mt-[var(--vs-space-4)] grid grid-cols-1 gap-[var(--vs-space-4)] sm:mt-[var(--vs-space-5)] lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">
            {/* Left Column */}
            <div className="grid min-w-0 gap-[var(--vs-space-4)]">
              <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
                  <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
                    <div className="skeleton h-7 w-7 shrink-0 rounded-[var(--vs-radius-full)]" />
                    <div className="skeleton h-3 w-32 rounded-[var(--vs-radius-md)] sm:h-3.5 sm:w-36" />
                  </div>
                  <div className="skeleton h-7 w-16 shrink-0 rounded-[var(--vs-radius-full)] sm:h-8 sm:w-20" />
                </div>

                <div className="mt-[var(--vs-space-3)] min-w-0 overflow-hidden">
                  <div className="grid grid-cols-2 gap-[var(--vs-space-3)] sm:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                      <div
                        key={i}
                        className="rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-subtle)] p-[var(--vs-space-3)]"
                      >
                        <div className="skeleton h-3 w-16 rounded-[var(--vs-radius-md)]" />
                        <div className="skeleton mt-[var(--vs-space-2)] h-6 w-20 rounded-[var(--vs-radius-md)]" />
                        <div className="skeleton mt-[var(--vs-space-2)] h-2.5 w-14 rounded-[var(--vs-radius-md)]" />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
                  <div>
                    <div className="skeleton h-3.5 w-36 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-48 rounded-[var(--vs-radius-md)]" />
                  </div>
                  <div className="skeleton h-7 w-16 rounded-[var(--vs-radius-md)]" />
                </div>
                <div className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-3)]">
                  <div className="skeleton h-2.5 w-full rounded-[var(--vs-radius-full)]" />
                  <div className="grid grid-cols-3 gap-[var(--vs-space-3)]">
                    <div className="skeleton h-8 rounded-[var(--vs-radius-lg)]" />
                    <div className="skeleton h-8 rounded-[var(--vs-radius-lg)]" />
                    <div className="skeleton h-8 rounded-[var(--vs-radius-lg)]" />
                  </div>
                  <div className="skeleton h-20 w-full rounded-[var(--vs-radius-xl)]" />
                </div>
              </section>

              <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
                  <div>
                    <div className="skeleton h-3.5 w-28 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-44 rounded-[var(--vs-radius-md)]" />
                  </div>
                  <div className="skeleton h-7 w-20 rounded-[var(--vs-radius-md)]" />
                </div>
                <div className="mt-[var(--vs-space-5)]">
                  <div className="relative h-56 overflow-hidden rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-subtle)]/40">
                    <div className="absolute inset-x-3 bottom-3 top-3 flex flex-col justify-between">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="skeleton h-px w-full" />
                      ))}
                    </div>
                    <div className="absolute bottom-6 left-4 right-4 flex h-36 items-end gap-[var(--vs-space-2)]">
                      {[35, 50, 42, 67, 58, 75, 63, 82].map((height, i) => (
                        <div
                          key={i}
                          className="skeleton flex-1 rounded-t-md"
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="mt-[var(--vs-space-3)] flex items-center justify-between gap-[var(--vs-space-3)]">
                    <div className="skeleton h-2.5 w-16 rounded-[var(--vs-radius-md)]" />
                    <div className="flex gap-[var(--vs-space-2)]">
                      <div className="skeleton h-2.5 w-12 rounded-[var(--vs-radius-md)]" />
                      <div className="skeleton h-2.5 w-12 rounded-[var(--vs-radius-md)]" />
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Column */}
            <div className="grid min-w-0 gap-[var(--vs-space-4)]">
              <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="skeleton h-3.5 w-20 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-32 rounded-[var(--vs-radius-md)]" />
                  </div>
                  <div className="skeleton h-7 w-7 rounded-[var(--vs-radius-lg)]" />
                </div>
                <div className="mt-[var(--vs-space-5)]">
                  <div className="skeleton h-7 w-32 rounded-[var(--vs-radius-md)]" />
                  <div className="skeleton mt-[var(--vs-space-2)] h-2.5 w-28 rounded-[var(--vs-radius-md)]" />
                </div>
                <div className="mt-[var(--vs-space-5)] grid grid-cols-2 gap-[var(--vs-space-2)]">
                  <div className="rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)]">
                    <div className="skeleton h-2.5 w-16 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-2)] h-4 w-20 rounded-[var(--vs-radius-md)]" />
                  </div>
                  <div className="rounded-[var(--vs-radius-lg)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-3)]">
                    <div className="skeleton h-2.5 w-16 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-2)] h-4 w-20 rounded-[var(--vs-radius-md)]" />
                  </div>
                </div>
                <div className="skeleton mt-[var(--vs-space-4)] h-9 w-full rounded-[var(--vs-radius-lg)]" />
              </section>

              <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
                <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
                  <div>
                    <div className="skeleton h-3.5 w-32 rounded-[var(--vs-radius-md)]" />
                    <div className="skeleton mt-[var(--vs-space-1-5)] h-2.5 w-40 rounded-[var(--vs-radius-md)]" />
                  </div>
                  <div className="skeleton h-6 w-14 rounded-[var(--vs-radius-md)]" />
                </div>
                <div className="mt-[var(--vs-space-4)] space-y-[var(--vs-space-3)]">
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-[var(--vs-space-3)]"
                    >
                      <div className="skeleton h-8 w-8 shrink-0 rounded-[var(--vs-radius-full)]" />
                      <div className="min-w-0 flex-1">
                        <div className="skeleton h-2.5 w-24 rounded-[var(--vs-radius-md)]" />
                        <div className="skeleton mt-[var(--vs-space-1-5)] h-2 w-32 rounded-[var(--vs-radius-md)]" />
                      </div>
                      <div className="skeleton h-2.5 w-10 rounded-[var(--vs-radius-md)]" />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= ERROR STATE =================

  if (profileError || dashboardError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-space-4)]">
        <div className="rounded-[var(--vs-radius-xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)] text-center">
          <p className="app-body-copy font-medium! text-[color:var(--vs-color-danger-600)]!">
            {profileError
              ? t("dashboard.profileError")
              : t("dashboard.dashboardError")}
          </p>
          <p className="app-body-copy mt-[var(--vs-space-1)]">
            {profileError ?? dashboardError}
          </p>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              void refreshProfile();
              void refreshDashboard();
            }}
            className="mt-[var(--vs-space-4)]!"
          >
            {t("dashboard.retry")}
          </Button>
        </div>
      </div>
    );
  }

  // ================= MAIN RENDER =================

  const firstName = profile?.first_name?.trim();

  return (
    <div className="min-h-screen bg-[color:var(--vs-color-surface-canvas)] px-[var(--vs-spacing-page-inline)] py-[var(--vs-spacing-page-block)]">
      {/* Header */}
      <section className=" flex gap-[var(--vs-space-2)] sm:gap-[var(--vs-space-3)] align-items-center ">
        <div>
          {" "}
          <h1 className="app-page-title text-[color:var(--vs-color-text-primary)]">
            {firstName
              ? t("dashboard.greeting", { name: firstName })
              : t("dashboard.greetingFallback")}
          </h1>
          <div className="mt-[var(--vs-space-1)]">
            <p className="app-page-description text-[color:var(--vs-color-text-secondary)]">
              {currentMessage.title}
            </p>
          </div>
        </div>
{/* milestone  */}
        <div className=" rounded-full  bg-[color:var(--vs-color-surface-card)]  w-full flex justify-between align-items-center ">
          <div className="flex align-items-center"> next milestone : nextMilestone </div>
          <div>
            <button>take action</button>
          </div>
        </div>
      </section>




      {/* Grid */}
      <div className="mt-[var(--vs-space-4)] grid grid-cols-1 gap-[var(--vs-space-4)] sm:mt-[var(--vs-space-5)] lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">
        {/* Left Column */}
        <div className="grid min-w-0 gap-[var(--vs-space-4)]">
          <section className="min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]">
            <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
              <div className="flex min-w-0 items-center gap-[var(--vs-space-2)]">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-surface-inverse)] text-[color:var(--vs-color-text-inverse)]">
                  <span className="text-[length:var(--vs-font-size-10)]">
                    ✦
                  </span>
                </div>
                <span className="app-section-title truncate text-[color:var(--vs-color-text-primary)]">
                  {t("stats.sectionTitle")}
                </span>
              </div>
            </div>

            <div className="mt-[var(--vs-space-3)] min-w-0 overflow-hidden">
              <GlobalStatCard stats={stats} />
            </div>
          </section>

          <div className="min-w-0">
            <DocPerformance products={topProducts} />
          </div>

          <div className="min-w-0">
            <Suspense fallback={null}>
              <DashChart
                analytics={analytics}
                periodOptions={periodOptions}
                refreshKey={refreshKey}
                storeId={storeId}
                storeCreatedAt={dashboardData?.storeCreatedAt ?? null}
              />
            </Suspense>
          </div>
        </div>

        {/* Right Column */}
        <div className="grid min-w-0 gap-[var(--vs-space-4)]">
          <div className="min-w-0">
            <DashWallet />
          </div>

          <div className="min-w-0">
            <RecentActivities activities={activities} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
