import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { donationService } from '../services/api';
import type { Donation } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Calendar, ArrowRight, ShieldCheck, Clock, CheckCircle, AlertCircle, Search, Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const Donations = () => {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'verified' | 'pending'>('verified');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchDonations = async () => {
      if (!token) return;
      try {
        const data = await donationService.getMyDonations(token);
        setDonations(data);
      } catch (error) {
        console.error("Failed to fetch donations");
      } finally {
        setLoading(false);
      }
    };
    fetchDonations();
  }, [token]);

  const filteredDonations = donations.filter(d => {
      // Robust status check
      const status = (d.status || '').toLowerCase();
      const statusMatch = status === activeTab;
      
      const searchMatch = 
        (d.project?.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (d.payment_ref || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      return statusMatch && searchMatch;
  });

  const totalVerifiedAmount = donations
    .filter(d => (d.status || '').toLowerCase() === 'verified')
    .reduce((acc, curr) => acc + Number(curr.amount), 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
        {/* Header Stats */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-5">
                <Heart size={150} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-6">My Contribution History</h1>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 relative z-10">
                <div className="bg-brand-50 rounded-2xl p-4 border border-brand-100">
                    <p className="text-xs text-brand-600 font-bold uppercase tracking-wide mb-1">Total Verified Impact</p>
                    <p className="text-2xl font-bold text-brand-700">₹{totalVerifiedAmount.toLocaleString()}</p>
                </div>
                <div className="bg-green-50 rounded-2xl p-4 border border-green-100">
                     <p className="text-xs text-green-600 font-bold uppercase tracking-wide mb-1">Verified Donations</p>
                     <p className="text-2xl font-bold text-green-700">
                        {donations.filter(d => (d.status || '').toLowerCase() === 'verified').length}
                     </p>
                </div>
                <div className="bg-yellow-50 rounded-2xl p-4 border border-yellow-100">
                     <p className="text-xs text-yellow-600 font-bold uppercase tracking-wide mb-1">Pending Approval</p>
                     <p className="text-2xl font-bold text-yellow-700">
                        {donations.filter(d => (d.status || '').toLowerCase() === 'pending').length}
                     </p>
                </div>
            </div>
        </div>

        {/* Filters and Tabs */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
             <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
                <button 
                    onClick={() => setActiveTab('verified')}
                    className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'verified' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Verified
                </button>
                <button 
                    onClick={() => setActiveTab('pending')}
                    className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                        activeTab === 'pending' ? 'bg-white text-yellow-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                    Pending
                </button>
             </div>

             <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <input 
                    type="text"
                    placeholder="Search project or ref ID..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 bg-white"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
        </div>

        {/* List */}
        <div className="space-y-4">
            {loading ? (
                 [1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse"></div>)
            ) : filteredDonations.length > 0 ? (
                <AnimatePresence mode="popLayout">
                    {filteredDonations.map((donation) => (
                        <MotionDiv
                            key={donation.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-md transition-all group"
                        >
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="flex items-start gap-4">
                                     <div className={`p-3 rounded-xl flex-shrink-0 ${
                                         donation.status === 'verified' ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'
                                     }`}>
                                         <Building2 size={24} />
                                     </div>
                                     <div>
                                         <h3 
                                            onClick={() => navigate(`/project/${donation.project_id}`)}
                                            className="text-lg font-bold text-gray-900 group-hover:text-brand-600 transition-colors cursor-pointer"
                                         >
                                            {donation.project?.title || `Project #${donation.project_id}`}
                                         </h3>
                                         <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                                             <span className="flex items-center">
                                                 <Calendar size={14} className="mr-1" />
                                                 {new Date(donation.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit' })}
                                             </span>
                                             {donation.payment_ref && (
                                                 <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-xs border border-gray-200">
                                                     Ref: {donation.payment_ref}
                                                 </span>
                                             )}
                                         </div>
                                     </div>
                                </div>

                                <div className="flex flex-col items-end gap-1 w-full md:w-auto text-right">
                                    <div className="text-xl font-bold text-gray-900">
                                        ₹{Number(donation.amount).toLocaleString()}
                                    </div>
                                    <div className={`inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold uppercase tracking-wide border ${
                                        (donation.status || '').toLowerCase() === 'verified' 
                                        ? 'bg-green-50 text-green-700 border-green-200' 
                                        : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                    }`}>
                                        {(donation.status || '').toLowerCase() === 'verified' ? (
                                            <>
                                                <ShieldCheck size={12} className="mr-1" />
                                                Verified
                                            </>
                                        ) : (
                                            <>
                                                <Clock size={12} className="mr-1" />
                                                Pending NGO Verification
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </MotionDiv>
                    ))}
                </AnimatePresence>
            ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                        {activeTab === 'verified' ? <CheckCircle size={32} /> : <AlertCircle size={32} />}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">No {activeTab} donations found</h3>
                    <p className="text-gray-500 mt-1">
                        {searchTerm ? "Try adjusting your search terms." : "You haven't made any donations in this category yet."}
                    </p>
                </div>
            )}
        </div>
    </div>
  );
};
