import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { orgService } from '../services/api';
import type { Organization } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { Plus, Building2, ChevronRight, Settings, LayoutDashboard, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const MyOrganizations = () => {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [orgs, setOrgs] = useState<Organization[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Modals
    const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
    const [orgForm, setOrgForm] = useState({ name: '', registration_no: '', address: '', contact_email: '' });

    const fetchData = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const orgsData = await orgService.getMyOrganizations(token);
            setOrgs(orgsData);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [token]);

    const handleCreateOrg = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        try {
            await orgService.createOrganization(orgForm, token);
            setIsOrgModalOpen(false);
            setOrgForm({ name: '', registration_no: '', address: '', contact_email: '' });
            fetchData();
        } catch (error) {
            console.error(error);
            alert('Failed to create organization. Please check details.');
        }
    };

    const filteredOrgs = orgs.filter(org =>
        org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (org.registration_no || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8 max-w-full overflow-x-hidden">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                <div className="max-w-full">
                    <h1 className="text-2xl font-bold text-gray-900">Organization Management</h1>
                    <p className="text-gray-500 mt-1">Oversee your entities and track project progress.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                    <div className="relative w-full sm:w-auto flex-grow">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search organizations..."
                            className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all bg-gray-50/50"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    {/* Added fallback bg-blue-600 to ensure visibility if brand config fails */}
                    <Button
                        onClick={() => setIsOrgModalOpen(true)}
                        className="w-full sm:w-auto px-5 shrink-0 bg-white  text-black hover:bg-blue-700 border-transparent"
                    >
                        <Plus size={18} className="mr-2" />
                        New Organization
                    </Button>
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-48 bg-gray-100 rounded-2xl animate-pulse"></div>
                    ))}
                </div>
            ) : filteredOrgs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredOrgs.map(org => (
                        <MotionDiv
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            key={org.id}
                            className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 group relative"
                        >
                            <div className="absolute top-0 left-0 w-full h-1 bg-brand-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>

                            <div
                                onClick={() => navigate(`/organization/${org.id}`)}
                                className="p-6 cursor-pointer h-full flex flex-col justify-between"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className="bg-brand-50 p-3 rounded-xl text-brand-600 group-hover:bg-brand-100 group-hover:text-brand-700 transition-colors duration-300 shadow-sm border border-brand-100/50">
                                        <Building2 size={28} />
                                    </div>
                                    <div className="text-gray-300 group-hover:text-brand-500 transition-colors">
                                        <Settings size={20} />
                                    </div>
                                </div>

                                <div className="mb-6 overflow-hidden">
                                    <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-brand-700 transition-colors truncate" title={org.name}>{org.name}</h3>
                                    <p className="text-sm text-gray-500 mb-1 truncate">{org.contact_email}</p>
                                    {org.registration_no && (
                                        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-bold uppercase tracking-wider rounded border border-gray-200">
                                            {org.registration_no}
                                        </span>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-gray-50 flex items-center justify-between text-brand-600 font-semibold text-sm">
                                    <span className="flex items-center">
                                        <LayoutDashboard size={16} className="mr-2" />
                                        Open Dashboard
                                    </span>
                                    <ChevronRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        </MotionDiv>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                    <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                        <Building2 size={40} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">
                        {searchTerm ? 'No organizations found' : 'No organizations yet'}
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Start by setting up your first NGO entity to manage projects.'}
                    </p>
                    {!searchTerm && (
                        <Button onClick={() => setIsOrgModalOpen(true)} className="w-auto mx-auto px-8 bg-blue-600 text-black hover:bg-blue-700">
                            <Plus size={18} className="mr-2" />
                            Create Organization
                        </Button>
                    )}
                </div>
            )}

            {/* Create Org Modal */}
            <Modal
                isOpen={isOrgModalOpen}
                onClose={() => setIsOrgModalOpen(false)}
                title="Create New Organization"
            >
                <form onSubmit={handleCreateOrg} className="space-y-5">
                    <div className="bg-brand-50 p-4 rounded-xl flex items-start mb-4 border border-brand-100">
                        <Building2 className="text-brand-600 mt-0.5 mr-3 flex-shrink-0" size={20} />
                        <p className="text-sm text-brand-900">
                            Create a verified organization profile. You will be assigned as the primary officer.
                        </p>
                    </div>

                    <Input
                        label="Organization Name"
                        value={orgForm.name}
                        onChange={e => setOrgForm({ ...orgForm, name: e.target.value })}
                        required
                        placeholder="e.g. Global Relief Foundation"
                    />
                    <Input
                        label="Registration Number"
                        value={orgForm.registration_no}
                        onChange={e => setOrgForm({ ...orgForm, registration_no: e.target.value })}
                        placeholder="e.g. NGO-REG-2024-X89"
                    />
                    <Input
                        label="Official Contact Email"
                        type="email"
                        value={orgForm.contact_email}
                        onChange={e => setOrgForm({ ...orgForm, contact_email: e.target.value })}
                        required
                        placeholder="contact@organization.org"
                    />
                    <Input
                        label="Headquarters Address"
                        value={orgForm.address}
                        onChange={e => setOrgForm({ ...orgForm, address: e.target.value })}
                        placeholder="Full address of the organization"
                    />
                    <div className="pt-4">
                        <Button type="submit" className="bg-brand-600 text-black hover:bg-brand-700">Create Organization</Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};