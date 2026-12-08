# Route guards call the lib layer, not Pinia

The global `beforeEach` in `src/router/index.ts` reads the session through `authAPI` and `profileAPI.getCurrentRoleNames`, never through `useSessionStore`. Guards run before stores are populated, and a store-based check would make the guard depend on UI state that can be stale or unset.
