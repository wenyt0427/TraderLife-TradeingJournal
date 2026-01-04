
import React, { useState, useMemo } from 'react';
import { Trade, UserSettings, Strategy } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight, Target, Zap, TrendingUp, BarChart3, AlertTriangle, ShieldCheck, Activity, Award } from 'lucide-react';
import { translations } from '../translations';

interface StrategyAnalyticsViewProps {
  trades: Trade[];
  strategies: Strategy[];
  settings: UserSettings;
}

const StrategyAnalyticsView: React.FC<StrategyAnalyticsViewProps> = ({ trades, strategies, settings }) => {
  const [activeStrategyIndex, setActiveStrategyIndex] = useState(0);
  const t = useMemo(() => translations[settings.language] || translations['zh-TW'], [settings.language]);

  const currentStrategy = useMemo(() => {
    return strategies.length > 0 ? strategies[activeStrategyIndex] : null;
  }, [strategies, activeStrategyIndex]);

  // 過濾該策略的所有交易紀錄
  const strategyTrades = useMemo(() => {
    if (!currentStrategy) return [];
    return trades
      .filter(t => t.mode === 'STRATEGY' && t.strategy === currentStrategy.name && t.status === 'CLOSED')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [trades, currentStrategy]);

  // 計算數據
  const stats = useMemo(() => {
    if (strategyTrades.length === 0) return { expectancy: 0, winRate: 0, totalR: 0, avgR: 0, profitFactor: 0, status: 'IDLE', totalTrades: 0 };

    const totalTrades = strategyTrades.length;
    const wins = strategyTrades.filter(t => t.rrRatio > 0);
    const losses = strategyTrades.filter(t => t.rrRatio <= 0);

    const totalWinR = wins.reduce((sum, t) => sum + t.rrRatio, 0);
    const totalLossR = Math.abs(losses.reduce((sum, t) => sum + t.rrRatio, 0));
    const totalR = strategyTrades.reduce((sum, t) => sum + t.rrRatio, 0);
    
    const winRate = (wins.length / totalTrades) * 100;
    const avgWinR = wins.length > 0 ? totalWinR / wins.length : 0;
    const avgLossR = losses.length > 0 ? totalLossR / losses.length : 0;
    
    // 期望值 (Expectancy) = (勝率 * 平均獲利R) - (敗率 * 平均虧損R)
    const expectancy = (winRate / 100 * avgWinR) - ((1 - winRate / 100) * avgLossR);
    const avgR = totalR / totalTrades;
    const profitFactor = totalLossR === 0 ? (totalWinR > 0 ? 10 : 0) : totalWinR / totalLossR;

    let status = 'STABLE';
    if (expectancy > 0.5) status = 'STRONG';
    else if (expectancy < 0) status = 'WARNING';

    return { expectancy, winRate, totalR, avgR, profitFactor, status, totalTrades };
  }, [strategyTrades]);

  // R 曲線數據
  const rCurveData = useMemo(() => {
    let cumulative = 0;
    return strategyTrades.map((trade, idx) => {
      cumulative += trade.rrRatio;
      return {
        index: idx + 1,
        date: new Date(trade.date).toLocaleDateString(settings.language, { month: 'short', day: 'numeric' }),
        r: parseFloat(cumulative.toFixed(2)),
      };
    });
  }, [strategyTrades, settings.language]);

  const nextStrategy = () => setActiveStrategyIndex(prev => (prev + 1) % strategies.length);
  const prevStrategy = () => setActiveStrategyIndex(prev => (prev - 1 + strategies.length) % strategies.length);

  if (strategies.length === 0) {
    return (
      <div className="py-12 text-center bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
        <AlertTriangle className="mx-auto text-slate-300 mb-2" size={24} />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.noStrategies}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 pb-20 animate-in fade-in duration-500">
      {/* 策略切換橫幅 (Banner) */}
      <div className="px-1">
        <div className="bg-emerald-50/50 rounded-[1.2rem] p-2.5 shadow-xl border border-emerald-100 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-200/20 blur-3xl rounded-full -mr-8 -mt-8"></div>
          <div className="relative z-10 flex items-center justify-between">
            <button onClick={prevStrategy} className="p-1.5 bg-white border border-emerald-100 text-emerald-600 hover:bg-emerald-50 rounded-full transition-all active:scale-90 shadow-sm"><ChevronLeft size={16} /></button>
            <div className="text-center flex flex-col items-center gap-0 mx-2 min-w-0">
              <span className="text-[6px] font-black text-emerald-600/60 uppercase tracking-[0.4em] mb-0.5">{t.statisticalAnalysis}</span>
              <h3 className="text-base font-black text-emerald-950 tracking-tighter uppercase truncate w-full leading-tight">{currentStrategy?.name}</h3>
              <div className="flex items-center gap-1 mt-0.5">
                 <div className="px-1 py-0.5 bg-emerald-600 text-white rounded-md text-[6px] font-black uppercase tracking-widest shadow-sm">{t.rankMode}</div>
                 <div className="w-0.5 h-0.5 bg-emerald-200 rounded-full"></div>
                 <span className="text-[6px] font-black text-emerald-600/40 uppercase tracking-widest mono">{activeStrategyIndex + 1} / {strategies.length}</span>
              </div>
            </div>
            <button onClick={nextStrategy} className="p-1.5 bg-white border border-emerald-100 text-emerald-600 hover:bg-emerald-50 rounded-full transition-all active:scale-90 shadow-sm"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>

      {/* 期望值大卡片 */}
      <div className="relative overflow-hidden bg-white rounded-[1.5rem] border border-slate-100 shadow-xl p-4 flex flex-col items-center text-center gap-2">
        {stats.status === 'STRONG' && <div className="absolute inset-0 bg-emerald-500/[0.03] animate-pulse"></div>}
        <div className={`p-2.5 rounded-2xl ${stats.status === 'STRONG' ? 'bg-emerald-50 text-emerald-600' : stats.status === 'WARNING' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
          <Target size={24} />
        </div>
        <div>
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em] block mb-0.5">{t.strategyExpectancy}</span>
          <div className={`text-4xl font-black tracking-tighter mono ${stats.expectancy >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {stats.expectancy >= 0 ? '+' : ''}{stats.expectancy.toFixed(2)}<span className="text-lg ml-0.5">R</span>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 border ${
          stats.status === 'STRONG' ? 'bg-emerald-500 text-white border-emerald-400' : 
          stats.status === 'WARNING' ? 'bg-rose-500 text-white border-rose-400' : 
          'bg-blue-500 text-white border-blue-400'
        }`}>
          {stats.status === 'STRONG' ? <><Award size={10}/> {t.highProbabilityEdge}</> : 
           stats.status === 'WARNING' ? <><AlertTriangle size={10}/> {t.optimizationRequired}</> : 
           <><ShieldCheck size={10}/> {t.stablePerformance}</>}
        </div>
      </div>

      {/* 指標網格 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <MiniStatCard icon={<TrendingUp size={12}/>} label={t.totalR} value={`${stats.totalR.toFixed(1)}R`} color="emerald" />
        <MiniStatCard icon={<Activity size={12}/>} label={t.winRate} value={`${stats.winRate.toFixed(1)}%`} color="blue" />
        <MiniStatCard icon={<Zap size={12}/>} label={t.avgR} value={`${stats.avgR.toFixed(2)}R`} color="indigo" />
        <MiniStatCard icon={<Award size={12}/>} label={t.profitFactor} value={stats.profitFactor.toFixed(2)} color="amber" />
      </div>

      {/* R 曲線圖表 */}
      <div className="bg-white rounded-[1.5rem] border border-slate-100 p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <div className="w-1 h-3.5 bg-emerald-500 rounded-full"></div>
            <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{t.rCurveTitle}</h3>
          </div>
          <span className="text-[8px] font-black text-slate-400 uppercase mono">{stats.totalTrades} {t.tradesSettled}</span>
        </div>
        
        {strategyTrades.length > 0 ? (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={rCurveData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorR" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="index" stroke="#94a3b8" fontSize={9} axisLine={false} tickLine={false} dy={5} />
                <YAxis stroke="#94a3b8" fontSize={9} axisLine={false} tickLine={false} tickFormatter={(val) => `${val}R`} dx={-5} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.98)', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', fontSize: '9px' }}
                  itemStyle={{ fontWeight: '900', color: '#064e3b' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="r" 
                  stroke="#10b981" 
                  strokeWidth={3} 
                  fillOpacity={1} 
                  fill="url(#colorR)" 
                  dot={{ r: 3, fill: '#10b981', strokeWidth: 1.5, stroke: '#fff' }}
                  activeDot={{ r: 5, shadowBlur: 10, shadowColor: 'rgba(16, 185, 129, 0.5)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[180px] flex flex-col items-center justify-center text-slate-300 gap-1.5">
            <BarChart3 size={32} strokeWidth={1} />
            <p className="text-[9px] font-black uppercase tracking-widest">{t.insufficientData}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const MiniStatCard = ({ icon, label, value, color }: any) => {
  const colors: any = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600'
  };
  return (
    <div className="bg-white border border-slate-100 rounded-[1rem] p-3 shadow-sm">
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${colors[color]}`}>{icon}</div>
      <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest block mb-0.5">{label}</span>
      <span className="text-sm font-black text-slate-900 mono leading-none">{value}</span>
    </div>
  );
};

export default StrategyAnalyticsView;
