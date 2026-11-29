# React + TypeScript + Vite

## Supabase Auth Setup

Apply the migrations in order with `supabase db push`. The onboarding migration expects the existing `stores` and `store_settings` tables; it creates profiles for new users and initializes a store and store settings in the same database transaction. Account deletion archives the store and preserves order/product history.

The product inventory migration adds `product_type`, `track_inventory`, and non-negative integer stock to products, and configures owner-scoped product-image access. Existing products start with inventory tracking disabled; enable it in the product form to begin enforcing quantities. New physical products track inventory by default. Stock is deducted atomically when a store order is confirmed, restored when it is cancelled before shipping, and restored on the `returned` status after the seller confirms receipt. Returns currently apply to the full store order, not individual lines.

The product details migration adds persistence for brand, SKU, shipping weight and dimensions, options, and private digital-file metadata/storage. Existing products retain empty values for these optional fields. Digital files are accessible to their store owner; customer delivery/download after purchase is not implemented yet. Editing a product does not overwrite its stock quantity unless the seller explicitly changes that field.

### Supabase Auth emails (Resend SMTP)

Signup confirmation and password recovery are sent by Supabase Auth, not by an Edge Function. In the hosted Supabase Dashboard, open **Authentication → SMTP Settings**, enable custom SMTP, then set:

- Host: `smtp.resend.com`
- Port: `465` (implicit TLS) or `587` (STARTTLS)
- Username: `resend`
- Password: your Resend API key
- Sender: an address on a domain verified in Resend

The same SMTP values are available for local Supabase through `supabase/config.toml`; provide `RESEND_API_KEY` and the plain sender address as `RESEND_AUTH_FROM_EMAIL` in the local environment. Never put either value in a `VITE_` variable or commit it.

In Supabase Auth settings:

- Configure the signup email template to display `{{ .Token }}` so users receive the six-digit code used by `/signup`.
- Keep the password recovery template's `{{ .ConfirmationURL }}` link so it returns through `/reset-password`.
- Set an appropriate short OTP expiry and add the deployed app URL plus `/reset-password` and `/dashboard/settings` to the redirect URL allowlist.
- Enable Google and configure its provider callback URL in the provider console. Disable GitHub as an auth provider in Supabase if it was previously enabled.
- Configure Supabase Auth's server-side rate limits and password-strength requirements for the project. The application's in-memory rate limiter is only a user-interface safeguard and can be bypassed; it is not a security boundary.
- Enable secure email changes to require confirmation at both the old and new email addresses.
- Enable TOTP MFA if users should be able to activate authenticator-app verification from Security settings.

### Transactional and custom emails (Resend API)

The `notifications_resend_email_trigger` queues an Edge Function call for each new `order` or `payment` notification. `send-notification-email` resolves the notification recipient from Supabase Auth and sends the notification using Resend; the existing account-deletion function also sends its farewell email through Resend.

Configure these Edge Function secrets in the Supabase Dashboard (or with `supabase secrets set`):

- `RESEND_API_KEY`: Resend API key with permission to send from your verified domain.
- `RESEND_FROM_EMAIL`: verified sender, for example `VendorShell <notifications@example.com>`.
- `RESEND_WEBHOOK_SECRET`: long random secret used to authenticate database-triggered Edge Function calls.

The notification migration also reads `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `RESEND_WEBHOOK_SECRET` from Supabase Vault. Store the project URL, publishable key, and the same webhook secret there; retain the existing URL and publishable-key secrets used by Push notifications. Edge Functions receive `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Supabase automatically. Do not expose the Resend API key, webhook secret, or service-role key to the browser.

Configure the Edge Function secrets and Vault values first. Deploy the function before applying the migration so the database trigger never points at a missing endpoint:

```sh
supabase functions deploy send-notification-email
supabase functions deploy delete-account
supabase db push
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
