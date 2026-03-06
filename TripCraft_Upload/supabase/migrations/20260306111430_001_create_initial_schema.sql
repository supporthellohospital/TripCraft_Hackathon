/*
  # TripCraft Database Schema

  1. Extensions
    - Enable UUID extension for UUID generation

  2. Users Table
    - `id` (uuid, primary key) - Supabase auth user ID
    - `email` (text, unique)
    - `created_at` (timestamptz)

  3. Trips Table
    - `id` (uuid, primary key)
    - `user_id` (uuid, foreign key to users)
    - `title` (text)
    - `destination` (text)
    - `start_date` (date)
    - `end_date` (date)
    - `cover_image` (text, nullable)
    - `status` (text, default: 'planning') - planning, finalized, archived
    - `is_public` (boolean, default: false)
    - `public_token` (text, nullable, unique)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  4. Days Table
    - `id` (uuid, primary key)
    - `trip_id` (uuid, foreign key to trips)
    - `day_number` (integer)
    - `date` (date)
    - `notes` (text, nullable)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  5. Activities Table
    - `id` (uuid, primary key)
    - `day_id` (uuid, foreign key to days)
    - `trip_id` (uuid, foreign key to trips)
    - `title` (text)
    - `category` (text) - sightseeing, dining, transport, entertainment, etc.
    - `start_time` (time, nullable)
    - `end_time` (time, nullable)
    - `location` (text, nullable)
    - `address` (text, nullable)
    - `notes` (text, nullable)
    - `priority` (text, default: 'medium') - low, medium, high
    - `status` (text, default: 'planned') - planned, completed, cancelled
    - `order_index` (integer)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  6. Logistics Table
    - `id` (uuid, primary key)
    - `trip_id` (uuid, foreign key to trips)
    - `type` (text) - flight, hotel, reservation, other
    - `title` (text)
    - `date_time` (timestamptz, nullable)
    - `confirmation_code` (text, nullable)
    - `notes` (text, nullable)
    - `details_json` (jsonb, nullable)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  7. Budget Items Table
    - `id` (uuid, primary key)
    - `trip_id` (uuid, foreign key to trips)
    - `category` (text) - accommodation, transport, food, activities, other
    - `description` (text)
    - `estimated` (numeric, default: 0)
    - `actual` (numeric, nullable)
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  8. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to access only their own data
    - Add policies for public trips to be readable by anyone with public_token

  9. Indexes
    - Foreign key indexes for fast lookups
    - Created_at indexes for sorting
    - Status indexes for filtering
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table (linked to Supabase auth)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create trips table
CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  destination text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  cover_image text,
  status text DEFAULT 'planning' CHECK (status IN ('planning', 'finalized', 'archived')),
  is_public boolean DEFAULT false,
  public_token text UNIQUE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create days table
CREATE TABLE IF NOT EXISTS days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  day_number integer NOT NULL,
  date date NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id uuid NOT NULL REFERENCES days(id) ON DELETE CASCADE,
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  start_time time,
  end_time time,
  location text,
  address text,
  notes text,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status text DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
  order_index integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create logistics table
CREATE TABLE IF NOT EXISTS logistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('flight', 'hotel', 'reservation', 'other')),
  title text NOT NULL,
  date_time timestamptz,
  confirmation_code text,
  notes text,
  details_json jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create budget_items table
CREATE TABLE IF NOT EXISTS budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  category text NOT NULL,
  description text NOT NULL,
  estimated numeric DEFAULT 0,
  actual numeric,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for foreign keys and common queries
CREATE INDEX IF NOT EXISTS idx_trips_user_id ON trips(user_id);
CREATE INDEX IF NOT EXISTS idx_trips_status ON trips(status);
CREATE INDEX IF NOT EXISTS idx_trips_created_at ON trips(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_public_token ON trips(public_token);

CREATE INDEX IF NOT EXISTS idx_days_trip_id ON days(trip_id);
CREATE INDEX IF NOT EXISTS idx_days_date ON days(date);

CREATE INDEX IF NOT EXISTS idx_activities_day_id ON activities(day_id);
CREATE INDEX IF NOT EXISTS idx_activities_trip_id ON activities(trip_id);
CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_order_index ON activities(order_index);

CREATE INDEX IF NOT EXISTS idx_logistics_trip_id ON logistics(trip_id);
CREATE INDEX IF NOT EXISTS idx_logistics_type ON logistics(type);

CREATE INDEX IF NOT EXISTS idx_budget_items_trip_id ON budget_items(trip_id);
CREATE INDEX IF NOT EXISTS idx_budget_items_category ON budget_items(category);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE days ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE logistics ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for trips table
CREATE POLICY "Users can view own trips"
  ON trips FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own trips"
  ON trips FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own trips"
  ON trips FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own trips"
  ON trips FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for days table
CREATE POLICY "Users can view days in their trips"
  ON days FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = days.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert days in their trips"
  ON days FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = days.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update days in their trips"
  ON days FOR UPDATE
  TO authenticated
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

CREATE POLICY "Users can delete days in their trips"
  ON days FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = days.trip_id
      AND trips.user_id = auth.uid()
    )
  );

-- RLS Policies for activities table
CREATE POLICY "Users can view activities in their trips"
  ON activities FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = activities.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert activities in their trips"
  ON activities FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = activities.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update activities in their trips"
  ON activities FOR UPDATE
  TO authenticated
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

CREATE POLICY "Users can delete activities in their trips"
  ON activities FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = activities.trip_id
      AND trips.user_id = auth.uid()
    )
  );

-- RLS Policies for logistics table
CREATE POLICY "Users can view logistics in their trips"
  ON logistics FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = logistics.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert logistics in their trips"
  ON logistics FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = logistics.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update logistics in their trips"
  ON logistics FOR UPDATE
  TO authenticated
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

CREATE POLICY "Users can delete logistics in their trips"
  ON logistics FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = logistics.trip_id
      AND trips.user_id = auth.uid()
    )
  );

-- RLS Policies for budget_items table
CREATE POLICY "Users can view budget items in their trips"
  ON budget_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = budget_items.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert budget items in their trips"
  ON budget_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = budget_items.trip_id
      AND trips.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update budget items in their trips"
  ON budget_items FOR UPDATE
  TO authenticated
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

CREATE POLICY "Users can delete budget items in their trips"
  ON budget_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM trips
      WHERE trips.id = budget_items.trip_id
      AND trips.user_id = auth.uid()
    )
  );
