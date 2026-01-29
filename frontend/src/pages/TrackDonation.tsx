import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { donationService } from '../services/api';
import type { Donation } from '../types';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { SearchCheck, ShieldCheck, ArrowRight, Building2, Calendar, DollarSign, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const TrackDonation = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [trackingId, setTrackingId] = useState('');
    const [result, setResult] = useState<Donation | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleTrack = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token && !trackingId.trim()) return;
        // Usually tracking is public, but let's assume auth is needed if context has it, or update api service to be optional.
        // For now, standard flow.

        setLoading(true);
        setError('');
        setResult(null);

        try {
            const data = await donationService.trackDonation(trackingId, token || undefined);
            setResult(data);
        } catch (err: any) {
            setError(err.message || "Donation not found. Please check the ID.");
        } finally {
            setLoading(false);
        }
    };

    // Reusable Blockchain Stamp
    const BlockchainStamp = () => (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 align-middle select-none whitespace-nowrap ml-1 my-0.5" title="Secured by Blockchain">
            <ShieldCheck size={10} className="mr-0.5" /> On-Chain
        </span>
    );

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center">
                <div className="w-16 h-16 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-600">
                    <SearchCheck size={32} />
                </div>
                <h1 className="text-3xl font-bold text-gray-900">Track Your Donation</h1>
                <p className="text-gray-500 mt-2">
                    Enter your unique tracking ID to see the status of your anonymous contribution.
                </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                <form onSubmit={handleTrack} className="relative">
                    <Input
                        label="Tracking ID"
                        placeholder="e.g. 15 or 42 (Donation ID)"
                        value={trackingId}
                        onChange={e => setTrackingId(e.target.value)}
                        required
                    />
                    <Button type="submit" isLoading={loading} className="mt-4">
                        Check Status
                    </Button>
                </form>
            </div>

            <AnimatePresence mode="wait">
                {error && (
                    <MotionDiv
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl text-center font-medium"
                    >
                        {error}
                    </MotionDiv>
                )}

                {result && (
                    <MotionDiv
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white rounded-3xl border border-gray-200 shadow-lg overflow-hidden"
                    >
                        <div className={`p-6 text-black relative ${result.status === 'verified' ? 'bg-gradient-to-r from-green-600 to-green-800' : 'bg-gradient-to-r from-gray-700 to-gray-900'}`}>
                            <div className="absolute top-0 right-0 p-4 opacity-10">
                                {result.status === 'verified' ? <CheckCircle size={80} /> : <AlertCircle size={80} />}
                            </div>
                            <div className="relative z-10 text-center">
                                <div className="inline-flex items-center gap-2 mb-2 bg-black/20 px-3 py-1 rounded-full backdrop-blur-sm">
                                    <span className="text-sm font-bold text-white uppercase tracking-wide">
                                        Status: {result.status}
                                    </span>
                                </div>
                                {result.status === 'verified' && (
                                    <div className="mt-2 flex justify-center">
                                        <div className="bg-white/10 px-3 py-1 rounded border border-white/20 text-xs font-mono flex items-center">
                                            <ShieldCheck size={14} className="mr-1.5" />
                                            Verified on Blockchain
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="p-8 text-center space-y-4">
                            <p className="text-gray-500">
                                Donation ID: <strong className="text-gray-900">#{result.id}</strong>
                            </p>

                            {result.amount !== '---' && (
                                <div className="text-2xl font-bold text-gray-900">
                                    ₹{result.amount}
                                </div>
                            )}

                            <p className="text-sm text-gray-500 max-w-sm mx-auto">
                                {result.status === 'verified'
                                    ? "Your donation has been successfully verified by the NGO and recorded on the public ledger."
                                    : "Your donation is currently pending verification. Please check back later."}
                            </p>
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </div>
    );
};