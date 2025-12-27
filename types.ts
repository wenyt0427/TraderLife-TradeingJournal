
export type TradeSide = 'LONG' | 'SHORT';
export type AppMode = 'JOURNAL' | 'BACKTEST';
export type TradeStatus = 'OPEN' | 'CLOSED';

export interface Viewport {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  w: number; // percentage 0-100
  h: number; // percentage 0-100
}

export interface TradeImage {
  data: string; // base64
  description?: string;
  viewport?: Viewport;
}

export interface Trade {
  id: string;
  date: string; // ISO string
  symbol: string;
  side: TradeSide;
  strategy: string;
  session?: string;
  pnl: number;
  rrRatio: number;
  images: TradeImage[];
  notes: string;
  tags: string[];
  status?: TradeStatus;
}

export interface DayStats {
  date: string;
  totalPnl: number;
  totalRr: number;
  tradeCount: number;
  openTradeCount: number;
  symbols: Set<string>;
}

export interface MonthStats {
  totalPnl: number;
  winRate: number;
  tradeCount: number;
  profitFactor: number;
  avgRr: number;
}

export type PnlDisplayMode = 'ABBREVIATED' | 'EXACT';
export type TimePrecisionMode = 'DATE_ONLY' | 'DATE_TIME';
export type CalendarLayout = 'GRID' | 'STRIP';

export interface UserSettings {
  frequentSymbols: string[];
  frequentRrRatios: number[];
  frequentTags: string[];
  frequentSessions: string[];
  pnlDisplayMode: PnlDisplayMode;
  defaultTimePrecision: TimePrecisionMode;
}

export type ViewType = 'CALENDAR' | 'CATEGORIES' | 'ANALYTICS' | 'SETTINGS';
