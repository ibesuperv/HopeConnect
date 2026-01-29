
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { TrendingUp, Users, HeartHandshake, Calendar, ArrowRight, Building2, Wallet } from 'lucide-react';
import { donationService, projectService } from '../services/api';
import type { Donation, Project } from '../types';
import { useNavigate } from 'react-router-dom';

const MotionDiv = motion.div as any;

export const Dashboard = () => {
    const { user, token } = useAuth();
    const navigate = useNavigate();

    const isDonor = user?.role === 'donor';

    // State for dynamic data
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalAmount: 0,
        count: 0,
        secondaryCount: 0 // Projects for Officer, maybe distinct NGOs for Donor
    });
    const [recentActivity, setRecentActivity] = useState<any[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            if (!token) return;
            setLoading(true);
            try {
                if (isDonor) {
                    // Fetch Donor Data
                    const donations = await donationService.getMyDonations(token);
                    const verifiedDonations = donations.filter(d => (d.status || '').toLowerCase() === 'verified');

                    const total = verifiedDonations.reduce((acc, d) => acc + Number(d.amount), 0);
                    const uniqueOrgs = new Set(donations.map(d => d.organization_id || d.project?.organization_id)).size;

                    setStats({
                        totalAmount: total,
                        count: donations.length,
                        secondaryCount: uniqueOrgs
                    });
                    // Take top 5 recent
                    setRecentActivity(donations.slice(0, 5));
                } else {
                    // Fetch NGO Officer Data
                    const [projects, recentDonations] = await Promise.all([
                        projectService.getMyProjects(token),
                        donationService.getRecentDonations(token)
                    ]);

                    // Calculate total raised from all projects
                    const totalRaised = projects.reduce((acc, p) => acc + (Number(p.collected_amount) || 0), 0);

                    setStats({
                        totalAmount: totalRaised,
                        count: projects.length,
                        secondaryCount: recentDonations.length
                    });

                    setRecentActivity(recentDonations.slice(0, 5));
                }
            } catch (error) {
                console.error("Failed to load dashboard data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [token, isDonor]);

    const container = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const item = {
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = Math.abs(now.getTime() - date.getTime()) / 36e5;

        if (diffInHours < 24) {
            if (diffInHours < 1) return 'Just now';
            return `${Math.floor(diffInHours)} hours ago`;
        }
        return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    };

    return (
        <div className="space-y-8">
            {/* Welcome Section with Gradient */}
            <MotionDiv
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-brand-800 text-brand-50 p-8 shadow-lg"
            >
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                        {/* Show User Profile Image in Welcome Banner */}
                        <div className="hidden md:block relative">
                            <img
                                src={user?.profileImage}
                                alt={user?.username}
                                className="w-20 h-20 rounded-full border-4 border-brand-400/30 shadow-lg bg-brand-800"
                            />
                            <div className="absolute bottom-1 right-1 w-5 h-5 bg-green-400 border-2 border-brand-700 rounded-full"></div>
                        </div>
                        <div>
                            <h1 className="text-3xl md:text-4xl font-bold mb-2 text-brand-50">
                                Hello, {user?.username || (isDonor ? 'Donor' : 'Officer')}! 👋
                            </h1>
                            <p className="text-brand-100 max-w-xl text-lg">
                                {isDonor
                                    ? "Thank you for making a difference. Your contributions are changing lives every day."
                                    : "Welcome back. Let's continue creating impact and managing resources effectively."}
                            </p>
                        </div>
                    </div>
                    <div className="hidden lg:block">
                        <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-xl text-center min-w-[140px]">
                            <div className="text-sm text-brand-100 uppercase tracking-wide font-medium">Today</div>
                            <div className="text-xl font-bold">{new Date().getDate()} {new Date().toLocaleDateString('en-US', { month: 'short' })}</div>
                        </div>
                    </div>
                </div>

                {/* Decorative Circles */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/10 blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-brand-500/30 blur-3xl"></div>
            </MotionDiv>

            {/* Stats Grid */}
            <MotionDiv
                variants={container}
                initial="hidden"
                animate="show"
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
                <MotionDiv variants={item} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group">
                    <div className="flex items-center justify-between mb-4">
                        <div className={`p-3 rounded-xl transition-colors ${isDonor ? 'bg-green-50 text-green-600 group-hover:bg-green-100' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'}`}>
                            <HeartHandshake size={28} />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{isDonor ? 'Total Verified Impact' : 'Total Funds Raised'}</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-900 tracking-tight">
                        {loading ? "..." : `₹${stats.totalAmount.toLocaleString()}`}
                    </div>
                    <div className="text-sm text-green-600 mt-3 flex items-center font-medium">
                        <TrendingUp size={16} className="mr-1.5" /> Lifetime {isDonor ? 'Contributions' : 'Collection'}
                    </div>
                </MotionDiv>

                <MotionDiv variants={item} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 rounded-xl bg-orange-50 text-orange-600 group-hover:bg-orange-100 transition-colors">
                            {isDonor ? <Building2 size={28} /> : <Users size={28} />}
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{isDonor ? 'Orgs Supported' : 'Active Projects'}</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-900 tracking-tight">
                        {loading ? "..." : (isDonor ? stats.secondaryCount : stats.count)}
                    </div>
                    <div className="text-sm text-gray-500 mt-3 font-medium">
                        {isDonor ? 'Unique organizations' : 'Campaigns running'}
                    </div>
                </MotionDiv>

                <MotionDiv variants={item} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 group">
                    <div className="flex items-center justify-between mb-4">
                        <div className="p-3 rounded-xl bg-purple-50 text-purple-600 group-hover:bg-purple-100 transition-colors">
                            <Wallet size={28} />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">{isDonor ? 'Total Donations' : 'Recent Donations'}</span>
                    </div>
                    <div className="text-2xl font-bold text-gray-900 mb-1 truncate">
                        {loading ? "..." : (isDonor ? `${stats.count} Donations` : `${stats.secondaryCount} Received`)}
                    </div>
                    <div className="text-sm text-gray-500 mt-1 flex items-center">
                        <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
                        System Active
                    </div>
                </MotionDiv>
            </MotionDiv>

            {/* Main Content Split */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Activity Section */}
                <MotionDiv
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden"
                >
                    <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                        <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
                        <button
                            onClick={() => navigate(isDonor ? '/donations' : '/community')}
                            className="text-sm font-medium text-brand-600 hover:text-brand-700 flex items-center"
                        >
                            View All <ArrowRight size={16} className="ml-1" />
                        </button>
                    </div>
                    <div className="divide-y divide-gray-50">
                        {loading ? (
                            <div className="p-6 text-center text-gray-400">Loading activity...</div>
                        ) : recentActivity.length > 0 ? (
                            recentActivity.map((activity) => (
                                <div key={activity.id} className="p-5 hover:bg-gray-50 transition-colors flex items-center space-x-4 group">
                                    <div className="relative">
                                        <div className="w-12 h-12 rounded-full bg-brand-50 border-2 border-brand-100 flex items-center justify-center text-brand-600 font-bold text-lg">
                                            {isDonor
                                                ? (activity.project?.title?.charAt(0) || <Building2 size={20} />)
                                                : (activity.donor?.username?.charAt(0) || <Users size={20} />)
                                            }
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 truncate">
                                            {isDonor
                                                ? `Donated to "${activity.project?.title || 'Unknown Project'}"`
                                                : `Donation received for "${activity.project?.title}"`
                                            }
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            {isDonor
                                                ? <span>Ref: <span className="font-mono">{activity.payment_ref || 'N/A'}</span></span>
                                                : <span>From: <span className="font-medium">{activity.donor?.username || 'Anonymous'}</span></span>
                                            }
                                            <span className="mx-1">•</span> {formatDate(activity.created_at)}
                                        </p>
                                    </div>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                        +₹{Number(activity.amount).toLocaleString()}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="p-10 text-center text-gray-400">
                                No recent activity found.
                            </div>
                        )}
                    </div>
                </MotionDiv>

                {/* Quick Actions / Mini Profile */}
                <MotionDiv
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-brand-50/50 rounded-3xl p-6 border border-brand-100 flex flex-col justify-center items-center text-center"
                >
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                    <button
                        onClick={() => navigate(isDonor ? '/explore' : '/my-organizations')}
                        className="w-full bg-white hover:bg-gray-50 text-brand-600 font-semibold py-3 px-4 rounded-xl border border-brand-200 shadow-sm mb-3 transition-all"
                    >
                        {isDonor ? 'Make a New Donation' : 'Manage Organizations'}
                    </button>
                    <button
                        onClick={() => navigate(isDonor ? '/donations' : '/my-organizations')}
                        className="w-full bg-brand-600 hover:bg-brand-700 text-brand-50 font-semibold py-3 px-4 rounded-xl shadow-md transition-all"
                    >
                        {isDonor ? 'View My Donations' : 'Create New Project'}
                    </button>

                    {isDonor && (
                        <div className="mt-8 pt-6 border-t border-brand-200 w-full">
                            <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-3">Your Impact Score</p>
                            <div className="text-5xl font-black text-brand-900">
                                {Math.min(100, Math.ceil(stats.count * 5 + (stats.totalAmount / 1000)))}
                            </div>
                            <p className="text-sm text-brand-600 mt-1">based on contributions</p>
                        </div>
                    )}
                </MotionDiv>
            </div>
        </div>
    );
};
