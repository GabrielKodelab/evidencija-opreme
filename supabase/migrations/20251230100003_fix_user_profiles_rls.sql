-- Fix infinite recursion in user_profiles RLS policies
-- The issue is that the admin policy tries to query user_profiles, which triggers the same policy

-- Drop the problematic policies
DROP POLICY IF EXISTS "Admins can read all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;

-- Create a security definer function to check if user is admin
-- This bypasses RLS and prevents infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = user_id AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policy: Users can read their own profile
CREATE POLICY "Users can read own profile" ON user_profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Policy: Only admins can read all profiles
-- Use the security definer function to avoid recursion
CREATE POLICY "Admins can read all profiles" ON user_profiles
  FOR SELECT
  USING (public.is_admin(auth.uid()));

-- Create a function to get user role (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS TEXT AS $$
BEGIN
  RETURN (SELECT role FROM public.user_profiles WHERE id = user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Policy: Users can update their own profile (but not role)
CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND 
    role = public.get_user_role(auth.uid())
  );

-- Fix equipment policies to use the is_admin function instead of direct queries
DROP POLICY IF EXISTS "Admins can insert equipment" ON equipment;
DROP POLICY IF EXISTS "Admins can update equipment" ON equipment;
DROP POLICY IF EXISTS "Admins can delete equipment" ON equipment;

-- Policy: Only admins can insert equipment
CREATE POLICY "Admins can insert equipment" ON equipment
  FOR INSERT
  WITH CHECK (
    auth.role() = 'authenticated' AND
    public.is_admin(auth.uid())
  );

-- Policy: Only admins can update equipment
CREATE POLICY "Admins can update equipment" ON equipment
  FOR UPDATE
  USING (
    auth.role() = 'authenticated' AND
    public.is_admin(auth.uid())
  )
  WITH CHECK (
    auth.role() = 'authenticated' AND
    public.is_admin(auth.uid())
  );

-- Policy: Only admins can delete equipment
CREATE POLICY "Admins can delete equipment" ON equipment
  FOR DELETE
  USING (
    auth.role() = 'authenticated' AND
    public.is_admin(auth.uid())
  );

