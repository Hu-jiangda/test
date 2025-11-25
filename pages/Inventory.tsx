
import React, { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { DjangoService } from '../services/api';
import { analyzeInventory } from '../services/geminiService';
import { InventoryItem } from '../types';
import { Search, BrainCircuit, RefreshCw } from 'lucide-react';

export const Inventory: React.FC = () => {
  const { t, language } = useLanguage();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [filter, setFilter] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    DjangoService.getInventory().then(setItems);
  }, []);

  const handleAIAnalysis = async () => {
    setAnalyzing(true);
    const result = await analyzeInventory(items, language);
    setAiAnalysis(result);
    setAnalyzing(false);
  };

  const filteredItems = items.filter(item => 
    item.name.toLowerCase().includes(filter.toLowerCase()) || 
    item.sku.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="pb-24 pt-6 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">{t('inventory')}</h1>
        <button 
          onClick={handleAIAnalysis}
          disabled={analyzing}
          className="flex items-center text-xs bg-purple-100 text-purple-700 px-3 py-1.5 rounded-full font-medium active:scale-95 transition"
        >
          {analyzing ? <RefreshCw className="animate-spin mr-1" size={12}/> : <BrainCircuit className="mr-1" size={14}/>}
          {analyzing ? '...' : 'AI Assistant'}
        </button>
      </div>

      {aiAnalysis && (
        <div className="mb-6 bg-purple-50 p-4 rounded-xl border border-purple-100 text-sm text-purple-900 leading-relaxed shadow-sm">
           <h3 className="font-bold mb-2 flex items-center">
             <BrainCircuit size={16} className="mr-2"/> AI Report:
           </h3>
           <p>{aiAnalysis}</p>
           <button onClick={() => setAiAnalysis(null)} className="text-xs text-purple-400 mt-2 underline">Dismiss</button>
        </div>
      )}

      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Search SKU or Name..." 
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        />
      </div>

      <div className="space-y-3">
        {filteredItems.map(item => (
          <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
            <div>
              <div className="text-xs font-mono text-slate-400 mb-1">{item.sku}</div>
              <div className="font-semibold text-slate-800">{item.name}</div>
              <div className="text-xs text-slate-500 mt-1">Loc: {item.location}</div>
            </div>
            <div className="flex flex-col items-end">
              <span className={`text-lg font-bold ${item.quantity < 10 ? 'text-amber-500' : 'text-blue-600'}`}>
                {item.quantity}
              </span>
              <span className="text-[10px] text-slate-400 uppercase">Qty</span>
            </div>
          </div>
        ))}
        {filteredItems.length === 0 && (
          <div className="text-center text-slate-400 py-10">
            No items found.
          </div>
        )}
      </div>
    </div>
  );
};