import React, { useMemo, useState } from 'react';
import { Trade, UserSettings } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Target, Zap, Hash, Percent, Award, Calendar, ChevronDown, Filter } from 'lucide-react';
import { translations } from '../translations';

interface AnalyticsViewProps {
  trades: Trade[];
  isPrivacyActive?: boolean;
  settings?: UserSettings;
}

type DateFilterType = 'ALL' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_YEAR' | 'CUSTOM';

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ trades, isPrivacyActive, settings }) => {
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [filterType, setFilterType] = useState<DateFilterType>('ALL');
  const [customRange, setCustomRange] = useState({ start: '', end: '' });

  const lang = settings?.language || 'zh-TW';
  const t = translations[lang] || translations['zh-TW'];

  const filteredTrades = useMemo(() => {
    const now = new Date();
    
    return trades.filter(trade => {
      const tradeDate = new Date(trade.date);
      
      switch (filterType) {
        case 'THIS_WEEK': {
          const startOfWeek = new Date(now);
          const day = now.getDay();
          const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
          startOfWeek.setDate(diff);
          startOfWeek.setHours(0, 0, 0, 0);
          return tradeDate >= startOfWeek;
        }
        case 'THIS_MONTH': {
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          return tradeDate >= startOfMonth;
        }
        case 'THIS_YEAR': {
          const startOfYear = new Date(now.getFullYear(), 0, 1);
          return tradeDate >= startOfYear;
        }
        case 'CUSTOM': {
          const start = customRange.start ? new Date(customRange.start) : null;
          const end = customRange.end ? new Date(customRange.end) : null;
          if (end) end.setHours(23, 59, 59, 999);
          
          if (start && end) return tradeDate >= start && tradeDate <= end;
          if (start) return tradeDate >= start;
          if (end) return tradeDate <= end;
          return true;
        }
        default:
          return true;
      }
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [trades, filterType, customRange]);

  const equityCurve = useMemo(() => {
    let cumulative = 0;
    return filteredTrades.map(trade => {
      cumulative += trade.pnl;
      return {
        date: new Date(trade.date).toLocaleDateString(lang, { month: 'short', day: 'numeric' }),
        equity: cumulative,
      };
    });
  }, [filteredTrades, lang]);

  const stats = useMemo(() => {
    const totalTrades = filteredTrades.length;
    const wins = filteredTrades.filter(t => t.pnl > 0);
    const losses = filteredTrades.filter(t => t.pnl <= 0);
    const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0;
    const totalPnl = filteredTrades.reduce((acc, curr) => acc + curr.pnl, 0);
    const avgWin = wins.length > 0 ? wins.reduce((acc, curr) => acc + curr.pnl, 0) / wins.length : 0;
    const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((acc, curr) => acc + curr.pnl, 0) / losses.length) : 0;
    const profitFactor = avgLoss > 0 ? (wins.length * avgWin) / (losses.length * avgLoss) : totalPnl > 0 ? 10 : 0;
    return { totalTrades, winRate, totalPnl, avgWin, avgLoss, profitFactor };
  }, [filteredTrades]);

  const formatCurrency = (val: number) => {
    if (isPrivacyActive) return '••••';
    return `${val >= 0 ? '+' : ''}$${Math.abs(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  const currentFilterLabel = useMemo(() => {
    const labels: Record<DateFilterType, string> = {
      'ALL': t.all,
      'THIS_WEEK': t.thisWeek,
      'THIS_MONTH': t.thisMonth,
      'THIS_YEAR': t.thisYear,
      'CUSTOM': t.customRange
    };
    return labels[filterType];
  }, [filterType, t]);

  if (trades.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-blue-900/40">
        <Zap size={48} className="mb-4" />
        <p className="text-base font-black uppercase tracking-widest">{t.waitData}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-24">
      <div className="glass-card rounded-[1.25rem] shadow-sm border border-slate-100 overflow-hidden">
        <button 
          onClick={() => setIsFilterExpanded(!isFilterExpanded)}
          className="w-full flex items-center justify-between p-3 hover:bg-slate-50/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-500">
              <Filter size={12} />
            </div>
            <div className="text-left">
              <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest block">{t.dataPeriod} (PERIOD)</span>
              <span className="text-[8px] font-black text-blue-900/70 uppercase tracking-widest">{currentFilterLabel}</span>
            </div>
          </div>
          <ChevronDown size={14} className={`text-blue-900/50 transition-transform duration-300 ${isFilterExpanded ? 'rotate-180' : ''}`} />
        </button>
        
        <div className={`transition-all duration-300 ease-in-out ${isFilterExpanded ? 'max-h-[500px] opacity-100 p-3 pt-0' : 'max-h-0 opacity-0 pointer-events-none'}`}>
          <div className="h-px bg-slate-50 mb-3 w-full"></div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {[
              { id: 'ALL', label: t.all },
              { id: 'THIS_WEEK', label: t.thisWeek },
              { id: 'THIS_MONTH', label: t.thisMonth },
              { id: 'THIS_YEAR', label: t.thisYear },
              { id: 'CUSTOM', label: t.customRange },
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setFilterType(btn.id as DateFilterType)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all border uppercase tracking-wider ${
                  filterType === btn.id 
                  ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-100' 
                  : 'bg-white border-slate-100 text-blue-900/70 hover:border-blue-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {filterType === 'CUSTOM' && (
            <div className="flex items-center gap-2 px-1 animate-in slide-in-from-top-2 duration-300">
              <div className="flex-1 space-y-1">
                <label className="text-[8px] font-black text-blue-900/50 uppercase ml-1">{t.start.toUpperCase()}</label>
                <input 
                  type="date" 
                  value={customRange.start} 
                  onChange={(e) => setCustomRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-100 rounded-lg py-1.5 px-2 text-[10px] font-black text-slate-900 focus:outline-none mono"
                />
              </div>
              <div className="mt-4 text-blue-900/50 font-black">/</div>
              <div className="flex-1 space-y-1">
                <label className="text-[8px] font-black text-blue-900/50 uppercase ml-1">{t.end.toUpperCase()}</label>
                <input 
                  type="date" 
                  value={customRange.end} 
                  onChange={(e) => setCustomRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-100 rounded-lg py-1.5 px-2 text-[10px] font-black text-slate-900 focus:outline-none mono"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        <StatCard icon={<Percent className="text-blue-500" />} label={t.winRate} value={`${stats.winRate.toFixed(1)}%`} />
        <StatCard icon={<Hash className="text-blue-900/70" />} label={t.tradeCount} value={stats.totalTrades} />
        <StatCard icon={<TrendingUp className="text-emerald-500" />} label={t.avgWin} value={`+$${stats.avgWin.toFixed(0)}`} />
        <StatCard icon={<TrendingDown className="text-rose-500" />} label={t.avgLoss} value={`-$${stats.avgLoss.toFixed(0)}`} />
        <StatCard icon={<Target className="text-amber-500" />} label={t.profitFactor} value={stats.profitFactor.toFixed(2)} />
        <StatCard icon={<Award className="text-blue-600" />} label={t.netPnl} value={formatCurrency(stats.totalPnl)} />
      </div>

      {filteredTrades.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="glass-card rounded-[1.25rem] p-4 shadow-lg shadow-slate-200/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                <TrendingUp size={14} className="text-blue-500" />
                {t.equityCurve} (EQUITY LINE)
              </h3>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={equityCurve}>
                  <defs>
                    <linearGradient id="colorEquity" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#1e3a8a" opacity={0.8} fontSize={10} axisLine={false} tickLine={false} dy={10} />
                  <YAxis stroke="#1e3a8a" opacity={0.8} fontSize={10} axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} dx={-5} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '10px' }} />
                  <Area type="monotone" dataKey="equity" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorEquity)" dot={{ r: 3, fill: '#3b82f6', strokeWidth: 1.5, stroke: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-[1.25rem] p-4 shadow-lg shadow-slate-200/20">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
              <BarChart2 size={14} className="text-blue-500" />
              {t.pnlDistribution} (PNL DISTRIBUTION)
            </h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredTrades.map((trade, idx) => ({ name: idx + 1, pnl: trade.pnl }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#1e3a8a" opacity={0.8} fontSize={10} axisLine={false} tickLine={false} dy={10} />
                  <YAxis stroke="#1e3a8a" opacity={0.8} fontSize={10} axisLine={false} tickLine={false} dx={-5} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', fontSize: '10px' }} />
                  <Bar dataKey="pnl" radius={[4, 4, 4, 4]} barSize={12}>
                    {filteredTrades.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="py-20 bg-slate-50 border border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center text-blue-900/60">
          <Calendar size={32} strokeWidth={1.5} className="mb-2" />
          <span className="text-[10px] font-black uppercase tracking-widest">{t.noTradesInRange}</span>
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number; highlight?: boolean }> = ({ icon, label, value, highlight }) => (
  <div className={`p-4 rounded-[1.25rem] border transition-all ${highlight ? 'bg-blue-600 text-white border-transparent shadow-xl shadow-blue-200' : 'bg-white border-slate-100 shadow-sm'}`}>
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-lg ${highlight ? 'bg-white/10' : 'bg-slate-50'}`}>{icon}</div>
      <span className={`text-[9px] font-black uppercase tracking-widest ${highlight ? 'text-blue-100' : 'text-blue-900/80'}`}>{label}</span>
    </div>
    <div className={`text-lg font-black mono tracking-tight ${highlight ? 'text-white' : 'text-slate-900'}`}>{value}</div>
  </div>
);

const BarChart2 = ({ size, className }: { size: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

export default AnalyticsView;