# Two setup stores, filled only by the Session lifecycle

`useSessionStore` holds the auth snapshot and admin flags, and `useAccountStore` holds the **Profile** row. Both are Pinia setup stores (`defineStore('id', () => …)`) that read data only through `authAPI` and `profileAPI`, and only the **Session lifecycle** (`src/lib/session-lifecycle.ts`) decides when to fill or clear them. The one exception is `useAccountStore().updateFullName`, which reloads the Profile right after its own write. The lifecycle reloads the Profile and roles together on every user-bearing auth event, then re-runs the **Route guard**, so revoked roles take effect within one token refresh.

## Considered Options

- Separate role and profile refreshes, with views reloading roles after a role edit (the old ADR-0005). Dropped: the only caller reloaded the signed-in user's own roles, which `assign-role` refuses (ADR-0003), and auth events alone now keep both stores current.
