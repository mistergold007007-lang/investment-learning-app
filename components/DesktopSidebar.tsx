import React from 'react';
import { BookOpen, LineChart, Globe, Shield, LogOut } from 'lucide-react';
import { ViewState } from '../types';

interface DesktopSidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const DesktopSidebar: React.FC<DesktopSidebarProps> = ({ currentView, onChangeView }) => {
  
  const navItems = [
    { id: ViewState.LEARN, icon: BookOpen, label: 'Learn Path' },
    { id: ViewState.TRADE, icon: LineChart, label: 'Live Depot' },
    { id: ViewState.SCENARIO, icon: Globe, label: 'Simulations' },
    { id: ViewState.PREMIUM, icon: Shield, label: 'Premium' },
  ];

  return (
    <div className="hidden md:flex flex-col w-64 h-full bg-white border-r border-gray-200 p-4">
      <div className="mb-8 px-4 py-2">
         {/* Logo area handled by TopBar usually, but good for context here */}
         <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">Navigation</div>
      </div>
      
      <div className="flex-1 space-y-2">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 font-bold text-sm ${
                isActive 
                ? 'bg-green-50 text-green-700 border border-green-100 shadow-sm' 
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
               <Icon size={20} strokeWidth={2.5} className={isActive ? 'text-green-600' : 'text-gray-400'} />
               {item.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <p className="text-xs text-gray-500 font-medium mb-2">Simulated Depot</p>
          <div className="text-xs text-gray-400">
              No real money is involved. This is an educational tool.
          </div>
      </div>
    </div>
  );
};

export default DesktopSidebar;
