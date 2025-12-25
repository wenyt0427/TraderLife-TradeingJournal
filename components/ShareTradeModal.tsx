
/**
 * [CRITICAL COMPONENT - DO NOT MODIFY SNAPSHOT STYLES WITHOUT PERMISSION]
 * 重要備註：未經使用者允許，禁止擅自更改此檔案中的交易快照樣式、導出功能、
 * 或是任何 brand 設計相關組件。除非使用者明確下達修改指示。
 */

import React, { useRef, useState, useCallback } from 'react';
import { X, Download, Eye, Sparkles, CheckCircle2, Zap, Layers, PenTool, Award, ShieldCheck, Cpu, Target, Radar, Globe, Fingerprint, Activity, BarChart2, Leaf, Trees, Cloud, Star, MessageCircle, Instagram, Share2 } from 'lucide-react';
import { Trade, AppMode } from '../types';
import { toPng } from 'html-to-image';
import TraderLifeLogo from './Logo';

interface ShareTradeModalProps {
  trade: Trade;
  onClose: () => void;
  mode: AppMode;
}

type SnapshotStyle = 'crystal' | 'noir' | 'luxury' | 'animal';

// --- 快照裝飾組件 ---

const AnimalCrossingDecoration: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden">
    <div className="absolute inset-0 opacity-[0.05]" style={{ 
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0l30 30-30 30-30-30z' fill='%232d5a27'/%3E%3C/svg%3E")`,
      backgroundSize: '40px 40px'
    }}></div>
    <div className="absolute top-12 left-10 text-white/40"><Cloud size={40} fill="currentColor" /></div>
    <div className="absolute top-32 -right-4 text-white/30"><Cloud size={60} fill="currentColor" /></div>
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[80%] bg-white/20 blur-[100px] rounded-full"></div>
    <div className="absolute bottom-20 left-12 text-green-800/20 rotate-12"><Leaf size={24} fill="currentColor" /></div>
    <div className="absolute top-40 right-16 text-green-800/15 -rotate-45"><Leaf size={16} fill="currentColor" /></div>
  </div>
);

const ProfessionalCandleChart: React.FC<{ color: string; opacity: number; className?: string; blur?: string }> = ({ color, opacity, className, blur }) => {
  const candles = [
    { x: 20, y: 450, h: 40, w: 10, up: true },
    { x: 40, y: 420, h: 60, w: 10, up: true },
    { x: 60, y: 430, h: 30, w: 10, up: false },
    { x: 80, y: 380, h: 80, w: 10, up: true },
    { x: 100, y: 350, h: 50, w: 10, up: true },
    { x: 120, y: 360, h: 20, w: 10, up: false },
    { x: 140, y: 370, h: 40, w: 10, up: false },
    { x: 160, y: 320, h: 70, w: 10, up: true },
    { x: 240, y: 150, h: 90, w: 10, up: true },
    { x: 260, y: 120, h: 60, w: 10, up: true },
    { x: 280, y: 130, h: 30, w: 10, up: false },
    { x: 300, y: 80, h: 100, w: 10, up: true },
    { x: 320, y: 110, h: 40, w: 10, up: false },
    { x: 340, y: 90, h: 50, w: 10, up: true },
  ];

  return (
    <svg viewBox="0 0 400 600" className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} style={{ opacity, filter: blur ? `blur(${blur})` : 'none' }}>
      <path d="M20 470 L80 400 L120 380 L160 350 M240 200 L300 100 L350 80" fill="none" stroke={color} strokeWidth="1" strokeDasharray="4 4" opacity="0.3" />
      {candles.map((c, i) => {
        const candleColor = c.up ? (className?.includes('noir') ? '#4ade80' : color) : (className?.includes('noir') ? '#f87171' : '#94a3b8');
        return (
          <g key={i} opacity={c.up ? 1 : 0.6}>
            <line x1={c.x + 5} y1={c.y - 15} x2={c.x + 5} y2={c.y + c.h + 15} stroke={candleColor} strokeWidth="1" />
            <rect x={c.x} y={c.y} width={c.w} height={c.h} fill={candleColor} rx="1" />
          </g>
        );
      })}
    </svg>
  );
};

const ShareTradeModal: React.FC<ShareTradeModalProps> = ({ trade, onClose, mode }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedStyle, setSelectedStyle] = useState<SnapshotStyle>('crystal');
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const isWin = trade.pnl > 0;
  const mainColor = isWin ? '#10b981' : '#f43f5e';

  // Helper to convert dataUrl to File
  const dataUrlToFile = async (dataUrl: string, fileName: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], fileName, { type: 'image/png' });
  };

  const handleDownload = useCallback(() => {
    if (cardRef.current === null) return;
    setIsProcessing(true);
    setTimeout(() => {
      toPng(cardRef.current!, { cacheBust: true, pixelRatio: 4, backgroundColor: selectedStyle === 'noir' ? '#020617' : selectedStyle === 'animal' ? '#aed581' : '#ffffff' })
        .then((dataUrl) => {
          const link = document.createElement('a');
          link.download = `TraderLife-${trade.symbol}.png`;
          link.href = dataUrl;
          link.click();
          setIsProcessing(false);
          setShowSuccess(true);
          setTimeout(() => setShowSuccess(false), 3000);
        })
        .catch(() => setIsProcessing(false));
    }, 200);
  }, [trade, selectedStyle]);

  const handleSocialShare = async (platform: 'line' | 'instagram' | 'native') => {
    if (cardRef.current === null) return;
    setIsProcessing(true);
    
    try {
      const dataUrl = await toPng(cardRef.current!, { 
        cacheBust: true, 
        pixelRatio: 4, 
        backgroundColor: selectedStyle === 'noir' ? '#020617' : selectedStyle === 'animal' ? '#aed581' : '#ffffff' 
      });
      
      const file = await dataUrlToFile(dataUrl, `TraderLife-${trade.symbol}.png`);
      const shareData = {
        files: [file],
        title: `TraderLife - ${trade.symbol}`,
        text: `看看我在 ${trade.symbol} 的交易成果！ #${trade.side} #Trading`,
      };

      if (navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        // Fallback for LINE text sharing if File sharing is not supported
        if (platform === 'line') {
          window.open(`https://line.me/R/msg/text/?Check out my ${trade.symbol} trade on TraderLife!`, '_blank');
        } else {
          alert("瀏覽器不支援直接分享檔案，請下載圖片後手動上傳。");
          handleDownload();
        }
      }
    } catch (error) {
      console.error("Share failed", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const renderCrystal = () => {
    const gradientColors = isWin ? 'from-emerald-400 via-cyan-400 to-blue-500' : 'from-rose-500 via-orange-400 to-amber-500';
    return (
      <div className="relative flex-1 p-0 flex flex-col h-full bg-white overflow-hidden">
        <div className={`absolute -top-[10%] -left-[10%] w-[120%] h-[120%] opacity-30 blur-[100px] bg-gradient-to-br ${gradientColors}`}></div>
        <ProfessionalCandleChart color={mainColor} opacity={0.12} blur="2px" />
        <div className="relative z-10 h-full flex flex-col p-8 justify-between">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isWin ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`}></div>
                <span className="text-slate-700 text-[9px] font-black uppercase tracking-[0.4em]">Protocol Execution</span>
              </div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">{trade.symbol}</h1>
            </div>
            <div className="px-3 py-1 rounded-lg bg-slate-950 text-white text-[9px] font-black tracking-widest uppercase">{trade.side}</div>
          </div>
          <div className="relative my-4">
            <div className="absolute -inset-1.5 bg-white/10 blur-xl rounded-[2.5rem]"></div>
            <div className="relative p-7 rounded-[2.5rem] bg-white/60 backdrop-blur-3xl border border-white shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] overflow-hidden text-center">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Fingerprint size={12} className="text-slate-900" />
                  <span className="text-slate-800 text-[8px] font-black uppercase tracking-[0.2em]">Settlement Value</span>
                </div>
                <div className={`text-6xl font-black tracking-tighter leading-none mb-8 ${isWin ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {isPrivacyMode ? '••••••' : `${isWin ? '+' : ''}${trade.pnl.toLocaleString()}`}
                </div>
                <div className="grid grid-cols-2 gap-8 text-left">
                   <div className="space-y-1.5">
                     <span className="block text-slate-600 text-[7px] font-black uppercase tracking-[0.1em]">Profit Factor</span>
                     <div className="flex items-baseline gap-1"><span className="text-3xl font-black text-slate-900 mono tracking-tighter">{trade.rrRatio}</span><span className="text-[10px] font-black text-slate-500 mono">R</span></div>
                   </div>
                   <div className="space-y-1.5">
                     <span className="block text-slate-600 text-[7px] font-black uppercase tracking-[0.1em]">Session</span>
                     <div className="flex items-center gap-2"><Globe size={14} className="text-slate-900" /><span className="text-xl font-black text-slate-900 uppercase tracking-tighter">{trade.session || 'GLOBAL'}</span></div>
                   </div>
                </div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200/60 pt-6">
            <div className="flex items-center gap-3">
              <TraderLifeLogo size={40} isWhite={false} />
              <div className="flex flex-col">
                <span className="text-slate-900 text-sm font-black tracking-tighter uppercase leading-none">TraderLife <span className={isWin ? 'text-emerald-600' : 'text-rose-600'}>PRO</span></span>
                <span className="text-slate-700 text-[7px] font-black uppercase tracking-[0.3em] mt-1 italic leading-none">Quantum Pulse Engine</span>
              </div>
            </div>
            <span className="text-slate-900 text-[10px] font-black mono italic leading-none">{new Date(trade.date).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderNoir = () => (
      <div className="relative flex-1 p-0 flex flex-col bg-[#020617] h-full overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: `radial-gradient(circle at 2px 2px, #334155 1px, transparent 0)`, backgroundSize: '32px 32px' }}></div>
        <ProfessionalCandleChart color={mainColor} opacity={0.15} className="noir-chart" blur="1px" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-blue-500/10"></div>
        <div className="relative z-10 flex-1 flex flex-col p-8 justify-between">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-4">
              <TraderLifeLogo size={36} isWhite={true} />
              <div>
                <h1 className="text-3xl font-black text-white tracking-[0.1em] uppercase mono leading-none">{trade.symbol}</h1>
                <div className="flex items-center gap-2 mt-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${isWin ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`}></div>
                  <span className="text-[7px] text-slate-500 font-bold tracking-[0.4em] uppercase">Tactical_Infinite.v2</span>
                </div>
              </div>
            </div>
            <div className={`px-4 py-1 bg-slate-900 border ${isWin ? 'border-emerald-500/50 text-emerald-400' : 'border-rose-500/50 text-rose-400'} mono text-[9px] font-black uppercase rounded-md`}>{trade.side}</div>
          </div>
          <div className="relative p-6 border-l border-slate-800 bg-slate-900/20 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3"><Target size={12} className={isWin ? 'text-emerald-400' : 'text-rose-400'} /><span className="text-slate-500 text-[8px] font-bold uppercase tracking-[0.4em]">Transaction Growth Edge</span></div>
            <div className={`text-6xl font-black tracking-tighter leading-none mono ${isWin ? 'text-emerald-400' : 'text-rose-400'} drop-shadow-[0_0_15px_rgba(0,0,0,0.5)]`}>
              {isPrivacyMode ? 'REDACTED' : `${isWin ? '+' : ''}${trade.pnl.toLocaleString()}`}
            </div>
            <div className="grid grid-cols-2 gap-6 mt-8">
              <div className="space-y-1"><span className="block text-slate-600 text-[7px] font-bold uppercase tracking-widest">Efficiency</span><div className="text-2xl font-black text-white mono">{trade.rrRatio}<span className="text-slate-700 ml-1">R</span></div></div>
              <div className="space-y-1"><span className="block text-slate-600 text-[7px] font-bold uppercase tracking-widest">Execution</span><div className="text-xl font-black text-white uppercase mono">{trade.session || 'MARKET'}</div></div>
            </div>
          </div>
          <div className="flex justify-between items-end">
            <div className="text-base font-black text-white mono tracking-tighter">TRADERLIFE_<span className="opacity-20">INFINITE</span></div>
            <div className="text-slate-600 mono text-[8px] font-black uppercase tracking-widest">HASH_{trade.id.slice(0, 8).toUpperCase()}</div>
          </div>
        </div>
      </div>
  );

  const renderLuxury = () => (
      <div className="relative flex-1 p-8 flex flex-col bg-[#fdfcf9] h-full overflow-hidden">
        <div className="absolute inset-4 border border-[#d4d0c8] pointer-events-none"></div>
        <ProfessionalCandleChart color="#8c8479" opacity={0.08} className="luxury-chart" />
        <div className="relative z-10 flex-1 flex flex-col justify-between py-8">
          <div className="text-center space-y-2">
            <TraderLifeLogo size={48} className="mx-auto mb-4 opacity-80" />
            <span className="text-[9px] text-[#8c8479] font-semibold tracking-[0.4em] uppercase italic">Statement of Return</span>
            <h1 className="text-4xl font-serif italic text-[#2c2925] tracking-tight">{trade.symbol}</h1>
            <div className="w-12 h-px bg-gradient-to-r from-transparent via-[#d4d0c8] to-transparent mx-auto"></div>
          </div>
          <div className="flex flex-col items-center">
             <div className="text-[9px] text-[#8c8479] font-bold tracking-[0.2em] uppercase mb-3">Net Realized</div>
             <div className="text-6xl font-serif text-[#2c2925] flex items-center gap-3">
               {isPrivacyMode ? '•••••' : `${isWin ? '+$' : '-$'}${Math.abs(trade.pnl).toLocaleString()}`}
             </div>
             <div className="grid grid-cols-2 gap-10 mt-8 w-full max-w-[240px]">
                <div className="text-center border-r border-[#d4d0c8]">
                  <div className="text-[7px] text-[#8c8479] uppercase tracking-[0.2em] mb-1 font-bold">Risk Reward</div>
                  <div className="text-xl font-serif text-[#2c2925]">{trade.rrRatio}R</div>
                </div>
                <div className="text-center">
                  <div className="text-[7px] text-[#8c8479] uppercase tracking-[0.2em] mb-1 font-bold">Position</div>
                  <div className="text-xl font-serif text-[#2c2925] italic">{trade.side}</div>
                </div>
             </div>
          </div>
          <div className="flex flex-col items-center gap-4">
             <div className="text-[8px] text-[#8c8479] font-medium mono tracking-widest border-t border-[#d4d0c8]/30 pt-3 w-full text-center">
              CERTIFIED STATEMENT — {new Date(trade.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
             </div>
          </div>
        </div>
      </div>
  );

  const renderAnimal = () => (
      <div className="relative flex-1 p-0 flex flex-col bg-[#86b666] h-full overflow-hidden">
        <AnimalCrossingDecoration />
        <div className="relative z-10 flex-1 flex flex-col p-8 justify-between">
          <div className="flex justify-between items-center">
            <div className="bg-[#fef9e7] pl-2 pr-6 py-2 rounded-full border-[3px] border-[#8d6e63] shadow-lg flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#fbc02d] border-2 border-[#f57f17] flex items-center justify-center shadow-inner overflow-hidden">
                <TraderLifeLogo size={28} />
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-black text-[#5d4037] leading-none mb-1">{trade.symbol}</h1>
                <span className="text-[8px] font-black text-[#8d6e63] uppercase tracking-widest">Trader Record</span>
              </div>
            </div>
            <div className={`w-14 h-14 rounded-2xl rotate-12 flex items-center justify-center border-[3px] border-[#5d4037] shadow-lg ${isWin ? 'bg-[#ffeb3b]' : 'bg-[#ef5350]'}`}>
               <span className={`text-[10px] font-black ${isWin ? 'text-[#5d4037]' : 'text-white'} -rotate-12`}>{trade.side}</span>
            </div>
          </div>
          <div className="relative flex flex-col items-center my-6">
            <div className="bg-[#fef9e7] w-full p-8 rounded-[3rem] border-[4px] border-[#8d6e63] shadow-[0_8px_0_rgba(93,64,55,0.2)] relative">
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-[#fef9e7] border-r-[4px] border-b-[4px] border-[#8d6e63] rotate-45"></div>
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 mb-2">
                  <Star size={14} fill="#fbc02d" className="text-[#fbc02d]" />
                  <span className="text-[#8d6e63] text-[10px] font-black uppercase tracking-[0.2em]">Today's Achievement</span>
                  <Star size={14} fill="#fbc02d" className="text-[#fbc02d]" />
                </div>
                <div className={`text-6xl font-black tracking-tighter leading-none my-4 flex items-center gap-3 ${isWin ? 'text-[#43a047]' : 'text-[#e53935]'}`}>
                  {isPrivacyMode ? '??????' : `${isWin ? '+' : ''}${trade.pnl.toLocaleString()}`}
                  <div className="w-8 h-8 rounded-full bg-[#fbc02d] border-2 border-[#f57f17] flex items-center justify-center text-[#f57f17] font-black text-xs shadow-sm italic">B</div>
                </div>
                <div className="w-full flex gap-3 mt-6">
                   <div className="flex-1 bg-[#fffde7] p-3 rounded-2xl border-2 border-[#8d6e63]/20 flex flex-col items-center">
                      <span className="text-[8px] font-black text-[#8d6e63] mb-1">EFFICIENCY</span>
                      <div className="text-xl font-black text-[#5d4037]">{trade.rrRatio}R</div>
                   </div>
                   <div className="flex-1 bg-[#fffde7] p-3 rounded-2xl border-2 border-[#8d6e63]/20 flex flex-col items-center">
                      <span className="text-[8px] font-black text-[#8d6e63] mb-1">SESSION</span>
                      <div className="text-lg font-black text-[#5d4037] truncate uppercase w-full text-center">{trade.session || 'Island'}</div>
                   </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex justify-between items-end">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#8d6e63] rounded-2xl flex items-center justify-center shadow-lg transform -rotate-3 border-2 border-white">
                <Trees size={24} className="text-white" />
              </div>
              <div>
                 <p className="text-[#5d4037] font-black text-sm leading-none uppercase">TraderLife</p>
                 <p className="text-[#fff9c4] text-[8px] font-bold tracking-[0.3em] uppercase mt-1">Nook's Approved</p>
              </div>
            </div>
            <div className="relative px-4 py-2 bg-[#fef9e7] border-2 border-[#8d6e63] rounded-xl flex flex-col items-center shadow-sm">
              <span className="text-[#8d6e63] text-[10px] font-black mono">{new Date(trade.date).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/95 backdrop-blur-3xl animate-in fade-in duration-500 overflow-y-auto py-8">
      <div className="w-full max-w-xl flex flex-col items-center gap-6 p-4 my-auto">
        <div className="relative w-full max-w-[380px] group transition-all duration-500 origin-center scale-[0.85] sm:scale-100">
          <div ref={cardRef} className="aspect-[4/5] w-full bg-slate-900 rounded-[2.5rem] overflow-hidden relative shadow-[0_100px_120px_-30px_rgba(0,0,0,0.9)] border border-white/5 flex flex-col">
            {selectedStyle === 'crystal' && renderCrystal()}
            {selectedStyle === 'noir' && renderNoir()}
            {selectedStyle === 'luxury' && renderLuxury()}
            {selectedStyle === 'animal' && renderAnimal()}
          </div>
          <button onClick={onClose} className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/30 hover:text-white transition-all hover:rotate-90 border border-white/10"><X size={20} /></button>
          {showSuccess && (
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-3 rounded-full flex items-center gap-2 shadow-2xl animate-in fade-in slide-in-from-top-4 z-[210]">
              <CheckCircle2 size={16} /><span className="text-xs font-black uppercase tracking-widest">Saved to Gallery</span>
            </div>
          )}
        </div>

        <div className="w-full max-w-[450px] space-y-4">
          {/* Style Selector */}
          <div className="flex gap-3 justify-center">
            {[
              { id: 'crystal', name: '絢彩', icon: <Sparkles size={32} /> },
              { id: 'noir', name: '黑金', icon: <Zap size={32} /> },
              { id: 'luxury', name: '奢華', icon: <Award size={32} /> },
              { id: 'animal', name: '動物', icon: <Leaf size={32} /> }
            ].map((s) => (
              <button 
                key={s.id} 
                onClick={() => setSelectedStyle(s.id as SnapshotStyle)} 
                className={`flex flex-col items-center justify-center gap-2 w-20 h-20 rounded-[2rem] transition-all border-2 ${selectedStyle === s.id ? 'bg-white border-white scale-110 shadow-[0_0_30px_rgba(255,255,255,0.2)]' : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10'}`}
              >
                <div className={selectedStyle === s.id ? 'text-slate-950' : 'text-white/60'}>
                  {s.icon}
                </div>
                <span className={`text-[9px] font-black uppercase tracking-widest ${selectedStyle === s.id ? 'text-slate-950' : 'text-white/30'}`}>{s.name}</span>
              </button>
            ))}
          </div>

          {/* Share Actions Area */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <div className="h-px flex-1 bg-white/10"></div>
              <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.3em]">Quick Share</span>
              <div className="h-px flex-1 bg-white/10"></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => handleSocialShare('line')}
                className="flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#06C755] hover:bg-[#05a647] text-white font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-[#06C755]/20"
              >
                <MessageCircle size={16} fill="white" /> LINE
              </button>
              <button 
                onClick={() => handleSocialShare('instagram')}
                className="flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-white font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-purple-500/20"
              >
                <Instagram size={16} /> Instagram
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => setIsPrivacyMode(!isPrivacyMode)} className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-3xl border transition-all ${isPrivacyMode ? 'bg-blue-600 border-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'bg-white/5 border-white/10 text-white/50'}`}>
                <ShieldCheck size={16} /><span className="text-[10px] font-black uppercase tracking-widest">Privacy</span>
              </button>
              <button 
                onClick={handleDownload} 
                disabled={isProcessing} 
                className="flex-[2] flex items-center justify-center gap-3 py-4 rounded-3xl bg-white text-slate-950 font-black text-[10px] uppercase tracking-[0.2em] transition-all hover:bg-emerald-400 active:scale-95 disabled:opacity-50"
              >
                {isProcessing ? <div className="w-4 h-4 border-2 border-slate-900/20 border-t-slate-900 rounded-full animate-spin"></div> : <><Download size={16} strokeWidth={3} />Export 4K PNG</>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShareTradeModal;
