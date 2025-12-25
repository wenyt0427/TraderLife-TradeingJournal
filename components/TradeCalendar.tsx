
import React, { useMemo, useState } from 'react';
import { Trade, DayStats, UserSettings, CalendarLayout } from '../types';
import { ChevronLeft, ChevronRight, LayoutGrid, List, ChevronDown, Filter, X } from 'lucide-react';

interface TradeCalendarProps {
  trades: Trade[];
  currentDate: Date;
  selectedDate: string | null;
  onDateChange: (date: Date) => void;
  onSelectDay: (dateKey: string | null) => void;
  onSelectTrade?: (trade: Trade) => void;
  settings?: UserSettings;
  isPrivacyActive?: boolean;
}

const TradeCalendar: React.FC<TradeCalendarProps> = ({ trades, currentDate, selectedDate, onDateChange, onSelectDay, onSelectTrade, settings, isPrivacyActive }) => {
  const [layoutMode, setLayoutMode] = useState<CalendarLayout>('GRID');
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  
  const years = useMemo(() => {
    const endYear = new Date().getFullYear() + 1;
    const startYear = 2020;
    const arr = [];
    for (let i = endYear; i >= startYear; i--) arr.push(i);
    return arr;
  }, []);

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return new Date(year, month + 1, 0).getDate();
  }, [currentDate]);

  const firstDayOfMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    return new Date(year, month, 1).getDay();
  }, [currentDate]);

  const availableTags = useMemo(() => {
    const tags = new Set<string>(settings?.frequentTags || []);
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    
    trades.forEach(t => {
      const d = new Date(t.date);
      if (d.getMonth() === month && d.getFullYear() === year) {
        t.tags?.forEach(tag => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [trades, currentDate, settings?.frequentTags]);

  const statsByDay = useMemo(() => {
    const stats: Record<string, DayStats> = {};
    trades.forEach(trade => {
      if (activeTagFilter && !trade.tags?.includes(activeTagFilter)) return;

      const d = new Date(trade.date);
      const dateKey = d.toDateString();
      if (!stats[dateKey]) {
        stats[dateKey] = { date: dateKey, totalPnl: 0, totalRr: 0, tradeCount: 0, symbols: new Set() };
      }
      stats[dateKey].totalPnl += trade.pnl;
      stats[dateKey].totalRr += trade.rrRatio;
      stats[dateKey].tradeCount += 1;
      stats[dateKey].symbols.add(trade.symbol);
    });
    return stats;
  }, [trades, activeTagFilter]);

  const filteredStripTrades = useMemo(() => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    
    return trades
      .filter((t: Trade) => {
        const d = new Date(t.date);
        const matchesMonth = d.getMonth() === month && d.getFullYear() === year;
        const matchesTag = !activeTagFilter || t.tags?.includes(activeTagFilter);
        return matchesMonth && matchesTag;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trades, currentDate, activeTagFilter]);

  const formatPnl = (val: number) => {
    if (isPrivacyActive) return '••••';
    const absVal = Math.abs(val);
    const mode = settings?.pnlDisplayMode || 'ABBREVIATED';
    if (mode === 'EXACT') return absVal.toLocaleString(undefined, { maximumFractionDigits: 0 });
    if (absVal >= 1000) return `${(absVal / 1000).toFixed(1)}k`;
    return absVal.toFixed(0);
  };

  const prevMonth = () => onDateChange(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => onDateChange(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const renderGridView = () => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="min-h-[55px] opacity-0"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
      const dateKey = date.toDateString();
      const dayStats = statsByDay[dateKey];
      const isToday = new Date().toDateString() === dateKey;
      const isSelected = selectedDate === dateKey;

      let heatClass = 'bg-white hover:bg-slate-50';
      let pnlColor = 'text-blue-900/30';
      let rrBg = 'bg-slate-50 text-blue-900/40';
      let borderColor = 'border-slate-100';

      if (dayStats) {
        if (dayStats.totalPnl > 0) {
          heatClass = 'bg-emerald-50 hover:bg-emerald-100 shadow-inner shadow-emerald-200/20';
          pnlColor = 'text-emerald-700';
          rrBg = 'bg-emerald-600 text-white';
          borderColor = 'border-emerald-200';
        } else if (dayStats.totalPnl < 0) {
          heatClass = 'bg-rose-50 hover:bg-rose-100 shadow-inner shadow-rose-200/20';
          pnlColor = 'text-rose-700';
          rrBg = 'bg-rose-600 text-white';
          borderColor = 'border-rose-200';
        }
      }

      const avgRr = dayStats ? (dayStats.totalRr / dayStats.tradeCount).toFixed(1) : null;

      days.push(
        <div 
          key={d} 
          onClick={() => onSelectDay(isSelected ? null : dateKey)}
          className={`relative min-h-[65px] p-1.5 border rounded-xl flex flex-col items-center justify-between transition-all duration-300 cursor-pointer group shadow-sm overflow-hidden
            ${isSelected ? 'ring-2 ring-blue-500 bg-white border-blue-500 z-10 scale-[1.05]' : isToday ? 'border-blue-400 bg-blue-50/20 ring-1 ring-blue-100' : borderColor} 
            ${heatClass}
          `}
        >
          <div className="w-full flex justify-between items-start leading-none px-0.5">
              <span className={`text-[10px] font-black ${isSelected ? 'text-blue-600' : isToday ? 'text-blue-600 underline decoration-2' : 'text-blue-900/40'}`}>{d}</span>
              {dayStats && dayStats.tradeCount > 1 && (
                  <span className="text-[7px] font-black text-blue-900/20">{dayStats.tradeCount}x</span>
              )}
          </div>

          {dayStats ? (
            <div className="flex-1 flex flex-col items-center justify-center w-full">
              <div className={`text-[9px] font-black mono leading-tight ${pnlColor}`}>
                {!isPrivacyActive && dayStats.totalPnl > 0 ? '+' : ''}{formatPnl(dayStats.totalPnl)}
              </div>
              <div className={`mt-1 px-1.5 py-0.5 rounded-md text-[7px] font-black mono ${rrBg}`}>
                  {avgRr}R
              </div>
            </div>
          ) : (
            <div className="flex-1"></div>
          )}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-[9px] font-black text-blue-900/40 text-center pb-2 uppercase tracking-[0.1em]">{day}</div>
        ))}
        {days}
      </div>
    );
  };

  const renderStripView = () => {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1 mb-2">
          <Filter size={11} className="text-blue-900/40" />
          <div className="flex-1 flex gap-1 overflow-x-auto pb-1 no-scrollbar">
            <button 
              onClick={() => setActiveTagFilter(null)}
              className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all shrink-0 ${!activeTagFilter ? 'bg-slate-900 text-white shadow-md' : 'bg-white border border-slate-100 text-blue-900/50 hover:border-slate-300'}`}
            >
              All
            </button>
            {availableTags.map(tag => (
              <button 
                key={tag}
                onClick={() => setActiveTagFilter(tag)}
                className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all shrink-0 ${activeTagFilter === tag ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-slate-100 text-blue-900/50 hover:border-blue-200'}`}
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>

        {filteredStripTrades.length === 0 ? (
          <div className="py-16 text-center bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200">
            <p className="text-blue-900/30 text-[10px] font-black uppercase tracking-widest">目前沒有任何交易紀錄</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredStripTrades.map((trade) => {
              const date = new Date(trade.date);
              const isWin = trade.pnl > 0;
              const isLoss = trade.pnl < 0;
              const dateString = `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`;
              
              const primaryTag = trade.tags && trade.tags.length > 0 ? trade.tags[0] : (trade.strategy || 'Manual');
              const sessionDisplay = trade.session || (trade.tags && trade.tags.length > 1 ? trade.tags[1] : 'Default');

              return (
                <div 
                  key={trade.id}
                  onClick={() => onSelectTrade?.(trade)}
                  className="relative bg-white border border-slate-100 rounded-[1.25rem] p-4 py-3.5 transition-all cursor-pointer hover:border-blue-300 hover:shadow-xl hover:shadow-blue-500/5 active:scale-[0.98] group overflow-hidden"
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-[4px] transition-all group-hover:w-[6px] ${
                    isWin 
                    ? 'bg-emerald-500' 
                    : isLoss 
                    ? 'bg-rose-500' 
                    : 'bg-slate-300'
                  }`}></div>
                  
                  <div className="flex items-center justify-between pl-3">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[16px] font-black text-slate-900 tracking-tight mono uppercase leading-none">{trade.symbol}</span>
                        <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black tracking-widest uppercase ${
                          isWin 
                          ? 'bg-emerald-50 text-emerald-600' 
                          : isLoss 
                          ? 'bg-rose-50 text-rose-600' 
                          : 'bg-slate-50 text-blue-900/40'
                        }`}>
                          {isWin ? 'WIN' : isLoss ? 'LOSS' : 'FLAT'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-blue-900/60 text-[11px] font-black">
                        <span className="mono">{dateString}</span>
                        <span className="text-slate-200 text-[8px]">•</span>
                        <span className="truncate max-w-[140px] uppercase text-[9px] tracking-tight">{primaryTag}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <div className={`text-[18px] font-black mono tracking-tight leading-none ${
                        isWin ? 'text-emerald-600' : isLoss ? 'text-rose-600' : 'text-blue-900/30'
                      }`}>
                        {isPrivacyActive ? '••••' : (trade.pnl > 0 ? '+' : '') + trade.pnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                      <div className="text-slate-400 text-[9px] font-black uppercase tracking-tight">
                        {sessionDisplay}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full glass-card rounded-[2rem] p-5 sm:p-6 shadow-2xl shadow-blue-500/5">
      <div className="flex items-center justify-between mb-5 px-1">
        <div className="flex items-center gap-1">
            <div className="relative">
              <select 
                value={currentDate.getMonth()} 
                onChange={(e) => { onDateChange(new Date(currentDate.getFullYear(), parseInt(e.target.value), 1)); setActiveTagFilter(null); }}
                className="appearance-none bg-transparent hover:bg-slate-100/80 pr-6 pl-1 py-1 rounded-xl text-xl font-black text-slate-900 cursor-pointer focus:outline-none transition-colors"
              >
                {monthNames.map((name, i) => <option key={name} value={i}>{name}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-0 top-1/2 -translate-y-1/2 text-blue-900/30 pointer-events-none" />
            </div>
            <div className="relative">
              <select 
                value={currentDate.getFullYear()} 
                onChange={(e) => { onDateChange(new Date(parseInt(e.target.value), currentDate.getMonth(), 1)); setActiveTagFilter(null); }}
                className="appearance-none bg-transparent hover:bg-slate-100/80 pr-6 pl-1 py-1 rounded-xl text-[12px] font-black text-blue-900/40 mono cursor-pointer focus:outline-none transition-colors mt-0.5"
              >
                {years.map(year => <option key={year} value={year}>{year}</option>)}
              </select>
              <ChevronDown size={10} className="absolute right-0 top-1/2 -translate-y-1/2 text-blue-900/20 pointer-events-none" />
            </div>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100/80 rounded-xl p-0.5 border border-slate-200">
            <button 
              onClick={() => setLayoutMode('GRID')}
              className={`p-2 rounded-lg transition-all ${layoutMode === 'GRID' ? 'bg-white shadow-sm' : 'text-blue-900/40 hover:text-slate-600'}`}
            >
              <LayoutGrid size={16} />
            </button>
            <button 
              onClick={() => setLayoutMode('STRIP')}
              className={`p-2 rounded-lg transition-all ${layoutMode === 'STRIP' ? 'bg-white shadow-sm' : 'text-blue-900/40 hover:text-slate-600'}`}
            >
              <List size={16} />
            </button>
          </div>
          <div className="flex items-center">
            <button onClick={prevMonth} className="p-2 text-blue-900/40 hover:text-slate-900 transition-colors"><ChevronLeft size={18} strokeWidth={3} /></button>
            <button onClick={nextMonth} className="p-2 text-blue-900/40 hover:text-slate-900 transition-colors"><ChevronRight size={18} strokeWidth={3} /></button>
          </div>
        </div>
      </div>

      <div className="transition-all duration-500">
        {layoutMode === 'GRID' ? renderGridView() : renderStripView()}
      </div>
    </div>
  );
};

export default TradeCalendar;
