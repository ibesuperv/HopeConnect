import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectService, orgService, donationService } from '../services/api';
import type { Project, ProjectStats, Donation } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { ProgressBar } from '../components/ProgressBar';
import { 
  Building2, Link as LinkIcon, ShieldCheck, 
  Clock, ArrowLeft, Heart, Edit2, Trash2, CheckCircle, 
  AlertCircle, DollarSign, Wallet, Target, Database,
  Search, User, Copy, Check, AlertTriangle, Receipt, Upload, ExternalLink, ArrowRight
} from 'lucide-react';

export const ProjectDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  
  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<ProjectStats | null>(null);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Ownership State
  const [isOwner, setIsOwner] = useState(false);
  
  // Interaction States
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  
  // Edit Form
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    target_amount: '',
    start_date: '',
    end_date: ''
  });

  // Donation Form
  const [donationForm, setDonationForm] = useState({ 
    amount: '', 
    paymentRef: '', 
    isAnonymous: false 
  });
  const [donationSuccess, setDonationSuccess] = useState<{ trackingId?: string } | null>(null);
  const [donationError, setDonationError] = useState<string | null>(null);
  const [isDonating, setIsDonating] = useState(false);

  // Management / Filter
  const [activeTab, setActiveTab] = useState<'verified' | 'pending'>('verified');
  const [donorSearch, setDonorSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');

  const fetchProjectData = async () => {
    if (!token || !id) return;
    setLoading(true);
    try {
      // 1. Fetch Project Details
      const projData = await projectService.getProject(Number(id), token);
      setProject(projData);

      // 2. Determine Ownership
      let ownerCheck = false;
      if (user?.role === 'ngo_officer' && projData.organization_id) {
         try {
             const orgData = await orgService.getOrganization(projData.organization_id, token);
             if (Number(orgData.officer_id) === Number(user.id)) {
                 setIsOwner(true);
                 ownerCheck = true;
             }
         } catch (err) {
             console.warn("Could not verify organization ownership", err);
         }
      }

      // 3. Fetch Stats
      const statsData = await projectService.getProjectStats(Number(id), token);
      setStats(statsData);
      
      // 4. Fetch Donations
      if (ownerCheck) {
          try {
            const fullList = await donationService.getProjectDonations(Number(id), token);
            setDonations(fullList);
          } catch (e) {
            console.error("Failed to fetch NGO donations", e);
            setDonations([]);
          }
      } else {
          // Public/Donor view gets the public list
          try {
            const publicList = await donationService.getPublicProjectDonors(Number(id), token);
            const mappedList = publicList.map((d: any, idx) => ({
                id: d.id || idx,
                amount: d.amount,
                donor: { username: d.name },
                created_at: d.donated_at,
                status: d.status || 'verified',
                is_anonymous: d.name === 'Anonymous',
                project_id: Number(id)
            } as Donation));
            setDonations(mappedList);
          } catch (e) {
             console.error("Failed to fetch public donations", e);
             setDonations([]);
          }
      }
      
      // Default to verified tab
      setActiveTab('verified');

      // 5. Populate Edit Form
      setEditForm({
        title: projData.title,
        description: projData.description || '',
        target_amount: String(projData.target_amount),
        start_date: projData.start_date ? new Date(projData.start_date).toISOString().split('T')[0] : '',
        end_date: projData.end_date ? new Date(projData.end_date).toISOString().split('T')[0] : ''
      });

    } catch (error) {
      console.error("Failed to fetch project details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [id, token, user?.id]);

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !project) return;
    try {
      await projectService.updateProject(project.id, editForm, token);
      setIsEditModalOpen(false);
      fetchProjectData();
      alert("Project updated successfully");
    } catch (error: any) {
      alert(error.message || "Failed to update project");
    }
  };

  const handleDeleteProject = async () => {
    if (!token || !project) return;
    if (stats && (stats.verified_on_chain > 0 || stats.total_disbursed > 0)) {
        alert("This project has recorded financial activity on the blockchain and cannot be deleted.");
        return;
    }
    if (window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      try {
        await projectService.deleteProject(project.id, token);
        navigate(-1);
      } catch (error: any) {
        alert(error.message || "Failed to delete project");
      }
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!token || !project) return;
    if (window.confirm("Change project status?")) {
        try {
            await projectService.updateStatus(project.id, newStatus, token);
            fetchProjectData();
        } catch (error: any) {
             alert(error.message || "Failed to update status");
        }
    }
  };

  const handleDonateSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!project) return;
      
      if (!donationForm.paymentRef.trim()) {
          setDonationError("Please enter the payment reference/transaction ID.");
          return;
      }

      setIsDonating(true);
      setDonationError(null);
      
      try {
          const res = await donationService.donate(
              project.id, 
              Number(donationForm.amount), 
              donationForm.isAnonymous,
              donationForm.paymentRef,
              token
          );
          setDonationSuccess(res.is_anonymous ? { trackingId: res.tracking_id } : {});
          fetchProjectData(); 
      } catch (error: any) {
          console.error("Donation failed:", error);
          setDonationError(error.message || "Donation failed. Please try again.");
      } finally {
          setIsDonating(false);
      }
  };

  const handleVerifyDonation = async (donationId: number) => {
      if (!token) return;
      if (window.confirm("Verify this donation and record it on the blockchain?")) {
          try {
              await donationService.verifyDonation(donationId, token);
              fetchProjectData();
          } catch (error: any) {
              alert("Verification failed: " + error.message);
          }
      }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'TBD';
    return new Date(dateString).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const filteredDonations = useMemo(() => {
      let filtered = [...donations];
      // Filter by tab for EVERYONE
      filtered = filtered.filter(d => (d.status || 'verified').toLowerCase() === activeTab);
      
      if (donorSearch) {
          const lower = donorSearch.toLowerCase();
          filtered = filtered.filter(d => 
             (d.donor?.username || 'Anonymous').toLowerCase().includes(lower) || 
             (d.tracking_id || '').toLowerCase().includes(lower)
          );
      }
      filtered.sort((a, b) => {
          if (sortBy === 'amount') return Number(b.amount) - Number(a.amount);
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
      return filtered;
  }, [donations, activeTab, donorSearch, sortBy]);

  const BlockchainStamp = () => (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 align-middle select-none whitespace-nowrap ml-1 my-0.5" title="Secured by Blockchain">
        <ShieldCheck size={10} className="mr-0.5" /> On-Chain
    </span>
  );

  const CopyButton = ({ text }: { text: string }) => {
      const [copied, setCopied] = useState(false);
      const handleCopy = () => {
          navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
      };
      return (
          <button onClick={handleCopy} className="text-brand-600 hover:text-brand-700 p-1">
              {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
      );
  };

  if (loading) {
    return (
        <div className="flex justify-center items-center h-[50vh]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
        </div>
    );
  }

  if (!project) return <div>Project not found</div>;

  const targetAmount = Number(project.target_amount);
  const raisedAmount = Number(project.collected_amount) || stats?.verified_on_chain || 0;
  const progress = targetAmount > 0 ? (raisedAmount / targetAmount) * 100 : 0;
  const canDonate = project.status === 'active' || project.status === 'planned';
  const neededAmount = Math.max(0, targetAmount - raisedAmount);
  
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <button onClick={() => navigate(-1)} className="flex items-center text-gray-500 hover:text-gray-700 transition-colors">
        <ArrowLeft size={16} className="mr-1" /> Back
      </button>

      {/* Header Section */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden p-8 relative">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Building2 size={120} />
        </div>
        
        <div className="flex flex-col md:flex-row justify-between gap-6 relative z-10">
            <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${
                        project.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' :
                        project.status === 'completed' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        'bg-yellow-50 text-yellow-700 border-yellow-200'
                    }`}>
                        {project.status}
                    </span>
                    <span className="flex flex-wrap items-center text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded border border-gray-200">
                        ID: #{project.id} <BlockchainStamp />
                    </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2 break-words leading-tight">{project.title}</h1>
                <div 
                    onClick={() => project.organization && navigate(`/organization/${project.organization.id}`)}
                    className="flex items-center text-brand-600 hover:text-brand-700 cursor-pointer w-fit"
                >
                    <Building2 size={18} className="mr-2 flex-shrink-0" />
                    <span className="font-semibold text-lg">{project.organization?.name}</span>
                </div>
            </div>

            <div className="flex flex-col gap-3 min-w-[220px]">
                {!isOwner && (
                    <div className="bg-brand-50 p-4 rounded-xl border border-brand-100 text-center">
                        <p className="text-sm text-brand-800 font-medium mb-3">Want to support this cause?</p>
                        <Button 
                            onClick={() => {
                                setDonationSuccess(null);
                                setDonationError(null);
                                setDonationForm({ amount: '', paymentRef: '', isAnonymous: false });
                                setIsDonateModalOpen(true);
                            }}
                            className="w-full shadow-lg shadow-brand-500/20"
                            disabled={!canDonate}
                        >
                            <Heart className="mr-2 fill-current" size={18} />
                            {canDonate ? 'Donate Now' : 'Project Closed'}
                        </Button>
                        <div className="text-[10px] text-brand-400 mt-2 flex items-center justify-center">
                            <ShieldCheck size={10} className="mr-1" /> Blockchain Verified
                        </div>
                    </div>
                )}
                {isOwner && (
                    <div className="flex flex-col gap-2 p-4 bg-gray-50 rounded-xl border border-gray-200 shadow-sm">
                        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 text-center">Manage Project</p>
                        <Button variant="outline" onClick={() => setIsEditModalOpen(true)} className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 text-sm py-2">
                            <Edit2 size={14} className="mr-2" /> Edit Details
                        </Button>
                        {project.status === 'planned' && (
                            <Button onClick={() => handleStatusChange('active')} className="bg-emerald-600 hover:bg-emerald-700 text-black border-transparent text-sm py-2">
                                <CheckCircle size={14} className="mr-2" /> Go Live (Active)
                            </Button>
                        )}
                        {project.status === 'active' && (
                            <Button onClick={() => handleStatusChange('completed')} className="bg-blue-600 hover:bg-blue-700 text-black border-transparent text-sm py-2">
                                <CheckCircle size={14} className="mr-2" /> Mark Completed
                            </Button>
                        )}
                        <Button variant="outline" onClick={handleDeleteProject} className="text-red-600 hover:bg-red-50 border-red-200 hover:border-red-300 bg-white text-sm py-2 mt-1">
                            <Trash2 size={14} className="mr-2" /> Delete Project
                        </Button>
                    </div>
                )}
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm relative group">
                    <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wide mb-2">
                        <Target size={14} className="mr-1.5" /> Target
                    </div>
                    <div className="text-xl font-bold text-gray-900 flex flex-wrap items-center">
                        <span className="mr-1">₹{targetAmount.toLocaleString()}</span>
                        <BlockchainStamp />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-green-200 shadow-sm bg-green-50/30">
                    <div className="flex items-center text-green-700 text-xs font-bold uppercase tracking-wide mb-2">
                        <DollarSign size={14} className="mr-1.5" /> Raised
                    </div>
                    <div className="text-xl font-bold text-green-700 flex flex-wrap items-center">
                        <span className="mr-1">₹{raisedAmount.toLocaleString()}</span>
                        <BlockchainStamp />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
                    <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wide mb-2">
                        <Wallet size={14} className="mr-1.5" /> Disbursed
                    </div>
                    <div className="text-xl font-bold text-brand-600 flex flex-wrap items-center">
                        <span className="mr-1">₹{(stats?.total_disbursed || 0).toLocaleString()}</span>
                        <BlockchainStamp />
                    </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
                    <div className="flex items-center text-gray-500 text-xs font-bold uppercase tracking-wide mb-2">
                        <AlertCircle size={14} className="mr-1.5" /> Needed
                    </div>
                    <div className="text-xl font-bold text-gray-900">₹{neededAmount.toLocaleString()}</div>
                </div>
            </div>

             <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                 <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center justify-between">
                    <span>Funding Progress</span>
                    <span className="text-green-600">{Math.min(Math.round(progress), 100)}% Funded</span>
                </h3>
                <ProgressBar progress={progress} height={16} colorClass="bg-green-600" />
                <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center">
                        <ShieldCheck size={14} className="mr-1 text-green-600" />
                        All donations are recorded on-chain
                    </div>
                </div>
             </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                    About this Project
                </h3>
                <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed whitespace-pre-line break-words">
                    {project.description || "No description provided."}
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center">
                        Project Activity
                    </h3>
                    
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <div className="relative flex-grow sm:flex-grow-0">
                            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={14} />
                            <input 
                                type="text"
                                placeholder="Search donors..."
                                className="w-full sm:w-40 pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
                                value={donorSearch}
                                onChange={e => setDonorSearch(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                {/* Main Tabs - Including the New Link to Disbursements */}
                <div className="flex bg-gray-50 p-1 border-b border-gray-100 overflow-x-auto">
                    <button 
                        onClick={() => setActiveTab('verified')}
                        className={`flex-1 min-w-fit px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                            activeTab === 'verified' 
                            ? 'bg-white text-green-700 shadow-sm' 
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Verified Donors
                    </button>
                    <button 
                        onClick={() => setActiveTab('pending')}
                        className={`flex-1 min-w-fit px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                            activeTab === 'pending' 
                            ? 'bg-white text-amber-700 shadow-sm' 
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                    >
                        Pending Verification ({donations.filter(d => (d.status || 'verified').toLowerCase() === 'pending').length})
                    </button>
                    
                    {/* Link to Dedicated Disbursements Page */}
                    <button 
                        onClick={() => navigate(`/project/${project.id}/disbursements`)}
                        className="flex-1 min-w-fit px-4 py-2 text-sm font-medium rounded-lg transition-all text-blue-700 hover:bg-blue-50 flex items-center justify-center gap-1.5"
                    >
                        <Wallet size={14} />
                        Funds Usage & Receipts
                        <ArrowRight size={12} />
                    </button>
                </div>

                <div className="max-h-[400px] overflow-y-auto">
                    <div className="divide-y divide-gray-50">
                        {filteredDonations.length > 0 ? filteredDonations.map(donation => (
                            <div key={donation.id} className="p-4 hover:bg-gray-50 transition-colors flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${
                                        donation.is_anonymous ? 'bg-gray-200 text-gray-500' : 'bg-brand-100 text-brand-600'
                                    }`}>
                                        {donation.is_anonymous ? '?' : (donation.donor?.username.charAt(0).toUpperCase() || <User size={18}/>)}
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">
                                            {donation.is_anonymous ? (
                                                <span className="italic text-gray-500">Anonymous Donor</span>
                                            ) : (
                                                donation.donor?.username
                                            )}
                                        </p>
                                        <div className="flex flex-col sm:flex-row sm:items-center text-xs text-gray-500 gap-1 sm:gap-0">
                                            <span>{new Date(donation.created_at).toLocaleDateString()}</span>
                                            {donation.payment_ref && isOwner && (
                                                <>
                                                    <span className="hidden sm:inline mx-1">•</span>
                                                    <span className="font-mono bg-gray-100 px-1 rounded">Ref: {donation.payment_ref}</span>
                                                </>
                                            )}
                                        </div>
                                        {donation.is_anonymous && isOwner && donation.tracking_id && (
                                            <p className="text-[10px] bg-gray-100 px-1 rounded border border-gray-200 w-fit mt-0.5">
                                                Track ID: {donation.tracking_id}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold text-green-700 flex items-center justify-end">
                                        ₹{Number(donation.amount).toLocaleString()}
                                        <BlockchainStamp />
                                    </div>
                                    {isOwner && activeTab === 'pending' ? (
                                        <button 
                                            onClick={() => handleVerifyDonation(donation.id)}
                                            className="mt-1 text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded hover:bg-amber-200 transition-colors font-medium border border-amber-200"
                                        >
                                            Verify Now
                                        </button>
                                    ) : (
                                        <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${
                                            (donation.status || 'verified').toLowerCase() === 'verified' ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'
                                        }`}>
                                            {donation.status || 'Verified'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )) : (
                            <div className="p-8 text-center text-gray-400 text-sm">
                                {isOwner 
                                    ? `No ${activeTab} donations match your search.` 
                                    : `No ${activeTab} donations to display.`}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Timeline</h3>
                <div className="space-y-6 relative">
                     <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gray-100"></div>
                     <div className="relative pl-10">
                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center border-2 border-white shadow-sm">
                            <Clock size={12} />
                        </div>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-wide mb-0.5">Start Date</p>
                        <p className="text-sm font-semibold text-gray-900">{formatDate(project.start_date)}</p>
                     </div>
                     <div className="relative pl-10">
                        <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center border-2 border-white shadow-sm">
                            <CheckCircle size={12} />
                        </div>
                        <p className="text-xs text-gray-500 font-bold uppercase tracking-wide mb-0.5">Target End Date</p>
                        <p className="text-sm font-semibold text-gray-900">{formatDate(project.end_date)}</p>
                     </div>
                </div>
            </div>
            
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 p-6 rounded-2xl text-black shadow-lg overflow-hidden relative">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Database size={100} />
                </div>
                <h3 className="font-bold text-lg mb-2 relative z-10">Transparency Promise</h3>
                <p className="text-gray-300 text-sm mb-4 relative z-10">
                    Every rupee donated to this project is tracked. You will receive notifications when funds are disbursed by the NGO.
                </p>
                <div className="flex items-center text-xs font-mono text-brand-300 relative z-10">
                    <LinkIcon size={12} className="mr-2" />
                    Immutable Blockchain Record
                </div>
            </div>
        </div>
      </div>

      {/* Edit Modal (NGO Only) */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Project Details"
      >
        <form onSubmit={handleUpdateProject} className="space-y-4">
            <Input 
                label="Project Title" 
                value={editForm.title} 
                onChange={e => setEditForm({...editForm, title: e.target.value})} 
                required
            />
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea 
                    className="w-full rounded-lg border border-gray-300 focus:ring-brand-500 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
                    rows={4}
                    value={editForm.description}
                    onChange={e => setEditForm({...editForm, description: e.target.value})}
                ></textarea>
            </div>
            <Input 
                label="Target Amount (₹)" 
                type="number"
                value={editForm.target_amount} 
                onChange={e => setEditForm({...editForm, target_amount: e.target.value})} 
                required
            />
             <div className="grid grid-cols-2 gap-4">
                <Input 
                    label="Start Date" 
                    type="date"
                    value={editForm.start_date} 
                    onChange={e => setEditForm({...editForm, start_date: e.target.value})} 
                    required
                />
                <Input 
                    label="End Date" 
                    type="date"
                    value={editForm.end_date} 
                    onChange={e => setEditForm({...editForm, end_date: e.target.value})} 
                    required
                />
            </div>
            <div className="pt-2">
                <Button type="submit" className="bg-brand-600 text-black hover:bg-brand-700">Save Changes</Button>
            </div>
        </form>
      </Modal>

      {/* Donation Modal */}
      <Modal 
        isOpen={isDonateModalOpen} 
        onClose={() => { setIsDonateModalOpen(false); setDonationSuccess(null); setDonationError(null); }}
        title="Make a Donation"
      >
        {donationSuccess ? (
             <div className="text-center space-y-4 py-4">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Thank You!</h3>
                <p className="text-gray-600">Your donation has been recorded.</p>
                {donationSuccess.trackingId && (
                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-left mt-4">
                        <p className="text-xs font-bold text-gray-500 uppercase mb-1">Your Tracking ID</p>
                        <div className="flex items-center justify-between bg-white p-2 border border-gray-300 rounded-lg">
                            <code className="text-sm font-mono text-gray-800">{donationSuccess.trackingId}</code>
                            <CopyButton text={donationSuccess.trackingId} />
                        </div>
                        <p className="text-xs text-red-500 mt-2">
                            * Please save this ID to track your anonymous donation status.
                        </p>
                    </div>
                )}
                <Button onClick={() => setIsDonateModalOpen(false)} className="mt-4">Close</Button>
             </div>
        ) : (
            <form onSubmit={handleDonateSubmit} className="space-y-4">
                {donationError && (
                    <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-start text-sm">
                        <AlertTriangle size={18} className="mr-2 flex-shrink-0 mt-0.5" />
                        <span>{donationError}</span>
                    </div>
                )}
                
                <Input 
                    label="Amount (₹)" 
                    type="number"
                    min="1"
                    value={donationForm.amount} 
                    onChange={e => setDonationForm({...donationForm, amount: e.target.value})} 
                    required
                    placeholder="Enter amount"
                />
                
                <Input 
                    label="Payment Reference / Transaction ID" 
                    type="text"
                    value={donationForm.paymentRef} 
                    onChange={e => setDonationForm({...donationForm, paymentRef: e.target.value})} 
                    required
                    icon={<Receipt size={18} />}
                    placeholder="e.g. UPI Ref, Bank Txn ID"
                />
                
                <div className="flex items-center space-x-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <input 
                        type="checkbox" 
                        id="anon-check"
                        className="h-4 w-4 text-brand-600 focus:ring-brand-500 border-gray-300 rounded"
                        checked={donationForm.isAnonymous}
                        onChange={e => setDonationForm({...donationForm, isAnonymous: e.target.checked})}
                    />
                    <label htmlFor="anon-check" className="text-sm font-medium text-gray-700 select-none">
                        Donate Anonymously
                    </label>
                </div>
                {donationForm.isAnonymous && (
                    <p className="text-xs text-gray-500 px-1">
                        We will generate a unique tracking ID for you to check your donation status later.
                    </p>
                )}

                <div className="pt-2">
                    <Button type="submit" isLoading={isDonating} className="bg-brand-600 text-black hover:bg-brand-700">
                        Confirm Donation
                    </Button>
                </div>
            </form>
        )}
      </Modal>
    </div>
  );
};