
import React, { useState, useRef, useEffect } from 'react';
import { X, Check, DollarSign, Activity, Trash2, ChevronDown, Clock, Calendar as CalendarIcon, Type, Plus, Tag as TagIcon, Sparkles, Image as ImageIcon, MapPin, AlignLeft, Hash } from 'lucide-react';
import { Trade, TradeSide, UserSettings, TradeImage } from '../types';

interface AddTradeModalProps {
  onClose: () => void;
  onSave: (trade: Omit<Trade, 'id'>) => void;
  settings?: UserSettings;
}

const AddTradeModal: React.FC<AddTradeModalProps> = ({ onClose, onSave, settings }) => {
  const [useTime, setUseTime] = useState(settings?.defaultTimePrecision === 'DATE_TIME');
  const [dateValue, setDateValue] = useState(new Date().toISOString().split('T')[0]);
  const [dateTimeValue, setDateTimeValue] = useState(new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  
  const [symbol, setSymbol] = useState('');
  const [side, setSide] = useState<TradeSide>('LONG');
  const [strategy, setStrategy] = useState('');
  const [session, setSession] = useState(settings?.frequentSessions?.[0] || '');
  const [pnl, setPnl] = useState<string>('');
  const [rrRatio, setRrRatio] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<TradeImage[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const [showSessionDropdown, setShowSessionDropdown] = useState(false);
  
  const symbolRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (symbolRef.current && !symbolRef.current.contains(event.target as Node)) setShowSymbolDropdown(false);
      if (sessionRef.current && !sessionRef.current.contains(event.target as Node)) setShowSessionDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.size > 1024 * 1024 * 3.5) {
        alert("圖片檔案過大 (建議小於 3.5MB)！");
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, { data: reader.result as string, description: '' }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const updateImageDescription = (index: number, description: string) => {
    setImages(prev => prev.map((img, i) => i === index ? { ...img, description } : img));
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPnl = parseFloat(pnl);
    const parsedRr = parseFloat(rrRatio);
    if (!symbol) { alert("請輸入交易標的"); return; }
    if (isNaN(parsedPnl)) { alert("請輸入正確的盈虧金額"); return; }
    if (isNaN(parsedRr)) { alert("請輸入正確的盈虧比"); return; }

    const finalDate = useTime ? new Date(dateTimeValue).toISOString() : new Date(dateValue).toISOString();
    onSave({ 
      date: finalDate, 
      symbol: symbol.toUpperCase(), 
      side, 
      strategy: strategy || 'Manual', 
      session, 
      pnl: parsedPnl, 
      rrRatio: parsedRr, 
      notes, 
      images, 
      tags: selectedTags 
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 bg-slate-900/40 backdrop-blur-md overflow-y-auto pt-6 pb-20">
      <div className="relative w-full max-w-xl bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in zoom-in duration-300">
        <button onClick={onClose} type="button" className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 z-10"><X size={16} strokeWidth={2.5} /></button>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest block mb-0.5">Editor</span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">紀錄這筆交易</h2>
          </div>
          
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 relative" ref={symbolRef}>
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">Symbol</label>
                  <input required type="text" placeholder="BTCUSDT" value={symbol} onClick={() => setShowSymbolDropdown(true)} onChange={(e) => setSymbol(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none" />
                  {showSymbolDropdown && settings?.frequentSymbols && settings.frequentSymbols.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-32 overflow-y-auto">
                      {settings.frequentSymbols.map(s => <button key={s} type="button" onClick={() => {setSymbol(s); setShowSymbolDropdown(false);}} className="w-full text-left px-3 py-2 text-[10px] font-black hover:bg-slate-50">{s}</button>)}
                    </div>
                  )}
                </div>
                <div className="space-y-1 relative" ref={sessionRef}>
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">Session</label>
                  <input type="text" placeholder="亞盤" value={session} onClick={() => setShowSessionDropdown(true)} onChange={(e) => setSession(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none" />
                  {showSessionDropdown && settings?.frequentSessions && settings.frequentSessions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-32 overflow-y-auto">
                      {settings.frequentSessions.map(s => <button key={s} type="button" onClick={() => {setSession(s); setShowSessionDropdown(false);}} className="w-full text-left px-3 py-2 text-[10px] font-black hover:bg-slate-50">{s}</button>)}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">Execution Time</label>
                <div className="flex items-center gap-2">
                  <input required type={useTime ? "datetime-local" : "date"} value={useTime ? dateTimeValue : dateValue} onChange={(e) => useTime ? setDateTimeValue(e.target.value) : setDateValue(e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none mono" />
                  <button type="button" onClick={() => setUseTime(!useTime)} className={`p-2.5 rounded-xl transition-colors ${useTime ? 'bg-blue-600 text-white' : 'bg-slate-200 text-blue-900/40'}`}><Clock size={16} /></button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">Side</label>
                  <div className="flex gap-1 p-1 bg-white rounded-xl border border-slate-200">
                    <button type="button" onClick={() => setSide('LONG')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black ${side === 'LONG' ? 'bg-emerald-500 text-white shadow-sm' : 'text-blue-900/40'}`}>LONG</button>
                    <button type="button" onClick={() => setSide('SHORT')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black ${side === 'SHORT' ? 'bg-rose-500 text-white shadow-sm' : 'text-blue-900/40'}`}>SHORT</button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">RR Ratio</label>
                  <input required type="number" step="0.1" placeholder="2.0" value={rrRatio} onChange={(e) => setRrRatio(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none mono" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">P&L ($)</label>
                <input required type="number" step="0.01" placeholder="0.00" value={pnl} onChange={(e) => setPnl(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none mono" />
              </div>
            </div>

            {/* Tags Selection Section */}
            <div className="space-y-2">
              <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1 flex items-center gap-1.5">
                <TagIcon size={10} /> Strategy Tags
              </label>
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-[1.5rem]">
                <div className="flex flex-wrap gap-1.5">
                  {settings?.frequentTags && settings.frequentTags.length > 0 ? (
                    settings.frequentTags.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${
                          selectedTags.includes(tag)
                            ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100'
                            : 'bg-white border-slate-200 text-blue-900/40 hover:border-blue-300'
                        }`}
                      >
                        #{tag}
                      </button>
                    ))
                  ) : (
                    <span className="text-[9px] font-black text-blue-900/20 uppercase tracking-widest">無預設標籤，請在設定中新增</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">Notes</label>
              <textarea rows={3} placeholder="寫下你的交易想法..." value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[11px] text-slate-900 focus:outline-none resize-none font-bold" />
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1 flex items-center gap-1.5">
                <ImageIcon size={10} /> Visual Evidence
              </label>
              {images.length > 0 && (
                <div className="space-y-4 mb-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative bg-slate-50 rounded-[1.5rem] border border-slate-200 overflow-hidden shadow-sm group">
                      <img src={img.data} className="w-full h-auto block" alt={`Evidence ${idx}`} />
                      <div className="p-3 border-t border-slate-200/50 bg-white">
                        <div className="flex items-start gap-2">
                          <AlignLeft size={10} className="text-blue-900/30 mt-1.5" />
                          <textarea 
                            placeholder="為圖片添加多行描述..." 
                            value={img.description || ''} 
                            rows={2}
                            onChange={(e) => updateImageDescription(idx, e.target.value)}
                            className="flex-1 bg-transparent border-none text-[10px] font-black text-blue-900 focus:outline-none placeholder:text-blue-900/20 resize-none py-1"
                          />
                        </div>
                      </div>
                      <button type="button" onClick={() => removeImage(idx)} className="absolute top-2 right-2 p-1.5 bg-rose-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={12} /></button>
                    </div>
                  ))}
                </div>
              )}
              <label className="w-full py-8 border-2 border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center hover:bg-slate-50 hover:border-blue-300 transition-all cursor-pointer group">
                <div className="p-3 bg-blue-50 rounded-full mb-2 group-hover:scale-110 transition-transform"><Plus size={20} className="text-blue-500" /></div>
                <span className="text-[10px] font-black text-blue-900/30 uppercase tracking-widest">點擊上傳交易截圖</span>
                <input type="file" multiple accept="image/*" onChange={(e) => handleFiles(e.target.files)} className="hidden" />
              </label>
            </div>
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] tracking-widest py-4 rounded-2xl shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-2 uppercase">
            <Check size={18} strokeWidth={3} />保存這筆交易
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddTradeModal;
