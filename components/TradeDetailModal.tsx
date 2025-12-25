
/**
 * [CRITICAL COMPONENT - DO NOT MODIFY IMAGE DISPLAY LOGIC WITHOUT PERMISSION]
 * 重要備註：未經使用者允許，禁止擅自更改此檔案中的圖片顯示方式、預覽容器大小、
 * Carousel 切換邏輯或燈箱功能。除非使用者明確下達修改指示。
 */

import React, { useState, useEffect } from 'react';
import { X, Calendar, Target, Award, Info, Trash2, Clock, ChevronLeft, ChevronRight, Zap, Edit2, Plus, Tag as TagIcon, Check, Image as ImageIcon, MapPin, AlignLeft, Share2, Maximize2, MessageSquare } from 'lucide-react';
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
  const [tempTags, setTempTags] = useState<string[]>(trade.tags || []);
  const [newTagInput, setNewTagInput] = useState('');
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false); // 新增：交易回顧編輯狀態
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLightboxOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const handleDelete = () => {
    if (onDelete) {
      onDelete(trade.id);
      onClose();
    }
  };

  const saveTags = () => {
    if (onUpdate) {
      const finalTags = [...tempTags];
      const trimmedInput = newTagInput.trim();
      if (trimmedInput && !finalTags.includes(trimmedInput)) finalTags.push(trimmedInput);
      onUpdate({ ...trade, tags: finalTags });
    }
    setNewTagInput('');
    setIsEditingTags(false);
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
                <span className="text-[10px] font-black text-blue-900/60 uppercase tracking-widest">{mode === 'JOURNAL' ? 'Journal Insight' : 'Backtest Insight'}</span>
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
                <button onClick={onClose} className="p-2 bg-slate-100 hover:bg-slate-200 text-blue-900/40 rounded-xl transition-all"><X size={18} strokeWidth={3} /></button>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-end gap-4">
                  <h2 className="text-5xl font-black text-slate-900 tracking-tighter mono leading-none uppercase">{trade.symbol}</h2>
                  <div className={`px-3 py-1 rounded-xl text-[11px] font-black tracking-widest uppercase ${trade.side === 'LONG' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{trade.side}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {trade.tags?.map(tag => <span key={tag} className="px-3 py-1.5 bg-slate-50 border border-slate-100 text-blue-900/60 rounded-xl text-[10px] font-black uppercase">#{tag}</span>)}
                  <button onClick={() => setIsEditingTags(true)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-xl transition-colors flex items-center gap-1.5 ml-1"><Edit2 size={13} /><span className="text-[10px] font-black uppercase tracking-tighter">Manage Tags</span></button>
                </div>
              </div>

              <div className="flex gap-4">
                 <div className="text-right">
                    <span className="text-[9px] font-black text-blue-900/30 uppercase tracking-widest block mb-0.5">Execution Date</span>
                    <span className="text-sm font-black mono text-slate-900">{new Date(trade.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                 </div>
                 <div className="w-px h-8 bg-slate-100 self-center"></div>
                 <div className="text-right">
                    <span className="text-[9px] font-black text-blue-900/30 uppercase tracking-widest block mb-0.5">Risk Reward</span>
                    <span className="text-sm font-black mono text-slate-900">{trade.rrRatio}R</span>
                 </div>
                 <div className="w-px h-8 bg-slate-100 self-center"></div>
                 <div className="text-right">
                    <span className="text-[9px] font-black text-blue-900/30 uppercase tracking-widest block mb-0.5">Final P&L</span>
                    <span className={`text-sm font-black mono ${trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isPrivacyActive ? '••••' : `$${trade.pnl.toLocaleString()}`}
                    </span>
                 </div>
              </div>
            </div>
          </div>

          <div className="p-6 md:p-10 space-y-10">
            {/* 
                [CORE IMAGE PREVIEW SECTION - DO NOT CHANGE WITHOUT USER CONSENT] 
                注意：此區域直接預覽大尺寸圖表，嚴禁隨意更改容器大小或顯示模式。
            */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-5 bg-blue-600 rounded-full"></div>
                  <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                    <ImageIcon size={14} className="text-blue-500" /> Chart Evidence
                  </h3>
                </div>
                {trade.images && trade.images.length > 1 && (
                  <div className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-blue-900/40 mono tracking-tighter">
                    {activeImageIndex + 1} OF {trade.images.length}
                  </div>
                )}
              </div>

              {trade.images && trade.images.length > 0 ? (
                <div className="relative group/carousel">
                  <div className="relative rounded-[2.5rem] overflow-hidden bg-slate-950 border border-slate-200 shadow-2xl flex flex-col items-center justify-center min-h-[450px] max-h-[750px]">
                    <div 
                      className="flex h-full w-full transition-transform duration-500 ease-out"
                      style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}
                    >
                      {trade.images.map((img, idx) => (
                        <div key={idx} className="min-w-full h-full flex items-center justify-center bg-slate-900/40">
                          <img 
                            src={img.data} 
                            className="max-w-full max-h-[750px] w-full h-full object-contain" 
                            alt={`Evidence ${idx + 1}`} 
                          />
                        </div>
                      ))}
                    </div>

                    <button 
                      onClick={() => setIsLightboxOpen(true)}
                      className="absolute top-6 right-6 p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full transition-all border border-white/10 opacity-0 group-hover/carousel:opacity-100"
                    >
                      <Maximize2 size={18} />
                    </button>

                    {trade.images.length > 1 && (
                      <>
                        <button 
                          onClick={(e) => { e.stopPropagation(); prevImage(); }}
                          disabled={activeImageIndex === 0}
                          className={`absolute left-6 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center bg-white/10 backdrop-blur-xl border border-white/20 text-white transition-all shadow-2xl ${activeImageIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover/carousel:opacity-100 hover:bg-white/20 scale-110 active:scale-95'}`}
                        >
                          <ChevronLeft size={28} strokeWidth={3} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); nextImage(); }}
                          disabled={activeImageIndex === trade.images.length - 1}
                          className={`absolute right-6 top-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center bg-white/10 backdrop-blur-xl border border-white/20 text-white transition-all shadow-2xl ${activeImageIndex === trade.images.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover/carousel:opacity-100 hover:bg-white/20 scale-110 active:scale-95'}`}
                        >
                          <ChevronRight size={28} strokeWidth={3} />
                        </button>
                      </>
                    )}

                    {trade.images.length > 1 && (
                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/20 backdrop-blur-md rounded-full">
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
                            <AlignLeft size={12} className="text-blue-900/30 group-hover:text-blue-500 transition-colors" />
                            <span className="text-[9px] font-black text-blue-900/40 uppercase tracking-widest">Chart Analysis & Remarks</span>
                          </div>
                          <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all text-blue-500">
                             <Edit2 size={10} /><span className="text-[8px] font-black uppercase">Edit Note</span>
                          </div>
                        </div>
                        <p className={`text-[11px] font-black uppercase tracking-tight leading-relaxed whitespace-pre-wrap ${currentImage?.description ? 'text-blue-900/70' : 'text-blue-900/20 italic'}`}>
                          {currentImage?.description || 'Click to add specific notes for this chart screenshot...'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="py-20 bg-slate-50 border border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-blue-900/20">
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
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trade Retrospective</h3>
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
                         <MessageSquare size={14} className="text-blue-900/20" />
                      </div>
                    </div>
                  )}
               </div>

               <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-4 bg-slate-200 rounded-full"></div>
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Execution Details</h3>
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
    <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest block mb-1">{label}</span>
    <span className="text-[11px] font-black text-slate-900 uppercase truncate block">{value}</span>
  </div>
);

export default TradeDetailModal;
