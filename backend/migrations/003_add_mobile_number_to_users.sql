-- Add mobile login support without changing or removing existing users.
BEGIN TRANSACTION;

ALTER TABLE users
   ADD COLUMN IF NOT EXISTS mobile_number text;

UPDATE users
SET mobile_number = NULL
WHERE mobile_number IS NOT NULL
  AND btrim(mobile_number) = '';

DO $$
BEGIN
   IF EXISTS (
      SELECT mobile_number
      FROM users
      WHERE mobile_number IS NOT NULL
      GROUP BY mobile_number
      HAVING COUNT(*) > 1
   ) THEN
      RAISE EXCEPTION 'Duplicate mobile_number values exist; resolve them before applying this migration.';
   END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS users_mobile_number_unique_idx
   ON users ( mobile_number )
   WHERE mobile_number IS NOT NULL;

COMMIT;
