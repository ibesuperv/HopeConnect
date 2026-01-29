
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { donationService } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, TrendingUp, Search, Calendar, Award, User, Building2, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const Community = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'recent' | 'top'>('recent');
    const [recentDonations, setRecentDonations] = useState<any[]>([]);
    const [topDonors, setTopDonors] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!token) return;
            setLoading(true);
            try {
                const [recent, top] = await Promise.all([
                    donationService.getRecentDonations(token),
                    donationService.getTopDonors(token)
                ]);
                setRecentDonations(recent || []);
                setTopDonors(top || []);
            } catch (error) {
                console.error("Failed to fetch community data", error);
                // Fallback or empty state is handled by the UI
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [token]);

    const filteredRecent = recentDonations.filter(d =>
        (d.donor?.username || 'Anonymous').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.project?.title || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const filteredTop = topDonors.filter(d =>
        (d.donor?.username || 'Anonymous').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getTabStyle = (tab: typeof activeTab) => {
        return `flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${activeTab === tab
                ? 'bg-white text-brand-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`;
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto pb-12">
            {/* Header */}
            <div className="bg-brand-600 rounded-3xl p-8 text-black relative overflow-hidden shadow-lg">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Users size={180} />
                </div>
                <div className="relative z-10 max-w-xl">
                    <h1 className="text-3xl font-bold mb-3">Community Impact Hub</h1>
                    <p className="text-brand-100 text-lg">
                        See how our community is making a difference. Track real-time contributions and celebrate our top supporters.
                    </p>
                </div>
            </div>

            {/* Controls */}
            <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="bg-gray-100 p-1 rounded-xl flex w-full md:w-80">
                    <button onClick={() => setActiveTab('recent')} className={getTabStyle('recent')}>
                        <TrendingUp size={16} className="inline mr-2" /> Recent Activity
                    </button>
                    <button onClick={() => setActiveTab('top')} className={getTabStyle('top')}>
                        <Award size={16} className="inline mr-2" /> Top Donors
                    </button>
                </div>

                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder={activeTab === 'recent' ? "Search donations..." : "Search donors..."}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {/* Content Area */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse"></div>)}
                </div>
            ) : (
                <AnimatePresence mode="wait">
                    {activeTab === 'recent' ? (
                        <MotionDiv
                            key="recent"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="grid grid-cols-1 gap-4"
                        >
                            {filteredRecent.length > 0 ? filteredRecent.map((donation, idx) => (
                                <div key={donation.id || idx} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center font-bold text-lg border border-green-100">
                                            ₹
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="font-bold text-gray-900">{donation.donor?.username || 'Anonymous'}</span>
                                                <span className="text-gray-400 text-xs">donated</span>
                                                <span className="font-bold text-brand-600">₹{Number(donation.amount).toLocaleString()}</span>
                                            </div>
                                            <div
                                                className="text-sm text-gray-600 hover:text-brand-600 cursor-pointer flex items-center gap-1 transition-colors w-fit"
                                                onClick={() => donation.project && navigate(`/project/${donation.project.id}`)}
                                            >
                                                <Building2 size={12} />
                                                {donation.project?.title || 'Unknown Project'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right text-xs text-gray-500">
                                        <div className="flex items-center justify-end gap-1 mb-1">
                                            <Calendar size={12} />
                                            {new Date(donation.created_at).toLocaleDateString()}
                                        </div>
                                        <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-medium">
                                            {donation.organization?.name || 'NGO'}
                                        </span>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-12 text-gray-400">No recent donations found.</div>
                            )}
                        </MotionDiv>
                    ) : (
                        <MotionDiv
                            key="top"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-4"
                        >
                            {filteredTop.length > 0 ? filteredTop.map((donor, idx) => (
                                <div key={donor.donor_id || idx} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all flex items-center gap-6">
                                    <div className={`w-12 h-12 flex items-center justify-center rounded-xl font-bold text-xl ${idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                                            idx === 1 ? 'bg-gray-100 text-gray-700' :
                                                idx === 2 ? 'bg-orange-100 text-orange-800' :
                                                    'bg-brand-50 text-brand-600'
                                        }`}>
                                        #{idx + 1}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                                            {donor.donor?.username || 'Anonymous'}
                                            {idx < 3 && <Award size={18} className="text-yellow-500" />}
                                        </h3>
                                        <p className="text-sm text-gray-500">Community Hero</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-xs text-gray-400 uppercase font-bold tracking-wide mb-1">Total Contributed</div>
                                        <div className="text-xl font-bold text-green-600">₹{Number(donor.total_amount).toLocaleString()}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-12 text-gray-400">No top donors found.</div>
                            )}
                        </MotionDiv>
                    )}
                </AnimatePresence>
            )}
        </div>
    );
};