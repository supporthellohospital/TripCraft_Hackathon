import React, { useState } from 'react';
import { Plane, Hotel, Ticket, Plus } from 'lucide-react';
import { LogisticsCard } from './LogisticsCard';
import { Button } from './Button';
import { AddLogisticsModal } from './AddLogisticsModal';

interface LogisticsViewProps {
    tripId: string;
    items: any[];
    onRefresh: () => void;
    onDelete: (id: string) => void;
}

type SubTab = 'flight' | 'hotel' | 'reservation';

export const LogisticsView: React.FC<LogisticsViewProps> = ({
    tripId,
    items,
    onRefresh,
    onDelete
}) => {
    const [activeSubTab, setActiveSubTab] = useState<SubTab>('flight');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState<any>(null);

    const filteredItems = items.filter(item => item.type === activeSubTab);

    const handleEdit = (item: any) => {
        setSelectedItem(item);
        setIsModalOpen(true);
    };

    const handleAdd = () => {
        setSelectedItem(null);
        setIsModalOpen(true);
    };

    return (
        <div className="space-y-8">
            {/* Sub-Tabs Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex p-1.5 bg-gray-100 rounded-2xl w-fit">
                    <button
                        onClick={() => setActiveSubTab('flight')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'flight'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Plane className="w-4 h-4" />
                        Flights
                    </button>
                    <button
                        onClick={() => setActiveSubTab('hotel')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'hotel'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Hotel className="w-4 h-4" />
                        Hotels
                    </button>
                    <button
                        onClick={() => setActiveSubTab('reservation')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeSubTab === 'reservation'
                            ? 'bg-white text-gray-900 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Ticket className="w-4 h-4" />
                        Reservations
                    </button>
                </div>

                <Button onClick={handleAdd} className="shadow-lg shadow-primary/10">
                    <Plus className="w-4 h-4 mr-2" />
                    Add {activeSubTab.charAt(0).toUpperCase() + activeSubTab.slice(1)}
                </Button>
            </div>

            {/* Grid Display */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredItems.map((item) => (
                    <LogisticsCard
                        key={item.id}
                        item={item}
                        onEdit={handleEdit}
                        onDelete={onDelete}
                    />
                ))}

                {filteredItems.length === 0 && (
                    <div className="col-span-full py-20 bg-white border border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
                            {activeSubTab === 'flight' && <Plane className="w-8 h-8 text-gray-300" />}
                            {activeSubTab === 'hotel' && <Hotel className="w-8 h-8 text-gray-300" />}
                            {activeSubTab === 'reservation' && <Ticket className="w-8 h-8 text-gray-300" />}
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">No {activeSubTab}s yet</h3>
                        <p className="text-gray-500 text-sm max-w-xs mt-2">
                            {activeSubTab === 'flight' ? 'No flights added yet — add your booking details' :
                                activeSubTab === 'hotel' ? 'No hotel stays logged yet. Keep your bookings in one place.' :
                                    'Add your reservations and tickets for easy access.'}
                        </p>
                        <Button variant="outline" size="sm" onClick={handleAdd} className="mt-6 hover-lift">
                            Add your first {activeSubTab}
                        </Button>
                    </div>
                )}
            </div>

            <AddLogisticsModal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedItem(null);
                }}
                tripId={tripId}
                onSuccess={onRefresh}
                editItem={selectedItem}
            />
        </div>
    );
};
