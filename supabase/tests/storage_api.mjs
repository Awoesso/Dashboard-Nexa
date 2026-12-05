import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const statusOutput = execFileSync("npx", ["supabase", "status", "-o", "json"], {
  encoding: "utf8",
});
const statusJson = statusOutput.slice(statusOutput.indexOf("{"));
const local = JSON.parse(statusJson);
const apiUrl = local.API_URL;
const anonKey = local.ANON_KEY;
const adminClient = createClient(apiUrl, local.SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const suffix = randomUUID();
const results = [];

const record = (name, passed, detail) => {
  results.push({ test: name, result: passed ? "réussi" : "échoué", detail });
  console.log(`${passed ? "PASS" : "FAIL"} ${name}: ${detail}`);
};

const clientFor = (key, token) =>
  createClient(apiUrl, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });

async function createActor(label) {
  const email = `local-${label}-${suffix}@example.test`;
  const password = `Local-test-${randomUUID()}-A1!`;
  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: label, last_name: "Test" },
  });
  if (createError) throw new Error(`Local actor creation (${label}) failed: ${createError.message}`);

  const client = clientFor(anonKey);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    throw new Error(`Local sign-in (${label}) failed: ${error?.message ?? "No session"}`);
  }
  const actor = clientFor(anonKey, data.session.access_token);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const { data: store, error: storeError } = await actor
      .from("stores")
      .select("id")
      .eq("owner_id", created.user.id)
      .maybeSingle();
    if (storeError) {
      throw new Error(`Local store onboarding (${label}) failed: ${storeError.message}`);
    }
    if (store) return actor;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Local store onboarding (${label}) did not finish.`);
}

const expectError = async (label, action, matcher = null) => {
  try {
    const result = await action();
    if (result?.error) {
      const message = result.error.message ?? result.error.error ?? "request rejected";
      const passed = !matcher || matcher.test(message);
      record(label, passed, message);
      return passed;
    }
    record(label, false, "request unexpectedly succeeded");
    return false;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const passed = !matcher || matcher.test(message);
    record(label, passed, message);
    return passed;
  }
};

const expectSuccess = async (label, action) => {
  try {
    const result = await action();
    if (result?.error) {
      record(label, false, result.error.message);
      return null;
    }
    record(label, true, "request succeeded");
    return result?.data ?? null;
  } catch (error) {
    record(label, false, error instanceof Error ? error.message : String(error));
    return null;
  }
};

async function main() {
  const [merchantA, merchantB, buyer] = await Promise.all([
    createActor("merchant-a"),
    createActor("merchant-b"),
    createActor("buyer"),
  ]);
  const anon = clientFor(anonKey);

  const { data: authA } = await merchantA.auth.getUser();
  const { data: authB } = await merchantB.auth.getUser();
  const { data: buyerAuth } = await buyer.auth.getUser();
  if (!authA.user || !authB.user || !buyerAuth.user) {
    throw new Error("Local test actors did not resolve to authenticated users.");
  }
  for (const [label, client, user] of [
    ["marchand A", merchantA, authA.user],
    ["marchand B", merchantB, authB.user],
    ["acheteur", buyer, buyerAuth.user],
  ]) {
    const [{ data: profile, error: profileError }, { count: storeCount, error: storeError }] =
      await Promise.all([
        client.from("profiles").select("store_name").eq("id", user.id).maybeSingle(),
        client.from("stores").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
      ]);
    const { data: store } = await client
      .from("stores")
      .select("id")
      .eq("owner_id", user.id)
      .maybeSingle();
    const { count: settingsCount, error: settingsError } = store
      ? await client.from("store_settings").select("store_id", { count: "exact", head: true }).eq("store_id", store.id)
      : { count: 0, error: null };
    record(
      `${label}: profil + store_name créé`,
      !profileError && Boolean(profile?.store_name?.trim()),
      profileError?.message ?? (profile?.store_name || "store_name vide"),
    );
    record(
      `${label}: une seule boutique créée`,
      !storeError && storeCount === 1,
      storeError?.message ?? `count=${storeCount}`,
    );
    record(
      `${label}: réglages de boutique créés une fois`,
      !settingsError && settingsCount === 1,
      settingsError?.message ?? `count=${settingsCount}`,
    );
  }

  const getStore = async (client, ownerId) => {
    const { data, error } = await client
      .from("stores")
      .select("id,owner_id,status")
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (error || !data) throw new Error(`Unable to load actor store: ${error?.message}`);
    return data;
  };
  const [storeA, storeB] = await Promise.all([
    getStore(merchantA, authA.user.id),
    getStore(merchantB, authB.user.id),
  ]);
  const productAId = randomUUID();
  const productBId = randomUUID();
  const { error: productAError } = await merchantA.from("products").insert({
    id: productAId,
    store_id: storeA.id,
    name: "Local storage test A",
    slug: `local-storage-a-${suffix}`,
    price: 100,
    status: "draft",
  });
  const { error: productBError } = await merchantB.from("products").insert({
    id: productBId,
    store_id: storeB.id,
    name: "Local storage test B",
    slug: `local-storage-b-${suffix}`,
    price: 100,
    status: "draft",
  });
  if (productAError || productBError) {
    throw new Error(`Unable to seed local API products: ${productAError?.message ?? productBError?.message}`);
  }
  const { error: deactivateError } = await merchantB
    .from("stores")
    .update({ status: "inactive" })
    .eq("id", storeB.id);
  const { error: publishError } = await merchantB
    .from("products")
    .update({ status: "published" })
    .eq("id", productBId);
  if (deactivateError || publishError) {
    throw new Error(`Unable to prepare inactive-store case: ${deactivateError?.message ?? publishError?.message}`);
  }

  const buckets = [
    { name: "product-covers", max: 3 * 1024 * 1024, validMime: "image/png", invalidMime: "text/plain", path: `products/${productAId}/${randomUUID()}.png`, testPath: () => `products/${productAId}/${randomUUID()}.png` },
    { name: "product-covers-draft", max: 3 * 1024 * 1024, validMime: "image/png", invalidMime: "text/plain", path: `products/${productAId}/${randomUUID()}.png`, testPath: () => `products/${productAId}/${randomUUID()}.png` },
    { name: "product-files", max: 50 * 1024 * 1024, validMime: "application/pdf", invalidMime: "image/png", path: `products/${productAId}/${randomUUID()}.pdf`, testPath: () => `products/${productAId}/${randomUUID()}.pdf` },
    { name: "avatars", max: 2 * 1024 * 1024, validMime: "image/png", invalidMime: "application/pdf", path: `${authA.user.id}/${randomUUID()}.png`, testPath: () => `${authA.user.id}/${randomUUID()}.bin` },
  ];

  const stored = new Map();
  for (const bucket of buckets) {
    const storage = merchantA.storage.from(bucket.name);
    const validBody = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], {
      type: bucket.validMime,
    });
    const upload = await expectSuccess(
      `${bucket.name}: propriétaire INSERT`,
      () => storage.upload(bucket.path, validBody, { contentType: bucket.validMime }),
    );
    if (upload) stored.set(bucket.name, bucket);

    await expectError(
      `${bucket.name}: dépassement de taille`,
      () => storage.upload(
        bucket.testPath(),
        new Blob([new Uint8Array(bucket.max + 1)], { type: bucket.validMime }),
        { contentType: bucket.validMime },
      ),
      /size|limit|large|exceed|maximum/i,
    );
    await expectError(
      `${bucket.name}: MIME non autorisé`,
      () => storage.upload(
        bucket.testPath(),
        new Blob([new Uint8Array([1, 2, 3])], { type: bucket.invalidMime }),
        { contentType: bucket.invalidMime },
      ),
      /mime|content.?type|not allowed|invalid|type/i,
    );
  }

  for (const bucketName of ["product-covers-draft", "product-files"]) {
    const bucket = stored.get(bucketName);
    if (!bucket) continue;
    await expectError(
      `${bucketName}: marchand B ne peut pas télécharger A`,
      () => merchantB.storage.from(bucketName).download(bucket.path),
    );
    await expectError(
      `${bucketName}: anonyme ne peut pas télécharger`,
      () => anon.storage.from(bucketName).download(bucket.path),
    );
    await expectError(
      `${bucketName}: marchand B ne peut pas téléverser chez A`,
      () => merchantB.storage.from(bucketName).upload(
        `products/${productAId}/${randomUUID()}.bin`,
        new Blob([new Uint8Array([1])], { type: bucket.validMime }),
        { contentType: bucket.validMime },
      ),
    );
    await expectError(
      `${bucketName}: marchand B ne peut pas remplacer chez A`,
      () => merchantB.storage.from(bucketName).upload(
        bucket.path,
        new Blob([new Uint8Array([1])], { type: bucket.validMime }),
        { contentType: bucket.validMime, upsert: true },
      ),
    );
    const removeResult = await merchantB.storage.from(bucketName).remove([bucket.path]);
    const stillExists = await merchantA.storage.from(bucketName).download(bucket.path);
    record(
      `${bucketName}: marchand B ne peut pas supprimer chez A`,
      Boolean(removeResult.error) || Boolean(stillExists.data),
      stillExists.data ? "objet de A toujours présent" : (removeResult.error?.message ?? "remove filtré sans erreur explicite"),
    );
    const ownerUpdate = await merchantA.storage.from(bucketName).upload(
      bucket.path,
      new Blob([new Uint8Array([9, 8, 7])], { type: bucket.validMime }),
      { contentType: bucket.validMime, upsert: true },
    );
    record(
      `${bucketName}: propriétaire UPDATE`,
      !ownerUpdate.error,
      ownerUpdate.error?.message ?? "mise à jour autorisée",
    );
    const ownerDelete = await merchantA.storage.from(bucketName).remove([bucket.path]);
    record(
      `${bucketName}: propriétaire DELETE`,
      !ownerDelete.error,
      ownerDelete.error?.message ?? "suppression autorisée",
    );
  }

  const cover = stored.get("product-covers");
  if (cover) {
    const draftImageId = randomUUID();
    const { error: draftImageError } = await merchantA.from("product_images").insert({
      id: draftImageId,
      product_id: productAId,
      storage_path: cover.path,
      storage_bucket: "product-covers",
    });
    if (draftImageError) {
      throw new Error(`Unable to prepare public-object/draft-metadata case: ${draftImageError.message}`);
    }
    const { data: anonymousDraftRows, error: anonymousDraftError } = await anon
      .from("product_images")
      .select("id")
      .eq("id", draftImageId);
    record(
      "brouillon: métadonnée cachée à l’anonyme",
      !anonymousDraftError && (anonymousDraftRows?.length ?? 0) === 0,
      anonymousDraftError?.message ?? `lignes visibles=${anonymousDraftRows?.length ?? 0}`,
    );
    await expectSuccess(
      "product-covers public: lecture anonyme d’une URL publique",
      () => anon.storage.from("product-covers").download(cover.path),
    );
    const removeResult = await merchantB.storage.from("product-covers").remove([cover.path]);
    const stillExists = await merchantA.storage.from("product-covers").download(cover.path);
    record(
      "product-covers: marchand B ne peut pas supprimer chez A",
      Boolean(removeResult.error) || Boolean(stillExists.data),
      stillExists.data ? "objet de A toujours présent" : (removeResult.error?.message ?? "remove filtré sans erreur explicite"),
    );
    await expectError(
      "product-covers: propriétaire UPDATE sans policy",
      () => merchantA.storage.from("product-covers").upload(
        cover.path,
        new Blob([new Uint8Array([1])], { type: "image/png" }),
        { contentType: "image/png", upsert: true },
      ),
    );
    const ownerCoverDelete = await merchantA.storage.from("product-covers").remove([cover.path]);
    record(
      "product-covers: propriétaire DELETE",
      !ownerCoverDelete.error,
      ownerCoverDelete.error?.message ?? "suppression autorisée",
    );
    const inactiveCoverPath = `products/${productBId}/${randomUUID()}.png`;
    const inactiveUpload = await expectSuccess(
      "boutique inactive: propriétaire INSERT dans product-covers",
      () => merchantB.storage.from("product-covers").upload(
        inactiveCoverPath,
        new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" }),
        { contentType: "image/png" },
      ),
    );
    if (inactiveUpload) {
      const { error: imageError } = await merchantB.from("product_images").insert({
        product_id: productBId,
        storage_path: inactiveCoverPath,
        storage_bucket: "product-covers",
      });
      const { data: anonymousInactiveImages, error: inactiveReadError } = await anon
        .from("product_images")
        .select("id")
        .eq("product_id", productBId);
      record(
        "boutique inactive: métadonnée non visible à l’anonyme",
        !imageError && !inactiveReadError && (anonymousInactiveImages?.length ?? 0) === 0,
        imageError?.message ?? inactiveReadError?.message ?? `lignes visibles=${anonymousInactiveImages?.length ?? 0}`,
      );
      await expectSuccess(
        "boutique inactive: objet public reste lisible par URL",
        () => anon.storage.from("product-covers").download(inactiveCoverPath),
      );
    }
  }

  const avatar = stored.get("avatars");
  if (avatar) {
    await expectError(
      "avatars: upsert=true refuse le remplacement",
      () => merchantA.storage.from("avatars").upload(
        avatar.path,
        new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }),
        { contentType: "image/png", upsert: true },
      ),
    );
    const secondAvatarPath =
      `${authA.user.id}/avatar-${randomUUID()}.png`;
    const secondAvatar = await expectSuccess(
      "avatars: second INSERT propriétaire avec upsert=false",
      () => merchantA.storage.from("avatars").upload(
        secondAvatarPath,
        new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" }),
        { contentType: "image/png", upsert: false },
      ),
    );
    const avatarList = await merchantB.storage
      .from("avatars")
      .list(authA.user.id);
    record(
      "avatars: marchand B ne peut pas lister les objets du dossier A",
      Boolean(avatarList.error) || (avatarList.data?.length ?? 0) === 0,
      avatarList.error?.message ?? `objets listés=${avatarList.data?.length ?? 0}`,
    );
    await expectError(
      "avatars: chemin vers le dossier B refusé",
      () => merchantA.storage.from("avatars").upload(
        `${authB.user.id}/avatar-${randomUUID()}.png`,
        new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }),
        { contentType: "image/png", upsert: false },
      ),
    );
    await expectSuccess(
      "avatars public: lecture anonyme d’une URL publique",
      () => anon.storage.from("avatars").download(avatar.path),
    );
    if (secondAvatar) {
      const publicAvatarUrl = anon.storage
        .from("avatars")
        .getPublicUrl(secondAvatarPath).data.publicUrl;
      try {
        const response = await fetch(publicAvatarUrl);
        record(
          "avatars public: lecture anonyme par URL publique après second envoi",
          response.ok,
          `HTTP ${response.status}`,
        );
      } catch (error) {
        record(
          "avatars public: lecture anonyme par URL publique après second envoi",
          false,
          error instanceof Error ? error.message : String(error),
        );
      }
    }
    await expectError(
      "avatars: marchand B ne peut pas téléverser dans le dossier A",
      () => merchantB.storage.from("avatars").upload(
        avatar.path,
        new Blob([new Uint8Array([1])], { type: "image/png" }),
        { contentType: "image/png" },
      ),
    );
    const avatarRemove = await merchantB.storage.from("avatars").remove([avatar.path]);
    const avatarStillExists = await merchantA.storage.from("avatars").download(avatar.path);
    record(
      "avatars: marchand B ne peut pas supprimer chez A",
      Boolean(avatarRemove.error) || Boolean(avatarStillExists.data),
      avatarStillExists.data ? "objet A toujours présent" : (avatarRemove.error?.message ?? "remove filtré sans erreur explicite"),
    );
    await expectError(
      "avatars: propriétaire UPDATE sans policy",
      () => merchantA.storage.from("avatars").upload(
        avatar.path,
        new Blob([new Uint8Array([1])], { type: "image/png" }),
        { contentType: "image/png", upsert: true },
      ),
    );
    const ownAvatarRemove = await merchantA.storage.from("avatars").remove([avatar.path]);
    const deletedAvatar = await merchantA.storage.from("avatars").download(avatar.path);
    record(
      "avatars: propriétaire DELETE",
      !ownAvatarRemove.error && Boolean(deletedAvatar.error) && !deletedAvatar.data,
      ownAvatarRemove.error?.message ?? deletedAvatar.error?.message ?? "suppression autorisée",
    );
  }

  await expectError(
    "chemin Storage contenant ../",
    () => merchantA.storage.from("product-covers-draft").upload(
      `products/../${productAId}/${randomUUID()}.png`,
      new Blob([new Uint8Array([1])], { type: "image/png" }),
      { contentType: "image/png" },
    ),
  );
  await expectError(
    "chemin Storage appartenant à un autre marchand",
    () => merchantA.storage.from("product-covers").upload(
      `products/${productBId}/${randomUUID()}.png`,
      new Blob([new Uint8Array([1])], { type: "image/png" }),
      { contentType: "image/png" },
    ),
  );
  await expectError(
    "mauvais bucket: image PNG dans product-files",
    () => merchantA.storage.from("product-files").upload(
      `products/${productAId}/${randomUUID()}.png`,
      new Blob([new Uint8Array([1])], { type: "image/png" }),
      { contentType: "image/png" },
    ),
    /mime|content.?type|not allowed|invalid|type/i,
  );
  await expectError(
    "mauvais bucket: fichier PDF dans product-covers-draft",
    () => merchantA.storage.from("product-covers-draft").upload(
      `products/${productAId}/${randomUUID()}.pdf`,
      new Blob([new Uint8Array([1])], { type: "application/pdf" }),
      { contentType: "application/pdf" },
    ),
    /mime|content.?type|not allowed|invalid|type/i,
  );
  await expectError(
    "produit inexistant: upload Storage refusé",
    () => merchantA.storage.from("product-covers-draft").upload(
      `products/${randomUUID()}/${randomUUID()}.png`,
      new Blob([new Uint8Array([1])], { type: "image/png" }),
      { contentType: "image/png" },
    ),
  );

  for (const bucket of buckets) {
    const actors = [
      { label: "marchand A", client: merchantA, user: authA.user, productId: productAId },
      { label: "marchand B", client: merchantB, user: authB.user, productId: productBId },
    ];
    const isPublic = bucket.name === "product-covers" || bucket.name === "avatars";
    const body = () => new Blob([new Uint8Array([1, 2, 3])], { type: bucket.validMime });
    const pathFor = ({ user, productId }) =>
      bucket.name === "avatars"
        ? `${user.id}/${randomUUID()}.${bucket.name === "product-files" ? "pdf" : "png"}`
        : `products/${productId}/${randomUUID()}.${bucket.name === "product-files" ? "pdf" : "png"}`;
    const paths = new Map();

    for (const actor of actors) {
      const path = pathFor(actor);
      paths.set(actor.label, path);
      await expectSuccess(
        `${bucket.name}: ${actor.label} INSERT son objet`,
        () => actor.client.storage.from(bucket.name).upload(path, body(), {
          contentType: bucket.validMime,
        }),
      );
      await expectSuccess(
        `${bucket.name}: ${actor.label} SELECT son objet`,
        () => actor.client.storage.from(bucket.name).download(path),
      );
      const update = () => actor.client.storage.from(bucket.name).upload(path, body(), {
        contentType: bucket.validMime,
        upsert: true,
      });
      if (isPublic) {
        await expectError(`${bucket.name}: ${actor.label} UPDATE interdit`, update);
      } else {
        await expectSuccess(`${bucket.name}: ${actor.label} UPDATE son objet`, update);
      }
    }

    for (const owner of actors) {
      const path = paths.get(owner.label);
      const otherActors = [
        ...actors.filter((actor) => actor !== owner),
        { label: "acheteur", client: buyer },
      ];
      for (const other of otherActors) {
        const otherClient = other.client.storage.from(bucket.name);
        const publicRead = () => otherClient.download(path);
        if (
          bucket.name === "avatars" &&
          owner.label === "marchand A" &&
          other.label === "marchand B"
        ) {
          await expectSuccess(
            "avatars public: marchand B peut lire A via l’API authentifiée",
            publicRead,
          );
        } else if (isPublic) {
          await expectSuccess(`${bucket.name}: ${other.label} SELECT objet public`, publicRead);
        } else {
          await expectError(`${bucket.name}: ${other.label} SELECT privé de ${owner.label}`, publicRead);
        }

        await expectError(
          `${bucket.name}: ${other.label} INSERT dans le chemin de ${owner.label}`,
          () => otherClient.upload(pathFor(owner), body(), { contentType: bucket.validMime }),
        );
        await expectError(
          `${bucket.name}: ${other.label} UPDATE objet de ${owner.label}`,
          () => otherClient.upload(path, body(), { contentType: bucket.validMime, upsert: true }),
        );
        const removeResult = await otherClient.remove([path]);
        const ownerCanStillRead = await owner.client.storage.from(bucket.name).download(path);
        record(
          `${bucket.name}: ${other.label} DELETE objet de ${owner.label} refusé`,
          Boolean(removeResult.error) || Boolean(ownerCanStillRead.data),
          ownerCanStillRead.data ? "objet du propriétaire toujours présent" : (removeResult.error?.message ?? "remove filtré sans erreur explicite"),
        );
      }
    }

    const anonPath = paths.get("marchand A");
    const anonRead = () => anon.storage.from(bucket.name).download(anonPath);
    if (bucket.name === "avatars") {
      const anonymousList = await anon.storage.from("avatars").list(authA.user.id);
      record(
        "avatars: anonyme ne peut pas lister le dossier A",
        Boolean(anonymousList.error) || (anonymousList.data?.length ?? 0) === 0,
        anonymousList.error?.message ?? `objets listés=${anonymousList.data?.length ?? 0}`,
      );
    } else if (isPublic) {
      await expectSuccess(`${bucket.name}: anonyme SELECT objet public`, anonRead);
    } else {
      await expectError(`${bucket.name}: anonyme SELECT objet privé`, anonRead);
    }
    await expectError(
      `${bucket.name}: anonyme INSERT refusé`,
      () => anon.storage.from(bucket.name).upload(pathFor(actors[0]), body(), {
        contentType: bucket.validMime,
      }),
    );
    await expectError(
      `${bucket.name}: anonyme UPDATE refusé`,
      () => anon.storage.from(bucket.name).upload(anonPath, body(), {
        contentType: bucket.validMime,
        upsert: true,
      }),
    );
    const anonRemove = await anon.storage.from(bucket.name).remove([anonPath]);
    const ownerCanStillRead = await merchantA.storage.from(bucket.name).download(anonPath);
    record(
      `${bucket.name}: anonyme DELETE refusé`,
      Boolean(anonRemove.error) || Boolean(ownerCanStillRead.data),
      ownerCanStillRead.data ? "objet du propriétaire toujours présent" : (anonRemove.error?.message ?? "remove filtré sans erreur explicite"),
    );

    for (const actor of actors) {
      const path = paths.get(actor.label);
      const deleteResult = await actor.client.storage.from(bucket.name).remove([path]);
      record(
        `${bucket.name}: ${actor.label} DELETE son objet`,
        !deleteResult.error,
        deleteResult.error?.message ?? "suppression autorisée",
      );
    }
  }

  const failed = results.filter((result) => result.result === "échoué");
  console.log(`\n${results.length - failed.length}/${results.length} Storage API checks passed.`);
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
