
import React, { useState, useRef, useEffect } from 'react';
import { X, Check, DollarSign, Activity, Trash2, ChevronDown, Clock, Calendar as CalendarIcon, Type, Plus, Tag as TagIcon, Sparkles, Image as ImageIcon, MapPin, AlignLeft, Hash, Target, Save, Maximize2 } from 'lucide-react';
import { Trade, TradeSide, UserSettings, TradeImage } from '../types';

interface AddTradeModalProps {
  onClose: () => void;
  onSave: (trade: Omit<Trade, 'id'>) => void;
  settings: UserSettings;
  onUpdateSettings?: (settings: UserSettings) => void;
}

const AddTradeModal: React.FC<AddTradeModalProps> = ({ onClose, onSave, settings, onUpdateSettings }) => {
  const [useTime, setUseTime] = useState(settings?.defaultTimePrecision === 'DATE_TIME');
  const [dateValue, setDateValue] = useState(new Date().toISOString().split('T')[0]);
  const [dateTimeValue, setDateTimeValue] = useState(new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  
  const [symbol, setSymbol] = useState(settings?.frequentSymbols?.[0] || '');
  const [side, setSide] = useState<TradeSide>('LONG');
  const [strategy, setStrategy] = useState('');
  const [session, setSession] = useState(settings?.frequentSessions?.[0] || '');
  const [pnl, setPnl] = useState<string>('');
  const [rrRatio, setRrRatio] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<TradeImage[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const [showSessionDropdown, setShowSessionDropdown] = useState(false);
  const [showRrDropdown, setShowRrDropdown] = useState(false);
  
  const symbolRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<HTMLDivElement>(null);
  const rrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (symbolRef.current && !symbolRef.current.contains(event.target as Node)) setShowSymbolDropdown(false);
      if (sessionRef.current && !sessionRef.current.contains(event.target as Node)) setShowSessionDropdown(false);
      if (rrRef.current && !rrRef.current.contains(event.target as Node)) setShowRrDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.size > 1024 * 1024 * 3.5) {
        alert("圖片檔案過大 (建議小於 3.5MB)！");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => {
          const newList = [...prev, { data: reader.result as string, description: '' }];
          setActiveImageIndex(newList.length - 1);
          return newList;
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      const newList = prev.filter((_, i) => i !== index);
      if (activeImageIndex >= newList.length && newList.length > 0) setActiveImageIndex(newList.length - 1);
      else if (newList.length === 0) setActiveImageIndex(0);
      return newList;
    });
  };

  const updateImageDescription = (index: number, description: string) => {
    setImages(prev => prev.map((img, i) => i === index ? { ...img, description } : img));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const onTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    touchEndX.current = null;
    touchStartX.current = 'touches' in e ? e.touches[0].clientX : e.clientX;
  };

  const onTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    touchEndX.current = 'touches' in e ? e.touches[0].clientX : e.clientX;
  };

  const onTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > minSwipeDistance && activeImageIndex < images.length - 1) setActiveImageIndex(prev => prev + 1);
    else if (distance < -minSwipeDistance && activeImageIndex > 0) setActiveImageIndex(prev => prev - 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPnl = parseFloat(pnl);
    const parsedRr = parseFloat(rrRatio);
    if (!symbol) { alert("請選擇標的"); return; }
    if (isNaN(parsedPnl)) { alert("請輸入盈虧"); return; }
    const finalDate = useTime ? new Date(dateTimeValue).toISOString() : new Date(dateValue).toISOString();
    onSave({ date: finalDate, symbol: symbol.toUpperCase(), side, strategy: strategy || 'Manual', session, pnl: parsedPnl, rrRatio: parsedRr || 0, notes, images, tags: selectedTags });
    onClose();
  };

  const currentImage = images[activeImageIndex];

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 bg-slate-900/40 backdrop-blur-md overflow-y-auto pt-6 pb-20">
      <div className="relative w-full max-w-xl bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in zoom-in duration-300">
        <button onClick={onClose} type="button" className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 z-10"><X size={16}/></button>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <h2 className="text-xl font-black text-slate-900 tracking-tight">紀錄新交易</h2>
          
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 relative" ref={symbolRef}>
                  <label className="block text-[8px] font-black text-blue-900/60 uppercase tracking-widest ml-1">Symbol</label>
                  <button type="button" onClick={() => setShowSymbolDropdown(!showSymbolDropdown)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 flex items-center justify-between">
                    <span className="truncate">{symbol || '選擇標的'}</span><ChevronDown size={14}/>
                  </button>
                  {showSymbolDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-40 overflow-y-auto">
                      {settings.frequentSymbols.map(s => (
                        <button key={s} type="button" onClick={() => {setSymbol(s); setShowSymbolDropdown(false);}} className="w-full text-left px-3 py-2 text-[10px] font-black hover:bg-slate-50">{s}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="block text-[8px] font-black text-blue-900/60 uppercase tracking-widest ml-1">P&L ($)</label>
                  <input required type="number" step="0.01" placeholder="0.00" value={pnl} onChange={(e) => setPnl(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 mono focus:outline-none" />
                </div>
              </div>
              <div className="flex gap-1 p-1 bg-white rounded-xl border border-slate-200">
                <button type="button" onClick={() => setSide('LONG')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black ${side === 'LONG' ? 'bg-emerald-500 text-white shadow-sm' : 'text-blue-900/40'}`}>LONG</button>
                <button type="button" onClick={() => setSide('SHORT')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black ${side === 'SHORT' ? 'bg-rose-500 text-white shadow-sm' : 'text-blue-900/40'}`}>SHORT</button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[8px] font-black text-blue-900/60 uppercase tracking-widest ml-1">Retrospective</label>
              <textarea rows={3} placeholder="寫下交易想法..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[11px] font-bold text-slate-900 focus:outline-none resize-none" />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <label className="text-[8px] font-black text-blue-900/60 uppercase tracking-widest flex items-center gap-1.5"><ImageIcon size={10} /> Chart Evidence</label>
                {images.length > 0 && (
                  <label className="text-[8px] font-black text-blue-600 uppercase tracking-widest cursor-pointer flex items-center gap-1">
                    <Plus size={10} strokeWidth={3}/> Add
                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
                  </label>
                )}
              </div>

              {images.length > 0 ? (
                <div className="relative group/carousel">
                  {/* 自適應卡片容器：外層寬度由圖片撐開，徹底消除側邊空白 */}
                  <div 
                    className="relative w-full transition-all duration-300 overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
                    style={{ maxHeight: '65vh' }}
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                    onMouseDown={onTouchStart}
                    onMouseMove={onTouchMove}
                    onMouseUp={onTouchEnd}
                    onMouseLeave={onTouchEnd}
                  >
                    <div className="flex transition-transform duration-500 ease-out pointer-events-none" style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}>
                      {images.map((img, idx) => (
                        <div key={idx} className="min-w-full flex justify-center py-2">
                           <div className="relative w-fit h-auto rounded-[2rem] overflow-hidden border border-slate-100 shadow-xl bg-white pointer-events-auto">
                              <img src={img.data} className="block max-w-full h-auto max-h-[60vh] object-contain select-none" alt={`Evidence ${idx + 1}`} draggable={false} />
                              <button type="button" onClick={(e) => { e.stopPropagation(); removeImage(idx); }} className="absolute top-4 right-4 p-2 bg-rose-500/90 backdrop-blur-sm text-white rounded-full shadow-lg active:scale-90 transition-all"><Trash2 size={14}/></button>
                           </div>
                        </div>
                      ))}
                    </div>
                    {images.length > 1 && (
                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 p-1 bg-black/10 backdrop-blur-sm rounded-full">
                        {images.map((_, idx) => (
                          <div key={idx} className={`h-1 rounded-full transition-all ${idx === activeImageIndex ? 'w-6 bg-white shadow-sm' : 'w-1 bg-white/40'}`} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <textarea rows={2} placeholder="添加具體描述..." value={currentImage?.description || ''} onChange={(e) => updateImageDescription(activeImageIndex, e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[10px] font-bold text-slate-800 focus:outline-none resize-none transition-all" />
                  </div>
                </div>
              ) : (
                <label className="w-full py-12 border-2 border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center hover:bg-slate-50 hover:border-blue-300 transition-all cursor-pointer group">
                  <div className="p-3 bg-blue-50 rounded-full mb-2 group-hover:scale-110 transition-transform"><ImageIcon size={20} className="text-blue-500" /></div>
                  <span className="text-[9px] font-black text-blue-900/30 uppercase tracking-widest">上傳截圖</span>
                  <input type="file" multiple accept="image/*" onChange={(e) => handleFiles(e.target.files)} className="hidden" />
                </label>
              )}
            </div>
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] tracking-widest py-4 rounded-2xl shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-2 uppercase">
            <Check size={18} strokeWidth={3} /> 保存交易
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddTradeModal;
