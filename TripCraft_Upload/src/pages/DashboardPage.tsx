import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, LogOut, Compass } from 'lucide-react';
import { Button, NewTripModal, TripCard } from '../components';
import { useAuth } from '../hooks';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Trip = Database['public']['Tables']['trips']['Row'];

interface TripWithCount extends Trip {
  activityCount: number;
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [trips, setTrips] = useState<TripWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrips = async () => {
      if (!session?.user.id) return;

      try {
        setLoading(true);
        // Fetch trips dynamically based on current user
        const { data: tripsData, error: tripsError } = await supabase
          .from('trips')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false });

        if (tripsError) throw tripsError;
        const trips = tripsData as Trip[] | null;

        // Fetch activity counts for each trip
        if (trips && trips.length > 0) {
          const tripIds = trips.map(t => t.id);
          const { data: activitiesDataRaw, error: actError } = await supabase
            .from('activities')
            .select('trip_id')
            .in('trip_id', tripIds);

          const activitiesData = activitiesDataRaw as { trip_id: string }[] | null;

          if (actError) throw actError;

          // Count activities per trip
          const counts: Record<string, number> = {};
          activitiesData?.forEach(act => {
            counts[act.trip_id] = (counts[act.trip_id] || 0) + 1;
          });

          const tripsWithCounts = trips.map(trip => ({
            ...trip,
            activityCount: counts[trip.id] || 0
          }));

          setTrips(tripsWithCounts);
        } else {
          setTrips([]);
        }
      } catch (error) {
        console.error('Error fetching trips:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrips();
  }, [session]);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200 px-8 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2 text-primary cursor-pointer" onClick={() => navigate('/')}>
            <Compass className="w-8 h-8" />
            <h1 className="text-2xl font-bold">TripCraft</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2">
              <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-bold text-sm">
                {session?.user.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="text-gray-600 text-sm font-medium mr-4">{session?.user.email}</span>
            </div>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex sm:flex-row flex-col justify-between items-start sm:items-center gap-4 mb-8">
          <h2 className="text-3xl font-bold text-gray-900">My Trips</h2>
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="w-5 h-5 mr-2" />
            New Trip
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-[360px] animate-pulse">
                <div className="h-48 bg-gray-200 w-full" />
                <div className="p-5 space-y-4">
                  <div className="h-6 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                  <div className="pt-4 mt-auto">
                    <div className="h-4 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : trips.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map(trip => (
              <TripCard key={trip.id} trip={trip} activityCount={trip.activityCount} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col items-center justify-center min-h-[400px]">
            <Compass className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">No trips yet</h3>
            <p className="text-gray-500 mb-8 max-w-sm text-center">
              Start by creating your first trip. Our AI will help you generate a complete day-by-day itinerary.
            </p>
            <Button onClick={() => setIsModalOpen(true)} size="lg" className="px-8">
              <Plus className="w-5 h-5 mr-2" />
              Create Trip
            </Button>
          </div>
        )}
      </div>

      <NewTripModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
