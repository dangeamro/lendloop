# LendLoop

Neighborhood tool lending: browse available tools, borrow them for a date
range, list your own tools, and manage incoming requests. Convex handles data
and authorization; n8n handles signed webhooks, overdue reminders, and error
reporting.

## What's included

- Public home page with a read-only, stripped-down tool preview.
- Authenticated dashboard with tabbed views:
  - **Browse Tools** — category filters, availability, Trusted Lender badges, and
    date-range borrow requests.
  - **My Listings** — create, edit, and delete your own tool listings.
  - **My Requests** — outgoing borrow requests with recent automation activity.
  - **Incoming Requests** — approve, decline, and mark returned requests with
    recent automation activity.
  - **Admin** — all loans, remove any listing, and toggle lender trust (admin
    only).
- Self-hosted n8n with HMAC-verified request notifications, scheduled overdue
  reminders with idempotent write-backs, and an error-handler workflow.
- Environment example and production-oriented documentation.

## Architecture

```
Next.js (App Router, Clerk)
  |  authenticated Convex queries/mutations
  v
Convex (schema, RBAC, HTTP endpoints, scheduled internal actions)
  |  signed JSON (HMAC-SHA256, X-LendLoop-Signature)
  v
n8n (self-hosted)
  |  signed GET /n8n/overdue-loans and signed POST /n8n/reminder-sent
  v
Convex HTTP actions (HMAC-verified)
```

Key flows:

1. **Borrow request** — the dashboard calls `loans.requestBorrow`. Convex inserts
   a pending loan and schedules an internal notification action. That action
   fetches a minimal payload and POSTs it to the n8n
   `request-notification` webhook with an HMAC signature. n8n verifies the raw
   body signature, then logs/formats only `toolName`, `status`, `recipientName`,
   and `recipientEmail`.
2. **Overdue reminders** — the daily n8n workflow signs
   `GET:/n8n/overdue-loans:<timestamp>`, fetches overdue approved loans, splits
   the list, logs a reminder per loan, builds an idempotent payload
   (`reminder:<loanId>:<YYYY-MM-DD>`, `status: "sent"`), signs the raw JSON, and
   POSTs it to `/n8n/reminder-sent`. Convex records the automation log and
   updates `lastReminderSentAt`/`reminderCount` once per idempotency key.
3. **Errors** — the `LendLoop Error Handler` workflow is attached as the error
   workflow for the other workflows. Failed runs trigger the Error Trigger and
   log the error, node, message, and stack instead of failing silently.

## Local setup

### Prerequisites

- Node.js 20+ and npm
- Docker and Docker Compose
- A Clerk application
- A Convex project (cloud or self-hosted)

### 1. Install the app

```bash
npm install
```

### 2. Clerk + Convex JWT setup

1. Create a Clerk application and copy the publishable key and secret key.
2. In Clerk, enable/configure the Convex integration (or copy your Clerk JWT
   issuer domain, e.g. `https://your-clerk-instance.clerk.me`).
3. Set `CLERK_JWT_ISSUER_DOMAIN` in the Convex deployment's environment
   variables so `convex/auth.config.ts` can validate Clerk JWTs.
4. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` for Next.js.
5. Make sure the Clerk JWT issuer and the Convex auth provider domain match.

`convex/auth.config.ts` uses the issuer domain and application ID `convex`; the
Clerk session token is forwarded by `ConvexProviderWithClerk` in
`components/Providers.tsx`.

### 3. Environment files

Copy the examples and fill in your values. Do not commit real secrets.

```bash
cp .env.example .env.local
cp n8n/.env.example n8n/.env
```

- `.env.local` is used by Next.js. The project does not overwrite it; update it
  with your own values.
- `n8n/.env` is loaded by `n8n/docker-compose.yml`. It must contain
  `N8N_ENCRYPTION_KEY`, `WEBHOOK_SECRET`, `CONVEX_SITE_URL`, and
  `GENERIC_TIMEZONE`.
- `WEBHOOK_SECRET` must be the same value in Convex and n8n. Generate a strong
  value with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set Convex environment variables with the Convex CLI (or the Convex dashboard):

```bash
npx convex env set WEBHOOK_SECRET "<same-value-as-n8n>"
npx convex env set N8N_REQUEST_WEBHOOK_URL "http://localhost:5678/webhook/request-notification"
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://your-clerk-instance.clerk.me"
# Optional:
npx convex env set ADMIN_EMAIL "admin@example.com"
```

If Convex is hosted (for example a cloud dev deployment), Convex cannot reach
your local `localhost:5678`. Expose n8n with a tunnel (for example ngrok or
Cloudflare Tunnel) and put the public webhook URL in
`N8N_REQUEST_WEBHOOK_URL`. For a purely local setup, use a local/self-hosted
Convex deployment where `localhost` is reachable from Convex.

### 4. Start Convex

```bash
npx convex dev
```

This links/deploys the Convex functions and regenerates typed API clients. Keep
it running while developing.

### 5. Start n8n and import workflows

```bash
docker compose -f n8n/docker-compose.yml up -d
```

Open <http://localhost:5678>, create the n8n owner account, then import the
workflows from `n8n/workflows/`:

- `request-notification.json`
- `overdue-reminders.json`
- `error-handler.json`

Activate each workflow. For production, use the active webhook URL
(`/webhook/request-notification`) rather than the test URL
(`/webhook-test/request-notification`).

Attach the error handler: open each LendLoop workflow → **Settings** →
**Error Workflow** → select **LendLoop Error Handler**. The error workflow uses
an Error Trigger and logs failures visibly.

`n8n/.env` must set `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` (the compose file does)
so Code nodes can read `$env`. The compose file also allows the built-in `crypto`
module in Code nodes via `NODE_FUNCTION_ALLOW_BUILTIN=crypto`.

### 6. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>, sign in, and open the dashboard. The first user
becomes an admin for local testing (see production notes).

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js (browser) | Clerk publishable key. |
| `CLERK_SECRET_KEY` | Next.js (server) | Clerk secret key. |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Clerk JWT issuer used by `convex/auth.config.ts`. |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js (browser) | Convex client URL. |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Next.js/browser | Convex site URL (reference/n8n base). |
| `CONVEX_DEPLOYMENT` | Convex CLI | Deployment name for `npx convex dev`. |
| `WEBHOOK_SECRET` | Convex + n8n | Shared HMAC-SHA256 secret. Must match in both environments. |
| `N8N_REQUEST_WEBHOOK_URL` | Convex | n8n webhook URL for loan-status notifications. |
| `ADMIN_EMAIL` | Convex | Optional email promoted to admin on first sync. |
| `N8N_ENCRYPTION_KEY` | n8n | n8n encryption key (generate a strong value). |
| `CONVEX_SITE_URL` | n8n | Convex site URL for signed n8n HTTP calls. |
| `GENERIC_TIMEZONE` | n8n | Time zone for schedules and timestamps. |
| `N8N_HOST`, `N8N_PORT`, `N8N_PROTOCOL`, `WEBHOOK_URL` | n8n (optional) | Production reverse-proxy/webhook URL configuration. |

Never commit `.env.local` or `n8n/.env`. `.env.example` contains placeholders
only.

## Security & data minimization

- **Server-side RBAC.** Every authenticated Convex query/mutation derives the
  current user from the Clerk JWT (`ctx.auth.getUserIdentity`) and enforces
  access server-side. Users can only edit/delete their own tools; only lenders
  can approve/decline/mark loans returned; admin-only functions call
  `requireAdmin`. Clients cannot supply a trusted user ID.
- **Stripped public tool list.** The public `tools.listPublic` query returns only
  `_id`, `name`, and `category` — no owner names, emails, or other details.
  Authenticated browsing uses `tools.listAll`, which adds owner name and trusted
  status for the dashboard.
- **Bidirectional HMAC-SHA256.** Convex → n8n signs the raw JSON with
  `X-LendLoop-Signature`. n8n → Convex signs the timestamped GET path and the
  raw JSON POST body. Both sides verify with a timing-safe comparison and reject
  invalid signatures with HTTP 401. Request notifications verify the exact raw
  body (n8n Raw Body), not a re-serialized JSON object.
- **Idempotent write-backs.** `/n8n/reminder-sent` and the internal
  `recordAutomationLog` use a unique idempotency key. Duplicate deliveries return
  `duplicate: true` and do not increment reminder counters twice. Reminder keys
  include the loan ID and UTC date.
- **Env-only secrets.** No secrets are hardcoded in workflows or source. n8n
  reads `$env.WEBHOOK_SECRET` and `$env.CONVEX_SITE_URL`; Docker Compose loads
  secrets from `n8n/.env`; Convex reads its deployment environment variables.
- **Data minimization in notifications.** The Convex notification payload is
  limited to loan/tool/status/recipient fields, and the n8n mock notification
  node outputs only `toolName`, `status`, `recipientName`, and
  `recipientEmail`. The overdue endpoint returns only fields needed for
  reminders.
- **No workflow credentials.** The n8n workflows use environment variables, not
  stored credentials, and contain no secrets.

## Production notes

- Put n8n behind HTTPS/reverse proxy and set `N8N_HOST`, `N8N_PORT`,
  `N8N_PROTOCOL`, and `WEBHOOK_URL` correctly. Use strong, unique
  `N8N_ENCRYPTION_KEY` and `WEBHOOK_SECRET` values from a secret manager, and
  rotate them on a schedule.
- Replace the mock notification/logging node with a real email/SMS/push provider
  if users need delivery notifications. Keep the same minimal payload contract.
- Add availability race protection in Convex (for example, reject overlapping
  date ranges and rely on transactional checks) before accepting high-volume
  bookings; the current flow relies on tool status and date validation.
- Remove or gate the first-user-becomes-admin bootstrap for public launch. Use
  an explicit admin seed/invite flow or `ADMIN_EMAIL` only.
- Add monitoring/alerting for failed n8n executions and Convex webhook errors,
  plus backups for the n8n data volume and Convex deployment.
- Restrict admin access, audit admin actions, and rate-limit public/authenticated
  endpoints. Configure Clerk/Convex production domains and JWT settings.
- Run `npx tsc --noEmit` and `npm run build` in CI, and deploy Next.js and n8n
  with persistent storage and health checks.