import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Strategy, TradeImage, Viewport, Annotation, UserSettings } from '../types';
import { Plus, Edit2, Trash2, X, Check, Image as ImageIcon, AlignLeft, Crop, Maximize2, PenTool, LayoutGrid, AlertCircle, ShieldCheck, ChevronRight, ChevronLeft } from 'lucide-react';
import { translations } from '../translations';
import { compressImage } from '../imageUtils';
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
        cx = ((a.start.x + (a.start.x + textWidthPercent)) / 2 / 100) * rect.width;
        cy = ((a.start.y - fontSizePercent + (a.start.y + (fontSizePercent * 0.2))) / 2 / 100) * rect.height;
      } else if (a.start && a.end) {
        cx = ((a.start.x + a.end.x) / 2 / 100) * rect.width;
        cy = ((a.start.y + a.end.y) / 2 / 100) * rect.height;
      }
      if (a.rotation) {
        ctx.translate(cx, cy); ctx.rotate(a.rotation); ctx.translate(-cx, -cy);
      }
      ctx.strokeStyle = a.color; ctx.fillStyle = a.color;
      ctx.lineWidth = (a.width / 1000) * rect.width;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (a.type === 'eraser') ctx.globalCompositeOperation = 'destination-out';
      else ctx.globalCompositeOperation = 'source-over';

      if ((a.type === 'brush' || a.type === 'eraser') && a.points) {
        ctx.beginPath();
        a.points.forEach((p, i) => {
          const x = (p.x / 100) * rect.width; const y = (p.y / 100) * rect.height;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      } else if (a.type === 'line' && a.start && a.end) {
        ctx.beginPath();
        ctx.moveTo((a.start.x / 100) * rect.width, (a.start.y / 100) * rect.height);
        ctx.lineTo((a.end.x / 100) * rect.width, (a.end.y / 100) * rect.height);
        ctx.stroke();
      } else if (a.type === 'arrow' && a.start && a.end) {
        const x1 = (a.start.x / 100) * rect.width, y1 = (a.start.y / 100) * rect.height;
        const x2 = (a.end.x / 100) * rect.width, y2 = (a.end.y / 100) * rect.height;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headlen = ctx.lineWidth * 4;
        ctx.beginPath(); ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath(); ctx.fill();
      } else if (a.type === 'rect' && a.start && a.end) {
        ctx.strokeRect((a.start.x / 100) * rect.width, (a.start.y / 100) * rect.height, ((a.end.x - a.start.x) / 100) * rect.width, ((a.end.y - a.start.y) / 100) * rect.height);
      } else if (a.type === 'text' && a.start && a.text) {
        const fontSize = (a.width / 1000) * rect.width;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillText(a.text, (a.start.x / 100) * rect.width, (a.start.y / 100) * rect.height);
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
  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};

const ViewportEditor: React.FC<{ image: string; initialViewport?: Viewport; onConfirm: (v: Viewport) => void; onCancel: () => void; t: any; }> = ({ image, initialViewport, onConfirm, onCancel, t }) => {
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
        if (isDragging === 'move') { x = Math.max(0, Math.min(100 - w, x + dx)); y = Math.max(0, Math.min(100 - h, y + dy)); }
        else if (isDragging === 'nw') { const nX = Math.max(0, Math.min(x + w - 10, x + dx)); const nY = Math.max(0, Math.min(y + h - 10, y + dy)); w += (x - nX); h += (y - nY); x = nX; y = nY; }
        else if (isDragging === 'se') { w = Math.max(10, Math.min(100 - x, w + dx)); h = Math.max(10, Math.min(100 - y, h + dy)); }
        else if (isDragging === 'ne') { const nY = Math.max(0, Math.min(y + h - 10, y + dy)); h += (y - nY); y = nY; w = Math.max(10, Math.min(100 - x, w + dx)); }
        else if (isDragging === 'sw') { const nX = Math.max(0, Math.min(x + w - 10, x + dx)); w += (x - nX); x = nX; h = Math.max(10, Math.min(100 - y, h + dy)); }
        return { x, y, w, h };
      });
    };
    const handleEnd = () => setIsDragging(null);
    window.addEventListener('mousemove', handleMove); window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove); window.addEventListener('touchend', handleEnd);
    return () => { window.removeEventListener('mousemove', handleMove); window.removeEventListener('mouseup', handleEnd); window.removeEventListener('touchmove', handleMove); window.removeEventListener('touchend', handleEnd); };
  }, [isDragging]);
  return (
    <div className="fixed inset-0 z-[600] bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-md">
      <div className="w-full max-w-2xl flex flex-col gap-6 text-white">
        <div className="flex justify-between items-center"><div className="flex items-center gap-2"><Crop size={20} className="text-blue-400" /><h3 className="font-black text-sm uppercase tracking-widest">{t.viewportTitle}</h3></div><button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={20}/></button></div>
        <div className="w-full flex justify-center bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 p-4 min-h-[300px] items-center">
          <div ref={containerRef} className="relative inline-block leading-0"><img src={image} className="max-w-full max-h-[60vh] block opacity-40 select-none pointer-events-none" />
            <div className="absolute border-2 border-blue-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] cursor-move" style={{ left: `${vp.x}%`, top: `${vp.y}%`, width: `${vp.w}%`, height: `${vp.h}%` }} onMouseDown={e => handleStart(e, 'move')} onTouchStart={e => handleStart(e, 'move')}>
              <div className="absolute -top-3.5 -left-3.5 w-7 h-7 flex items-center justify-center cursor-nw-resize z-20" onMouseDown={e => handleStart(e, 'nw')} onTouchStart={e => handleStart(e, 'nw')}><div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" /></div>
              <div className="absolute -top-3.5 -right-3.5 w-7 h-7 flex items-center justify-center cursor-ne-resize z-20" onMouseDown={e => handleStart(e, 'ne')} onTouchStart={e => handleStart(e, 'ne')}><div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" /></div>
              <div className="absolute -bottom-3.5 -left-3.5 w-7 h-7 flex items-center justify-center cursor-sw-resize z-20" onMouseDown={e => handleStart(e, 'sw')} onTouchStart={e => handleStart(e, 'sw')}><div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" /></div>
              <div className="absolute -bottom-3.5 -right-3.5 w-7 h-7 flex items-center justify-center cursor-se-resize z-20" onMouseDown={e => handleStart(e, 'se')} onTouchStart={e => handleStart(e, 'se')}><div className="w-4.5 h-4.5 bg-white border-2 border-blue-500 rounded-full shadow-lg" /></div>
            </div>
          </div>
        </div>
        <div className="flex gap-3"><button onClick={() => setVp({x:0,y:0,w:100,h:100})} className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-xl transition-all border border-white/10">{t.resetRange}</button><button onClick={() => onConfirm(vp)} className="flex-[2] py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-[0.3em] rounded-xl transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2"><Check size={16} strokeWidth={3} /> {t.confirmRange}</button></div>
      </div>
    </div>
  );
};

interface StrategyIntroProps {
  strategies: Strategy[];
  onSave: (strategy: Strategy) => void;
  onDelete: (id: string) => void;
  settings: UserSettings;
}

const StrategyIntro: React.FC<StrategyIntroProps> = ({ strategies, onSave, onDelete, settings }) => {
  const t = translations[settings.language] || translations['zh-TW'];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewStrategy, setPreviewStrategy] = useState<Strategy | null>(null);

  const [formData, setFormData] = useState<Omit<Strategy, 'id' | 'updatedAt'>>({ name: '', coreLogic: '', entryRules: '', exitRules: '', environment: '', images: [] });
  const [isCompressing, setIsCompressing] = useState(false);
  const [isImageEditorOpen, setIsImageEditorOpen] = useState(false);
  const [isViewportEditorOpen, setIsViewportEditorOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [imageRatio, setImageRatio] = useState<number>(1);

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    touchEndX.current = null;
    touchStartX.current = 'touches' in e ? e.touches[0].clientX : e.clientX;
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    touchEndX.current = 'touches' in e ? e.touches[0].clientX : e.clientX;
  };

  const handleTouchEnd = (images: TradeImage[]) => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    const minDistance = 50;
    if (distance > minDistance && activeImageIndex < images.length - 1) {
      setActiveImageIndex(prev => prev + 1);
    } else if (distance < -minDistance && activeImageIndex > 0) {
      setActiveImageIndex(prev => prev - 1);
    }
  };

  const openAdd = () => { setEditingId(null); setFormData({ name: '', coreLogic: '', entryRules: '', exitRules: '', environment: '', images: [] }); setIsModalOpen(true); };
  const openEdit = (e: React.MouseEvent, s: Strategy) => { e.stopPropagation(); setEditingId(s.id); setFormData({ name: s.name, coreLogic: s.coreLogic, entryRules: s.entryRules, exitRules: s.exitRules, environment: s.environment, images: s.images || [] }); setActiveImageIndex(0); setIsModalOpen(true); };
  const openPreview = (s: Strategy) => { setPreviewStrategy(s); setActiveImageIndex(0); setIsPreviewOpen(true); };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files) return;
    setIsCompressing(true);
    try {
      const newImages = [...formData.images];
      for (let i = 0; i < files.length; i++) {
        const data = await compressImage(files[i]);
        newImages.push({ data, description: '', annotations: [], viewport: { x: 0, y: 0, w: 100, h: 100 } });
      }
      setFormData(prev => ({ ...prev, images: newImages }));
      setActiveImageIndex(newImages.length - 1);
    } catch (e) { console.error(e); } finally { setIsCompressing(false); }
  };

  const removeImage = (idx: number) => {
    setFormData(prev => {
      const newList = prev.images.filter((_, i) => i !== idx);
      if (activeImageIndex >= newList.length && newList.length > 0) setActiveImageIndex(newList.length - 1);
      return { ...prev, images: newList };
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;
    onSave({ ...formData, id: editingId || Math.random().toString(36).substr(2, 9), updatedAt: new Date().toISOString() });
    setIsModalOpen(false);
  };

  const renderImageCarousel = (images: TradeImage[], isEditable: boolean = false) => {
    if (!images || images.length === 0) return null;
    const img = images[activeImageIndex];
    if (!img) return null;

    const isFull = !img.viewport || (img.viewport.x === 0 && img.viewport.y === 0 && img.viewport.w === 100 && img.viewport.h === 100);
    const padBottom = isFull ? imageRatio * 100 : (img.viewport!.h / img.viewport!.w) * imageRatio * 100;
    const zoomW = isFull ? 100 : (100 / img.viewport!.w) * 100;
    const lOff = isFull ? 0 : -(img.viewport!.x / img.viewport!.w) * 100;
    const tOff = isFull ? 0 : -(img.viewport!.y / img.viewport!.h) * 100;

    return (
      <div 
        className="relative w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-lg group cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => handleTouchEnd(images)}
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={() => handleTouchEnd(images)}
        onMouseLeave={() => { touchStartX.current = null; }}
      >
        <div className="w-full relative overflow-hidden" style={{ paddingBottom: `${padBottom}%` }}>
          <img src={img.data} onLoad={e => setImageRatio(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth)} className="absolute block select-none" style={{ width: `${zoomW}%`, left: `${lOff}%`, top: `${tOff}%`, height: 'auto', maxWidth: 'none' }} alt="Master" />
          {img.annotations && <div className="absolute" style={{ width: `${zoomW}%`, left: `${lOff}%`, top: `${tOff}%`, aspectRatio: `1/${imageRatio}` }}><AnnotationOverlay annotations={img.annotations} /></div>}
        </div>
        
        {/* Pagination Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 p-1.5 bg-black/20 backdrop-blur-md rounded-full">
            {images.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all ${i === activeImageIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`}></div>
            ))}
          </div>
        )}

        <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
          {isEditable && (
            <>
              <button type="button" onClick={() => setIsImageEditorOpen(true)} className="p-2 bg-black/40 backdrop-blur-md text-white rounded-full"><PenTool size={14}/></button>
              <button type="button" onClick={() => setIsViewportEditorOpen(true)} className="p-2 bg-black/40 backdrop-blur-md text-white rounded-full"><Crop size={14}/></button>
              <button type="button" onClick={() => removeImage(activeImageIndex)} className="p-2 bg-rose-500/80 backdrop-blur-md text-white rounded-full"><Trash2 size={14}/></button>
            </>
          )}
          <button type="button" onClick={() => setIsLightboxOpen(true)} className="p-2 bg-black/40 backdrop-blur-md text-white rounded-full"><Maximize2 size={14}/></button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {strategies.map(s => (
          <div key={s.id} onClick={() => openPreview(s)} className="bg-white border border-slate-100 rounded-[2rem] p-5 shadow-sm hover:shadow-xl hover:border-blue-100 transition-all cursor-pointer group relative">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase truncate mr-8">{s.name}</h3>
              <button onClick={(e) => openEdit(e, s)} className="p-2 bg-blue-50 text-blue-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity absolute top-4 right-4"><Edit2 size={14}/></button>
            </div>
            {s.images && s.images.length > 0 ? (
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-50 mb-3 relative border border-slate-50">
                <img src={s.images[0].data} className="w-full h-full object-cover opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent"></div>
                {s.images.length > 1 && (
                  <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/50 text-white text-[8px] font-black rounded-lg backdrop-blur-md">+{s.images.length - 1}</div>
                )}
              </div>
            ) : <div className="aspect-video w-full rounded-xl bg-slate-50 border border-dashed border-slate-200 mb-3 flex items-center justify-center text-slate-300"><ImageIcon size={32} strokeWidth={1}/></div>}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">{t.applicableEnv}</p>
              <p className="text-[11px] font-black text-blue-900 truncate uppercase">{s.environment || '--'}</p>
            </div>
          </div>
        ))}
        <button onClick={openAdd} className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] p-10 flex flex-col items-center justify-center gap-4 text-slate-400 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-500 transition-all group">
          <div className="p-4 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform"><Plus size={32} strokeWidth={2.5}/></div>
          <span className="text-[11px] font-black uppercase tracking-[0.3em]">{t.addStrategy}</span>
        </button>
      </div>

      {strategies.length === 0 && <div className="text-center py-20 text-slate-400 flex flex-col items-center gap-3"><LayoutGrid size={48} strokeWidth={1} className="opacity-20"/><p className="text-xs font-black uppercase tracking-widest">{t.noStrategies}</p></div>}

      {/* Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[500] bg-slate-900/40 backdrop-blur-md p-4 flex items-start justify-center overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-6 md:p-8 animate-in zoom-in duration-300 my-6 md:my-12">
            <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 p-2 bg-slate-100 rounded-xl text-slate-500 hover:bg-slate-200 z-10"><X size={20}/></button>
            <form onSubmit={submit} className="space-y-6">
              <div className="flex items-center gap-2 mb-2"><div className="w-2 h-5 bg-blue-600 rounded-full"></div><h2 className="text-2xl font-black text-slate-900 tracking-tight">{editingId ? t.editStrategy : t.addStrategy}</h2></div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-1.5"><label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">{t.strategyName}</label><input required type="text" value={formData.name} onChange={e => setFormData(p => ({ ...p, name: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10" placeholder="e.g. Trend Breakout" /></div>
                  <div className="space-y-1.5"><label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">{t.applicableEnv}</label><input type="text" value={formData.environment} onChange={e => setFormData(p => ({ ...p, environment: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10" placeholder="e.g. High Volatility Trend" /></div>
                  <div className="space-y-1.5"><label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">{t.coreLogic}</label><textarea rows={3} value={formData.coreLogic} onChange={e => setFormData(p => ({ ...p, coreLogic: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-xs font-bold focus:outline-none resize-none" placeholder="Explain the soul of this strategy..." /></div>
                </div>
                <div className="space-y-4">
                   <div className="space-y-1.5"><label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">{t.entryRules}</label><textarea rows={4} value={formData.entryRules} onChange={e => setFormData(p => ({ ...p, entryRules: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-xs font-bold focus:outline-none resize-none" placeholder="1. RSI > 70..." /></div>
                   <div className="space-y-1.5"><label className="text-[9px] font-black uppercase tracking-widest text-slate-500 ml-1">{t.exitRules}</label><textarea rows={4} value={formData.exitRules} onChange={e => setFormData(p => ({ ...p, exitRules: e.target.value }))} className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3 px-4 text-xs font-bold focus:outline-none resize-none" placeholder="TP at 2R, SL at Structure..." /></div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between"><div className="flex items-center gap-2"><div className="w-1.5 h-4 bg-amber-500 rounded-full"></div><h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><ImageIcon size={14} className="text-amber-500" /> {t.chartEvidence}</h3></div>
                  <label className={`flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all cursor-pointer active:scale-95 ${isCompressing ? 'opacity-50 pointer-events-none' : ''}`}>
                    {isCompressing ? <RefreshCw size={12} className="animate-spin" /> : <Plus size={14} strokeWidth={3} />}
                    {t.addChart}
                    <input type="file" multiple className="hidden" accept="image/*" onChange={e => handleImageUpload(e.target.files)} disabled={isCompressing}/>
                  </label>
                </div>
                {formData.images.length > 0 ? renderImageCarousel(formData.images, true) : (
                  <label className="w-full py-14 bg-slate-50 border border-dashed border-slate-200 rounded-[2.5rem] flex flex-col items-center justify-center text-slate-400 hover:bg-blue-50 transition-all cursor-pointer group">
                    {isCompressing ? <RefreshCw size={32} className="animate-spin text-blue-500" /> : <Plus size={32} className="group-hover:scale-110 transition-transform"/>}
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] mt-3">{isCompressing ? t.processing : t.uploadPlaceholder}</span>
                    <input type="file" multiple className="hidden" accept="image/*" onChange={e => handleImageUpload(e.target.files)} disabled={isCompressing}/>
                  </label>
                )}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="flex items-center gap-2 mb-2"><AlignLeft size={14} className="text-blue-500"/><span className="text-[9px] font-black uppercase text-slate-500">Figure {activeImageIndex + 1} {t.chartAnalysis}</span></div>
                  <textarea rows={2} value={formData.images[activeImageIndex]?.description || ''} onChange={e => setFormData(p => {
                    const next = [...p.images];
                    if (next[activeImageIndex]) next[activeImageIndex] = { ...next[activeImageIndex], description: e.target.value };
                    return { ...p, images: next };
                  })} className="w-full bg-white border border-slate-200 rounded-xl p-3 text-[11px] font-bold focus:outline-none resize-none" placeholder={t.annotationPlaceholder} />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                {editingId && <button type="button" onClick={() => { if(confirm(t.deleteConfirm)) { onDelete(editingId); setIsModalOpen(false); } }} className="px-6 py-4 bg-rose-50 text-rose-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-rose-100 transition-all"><Trash2 size={18}/></button>}
                <button type="submit" className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-blue-200 transition-all flex items-center justify-center gap-2"><Check size={18} strokeWidth={3}/> {t.saveStrategy}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal (Read Only) */}
      {isPreviewOpen && previewStrategy && (
        <div className="fixed inset-0 z-[500] bg-slate-900/40 backdrop-blur-md p-4 flex items-start justify-center overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl p-8 animate-in zoom-in duration-300 my-12">
            <button onClick={() => setIsPreviewOpen(false)} className="absolute top-6 right-6 p-2 bg-slate-100 rounded-xl text-slate-500 hover:bg-slate-200"><X size={20}/></button>
            <div className="space-y-8">
              <div className="flex items-center gap-2"><ShieldCheck size={20} className="text-emerald-500"/><h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase">{previewStrategy.name}</h2></div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 block">{t.applicableEnv}</span><p className="text-sm font-black text-slate-900 uppercase">{previewStrategy.environment || t.all}</p></div>
                  <div><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 block">{t.coreLogic}</span><p className="text-xs font-bold text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-2xl border border-slate-100">{previewStrategy.coreLogic}</p></div>
                </div>
                <div className="space-y-6">
                  <div><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 block">{t.entryRules}</span><p className="text-xs font-bold text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-2xl border border-slate-100">{previewStrategy.entryRules}</p></div>
                  <div><span className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1 block">{t.exitRules}</span><p className="text-xs font-bold text-slate-600 leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-2xl border border-slate-100">{previewStrategy.exitRules}</p></div>
                </div>
              </div>

              {previewStrategy.images && previewStrategy.images.length > 0 && (
                <div className="space-y-4">
                   <div className="flex items-center gap-2"><div className="w-1.5 h-4 bg-emerald-500 rounded-full"></div><h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">{t.chartEvidence}</h3></div>
                   {renderImageCarousel(previewStrategy.images, false)}
                   {previewStrategy.images[activeImageIndex]?.description && (
                     <div className="p-5 bg-blue-50/50 rounded-2xl border border-blue-100 italic">
                        <p className="text-xs font-bold text-blue-900/80 leading-relaxed">{previewStrategy.images[activeImageIndex].description}</p>
                     </div>
                   )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isViewportEditorOpen && formData.images[activeImageIndex] && <ViewportEditor image={formData.images[activeImageIndex].data} initialViewport={formData.images[activeImageIndex].viewport} onConfirm={v => { setFormData(p => { const next = [...p.images]; next[activeImageIndex] = { ...next[activeImageIndex], viewport: v }; return { ...p, images: next }; }); setIsViewportEditorOpen(false); }} onCancel={() => setIsViewportEditorOpen(false)} t={t} />}
      {isImageEditorOpen && formData.images[activeImageIndex] && <ImageEditor image={formData.images[activeImageIndex].data} initialAnnotations={formData.images[activeImageIndex].annotations} onConfirm={ann => { setFormData(p => { const next = [...p.images]; next[activeImageIndex] = { ...next[activeImageIndex], annotations: ann }; return { ...p, images: next }; }); setIsImageEditorOpen(false); }} onCancel={() => setIsImageEditorOpen(false)} t={t} />}
      {isLightboxOpen && (formData.images[activeImageIndex] || (previewStrategy && previewStrategy.images[activeImageIndex])) && (
        <div className="fixed inset-0 z-[600] bg-black/98 flex items-center justify-center p-4 animate-in fade-in duration-300" onClick={() => setIsLightboxOpen(false)}>
          <div className="absolute top-8 left-8 flex flex-col"><span className="text-white text-xl font-black tracking-tighter uppercase">{formData.name || previewStrategy?.name}</span><span className="text-white/40 text-[9px] font-black uppercase tracking-widest">Master Example</span></div>
          <button className="absolute top-8 right-8 w-12 h-12 bg-white/10 rounded-full text-white flex items-center justify-center"><X size={24}/></button>
          <div className="relative max-w-full max-h-full" onClick={e => e.stopPropagation()}>
            <img src={(formData.images[activeImageIndex] || previewStrategy!.images[activeImageIndex]).data} className="max-w-full max-h-[85vh] object-contain shadow-2xl" />
            {(formData.images[activeImageIndex] || previewStrategy!.images[activeImageIndex]).annotations && <AnnotationOverlay annotations={(formData.images[activeImageIndex] || previewStrategy!.images[activeImageIndex]).annotations!} />}
          </div>
        </div>
      )}
    </div>
  );
};

const RefreshCw = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>
  </svg>
);

export default StrategyIntro;