# React + TypeScript + Vite

## Supabase local development

Only migrations in `supabase/migrations/` are active; `supabase/migrations_archive/`
is historical and is not applied. Start the local stack with `npx supabase start`
and rebuild its local database with `npx supabase db reset`. In CLI 3.4.0,
database commands target the local stack by default; remote access requires an
explicit `--remote` flag. The reset deletes local database data.

Local Auth emails are delivered to Inbucket and use the versioned confirmation
template at `supabase/templates/confirmation.html`. No Resend SMTP configuration
is used by local Auth. Configure SMTP separately in the hosted project's Auth
settings; never put SMTP credentials in this repository or a `VITE_` variable.

Run `npm run typecheck` to check both TypeScript projects and `npm run lint` for
ESLint.

## Staging and production

Keep local, staging, and production Supabase projects separate. Review each
forward-only migration and its local tests before preparing a staging release;
apply it to staging only through the approved release process, then verify the
application and database there. Promote the same reviewed migration set to
production only after staging sign-off and backup/rollback review. Never use a
local reset against staging or production.

### Transactional and custom emails (Resend API)

The `notifications_resend_email_trigger` queues an Edge Function call for each new `order` or `payment` notification. `send-notification-email` resolves the notification recipient from Supabase Auth and sends the notification using Resend; the existing account-deletion function also sends its farewell email through Resend.

Configure these Edge Function secrets in the Supabase Dashboard (or with `supabase secrets set`):

- `RESEND_API_KEY`: Resend API key with permission to send from your verified domain.
- `RESEND_FROM_EMAIL`: verified sender, for example `VendorShell <notifications@example.com>`.
- `RESEND_WEBHOOK_SECRET`: long random secret used to authenticate database-triggered Edge Function calls.

The notification migration also reads `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `RESEND_WEBHOOK_SECRET` from Supabase Vault. Store the project URL, publishable key, and the same webhook secret there; retain the existing URL and publishable-key secrets used by Push notifications. Edge Functions receive `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Supabase automatically. Do not expose the Resend API key, webhook secret, or service-role key to the browser.

Configure the Edge Function secrets and Vault values in the target hosted
project first. These commands are only for an explicitly selected hosted release,
not local Auth/database setup. Deploy the function before applying its migration
so the database trigger never points at a missing endpoint:

```sh
# Staging, after review and approval
supabase functions deploy send-notification-email --remote=STAGING_PROJECT_REF
supabase functions deploy delete-account --remote=STAGING_PROJECT_REF
supabase db push --remote=STAGING_PROJECT_REF

# Production, only after staging sign-off
supabase functions deploy send-notification-email --remote=PRODUCTION_PROJECT_REF
supabase functions deploy delete-account --remote=PRODUCTION_PROJECT_REF
supabase db push --remote=PRODUCTION_PROJECT_REF
```

Order-email delivery is asynchronous and does not roll back an order or its in-app notification if Resend is unavailable. The account-deletion email is best-effort; deletion still succeeds if Resend is not configured.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
