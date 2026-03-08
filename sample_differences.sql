-- Create intentional differences between DEV and UAT for testing

-- For UAT database, run this AFTER running sample_schema.sql
-- This will create differences that the comparison tool can detect

-- 1. Modify email column length in users table
ALTER TABLE users ALTER COLUMN email TYPE VARCHAR(100);

-- 2. Make username nullable (different from DEV)
ALTER TABLE users ALTER COLUMN username DROP NOT NULL;

-- 3. Drop a foreign key constraint
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_created_by_fkey;

-- 4. Add a new column that doesn't exist in DEV
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20);

-- 5. Modify a CHECK constraint
ALTER TABLE products DROP CONSTRAINT IF EXISTS stock_non_negative;
ALTER TABLE products ADD CONSTRAINT stock_non_negative CHECK (stock_quantity >= -10);

-- 6. Drop an index
DROP INDEX IF EXISTS idx_users_active;

-- 7. Add a different default value
ALTER TABLE products ALTER COLUMN stock_quantity SET DEFAULT 10;

-- 8. Create a UNIQUE constraint that doesn't exist in DEV
ALTER TABLE users ADD CONSTRAINT unique_phone UNIQUE (phone_number);

-- These differences will be detected when comparing:
-- - Column type difference (email: VARCHAR(255) vs VARCHAR(100))
-- - Column nullable difference (username)
-- - Missing foreign key (products.created_by)
-- - Missing column in DEV (phone_number)
-- - Different CHECK constraint (stock_non_negative)
-- - Missing index in UAT (idx_users_active)
-- - Different default value (stock_quantity)
-- - Extra UNIQUE constraint in UAT (unique_phone)
