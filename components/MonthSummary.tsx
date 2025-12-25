
import React, { useMemo } from 'react';
import { Trade, MonthStats } from '../types';
import { TrendingUp, Target, Percent, BarChart3, Activity } from 'lucide-react';

interface MonthSummaryProps {
  trades: Trade[];
  currentDate: Date;
  isPrivacyActive: boolean;
}

const MonthSummary: React.FC<MonthSummaryProps> = ({ trades, currentDate, isPrivacyActive }) => {
  const stats = useMemo((): MonthStats => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    
    const monthTrades = trades.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === month && d.getFullYear() === year;
    });

    if (monthTrades.length === 0) return { totalPnl: 0, winRate: 0, tradeCount: 0, profitFactor: 0, avgRr: 0 };

    const wins = monthTrades.filter(t => t.pnl > 0);
    const losses = monthTrades.filter(t => t.pnl < 0);
    
    const totalWins = wins.reduce((sum, t) => sum + t.pnl, 0);
    const totalLosses = Math.abs(losses.reduce((sum, t) => sum + t.pnl, 0));
    
    return {
      totalPnl: monthTrades.reduce((sum, t) => sum + t.pnl, 0),
      winRate: (wins.length / monthTrades.length) * 100,
      tradeCount: monthTrades.length,
      profitFactor: totalLosses === 0 ? (totalWins > 0 ? 10 : 0) : totalWins / totalLosses,
      avgRr: monthTrades.reduce((sum, t) => sum + t.rrRatio, 0) / monthTrades.length
    };
  }, [trades, currentDate]);

  const formatCurrency = (val: number) => {
    if (isPrivacyActive) return '••••';
    return `${val >= 0 ? '+' : ''}$${Math.abs(val).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
      <SummaryCard 
        label="本月損益" 
        value={formatCurrency(stats.totalPnl)} 
        icon={<TrendingUp size={14} />} 
        color={stats.totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}
        bgColor={stats.totalPnl >= 0 ? 'bg-emerald-50' : 'bg-rose-50'}
      />
      <SummaryCard 
        label="本月勝率" 
        value={`${stats.winRate.toFixed(1)}%`} 
        icon={<Percent size={14} />} 
        color="text-blue-600"
        bgColor="bg-blue-50"
      />
      <SummaryCard 
        label="交易筆數" 
        value={stats.tradeCount} 
        icon={<BarChart3 size={14} />} 
        color="text-slate-600"
        bgColor="bg-slate-50"
      />
      <SummaryCard 
        label="獲利因子" 
        value={stats.profitFactor.toFixed(2)} 
        icon={<Target size={14} />} 
        color="text-amber-600"
        bgColor="bg-amber-50"
      />
      <SummaryCard 
        label="平均 R/R" 
        value={`${stats.avgRr.toFixed(1)}R`} 
        icon={<Activity size={14} />} 
        color="text-indigo-600"
        bgColor="bg-indigo-50"
        className="hidden md:flex"
      />
    </div>
  );
};

const SummaryCard: React.FC<{ 
  label: string; 
  value: string | number; 
  icon: React.ReactNode; 
  color: string; 
  bgColor: string;
  className?: string;
}> = ({ label, value, icon, color, bgColor, className }) => (
  <div className={`glass-card rounded-2xl p-3 flex flex-col gap-1 shadow-sm border border-white/50 ${className}`}>
    <div className="flex items-center gap-2">
      <div className={`p-1.5 rounded-lg ${bgColor} ${color}`}>{icon}</div>
      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
    </div>
    <div className={`text-base font-black mono leading-none mt-1 ${color}`}>{value}</div>
  </div>
);

export default MonthSummary;
