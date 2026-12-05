import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const mockPrefix = "\0navbar-avatar:";
const mocks = {
  name: "navbar-avatar-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source.startsWith("virtual:navbar-avatar-")) {
      return `${mockPrefix}${source.slice("virtual:navbar-avatar-".length)}`;
    }
    return null;
  },
  load(id) {
    if (id === `${mockPrefix}profile`) {
      return `
        import { createContext, useContext } from "react";
        export const ProfileContext = createContext(undefined);
        export const useProfile = () => useContext(ProfileContext);
      `;
    }
    if (id === `${mockPrefix}auth`) {
      return `export const UserAuth = () => ({ signOut: async () => {} });`;
    }
    if (id === `${mockPrefix}notification`) {
      return `export default function MockNotificationCenter() { return null; }`;
    }
    return null;
  },
};

const vite = await createServer({
  configFile: false,
  envDir: false,
  logLevel: "silent",
  plugins: [mocks, react()],
  resolve: {
    alias: {
      "@/Context/useProfile": "virtual:navbar-avatar-profile",
      "@/Context/Authcontext": "virtual:navbar-avatar-auth",
      "@/components/Notifications/NotificationCenter":
        "virtual:navbar-avatar-notification",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: {
    middlewareMode: true,
  },
});

const { default: Navbar } = await vite.ssrLoadModule(
  "/src/components/layout/Navbar.tsx",
);
const { ProfileContext } = await vite.ssrLoadModule(
  "virtual:navbar-avatar-profile",
);

const renderNavbar = (profile) =>
  renderToString(
    createElement(
      MemoryRouter,
      { initialEntries: ["/dashboard/home"] },
      createElement(
        ProfileContext.Provider,
        {
          value: {
            profile,
            isLoading: false,
            error: null,
            refreshProfile: async () => {},
          },
        },
        createElement(Navbar),
      ),
    ),
  );

after(async () => {
  await vite.close();
});

test("Navbar reflects profile avatar changes from context without a page reload", () => {
  const profile = {
    first_name: "Awa",
    last_name: "Sow",
    avatar_url: null,
  };
  const beforeUpdate = renderNavbar(profile);
  assert.match(beforeUpdate, />AS</);

  const afterUpdate = renderNavbar({
    ...profile,
    avatar_url: "https://local.test/avatar-new.png",
  });
  assert.match(afterUpdate, /src="https:\/\/local\.test\/avatar-new\.png"/);
  assert.doesNotMatch(afterUpdate, />AS</);
});
