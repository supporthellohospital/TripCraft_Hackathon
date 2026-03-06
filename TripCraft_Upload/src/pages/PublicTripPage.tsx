import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, MapPin, Share2, ChevronDown, ChevronRight, Plane, Hotel, Ticket, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { format, parseISO } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import type { Database } from '../lib/database.types';

type Trip = Database['public']['Tables']['trips']['Row'];
type Day = Database['public']['Tables']['days']['Row'];
type Activity = Database['public']['Tables']['activities']['Row'];
type Logistics = Database['public']['Tables']['logistics']['Row'];

export const PublicTripPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [logistics, setLogistics] = useState<Logistics[]>([]);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchPublicTrip = async () => {
      if (!token) return;

      try {
        setLoading(true);
        const { data: tripData, error: tripError } = await (supabase as any)
          .from('trips')
          .select('*')
          .eq('public_token', token)
          .eq('is_public', true)
          .single();

        if (tripError || !tripData) {
          setLoading(false);
          return;
        }

        setTrip(tripData as Trip);

        const { data: daysData } = await supabase
          .from('days')
          .select('*')
          .eq('trip_id', (tripData as any).id)
          .order('day_number', { ascending: true });

        setDays((daysData || []) as Day[]);

        const { data: actData } = await supabase
          .from('activities')
          .select('*')
          .eq('trip_id', (tripData as any).id)
          .order('order_index', { ascending: true });

        setActivities((actData || []) as Activity[]);

        const { data: logData } = await supabase
          .from('logistics')
          .select('*')
          .eq('trip_id', (tripData as any).id)
          .order('date_time', { ascending: true });

        setLogistics((logData || []) as Logistics[]);

        // Expand first day by default
        if (daysData && daysData.length > 0) {
          setExpandedDays({ [(daysData as any)[0].id]: true });
        }

      } catch (err) {
        console.error('Error fetching public trip:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPublicTrip();
  }, [token]);

  const formatDateRange = (start: string, end: string) => {
    if (!start || !end) return '';
    try {
      return `${format(parseISO(start), 'MMM d')} – ${format(parseISO(end), 'MMM d, yyyy')}`;
    } catch { return ''; }
  };

  const toggleDay = (dayId: string) => {
    setExpandedDays(prev => ({ ...prev, [dayId]: !prev[dayId] }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mb-6">
          <Share2 className="w-10 h-10 text-gray-400" />
        </div>
        <h1 className="text-2xl font-black text-gray-900 mb-2">Trip Not Found</h1>
        <p className="text-gray-500 max-w-sm mb-8">
          This trip may be private or the link might be incorrect.
        </p>
        <Link to="/" className="text-primary font-bold hover:underline">
          Create Your Own Trip
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Hero Section */}
      <div className="relative h-[40vh] min-h-[400px] bg-gray-900 overflow-hidden">
        {trip.cover_image ? (
          <img
            src={trip.cover_image}
            alt={trip.title}
            className="w-full h-full object-cover opacity-60"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 opacity-60" />
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent pt-32 pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-[10px] font-black text-white uppercase tracking-widest">
                Shared Content
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight leading-tight">
              {trip.title}
            </h1>
            <div className="flex flex-wrap items-center gap-6 text-white/90 font-bold text-sm">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-secondary" />
                {trip.destination}
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-secondary" />
                {formatDateRange(trip.start_date, trip.end_date)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Itinerary */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Itinerary
              </h2>
            </div>

            {days.map((day) => {
              const dayActivities = activities.filter(a => a.day_id === day.id);
              const isExpanded = expandedDays[day.id];

              return (
                <div key={day.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden transition-all duration-300">
                  <button
                    onClick={() => toggleDay(day.id)}
                    className="w-full px-6 py-5 flex items-center justify-between hover:bg-gray-50/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gray-50 flex flex-col items-center justify-center border border-gray-100 group-hover:bg-white transition-colors">
                        <span className="text-[10px] font-black text-gray-400 uppercase leading-none mb-1">Day</span>
                        <span className="text-lg font-black text-gray-900 leading-none">{day.day_number}</span>
                      </div>
                      <div className="text-left">
                        <h3 className="font-bold text-gray-900">{`Day ${day.day_number}`}</h3>
                        <p className="text-xs text-gray-500 font-medium">
                          {dayActivities.length} {dayActivities.length === 1 ? 'activity' : 'activities'}
                        </p>
                      </div>
                    </div>
                    {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-400" /> : <ChevronRight className="w-5 h-5 text-gray-400" />}
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-6 pt-2 space-y-3">
                          {dayActivities.map((activity) => (
                            <div key={activity.id} className="flex gap-4 p-4 rounded-2xl bg-gray-50/50 border border-gray-100 hover:border-primary/20 hover:bg-white transition-all duration-300 group">
                              <div className="text-center min-w-[60px]">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">{activity.start_time}</p>
                              </div>
                              <div className="flex-1">
                                <h4 className="text-sm font-bold text-gray-900 group-hover:text-primary transition-colors">{activity.title}</h4>
                                {activity.location && (
                                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                                    <MapPin className="w-3 h-3" />
                                    {activity.location}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Right Column: Logistics */}
          <div className="space-y-6">
            <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <Plane className="w-5 h-5 text-primary" />
              Logistics
            </h2>
            <div className="space-y-4">
              {logistics.map((item) => (
                <div key={item.id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-gray-50 rounded-2xl text-primary">
                      {item.type === 'flight' && <Plane className="w-5 h-5" />}
                      {item.type === 'hotel' && <Hotel className="w-5 h-5" />}
                      {(item.type === 'reservation' || item.type === 'other') && <Ticket className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">
                        {item.type}
                      </p>
                      <h4 className="text-sm font-bold text-gray-900">{item.title}</h4>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-50">
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Date & Time</p>
                      <p className="text-xs font-bold text-gray-700">
                        {item.date_time ? format(parseISO(item.date_time), 'MMM d, h:mm a') : 'TBD'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {logistics.length === 0 && (
                <div className="text-center py-12 bg-white border border-dashed border-gray-200 rounded-3xl">
                  <p className="text-sm text-gray-400 font-medium italic">No travel details shared yet.</p>
                </div>
              )}
            </div>

            <div className="bg-primary/5 rounded-3xl p-6 border border-primary/10">
              <h3 className="font-black text-primary mb-2">Want to plan your own?</h3>
              <p className="text-xs text-gray-600 font-medium mb-4">
                Create beautiful itineraries for your next adventure with our AI-powered travel planner.
              </p>
              <Link to="/" className="inline-flex items-center justify-center w-full py-3 bg-primary text-white rounded-2xl font-bold hover:bg-primary-dark transition-colors shadow-lg shadow-primary/20">
                Get Started Free
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
