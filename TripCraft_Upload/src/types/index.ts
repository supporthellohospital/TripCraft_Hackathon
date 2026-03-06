export interface Trip {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  cover_image: string | null;
  status: 'planning' | 'finalized' | 'archived';
  is_public: boolean;
  public_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Day {
  id: string;
  trip_id: string;
  day_number: number;
  date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  day_id: string;
  trip_id: string;
  title: string;
  category: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  address: string | null;
  notes: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'planned' | 'completed' | 'cancelled';
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface Logistics {
  id: string;
  trip_id: string;
  type: 'flight' | 'hotel' | 'reservation' | 'other';
  title: string;
  date_time: string | null;
  confirmation_code: string | null;
  notes: string | null;
  details_json: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetItem {
  id: string;
  trip_id: string;
  category: string;
  description: string;
  estimated: number;
  actual: number | null;
  created_at: string;
  updated_at: string;
}
