# The Supabase client is imported only from src/lib integration modules

Only `src/lib/supabase.ts`, `auth.ts`, `profile.ts`, and `admin.ts` may import the client. Views and stores use these helpers, and ESLint (`app/restrict-supabase-client-import` in `eslint.config.ts`) enforces it. A new `src/lib/` module that needs the client must be added to that ESLint allowlist.
