# Role assignments change only through the assign-role Edge function

`roles` and `profile_roles` have no client write policies. Changes go through `assign-role`, which checks for **Super admin** and then writes with the **Service role**. The function also keeps the invariant that **Super admin** implies **Admin**.

Considered: client-side RLS write policies on `profile_roles`. Dropped because the invariant and the self-edit block cannot be expressed cleanly in row policies.
