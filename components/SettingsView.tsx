
import React, { useState } from 'react';
import { UserSettings } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, RefreshCcw, ShieldAlert } from 'lucide-react';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings }) => {
  const [newSymbol, setNewSymbol] = useState('');
  const [newRr, setNewRr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newSession, setNewSession] = useState('');
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const addSymbol = () => {
    if (!newSymbol) return;
    const upper = newSymbol.toUpperCase();
    if (!settings.frequentSymbols.includes(upper)) onUpdateSettings({ ...settings, frequentSymbols: [...settings.frequentSymbols, upper] });
    setNewSymbol('');
  };
  const removeSymbol = (symbol: string) => onUpdateSettings({ ...settings, frequentSymbols: settings.frequentSymbols.filter(s => s !== symbol) });

  const addRr = () => {
    const val = parseFloat(newRr);
    if (isNaN(val)) return;
    if (!settings.frequentRrRatios.includes(val)) onUpdateSettings({ ...settings, frequentRrRatios: [...settings.frequentRrRatios, val].sort((a, b) => a - b) });
    setNewRr('');
  };
  const removeRr = (rr: number) => onUpdateSettings({ ...settings, frequentRrRatios: settings.frequentRrRatios.filter(r => r !== rr) });

  const addTag = () => {
    if (!newTag) return;
    if (!settings.frequentTags.includes(newTag)) onUpdateSettings({ ...settings, frequentTags: [...settings.frequentTags, newTag] });
    setNewTag('');
  };
  const removeTag = (tag: string) => onUpdateSettings({ ...settings, frequentTags: settings.frequentTags.filter(t => t !== tag) });

  const addSession = () => {
    if (!newSession) return;
    if (!settings.frequentSessions.includes(newSession)) onUpdateSettings({ ...settings, frequentSessions: [...settings.frequentSessions, newSession] });
    setNewSession('');
  };
  const removeSession = (session: string) => onUpdateSettings({ ...settings, frequentSessions: settings.frequentSessions.filter(s => s !== session) });

  const toggleSection = (section: string) => setExpandedSection(expandedSection === section ? null : section);

  // 強制重置 App 的 Service Worker 與快取，解決 404 問題
  const handleResetApp = async () => {
    if (confirm('確定要執行修復嗎？這將重啟 App 並強制刷新緩存（您的交易紀錄不會消失，因為它們存在 LocalStorage）。')) {
      try {
        // 1. 註銷所有 Service Workers
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          for (let registration of registrations) {
            await registration.unregister();
          }
        }
        // 2. 刪除所有 Caches
        const cacheNames = await caches.keys();
        for (let name of cacheNames) {
          await caches.delete(name);
        }
        // 3. 強制重新導向至首頁
        window.location.href = window.location.origin + window.location.pathname + '?reset=' + Date.now();
      } catch (e) {
        window.location.reload();
      }
    }
  };

  return (
    <div className="space-y-3 pb-24">
      <SettingSection 
        id="precision" 
        icon={<Clock size={18} />} 
        title="時間精度" 
        active={expandedSection === 'precision'} 
        toggle={() => toggleSection('precision')}
        current={settings.defaultTimePrecision === 'DATE_ONLY' ? '僅日期' : '具體時間'}
      >
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_ONLY'})} className={`flex flex-col items-center py-4 rounded-xl border transition-all ${settings.defaultTimePrecision === 'DATE_ONLY' ? 'bg-blue-600 text-white border-transparent' : 'bg-slate-50 text-blue-900/40 border-slate-100'}`}><CalendarIcon size={18} className="mb-1" /><span className="text-[10px] font-black uppercase">僅日期</span></button>
          <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_TIME'})} className={`flex flex-col items-center py-4 rounded-xl border transition-all ${settings.defaultTimePrecision === 'DATE_TIME' ? 'bg-blue-600 text-white border-transparent' : 'bg-slate-50 text-blue-900/40 border-slate-100'}`}><Clock size={18} className="mb-1" /><span className="text-[10px] font-black uppercase">含時間</span></button>
        </div>
      </SettingSection>

      <SettingSection id="display" icon={<Eye size={18} />} title="金額顯示" active={expandedSection === 'display'} toggle={() => toggleSection('display')} current={settings.pnlDisplayMode === 'ABBREVIATED' ? '簡潔縮寫' : '完整數值'}>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'ABBREVIATED'})} className={`flex flex-col items-center py-4 rounded-xl border transition-all ${settings.pnlDisplayMode === 'ABBREVIATED' ? 'bg-amber-600 text-white border-transparent' : 'bg-slate-50 text-blue-900/40 border-slate-100'}`}><EyeOff size={18} className="mb-1" /><span className="text-[10px] font-black uppercase">縮寫 (+1.2k)</span></button>
          <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'EXACT'})} className={`flex flex-col items-center py-4 rounded-xl border transition-all ${settings.pnlDisplayMode === 'EXACT' ? 'bg-amber-600 text-white border-transparent' : 'bg-slate-50 text-blue-900/40 border-slate-100'}`}><Eye size={18} className="mb-1" /><span className="text-[10px] font-black uppercase">完整 (+1,234)</span></button>
        </div>
      </SettingSection>

      <SettingSection id="sessions" icon={<MapPin size={18} />} title="交易時段" active={expandedSection === 'sessions'} toggle={() => toggleSection('sessions')} current={`${settings.frequentSessions.length} 個時段`}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{settings.frequentSessions.map(s => <span key={s} className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-100 text-blue-900 rounded-lg text-[9px] font-black">{s}<X size={10} className="text-blue-300 hover:text-rose-500 cursor-pointer" onClick={() => removeSession(s)} /></span>)}</div>
          <div className="flex gap-2"><input type="text" placeholder="例如: 倫敦盤" value={newSession} onChange={e => setNewSession(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSession()} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" /><button onClick={addSession} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">新增</button></div>
        </div>
      </SettingSection>

      <SettingSection id="system" icon={<ShieldAlert size={18} />} title="系統修復" active={expandedSection === 'system'} toggle={() => toggleSection('system')} current="疑難排解與重置">
        <div className="space-y-3">
          <p className="text-[9px] font-black text-slate-400 uppercase leading-relaxed">如果您的 App 下載後出現 404 錯誤、白屏或內容不更新，請點擊下方按鈕強制修復並重啟。</p>
          <button 
            onClick={handleResetApp} 
            className="w-full flex items-center justify-center gap-2 py-4 bg-rose-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-rose-100 active:scale-95 transition-all"
          >
            <RefreshCcw size={14} /> 強制清理快取並修復
          </button>
        </div>
      </SettingSection>
    </div>
  );
};

const SettingSection = ({ id, icon, title, active, toggle, current, children }: any) => (
  <div className={`glass-card rounded-2xl shadow-sm transition-all overflow-hidden ${active ? 'ring-1 ring-blue-500/20' : ''}`}>
    <button onClick={toggle} className="w-full flex items-center justify-between p-4 hover:bg-slate-50/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-xl ${active ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'}`}>{icon}</div>
        <div className="text-left">
          <h3 className="text-sm font-black text-slate-900 tracking-tight">{title}</h3>
          <p className="text-[8px] font-black text-blue-900/40 uppercase tracking-widest">{current}</p>
        </div>
      </div>
      <ChevronDown size={16} className={`text-blue-900/30 transition-transform ${active ? 'rotate-180' : ''}`} />
    </button>
    <div className={`transition-all duration-300 ease-in-out ${active ? 'max-h-[500px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 p-0'}`}>
      <div className="h-px bg-slate-100 mb-4 w-full"></div>
      {children}
    </div>
  </div>
);

export default SettingsView;
