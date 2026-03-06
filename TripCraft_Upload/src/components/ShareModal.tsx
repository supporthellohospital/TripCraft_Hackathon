import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Globe, Lock, Copy } from 'lucide-react';
import { Button } from './Button';
import { useToast } from '../hooks/useToast';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    isPublic: boolean;
    publicToken: string | null;
    onTogglePublic: (isPublic: boolean) => Promise<void>;
}

export const ShareModal: React.FC<ShareModalProps> = ({
    isOpen,
    onClose,
    isPublic,
    publicToken,
    onTogglePublic,
}) => {
    const { addToast } = useToast();
    const [isCopying, setIsCopying] = useState(false);

    const shareUrl = `${window.location.origin}/trip/${publicToken}/share`;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setIsCopying(true);
            addToast('Link copied to clipboard!', 'success');
            setTimeout(() => setIsCopying(false), 2000);
        } catch (err) {
            addToast('Failed to copy link', 'error');
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 overflow-hidden"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-black text-gray-900">Share Trip</h2>
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-6 h-6 text-gray-400" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-xl transition-colors ${isPublic ? 'bg-primary/10 text-primary' : 'bg-gray-200 text-gray-500'}`}>
                                        {isPublic ? <Globe className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">Public Access</p>
                                        <p className="text-xs text-gray-500">
                                            {isPublic ? 'Anyone with the link can view' : 'Only you can view this trip'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => onTogglePublic(!isPublic)}
                                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${isPublic ? 'bg-primary' : 'bg-gray-300'}`}
                                >
                                    <span
                                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPublic ? 'translate-x-6' : 'translate-x-1'}`}
                                    />
                                </button>
                            </div>

                            {isPublic && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="space-y-3"
                                >
                                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                                        Public Share Link
                                    </label>
                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-gray-50 border border-gray-100 rounded-2xl p-3.5 text-sm font-medium text-gray-600 truncate">
                                            {shareUrl}
                                        </div>
                                        <Button onClick={handleCopy} className="rounded-2xl px-4">
                                            {isCopying ? <Check className="w-5 h-5 transition-transform" /> : <Copy className="w-5 h-5 transition-transform" />}
                                        </Button>
                                    </div>
                                </motion.div>
                            )}

                            <div className="pt-4">
                                <p className="text-xs text-center text-gray-400 font-medium">
                                    Public trips are read-only. Your budget and private logistics remain hidden.
                                </p>
                            </div>

                            <div className="flex gap-3">
                                <Button variant="outline" onClick={onClose} className="flex-1 rounded-2xl py-3.5">
                                    Done
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};
