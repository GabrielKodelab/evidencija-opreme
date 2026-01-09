-- Update nula column from INTEGER to TEXT
ALTER TABLE equipment ALTER COLUMN nula TYPE TEXT USING nula::TEXT;

