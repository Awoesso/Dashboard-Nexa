import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const output = execFileSync("npx", ["supabase", "status", "-o", "json"], {
  encoding: "utf8",
});
const local = JSON.parse(output.slice(output.indexOf("{")));
const { API_URL: apiUrl, ANON_KEY: anonKey, SERVICE_ROLE_KEY: serviceRoleKey } = local;
const admin = createClient(apiUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const anon = createClient(apiUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const suffix = randomUUID();
const tests = [];
const createdUserIds = new Set();

function record(name, passed, detail) {
  tests.push(passed);
  console.log(`${passed ? "PASS" : "FAIL"} ${name}: ${detail}`);
}

function appClient(accessToken) {
  return createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

async function createActor(label) {
  const email = `hardening-${label}-${suffix}@example.test`;
  const password = `Local-test-${suffix}-A1!`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: label, last_name: "Hardening test" },
  });
  if (error || !data.user) throw new Error("Unable to create local hardening test actor.");
  createdUserIds.add(data.user.id);
  const login = await anon.auth.signInWithPassword({ email, password });
  if (login.error || !login.data.session) throw new Error("Unable to sign in local hardening test actor.");
  const store = await admin.from("stores").select("id").eq("owner_id", data.user.id).single();
  if (store.error) throw new Error("Auth onboarding did not create the local actor store.");
  return {
    id: data.user.id,
    storeId: store.data.id,
    client: appClient(login.data.session.access_token),
  };
}

async function insertProduct(actor, name) {
  const { data, error } = await admin
    .from("products")
    .insert({
      store_id: actor.storeId,
      name,
      slug: `${name.toLowerCase().replaceAll(" ", "-")}-${suffix}`,
      price: 5,
      status: "published",
    })
    .select("id")
    .single();
  if (error) throw new Error("Unable to create a synthetic local product.");
  return data.id;
}

async function insertOrder(orderNumber, customer, items) {
  const id = randomUUID();
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const { error } = await admin.from("orders").insert({
    id,
    order_number: `${orderNumber}-${suffix}`,
    customer_name: "Synthetic delivery name",
    customer_phone: "+000000000",
    shipping_address: "Synthetic delivery address",
    city: "Synthetic city",
    notes: "Synthetic note",
    total_amount: total,
    payment_method: "cash_on_delivery",
    payment_status: "pending",
    order_status: "pending",
    customer_user_id: customer.id,
  });
  if (error) throw new Error("Unable to create synthetic local order.");

  for (const item of items) {
    const row = await admin.from("order_items").insert({
      order_id: id,
      product_id: item.productId,
      product_name: "Synthetic item",
      unit_price: item.price,
      quantity: item.quantity,
      store_id: item.actor.storeId,
    });
    if (row.error) throw new Error("Unable to create synthetic local order item.");
    const storeOrder = await admin.from("store_orders").insert({
      order_id: id,
      store_id: item.actor.storeId,
      subtotal: item.price * item.quantity,
      currency: "XOF",
      order_status: "pending",
    });
    if (storeOrder.error) throw new Error("Unable to create synthetic local store order.");
  }
  return id;
}

async function main() {
  const [merchantA, merchantB, buyer] = await Promise.all([
    createActor("merchant-a"),
    createActor("merchant-b"),
    createActor("buyer"),
  ]);
  const productA = await insertProduct(merchantA, "Hardening A");
  const productB = await insertProduct(merchantB, "Hardening B");
  const multiOrder = await insertOrder("multi", buyer, [
    { actor: merchantA, productId: productA, price: 5, quantity: 1 },
    { actor: merchantB, productId: productB, price: 10, quantity: 1 },
  ]);
  const merchantAOrder = await insertOrder("merchant-a-only", buyer, [
    { actor: merchantA, productId: productA, price: 5, quantity: 1 },
  ]);

  const multiRows = await merchantA.client
    .from("vendor_orders")
    .select("*")
    .eq("order_id", multiOrder);
  record(
    "multi-vendor view contains store row but no global order total",
    !multiRows.error &&
      multiRows.data.length === 1 &&
      multiRows.data[0].store_id === merchantA.storeId &&
      !("full_order_total" in multiRows.data[0]) &&
      !("total_amount" in multiRows.data[0]),
    multiRows.error?.message ?? "view row has store_id and no full-order total columns",
  );
  const nonMemberRows = await merchantB.client
    .from("vendor_orders")
    .select("*")
    .eq("order_id", merchantAOrder);
  record(
    "merchant outside order sees no vendor_orders row",
    !nonMemberRows.error && nonMemberRows.data.length === 0,
    nonMemberRows.error?.message ?? `rows=${nonMemberRows.data.length}`,
  );

  const ordersPage = await merchantA.client
    .from("vendor_orders")
    .select("store_order_id,order_id,store_id,store_total,store_currency,store_order_created_at,order_number,customer_name,customer_phone,shipping_address,city,payment_method,payment_status,order_status,notes")
    .eq("order_id", multiOrder);
  record(
    "orders page projection remains available",
    !ordersPage.error &&
      ordersPage.data.length === 1 &&
      ordersPage.data[0].store_total === 5 &&
      ordersPage.data[0].payment_method === "cash_on_delivery",
    ordersPage.error?.message ?? "order listing/payment fields resolved",
  );
  const wallet = await merchantA.client
    .from("vendor_orders")
    .select("store_total,store_currency,payment_status,order_status,store_order_created_at")
    .eq("order_id", multiOrder);
  record(
    "wallet projection remains available",
    !wallet.error && wallet.data.length === 1 && wallet.data[0].store_total === 5,
    wallet.error?.message ?? "wallet store subtotal projection resolved",
  );

  const directOrders = await merchantA.client
    .from("orders")
    .select("total_amount,customer_name,customer_phone,shipping_address,city,payment_method,payment_status,notes")
    .eq("id", multiOrder);
  record(
    "documented direct orders-table access remains",
    !directOrders.error &&
      directOrders.data.length === 1 &&
      Number(directOrders.data[0].total_amount) === 15 &&
      Boolean(directOrders.data[0].customer_phone && directOrders.data[0].shipping_address),
    directOrders.error?.message ?? "participating vendor can read global total and customer fields",
  );
  const nonMemberDirect = await merchantB.client
    .from("orders")
    .select("total_amount")
    .eq("id", merchantAOrder);
  record(
    "non-member cannot directly read another store order",
    !nonMemberDirect.error && nonMemberDirect.data.length === 0,
    nonMemberDirect.error?.message ?? `rows=${nonMemberDirect.data.length}`,
  );

  const validOrderArgs = {
    p_customer_name: "Synthetic RPC customer",
    p_customer_phone: "+000000000",
    p_shipping_address: "Synthetic RPC address",
    p_items: [{ product_id: productA, quantity: 1 }],
    p_city: "Synthetic city",
    p_notes: null,
  };
  const anonymousClient = createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const functionCalls = [
    { name: "archive_store_before_auth_user_delete", args: {} },
    { name: "authenticated_mfa_requirement_met", args: {} },
    { name: "create_multivendor_order", args: validOrderArgs },
    { name: "create_order_notification", args: {} },
    { name: "create_order_status_notification", args: {} },
    { name: "create_payment_notification", args: {} },
    { name: "guard_store_premium_settings", args: {} },
    { name: "guard_store_template_assignment", args: {} },
    { name: "handle_new_user", args: {} },
    { name: "has_store_feature", args: { p_store_id: merchantA.storeId, p_feature: "premium" } },
    { name: "initialize_auth_user", args: {} },
    { name: "owns_store", args: { p_store_id: merchantA.storeId } },
    { name: "rls_auto_enable", args: {} },
    { name: "update_updated_at", args: {} },
  ];
  for (const functionCall of functionCalls) {
    for (const [role, client] of [
      ["anon", anonymousClient],
      ["authenticated", merchantA.client],
    ]) {
      const result = await client.rpc(functionCall.name, functionCall.args);
      const permitted =
        functionCall.name === "create_multivendor_order" ||
        (role === "authenticated" &&
          ["authenticated_mfa_requirement_met", "owns_store"].includes(functionCall.name));
      const passed = permitted ? !result.error : Boolean(result.error);
      const detail = result.error
        ? "RPC denied/not exposed"
        : functionCall.name === "create_multivendor_order"
          ? "checkout RPC allowed"
          : `returned ${String(result.data)}`;
      record(`${role} RPC ${functionCall.name} ${permitted ? "allowed" : "denied"}`, passed, detail);
    }
  }

  const ownerProducts = await merchantA.client
    .from("products")
    .select("id")
    .eq("id", productA);
  const ownerStoreOrders = await merchantA.client
    .from("store_orders")
    .select("id")
    .eq("order_id", multiOrder)
    .eq("store_id", merchantA.storeId);
  record(
    "authenticated ownership policies still use owns_store",
    !ownerProducts.error &&
      ownerProducts.data.length === 1 &&
      !ownerStoreOrders.error &&
      ownerStoreOrders.data.length === 1,
    "owner product and store-order rows remain available",
  );

  const usageId = randomUUID();
  const usage = await admin.from("ai_usage").insert({
    id: usageId,
    store_id: merchantA.storeId,
    user_id: merchantA.id,
    feature: "synthetic retention test",
    input_tokens: 1,
    output_tokens: 2,
    request_count: 1,
  });
  if (usage.error) throw new Error("Unable to insert local synthetic ai_usage row.");
  const deletedUser = await admin.auth.admin.deleteUser(merchantA.id);
  if (deletedUser.error) throw new Error("Deleting local user with ai_usage failed.");
  createdUserIds.delete(merchantA.id);
  const anonymized = await admin
    .from("ai_usage")
    .select("id,user_id")
    .eq("id", usageId)
    .single();
  record(
    "Auth deletion preserves ai_usage with user_id NULL",
    !anonymized.error && anonymized.data.user_id === null,
    anonymized.error?.message ?? "usage remains anonymized",
  );
  const otherUsage = await merchantB.client
    .from("ai_usage")
    .select("id")
    .eq("id", usageId);
  record(
    "another owner cannot read anonymized ai_usage",
    !otherUsage.error && otherUsage.data.length === 0,
    otherUsage.error?.message ?? `visible rows=${otherUsage.data.length}`,
  );

  const passedCount = tests.filter(Boolean).length;
  console.log(`\n${passedCount}/${tests.length} security hardening checks passed.`);
  if (tests.some((passed) => !passed)) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : "Local security test failed.");
  process.exitCode = 1;
} finally {
  for (const userId of createdUserIds) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) console.error("One local synthetic account remains; run the documented local reset.");
  }
}
