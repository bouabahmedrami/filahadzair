-- =============================================
-- FilahaDzair - Supabase Database Schema
-- =============================================

-- Enable PostGIS for geo operations
CREATE EXTENSION IF NOT EXISTS postgis;

-- =============================================
-- PROFILES TABLE
-- =============================================
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  role TEXT CHECK (role IN ('agriculteur', 'cooperative', 'dsa', 'apiculteur', 'eleveur')) DEFAULT 'agriculteur',
  wilaya TEXT,
  commune TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- PARCELLES TABLE
-- =============================================
CREATE TABLE parcelles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  nom TEXT NOT NULL,
  proprietaire TEXT NOT NULL,
  type TEXT CHECK (type IN ('culture', 'paturage', 'jachère', 'verger')) DEFAULT 'culture',
  culture_principale TEXT,
  superficie NUMERIC(10,2), -- hectares (auto-calculated from geometry)
  geometry GEOMETRY(MULTIPOLYGON, 4326) NOT NULL,
  wilaya TEXT NOT NULL,
  commune TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- RUCHERS TABLE
-- =============================================
CREATE TABLE ruchers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  nom TEXT NOT NULL,
  proprietaire TEXT NOT NULL,
  nombre_ruches INTEGER NOT NULL DEFAULT 0,
  type_miel TEXT,
  type_ruche TEXT CHECK (type_ruche IN ('moderne', 'traditionnelle', 'mixte')) DEFAULT 'moderne',
  transhumance BOOLEAN DEFAULT FALSE,
  location GEOMETRY(POINT, 4326) NOT NULL,
  wilaya TEXT NOT NULL,
  commune TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ELEVAGE TABLE
-- =============================================
CREATE TABLE elevage (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  nom TEXT NOT NULL,
  proprietaire TEXT NOT NULL,
  type TEXT CHECK (type IN ('laitier', 'viande', 'mixte')) DEFAULT 'mixte',
  race TEXT,
  nombre_tetes INTEGER NOT NULL DEFAULT 0,
  zone_paturage GEOMETRY(POLYGON, 4326),
  location GEOMETRY(POINT, 4326) NOT NULL,
  wilaya TEXT NOT NULL,
  commune TEXT NOT NULL,
  superficie_paturage NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcelles ENABLE ROW LEVEL SECURITY;
ALTER TABLE ruchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE elevage ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Parcelles policies
CREATE POLICY "Users can view own parcelles" ON parcelles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own parcelles" ON parcelles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own parcelles" ON parcelles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own parcelles" ON parcelles FOR DELETE USING (auth.uid() = user_id);

-- Ruchers policies
CREATE POLICY "Users can view own ruchers" ON ruchers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ruchers" ON ruchers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ruchers" ON ruchers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own ruchers" ON ruchers FOR DELETE USING (auth.uid() = user_id);

-- Elevage policies
CREATE POLICY "Users can view own elevage" ON elevage FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own elevage" ON elevage FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own elevage" ON elevage FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own elevage" ON elevage FOR DELETE USING (auth.uid() = user_id);

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();

-- Auto-calculate superficie from geometry
CREATE OR REPLACE FUNCTION calculate_superficie()
RETURNS TRIGGER AS $$
BEGIN
  NEW.superficie := ST_Area(NEW.geometry::geography) / 10000; -- m² to hectares
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_superficie
  BEFORE INSERT OR UPDATE ON parcelles
  FOR EACH ROW EXECUTE PROCEDURE calculate_superficie();

-- Updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_parcelles_updated_at BEFORE UPDATE ON parcelles FOR EACH ROW EXECUTE PROCEDURE update_updated_at();
CREATE TRIGGER update_ruchers_updated_at BEFORE UPDATE ON ruchers FOR EACH ROW EXECUTE PROCEDURE update_updated_at();
CREATE TRIGGER update_elevage_updated_at BEFORE UPDATE ON elevage FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX parcelles_geometry_idx ON parcelles USING GIST(geometry);
CREATE INDEX parcelles_user_idx ON parcelles(user_id);
CREATE INDEX parcelles_wilaya_idx ON parcelles(wilaya);
CREATE INDEX ruchers_location_idx ON ruchers USING GIST(location);
CREATE INDEX ruchers_user_idx ON ruchers(user_id);
CREATE INDEX elevage_location_idx ON elevage USING GIST(location);
CREATE INDEX elevage_user_idx ON elevage(user_id);
