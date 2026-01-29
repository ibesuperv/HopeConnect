import React, { useEffect, useState } from 'react';
import type { Project, ProjectStats } from '../types';
import { projectService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ProgressBar } from './ProgressBar';
import { ShieldCheck, Target, AlertCircle, Calendar, Flame, CheckCircle } from 'lucide-react';

interface ProjectRowProps {
  project: Project;
  showProgress?: boolean;
  showVerified?: boolean;
  showDates?: boolean;
  onClick?: () => void;
}

export const ProjectRow: React.FC<ProjectRowProps> = ({ project, showProgress, showVerified, showDates = true, onClick }) => {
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
        console.error('Failed to fetch stats');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchStats();
    return () => { mounted = false; };
  }, [project.id, token]);

  const target = Number(project.target_amount);
  const collected = stats ? stats.verified_on_chain : 0;
  const progress = target > 0 ? (collected / target) * 100 : 0;

  const isFullyFunded = collected >= target;
  const isUrgent = project.status === 'active' && !isFullyFunded;

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'TBD';
    return new Date(dateString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div
      onClick={onClick}
      className={`flex flex-col sm:flex-row sm:items-start justify-between p-5 bg-white rounded-xl border border-gray-200 shadow-sm transition-all gap-5 ${onClick ? 'cursor-pointer hover:shadow-md hover:border-brand-300 hover:bg-gray-50/30' : ''
        }`}
    >
      <div className="flex-1 space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h4 className="text-lg font-bold text-gray-900 group-hover:text-brand-700 transition-colors">{project.title}</h4>

          <div className="flex gap-2">
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full uppercase font-bold tracking-wide border ${project.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' :
                project.status === 'completed' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                  'bg-yellow-50 text-yellow-700 border-yellow-200'
              }`}>
              {project.status}
            </span>

            {/* Badges for Active Projects */}
            {project.status === 'active' && !loading && (
              <>
                {isUrgent ? (
                  <span className="flex items-center text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wide bg-red-50 text-red-700 border border-red-200">
                    <Flame size={10} className="mr-1" /> Urgent
                  </span>
                ) : (
                  <span className="flex items-center text-[10px] px-2 py-0.5 rounded-full uppercase font-bold tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle size={10} className="mr-1" /> Funded
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">{project.description || "No description provided."}</p>

        {showDates && (project.start_date || project.end_date) && (
          <div className="flex items-center text-xs text-gray-500 mt-2 font-medium">
            <Calendar size={14} className="mr-1.5 text-gray-400" />
            <span>
              {formatDate(project.start_date)} — {formatDate(project.end_date)}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 min-w-[220px] sm:items-end border-t sm:border-t-0 border-gray-100 pt-3 sm:pt-0">
        {loading ? (
          <div className="h-2 w-24 bg-gray-200 rounded animate-pulse"></div>
        ) : (
          <>
            {(showProgress || project.status === 'active') && (
              <div className="w-full">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className={`font-bold text-sm ${isFullyFunded ? 'text-green-700' : 'text-brand-700'}`}>
                    ₹{collected.toLocaleString()}
                  </span>
                  <span className="text-gray-500">of ₹{target.toLocaleString()}</span>
                </div>
                <ProgressBar progress={progress} height={8} colorClass="bg-green-600" />
              </div>
            )}

            {showVerified && (
              <div className="flex items-center text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-100 w-fit">
                <ShieldCheck size={16} className="mr-1.5" />
                <span className="text-xs font-bold uppercase tracking-wide">Verified on Chain</span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};