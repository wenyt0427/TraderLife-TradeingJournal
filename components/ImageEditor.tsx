import React, { useState, useRef, useEffect, useMemo } from 'react';
import { X, Check, Pencil, ArrowUpRight, Square, Type, Undo2, RotateCcw, Palette, Minus, Eraser, Move, RotateCw, Trash2 } from 'lucide-react';
import { Annotation } from '../types';

interface ImageEditorProps {
  image: string;
  initialAnnotations?: Annotation[];
  onConfirm: (annotations: Annotation[]) => void;
  onCancel: () => void;
  t: any;
}

const COLORS = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Green', value: '#10b981' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Yellow', value: '#f59e0b' },
  { name: 'White', value: '#ffffff' },
  { name: 'Black', value: '#000000' }
];

type HandleType = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'move' | 'rotate';

const ImageEditor: React.FC<ImageEditorProps> = ({ image, initialAnnotations = [], onConfirm, onCancel, t }) => {
  const [annotations, setAnnotations] = useState<Annotation[]>(initialAnnotations);
  const [history, setHistory] = useState<Annotation[][]>([initialAnnotations]);
  const [tool, setTool] = useState<'brush' | 'arrow' | 'rect' | 'text' | 'line' | 'eraser' | 'select'>('brush');
  const [color, setColor] = useState(COLORS[0].value);
  const [width, setWidth] = useState(10); 
  const [textSize, setTextSize] = useState(60); // 獨立的文字字體大小狀態，默認改為 60
  const [textInput, setTextInput] = useState<{ x: number, y: number, value: string } | null>(null);
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeHandle, setActiveHandle] = useState<HandleType | null>(null);
  const lastMousePos = useRef<{ x: number, y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const currentAnnotation = useRef<Annotation | null>(null);

  const getBBox = (ann: Annotation) => {
    let minX = 100, minY = 100, maxX = 0, maxY = 0;

    if ((ann.type === 'brush' || ann.type === 'eraser') && ann.points) {
      ann.points.forEach(p => {
        minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
      });
    } else if (ann.start && ann.end && (ann.type === 'rect' || ann.type === 'line' || ann.type === 'arrow')) {
      minX = Math.min(ann.start.x, ann.end.x);
      minY = Math.min(ann.start.y, ann.end.y);
      maxX = Math.max(ann.start.x, ann.end.x);
      maxY = Math.max(ann.start.y, ann.end.y);
    } else if (ann.type === 'text' && ann.start) {
      const fontSizePercent = (ann.width / 1000) * 100;
      const textWidthPercent = (ann.text?.length || 5) * (fontSizePercent * 0.6);
      minX = ann.start.x; 
      minY = ann.start.y - fontSizePercent; 
      maxX = ann.start.x + textWidthPercent; 
      maxY = ann.start.y + (fontSizePercent * 0.2);
    }
    return { minX, minY, maxX, maxY };
  };

  const selectedAnnotation = useMemo(() => annotations.find(a => a.id === selectedId), [annotations, selectedId]);
  const selectedBBox = useMemo(() => selectedAnnotation ? getBBox(selectedAnnotation) : null, [selectedAnnotation]);

  const hitTest = (ann: Annotation, x: number, y: number): HandleType | null => {
    const bbox = getBBox(ann);
    const handleSize = 4; 
    const midX = (bbox.minX + bbox.maxX) / 2;
    const midY = (bbox.minY + bbox.maxY) / 2;

    // 旋轉鈕 (位於頂部邊緣上方)
    if (Math.abs(x - midX) < handleSize && Math.abs(y - (bbox.minY - 5)) < handleSize) return 'rotate';
    
    // 拖曳鈕 (左側十字箭頭)
    if (Math.abs(x - (bbox.minX - 5)) < handleSize * 2.5 && Math.abs(y - midY) < handleSize * 2.5) return 'move';

    // 角落 4 點 - 精確匹配邊界以利 1:1 縮放
    if (Math.abs(x - bbox.minX) < handleSize && Math.abs(y - bbox.minY) < handleSize) return 'nw';
    if (Math.abs(x - bbox.maxX) < handleSize && Math.abs(y - bbox.minY) < handleSize) return 'ne';
    if (Math.abs(x - bbox.minX) < handleSize && Math.abs(y - bbox.maxY) < handleSize) return 'sw';
    if (Math.abs(x - bbox.maxX) < handleSize && Math.abs(y - bbox.maxY) < handleSize) return 'se';
    
    // 邊緣 4 點
    if (Math.abs(x - midX) < handleSize && Math.abs(y - bbox.minY) < handleSize) return 'n';
    if (Math.abs(x - midX) < handleSize && Math.abs(y - bbox.maxY) < handleSize) return 's';
    if (Math.abs(x - bbox.minX) < handleSize && Math.abs(y - midY) < handleSize) return 'w';
    if (Math.abs(x - bbox.maxX) < handleSize && Math.abs(y - midY) < handleSize) return 'e';

    if (ann.type === 'brush' || ann.type === 'eraser') {
      const threshold = 3;
      if (ann.points?.some(p => Math.sqrt((p.x - x) ** 2 + (p.y - y) ** 2) < threshold)) return 'move';
    } else if (x >= bbox.minX && x <= bbox.maxX && y >= bbox.minY && y <= bbox.maxY) {
      return 'move';
    }
    return null;
  };

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    [...annotations, currentAnnotation.current].filter(Boolean).forEach(ann => {
      const a = ann!;
      ctx.save();
      
      const isSelected = tool === 'select' && a.id === selectedId;
      if (isSelected) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(59, 130, 246, 0.5)';
      }

      const bbox = getBBox(a);
      const cx = ((bbox.minX + bbox.maxX) / 2 / 100) * canvas.width;
      const cy = ((bbox.minY + bbox.maxY) / 2 / 100) * canvas.height;

      if (a.rotation) {
        ctx.translate(cx, cy);
        ctx.rotate(a.rotation);
        ctx.translate(-cx, -cy);
      }

      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = (a.type === 'text' ? 1 : (a.width / 1000) * canvas.width);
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
          const x = (p.x / 100) * canvas.width;
          const y = (p.y / 100) * canvas.height;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      } else if (a.type === 'line' && a.start && a.end) {
        ctx.beginPath();
        ctx.moveTo((a.start.x / 100) * canvas.width, (a.start.y / 100) * canvas.height);
        ctx.lineTo((a.end.x / 100) * canvas.width, (a.end.y / 100) * canvas.height);
        ctx.stroke();
      } else if (a.type === 'arrow' && a.start && a.end) {
        const x1 = (a.start.x / 100) * canvas.width, y1 = (a.start.y / 100) * canvas.height;
        const x2 = (a.end.x / 100) * canvas.width, y2 = (a.end.y / 100) * canvas.height;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headlen = (a.width / 1000) * canvas.width * 4;
        ctx.beginPath(); ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headlen * Math.cos(angle - Math.PI / 6), y2 - headlen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headlen * Math.cos(angle + Math.PI / 6), y2 - headlen * Math.sin(angle + Math.PI / 6));
        ctx.closePath(); ctx.fill();
      } else if (a.type === 'rect' && a.start && a.end) {
        ctx.strokeRect((a.start.x / 100) * canvas.width, (a.start.y / 100) * canvas.height, ((a.end.x - a.start.x) / 100) * canvas.width, ((a.end.y - a.start.y) / 100) * canvas.height);
      } else if (a.type === 'text' && a.start && a.text) {
        const fontSize = (a.width / 1000) * canvas.width;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillText(a.text, (a.start.x / 100) * canvas.width, (a.start.y / 100) * canvas.height);
      }

      if (isSelected) {
        const bX = (bbox.minX / 100) * canvas.width;
        const bY = (bbox.minY / 100) * canvas.height;
        const bW = ((bbox.maxX - bbox.minX) / 100) * canvas.width;
        const bH = ((bbox.maxY - bbox.minY) / 100) * canvas.height;
        const midX = bX + bW / 2;
        const midY = bY + bH / 2;
        
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#3b82f6';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1;
        ctx.strokeRect(bX, bY, bW, bH); // 取消額外偏移，與縮放邏輯一致
        
        ctx.beginPath();
        ctx.moveTo(midX, bY);
        ctx.lineTo(midX, bY - 20);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#3b82f6';
        const hSize = 8;
        const handles = [
          [bX, bY], [midX, bY], [bX+bW, bY], 
          [bX, midY], [bX+bW, midY],               
          [bX, bY+bH], [midX, bY+bH], [bX+bW, bY+bH], 
          [midX, bY-20], 
          [bX-20, midY]  
        ];
        handles.forEach(([hx, hy], idx) => {
          ctx.beginPath();
          if (idx === handles.length - 2) {
            ctx.arc(hx, hy, hSize / 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (idx === handles.length - 1) {
            ctx.arc(hx, hy, hSize * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.save();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(hx-6, hy); ctx.lineTo(hx+6, hy);
            ctx.moveTo(hx, hy-6); ctx.lineTo(hx, hy+6);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillRect(hx - hSize/2, hy - hSize/2, hSize, hSize);
            ctx.strokeRect(hx - hSize/2, hy - hSize/2, hSize, hSize);
          }
        });
      }
      ctx.restore();
    });
  };

  useEffect(() => {
    redraw();
  }, [annotations, selectedId, tool]);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    if (textInput) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    if (tool === 'select') {
      let foundHandle: HandleType | null = null;
      let foundId: string | null = null;

      if (selectedId) {
        const ann = annotations.find(a => a.id === selectedId);
        if (ann) foundHandle = hitTest(ann, x, y);
      }

      if (!foundHandle || foundHandle === 'move') {
        const hit = [...annotations].reverse().find(ann => {
          const res = hitTest(ann, x, y);
          if (res) { foundHandle = res; foundId = ann.id; return true; }
          return false;
        });
        if (hit) setSelectedId(foundId);
        else if (!foundHandle) setSelectedId(null);
      }

      if (foundHandle) {
        setActiveHandle(foundHandle);
        lastMousePos.current = { x, y };
        isDrawing.current = true; 
      }
      return;
    }

    if (tool === 'text') { setTextInput({ x, y, value: '' }); return; }

    isDrawing.current = true;
    currentAnnotation.current = {
      id: Math.random().toString(36).substr(2, 9),
      type: tool, color, 
      width: tool === 'text' ? textSize : width,
      points: (tool === 'brush' || tool === 'eraser') ? [{ x, y }] : [],
      start: { x, y }, end: { x, y },
      rotation: 0
    };
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;

    if (tool === 'select' && selectedId && activeHandle && lastMousePos.current) {
      const dx = x - lastMousePos.current.x;
      const dy = y - lastMousePos.current.y;
      
      setAnnotations(prev => prev.map(ann => {
        if (ann.id !== selectedId) return ann;
        const bbox = getBBox(ann);
        const origW = bbox.maxX - bbox.minX || 0.1;
        const origH = bbox.maxY - bbox.minY || 0.1;

        if (activeHandle === 'move') {
          const newStart = ann.start ? { x: ann.start.x + dx, y: ann.start.y + dy } : undefined;
          const newEnd = ann.end ? { x: ann.end.x + dx, y: ann.end.y + dy } : undefined;
          const newPoints = ann.points?.map(p => ({ x: p.x + dx, y: p.y + dy }));
          return { ...ann, start: newStart, end: newEnd, points: newPoints };
        } else if (activeHandle === 'rotate') {
          const cx = (bbox.minX + bbox.maxX) / 2;
          const cy = (bbox.minY + bbox.maxY) / 2;
          const angle = Math.atan2(y - cy, x - cx) + Math.PI / 2;
          return { ...ann, rotation: angle };
        } else {
          // 8 點縮放邏輯
          let scaleX = 1, scaleY = 1;
          
          if (['nw', 'sw', 'w'].includes(activeHandle)) scaleX = (origW - dx) / origW;
          else if (['ne', 'se', 'e'].includes(activeHandle)) scaleX = (origW + dx) / origW;
          
          if (['nw', 'ne', 'n'].includes(activeHandle)) scaleY = (origH - dy) / origH;
          else if (['sw', 'se', 's'].includes(activeHandle)) scaleY = (origH + dy) / origH;

          // 核心修復：精確的 Pivot 點設置，確保只有相鄰邊移動且其他邊固定
          const pivot = {
            x: activeHandle.includes('e') ? bbox.minX : (activeHandle.includes('w') ? bbox.maxX : (bbox.minX + bbox.maxX)/2),
            y: activeHandle.includes('s') ? bbox.minY : (activeHandle.includes('n') ? bbox.maxY : (bbox.minY + bbox.maxY)/2)
          };

          if (ann.type === 'text') {
            const dominantScale = Math.abs(dx) > Math.abs(dy) ? scaleX : scaleY;
            scaleX = dominantScale; scaleY = dominantScale;
            const newWidthProp = Math.max(5, ann.width * scaleX);
            return { ...ann, width: newWidthProp };
          } else if (ann.type === 'brush' || ann.type === 'eraser') {
            const newPoints = ann.points?.map(p => ({
              x: pivot.x + (p.x - pivot.x) * scaleX,
              y: pivot.y + (p.y - pivot.y) * scaleY
            }));
            return { ...ann, points: newPoints };
          } else if (ann.start && ann.end) {
            const newStart = { x: pivot.x + (ann.start.x - pivot.x) * scaleX, y: pivot.y + (ann.start.y - pivot.y) * scaleY };
            const newEnd = { x: pivot.x + (ann.end.x - pivot.x) * scaleX, y: pivot.y + (ann.end.y - pivot.y) * scaleY };
            return { ...ann, start: newStart, end: newEnd };
          }
          return ann;
        }
      }));
      lastMousePos.current = { x, y };
      return;
    }

    if (!currentAnnotation.current) return;
    if (tool === 'brush' || tool === 'eraser') currentAnnotation.current.points?.push({ x, y });
    else currentAnnotation.current.end = { x, y };
    redraw();
  };

  const handleEnd = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    if (tool === 'select') { 
      setActiveHandle(null); 
      setHistory([...history, annotations]);
      return; 
    }
    if (!currentAnnotation.current) return;
    const next = [...annotations, currentAnnotation.current];
    setAnnotations(next);
    setHistory([...history, next]);
    currentAnnotation.current = null;
  };

  const handleTextSubmit = () => {
    if (textInput && textInput.value.trim()) {
      const newAnn: Annotation = {
        id: Math.random().toString(36).substr(2, 9),
        type: 'text',
        start: { x: textInput.x, y: textInput.y },
        text: textInput.value,
        color,
        width: textSize,
        rotation: 0
      };
      const next = [...annotations, newAnn];
      setAnnotations(next);
      setHistory([...history, next]);
    }
    setTextInput(null);
  };

  const undo = () => {
    if (history.length <= 1) return;
    const nextHistory = history.slice(0, -1);
    setHistory(nextHistory);
    setAnnotations(nextHistory[nextHistory.length - 1]);
    setSelectedId(null);
  };

  const reset = () => {
    setAnnotations([]);
    setHistory([[]]);
    setSelectedId(null);
  };

  const deleteSelected = () => {
    if (!selectedId) return;
    const next = annotations.filter(a => a.id !== selectedId);
    setAnnotations(next);
    setHistory([...history, next]);
    setSelectedId(null);
  };

  return (
    <div className="fixed inset-0 z-[500] bg-slate-950/98 backdrop-blur-xl flex flex-col animate-in fade-in duration-300">
      <div className="p-2 flex items-center justify-between border-b border-white/5 bg-black/20 gap-1 shrink-0">
        <div className="flex items-center gap-1 sm:gap-2 min-w-0 flex-1">
          <button onClick={onCancel} className="p-1.5 text-white/50 hover:text-white transition-colors shrink-0"><X size={20}/></button>
          <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/10 overflow-x-auto no-scrollbar min-w-0">
            <ToolBtn active={tool === 'select'} icon={<Move size={14}/>} onClick={() => setTool('select')} />
            <div className="w-px h-3 bg-white/10 mx-0.5 self-center shrink-0"></div>
            <ToolBtn active={tool === 'brush'} icon={<Pencil size={14}/>} onClick={() => setTool('brush')} />
            <ToolBtn active={tool === 'line'} icon={<Minus size={14}/>} onClick={() => setTool('line')} />
            <ToolBtn active={tool === 'arrow'} icon={<ArrowUpRight size={14}/>} onClick={() => setTool('arrow')} />
            <ToolBtn active={tool === 'rect'} icon={<Square size={14}/>} onClick={() => setTool('rect')} />
            <ToolBtn active={tool === 'text'} icon={<Type size={14}/>} onClick={() => setTool('text')} />
            <ToolBtn active={tool === 'eraser'} icon={<Eraser size={14}/>} onClick={() => setTool('eraser')} />
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {selectedId && (
            <button onClick={deleteSelected} className="p-1.5 text-rose-400 hover:text-rose-500 transition-all animate-in fade-in slide-in-from-right-2">
              <Trash2 size={18}/>
            </button>
          )}
          <button onClick={undo} disabled={history.length <= 1} className="p-1.5 text-white/50 hover:text-white disabled:opacity-20 transition-all"><Undo2 size={18}/></button>
          <button onClick={reset} className="p-1.5 text-white/50 hover:text-rose-400 transition-all"><RotateCcw size={18}/></button>
          <div className="w-px h-5 bg-white/10 mx-0.5 shrink-0"></div>
          <button onClick={() => onConfirm(annotations)} className="px-3 py-1.5 bg-blue-600 text-white rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1 shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
            <Check size={14} strokeWidth={3}/> <span className="hidden sm:inline">{t.saveChanges}</span>
          </button>
        </div>
      </div>
      <div className="flex-1 relative flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div className="relative inline-block leading-none">
          <img 
            src={image} 
            className="max-w-full max-h-[75vh] block select-none pointer-events-none opacity-90 shadow-2xl rounded-sm"
            onLoad={(e) => {
              const canvas = canvasRef.current;
              if (canvas) {
                canvas.width = e.currentTarget.naturalWidth;
                canvas.height = e.currentTarget.naturalHeight;
                redraw();
              }
            }}
          />
          <canvas 
            ref={canvasRef}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            className={`absolute inset-0 w-full h-full touch-none ${tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}`}
          />

          {textInput && (
            <div 
              className="absolute z-20 flex flex-col gap-1 p-1.5 bg-white rounded-lg shadow-2xl animate-in zoom-in duration-200"
              style={{ left: `${textInput.x}%`, top: `${textInput.y}%`, transform: 'translate(-50%, -50%)' }}
            >
              <input 
                autoFocus
                type="text"
                placeholder="..."
                value={textInput.value}
                onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit()}
                className="w-24 sm:w-40 bg-slate-100 border-none rounded-md p-1.5 text-[10px] font-bold focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <div className="flex justify-end gap-1">
                <button onClick={() => setTextInput(null)} className="p-1 bg-slate-200 text-slate-500 rounded-md"><X size={10}/></button>
                <button onClick={handleTextSubmit} className="p-1 bg-blue-600 text-white rounded-md"><Check size={10}/></button>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="p-3 pb-6 flex flex-col items-center gap-3 bg-gradient-to-t from-black/40 to-transparent shrink-0">
        <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 shadow-2xl">
          {COLORS.map(c => (
            <button 
              key={c.value} 
              onClick={() => setColor(c.value)}
              className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 transition-all flex items-center justify-center ${color === c.value ? 'scale-110 border-white' : 'border-transparent opacity-60 hover:opacity-100'}`}
              style={{ backgroundColor: c.value }}
            >
              {color === c.value && <div className="w-1.5 h-1.5 rounded-full bg-white/50" />}
            </button>
          ))}
        </div>

        <div className="w-full max-w-md grid grid-cols-2 gap-4 px-2">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-[8px] font-black text-white/40 uppercase tracking-widest px-1">
              <span>Stroke</span>
              <span className="mono text-white/60">{width}px</span>
            </div>
            <input 
              type="range" min="1" max="40" value={width} 
              onChange={(e) => setWidth(parseInt(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex justify-between items-center text-[8px] font-black text-blue-400 uppercase tracking-widest px-1">
              <span>Text</span>
              <span className="mono text-white/60">{textSize}px</span>
            </div>
            <input 
              type="range" min="10" max="150" value={textSize} 
              onChange={(e) => setTextSize(parseInt(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const ToolBtn = ({ active, icon, onClick }: { active: boolean, icon: React.ReactNode, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`p-1.5 sm:p-2 rounded-md transition-all flex-shrink-0 ${active ? 'bg-white text-slate-900 shadow-lg' : 'text-white/40 hover:text-white'}`}
  >
    {icon}
  </button>
);

export default ImageEditor;