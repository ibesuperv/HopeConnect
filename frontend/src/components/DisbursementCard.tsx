import React, { useEffect, useState } from 'react';
import type { Disbursement } from '../types';
import { API_URL, disbursementService } from '../services/api';
import { ShieldCheck, Calendar, ExternalLink, Receipt, Hash, AlertTriangle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const MotionDiv = motion.div as any;

interface Props {
  disbursement: Disbursement;
}

export const DisbursementCard: React.FC<Props> = ({ disbursement }) => {
  const { token } = useAuth();
  const [verification, setVerification] = useState<{
    status: 'loading' | 'verified' | 'tampered' | 'pending' | 'error';
    onchainHash?: string;
    anchoredAt?: string;
  }>({ status: 'loading' });

  const formattedDate = new Date(disbursement.created_at).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
  });

  // Helper to fix image paths (handle Windows backslashes)
  const getImageUrl = (path: string) => {
    if (!path) return '';
    const cleanPath = path.replace(/\\/g, '/');
    if (cleanPath.startsWith('http')) return cleanPath;
    const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    const relativePath = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
    return `${baseUrl}/${relativePath}`;
  };

  useEffect(() => {
    let mounted = true;

    const verifyOnChain = async () => {
        if (!token) return;
        
        // If the disbursement is not marked as onchain in DB, it's likely pending or failed
        if (disbursement.status !== 'onchain') {
            if (mounted) setVerification({ status: 'pending' });
            return;
        }

        try {
            const result = await disbursementService.verify(disbursement.id, token);
            
            if (!mounted) return;

            if (result.anchored_on_chain) {
                // TAMPERING CHECK:
                // Compare the Recomputed Hash (current_db_hash) with On-Chain Hash.
                // If the DB amount was tampered, current_db_hash will differ from onchain_hash.
                const dbHashToCompare = result.current_db_hash || disbursement.receipt_hash_root;
                
                if (result.onchain_hash === dbHashToCompare) {
                    setVerification({
                        status: 'verified',
                        onchainHash: result.onchain_hash,
                        anchoredAt: result.anchored_at
                    });
                } else {
                    setVerification({
                        status: 'tampered',
                        onchainHash: result.onchain_hash
                    });
                }
            } else {
                 setVerification({ status: 'pending' });
            }
        } catch (error) {
            console.error("Verification failed", error);
            if (mounted) setVerification({ status: 'error' });
        }
    };

    verifyOnChain();

    return () => { mounted = false; };
  }, [disbursement, token]);

  return (
    <MotionDiv 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl border shadow-sm overflow-hidden hover:shadow-md transition-shadow ${
        verification.status === 'tampered' ? 'border-red-300 ring-1 ring-red-100' : 'border-gray-200'
      }`}
    >
      {/* Header */}
      <div className={`p-5 border-b flex justify-between items-start ${
          verification.status === 'tampered' ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100'
      }`}>
        <div className="flex items-start gap-4">
            <div className={`p-3 rounded-xl border ${
                verification.status === 'tampered' ? 'bg-red-100 text-red-600 border-red-200' : 
                'bg-blue-50 text-blue-600 border-blue-100'
            }`}>
                <Receipt size={24} />
            </div>
            <div>
                <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-gray-900 text-lg">Expense #{disbursement.id}</span>
                    
                    {/* Dynamic Status Badge */}
                    {verification.status === 'loading' && (
                        <span className="flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-500 border border-gray-200">
                           <Loader2 size={10} className="mr-1 animate-spin" /> Verifying...
                        </span>
                    )}
                    
                    {verification.status === 'verified' && (
                        <span className="flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-emerald-50 text-emerald-700 border border-emerald-200">
                           <ShieldCheck size={12} className="mr-1" /> Secured on Blockchain
                        </span>
                    )}

                    {verification.status === 'tampered' && (
                        <span className="flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-red-100 text-red-700 border border-red-200 animate-pulse">
                           <AlertTriangle size={12} className="mr-1" /> Data Tampered
                        </span>
                    )}
                    
                    {verification.status === 'pending' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-yellow-50 text-yellow-700 border border-yellow-200">
                           Pending Anchor
                        </span>
                    )}
                </div>
                <div className="flex items-center text-xs text-gray-500">
                    <Calendar size={12} className="mr-1" />
                    {formattedDate}
                </div>
            </div>
        </div>
        <div className="text-right">
             <span className="block text-xs text-gray-400 uppercase font-bold tracking-wider mb-0.5">Amount</span>
             <span className="text-xl font-bold text-red-600">-₹{Number(disbursement.amount).toLocaleString()}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
         <p className="text-gray-700 leading-relaxed mb-4 whitespace-pre-line">
            {disbursement.description}
         </p>
         
         {/* Verification Warning for Tampering */}
         {verification.status === 'tampered' && (
             <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                 <p className="font-bold flex items-center mb-1">
                     <AlertTriangle size={14} className="mr-1" /> Security Alert: Hash Mismatch
                 </p>
                 <p>The amount or data stored in the database has been altered and does not match the blockchain record.</p>
                 <div className="mt-2 grid grid-cols-1 gap-1 font-mono text-[10px]">
                     <div>
                         <span className="font-semibold">Blockchain Hash:</span> {verification.onchainHash?.substring(0, 20)}...
                     </div>
                     <div className="text-red-600 font-bold">
                         <span className="font-semibold">Calculated Hash:</span> (Mismatch detected)
                     </div>
                 </div>
             </div>
         )}

         {/* Image Carousel */}
         {disbursement.receipt?.images && disbursement.receipt.images.length > 0 && (
             <div className="mt-4">
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Receipts & Proofs</p>
                 <div className="flex gap-3 overflow-x-auto pb-4 snap-x">
                     {disbursement.receipt.images.map((img, idx) => (
                         <a 
                            key={idx} 
                            href={getImageUrl(img)} 
                            target="_blank" 
                            rel="noreferrer"
                            className="snap-start flex-shrink-0 w-48 h-32 rounded-lg overflow-hidden border border-gray-200 relative group cursor-zoom-in"
                         >
                            <img 
                                src={getImageUrl(img)} 
                                alt={`Receipt ${idx+1}`} 
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = 'https://placehold.co/600x400/f3f4f6/9ca3af?text=Image+Not+Found';
                                }}
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                         </a>
                     ))}
                 </div>
             </div>
         )}
      </div>

      {/* Footer / Blockchain Info */}
      <div className="bg-gray-50 px-5 py-3 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center text-xs gap-2">
         {verification.status === 'verified' ? (
             <div className="flex items-center text-emerald-700 font-medium">
                 <ShieldCheck size={14} className="mr-1.5" />
                 Verified: Immutable Record
             </div>
         ) : verification.status === 'tampered' ? (
             <div className="flex items-center text-red-600 font-bold">
                 <AlertTriangle size={14} className="mr-1.5" />
                 Integrity Check Failed
             </div>
         ) : (
             <div className="text-gray-400 italic">Syncing to blockchain...</div>
         )}
         
         {disbursement.onchain_tx && (
             <a 
                href={`https://sepolia.etherscan.io/tx/${disbursement.onchain_tx}`} 
                target="_blank" 
                rel="noreferrer" 
                className="flex items-center text-brand-600 hover:text-brand-800 hover:underline"
             >
                <span className="font-mono mr-1">TX: {disbursement.onchain_tx.substring(0, 10)}...</span>
                <ExternalLink size={12} />
             </a>
         )}
      </div>
    </MotionDiv>
  );
};