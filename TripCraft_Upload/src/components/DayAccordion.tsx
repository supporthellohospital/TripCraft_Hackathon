import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { ChevronDown, ChevronRight, Plus, GripVertical } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { supabase } from '../lib/supabase';
import { ActivityCard } from './ActivityCard';
import { AddActivityForm } from './AddActivityForm';
import { useToast } from '../hooks/useToast';
import type { Database } from '../lib/database.types';

type Day = Database['public']['Tables']['days']['Row'];
type Activity = Database['public']['Tables']['activities']['Row'];

interface DayAccordionProps {
    day: Day;
    isFirst: boolean;
    activities: Activity[];
    onRefresh: () => void;
    onActivityClick: (activity: Activity) => void;
}

// Wrapper to make ActivityCard draggable
const SortableActivity: React.FC<{ activity: Activity; onClick: () => void }> = ({ activity, onClick }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: activity.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div ref={setNodeRef} style={style} className="flex items-stretch gap-2 my-2 bg-white rounded-lg">
            <div
                {...attributes}
                {...listeners}
                className="w-8 flex items-center justify-center cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 rounded-l-lg hover:bg-gray-50 flex-shrink-0"
            >
                <GripVertical className="w-5 h-5" />
            </div>
            <div className="flex-grow min-w-0 pointer-events-auto">
                <ActivityCard activity={activity} onClick={onClick} />
            </div>
        </div>
    );
};

export const DayAccordion: React.FC<DayAccordionProps> = ({ day, isFirst, activities, onRefresh, onActivityClick }) => {
    const { addToast } = useToast();
    const [isExpanded, setIsExpanded] = useState(isFirst);
    const [showAddForm, setShowAddForm] = useState(false);
    const [localActivities, setLocalActivities] = useState<Activity[]>(activities);

    // Notes state for debounced saving
    const [notes, setNotes] = useState(day.notes || '');
    const [isSavingNotes, setIsSavingNotes] = useState(false);

    // Sync local activities when props change
    useEffect(() => {
        // Sort by order_index primarily
        const sorted = [...activities].sort((a, b) => {
            // If order_index is present, use it
            if (typeof a.order_index === 'number' && typeof b.order_index === 'number') {
                return a.order_index - b.order_index;
            }
            return 0;
        });
        setLocalActivities(sorted);
    }, [activities]);

    const handleNotesBlur = async () => {
        if (notes === day.notes) return;

        setIsSavingNotes(true);
        const { error } = await (supabase as any)
            .from('days')
            .update({ notes })
            .eq('id', day.id);

        setIsSavingNotes(false);

        if (error) {
            addToast('Failed to save day notes', 'error');
        }
    };

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = localActivities.findIndex(act => act.id === active.id);
            const newIndex = localActivities.findIndex(act => act.id === over.id);

            const newOrder = arrayMove(localActivities, oldIndex, newIndex);

            // Update local state for immediate feedback
            setLocalActivities(newOrder);

            // Calculate bulk update payloads
            const updates = newOrder.map((act, index) => ({
                id: act.id,
                order_index: index,
                // include required primary key or filter info
                trip_id: act.trip_id,
                day_id: act.day_id
            }));

            // Fire Supabase async update (upserting via bulk update or running a loop)
            // Supabase `upsert` handles bulk updates if you pass the primary key
            try {
                for (const update of updates) {
                    await (supabase as any).from('activities').update({ order_index: update.order_index }).eq('id', update.id);
                }
            } catch (err) {
                addToast("Failed to reorder activities", "error");
                onRefresh(); // Revert to source of truth
            }
        }
    };

    const formattedDate = () => {
        try {
            const date = parseISO(day.date);
            return format(date, 'EEEE, MMM d');
        } catch {
            return day.date;
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-4">
            <div
                className="px-6 py-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-3">
                    {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                    <h3 className="text-lg font-bold text-gray-900">
                        Day {day.day_number} <span className="text-gray-400 font-normal mx-2">—</span> {formattedDate()}
                    </h3>
                </div>
                <div className="text-sm font-medium text-gray-500">
                    {localActivities.length} activities
                </div>
            </div>

            {isExpanded && (
                <div className="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/50">

                    {/* Inline Editable Notes */}
                    <div className="mb-6 mt-2 relative">
                        <textarea
                            className="w-full text-sm text-gray-600 bg-transparent border-none resize-none focus:ring-0 p-0 placeholder-gray-400"
                            placeholder="Add notes for this day (e.g., Use IC card for transit today)..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            onBlur={handleNotesBlur}
                            rows={1}
                        />
                        {isSavingNotes && <span className="absolute right-0 top-0 text-[10px] text-gray-400">Saving...</span>}
                    </div>

                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={localActivities.map(a => a.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="space-y-1 mb-4">
                                {localActivities.map(activity => (
                                    <SortableActivity
                                        key={activity.id}
                                        activity={activity}
                                        onClick={() => onActivityClick(activity)}
                                    />
                                ))}

                                {localActivities.length === 0 && !showAddForm && (
                                    <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-lg">
                                        No activities planned for this day yet.
                                    </div>
                                )}
                            </div>
                        </SortableContext>
                    </DndContext>

                    <AnimatePresence mode="wait">
                        {showAddForm ? (
                            <motion.div
                                key="add-form"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                            >
                                <AddActivityForm
                                    tripId={day.trip_id}
                                    dayId={day.id}
                                    orderIndex={localActivities.length}
                                    onCancel={() => setShowAddForm(false)}
                                    onSuccess={() => {
                                        setShowAddForm(false);
                                        onRefresh();
                                    }}
                                />
                            </motion.div>
                        ) : (
                            <motion.button
                                key="add-button"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setShowAddForm(true)}
                                className="w-full py-4 flex items-center justify-center gap-2 text-sm font-black text-gray-500 hover:text-primary border-2 border-dashed border-gray-200 hover:border-primary/30 rounded-2xl hover:bg-primary/5 transition-all hover-lift active:scale-[0.98]"
                            >
                                <Plus className="w-5 h-5" />
                                Add Activity
                            </motion.button>
                        )}
                    </AnimatePresence>

                </div>
            )}
        </div>
    );
};
