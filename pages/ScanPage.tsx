
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { DjangoService } from '../services/api';
import { UserRole, InventoryItem } from '../types';
import { 
  X, CheckCircle, AlertCircle, RefreshCcw, 
  Zap, ZapOff, Flashlight, History, Trash2, Copy, ExternalLink, Phone, ArrowLeft, ChevronRight, Box,
  Search, Keyboard, ScanLine
} from 'lucide-react';
import { BrowserMultiFormatReader } from '@zxing/browser';

// === Types ===
interface ScanRecord {
  id: string;
  content: string;
  type: 'URL' | 'TEXT' | 'PHONE';
  timestamp: number;
  format?: string;
}

type Mode = 'scan' | 'manual';
type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export const ScanPage: React.FC = () => {
  const { t } = useLanguage();
  const { hasPermission, user } = useAuth();
  const navigate = useNavigate();
  
  // === Global State ===
  const [mode, setMode] = useState<Mode>('scan');

  // === Scan Mode State ===
  const [permissionState, setPermissionState] = useState<'granted' | 'denied' | 'error' | 'loading'>('loading');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [history, setHistory] = useState<ScanRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  
  // Camera Features
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const [isLowLight, setIsLowLight] = useState(false);
  const [tapFocus, setTapFocus] = useState<{x: number, y: number} | null>(null);
  const [showTimeoutTip, setShowTimeoutTip] = useState(false);

  // === Manual Mode State ===
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [qty, setQty] = useState<number>(1);
  const [loc, setLoc] = useState('');
  const [category, setCategory] = useState('');
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
  const [isNewItem, setIsNewItem] = useState(false);
  const [inventoryCache, setInventoryCache] = useState<InventoryItem[]>([]);

  // Refs - CRITICAL FIX: Use streamRef to hold media stream independently of DOM
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null); 
  const controlsRef = useRef<any>(null);
  const codeReader = useRef<BrowserMultiFormatReader | null>(null);
  const scanTimeoutRef = useRef<any>(null);
  const brightnessIntervalRef = useRef<any>(null);
  const isMountedRef = useRef(true);
  
  // === Initialization ===
  useEffect(() => {
    isMountedRef.current = true;
    // Load Data
    const savedHistory = localStorage.getItem('scan_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    
    DjangoService.getInventory().then(setInventoryCache).catch(()=>{});

    // Init Reader
    try {
      codeReader.current = new BrowserMultiFormatReader(undefined, { delayBetweenScanAttempts: 200 });
    } catch (e) {
      console.error("ZXing Init Error:", e);
    }

    // Initial Start only if in scan mode
    if (mode === 'scan') {
      startScanning();
    }

    // Visibility Listener (Stop camera when app is backgrounded)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopScanning();
      } else if (mode === 'scan' && isMountedRef.current) {
        startScanning();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // CLEANUP ON UNMOUNT (Crucial for stopping camera when switching pages)
    return () => {
      isMountedRef.current = false;
      stopScanning();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []); 

  // Handle Mode Switching
  useEffect(() => {
    if (mode === 'scan') {
      setSnapshot(null);
      startScanning();
    } else {
      // When switching to manual, FORCE STOP camera
      stopScanning(); 
    }
  }, [mode]);

  // === Core Scanning Logic ===
  const startScanning = async () => {
    // Prevent multiple streams
    if (scanning || streamRef.current || !isMountedRef.current) return; 

    try {
      setScanning(true);
      setPermissionState('loading');
      setShowTimeoutTip(false);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          // @ts-ignore
          advanced: [{ focusMode: 'continuous' }]
        } 
      });
      
      if (!isMountedRef.current || mode !== 'scan') {
          stream.getTracks().forEach(t => t.stop());
          return;
      }

      // SAVE STREAM TO REF immediately
      streamRef.current = stream;
      setPermissionState('granted');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        const track = stream.getVideoTracks()[0];
        const caps = track.getCapabilities ? track.getCapabilities() : {};
        // @ts-ignore
        if (caps.torch) setHasFlash(true);
        
        startBrightnessCheck(stream);
      }

      if (codeReader.current && videoRef.current) {
        controlsRef.current = await codeReader.current.decodeFromStream(
          stream, 
          videoRef.current, 
          (result, err) => {
            if (result) handleScanSuccess(result);
          }
        );
      }

      if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = setTimeout(() => {
        if (mode === 'scan' && !snapshot && scanning && isMountedRef.current) setShowTimeoutTip(true);
      }, 8000);

    } catch (err: any) {
      console.error("Camera Error:", err);
      if (isMountedRef.current) {
        setScanning(false);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setPermissionState('denied');
        } else {
            setPermissionState('error');
            setErrorMsg(err.message || t('camera_error'));
        }
      }
    }
  };

  const stopScanning = () => {
    try {
      setScanning(false);
      setIsFlashOn(false);

      // 1. Stop ZXing Decoder
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
      
      // 2. Stop Hardware Stream (The most important part)
      // Use streamRef because videoRef.current might be null if unmounted
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
            track.stop();
            track.enabled = false;
        });
        streamRef.current = null;
      }

      // 3. Clean Video Element
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.load(); // Force browser to release camera lock
      }
      
      if (scanTimeoutRef.current) clearTimeout(scanTimeoutRef.current);
      if (brightnessIntervalRef.current) clearInterval(brightnessIntervalRef.current);
    } catch (e) {
      console.error("Stop Error:", e);
    }
  };

  const captureSnapshot = () => {
    if (videoRef.current && videoRef.current.videoWidth > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0);
      return canvas.toDataURL('image/jpeg');
    }
    return null;
  };

  const handleScanSuccess = (res: any) => {
    // Only process if we are actively scanning
    if (!scanning && !streamRef.current) return;

    // 1. Snapshot
    const snap = captureSnapshot();
    if (snap) setSnapshot(snap);
    
    // 2. Stop Camera Immediately
    stopScanning();

    // 3. Feedback
    if (navigator.vibrate) navigator.vibrate([50, 50]); 
    const audio = new Audio('https://aistudiocdn.com/audio/beep-07a.mp3');
    audio.play().catch(()=>{});

    // 4. Process Data
    const text = res.getText();
    let type: ScanRecord['type'] = 'TEXT';
    if (/^https?:\/\//i.test(text)) type = 'URL';
    else if (/^(\+|00)?\d{5,15}$/.test(text.replace(/[- ]/g,''))) type = 'PHONE';

    const newRecord: ScanRecord = {
      id: Date.now().toString(),
      content: text,
      type,
      timestamp: Date.now(),
      format: res.getBarcodeFormat().toString()
    };
    
    const newHistory = [newRecord, ...history];
    setHistory(newHistory);
    localStorage.setItem('scan_history', JSON.stringify(newHistory));

    // 5. Navigate to Manual Form
    setTimeout(() => {
      if (isMountedRef.current) {
        setSku(text);
        handleManualLookup(text);
        setMode('manual');
        setSnapshot(null); 
      }
    }, 1000);
  };

  // === Aux Features ===
  const toggleFlash = () => {
    if (!streamRef.current || !hasFlash) return;
    const track = streamRef.current.getVideoTracks()[0];
    const newState = !isFlashOn;
    // @ts-ignore
    track.applyConstraints({ advanced: [{ torch: newState }] })
      .then(() => setIsFlashOn(newState))
      .catch(() => {});
  };

  const startBrightnessCheck = (stream: MediaStream) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    brightnessIntervalRef.current = setInterval(() => {
      if (!videoRef.current || !scanning) return;
      if (videoRef.current.readyState === 4) {
        canvas.width = 40;
        canvas.height = 40;
        ctx.drawImage(videoRef.current, 0, 0, 40, 40);
        const data = ctx.getImageData(0,0,40,40).data;
        let sum = 0;
        for(let i=0; i<data.length; i+=16) sum += data[i]; 
        const avg = sum / (data.length / 16);
        setIsLowLight(avg < 60); 
      }
    }, 500);
  };

  const handleTapFocus = (e: React.MouseEvent) => {
    if (!scanning) return;
    setTapFocus({ x: e.clientX, y: e.clientY });
    setTimeout(() => setTapFocus(null), 1000);
    
    if (streamRef.current) {
       const track = streamRef.current.getVideoTracks()[0];
       // @ts-ignore
       track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(()=>{});
    }
  };

  // === Manual Mode Handlers ===
  const handleManualLookup = (skuToSearch?: string) => {
    const searchSku = skuToSearch || sku;
    if (!searchSku) return;
    const existing = inventoryCache.find(i => i.sku.toLowerCase() === searchSku.toLowerCase());
    if (existing) {
      setSku(existing.sku);
      setName(existing.name);
      setLoc(existing.location);
      setCategory(existing.category);
      setIsNewItem(false);
    } else {
      setIsNewItem(true);
      setName('');
      setCategory('');
    }
  };

  const handleManualSubmit = async () => {
    if (!hasPermission(UserRole.WORKER)) {
      alert(t('permission_denied'));
      return;
    }
    setSubmitStatus('submitting');
    try {
      await DjangoService.updateStock({ 
        sku, 
        name: isNewItem ? name : undefined, 
        quantity: qty, 
        location: loc,
        category: isNewItem ? category : undefined
      });
      setSubmitStatus('success');
      DjangoService.getInventory().then(setInventoryCache);
      setTimeout(() => {
        resetForm();
      }, 1500);
    } catch (e) {
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 2000);
    }
  };

  const resetForm = () => {
    setSku('');
    setQty(1);
    setLoc('');
    setName('');
    setCategory('');
    setSubmitStatus('idle');
  };

  // === RENDER: Manual Mode ===
  if (mode === 'manual') {
    return (
      <div className="h-full flex flex-col bg-slate-50">
        {/* Header */}
        <div className="bg-white p-4 shadow-sm z-10 flex items-center justify-between">
          <div className="flex items-center">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2 mr-2 active:bg-slate-100 rounded-full"><X size={24} className="text-slate-500"/></button>
            <h2 className="text-lg font-bold text-slate-800">{t('mode_manual')}</h2>
          </div>
          {/* Toggle */}
          <div className="flex bg-slate-100 rounded-lg p-1 border border-slate-200">
             <button onClick={() => setMode('scan')} className="px-3 py-1.5 text-xs font-medium text-slate-500 rounded-md flex items-center hover:bg-white hover:shadow-sm transition">
               <ScanLine size={14} className="mr-1"/> {t('scan')}
             </button>
             <button className="px-3 py-1.5 text-xs font-bold bg-white text-slate-800 shadow-sm rounded-md flex items-center border border-slate-100">
               <Keyboard size={14} className="mr-1"/> {t('mode_manual')}
             </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
           <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5 animate-in slide-in-from-bottom-4 duration-300">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">{t('sku_label')}</label>
                <div className="flex">
                   <div className="relative flex-grow">
                      <Search className="absolute left-3 top-3.5 text-slate-400" size={18}/>
                      <input 
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        onBlur={() => handleManualLookup()}
                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-l-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono font-bold text-lg text-slate-800"
                        placeholder={t('sku_placeholder')}
                      />
                   </div>
                   <button onClick={() => handleManualLookup()} className="px-4 bg-blue-50 text-blue-600 border border-slate-200 border-l-0 rounded-r-xl font-bold">
                      <RefreshCcw size={20}/>
                   </button>
                </div>
              </div>

              {sku && (
                <div className={`flex items-center p-3 rounded-lg text-xs font-bold ${isNewItem ? 'bg-purple-50 text-purple-700' : 'bg-green-50 text-green-700'}`}>
                   {isNewItem ? <><Box size={14} className="mr-2"/> {t('item_new')}</> : <><CheckCircle size={14} className="mr-2"/> {t('item_found')}</>}
                </div>
              )}

              <div className={`space-y-4 transition-opacity ${!sku ? 'opacity-50 pointer-events-none' : ''}`}>
                 <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">{t('name_label')}</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} disabled={!isNewItem} className={`w-full px-4 py-3 border border-slate-200 rounded-xl outline-none ${!isNewItem ? 'bg-slate-100 text-slate-500' : 'bg-white'}`} />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                       <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">{t('qty_label')}</label>
                       <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                          <button onClick={()=>setQty(Math.max(1, qty-1))} className="px-3 py-3 bg-slate-50 border-r text-slate-600 active:bg-slate-100">-</button>
                          <input type="number" value={qty} onChange={(e)=>setQty(parseInt(e.target.value)||0)} className="w-full py-3 text-center font-bold text-slate-800 outline-none"/>
                          <button onClick={()=>setQty(qty+1)} className="px-3 py-3 bg-slate-50 border-l text-slate-600 active:bg-slate-100">+</button>
                       </div>
                    </div>
                    <div>
                       <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">{t('loc_label')}</label>
                       <input value={loc} onChange={(e)=>setLoc(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none font-bold text-slate-800"/>
                    </div>
                 </div>
                 {isNewItem && (
                   <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1 uppercase">{t('category_label')}</label>
                      <input value={category} onChange={(e)=>setCategory(e.target.value)} className="w-full px-4 py-3 border border-slate-200 rounded-xl outline-none"/>
                   </div>
                 )}
                 
                 <div className="pt-4 flex gap-3">
                    <button onClick={resetForm} className="flex-1 py-3.5 bg-slate-100 text-slate-600 rounded-xl font-bold active:bg-slate-200 transition">{t('cancel')}</button>
                    <button 
                       onClick={handleManualSubmit} 
                       disabled={submitStatus === 'submitting' || !sku}
                       className={`flex-1 py-3.5 text-white rounded-xl font-bold flex justify-center items-center shadow-lg transition active:scale-95 ${submitStatus === 'success' ? 'bg-green-500' : submitStatus === 'error' ? 'bg-red-500' : 'bg-blue-600'}`}
                    >
                       {submitStatus === 'submitting' ? <RefreshCcw className="animate-spin"/> : submitStatus === 'success' ? t('success') : t('submit')}
                    </button>
                 </div>
              </div>
           </div>
        </div>
      </div>
    );
  }

  // --- RENDER: Scan Mode ---
  if (permissionState === 'denied' || permissionState === 'error') {
    return (
        <div className="h-full flex flex-col items-center justify-center bg-slate-900 text-white p-8 text-center">
            <AlertCircle size={48} className="text-red-500 mb-4"/>
            <h2 className="text-xl font-bold mb-2">{t('camera_permission_title')}</h2>
            <p className="text-slate-400 mb-6">{errorMsg}</p>
            <button onClick={() => startScanning()} className="bg-white text-black px-6 py-2 rounded-full font-bold mb-4 active:scale-95 transition">{t('rescan')}</button>
            <button onClick={() => setMode('manual')} className="text-blue-400 font-bold underline">{t('switch_manual')}</button>
        </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black overflow-hidden font-sans select-none">
      
      {/* 1. Video Layer */}
      <video 
        ref={videoRef}
        className={`absolute inset-0 w-full h-full object-cover ${snapshot ? 'hidden' : 'block'}`}
        playsInline
        muted
      />
      
      {/* 2. Snapshot Layer (Shown when frozen) */}
      {snapshot && (
        <img src={snapshot} className="absolute inset-0 w-full h-full object-cover z-10" alt="Captured Frame" />
      )}

      {/* 3. Top Controls */}
      <div className="absolute top-0 left-0 right-0 z-30 p-4 pt-8 flex justify-between items-center pointer-events-none">
         <button onClick={() => navigate(-1)} className="w-10 h-10 bg-black/30 backdrop-blur rounded-full flex items-center justify-center text-white pointer-events-auto active:bg-black/50 transition">
            <X size={22}/>
         </button>
         
         {/* Mode Switcher */}
         <div className="bg-black/40 backdrop-blur-md p-1 rounded-full flex border border-white/10 pointer-events-auto mx-2 shadow-lg">
             <button className="px-4 py-1.5 text-xs font-bold bg-white text-black rounded-full flex items-center shadow-sm transition">
                 <ScanLine size={14} className="mr-1"/> {t('scan')}
             </button>
             <button onClick={() => setMode('manual')} className="px-4 py-1.5 text-xs font-medium text-white rounded-full flex items-center active:bg-white/10 transition">
                 <Keyboard size={14} className="mr-1"/> {t('mode_manual')}
             </button>
         </div>

         <div className="flex gap-3">
            {hasFlash && (
              <button onClick={toggleFlash} className={`w-10 h-10 rounded-full flex items-center justify-center pointer-events-auto backdrop-blur transition-all ${isFlashOn ? 'bg-white text-black' : 'bg-black/30 text-white'}`}>
                 {isFlashOn ? <Zap size={22} fill="currentColor"/> : <ZapOff size={22}/>}
              </button>
            )}
            <button onClick={() => setShowHistory(true)} className="w-10 h-10 bg-black/30 backdrop-blur rounded-full flex items-center justify-center text-white pointer-events-auto active:bg-black/50 transition">
               <History size={22}/>
            </button>
         </div>
      </div>

      {/* 4. WeChat-style Mask & Guide */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-auto" onClick={handleTapFocus}>
           
           {/* The Hollow Box - Fixed Size w-64 (approx 256px) */}
           <div 
             className={`relative w-64 h-64 rounded-lg transition-all duration-300 ${snapshot ? 'border-[4px] border-green-500' : 'border border-white/40'}`}
             style={{ boxShadow: '0 0 0 4000px rgba(0,0,0,0.5)' }} // The "Mask" effect
           >
              {/* Scan Line Animation */}
              {!snapshot && scanning && (
                 <div className="absolute left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-green-400 to-transparent shadow-[0_0_15px_rgba(74,222,128,1)] animate-[scan-wechat_2.5s_linear_infinite]"></div>
              )}
              
              {/* Corners */}
              {!snapshot && (
                <>
                  <div className="absolute top-0 left-0 w-5 h-5 border-t-[4px] border-l-[4px] border-white rounded-tl-sm"></div>
                  <div className="absolute top-0 right-0 w-5 h-5 border-t-[4px] border-r-[4px] border-white rounded-tr-sm"></div>
                  <div className="absolute bottom-0 left-0 w-5 h-5 border-b-[4px] border-l-[4px] border-white rounded-bl-sm"></div>
                  <div className="absolute bottom-0 right-0 w-5 h-5 border-b-[4px] border-r-[4px] border-white rounded-br-sm"></div>
                </>
              )}

              {/* Success Animation (Green Check) */}
              {snapshot && (
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="bg-green-500 text-white rounded-full p-3 animate-[zoom-in_0.3s_cubic-bezier(0.17,0.67,0.83,0.67)] shadow-lg">
                      <CheckCircle size={56} fill="white" className="text-green-500"/>
                   </div>
                </div>
              )}
           </div>

           {/* Hint Text */}
           <div className="absolute top-[70%] w-full text-center pointer-events-none px-4">
             <p className={`text-white/80 text-sm font-medium tracking-wide drop-shadow-md transition-opacity duration-500 ${showTimeoutTip ? 'opacity-100' : 'opacity-70'}`}>
               {showTimeoutTip ? t('scan_timeout') : t('scan_hint')}
             </p>
           </div>
      </div>

      {/* 5. Tap Focus Indicator */}
      {tapFocus && (
        <div 
           className="absolute w-16 h-16 border border-white/90 rounded-sm animate-[ping_0.6s_ease-out_1] pointer-events-none z-30"
           style={{ left: tapFocus.x - 32, top: tapFocus.y - 32 }}
        />
      )}

      {/* 6. Low Light Hint */}
      {isLowLight && !isFlashOn && scanning && hasFlash && (
        <div onClick={toggleFlash} className="absolute bottom-32 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center cursor-pointer animate-bounce pointer-events-auto">
          <div className="bg-black/60 p-3 rounded-full backdrop-blur border border-white/10">
            <Flashlight size={24} className="text-amber-400" />
          </div>
          <span className="text-white/90 text-xs mt-2 font-medium bg-black/40 px-2 py-1 rounded">{t('tap_to_light')}</span>
        </div>
      )}
      
      {/* 7. History Drawer */}
      {showHistory && (
          <div className="absolute inset-0 z-50 bg-slate-50 flex flex-col animate-in slide-in-from-right duration-300">
            <div className="bg-white p-4 shadow-sm flex items-center justify-between border-b border-slate-100">
              <button onClick={() => setShowHistory(false)} className="p-2 -ml-2 text-slate-600 active:bg-slate-100 rounded-full"><ArrowLeft/></button>
              <h2 className="font-bold text-slate-800">{t('history')}</h2>
              <button onClick={() => {setHistory([]); localStorage.removeItem('scan_history');}} className="p-2 -mr-2 text-red-500 active:bg-red-50 rounded-full"><Trash2 size={20}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {history.map(item => (
                <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-start space-x-3 active:bg-slate-50" onClick={()=>{setSku(item.content); handleManualLookup(item.content); setMode('manual'); setShowHistory(false);}}>
                  <div className="p-3 rounded-lg bg-slate-100 text-slate-600"><Box size={18}/></div>
                  <div className="flex-1"><div className="text-sm font-bold text-slate-800 truncate">{item.content}</div><div className="text-xs text-slate-400 mt-1">{new Date(item.timestamp).toLocaleDateString()}</div></div>
                  <ChevronRight size={16} className="text-slate-300 mt-2"/>
                </div>
              ))}
              {history.length === 0 && <div className="text-center text-slate-400 py-10">No records</div>}
            </div>
          </div>
      )}

      <style>{`
        @keyframes scan-wechat {
          0% { top: 2%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 98%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};
