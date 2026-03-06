-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CREATE TABLE trips
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    cover_image TEXT,
    status TEXT DEFAULT 'planning' CHECK (status IN ('planning', 'finalized', 'archived')),
    is_public BOOLEAN DEFAULT false,
    public_token TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for trips foreign key
CREATE INDEX idx_trips_user_id ON trips(user_id);

-- 3. CREATE TABLE days
CREATE TABLE days (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL,
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for days foreign key
CREATE INDEX idx_days_trip_id ON days(trip_id);

-- 4. CREATE TABLE activities
CREATE TABLE activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    day_id UUID NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    start_time TIME,
    end_time TIME,
    location TEXT,
    address TEXT,
    notes TEXT,
    priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    status TEXT DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for activities foreign keys
CREATE INDEX idx_activities_day_id ON activities(day_id);
CREATE INDEX idx_activities_trip_id ON activities(trip_id);

-- 5. CREATE TABLE logistics
CREATE TABLE logistics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('flight', 'hotel', 'reservation', 'other')),
    title TEXT NOT NULL,
    date_time TIMESTAMPTZ,
    confirmation_code TEXT,
    notes TEXT,
    details_json JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for logistics foreign key
CREATE INDEX idx_logistics_trip_id ON logistics(trip_id);

-- 6. CREATE TABLE budget_items
CREATE TABLE budget_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    estimated NUMERIC(10, 2) DEFAULT 0.00,
    actual NUMERIC(10, 2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for budget_items foreign key
CREATE INDEX idx_budget_items_trip_id ON budget_items(trip_id);

-- --- ROW LEVEL SECURITY (RLS) ---

-- Enable RLS on all tables
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE days ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE logistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;

-- Trips Policy
CREATE POLICY "Users can manage their own trips"
ON trips
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Days Policy
CREATE POLICY "Users can manage days for their trips"
ON days
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = days.trip_id
    AND trips.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = days.trip_id
    AND trips.user_id = auth.uid()
  )
);

-- Activities Policy
CREATE POLICY "Users can manage activities for their trips"
ON activities
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = activities.trip_id
    AND trips.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = activities.trip_id
    AND trips.user_id = auth.uid()
  )
);

-- Logistics Policy
CREATE POLICY "Users can manage logistics for their trips"
ON logistics
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = logistics.trip_id
    AND trips.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = logistics.trip_id
    AND trips.user_id = auth.uid()
  )
);

-- Budget Items Policy
CREATE POLICY "Users can manage budget items for their trips"
ON budget_items
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = budget_items.trip_id
    AND trips.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM trips
    WHERE trips.id = budget_items.trip_id
    AND trips.user_id = auth.uid()
  )
);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers to all tables
CREATE TRIGGER update_trips_modtime BEFORE UPDATE ON trips FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_days_modtime BEFORE UPDATE ON days FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_activities_modtime BEFORE UPDATE ON activities FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_logistics_modtime BEFORE UPDATE ON logistics FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER update_budget_items_modtime BEFORE UPDATE ON budget_items FOR EACH ROW EXECUTE FUNCTION update_modified_column();
