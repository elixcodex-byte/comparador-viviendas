CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS properties(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,url text,price numeric(14,2) NOT NULL CHECK(price>0),initial_price numeric(14,2),
 area_m2 numeric(10,2),address text,municipality text,zone text,floor text,bedrooms integer,bathrooms integer,
 built_in_wardrobes boolean NOT NULL DEFAULT false,pool boolean NOT NULL DEFAULT false,garage boolean NOT NULL DEFAULT false,storage_room boolean NOT NULL DEFAULT false,
 terrace boolean NOT NULL DEFAULT false,patio boolean NOT NULL DEFAULT false,garden boolean NOT NULL DEFAULT false,elevator boolean NOT NULL DEFAULT false,
 agency_name text,notes text,is_favorite boolean NOT NULL DEFAULT false,is_tracked boolean NOT NULL DEFAULT false,
 status text NOT NULL DEFAULT 'active' CHECK(status IN('active','reserved','sold','discarded')),archived_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS price_history(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,price numeric(14,2) NOT NULL,recorded_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS property_photos(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,object_key text NOT NULL,original_url text,caption text,position integer NOT NULL DEFAULT 0,is_cover boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS idx_properties_created ON properties(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
CREATE INDEX IF NOT EXISTS idx_properties_address ON properties(address);
CREATE INDEX IF NOT EXISTS idx_properties_favorite ON properties(is_favorite) WHERE is_favorite;
CREATE INDEX IF NOT EXISTS idx_properties_tracked ON properties(is_tracked) WHERE is_tracked;
CREATE INDEX IF NOT EXISTS idx_price_history_property_date ON price_history(property_id,recorded_at DESC);
