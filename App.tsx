
/**
 * [CORE APPLICATION LOGIC]
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Calendar, BarChart3, TrendingUp, History, ArrowUpRight, Sparkles, Settings as SettingsIcon, Tag as TagIcon, Shapes, Microscope, Eye, EyeOff, ChevronRight } from 'lucide-react';
import TradeCalendar from './components/TradeCalendar';
import AddTradeModal from './components/AddTradeModal';
import TradeDetailModal from './components/TradeDetailModal';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import CategoriesView from './components/CategoriesView';
import MonthSummary from './components/MonthSummary';
import TraderLifeLogo from './components/Logo';
import SplashScreen from './components/SplashScreen';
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
    date: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    symbol: 'BTCUSDT',
    side: 'LONG',
    status: 'CLOSED',
    strategy: 'High Volume Breakout',
    session: '美盤 (NY)',
    pnl: 1520,
    rrRatio: 3.2,
    images: [],
    notes: '比特幣在 69k 阻力位放量突破，回踩支撐確認後進場。止損設於突破 K 線低點，目標為上方流動性區。執行完美，R比達標。',
    tags: ['Breakout', 'TrendFollowing', 'Engulfing']
  },
  {
    id: 'example-2',
    date: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
    symbol: 'ETHUSDT',
    side: 'SHORT',
    status: 'CLOSED',
    strategy: 'Fakeout SFP',
    session: '歐盤 (London)',
    pnl: -450,
    rrRatio: 1.0,
    images: [],
    notes: '以太幣在波段高點出現 SFP (Swing Failure Pattern)，但後續買盤力道強勁直接突破，觸及硬止損。交易計劃執行正確，雖然虧損但保護了本金。',
    tags: ['Fakeout', 'CRT', 'Engulfing']
  }
];

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>('JOURNAL');
  const [activeView, setActiveView] = useState<ViewType>('CALENDAR');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isPrivacyActive, setIsPrivacyActive] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  
  const [settings, setSettings] = useState<UserSettings>({
    frequentSymbols: ['BTCUSDT', 'XAUUSD', 'ETHUSDT', 'EURUSD'],
    frequentRrRatios: [1, 2, 2.5, 3, 4],
    frequentTags: ['Engulfing', 'Breakout', 'Fakeout', 'TrendFollowing', 'Gxt Model', 'CRT'],
    frequentSessions: ['亞盤', '歐盤', '美盤'],
    pnlDisplayMode: 'ABBREVIATED',
    defaultTimePrecision: 'DATE_TIME'
  });
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  const themeColor = appMode === 'JOURNAL' ? 'blue' : 'indigo';
  const themeBg = appMode === 'JOURNAL' ? 'bg-blue-600' : 'bg-indigo-600';
  const themeText = appMode === 'JOURNAL' ? 'text-blue-600' : 'text-indigo-600';

  useEffect(() => {
    const storageKey = appMode === 'JOURNAL' ? 'trades_journal_v1' : 'trades_backtest_v1';
    try {
      const savedTrades = localStorage.getItem(storageKey);
      if (savedTrades) {
        const parsed = JSON.parse(savedTrades);
        setTrades(parsed.length > 0 ? parsed : (appMode === 'JOURNAL' ? INITIAL_EXAMPLES : []));
      } else {
        setTrades(appMode === 'JOURNAL' ? INITIAL_EXAMPLES : []);
      }
    } catch (e) {
      console.error("Failed to load trades:", e);
      setTrades(appMode === 'JOURNAL' ? INITIAL_EXAMPLES : []);
    }
    setSelectedDateKey(null);
  }, [appMode]);

  useEffect(() => {
    const storageKey = appMode === 'JOURNAL' ? 'trades_journal_v1' : 'trades_backtest_v1';
    try {
      localStorage.setItem(storageKey, JSON.stringify(trades));
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') {
        alert("儲存空間已滿！");
      }
    }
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

  const totalPnl = useMemo(() => {
    return trades.reduce((sum, t) => {
      if (t.status === 'OPEN') return sum;
      return sum + (t.pnl || 0);
    }, 0);
  }, [trades]);

  const tradesForSelectedDay = useMemo(() => {
    if (!selectedDateKey) return [];
    return trades.filter(t => new Date(t.date).toDateString() === selectedDateKey);
  }, [trades, selectedDateKey]);

  return (
    <div className={`min-h-screen bg-white text-slate-800 selection:bg-${themeColor}-100 font-sans flex flex-col transition-all duration-500`}>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 bg-white border border-slate-100 rounded-xl flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer`}>
                <TraderLifeLogo size={24} className={themeText} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black tracking-tight text-slate-900 uppercase leading-none">TraderLife</span>
              <span className={`text-[8px] font-bold ${themeText} uppercase tracking-widest leading-none mt-0.5`}>Official</span>
            </div>
            <div className="ml-2 flex bg-slate-100 p-0.5 rounded-full border border-slate-200">
              <button onClick={() => setAppMode('JOURNAL')} className={`px-3 py-1 rounded-full text-[8px] font-black transition-all ${appMode === 'JOURNAL' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}>日誌</button>
              <button onClick={() => setAppMode('BACKTEST')} className={`px-3 py-1 rounded-full text-[8px] font-black transition-all ${appMode === 'BACKTEST' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>回測</button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsPrivacyActive(!isPrivacyActive)} 
              className={`p-2 rounded-xl transition-all ${isPrivacyActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-blue-900/60 hover:bg-slate-200'}`}
            >
              {isPrivacyActive ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <div className="flex flex-col items-end min-w-[80px]">
              <span className="text-[8px] text-blue-900/80 font-black uppercase tracking-widest">{appMode === 'JOURNAL' ? 'Net Profit' : 'BT Profit'}</span>
              <span className={`text-xs font-black mono leading-none ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {isPrivacyActive ? '••••' : (totalPnl >= 0 ? '+$' : '-$') + Math.abs(totalPnl).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-16 pb-36">
        {activeView === 'CALENDAR' && (
          <div className="mb-8 pt-4 flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="relative mb-4">
                <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full"></div>
                <div className="relative bg-white border border-slate-100 p-6 rounded-[2.5rem] shadow-2xl shadow-blue-200/50 flex items-center justify-center transition-transform hover:scale-[1.02]">
                    <TraderLifeLogo size={120} className={themeText} />
                </div>
            </div>
            <div className="text-center space-y-1">
                <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">TraderLife</h1>
                <div className="flex items-center justify-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full ${themeBg} text-white text-[9px] font-black uppercase tracking-widest`}>
                        {appMode}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.3em]">Smart Trading Journal</span>
                </div>
            </div>
          </div>
        )}

        <div className="mb-4 flex items-end justify-between px-2">
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <Sparkles size={12} className={themeText} />
                <span className={`text-[9px] font-bold ${themeText} uppercase tracking-[0.2em]`}>{appMode} MODE</span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  {activeView === 'CALENDAR' ? (appMode === 'JOURNAL' ? '交易日誌' : '回測紀錄') : 
                   activeView === 'CATEGORIES' ? '標籤篩選' : 
                   activeView === 'ANALYTICS' ? '績效分析' : '偏好設定'}
              </h2>
            </div>
        </div>

        <div className="transition-all duration-700">
          {activeView === 'CALENDAR' ? (
            <div className="space-y-4">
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
                <div className="animate-in slide-in-from-bottom-4 duration-500 px-2">
                  <div className="flex items-center gap-2 mb-4">
                    <History size={14} className="text-blue-900/80" />
                    <h3 className="text-xs font-black text-blue-900/90 uppercase tracking-wider">{selectedDateKey}</h3>
                    <div className="h-px flex-1 bg-slate-200"></div>
                  </div>
                  {tradesForSelectedDay.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {tradesForSelectedDay.map(trade => (
                        <div key={trade.id} onClick={() => setSelectedTrade(trade)} className="group bg-white border border-slate-200/60 rounded-[1.5rem] p-4 cursor-pointer hover:shadow-lg transition-all duration-300 flex flex-col gap-3 overflow-hidden">
                          <div className="flex justify-between items-center">
                              <span className="font-extrabold text-slate-900 mono text-base uppercase tracking-tight">{trade.symbol}</span>
                              <span className={`font-black mono text-sm ${trade.status === 'OPEN' ? 'text-blue-400' : trade.pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                {trade.status === 'OPEN' ? 'OPEN' : isPrivacyActive ? '••••' : `$${Math.abs(trade.pnl).toLocaleString()}`}
                              </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {trade.session && <span className={`px-1.5 py-0.5 ${appMode === 'JOURNAL' ? 'bg-blue-100 text-blue-900' : 'bg-indigo-100 text-indigo-900'} rounded-lg text-[7px] font-black uppercase tracking-tight`}>{trade.session}</span>}
                            {trade.tags?.slice(0, 3).map(tag => <span key={tag} className="px-1.5 py-0.5 bg-slate-100 text-blue-900/60 rounded-lg text-[7px] font-black uppercase">#{tag}</span>)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <div className="bg-slate-50 border border-slate-100 border-dashed rounded-[2rem] p-8 text-center text-blue-900/60 text-[10px] font-black uppercase tracking-widest">今日無紀錄</div>}
                </div>
              )}
            </div>
          ) : activeView === 'CATEGORIES' ? <CategoriesView trades={trades} onSelectTrade={setSelectedTrade} isPrivacyActive={isPrivacyActive} /> : activeView === 'ANALYTICS' ? <AnalyticsView trades={trades} isPrivacyActive={isPrivacyActive} /> : <SettingsView settings={settings} onUpdateSettings={setSettings} />}
        </div>
      </main>

      {/* 真正吸底的全寬導航欄 */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-3xl border-t border-slate-200 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)]">
        <div className="max-w-md mx-auto px-6 flex items-end justify-between" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 16px) + 8px)', paddingTop: '12px' }}>
          <button 
            onClick={() => { setActiveView('CALENDAR'); setSelectedDateKey(null); }} 
            className={`flex-1 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-90 ${activeView === 'CALENDAR' ? themeText : 'text-slate-400'}`}
          >
            <Calendar size={22} strokeWidth={activeView === 'CALENDAR' ? 2.5 : 2} />
            <span className="text-[9px] font-black uppercase tracking-tighter">首頁</span>
            {activeView === 'CALENDAR' && <div className={`w-1 h-1 rounded-full ${themeBg}`}></div>}
          </button>
          
          <button 
            onClick={() => setActiveView('CATEGORIES')} 
            className={`flex-1 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-90 ${activeView === 'CATEGORIES' ? themeText : 'text-slate-400'}`}
          >
            <Shapes size={22} strokeWidth={activeView === 'CATEGORIES' ? 2.5 : 2} />
            <span className="text-[9px] font-black uppercase tracking-tighter">分類</span>
            {activeView === 'CATEGORIES' && <div className={`w-1 h-1 rounded-full ${themeBg}`}></div>}
          </button>
          
          <div className="flex-1 flex justify-center -mt-10">
            <button 
              onClick={() => setIsAddModalOpen(true)} 
              className={`w-14 h-14 ${appMode === 'JOURNAL' ? 'bg-slate-900' : 'bg-indigo-900'} rounded-full flex items-center justify-center text-white shadow-[0_15px_30px_-5px_rgba(0,0,0,0.2)] hover:scale-110 active:scale-95 transition-all border-4 border-white`}
            >
              <Plus size={30} strokeWidth={3} />
            </button>
          </div>
          
          <button 
            onClick={() => setActiveView('ANALYTICS')} 
            className={`flex-1 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-90 ${activeView === 'ANALYTICS' ? themeText : 'text-slate-400'}`}
          >
            <BarChart3 size={22} strokeWidth={activeView === 'ANALYTICS' ? 2.5 : 2} />
            <span className="text-[9px] font-black uppercase tracking-tighter">分析</span>
            {activeView === 'ANALYTICS' && <div className={`w-1 h-1 rounded-full ${themeBg}`}></div>}
          </button>
          
          <button 
            onClick={() => setActiveView('SETTINGS')} 
            className={`flex-1 flex flex-col items-center justify-center gap-1.5 transition-all active:scale-90 ${activeView === 'SETTINGS' ? themeText : 'text-slate-400'}`}
          >
            <SettingsIcon size={22} strokeWidth={activeView === 'SETTINGS' ? 2.5 : 2} />
            <span className="text-[9px] font-black uppercase tracking-tighter">設定</span>
            {activeView === 'SETTINGS' && <div className={`w-1 h-1 rounded-full ${themeBg}`}></div>}
          </button>
        </div>
      </nav>

      {isAddModalOpen && <AddTradeModal onClose={() => setIsAddModalOpen(false)} onSave={handleAddTrade} settings={settings} onUpdateSettings={setSettings} />}
      {selectedTrade && <TradeDetailModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} onDelete={handleDeleteTrade} onUpdate={handleUpdateTrade} settings={settings} mode={appMode} isPrivacyActive={isPrivacyActive} />}
    </div>
  );
};

export default App;
