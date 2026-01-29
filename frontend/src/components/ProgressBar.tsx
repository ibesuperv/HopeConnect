import React from 'react';

interface ProgressBarProps {
    progress: number; // 0 to 100
    height?: number;
    showLabel?: boolean;
    colorClass?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
    progress,
    height = 8,
    showLabel = false,
    colorClass = 'bg-brand-500' // Default to brand color
}) => {
    // Ensure progress is between 0 and 100
    const clampedProgress = Math.min(Math.max(progress, 0), 100);

    return (
        <div className="w-full">
            {showLabel && (
                <div className="flex justify-between text-xs font-medium text-gray-500 mb-1">
                    <span>Progress</span>
                    <span>{Math.round(clampedProgress)}%</span>
                </div>
            )}
            <div className="w-full bg-gray-100 rounded-full overflow-hidden" style={{ height }}>
                <div
                    className={`${colorClass} h-full rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${clampedProgress}%` }}
                ></div>
            </div>
        </div>
    );
};