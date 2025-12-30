import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Calendar, BarChart3, History, Sparkles, Settings as SettingsIcon, Eye, EyeOff, LogOut, ShieldAlert, Shapes, ShieldCheck, Cloud, RefreshCw, CheckCircle2, CloudAlert, AlertTriangle, Globe, Timer } from 'lucide-react';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { doc, onSnapshot, collection, query, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { auth, db as firestoreDb } from './firebase';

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
import RecoveryModal from './components/RecoveryModal';
import { Trade, ViewType, UserSettings, AppMode, UserProfile, SyncStatus, SyncProgress, Language } from './types';
import { TraderLifeDB } from './db';
import { initGoogleDriveApi, syncTradesToDrive, fetchBackupFromDrive, authorizeDrive } from './lib/googleDrive';
import { translations } from './translations';

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

const formatSize = (bytesStr?: string) => {
  if (!bytesStr) return '';
  const bytes = parseInt(bytesStr);
  if (isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}kb`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}mb`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)}G`;
};

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>('JOURNAL');
  const [activeView, setActiveView] = useState<ViewType>('CALENDAR');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isPrivacyActive, setIsPrivacyActive] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dbInstance, setDbInstance] = useState<TraderLifeDB | null>(null);

  // Sync state
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('IDLE');
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({ percentage: 0, message: '' });
  const [countdown, setCountdown] = useState<number | null>(null);
  const [showRecovery, setShowRecovery] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [cloudBackupInfo, setCloudBackupInfo] = useState<{ date: string; count: number; size?: string } | null>(null);
  const [pendingRestoreData, setPendingRestoreData] = useState<{ trades: Trade[], settings: UserSettings } | null>(null);

  // Exit logic state
  const [showExitToast, setShowExitToast] = useState(false);
  const lastBackPressTime = useRef<number>(0);

  const [settings, setSettings] = useState<UserSettings>({
    frequentSymbols: ['XAUUSD', 'EURUSD', 'GBPUSD', 'NQ', 'ES', 'YM'],
    frequentRrRatios: [1, 2, 2.5, 3, 4],
    frequentTags: ['Engulfing', 'Breakout', 'Fakeout', 'TrendFollowing', 'Gxt Model', 'CRT'],
    frequentSessions: ['Asia Session', 'London Session', 'NewYork Session'],
    pnlDisplayMode: 'ABBREVIATED',
    defaultTimePrecision: 'DATE_TIME',
    autoSyncInterval: 30,
    language: 'zh-TW'
  });
  
  const t = useMemo(() => translations[settings.language] || translations['zh-TW'], [settings.language]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  const themeText = appMode === 'JOURNAL' ? 'text-blue-600' : 'text-indigo-600';

  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.email === 'admin@traderlife.com') return true;
    return userProfile?.role === 'ADMIN' || userProfile?.role === 'SUPER_ADMIN';
  }, [currentUser, userProfile]);

  // Back button handling logic
  useEffect(() => {
    // We use history states to trap the back button
    if (!window.history.state || !window.history.state.trapped) {
      window.history.pushState({ trapped: true }, '');
    }

    const handlePopState = (e: PopStateEvent) => {
      // Priority: check if child modals handled it first (using a global flag or custom mechanism)
      const now = Date.now();
      
      // Prevent multiple listeners from firing if they coexist (safety throttle)
      if ((window as any).lastBackHandledAt && now - (window as any).lastBackHandledAt < 50) return;

      // Check if sub-modals (Share, Lightbox, etc.) were handled in components
      if ((window as any).subModalHandled) {
        (window as any).subModalHandled = false;
        window.history.pushState({ trapped: true }, '');
        return;
      }

      // Close open modals
      if (selectedTrade || isAddModalOpen || showRecovery) {
        (window as any).lastBackHandledAt = now;
        setSelectedTrade(null);
        setIsAddModalOpen(false);
        setShowRecovery(false);
        // Push state again to maintain the trap
        window.history.pushState({ trapped: true }, '');
        return;
      }

      // Home screen exit logic
      if (now - lastBackPressTime.current < 2000) {
        // Double press: let it exit (native behavior)
        // No pushState here means the next back goes back to actual previous page
      } else {
        (window as any).lastBackHandledAt = now;
        lastBackPressTime.current = now;
        setShowExitToast(true);
        setTimeout(() => setShowExitToast(false), 2000);
        // Push state again to trap the next one
        window.history.pushState({ trapped: true }, '');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedTrade, isAddModalOpen, showRecovery]);

  useEffect(() => {
    initGoogleDriveApi().then(() => {
      const gToken = (window as any).gapi.client.getToken();
      if (!gToken || !gToken.access_token) {
        setSyncStatus('UNAUTHORIZED');
      }
    }).catch(err => console.error("GAPI Init Error:", err));
  }, []);

  const handleAuthorize = async () => {
    setSyncStatus('SYNCING');
    setSyncProgress({ percentage: 0, message: 'Authorization Request...' });
    try {
      await authorizeDrive();
      setSyncStatus('SUCCESS');
      setTimeout(() => setSyncStatus('IDLE'), 3000);
    } catch (e) {
      console.error("Authorization failed:", e);
      setSyncStatus('UNAUTHORIZED');
      setSyncProgress({ percentage: 0, message: 'Failed' });
    }
  };

  const syncToCloud = async (currentTrades: Trade[], currentSettings: UserSettings, interactive: boolean = true) => {
    if (!currentUser) return;
    if (!interactive && syncStatus === 'SYNCING') return;

    setSyncStatus('SYNCING');
    setSyncProgress({ percentage: 0, message: 'Connecting...' });
    
    try {
      const result = await syncTradesToDrive(currentTrades, currentSettings, (percentage, message) => {
        setSyncProgress({ percentage, message });
      }, interactive);
      
      const newSettings = { 
        ...currentSettings, 
        lastSyncedAt: result.updatedAt, 
        cloudUsedSize: result.size, 
        cloudLimitSize: result.limit,
        cloudTradeCount: result.tradeCount
      };
      setSettings(newSettings);
      if (dbInstance) await dbInstance.saveSettings(newSettings);
      
      setSyncStatus('SUCCESS');
      setTimeout(() => setSyncStatus('IDLE'), 3000);
    } catch (e: any) {
      if (e.message === "No existing token for background sync") {
        setSyncStatus('UNAUTHORIZED');
        return;
      }
      console.error("Cloud Sync Failed:", e);
      setSyncStatus('ERROR');
      setSyncProgress({ percentage: 0, message: 'Sync Error' });
      setTimeout(() => setSyncStatus('IDLE'), 5000);
    }
  };

  useEffect(() => {
    if (!isInitialized || !currentUser || !settings.autoSyncInterval) {
      setCountdown(null);
      return;
    }

    if (syncStatus === 'IDLE') {
      setCountdown(settings.autoSyncInterval);
      
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev === null) return settings.autoSyncInterval;
          if (prev <= 1) {
            syncToCloud(trades, settings, false);
            return settings.autoSyncInterval;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    } else {
      setCountdown(null);
    }
  }, [isInitialized, currentUser, settings.autoSyncInterval, syncStatus]);

  const handleRestoreFromCloud = async (interactive: boolean = true) => {
    if (!currentUser || !dbInstance) return;
    setIsRecovering(true);
    setSyncProgress({ percentage: 0, message: 'Fetching Backup...' });
    try {
      const backup = await fetchBackupFromDrive((percentage, message) => {
        setSyncProgress({ percentage, message });
      }, interactive);
      if (backup && backup.data && backup.data.trades) {
        setPendingRestoreData(backup.data);
        setCloudBackupInfo({ date: backup.modifiedTime, count: backup.data.trades.length, size: backup.size });
        const newSettings = { ...backup.data.settings, cloudUsedSize: backup.size, cloudLimitSize: backup.limit, cloudTradeCount: backup.data.trades.length };
        setSettings(newSettings);
        setShowRecovery(true);
      } else {
        if (interactive) alert("No cloud backup found.");
        setIsInitialized(true);
      }
    } catch (e) {
      if (interactive) alert("Restore failed. Check connection.");
      setIsInitialized(true);
    } finally {
      setIsRecovering(false);
      setSyncProgress({ percentage: 0, message: '' });
    }
  };

  const finalizeRestore = async () => {
    if (!pendingRestoreData || !dbInstance) return;
    setIsRecovering(true);
    setSyncProgress({ percentage: 50, message: 'Restoring...' });
    try {
      await dbInstance.clearAllData();
      await dbInstance.bulkAddTrades(pendingRestoreData.trades);
      await dbInstance.saveSettings(settings);
      setTrades(pendingRestoreData.trades);
      setPendingRestoreData(null);
      setShowRecovery(false);
      setIsInitialized(true);
    } catch (e) { console.error(e); } finally {
      setIsRecovering(false);
      setSyncProgress({ percentage: 0, message: '' });
    }
  };

  useEffect(() => {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | undefined;
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        setDbInstance(new TraderLifeDB(user.uid));
        const userDocRef = doc(firestoreDb, "users", user.uid);
        unsubProfile = onSnapshot(userDocRef, (snapshot) => {
          if (snapshot.exists()) setUserProfile(snapshot.data() as UserProfile);
          else setUserProfile({ uid: user.uid, email: user.email, status: 'PENDING', role: 'USER' } as any);
          setAuthLoading(false);
        });
      } else {
        setUserProfile(null); setAuthLoading(false); setIsInitialized(false); setDbInstance(null);
        if (unsubProfile) unsubProfile();
      }
    });
    return () => { unsubscribeAuth(); if (unsubProfile) unsubProfile(); };
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (authLoading || !dbInstance || !userProfile || (userProfile.status !== 'ACTIVE' && !isAdmin)) {
        if (!authLoading) { setTrades([]); setIsInitialized(false); }
        return;
      }
      try {
        let idbTrades = await dbInstance.getAllTrades();
        let idbSettings = await dbInstance.getSettings();
        
        if (idbSettings) {
          setSettings({ ...idbSettings, language: settings.language });
        }
        
        if (idbTrades.length > 0) { setTrades(idbTrades); setIsInitialized(true); }
        else handleRestoreFromCloud(false);
      } catch (e) { setIsInitialized(true); }
    };
    loadData();
  }, [dbInstance, userProfile, isAdmin, authLoading, settings.language]);

  const handleSaveTrade = async (tradePart: Omit<Trade, 'id'>) => {
    if (!dbInstance) return;
    const newTrade = { ...tradePart, id: generateId(), updatedAt: new Date().toISOString() };
    await dbInstance.saveTrade(newTrade);
    setTrades(prev => [newTrade, ...prev]);
    setIsAddModalOpen(false);
  };

  const handleUpdateTrade = async (updatedTrade: Trade) => {
    if (!dbInstance) return;
    const updated = { ...updatedTrade, updatedAt: new Date().toISOString() };
    await dbInstance.saveTrade(updated);
    setTrades(prev => prev.map(old => old.id === updatedTrade.id ? updated : old));
    setSelectedTrade(updated);
  };

  const handleDeleteTrade = async (id: string) => {
    if (!dbInstance) return;
    await dbInstance.deleteTrade(id);
    setTrades(prev => prev.filter(trade => trade.id !== id));
  };

  const handleDeleteAllData = async () => {
    if (!dbInstance) return;
    try {
      await dbInstance.clearAllData();
      setTrades([]);
      await syncToCloud([], settings, true);
    } catch (e) { alert("Wipe failed."); }
  };

  const handleUpdateSettings = async (newSettings: UserSettings) => {
    if (!dbInstance) return;
    await dbInstance.saveSettings(newSettings);
    setSettings(newSettings);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveView('CALENDAR');
    setIsInitialized(false);
  };

  const totalPnlValue = useMemo(() => {
    return trades.reduce((sum, trade) => trade.status === 'OPEN' ? sum : sum + (trade.pnl || 0), 0);
  }, [trades]);

  if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;
  if (authLoading) return <div className="fixed inset-0 bg-white flex items-center justify-center"><TraderLifeLogo size={48} className="animate-pulse" /></div>;
  if (!currentUser) return <AuthView onSuccess={(lang) => setSettings(prev => ({ ...prev, language: lang }))} />;

  if (userProfile && userProfile.status !== 'ACTIVE' && !isAdmin) {
    return (
      <div className="fixed inset-0 z-[2000] bg-[#f8fafc] flex items-center justify-center p-6 text-center">
        <div className="w-full max-md bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8">
          <ShieldAlert size={48} className="text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-black mb-2">{userProfile.status === 'PENDING' ? t.pending : t.blocked}</h2>
          <p className="text-xs text-slate-50 mb-6">Please contact administrator.</p>
          <button onClick={handleLogout} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest">{t.logout}</button>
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
              <button onClick={() => setAppMode('JOURNAL')} className={`px-2.5 py-1 rounded-full text-[8px] font-black ${appMode === 'JOURNAL' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>{t.journal}</button>
              <button onClick={() => setAppMode('BACKTEST')} className={`px-2.5 py-1 rounded-full text-[8px] font-black ${appMode === 'BACKTEST' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>{t.backtest}</button>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <div onClick={() => syncToCloud(trades, settings, true)} className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer border ${syncStatus === 'SYNCING' ? 'bg-blue-50 text-blue-500 border-blue-100' : syncStatus === 'SUCCESS' ? 'bg-emerald-50 text-emerald-500 border-emerald-100' : syncStatus === 'UNAUTHORIZED' ? 'bg-rose-600 text-white shadow-lg border-rose-500 ring-4 ring-rose-500/20 animate-pulse' : 'bg-white border-slate-100 text-slate-400 hover:bg-slate-50'}`}>
              <div className="relative flex items-center gap-1.5">
                {syncStatus === 'SYNCING' ? <RefreshCw size={14} className="animate-spin" /> : syncStatus === 'SUCCESS' ? <CheckCircle2 size={14} /> : syncStatus === 'UNAUTHORIZED' ? <CloudAlert size={14} /> : <Cloud size={14} />}
                
                {countdown !== null && syncStatus === 'IDLE' && (
                  <div className="flex items-center gap-1 bg-blue-500 text-white px-1.5 py-0.5 rounded-lg shadow-sm border border-blue-400 animate-in slide-in-from-right-2 duration-300">
                    <Timer size={10} strokeWidth={3} className="animate-pulse" />
                    <span className="text-[9px] font-black mono">{countdown}</span>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col items-start leading-none">
                <span className={`hidden md:inline text-[7px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-white' : 'text-slate-900'}`}>{syncStatus === 'SYNCING' ? t.syncing : syncStatus === 'UNAUTHORIZED' ? t.unauthorized : 'Google Drive Sync'}</span>
                {countdown !== null && syncStatus === 'IDLE' && <span className="hidden md:inline text-[6px] font-black text-blue-500/70 uppercase tracking-tighter animate-pulse">{t.autoSyncIn.replace('{s}', countdown.toString())}</span>}
                {settings.cloudUsedSize && syncStatus === 'IDLE' && <span className="hidden md:inline text-[6px] font-bold text-slate-400 mono">{formatSize(settings.cloudUsedSize)}{settings.cloudLimitSize ? ` / ${formatSize(settings.cloudLimitSize)}` : ''}</span>}
              </div>
            </div>
            <button onClick={() => setIsPrivacyActive(!isPrivacyActive)} className={`p-2 rounded-xl transition-all ${isPrivacyActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{isPrivacyActive ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            <div className="w-px h-6 bg-slate-100 mx-1"></div>
            <span className={`text-[10px] sm:text-xs font-black mono ${totalPnlValue >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{isPrivacyActive ? '••••' : (totalPnlValue >= 0 ? '+$' : '-$') + Math.abs(totalPnlValue).toLocaleString()}</span>
            <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-500 flex items-center gap-1"><LogOut size={16} /><span className="hidden sm:inline text-[8px] font-black uppercase">{t.logout}</span></button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 pt-16 pb-36">
        <div className="mb-4 flex items-end justify-between px-2 pt-4">
          <div>
            <div className="flex items-center gap-1 mb-0.5"><Sparkles size={12} className={themeText} /><span className={`text-[9px] font-bold ${themeText} uppercase`}>{appMode} MODE</span></div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">{activeView === 'CALENDAR' ? t.calendar : activeView === 'CATEGORIES' ? t.categories : activeView === 'ANALYTICS' ? t.analytics : activeView === 'ADMIN_PANEL' ? t.adminPanel : t.settings}</h2>
          </div>
        </div>

        {activeView === 'CALENDAR' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-2">
               <MonthSummary trades={trades} currentDate={currentDate} isPrivacyActive={isPrivacyActive} settings={settings} />
            </div>
            <TradeCalendar trades={trades} currentDate={currentDate} selectedDate={selectedDateKey} onDateChange={setCurrentDate} onSelectDay={setSelectedDateKey} onSelectTrade={setSelectedTrade} settings={settings} isPrivacyActive={isPrivacyActive} />
          </div>
        ) : activeView === 'CATEGORIES' ? <CategoriesView trades={trades} onSelectTrade={setSelectedTrade} settings={settings} /> : 
            activeView === 'ANALYTICS' ? <AnalyticsView trades={trades} isPrivacyActive={isPrivacyActive} settings={settings} /> : 
            activeView === 'ADMIN_PANEL' ? <AdminPanelView onBack={() => setActiveView('SETTINGS')} currentUserRole={userProfile?.role} language={settings.language} /> : 
            <SettingsView 
              settings={settings} onUpdateSettings={handleUpdateSettings} isAdmin={isAdmin} onEnterAdmin={() => setActiveView('ADMIN_PANEL')} userProfile={userProfile}
              syncStatus={syncStatus} syncProgress={syncProgress} onAuthorize={handleAuthorize} onManualSync={() => syncToCloud(trades, settings, true)}
              onRestoreBackup={() => handleRestoreFromCloud(true)} onDeleteAllData={handleDeleteAllData} isRecovering={isRecovering}
            />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-3xl border-t border-slate-200">
        <div className="max-w-screen-md mx-auto px-4 flex items-end justify-between py-3">
          <button onClick={() => { setActiveView('CALENDAR'); setSelectedDateKey(null); }} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'CALENDAR' ? themeText : 'text-slate-400'}`}><Calendar size={22} /><span className="text-[9px] font-black uppercase">{t.calendar}</span></button>
          <button onClick={() => setActiveView('CATEGORIES')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'CATEGORIES' ? themeText : 'text-slate-400'}`}><Shapes size={22} /><span className="text-[9px] font-black uppercase">{t.categories}</span></button>
          <div className="flex-1 flex justify-center -mt-10"><button onClick={() => setIsAddModalOpen(true)} className={`w-14 h-14 ${appMode === 'JOURNAL' ? 'bg-slate-900' : 'bg-indigo-900'} rounded-full flex items-center justify-center text-white border-4 border-white shadow-xl`}><Plus size={30} strokeWidth={3} /></button></div>
          <button onClick={() => setActiveView('ANALYTICS')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'ANALYTICS' ? themeText : 'text-slate-400'}`}><BarChart3 size={22} /><span className="text-[9px] font-black uppercase">{t.analytics}</span></button>
          <button onClick={() => setActiveView('SETTINGS')} className={`flex-1 flex flex-col items-center gap-1 ${activeView === 'SETTINGS' || activeView === 'ADMIN_PANEL' ? themeText : 'text-slate-400'}`}><SettingsIcon size={22} /><span className="text-[9px] font-black uppercase">{t.settings}</span></button>
        </div>
      </nav>

      {/* Exit Toast UI */}
      <div className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[5000] px-6 py-3 bg-slate-900/90 backdrop-blur-md text-white rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl transition-all duration-300 pointer-events-none ${showExitToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {t.pressAgainToExit}
      </div>

      {isAddModalOpen && <AddTradeModal onClose={() => setIsAddModalOpen(false)} onSave={handleSaveTrade} settings={settings} onUpdateSettings={handleUpdateSettings} />}
      {selectedTrade && <TradeDetailModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} onDelete={handleDeleteTrade} onUpdate={handleUpdateTrade} settings={settings} mode={appMode} isPrivacyActive={isPrivacyActive} />}
      {showRecovery && <RecoveryModal backupInfo={cloudBackupInfo} isLoading={isRecovering} syncProgress={syncProgress} onRestore={finalizeRestore} onCancel={() => { setShowRecovery(false); setIsInitialized(true); setPendingRestoreData(null); }} language={settings.language} />}
    </div>
  );
};

export default App;