
import React, { useEffect, useState, useRef } from 'react';
import TraderLifeLogo from './Logo';

interface SplashScreenProps {
  onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [stage, setStage] = useState(-1); // -1: Initial, 0: Logo In, 1: Text In, 2: Fade Out
  const [progress, setProgress] = useState(0);
  const finishTriggered = useRef(false);

  useEffect(() => {
    // 循序漸進地推進動畫階段
    const stage0 = setTimeout(() => setStage(0), 100);
    const stage1 = setTimeout(() => setStage(1), 800);
    
    // 確保 2.5 秒後一定會執行淡出
    const stage2 = setTimeout(() => {
      setStage(2);
      const finalFinish = setTimeout(() => {
        if (!finishTriggered.current) {
          finishTriggered.current = true;
          onFinish();
        }
      }, 600);
      return () => clearTimeout(finalFinish);
    }, 2800);

    // 進度條模擬 - 稍微平滑化
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        // 前期快，後期慢
        const increment = prev < 80 ? 3 : 1;
        return prev + increment;
      });
    }, 30);

    return () => {
      clearTimeout(stage0);
      clearTimeout(stage1);
      clearTimeout(stage2);
      clearInterval(interval);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-white transition-all duration-700 ease-in-out ${stage === 2 ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100'}`}>
      {/* 背景裝飾光暈 */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg aspect-square bg-blue-500/[0.04] blur-[120px] rounded-full"></div>
      
      <div className="relative flex flex-col items-center">
        {/* Logo 容器 */}
        <div className={`transition-all duration-800 cubic-bezier(0.34, 1.56, 0.64, 1) transform ${stage >= 0 ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}>
          <div className="relative">
            <div className={`absolute inset-0 bg-blue-500/10 blur-3xl rounded-full transition-opacity duration-1000 ${stage >= 1 ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
            <div className="relative bg-white p-6 rounded-[2.5rem] shadow-2xl shadow-blue-900/5 border border-slate-50">
              <TraderLifeLogo size={90} />
            </div>
          </div>
        </div>

        {/* 文字內容 */}
        <div className={`mt-10 text-center transition-all duration-800 transform ${stage >= 1 ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'}`}>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase mb-2">
            Trader<span className="text-blue-600">Life</span>
          </h1>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] w-5 bg-gradient-to-r from-transparent to-blue-200"></span>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.4em]">Smart Journal Engine</span>
            <span className="h-[1px] w-5 bg-gradient-to-l from-transparent to-blue-200"></span>
          </div>
        </div>
      </div>

      {/* 底部加載進度條 */}
      <div className={`absolute bottom-20 w-full max-w-[180px] transition-all duration-1000 ${stage >= 1 ? 'opacity-100' : 'opacity-0'}`}>
        <div className="w-full h-[3px] bg-slate-100 rounded-full overflow-hidden mb-4">
          <div 
            className="h-full bg-blue-600 transition-all duration-300 ease-out rounded-full shadow-[0_0_8px_rgba(37,99,235,0.4)]" 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] animate-pulse">Initializing Terminal</span>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
