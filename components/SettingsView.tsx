import React, { useState } from 'react';
import { 
  EmailAuthProvider, 
  reauthenticateWithCredential, 
  updatePassword 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { auth } from '../firebase';
import { UserSettings, UserProfile } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, PenTool, Settings as SettingsIcon, AlertCircle, Trash2, ShieldCheck, UserCircle, Key, Lock, CheckCircle2, Shield, History } from 'lucide-react';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  isAdmin?: boolean;
  onEnterAdmin?: () => void;
  userProfile?: UserProfile | null;
}

type DeleteConfirmState = {
  type: 'symbol' | 'rr' | 'tag' | 'session';
  value: string | number;
  label: string;
} | null;

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings, isAdmin, onEnterAdmin, userProfile }) => {
  const [isMainGroupExpanded, setIsMainGroupExpanded] = useState(false);
  const [isAccountGroupExpanded, setIsAccountGroupExpanded] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  
  const [newSymbol, setNewSymbol] = useState('');
  const [newRr, setNewRr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newSession, setNewSession] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<DeleteConfirmState>(null);

  // 密碼重設狀態
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);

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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdMessage(null);

    if (newPassword !== confirmNewPassword) {
      setPwdError("新密碼與確認密碼不符。");
      return;
    }

    if (newPassword.length < 6) {
      setPwdError("新密碼長度至少需要 6 位數。");
      return;
    }

    setPwdLoading(true);
    const user = auth.currentUser;
    if (!user || !user.email) {
      setPwdError("用戶未登入。");
      setPwdLoading(false);
      return;
    }

    try {
      const credential = EmailAuthProvider.credential(user.email, oldPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setPwdMessage("密碼重設成功！");
      setOldPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setIsResettingPassword(false), 2000);
    } catch (error: any) {
      if (error.code === 'auth/wrong-password') {
        setPwdError("舊密碼錯誤。");
      } else {
        setPwdError(error.message || "密碼重設失敗。");
      }
    } finally {
      setPwdLoading(false);
    }
  };

  const getRemainingDays = (expiryDate: string | null) => {
    if (!expiryDate) return "永久授權";
    const now = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "已過期";
    return `${diffDays} 天`;
  };

  const getUsageDuration = (createdAt: string | undefined) => {
    if (!createdAt) return "未知";
    const now = new Date();
    const start = new Date(createdAt);
    const diffMs = Math.max(0, now.getTime() - start.getTime());
    
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${days}天 ${hours}時 ${minutes}分`;
  };

  return (
    <div className="space-y-3 pb-24">
      {/* 新增交易設定 (放在第一個) */}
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

        <div className={`transition-all duration-300 ${isMainGroupExpanded ? 'max-h-[2000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 overflow-hidden'}`}>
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

      {/* 管理控制台 (放在第二個) */}
      {isAdmin && (
        <div className="pt-2">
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

      {/* 帳號設定區域 (放在第三個) */}
      <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <button onClick={() => setIsAccountGroupExpanded(!isAccountGroupExpanded)} className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-slate-900 text-white rounded-2xl shadow-lg"><UserCircle size={20} /></div>
            <div className="text-left">
              <h2 className="text-base font-black text-slate-900 tracking-tight">帳號設定</h2>
              <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">個人權限與安全資訊</p>
            </div>
          </div>
          <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isAccountGroupExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ${isAccountGroupExpanded ? 'max-h-[1000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 overflow-hidden'}`}>
          <div className="h-px bg-slate-50 mb-4 w-full"></div>
          <div className="space-y-3">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield size={18} className="text-blue-600" />
                <div className="text-left">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest">目前的權限</span>
                  <span className="text-xs font-black text-slate-900 uppercase">{userProfile?.role || 'USER'}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest">剩餘天數</span>
                <span className={`text-xs font-black mono ${userProfile?.expiryDate ? 'text-blue-600' : 'text-amber-500'}`}>
                  {getRemainingDays(userProfile?.expiryDate || null)}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CalendarIcon size={18} className="text-blue-600" />
                <div className="text-left">
                  <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest">註冊日期</span>
                  <span className="text-xs font-black text-slate-900 uppercase">
                    {userProfile?.createdAt ? new Date(userProfile.createdAt).toLocaleDateString() : '未知'}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-[8px] font-black text-slate-400 uppercase tracking-widest">已使用時長</span>
                <span className="text-xs font-black text-blue-600 mono">
                  {getUsageDuration(userProfile?.createdAt)}
                </span>
              </div>
            </div>

            <button 
              onClick={() => setIsResettingPassword(!isResettingPassword)}
              className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Key size={18} className="text-slate-400" />
                <span className="text-xs font-black text-slate-900 uppercase">重設登入密碼</span>
              </div>
              <ChevronDown size={14} className={`text-slate-400 transition-transform ${isResettingPassword ? 'rotate-180' : ''}`} />
            </button>

            {isResettingPassword && (
              <form onSubmit={handleResetPassword} className="bg-slate-50 p-5 rounded-2xl border border-blue-50 space-y-4 animate-in slide-in-from-top-2 duration-300">
                {pwdError && <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 text-[10px] font-bold rounded-xl flex items-center gap-2"><AlertCircle size={14}/> {pwdError}</div>}
                {pwdMessage && <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-bold rounded-xl flex items-center gap-2"><CheckCircle2 size={14}/> {pwdMessage}</div>}
                
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">舊密碼</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input required type={showOldPwd ? "text" : "password"} value={oldPassword} onChange={e => setOldPassword(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-10 text-xs font-black focus:outline-none" />
                    <button type="button" onClick={() => setShowOldPwd(!showOldPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showOldPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">新密碼</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-400" size={14} />
                    <input required type={showNewPwd ? "text" : "password"} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-10 text-xs font-black focus:outline-none" />
                    <button type="button" onClick={() => setShowNewPwd(!showNewPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showNewPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black text-slate-500 uppercase tracking-widest ml-1">確認新密碼</label>
                  <div className="relative">
                    <CheckCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-400" size={14} />
                    <input required type={showConfirmPwd ? "text" : "password"} value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-10 text-xs font-black focus:outline-none" />
                    <button type="button" onClick={() => setShowConfirmPwd(!showConfirmPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                      {showConfirmPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <button disabled={pwdLoading} type="submit" className="w-full py-3 bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest rounded-xl shadow-lg shadow-blue-100 active:scale-95 transition-all">
                  {pwdLoading ? "更新中..." : "儲存新密碼"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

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