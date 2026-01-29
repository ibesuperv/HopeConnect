import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { orgService, projectService } from '../services/api';
import type { Organization, Project } from '../types';
import { ProjectRow } from '../components/ProjectRow';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { Building2, Mail, MapPin, Edit2, Trash2, Plus, Clock, PlayCircle, CheckCircle2, ArrowLeft, Calendar, Search, Users } from 'lucide-react';

export const OrganizationDetails = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { token, user } = useAuth();

    const [org, setOrg] = useState<Organization | null>(null);
    const [projects, setProjects] = useState<Project[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'planned' | 'active' | 'completed'>('active');
    const [searchTerm, setSearchTerm] = useState('');

    // Edit Modal State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [editForm, setEditForm] = useState({ name: '', registration_no: '', address: '', contact_email: '' });

    // Create Project Form
    const [projectForm, setProjectForm] = useState({
        title: '',
        description: '',
        target_amount: '',
        start_date: '',
        end_date: ''
    });

    const orgId = Number(id);
    // Robust check for ownership
    const isOwner = user?.role === 'ngo_officer' && org && (Number(org.officer_id) === Number(user.id));

    const fetchDetails = async () => {
        if (!token || !orgId) return;
        setLoading(true);
        try {
            const [orgData, projectsData] = await Promise.all([
                orgService.getOrganization(orgId, token),
                projectService.getProjectsByOrg(orgId, token)
            ]);
            setOrg(orgData);
            setProjects(projectsData);
            setEditForm({
                name: orgData.name,
                registration_no: orgData.registration_no || '',
                address: orgData.address || '',
                contact_email: orgData.contact_email
            });

            // Fetch Stats
            try {
                const statsData = (user?.role === 'ngo_officer' && Number(orgData.officer_id) === Number(user?.id))
                    ? await orgService.getOrganizationStats(orgId, token)
                    : await orgService.getOrganizationSummary(orgId, token);
                setStats(statsData);
            } catch (e) {
                console.error("Stats not available");
            }

        } catch (error) {
            console.error("Failed to fetch org details");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDetails();
    }, [orgId, token, user?.id]);

    const handleUpdateOrg = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token || !org) return;
        try {
            await orgService.updateOrganization(org.id, editForm, token);
            setIsEditModalOpen(false);
            fetchDetails();
        } catch (error) {
            alert("Failed to update organization");
        }
    };

    const handleDeleteOrg = async () => {
        if (!token || !org) return;

        if (projects.length > 0) {
            alert("Cannot delete organization with existing projects. Please delete projects first.");
            return;
        }

        if (window.confirm("Are you sure you want to delete this organization? This action cannot be undone.")) {
            try {
                await orgService.deleteOrganization(org.id, token);
                navigate('/my-organizations');
            } catch (error: any) {
                alert(error.message || "Failed to delete organization");
            }
        }
    };

    const handleCreateProject = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token || !org) return;

        const amount = parseFloat(projectForm.target_amount);
        if (isNaN(amount) || amount <= 0) {
            alert("Please enter a valid target amount");
            return;
        }

        if (!projectForm.start_date || !projectForm.end_date) {
            alert("Please select both start and end dates");
            return;
        }

        const payload = {
            title: projectForm.title,
            description: projectForm.description,
            target_amount: amount,
            start_date: projectForm.start_date,
            end_date: projectForm.end_date,
            organization_id: org.id
        };

        try {
            await projectService.createProject(payload, token);
            setIsProjectModalOpen(false);
            setProjectForm({ title: '', description: '', target_amount: '', start_date: '', end_date: '' });
            fetchDetails();
        } catch (error) {
            alert('Failed to create project.');
        }
    };

    const filteredProjects = projects.filter(p => {
        const matchesTab = p.status === activeTab;
        const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (p.description || '').toLowerCase().includes(searchTerm.toLowerCase());
        return matchesTab && matchesSearch;
    });

    const getTabStyle = (tab: typeof activeTab) => {
        const base = "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 border whitespace-nowrap";
        if (activeTab === tab) {
            return `${base} bg-white text-brand-900 border-brand-200 shadow-sm ring-1 ring-brand-100`;
        }
        return `${base} border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100`;
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-[50vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-600"></div>
            </div>
        );
    }

    if (!org) {
        return <div className="text-center p-10">Organization not found</div>;
    }

    const officerName = org.officer?.username || `NGO Officer`;
    const officerImage = org.officer?.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${officerName}`;
    const formattedCreatedDate = new Date(org.created_at || Date.now()).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    return (
        <div className="space-y-6 pb-12 max-w-full overflow-x-hidden">
            <button onClick={() => navigate(-1)} className="flex items-center text-gray-500 hover:text-gray-700 mb-2">
                <ArrowLeft size={16} className="mr-1" /> Back
            </button>

            {/* Header Card */}
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="h-32 bg-gradient-to-r from-brand-700 to-brand-500 relative">
                    <div className="absolute inset-0 bg-white/5 pattern-grid-lg"></div>
                </div>
                <div className="px-8 pb-8">
                    <div className="relative flex flex-col md:flex-row justify-between items-start md:items-end -mt-12 mb-6">
                        <div className="flex items-end">
                            <div className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-white flex items-center justify-center text-brand-500">
                                <Building2 size={40} />
                            </div>
                            <div className="ml-4 mb-1">
                                <h1 className="text-3xl font-bold text-gray-900">{org.name}</h1>
                                <div className="flex flex-wrap items-center text-gray-500 text-sm mt-1 gap-4">
                                    <span className="flex items-center bg-gray-100 px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide text-gray-700 border border-gray-200">
                                        {org.registration_no || 'Reg: Pending'}
                                    </span>
                                    <span className="flex items-center text-gray-500">
                                        <Calendar size={14} className="mr-1" />
                                        Founded {formattedCreatedDate}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 mt-4 md:mt-0">
                            {/* Profile Link */}
                            <Link
                                to={`/u/${org.officer_id}`}
                                className="group flex items-center bg-white hover:bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-xl transition-all shadow-sm"
                            >
                                <img src={officerImage} alt="Officer" className="w-8 h-8 rounded-full border border-gray-100 mr-2" />
                                <div className="text-left">
                                    <span className="block text-[10px] text-gray-400 font-bold uppercase">Managed By</span>
                                    <span className="block text-xs font-bold text-gray-700 group-hover:text-brand-600">{officerName}</span>
                                </div>
                            </Link>

                            {isOwner && (
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setIsEditModalOpen(true)} className="w-auto px-4 py-2 bg-white text-gray-700 border-gray-300 hover:bg-gray-50">
                                        <Edit2 size={16} className="mr-2" /> Edit
                                    </Button>
                                    <Button variant="outline" onClick={handleDeleteOrg} className="w-auto px-4 py-2 text-red-600 hover:bg-red-50 border-red-100 bg-white hover:border-red-200">
                                        <Trash2 size={16} className="mr-2" /> Delete
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-gray-100">
                        <div className="flex items-start">
                            <div className="bg-brand-50 p-2 rounded-lg text-brand-600 mr-3 border border-brand-100">
                                <Mail size={18} />
                            </div>
                            <div className="overflow-hidden">
                                <span className="block text-xs text-gray-400 uppercase font-bold tracking-wider">Contact</span>
                                <span className="text-gray-900 font-medium text-sm break-all">{org.contact_email}</span>
                            </div>
                        </div>
                        <div className="flex items-start">
                            <div className="bg-brand-50 p-2 rounded-lg text-brand-600 mr-3 border border-brand-100">
                                <MapPin size={18} />
                            </div>
                            <div>
                                <span className="block text-xs text-gray-400 uppercase font-bold tracking-wider">Address</span>
                                <span className="text-gray-900 font-medium text-sm">{org.address || 'N/A'}</span>
                            </div>
                        </div>

                        {/* Stats */}
                        <div className="lg:col-span-2 flex flex-col sm:flex-row justify-end gap-4">
                            <div className="flex-1 bg-gray-50 px-4 py-3 rounded-xl border border-gray-100 text-center">
                                <span className="block text-xs text-gray-500 uppercase font-bold mb-1">Total Impact</span>
                                <span className="text-xl font-bold text-green-700">₹{stats?.totalDonations?.toLocaleString() || '0'}</span>
                            </div>
                            <div className="flex-1 bg-gray-50 px-4 py-3 rounded-xl border border-gray-100 text-center">
                                <span className="block text-xs text-gray-500 uppercase font-bold mb-1">Projects</span>
                                <span className="text-xl font-bold text-brand-700">{projects.length}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Projects Section Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-8">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                    Projects <span className="ml-3 text-sm font-medium bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full border border-gray-200">{filteredProjects.length}</span>
                </h2>

                {isOwner && (
                    <Button onClick={() => setIsProjectModalOpen(true)} className="w-full md:w-auto px-6 bg-brand-600 text-black hover:bg-brand-700">
                        <Plus size={18} className="mr-2" /> Create New Project
                    </Button>
                )}
            </div>

            {/* Search and Tabs Bar */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                {/* Search */}
                <div className="relative w-full md:max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search projects by title or description..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-white shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Tabs */}
                <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto overflow-x-auto min-w-fit border border-gray-200">
                    <button onClick={() => setActiveTab('planned')} className={getTabStyle('planned')}>
                        <Clock size={16} /> Planned
                    </button>
                    <button onClick={() => setActiveTab('active')} className={getTabStyle('active')}>
                        <PlayCircle size={16} /> Active
                    </button>
                    <button onClick={() => setActiveTab('completed')} className={getTabStyle('completed')}>
                        <CheckCircle2 size={16} /> Completed
                    </button>
                </div>
            </div>

            {/* Projects List */}
            <div className="space-y-4">
                {filteredProjects.length > 0 ? (
                    filteredProjects.map(project => (
                        <ProjectRow
                            key={project.id}
                            project={project}
                            showProgress={true}
                            showVerified={activeTab === 'completed'}
                            showDates={true}
                            onClick={() => navigate(`/project/${project.id}`)}
                        />
                    ))
                ) : (
                    <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100">
                            {activeTab === 'planned' ? <Clock size={32} className="text-gray-300" /> :
                                activeTab === 'active' ? <PlayCircle size={32} className="text-gray-300" /> :
                                    <CheckCircle2 size={32} className="text-gray-300" />}
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">No {activeTab} projects found</h3>
                        <p className="text-gray-500 mt-1 max-w-sm mx-auto">
                            {searchTerm
                                ? "No projects match your search criteria."
                                : `This organization hasn't listed any ${activeTab} projects yet.`}
                        </p>
                        {isOwner && !searchTerm && activeTab === 'planned' && (
                            <div className="mt-4">
                                <Button onClick={() => setIsProjectModalOpen(true)} variant="secondary" className="w-auto px-6">
                                    Start your first project
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Edit Org Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Update Organization Details"
            >
                <form onSubmit={handleUpdateOrg} className="space-y-4">
                    <Input
                        label="Organization Name"
                        value={editForm.name}
                        onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                        required
                    />
                    <Input
                        label="Registration Number"
                        value={editForm.registration_no}
                        onChange={e => setEditForm({ ...editForm, registration_no: e.target.value })}
                    />
                    <Input
                        label="Official Contact Email"
                        type="email"
                        value={editForm.contact_email}
                        onChange={e => setEditForm({ ...editForm, contact_email: e.target.value })}
                        required
                    />
                    <Input
                        label="Headquarters Address"
                        value={editForm.address}
                        onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                    />
                    <div className="pt-2">
                        <Button type="submit" className="bg-brand-600 text-black hover:bg-brand-700">Update Organization</Button>
                    </div>
                </form>
            </Modal>

            {/* Create Project Modal */}
            <Modal
                isOpen={isProjectModalOpen}
                onClose={() => setIsProjectModalOpen(false)}
                title="Create New Project"
            >
                <form onSubmit={handleCreateProject} className="space-y-4">
                    <div className="bg-brand-50 p-3 rounded-lg flex items-start mb-2 border border-brand-100">
                        <Building2 size={16} className="text-brand-600 mt-0.5 mr-2" />
                        <p className="text-xs text-brand-800">
                            Creating project for: <strong>{org.name}</strong>
                        </p>
                    </div>

                    <Input
                        label="Project Title"
                        value={projectForm.title}
                        onChange={e => setProjectForm({ ...projectForm, title: e.target.value })}
                        required
                        placeholder="e.g. Clean Water for Village X"
                    />
                    <Input
                        label="Target Amount (₹)"
                        type="number"
                        value={projectForm.target_amount}
                        onChange={e => setProjectForm({ ...projectForm, target_amount: e.target.value })}
                        required
                        placeholder="50000"
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label="Start Date"
                            type="date"
                            value={projectForm.start_date}
                            onChange={e => setProjectForm({ ...projectForm, start_date: e.target.value })}
                            required
                        />
                        <Input
                            label="End Date"
                            type="date"
                            value={projectForm.end_date}
                            onChange={e => setProjectForm({ ...projectForm, end_date: e.target.value })}
                            required
                        />
                    </div>

                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea
                            className="w-full rounded-lg border border-gray-300 focus:ring-brand-500 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
                            rows={4}
                            value={projectForm.description}
                            onChange={e => setProjectForm({ ...projectForm, description: e.target.value })}
                            placeholder="Detailed description of the project goals, impact, and execution plan..."
                        ></textarea>
                    </div>
                    <div className="pt-2">
                        <Button type="submit" className="bg-brand-600 text-black hover:bg-brand-700">Create Project</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};