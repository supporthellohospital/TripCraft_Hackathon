import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Plus,
    TrendingUp,
    DollarSign,
    PieChart,
    Filter,
    Edit2,
    Trash2,
    Wallet
} from 'lucide-react';
import { Button } from './Button';
import type { Database } from '../lib/database.types';
import { format } from 'date-fns';

type BudgetItem = Database['public']['Tables']['budget_items']['Row'];
type Trip = Database['public']['Tables']['trips']['Row'];

interface BudgetViewProps {
    trip: Trip;
    items: BudgetItem[];
    onRefresh: () => void;
    onUpdateTrip: (updates: Partial<Trip>) => Promise<void>;
    onDeleteItem: (id: string) => Promise<void>;
    onAddOrUpdateItem: (item: Partial<BudgetItem>) => Promise<void>;
}

const CATEGORIES = [
    'Flights', 'Hotels', 'Food', 'Activities',
    'Transport', 'Shopping', 'Miscellaneous'
];

const CURRENCIES = [
    { code: 'USD', symbol: '$', rate: 1 },
    { code: 'EUR', symbol: '€', rate: 0.92 },
    { code: 'GBP', symbol: '£', rate: 0.79 },
    { code: 'INR', symbol: '₹', rate: 83.00 },
];

export const BudgetView: React.FC<BudgetViewProps> = ({
    trip,
    items,
    onUpdateTrip,
    onDeleteItem,
    onAddOrUpdateItem
}) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<BudgetItem | null>(null);
    const [selectedCurrency, setSelectedCurrency] = useState(trip.currency || 'USD');
    const [tempTotalBudget, setTempTotalBudget] = useState(trip.total_budget?.toString() || '');

    const currency = CURRENCIES.find(c => c.code === selectedCurrency) || CURRENCIES[0];

    // Aggregates
    const stats = useMemo(() => {
        const totalEstimated = items.reduce((sum, item) => sum + (Number(item.estimated) || 0), 0);
        const totalActual = items.reduce((sum, item) => sum + (Number(item.actual) || 0), 0);
        const tripBudget = trip.total_budget || 0;
        const remaining = tripBudget - totalActual;
        const percentUsed = tripBudget > 0 ? (totalActual / tripBudget) * 100 : 0;

        // Category breakdown
        const categoryTotals = CATEGORIES.reduce((acc, cat) => {
            const catItems = items.filter(i => i.category === cat);
            const estimated = catItems.reduce((sum, i) => sum + (Number(i.estimated) || 0), 0);
            const actual = catItems.reduce((sum, i) => sum + (Number(i.actual) || 0), 0);
            acc[cat] = { estimated, actual, diff: estimated - actual };
            return acc;
        }, {} as Record<string, { estimated: number; actual: number; diff: number }>);

        return { totalEstimated, totalActual, remaining, percentUsed, categoryTotals };
    }, [items, trip.total_budget]);

    const getProgressColor = (percent: number) => {
        if (percent < 80) return 'bg-emerald-500';
        if (percent < 100) return 'bg-amber-500';
        return 'bg-rose-500';
    };

    const handleUpdateTotalBudget = () => {
        const val = parseFloat(tempTotalBudget);
        if (!isNaN(val)) {
            onUpdateTrip({ total_budget: val });
        }
    };

    const formatPrice = (val: number) => {
        return `${currency.symbol}${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    return (
        <div className="space-y-8 pb-20">
            {/* Header Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <Wallet className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Trip Budget</label>
                        <div className="flex items-center gap-2">
                            <span className="text-xl font-black text-gray-900">{currency.symbol}</span>
                            <input
                                type="number"
                                value={tempTotalBudget}
                                onChange={(e) => setTempTotalBudget(e.target.value)}
                                onBlur={handleUpdateTotalBudget}
                                className="w-32 bg-transparent border-none p-0 text-xl font-black text-gray-900 focus:ring-0"
                                placeholder="0.00"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <select
                        value={selectedCurrency}
                        onChange={(e) => {
                            const newCurr = e.target.value;
                            setSelectedCurrency(newCurr);
                            onUpdateTrip({ currency: newCurr });
                        }}
                        className="bg-gray-50 border-gray-100 rounded-xl text-sm font-bold text-gray-700 px-4 py-2.5 focus:ring-primary/20 focus:border-primary/30"
                    >
                        {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>)}
                    </select>
                    <Button
                        onClick={() => {
                            setEditingItem(null);
                            setIsModalOpen(true);
                        }}
                        className="rounded-xl px-6 py-2.5"
                    >
                        <Plus className="w-4 h-4 mr-2" /> Add Expense
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Estimated', value: stats.totalEstimated, icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
                    { label: 'Total Spent', value: stats.totalActual, icon: Wallet, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                    { label: 'Remaining', value: stats.remaining, icon: DollarSign, color: stats.remaining < 0 ? 'text-rose-600' : 'text-amber-600', bg: stats.remaining < 0 ? 'bg-rose-50' : 'bg-amber-50' },
                    { label: 'Budget Used', value: `${stats.percentUsed.toFixed(1)}%`, icon: PieChart, color: 'text-primary', bg: 'bg-primary/5' },
                ].map((card, i) => (
                    <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white p-6 rounded-[2rem] shadow-sm border border-gray-100 relative overflow-hidden group"
                    >
                        <div className={`absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 rounded-full ${card.bg} opacity-50 group-hover:scale-110 transition-transform`} />
                        <div className="relative">
                            <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center mb-4`}>
                                <card.icon className={`w-5 h-5 ${card.color}`} />
                            </div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{card.label}</p>
                            <h4 className="text-2xl font-black text-gray-900 mt-1">
                                {typeof card.value === 'number' ? formatPrice(card.value) : card.value}
                            </h4>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* Main Progress bar */}
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Overall Spend Progress</h3>
                    <span className="text-sm font-black text-gray-500">{stats.percentUsed.toFixed(1)}% of {formatPrice(trip.total_budget || 0)} used</span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden flex">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(stats.percentUsed, 100)}%` }}
                        className={`h-full ${getProgressColor(stats.percentUsed)} shadow-[0_0_20px_rgba(0,0,0,0.1)]`}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Category breakdown table */}
                <div className="lg:col-span-1 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-6">Category Breakdown</h3>
                    <div className="space-y-6">
                        {CATEGORIES.map(cat => {
                            const data = stats.categoryTotals[cat];
                            const percent = stats.totalActual > 0 ? (data.actual / stats.totalActual) * 100 : 0;
                            if (data.actual === 0 && data.estimated === 0) return null;

                            return (
                                <div key={cat} className="space-y-2">
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className="text-xs font-black text-gray-900">{cat}</p>
                                            <p className="text-[10px] font-bold text-gray-400">{formatPrice(data.actual)} of {formatPrice(data.estimated)}</p>
                                        </div>
                                        <span className="text-xs font-black text-gray-600">{percent.toFixed(0)}%</span>
                                    </div>
                                    <div className="h-2 bg-gray-50 rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.min(percent, 100)}%` }}
                                            className="h-full bg-primary/40 rounded-full"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Item List */}
                <div className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Expense Details</h3>
                        <button className="text-gray-400 hover:text-gray-600 p-2">
                            <Filter className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50">
                                    <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Description</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Category</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Estimated</th>
                                    <th className="px-8 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actual</th>
                                    <th className="px-8 py-4"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-8 py-20 text-center">
                                            <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                                                <DollarSign className="w-6 h-6 text-gray-300" />
                                            </div>
                                            <h4 className="text-sm font-bold text-gray-900">No expenses logged</h4>
                                            <p className="text-xs text-gray-500 mt-1 italic">Track your spending — add your first expense</p>
                                            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(true)} className="mt-6 hover-lift">
                                                Add first expense
                                            </Button>
                                        </td>
                                    </tr>
                                ) : items.map((item) => (
                                    <tr key={item.id} className="group hover:bg-gray-50/50 transition-colors">
                                        <td className="px-8 py-5">
                                            <p className="text-sm font-black text-gray-900">{item.description}</p>
                                            <p className="text-[10px] font-bold text-gray-400 uppercase">{format(new Date(item.created_at), 'MMM dd, yyyy')}</p>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex justify-center">
                                                <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-black text-gray-600 uppercase tracking-tight">
                                                    {item.category}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5 text-right font-bold text-gray-600 text-sm">
                                            {formatPrice(Number(item.estimated) || 0)}
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <span className={`font-black text-sm ${(Number(item.actual) || 0) > (Number(item.estimated) || 0) ? 'text-rose-600' : 'text-emerald-600'}`}>
                                                {formatPrice(Number(item.actual) || 0)}
                                            </span>
                                        </td>
                                        <td className="px-8 py-5">
                                            <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => {
                                                        setEditingItem(item);
                                                        setIsModalOpen(true);
                                                    }}
                                                    className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                                >
                                                    <Edit2 className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => onDeleteItem(item.id)}
                                                    className="p-2 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add/Edit Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsModalOpen(false)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 overflow-hidden"
                        >
                            <h2 className="text-xl font-black text-gray-900 mb-6">{editingItem ? 'Edit Expense' : 'Add New Expense'}</h2>

                            <form onSubmit={async (e) => {
                                e.preventDefault();
                                const formData = new FormData(e.currentTarget);
                                const payload = {
                                    description: formData.get('description') as string,
                                    category: formData.get('category') as string,
                                    estimated: parseFloat(formData.get('estimated') as string) || 0,
                                    actual: parseFloat(formData.get('actual') as string) || 0,
                                    trip_id: trip.id,
                                    id: editingItem?.id
                                };
                                await onAddOrUpdateItem(payload);
                                setIsModalOpen(false);
                            }} className="space-y-5">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Description</label>
                                    <input
                                        name="description"
                                        required
                                        defaultValue={editingItem?.description}
                                        placeholder="e.g. Flight to Paris"
                                        className="w-full bg-gray-50 border-gray-100 rounded-2xl p-3.5 text-sm font-bold focus:ring-primary/20 focus:border-primary/30"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Category</label>
                                    <select
                                        name="category"
                                        required
                                        defaultValue={editingItem?.category || 'Miscellaneous'}
                                        className="w-full bg-gray-50 border-gray-100 rounded-2xl p-3.5 text-sm font-bold focus:ring-primary/20 focus:border-primary/30"
                                    >
                                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Estimated ({currency.symbol})</label>
                                        <input
                                            name="estimated"
                                            type="number"
                                            step="0.01"
                                            required
                                            defaultValue={editingItem?.estimated}
                                            className="w-full bg-gray-50 border-gray-100 rounded-2xl p-3.5 text-sm font-bold focus:ring-primary/20 focus:border-primary/30"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Actual ({currency.symbol})</label>
                                        <input
                                            name="actual"
                                            type="number"
                                            step="0.01"
                                            defaultValue={editingItem?.actual || ''}
                                            className="w-full bg-gray-50 border-gray-100 rounded-2xl p-3.5 text-sm font-bold focus:ring-primary/20 focus:border-primary/30"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="flex-1 rounded-2xl py-3.5">
                                        Cancel
                                    </Button>
                                    <Button type="submit" className="flex-1 rounded-2xl py-3.5 shadow-lg shadow-primary/20">
                                        {editingItem ? 'Update' : 'Save Expense'}
                                    </Button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};
