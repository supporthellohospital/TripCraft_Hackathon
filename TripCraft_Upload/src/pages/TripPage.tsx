import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Calendar, MapPin, Sparkles, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { Button, DayAccordion, ActivityDrawer, AIGeneratorModal, LogisticsView, AITripAssistant, BudgetView, ShareModal } from '../components';
import { nanoid } from 'nanoid';
import { useToast } from '../hooks/useToast';
import { format, parseISO } from 'date-fns';
import type { Database } from '../lib/database.types';

type Trip = Database['public']['Tables']['trips']['Row'];
type TripUpdate = Database['public']['Tables']['trips']['Update'];
type Day = Database['public']['Tables']['days']['Row'];
type Activity = Database['public']['Tables']['activities']['Row'];
type Logistics = Database['public']['Tables']['logistics']['Row'];
type BudgetItem = Database['public']['Tables']['budget_items']['Row'];

type TabType = 'itinerary' | 'logistics' | 'budget' | 'notes';

export const TripPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [logistics, setLogistics] = useState<Logistics[]>([]);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('itinerary');

  const fetchData = useCallback(async () => {
    if (!id || !session?.user.id) return;

    try {
      setLoading(true);

      const { data: tripData, error: tripError } = await (supabase as any)
        .from('trips')
        .select('*')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .single();

      if (tripError || !tripData) {
        setLoading(false);
        return;
      }

      setTrip(tripData as Trip);

      // Fetch Days
      const { data: daysData, error: daysError } = await supabase
        .from('days')
        .select('*')
        .eq('trip_id', id)
        .order('day_number', { ascending: true });

      if (daysError) throw daysError;
      setDays((daysData || []) as Day[]);

      // Fetch Activities
      const { data: actData, error: actError } = await supabase
        .from('activities')
        .select('*')
        .eq('trip_id', id)
        .order('order_index', { ascending: true });

      if (actError) throw actError;
      setActivities((actData || []) as Activity[]);

      // Fetch Logistics
      const { data: logData, error: logError } = await supabase
        .from('logistics')
        .select('*')
        .eq('trip_id', id)
        .order('date_time', { ascending: true });

      if (logError) throw logError;
      setLogistics((logData || []) as Logistics[]);

      // Fetch Budget Items
      const { data: budgetData, error: budgetError } = await supabase
        .from('budget_items')
        .select('*')
        .eq('trip_id', id)
        .order('created_at', { ascending: false });

      if (budgetError) throw budgetError;
      setBudgetItems((budgetData || []) as BudgetItem[]);

    } catch (err: any) {
      console.error('Error fetching trip data:', err);
      addToast('Failed to load trip data. Please try again.', 'error');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id, session?.user.id, addToast, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpdateTrip = async (updates: TripUpdate) => {
    try {
      if (!id) return;
      const { error } = await (supabase as any)
        .from('trips')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (err) {
      addToast('Failed to update trip record', 'error');
    }
  };

  const handleTogglePublic = async (isPublic: boolean) => {
    try {
      if (!id || !trip) return;

      const updates: any = { is_public: isPublic };
      if (isPublic && !trip.public_token) {
        updates.public_token = nanoid(10);
      }

      const { error } = await (supabase as any)
        .from('trips')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      fetchData();
      addToast(isPublic ? 'Trip is now public' : 'Trip is now private', 'success');
    } catch (err) {
      addToast('Failed to update trip visibility', 'error');
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    try {
      const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', activityId);

      if (error) throw error;
      addToast('Activity deleted', 'success');
      fetchData();
    } catch (err: any) {
      addToast('Failed to delete activity', 'error');
    }
  };

  const handleDeleteLogistics = async (logId: string) => {
    try {
      const { error } = await supabase
        .from('logistics')
        .delete()
        .eq('id', logId);

      if (error) throw error;
      addToast('Logistics entry deleted', 'success');
      fetchData();
    } catch (err: any) {
      addToast('Failed to delete logistics entry', 'error');
    }
  };

  const handleAddOrUpdateBudgetItem = async (item: any) => {
    try {
      if (!id) return;
      if (item.id) {
        const { error } = await (supabase as any)
          .from('budget_items')
          .update(item)
          .eq('id', item.id);
        if (error) throw error;
      } else {
        const { error } = await (supabase as any)
          .from('budget_items')
          .insert({
            ...item,
            trip_id: id,
          });
        if (error) throw error;
      }
      fetchData();
    } catch (err) {
      addToast('Failed to save budget item', 'error');
    }
  };

  const handleDeleteBudgetItem = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('budget_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;
      fetchData();
    } catch (err) {
      addToast('Failed to delete budget item', 'error');
    }
  };

  const handleAcceptItinerary = async (generatedActivities: any[]) => {
    if (!trip || !id || days.length === 0) {
      addToast('Cannot save itinerary: Days not loaded', 'error');
      return;
    }

    try {
      const { error: deleteError } = await supabase
        .from('activities')
        .delete()
        .eq('trip_id', id);

      if (deleteError) throw deleteError;

      const activitiesToInsert = generatedActivities.map((act, index) => {
        const matchingDay = days.find(d => d.day_number === act.day_number);

        // Map AI priority to database enum
        let priority: 'low' | 'medium' | 'high' = 'medium';
        const aiPriority = act.priority?.toLowerCase();
        if (aiPriority === 'must') priority = 'high';
        else if (aiPriority === 'nice') priority = 'medium';
        else if (aiPriority === 'optional') priority = 'low';
        else if (aiPriority === 'high' || aiPriority === 'medium' || aiPriority === 'low') {
          priority = aiPriority as any;
        }

        return {
          trip_id: id,
          day_id: matchingDay?.id || days[0].id,
          user_id: session?.user.id,
          title: act.title || 'Untitled Activity',
          category: (act.category || 'general').toLowerCase(),
          start_time: act.start_time,
          end_time: act.end_time,
          location: act.location,
          address: act.address,
          notes: act.notes,
          priority,
          status: 'planned',
          order_index: index
        };
      });

      const { error: insertError } = await (supabase as any)
        .from('activities')
        .insert(activitiesToInsert);

      if (insertError) throw insertError;

      addToast('AI Itinerary generated and saved!', 'success');
      fetchData();
    } catch (err: any) {
      console.error('Error saving AI itinerary:', err);
      addToast('Failed to save AI itinerary. Please try again.', 'error');
      throw err;
    }
  };

  const formatDateRange = (start: string, end: string) => {
    try {
      if (!start || !end) return '';
      return `${format(parseISO(start), 'MMM d')} – ${format(parseISO(end), 'MMM d, yyyy')}`;
    } catch {
      return '';
    }
  };

  const calculateTotalActivities = () => activities.length;

  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAIGeneratorOpen, setIsAIGeneratorOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!trip) return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-20 page-fade-in">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Dashboard
          </button>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize border 
                  ${trip.status === 'planning' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                    trip.status === 'finalized' ? 'bg-green-100 text-green-800 border-green-200' :
                      'bg-gray-100 text-gray-800 border-gray-200'}`}>
                  {trip.status}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-4">{trip.title}</h1>

              <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm text-gray-600 font-medium">
                <div className="flex items-center gap-1.5 text-secondary">
                  <MapPin className="w-4 h-4" />
                  {trip.destination}
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  {formatDateRange(trip.start_date, trip.end_date)}
                </div>
                <div className="flex items-center gap-1.5 text-primary">
                  <Sparkles className="w-4 h-4" />
                  {calculateTotalActivities()} activities
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setIsShareModalOpen(true)}
                className="flex-1 md:flex-none md:w-auto hover-lift"
              >
                <Share2 className="w-5 h-5 mr-2" />
                Share Trip
              </Button>
              <Button
                size="lg"
                onClick={() => setIsAIGeneratorOpen(true)}
                className="flex-[2] md:flex-none md:w-auto shadow-md shadow-primary/20 hover-lift"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Generate with AI
              </Button>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-8 border-b border-transparent overflow-x-auto hide-scrollbar">
            {(['itinerary', 'logistics', 'budget', 'notes'] as TabType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 pt-2 text-sm font-semibold capitalize whitespace-nowrap border-b-2 transition-colors ${activeTab === tab
                  ? 'border-primary text-primary'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'itinerary' && (
          <div className="space-y-4">
            {calculateTotalActivities() === 0 && (
              <div className="bg-white border-2 border-dashed border-gray-200 rounded-[2rem] p-12 text-center group hover:border-primary/30 transition-colors mb-8">
                <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-8 h-8 text-gray-300 group-hover:text-primary transition-colors" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Build your adventure</h3>
                <p className="text-gray-500 max-w-xs mx-auto mb-8">
                  Your itinerary is empty. Use the AI generator or add your first activity manually below.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Button onClick={() => setIsAIGeneratorOpen(true)} className="w-full sm:w-auto px-8">
                    Generate with AI
                  </Button>
                </div>
              </div>
            )}

            {days.map((day, index) => {
              const dayActivities = activities.filter(a => a.day_id === day.id);
              return (
                <DayAccordion
                  key={day.id}
                  day={day}
                  isFirst={index === 0}
                  activities={dayActivities}
                  onRefresh={fetchData}
                  onActivityClick={(activity) => {
                    setSelectedActivity(activity);
                    setIsDrawerOpen(true);
                  }}
                />
              );
            })}
            {days.length === 0 && (
              <div className="text-center py-20 bg-white border border-gray-200 rounded-xl shadow-sm">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-gray-900">No Days Found</h3>
                <p className="text-gray-500 max-w-sm mx-auto mt-2">
                  This trip doesn't have any days generated.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'logistics' && (
          <LogisticsView
            tripId={id!}
            items={logistics}
            onRefresh={fetchData}
            onDelete={handleDeleteLogistics}
          />
        )}

        {activeTab === 'budget' && trip && (
          <BudgetView
            trip={trip}
            items={budgetItems}
            onRefresh={fetchData}
            onUpdateTrip={handleUpdateTrip}
            onDeleteItem={handleDeleteBudgetItem}
            onAddOrUpdateItem={handleAddOrUpdateBudgetItem}
          />
        )}

        {activeTab === 'notes' && (
          <div className="flex flex-col items-center justify-center py-32 bg-white border border-gray-200 rounded-xl shadow-sm text-center">
            <h3 className="text-xl font-bold text-gray-400 capitalize mb-2">{activeTab}</h3>
            <p className="text-gray-400">Coming soon.</p>
          </div>
        )}
      </div>

      <ActivityDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activity={selectedActivity}
        tripDestination={trip.destination}
        onUpdate={fetchData}
        onDelete={handleDeleteActivity}
      />

      <AIGeneratorModal
        isOpen={isAIGeneratorOpen}
        onClose={() => setIsAIGeneratorOpen(false)}
        tripId={trip.id}
        destination={trip.destination}
        startDate={trip.start_date}
        endDate={trip.end_date}
        daysCount={days.length}
        onAccept={handleAcceptItinerary}
      />

      <AITripAssistant
        trip={trip}
        days={days}
        activities={activities}
      />

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        isPublic={trip.is_public || false}
        publicToken={trip.public_token}
        onTogglePublic={handleTogglePublic}
      />
    </div>
  );
};
