# Smart Menu: web app

The Next.js frontend for Smart Menu. It contains the public landing page, the staff app for each role, the platform admin area and the guest table page that opens from a QR code. It talks only to the NestJS API in `../be`.

## Run it

1. Start the API (see `../be`). By default it listens on port 4000.
2. Copy `.env.example` to `.env.local` and set:

   | Variable | Purpose |
   | --- | --- |
   | `API_ORIGIN` | Where the API runs. `/api/*` and `/socket.io/*` on this app are proxied there, so auth cookies stay first-party. |
   | `NEXT_PUBLIC_SOCKET_URL` | Socket.io origin for live updates. Leave it empty behind a reverse proxy that forwards `/socket.io`. |
   | `NEXT_PUBLIC_SITE_URL` | Public URL of this site, used in metadata. |

3. Start the app:

   ```bash
   npm install
   npm run dev      # http://localhost:3000
   npm run build && npm start
   ```

The API's `PUBLIC_APP_URL` and `CORS_ORIGIN` must point at this app, because table QR codes link to `PUBLIC_APP_URL/t/<token>`.

## Checks

```bash
npx next typegen && npx tsc --noEmit
npm run lint
npm run build
```

## How it is organized

```
src/
  app/
    page.tsx            Landing page
    (auth)/             /login (with outlet picker), /signup
    app/                Staff app for owner, manager, waiter and chef
    admin/              Platform admin (superadmin)
    t/[token]/          Guest table page, opened from the QR code
  components/
    auth/               AuthProvider, useAuth, usePermissions, ProtectedRoute,
                        RequirePermission, CanAccess, 403 and session screens
    ui/                 Design-system primitives (button, field, overlay, data)
    app/ menu/ billing/ guest/ landing/ charts/
  lib/
    api-client.ts       fetch wrapper: cookies, one shared refresh, errors
    endpoints.ts        Every API call, plus React Query keys
    permissions.ts      Role and capability matrix, routes, nav
    queries.ts          React Query hooks, gated by capability
    hooks.ts            Small shared hooks
    types.ts            API response shapes
```

## Auth and access control

- **Sessions.** The API sets http-only cookies (`sm_access` for 15 minutes, `sm_refresh` for 7 days). The app never reads or stores tokens. When a request gets a 401, the client makes one refresh call, shared by all waiting requests, and retries. If the refresh fails, the app clears its cache and sends the user to `/login?next=…`. The `next` value is checked so it can't redirect to another site.
- **Routes.** `ProtectedRoute` wraps `/app` and `/admin`. A path that isn't in `APP_ROUTES`, or that the user's role can't open, shows a 403 page, including when the URL is typed directly.
- **Inside a page.** `RequirePermission` and `CanAccess` hide actions the role can't use. Query hooks don't fetch data the role isn't allowed to see.
- **The server decides.** These frontend checks are for usability only. The API checks the role and outlet on every request, so a changed URL, ID or header gets a 403 or 404.

| Capability | Owner | Manager | Waiter | Chef |
| --- | :-: | :-: | :-: | :-: |
| Overview dashboard | ✓ | ✓ | ✓ (own tables) | ✓ (kitchen) |
| Orders and table sessions | ✓ | ✓ | ✓ (assigned sections) | |
| Void or reopen order lines | ✓ | ✓ | | |
| Kitchen board: start and finish tickets | ✓ | ✓ | | ✓ |
| Kitchen board: mark ready food served | ✓ | ✓ | ✓ (assigned sections) | |
| Guest calls | ✓ | ✓ | ✓ | |
| Menu: view | ✓ | ✓ | ✓ | ✓ |
| Menu: edit | ✓ | ✓ | | |
| Menu: sold-out switch | ✓ | ✓ | | ✓ |
| Floor, tables and QR codes | ✓ | ✓ | view | |
| Shifts and section assignment | ✓ | ✓ | view | |
| Invoices, payments, refunds, voids | ✓ | ✓ | | |
| Offers | ✓ | ✓ | | |
| Loyalty guests | ✓ | ✓ | | |
| Reports and day close | ✓ | ✓ | | |
| Staff: add managers | ✓ | | | |
| Staff: add waiters and chefs | ✓ | ✓ | | |
| Activity log | ✓ | ✓ | | |
| Settings: business, GST, UPI, loyalty | ✓ | | | |
| Settings: service options | ✓ | ✓ | | |

The superadmin uses only `/admin`, where they create, suspend and reactivate outlets. Guests have no account. Their QR token gives them access to their own table only.

## Known limits

These come from the API, so the UI doesn't offer them:

- No password reset, profile editing or password change.
- No editing, deactivating or changing the role of staff.
- No editing or deleting categories, sections or tables. Items can be deactivated but not reactivated.
- Offers can't be edited, only switched on or off.
- No image upload. Items take an image URL.
- No list of guest ratings, and no history of closed days.
- Lists come back in full, so search and pagination happen in the browser.
- A waiter's accepted calls aren't returned by the API. The app keeps them until the page reloads.
- QR codes are shown only when a table is created or its code is rotated, because the API stores only a hash.
- The API's notifier is a stub, so OTP codes and guest messages are recorded but never sent. Guest loyalty sign-up and order OTP won't work until a real SMS or WhatsApp provider is connected.
