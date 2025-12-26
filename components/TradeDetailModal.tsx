import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, Target, Award, Info, Trash2, Clock, Zap, Edit2, Plus, Tag as TagIcon, Check, Image as ImageIcon, MapPin, AlignLeft, Share2, Maximize2, MessageSquare, Save, DollarSign } from 'lucide-react';
import { Trade, UserSettings, AppMode } from '../types';
import ShareTradeModal from './ShareTradeModal';

interface TradeDetailModalProps {
  trade: Trade;
  onClose: () => void;
  onDelete?: (id: string) => void;
  onUpdate?: (trade: Trade) => void;
  settings?: UserSettings;
  mode: AppMode;
  isPrivacyActive?: boolean;
}

const TradeDetailModal: React.FC<TradeDetailModalProps> = ({ trade, onClose, onDelete, onUpdate, settings, mode, isPrivacyActive }) => {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [isEditingStats, setIsEditingStats] = useState(false);
  const [tempTags, setTempTags] = useState<string[]>(trade.tags || []);
  const [newTagInput, setNewTagInput] = useState('');
  
  const [tempPnl, setTempPnl] = useState<string>(trade.pnl.toString());
  const [tempRr, setTempRr] = useState<string>(trade.rrRatio.toString());
  const [showRrDropdown, setShowRrDropdown] = useState(false);
  const rrRef = useRef<HTMLDivElement>(null);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  // 滑動手勢相關
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
    };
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

  const handleDelete = () => {
    if (onDelete) {
      onDelete(trade.id);
      onClose();
    }
  };

  const removeImage = (index: number) => {
    if (!onUpdate || !trade.images) return;
    const newImages = trade.images.filter((_, i) => i !== index);
    onUpdate({ ...trade, images: newImages });
    
    // 調整當前索引
    if (activeImageIndex >= newImages.length && newImages.length > 0) {
      setActiveImageIndex(newImages.length - 1);
    } else if (newImages.length === 0) {
      setActiveImageIndex(0);
    }
  };

  const saveTags = () => {
    if (onUpdate) onUpdate({ ...trade, tags: tempTags });
    setIsEditingTags(false);
  };

  const toggleTempTag = (tag: string) => {
    setTempTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleAddNewTag = () => {
    const val = newTagInput.trim();
    if (val && !tempTags.includes(val)) {
      setTempTags(prev => [...prev, val]);
      setNewTagInput('');
    }
  };

  const saveStats = () => {
    const p = parseFloat(tempPnl);
    const r = parseFloat(tempRr);
    if (isNaN(p) || isNaN(r)) {
      alert("請輸入正確的數字格式");
      return;
    }
    if (onUpdate) onUpdate({ ...trade, pnl: p, rrRatio: r });
    setIsEditingStats(false);
  };

  const handleAddNewImages = (files: FileList | null) => {
    if (!files || !onUpdate) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImageData = reader.result as string;
        onUpdate({ 
          ...trade, 
          images: [...(trade.images || []), { data: newImageData, description: '' }] 
        });
        setActiveImageIndex((trade.images?.length || 0));
      };
      reader.readAsDataURL(file);
    });
  };

  const updateImageDescription = (index: number, description: string) => {
    if (onUpdate) {
      const newImages = trade.images.map((img, i) => i === index ? { ...img, description } : img);
      onUpdate({ ...trade, images: newImages });
    }
  };

  const updateTradeNotes = (newNotes: string) => {
    if (onUpdate) {
      onUpdate({ ...trade, notes: newNotes });
    }
  };

  const nextImage = () => {
    if (trade.images && activeImageIndex < trade.images.length - 1) {
      setActiveImageIndex(prev => prev + 1);
      setIsEditingDescription(false);
    }
  };

  const prevImage = () => {
    if (activeImageIndex > 0) {
      setActiveImageIndex(prev => prev - 1);
      setIsEditingDescription(false);
    }
  };

  // 手勢處理邏輯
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
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      nextImage();
    } else if (isRightSwipe) {
      prevImage();
    }
  };

  const currentImage = trade.images?.[activeImageIndex];

  return (
    <>
      <div className="fixed inset-0 z-[120] flex items-start justify-center bg-slate-900/60 backdrop-blur-md overflow-y-auto px-4 py-6 md:py-10">
        <div className="fixed inset-0 -z-10" onClick={onClose}></div>
        <div className="relative w-full max-w-4xl bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in zoom-in duration-300 flex flex-col overflow-hidden mb-10">
          <div className="bg-white border-b border-slate-50 px-6 py-5 md:px-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-blue-500" />
                <span className="text-[10px] font-black text-blue-900/80 uppercase tracking-widest">{mode === 'JOURNAL' ? 'Journal Insight' : 'Backtest Insight'}</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setIsShareModalOpen(true)} className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-all flex items-center gap-2 px-4">
                  <Share2 size={14} strokeWidth={2.5} /><span className="text-[10px] font-black uppercase">Share Trade</span>
                </button>
                {onDelete && (
                  <button onClick={() => isConfirmingDelete ? handleDelete() : setIsConfirmingDelete(true)} onMouseLeave={() => setIsConfirmingDelete(false)} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${isConfirmingDelete ? 'bg-rose-600 text-white shadow-lg' : 'bg-rose-50 text-rose-500 hover:bg-rose-100'}`}>
                    <Trash2 size={14} strokeWidth={2.5} />{isConfirmingDelete && <span className="text-[10px] font-black uppercase">Confirm Delete</span>}
                  </button>
                )}
                <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 text-blue-900/60 rounded-xl transition-all"><X size={18} strokeWidth={3} /></button>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div className="flex items-end gap-4">
                  <h2 className="text-5xl font-black text-slate-900 tracking-tighter mono leading-none uppercase">{trade.symbol}</h2>
                  <div className={`px-3 py-1 rounded-xl text-[11px] font-black tracking-widest uppercase ${trade.side === 'LONG' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{trade.side}</div>
                </div>
                
                {!isEditingTags ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {trade.tags?.map(tag => <span key={tag} className="px-3 py-1.5 bg-slate-50 border border-slate-100 text-blue-900/80 rounded-xl text-[10px] font-black uppercase">#{tag}</span>)}
                    <button onClick={() => setIsEditingTags(true)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5 ml-1"><Edit2 size={13} /><span className="text-[10px] font-black uppercase tracking-tighter">Manage Tags</span></button>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-blue-100 animate-in slide-in-from-top-2 duration-300 space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Editing Strategy Tags</span>
                      <button onClick={saveTags} className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase shadow-md shadow-blue-100"><Check size={12} strokeWidth={3} /> Done</button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...(settings?.frequentTags || []), ...tempTags])).map(tag => (
                        <button
                          key={tag}
                          onClick={() => toggleTempTag(tag)}
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${
                            tempTags.includes(tag)
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-white border-slate-200 text-blue-900/40 hover:border-blue-300'
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="新增自定義標籤..." 
                        value={newTagInput}
                        onChange={e => setNewTagInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddNewTag()}
                        className="flex-1 bg-white border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                      <button onClick={handleAddNewTag} className="p-2 bg-slate-900 text-white rounded-xl"><Plus size={16} strokeWidth={3} /></button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 items-end">
                 <div className="text-right">
                    <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest block mb-0.5">Execution Date</span>
                    <span className="text-sm font-black mono text-slate-900">{new Date(trade.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                 </div>
                 <div className="w-px h-8 bg-slate-100 self-center"></div>

                 {!isEditingStats ? (
                   <>
                     <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                        <div className="flex items-center justify-end gap-1 mb-0.5">
                          <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest">Risk Reward</span>
                          <Edit2 size={8} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <span className="text-sm font-black mono text-slate-900">{trade.rrRatio}R</span>
                     </div>
                     <div className="w-px h-8 bg-slate-100 self-center"></div>
                     <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                        <div className="flex items-center justify-end gap-1 mb-0.5">
                          <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest">Final P&L</span>
                          <Edit2 size={8} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <span className={`text-sm font-black mono ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isPrivacyActive ? '••••' : `$${trade.pnl.toLocaleString()}`}
                        </span>
                     </div>
                   </>
                 ) : (
                   <div className="flex items-center gap-3 bg-blue-50/50 p-2 rounded-2xl border border-blue-100 animate-in slide-in-from-right-4 duration-300">
                      <div className="flex flex-col gap-1 relative" ref={rrRef}>
                        <span className="text-[7px] font-black text-blue-600 uppercase tracking-widest ml-1">RR</span>
                        <div className="relative">
                          <input 
                            type="number" step="0.1" value={tempRr} 
                            onChange={e => setTempRr(e.target.value)}
                            onFocus={() => setShowRrDropdown(true)}
                            className="w-16 bg-white border border-slate-200 rounded-lg py-1 px-2 text-xs font-black mono focus:outline-none" 
                          />
                          {showRrDropdown && (
                            <div className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-slate-200 rounded-lg shadow-xl z-[150] overflow-hidden">
                              {settings?.frequentRrRatios.map(r => (
                                <button key={r} type="button" onClick={() => { setTempRr(r.toString()); setShowRrDropdown(false); }} className="w-full text-left px-2 py-1.5 text-[9px] font-black hover:bg-slate-50 mono border-b border-slate-50 last:border-none">
                                  {r}R
                                </button>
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
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-5 bg-blue-600 rounded-full"></div>
                  <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                    <ImageIcon size={14} className="text-blue-500" /> Chart Evidence
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all cursor-pointer active:scale-95">
                    <Plus size={14} strokeWidth={3} /> Add Chart
                    <input type="file" multiple accept="image/*" className="hidden" onChange={e => handleAddNewImages(e.target.files)} />
                  </label>
                  {trade.images && trade.images.length > 1 && (
                    <div className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-blue-900/70 mono tracking-tighter">
                      {activeImageIndex + 1} OF {trade.images.length}
                    </div>
                  )}
                </div>
              </div>

              {trade.images && trade.images.length > 0 ? (
                <div className="relative group/carousel">
                  {/* 圖框容器改為自適應高度 */}
                  <div 
                    className="relative overflow-hidden w-full touch-pan-y cursor-grab active:cursor-grabbing min-h-[200px]"
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                    onMouseDown={onTouchStart}
                    onMouseMove={onTouchMove}
                    onMouseUp={onTouchEnd}
                    onMouseLeave={onTouchEnd}
                  >
                    <div 
                      className="flex w-full transition-transform duration-500 ease-out pointer-events-none"
                      style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}
                    >
                      {trade.images.map((img, idx) => (
                        <div key={idx} className="min-w-full flex items-center justify-center relative p-1">
                          {/* 每張圖片獨立的圖框：自適應圖片比例與原始大小 */}
                          <div className="relative bg-slate-950 border border-slate-200 rounded-[2.5rem] shadow-2xl overflow-hidden pointer-events-auto">
                            <img 
                              src={img.data} 
                              className="max-w-full h-auto max-h-[80vh] block object-scale-down select-none" 
                              alt={`Evidence ${idx + 1}`} 
                              draggable={false}
                            />
                            {/* 功能按鈕移至圖框內部 */}
                            <button 
                              type="button" 
                              onClick={(e) => { e.stopPropagation(); removeImage(idx); }} 
                              className="absolute top-4 left-4 p-2.5 bg-rose-500/80 hover:bg-rose-600 text-white rounded-xl shadow-lg backdrop-blur-sm opacity-0 group-hover/carousel:opacity-100 transition-all active:scale-90 z-20"
                            >
                              <Trash2 size={16} strokeWidth={2.5} />
                            </button>
                            <button 
                              onClick={() => setIsLightboxOpen(true)}
                              className="absolute top-4 right-4 p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full transition-all border border-white/10 opacity-0 group-hover/carousel:opacity-100 z-10"
                            >
                              <Maximize2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {trade.images.length > 1 && (
                      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/20 backdrop-blur-md rounded-full z-10">
                        {trade.images.map((_, idx) => (
                          <div 
                            key={idx} 
                            onClick={(e) => { e.stopPropagation(); setActiveImageIndex(idx); }}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === activeImageIndex ? 'w-10 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'w-2 bg-white/30 hover:bg-white/50'}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-8">
                    {isEditingDescription ? (
                      <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-4 bg-blue-50/50 p-6 rounded-3xl border border-blue-100">
                        <div className="flex items-center justify-between mb-1">
                           <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Editing Annotation for Chart #{activeImageIndex + 1}</span>
                           <button onClick={() => setIsEditingDescription(false)} className="text-blue-400 hover:text-blue-600 transition-colors"><X size={14}/></button>
                        </div>
                        <textarea 
                          autoFocus
                          rows={4}
                          value={currentImage?.description || ''} 
                          onChange={(e) => updateImageDescription(activeImageIndex, e.target.value)}
                          className="w-full bg-white border border-blue-200 rounded-2xl px-5 py-4 text-xs font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none shadow-sm"
                          placeholder="Describe the setup, entry reasons, or mistakes in this screenshot..."
                        />
                        <button 
                          onClick={() => setIsEditingDescription(false)} 
                          className="self-end px-6 py-2 bg-blue-600 text-white rounded-xl text-[11px] font-black uppercase shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all"
                        >
                          Save Changes
                        </button>
                      </div>
                    ) : (
                      <div 
                        onClick={() => setIsEditingDescription(true)} 
                        className="group flex flex-col gap-3 bg-slate-50/50 p-6 rounded-[2rem] border-2 border-transparent hover:border-blue-100 hover:bg-white transition-all cursor-pointer shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <AlignLeft size={12} className="text-blue-900/60 group-hover:text-blue-500 transition-colors" />
                            <span className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">Chart Analysis & Remarks</span>
                          </div>
                          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all text-blue-500">
                             <Edit2 size={10} /><span className="text-[8px] font-black uppercase">Edit Note</span>
                          </div>
                        </div>
                        <p className={`text-[11px] font-black uppercase tracking-tight leading-relaxed whitespace-pre-wrap ${currentImage?.description ? 'text-blue-900/80' : 'text-blue-900/50 italic'}`}>
                          {currentImage?.description || 'Click to add specific notes for this chart screenshot...'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-20 bg-slate-50 border border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-blue-900/50">
                  <ImageIcon size={48} strokeWidth={1} className="mb-4" />
                  <span className="text-[11px] font-black uppercase tracking-[0.3em]">No Visual Evidence Linked</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-50">
               <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-4 bg-slate-200 rounded-full"></div>
                      <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Trade Retrospective</h3>
                    </div>
                    {!isEditingNotes && (
                      <button 
                        onClick={() => setIsEditingNotes(true)}
                        className="text-blue-500 hover:text-blue-700 transition-colors flex items-center gap-1.5"
                      >
                        <Edit2 size={10} /><span className="text-[9px] font-black uppercase">Edit Journal</span>
                      </button>
                    )}
                  </div>
                  
                  {isEditingNotes ? (
                    <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-4 bg-slate-50 p-6 rounded-[2.5rem] border border-blue-100">
                      <textarea 
                        autoFocus
                        rows={6}
                        value={trade.notes || ''} 
                        onChange={(e) => updateTradeNotes(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 text-xs font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none shadow-sm text-slate-800"
                        placeholder="Reflect on this trade: what went well? what could be improved?"
                      />
                      <button 
                        onClick={() => setIsEditingNotes(false)} 
                        className="self-end px-6 py-2 bg-slate-900 text-white rounded-xl text-[11px] font-black uppercase shadow-xl hover:bg-slate-800 active:scale-95 transition-all"
                      >
                        Save Retrospective
                      </button>
                    </div>
                  ) : (
                    <div 
                      onClick={() => setIsEditingNotes(true)}
                      className="group p-7 bg-slate-50/50 rounded-[2.5rem] border border-slate-50/80 hover:bg-white hover:border-blue-50 transition-all cursor-pointer relative"
                    >
                      <p className="text-xs text-slate-800 font-bold leading-relaxed italic whitespace-pre-wrap">
                        {trade.notes || 'No retrospective comments recorded. Click to add your thoughts...'}
                      </p>
                      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                         <MessageSquare size={14} className="text-blue-900/50" />
                      </div>
                    </div>
                  )}
               </div>

               <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-slate-200 rounded-full"></div>
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Execution Details</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <DetailMiniCard label="Strategy" value={trade.strategy || 'Manual'} />
                     <DetailMiniCard label="Session" value={trade.session || 'Global'} />
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>

      {isLightboxOpen && currentImage && (
        <div className="fixed inset-0 z-[300] bg-black/98 flex flex-col animate-in fade-in duration-500">
          <div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-center z-10">
            <div className="flex flex-col">
              <span className="text-white font-black text-lg tracking-tighter mono uppercase">{trade.symbol}</span>
              <span className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">Evidence {activeImageIndex + 1} OF {trade.images.length}</span>
            </div>
            <button 
              onClick={() => setIsLightboxOpen(false)}
              className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border border-white/20"
            >
              <X size={28} strokeWidth={2.5} />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4">
             <img src={currentImage.data} className="max-w-full max-h-full object-contain shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in duration-300" alt="Full Screen Chart" />
          </div>
        </div>
      )}

      {isShareModalOpen && <ShareTradeModal trade={trade} onClose={() => setIsShareModalOpen(false)} mode={mode} />}
    </>
  );
};

const DetailMiniCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">{label}</span>
    <span className="text-[11px] font-black text-slate-900 uppercase truncate block">{value}</span>
  </div>
);

export default TradeDetailModal;