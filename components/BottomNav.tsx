import React from 'react';
import { BookOpen, LineChart, Globe, Shield } from 'lucide-react';
import { ViewState } from '../types';

interface BottomNavProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, onChangeView }) => {
  
  const navItems = [
    { id: ViewState.LEARN, icon: BookOpen, label: 'Learn' },
    { id: ViewState.TRADE, icon: LineChart, label: 'Trade' },
    { id: ViewState.SCENARIO, icon: Globe, label: 'Simulate' },
    { id: ViewState.PREMIUM, icon: Shield, label: 'Premium' },
  ];

  return (
    <div className="md:hidden sticky bottom-0 z-50 bg-white border-t border-gray-200 pb-safe">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id)}
              className={`flex flex-col items-center justify-center w-full h-full transition-colors active:scale-95 duration-150 ${
                isActive ? 'text-green-600' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <div className={`p-1 rounded-xl ${isActive ? 'bg-green-50' : 'bg-transparent'}`}>
                <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
