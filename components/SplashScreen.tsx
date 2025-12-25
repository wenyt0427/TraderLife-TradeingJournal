
import React, { useEffect, useState } from 'react';
import TraderLifeLogo from './Logo';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [stage, setStage] = useState(0); // 0: Logo, 1: Text, 2: Out
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 階段動畫定時器
    const timer1 = setTimeout(() => setStage(1), 800);
    const timer2 = setTimeout(() => {
      setStage(2);
      setTimeout(onFinish, 800); // 等待淡出動畫結束
    }, 2800);

    // 進度條模擬
    const interval = setInterval(() => {
      setProgress(prev => (prev < 100 ? prev + 2 : 100));
    }, 40);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearInterval(interval);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-[#f8fafc] transition-all duration-700 ease-in-out ${stage === 2 ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100'}`}>
      {/* 背景裝飾光暈 */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg aspect-square bg-blue-500/5 blur-[120px] rounded-full"></div>
      
      <div className="relative flex flex-col items-center">
        {/* Logo 容器 */}
        <div className={`transition-all duration-1000 ease-out transform ${stage >= 0 ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 blur-2xl rounded-full animate-pulse"></div>
            <div className="relative bg-white p-6 rounded-[2.5rem] shadow-2xl border border-slate-100">
              <TraderLifeLogo size={100} />
            </div>
          </div>
        </div>

        {/* 文字內容 */}
        <div className={`mt-8 text-center transition-all duration-1000 delay-300 transform ${stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mb-1">
            Trader<span className="text-blue-600">Life</span>
          </h1>
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-4 bg-blue-200"></span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em]">Smart Journal Engine</span>
            <span className="h-px w-4 bg-blue-200"></span>
          </div>
        </div>
      </div>

      {/* 底部加載進度條與副標題 */}
      <div className={`absolute bottom-16 w-full max-w-[200px] transition-all duration-1000 delay-500 ${stage >= 1 ? 'opacity-100' : 'opacity-0'}`}>
        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden mb-3">
          <div 
            className="h-full bg-blue-600 transition-all duration-100 ease-linear rounded-full" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest animate-pulse">Initialize Trading Node</span>
          <div className="flex items-center gap-1.5 mt-2">
            <div className="w-1 h-1 bg-blue-500 rounded-full"></div>
            <span className="text-[7px] font-black text-blue-900/40 uppercase tracking-[0.2em]">Official Ecosystem v2.5</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
