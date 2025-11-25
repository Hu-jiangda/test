
import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DjangoService } from '../services/api';
import { GoodsItem, GoodsResponse, UserRole } from '../types';
import { 
  Search, ArrowLeft, Plus, Trash2, Edit, Save, X, 
  Package, Ruler, Tag, DollarSign, ChevronLeft, ChevronRight, ScanLine
} from 'lucide-react';
import { BrowserMultiFormatReader } from '@zxing/browser';

export const GoodsList: React.FC = () => {
  const { t } = useLanguage();
  const { hasPermission } = useAuth();
  const navigate = useNavigate();
  
  // Data State
  const [data, setData] = useState<GoodsResponse | null>(null);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 20; 

  const dataLoadedRef = useRef(false);
  
  // Modal State
  const [editItem, setEditItem] = useState<GoodsItem | null>(null); 
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Mini Scanner State
  const [showMiniScanner, setShowMiniScanner] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const codeReader = useRef<BrowserMultiFormatReader | null>(null);

  // --- Fetch Data ---
  const loadData = (pageToLoad: number) => {
    setLoading(true);
    // Pass pagination params to API
    DjangoService.getGoodsList(pageToLoad, limit, filter)
      .then((res) => {
          setData(res);
          setPage(pageToLoad);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (dataLoadedRef.current) return;
    dataLoadedRef.current = true;
    loadData(1);
  }, []);

  // --- Handlers ---
  const handleSearch = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') loadData(1);
  };

  const handlePageChange = (newPage: number) => {
      if (newPage < 1 || (data && newPage > Math.ceil(data.count / limit))) return;
      loadData(newPage);
  };

  const handleSave = async () => {
    if (!editItem) return;
    if (!editItem.goods_code || !editItem.goods_desc) {
      alert(t('error') + ': Code/Desc required');
      return;
    }

    try {
      if (editItem.id) {
        await DjangoService.updateGoods(editItem.id, editItem);
      } else {
        await DjangoService.createGoods(editItem);
      }
      alert(t('success'));
      setEditItem(null);
      loadData(page);
    } catch (e: any) {
      alert(e.message || t('error'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(t('confirm_delete'))) return;
    try {
      await DjangoService.deleteGoods(id);
      setEditItem(null);
      loadData(page);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleInputChange = (field: keyof GoodsItem, value: any) => {
    if (!editItem) return;
    setEditItem({ ...editItem, [field]: value });
  };

  // --- Mini Scanner Logic ---
  const startMiniScan = async () => {
      setShowMiniScanner(true);
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          if (videoRef.current) {
              videoRef.current.srcObject = stream;
              codeReader.current = new BrowserMultiFormatReader();
              await codeReader.current.decodeFromStream(stream, videoRef.current, (result) => {
                  if (result) {
                      handleScanResult(result.getText());
                  }
              });
          }
      } catch (e) {
          console.error(e);
          alert('Camera Error');
          setShowMiniScanner(false);
      }
  };

  const stopMiniScan = () => {
      if (codeReader.current) {
          codeReader.current.stop();
          codeReader.current = null;
      }
      if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(t => t.stop());
      }
      setShowMiniScanner(false);
  };

  const handleScanResult = (text: string) => {
      if (editItem) {
          const newItem = { ...editItem, bar_code: text };
          if (!newItem.goods_code) newItem.goods_code = text;
          setEditItem(newItem);
      }
      stopMiniScan();
  };

  // --- Render Helpers ---
  const renderSelect = (field: keyof GoodsItem, label: string, options: string[]) => (
    <div className="mb-3">
      <label className="block text-xs font-bold text-slate-400 mb-1">{label}</label>
      <select 
        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-medium"
        value={String(editItem?.[field] || '')}
        onChange={e => handleInputChange(field, e.target.value)}
        disabled={!isEditMode}
      >
        <option value="">- Select -</option>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );

  const renderInput = (field: keyof GoodsItem, label: string, type: 'text'|'number' = 'text') => (
    <div className="mb-3 relative">
      <label className="block text-xs font-bold text-slate-400 mb-1">{label}</label>
      <div className="flex items-center">
        <input 
            type={type}
            className={`w-full p-3 border border-slate-200 rounded-xl outline-none font-medium ${isEditMode ? 'bg-white' : 'bg-slate-50 text-slate-500'}`}
            value={editItem?.[field] || ''}
            onChange={e => handleInputChange(field, type === 'number' ? parseFloat(e.target.value) : e.target.value)}
            disabled={!isEditMode}
        />
        {/* Add Scanner Button for Barcode field */}
        {field === 'bar_code' && isEditMode && (
            <button onClick={startMiniScan} className="ml-2 p-3 bg-blue-100 text-blue-600 rounded-xl">
                <ScanLine size={20}/>
            </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="pb-24 pt-6 px-4 bg-slate-50 h-full flex flex-col">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 mr-2 text-slate-600 bg-white rounded-full shadow-sm border border-slate-100">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-slate-800">{t('module_goods')}</h1>
        </div>
        <div className="text-xs font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded-md">
           Total: {data?.count || 0}
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4 flex-shrink-0 flex gap-2">
        <div className="relative flex-1">
            <Search className="absolute left-3 top-3.5 text-slate-400" size={18} />
            <input 
            type="text" 
            placeholder="Search Code / Name (Enter)" 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={handleSearch}
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
        </div>
        <button onClick={() => loadData(1)} className="bg-blue-600 text-white px-4 rounded-xl font-bold shadow-md active:scale-95">Go</button>
      </div>

      {/* List Content */}
      <div className="flex-1 overflow-y-auto space-y-3 pb-4">
        {loading ? (
            <div className="text-center py-10 text-slate-400">Loading...</div>
        ) : (
            data?.results.map(item => (
            <div 
                key={item.id} 
                onClick={() => { setEditItem(item); setIsEditMode(false); }}
                className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 active:scale-[0.99] transition flex justify-between items-center"
            >
                <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{item.goods_code}</span>
                    {item.bar_code && <span className="text-[10px] bg-purple-50 text-purple-600 px-1 rounded border border-purple-100 flex items-center"><ScanLine size={10} className="mr-1"/>{item.bar_code}</span>}
                </div>
                <div className="font-bold text-slate-800 text-sm line-clamp-1">{item.goods_desc}</div>
                <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                    {item.goods_brand && <span className="bg-orange-50 text-orange-600 px-1 rounded">{item.goods_brand}</span>}
                    <span className="truncate max-w-[120px]">{item.goods_supplier}</span>
                </div>
                </div>
                <div className="text-right pl-2 border-l border-slate-50 ml-2">
                    <div className="font-bold text-slate-700 text-sm">{item.goods_price ? `¥${item.goods_price}` : '-'}</div>
                    <div className="text-[10px] text-slate-400 mt-1">{item.goods_unit}</div>
                </div>
            </div>
            ))
        )}
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center pt-2 pb-20 border-t border-slate-200">
          <button 
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
            className="p-2 rounded-lg bg-white border border-slate-200 disabled:opacity-50 text-slate-600"
          >
              <ChevronLeft size={20}/>
          </button>
          <span className="text-sm font-bold text-slate-600">Page {page} / {data ? Math.ceil(data.count / limit) : 1}</span>
          <button 
            disabled={!data || page >= Math.ceil(data.count / limit)}
            onClick={() => handlePageChange(page + 1)}
            className="p-2 rounded-lg bg-white border border-slate-200 disabled:opacity-50 text-slate-600"
          >
              <ChevronRight size={20}/>
          </button>
      </div>

      {/* FAB: Add New */}
      {hasPermission(UserRole.ADMIN) && (
        <button 
          onClick={() => { 
             setEditItem({ goods_code: '', goods_desc: '' }); 
             setIsEditMode(true); 
          }}
          className="fixed bottom-24 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-xl flex items-center justify-center active:scale-90 transition z-30"
        >
          <Plus size={28} />
        </button>
      )}

      {/* Detail/Edit Modal */}
      {editItem && !showMiniScanner && (
        <div className="fixed inset-0 z-40 bg-slate-100 flex flex-col animate-in slide-in-from-bottom duration-300">
           {/* Modal Header */}
           <div className="bg-white p-4 shadow-sm border-b border-slate-200 flex justify-between items-center sticky top-0 z-10">
              <button onClick={() => setEditItem(null)} className="p-2 -ml-2 text-slate-500"><X/></button>
              <h2 className="font-bold text-slate-800">
                 {editItem.id ? (isEditMode ? t('edit') : t('goods_detail')) : t('new')}
              </h2>
              <div className="flex gap-2">
                 {!isEditMode && hasPermission(UserRole.ADMIN) && (
                    <>
                      <button onClick={() => handleDelete(editItem.id!)} className="p-2 text-red-500 bg-red-50 rounded-lg"><Trash2 size={18}/></button>
                      <button onClick={() => setIsEditMode(true)} className="p-2 text-blue-600 bg-blue-50 rounded-lg"><Edit size={18}/></button>
                    </>
                 )}
                 {isEditMode && (
                    <button onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold text-sm flex items-center">
                       <Save size={16} className="mr-2"/> {t('submit')}
                    </button>
                 )}
              </div>
           </div>

           {/* Modal Form */}
           <div className="flex-1 overflow-y-auto p-5">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-6 mb-8">
                 
                 {/* Basic Info */}
                 <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center mb-4 pb-2 border-b border-slate-50">
                       <Package size={18} className="mr-2 text-blue-500"/> {t('basic_info')}
                    </h3>
                    {renderInput('goods_code', t('goods_code'))}
                    {/* Barcode Input with Scanner Trigger */}
                    {renderInput('bar_code', 'Bar Code')}
                    
                    {renderInput('goods_desc', t('goods_desc'))}
                    <div className="grid grid-cols-2 gap-3">
                       {renderSelect('goods_class', t('category_label'), data?.goods_class_list || [])}
                       {renderSelect('goods_brand', t('goods_brand'), data?.goods_brand_list || [])}
                    </div>
                    {renderSelect('goods_supplier', t('goods_supplier'), data?.supplier_list || [])}
                 </div>

                 {/* Specs */}
                 <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center mb-4 pb-2 border-b border-slate-50">
                       <Ruler size={18} className="mr-2 text-purple-500"/> {t('dim_weight')}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                       {renderSelect('goods_unit', t('goods_unit'), data?.goods_unit_list || [])}
                       {renderSelect('goods_color', 'Color', data?.goods_color_list || [])}
                       {renderSelect('goods_shape', 'Shape', data?.goods_shape_list || [])}
                       {renderSelect('goods_specs', t('goods_specs'), data?.goods_specs_list || [])}
                    </div>
                    
                    <div className="grid grid-cols-4 gap-2 mt-3">
                       <div className="col-span-1">{renderInput('goods_w', 'W (cm)', 'number')}</div>
                       <div className="col-span-1">{renderInput('goods_d', 'D (cm)', 'number')}</div>
                       <div className="col-span-1">{renderInput('goods_h', 'H (cm)', 'number')}</div>
                       <div className="col-span-1">{renderInput('goods_weight', 'Kg', 'number')}</div>
                    </div>
                 </div>

                 {/* Price */}
                 <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center mb-4 pb-2 border-b border-slate-50">
                       <DollarSign size={18} className="mr-2 text-green-500"/> {t('goods_price')}
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                       {renderInput('goods_price', 'Selling Price', 'number')}
                       {renderInput('goods_cost', 'Cost Price', 'number')}
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Mini Scanner Overlay */}
      {showMiniScanner && (
          <div className="fixed inset-0 z-50 bg-black flex flex-col">
              <video ref={videoRef} className="flex-1 w-full object-cover" autoPlay playsInline muted></video>
              <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-center bg-black/50 text-white">
                  <span className="font-bold">Scan Barcode</span>
                  <button onClick={stopMiniScan} className="p-2 bg-white/20 rounded-full"><X/></button>
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-40 border-2 border-green-500 rounded-lg"></div>
              </div>
          </div>
      )}

    </div>
  );
};
