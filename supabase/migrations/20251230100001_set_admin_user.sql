-- Helper script to set a user as admin
-- Usage: Replace 'user@example.com' with the actual email address
-- Run this in Supabase SQL Editor after creating a user account

-- Example: Set a user as admin by email
-- UPDATE user_profiles
-- SET role = 'admin'
-- WHERE email = 'user@example.com';

-- Or set a user as admin by user ID (from auth.users table)
-- UPDATE user_profiles
-- SET role = 'admin'
-- WHERE id = 'user-uuid-here';

-- To list all users and their roles:
-- SELECT 
--   up.id,
--   up.email,
--   up.role,
--   up.created_at
-- FROM user_profiles up
-- ORDER BY up.created_at DESC;

