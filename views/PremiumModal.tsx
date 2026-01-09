import React, { useState } from 'react';
import { Crown, Check, X, Shield, Star, Zap, Smartphone, Heart, Infinity as InfinityIcon, Calendar } from 'lucide-react';

interface PremiumModalProps {
  onClose: () => void;
  onUpgrade: () => void;
}

const PremiumModal: React.FC<PremiumModalProps> = ({ onClose, onUpgrade }) => {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'lifetime'>('monthly');

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg sm:rounded-2xl rounded-t-3xl p-6 pb-safe h-[90vh] sm:h-auto overflow-y-auto animate-in slide-in-from-bottom duration-300 relative">

        <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full hover:bg-gray-200"
        >
            <X size={20} className="text-gray-500" />
        </button>

        <div className="text-center mb-6 pt-2">
            <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-indigo-200">
                <Crown className="text-white" size={32} fill="currentColor" />
            </div>
            <h2 className="text-2xl font-black text-gray-900">InvestLingo Pro</h2>
            <p className="text-gray-500 mt-1 font-medium">Unlock your full potential.</p>
        </div>

        {/* Features */}
        <div className="space-y-3 mb-6">
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex items-start gap-3">
                <Heart className="text-red-500 shrink-0 mt-0.5 fill-red-500" size={24} />
                <div className="text-sm">
                    <span className="font-bold text-gray-900 block mb-1">Unlimited Hearts</span>
                    <div className="flex justify-between items-center text-gray-600 gap-4">
                        <span>Free: 5 Hearts / Day</span>
                        <span className="font-black text-red-500">Pro: ∞ Unlimited</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                 <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <Zap className="text-yellow-500 shrink-0" size={20} />
                    <span className="font-bold text-gray-700 text-xs leading-tight">Real-time Data</span>
                </div>
                 <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <Star className="text-indigo-500 shrink-0" size={20} />
                    <span className="font-bold text-gray-700 text-xs leading-tight">Historical Scenarios</span>
                </div>
                 <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <Crown className="text-purple-500 shrink-0" size={20} />
                    <span className="font-bold text-gray-700 text-xs leading-tight">Multi-Portfolio</span>
                </div>
                 <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <Shield className="text-green-500 shrink-0" size={20} />
                    <span className="font-bold text-gray-700 text-xs leading-tight">Ad-Free Experience</span>
                </div>
            </div>
        </div>

        {/* Plans */}
        <div className="space-y-3 mb-6">
            <button
                onClick={() => setSelectedPlan('monthly')}
                className={`w-full p-4 rounded-xl border-2 flex justify-between items-center transition-all ${
                    selectedPlan === 'monthly'
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
            >
                <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedPlan === 'monthly' ? 'border-indigo-600' : 'border-gray-300'}`}>
                        {selectedPlan === 'monthly' && <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full" />}
                    </div>
                    <div className="text-left">
                        <div className="font-bold text-gray-900">Monthly Subscription</div>
                        <div className="text-xs text-indigo-600 font-bold">7-Day Free Trial included</div>
                    </div>
                </div>
                <div className="text-right">
                    <div className="font-black text-gray-900">€1.99</div>
                    <div className="text-xs text-gray-500">per month</div>
                </div>
            </button>

            <button
                onClick={() => setSelectedPlan('lifetime')}
                className={`w-full p-4 rounded-xl border-2 flex justify-between items-center transition-all ${
                    selectedPlan === 'lifetime'
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
            >
                <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedPlan === 'lifetime' ? 'border-indigo-600' : 'border-gray-300'}`}>
                        {selectedPlan === 'lifetime' && <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full" />}
                    </div>
                    <div className="text-left">
                        <div className="font-bold text-gray-900">Lifetime Access</div>
                        <div className="text-xs text-gray-500 font-medium">One-time payment</div>
                    </div>
                </div>
                <div className="text-right">
                     <div className="bg-gray-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded mb-1 inline-block">BEST VALUE</div>
                    <div className="font-black text-gray-900">€4.99</div>
                </div>
            </button>
        </div>

        {/* Action */}
        <div className="space-y-3">
            <div className="text-xs text-center text-gray-400 font-medium px-4 leading-relaxed">
               {selectedPlan === 'monthly'
                    ? 'After the 7-day free trial, you will be charged €1.99/month. Payment handled via Apple App Store or Google Play.'
                    : 'One-time purchase of €4.99 for lifetime access. Payment handled via Apple App Store or Google Play.'
               }
            </div>

            <button
                onClick={onUpgrade}
                className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold text-lg shadow-lg hover:scale-[1.02] transition-all active:scale-95 flex items-center justify-center gap-2"
            >
                {selectedPlan === 'monthly' ? 'Start Free Trial' : 'Buy Lifetime Access'}
            </button>

            <div className="flex justify-center gap-4 text-xs text-gray-400 font-bold">
                <button className="hover:text-gray-600">Terms</button>
                <span>•</span>
                <button className="hover:text-gray-600">Privacy</button>
                <span>•</span>
                <button className="hover:text-gray-600">Restore</button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default PremiumModal;
