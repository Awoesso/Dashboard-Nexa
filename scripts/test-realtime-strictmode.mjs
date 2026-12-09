import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const pageMockPrefix = "\0realtime-page-test:";
const pageMocks = {
  name: "realtime-page-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source.startsWith("virtual:realtime-page-")) {
      return `${pageMockPrefix}${source.slice("virtual:realtime-page-".length)}`;
    }
    return null;
  },
  load(id) {
    if (!id.startsWith(pageMockPrefix)) return null;
    if (id.endsWith("use-orders")) {
      return `export const useOrders = () => ({ orders: [], loading: true, error: null });`;
    }
    if (id.endsWith("use-dashboard")) {
      return `export const useDashboard = () => ({ loading: true });`;
    }
    if (id.endsWith("use-profile")) {
      return `export const useProfile = () => ({ isLoading: true });`;
    }
    if (id.endsWith("use-store")) {
      return `export const useStore = () => ({ store: null, loading: true, error: null });`;
    }
    if (id.endsWith("use-notifications")) {
      return `export const useNotifications = () => ({
        notifications: [], unreadCount: 0, loading: true, error: null,
        refresh: async () => {}, markAsRead: async () => {},
        markAllAsRead: async () => {}, removeNotification: async () => {},
        removeReadNotifications: async () => {},
      });`;
    }
    if (id.endsWith("notification-service")) {
      return `export const getNotificationOrderId = () => null;`;
    }
    if (id.endsWith("order-service")) {
      return `export const getOrderByStoreOrderId = async () => null;
        export const getOrderItems = async () => [];
        export const updateOrderStatus = async () => {};`;
    }
    if (id.endsWith("marketplace-service")) {
      return `export const getMarketplaceProducts = async () => [];
        export const deleteMarketplaceProduct = async () => {};
        export const subscribeToMarketplaceSales = () => () => {};`;
    }
    return "export default function MockChild() { return null; }";
  },
};

const pageServer = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [pageMocks, react()],
  resolve: {
    alias: {
      "@/hooks/useOrders": "virtual:realtime-page-use-orders",
      "@/hooks/useDashboard": "virtual:realtime-page-use-dashboard",
      "@/Context/useProfile": "virtual:realtime-page-use-profile",
      "@/hooks/useStore": "virtual:realtime-page-use-store",
      "@/hooks/useNotifications": "virtual:realtime-page-use-notifications",
      "@/services/orders.service": "virtual:realtime-page-order-service",
      "@/services/notifications.service": "virtual:realtime-page-notification-service",
      "./marketplace.service": "virtual:realtime-page-marketplace-service",
      "./LeaderboardHeader": "virtual:realtime-page-child",
      "./LeaderboardStatcard": "virtual:realtime-page-child",
      "./LeaderboardOrders": "virtual:realtime-page-child",
      "./GlobalStatCard": "virtual:realtime-page-child",
      "./DOCPERFORMANCE": "virtual:realtime-page-child",
      "./DahWallet": "virtual:realtime-page-child",
      "./RecentActivities": "virtual:realtime-page-child",
      "./DashChart": "virtual:realtime-page-child",
      "./MarketplaceHeader": "virtual:realtime-page-child",
      "./MarketplaceToolbar": "virtual:realtime-page-child",
      "./MarketplaceList": "virtual:realtime-page-child",
      "./MarketplaceEmptyState": "virtual:realtime-page-child",
      "./MarketplaceErrorState": "virtual:realtime-page-child",
      "./ProductDeleteModal": "virtual:realtime-page-child",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: { middlewareMode: true },
});

const pageModules = await Promise.all([
  pageServer.ssrLoadModule("/src/Pages/leaderboard/Leaderboard.tsx"),
  pageServer.ssrLoadModule("/src/Pages/leaderboard/OrderPage.tsx"),
  pageServer.ssrLoadModule("/src/Pages/marketplace/Marketplace.tsx"),
  pageServer.ssrLoadModule("/src/Pages/dashboard/Dashboard.tsx"),
  pageServer.ssrLoadModule("/src/Pages/dashboard/NotificationsPage.tsx"),
]);

const serviceMockPrefix = "\0realtime-service-test:";
const serviceMocks = {
  name: "realtime-service-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source === "virtual:realtime-service-supabase") {
      return `${serviceMockPrefix}supabase`;
    }
    if (source === "virtual:realtime-service-image-access") {
      return `${serviceMockPrefix}image-access`;
    }
    if (source === "@/lib/supabase") return `${serviceMockPrefix}supabase`;
    if (source === "@/services/productImageAccess") return `${serviceMockPrefix}image-access`;
    return null;
  },
  load(id) {
    if (id === `${serviceMockPrefix}supabase`) {
      return "export const supabase = globalThis.__realtimeSupabase;";
    }
    if (id === `${serviceMockPrefix}image-access`) {
      return "export const fetchProductImagePreview = async () => null;";
    }
    return null;
  },
};

const serviceServer = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [serviceMocks],
  resolve: {
    alias: {
      "@/lib/supabase": "virtual:realtime-service-supabase",
      "@/services/productImageAccess": "virtual:realtime-service-image-access",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: { middlewareMode: true },
});

let activeTopics;
let channels;
let removals;
const client = {
  channel(topic) {
    if (activeTopics.has(topic)) return activeTopics.get(topic);
    let subscribed = false;
    const channel = {
      topic,
      listeners: [],
      on() {
        if (subscribed) {
          throw new Error(`cannot add postgres_changes callbacks for realtime:${topic} after subscribe()`);
        }
        this.listeners.push(arguments[1]);
        return this;
      },
      subscribe() {
        if (activeTopics.has(topic)) {
          throw new Error(`channel topic reused: ${topic}`);
        }
        subscribed = true;
        activeTopics.set(topic, this);
        channels.push(this);
        return this;
      },
    };
    return channel;
  },
  removeChannel(channel) {
    removals.push(channel.topic);
    return new Promise((resolve) => {
      setTimeout(() => {
        if (activeTopics.get(channel.topic) === channel) {
          activeTopics.delete(channel.topic);
        }
        resolve("ok");
      }, 0);
    });
  },
};

function resetFakeRealtimeClient() {
  activeTopics = new Map();
  channels = [];
  removals = [];
}

resetFakeRealtimeClient();
globalThis.__realtimeSupabase = client;
const ordersService = await serviceServer.ssrLoadModule(
  "/src/services/orders.service.ts",
);
const notificationsService = await serviceServer.ssrLoadModule(
  "/src/services/notifications.service.ts",
);
const dashboardService = await serviceServer.ssrLoadModule(
  "/src/services/dashboard.service.ts",
);
const marketplaceService = await serviceServer.ssrLoadModule(
  "/src/Pages/marketplace/marketplace.service.ts",
);

function renderPage(Component, path) {
  const markup = renderToString(
    createElement(
      StrictMode,
      null,
      createElement(
        MemoryRouter,
        { initialEntries: [path] },
        createElement(Component),
      ),
    ),
  );
  assert.ok(markup.length > 0);
}

after(async () => {
  delete globalThis.__realtimeSupabase;
  await Promise.all([pageServer.close(), serviceServer.close()]);
});

test("orders, Marketplace, Dashboard and Notifications render inside StrictMode", () => {
  const paths = [
    "/dashboard/leaderboard",
    "/dashboard/leaderboard/orders/example",
    "/dashboard/marketplace",
    "/dashboard/home",
    "/dashboard/notifications",
  ];
  for (const [index, path] of paths.entries()) {
    assert.doesNotThrow(() => renderPage(pageModules[index].default, path));
  }
});

test("StrictMode setup-cleanup-setup uses a fresh channel for every subscription", async () => {
  resetFakeRealtimeClient();
  const subscriptions = [
    () => ordersService.subscribeToOrders("store-A", () => {}),
    () => notificationsService.subscribeToNotifications({}),
    () => dashboardService.subscribeToDashboard("store-A", () => {}),
    () => marketplaceService.subscribeToMarketplaceSales("store-A", () => {}),
  ];

  for (const subscribe of subscriptions) {
    const cleanupFirst = subscribe();
    cleanupFirst();
    const cleanupSecond = subscribe();
    cleanupSecond();
  }

  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.equal(channels.length, subscriptions.length * 2);
  assert.equal(removals.length, subscriptions.length * 2);
  assert.equal(new Set(channels.map((channel) => channel.topic)).size, channels.length);
  assert.equal(activeTopics.size, 0);

  const scopedListeners = channels.flatMap((channel) => channel.listeners)
    .filter((listener) => ["products", "order_items", "store_orders"].includes(listener?.table));
  assert.ok(scopedListeners.length > 0);
  assert.ok(scopedListeners.every((listener) => listener.filter === "store_id=eq.store-A"));
});

test("store-scoped realtime subscriptions wait for a store id", () => {
  resetFakeRealtimeClient();
  ordersService.subscribeToOrders(null, () => {});
  dashboardService.subscribeToDashboard(null, () => {});
  marketplaceService.subscribeToMarketplaceSales(null, () => {});

  assert.equal(channels.length, 0);
});
