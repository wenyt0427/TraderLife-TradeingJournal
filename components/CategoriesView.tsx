import React, { useState, useMemo } from 'react';
import { Trade, UserSettings } from '../types';
import { Tag as TagIcon, Search, Filter, Hash, ChevronRight, TrendingUp, TrendingDown, Image as ImageIcon, ChevronDown, AlertTriangle } from 'lucide-react';
import { translations } from '../translations';

interface CategoriesViewProps {
  trades: Trade[];
  onSelectTrade: (trade: Trade) => void;
  settings?: UserSettings;
}

const CategoriesView: React.FC<CategoriesViewProps> = ({ trades, onSelectTrade, settings }) => {
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const lang = settings?.language || 'zh-TW';
  const t = translations[lang] || translations['zh-TW'];

  const tagData = useMemo(() => {
    const counts: Record<string, number> = {};
    trades.forEach(trade => {
      trade.tags?.forEach(tag => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
  }, [trades]);

  const filteredTrades = useMemo(() => {
    return trades.filter(trade => {
      const matchesSearch = trade.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          trade.strategy.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTags = selectedTags.length === 0 || 
                         selectedTags.every(tag => trade.tags?.includes(tag));
      return matchesSearch && matchesTags;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [trades, selectedTags, searchQuery]);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="space-y-4 pb-24 animate-in fade-in duration-500">
      <div className="glass-card rounded-[1.5rem] shadow-xl shadow-slate-200/50 overflow-hidden border border-slate-100">
        <button 
          onClick={() => setIsFilterExpanded(!isFilterExpanded)}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-50/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-xl text-blue-500">
              <Search size={16} />
            </div>
            <div className="text-left">
              <span className="text-sm font-black text-slate-900 tracking-tight block">{t.searchFilter} (SEARCH & FILTER)</span>
              <span className="text-[9px] font-black text-blue-900/70 uppercase tracking-widest">
                {selectedTags.length > 0 ? `${selectedTags.length} ${t.tagsSelected}` : t.keywordPlaceholder}
              </span>
            </div>
          </div>
          <ChevronDown size={18} className={`text-blue-900/50 transition-transform duration-300 ${isFilterExpanded ? 'rotate-180' : ''}`} />
        </button>

        <div className={`transition-all duration-300 ease-in-out ${isFilterExpanded ? 'max-h-[800px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 pointer-events-none'}`}>
          <div className="h-px bg-slate-50 mb-4 w-full"></div>
          
          <div className="relative mb-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-900/70" size={14} />
            <input 
              type="text" 
              placeholder={t.searchPlaceholder} 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 pl-11 pr-4 text-[11px] font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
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
                <p className="text-[9px] font-black text-blue-900/50 uppercase tracking-widest py-1">{t.noDefaultTags}</p>
              )}
            </div>
          </div>
        </div>
      </div>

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
                        <span>{trade.session || 'Default Session'}</span>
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
                          selectedTags.includes(tag) 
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