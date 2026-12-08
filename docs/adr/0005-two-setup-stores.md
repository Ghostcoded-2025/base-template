# Signed-in UX state lives in two setup stores

`useSessionStore` holds the auth snapshot and admin flags, and `useAccountStore` holds the **Profile** row. Both are Pinia setup stores (`defineStore('id', () => …)`), and both read data only through `authAPI` and `profileAPI`. Role refreshes stay separate from profile refreshes so that editing another user's roles does not reload the signed-in session.
