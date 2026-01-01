
import React, { useEffect, useState } from 'react';
import TraderLifeLogo from './Logo';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [stage, setStage] = useState(-1); // -1: Pure White, 0: Logo Fade In, 1: Text, 2: Out
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // 階段動畫定時器 - 優化時序以減少停滯感
    const startTimer = setTimeout(() => setStage(0), 50); 
    const timer1 = setTimeout(() => setStage(1), 600); // 縮短文字出現延遲
    
    const timer2 = setTimeout(() => {
      setStage(2);
      // 當動畫進入淡出階段後，立即觸發完成回調，確保視覺 100% 後立刻切換
      setTimeout(onFinish, 500); 
    }, 2500);

    // 進度條模擬 - 重新計算速率以在 2.5 秒時準確達到 100%
    // 2500ms / 25ms = 100 步，每步增加 1%
    const interval = setInterval(() => {
      setProgress(prev => (prev < 100 ? prev + 1 : 100));
    }, 25);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearInterval(interval);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-white transition-all duration-500 ease-in-out ${stage === 2 ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100'}`}>
      {/* 背景裝飾光暈 */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg aspect-square bg-blue-500/[0.03] blur-[120px] rounded-full"></div>
      
      <div className="relative flex flex-col items-center">
        {/* Logo 容器 */}
        <div className={`transition-all duration-1000 ease-out transform ${stage >= 0 ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}`}>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/10 blur-2xl rounded-full animate-pulse"></div>
            <div className="relative bg-white p-6 rounded-[2.5rem] shadow-xl border border-slate-50">
              <TraderLifeLogo size={100} />
            </div>
          </div>
        </div>

        {/* 文字內容 */}
        <div className={`mt-8 text-center transition-all duration-1000 delay-200 transform ${stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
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

      {/* 底部加載進度條 */}
      <div className={`absolute bottom-16 w-full max-w-[200px] transition-all duration-1000 delay-300 ${stage >= 1 ? 'opacity-100' : 'opacity-0'}`}>
        <div className="w-full h-1 bg-slate-50 rounded-full overflow-hidden mb-3">
          <div 
            className="h-full bg-blue-600 transition-all duration-100 ease-linear rounded-full" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest animate-pulse">
            {progress < 100 ? 'Initializing Trading Node' : 'Ready'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
