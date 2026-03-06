import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogPanel, DialogBackdrop, Transition, TransitionChild } from '@headlessui/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X,
    Clock,
    ExternalLink,
    Trash2,
    Sparkles,
    Check,
    Utensils,
    Palmtree,
    Landmark,
    ShoppingBag,
    Plane,
    Train,
    Wind,
    Coffee
} from 'lucide-react';
import debounce from 'lodash.debounce';
import { supabase } from '../lib/supabase';
import { getActivityTips } from '../utils/api';
import { useToast } from '../hooks/useToast';
import { Button } from './Button';
import type { Database } from '../lib/database.types';

type Activity = Database['public']['Tables']['activities']['Row'];
type CategoryType = Activity['category'];

interface ActivityDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    activity: Activity | null;
    tripDestination: string;
    onUpdate: () => void;
    onDelete: (id: string) => void;
}

const categories: { type: CategoryType; icon: any; label: string }[] = [
    { type: 'food', icon: Utensils, label: 'Food' },
    { type: 'sightseeing', icon: Landmark, label: 'Culture' },
    { type: 'activity', icon: Palmtree, label: 'Adventure' },
    { type: 'shopping', icon: ShoppingBag, label: 'Shopping' },
    { type: 'flight', icon: Plane, label: 'Flight' },
    { type: 'train', icon: Train, label: 'Train' },
    { type: 'transit', icon: Wind, label: 'Transport' },
    { type: 'general', icon: Coffee, label: 'Rest' },
];

export const ActivityDrawer: React.FC<ActivityDrawerProps> = ({
    isOpen,
    onClose,
    activity,
    tripDestination,
    onUpdate,
    onDelete
}) => {
    const { addToast } = useToast();
    const [formData, setFormData] = useState<Partial<Activity>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [aiTips, setAiTips] = useState<string[]>([]);
    const [isLoadingTips, setIsLoadingTips] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Sync state with activity prop
    useEffect(() => {
        if (activity) {
            setFormData(activity);
            setAiTips([]); // Reset tips when switching activity
        }
    }, [activity]);

    // Debounced Auto-save
    const debouncedSave = useCallback(
        debounce(async (data: Partial<Activity>) => {
            if (!activity) return;

            setIsSaving(true);
            const { error } = await (supabase as any)
                .from('activities')
                .update(data)
                .eq('id', activity.id);

            setIsSaving(false);

            if (error) {
                addToast('Auto-save failed', 'error');
            } else {
                onUpdate();
            }
        }, 1000),
        [activity, onUpdate, addToast]
    );

    const handleFieldChange = (field: keyof Activity, value: any) => {
        const updated = { ...formData, [field]: value };
        setFormData(updated);
        debouncedSave(updated);
    };

    const handleGetAiTips = async () => {
        if (!formData.title) return;

        setIsLoadingTips(true);
        const tips = await getActivityTips(formData.title, tripDestination);
        setAiTips(tips);
        setIsLoadingTips(false);
    };

    const generateMapsUrl = () => {
        if (!formData.address && !formData.location) return null;
        const query = encodeURIComponent(`${formData.location || ''} ${formData.address || ''}`);
        return `https://www.google.com/maps/search/?api=1&query=${query}`;
    };

    if (!activity) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <Dialog
                    static
                    open={isOpen}
                    onClose={onClose}
                    className="relative z-50"
                >
                    <Transition show={isOpen}>
                        <TransitionChild
                            as={motion.div}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <DialogBackdrop className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
                        </TransitionChild>

                        <div className="fixed inset-0 overflow-hidden">
                            <div className="absolute inset-0 overflow-hidden">
                                <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
                                    <TransitionChild
                                        as={motion.div}
                                        initial={{ x: '100%' }}
                                        animate={{ x: 0 }}
                                        exit={{ x: '100%' }}
                                        transition={{ type: 'spring', damping: 25, stiffness: 200 } as any}
                                    >
                                        <DialogPanel className="pointer-events-auto w-screen max-w-md bg-white shadow-2xl flex flex-col h-full">
                                            <div className="sr-only">
                                                <h2>Activity Details</h2>
                                            </div>
                                            {/* Header */}
                                            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    {isSaving ? (
                                                        <span className="text-xs text-gray-400 animate-pulse">Saving changes...</span>
                                                    ) : (
                                                        <span className="flex items-center text-xs text-green-500 font-medium whitespace-nowrap">
                                                            <Check className="w-3 h-3 mr-1" />
                                                            Saved
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    onClick={onClose}
                                                    className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                                                >
                                                    <X className="w-5 h-5" />
                                                </button>
                                            </div>

                                            {/* Scrollable Content */}
                                            <div className="flex-grow overflow-y-auto px-6 py-8 hide-scrollbar">

                                                {/* Title (Inline Edit) */}
                                                <div className="mb-8">
                                                    <input
                                                        type="text"
                                                        value={formData.title || ''}
                                                        onChange={(e) => handleFieldChange('title', e.target.value)}
                                                        className="w-full text-2xl font-black text-gray-900 border-none p-0 focus:ring-0 placeholder-gray-300"
                                                        placeholder="Activity Name"
                                                    />
                                                </div>

                                                {/* Category Grid */}
                                                <div className="mb-8">
                                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Category</label>
                                                    <div className="grid grid-cols-4 gap-3">
                                                        {categories.map((cat) => (
                                                            <button
                                                                key={cat.type}
                                                                onClick={() => handleFieldChange('category', cat.type)}
                                                                className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${formData.category === cat.type
                                                                    ? 'border-primary bg-primary/5 text-primary'
                                                                    : 'border-gray-100 hover:border-gray-200 text-gray-400'
                                                                    }`}
                                                            >
                                                                <cat.icon className="w-5 h-5 mb-2" />
                                                                <span className="text-[10px] font-bold">{cat.label}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Time & Location */}
                                                <div className="grid grid-cols-2 gap-6 mb-8">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Start Time</label>
                                                        <div className="relative">
                                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                            <input
                                                                type="time"
                                                                value={formData.start_time?.substring(0, 5) || ''}
                                                                onChange={(e) => handleFieldChange('start_time', e.target.value + ':00')}
                                                                className="w-full pl-10 pr-3 py-2 bg-gray-50 border-none rounded-lg text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">End Time</label>
                                                        <div className="relative">
                                                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                                                            <input
                                                                type="time"
                                                                value={formData.end_time?.substring(0, 5) || ''}
                                                                onChange={(e) => handleFieldChange('end_time', e.target.value + ':00')}
                                                                className="w-full pl-10 pr-3 py-2 bg-gray-50 border-none rounded-lg text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Location Inputs */}
                                                <div className="mb-8">
                                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Location</label>
                                                    <div className="space-y-3">
                                                        <input
                                                            type="text"
                                                            placeholder="Location name (e.g. Louvre Museum)"
                                                            value={formData.location || ''}
                                                            onChange={(e) => handleFieldChange('location', e.target.value)}
                                                            className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                        />
                                                        <div className="relative">
                                                            <input
                                                                type="text"
                                                                placeholder="Full address..."
                                                                value={formData.address || ''}
                                                                onChange={(e) => handleFieldChange('address', e.target.value)}
                                                                className="w-full pl-4 pr-12 py-3 bg-gray-50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                            />
                                                            {generateMapsUrl() && (
                                                                <a
                                                                    href={generateMapsUrl()!}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                                                >
                                                                    <ExternalLink className="w-4 h-4" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Priority & Status */}
                                                <div className="grid grid-cols-2 gap-6 mb-8">
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Priority</label>
                                                        <select
                                                            value={formData.priority || 'medium'}
                                                            onChange={(e) => handleFieldChange('priority', e.target.value)}
                                                            className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                        >
                                                            <option value="high">Must-do</option>
                                                            <option value="medium">Nice-to-have</option>
                                                            <option value="low">Optional</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Status</label>
                                                        <select
                                                            value={formData.status || 'planned'}
                                                            onChange={(e) => handleFieldChange('status', e.target.value)}
                                                            className="w-full px-4 py-2 bg-gray-50 border-none rounded-lg text-sm font-medium focus:ring-2 focus:ring-primary/20"
                                                        >
                                                            <option value="planned">Tentative</option>
                                                            <option value="confirmed">Confirmed</option>
                                                            <option value="completed">Completed</option>
                                                            <option value="cancelled">Cancelled</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                {/* AI Tips Section */}
                                                <div className="mb-8">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">Insider Tips</label>
                                                        <button
                                                            onClick={handleGetAiTips}
                                                            disabled={isLoadingTips || !formData.title}
                                                            className="text-[10px] font-black uppercase text-primary flex items-center gap-1 hover:opacity-80 disabled:opacity-30"
                                                        >
                                                            <Sparkles className="w-3 h-3" />
                                                            {isLoadingTips ? 'Generating...' : 'Get AI Tip'}
                                                        </button>
                                                    </div>

                                                    <div className="space-y-3">
                                                        {aiTips.map((tip, idx) => (
                                                            <motion.div
                                                                initial={{ opacity: 0, y: 10 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                key={idx}
                                                                className="p-3 bg-primary/5 border border-primary/10 rounded-xl text-xs text-gray-700 font-medium leading-relaxed"
                                                            >
                                                                {tip}
                                                            </motion.div>
                                                        ))}
                                                        {aiTips.length === 0 && !isLoadingTips && (
                                                            <div className="text-center py-6 border-2 border-dashed border-gray-100 rounded-xl">
                                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider italic">Get AI suggestions for this activity</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Notes */}
                                                <div className="mb-8">
                                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Notes</label>
                                                    <textarea
                                                        value={formData.notes || ''}
                                                        onChange={(e) => handleFieldChange('notes', e.target.value)}
                                                        className="w-full px-4 py-4 bg-gray-50 border-none rounded-xl text-sm text-gray-600 focus:ring-2 focus:ring-primary/20 min-h-[120px]"
                                                        placeholder="Add any specific reminders, booking IDs or notes..."
                                                    />
                                                </div>

                                            </div>

                                            {/* Footer Actions */}
                                            <div className="px-6 py-6 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                                                {showDeleteConfirm ? (
                                                    <div className="flex items-center gap-3 w-full">
                                                        <p className="text-xs font-bold text-red-600 flex-grow">Are you sure?</p>
                                                        <Button variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
                                                        <Button variant="danger" size="sm" onClick={() => {
                                                            onDelete(activity.id);
                                                            onClose();
                                                        }}>Confirm</Button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setShowDeleteConfirm(true)}
                                                        className="flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-600 uppercase tracking-wider transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                        Delete Activity
                                                    </button>
                                                )}
                                            </div>

                                        </DialogPanel>
                                    </TransitionChild>
                                </div>
                            </div>
                        </div>
                    </Transition>
                </Dialog>
            )}
        </AnimatePresence>
    );
};
