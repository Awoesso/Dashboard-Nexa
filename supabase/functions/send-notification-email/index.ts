import { createClient } from "npm:@supabase/supabase-js@2";

type NotificationEmail = {
  id: string;
  recipient_id: string | null;
  title: string;
  message: string;
  type: string;
};

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const normalizeString = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const webhookSecret = Deno.env.get("RESEND_WEBHOOK_SECRET");
  if (!webhookSecret) {
    return jsonResponse(500, { error: "Email webhook is not configured" });
  }
  if (request.headers.get("authorization") !== `Bearer ${webhookSecret}`) {
    return jsonResponse(401, { error: "Unauthorized" });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body" });
  }

  const notificationId =
    payload && typeof payload === "object"
      ? normalizeString((payload as { notification_id?: unknown }).notification_id)
      : null;
  if (!notificationId) {
    return jsonResponse(400, { error: "A notification id is required" });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
  if (!supabaseUrl || !serviceRoleKey || !resendApiKey || !fromEmail) {
    return jsonResponse(500, { error: "Email service configuration is incomplete" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error: notificationError } = await supabase
    .from("notifications")
    .select("id, recipient_id, title, message, type")
    .eq("id", notificationId)
    .maybeSingle();

  if (notificationError) {
    console.error("Unable to load order email notification:", notificationError);
    return jsonResponse(500, { error: "Unable to load notification" });
  }
  if (!data) {
    return jsonResponse(404, { error: "Notification not found" });
  }

  const notification = data as NotificationEmail;
  if (!notification.recipient_id || !["order", "payment"].includes(notification.type)) {
    return jsonResponse(400, { error: "Notification is not eligible for email" });
  }

  const { data: userData, error: userError } =
    await supabase.auth.admin.getUserById(notification.recipient_id);
  if (userError || !userData.user?.email) {
    console.error("Unable to resolve order email recipient:", userError);
    return jsonResponse(500, { error: "Unable to resolve notification recipient" });
  }

  let resendResponse: Response;
  try {
    resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `notification-${notification.id}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [userData.user.email],
        subject: notification.title,
        text: notification.message,
      }),
    });
  } catch (error) {
    console.error("Resend request failed:", error);
    return jsonResponse(502, { error: "Email delivery request failed" });
  }

  if (!resendResponse.ok) {
    const responseDetails = await resendResponse.text();
    console.error("Resend rejected an order notification:", responseDetails);
    return jsonResponse(502, { error: "Resend could not deliver the notification" });
  }

  return jsonResponse(200, { sent: true, notification_id: notification.id });
});
