import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectService, disbursementService, orgService, donationService } from '../services/api';
import type { Project, ProjectStats, Disbursement, Donation } from '../types';
import { DisbursementCard } from '../components/DisbursementCard';
import { CreateDisbursementModal } from '../components/CreateDisbursementModal';
import { Button } from '../components/Button';
import { ArrowLeft, Plus, Building2, Layers, AlertCircle, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';

const MotionDiv = motion.div as any;

export const DisbursementsPage = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { token, user } = useAuth();

    const [project, setProject] = useState<Project | null>(null);
    const [stats, setStats] = useState<ProjectStats | null>(null);
    const [disbursements, setDisbursements] = useState<Disbursement[]>([]);
    const [loading, setLoading] = useState(true);
    const [isOwner, setIsOwner] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // Need to fetch donations to calculate real-time verified balance manually if stats lag
    const [verifiedBalance, setVerifiedBalance] = useState(0);

    const fetchAllData = async () => {
        if (!token || !id) return;
        setLoading(true);
        try {
            const projId = Number(id);

            // Parallel Fetch
            const [projData, statsData, disbursementList] = await Promise.all([
                projectService.getProject(projId, token),
                projectService.getProjectStats(projId, token),
                disbursementService.getByProject(projId, token)
            ]);

            setProject(projData);
            setStats(statsData);
            setDisbursements(disbursementList);

            // Check Ownership
            if (user?.role === 'ngo_officer' && projData.organization_id) {
                try {
                    const org = await orgService.getOrganization(projData.organization_id, token);
                    if (Number(org.officer_id) === Number(user.id)) {
                        setIsOwner(true);
                    }
                } catch (e) { console.warn("Owner check failed", e); }
            }

            // Calculate Funds Available: Verified Donations - Total Disbursed
            // We fetch donations to be precise or rely on stats. 
            // Let's rely on stats + disbursement sum from DB to be safe or fetch donations.
            // For robustness, let's fetch donations briefly to calc balance if owner.
            if (user?.role === 'ngo_officer') {
                const allDonations = await donationService.getProjectDonations(projId, token);
                const verifiedSum = allDonations
                    .filter(d => d.status === 'verified')
                    .reduce((acc, curr) => acc + Number(curr.amount), 0);

                const disbursedSum = disbursementList.reduce((acc, curr) => acc + Number(curr.amount), 0);
                setVerifiedBalance(verifiedSum - disbursedSum);
            } else {
                // For public view, use stats if available
                setVerifiedBalance((statsData?.verified_on_chain || 0) - (statsData?.total_disbursed || 0));
            }

        } catch (error) {
            console.error("Failed to load disbursement page data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, [id, token, user?.id]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[50vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
            </div>
        );
    }

    if (!project) return <div>Project not found</div>;

    return (
        <div className="max-w-4xl mx-auto pb-20">
            <div className="flex items-center justify-between mb-6">
                <button onClick={() => navigate(`/project/${id}`)} className="flex items-center text-gray-500 hover:text-gray-700 transition-colors">
                    <ArrowLeft size={16} className="mr-1" /> Back to Project
                </button>
            </div>

            <div className="space-y-8">
                {/* Header Card */}
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-6 opacity-5">
                        <Wallet size={150} />
                    </div>

                    <div className="relative z-10">
                        <div className="flex items-center gap-2 text-brand-600 mb-2">
                            <Building2 size={18} />
                            <span className="font-semibold">{project.organization?.name}</span>
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-4">Funds Usage & Transparency</h1>
                        <p className="text-gray-500 max-w-2xl text-lg">
                            Real-time tracking of how funds are being utilized for <strong>{project.title}</strong>.
                            Every expense is verified with receipts and anchored to the blockchain.
                        </p>

                        <div className="flex flex-wrap gap-4 mt-6">
                            <div className="bg-green-50 px-4 py-3 rounded-xl border border-green-100">
                                <p className="text-xs text-green-600 font-bold uppercase tracking-wide mb-1">Total Disbursed</p>
                                <p className="text-2xl font-bold text-green-700">₹{stats?.total_disbursed.toLocaleString()}</p>
                            </div>
                            <div className="bg-blue-50 px-4 py-3 rounded-xl border border-blue-100">
                                <p className="text-xs text-blue-600 font-bold uppercase tracking-wide mb-1">Expenses Recorded</p>
                                <p className="text-2xl font-bold text-blue-700">{disbursements.length}</p>
                            </div>
                            <div className="bg-gray-50 px-4 py-3 rounded-xl border border-gray-100">
                                <p className="text-xs text-gray-500 font-bold uppercase tracking-wide mb-1">Available Funds</p>
                                <p className="text-2xl font-bold text-gray-700">₹{verifiedBalance.toLocaleString()}</p>
                            </div>
                        </div>

                        {isOwner && (
                            <div className="mt-6 pt-6 border-t border-gray-100">
                                <Button
                                    onClick={() => setIsCreateModalOpen(true)}
                                    className="w-full sm:w-auto bg-brand-600 text-black hover:bg-brand-700 shadow-lg shadow-brand-500/30"
                                >
                                    <Plus size={18} className="mr-2" />
                                    Record New Expense
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Feed */}
                <div className="space-y-6">
                    <div className="flex items-center gap-2 text-gray-400 font-medium text-sm uppercase tracking-widest pl-2">
                        <Layers size={14} /> Expense Feed
                    </div>

                    {disbursements.length > 0 ? (
                        disbursements.map(disbursement => (
                            <DisbursementCard key={disbursement.id} disbursement={disbursement} />
                        ))
                    ) : (
                        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                                <Wallet size={32} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">No expenses recorded yet</h3>
                            <p className="text-gray-500 mt-1 max-w-sm mx-auto">
                                Funds usage will appear here once the NGO starts disbursing the raised amount.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {isOwner && (
                <CreateDisbursementModal
                    isOpen={isCreateModalOpen}
                    onClose={() => setIsCreateModalOpen(false)}
                    projectId={Number(id)}
                    maxAmount={verifiedBalance}
                    onSuccess={fetchAllData}
                />
            )}
        </div>
    );
};
