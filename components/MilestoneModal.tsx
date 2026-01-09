import React from 'react';
import { X, TrendingUp } from 'lucide-react';

interface MilestoneModalProps {
  amount: number;
  onClose: () => void;
}

const MilestoneModal: React.FC<MilestoneModalProps> = ({ amount, onClose }) => {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-sm rounded-3xl p-8 shadow-2xl m-4 relative animate-in zoom-in duration-300 text-center">
        
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
            <X size={24} />
        </button>

        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <TrendingUp size={40} className="text-green-600" />
        </div>

        <h2 className="text-2xl font-black text-gray-900 mb-2">
            Milestone Reached!
        </h2>
        
        <p className="text-gray-600 mb-8 font-medium">
            Congratulations! You reached a portfolio value of 
            <span className="block text-xl font-bold text-gray-900 mt-2">
                €{amount.toLocaleString()}
            </span>
        </p>

        <button 
            onClick={onClose}
            className="w-full py-3.5 bg-gray-900 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
        >
            Keep Growing
        </button>

      </div>
    </div>
  );
};

export default MilestoneModal;
