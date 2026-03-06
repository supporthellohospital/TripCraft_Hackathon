import React, { useState } from 'react';
import { MoreVertical, Plane, Hotel, Ticket, Copy, Check, Trash2, Edit2 } from 'lucide-react';
import { Menu, MenuButton, MenuItem, MenuItems, Transition } from '@headlessui/react';
import { format, parseISO } from 'date-fns';
import { useToast } from '../hooks/useToast';

interface LogisticsCardProps {
    item: any;
    onEdit: (item: any) => void;
    onDelete: (id: string) => void;
}

export const LogisticsCard: React.FC<LogisticsCardProps> = ({ item, onEdit, onDelete }) => {
    const { addToast } = useToast();
    const [copied, setCopied] = useState(false);

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        addToast('Confirmation code copied to clipboard', 'success');
        setTimeout(() => setCopied(false), 2000);
    };

    const getIcon = () => {
        switch (item.type) {
            case 'flight': return <Plane className="w-5 h-5 text-blue-500" />;
            case 'hotel': return <Hotel className="w-5 h-5 text-green-500" />;
            case 'reservation': return <Ticket className="w-5 h-5 text-purple-500" />;
            default: return <Ticket className="w-5 h-5 text-gray-500" />;
        }
    };

    const formatDateTime = (dt: string | null) => {
        if (!dt) return 'TBD';
        try {
            return format(parseISO(dt), 'MMM d, h:mm a');
        } catch {
            return dt;
        }
    };

    const status = item.details_json?.status || 'pending';

    return (
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover-lift group cursor-pointer">
            <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center">
                        {getIcon()}
                    </div>
                    <div>
                        <h4 className="font-bold text-gray-900">{item.title}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className={`w-2 h-2 rounded-full ${status === 'confirmed' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`} />
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{status}</span>
                        </div>
                    </div>
                </div>

                <Menu as="div" className="relative">
                    <MenuButton className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-50 transition-colors">
                        <MoreVertical className="w-5 h-5" />
                    </MenuButton>
                    <Transition
                        enter="transition ease-out duration-100"
                        enterFrom="transform opacity-0 scale-95"
                        enterTo="transform opacity-100 scale-100"
                        leave="transition ease-in duration-75"
                        leaveFrom="transform opacity-100 scale-100"
                        leaveTo="transform opacity-0 scale-95"
                    >
                        <MenuItems className="absolute right-0 mt-2 w-40 origin-top-right bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-10 focus:outline-none">
                            <MenuItem>
                                {({ active }) => (
                                    <button
                                        onClick={() => onEdit(item)}
                                        className={`${active ? 'bg-gray-50 text-gray-900' : 'text-gray-600'} flex w-full items-center px-4 py-2 text-sm font-medium gap-2`}
                                    >
                                        <Edit2 className="w-4 h-4" />
                                        Edit
                                    </button>
                                )}
                            </MenuItem>
                            <MenuItem>
                                {({ active }) => (
                                    <button
                                        onClick={() => onDelete(item.id)}
                                        className={`${active ? 'bg-red-50 text-red-600' : 'text-red-500'} flex w-full items-center px-4 py-2 text-sm font-medium gap-2`}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                        Delete
                                    </button>
                                )}
                            </MenuItem>
                        </MenuItems>
                    </Transition>
                </Menu>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5">
                {item.type === 'flight' && (
                    <>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Route</p>
                            <p className="text-sm font-bold text-gray-700">{item.details_json?.from} → {item.details_json?.to}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Departure</p>
                            <p className="text-sm font-bold text-gray-700">{formatDateTime(item.date_time)}</p>
                        </div>
                    </>
                )}

                {item.type === 'hotel' && (
                    <>
                        <div className="col-span-2">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Address</p>
                            <p className="text-sm font-bold text-gray-700 truncate">{item.details_json?.address}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Check-in</p>
                            <p className="text-sm font-bold text-gray-700">{formatDateTime(item.date_time)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Check-out</p>
                            <p className="text-sm font-bold text-gray-700">{formatDateTime(item.details_json?.check_out_date_time)}</p>
                        </div>
                    </>
                )}

                {item.type === 'reservation' && (
                    <>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Type</p>
                            <p className="text-sm font-bold text-gray-700 capitalize">{item.details_json?.reservation_type}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Time</p>
                            <p className="text-sm font-bold text-gray-700">{formatDateTime(item.date_time)}</p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Party Size</p>
                            <p className="text-sm font-bold text-gray-700">{item.details_json?.party_size} People</p>
                        </div>
                    </>
                )}
            </div>

            {item.confirmation_code && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex flex-col">
                        <span className="text-[8px] font-black text-gray-400 uppercase tracking-[0.2em]">Confirmation</span>
                        <span className="text-xs font-mono font-bold text-gray-900 tracking-wider uppercase">{item.confirmation_code}</span>
                    </div>
                    <button
                        onClick={() => handleCopyCode(item.confirmation_code)}
                        className={`p-2 rounded-lg transition-all ${copied ? 'bg-green-500 text-white' : 'bg-white text-gray-400 hover:text-gray-600 hover:shadow-sm'}`}
                    >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>
            )}

            {item.notes && (
                <p className="mt-4 text-xs text-gray-500 font-medium leading-relaxed italic">
                    "{item.notes}"
                </p>
            )}
        </div>
    );
};
