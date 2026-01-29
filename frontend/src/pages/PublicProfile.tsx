import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { orgService } from '../services/api';
import type { Organization, Project } from '../types';
import { ProjectRow } from '../components/ProjectRow';
import { Building2, Calendar, ArrowLeft, Mail, ShieldCheck, Search, Clock, ChevronDown, ChevronRight, ExternalLink, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MotionDiv = motion.div as any;

export const PublicProfile = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { token } = useAuth();

    const [officerId, setOfficerId] = useState<number>(Number(id));
    const [managedOrgs, setManagedOrgs] = useState<Organization[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<{
        totalOrganizations: number;
        totalProjects: number;
        totalDonations: number;
        totalDisbursed: number;
        remainingFunds: number;
    } | null>(null);

    const [officerDetails, setOfficerDetails] = useState<{
        username: string;
        email: string;
        mobile: string;
        profileImage: string;
        createdAt?: string;
    } | null>(null);

    // Search State
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!token || !officerId) return;
            setLoading(true);
            try {
                // Use the consolidated endpoint to fetch officer details, orgs, projects, and stats
                const data = await orgService.getOfficerDetails(officerId, token);

                const officer = data.officer;
                setOfficerDetails({
                    username: officer.username,
                    email: officer.email,
                    mobile: officer.mobile,
                    // Handle snake_case from backend if present, fallback to Dicebear
                    profileImage: officer.profileImage || officer.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${officer.username}`,
                    createdAt: officer.created_at
                });

                setStats(data.stats);
                setManagedOrgs(data.organizations || []);
                setProjects(data.projects || []);

            } catch (error) {
                console.error("Failed to fetch public profile data", error);
                // Fallback only if strictly necessary
                setOfficerDetails({
                    username: `User #${officerId}`,
                    email: 'Not Available',
                    mobile: '',
                    profileImage: `https://api.dicebear.com/7.x/avataaars/svg?seed=${officerId}`,
                    createdAt: new Date().toISOString()
                });
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [officerId, token]);

    // Filter Logic
    const filteredOrgs = managedOrgs.filter(org => {
        const term = searchTerm.toLowerCase();
        const orgNameMatch = org.name.toLowerCase().includes(term);
        // Check if any project in this org matches
        const orgProjects = projects.filter(p => p.organization_id === org.id);
        const projectMatch = orgProjects.some(p => p.title.toLowerCase().includes(term));

        return orgNameMatch || projectMatch;
    });

    const formattedJoinDate = officerDetails?.createdAt
        ? new Date(officerDetails.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
        : 'Unknown';

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[50vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-8 pb-12">
            <div className="flex items-center justify-between">
                <button onClick={() => navigate(-1)} className="flex items-center text-gray-500 hover:text-gray-700">
                    <ArrowLeft size={16} className="mr-1" /> Back
                </button>
            </div>

            {/* Profile Header */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
                    <div className="absolute inset-0 bg-white/10 pattern-grid-lg"></div>
                </div>
                <div className="px-8 pb-8">
                    <div className="relative flex flex-col sm:flex-row items-end -mt-12 mb-4">
                        <img
                            src={officerDetails?.profileImage}
                            alt="Officer"
                            className="w-28 h-28 rounded-2xl border-4 border-white shadow-lg bg-white"
                        />
                        <div className="ml-0 sm:ml-5 mt-4 sm:mt-0 mb-1">
                            <h1 className="text-3xl font-bold text-gray-900">{officerDetails?.username}</h1>
                            <div className="flex flex-wrap items-center mt-2 gap-3">
                                <div className="flex items-center text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase border border-blue-100">
                                    <ShieldCheck size={14} className="mr-1.5" /> Verified NGO Officer
                                </div>
                                {officerDetails?.createdAt && (
                                    <div className="flex items-center text-gray-500 text-sm">
                                        <Calendar size={14} className="mr-1.5" />
                                        Member since {formattedJoinDate}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600 border-t border-gray-100 pt-4">
                        <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                            <Mail size={16} className="mr-2 text-brand-600" />
                            {officerDetails?.email}
                        </div>
                        {officerDetails?.mobile && (
                            <div className="flex items-center bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                                <Phone size={16} className="mr-2 text-brand-600" />
                                {officerDetails.mobile}
                            </div>
                        )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-gray-100 grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                            <div className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">Organizations</div>
                            <div className="text-2xl font-bold text-gray-900">{stats?.totalOrganizations || managedOrgs.length}</div>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                            <div className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">Total Projects</div>
                            <div className="text-2xl font-bold text-gray-900">{stats?.totalProjects || projects.length}</div>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                            <div className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">Total Impact</div>
                            <div className="text-2xl font-bold text-green-600">₹{stats?.totalDonations?.toLocaleString() || 0}</div>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                            <div className="text-gray-500 text-xs font-bold uppercase tracking-wide mb-1">Disbursed</div>
                            <div className="text-2xl font-bold text-brand-600">₹{stats?.totalDisbursed?.toLocaleString() || 0}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                    type="text"
                    placeholder="Search organizations or projects..."
                    className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-white shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Hierarchical List */}
            <div className="space-y-8">
                {filteredOrgs.length > 0 ? (
                    filteredOrgs.map(org => (
                        <OrganizationSection
                            key={org.id}
                            org={org}
                            projects={projects.filter(p => p.organization_id === org.id)}
                            searchTerm={searchTerm}
                        />
                    ))
                ) : (
                    <div className="text-center py-20">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                            <Search size={32} className="text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">No results found</h3>
                        <p className="text-gray-500">Try adjusting your search terms.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// Sub-component to manage tabs per organization
const OrganizationSection = ({ org, projects, searchTerm }: { org: Organization, projects: Project[], searchTerm: string }) => {
    const [activeTab, setActiveTab] = useState<'planned' | 'active' | 'completed'>('active');
    const [isExpanded, setIsExpanded] = useState(false); // Default collapsed
    const navigate = useNavigate();

    // Filter projects by tab
    const filteredProjects = projects.filter(p => {
        const matchesTab = p.status === activeTab;
        const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesTab && (searchTerm === '' || matchesSearch || org.name.toLowerCase().includes(searchTerm.toLowerCase()));
    });

    const getTabStyle = (tab: typeof activeTab) => {
        const base = "px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border";
        if (activeTab === tab) {
            return `${base} bg-white text-brand-700 border-brand-200 shadow-sm ring-1 ring-brand-100`;
        }
        return `${base} border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100`;
    };

    const formattedDate = new Date(org.created_at || Date.now()).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    return (
        <MotionDiv
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
        >
            {/* Org Header - Clickable for collapsing */}
            <div
                className="p-6 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-50/50 cursor-pointer hover:bg-gray-100/50 transition-colors"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-start gap-4">
                    <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 text-brand-600">
                        <Building2 size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            {org.name}
                            <button
                                onClick={(e) => { e.stopPropagation(); navigate(`/organization/${org.id}`); }}
                                className="text-gray-400 hover:text-brand-600 transition-colors"
                                title="View Organization Details"
                            >
                                <ExternalLink size={16} />
                            </button>
                        </h2>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-500">
                            <span className="flex items-center">
                                <span className="font-semibold text-gray-400 text-xs uppercase mr-1">Reg:</span>
                                {org.registration_no || 'N/A'}
                            </span>
                            <span className="flex items-center">
                                <Clock size={14} className="mr-1" />
                                Created on {formattedDate}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4 self-start md:self-center">
                    {/* Tabs */}
                    <div className="flex bg-gray-100/50 p-1 rounded-xl" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setActiveTab('planned')} className={getTabStyle('planned')}>
                            Planned
                        </button>
                        <button onClick={() => setActiveTab('active')} className={getTabStyle('active')}>
                            Active
                        </button>
                        <button onClick={() => setActiveTab('completed')} className={getTabStyle('completed')}>
                            Completed
                        </button>
                    </div>

                    <div className={`p-1.5 rounded-full text-gray-400 transform transition-transform duration-200 ${isExpanded ? 'rotate-180 bg-gray-200' : ''}`}>
                        <ChevronDown size={20} />
                    </div>
                </div>
            </div>

            {/* Projects List Collapsible Area */}
            <AnimatePresence>
                {isExpanded && (
                    <MotionDiv
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-6 bg-gray-50/30">
                            <AnimatePresence mode="wait">
                                <MotionDiv
                                    key={activeTab}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    className="space-y-4"
                                >
                                    {filteredProjects.length > 0 ? (
                                        filteredProjects.map(project => (
                                            <ProjectRow
                                                key={project.id}
                                                project={project}
                                                showProgress={true}
                                                showVerified={activeTab === 'completed'}
                                                onClick={() => navigate(`/project/${project.id}`)}
                                            />
                                        ))
                                    ) : (
                                        <div className="text-center py-8 text-gray-400 bg-white rounded-xl border border-dashed border-gray-200">
                                            <p className="text-sm">No {activeTab} projects found for this organization.</p>
                                        </div>
                                    )}
                                </MotionDiv>
                            </AnimatePresence>

                            <div className="mt-4 text-center">
                                <button
                                    onClick={() => navigate(`/organization/${org.id}`)}
                                    className="text-sm font-medium text-brand-600 hover:text-brand-700 flex items-center justify-center mx-auto"
                                >
                                    View Full Organization Details <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </MotionDiv>
    );
};