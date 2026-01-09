import React, { useState } from 'react';
import { X, User, LogOut, Mail, Lock, Trash2, ArrowRight, Check } from 'lucide-react';
import { UserProfile } from '../types';

interface AccountModalProps {
  user: UserProfile;
  onClose: () => void;
  onLogin: (email: string, password: string) => void;
  onRegister: (email: string, password: string, name: string) => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
}

const AccountModal: React.FC<AccountModalProps> = ({ user, onClose, onLogin, onRegister, onLogout, onDeleteAccount }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      
      if (!email || !password) {
          setError('Please fill in all fields');
          return;
      }

      if (isRegisterMode) {
          if (!name) {
              setError('Please enter your name');
              return;
          }
          onRegister(email, password, name);
      } else {
          onLogin(email, password);
      }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl m-4 relative animate-in slide-in-from-bottom-8">
        
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
            <X size={24} />
        </button>

        <h2 className="text-2xl font-black text-gray-900 mb-6 flex items-center gap-3">
            <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600"><User size={24}/></div>
            {user.isLoggedIn && user.email ? 'Your Profile' : (isRegisterMode ? 'Create Account' : 'Sign In')}
        </h2>

        {user.isLoggedIn && user.email ? (
            <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <div className="text-xs text-gray-400 font-bold uppercase mb-1">Signed in as</div>
                    <div className="font-bold text-lg text-gray-800">{user.name}</div>
                    <div className="text-gray-500 flex items-center gap-2">
                        <Mail size={14} />
                        {user.email}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 border rounded-xl text-center">
                        <div className="text-2xl font-black text-green-600">{user.level}</div>
                        <div className="text-xs text-gray-400 font-bold uppercase">Level</div>
                    </div>
                    <div className="p-4 border rounded-xl text-center">
                        <div className="text-2xl font-black text-orange-500">{user.streakDays}</div>
                        <div className="text-xs text-gray-400 font-bold uppercase">Day Streak</div>
                    </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                    <button 
                        onClick={onLogout}
                        className="w-full flex items-center justify-center gap-2 py-3 border-2 border-gray-200 text-gray-600 font-bold rounded-xl hover:bg-gray-50 transition-colors"
                    >
                        <LogOut size={18} />
                        Sign Out
                    </button>
                    
                    <button 
                        onClick={() => {
                            if(confirm("Are you sure you want to delete your account? This cannot be undone.")) {
                                onDeleteAccount();
                            }
                        }}
                        className="w-full flex items-center justify-center gap-2 py-3 text-red-500 font-bold hover:bg-red-50 rounded-xl transition-colors text-sm"
                    >
                        <Trash2 size={16} />
                        Delete Account
                    </button>
                </div>
            </div>
        ) : (
            <div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                        <div className="p-3 bg-red-50 text-red-600 text-sm font-medium rounded-lg">
                            {error}
                        </div>
                    )}
                    
                    {isRegisterMode && (
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3.5 text-gray-400" size={18} />
                                <input 
                                    type="text" 
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                    placeholder="Your Name"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3.5 text-gray-400" size={18} />
                            <input 
                                type="email" 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                placeholder="name@example.com"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3.5 text-gray-400" size={18} />
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2">
                        {isRegisterMode ? 'Create Account' : 'Sign In'}
                        <ArrowRight size={20} />
                    </button>
                </form>

                <div className="mt-6 text-center">
                    <button 
                        onClick={() => { setIsRegisterMode(!isRegisterMode); setError(''); }}
                        className="text-gray-500 font-medium text-sm hover:text-indigo-600"
                    >
                        {isRegisterMode ? 'Already have an account? Sign In' : 'New here? Create Account'}
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default AccountModal;
