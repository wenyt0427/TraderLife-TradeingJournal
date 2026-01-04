
import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { X, Check, DollarSign, Activity, Trash2, ChevronDown, Clock, Calendar as CalendarIcon, Type, Plus, Tag as TagIcon, Sparkles, Image as ImageIcon, MapPin, AlignLeft, Hash, Target, Save, Maximize2, Edit2, Crop, LayoutList, PenTool } from 'lucide-react';
import { Trade, TradeSide, UserSettings, TradeImage, Viewport, TradeStatus, Annotation, AppMode, Strategy } from '../types';
import { compressImage } from '../imageUtils';
import { translations } from '../translations';
import ImageEditor from './ImageEditor';

const AnnotationOverlay: React.FC<{ annotations: Annotation[] }> = ({ annotations }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.clearRect(0, 0, rect.width, rect.height);
    if (!annotations || !annotations.length) return;

    annotations.forEach(a => {
      ctx.save();
      
      let cx = 0, cy = 0;
      if ((a.type === 'brush' || a.type === 'eraser') && a.points?.length) {
        let minX = 100, minY = 100, maxX = 0, maxY = 0;
        a.points.forEach(p => { 
          minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); 
          maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); 
        });
        cx = ((minX + maxX) / 2 / 100) * rect.width;
        cy = ((minY + maxY) / 2 / 100) * rect.height;
      } else if (a.type === 'text' && a.start) {
        const fontSizePercent = (a.width / 1000) * 100;
        const textWidthPercent = (a.text?.length || 5) * (fontSizePercent * 0.6);
        const minX = a.start.x;
        const maxX = a.start.x + textWidthPercent;
        const minY = a.start.y - fontSizePercent;
        const maxY = a.start.y + (fontSizePercent * 0.2);
        cx = ((minX + maxX) / 2 / 100) * rect.width;
        cy = ((minY + maxY) / 2 / 100) * rect.height;
      } else if (a.start && a.end) {
        cx = ((a.start.x + a.end.x) / 2 / 100) * rect.width;
        cy = ((a.start.y + a.end.y) / 2 / 100) * rect.height;
      }

      if (a.rotation) {
        ctx.translate(cx, cy);
        ctx.rotate(a.rotation);
        ctx.translate(-cx, -cy);
      }

      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = (a.width / 1000) * rect.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (a.type === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }

      if ((a.type === 'brush' || a.type === 'eraser') && a.points) {
        ctx.beginPath();
        a.points.forEach((p, i) => {
          const x = (p.x / 100) * rect.width;
          const y = (p.y / 100) * rect.height;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      } else if (a.type === 'line' && a.start && a.end) {
        const x1 = (a.start.x / 100) * rect.width;
        const y1 = (a.start.y / 100) * rect.height;
        const x2 = (a.end.x / 100) * rect.width;
        const y2 = (a.end.y / 100) * rect.height;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (a.type === 'arrow' && a.start && a.end) {
        const x1 = (a.start.x / 100) * rect.width;
        const y1 = (a.start.y / 100) * rect.height;
        const x2 = (a.end.x / 100) * rect.width;
        const y2 = (a.end.y / 100) * rect.height;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headlen = ctx.lineWidth * 4;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath(); ctx.fill();
      } else if (a.type === 'rect' && a.start && a.end) {
        const x1 = (a.start.x / 100) * rect.width;
        const y1 = (a.start.y / 100) * rect.height;
        const x2 = (a.end.x / 100) * rect.width;
        const y2 = (a.end.y / 100) * rect.height;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      } else if (a.type === 'text' && a.start && a.text) {
        const x = (a.start.x / 100) * rect.width;
        const y = (a.start.y / 100) * rect.height;
        const fontSize = (a.width / 1000) * rect.width;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillText(a.text, x, y);
      }
      ctx.restore();
    });
  }, [annotations]);

  useEffect(() => {
    draw();
    const observer = new ResizeObserver(() => draw());
    if (canvasRef.current) observer.observe(canvasRef.current);
    return () => observer.disconnect();
  }, [draw]);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};

interface AddTradeModalProps {
  onClose: () => void;
  onSave: (trade: Omit<Trade, 'id'>) => void;
  settings: UserSettings;
  onUpdateSettings?: (settings: UserSettings) => void;
  appMode?: AppMode;
  strategies?: Strategy[];
}

const ViewportEditor: React.FC<{
  image: string;
  initialViewport?: Viewport;
  onConfirm: (v: Viewport) => void;
  onCancel: () => void;
  t: any;
}> = ({ image, initialViewport, onConfirm, onCancel, t }) => {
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
            <h3 className="font-black text-sm uppercase tracking-widest">{t.viewportTitle}</h3>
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
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-6 h-px bg-blue-500/30"></div>
                <div className="h-6 w-px bg-blue-500/30"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => setVp({x:0,y:0,w:100,h:100})} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-xl transition-all border border-white/10">{t.resetRange}</button>
          <button onClick={() => onConfirm(vp)} className="flex-[2] py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-[0.3em] rounded-xl transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2">
            <Check size={16} strokeWidth={3} /> {t.confirmRange}
          </button>
        </div>
      </div>
    </div>
  );
};

const AddTradeModal: React.FC<AddTradeModalProps> = ({ onClose, onSave, settings, onUpdateSettings, appMode, strategies }) => {
  const t = useMemo(() => translations[settings.language] || translations['zh-TW'], [settings.language]);
  
  const [useTime, setUseTime] = useState(settings?.defaultTimePrecision === 'DATE_TIME');
  const [dateValue, setDateValue] = useState(new Date().toISOString().split('T')[0]);
  const [dateTimeValue, setDateTimeValue] = useState(new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  
  const [symbol, setSymbol] = useState(settings?.frequentSymbols?.[0] || '');
  const [side, setSide] = useState<TradeSide>('LONG');
  const [status, setStatus] = useState<TradeStatus>('CLOSED');
  const [strategy, setStrategy] = useState('');
  const [session, setSession] = useState(settings?.frequentSessions?.[0] || '');
  const [pnl, setPnl] = useState<string>('');
  const [rrRatio, setRrRatio] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<TradeImage[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [imageRatios, setImageRatios] = useState<Record<number, number>>({});
  const [isCompressing, setIsCompressing] = useState(false);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isViewportEditorOpen, setIsViewportEditorOpen] = useState(false);
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const minSwipeDistance = 50;

  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const [showSessionDropdown, setShowSessionDropdown] = useState(false);
  const [showRrDropdown, setShowRrDropdown] = useState(false);
  
  const [isAddingNewSymbol, setIsAddingNewSymbol] = useState(false);
  const [newSymbolValue, setNewSymbolValue] = useState('');
  const [isAddingNewSession, setIsAddingNewSession] = useState(false);
  const [newSessionValue, setNewSessionValue] = useState('');
  const [isAddingNewRr, setIsAddingNewRr] = useState(false);
  const [newRrValue, setNewRrValue] = useState('');
  
  const symbolRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<HTMLDivElement>(null);
  const rrRef = useRef<HTMLDivElement>(null);

  // Sub-modal back button trap
  useEffect(() => {
    if (isViewportEditorOpen || isLightboxOpen || isImageEditorOpen) {
      const handlePop = () => {
        const now = Date.now();
        (window as any).lastBackHandledAt = now;
        (window as any).subModalHandled = true;
        setIsViewportEditorOpen(false);
        setIsLightboxOpen(false);
        setIsImageEditorOpen(false);
      };
      window.addEventListener('popstate', handlePop);
      return () => window.removeEventListener('popstate', handlePop);
    }
  }, [isViewportEditorOpen, isLightboxOpen, isImageEditorOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (symbolRef.current && !symbolRef.current.contains(event.target as Node)) {
        setShowSymbolDropdown(false);
        setIsAddingNewSymbol(false);
      }
      if (sessionRef.current && !sessionRef.current.contains(event.target as Node)) {
        setShowSessionDropdown(false);
        setIsAddingNewSession(false);
      }
      if (rrRef.current && !rrRef.current.contains(event.target as Node)) {
        setShowRrDropdown(false);
        setIsAddingNewRr(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    setIsCompressing(true);
    
    try {
      const fileArray = Array.from(files);
      for (const file of fileArray) {
        const compressedData = await compressImage(file);
        setImages(prev => {
          const newList = [...prev, { data: compressedData, description: '', annotations: [] }];
          setActiveImageIndex(newList.length - 1);
          return newList;
        });
      }
    } catch (err) {
      console.error("Image processing failed:", err);
    } finally {
      setIsCompressing(false);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      const newList = prev.filter((_, i) => i !== index);
      if (activeImageIndex >= newList.length && newList.length > 0) {
        setActiveImageIndex(newList.length - 1);
      } else if (newList.length === 0) {
        setActiveImageIndex(0);
      }
      return newList;
    });
  };

  const updateImageDescription = (index: number, description: string) => {
    setImages(prev => prev.map((img, i) => i === index ? { ...img, description } : img));
  };

  const updateImageViewport = (index: number, viewport: Viewport) => {
    setImages(prev => prev.map((img, i) => i === index ? { ...img, viewport } : img));
    setIsViewportEditorOpen(false);
  };

  const updateImageAnnotations = (index: number, annotations: Annotation[]) => {
    setImages(prev => prev.map((img, i) => i === index ? { ...img, annotations } : img));
    setIsImageEditorOpen(false);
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
    if (distance > minSwipeDistance && activeImageIndex < images.length - 1) {
      setActiveImageIndex(prev => prev + 1);
      setIsEditingDescription(false);
    } else if (distance < -minSwipeDistance && activeImageIndex > 0) {
      setActiveImageIndex(prev => prev - 1);
      setIsEditingDescription(false);
    }
  };

  const handleAddNewSymbol = () => {
    const val = newSymbolValue.trim().toUpperCase();
    if (!val) return;
    setSymbol(val);
    if (onUpdateSettings && !settings.frequentSymbols.includes(val)) {
      onUpdateSettings({ ...settings, frequentSymbols: [...settings.frequentSymbols, val] });
    }
    setNewSymbolValue('');
    setIsAddingNewSymbol(false);
    setShowSymbolDropdown(false);
  };

  const handleAddNewSession = () => {
    const val = newSessionValue.trim();
    if (!val) return;
    setSession(val);
    if (onUpdateSettings && !settings.frequentSessions.includes(val)) {
      onUpdateSettings({ ...settings, frequentSessions: [...settings.frequentSessions, val] });
    }
    setNewSessionValue('');
    setIsAddingNewSession(false);
    setShowSymbolDropdown(false);
  };

  const handleAddNewRr = () => {
    const val = parseFloat(newRrValue);
    if (isNaN(val)) return;
    setRrRatio(val.toString());
    if (onUpdateSettings && !settings.frequentRrRatios.includes(val)) {
      const newRrs = [...settings.frequentRrRatios, val].sort((a, b) => a - b);
      onUpdateSettings({ ...settings, frequentRrRatios: newRrs });
    }
    setNewRrValue('');
    setIsAddingNewRr(false);
    setShowRrDropdown(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol) return;
    
    const isStrategy = appMode === 'STRATEGY';
    if (isStrategy && !strategy) return;

    let parsedPnl = 0;
    let parsedRr = 0;
    
    if (status === 'CLOSED') {
      parsedPnl = isStrategy ? 0 : parseFloat(pnl);
      parsedRr = parseFloat(rrRatio);
      if ((!isStrategy && isNaN(parsedPnl)) || isNaN(parsedRr)) return;
    } else {
      parsedPnl = isStrategy ? 0 : (parseFloat(pnl) || 0);
      parsedRr = parseFloat(rrRatio) || 0;
    }

    const finalDate = useTime ? new Date(dateTimeValue).toISOString() : new Date(dateValue).toISOString();
    onSave({ 
      date: finalDate, 
      symbol: symbol.toUpperCase(), 
      side, 
      status,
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

  const currentImage = images[activeImageIndex];

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-start justify-center p-4 bg-slate-900/40 backdrop-blur-md overflow-y-auto pt-6 pb-20">
        <div className="relative w-full max-w-xl bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl animate-in fade-in zoom-in duration-300">
          <button onClick={onClose} type="button" className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-500 z-10"><X size={16} strokeWidth={2.5} /></button>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest block mb-0.5">Editor</span>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">{t.recordTrade}</h2>
            </div>
            
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-[1.5rem] border border-slate-100 space-y-4">
                <div className="space-y-1">
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.tradeStatus}</label>
                  <div className="flex gap-1 p-1 bg-white rounded-xl border border-slate-200">
                    <button type="button" onClick={() => setStatus('OPEN')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center justify-center gap-1.5 ${status === 'OPEN' ? 'bg-blue-600 text-white shadow-sm' : 'text-blue-900/40 hover:bg-slate-50'}`}><LayoutList size={12} />{t.running}</button>
                    <button type="button" onClick={() => setStatus('CLOSED')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center justify-center gap-1.5 ${status === 'CLOSED' ? 'bg-emerald-600 text-white shadow-sm' : 'text-blue-900/40 hover:bg-slate-50'}`}><Check size={12} />{t.closed}</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1 relative" ref={symbolRef}>
                    <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.frequentSymbols}</label>
                    <button type="button" onClick={() => setShowSymbolDropdown(!showSymbolDropdown)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none flex items-center justify-between"><span className="truncate">{symbol || t.selectSymbol}</span><ChevronDown size={14} className={`text-slate-400 transition-transform ${showSymbolDropdown ? 'rotate-180' : ''}`} /></button>
                    {showSymbolDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-56 overflow-hidden flex flex-col">
                        {!isAddingNewSymbol ? (
                          <>
                            <div className="overflow-y-auto max-h-40">{settings.frequentSymbols.map(s => <button key={s} type="button" onClick={() => {setSymbol(s); setShowSymbolDropdown(false);}} className={`w-full text-left px-3 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors flex items-center justify-between ${symbol === s ? 'text-blue-600 bg-blue-50/50' : 'text-slate-700'}`}>{s}{symbol === s && <Check size={12} />}</button>)}</div>
                            <button type="button" onClick={() => setIsAddingNewSymbol(true)} className="w-full text-left px-3 py-3 text-[10px] font-black text-blue-600 border-t border-slate-100 hover:bg-blue-50 flex items-center gap-2"><Plus size={12} strokeWidth={3} /> {t.addCustomSymbol}</button>
                          </>
                        ) : (
                          <div className="p-2 animate-in fade-in slide-in-from-top-1 bg-blue-50/30"><div className="flex gap-1.5 items-center"><input autoFocus type="text" placeholder="SOLUSDT" value={newSymbolValue} onChange={(e) => setNewSymbolValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNewSymbol())} className="min-w-0 flex-1 bg-white border border-blue-200 rounded-lg py-1.5 px-2 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20"/><button type="button" onClick={handleAddNewSymbol} className="flex-shrink-0 p-1.5 bg-emerald-500 text-white rounded-lg active:scale-90 transition-all shadow-sm"><Check size={16} strokeWidth={3} /></button><button type="button" onClick={() => setIsAddingNewSymbol(false)} className="flex-shrink-0 p-1.5 bg-slate-200 text-slate-500 rounded-lg active:scale-90 transition-all"><X size={16} strokeWidth={3} /></button></div></div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 relative" ref={sessionRef}>
                    <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.tradingSessions}</label>
                    <button type="button" onClick={() => setShowSessionDropdown(!showSessionDropdown)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none flex items-center justify-between"><span className="truncate">{session || t.selectSession}</span><ChevronDown size={14} className={`text-slate-400 transition-transform ${showSessionDropdown ? 'rotate-180' : ''}`} /></button>
                    {showSessionDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-56 overflow-hidden flex flex-col">
                        {!isAddingNewSession ? (
                          <>
                            <div className="overflow-y-auto max-h-40">{settings.frequentSessions.map(s => <button key={s} type="button" onClick={() => {setSession(s); setShowSessionDropdown(false);}} className={`w-full text-left px-3 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors flex items-center justify-between ${session === s ? 'text-blue-600 bg-blue-50/50' : 'text-slate-700'}`}>{s}{session === s && <Check size={12} />}</button>)}</div>
                            <button type="button" onClick={() => setIsAddingNewSession(true)} className="w-full text-left px-3 py-3 text-[10px] font-black text-blue-600 border-t border-slate-100 hover:bg-blue-50 flex items-center gap-2"><Plus size={12} strokeWidth={3} /> {t.addCustomSession}</button>
                          </>
                        ) : (
                          <div className="p-2 animate-in fade-in slide-in-from-top-1 bg-blue-50/30"><div className="flex gap-1.5 items-center"><input autoFocus type="text" placeholder="..." value={newSessionValue} onChange={(e) => setNewSessionValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNewSession())} className="min-w-0 flex-1 bg-white border border-blue-200 rounded-lg py-1.5 px-2 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20"/><button type="button" onClick={handleAddNewSession} className="flex-shrink-0 p-1.5 bg-emerald-500 text-white rounded-lg active:scale-90 transition-all shadow-sm"><Check size={16} strokeWidth={3} /></button><button type="button" onClick={() => setIsAddingNewSession(false)} className="flex-shrink-0 p-1.5 bg-slate-200 text-slate-500 rounded-lg active:scale-90 transition-all"><X size={16} strokeWidth={3} /></button></div></div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.executionTime}</label>
                  <div className="flex items-center gap-2">
                    <input required type={useTime ? "datetime-local" : "date"} value={useTime ? dateTimeValue : dateValue} onChange={(e) => useTime ? setDateTimeValue(e.target.value) : setDateValue(e.target.value)} className="flex-1 bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none mono" />
                    <button type="button" onClick={() => setUseTime(!useTime)} className={`p-2.5 rounded-xl transition-colors ${useTime ? 'bg-blue-600 text-white' : 'bg-slate-200 text-blue-900/40'}`}><Clock size={16} /></button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.position}</label>
                    <div className="flex gap-1 p-1 bg-white rounded-xl border border-slate-200">
                      <button type="button" onClick={() => setSide('LONG')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black transition-all ${side === 'LONG' ? 'bg-emerald-500 text-white shadow-sm' : 'text-blue-900/40 hover:bg-slate-50'}`}>LONG</button>
                      <button type="button" onClick={() => setSide('SHORT')} className={`flex-1 py-1.5 rounded-lg text-[10px] font-black transition-all ${side === 'SHORT' ? 'bg-rose-500 text-white shadow-sm' : 'text-blue-900/40 hover:bg-slate-50'}`}>SHORT</button>
                    </div>
                  </div>
                  <div className="space-y-1 relative" ref={rrRef}>
                    <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.frequentRr} {status === 'OPEN' && '(Optional)'}</label>
                    <div className="relative">
                      <input required={status === 'CLOSED'} type="number" step="0.1" placeholder="2.0" value={rrRatio} onChange={(e) => setRrRatio(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-3 pr-10 text-[11px] font-black text-slate-900 focus:outline-none mono" />
                      <button type="button" onClick={() => setShowRrDropdown(!showRrDropdown)} className="absolute right-0 top-0 bottom-0 px-2 text-slate-400 hover:text-blue-600 transition-colors"><ChevronDown size={14} className={`transition-transform ${showRrDropdown ? 'rotate-180' : ''}`} /></button>
                    </div>
                    {showRrDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-[110] max-h-56 overflow-hidden flex flex-col">
                        {!isAddingNewRr ? (
                          <>
                            <div className="overflow-y-auto max-h-40">{settings.frequentRrRatios.map(r => <button key={r} type="button" onClick={() => {setRrRatio(r.toString()); setShowRrDropdown(false);}} className={`w-full text-left px-3 py-2.5 text-[10px] font-black hover:bg-slate-50 transition-colors flex items-center justify-between ${rrRatio === r.toString() ? 'text-blue-600 bg-blue-50/50' : 'text-slate-700'}`}>{r}R{rrRatio === r.toString() && <Check size={12} />}</button>)}</div>
                            <button type="button" onClick={() => setIsAddingNewRr(true)} className="w-full text-left px-3 py-3 text-[10px] font-black text-blue-600 border-t border-slate-100 hover:bg-blue-50 flex items-center gap-2"><Plus size={12} strokeWidth={3} /> {t.addCustomRr || 'Add Custom RR'}</button>
                          </>
                        ) : (
                          <div className="p-2 animate-in fade-in slide-in-from-top-1 bg-blue-50/30"><div className="flex gap-1.5 items-center"><input autoFocus type="number" step="0.1" placeholder="2.5" value={newRrValue} onChange={(e) => setNewRrValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddNewRr())} className="min-w-0 flex-1 bg-white border border-blue-200 rounded-lg py-1.5 px-2 text-[10px] font-black focus:outline-none focus:ring-2 focus:ring-blue-500/20"/><button type="button" onClick={handleAddNewRr} className="flex-shrink-0 p-1.5 bg-emerald-500 text-white rounded-lg active:scale-90 transition-all shadow-sm"><Check size={16} strokeWidth={3} /></button><button type="button" onClick={() => setIsAddingNewRr(false)} className="flex-shrink-0 p-1.5 bg-slate-200 text-slate-500 rounded-lg active:scale-90 transition-all"><X size={16} strokeWidth={3} /></button></div></div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {appMode !== 'STRATEGY' && (
                  <div className="space-y-1">
                    <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.pnlAmount} {status === 'OPEN' && '(Optional)'}</label>
                    <input required={status === 'CLOSED'} type="number" step="0.01" placeholder="0.00" value={pnl} onChange={(e) => setPnl(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[11px] font-black text-slate-900 focus:outline-none mono" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1 flex items-center gap-1.5"><TagIcon size={10} /> {t.strategyTagsLabel} {appMode === 'STRATEGY' && <span className="text-rose-500">*</span>}</label>
                <div className={`p-4 bg-slate-50 border rounded-[1.5rem] transition-colors ${appMode === 'STRATEGY' && !strategy ? 'border-rose-200 bg-rose-50/20' : 'border-slate-100'}`}>
                  {appMode === 'STRATEGY' ? (
                    <div className="flex flex-wrap gap-1.5">
                      {strategies && strategies.length > 0 ? strategies.map(s => (
                        <button 
                          key={s.id} 
                          type="button" 
                          onClick={() => setStrategy(s.name)} 
                          className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${strategy === s.name ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg shadow-emerald-100' : 'bg-white border-slate-200 text-blue-900/40 hover:border-blue-300'}`}
                        >
                          {s.name}
                        </button>
                      )) : <span className="text-[9px] font-black text-blue-900/20 uppercase tracking-widest">{t.noStrategies}</span>}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {settings?.frequentTags && settings.frequentTags.length > 0 ? settings.frequentTags.map(tag => (
                        <button key={tag} type="button" onClick={() => toggleTag(tag)} className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${selectedTags.includes(tag) ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-white border-slate-200 text-blue-900/40 hover:border-blue-300'}`}>#{tag}</button>
                      )) : <span className="text-[9px] font-black text-blue-900/20 uppercase tracking-widest">{t.noDefaultTags}</span>}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[8px] font-black text-blue-900/80 tracking-widest uppercase ml-1">{t.notes}</label>
                <textarea rows={3} placeholder={t.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[11px] text-slate-900 focus:outline-none resize-none font-bold" />
              </div>

              <div className="space-y-6 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-5 bg-blue-600 rounded-full"></div>
                    <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><ImageIcon size={14} className="text-blue-500" /> {t.chartEvidence}</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className={`flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all cursor-pointer active:scale-95 ${isCompressing ? 'opacity-50 pointer-events-none' : ''}`}>
                      {isCompressing ? <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div> : <Plus size={14} strokeWidth={3} />}
                      {isCompressing ? t.processing : t.addChart}
                      <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleFiles(e.target.files)} disabled={isCompressing} />
                    </label>
                    {images.length > 1 && <div className="px-3 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-blue-900/70 mono tracking-tighter">{activeImageIndex + 1} OF {images.length}</div>}
                  </div>
                </div>

                {images.length > 0 ? (
                  <div className="space-y-0">
                    <div className="relative group/carousel">
                      <div className="relative overflow-hidden w-full touch-pan-y cursor-grab active:cursor-grabbing min-h-[200px]" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onMouseDown={onTouchStart} onMouseMove={onTouchMove} onMouseUp={onTouchEnd} onMouseLeave={onTouchEnd}>
                        <div className="flex w-full transition-transform duration-500 ease-out pointer-events-none" style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}>
                          {images.map((img, idx) => {
                            const isFull = !img.viewport || (img.viewport.x === 0 && img.viewport.y === 0 && img.viewport.w === 100 && img.viewport.h === 100);
                            const naturalRatio = imageRatios[idx] || 1;
                            const padBottom = (img.viewport && img.viewport.w > 0) ? (img.viewport.h / img.viewport.w) * naturalRatio * 100 : 60;
                            const zoomWidth = (img.viewport && img.viewport.w > 0) ? (100 / img.viewport.w) * 100 : 100;
                            const leftOffset = (img.viewport && img.viewport.w > 0) ? -(img.viewport.x / img.viewport.w) * 100 : 0;
                            const topOffset = (img.viewport && img.viewport.h > 0) ? -(img.viewport.y / img.viewport.h) * 100 : 0;
                            return (
                              <div key={idx} className="min-w-full flex items-center justify-center relative p-1">
                                <div className="relative w-full bg-slate-950 border border-slate-200 rounded-[2rem] shadow-2xl overflow-hidden pointer-events-auto">
                                  {isFull ? (
                                    <div className="relative w-full h-auto">
                                      <img src={img.data} onLoad={(e) => { const r = e.currentTarget.naturalHeight / e.currentTarget.naturalWidth; if (Number.isFinite(r)) setImageRatios(prev => ({ ...prev, [idx]: r })); }} className="block w-full h-auto max-h-[70vh] object-contain select-none" alt={`Evidence ${idx + 1}`} draggable={false} />
                                      {img.annotations && <AnnotationOverlay annotations={img.annotations} />}
                                    </div>
                                  ) : (
                                    <div className="w-full relative overflow-hidden" style={{ paddingBottom: `${padBottom}%` }}>
                                      <img src={img.data} onLoad={(e) => { const r = e.currentTarget.naturalHeight / e.currentTarget.naturalWidth; if (Number.isFinite(r)) setImageRatios(prev => ({ ...prev, [idx]: r })); }} className="absolute block select-none" style={{ width: `${zoomWidth}%`, left: `${leftOffset}%`, top: `${topOffset}%`, height: 'auto', maxWidth: 'none', maxHeight: 'none' }} alt={`Evidence ${idx + 1}`} draggable={false} />
                                      {img.annotations && <div className="absolute" style={{ width: `${zoomWidth}%`, left: `${leftOffset}%`, top: `${topOffset}%`, aspectRatio: `1 / ${naturalRatio}` }}><AnnotationOverlay annotations={img.annotations} /></div>}
                                    </div>
                                  )}
                                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover/carousel:opacity-100 transition-all z-10">
                                    <button type="button" onClick={() => setIsImageEditorOpen(true)} className="p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full border border-white/10"><PenTool size={18} /></button>
                                    <button type="button" onClick={() => setIsViewportEditorOpen(true)} className="p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full border border-white/10"><Crop size={18} /></button>
                                    <button type="button" onClick={() => setIsLightboxOpen(true)} className="p-2.5 bg-black/40 backdrop-blur-md text-white/60 hover:text-white hover:bg-black/60 rounded-full border border-white/10"><Maximize2 size={18} /></button>
                                  </div>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); removeImage(idx); }} className="absolute top-4 left-4 p-2.5 bg-rose-500/80 hover:bg-rose-600 text-white rounded-xl shadow-lg backdrop-blur-sm opacity-0 group-hover/carousel:opacity-100 transition-all active:scale-90 z-20"><Trash2 size={16} strokeWidth={2.5} /></button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {images.length > 1 && <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 p-2 bg-black/20 backdrop-blur-md rounded-full z-10">{images.map((_, idx) => <div key={idx} onClick={(e) => { e.stopPropagation(); setActiveImageIndex(idx); }} className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === activeImageIndex ? 'w-10 bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]' : 'w-2 bg-white/30 hover:bg-white/50'}`}/>)}</div>}
                      </div>

                      <div className="mt-0">
                        {isEditingDescription ? (
                          <div className="flex flex-col gap-1 animate-in fade-in slide-in-from-top-4 bg-blue-50/50 p-2 rounded-none border-x border-b border-blue-100">
                            <div className="flex items-center justify-between"><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Figure {activeImageIndex + 1}</span><button type="button" onClick={() => setIsEditingDescription(false)} className="text-blue-400 hover:text-blue-600 transition-colors"><X size={14}/></button></div>
                            <textarea autoFocus rows={3} value={currentImage?.description || ''} onChange={(e) => updateImageDescription(activeImageIndex, e.target.value)} className="w-full bg-white border border-blue-200 rounded-none px-4 py-3 text-xs font-bold focus:outline-none focus:ring-4 focus:ring-blue-500/10 resize-none shadow-sm" placeholder={t.annotationPlaceholder} />
                            <button type="button" onClick={() => setIsEditingDescription(false)} className="self-end px-6 py-2 bg-blue-600 text-white rounded-xl text-[11px] font-black uppercase shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all mt-2">{t.saveChanges}</button>
                          </div>
                        ) : (
                          <div onClick={() => setIsEditingDescription(true)} className="group flex flex-col gap-1 bg-slate-50/50 p-2 rounded-none border-x border-b border-transparent hover:border-blue-100 hover:bg-white transition-all cursor-pointer shadow-sm">
                            <div className="flex items-center justify-between"><div className="flex items-center gap-2"><AlignLeft size={12} className="text-blue-900/60 group-hover:text-blue-500 transition-colors" /><span className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">Figure {activeImageIndex + 1}</span></div><div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all text-blue-500"><Edit2 size={10} /><span className="text-[8px] font-black uppercase">{t.editNote}</span></div></div>
                            <p className={`text-[11px] font-black uppercase tracking-tight leading-relaxed whitespace-pre-wrap px-1 ${currentImage?.description ? 'text-blue-900/80' : 'text-blue-900/50 italic'}`}>{currentImage?.description || t.annotationPlaceholder}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="w-full py-20 bg-slate-50 border border-dashed border-slate-200 rounded-[3rem] flex flex-col items-center justify-center text-blue-900/50 hover:bg-slate-100 hover:border-blue-300 transition-all cursor-pointer group"><div className="p-4 bg-blue-50 rounded-full mb-3 group-hover:scale-110 transition-transform"><ImageIcon size={48} strokeWidth={1} className="text-blue-500" /></div><span className="text-[11px] font-black uppercase tracking-[0.3em]">{t.uploadPlaceholder}</span><input type="file" multiple accept="image/*" onChange={(e) => handleFiles(e.target.files)} className="hidden" /></label>
                )}
              </div>
            </div>
            <button 
              type="submit" 
              className={`w-full font-black text-[11px] tracking-widest py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase ${
                appMode === 'STRATEGY' && !strategy ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200'
              }`}
            >
              <Check size={18} strokeWidth={3} />{t.saveTrade}
            </button>
          </form>
        </div>
      </div>

      {isViewportEditorOpen && currentImage && (
        <ViewportEditor 
          image={currentImage.data} 
          initialViewport={currentImage.viewport} 
          onCancel={() => setIsViewportEditorOpen(false)}
          onConfirm={(v) => updateImageViewport(activeImageIndex, v)}
          t={t}
        />
      )}

      {isImageEditorOpen && currentImage && (
        <ImageEditor
          image={currentImage.data}
          initialAnnotations={currentImage.annotations}
          onConfirm={(ann) => updateImageAnnotations(activeImageIndex, ann)}
          onCancel={() => setIsImageEditorOpen(false)}
          t={t}
        />
      )}

      {isLightboxOpen && currentImage && (
        <div className="fixed inset-0 z-[300] bg-black/98 flex items-center justify-center animate-in fade-in duration-500">
          <div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-start z-10 pointer-events-none">
            <div className="flex flex-col pointer-events-auto"><span className="text-white font-black text-lg tracking-tighter mono uppercase">{symbol || 'PREVIEW'}</span><span className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em]">Evidence {activeImageIndex + 1} OF {images.length}</span></div>
            <button onClick={(e) => { e.stopPropagation(); setIsLightboxOpen(false); }} className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all border border-white/20 pointer-events-auto"><X size={28} strokeWidth={2.5} /></button>
          </div>
          <div className="w-full h-full flex items-center justify-center p-4 relative" onClick={() => setIsLightboxOpen(false)}>
            <div className="relative max-w-full max-h-full">
              <img src={currentImage.data} className="max-w-full max-h-full object-contain shadow-[0_0_100px_rgba(0,0,0,0.5)] animate-in zoom-in duration-300 pointer-events-auto" alt="Full Screen Chart Preview" onClick={(e) => e.stopPropagation()}/>
              {currentImage.annotations && <AnnotationOverlay annotations={currentImage.annotations} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AddTradeModal;
