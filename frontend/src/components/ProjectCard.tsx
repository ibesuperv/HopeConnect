import React, { useEffect, useState } from 'react';
import type { Project, ProjectStats } from '../types';
import { projectService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ProgressBar } from './ProgressBar';
import { Building2, Calendar, Target, CheckCircle2 } from 'lucide-react';

interface ProjectCardProps {
    project: Project;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
    const { token } = useAuth();
    const [stats, setStats] = useState<ProjectStats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        const fetchStats = async () => {
            if (!token) return;
            try {
                const data = await projectService.getProjectStats(project.id, token);
                if (mounted) setStats(data);
            } catch (error) {
                console.error('Failed to fetch stats for project', project.id);
            } finally {
                if (mounted) setLoading(false);
            }
        };
        fetchStats();
        return () => { mounted = false; };
    }, [project.id, token]);

    const progress = stats
        ? (stats.verified_on_chain / Number(stats.target_amount)) * 100
        : 0;

    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col h-full">
            <div className="p-5 flex-1">
                <div className="flex items-start justify-between mb-2">
                    <div>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mb-2 ${project.status === 'active' ? 'bg-green-100 text-green-800' :
                                project.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                                    'bg-gray-100 text-gray-800'
                            }`}>
                            {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
                        </span>
                        <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{project.title}</h3>
                    </div>
                    <div className="bg-brand-50 p-2 rounded-lg text-brand-600">
                        <Building2 size={18} />
                    </div>
                </div>

                {project.organization && (
                    <p className="text-sm text-gray-500 mb-4 flex items-center">
                        <span className="font-medium text-gray-700">{project.organization.name}</span>
                    </p>
                )}

                <p className="text-sm text-gray-600 mb-4 line-clamp-2 min-h-[40px]">
                    {project.description || "No description provided."}
                </p>

                {loading ? (
                    <div className="space-y-2 animate-pulse">
                        <div className="h-2 bg-gray-100 rounded"></div>
                        <div className="flex justify-between">
                            <div className="h-3 w-16 bg-gray-100 rounded"></div>
                            <div className="h-3 w-16 bg-gray-100 rounded"></div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3">
                        <ProgressBar progress={progress} showLabel />

                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-gray-50 p-2 rounded border border-gray-100">
                                <span className="text-gray-400 block mb-0.5">Target</span>
                                <span className="font-semibold text-gray-900">₹{Number(project.target_amount).toLocaleString()}</span>
                            </div>
                            <div className="bg-green-50 p-2 rounded border border-green-100">
                                <span className="text-green-600 block mb-0.5">Raised</span>
                                <span className="font-semibold text-green-700">₹{stats?.verified_on_chain.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex justify-between items-center text-xs text-gray-500">
                <span className="flex items-center">
                    <Calendar size={14} className="mr-1.5" />
                    {new Date(project.created_at || Date.now()).toLocaleDateString()}
                </span>
                <button className="text-brand-600 font-medium hover:text-brand-700 transition-colors">
                    View Details
                </button>
            </div>
        </div>
    );
};