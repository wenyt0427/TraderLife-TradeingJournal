import React, { useMemo } from 'react';
import { CloudDownload, RefreshCw, Database, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { SyncProgress, Language } from '../types';
import { translations } from '../translations';

interface RecoveryModalProps {
  onRestore: () => void;
  onCancel: () => void;
  isLoading: boolean;
  backupInfo: { date: string; count: number; size?: string } | null;
  syncProgress?: SyncProgress;
  language?: Language;
}

const RecoveryModal: React.FC<RecoveryModalProps> = ({ onRestore, onCancel, isLoading, backupInfo, syncProgress, language = 'zh-TW' }) => {
  const t = translations[language] || translations['zh-TW'];

  const formatSize = (bytesStr?: string) => {
    if (!bytesStr) return 'N/A';
    const bytes = parseInt(bytesStr);
    if (isNaN(bytes)) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-[3000] bg-slate-950/40 backdrop-blur-xl flex items-center justify-center p-6 animate-in fade-in duration-500">
      <div className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 text-center shadow-2xl border border-slate-100 animate-in zoom-in duration-300">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 transition-all ${isLoading ? 'bg-blue-50 text-blue-500' : 'bg-emerald-50 text-emerald-500'}`}>
          {isLoading ? <RefreshCw size={40} className="animate-spin" /> : <Database size={40} />}
        </div>
        
        <h3 className="text-xl font-black text-slate-900 mb-2">{backupInfo ? t.foundBackup : t.searchingBackup}</h3>
        <div className="text-[11px] font-bold text-slate-500 mb-8 uppercase tracking-widest leading-relaxed">
          {backupInfo ? (
            <div className="space-y-2 mt-2">
              <span className="text-emerald-600 block">
                {t.backupTime}：{new Date(backupInfo.date).toLocaleString()}<br/>
                {t.totalTrades}：{backupInfo.count} <br/>
                {t.fileSize}：{formatSize(backupInfo.size)}
              </span>
              <p className="text-rose-500 text-[10px] mt-4 font-black">
                {t.overwriteWarning}
              </p>
            </div>
          ) : (
            <span className="text-blue-500 block mt-2 animate-pulse">{t.vaultConnection}</span>
          )}
        </div>

        {backupInfo && !isLoading && (
          <div className="flex flex-col gap-3">
            <button 
              onClick={onRestore}
              className="w-full py-4 bg-blue-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <CloudDownload size={18} strokeWidth={3} /> {t.confirmRestore}
            </button>
            <button 
              onClick={onCancel}
              className="w-full py-4 bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-[0.2em] rounded-2xl hover:bg-slate-200 active:scale-[0.98] transition-all"
            >
              {t.cancelReturn}
            </button>
          </div>
        )}
        
        {isLoading && (
          <div className="py-4 space-y-3">
            <div className="flex items-center justify-between text-[10px] font-black text-blue-600 uppercase">
              <span>{syncProgress?.message || t.syncing}</span>
              <span className="mono">{syncProgress?.percentage || 0}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 transition-all duration-300 ease-out" 
                style={{ width: `${syncProgress?.percentage || 0}%` }}
              ></div>
            </div>
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">{t.rebuildingDB}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecoveryModal;