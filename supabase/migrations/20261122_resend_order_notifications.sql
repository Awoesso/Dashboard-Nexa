CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.notify_resend_for_recipient_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  target_url text;
  webhook_secret text;
  publishable_key text;
BEGIN
  IF NEW.recipient_id IS NULL OR NEW.type NOT IN ('order', 'payment') THEN
    RETURN NEW;
  END IF;

  SELECT decrypted_secret INTO target_url
  FROM vault.decrypted_secrets WHERE name = 'SUPABASE_URL';
  SELECT decrypted_secret INTO webhook_secret
  FROM vault.decrypted_secrets WHERE name = 'RESEND_WEBHOOK_SECRET';
  SELECT decrypted_secret INTO publishable_key
  FROM vault.decrypted_secrets WHERE name = 'SUPABASE_PUBLISHABLE_KEY';

  IF COALESCE(target_url, '') !~* '^https://[^/]+/?$'
    OR COALESCE(webhook_secret, '') = ''
    OR left(COALESCE(publishable_key, ''), 15) <> 'sb_publishable_' THEN
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := rtrim(target_url, '/') || '/functions/v1/send-notification-email',
    body := jsonb_build_object('notification_id', NEW.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', publishable_key,
      'Authorization', 'Bearer ' || webhook_secret
    ),
    timeout_milliseconds := 5000
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Resend notification enqueue failed; internal notification retained.';
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.notify_resend_for_recipient_notification() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.notify_resend_for_recipient_notification()
  FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS notifications_resend_email_trigger ON public.notifications;
CREATE TRIGGER notifications_resend_email_trigger
AFTER INSERT ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.notify_resend_for_recipient_notification();
