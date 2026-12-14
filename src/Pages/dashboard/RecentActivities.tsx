import { useState } from "react";
import {
  Wallet,
  Download,
  CircleCheck,
} from "lucide-react";

import { Link } from "react-router-dom";

import { t } from "@/lib/locale.fr-TG";

import type {
  DashboardActivity,
  DashboardActivityType,
} from "@/services/dashboard.service";

const activityStyles: Record<
  DashboardActivityType,
  {
    icon: typeof Wallet;
    container: string;
    iconColor: string;
  }
> = {
  order: {
    icon: Wallet,
    container: "bg-[color:var(--vs-color-warning-100)]",
    iconColor: "text-[color:var(--vs-color-warning-500)]",
  },

  notification: {
    icon: Download,
    container: "bg-[color:var(--vs-color-info-100)]",
    iconColor: "text-[color:var(--vs-color-info-500)]",
  },

  payment: {
    icon: CircleCheck,
    container: "bg-[color:var(--vs-color-success-100)]",
    iconColor: "text-[color:var(--vs-color-success-500)]",
  },
};

const formatRelativeTime = (
  createdAt: string
): string => {
  const time = new Date(createdAt).getTime();

  if (Number.isNaN(time)) {
    return "Récemment";
  }

  const diffMinutes = Math.max(
    0,
    Math.round(
      (Date.now() - time) / 60000
    )
  );

  if (diffMinutes < 1) {
    return t("activity.justNow");
  }

  if (diffMinutes < 60) {
    return t("activity.minutesAgo", { count: diffMinutes });
  }

  const diffHours = Math.floor(diffMinutes / 60);

  if (diffHours < 24) {
    return t("activity.hoursAgo", { count: diffHours });
  }

  const diffDays = Math.floor(diffHours / 24);

  if (diffDays < 7) {
    return t("activity.daysAgo", { count: diffDays });
  }

  return new Date(createdAt).toLocaleDateString(
    "fr-FR",
    {
      day: "2-digit",
      month: "2-digit",
    }
  );
};

type RecentActivitiesProps = {
  activities?: DashboardActivity[];
};

type ActivityFilter = "today" | "yesterday" | "week";

const getActivityFilterStart = (filter: ActivityFilter): Date => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (filter === "yesterday") {
    start.setDate(start.getDate() - 1);
  } else if (filter === "week") {
    const daysSinceMonday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - daysSinceMonday);
  }

  return start;
};

const getActivityFilterEnd = (filter: ActivityFilter): Date => {
  const end = getActivityFilterStart(filter);
  end.setDate(end.getDate() + (filter === "week" ? 7 : 1));
  return end;
};

const RecentActivities = ({
  activities = [],
}: RecentActivitiesProps) => {
  const [filter, setFilter] = useState<ActivityFilter>("today");
  const [showAll, setShowAll] = useState(false);
  const start = getActivityFilterStart(filter);
  const end = getActivityFilterEnd(filter);
  const filteredActivities = activities.filter((activity) => {
    const timestamp = new Date(activity.createdAt).getTime();
    return Number.isFinite(timestamp) && timestamp >= start.getTime() && timestamp < end.getTime();
  });
  const visibleActivities = showAll
    ? filteredActivities
    : filteredActivities.slice(0, 4);
  const filters: { id: ActivityFilter; label: string }[] = [
    { id: "today", label: t("activity.filterToday") },
    { id: "yesterday", label: t("activity.filterYesterday") },
    { id: "week", label: t("activity.filterWeek") },
  ];

  return (
    <section className="w-full min-w-0 rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3-5)] sm:p-[var(--vs-space-4)]">

      {/* Header */}

      <div className="flex min-w-0 items-center justify-between gap-[var(--vs-space-3)]">

        <h2 className="app-section-title min-w-0 truncate text-[color:var(--vs-color-text-primary)]">
          {t("activity.title")}
        </h2>

        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((current) => !current)}
          className="shrink-0 rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] px-[var(--vs-space-2-5)] py-[var(--vs-space-1)] !text-xs font-medium text-[color:var(--vs-color-neutral-700)] transition-colors hover:bg-[color:var(--vs-color-state-hover-surface)]"
        >
          {showAll ? t("activity.showLess") : t("activity.showMore")}
        </button>

      </div>

      {/* Filter */}

      <div className="mt-[var(--vs-space-3)] flex w-full gap-[var(--vs-space-1)] rounded-[var(--vs-radius-full)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-subtle)] p-[var(--vs-space-1)] sm:gap-[var(--vs-space-1-5)]">

        {filters.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => {
              setFilter(id);
              setShowAll(false);
            }}
            className={`min-w-0 flex-1 rounded-[var(--vs-radius-full)] border px-[var(--vs-space-1-5)] py-[var(--vs-space-2)] !text-[length:var(--vs-font-size-11)] font-semibold transition-colors sm:!text-[11.5px] ${
              filter === id
                ? "border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] text-[color:var(--vs-color-neutral-800)] shadow-[var(--vs-shadow-utility-sm)]"
                : "border-transparent text-[color:var(--vs-color-text-secondary)] hover:text-[color:var(--vs-color-neutral-700)]"
            }`}
          >
            {label}
          </button>
        ))}

      </div>

      {/* Activities */}

      <div className="mt-[var(--vs-space-3)] divide-y divide-[color:var(--vs-color-border-subtle)]">

        {filteredActivities.length === 0 ? (
          <div className="py-[var(--vs-space-5)] text-center">
            <p className="text-[length:var(--vs-font-size-11)] leading-5 text-[color:var(--vs-color-text-secondary)]">
              {activities.length === 0
                ? t("activity.empty")
                : t("activity.emptyPeriod")}
            </p>
            {activities.length === 0 && (
              <Link
                to="/dashboard/store"
                className="mt-[var(--vs-space-2)] inline-flex text-[length:var(--vs-font-size-11)] font-semibold text-[color:var(--vs-color-primary-700)] underline-offset-4 hover:underline"
              >
                {t("activity.emptyAction")}
              </Link>
            )}
          </div>
        ) : (
          visibleActivities.map((activity) => {
            const style = activityStyles[activity.type];
            const Icon = style.icon;

            return (
              <div
                key={activity.id}
                className="
                  flex
                  min-w-0
                  items-center
                  gap-[var(--vs-space-2)]
                  py-[var(--vs-space-2-5)]
                  sm:gap-[var(--vs-space-2-5)]
                "
              >

                {/* Icon */}

                <div
                  className={`
                    flex
                    h-7 w-7
                    shrink-0
                    items-center justify-center
                    rounded-[var(--vs-radius-full)]
                    ${style.container}
                  `}
                >
                  <Icon
                    size={12}
                    strokeWidth={2}
                    className={style.iconColor}
                  />
                </div>

                {/* Content */}

                <div className="min-w-0 flex-1">

                  <p className="app-body-copy truncate font-medium!">
                    {activity.title}
                  </p>

                  <p className="app-section-description truncate text-[color:var(--vs-color-text-muted)]!">
                    {activity.description}
                  </p>

                </div>

                {/* Time */}

                <span
                  className="
                    max-w-[55px]
                    shrink-0
                    truncate
                    !text-[length:var(--vs-font-size-9)]
                    font-semibold
                    text-[color:var(--vs-color-neutral-700)]
                    sm:max-w-none
                    sm:!text-[length:var(--vs-font-size-10)]
                  "
                >
                  {formatRelativeTime(activity.createdAt)}
                </span>

              </div>
            );
          })
        )}

      </div>

    </section>
  );
};

export default RecentActivities;