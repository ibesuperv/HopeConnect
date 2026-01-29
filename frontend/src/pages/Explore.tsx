import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { projectService } from '../services/api';
import type { Project } from '../types';
import { ProjectRow } from '../components/ProjectRow';
import { Search, Compass, Layers, ChevronDown, Building2, ArrowUpDown, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const Explore = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'planned' | 'active' | 'completed'>('active');
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState<'default' | 'urgent' | 'funded'>('default');

    useEffect(() => {
        const fetchProjects = async () => {
            if (!token) return;
            try {
                const data = await projectService.getAllProjects(token);
                setProjects(data);
            } catch (error) {
                console.error("Failed to fetch projects");
            } finally {
                setLoading(false);
            }
        };
        fetchProjects();
    }, [token]);

    const filteredProjects = projects.filter(p => {
        const matchesSearch =
            p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (p.organization?.name || '').toLowerCase().includes(searchTerm.toLowerCase());

        return matchesSearch && p.status === activeTab;
    });

    // Sorting Logic
    const sortedProjects = [...filteredProjects].sort((a, b) => {
        if (activeTab !== 'active') return 0;
        if (sortBy === 'default') return 0;

        const collectedA = Number(a.collected_amount || 0);
        const targetA = Number(a.target_amount || 1);
        const percentA = (collectedA / targetA);

        const collectedB = Number(b.collected_amount || 0);
        const targetB = Number(b.target_amount || 1);
        const percentB = (collectedB / targetB);

        if (sortBy === 'urgent') {
            const isFullA = collectedA >= targetA;
            const isFullB = collectedB >= targetB;

            if (isFullA && !isFullB) return 1;
            if (!isFullA && isFullB) return -1;

            return percentA - percentB;
        }

        if (sortBy === 'funded') {
            return percentB - percentA;
        }

        return 0;
    });

    const groupedProjects = sortedProjects.reduce((acc, project) => {
        // Only group by org if the org object exists
        if (!project.organization) return acc;

        const orgId = project.organization.id;
        if (!acc[orgId]) {
            acc[orgId] = {
                orgName: project.organization.name,
                projects: []
            };
        }
        acc[orgId].projects.push(project);
        return acc;
    }, {} as Record<number, { orgName: string, projects: Project[] }>);

    const getTabStyle = (tab: typeof activeTab) => {
        const base = "px-4 py-2 rounded-lg text-sm font-medium transition-all";
        if (activeTab === tab) {
            return `${base} bg-white text-brand-700 shadow-sm ring-1 ring-gray-200`;
        }
        return `${base} text-gray-500 hover:text-gray-700 hover:bg-gray-200/50`;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                        <Compass className="mr-3 text-brand-600" size={32} />
                        Explore Projects
                    </h1>
                    <p className="text-gray-500 mt-1">Browse organizations and their initiatives.</p>
                </div>

                <div className="flex bg-gray-100 p-1 rounded-xl overflow-x-auto max-w-full">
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
            </div>

            {/* Controls Bar */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search projects..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {activeTab === 'active' && (
                    <div className="relative min-w-[200px]">
                        <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none">
                            <ArrowUpDown size={18} />
                        </div>
                        <select
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-white appearance-none cursor-pointer"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as any)}
                        >
                            <option value="default">Sort by: Default</option>
                            <option value="urgent">Urgent Funding Needed</option>
                            <option value="funded">Most Funded</option>
                        </select>
                    </div>
                )}
            </div>

            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse"></div>
                    ))}
                </div>
            ) : Object.keys(groupedProjects).length > 0 ? (
                <div className="space-y-4">
                    {Object.entries(groupedProjects).map(([orgId, data]) => (
                        <ExploreOrgGroup
                            key={orgId}
                            orgId={Number(orgId)}
                            data={data}
                            navigate={navigate}
                            activeTab={activeTab}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                    <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                        <Layers size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">No {activeTab} projects found</h3>
                    <p className="text-gray-500 max-w-sm mx-auto mt-2">
                        We couldn't find any projects matching your criteria.
                    </p>
                </div>
            )}
        </div>
    );
};

const ExploreOrgGroup = ({ orgId, data, navigate, activeTab }: any) => {
    // Default to expanded in Explore view
    const [isExpanded, setIsExpanded] = useState(true);

    return (
        <MotionDiv
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm"
        >
            <div className="w-full flex items-center justify-between p-5 bg-white border-b border-gray-50/50">
                {/* Organization Details - Click to Visit */}
                <div
                    onClick={() => navigate(`/organization/${orgId}`)}
                    className="flex items-center space-x-4 cursor-pointer group flex-1"
                >
                    <div className="bg-brand-50 p-3 rounded-xl text-brand-600 group-hover:bg-brand-100 transition-colors">
                        <Building2 size={24} />
                    </div>
                    <div className="text-left">
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-brand-600 flex items-center gap-2 transition-colors">
                            {data.orgName}
                            <ExternalLink size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-brand-400" />
                        </h3>
                        <p className="text-sm text-gray-500">
                            {data.projects.length} {activeTab} Projects
                        </p>
                    </div>
                </div>

                {/* Collapse Button */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        setIsExpanded(!isExpanded);
                    }}
                    className={`p-2 rounded-full transition-all duration-200 hover:bg-gray-100 ${isExpanded ? 'bg-gray-50 text-gray-600 rotate-180' : 'text-gray-400'
                        }`}
                    aria-label={isExpanded ? "Collapse" : "Expand"}
                >
                    <ChevronDown size={20} />
                </button>
            </div>

            <AnimatePresence initial={false}>
                {isExpanded && (
                    <MotionDiv
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="overflow-hidden bg-gray-50/30"
                    >
                        <div className="p-4 space-y-3">
                            {data.projects.map((project: Project) => (
                                <ProjectRow
                                    key={project.id}
                                    project={project}
                                    showProgress={true}
                                    showVerified={activeTab === 'completed'}
                                    showDates={true}
                                    onClick={() => navigate(`/project/${project.id}`)}
                                />
                            ))}
                            <div className="pt-2 flex justify-center">
                                <button
                                    onClick={() => navigate(`/organization/${orgId}`)}
                                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 uppercase tracking-wide hover:underline"
                                >
                                    View Organization Profile
                                </button>
                            </div>
                        </div>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </MotionDiv>
    );
};