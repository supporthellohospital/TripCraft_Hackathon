import React, { useState, useEffect } from 'react';
import { Dialog, DialogBackdrop, Transition, TransitionChild } from '@headlessui/react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Check, RefreshCw, ChevronRight, MapPin } from 'lucide-react';
import { Button } from './Button';
import { generateAITripItinerary } from '../utils/api';
import { useToast } from '../hooks/useToast';

interface AIGeneratorModalProps {
    isOpen: boolean;
    onClose: () => void;
    tripId: string;
    destination: string;
    startDate: string;
    endDate: string;
    daysCount: number;
    onAccept: (activities: any[]) => Promise<void>;
}

type Step = 'preferences' | 'generating' | 'preview';

const travelStyles = ['Backpacker', 'Budget', 'Mid-range', 'Luxury'];
const paces = ['Relaxed', 'Balanced', 'Packed'];
const interestsList = [
    { label: 'Culture', icon: '🏛️' },
    { label: 'Food', icon: '🍜' },
    { label: 'Nature', icon: '🌲' },
    { label: 'Adventure', icon: '🧗' },
    { label: 'Shopping', icon: '🛍️' },
    { label: 'History', icon: '🏰' },
    { label: 'Nightlife', icon: '🍸' },
    { label: 'Family', icon: '👨‍👩‍👧‍👦' },
];

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
    isOpen,
    onClose,
    destination,
    startDate,
    endDate,
    daysCount,
    onAccept
}) => {
    const { addToast } = useToast();
    const [step, setStep] = useState<Step>('preferences');
    const [preferences, setPreferences] = useState({
        style: 'Mid-range',
        pace: 'Balanced',
        interests: [] as string[],
        specialNeeds: ''
    });

    const [loadingMessage, setLoadingMessage] = useState('Researching destination...');
    const [generatedItinerary, setGeneratedItinerary] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);

    const loadingMessages = [
        'Researching ' + destination + '...',
        'Crafting your day-by-day plan...',
        'Adding local details and tips...',
        'Almost ready!',
    ];

    useEffect(() => {
        if (step === 'generating') {
            let msgIndex = 0;
            const interval = setInterval(() => {
                msgIndex++;
                if (msgIndex < loadingMessages.length) {
                    setLoadingMessage(loadingMessages[msgIndex]);
                } else {
                    clearInterval(interval);
                }
            }, 2000);
            return () => clearInterval(interval);
        }
    }, [step, destination]);

    const handleToggleInterest = (interest: string) => {
        setPreferences(prev => ({
            ...prev,
            interests: prev.interests.includes(interest)
                ? prev.interests.filter(i => i !== interest)
                : [...prev.interests, interest]
        }));
    };

    const handleGenerate = async () => {
        setStep('generating');

        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('TIMEOUT')), 30000);
        });

        try {
            const data = await Promise.race([
                generateAITripItinerary({
                    destination,
                    startDate,
                    endDate,
                    days: daysCount,
                    style: preferences.style,
                    pace: preferences.pace,
                    interests: preferences.interests,
                    specialNeeds: preferences.specialNeeds
                }),
                timeoutPromise
            ]) as any;

            setGeneratedItinerary(data);
            setStep('preview');
        } catch (error: any) {
            if (error.message === 'TIMEOUT') {
                addToast('AI is taking longer than usual. Try again or plan manually.', 'error');
            } else {
                addToast('AI Generation failed. Please try again.', 'error');
            }
            setStep('preferences');
        }
    };

    const handleAccept = async () => {
        if (!generatedItinerary) return;
        setIsSaving(true);
        try {
            // Flatten all activities with their day info for the parent to handle
            const allActivities = generatedItinerary.days.flatMap((day: any) =>
                day.activities.map((act: any) => ({
                    ...act,
                    day_number: day.day_number,
                    date: day.date
                }))
            );
            await onAccept(allActivities);
            onClose();
        } catch (error) {
            addToast('Failed to save itinerary', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const reset = () => {
        setStep('preferences');
        setGeneratedItinerary(null);
    };

    return (
        <Transition show={isOpen}>
            <Dialog onClose={onClose} className="relative z-50">
                <TransitionChild
                    as={motion.div}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    <DialogBackdrop className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
                </TransitionChild>

                <div className="fixed inset-0 flex items-center justify-center p-4">
                    <TransitionChild
                        as={motion.div}
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
                    >
                        <div className="relative h-[600px] flex flex-col">
                            {/* Header */}
                            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                                <div>
                                    <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
                                        <Sparkles className="w-5 h-5 text-primary" />
                                        AI Trip Designer
                                    </h2>
                                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mt-1">
                                        {destination} • {daysCount} Days
                                    </p>
                                </div>
                                <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="flex-grow overflow-y-auto p-8 hide-scrollbar">
                                <AnimatePresence mode="wait">
                                    {step === 'preferences' && (
                                        <motion.div
                                            key="prefs"
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -20 }}
                                            className="space-y-8"
                                        >
                                            <section>
                                                <label className="block text-sm font-bold text-gray-900 mb-4">Travel Style</label>
                                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                    {travelStyles.map(s => (
                                                        <button
                                                            key={s}
                                                            onClick={() => setPreferences({ ...preferences, style: s })}
                                                            className={`py-3 px-4 rounded-xl text-sm font-bold border-2 transition-all ${preferences.style === s
                                                                ? 'border-primary bg-primary/5 text-primary'
                                                                : 'border-gray-100 hover:border-gray-200 text-gray-500'
                                                                }`}
                                                        >
                                                            {s}
                                                        </button>
                                                    ))}
                                                </div>
                                            </section>

                                            <section>
                                                <label className="block text-sm font-bold text-gray-900 mb-4">Pace</label>
                                                <div className="grid grid-cols-3 gap-3">
                                                    {paces.map(p => (
                                                        <button
                                                            key={p}
                                                            onClick={() => setPreferences({ ...preferences, pace: p })}
                                                            className={`py-3 px-4 rounded-xl text-sm font-bold border-2 transition-all ${preferences.pace === p
                                                                ? 'border-primary bg-primary/5 text-primary'
                                                                : 'border-gray-100 hover:border-gray-200 text-gray-500'
                                                                }`}
                                                        >
                                                            {p}
                                                        </button>
                                                    ))}
                                                </div>
                                            </section>

                                            <section>
                                                <label className="block text-sm font-bold text-gray-900 mb-4">Interests</label>
                                                <div className="flex flex-wrap gap-2">
                                                    {interestsList.map(i => (
                                                        <button
                                                            key={i.label}
                                                            onClick={() => handleToggleInterest(i.label)}
                                                            className={`py-2 px-4 rounded-full text-sm font-bold flex items-center gap-2 border-2 transition-all ${preferences.interests.includes(i.label)
                                                                ? 'border-secondary bg-secondary/5 text-secondary'
                                                                : 'border-gray-100 hover:border-gray-200 text-gray-400'
                                                                }`}
                                                        >
                                                            <span>{i.icon}</span>
                                                            {i.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </section>

                                            <section>
                                                <label className="block text-sm font-bold text-gray-900 mb-2">Special Requirements (Optional)</label>
                                                <textarea
                                                    value={preferences.specialNeeds}
                                                    onChange={e => setPreferences({ ...preferences, specialNeeds: e.target.value })}
                                                    placeholder="e.g., wheelchair accessible, vegan friendly, traveling with a toddler..."
                                                    className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20 min-h-[80px]"
                                                />
                                            </section>
                                        </motion.div>
                                    )}

                                    {step === 'generating' && (
                                        <motion.div
                                            key="gen"
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 1.05 }}
                                            className="h-full flex flex-col items-center justify-center text-center py-20"
                                        >
                                            <div className="relative mb-8">
                                                <div className="w-24 h-24 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                                                <Sparkles className="absolute inset-0 m-auto w-10 h-10 text-primary animate-pulse" />
                                            </div>
                                            <h3 className="text-2xl font-black text-gray-900 mb-2">{loadingMessage}</h3>
                                            <p className="text-gray-500 font-medium">Sit back while we build the perfect trip.</p>
                                        </motion.div>
                                    )}

                                    {step === 'preview' && (
                                        <motion.div
                                            key="preview"
                                            initial="hidden"
                                            animate="visible"
                                            variants={{
                                                hidden: { opacity: 0 },
                                                visible: {
                                                    opacity: 1,
                                                    transition: {
                                                        staggerChildren: 0.2
                                                    }
                                                }
                                            }}
                                            className="space-y-6 pb-10"
                                        >
                                            {generatedItinerary?.days.map((day: any) => (
                                                <motion.div
                                                    key={day.day_number}
                                                    variants={{
                                                        hidden: { opacity: 0, y: 20 },
                                                        visible: { opacity: 1, y: 0 }
                                                    }}
                                                    className="bg-gray-50 rounded-2xl p-6 border border-gray-100"
                                                >
                                                    <div className="flex items-center justify-between mb-4">
                                                        <h4 className="font-black text-gray-900">Day {day.day_number}: {day.theme}</h4>
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{day.activities.length} Activities</span>
                                                    </div>
                                                    <motion.div
                                                        className="space-y-3"
                                                        variants={{
                                                            hidden: { opacity: 0 },
                                                            visible: {
                                                                opacity: 1,
                                                                transition: { staggerChildren: 0.1 }
                                                            }
                                                        }}
                                                    >
                                                        {day.activities.map((act: any, i: number) => (
                                                            <motion.div
                                                                key={i}
                                                                variants={{
                                                                    hidden: { opacity: 0, x: -10 },
                                                                    visible: { opacity: 1, x: 0 }
                                                                }}
                                                                className="flex gap-4 p-3 bg-white rounded-xl shadow-sm border border-gray-100"
                                                            >
                                                                <div className="text-xs font-bold text-gray-400 w-12 flex-shrink-0 pt-1">{act.start_time}</div>
                                                                <div className="flex-grow">
                                                                    <div className="text-sm font-bold text-gray-900">{act.title}</div>
                                                                    <div className="flex items-center gap-2 mt-1">
                                                                        <span className="text-[10px] text-primary font-bold uppercase">{act.category}</span>
                                                                        {act.location && (
                                                                            <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                                                                                <MapPin className="w-2 h-2" />
                                                                                {act.location}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        ))}
                                                    </motion.div>
                                                </motion.div>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Footer */}
                            <div className="px-8 py-6 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
                                {step === 'preferences' && (
                                    <>
                                        <button onClick={onClose} className="text-sm font-bold text-gray-500 hover:text-gray-700">Cancel</button>
                                        <Button size="lg" onClick={handleGenerate} className="px-8 shadow-lg shadow-primary/20">
                                            Start Designing
                                            <ChevronRight className="w-4 h-4 ml-2" />
                                        </Button>
                                    </>
                                )}

                                {step === 'preview' && (
                                    <>
                                        <button
                                            onClick={reset}
                                            className="text-sm font-bold text-gray-500 hover:text-gray-700 flex items-center gap-2"
                                        >
                                            <RefreshCw className="w-4 h-4" />
                                            Regenerate
                                        </button>
                                        <Button
                                            size="lg"
                                            onClick={handleAccept}
                                            loading={isSaving}
                                            className="px-10 shadow-lg shadow-secondary/20 bg-secondary hover:bg-accent"
                                        >
                                            <Check className="w-4 h-4 mr-2" />
                                            Accept Itinerary
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    </TransitionChild>
                </div>
            </Dialog>
        </Transition>
    );
};
