import React from 'react';
import { MapPin, MoreVertical, Clock, CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];

interface ActivityCardProps {
    activity: Activity;
    onClick?: () => void;
    onEdit?: (activity: Activity) => void;
    onDelete?: (id: string) => void;
}

const categoryColors: Record<string, string> = {
    general: 'bg-gray-400',
    flight: 'bg-blue-500',
    train: 'bg-blue-400',
    transit: 'bg-blue-300',
    lodging: 'bg-indigo-500',
    food: 'bg-orange-500',
    sightseeing: 'bg-emerald-500',
    activity: 'bg-teal-500',
};

const statusIcons = {
    planned: <CircleDashed className="w-4 h-4 text-gray-400" />,
    confirmed: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    completed: <CheckCircle2 className="w-4 h-4 text-gray-400" />,
    cancelled: <XCircle className="w-4 h-4 text-red-500" />
};

export const ActivityCard: React.FC<ActivityCardProps> = ({ activity, onClick, onEdit }) => {
    const accentColor = categoryColors[activity.category] || categoryColors.general;
    const formatTime = (time: string | null) => {
        if (!time) return '';
        return time.substring(0, 5); // Format HH:MM:SS to HH:MM
    };

    const timeDisplay = activity.start_time
        ? `${formatTime(activity.start_time)}${activity.end_time ? ` - ${formatTime(activity.end_time)}` : ''}`
        : 'Time pending';

    return (
        <div
            onClick={onClick}
            className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden flex hover-lift relative group cursor-pointer"
        >
            {/* Left Color Accent Bar */}
            <div className={`w-2 flex-shrink-0 ${accentColor}`} />

            <div className="p-4 flex-grow flex items-start gap-4">
                {/* Time Column */}
                <div className="w-20 flex-shrink-0 flex flex-col items-start gap-1">
                    <div className="flex items-center text-xs font-semibold text-gray-600">
                        <Clock className="w-3 h-3 mr-1" />
                        <span>{timeDisplay}</span>
                    </div>
                </div>

                {/* Content Column */}
                <div className="flex-grow min-w-0">
                    <div className="flex items-start justify-between mb-1">
                        <h4 className="text-base font-bold text-gray-900 truncate pr-4">{activity.title}</h4>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {statusIcons[activity.status as keyof typeof statusIcons] || statusIcons.planned}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold text-gray-600 bg-gray-100 uppercase tracking-wide">
                            {activity.category}
                        </span>
                        {activity.location && (
                            <div className="flex items-center text-xs text-secondary truncate">
                                <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
                                <span className="truncate">{activity.location}</span>
                            </div>
                        )}
                    </div>

                    {activity.notes && (
                        <p className="text-xs text-gray-500 line-clamp-2 mt-2">{activity.notes}</p>
                    )}
                </div>

                {/* Actions - visible on hover */}
                <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex">
                    <button
                        onClick={() => onEdit?.(activity)}
                        className="p-1.5 text-gray-400 hover:text-primary rounded hover:bg-gray-100"
                    >
                        <MoreVertical className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};
