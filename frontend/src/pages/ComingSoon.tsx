import React from 'react';
import { Construction } from 'lucide-react';
import { motion } from 'framer-motion';

const MotionDiv = motion.div as any;

interface ComingSoonProps {
    title: string;
}

export const ComingSoon: React.FC<ComingSoonProps> = ({ title }) => {
    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <MotionDiv
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', bounce: 0.5 }}
                className="w-24 h-24 bg-brand-50 rounded-full flex items-center justify-center text-brand-500 mb-6"
            >
                <Construction size={48} />
            </MotionDiv>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{title}</h2>
            <p className="text-gray-500 max-w-md">
                We are working hard to bring this feature to life. Check back soon for updates!
            </p>
        </div>
    );
};