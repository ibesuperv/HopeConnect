import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import type { Project, ProjectStats } from '../types';
import { projectService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ProgressBar } from './ProgressBar';
import { Building2, Calendar, Link as LinkIcon, ShieldCheck, Clock, Hash, Target, Heart, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './Button';

interface ProjectDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    project: Project | null;
}

export const ProjectDetailsModal: React.FC<ProjectDetailsModalProps> = ({ isOpen, onClose, project }) => {
    const { token, user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState<ProjectStats | null>(null);
    const [loading, setLoading] = useState(false);
    const [donationStatus, setDonationStatus] = useState<'idle' | 'coming-soon'>('idle');

    useEffect(() => {
        if (isOpen && project && token) {
            setLoading(true);
            projectService.getProjectStats(project.id, token)
                .then(setStats)
                .catch(console.error)
                .finally(() => setLoading(false));

            setDonationStatus('idle');
        }
    }, [isOpen, project, token]);

    if (!project) return null;

    const handleDonateClick = () => {
        setDonationStatus('coming-soon');
        setTimeout(() => setDonationStatus('idle'), 3000);
    };

    const formatDate = (dateString?: string) => {
        if (!dateString) return 'TBD';
        return new Date(dateString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    // Blockchain Badge Component
    const BlockchainBadge = ({ label }: { label: string }) => (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-50 text-indigo-600 border border-indigo-100 ml-2" title={`${label} is recorded on blockchain`}>
            <LinkIcon size={10} />
            On-Chain
        </span>
    );

    const targetAmount = Number(project.target_amount);
    const raisedAmount = stats?.verified_on_chain || 0;
    const progress = targetAmount > 0 ? (raisedAmount / targetAmount) * 100 : 0;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Project Details">
            <div className="space-y-6">
                {/* Header Info */}
                <div className="flex justify-between items-start">
                    <div>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border mb-2 ${project.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' :
                                project.status === 'completed' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                    'bg-yellow-50 text-yellow-700 border-yellow-200'
                            }`}>
                            {project.status}
                        </span>
                        <h2 className="text-xl font-bold text-gray-900 leading-tight">{project.title}</h2>
                        {project.organization && (
                            <div
                                onClick={() => { onClose(); navigate(`/organization/${project.organization_id}`); }}
                                className="flex items-center text-brand-600 mt-1 cursor-pointer hover:underline text-sm font-medium"
                            >
                                <Building2 size={14} className="mr-1" />
                                {project.organization.name}
                                <ArrowRight size={12} className="ml-1" />
                            </div>
                        )}
                    </div>
                    <div className="text-right">
                        <div className="text-xs text-gray-500 font-medium">Project ID</div>
                        <div className="text-sm font-mono font-bold text-gray-700 flex items-center justify-end">
                            #{project.id}
                            <BlockchainBadge label="ID" />
                        </div>
                    </div>
                </div>

                {/* Description */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm text-gray-700 leading-relaxed max-h-32 overflow-y-auto">
                    {project.description || "No detailed description provided for this project."}
                </div>

                {/* Financial Stats */}
                <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
                    <div className="flex justify-between items-end">
                        <div>
                            <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-1 flex items-center">
                                Target Amount
                                <BlockchainBadge label="Target" />
                            </div>
                            <div className="text-2xl font-bold text-gray-900">₹{targetAmount.toLocaleString()}</div>
                        </div>
                        <div className="text-right">
                            <div className="text-xs text-green-600 font-bold uppercase tracking-wider mb-1 flex items-center justify-end">
                                Verified Raised <ShieldCheck size={12} className="ml-1" />
                            </div>
                            <div className="text-xl font-bold text-green-700">₹{raisedAmount.toLocaleString()}</div>
                        </div>
                    </div>

                    <ProgressBar progress={progress} height={10} showLabel />

                    <div className="pt-3 border-t border-gray-100 grid grid-cols-2 gap-4 text-xs">
                        <div>
                            <span className="text-gray-500">Funds Disbursed:</span>
                            <span className="ml-1 font-semibold text-gray-900">₹{(stats?.total_disbursed || 0).toLocaleString()}</span>
                        </div>
                        <div className="text-right">
                            <span className="text-gray-500">Remaining Needed:</span>
                            <span className="ml-1 font-semibold text-gray-900">₹{(stats?.remaining || 0).toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="flex items-center text-xs text-gray-500 font-bold uppercase mb-1">
                            <Clock size={12} className="mr-1.5" /> Start Date
                        </div>
                        <div className="text-sm font-semibold text-gray-900">{formatDate(project.start_date)}</div>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="flex items-center text-xs text-gray-500 font-bold uppercase mb-1">
                            <CheckCircle2 size={12} className="mr-1.5" /> End Date
                        </div>
                        <div className="text-sm font-semibold text-gray-900">{formatDate(project.end_date)}</div>
                    </div>
                </div>

                {/* Footer Action */}
                <div className="pt-2">
                    {donationStatus === 'coming-soon' ? (
                        <div className="w-full py-3 bg-brand-50 text-brand-700 rounded-xl border border-brand-200 text-center font-bold animate-pulse">
                            🚀 Donation Gateway Coming Soon!
                        </div>
                    ) : (
                        <Button
                            onClick={handleDonateClick}
                            className="w-full bg-brand-600 hover:bg-brand-700 text-black shadow-md py-3 text-lg"
                            disabled={project.status !== 'active'}
                        >
                            <Heart className="mr-2 fill-current" size={20} />
                            {project.status === 'active' ? 'Donate to this Project' : 'Project Closed'}
                        </Button>
                    )}
                    {project.status === 'active' && (
                        <p className="text-center text-xs text-gray-400 mt-2">
                            Secure blockchain-verified transaction
                        </p>
                    )}
                </div>
            </div>
        </Modal>
    );
};