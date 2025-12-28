
import React, { useState } from 'react';
import { UserSettings } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, PenTool, Settings as SettingsIcon, AlertCircle, Trash2, ShieldCheck } from 'lucide-react';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
  isAdmin?: boolean;
  onEnterAdmin?: () => void;
}

type DeleteConfirmState = {
  type: 'symbol' | 'rr' | 'tag' | 'session';
  value: string | number;
  label: string;
} | null;

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings, isAdmin, onEnterAdmin }) => {
  const [isMainGroupExpanded, setIsMainGroupExpanded] = useState(true);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  
  const [newSymbol, setNewSymbol] = useState('');
  const [newRr, setNewRr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newSession, setNewSession] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<DeleteConfirmState>(null);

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

  return (
    <div className="space-y-3 pb-24">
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
