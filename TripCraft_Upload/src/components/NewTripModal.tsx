import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { eachDayOfInterval, parseISO, isBefore, isSameDay } from 'date-fns';
import { Button, Card } from './index';
import { useAuth, useToast } from '../hooks';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type TripInsert = Database['public']['Tables']['trips']['Insert'];
type DayInsert = Database['public']['Tables']['days']['Insert'];

interface NewTripModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const NewTripModal: React.FC<NewTripModalProps> = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const { session } = useAuth();
    const { addToast } = useToast();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        destination: '',
        startDate: '',
        endDate: '',
        companions: '',
        coverImage: '',
    });

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!session?.user) return;

        const start = parseISO(formData.startDate);
        const end = parseISO(formData.endDate);

        if (isBefore(end, start) && !isSameDay(start, end)) {
            addToast('End date must be after or equal to the start date.', 'error');
            return;
        }

        setLoading(true);

        try {
            // 1. Insert Trip
            const newTrip: TripInsert = {
                user_id: session.user.id,
                title: formData.title,
                destination: formData.destination,
                start_date: formData.startDate,
                end_date: formData.endDate,
                cover_image: formData.coverImage || null,
                status: 'planning',
            };

            const { data: trip, error: tripError } = await supabase
                .from('trips')
                .insert(newTrip as any)
                .select()
                .single();

            if (tripError) throw tripError;

            // 2. Auto-generate day rows
            const days = eachDayOfInterval({ start, end });
            const dayInserts: DayInsert[] = days.map((date, index) => ({
                trip_id: (trip as any).id,
                day_number: index + 1,
                date: date.toISOString().split('T')[0],
            }));

            const { error: daysError } = await supabase.from('days').insert(dayInserts as any);

            if (daysError) throw daysError;

            addToast('Trip created! Start planning.', 'success');
            onClose();
            navigate(`/trip/${(trip as any).id}`);
        } catch (error) {
            console.error('Error creating trip:', error);
            addToast('Failed to create trip. Please try again.', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
            <Card className="w-full max-w-lg p-6 relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
                >
                    <X className="w-6 h-6" />
                </button>

                <h2 className="text-2xl font-bold text-gray-800 mb-6">Create New Trip</h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Trip Name *
                        </label>
                        <input
                            type="text"
                            name="title"
                            required
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="My Tokyo Adventure"
                            autoComplete="off"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Destination *
                        </label>
                        <input
                            type="text"
                            name="destination"
                            required
                            value={formData.destination}
                            onChange={handleChange}
                            placeholder="Tokyo, Japan"
                            autoComplete="off"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Start Date *
                            </label>
                            <input
                                type="date"
                                name="startDate"
                                required
                                value={formData.startDate}
                                onChange={handleChange}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                End Date *
                            </label>
                            <input
                                type="date"
                                name="endDate"
                                required
                                value={formData.endDate}
                                onChange={handleChange}
                                min={formData.startDate}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Travel Companions
                        </label>
                        <input
                            type="text"
                            name="companions"
                            value={formData.companions}
                            onChange={handleChange}
                            placeholder="Add names..."
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Trip Cover URL
                        </label>
                        <input
                            type="url"
                            name="coverImage"
                            value={formData.coverImage}
                            onChange={handleChange}
                            placeholder="https://example.com/image.jpg"
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cta focus:border-transparent"
                        />
                    </div>

                    <div className="flex justify-end gap-3 mt-8">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" loading={loading}>
                            Create Trip
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};
