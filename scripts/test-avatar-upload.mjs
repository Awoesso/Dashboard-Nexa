import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import react from "@vitejs/plugin-react";
import { createServer } from "vite";

const mockPrefix = "\0avatar-upload:";
const mocks = {
  name: "avatar-upload-mocks",
  enforce: "pre",
  resolveId(source) {
    if (source.startsWith("virtual:avatar-upload-")) {
      return `${mockPrefix}${source.slice("virtual:avatar-upload-".length)}`;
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
    if (id === `${mockPrefix}supabase`) {
      return `export const supabase = {};`;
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
      "@/Context/useProfile": "virtual:avatar-upload-profile",
      "@/Context/Authcontext": "virtual:avatar-upload-auth",
      "@/components/Notifications/NotificationCenter":
        "virtual:avatar-upload-notification",
      "@/lib/supabase": "virtual:avatar-upload-supabase",
      "@": new URL("../src", import.meta.url).pathname,
    },
  },
  server: {
    middlewareMode: true,
  },
});

const { uploadAndSaveAvatar } = await vite.ssrLoadModule(
  "/src/services/avatarService.ts",
);
const { prepareAvatarImage } = await vite.ssrLoadModule(
  "/src/lib/avatarImageUtils.ts",
);
const { default: Navbar } = await vite.ssrLoadModule(
  "/src/components/layout/Navbar.tsx",
);
const { ProfileContext } = await vite.ssrLoadModule(
  "virtual:avatar-upload-profile",
);

after(async () => {
  await vite.close();
});

const makeFile = (name, type, size = 32) =>
  new File([new Uint8Array(size)], name, { type });

const createMockClient = ({
  avatarUrl = "https://local.test/storage/v1/object/public/avatars/user-1/old.jpg",
  failProfileSave = false,
} = {}) => {
  const calls = [];
  const persistedProfile = {
    id: "user-1",
    first_name: "Awa",
    last_name: "Sow",
    avatar_url: avatarUrl,
  };
  const client = {
    upload: async (path, file) => {
      calls.push(["upload", path, file]);
      return { error: null };
    },
    getPublicUrl: (path) => `https://local.test/storage/v1/object/public/avatars/${path}`,
    saveProfileAvatar: async (userId, nextUrl) => {
      calls.push(["profile", userId, nextUrl]);
      if (failProfileSave) {
        return { error: new Error("profile write denied") };
      }
      persistedProfile.avatar_url = nextUrl;
      return { error: null };
    },
    remove: async (path) => {
      calls.push(["remove", path]);
      return { error: null };
    },
  };
  return { calls, client, persistedProfile };
};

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

test("avatar is uploaded, saved, refreshed, and displayed by Navbar", async () => {
  const { calls, client, persistedProfile } = createMockClient();
  let reloadedProfile = null;
  const url = await uploadAndSaveAvatar(
    makeFile("source.jpg", "image/jpeg"),
    "user-1",
    persistedProfile.avatar_url,
    async () => {
      calls.push(["refresh"]);
      reloadedProfile = { ...persistedProfile };
    },
    client,
    async () => makeFile("avatar.webp", "image/webp"),
  );

  assert.deepEqual(calls.map(([name]) => name), [
    "upload",
    "profile",
    "refresh",
    "remove",
  ]);
  assert.equal(reloadedProfile.avatar_url, url);
  assert.match(renderNavbar(reloadedProfile), new RegExp(`src="${url}"`));
});

test("unsupported formats and oversized prepared images do not save an avatar URL", async () => {
  const { calls, client, persistedProfile } = createMockClient();
  const originalUrl = persistedProfile.avatar_url;

  await assert.rejects(
    uploadAndSaveAvatar(
      makeFile("not-an-image.txt", "text/plain"),
      "user-1",
      originalUrl,
      async () => {},
      client,
      async (file) => file,
    ),
    /Format non accepté/,
  );
  await assert.rejects(
    uploadAndSaveAvatar(
      makeFile("large.jpg", "image/jpeg"),
      "user-1",
      originalUrl,
      async () => {},
      client,
      async () => makeFile("large.jpg", "image/jpeg", 2 * 1024 * 1024 + 1),
    ),
    /Fichier trop lourd/,
  );

  assert.equal(persistedProfile.avatar_url, originalUrl);
  assert.deepEqual(calls, []);
});

test("failed profile save leaves the old URL and removes the unreferenced upload", async () => {
  const { calls, client, persistedProfile } = createMockClient({
    failProfileSave: true,
  });
  const originalUrl = persistedProfile.avatar_url;

  await assert.rejects(
    uploadAndSaveAvatar(
      makeFile("source.jpg", "image/jpeg"),
      "user-1",
      originalUrl,
      async () => calls.push(["refresh"]),
      client,
      async () => makeFile("avatar.webp", "image/webp"),
    ),
    /profile write denied/,
  );

  assert.equal(persistedProfile.avatar_url, originalUrl);
  assert.deepEqual(calls.map(([name]) => name), ["upload", "profile", "remove"]);
});

test("avatar preparation scales to 512px and encodes WebP at quality 0.85", async () => {
  const previousImage = globalThis.Image;
  const previousDocument = globalThis.document;
  let canvasSize;
  let encoderOptions;

  class MockImage {
    naturalWidth = 1600;
    naturalHeight = 800;
    set src(_url) {
      queueMicrotask(() => this.onload());
    }
  }

  globalThis.Image = MockImage;
  globalThis.document = {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: () => {} }),
        toBlob: (callback, type, quality) => {
          canvasSize = [canvas.width, canvas.height];
          encoderOptions = [type, quality];
          callback(new Blob([new Uint8Array(128)], { type }));
        },
      };
      return canvas;
    },
  };

  try {
    const prepared = await prepareAvatarImage(
      makeFile("original.png", "image/png"),
    );
    assert.deepEqual(canvasSize, [512, 256]);
    assert.deepEqual(encoderOptions, ["image/webp", 0.85]);
    assert.equal(prepared.type, "image/webp");
  } finally {
    globalThis.Image = previousImage;
    globalThis.document = previousDocument;
  }
});
