import React, { useState } from 'react';
import { UserSettings, UserProfile, SyncStatus, SyncProgress } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, PenTool, Settings as SettingsIcon, AlertCircle, Trash2, ShieldCheck, User, Calendar, Cloud, RefreshCw, CheckCircle2, AlertTriangle, CloudDownload, CloudAlert, Key } from 'lucide-react';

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
  if (!bytesStr) return '未知';
  const bytes = parseInt(bytesStr);
  if (isNaN(bytes)) return '未知';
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
    if (!date) return '永久授權';
    const d = new Date(date);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const isSyncing = syncStatus === 'SYNCING' || isRecovering;

  return (
    <div className="space-y-4 pb-24">
      {/* 雲端備份區塊 */}
      <div className={`glass-card rounded-[1.5rem] shadow-sm border transition-all duration-500 overflow-hidden ${syncStatus === 'UNAUTHORIZED' ? 'border-rose-300 ring-4 ring-rose-500/10' : 'border-slate-100'}`}>
        <button onClick={() => setIsCloudExpanded(!isCloudExpanded)} className={`w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-50/30' : ''}`}>
          <div className="flex items-center gap-4">
            <div className={`p-2.5 rounded-2xl shadow-lg transition-all ${isSyncing ? 'bg-blue-600 text-white animate-pulse' : syncStatus === 'SUCCESS' ? 'bg-emerald-500 text-white' : syncStatus === 'UNAUTHORIZED' ? 'bg-rose-600 text-white ring-4 ring-rose-500/30 animate-bounce' : 'bg-slate-900 text-white'}`}>
              {isRecovering ? <CloudDownload size={20} /> : isSyncing ? <RefreshCw size={20} className="animate-spin" /> : syncStatus === 'UNAUTHORIZED' ? <CloudAlert size={20} /> : <Cloud size={20} />}
            </div>
            <div className="text-left">
              <h2 className={`text-base font-black tracking-tight ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-slate-900'}`}>雲端備份與同步</h2>
              <p className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-500 animate-pulse' : 'text-blue-900/70'}`}>
                {syncStatus === 'UNAUTHORIZED' ? '⚠️ 需要重新授權 Google 帳號' : isRecovering ? '正在拉取雲端備份...' : isSyncing ? '正在傳輸數據...' : syncStatus === 'SUCCESS' ? '備份已更新' : 'Google Drive 個人庫備份'}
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
                  <span className="text-xs font-black text-white uppercase tracking-widest block">Google 授權已失效</span>
                  <p className="text-[10px] text-rose-100 font-bold leading-relaxed uppercase">
                    背景同步與雲端還原功能目前無法運作。<br/>請立即點擊下方按鈕重新登入 Google 帳號以保護您的交易數據。
                  </p>
                </div>
              </div>
            )}

            {isSyncing && (
              <div className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl animate-in fade-in duration-300">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{syncProgress.message || '連線中...'}</span>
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
                <span className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-slate-500'}`}>最後同步時間</span>
                <span className={`text-[10px] font-black mono ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-slate-900'}`}>{settings.lastSyncedAt ? new Date(settings.lastSyncedAt).toLocaleString() : '從未同步'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`text-[9px] font-black uppercase tracking-widest ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-400' : 'text-slate-500'}`}>目前使用容量 / 目前剩餘容量</span>
                <span className={`text-[10px] font-black mono ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-600' : 'text-blue-600'}`}>{formatSize(settings.cloudUsedSize)} / {formatSize(settings.cloudLimitSize)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest ml-1">自動同步頻率 (Auto Sync)</label>
                <select 
                  value={settings.autoSyncInterval ?? 30} 
                  onChange={e => onUpdateSettings({...settings, autoSyncInterval: parseInt(e.target.value)})}
                  className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-[10px] font-black text-slate-900 focus:outline-none"
                >
                  <option value={0}>手動同步 (關閉自動)</option>
                  <option value={30}>30 秒</option>
                  <option value={60}>1 分鐘</option>
                  <option value={300}>5 分鐘</option>
                  <option value={600}>10 分鐘</option>
                </select>
              </div>

              <button 
                onClick={onAuthorize}
                disabled={isSyncing}
                className={`py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50 ${syncStatus === 'UNAUTHORIZED' ? 'bg-rose-600 text-white ring-8 ring-rose-500/10 animate-pulse' : 'bg-slate-900 text-white'}`}
              >
                <Key size={18} strokeWidth={3} />
                {syncStatus === 'UNAUTHORIZED' ? '立即重新授權 Google 帳號' : 'Google 帳號授權 (Authorize)'}
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={onManualSync}
                  disabled={isSyncing || syncStatus === 'UNAUTHORIZED'}
                  className="py-4 bg-slate-100 text-slate-900 border border-slate-200 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-30 disabled:grayscale"
                >
                  {isSyncing && !isRecovering ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                  手動同步備份
                </button>
                <button 
                  onClick={onRestoreBackup}
                  disabled={isSyncing || syncStatus === 'UNAUTHORIZED'}
                  className="py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-30 disabled:grayscale"
                >
                  {isRecovering ? <RefreshCw size={14} className="animate-spin" /> : <CloudDownload size={14} />}
                  還原雲端數據
                </button>
              </div>
            </div>
            
            <p className={`text-[8px] font-bold uppercase tracking-tighter leading-relaxed ${syncStatus === 'UNAUTHORIZED' ? 'text-rose-500' : 'text-slate-400'}`}>
              * {syncStatus === 'UNAUTHORIZED' ? '請先完成「重新授權」以解鎖同步與還原按鈕。' : '您必須先完成「Google 帳號授權」才能進行手動同步或還原。'}
            </p>

            <div className="pt-6 border-t border-slate-100">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle size={14} className="text-rose-500" />
                <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Danger Zone</span>
              </div>
              <button 
                onClick={() => setShowWipeModal(true)}
                className="w-full py-3 bg-white border border-rose-200 text-rose-500 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 size={14} />
                清空所有交易資料 (WIPE ALL DATA)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 交易設定區塊 */}
      <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <button onClick={() => setIsMainGroupExpanded(!isMainGroupExpanded)} className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200"><PenTool size={20} /></div>
            <div className="text-left">
              <h2 className="text-base font-black text-slate-900 tracking-tight">新增交易設定</h2>
              <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">個人化偏好與常用預設值</p>
            </div>
          </div>
          <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isMainGroupExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ${isMainGroupExpanded ? 'max-h-[2000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0'}`}>
          <div className="h-px bg-slate-50 mb-4 w-full"></div>
          <div className="space-y-3">
            <SettingSubSection id="precision" icon={<Clock size={16} />} title="時間精度" active={expandedSection === 'precision'} toggle={() => setExpandedSection(expandedSection === 'precision' ? null : 'precision')} current={settings.defaultTimePrecision === 'DATE_ONLY' ? '僅日期' : '具體時間'}>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_ONLY'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.defaultTimePrecision === 'DATE_ONLY' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><CalendarIcon size={16} /><span className="text-[9px] font-black uppercase mt-1">僅日期</span></button>
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_TIME'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.defaultTimePrecision === 'DATE_TIME' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><Clock size={16} /><span className="text-[9px] font-black uppercase mt-1">含時間</span></button>
              </div>
            </SettingSubSection>

            <SettingSubSection id="display" icon={<Eye size={16} />} title="金額顯示" active={expandedSection === 'display'} toggle={() => setExpandedSection(expandedSection === 'display' ? null : 'display')} current={settings.pnlDisplayMode === 'ABBREVIATED' ? '簡潔縮寫' : '完整數值'}>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'ABBREVIATED'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.pnlDisplayMode === 'ABBREVIATED' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><EyeOff size={16} /><span className="text-[9px] font-black uppercase mt-1">縮寫 (+1.2k)</span></button>
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'EXACT'})} className={`flex flex-col items-center py-3 rounded-xl border ${settings.pnlDisplayMode === 'EXACT' ? 'bg-blue-600 text-white border-transparent' : 'bg-white text-blue-900/70 border-slate-100'}`}><Eye size={16} /><span className="text-[9px] font-black uppercase mt-1">完整 (+1,234)</span></button>
              </div>
            </SettingSubSection>

            <SettingSubSection id="rrs" icon={<Target size={16} />} title="常用盈虧比" active={expandedSection === 'rrs'} toggle={() => setExpandedSection(expandedSection === 'rrs' ? null : 'rrs')} current={`${settings.frequentRrRatios.length} 個數值`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentRrRatios.map(r => <span key={r} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black mono">{r}R<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'rr', value:r, label:`${r}R`})} /></span>)}</div>
                <div className="flex gap-1"><input type="number" step="0.1" value={newRr} onChange={e => setNewRr(e.target.value)} placeholder="新數值" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addRr} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">新增</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="tags" icon={<TagIcon size={16} />} title="策略標籤" active={expandedSection === 'tags'} toggle={() => setExpandedSection(expandedSection === 'tags' ? null : 'tags')} current={`${settings.frequentTags.length} 個標籤`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentTags.map(t => <span key={t} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black uppercase">#{t}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'tag', value:t, label:t})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newTag} onChange={e => setNewTag(e.target.value)} placeholder="新標籤" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addTag} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">新增</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="sessions" icon={<MapPin size={16} />} title="交易時段" active={expandedSection === 'sessions'} toggle={() => setExpandedSection(expandedSection === 'sessions' ? null : 'sessions')} current={`${settings.frequentSessions.length} 個時段`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentSessions.map(s => <span key={s} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black uppercase">{s}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'session', value:s, label:s})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newSession} onChange={e => setNewSession(e.target.value)} placeholder="新時段" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addSession} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">新增</button></div>
              </div>
            </SettingSubSection>

            <SettingSubSection id="symbols" icon={<Box size={16} />} title="常用標的" active={expandedSection === 'symbols'} toggle={() => setExpandedSection(expandedSection === 'symbols' ? null : 'symbols')} current={`${settings.frequentSymbols.length} 個標的`}>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">{settings.frequentSymbols.map(s => <span key={s} className="flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg text-[8px] font-black mono">{s}<X size={10} className="text-slate-400 cursor-pointer" onClick={() => setConfirmDelete({type:'symbol', value:s, label:s})} /></span>)}</div>
                <div className="flex gap-1"><input type="text" value={newSymbol} onChange={e => setNewSymbol(e.target.value)} placeholder="新標的" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[10px] font-black focus:outline-none"/><button onClick={addSymbol} className="px-4 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase">新增</button></div>
              </div>
            </SettingSubSection>
          </div>
        </div>
      </div>

      {/* 帳號資訊區塊 */}
      {userProfile && (
        <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
          <button onClick={() => setIsAccountInfoExpanded(!isAccountInfoExpanded)} className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors">
            <div className="flex items-center gap-4">
              <div className="p-2.5 bg-slate-900 text-white rounded-2xl shadow-lg shadow-slate-200"><User size={20} /></div>
              <div className="text-left">
                <h2 className="text-base font-black text-slate-900 tracking-tight">帳號資訊 (ACCOUNT INFO)</h2>
                <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">目前登入與授權狀態</p>
              </div>
            </div>
            <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isAccountInfoExpanded ? 'rotate-180' : ''}`} />
          </button>

          <div className={`transition-all duration-300 ${isAccountInfoExpanded ? 'max-h-[1000px] opacity-100 p-5 pt-0' : 'max-h-0 opacity-0'}`}>
            <div className="h-px bg-slate-50 mb-5 w-full"></div>
            <div className="space-y-5">
              <div className="flex flex-col gap-1 px-1">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em]">Registered Email</span>
                <span className="text-xs font-black text-blue-900 truncate">{userProfile.email}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">權限等級</span>
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-blue-500" />
                    <span className="text-[11px] font-black text-slate-700 uppercase">{userProfile.role}</span>
                  </div>
                </div>
                <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100/50">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">帳號狀態</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[11px] font-black text-slate-700 uppercase">{userProfile.status}</span>
                  </div>
                </div>
                <div className="col-span-2 p-4 bg-blue-50/30 rounded-2xl border border-blue-100/30 flex items-center justify-between">
                  <div>
                    <span className="block text-[8px] font-black text-blue-900/40 uppercase tracking-widest mb-1">授權到期日期</span>
                    <div className="flex items-center gap-1.5">
                      <Calendar size={12} className="text-blue-600" />
                      <span className="text-xs font-black text-blue-900/80 uppercase">
                        {formatExpiryDate(userProfile.expiryDate)}
                      </span>
                    </div>
                  </div>
                  {userProfile.expiryDate && (
                    <div className="px-2.5 py-1 bg-white border border-blue-100 rounded-lg text-[9px] font-black text-blue-600 uppercase">
                      ACTIVE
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
                <h2 className="text-base font-black text-amber-900 tracking-tight">進入管理控制台</h2>
                <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest">使用者管理與權限分配</p>
              </div>
            </div>
            <ShieldCheck size={20} className="text-amber-400" />
          </button>
        </div>
      )}

      {/* 常規刪除確認 */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md">
          <div className="w-full max-w-xs bg-white rounded-[2rem] p-6 text-center shadow-2xl border border-slate-200">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} /></div>
            <h3 className="text-lg font-black text-slate-900 mb-2">確認要刪除嗎？</h3>
            <p className="text-[10px] font-bold text-slate-500 mb-6 uppercase tracking-widest leading-relaxed">即將移除：{confirmDelete.label}</p>
            <div className="flex flex-col gap-2">
              <button onClick={executeDelete} className="w-full py-3.5 bg-rose-500 text-white font-black text-[11px] uppercase tracking-widest rounded-xl shadow-lg shadow-rose-100">確認刪除</button>
              <button onClick={() => setConfirmDelete(null)} className="w-full py-3.5 bg-slate-100 text-slate-500 font-black text-[11px] uppercase tracking-widest rounded-xl">取消</button>
            </div>
          </div>
        </div>
      )}

      {/* 工廠重置確認 */}
      {showWipeModal && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-6 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 text-center shadow-2xl border border-rose-100 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle size={40} strokeWidth={2.5} className="animate-pulse" />
            </div>
            
            <h3 className="text-xl font-black text-slate-900 mb-2">永久抹除所有資料？</h3>
            <p className="text-[11px] font-bold text-slate-500 mb-8 uppercase tracking-widest leading-relaxed">
              此操作將<span className="text-rose-600">永久刪除</span>本地與雲端所有的交易紀錄與截圖，動作無法復原。
            </p>

            <div className="space-y-4 mb-8">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">請輸入 <span className="text-slate-900 select-all">DELETE</span> 以確認執行</p>
              <input 
                autoFocus
                type="text" 
                placeholder="輸入 DELETE" 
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
                確認永久刪除 (WIPE)
              </button>
              <button 
                onClick={() => { setShowWipeModal(false); setWipeConfirmInput(''); }}
                className="w-full py-4 bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-200 active:scale-[0.98] transition-all"
              >
                取消並返回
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