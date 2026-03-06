import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Activity } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { Database } from '../lib/database.types';

type Trip = Database['public']['Tables']['trips']['Row'];

interface TripCardProps {
    trip: Trip;
    activityCount: number;
}

export const TripCard: React.FC<TripCardProps> = ({ trip, activityCount }) => {
    const navigate = useNavigate();

    const formatDateRange = (start: string, end: string) => {
        try {
            const startDate = parseISO(start);
            const endDate = parseISO(end);
            return `${format(startDate, 'MMM d')} – ${format(endDate, 'MMM d, yyyy')}`;
        } catch {
            return 'Invalid dates';
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'planning':
                return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'finalized':
                return 'bg-green-100 text-green-800 border-green-200';
            case 'archived':
                return 'bg-gray-100 text-gray-800 border-gray-200';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    return (
        <div
            onClick={() => navigate(`/trip/${trip.id}`)}
            className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer flex flex-col h-full"
        >
            <div className="h-48 w-full relative">
                {trip.cover_image ? (
                    <img
                        src={trip.cover_image}
                        alt={trip.title}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary to-accent opacity-90" />
                )}
                <div className="absolute top-4 right-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize border ${getStatusColor(trip.status)}`}>
                        {trip.status}
                    </span>
                </div>
            </div>

            <div className="p-5 flex flex-col flex-grow">
                <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-1">{trip.title}</h3>

                <div className="flex items-center text-gray-600 mb-2">
                    <MapPin className="w-4 h-4 mr-2 flex-shrink-0 text-cta" />
                    <span className="text-sm line-clamp-1">{trip.destination}</span>
                </div>

                <div className="flex items-center text-gray-600 mb-4">
                    <Calendar className="w-4 h-4 mr-2 flex-shrink-0 text-primary" />
                    <span className="text-sm">{formatDateRange(trip.start_date, trip.end_date)}</span>
                </div>

                <div className="mt-auto pt-4 border-t border-gray-100 flex items-center text-gray-500">
                    <Activity className="w-4 h-4 mr-2 flex-shrink-0" />
                    <span className="text-sm font-medium">{activityCount} activities</span>
                </div>
            </div>
        </div>
    );
};
