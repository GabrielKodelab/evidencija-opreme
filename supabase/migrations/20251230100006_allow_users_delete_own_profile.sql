-- Allow users to delete their own profile
CREATE POLICY "Users can delete own profile" ON user_profiles
  FOR DELETE
  USING (auth.uid() = id);

-- Allow users to delete their own preferences
CREATE POLICY "Users can delete own preferences" ON user_preferences
  FOR DELETE
  USING (auth.uid() = user_id);
