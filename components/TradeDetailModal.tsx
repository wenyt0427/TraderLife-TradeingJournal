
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
    if (distance > minSwipeDistance) {
      nextImage();
    } else if (distance < -minSwipeDistance) {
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
                  <Share2 size={14} strokeWidth={2.5} /><span className="text-[10px] font-black uppercase">Share</span>
                </button>
                {onDelete && (
                  <button onClick={() => isConfirmingDelete ? handleDelete() : setIsConfirmingDelete(true)} onMouseLeave={() => setIsConfirmingDelete(false)} className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 ${isConfirmingDelete ? 'bg-rose-600 text-white shadow-lg' : 'bg-rose-50 text-rose-500 hover:bg-rose-100'}`}>
                    <Trash2 size={14} strokeWidth={2.5} />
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
                    <button onClick={() => setIsEditingTags(true)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5 ml-1"><Edit2 size={13} /></button>
                  </div>
                ) : (
                  <div className="bg-slate-50 p-4 rounded-2xl border border-blue-100 animate-in slide-in-from-top-2 duration-300 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...(settings?.frequentTags || []), ...tempTags])).map(tag => (
                        <button key={tag} onClick={() => toggleTempTag(tag)} className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${tempTags.includes(tag) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-blue-900/40'}`}>#{tag}</button>
                      ))}
                      <button onClick={saveTags} className="ml-auto flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white rounded-lg text-[9px] font-black uppercase"><Check size={12} strokeWidth={3} /> Save</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-4 items-end">
                 {!isEditingStats ? (
                   <>
                     <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                        <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest block mb-0.5">Risk Reward</span>
                        <span className="text-sm font-black mono text-slate-900">{trade.rrRatio}R</span>
                     </div>
                     <div className="w-px h-8 bg-slate-100 self-center"></div>
                     <div className="text-right group cursor-pointer" onClick={() => setIsEditingStats(true)}>
                        <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest block mb-0.5">Final P&L</span>
                        <span className={`text-sm font-black mono ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {isPrivacyActive ? '••••' : `$${trade.pnl.toLocaleString()}`}
                        </span>
                     </div>
                   </>
                 ) : (
                   <div className="flex items-center gap-3 bg-blue-50/50 p-2 rounded-2xl border border-blue-100 animate-in slide-in-from-right-4 duration-300">
                      <input type="number" step="0.1" value={tempRr} onChange={e => setTempRr(e.target.value)} className="w-14 bg-white border border-slate-200 rounded-lg py-1 px-2 text-xs font-black mono" />
                      <input type="number" step="0.01" value={tempPnl} onChange={e => setTempPnl(e.target.value)} className="w-20 bg-white border border-slate-200 rounded-lg py-1 px-2 text-xs font-black mono" />
                      <button onClick={saveStats} className="p-2 bg-emerald-500 text-white rounded-lg active:scale-90 transition-all"><Save size={14} /></button>
                   </div>
                 )}
              </div>
            </div>
          </div>

          <div className="p-6 md:p-10 space-y-8">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                  <ImageIcon size={14} className="text-blue-500" /> Chart Evidence
                </h3>
                <label className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all cursor-pointer">
                  <Plus size={14} strokeWidth={3} /> Add
                  <input type="file" multiple accept="image/*" className="hidden" onChange={e => handleAddNewImages(e.target.files)} />
                </label>
              </div>

              {trade.images && trade.images.length > 0 ? (
                <div className="space-y-6">
                  <div className="relative group/carousel">
                    {/* 改進後的自適應卡片容器：寬度隨圖片縮放，移除大背景 */}
                    <div 
                      className="relative w-full transition-all duration-300 overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
                      style={{ maxHeight: '75vh' }}
                      onTouchStart={onTouchStart}
                      onTouchMove={onTouchMove}
                      onTouchEnd={onTouchEnd}
                      onMouseDown={onTouchStart}
                      onMouseMove={onTouchMove}
                      onMouseUp={onTouchEnd}
                      onMouseLeave={onTouchEnd}
                    >
                      <div 
                        className="flex transition-transform duration-500 ease-out pointer-events-none"
                        style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}
                      >
                        {trade.images.map((img, idx) => (
                          <div key={idx} className="min-w-full flex justify-center py-2">
                             {/* 真實卡片層：寬度由圖片撐開 (w-fit) */}
                             <div className="relative w-fit h-auto rounded-[2rem] overflow-hidden border border-slate-200 shadow-2xl bg-white pointer-events-auto">
                                <img 
                                  src={img.data} 
                                  className="block max-w-full h-auto max-h-[70vh] object-contain select-none" 
                                  alt={`Evidence ${idx + 1}`} 
                                  draggable={false}
                                />
                                {/* 懸浮功能按鈕：緊貼圖片邊角 */}
                                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/carousel:opacity-100 transition-all">
                                  <button onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(true); }} className="p-2 bg-black/60 backdrop-blur-md text-white rounded-full hover:bg-black/80"><Maximize2 size={16} /></button>
                                  <button onClick={(e) => { e.stopPropagation(); removeImage(idx); }} className="p-2 bg-rose-500/90 backdrop-blur-md text-white rounded-full hover:bg-rose-600"><Trash2 size={16} /></button>
                                </div>
                             </div>
                          </div>
                        ))}
                      </div>

                      {trade.images.length > 1 && (
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 p-1.5 bg-black/20 backdrop-blur-md rounded-full z-10">
                          {trade.images.map((_, idx) => (
                            <div key={idx} onClick={(e) => { e.stopPropagation(); setActiveImageIndex(idx); }} className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === activeImageIndex ? 'w-8 bg-white shadow-sm' : 'w-1.5 bg-white/40'}`} />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      {isEditingDescription ? (
                        <div className="flex flex-col gap-3 p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
                          <textarea autoFocus rows={3} value={currentImage?.description || ''} onChange={(e) => updateImageDescription(activeImageIndex, e.target.value)} className="w-full bg-white border border-blue-200 rounded-xl p-4 text-xs font-bold focus:outline-none resize-none" placeholder="Describe this screenshot..." />
                          <button onClick={() => setIsEditingDescription(false)} className="self-end px-4 py-1.5 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase">Done</button>
                        </div>
                      ) : (
                        <div onClick={() => setIsEditingDescription(true)} className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-white hover:border-blue-100 transition-all cursor-pointer group">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[9px] font-black text-blue-900/60 uppercase tracking-widest flex items-center gap-1.5"><AlignLeft size={10}/> Annotation #{activeImageIndex + 1}</span>
                            <Edit2 size={10} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-all" />
                          </div>
                          <p className={`text-[11px] font-black uppercase tracking-tight leading-relaxed ${currentImage?.description ? 'text-blue-900/80' : 'text-blue-900/40 italic'}`}>
                            {currentImage?.description || 'Click to add notes for this chart...'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-16 bg-slate-50/50 border border-dashed border-slate-200 rounded-[2.5rem] flex flex-col items-center justify-center text-blue-900/40">
                  <ImageIcon size={32} strokeWidth={1.5} className="mb-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest">No Visual Evidence</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-slate-50">
               <div className="space-y-4">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <MessageSquare size={12} /> Trade Retrospective
                  </h3>
                  {isEditingNotes ? (
                    <div className="flex flex-col gap-3">
                      <textarea autoFocus rows={4} value={trade.notes || ''} onChange={(e) => updateTradeNotes(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs font-bold focus:outline-none resize-none" />
                      <button onClick={() => setIsEditingNotes(false)} className="self-end px-4 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase">Save</button>
                    </div>
                  ) : (
                    <div onClick={() => setIsEditingNotes(true)} className="p-6 bg-slate-50/50 rounded-2xl border border-slate-50 hover:bg-white transition-all cursor-pointer">
                      <p className="text-xs text-slate-800 font-bold leading-relaxed italic whitespace-pre-wrap">{trade.notes || 'Click to add journal entry...'}</p>
                    </div>
                  )}
               </div>

               <div className="space-y-4">
                  <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Execution Details</h3>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="p-4 bg-white border border-slate-100 rounded-xl"><span className="text-[8px] font-black text-slate-400 uppercase block mb-1">Strategy</span><span className="text-[10px] font-black text-slate-900 uppercase">{trade.strategy || 'Manual'}</span></div>
                     <div className="p-4 bg-white border border-slate-100 rounded-xl"><span className="text-[8px] font-black text-slate-400 uppercase block mb-1">Session</span><span className="text-[10px] font-black text-slate-900 uppercase">{trade.session || 'Global'}</span></div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>

      {isLightboxOpen && currentImage && (
        <div className="fixed inset-0 z-[300] bg-black/98 flex flex-col animate-in fade-in duration-500" onClick={() => setIsLightboxOpen(false)}>
          <div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-center z-10 pointer-events-none">
            <span className="text-white font-black text-lg tracking-tighter mono uppercase">{trade.symbol}</span>
            <button className="w-12 h-12 rounded-full bg-white/10 text-white flex items-center justify-center pointer-events-auto"><X size={24}/></button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4">
             <img src={currentImage.data} className="max-w-full max-h-full object-contain animate-in zoom-in duration-300" alt="Full Screen" />
          </div>
        </div>
      )}

      {isShareModalOpen && <ShareTradeModal trade={trade} onClose={() => setIsShareModalOpen(false)} mode={mode} />}
    </>
  );
};

export default TradeDetailModal;
