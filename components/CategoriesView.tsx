import React, { useState, useMemo, useEffect } from 'react';
import { Trade, UserSettings, Strategy, AppMode } from '../types';
import { Tag as TagIcon, Search, Filter, Hash, ChevronRight, TrendingUp, TrendingDown, Image as ImageIcon, ChevronDown, AlertTriangle, ChevronLeft } from 'lucide-react';
import { translations } from '../translations';

interface CategoriesViewProps {
  trades: Trade[];
  onSelectTrade: (trade: Trade) => void;
  settings?: UserSettings;
  strategies?: Strategy[];
  appMode?: AppMode;
}

const CategoriesView: React.FC<CategoriesViewProps> = ({ trades, onSelectTrade, settings, strategies, appMode }) => {
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // 策略模式下的目前策略索引
  const [activeStrategyIndex, setActiveStrategyIndex] = useState(0);

  const lang = settings?.language || 'zh-TW';
  const t = translations[lang] || translations['zh-TW'];

  const isStrategyMode = appMode === 'STRATEGY';
  const hasStrategies = strategies && strategies.length > 0;

  // 一般模式下的標籤數據
  const tagData = useMemo(() => {
    if (isStrategyMode) return [];
    const counts: Record<string, number> = {};
    trades.forEach(trade => {
      trade.tags?.forEach(tag => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
  }, [trades, isStrategyMode]);

  const currentStrategy = useMemo(() => {
    if (isStrategyMode && hasStrategies) {
      return strategies[activeStrategyIndex];
    }
    return null;
  }, [isStrategyMode, hasStrategies, strategies, activeStrategyIndex]);

  const filteredTrades = useMemo(() => {
    return trades.filter(trade => {
      const matchesSearch = isStrategyMode ? true : (trade.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          trade.strategy.toLowerCase().includes(searchQuery.toLowerCase()));
      
      let matchesTags = false;
      if (isStrategyMode) {
        // 策略模式：過濾條件根據當前卡片的策略名稱
        matchesTags = !currentStrategy || trade.strategy === currentStrategy.name;
      } else {
        // 一般模式：過濾條件匹配 trade.tags 陣列
        matchesTags = selectedTags.length === 0 || 
                         selectedTags.every(tag => trade.tags?.includes(tag));
      }
      
      return matchesSearch && matchesTags;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trades, selectedTags, searchQuery, currentStrategy, isStrategyMode]);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const nextStrategy = () => {
    if (!strategies) return;
    setActiveStrategyIndex(prev => (prev + 1) % strategies.length);
  };

  const prevStrategy = () => {
    if (!strategies) return;
    setActiveStrategyIndex(prev => (prev - 1 + strategies.length) % strategies.length);
  };

  return (
    <div className="space-y-4 pb-24 animate-in fade-in duration-500">
      {/* 搜尋列 - 僅在非策略模式顯示 */}
      {!isStrategyMode && (
        <div className="glass-card rounded-[1.5rem] shadow-xl shadow-slate-200/50 overflow-hidden border border-slate-100">
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-900/70" size={14} />
              <input 
                type="text" 
                placeholder={t.searchPlaceholder} 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 pl-11 pr-4 text-[11px] font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </div>
          </div>
        </div>
      )}

      {/* 策略模式卡片切換器 或 一般標籤雲 */}
      {isStrategyMode ? (
        <div className="px-1">
          {hasStrategies ? (
            <div className="relative group">
              <div className="bg-emerald-50/50 rounded-[1.5rem] p-3.5 shadow-xl border border-emerald-100 overflow-hidden relative">
                {/* 背景裝飾 - 改為淺色系翡翠綠 */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-200/20 blur-3xl rounded-full -mr-8 -mt-8"></div>
                <div className="absolute bottom-0 left-0 w-20 h-20 bg-teal-100/30 blur-3xl rounded-full -ml-8 -mb-8"></div>
                
                <div className="relative z-10 flex items-center justify-between">
                  <button 
                    onClick={prevStrategy}
                    className="p-1.5 bg-white border border-emerald-100 text-emerald-600 hover:bg-emerald-50 rounded-full transition-all active:scale-90 shadow-sm"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div className="text-center flex flex-col items-center gap-0.5 mx-2 min-w-0">
                    <span className="text-[7px] font-black text-emerald-600/60 uppercase tracking-[0.4em] mb-0.5">Current Strategy</span>
                    <h3 className="text-lg font-black text-emerald-950 tracking-tighter uppercase truncate w-full leading-tight">
                      {currentStrategy?.name}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1">
                       <div className="px-1.5 py-0.5 bg-emerald-600 text-white rounded-md text-[7px] font-black uppercase tracking-widest shadow-sm shadow-emerald-100">
                         {filteredTrades.length} Records
                       </div>
                       <div className="w-0.5 h-0.5 bg-emerald-200 rounded-full"></div>
                       <span className="text-[7px] font-black text-emerald-600/40 uppercase tracking-widest mono">
                         {activeStrategyIndex + 1} / {strategies.length}
                       </span>
                    </div>
                  </div>

                  <button 
                    onClick={nextStrategy}
                    className="p-1.5 bg-white border border-emerald-100 text-emerald-600 hover:bg-emerald-50 rounded-full transition-all active:scale-90 shadow-sm"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 bg-slate-50 border border-dashed border-slate-200 rounded-[2rem] text-center">
              <AlertTriangle className="mx-auto text-slate-300 mb-2" size={24} />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t.noStrategies}</p>
            </div>
          )}
        </div>
      ) : (
        /* 一般模式標籤雲 */
        <div className="glass-card rounded-[1.5rem] shadow-sm border border-slate-100 p-4">
           <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-[9px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-1.5">
                <TagIcon size={11} className="text-blue-500" /> {t.tagCloud}
              </h3>
              {selectedTags.length > 0 && (
                <button 
                  onClick={() => setSelectedTags([])}
                  className="text-[8px] font-black text-blue-500 uppercase hover:underline"
                >
                  {t.clearAll} ({selectedTags.length})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tagData.length > 0 ? tagData.map(({ tag, count }) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all border ${
                    selectedTags.includes(tag) 
                    ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100' 
                    : 'bg-white border-slate-100 text-blue-900/80 hover:border-blue-200'
                  }`}
                >
                  <span>#{tag}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[7px] font-black ${
                    selectedTags.includes(tag) ? 'bg-white/20 text-white' : 'bg-slate-100 text-blue-900/60'
                  }`}>
                    {count}
                  </span>
                </button>
              )) : (
                <p className="text-[9px] font-black text-blue-900/50 uppercase tracking-widest py-1">
                  {t.noDefaultTags}
                </p>
              )}
            </div>
        </div>
      )}

      {/* 交易列表 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <Filter size={12} className="text-blue-900/70" />
            <span className="text-[10px] font-black text-slate-900 uppercase tracking-wider">
              {t.matchesFound} ({filteredTrades.length})
            </span>
          </div>
        </div>

        {filteredTrades.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredTrades.map(trade => {
              const isOpen = trade.status === 'OPEN';
              return (
                <div 
                  key={trade.id}
                  onClick={() => onSelectTrade(trade)}
                  className="group relative bg-white border border-slate-100 rounded-[1.2rem] p-3.5 cursor-pointer hover:shadow-lg hover:border-blue-100 transition-all duration-300 overflow-hidden"
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                    isOpen ? 'bg-blue-400' : (trade.pnl >= 0 ? 'bg-emerald-500' : 'bg-rose-500')
                  }`}></div>

                  <div className="flex justify-between items-start mb-2.5">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-base font-black text-slate-900 mono uppercase tracking-tighter leading-none">
                          {trade.symbol}
                        </span>
                        {isOpen && (
                          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[7px] font-black tracking-widest uppercase animate-pulse">
                            <AlertTriangle size={8} /> {t.running}
                          </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase ${
                          trade.side === 'LONG' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                        }`}>
                          {trade.side}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-blue-900/80 text-[9px] font-black uppercase tracking-tight">
                        <span className="font-bold">{new Date(trade.date).toLocaleDateString()}</span>
                        <span className="text-slate-300">•</span>
                        <span className="truncate max-w-[100px]">{trade.strategy || 'Default'}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className={`text-base font-black mono tracking-tight leading-none mb-0.5 ${
                        isOpen ? 'text-blue-500' : (trade.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600')
                      }`}>
                        {isOpen ? '--' : (trade.pnl >= 0 ? '+' : '') + '$' + Math.abs(trade.pnl).toLocaleString()}
                      </div>
                      <div className="text-blue-900/60 text-[8px] font-black mono uppercase">
                        {isOpen ? t.running : `${trade.rrRatio}R Ratio`}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-auto">
                    {trade.tags?.map(tag => (
                      <span 
                        key={tag} 
                        className={`px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase ${
                          !isStrategyMode && selectedTags.includes(tag) 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-slate-50 text-blue-900/70'
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                    {trade.images?.length > 0 && (
                      <div className="ml-auto flex items-center gap-1 text-[7px] font-black text-blue-500 uppercase">
                        <ImageIcon size={9} /> {trade.images.length}
                      </div>
                    )}
                  </div>
                  
                  <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity">
                     <ChevronRight size={14} className="text-blue-500" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
            <Hash size={32} className="text-blue-900/40 mb-2" />
            <p className="text-blue-900/60 text-[11px] font-black uppercase tracking-widest">{t.noMatches}</p>
            <p className="text-blue-900/40 text-[8px] font-black mt-1 uppercase">{t.tryAdjusting}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoriesView;