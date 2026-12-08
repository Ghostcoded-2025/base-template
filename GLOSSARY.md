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

**Route guard**:
The global `beforeEach` in `src/router/index.ts` that sends visitors to `/login`, `/dashboard`, or `/admin` based on the session.
_Avoid_: Middleware, auth wrapper

**Public path**:
A route reachable without login and kept reachable when signed in (`publicPaths`, such as `/` and `/install-app`).
_Avoid_: Open route, marketing route

**Guest auth path**:
A route that signed-in users are redirected away from (`/login`, `/register`).
_Avoid_: Auth-only route

**SSG public path**:
A **Public path** pre-rendered to static HTML at build time (`SSG_PUBLIC_PATHS`).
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
