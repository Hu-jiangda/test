
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { DjangoService } from '../services/api';
import { USE_MOCK_DATA, API_BASE_URL } from '../constants';
import { LayoutDashboard, Lock, User, Server, AlertTriangle } from 'lucide-react';

export const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login, user } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate('/');
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    setLoading(true);
    setError('');
    
    try {
      const userData = await DjangoService.login(username, password);
      login(userData);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError(err.message || t('error'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-6 relative overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

      <div className="w-full max-w-sm z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl transform rotate-3">
            <LayoutDashboard size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">{t('app_name')}</h1>
          <p className="text-slate-400">{t('login_subtitle')}</p>
        </div>

        {/* Form Card */}
        <div className="bg-white/10 backdrop-blur-lg border border-white/10 rounded-3xl p-8 shadow-2xl">
          
          {error && (
            <div className="bg-red-500/20 border border-red-500/50 text-red-200 p-3 rounded-xl mb-6 text-xs flex items-center">
              <AlertTriangle size={14} className="mr-2 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="relative group">
              <User className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-blue-400 transition-colors" size={20} />
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-slate-800 transition-all"
                placeholder={t('username')}
              />
            </div>
            
            <div className="relative group">
              <Lock className="absolute left-4 top-3.5 text-slate-400 group-focus-within:text-blue-400 transition-colors" size={20} />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-slate-800 transition-all"
                placeholder={t('password')}
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              {loading ? 'Connecting...' : t('login_btn')}
            </button>
          </form>

          {/* Server Status Indicator */}
          <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between text-xs text-slate-500">
             <div className="flex items-center">
               <Server size={12} className="mr-2" />
               {USE_MOCK_DATA ? 'Mock Server' : 'GreaterWMS API'}
             </div>
             <div className={`w-2 h-2 rounded-full ${USE_MOCK_DATA ? 'bg-amber-500' : 'bg-green-500'}`}></div>
          </div>
        </div>

        <div className="text-center mt-8">
           <button onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')} className="text-slate-500 text-xs hover:text-white transition">
             {t('lang_switch')}
           </button>
        </div>
      </div>
    </div>
  );
};