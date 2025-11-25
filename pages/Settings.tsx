
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { USE_MOCK_DATA, API_BASE_URL } from '../constants';
import { Globe, LogOut, Server, BookOpen, Shield, User, CheckCircle, XCircle } from 'lucide-react';

export const Settings: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="pb-24 pt-6 px-4 bg-slate-50 min-h-screen">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">{t('settings')}</h1>

      {/* 用户资料卡片 */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 mb-6 flex items-center space-x-4">
        <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white shadow-md">
          <User size={28} />
        </div>
        <div>
          <h2 className="font-bold text-lg text-slate-800">{user?.username}</h2>
          <div className="flex items-center text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full mt-1 w-fit">
             <Shield size={12} className="mr-1" />
             <span className="uppercase font-semibold">{user?.role}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* 语言设置 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <button 
            onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition"
          >
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg mr-3">
                <Globe size={20} />
              </div>
              <span className="font-medium text-slate-700">Language / 语言</span>
            </div>
            <span className="text-sm text-slate-400 font-medium">{language === 'zh' ? '中文' : 'English'}</span>
          </button>
        </div>

        {/* 服务器状态卡片 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg mr-3">
                <Server size={20} />
              </div>
              <span className="font-medium text-slate-700">{t('server_status')}</span>
            </div>
            {USE_MOCK_DATA ? (
              <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-bold border border-amber-200">MOCK DATA</span>
            ) : (
               <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold border border-green-200">LIVE API</span>
            )}
          </div>
          
          <div className={`p-3 rounded-lg border text-xs space-y-2 font-mono transition-colors ${USE_MOCK_DATA ? 'bg-amber-50 border-amber-100' : 'bg-green-50 border-green-100'}`}>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Status:</span>
              <span className={`flex items-center font-bold ${USE_MOCK_DATA ? "text-amber-600" : "text-green-600"}`}>
                {USE_MOCK_DATA ? <CheckCircle size={12} className="mr-1"/> : <CheckCircle size={12} className="mr-1"/>}
                {USE_MOCK_DATA ? t('mode_mock') : t('mode_real')}
              </span>
            </div>
            {!USE_MOCK_DATA && (
              <div className="flex justify-between items-center pt-2 border-t border-green-200/50 mt-2">
                <span className="text-slate-500">Host:</span>
                <span className="text-slate-700 truncate max-w-[160px] block" title={API_BASE_URL}>{API_BASE_URL}</span>
              </div>
            )}
          </div>
          
          {USE_MOCK_DATA && (
            <p className="text-[10px] text-slate-400 mt-3 text-center bg-slate-50 py-2 rounded">
              Switch to Real API in <code className="text-slate-600">constants.ts</code>
            </p>
          )}
        </div>

        {/* 帮助 & 手册 */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <button 
            onClick={() => navigate('/help')}
            className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition"
          >
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg mr-3">
                <BookOpen size={20} />
              </div>
              <span className="font-medium text-slate-700">{t('manual_title')}</span>
            </div>
            <span className="text-slate-400">→</span>
          </button>
        </div>

        {/* 退出登录 */}
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center p-4 bg-red-50 text-red-600 rounded-xl font-semibold mt-6 hover:bg-red-100 transition active:scale-95"
        >
          <LogOut size={20} className="mr-2" />
          {t('logout')}
        </button>
      </div>
    </div>
  );
};