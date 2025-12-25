
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Calendar, BarChart3, History, Sparkles, Settings as SettingsIcon, Shapes, Eye, EyeOff } from 'lucide-react';
import TradeCalendar from './components/TradeCalendar';
import AddTradeModal from './components/AddTradeModal';
import TradeDetailModal from './components/TradeDetailModal';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import CategoriesView from './components/CategoriesView';
import MonthSummary from './components/MonthSummary';
import TraderLifeLogo from './components/Logo';
import { Trade, ViewType, UserSettings, AppMode } from './types';

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

const INITIAL_EXAMPLES: Trade[] = [
  {
    id: 'example-1',
    date: new Date().toISOString(),
    symbol: 'BTCUSDT',
    side: 'LONG',
    strategy: 'Trend Continuation',
    session: '美盤',
    pnl: 1200,
    rrRatio: 2.5,
    images: [],
    notes: '範例紀錄：趨勢回踩進場。',
    tags: ['Trend']
  }
];

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>('JOURNAL');
  const [activeView, setActiveView] = useState<ViewType>('CALENDAR');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isPrivacyActive, setIsPrivacyActive] = useState(false);
  
  const [settings, setSettings] = useState<UserSettings>({
    frequentSymbols: ['BTCUSDT', 'XAUUSD', 'ETHUSDT'],
    frequentRrRatios: [1, 2, 3],
    frequentTags: ['Trend', 'Breakout', 'Fakeout'],
    frequentSessions: ['亞盤', '歐盤', '美盤'],
    pnlDisplayMode: 'ABBREVIATED',
    defaultTimePrecision: 'DATE_TIME'
  });
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  useEffect(() => {
    const storageKey = appMode === 'JOURNAL' ? 'trades_journal_v1' : 'trades_backtest_v1';
    try {
      const savedTrades = localStorage.getItem(storageKey);
      if (savedTrades) {
        setTrades(JSON.parse(savedTrades));
      } else if (appMode === 'JOURNAL') {
        setTrades(INITIAL_EXAMPLES);
      } else {
        setTrades([]);
      }
    } catch (e) {
      setTrades(appMode === 'JOURNAL' ? INITIAL_EXAMPLES : []);
    }
  }, [appMode]);

  useEffect(() => {
    const storageKey = appMode === 'JOURNAL' ? 'trades_journal_v1' : 'trades_backtest_v1';
    localStorage.setItem(storageKey, JSON.stringify(trades));
  }, [trades, appMode]);

  const handleAddTrade = (newTrade: Omit<Trade, 'id'>) => {
    const tradeWithId: Trade = { ...newTrade, id: generateId() };
    setTrades(prev => [tradeWithId, ...prev]);
    setIsAddModalOpen(false);
  };

  const handleDeleteTrade = (id: string) => {
    setTrades(prev => prev.filter(t => t.id !== id));
    setSelectedTrade(null);
  };

  const handleUpdateTrade = (updatedTrade: Trade) => {
    setTrades(prev => prev.map(t => t.id === updatedTrade.id ? updatedTrade : t));
    setSelectedTrade(updatedTrade);
  };

  const totalPnl = trades.reduce((sum, t) => sum + (t.pnl || 0), 0);
  const tradesForSelectedDay = useMemo(() => {
    if (!selectedDateKey) return [];
    return trades.filter(t => new Date(t.date).toDateString() === selectedDateKey);
  }, [trades, selectedDateKey]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col">
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TraderLifeLogo size={32} />
            <div className="flex flex-col">
              <span className="text-xs font-black tracking-tight text-slate-900 uppercase leading-none">TraderLife</span>
              <span className="text-[8px] font-bold text-blue-600 uppercase tracking-widest mt-0.5">Journal</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsPrivacyActive(!isPrivacyActive)} 
              className={`p-2 rounded-xl ${isPrivacyActive ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}
            >
              {isPrivacyActive ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <div className="text-right">
              <div className="text-[8px] font-black text-slate-400 uppercase">Total PnL</div>
              <div className={`text-xs font-black mono ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {isPrivacyActive ? '••••' : (totalPnl >= 0 ? '+$' : '-$') + Math.abs(totalPnl).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-20 pb-24">
        {activeView === 'CALENDAR' && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
             <div className="mb-6 px-2">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles size={14} className="text-blue-600" />
                  <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">DashBoard</span>
                </div>
                <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">交易紀錄日曆</h1>
             </div>
             
             <MonthSummary trades={trades} currentDate={currentDate} isPrivacyActive={isPrivacyActive} />
             
             <TradeCalendar 
               trades={trades} 
               currentDate={currentDate} 
               selectedDate={selectedDateKey} 
               onDateChange={setCurrentDate} 
               onSelectDay={setSelectedDateKey} 
               onSelectTrade={setSelectedTrade} 
               settings={settings}
               isPrivacyActive={isPrivacyActive}
             />

             {selectedDateKey && (
                <div className="mt-6 animate-in slide-in-from-bottom-2 px-2">
                  <div className="flex items-center gap-2 mb-4">
                    <History size={14} className="text-slate-400" />
                    <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">{selectedDateKey}</h3>
                    <div className="h-px flex-1 bg-slate-200"></div>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {tradesForSelectedDay.map(trade => (
                      <div key={trade.id} onClick={() => setSelectedTrade(trade)} className="bg-white border border-slate-200 p-4 rounded-2xl flex justify-between items-center shadow-sm">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-900 mono">{trade.symbol}</span>
                          <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{trade.side} • {trade.strategy}</span>
                        </div>
                        <div className={`font-black mono ${trade.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {isPrivacyActive ? '••••' : (trade.pnl >= 0 ? '+$' : '-$') + Math.abs(trade.pnl).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
             )}
          </div>
        )}

        {activeView === 'CATEGORIES' && <CategoriesView trades={trades} onSelectTrade={setSelectedTrade} isPrivacyActive={isPrivacyActive} />}
        {activeView === 'ANALYTICS' && <AnalyticsView trades={trades} />}
        {activeView === 'SETTINGS' && <SettingsView settings={settings} onUpdateSettings={setSettings} />}
      </main>

      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full px-4 max-w-md">
        <nav className="bg-white/90 backdrop-blur-xl border border-white shadow-2xl rounded-[2.5rem] p-1.5 flex items-center justify-between">
          <button onClick={() => {setActiveView('CALENDAR'); setSelectedDateKey(null);}} className={`flex-1 h-12 rounded-[2rem] flex flex-col items-center justify-center gap-0.5 ${activeView === 'CALENDAR' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
            <Calendar size={18} /><span className="text-[8px] font-black uppercase">日曆</span>
          </button>
          <button onClick={() => setActiveView('CATEGORIES')} className={`flex-1 h-12 rounded-[2rem] flex flex-col items-center justify-center gap-0.5 ${activeView === 'CATEGORIES' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
            <Shapes size={18} /><span className="text-[8px] font-black uppercase">分類</span>
          </button>
          <div className="px-1">
            <button onClick={() => setIsAddModalOpen(true)} className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-transform">
              <Plus size={24} strokeWidth={3} />
            </button>
          </div>
          <button onClick={() => setActiveView('ANALYTICS')} className={`flex-1 h-12 rounded-[2rem] flex flex-col items-center justify-center gap-0.5 ${activeView === 'ANALYTICS' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
            <BarChart3 size={18} /><span className="text-[8px] font-black uppercase">分析</span>
          </button>
          <button onClick={() => setActiveView('SETTINGS')} className={`flex-1 h-12 rounded-[2rem] flex flex-col items-center justify-center gap-0.5 ${activeView === 'SETTINGS' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>
            <SettingsIcon size={18} /><span className="text-[8px] font-black uppercase">設定</span>
          </button>
        </nav>
      </div>

      {isAddModalOpen && <AddTradeModal onClose={() => setIsAddModalOpen(false)} onSave={handleAddTrade} settings={settings} />}
      {selectedTrade && <TradeDetailModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} onDelete={handleDeleteTrade} onUpdate={handleUpdateTrade} settings={settings} mode={appMode} isPrivacyActive={isPrivacyActive} />}
    </div>
  );
};

export default App;
