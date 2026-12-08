# Pre-rendering covers only static public routes, on @unhead/vue v2

vite-ssg emits only routes at the `public` or `guest` **Access level** with no dynamic segment (`isPrerendered` in `src/router/access.ts`). Dynamic routes (`:slug`, `:id`) have no pre-rendering yet, and they should not be added until a real data source exists. `@unhead/vue` stays on v2 to match vite-ssg's peer requirement, because v3 breaks head merging into static HTML.

Considered: stub fetchers for `/blog/:slug` and `/products/:id` that returned empty lists. Removed because they were never called with real data and added code with no caller.
