# Base Template

Starter SPA with Supabase auth, role-based admin pages, and static pre-rendering of public pages. Terms below are the project's own vocabulary; decisions behind them live in `docs/adr/`.

## Auth and roles

**Role**:
A named permission grant from the global `roles` catalog, linked to a **Profile** through `profile_roles`. Current roles: **Admin**, **Super admin**, **Staff**.
_Avoid_: Group, permission level

**Admin**:
A **Role** that unlocks the `/admin` pages. Granted by a **Super admin**.
_Avoid_: Administrator, moderator

**Super admin**:
A **Role** that can manage roles for other users through the `assign-role` **Edge function**. Always implies **Admin**.
_Avoid_: Root, owner

**Staff**:
A **Role** with no admin UI access. Holding it does not grant any page in the app today.
_Avoid_: Employee, member

**Profile**:
The per-user row in `profiles`, keyed to the auth user id. Holds display data such as `full_name`.
_Avoid_: Account, user record

**Authorization vs UX hint**:
A check is authorization only when Postgres **RLS** or an **Edge function** enforces it. Anything in the browser (store getters, **Route guard** results, hidden UI) is a UX hint.
_Avoid_: Client-side security

## Client structure

**Session store**:
The Pinia store (`useSessionStore`) holding the signed-in snapshot and admin flags. A UX hint, not enforcement.
_Avoid_: Auth state, user store

**Account store**:
The Pinia store (`useAccountStore`) holding the current **Profile** row.
_Avoid_: Profile store

**Session lifecycle**:
The one place that reacts to sign-in, sign-out, and session refresh by filling or clearing the **Session store** and **Account store**, then re-running the **Route guard** (`src/lib/session-lifecycle.ts`).
_Avoid_: Auth sync, auth listener

**Route guard**:
The global `beforeEach` in `src/router/index.ts` that sends visitors to `/login` or `/dashboard` when the route's **Access level** does not match the session.
_Avoid_: Middleware, auth wrapper

**Access level**:
What a route requires of the visitor: **public**, **guest**, **signed-in**, **admin**, or **super-admin**. Every route declares exactly one.
_Avoid_: Route permission, auth requirement

**Public path**:
A route at the **public** **Access level**: reachable without login, and still reachable when signed in (such as `/` and `/install-app`).
_Avoid_: Open route, marketing route

**Guest auth path**:
A route at the **guest** **Access level**: reachable without login, but signed-in users are sent to `/dashboard` (such as `/login` and `/register`).
_Avoid_: Auth-only route

**SSG public path**:
A **Public path** or **Guest auth path** with no dynamic segment, pre-rendered to static HTML at build time.
_Avoid_: Static route, prerendered page

**Installed PWA**:
The app running from a home-screen or standalone install rather than a browser tab.
_Avoid_: Native app

## Backend

**Edge function**:
A Supabase Deno function under `supabase/functions/` that checks the caller before using the service role. Current ones: `assign-role`, `list-admin-users`.
_Avoid_: Lambda, API route

**Service role**:
The Supabase key that bypasses RLS, used only inside **Edge functions**.
_Avoid_: Admin key
