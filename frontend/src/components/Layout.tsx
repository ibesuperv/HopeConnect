import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, Heart, Settings, LogOut, Bell, User as UserIcon, Building2, Compass, SearchCheck } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const MotionDiv = motion.div as any;

interface LayoutProps {
    children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isDonor = user?.role === 'donor';
    const isOfficer = user?.role === 'ngo_officer';

    const navItems = [
        { label: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/dashboard' },

        // Donor Specific Items
        ...(isDonor ? [
            { label: 'Explore', icon: <Compass size={20} />, path: '/explore' },
            { label: 'Track Donation', icon: <SearchCheck size={20} />, path: '/track' },
            { label: 'Community', icon: <Users size={20} />, path: '/community' },
            { label: 'My Donations', icon: <Heart size={20} />, path: '/donations' },
        ] : []),

        // NGO Officer Specific Items
        ...(isOfficer ? [
            { label: 'My Orgs', icon: <Building2 size={20} />, path: '/my-organizations' },
        ] : []),

        // Shared Items (Profile)
        { label: 'Profile', icon: <UserIcon size={20} />, path: '/profile' },
    ];

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">

            {/* Desktop Sidebar */}
            <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 h-screen sticky top-0 z-30">
                <div className="p-6 border-b border-gray-100 flex items-center space-x-2">
                    <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-brand-50 font-bold">H</div>
                    <span className="text-xl font-bold text-gray-800">HopeConnect</span>
                </div>

                <div className="p-4 flex flex-col items-center border-b border-gray-50">
                    <img
                        src={user?.profileImage}
                        alt="Profile"
                        className="w-20 h-20 rounded-full border-4 border-brand-50 mb-3 shadow-sm"
                    />
                    <h3 className="font-semibold text-gray-900">{user?.username}</h3>
                    <span className="text-xs font-medium uppercase tracking-wider text-brand-600 bg-brand-50 px-2 py-0.5 rounded mt-1">
                        {user?.role?.replace('_', ' ')}
                    </span>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => (
                        <button
                            key={item.path}
                            onClick={() => navigate(item.path)}
                            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${location.pathname === item.path
                                    ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-200'
                                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                                }`}
                        >
                            {item.icon}
                            <span className="font-medium">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-100">
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                    >
                        <LogOut size={20} />
                        <span className="font-medium">Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 mb-24 md:mb-0">
                {/* Mobile Header */}
                <header className="md:hidden bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-20 px-4 py-3 flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-brand-50 font-bold">H</div>
                        <span className="font-bold text-gray-800">HopeConnect</span>
                    </div>
                    <button onClick={handleLogout} className="text-gray-500">
                        <LogOut size={20} />
                    </button>
                </header>

                <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
                    <AnimatePresence mode="wait">
                        <MotionDiv
                            key={location.pathname}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            {children}
                        </MotionDiv>
                    </AnimatePresence>
                </div>
            </main>

            {/* Mobile Bottom Floating Nav */}
            <div className="md:hidden fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-[90%] max-w-sm">
                <nav className="bg-white/90 backdrop-blur-xl border border-gray-200 shadow-xl rounded-2xl flex justify-around items-center p-2">
                    {navItems.map((item) => (
                        <button
                            key={item.path}
                            onClick={() => navigate(item.path)}
                            className={`flex flex-col items-center justify-center w-12 h-12 rounded-xl transition-all duration-200 ${location.pathname === item.path
                                    ? 'text-brand-600 bg-brand-50 shadow-inner'
                                    : 'text-gray-400 hover:text-gray-600'
                                }`}
                        >
                            {item.icon}
                            {/* Tiny dot for active state indicator */}
                            {location.pathname === item.path && (
                                <span className="absolute -bottom-1 w-1 h-1 bg-brand-500 rounded-full" />
                            )}
                        </button>
                    ))}
                </nav>
            </div>
        </div>
    );
};