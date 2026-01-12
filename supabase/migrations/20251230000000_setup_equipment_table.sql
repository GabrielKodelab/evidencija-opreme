-- Create the equipment table
CREATE TABLE IF NOT EXISTS equipment (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vrsta TEXT,
  sifra TEXT,
  naziv_modela TEXT,
  ime_racunala TEXT,
  korisnik TEXT,
  mjesto TEXT,
  soba TEXT,
  lokacija TEXT,
  nula INTEGER,
  datum DATE,
  ip_adresa TEXT,
  vnc TEXT,
  biljeske TEXT,
  narudzba TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index on commonly searched fields
CREATE INDEX IF NOT EXISTS idx_equipment_sifra ON equipment(sifra);
CREATE INDEX IF NOT EXISTS idx_equipment_mjesto ON equipment(mjesto);
CREATE INDEX IF NOT EXISTS idx_equipment_korisnik ON equipment(korisnik);
CREATE INDEX IF NOT EXISTS idx_equipment_vrsta ON equipment(vrsta);

-- Enable Row Level Security
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;

-- Create a policy that allows all operations
-- NOTE: Adjust this based on your security requirements
-- For production, you should implement proper authentication and authorization
DROP POLICY IF EXISTS "Allow all operations" ON equipment;
CREATE POLICY "Allow all operations" ON equipment
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create a trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_equipment_updated_at ON equipment;
CREATE TRIGGER update_equipment_updated_at BEFORE UPDATE ON equipment
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

