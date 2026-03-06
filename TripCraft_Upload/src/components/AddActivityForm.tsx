import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Button } from './Button';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type { Database } from '../lib/database.types';

type ActivityInsert = Database['public']['Tables']['activities']['Insert'];

interface AddActivityFormProps {
    tripId: string;
    dayId: string;
    orderIndex: number;
    onCancel: () => void;
    onSuccess: () => void;
}

export const AddActivityForm: React.FC<AddActivityFormProps> = ({
    tripId,
    dayId,
    orderIndex,
    onCancel,
    onSuccess
}) => {
    const { session } = useAuth();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        title: '',
        category: 'activity',
        start_time: '',
        end_time: '',
        location: '',
        address: '',
        notes: '',
        priority: 'medium',
        status: 'planned'
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title) {
            addToast('Please enter an activity title.', 'error');
            return;
        }

        setLoading(true);

        // Convert empty time strings to null for time-without-time-zone fields
        const startTimeToSave = formData.start_time ? `${formData.start_time}:00` : null;
        const endTimeToSave = formData.end_time ? `${formData.end_time}:00` : null;

        const newActivity: ActivityInsert = {
            trip_id: tripId,
            day_id: dayId,
            user_id: session?.user.id as string,
            title: formData.title,
            category: formData.category,
            start_time: startTimeToSave,
            end_time: endTimeToSave,
            location: formData.location || null,
            address: formData.address || null,
            notes: formData.notes || null,
            priority: formData.priority as 'low' | 'medium' | 'high',
            status: formData.status as 'planned' | 'completed' | 'cancelled',
            order_index: orderIndex
        };

        // Use explicit generic casting to prevent never[] inference errors 
        const { error } = await (supabase as any).from('activities').insert(newActivity);

        setLoading(false);

        if (error) {
            addToast(error.message, 'error');
        } else {
            addToast('Activity added successfully', 'success');
            onSuccess();
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-3">
            <h4 className="text-sm font-semibold text-gray-800 mb-3 block">New Activity</h4>

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Row 1 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Title *</label>
                        <input
                            type="text"
                            name="title"
                            value={formData.title}
                            onChange={handleChange}
                            placeholder="e.g. Visit Eiffel Tower"
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Category</label>
                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm bg-white"
                        >
                            <option value="flight">Flight</option>
                            <option value="train">Train</option>
                            <option value="transit">Transit</option>
                            <option value="lodging">Lodging</option>
                            <option value="food">Food</option>
                            <option value="sightseeing">Sightseeing</option>
                            <option value="activity">Activity</option>
                            <option value="general">General</option>
                        </select>
                    </div>
                </div>

                {/* Row 2 */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="col-span-1">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Start Time</label>
                        <input
                            type="time"
                            name="start_time"
                            value={formData.start_time}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm"
                        />
                    </div>
                    <div className="col-span-1">
                        <label className="block text-xs font-medium text-gray-700 mb-1">End Time</label>
                        <input
                            type="time"
                            name="end_time"
                            value={formData.end_time}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Location Name</label>
                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="e.g. Champ de Mars"
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm"
                        />
                    </div>
                </div>

                {/* Notes */}
                <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Notes / Address</label>
                    <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleChange}
                        placeholder="Any details to remember..."
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-1 focus:ring-primary focus:border-primary text-sm"
                    />
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button type="submit" size="sm" loading={loading}>
                        Save Activity
                    </Button>
                </div>
            </form>
        </div>
    );
};
