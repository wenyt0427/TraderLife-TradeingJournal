
import React, { useMemo } from 'react';
import { Trade } from '../types';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Target, Zap, Hash, Percent, Award } from 'lucide-react';

interface AnalyticsViewProps {
  trades: Trade[];
}

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ trades }) => {
  const equityCurve = useMemo(() => {
    let cumulative = 0;
    return trades
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(t => {
        cumulative += t.pnl;
        return {
          date: new Date(t.date).toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' }),
          equity: cumulative,
        };
      });
  }, [trades]);

  const stats = useMemo(() => {
    const totalTrades = trades.length;
    const wins = trades.filter(t => t.pnl > 0);
    const losses = trades.filter(t => t.pnl <= 0);
    const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0;
    const totalPnl = trades.reduce((acc, curr) => acc + curr.pnl, 0);
    const avgWin = wins.length > 0 ? wins.reduce((acc, curr) => acc + curr.pnl, 0) / wins.length : 0;
    const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((acc, curr) => acc + curr.pnl, 0) / losses.length) : 0;
    const profitFactor = avgLoss > 0 ? (wins.length * avgWin) / (losses.length * avgLoss) : totalPnl > 0 ? 10 : 0;
    return { totalTrades, winRate, totalPnl, avgWin, avgLoss, profitFactor };
  }, [trades]);

  if (trades.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-blue-900/10">
        <Zap size={48} className="mb-4" /><p className="text-base font-black uppercase tracking-widest">Waiting for Data</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard icon={<Percent className="text-blue-500" />} label="勝率" value={`${stats.winRate.toFixed(1)}%`} />
        <StatCard icon={<Hash className="text-blue-900/40" />} label="筆數" value={stats.totalTrades} />
        <StatCard icon={<TrendingUp className="text-emerald-500" />} label="均獲利" value={`+$${stats.avgWin.toFixed(0)}`} />
        <StatCard icon={<TrendingDown className="text-rose-500" />} label="均虧損" value={`-$${stats.avgLoss.toFixed(0)}`} />
        <StatCard icon={<Target className="text-amber-500" />} label="PF" value={stats.profitFactor.toFixed(2)} />
        <StatCard icon={<Award className="text-blue-600" />} label="淨盈虧" value={`$${stats.totalPnl.toFixed(0)}`} highlight />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-[1.5rem] p-5 shadow-lg shadow-slate-200/20">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-1.5"><TrendingUp size={12} className="text-blue-500" />EQUITY LINE</h3>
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
                <XAxis dataKey="date" stroke="#1e3a8a" opacity={0.3} fontSize={8} axisLine={false} tickLine={false} />
                <YAxis stroke="#1e3a8a" opacity={0.3} fontSize={8} axisLine={false} tickLine={false} tickFormatter={(val) => `$${val}`} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', border: 'none', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '10px' }} />
                <Area type="monotone" dataKey="equity" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorEquity)" dot={{ r: 3, fill: '#3b82f6', strokeWidth: 1.5, stroke: '#fff' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-[1.5rem] p-5 shadow-lg shadow-slate-200/20">
          <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-5">PNL DISTRIBUTION</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trades.map((t, idx) => ({ name: idx + 1, pnl: t.pnl }))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#1e3a8a" opacity={0.3} fontSize={8} axisLine={false} tickLine={false} />
                <YAxis stroke="#1e3a8a" opacity={0.3} fontSize={8} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', fontSize: '10px' }} />
                <Bar dataKey="pnl" radius={[4, 4, 4, 4]} barSize={12}>
                  {trades.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ icon: React.ReactNode; label: string; value: string | number; highlight?: boolean }> = ({ icon, label, value, highlight }) => (
  <div className={`p-4 rounded-2xl border transition-all ${highlight ? 'bg-blue-600 text-white border-transparent' : 'bg-white border-slate-100 shadow-sm'}`}>
    <div className="flex items-center gap-2 mb-2">
      <div className={`p-1.5 rounded-lg ${highlight ? 'bg-white/10' : 'bg-slate-50'}`}>{icon}</div>
      <span className={`text-[8px] font-black uppercase tracking-widest ${highlight ? 'text-blue-100' : 'text-blue-900/60'}`}>{label}</span>
    </div>
    <div className={`text-base font-black mono tracking-tight ${highlight ? 'text-white' : 'text-slate-900'}`}>{value}</div>
  </div>
);

export default AnalyticsView;
