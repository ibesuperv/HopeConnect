import React, { useState, useRef, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import { disbursementService } from '../services/api';
import { Upload, X, Image as ImageIcon, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const MotionDiv = motion.div as any;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    projectId: number;
    maxAmount: number;
    onSuccess: () => void;
}

export const CreateDisbursementModal: React.FC<Props> = ({ isOpen, onClose, projectId, maxAmount, onSuccess }) => {
    const { token } = useAuth();
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [previews, setPreviews] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Cleanup object URLs to avoid memory leaks
    useEffect(() => {
        return () => {
            previews.forEach(url => URL.revokeObjectURL(url));
        };
    }, [previews]);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);

            // Filter out non-images just in case
            const validImages = newFiles.filter(file => file.type.startsWith('image/'));

            if (validImages.length !== newFiles.length) {
                alert("Some files were ignored because they are not images.");
            }

            setSelectedFiles(prev => [...prev, ...validImages]);

            const newPreviews = validImages.map(file => URL.createObjectURL(file));
            setPreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const removeImage = (index: number) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
        setPreviews(prev => {
            const newPreviews = [...prev];
            URL.revokeObjectURL(newPreviews[index]); // Cleanup
            return newPreviews.filter((_, i) => i !== index);
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;

        if (selectedFiles.length === 0) {
            alert("Please upload at least one receipt image.");
            return;
        }

        if (Number(amount) > maxAmount) {
            alert(`Amount exceeds verified funds (Available: ₹${maxAmount.toLocaleString()})`);
            return;
        }

        setIsSubmitting(true);

        try {
            const formData = new FormData();
            formData.append('project_id', String(projectId));
            formData.append('amount', amount);
            formData.append('description', description);

            selectedFiles.forEach(file => {
                formData.append('images', file);
            });

            await disbursementService.create(formData, token);

            // Reset form
            setAmount('');
            setDescription('');
            setSelectedFiles([]);
            setPreviews([]);

            onSuccess();
            onClose();
        } catch (error: any) {
            alert(error.message || "Failed to record expense");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Record Project Expense">
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="bg-blue-50 border border-blue-200 p-3 rounded-lg text-sm text-blue-800 flex justify-between items-center">
                    <span>Available Verified Funds:</span>
                    <span className="font-bold text-lg">₹{maxAmount.toLocaleString()}</span>
                </div>

                <Input
                    label="Expense Amount (₹)"
                    type="number"
                    min="1"
                    max={String(maxAmount)}
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    required
                    placeholder="0.00"
                />

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                        className="w-full rounded-lg border border-gray-300 focus:ring-brand-500 bg-white px-4 py-2.5 text-gray-900 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
                        rows={3}
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        required
                        placeholder="Describe the expense (e.g. Purchased 500L water tank)"
                    ></textarea>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Receipts / Invoices</label>

                    {/* Image Preview Grid */}
                    {previews.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-3">
                            <AnimatePresence>
                                {previews.map((url, idx) => (
                                    <MotionDiv
                                        key={url}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group"
                                    >
                                        <img src={url} alt="Preview" className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(idx)}
                                            className="absolute top-1 right-1 bg-black/50 hover:bg-red-500 text-black p-1 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                        >
                                            <X size={12} />
                                        </button>
                                    </MotionDiv>
                                ))}
                            </AnimatePresence>

                            {/* Add More Button (if needed, currently integrated in main area) */}
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 hover:text-brand-500 hover:border-brand-300 transition-colors"
                            >
                                <Plus size={24} />
                            </button>
                        </div>
                    )}

                    {/* Upload Area */}
                    {previews.length === 0 && (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-gray-300 rounded-xl p-8 bg-gray-50 hover:bg-brand-50 hover:border-brand-300 transition-all cursor-pointer text-center group"
                        >
                            <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-3 text-gray-400 group-hover:text-brand-500 transition-colors">
                                <Upload size={24} />
                            </div>
                            <p className="text-sm font-medium text-gray-700">Click to upload receipts</p>
                            <p className="text-xs text-gray-500 mt-1">Supports JPG, PNG (Max 5MB)</p>
                        </div>
                    )}

                    <input
                        type="file"
                        ref={fileInputRef}
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileSelect}
                    />
                </div>

                <div className="pt-2">
                    <Button type="submit" isLoading={isSubmitting} className="bg-brand-600 hover:bg-brand-700">
                        Record & Anchor to Blockchain
                    </Button>
                    <p className="text-xs text-center text-gray-400 mt-2">
                        This action is irreversible and will be permanently recorded on the blockchain.
                    </p>
                </div>
            </form>
        </Modal>
    );
};
