import React from 'react';
import { History, TrendingUp, AlertTriangle, Lock } from 'lucide-react';
import { SCENARIOS } from '../constants';
import { UserProfile } from '../types';

interface ScenarioViewProps {
  user: UserProfile;
}

const ScenarioView: React.FC<ScenarioViewProps> = ({ user }) => {
  return (
    <div className="p-4 pb-32 animate-in fade-in duration-500">
      <div className="mb-6">
        <h2 className="text-2xl font-black text-gray-800">Time Travel Trading</h2>
        <p className="text-gray-500">Test your skills in historical crises. Can you survive?</p>
      </div>

      <div className="space-y-4">
        {SCENARIOS.map((scenario) => {
            const isLocked = scenario.isPremium && !user.isPremium;

            return (
                <div key={scenario.id} className="relative group overflow-hidden rounded-2xl border-2 border-gray-200 bg-white shadow-sm hover:border-indigo-200 transition-all">
                    
                    {/* Background decoration */}
                    <div className={`absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4`}>
                        {scenario.initialMarketTrend === 'Crash' ? <AlertTriangle size={120} /> : <TrendingUp size={120} />}
                    </div>

                    <div className="p-5 relative z-10">
                        <div className="flex justify-between items-start mb-2">
                             <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded uppercase">
                                {scenario.year}
                             </span>
                             {isLocked && <Lock className="text-gray-400" size={20} />}
                        </div>
                        
                        <h3 className="text-xl font-black text-gray-900 mb-2">{scenario.title}</h3>
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{scenario.description}</p>

                        <div className="flex items-center gap-4 mb-4 text-xs font-bold text-gray-400">
                            <span className={`${scenario.difficulty === 'Hard' ? 'text-red-500' : 'text-yellow-500'}`}>
                                {scenario.difficulty}
                            </span>
                            <span>•</span>
                            <span>5 min simulation</span>
                        </div>

                        <button 
                            disabled={isLocked}
                            className={`w-full py-3 rounded-xl font-bold transition-all ${
                                isLocked 
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                                : 'bg-indigo-600 text-white shadow-md hover:bg-indigo-700 active:scale-95'
                            }`}
                        >
                            {isLocked ? 'Premium Only' : 'Enter Simulation'}
                        </button>
                    </div>
                </div>
            );
        })}
      </div>

      <div className="mt-8 p-6 bg-yellow-50 rounded-2xl border border-yellow-200 text-center">
         <History className="mx-auto text-yellow-600 mb-3" size={32} />
         <h3 className="font-bold text-yellow-900 mb-1">More scenarios coming soon!</h3>
         <p className="text-sm text-yellow-700">We add new historical events every month.</p>
      </div>
    </div>
  );
};

export default ScenarioView;
