import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Lock, Save, Shield, User as UserIcon, Eye, EyeOff } from 'lucide-react';

const MotionDiv = motion.div as any;

export const Profile = () => {
    const { user, updateUser, token } = useAuth();
    const [activeTab, setActiveTab] = useState<'details' | 'security'>('details');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Form states
    const [profileForm, setProfileForm] = useState({
        username: '',
        email: '',
        mobile: ''
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    // Password Visibility States
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    useEffect(() => {
        if (user) {
            setProfileForm({
                username: user.username || '',
                email: user.email || '',
                mobile: user.mobile?.replace('+91', '') || ''
            });
        }
    }, [user]);

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        setLoading(true);
        setMessage(null);

        try {
            const updatedUser = await authService.updateProfile(profileForm, token);
            updateUser(updatedUser);
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Failed to update profile' });
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;

        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setMessage({ type: 'error', text: "New passwords don't match" });
            return;
        }

        setLoading(true);
        setMessage(null);

        try {
            await authService.changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword
            }, token);

            setMessage({ type: 'success', text: 'Password changed successfully!' });
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Failed to change password' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <MotionDiv
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden"
            >
                {/* Header Background */}
                <div className="h-32 bg-gradient-to-r from-brand-500 to-brand-700"></div>

                <div className="px-8 pb-8">
                    <div className="relative flex justify-between items-end -mt-12 mb-6">
                        <div className="flex items-end">
                            <img
                                src={user?.profileImage}
                                alt="Profile"
                                className="w-24 h-24 rounded-2xl border-4 border-brand-50 shadow-md bg-white"
                            />
                            <div className="ml-4 mb-1">
                                <h1 className="text-2xl font-bold text-gray-900">{user?.username}</h1>
                                <p className="text-brand-600 font-medium capitalize">{user?.role?.replace('_', ' ')}</p>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex space-x-1 bg-gray-50 p-1 rounded-xl w-fit">
                        <button
                            onClick={() => setActiveTab('details')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center ${activeTab === 'details'
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <UserIcon size={16} className="mr-2" />
                            Personal Details
                        </button>
                        <button
                            onClick={() => setActiveTab('security')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center ${activeTab === 'security'
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <Shield size={16} className="mr-2" />
                            Security
                        </button>
                    </div>
                </div>
            </MotionDiv>

            {message && (
                <MotionDiv
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium ${message.type === 'success'
                            ? 'bg-green-50 border-green-200 text-green-700'
                            : 'bg-red-50 border-red-200 text-red-700'
                        }`}
                >
                    {message.text}
                </MotionDiv>
            )}

            <MotionDiv
                key={activeTab}
                initial={{ opacity: 0, x: activeTab === 'details' ? -20 : 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8"
            >
                {activeTab === 'details' ? (
                    <form onSubmit={handleProfileUpdate} className="space-y-6 max-w-lg">
                        <div className="border-b border-gray-100 pb-4 mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Personal Information</h2>
                            <p className="text-gray-500 text-sm">Update your personal details here.</p>
                        </div>

                        <Input
                            label="Username"
                            icon={<UserIcon size={18} />}
                            value={profileForm.username}
                            onChange={e => setProfileForm({ ...profileForm, username: e.target.value })}
                            placeholder="Enter username"
                        />
                        <Input
                            label="Email Address"
                            icon={<Mail size={18} />}
                            type="email"
                            value={profileForm.email}
                            onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                            placeholder="Enter email"
                        />
                        <Input
                            label="Mobile Number"
                            icon={<Phone size={18} />}
                            type="tel"
                            value={profileForm.mobile}
                            onChange={e => setProfileForm({ ...profileForm, mobile: e.target.value })}
                            placeholder="Enter mobile number"
                        />

                        <div className="pt-4">
                            <Button type="submit" isLoading={loading} className="w-auto px-8">
                                <Save size={18} className="mr-2" />
                                Save Changes
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={handlePasswordUpdate} className="space-y-6 max-w-lg">
                        <div className="border-b border-gray-100 pb-4 mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Security</h2>
                            <p className="text-gray-500 text-sm">Manage your password and account security.</p>
                        </div>

                        <Input
                            label="Current Password"
                            icon={<Lock size={18} />}
                            type={showCurrent ? "text" : "password"}
                            value={passwordForm.currentPassword}
                            onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                            placeholder="••••••••"
                            rightIcon={showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                            onRightIconClick={() => setShowCurrent(!showCurrent)}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="New Password"
                                icon={<Lock size={18} />}
                                type={showNew ? "text" : "password"}
                                value={passwordForm.newPassword}
                                onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                                placeholder="••••••••"
                                rightIcon={showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                                onRightIconClick={() => setShowNew(!showNew)}
                            />
                            <Input
                                label="Confirm Password"
                                icon={<Lock size={18} />}
                                type={showConfirm ? "text" : "password"}
                                value={passwordForm.confirmPassword}
                                onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                                placeholder="••••••••"
                                rightIcon={showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                                onRightIconClick={() => setShowConfirm(!showConfirm)}
                            />
                        </div>

                        <div className="pt-4">
                            <Button type="submit" isLoading={loading} className="w-auto px-8">
                                <Save size={18} className="mr-2" />
                                Update Password
                            </Button>
                        </div>
                    </form>
                )}
            </MotionDiv>
        </div>
    );
};