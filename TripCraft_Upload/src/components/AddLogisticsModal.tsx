import React, { useState, useEffect } from 'react';
import { Dialog, DialogBackdrop, Transition, TransitionChild } from '@headlessui/react';
import { motion } from 'framer-motion';
import { X, Plane, Hotel, Ticket } from 'lucide-react';
import { Button } from './Button';
import { useToast } from '../hooks/useToast';
import { supabase } from '../lib/supabase';

interface AddLogisticsModalProps {
    isOpen: boolean;
    onClose: () => void;
    tripId: string;
    onSuccess: () => void;
    editItem?: any;
}

type LogisticsType = 'flight' | 'hotel' | 'reservation';

export const AddLogisticsModal: React.FC<AddLogisticsModalProps> = ({
    isOpen,
    onClose,
    tripId,
    onSuccess,
    editItem
}) => {
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [type, setType] = useState<LogisticsType>('flight');

    const [formData, setFormData] = useState({
        title: '',
        confirmation_code: '',
        date_time: '',
        notes: '',
        // Detailed fields in JSON
        from: '',
        to: '',
        arrival_date_time: '',
        address: '',
        check_out_date_time: '',
        room_type: '',
        reservation_type: 'Restaurant',
        party_size: '2',
        status: 'pending'
    });

    useEffect(() => {
        if (editItem) {
            setType(editItem.type);
            setFormData({
                title: editItem.title || '',
                confirmation_code: editItem.confirmation_code || '',
                date_time: editItem.date_time ? editItem.date_time.slice(0, 16) : '',
                notes: editItem.notes || '',
                from: editItem.details_json?.from || '',
                to: editItem.details_json?.to || '',
                arrival_date_time: editItem.details_json?.arrival_date_time ? editItem.details_json.arrival_date_time.slice(0, 16) : '',
                address: editItem.details_json?.address || '',
                check_out_date_time: editItem.details_json?.check_out_date_time ? editItem.details_json.check_out_date_time.slice(0, 16) : '',
                room_type: editItem.details_json?.room_type || '',
                reservation_type: editItem.details_json?.reservation_type || 'Restaurant',
                party_size: editItem.details_json?.party_size?.toString() || '2',
                status: editItem.details_json?.status || 'pending'
            });
        } else {
            // Reset for new item
            setFormData({
                title: '',
                confirmation_code: '',
                date_time: '',
                notes: '',
                from: '',
                to: '',
                arrival_date_time: '',
                address: '',
                check_out_date_time: '',
                room_type: '',
                reservation_type: 'Restaurant',
                party_size: '2',
                status: 'pending'
            });
        }
    }, [editItem, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title) {
            addToast('Please enter a title', 'error');
            return;
        }

        setLoading(true);

        try {
            const details_json: any = { status: formData.status };

            if (type === 'flight') {
                details_json.from = formData.from;
                details_json.to = formData.to;
                details_json.arrival_date_time = formData.arrival_date_time;
            } else if (type === 'hotel') {
                details_json.address = formData.address;
                details_json.check_out_date_time = formData.check_out_date_time;
                details_json.room_type = formData.room_type;
            } else if (type === 'reservation') {
                details_json.reservation_type = formData.reservation_type;
                details_json.party_size = parseInt(formData.party_size);
            }

            const payload = {
                trip_id: tripId,
                type,
                title: formData.title,
                date_time: formData.date_time || null,
                confirmation_code: formData.confirmation_code || null,
                notes: formData.notes || null,
                details_json
            };

            if (editItem) {
                const { error } = await (supabase as any)
                    .from('logistics')
                    .update(payload)
                    .eq('id', editItem.id);
                if (error) throw error;
                addToast('Logistics updated successfully', 'success');
            } else {
                const { error } = await (supabase as any)
                    .from('logistics')
                    .insert(payload);
                if (error) throw error;
                addToast('Logistics added successfully', 'success');
            }

            onSuccess();
            onClose();
        } catch (error: any) {
            addToast(error.message, 'error');
        } finally {
            setLoading(false);
        }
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
                        className="w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden"
                    >
                        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h2 className="text-xl font-black text-gray-900">
                                {editItem ? 'Edit' : 'Add'} Logistics
                            </h2>
                            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto hide-scrollbar">
                            {!editItem && (
                                <div className="grid grid-cols-3 gap-3">
                                    {(['flight', 'hotel', 'reservation'] as LogisticsType[]).map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setType(t)}
                                            className={`py-3 px-4 rounded-xl text-xs font-bold border-2 flex flex-col items-center gap-2 transition-all ${type === t
                                                ? 'border-primary bg-primary/5 text-primary'
                                                : 'border-gray-100 hover:border-gray-200 text-gray-400'
                                                }`}
                                        >
                                            {t === 'flight' && <Plane className="w-5 h-5" />}
                                            {t === 'hotel' && <Hotel className="w-5 h-5" />}
                                            {t === 'reservation' && <Ticket className="w-5 h-5" />}
                                            {t.charAt(0).toUpperCase() + t.slice(1)}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Title / Name *</label>
                                    <input
                                        type="text"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleChange}
                                        placeholder={type === 'flight' ? 'Airline + Flight No' : type === 'hotel' ? 'Hotel Name' : 'Venue Name'}
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                        required
                                    />
                                </div>

                                {type === 'flight' && (
                                    <>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">From</label>
                                            <input
                                                type="text"
                                                name="from"
                                                value={formData.from}
                                                onChange={handleChange}
                                                placeholder="e.g. DEL"
                                                className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">To</label>
                                            <input
                                                type="text"
                                                name="to"
                                                value={formData.to}
                                                onChange={handleChange}
                                                placeholder="e.g. NRT"
                                                className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                            />
                                        </div>
                                    </>
                                )}

                                {type === 'hotel' && (
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Address</label>
                                        <input
                                            type="text"
                                            name="address"
                                            value={formData.address}
                                            onChange={handleChange}
                                            placeholder="Street address"
                                            className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                )}

                                {type === 'reservation' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Type</label>
                                        <select
                                            name="reservation_type"
                                            value={formData.reservation_type}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                        >
                                            <option value="Restaurant">Restaurant</option>
                                            <option value="Museum">Museum</option>
                                            <option value="Tour">Tour</option>
                                            <option value="Show">Show</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                                        {type === 'flight' ? 'Departure Time' : type === 'hotel' ? 'Check-in Date' : 'Date & Time'}
                                    </label>
                                    <input
                                        type="datetime-local"
                                        name="date_time"
                                        value={formData.date_time}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>

                                {type === 'flight' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Arrival Time</label>
                                        <input
                                            type="datetime-local"
                                            name="arrival_date_time"
                                            value={formData.arrival_date_time}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                )}

                                {type === 'hotel' && (
                                    <>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Check-out Date</label>
                                            <input
                                                type="datetime-local"
                                                name="check_out_date_time"
                                                value={formData.check_out_date_time}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Room Type</label>
                                            <input
                                                type="text"
                                                name="room_type"
                                                value={formData.room_type}
                                                onChange={handleChange}
                                                placeholder="e.g. Deluxe Suite"
                                                className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                            />
                                        </div>
                                    </>
                                )}

                                {type === 'reservation' && (
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Party Size</label>
                                        <input
                                            type="number"
                                            name="party_size"
                                            value={formData.party_size}
                                            onChange={handleChange}
                                            min="1"
                                            className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Confirmation Code</label>
                                    <input
                                        type="text"
                                        name="confirmation_code"
                                        value={formData.confirmation_code}
                                        onChange={handleChange}
                                        placeholder="Reference number"
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Status</label>
                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20"
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="confirmed">Confirmed</option>
                                    </select>
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Notes</label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleChange}
                                        placeholder="Terminal, Gate, Special Requests..."
                                        className="w-full px-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary/20 min-h-[80px]"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                                <Button type="button" variant="outline" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button type="submit" loading={loading} className="px-8">
                                    {editItem ? 'Update' : 'Add'} To Logistics
                                </Button>
                            </div>
                        </form>
                    </TransitionChild>
                </div>
            </Dialog>
        </Transition>
    );
};
