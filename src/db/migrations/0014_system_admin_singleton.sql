-- Preserve the one-System-Admin invariant after migrations and seed runs.
-- The partial unique index applies to every future insert/update, including
-- inactive accounts, so the role cannot have a second holder.
CREATE UNIQUE INDEX IF NOT EXISTS users_single_system_admin_idx
  ON users (role)
  WHERE role::text = 'SYSTEM_ADMIN';
