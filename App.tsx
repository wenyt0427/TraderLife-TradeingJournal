
import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Calendar, BarChart3, History, Sparkles, Settings as SettingsIcon, Eye, EyeOff, LogOut, ShieldAlert, Shapes, ShieldCheck } from 'lucide-react';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, onSnapshot, collection, query, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { auth, db } from './firebase';

import TradeCalendar from './components/TradeCalendar';
import AddTradeModal from './components/AddTradeModal';
import TradeDetailModal from './components/TradeDetailModal';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import CategoriesView from './components/CategoriesView';
import MonthSummary from './components/MonthSummary';
import AdminPanelView from './components/AdminPanelView';
import TraderLifeLogo from './components/Logo';
import SplashScreen from './components/SplashScreen';
import AuthView from './components/AuthView';
import { Trade, ViewType, UserSettings, AppMode, UserProfile } from './types';

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>('JOURNAL');
  const [activeView, setActiveView] = useState<ViewType>('CALENDAR');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isPrivacyActive, setIsPrivacyActive] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false); // 新增初始化狀態鎖
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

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
  const themeText = appMode === 'JOURNAL' ? 'text-blue-600' : 'text-indigo-600';

  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.email === 'admin@traderlife.com') return true;
    return userProfile?.role === 'ADMIN' || userProfile?.role === 'SUPER_ADMIN';
  }, [currentUser, userProfile]);

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const userDocRef = doc(db, "users", user.uid);
        unsubProfile = onSnapshot(userDocRef, (snapshot) => {
          if (snapshot.exists()) {
            setUserProfile(snapshot.data() as UserProfile);
          } else {
            setUserProfile({ uid: user.uid, email: user.email, status: 'PENDING', role: 'USER' } as any);
          }
          setAuthLoading(false);
        }, (error) => {
          if (error.code === 'permission-denied') setDbError("Firestore 權限不足");
          setAuthLoading(false);
        });
      } else {
        setUserProfile(null);
        setAuthLoading(false);
        setIsInitialized(false);
        if (unsubProfile) unsubProfile();
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  // 讀取邏輯
  useEffect(() => {
    if (authLoading) return; // 認證中不處理
    
    if (!currentUser || !userProfile || (userProfile.status !== 'ACTIVE' && !isAdmin)) {
      setTrades([]);
      setIsInitialized(false);
      return;
    }

    const storageKey = `trades_${userProfile.uid}_${appMode}`;
    try {
      const savedTrades = localStorage.getItem(storageKey);
      if (savedTrades) {
        const parsed = JSON.parse(savedTrades);
        setTrades(parsed);
      } else {
        // 如果 LocalStorage 是空的，則生成範例
        const now = new Date();
        const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
        const lastWeek = new Date(now); lastWeek.setDate(now.getDate() - 7);

        const exampleTrades: Trade[] = [
          {
            id: 'example-1',
            date: now.toISOString(),
            symbol: 'BTCUSDT',
            side: 'LONG',
            status: 'OPEN',
            strategy: 'Breakout',
            session: '美盤',
            pnl: 0,
            rrRatio: 0,
            images: [],
            notes: '比特幣突破盤整區間，觀察是否能站穩支撐。',
            tags: ['Breakout', 'TrendFollowing']
          },
          {
            id: 'example-2',
            date: yesterday.toISOString(),
            symbol: 'XAUUSD',
            side: 'SHORT',
            status: 'CLOSED',
            strategy: 'Engulfing',
            session: '歐盤',
            pnl: 1500,
            rrRatio: 3.2,
            images: [],
            notes: '黃金在高位出現看跌吞沒訊號，成功抓到回調行情。',
            tags: ['Engulfing', 'Gxt Model']
          },
          {
            id: 'example-3',
            date: lastWeek.toISOString(),
            symbol: 'ETHUSDT',
            side: 'SHORT',
            status: 'CLOSED',
            strategy: 'Fakeout',
            session: '亞盤',
            pnl: -400,
            rrRatio: 1.0,
            images: [],
            notes: '以太幣假突破後入場，可惜止損距離設定太近，被掃掉後才下跌。',
            tags: ['Fakeout', 'CRT']
          }
        ];
        setTrades(exampleTrades);
      }
      setIsInitialized(true); // 標記為初始化完成
    } catch (e) {
      console.error("Failed to load trades:", e);
      setIsInitialized(true);
    }
  }, [currentUser, userProfile, appMode, isAdmin, authLoading]);

  // 儲存邏輯
  useEffect(() => {
    // 只有在初始化完成且有使用者時才允許儲存，防止初始化的空陣列覆蓋掉資料
    if (!isInitialized || !currentUser || !userProfile || (userProfile.status !== 'ACTIVE' && !isAdmin)) return;
    
    const storageKey = `trades_${userProfile.uid}_${appMode}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(trades));
    } catch (e) {
      console.error("Failed to save trades:", e);
    }
  }, [trades, appMode, currentUser, userProfile, isAdmin, isInitialized]);

  const handleLogout = async () => {
    await signOut(auth);
    setActiveView('CALENDAR');
    setIsInitialized(false);
  };

  const totalPnl = useMemo(() => {
    return trades.reduce((sum, t) => t.status === 'OPEN' ? sum : sum + (t.pnl || 0), 0);
  }, [trades]);

  if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;
  if (authLoading) return <div className="fixed inset-0 bg-white flex items-center justify-center"><TraderLifeLogo size={48} className="animate-pulse" /></div>;
  if (!currentUser) return <AuthView onSuccess={() => {}} />;

  if (userProfile && userProfile.status !== 'ACTIVE' && !isAdmin) {
    return (
      <div className="fixed inset-0 z-[2000] bg-[#f8fafc] flex items-center justify-center p-6 text-center">
        <div className="w-full max-w-md bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8">
          <ShieldAlert size={48} className="text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-black mb-2">{userProfile.status === 'PENDING' ? '審核中' : '帳號停用'}</h2>
          <p className="text-xs text-slate-500 mb-6">請聯繫管理員批准您的帳號後再行使用。</p>
          <button onClick={handleLogout} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">登出帳號</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-white text-slate-800 font-sans flex flex-col`}>
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-200/50">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TraderLifeLogo size={22} className={themeText} />
            <div className="hidden sm:flex flex-col"><span className="text-xs font-black text-slate-900 uppercase">TraderLife</span></div>
            <div className="ml-2 flex bg-slate-100 p-0.5 rounded-full">
              <button onClick={() => setAppMode('JOURNAL')} className={`px-2.5 py-1 rounded-full text-[8px] font-black ${appMode === 'JOURNAL' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>日誌</button>
              <button onClick={() => setAppMode('BACKTEST')} className={`px-2.5 py-1 rounded-full text-[8px] font-black ${appMode === 'BACKTEST' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>回測</button>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => setIsPrivacyActive(!isPrivacyActive)} className={`p-2 rounded-xl ${isPrivacyActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
              {isPrivacyActive ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            <span className={`text-[10px] sm:text-xs font-black mono ${totalPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {isPrivacyActive ? '••••' : (totalPnl >= 0 ? '+$' : '-$') + Math.abs(totalPnl).toLocaleString()}
            </span>
            <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-500 flex items-center gap-1">
              <LogOut size={16} /><span className="hidden sm:inline text-[8px] font-black uppercase">登出</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-16 pb-36">
        <div className="mb-4 flex items-end justify-between px-2 pt-4">
          <div>
            <div className="flex items-center gap-1 mb-0.5"><Sparkles size={12} className={themeText} /><span className={`text-[9px] font-bold ${themeText} uppercase`}>{appMode} MODE</span></div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              {activeView === 'CALENDAR' ? '交易日曆' : activeView === 'CATEGORIES' ? '標籤分類' : activeView === 'ANALYTICS' ? '績效分析' : activeView === 'ADMIN_PANEL' ? '管理控制台' : '偏好設定'}
            </h2>
          </div>
        </div>

        {activeView === 'CALENDAR' ? (
          <div className="space-y-4">
            <MonthSummary trades={trades} currentDate={currentDate} isPrivacyActive={isPrivacyActive} />
            <TradeCalendar trades={trades} currentDate={currentDate} selectedDate={selectedDateKey} onDateChange={setCurrentDate} onSelectDay={setSelectedDateKey} onSelectTrade={setSelectedTrade} settings={settings} isPrivacyActive={isPrivacyActive} />
          </div>
        ) : activeView === 'CATEGORIES' ? <CategoriesView trades={trades} onSelectTrade={setSelectedTrade} /> : 
            activeView === 'ANALYTICS' ? <AnalyticsView trades={trades} isPrivacyActive={isPrivacyActive} /> : 
            activeView === 'ADMIN_PANEL' ? <AdminPanelView onBack={() => setActiveView('SETTINGS')} currentUserRole={userProfile?.role} /> : 
            <SettingsView settings={settings} onUpdateSettings={setSettings} isAdmin={isAdmin} onEnterAdmin={() => setActiveView('ADMIN_PANEL')} userProfile={userProfile} />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-3xl border-t border-slate-200">
        <div className="max-w-screen-md mx-auto px-4 flex items-end justify-between py-3">
          <button onClick={() => { setActiveView('CALENDAR'); setSelectedDateKey(null); }} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'CALENDAR' ? themeText : 'text-slate-400'}`}>
            <Calendar size={22} /><span className="text-[9px] font-black uppercase">日曆</span>
          </button>
          <button onClick={() => setActiveView('CATEGORIES')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'CATEGORIES' ? themeText : 'text-slate-400'}`}>
            <Shapes size={22} /><span className="text-[9px] font-black uppercase">分類</span>
          </button>
          <div className="flex-1 flex justify-center -mt-10">
            <button onClick={() => setIsAddModalOpen(true)} className={`w-14 h-14 ${appMode === 'JOURNAL' ? 'bg-slate-900' : 'bg-indigo-900'} rounded-full flex items-center justify-center text-white border-4 border-white shadow-xl`}><Plus size={30} strokeWidth={3} /></button>
          </div>
          <button onClick={() => setActiveView('ANALYTICS')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'ANALYTICS' ? themeText : 'text-slate-400'}`}>
            <BarChart3 size={22} /><span className="text-[9px] font-black uppercase">分析</span>
          </button>
          <button onClick={() => setActiveView('SETTINGS')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'SETTINGS' || activeView === 'ADMIN_PANEL' ? themeText : 'text-slate-400'}`}>
            <SettingsIcon size={22} /><span className="text-[9px] font-black uppercase">設定</span>
          </button>
        </div>
      </nav>

      {isAddModalOpen && <AddTradeModal onClose={() => setIsAddModalOpen(false)} onSave={(t) => { setTrades(prev => [{...t, id: generateId()}, ...prev]); setIsAddModalOpen(false); }} settings={settings} onUpdateSettings={setSettings} />}
      {selectedTrade && (
        <TradeDetailModal 
          trade={selectedTrade} 
          onClose={() => setSelectedTrade(null)} 
          onDelete={(id) => setTrades(prev => prev.filter(t => t.id !== id))} 
          onUpdate={(t) => {
            setTrades(prev => prev.map(old => old.id === t.id ? t : old));
            setSelectedTrade(t); // 重要：更新詳情視窗正在顯示的資料引用，確保圖片能立即顯示
          }} 
          settings={settings} 
          mode={appMode} 
          isPrivacyActive={isPrivacyActive} 
        />
      )}
    </div>
  );
};

export default App;
