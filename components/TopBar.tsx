import React, { useState, useEffect } from 'react';
import { Heart, Flame, Crown, User as UserIcon, Calendar } from 'lucide-react';

interface TopBarProps {
  user: any;
  isTradingView?: boolean;
  onPremiumClick: () => void;
  onProfileClick: () => void;
  onHeartClick?: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ user, isTradingView, onPremiumClick, onProfileClick, onHeartClick }) => {
  const [currentDate, setCurrentDate] = useState('');

  useEffect(() => {
    // Format: "Oct 24, 2024"
    const dateStr = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());
    setCurrentDate(dateStr);
  }, []);

  return (
    <div className="sticky top-0 z-50 bg-white/90 backdrop-blur-sm border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
      
      {/* Left: Date & Branding (Date First per Master Prompt) */}
      <div className="flex items-center gap-3">
        <div className="flex items-center text-xs font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded-md">
            <Calendar size={12} className="mr-1.5" />
            {currentDate}
        </div>
        <div className="hidden sm:block font-black text-xl tracking-tight text-indigo-800">InvestLingo</div>
        
        {user.isPremium ? (
             <div className="flex items-center text-purple-600 font-bold text-xs bg-purple-50 px-2 py-1 rounded-full border border-purple-100">
                <Crown size={12} className="mr-1 fill-purple-600" />
                <span>PRO</span>
             </div>
        ) : (
            <button onClick={onPremiumClick} className="flex items-center text-gray-400 font-bold text-xs hover:text-purple-600 transition-colors">
                <Crown size={12} className="mr-1" />
                <span>Free</span>
            </button>
        )}
      </div>

      {/* Right: Stats & Profile */}
      <div className="flex items-center gap-3 sm:gap-6">
        {/* Streak */}
        <div className="flex items-center text-orange-500 font-bold">
          <Flame size={20} className={`mr-1 ${user.streakDays > 0 ? 'fill-orange-500' : 'text-gray-300'}`} />
          <span className={user.streakDays > 0 ? 'text-orange-500' : 'text-gray-400'}>{user.streakDays}</span>
        </div>

        {/* Currency/Cash (Trading View Only) */}
        {isTradingView && (
           <div className="flex items-center text-green-600 font-bold">
             <span className="text-sm">€{(user.balance + user.portfolioValue).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
           </div>
        )}

        {/* Hearts */}
        <button onClick={onHeartClick} className="flex items-center text-red-500 font-bold hover:scale-105 transition-transform">
          <Heart size={20} className="mr-1 fill-red-500" />
          <span>{user.isPremium ? '∞' : user.hearts}</span>
        </button>

        {/* Profile Icon */}
        <button 
            onClick={onProfileClick}
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-indigo-100 hover:text-indigo-600 transition-colors"
        >
            <UserIcon size={18} />
        </button>
      </div>
    </div>
  );
};

export default TopBar;
