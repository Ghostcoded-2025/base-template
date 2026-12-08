# Data API access is granted explicitly in each migration

Supabase does not expose new `public` tables through PostgREST by default. Each migration that creates a table also enables RLS, adds its policies, and grants privileges to `authenticated` and `service_role`. Foreign-key checks run as the caller, so both sides of a junction table need grants and RLS.
