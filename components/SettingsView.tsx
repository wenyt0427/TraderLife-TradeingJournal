
import React, { useState, useEffect } from 'react';
import { UserSettings, PnlDisplayMode, TimePrecisionMode } from '../types';
import { Plus, X, Box, Target, HelpCircle, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin } from 'lucide-react';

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

      <SettingSection id="tags" icon={<TagIcon size={18} />} title="標籤管理" active={expandedSection === 'tags'} toggle={() => toggleSection('tags')} current={`${settings.frequentTags.length} 個標籤`}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{settings.frequentTags.map(tag => <span key={tag} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[9px] font-black text-blue-900/70">{tag}<X size={10} className="text-blue-300 hover:text-rose-500 cursor-pointer" onClick={() => removeTag(tag)} /></span>)}</div>
          <div className="flex gap-2"><input type="text" placeholder="例如: CRT" value={newTag} onChange={e => setNewTag(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTag()} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" /><button onClick={addTag} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">新增</button></div>
        </div>
      </SettingSection>

      <SettingSection id="symbols" icon={<Box size={18} />} title="常用標的" active={expandedSection === 'symbols'} toggle={() => toggleSection('symbols')} current={`${settings.frequentSymbols.length} 個標的`}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{settings.frequentSymbols.map(s => <span key={s} className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[9px] font-black text-blue-900/70 mono">{s}<X size={10} className="text-blue-300 hover:text-rose-500 cursor-pointer" onClick={() => removeSymbol(s)} /></span>)}</div>
          <div className="flex gap-2"><input type="text" placeholder="例如: BTCUSDT" value={newSymbol} onChange={e => setNewSymbol(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSymbol()} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" /><button onClick={addSymbol} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">新增</button></div>
        </div>
      </SettingSection>

      <SettingSection id="rr" icon={<Target size={18} />} title="常用盈虧比" active={expandedSection === 'rr'} toggle={() => toggleSection('rr')} current={`${settings.frequentRrRatios.length} 個預設`}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">{settings.frequentRrRatios.map(rr => <span key={rr} className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-[9px] font-black mono">{rr}R<X size={10} className="text-emerald-300 hover:text-emerald-700 cursor-pointer" onClick={() => removeRr(rr)} /></span>)}</div>
          <div className="flex gap-2"><input type="number" step="0.1" placeholder="例如: 2.5" value={newRr} onChange={e => setNewRr(e.target.value)} onKeyDown={e => e.key === 'Enter' && addRr()} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none mono" /><button onClick={addRr} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest">新增</button></div>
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
