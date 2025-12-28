import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, Target, Award, Info, Trash2, Clock, Zap, Edit2, Plus, Tag as TagIcon, Check, Image as ImageIcon, MapPin, AlignLeft, Share2, Maximize2, MessageSquare, Save, DollarSign, Crop, LayoutList, AlertCircle } from 'lucide-react';
import { Trade, UserSettings, AppMode, Viewport } from '../types';
import ShareTradeModal from './ShareTradeModal';
import { compressImage } from '../imageUtils';

interface TradeDetailModalProps {
  trade: Trade;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onUpdate?: (trade: Trade) => void;
  settings?: UserSettings;
  mode: AppMode;
  isPrivacyActive?: boolean;
}

const ViewportEditor: React.FC<{
  image: string;
  initialViewport?: Viewport;
  onConfirm: (v: Viewport) => void;
  onCancel: () => void;
}> = ({ image, initialViewport, onConfirm, onCancel }) => {
  const [vp, setVp] = useState<Viewport>(initialViewport || { x: 0, y: 0, w: 100, h: 100 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState<'move' | 'nw' | 'ne' | 'sw' | 'se' | null>(null);
  const startPos = useRef({ x: 0, y: 0, vp: { ...vp } });

  const handleStart = (e: React.MouseEvent | React.TouchEvent, type: 'move' | 'nw' | 'ne' | 'sw' | 'se') => {
    e.stopPropagation();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    startPos.current = { x: clientX, y: clientY, vp: { ...vp } };
    setIsDragging(type);
  };

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !containerRef.current) return;
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const rect = containerRef.current.getBoundingClientRect();
      const dx = ((clientX - startPos.current.x) / rect.width) * 100;
      const dy = ((clientY - startPos.current.y) / rect.height) * 100;

      setVp(prev => {
        let { x, y, w, h } = startPos.current.vp;
        if (isDragging === 'move') {
          x = Math.max(0, Math.min(100 - w, x + dx));
          y = Math.max(0, Math.min(100 - h, y + dy));
        } else if (isDragging === 'nw') {
          const newX = Math.max(0, Math.min(x + w - 10, x + dx));
          const newY = Math.max(0, Math.min(y + h - 10, y + dy));
          w = w + (x - newX);
          h = h + (y - newY);
          x = newX;
          y = newY;
        } else if (isDragging === 'se') {
          w = Math.max(10, Math.min(100 - x, w + dx));
          h = Math.max(10, Math.min(100 - y, h + dy));
        } else if (isDragging === 'ne') {
          const newY = Math.max(0, Math.min(y + h - 10, y + dy));
          h = h + (y - newY);
          y = newY;
          w = Math.max(10, Math.min(100 - x, w + dx));
        } else if (isDragging === 'sw') {
          const newX = Math.max(0, Math.min(x + w - 10, x + dx));
          w = w + (x - newX);
          x = newX;
          h = Math.max(10, Math.min(100 - y, h + dy));
        }
        return { x, y, w, h };
      });
    };

    const handleEnd = () => setIsDragging(null);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleEnd);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging]);

  return (
    <div className="fixed inset-0 z-[400] bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-md">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex justify-between items-center text-white">
          <div className="flex items-center gap-2">
            <Crop size={20} className="text-blue-400" />
            <h3 className="font-black text-sm uppercase tracking-widest">調整可視範圍 (VIEWPORT)</h3>
          </div>
          <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button>
        </div>
        
        <div className="w-full flex justify-center bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 p-4 min-h-[300px] items-center">
          <div ref={containerRef} className="relative inline-block leading-[0]">
            <img src={image} className="max-w-full max-h-[60vh] block opacity-40 select-none pointer-events-none" />
            <div 
              className="absolute border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] cursor-move"
              style={{ left: `${vp.x}%`, top: `${vp.y}%`, width: `${vp.w}%`, height: `${vp.h}%` }}
              onMouseDown={(e) => handleStart(e, 'move')}
              onTouchStart={(e) => handleStart(e, 'move')}
            >
              <div className="absolute -top-3.5 -left-3.5 w-7 h-7 flex items-center justify-center cursor-nw-resize z-20" onMouseDown={(e) => handleStart(e, 'nw')} onTouchStart={(e) => handleStart(e, 'nw')}>
                <div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" />
              </div>
              <div className="absolute -top-3.5 -right-3.5 w-7 h-7 flex items-center justify-center cursor-ne-resize z-20" onMouseDown={(e) => handleStart(e, 'ne')} onTouchStart={(e) => handleStart(e, 'ne')}>
                <div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" />
              </div>
              <div className="absolute -bottom-3.5 -left-3.5 w-7 h-7 flex items-center justify-center cursor-sw-resize z-20" onMouseDown={(e) => handleStart(e, 'sw')} onTouchStart={(e) => handleStart(e, 'sw')}>
                <div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" />
              </div>
              <div className="absolute -bottom-3.5 -right-3.5 w-7 h-7 flex items-center justify-center cursor-se-resize z-20" onMouseDown={(e) => handleStart(e, 'se')} onTouchStart={(e) => handleStart(e, 'se')}>
                <div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => setVp({x:0,y:0,w:100,h:100})} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-xl transition-all border border-white/10">重置範圍</button>
          <button onClick={() => onConfirm(vp)} className="flex-[2] py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-[0.3em] rounded-xl transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2"><Check size={16} strokeWidth={3} /> 確認範圍</button>
        </div>
      </div>
    </div>
  );
};

const TradeDetailModal: React.FC<TradeDetailModalProps> = ({ trade, onClose, onDelete, onUpdate, settings, mode, isPrivacyActive }) => {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [tempTags, setTempTags] = useState<string[]>(trade.tags || []);
  const [newTagInput, setNewTagInput] = useState('');
  const [imageRatios, setImageRatios] = useState<Record<number, number>>({});
  const [isCompressing, setIsCompressing] = useState(false);
  
  const [tempPnl, setTempPnl] = useState<string>(trade.pnl === 0 ? '' : trade.pnl.toString());
  const [tempRr, setTempRr] = useState<string>(trade.rrRatio === 0 ? '' : trade.rrRatio.toString());
  const [showRrDropdown, setShowRrDropdown] = useState(false);
  const rrRef = useRef<HTMLDivElement>(null);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isViewportEditorOpen, setIsViewportEditorOpen] = useState(false);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsLightboxOpen(false); };
    const handleClickOutside = (event: MouseEvent) => { 
      if (rrRef.current && !rrRef.current.contains(event.target as Node)) {
        setShowRrDropdown(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    document.addEventListener('mousedown', handleClickOutside);
    return () => { 
      window.removeEventListener('keydown', handleEsc); 
      document.removeEventListener('mousedown', handleClickOutside); 
    };
  }, []);

  const handleDelete = () => { if (onDelete) { onDelete(trade.id); onClose(); } };

  const removeImage = (index: number) => {
    if (!onUpdate || !trade.images) return;
    const newImages = trade.images.filter((_, i) => i !== index);
    onUpdate({ ...trade, images: newImages });
    if (activeImageIndex >= newImages.length && newImages.length > 0) setActiveImageIndex(newImages.length - 1);
    else if (newImages.length === 0) setActiveImageIndex(0);
  };

  const saveTags = () => { if (onUpdate) onUpdate({ ...trade, tags: tempTags }); setIsEditingTags(false); };
  const toggleTempTag = (tag: string) => { setTempTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]); };
  const handleAddNewTag = () => { const val = newTagInput.trim(); if (val && !tempTags.includes(val)) { setTempTags(prev => [...prev, val]); setNewTagInput(''); } };

  const saveStats = () => {
    const p = parseFloat(tempPnl); const r = parseFloat(tempRr);
    if (isNaN(p) || isNaN(r)) { alert("請輸入正確的數字格式"); return; }
    if (onUpdate) onUpdate({ ...trade, pnl: p, rrRatio: r });
    setIsEditingStats(false);
  };

  const handleCloseTrade = () => {
    if (!tempPnl || !tempRr) {
      alert("請填寫 RR Ratio 與 PNL 以平倉交易！");
      return;
    }
    const p = parseFloat(tempPnl);
    const r = parseFloat(tempRr);
    if (isNaN(p) || isNaN(r)) {
      alert("請輸入正確的數字格式");
      return;
    }
    if (onUpdate) {
      onUpdate({ ...trade, pnl: p, rrRatio: r, status: 'CLOSED' });
      onClose();
    }
  };

  const handleAddNewImages = async (files: FileList | null) => {
    if (!files || !onUpdate) return;
    setIsCompressing(true);
    
    try {
      const fileArray = Array.from(files);
      const newImages = [...(trade.images || [])];
      
      for (const file of fileArray) {
        // 使用壓縮引擎處理圖片
        const compressedData = await compressImage(file);
        newImages.push({ data: compressedData, description: '' });
      }
      
      onUpdate({ ...trade, images: newImages });
      setActiveImageIndex(newImages.length - 1);
    } catch (err) {
      console.error("Image processing failed:", err);
      alert("圖片處理失敗，請重試。");
    } finally {
      setIsCompressing(false);
    }
  };

  const updateImageDescription = (index: number, description: string) => { if (onUpdate) { const newImages = trade.images.map((img, i) => i === index ? { ...img, description } : img); onUpdate({ ...trade, images: newImages }); } };
  const updateImageViewport = (index: number, viewport: Viewport) => { if (onUpdate) { const newImages = trade.images.map((img, i) => i === index ? { ...img, viewport } : img); onUpdate({ ...trade, images: newImages }); } setIsViewportEditorOpen(false); };
  const updateTradeNotes = (newNotes: string) => { if (onUpdate) onUpdate({ ...trade, notes: newNotes }); };

  const nextImage = () => { if (trade.images && activeImageIndex < trade.images.length - 1) { setActiveImageIndex(prev => prev + 1); setIsEditingDescription(false); } };
  const prevImage = () => { if (activeImageIndex > 0) { setActiveImageIndex(prev => prev - 1); setIsEditingDescription(false); } };

  const onTouchStart = (e: React.TouchEvent | React.MouseEvent) => { touchEndX.current = null; touchStartX.current = 'touches' in e ? e.touches[0].clientX : e.clientX; };
  const onTouchMove = (e: React.TouchEvent | React.MouseEvent) => { touchEndX.current = 'touches' in e ? e.touches[0].clientX : e.clientX; };
  const onTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    if (distance > minSwipeDistance) nextImage();
    else if (distance < -minSwipeDistance) prevImage();
  };

  const currentImage = trade.images?.[activeImageIndex];
  const isOpenTrade = trade.status === 'OPEN';

  return (
    <>
      <div className="fixed inset-0 z-[120] flex items-start justify-center bg-slate-900/60 backdrop-blur-md overflow-y-auto px-4 py-6 md:py-10">
        <div className="fixed inset-0 -z-10" onClick={onClose}></div>
        <div className="relative w-full max-w-4xl bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in zoom-in duration-300 flex flex-col overflow-hidden mb-10">
          <div className="bg-white border-b border-slate-50 px-6 py-5 md:px-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2"><Zap size={14} className="text-blue-500" /><span className="text-[10px] font-black text-blue-900/80 uppercase tracking-widest">{mode === 'JOURNAL' ? 'Journal Insight' : 'Backtest Insight'}</span></div>
              <div className="flex items-center gap-2">
                <button onClick={() => setIsShareModalOpen(true)} className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-all flex items-center gap-2 px-4"><Share2 size={14} strokeWidth={2.5} /><span className="text-[10px] font-black uppercase">Share Trade</span></button>
                {onDelete && <button onClick={() => isConfirmingDelete ? handleDelete() : setIsConfirmingDelete(true)} onMouseLeave={() => setIsConfirmingDelete(false)} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${isConfirmingDelete ? 'bg-rose-600 text-white shadow-lg' : 'bg-rose-50 text-rose-500 hover:bg-rose-100'}`}><Trash2 size={14} strokeWidth={2.5} />{isConfirmingDelete && <span className="text-[10px] font-black uppercase">Confirm Delete</span>}</button>}
                <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 text-blue-900/60 rounded-xl transition-all"><X size={18} strokeWidth={3} /></button>
              </div>
            </div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div className="flex items-end gap-4"><h2 className="text-5xl font-black text-slate-900 tracking-tighter mono leading-none uppercase">{trade.symbol}</h2><div className={`px-3 py-1 rounded-xl text-[11px] font-black tracking-widest uppercase ${trade.side === 'LONG' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{trade.side}</div></div>
                {!isEditingTags ? <div className="flex flex-wrap items-center gap-2">{trade.tags?.map(tag => <span key={tag} className="px-3 py-1.5 bg-slate-50 border border-slate-100 text-blue-900/80 rounded-xl text-[10px] font-black uppercase">#{tag}</span>)}<button onClick={() => setIsEditingTags(true)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5 ml-1"><Edit2 size={13} /><span className="text-[10px] font-black uppercase tracking-tighter">Manage Tags</span></button></div> : <div className="bg-slate-50 p-4 rounded-2xl border border-blue-100 animate-in slide-in-from-top-2 duration-300 space-y-3"><div className="flex items-center justify-between mb-1"><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Editing Strategy Tags</span><button onClick={saveTags} className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase shadow-md shadow-blue-100"><Check size={12} strokeWidth={3} /> Done</button></div><div className="flex flex-wrap gap-1.5">{Array.from(new Set([...(settings?.frequentTags || []), ...tempTags])).map(tag => <button key={tag} onClick={() => toggleTempTag(tag)} className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${tempTags.includes(tag) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-blue-900/40 hover:border-blue-300'}`}>#{tag}</button>)}</div><div className="flex gap-2"><input type="text" placeholder="新增自定義標籤..." value={newTagInput} onChange={e => setNewTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddNewTag()} className="flex-1 bg-white border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20" /><button onClick={handleAddNewTag} className="p-2 bg-slate-900 text-white rounded-xl"><Plus size={16} strokeWidth={3} /></button></div></div>}
              </div>
              <div className="flex gap-4 items-end">
                 <div className="text-right"><span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest block mb-0.5">Execution Date</span><span className="text-sm font-black mono text-slate-900">{new Date(trade.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span></div>
                 <div className="w-px h-8 bg-slate-100 self-center"></div>
                 
                 {isOpenTrade ? (
                   <div className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 border border-blue-100 rounded-xl">
                     <LayoutList size={14} className="text-blue-600" />
                     <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">持倉中 (OPEN)</span>
                   </div>
                 ) : (
                   <>
                     {!isEditingStats ? (
                       <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                         <div className="flex items-center justify-end gap-1 mb-0.5">
                           <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest">Risk Reward</span>
                           <Edit2 size={8} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                         </div>
                         <span className="text-sm font-black mono text-slate-900">{trade.rrRatio}R</span>
                       </div>
                     ) : null}
                     <div className="w-px h-8 bg-slate-100 self-center"></div>
                     {!isEditingStats ? (
                       <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                         <div className="flex items-center justify-end gap-1 mb-0.5">
                           <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest">Final P&L</span>
                           <Edit2 size={8} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                         </div>
                         <span className={`text-sm font-black mono ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{isPrivacyActive ? '••••' : `$${trade.pnl.toLocaleString()}`}</span>
                       </div>
                     ) : null}
                   </>
                 )}

                 {isEditingStats && !isOpenTrade && (
                   <div className="flex items-center gap-3 bg-blue-50/50 p-2 rounded-2xl border border-blue-100 animate-in slide-in-from-right-4 duration-300">
                     <div className="flex flex-col gap-1 relative" ref={rrRef}>
                       <span className="text-[7px] font-black text-blue-600 uppercase tracking-widest ml-1">RR</span>
                       <div className="relative">
                         <input type="number" step="0.1" value={tempRr} onChange={e => setTempRr(e.target.value)} onFocus={() => setShowRrDropdown(true)} className="w-16 bg-white border border-slate-200 rounded-lg py-1 px-2 text-xs font-black mono focus:outline-none" />
                         {showRrDropdown && (
                          <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-slate-200 rounded-lg shadow-xl z-[150] overflow-hidden">
                            {settings?.frequentRrRatios.map(r => (
                              <button key={r} type="button" onMouseDown={() => { setTempRr(r.toString()); setShowRrDropdown(false); }} className="w-full text-left px-2 py-1.5 text-[9px] font-black hover:bg-slate-50 mono border-b border-slate-50 last:border-none">{r}R</button>
                            ))}
                          </div>
                         )}
                       </div>
                     </div>
                     <div className="flex flex-col gap-1">
                       <span className="text-[7px] font-black text-blue-600 uppercase tracking-widest ml-1">P&L ($)</span>
                       <input type="number" step="0.01" value={tempPnl} onChange={e => setTempPnl(e.target.value)} className="w-20 bg-white border border-slate-200 rounded-lg py-1 px-2 text-xs font-black mono focus:outline-none" />
                     </div>
                     <button onClick={saveStats} className="self-end p-2 bg-emerald-500 text-white rounded-lg shadow-lg shadow-emerald-100 active:scale-90 transition-all"><Save size={14} strokeWidth={3} /></button>
                   </div>
                 )}
              </div>
            </div>
          </div>
          <div className="p-6 md:p-10 space-y-10">
            {/* 優化後的結算區域 - 體積更精簡且配色更專業 */}
            {isOpenTrade && (
              <div className="bg-slate-50 border border-blue-100 rounded-[2rem] p-5 shadow-sm animate-in slide-in-from-top-4 duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Target size={16} className="text-blue-600" strokeWidth={2.5} />
                    <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">平倉結算 / Settlement</h3>
                  </div>
                  <div className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[8px] font-black uppercase tracking-tighter">Enter Final Results</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 relative" ref={rrRef}>
                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">盈虧比 (RR)</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        step="0.1" 
                        placeholder="2.5" 
                        value={tempRr} 
                        onChange={e => setTempRr(e.target.value)}
                        onFocus={() => setShowRrDropdown(true)}
                        className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm font-black mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all"
                      />
                      {showRrDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl z-[150] overflow-hidden">
                          <div className="p-2 border-b border-slate-50 bg-slate-50 text-[7px] font-black text-slate-400 uppercase tracking-widest">常用數值</div>
                          {settings?.frequentRrRatios.map(r => (
                            <button key={r} type="button" onMouseDown={() => { setTempRr(r.toString()); setShowRrDropdown(false); }} className="w-full text-left px-3 py-2 text-[10px] font-black text-slate-700 hover:bg-blue-50 mono border-b border-slate-50 last:border-none flex items-center justify-between">
                              {r}R <ChevronRight size={10} className="text-blue-200" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">盈虧金額 ($)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      placeholder="0.00" 
                      value={tempPnl} 
                      onChange={e => setTempPnl(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-4 text-sm font-black mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/10 transition-all"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><div className="w-2 h-5 bg-blue-600 rounded-full"></div><h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><ImageIcon size={14} className="text-blue-500" /> Chart Evidence</h3></div>
                <div className="flex items-center gap-3">
                  <label className={`flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all cursor-pointer active:scale-95 ${isCompressing ? 'opacity-50 pointer-events-none' : ''}`}>
                    {isCompressing ? <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div> : <Plus size={14} strokeWidth={3} />}
                    {isCompressing ? '處理中...' : 'Add Chart'}
                    <input type="file" multiple accept="image/*" className="hidden" onChange={e => handleAddNewImages(e.target.files)} disabled={isCompressing} />
                  </label>
                  {trade.images && trade.images.length > 1 && <div className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-blue-900/70 mono tracking-tighter">{activeImageIndex + 1} OF {trade.images.length}</div>}
                </div>
              </div>
              {trade.images && trade.images.length > 0 ? (
                <div className="relative group/carousel">
                  <div className="relative overflow-hidden w-full touch-pan-y cursor-grab active:cursor-grabbing min-h-[200px]" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onMouseDown={onTouchStart} onMouseMove={onTouchMove} onMouseUp={onTouchEnd} onMouseLeave={onTouchEnd}>
                    <div className="flex w-full transition-transform duration-500 ease-out pointer-events-none" style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}>
                      {trade.images.map((img, idx) => {
                        const isFull = !img.viewport || (img.viewport.x === 0 && img.viewport.y === 0 && img.viewport.w === 100 && img.viewport.h === 100);
                        const naturalRatio = imageRatios[idx] || 1;
                        
                        const padBottom = (img.viewport && img.viewport.w > 0) ? (img.viewport.h / img.viewport.w) * naturalRatio * 100 : 60;
                        const zoomWidth = (img.viewport && img.viewport.w > 0) ? (100 / img.viewport.w) * 100 : 100;
                        const leftOffset = (img.viewport && img.viewport.w > 0) ? -(img.viewport.x / img.viewport.w) * 100 : 0;
                        const topOffset = (img.viewport && img.viewport.h > 0) ? -(img.viewport.y / img.viewport.h) * 100 : 0;

                        return (
                          <div key={idx} className="min-w-full flex items-center justify-center relative p-1">
                            <div className="relative w-full bg-slate-950 border border-slate-200 rounded-[2.5rem] shadow-2xl overflow-hidden pointer-events-auto">
                              {isFull ? (
                                <img 
                                  src={img.data} 
                                  onLoad={(e) => {
                                    const r = e.currentTarget.naturalHeight / e.currentTarget.naturalWidth;
                                    if (Number.isFinite(r)) setImageRatios(prev => ({ ...prev, [idx]: r }));
                                  }}
                                  className="block w-full h-auto max-h-[80vh] object-contain select-none" 
                                  alt={`Evidence ${idx + 1}`} 
                                  draggable={false}
                                />
                              ) : (
                                <div className="w-full relative overflow-hidden" style={{ paddingBottom: `${padBottom}%` }}>
                                  <img 
                                    src={img.data} 
                                    onLoad={(e) => {
                                      const r = e.currentTarget.naturalHeight / e.currentTarget.naturalWidth;
                                      if (Number.isFinite(r)) setImageRatios(prev => ({ ...prev, [idx]: r }));
                                    }}
                                    className="absolute block select-none" 
                                    style={{
                                      width: `${zoomWidth}%`,
                                      left: `${leftOffset}%`,
                                      top: `${topOffset}%`,
                                      height: 'auto',
                                      maxWidth: 'none',
                                      maxHeight: 'none'
                                    }}
                                    alt={`Evidence ${idx + 1}`} 
                                    draggable={false}
                                  />
                                </div>
                              )}
                              <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/carousel:opacity-100 transition-all z-10">
                                <button type="button" onClick={() => setIsViewportEditorOpen(true)} className="p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full border border-white/10"><Crop size={18} /></button>
                                <button onClick={() => setIsLightboxOpen(true)} className="p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full transition-all border border-white/10 z-10"><Maximize2 size={18} /></button>
                              </div>
                              <button type="button" onClick={(e) => { e.stopPropagation(); removeImage(idx); }} className="absolute top-4 left-4 p-2.5 bg-rose-500/80 hover:bg-rose-600 text-white rounded-xl shadow-lg backdrop-blur-sm opacity-0 group-hover/carousel:opacity-100 transition-all active:scale-90 z-20"><Trash2 size={16} strokeWidth={2.5} /></button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {trade.images.length > 1 && <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/20 backdrop-blur-md rounded-full z-10">{trade.images.map((_, idx) => <div key={idx} onClick={(e) => { e.stopPropagation(); setActiveImageIndex(idx); }} className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === activeImageIndex ? 'w-10 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'w-2 bg-white/30 hover:bg-white/50'}`}/>)}</div>}
                  </div>
                  <div className="mt-8">
                    {isEditingDescription ? <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-4 bg-blue-50/50 p-6 rounded-3xl border border-blue-100"><div className="flex items-center justify-between mb-1"><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Editing Annotation for Chart #{activeImageIndex + 1}</span><button onClick={() => setIsEditingDescription(false)} className="text-blue-400 hover:text-blue-600 transition-colors"><X size={14}/></button></div><textarea autoFocus rows={4} value={currentImage?.description || ''} onChange={(e) => updateImageDescription(activeImageIndex, e.target.value)} className="w-full bg-white border border-blue-200 rounded-2xl px-5 py-4 text-xs font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none shadow-sm" placeholder="Describe the setup..." /><button onClick={() => setIsEditingDescription(false)} className="self-end px-6 py-2 bg-blue-600 text-white rounded-xl text-[11px] font-black uppercase shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all">Save Changes</button></div> : <div onClick={() => setIsEditingDescription(true)} className="group flex flex-col gap-3 bg-slate-50/50 p-6 rounded-[2rem] border-2 border-transparent hover:border-blue-100 hover:bg-white transition-all cursor-pointer shadow-sm"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><AlignLeft size={12} className="text-blue-900/60 group-hover:text-blue-500 transition-colors" /><span className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">Chart Analysis & Remarks</span></div><div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all text-blue-500"><Edit2 size={10} /><span className="text-[8px] font-black uppercase">Edit Note</span></div></div><p className={`text-[11px] font-black uppercase tracking-tight leading-relaxed whitespace-pre-wrap ${currentImage?.description ? 'text-blue-900/80' : 'text-blue-900/50 italic'}`}>{currentImage?.description || 'Click to add specific notes...'}</p></div>}
                  </div>
                </div>
              ) : <div className="py-20 bg-slate-50 border border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-blue-900/50"><ImageIcon size={48} strokeWidth={1} className="mb-4" /><span className="text-[11px] font-black uppercase tracking-[0.3em]">No Visual Evidence Linked</span></div>}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-50">
               <div className="space-y-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><div className="w-1.5 h-4 bg-slate-200 rounded-full"></div><h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Trade Retrospective</h3></div>{!isEditingNotes && <button onClick={() => setIsEditingNotes(true)} className="text-blue-500 hover:text-blue-700 transition-colors flex items-center gap-1.5"><Edit2 size={10} /><span className="text-[9px] font-black uppercase">Edit Journal</span></button>}</div>{isEditingNotes ? <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-4 bg-slate-50 p-6 rounded-[2.5rem] border border-blue-100"><textarea autoFocus rows={6} value={trade.notes || ''} onChange={(e) => updateTradeNotes(e.target.value)} className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 text-xs font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none shadow-sm text-slate-800" placeholder="Reflect on this trade..." /><button onClick={() => setIsEditingNotes(false)} className="self-end px-6 py-2 bg-slate-900 text-white rounded-xl text-[11px] font-black uppercase shadow-xl hover:bg-slate-800 active:scale-95 transition-all">Save Retrospective</button></div> : <div onClick={() => setIsEditingNotes(true)} className="group p-7 bg-slate-50/50 rounded-[2.5rem] border border-slate-50/80 hover:bg-white hover:border-blue-50 transition-all cursor-pointer relative"><p className="text-xs text-slate-800 font-bold leading-relaxed italic whitespace-pre-wrap">{trade.notes || 'No retrospective comments...'}</p><div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity"><MessageSquare size={14} className="text-blue-900/50" /></div></div>}</div>
               <div className="space-y-4"><div className="flex items-center gap-2"><div className="w-1.5 h-4 bg-slate-200 rounded-full"></div><h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Execution Details</h3></div><div className="grid grid-cols-2 gap-3"><DetailMiniCard label="Strategy" value={trade.strategy || 'Manual'} /><DetailMiniCard label="Session" value={trade.session || 'Global'} /></div></div>
            </div>

            {isOpenTrade && (
              <div className="pt-6">
                <button 
                  onClick={handleCloseTrade}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-blue-100 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  <Check size={18} strokeWidth={3} /> 確認並平倉此筆交易
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {isViewportEditorOpen && currentImage && <ViewportEditor image={currentImage.data} initialViewport={currentImage.viewport} onCancel={() => setIsViewportEditorOpen(false)} onConfirm={(v) => updateImageViewport(activeImageIndex, v)} />}
      {isLightboxOpen && currentImage && <div className="fixed inset-0 z-[300] bg-black/98 flex flex-col animate-in fade-in duration-500"><div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-center z-10"><div className="flex flex-col"><span className="text-white font-black text-lg tracking-tighter mono uppercase">{trade.symbol}</span><span className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">Evidence {activeImageIndex + 1} OF {trade.images.length}</span></div><button onClick={() => setIsLightboxOpen(false)} className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border border-white/20"><X size={28} strokeWidth={2.5} /></button></div><div className="flex-1 flex items-center justify-center p-4"><img src={currentImage.data} className="max-w-full max-h-full object-contain shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in duration-300" alt="Full Screen" /></div></div>}
      {isShareModalOpen && <ShareTradeModal trade={trade} onClose={() => setIsShareModalOpen(false)} mode={mode} />}
    </>
  );
};

const DetailMiniCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm"><span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">{label}</span><span className="text-[11px] font-black text-slate-900 uppercase truncate block">{value}</span></div>
);

const ChevronRight = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export default TradeDetailModal;