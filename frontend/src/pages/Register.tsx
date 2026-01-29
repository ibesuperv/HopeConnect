import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Mail, Lock, User, Phone, AlertCircle, Heart, Building2 } from 'lucide-react';
import type { Role } from '../types';
import { motion } from 'framer-motion';

const MotionDiv = motion.div as any;

export const Register = () => {
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        mobile: '',
        role: 'donor' as Role
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRoleChange = (role: Role) => {
        setFormData({ ...formData, role });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Basic validation
        if (!/^\d{10}$/.test(formData.mobile)) {
            setError('Mobile number must be exactly 10 digits');
            return;
        }

        setIsLoading(true);

        try {
            const response = await authService.register(formData);
            login(response);
            navigate('/dashboard');
        } catch (err: any) {
            setError(err.message || 'Failed to register');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <MotionDiv
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="sm:mx-auto sm:w-full sm:max-w-md"
            >
                <div className="flex justify-center">
                    <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center text-brand-50 text-2xl font-bold shadow-lg">H</div>
                </div>
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    Create your account
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Already have an account?{' '}
                    <Link to="/login" className="font-medium text-brand-600 hover:text-brand-500 transition-colors">
                        Sign in
                    </Link>
                </p>
            </MotionDiv>

            <MotionDiv
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-8 sm:mx-auto sm:w-full sm:max-w-md"
            >
                <div className="bg-white py-8 px-4 shadow-xl shadow-gray-100 sm:rounded-2xl sm:px-10 border border-white">
                    <form className="space-y-5" onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-center text-sm">
                                <AlertCircle size={16} className="mr-2 flex-shrink-0" />
                                {error}
                            </div>
                        )}

                        {/* Role Selection */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">I am a...</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    onClick={() => handleRoleChange('donor')}
                                    className={`flex flex-col items-center justify-center p-3 border rounded-xl transition-all ${formData.role === 'donor'
                                            ? 'bg-brand-50 border-brand-500 text-brand-700 ring-1 ring-brand-500'
                                            : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                        }`}
                                >
                                    <Heart className="mb-1" size={24} />
                                    <span className="text-sm font-medium">Donor</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleRoleChange('ngo_officer')}
                                    className={`flex flex-col items-center justify-center p-3 border rounded-xl transition-all ${formData.role === 'ngo_officer'
                                            ? 'bg-brand-50 border-brand-500 text-brand-700 ring-1 ring-brand-500'
                                            : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                        }`}
                                >
                                    <Building2 className="mb-1" size={24} />
                                    <span className="text-sm font-medium">NGO Officer</span>
                                </button>
                            </div>
                        </div>

                        <Input
                            label="Username"
                            name="username"
                            type="text"
                            value={formData.username}
                            onChange={handleChange}
                            required
                            minLength={3}
                            icon={<User size={18} />}
                            placeholder="johndoe"
                        />

                        <Input
                            label="Email address"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            icon={<Mail size={18} />}
                            placeholder="you@example.com"
                        />

                        <Input
                            label="Mobile Number"
                            name="mobile"
                            type="tel"
                            value={formData.mobile}
                            onChange={handleChange}
                            required
                            pattern="\d{10}"
                            title="10 digit mobile number"
                            icon={<Phone size={18} />}
                            placeholder="9876543210"
                        />

                        <Input
                            label="Password"
                            name="password"
                            type="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                            icon={<Lock size={18} />}
                            placeholder="Min 6 characters"
                        />

                        <Button type="submit" isLoading={isLoading}>
                            Create Account
                        </Button>
                    </form>
                </div>
            </MotionDiv>
        </div>
    );
};