import React, { useState, useMemo } from 'react';
import { UserSettings, UserProfile, SyncStatus, SyncProgress, Language } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, PenTool, Settings as SettingsIcon, AlertCircle, Trash2, ShieldCheck, User, Calendar, Cloud, RefreshCw, CheckCircle2, AlertTriangle, CloudDownload, CloudAlert, Key, Globe } from 'lucide-react';
import { translations } from '../translations';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  isAdmin?: boolean;
  onEnterAdmin?: () => void;
  userProfile?: UserProfile | null;
  syncStatus: SyncStatus;
  syncProgress: SyncProgress;
  onAuthorize: () => void;
  onManualSync: () => void;
  onRestoreBackup: () => void;
  onDeleteAllData: () => void;
  isRecovering?: boolean;
}

type DeleteConfirmState = {
  type: 'symbol' | 'rr' | 'tag' | 'session';
  value: string | number;
  label: string;
} | null;

const formatSize = (bytesStr?: string) => {
  if (!bytesStr) return 'N/A';
  const bytes = parseInt(bytesStr);
  if (isNaN(bytes)) return 'N/A';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}kb`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}mb`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)}G`;
};

const SettingsView: React.FC<SettingsViewProps> = ({ 
  settings, 
  onUpdateSettings, 
  isAdmin, 
  onEnterAdmin, 
  userProfile, 
  syncStatus, 
  syncProgress,
  onAuthorize,
  onManualSync, 
  onRestoreBackup,
  onDeleteAllData,
  isRecovering = false
}) => {
  const [isMainGroupExpanded, setIsMainGroupExpanded] = useState(false);
  const [isAccountInfoExpanded, setIsAccountInfoExpanded] = useState(false);
  const [isCloudExpanded, setIsCloudExpanded] = useState(syncStatus === 'UNAUTHORIZED');
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  
  const [newSymbol, setNewSymbol] = useState('');
  const [newRr, setNewRr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newSession, setNewSession] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<DeleteConfirmState>(null);
  
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [wipeConfirmInput, setWipeConfirmInput] = useState('');

  const t = useMemo(() => translations[settings.language] || translations['zh-TW'], [settings.language]);

  const addSymbol = () => {
    if (!newSymbol) return;
    const upper = newSymbol.toUpperCase();
    if (!settings.frequentSymbols.includes(upper)) onUpdateSettings({ ...settings, frequentSymbols: [...settings.frequentSymbols, upper] });
    setNewSymbol('');
  };

  const addRr = () => {
    const val = parseFloat(newRr);
    if (isNaN(val)) return;
    if (!settings.frequentRrRatios.includes(val)) onUpdateSettings({ ...settings, frequentRrRatios: [...settings.frequentRrRatios, val].sort((a, b) => a - b) });
    setNewRr('');
  };

  const addTag = () => {
    if (!newTag) return;
    if (!settings.frequentTags.includes(newTag)) onUpdateSettings({ ...settings, frequentTags: [...settings.frequentTags, newTag] });
    setNewTag('');
  };

  const addSession = () => {
    if (!newSession) return;
    if (!settings.frequentSessions.includes(newSession)) onUpdateSettings({ ...settings, frequentSessions: [...settings.frequentSessions, newSession] });
    setNewSession('');
  };

  const executeDelete = () => {
    if (!confirmDelete) return;
    const { type, value } = confirmDelete;
    let newSettings = { ...settings };
    if (type === 'symbol') newSettings.frequentSymbols = settings.frequentSymbols.filter(s => s !== value);
    else if (type === 'rr') newSettings.frequentRrRatios = settings.frequentRrRatios.filter(r => r !== value);
    else if (type === 'tag') newSettings.frequentTags = settings.frequentTags.filter(t => t !== value);
    else if (type === 'session') newSettings.frequentSessions = settings.frequentSessions.filter(s => s !== value);
    onUpdateSettings(newSettings);
    setConfirmDelete(null);
  };

  const handleWipeAll = () => {
    if (wipeConfirmInput === 'DELETE') {
      onDeleteAllData();
      setShowWipeModal(false);
      setWipeConfirmInput('');
    }
  };

  const formatExpiryDate = (date: string | null) => {
    if (!date) return t.infinite;
    const d = new Date(date);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const isSyncing = syncStatus === 'SYNCING' || isRecovering;

  return (
    <div className="space-y-4 pb-24">
      {/* Language Section */}
      <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-5 flex items-center justify-between">
           <div className="flex items-center gap-4">
            <div className="p-2.5 bg-blue-500 text-white rounded-2xl shadow-lg shadow-blue-100"><Globe size={20} /></div>
            <div className="text-left">
              <h2 className="text-base font-black text-slate-900 tracking-tight">{t.language}</h2>
              <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">Global Localization</p>
            </div>
          </div>
          <select 
            value={settings.language} 
            onChange={(e) => onUpdateSettings({ ...settings, language: e.target.value as Language })}
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-black text-slate-900 focus:outline-none"
          >
            <option value="zh-TW">繁體中文</option>
            <option value="en">English</option>
            <option value="id">Bahasa Indonesia</option>
          </select>
        </div>
      </div>

      {/* Cloud Backup Section */}
      <div className={`glass-card rounded-[1.5rem] shadow-sm border transition-all duration-500 overflow-hidden ${syncStatus === 'UNAUTHORIZED' ? 'border-rose-300 ring-4 ring-rose-500/10' : 'border-slate-100'}`}>
        <button onClick={() => setIsCloudExpanded(!isCloudExpanded)} className={`w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-50/30' : ''}`}>
          <div className="flex items-center gap-4">
            <div className={`p-2.5 rounded-2xl shadow-lg transition-all ${isSyncing ? 'bg-blue-600 text-white animate-pulse' : syncStatus === 'SUCCESS' ? 'bg-emerald-500 text-white' : syncStatus === 'UNAUTHORIZED' ? 'bg-rose-600 text-white ring-4 ring-rose-500/30 animate-bounce' : 'bg-slate-900 text-white'}`}>
              {isRecovering ? <CloudDownload size={20} /> : isSyncing ? <RefreshCw size={20} className="animate-spin" /> : syncStatus === 'UNAUTHORIZED' ? <CloudAlert size={20} /> : <Cloud size={20} />}
            </div>
            <div className="text-left">
              <h2 className={`text-base font-black tracking-tight ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-slate-900'}`}>{t.sync}</h2>
              <p className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-500 animate-pulse' : 'text-blue-900/70'}`}>
                {syncStatus === 'UNAUTHORIZED' ? t.unauthorized : isRecovering ? t.processing : isSyncing ? t.syncing : syncStatus === 'SUCCESS' ? t.success : 'Google Drive Personal Cloud'}
              </p>
            </div>
          </div>
          <ChevronDown size={20} className={`${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-blue-900/50'} transition-transform duration-300 ${isCloudExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ${isCloudExpanded ? 'max-h-[1000px] opacity-100 p-5 pt-0' : 'max-h-0 opacity-0'}`}>
          <div className={`h-px mb-5 w-full ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-100' : 'bg-slate-50'}`}></div>
          
          <div className="space-y-4">
            {syncStatus === 'UNAUTHORIZED' && (
              <div className="p-5 bg-rose-600 border border-rose-500 rounded-[2rem] flex flex-col items-center text-center gap-4 shadow-xl shadow-rose-200 animate-in zoom-in duration-300">
                <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-white">
                  <AlertTriangle size={32} strokeWidth={2.5} className="animate-pulse" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-black text-white uppercase tracking-widest block">{t.unauthorized}</span>
                  <p className="text-[10px] text-rose-100 font-bold leading-relaxed uppercase">
                    {t.googleAuthRequired}
                  </p>
                </div>
              </div>
            )}

            {isSyncing && (
              <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{syncProgress.message || t.syncing}</span>
                  <span className="text-[10px] font-black text-blue-600 mono">{syncProgress.percentage}%</span>
                </div>
                <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-500 ease-out" 
                    style={{ width: `${syncProgress.percentage}%` }}
                  ></div>
                </div>
              </div>
            )}

            <div className={`p-4 rounded-2xl border space-y-3 ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-50/50 border-rose-100' : 'bg-slate-50 border-slate-100'}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-slate-500'}`}>{t.lastSynced}</span>
                <span className={`text-[10px] font-black mono ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-slate-900'}`}>{settings.lastSyncedAt ? new Date(settings.lastSyncedAt).toLocaleString() : 'Never'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-slate-500'}`}>{t.used} / {t.remaining}</span>
                <span className={`text-[10px] font-black mono ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-blue-600'}`}>{formatSize(settings.cloudUsedSize)} / {formatSize(settings.cloudLimitSize)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-slate-500'}`}>{t.tradeCountLabel}</span>
                <span className={`text-[10px] font-black mono ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-blue-600'}`}>{settings.cloudTradeCount || 0}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">{t.autoSync}</label>
                <select 
                  value={settings.autoSyncInterval ?? 30} 
                  onChange={e => onUpdateSettings({...settings, autoSyncInterval: parseInt(e.target.value)})}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[10px] font-black text-slate-900 focus:outline-none"
                >
                  <option value={0}>Manual</option>
                  <option value={30}>30s</option>
                  <option value={60}>1m</option>
                  <option value={300}>5m</option>
                  <option value={600}>10m</option>
                </select>
              </div>

              <button 
                onClick={onAuthorize}
                disabled={isSyncing}
                className={`py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50 ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-600 text-white ring-8 ring-rose-500/10 animate-pulse' : 'bg-slate-900 text-white'}`}
              >
                <Key size={18} strokeWidth={3} />
                {syncStatus === 'UNAUTHORIZED' ? t.reauthorize : t.authorize}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={onManualSync}
                  disabled={isSyncing || syncStatus === 'UNAUTHORIZED'}
                  className="py-4 bg-slate-100 text-slate-900 border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-30 disabled:grayscale"
                >
                  {isSyncing && !isRecovering ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  {t.manualSync}
                </button>
                <button 
                  onClick={onRestoreBackup}
                  disabled={isSyncing || syncStatus === 'UNAUTHORIZED'}
                  className="py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-30 disabled:grayscale"
                >
                  {isRecovering ? <RefreshCw size={14} className="animate-spin" /> : <CloudDownload size={14} />}
                  {t.restoreCloud}
                </button>
              </div>
            </div>
            
            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={14} className="text-rose-500" />
                <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">{t.dangerZone}</span>
              </div>
              <button 
                onClick={() => setShowWipeModal(true)}
                className="w-full py-3 bg-white border border-rose-200 text-rose-500 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 size={14} />
                {t.wipeData}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Trade Settings Section */}
      <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <button onClick={() => setIsMainGroupExpanded(!isMainGroupExpanded)} className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200"><PenTool size={20} /></div>
            <div className="text-left">
              <h2 className="text-base font-black text-slate-900 tracking-tight">{t.frequentSymbols}</h2>
              <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">{t.tradingSessions}</p>
            </div>
          </div>
          <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isMainGroupExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ${isMainGroupExpanded ? 'max-h-[2000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0'}`}>
          <div className="h-px bg-slate-50 mb-4 w-full"></div>
          <div className="space-y-3">
            <SettingSubSection id="precision" icon={<Clock size={16} />} title={t.timePrecision} active={expandedSection === 'precision'} toggle={() => setExpandedSection(expandedSection === 'precision' ? null : 'precision')} current={settings.defaultTimePrecision === 'DATE_ONLY' ? t.dateOnly : t.includeTime}>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_ONLY'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.defaultTimePrecision === 'DATE_ONLY' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><CalendarIcon size={16} /><span className="text-[9px] font-black uppercase mt-1">{t.dateOnly}</span></button>
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_TIME'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.defaultTimePrecision === 'DATE_TIME' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><Clock size={16} /><span className="text-[9px] font-black uppercase mt-1">{t.includeTime}</span></button>
              </div>
            </SettingSubSection>

            <SettingSubSection id="display" icon={<Eye size={16} />} title={t.displayMode} active={expandedSection === 'display'} toggle={() => setExpandedSection(expandedSection === 'display' ? null : 'display')} current={settings.pnlDisplayMode === 'ABBREVIATED' ? t.abbr : t.exact}>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'ABBREVIATED'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.pnlDisplayMode === 'ABBREVIATED' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><EyeOff size={16} /><span className="text-[9px] font-black uppercase mt-1">{t.abbr}</span></button>
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'EXACT'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.pnlDisplayMode === 'EXACT' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><Eye size={16} /><span className="text-[9px] font-black uppercase mt-1">{t.exact}</span></button>
              </div>
            </SettingSubSection>

            <SettingSubSection id="rrs" icon={<Target size={16} />} title={t.frequentRr} active={expandedSection === 'rrs'} toggle={() => setExpandedSection(expandedSection === 'rrs' ? null : 'rrs')} current={`${settings.frequentRrRatios.length} values`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentRrRatios.map(r => <span key={r} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black mono">{r}R<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'rr', value:r, label:`${r}R`})} /></span>)}</div>
                <div className="flex gap-1"><input type="number" step="0.1" value={newRr} onChange={e => setNewRr(e.target.value)} placeholder="New RR" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addRr} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">{t.add}</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="tags" icon={<TagIcon size={16} />} title={t.strategyTags} active={expandedSection === 'tags'} toggle={() => setExpandedSection(expandedSection === 'tags' ? null : 'tags')} current={`${settings.frequentTags.length} tags`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentTags.map(t => <span key={t} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black uppercase">#{t}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'tag', value:t, label:t})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newTag} onChange={e => setNewTag(e.target.value)} placeholder="New Tag" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addTag} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">{t.add}</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="sessions" icon={<MapPin size={16} />} title={t.tradingSessions} active={expandedSection === 'sessions'} toggle={() => setExpandedSection(expandedSection === 'sessions' ? null : 'sessions')} current={`${settings.frequentSessions.length} sessions`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentSessions.map(s => <span key={s} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black uppercase">{s}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'session', value:s, label:s})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newSession} onChange={e => setNewSession(e.target.value)} placeholder="New Session" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addSession} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">{t.add}</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="symbols" icon={<Box size={16} />} title={t.frequentSymbols} active={expandedSection === 'symbols'} toggle={() => setExpandedSection(expandedSection === 'symbols' ? null : 'symbols')} current={`${settings.frequentSymbols.length} items`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentSymbols.map(s => <span key={s} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black mono">{s}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'symbol', value:s, label:s})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newSymbol} onChange={e => setNewSymbol(e.target.value)} placeholder="New Symbol" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addSymbol} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">{t.add}</button></div>
              </div>
            </SettingSubSection>
          </div>
        </div>
      </div>

      {/* Account Info Section */}
      {userProfile && (
        <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
          <button onClick={() => setIsAccountInfoExpanded(!isAccountInfoExpanded)} className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-slate-900 text-white rounded-2xl shadow-lg shadow-slate-200"><User size={20} /></div>
              <div className="text-left">
                <h2 className="text-base font-black text-slate-900 tracking-tight">{t.accountInfo}</h2>
                <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">{t.loginAccess}</p>
              </div>
            </div>
            <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isAccountInfoExpanded ? 'rotate-180' : ''}`} />
          </button>

          <div className={`transition-all duration-300 ${isAccountInfoExpanded ? 'max-h-[1000px] opacity-100 p-5 pt-0' : 'max-h-0 opacity-0'}`}>
            <div className="h-px bg-slate-50 mb-5 w-full"></div>
            <div className="space-y-5">
              <div className="flex flex-col gap-1 px-1">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em]">{t.registeredEmail}</span>
                <span className="text-xs font-black text-blue-900 truncate">{userProfile.email}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{t.role}</span>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-blue-500" />
                    <span className="text-[11px] font-black text-slate-700 uppercase">{userProfile.role}</span>
                  </div>
                </div>
                <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{t.status}</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[11px] font-black text-slate-700 uppercase">{userProfile.status === 'ACTIVE' ? t.active : userProfile.status}</span>
                  </div>
                </div>
                <div className="col-span-2 p-4 bg-blue-50/30 rounded-2xl border border-blue-100/30 flex items-center justify-between">
                  <div>
                    <span className="block text-[8px] font-black text-blue-900/40 uppercase tracking-widest mb-1">{t.expiry}</span>
                    <div className="flex items-center gap-1.5">
                      <CalendarIcon size={12} className="text-blue-600" />
                      <span className="text-xs font-black text-blue-900/80 uppercase">
                        {formatExpiryDate(userProfile.expiryDate)}
                      </span>
                    </div>
                  </div>
                  {userProfile.expiryDate && (
                    <div className="px-2.5 py-1 bg-white border border-blue-100 rounded-lg text-[9px] font-black text-blue-600 uppercase">
                      {t.active}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="pt-6 border-t border-slate-100 mt-6">
          <button 
            onClick={onEnterAdmin}
            className="w-full flex items-center justify-between p-5 bg-amber-50 border border-amber-100 rounded-[1.5rem] hover:bg-amber-100/50 transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-amber-500 text-white rounded-2xl shadow-lg shadow-amber-200 group-active:scale-90 transition-transform"><ShieldCheck size={20} /></div>
              <div className="text-left">
                <h2 className="text-base font-black text-amber-900 tracking-tight">{t.adminPanel}</h2>
                <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest">{t.management}</p>
              </div>
            </div>
            <ShieldCheck size={20} className="text-amber-400" />
          </button>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md">
          <div className="w-full max-w-xs bg-white rounded-[2rem] p-6 text-center shadow-2xl border border-slate-200">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} /></div>
            <h3 className="text-lg font-black text-slate-900 mb-2">{t.deleteConfirm}</h3>
            <p className="text-[10px] font-bold text-slate-500 mb-6 uppercase tracking-widest leading-relaxed">{t.removing} {confirmDelete.label}</p>
            <div className="flex flex-col gap-2">
              <button onClick={executeDelete} className="w-full py-3.5 bg-rose-500 text-white font-black text-[11px] uppercase tracking-widest rounded-xl shadow-lg shadow-rose-100">{t.delete}</button>
              <button onClick={() => setConfirmDelete(null)} className="w-full py-3.5 bg-slate-100 text-slate-500 font-black text-[11px] uppercase tracking-widest rounded-xl">{t.cancel}</button>
            </div>
          </div>
        </div>
      )}

      {/* Factory Reset Confirmation */}
      {showWipeModal && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-6 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 text-center shadow-2xl border border-rose-100 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={40} strokeWidth={2.5} className="animate-pulse" />
            </div>
            
            <h3 className="text-xl font-black text-slate-900 mb-2">{t.wipeData}</h3>
            <p className="text-[11px] font-bold text-slate-500 mb-8 uppercase tracking-widest leading-relaxed">
              {t.wipeWarning}
            </p>

            <div className="space-y-4 mb-8">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.enterDelete}</p>
              <input 
                autoFocus
                type="text" 
                placeholder="DELETE" 
                value={wipeConfirmInput}
                onChange={e => setWipeConfirmInput(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-4 text-center text-sm font-black mono text-rose-600 focus:outline-none focus:ring-4 focus:ring-rose-500/10"
              />
            </div>

            <div className="flex flex-col gap-3">
              <button 
                disabled={wipeConfirmInput !== 'DELETE'}
                onClick={handleWipeAll}
                className="w-full py-4 bg-rose-500 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-200 hover:bg-rose-600 active:scale-[0.98] transition-all disabled:opacity-30 disabled:grayscale disabled:pointer-events-none"
              >
                {t.confirmWipe}
              </button>
              <button 
                onClick={() => { setShowWipeModal(false); setWipeConfirmInput(''); }}
                className="w-full py-4 bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-200 active:scale-[0.98] transition-all"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SettingSubSection = ({ icon, title, active, toggle, current, children }: any) => (
  <div className={`bg-white rounded-xl border transition-all ${active ? 'border-blue-200 ring-2 ring-blue-50' : 'border-slate-100'}`}>
    <button onClick={toggle} className="w-full flex items-center justify-between p-3.5">
      <div className="flex items-center gap-3">
        <div className={`p-1.5 rounded-lg ${active ? 'bg-blue-600 text-white' : 'bg-slate-50 text-blue-900/70'}`}>{icon}</div>
        <div className="text-left">
          <h3 className="text-[11px] font-black text-slate-900 uppercase leading-none mb-1">{title}</h3>
          <p className="text-[8px] font-black text-blue-900/60 uppercase tracking-widest leading-none">{current}</p>
        </div>
      </div>
      <ChevronDown size={14} className={`text-blue-900/50 transition-transform ${active ? 'rotate-180' : ''}`} />
    </button>
    <div className={`transition-all overflow-hidden ${active ? 'max-h-[500px] p-3.5 pt-0 opacity-100' : 'max-h-0 opacity-0'}`}>{children}</div>
  </div>
);

export default SettingsView;