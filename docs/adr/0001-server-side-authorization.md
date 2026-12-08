# Authorization is enforced by RLS and Edge functions only

Pinia stores, route guards, and hidden UI are treated as hints because the client is assumed hostile. Writes and sensitive reads are protected by Postgres RLS or by an **Edge function** that verifies the caller before using the **Service role**. Route-level checks exist only for navigation UX.
