-- Script to set the first user (oldest user by created_at) as admin
-- This is useful for initial setup when you need to assign admin role to the first account

-- Option 1: Set the first user (by creation date) as admin
UPDATE user_profiles
SET role = 'admin'
WHERE id = (
  SELECT id 
  FROM user_profiles 
  ORDER BY created_at ASC 
  LIMIT 1
)
AND role = 'user';

-- Option 2: Set a specific user by email as admin
-- Uncomment and replace 'your-email@example.com' with the actual email
-- UPDATE user_profiles
-- SET role = 'admin'
-- WHERE email = 'your-email@example.com';

-- Option 3: Set a specific user by ID as admin
-- Uncomment and replace 'user-uuid-here' with the actual user ID
-- UPDATE user_profiles
-- SET role = 'admin'
-- WHERE id = 'user-uuid-here';

-- To verify the change, run:
-- SELECT id, email, role, created_at 
-- FROM user_profiles 
-- ORDER BY created_at ASC;

