
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DjangoService } from '../services/api';
import { InventoryItem } from '../types';
import { 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  Box, 
  ClipboardList, 
  Search, 
  Layers,
  AlertCircle,
  BarChart3,
  Tags
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, low: 0 });

  useEffect(() => {
    // 获取简单统计数据
    DjangoService.getInventory()
      .then(data => {
        setStats({
          total: data.length,
          low: data.filter(i => i.quantity < 10).length
        });
      })
      .catch(() => {}); // 忽略错误，不影响菜单显示
  }, []);

  const menuItems = [
    { id: 'inbound', title: t('module_inbound'), icon: ArrowDownToLine, color: 'bg-blue-500', path: '/scan' },
    { id: 'outbound', title: t('module_outbound'), icon: ArrowUpFromLine, color: 'bg-green-500', path: '/scan' },
    { id: 'inventory', title: t('module_stock'), icon: Box, color: 'bg-purple-500', path: '/inventory' },
    { id: 'goods', title: t('module_goods'), icon: Tags, color: 'bg-pink-500', path: '/goods' }, // New Module
    { id: 'cycle', title: t('module_cyclecount'), icon: ClipboardList, color: 'bg-amber-500', path: '/scan' },
    { id: 'picking', title: t('module_picking'), icon: Search, color: 'bg-cyan-500', path: '/scan' },
    // { id: 'bin', title: t('module_bin'), icon: Layers, color: 'bg-indigo-500', path: '/inventory' },
  ];

  return (
    <div className="pb-20 pt-6 px-4 bg-slate-50 h-full overflow-y-auto">
      
      {/* 头部欢迎区 */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t('app_name')}</h1>
          <p className="text-sm text-slate-500">{user?.username} | {user?.role}</p>
        </div>
        <div className="bg-white p-2 rounded-full shadow-sm border border-slate-100">
          <img src="https://aistudiocdn.com/images/logo-wms.png" alt="Logo" className="w-8 h-8 rounded-full bg-slate-100" onError={(e) => e.currentTarget.src='data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZD0iTTEyIDJMMiA3bDEwIDUgMTAtNS0xMC01em0wIDlsLTEwLTV2MTBsMTAgNSAxMC01VjZMMTIgMTF6IiBmaWxsPSIjNDc1NTY5Ii8+PC9zdmc+'} />
        </div>
      </div>

      {/* 统计卡片 (简洁版) */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <div className="flex items-center text-slate-400 mb-2">
            <BarChart3 size={16} className="mr-1"/>
            <span className="text-xs font-bold uppercase">{t('total_items')}</span>
          </div>
          <span className="text-2xl font-black text-slate-800">{stats.total}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
           <div className="flex items-center text-amber-500 mb-2">
            <AlertCircle size={16} className="mr-1"/>
            <span className="text-xs font-bold uppercase">{t('low_stock')}</span>
          </div>
          <span className="text-2xl font-black text-amber-500">{stats.low}</span>
        </div>
      </div>

      {/* 功能菜单网格 */}
      <h2 className="text-sm font-bold text-slate-400 uppercase mb-4 tracking-wider">Applications</h2>
      <div className="grid grid-cols-2 gap-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => navigate(item.path)}
            className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:scale-[1.02] active:scale-95 transition-all duration-200"
          >
            <div className={`${item.color} text-white w-12 h-12 rounded-2xl flex items-center justify-center mb-3 shadow-md`}>
              <item.icon size={24} strokeWidth={2.5} />
            </div>
            <span className="text-sm font-bold text-slate-700">{item.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
};