
import React, { useMemo, useState } from 'react';
import { Trade, DayStats, UserSettings, CalendarLayout } from '../types';
import { ChevronLeft, ChevronRight, LayoutGrid, List, ChevronDown, Filter, X, Triangle, AlertTriangle } from 'lucide-react';
import { translations } from '../translations';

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
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  const lang = settings?.language || 'zh-TW';
  const t = translations[lang] || translations['zh-TW'];

  const monthNames = lang === 'en' 
    ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    : lang === 'id'
    ? ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
    : ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
  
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
        stats[dateKey] = { date: dateKey, totalPnl: 0, totalRr: 0, tradeCount: 0, openTradeCount: 0, symbols: new Set() };
      }
      
      if (trade.status === 'OPEN') {
        stats[dateKey].openTradeCount += 1;
      } else {
        stats[dateKey].totalPnl += trade.pnl;
        stats[dateKey].totalRr += trade.rrRatio;
      }
      stats[dateKey].tradeCount += 1;
      stats[dateKey].symbols.add(trade.symbol);
    });
    return stats;
  }, [trades, activeTagFilter]);

  const filteredStripTrades = useMemo(() => {
    const month = currentDate.getMonth();
    const year = currentDate.getFullYear();
    
    return trades
      .filter((trade: Trade) => {
        const d = new Date(trade.date);
        const matchesMonth = d.getMonth() === month && d.getFullYear() === year;
        const matchesTag = !activeTagFilter || trade.tags?.includes(activeTagFilter);
        return matchesMonth && matchesTag;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trades, currentDate, activeTagFilter]);

  const selectedDayTrades = useMemo(() => {
    if (!selectedDate) return [];
    return trades.filter(t => new Date(t.date).toDateString() === selectedDate)
                 .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trades, selectedDate]);

  const formatPnlValue = (val: number) => {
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

    const weekLabels = lang === 'en' 
      ? ['S', 'M', 'T', 'W', 'T', 'F', 'S']
      : lang === 'id'
      ? ['M', 'S', 'S', 'R', 'K', 'J', 'S']
      : ['日', '一', '二', '三', '四', '五', '六'];

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
      const dateKey = date.toDateString();
      const dayStats = statsByDay[dateKey];
      const isToday = new Date().toDateString() === dateKey;
      const isSelected = selectedDate === dateKey;

      let heatClass = 'bg-white hover:bg-slate-50';
      let pnlColor = 'text-slate-400';
      let rrBg = 'bg-slate-100 text-slate-500';
      let borderColor = 'border-slate-100';

      if (dayStats) {
        if (dayStats.totalPnl > 0) {
          heatClass = 'bg-emerald-50/60 hover:bg-emerald-100/60';
          pnlColor = 'text-emerald-600';
          rrBg = 'bg-emerald-500 text-white';
          borderColor = 'border-emerald-200/50';
        } else if (dayStats.totalPnl < 0) {
          heatClass = 'bg-rose-50/60 hover:bg-rose-100/60';
          pnlColor = 'text-rose-600';
          rrBg = 'bg-rose-500 text-white';
          borderColor = 'border-rose-200/50';
        } else if (dayStats.tradeCount > 0) {
          heatClass = 'bg-slate-50 hover:bg-slate-100';
          pnlColor = 'text-slate-500';
          rrBg = 'bg-slate-400 text-white';
          borderColor = 'border-slate-200';
        }
      }

      const closedTradeCount = dayStats ? (dayStats.tradeCount - dayStats.openTradeCount) : 0;
      const avgRr = dayStats && closedTradeCount > 0 ? (dayStats.totalRr / closedTradeCount).toFixed(1) : null;

      days.push(
        <div 
          key={d} 
          onClick={() => onSelectDay(isSelected ? null : dateKey)}
          className={`relative min-h-[65px] p-1.5 border rounded-xl flex flex-col items-center justify-between transition-all duration-300 cursor-pointer group shadow-sm overflow-hidden
            ${isSelected ? 'ring-2 ring-blue-500 bg-white border-blue-500 z-10 scale-[1.03]' : isToday ? 'border-blue-300 bg-blue-50/20' : borderColor} 
            ${heatClass}
          `}
        >
          <div className="w-full flex justify-between items-start leading-none">
              <span className={`text-[10px] font-black ${isSelected ? 'text-blue-600' : isToday ? 'text-blue-500' : 'text-slate-400'}`}>{d}</span>
              {dayStats && dayStats.tradeCount > 1 && (
                  <span className="text-[7px] font-bold text-slate-400/80">{dayStats.tradeCount}x</span>
              )}
          </div>

          {dayStats ? (
            <div className="flex-1 flex flex-col items-center justify-center w-full relative">
              {dayStats.openTradeCount > 0 && (
                <div className="absolute -top-1 right-0 text-blue-500 flex items-center justify-center">
                  <Triangle size={10} fill="currentColor" className="opacity-40" />
                  <span className="absolute text-[6px] font-black text-white">{dayStats.openTradeCount}</span>
                </div>
              )}
              {closedTradeCount > 0 ? (
                <>
                  <div className={`text-[9px] font-black mono leading-tight mb-1 ${pnlColor}`}>
                    {!isPrivacyActive && dayStats.totalPnl > 0 ? '+' : ''}{formatPnlValue(dayStats.totalPnl)}
                  </div>
                  <div className={`px-1.5 py-0.5 rounded-md text-[6.5px] font-black mono shadow-sm ${rrBg}`}>
                      {avgRr}R
                  </div>
                </>
              ) : (
                <div className="text-[7px] font-black text-blue-400 uppercase tracking-tighter animate-pulse">{t.running}</div>
              )}
            </div>
          ) : (
            <div className="flex-1"></div>
          )}
        </div>
      );
    }
    return (
      <div className="grid grid-cols-7 gap-2">
        {weekLabels.map(day => (
          <div key={day} className="text-[8px] font-black text-slate-400 text-center pb-2 uppercase tracking-[0.2em]">{day}</div>
        ))}
        {days}
      </div>
    );
  };

  const renderTradeCard = (trade: Trade) => {
    const date = new Date(trade.date);
    const isOpen = trade.status === 'OPEN';
    const isWin = !isOpen && trade.pnl > 0;
    const isLoss = !isOpen && trade.pnl < 0;
    const dateString = `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    
    const primaryTag = trade.tags && trade.tags.length > 0 ? trade.tags[0] : (trade.strategy || 'Manual');
    const sessionDisplay = trade.session || (trade.tags && trade.tags.length > 1 ? trade.tags[1] : 'Default');

    return (
      <div 
        key={trade.id}
        onClick={() => onSelectTrade?.(trade)}
        className="relative bg-white border border-slate-100 rounded-[1.2rem] p-4 transition-all cursor-pointer hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/5 active:scale-[0.98] group overflow-hidden"
      >
        <div className={`absolute left-0 top-0 bottom-0 w-[4px] transition-all group-hover:w-[6px] ${
          isOpen ? 'bg-blue-400' :
          isWin 
          ? 'bg-emerald-500' 
          : isLoss 
          ? 'bg-rose-500' 
          : 'bg-slate-300'
        }`}></div>
        
        <div className="flex items-center justify-between pl-2">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-black text-slate-900 tracking-tight mono uppercase">{trade.symbol}</span>
              {isOpen ? (
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[8px] font-black tracking-widest uppercase">
                  <AlertTriangle size={10} /> {t.running}
                </div>
              ) : (
                <span className={`px-2 py-0.5 rounded-md text-[8px] font-black tracking-widest uppercase ${
                  isWin 
                  ? 'bg-emerald-50 text-emerald-600' 
                  : isLoss 
                  ? 'bg-rose-50 text-rose-600' 
                  : 'bg-slate-50 text-slate-400'
                }`}>
                  {isWin ? t.win : isLoss ? t.loss : t.flat}
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold">
              <span className="mono">{dateString}</span>
              <span className="text-slate-200">•</span>
              <span className="truncate max-w-[140px] uppercase font-black">{primaryTag}</span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className={`text-[18px] font-black mono tracking-tight leading-none ${
              isOpen ? 'text-blue-400' :
              isWin ? 'text-emerald-600' : isLoss ? 'text-rose-600' : 'text-slate-400'
            }`}>
              {isOpen ? '--' : isPrivacyActive ? '••••' : (trade.pnl > 0 ? '+' : '') + trade.pnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
            <div className="text-slate-400 text-[10px] font-black uppercase tracking-tight">
              {sessionDisplay}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderStripView = () => {
    return (
      <div className="space-y-4">
        <div className="flex flex-col bg-slate-50/50 rounded-2xl border border-slate-100 overflow-hidden">
          <button 
            onClick={() => setIsFilterExpanded(!isFilterExpanded)}
            className="flex items-center justify-between px-4 py-3 hover:bg-slate-100/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-slate-400" />
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                {t.filterConditions} {activeTagFilter ? `(#${activeTagFilter})` : ''}
              </span>
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform duration-300 ${isFilterExpanded ? 'rotate-180' : ''}`} />
          </button>
          
          <div className={`transition-all duration-300 ease-in-out ${isFilterExpanded ? 'max-h-[250px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 pointer-events-none'}`}>
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              <button 
                onClick={() => setActiveTagFilter(null)}
                className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all shrink-0 ${!activeTagFilter ? 'bg-slate-900 text-white shadow-lg' : 'bg-white border border-slate-100 text-slate-500 hover:border-slate-300'}`}
              >
                {t.all}
              </button>
              {availableTags.map(tag => (
                <button 
                  key={tag}
                  onClick={() => setActiveTagFilter(tag)}
                  className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase transition-all shrink-0 ${activeTagFilter === tag ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/10' : 'bg-white border border-slate-100 text-slate-500 hover:border-blue-200'}`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredStripTrades.length === 0 ? (
          <div className="py-16 text-center bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200">
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{t.noRecords}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredStripTrades.map(renderTradeCard)}
          </div>
        )}
      </div>
    );
  };

  const renderSelectedDayTrades = () => {
    if (!selectedDate || selectedDayTrades.length === 0) return null;
    return (
      <div className="mt-8 pt-8 border-t border-slate-100 space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <div className="w-2 h-5 bg-blue-600 rounded-full"></div>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">
              {new Date(selectedDate).toLocaleDateString(lang, { month: 'long', day: 'numeric' })} {t.journal}
            </h3>
          </div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{selectedDayTrades.length} Trades</span>
        </div>
        <div className="space-y-3">
          {selectedDayTrades.map(renderTradeCard)}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full glass-card rounded-[2rem] p-5 sm:p-6 shadow-2xl shadow-blue-900/5">
      <div className="flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-2">
            <div className="relative group">
              <select 
                value={currentDate.getMonth()} 
                onChange={(e) => { onDateChange(new Date(currentDate.getFullYear(), parseInt(e.target.value), 1)); setActiveTagFilter(null); }}
                className="appearance-none bg-slate-50 hover:bg-slate-100 pr-8 pl-3 py-1.5 rounded-xl text-xl font-black text-slate-900 cursor-pointer focus:outline-none transition-all"
              >
                {monthNames.map((name, i) => <option key={name} value={i}>{name}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-hover:text-slate-600 transition-colors" />
            </div>
            <div className="relative group">
              <select 
                value={currentDate.getFullYear()} 
                onChange={(e) => { onDateChange(new Date(parseInt(e.target.value), currentDate.getMonth(), 1)); setActiveTagFilter(null); }}
                className="appearance-none bg-slate-50 hover:bg-slate-100 pr-7 pl-2 py-1 rounded-lg text-xs font-black text-slate-400 mono cursor-pointer focus:outline-none transition-all mt-1"
              >
                {years.map(year => <option key={year} value={year}>{year}</option>)}
              </select>
              <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none group-hover:text-slate-400 transition-colors" />
            </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-100/50 rounded-xl p-1 border border-slate-100">
            <button 
              onClick={() => setLayoutMode('GRID')}
              className={`p-2 rounded-lg transition-all ${layoutMode === 'GRID' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <LayoutGrid size={16} />
            </button>
            <button 
              onClick={() => setLayoutMode('STRIP')}
              className={`p-2 rounded-lg transition-all ${layoutMode === 'STRIP' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <List size={16} />
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={prevMonth} className="p-2 text-slate-400 hover:text-slate-900 transition-colors"><ChevronLeft size={18} strokeWidth={3} /></button>
            <button onClick={nextMonth} className="p-2 text-slate-400 hover:text-slate-900 transition-colors"><ChevronRight size={18} strokeWidth={3} /></button>
          </div>
        </div>
      </div>

      <div className="transition-all duration-500">
        {layoutMode === 'GRID' ? (
          <>
            {renderGridView()}
            {renderSelectedDayTrades()}
          </>
        ) : renderStripView()}
      </div>
    </div>
  );
};

export default TradeCalendar;
