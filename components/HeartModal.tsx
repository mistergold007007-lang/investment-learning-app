import React from 'react';
import { Heart, X, Clock, Crown } from 'lucide-react';

interface HeartModalProps {
  hearts: number;
  onClose: () => void;
  onUpgrade: () => void;
}

const HeartModal: React.FC<HeartModalProps> = ({ hearts, onClose, onUpgrade }) => {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl m-4 relative animate-in zoom-in duration-300 text-center">
        
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
            <X size={24} />
        </button>

        <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Heart size={48} className="fill-red-500 text-red-500 animate-pulse" />
        </div>

        <h2 className="text-2xl font-black text-gray-900 mb-2">
            {hearts === 0 ? "You're out of hearts!" : "Hearts"}
        </h2>
        
        <p className="text-gray-500 mb-8 font-medium">
            {hearts === 0 
                ? "You need hearts to start a lesson. Upgrade to Pro for unlimited hearts or wait for the daily refill."
                : "Mistakes cost hearts. Upgrade to Pro for unlimited hearts to learn without limits."
            }
        </p>

        <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center gap-3 border border-gray-100">
            <Clock className="text-indigo-500" />
            <div className="text-left">
                <div className="font-bold text-gray-900">Next Free Refill</div>
                <div className="text-xs text-gray-500">In less than 24 hours</div>
            </div>
        </div>

        <button 
            onClick={onUpgrade}
            className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
        >
            <Crown size={20} className="fill-white/20" />
            Get Unlimited Hearts
        </button>
        
        <button onClick={onClose} className="mt-4 text-gray-400 font-bold text-sm hover:text-gray-600">
            {hearts === 0 ? "Wait for refill" : "No thanks"}
        </button>

      </div>
    </div>
  );
};

export default HeartModal;
