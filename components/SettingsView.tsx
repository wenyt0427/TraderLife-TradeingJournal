
import React, { useState } from 'react';
import { UserSettings } from '../types';
import { Plus, X, Box, Target, ChevronDown, Eye, EyeOff, Clock, Calendar as CalendarIcon, Tag as TagIcon, MapPin, PenTool, Settings as SettingsIcon, AlertCircle, Trash2 } from 'lucide-react';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (settings: UserSettings) => void;
}

type DeleteConfirmState = {
  type: 'symbol' | 'rr' | 'tag' | 'session';
  value: string | number;
  label: string;
} | null;

const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings }) => {
  const [isMainGroupExpanded, setIsMainGroupExpanded] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  
  const [newSymbol, setNewSymbol] = useState('');
  const [newRr, setNewRr] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newSession, setNewSession] = useState('');

  // 刪除確認狀態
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

  // 實際執行刪除的邏輯
  const executeDelete = () => {
    if (!confirmDelete) return;

    const { type, value } = confirmDelete;
    let newSettings = { ...settings };

    switch (type) {
      case 'symbol':
        newSettings.frequentSymbols = settings.frequentSymbols.filter(s => s !== value);
        break;
      case 'rr':
        newSettings.frequentRrRatios = settings.frequentRrRatios.filter(r => r !== value);
        break;
      case 'tag':
        newSettings.frequentTags = settings.frequentTags.filter(t => t !== value);
        break;
      case 'session':
        newSettings.frequentSessions = settings.frequentSessions.filter(s => s !== value);
        break;
    }

    onUpdateSettings(newSettings);
    setConfirmDelete(null);
  };

  const toggleSection = (section: string) => setExpandedSection(expandedSection === section ? null : section);

  return (
    <div className="space-y-3 pb-24 relative">
      {/* 主要設定分組：新增交易設定 */}
      <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <button 
          onClick={() => setIsMainGroupExpanded(!isMainGroupExpanded)}
          className="w-full flex items-center justify-between p-5 hover:bg-slate-50/50 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200">
              <PenTool size={20} />
            </div>
            <div className="text-left">
              <h2 className="text-base font-black text-slate-900 tracking-tight">新增交易設定</h2>
              <p className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">個人化偏好與常用預設值</p>
            </div>
          </div>
          <ChevronDown size={20} className={`text-blue-900/50 transition-transform duration-300 ${isMainGroupExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ease-in-out ${isMainGroupExpanded ? 'max-h-[2000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 pointer-events-none'}`}>
          <div className="h-px bg-slate-50 mb-4 w-full"></div>
          
          <div className="space-y-3">
            {/* 時間精度 */}
            <SettingSubSection 
              id="precision" 
              icon={<Clock size={16} />} 
              title="時間精度" 
              active={expandedSection === 'precision'} 
              toggle={() => toggleSection('precision')}
              current={settings.defaultTimePrecision === 'DATE_ONLY' ? '僅日期' : '具體時間'}
            >
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_ONLY'})} className={`flex flex-col items-center py-3 rounded-xl border transition-all ${settings.defaultTimePrecision === 'DATE_ONLY' ? 'bg-blue-600 text-white border-transparent shadow-md shadow-blue-100' : 'bg-white text-blue-900/70 border-slate-100'}`}>
                  <CalendarIcon size={16} className="mb-1" />
                  <span className="text-[9px] font-black uppercase">僅日期</span>
                </button>
                <button onClick={() => onUpdateSettings({...settings, defaultTimePrecision: 'DATE_TIME'})} className={`flex flex-col items-center py-3 rounded-xl border transition-all ${settings.defaultTimePrecision === 'DATE_TIME' ? 'bg-blue-600 text-white border-transparent shadow-md shadow-blue-100' : 'bg-white text-blue-900/70 border-slate-100'}`}>
                  <Clock size={16} className="mb-1" />
                  <span className="text-[9px] font-black uppercase">含時間</span>
                </button>
              </div>
            </SettingSubSection>

            {/* 金額顯示 */}
            <SettingSubSection 
              id="display" 
              icon={<Eye size={16} />} 
              title="金額顯示" 
              active={expandedSection === 'display'} 
              toggle={() => toggleSection('display')} 
              current={settings.pnlDisplayMode === 'ABBREVIATED' ? '簡潔縮寫' : '完整數值'}
            >
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'ABBREVIATED'})} className={`flex flex-col items-center py-3 rounded-xl border transition-all ${settings.pnlDisplayMode === 'ABBREVIATED' ? 'bg-amber-600 text-white border-transparent shadow-md shadow-amber-100' : 'bg-white text-blue-900/70 border-slate-100'}`}>
                  <EyeOff size={16} className="mb-1" />
                  <span className="text-[9px] font-black uppercase">縮寫 (+1.2k)</span>
                </button>
                <button onClick={() => onUpdateSettings({...settings, pnlDisplayMode: 'EXACT'})} className={`flex flex-col items-center py-3 rounded-xl border transition-all ${settings.pnlDisplayMode === 'EXACT' ? 'bg-amber-600 text-white border-transparent shadow-md shadow-amber-100' : 'bg-white text-blue-900/70 border-slate-100'}`}>
                  <Eye size={16} className="mb-1" />
                  <span className="text-[9px] font-black uppercase">完整 (+1,234)</span>
                </button>
              </div>
            </SettingSubSection>

            {/* 交易時段 */}
            <SettingSubSection 
              id="sessions" 
              icon={<MapPin size={16} />} 
              title="交易時段" 
              active={expandedSection === 'sessions'} 
              toggle={() => toggleSection('sessions')} 
              current={`${settings.frequentSessions.length} 個時段`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {settings.frequentSessions.map(s => (
                    <span key={s} className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 border border-blue-100 text-blue-900 rounded-lg text-[8px] font-black">
                      {s}<X size={10} className="text-blue-500 hover:text-rose-500 cursor-pointer" onClick={() => setConfirmDelete({ type: 'session', value: s, label: `時段 "${s}"` })} />
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="例如: 倫敦盤" value={newSession} onChange={e => setNewSession(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSession()} className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" />
                  <button onClick={addSession} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-transform">新增</button>
                </div>
              </div>
            </SettingSubSection>

            {/* 標籤管理 */}
            <SettingSubSection 
              id="tags" 
              icon={<TagIcon size={16} />} 
              title="標籤管理" 
              active={expandedSection === 'tags'} 
              toggle={() => toggleSection('tags')} 
              current={`${settings.frequentTags.length} 個標籤`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {settings.frequentTags.map(tag => (
                    <span key={tag} className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[8px] font-black text-blue-900/80">
                      {tag}<X size={10} className="text-blue-500 hover:text-rose-500 cursor-pointer" onClick={() => setConfirmDelete({ type: 'tag', value: tag, label: `標籤 #${tag}` })} />
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="例如: CRT" value={newTag} onChange={e => setNewTag(e.target.value)} onKeyDown={e => e.key === 'Enter' && addTag()} className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" />
                  <button onClick={addTag} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-transform">新增</button>
                </div>
              </div>
            </SettingSubSection>

            {/* 常用標的 */}
            <SettingSubSection 
              id="symbols" 
              icon={<Box size={16} />} 
              title="常用標的" 
              active={expandedSection === 'symbols'} 
              toggle={() => toggleSection('symbols')} 
              current={`${settings.frequentSymbols.length} 個標的`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {settings.frequentSymbols.map(s => (
                    <span key={s} className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg text-[8px] font-black text-blue-900/80 mono">
                      {s}<X size={10} className="text-blue-500 hover:text-rose-500 cursor-pointer" onClick={() => setConfirmDelete({ type: 'symbol', value: s, label: `標的 ${s}` })} />
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="例如: BTCUSDT" value={newSymbol} onChange={e => setNewSymbol(e.target.value)} onKeyDown={e => e.key === 'Enter' && addSymbol()} className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none" />
                  <button onClick={addSymbol} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-transform">新增</button>
                </div>
              </div>
            </SettingSubSection>

            {/* 常用盈虧比 */}
            <SettingSubSection 
              id="rr" 
              icon={<Target size={16} />} 
              title="常用盈虧比" 
              active={expandedSection === 'rr'} 
              toggle={() => toggleSection('rr')} 
              current={`${settings.frequentRrRatios.length} 個預設`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {settings.frequentRrRatios.map(rr => (
                    <span key={rr} className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg text-[8px] font-black mono">
                      {rr}R<X size={10} className="text-emerald-500 hover:text-emerald-700 cursor-pointer" onClick={() => setConfirmDelete({ type: 'rr', value: rr, label: `盈虧比 ${rr}R` })} />
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="number" step="0.1" placeholder="例如: 2.5" value={newRr} onChange={e => setNewRr(e.target.value)} onKeyDown={e => e.key === 'Enter' && addRr()} className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-[10px] font-black focus:outline-none mono" />
                  <button onClick={addRr} className="px-4 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest active:scale-95 transition-transform">新增</button>
                </div>
              </div>
            </SettingSubSection>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center pt-10 text-blue-900/40">
        <SettingsIcon size={32} />
      </div>

      {/* 刪除確認對話框 */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-xs bg-white rounded-[2rem] border border-slate-200 shadow-2xl p-6 flex flex-col items-center text-center animate-in zoom-in duration-300">
            <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight mb-2">確認要刪除嗎？</h3>
            <p className="text-[11px] font-bold text-slate-500 mb-6 leading-relaxed">
              您即將刪除 <span className="text-blue-600 font-black">{confirmDelete.label}</span>。<br />此操作無法撤銷。
            </p>
            <div className="w-full flex flex-col gap-2">
              <button 
                onClick={executeDelete}
                className="w-full py-3.5 bg-rose-500 text-white font-black text-[11px] uppercase tracking-widest rounded-xl shadow-lg shadow-rose-100 active:scale-95 transition-all flex items-center justify-center gap-2"
              >
                <Trash2 size={16} strokeWidth={2.5} /> 確認刪除
              </button>
              <button 
                onClick={() => setConfirmDelete(null)}
                className="w-full py-3.5 bg-slate-100 text-slate-500 font-black text-[11px] uppercase tracking-widest rounded-xl hover:bg-slate-200 active:scale-95 transition-all"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 內部子區塊組件
const SettingSubSection = ({ id, icon, title, active, toggle, current, children }: any) => (
  <div className={`bg-white rounded-xl border transition-all ${active ? 'border-blue-200 ring-2 ring-blue-50' : 'border-slate-100'}`}>
    <button onClick={toggle} className="w-full flex items-center justify-between p-3.5 hover:bg-slate-50/50 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`p-1.5 rounded-lg ${active ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-50 text-blue-900/70'}`}>{icon}</div>
        <div className="text-left">
          <h3 className="text-[11px] font-black text-slate-900 tracking-tight uppercase leading-none mb-1">{title}</h3>
          <p className="text-[8px] font-black text-blue-900/60 uppercase tracking-widest leading-none">{current}</p>
        </div>
      </div>
      <ChevronDown size={14} className={`text-blue-900/50 transition-transform duration-300 ${active ? 'rotate-180' : ''}`} />
    </button>
    <div className={`transition-all duration-300 ease-in-out ${active ? 'max-h-[500px] opacity-100 p-3.5 pt-0' : 'max-h-0 opacity-0 pointer-events-none'}`}>
      <div className="h-px bg-slate-50 mb-3 w-full"></div>
      {children}
    </div>
  </div>
);

export default SettingsView;
